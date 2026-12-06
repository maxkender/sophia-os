import { supabase } from "@/lib/supabase/client";
import { invoke } from "@/features/moteur/api";

import { TEXTES_GUIDE, type MediaGuide, type RefusLien, type TextesGuide } from "./logique";

/** Les textes du guide dans la langue du posteur (traduits une fois par langue, puis gardés). Repli : l'anglais. */
export async function lireTextesGuide(langue: string): Promise<TextesGuide> {
  if (!langue || langue === "en") return { ...TEXTES_GUIDE };
  try {
    const r = await invoke<{ ok: boolean; textes?: Partial<TextesGuide> }>("guide-premier-post", { action: "textes", langue });
    return { ...TEXTES_GUIDE, ...(r.textes ?? {}) };
  } catch {
    return { ...TEXTES_GUIDE };
  }
}

export type VerdictLien = { ok: true; url: string } | { ok: false; raison: RefusLien | "erreur"; message: string };

/** L'étape 7 côté serveur : la même règle, un lien court suivi, le refus noté au suivi. Rien n'est écrit sur le post. */
export async function validerLienServeur(o: { compteId: string; url: string; test: boolean; langue: string }): Promise<VerdictLien> {
  const r = await invoke<{ ok: boolean; url?: string; raison?: RefusLien; message?: string; error?: string }>("guide-premier-post", {
    action: "valider_lien", compte_id: o.compteId, url: o.url, test: o.test, langue: o.langue,
  });
  if (r.ok && r.url) return { ok: true, url: r.url };
  return { ok: false, raison: r.raison ?? "erreur", message: r.message ?? r.error ?? "" };
}

/** Ouverture du guide (etapes absent) ou étapes cochées. */
export async function noterGuide(test: boolean, etapes?: number[]): Promise<void> {
  const { error } = await supabase.rpc("guide_pp_noter", { p_test: test, p_etapes: etapes ?? null });
  if (error) console.warn(`[guide premier post] suivi non noté : ${error.message}`);
}

export async function lireMediasGuide(): Promise<MediaGuide[]> {
  const { data, error } = await supabase.from("guide_pp_medias").select("langue, etape, video_url, sous_titres_url");
  if (error) throw error;
  return (data ?? []) as MediaGuide[];
}

const BUCKET = "guide-premier-post";

/** Admin : la vidéo (ou les sous-titres .vtt) d'une étape dans une langue. Étape 0 : la vidéo complète. */
export async function televerserMediaGuide(o: { langue: string; etape: number; fichier: File; sousTitres?: boolean }): Promise<void> {
  const ext = (o.fichier.name.split(".").pop() || (o.sousTitres ? "vtt" : "mp4")).toLowerCase();
  const chemin = `${o.langue}/${o.etape}${o.sousTitres ? "-sous-titres" : ""}-${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(chemin, o.fichier, { upsert: true, contentType: o.fichier.type || undefined });
  if (error) throw error;
  const url = supabase.storage.from(BUCKET).getPublicUrl(chemin).data.publicUrl;
  const { data: auth } = await supabase.auth.getUser();
  const { error: e2 } = await supabase.from("guide_pp_medias").upsert(
    { langue: o.langue, etape: o.etape, ...(o.sousTitres ? { sous_titres_url: url } : { video_url: url }), maj_at: new Date().toISOString(), maj_par: auth.user?.id ?? null },
    { onConflict: "langue,etape" },
  );
  if (e2) throw e2;
}

export interface SuiviGuide {
  poster_id: string;
  nom: string;
  test: boolean;
  ouvert_at: string;
  vu_at: string;
  etapes: number[];
  liens_proposes: number;
  liens_refuses: number;
  taux_refus: number | null;
  refus: Record<string, number>;
  dernier_refus: string | null;
  lien_accepte: string | null;
}

export async function lireSuiviGuide(): Promise<SuiviGuide[]> {
  const { data, error } = await supabase.rpc("guide_pp_suivi_liste", { p_test: null });
  if (error) throw error;
  return (data ?? []) as SuiviGuide[];
}

export interface PostDeTest {
  postId: string;
  compteId: string;
  handle: string;
  langue: string | null;
  hashtags: string | null;
  musiqueUrl: string | null;
  musiqueTitre: string | null;
  slides: { position: number; url: string | null; texte: string | null }[];
}

/** Le test : le dernier slideshow assigné à un compte (par son @), avec ses images, ses textes, son son, sa légende. */
export async function lirePostDeTest(handle: string): Promise<PostDeTest | null> {
  const h = handle.trim().replace(/^@+/, "");
  if (!h) return null;
  const { data: compte, error } = await supabase.from("comptes").select("id, handle_tiktok, langue").ilike("handle_tiktok", h).limit(1).maybeSingle();
  if (error) throw error;
  if (!compte) return null;
  const { data: post, error: e2 } = await supabase
    .from("posts")
    .select("id, hashtags, musique_url, musique_titre")
    .eq("compte_id", compte.id)
    .order("date_publication_prevue", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (e2) throw e2;
  if (!post) return null;
  const { data: slides, error: e3 } = await supabase
    .from("post_slides")
    .select("position, texte_overlay, media_library(url)")
    .eq("post_id", post.id)
    .order("position");
  if (e3) throw e3;
  return {
    postId: post.id as string,
    compteId: compte.id as string,
    handle: compte.handle_tiktok as string,
    langue: (compte.langue as string | null) ?? null,
    hashtags: (post.hashtags as string | null) ?? null,
    musiqueUrl: (post.musique_url as string | null) ?? null,
    musiqueTitre: (post.musique_titre as string | null) ?? null,
    slides: ((slides ?? []) as unknown as { position: number; texte_overlay: string | null; media_library: { url: string } | null }[]).map((s) => ({
      position: s.position,
      url: s.media_library?.url ?? null,
      texte: s.texte_overlay,
    })),
  };
}
