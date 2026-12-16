import { Upload } from "tus-js-client";

import { supabase } from "@/lib/supabase/client";

/**
 * Gigs (1108, 1110) : des commandes de vidéos aux créateurs invités. Le créateur voit les commandes ouvertes,
 * signe l'avenant une fois, dépose ses vidéos, et pour un gig « post » donne le lien TikTok et son Spark code.
 * Accepter, refuser et créer le bonus se fait dans le QG.
 */
export type TypeGig = "brut" | "post";
export interface Gig {
  id: string;
  titre: string;
  consigne: string;
  langue: string;
  nb_videos: number;
  tarif: number;
  type: TypeGig;
  exemple_url: string | null;
  date_limite: string | null;
  created_at: string;
  application: { nom: string; slug: string } | null;
}
export interface Livraison {
  id: string;
  gig_id: string;
  nom_fichier: string | null;
  statut: "deposee" | "acceptee" | "refusee";
  motif: string | null;
  tiktok_url: string | null;
  spark_code: string | null;
  spark_jours: number | null;
  created_at: string;
}
export interface EtatGigs {
  invite: boolean;
  signe: boolean;
  gigs: Gig[];
  livraisons: Livraison[];
  codes: { code: string; application: string }[];
}

async function moi() {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("Not signed in");
  return data.user.id;
}

/** Invité ? (pour l'onglet du menu) */
export async function estInviteGigs(): Promise<boolean> {
  const uid = await moi();
  const { data } = await supabase.from("gig_createurs").select("actif").eq("poster_id", uid).maybeSingle();
  return Boolean(data?.actif);
}

export async function lireGigs(): Promise<EtatGigs> {
  const uid = await moi();
  const [inv, sig, gigs, liv, codes] = await Promise.all([
    supabase.from("gig_createurs").select("actif").eq("poster_id", uid).maybeSingle(),
    supabase.from("gig_signatures").select("id").eq("poster_id", uid).eq("version", AVENANT_VERSION).maybeSingle(),
    supabase.from("gigs").select("id, titre, consigne, langue, nb_videos, tarif, type, exemple_url, date_limite, created_at, application:applications(nom, slug)").eq("statut", "ouvert").order("created_at", { ascending: false }),
    supabase.from("gig_livraisons").select("id, gig_id, nom_fichier, statut, motif, tiktok_url, spark_code, spark_jours, created_at").eq("poster_id", uid).order("created_at", { ascending: false }),
    supabase.from("codes_promo").select("code, application:applications(nom)").eq("poster_id", uid).eq("actif", true),
  ]);
  for (const r of [gigs, liv]) if (r.error) throw new Error(r.error.message);
  return {
    invite: Boolean(inv.data?.actif),
    signe: Boolean(sig.data),
    gigs: (gigs.data ?? []) as unknown as Gig[],
    livraisons: (liv.data ?? []) as Livraison[],
    codes: ((codes.data ?? []) as unknown as { code: string; application: { nom: string } | null }[]).map((c) => ({ code: c.code, application: c.application?.nom ?? "" })),
  };
}

/** L'avenant : la version et son texte sont aussi ce qui est enregistré à la signature (avec son empreinte). */
export const AVENANT_VERSION = "v1";
export const AVENANT_TEXTE = `Vik Studios — Video gig addendum (v1)

This addendum adds to your existing agreement with Vik Studios.

1. Gigs. Vik Studios may offer you paid video gigs. Each gig states what to film, how many videos, the price and, when relevant, a deadline. You are free to accept or ignore any gig.
2. Raw files. You upload the original, unedited files from your phone. Videos must be filmed by you, show only people who agreed to appear, and contain no copyrighted music.
3. Rights. For each accepted video, you grant Vik Studios a worldwide, perpetual, royalty-free licence to use, edit, translate and publish it, including your image and voice, in advertising and on social media.
4. TikTok posts and Spark codes. For "post" gigs, you publish the video on your own TikTok account and share its Spark code. You authorise Vik Studios to promote that post as an ad for the duration of the code. Do not delete the post or revoke the code during that period.
5. Payment. Each accepted video is paid the gig price, as a bonus added to the following Monday's bonus list and paid through the usual channel. Refused videos are not paid; the reason is shown on your page.
6. Confidentiality. Gig briefs and unreleased apps stay confidential.`;

async function sha256(s: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function signerAvenant(nomLegal: string) {
  const uid = await moi();
  const { error } = await supabase.from("gig_signatures").insert({
    poster_id: uid,
    version: AVENANT_VERSION,
    texte: AVENANT_TEXTE,
    sha256: await sha256(AVENANT_TEXTE),
    nom_legal: nomLegal.trim(),
    user_agent: navigator.userAgent.slice(0, 300),
  });
  if (error) throw new Error(error.message);
}

const MORCEAU = 6 * 1024 * 1024;

/** Envoie une vidéo (par morceaux, reprend après une coupure) puis l'enregistre comme livraison du gig. */
export async function deposer(gigId: string, file: File, onProgress?: (pct: number) => void) {
  const uid = await moi();
  const chemin = `${uid}/${gigId}/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]+/g, "_")}`;
  const { data: s } = await supabase.auth.getSession();
  await new Promise<void>((ok, ko) => {
    const up = new Upload(file, {
      endpoint: `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/upload/resumable`,
      retryDelays: [0, 2000, 5000, 10000, 20000],
      headers: { authorization: `Bearer ${s.session?.access_token ?? ""}`, apikey: import.meta.env.VITE_SUPABASE_ANON_KEY },
      uploadDataDuringCreation: true,
      removeFingerprintOnSuccess: true,
      metadata: { bucketName: "gigs", objectName: chemin, contentType: file.type || "video/mp4", cacheControl: "3600" },
      chunkSize: MORCEAU,
      onError: (e) => ko(new Error(String((e as { originalResponse?: { getBody(): string } }).originalResponse?.getBody?.() || e.message))),
      onProgress: (sent, total) => onProgress?.(Math.round((sent / total) * 100)),
      onSuccess: () => ok(),
    });
    void up.findPreviousUploads().then((prev) => {
      if (prev.length) up.resumeFromPreviousUpload(prev[0]);
      up.start();
    });
  });
  const { error } = await supabase.from("gig_livraisons").insert({ gig_id: gigId, poster_id: uid, chemin, nom_fichier: file.name, taille: file.size });
  if (error) throw new Error(error.message);
}

/** Lien du post TikTok et Spark code (gig « post »). */
export async function donnerSpark(livraisonId: string, url: string, code: string, jours: number) {
  const { error } = await supabase.rpc("gig_spark", { p_livraison: livraisonId, p_url: url, p_code: code, p_jours: jours });
  if (error) throw new Error(error.message);
}

/** Questionnaire créateur (1111) : sert au QG pour répartir les gigs. */
export type Reponse3 = "oui" | "non" | "parfois";
export interface Questionnaire {
  telephone: string;
  deux_telephones: boolean;
  visage: Reponse3;
  parler: Reponse3;
  langues: string[];
  videos_semaine: number | null;
  lieux: string[];
  note: string | null;
}

export async function lireQuestionnaire(): Promise<Questionnaire | null> {
  const uid = await moi();
  const { data, error } = await supabase.from("gig_questionnaires").select("telephone, deux_telephones, visage, parler, langues, videos_semaine, lieux, note").eq("poster_id", uid).maybeSingle();
  if (error) throw new Error(error.message);
  return data as Questionnaire | null;
}

export async function enregistrerQuestionnaire(q: Questionnaire) {
  const uid = await moi();
  const { error } = await supabase.from("gig_questionnaires").upsert({ poster_id: uid, ...q, telephone: q.telephone.trim().slice(0, 80), note: q.note?.trim().slice(0, 500) || null, updated_at: new Date().toISOString() });
  if (error) throw new Error(error.message);
}

/** Ce qu'on attend d'une vidéo : verticale, 1080p ou plus, entre 3 s et 3 min. */
export type VerdictVideo = { bloque: "horizontale" | null; alertes: ("basse" | "courte" | "longue")[]; largeur?: number; hauteur?: number; secondes?: number };

/**
 * Lit la taille et la durée d'une vidéo dans le navigateur, avant de l'envoyer. Si le navigateur ne sait pas la lire
 * (HEVC sur un ordinateur, par exemple), on ne bloque rien : la vérification se fera chez nous.
 */
export function verifierVideo(file: File): Promise<VerdictVideo> {
  return new Promise((ok) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement("video");
    const fin = (r: VerdictVideo) => {
      URL.revokeObjectURL(url);
      ok(r);
    };
    const minuterie = setTimeout(() => fin({ bloque: null, alertes: [] }), 8000);
    v.preload = "metadata";
    v.muted = true;
    v.onloadedmetadata = () => {
      clearTimeout(minuterie);
      const largeur = v.videoWidth, hauteur = v.videoHeight, secondes = v.duration;
      if (!largeur || !hauteur) return fin({ bloque: null, alertes: [] });
      const alertes: VerdictVideo["alertes"] = [];
      if (Math.min(largeur, hauteur) < 1080) alertes.push("basse");
      if (Number.isFinite(secondes) && secondes < 3) alertes.push("courte");
      if (Number.isFinite(secondes) && secondes > 180) alertes.push("longue");
      fin({ bloque: largeur > hauteur * 1.05 ? "horizontale" : null, alertes, largeur, hauteur, secondes });
    };
    v.onerror = () => {
      clearTimeout(minuterie);
      fin({ bloque: null, alertes: [] });
    };
    v.src = url;
  });
}
