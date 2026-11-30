import { supabase } from "@/lib/supabase/client";
import { DELAI_PUBLICATION_MIN_DEFAUT } from "@/features/moteur/delaiPublication";
import { canoniserLangue, LANGUES_CIBLES } from "@/features/moteur/langues";
import { serieVuesParJour } from "@/features/moteur/pilotage";
import {
  estCompteSlideshowAssigne,
  isoBornesJourParis,
  liensDesAutresPosts,
  normaliserRemarquesReview,
  normaliserVideosReview,
  type CompteRemarque,
  type ReviewRemarqueUtilisee,
  type ReviewVideo,
} from "@/features/reviews/fileJour";
import { normaliserRelecture, type RelectureAuto } from "@/features/reviews/relectureAgent";
import {
  normaliserAvis,
  type AvisRelecture,
  type VerdictAvis,
} from "@/features/reviews/bancRelecture";
import { extensionVideo } from "@/features/reviews/videoRemarque";
import { idTiktokDepuisUrl } from "@/features/reviews/tiktokEmbed";
import { normaliserZone, ZONE_LONGUEUR_MAX } from "@/features/hiring/zones";
import { estRoleManager } from "@/features/auth/roles";
import type { Role } from "@/features/auth/AuthContext";
import type { EvenementEtape } from "@/features/moteur/nettoyageEtapes";
import type { PerfSource } from "@/features/moteur/perfSource";
import type { ContexteAccueil } from "@/features/onboarding/contenu";
import type {
  Compte,
  StatsCompte,
  StatsPost,
  CompteAvecDetails,
  CompteReference,
  Media,
  Post,
  PostSlide,
  PosterProfil,
  Reglages,
  Sujet,
  SujetSlide,
  Label,
  LabelReserve,
  Contenu,
  ContenuLangue,
  ContenuSlide,
  ContenuTierEtat,
  ClassementRapport,
  EloImportRapport,
  ModeleNudge,
  Passage,
  Tier,
  PostType,
} from "./types";
import { PASSAGES_PAR_TIER } from "./types";
import {
  CLASSEMENT_REGLAGES_DEFAUT,
  CLASSEMENTS,
  estClassement,
  finDuSkip,
  lireClassementReglages,
  lireModelesNudge,
  rangClassement,
  type Classement,
  type ClassementReglages,
} from "./classementComptes";
import type { LigneJournalOubli } from "./oubliSource";
import type { SlideshowStickerTest, StickerTestResultat } from "./testStickers";
import {
  STATUTS_LISTE,
  type CompteursNettoyage,
  type LigneJournalNettoyage,
  type NettoyageStickers,
  type SlideshowNettoyage,
} from "./nettoyageStickers";
import { type MajSourcesRun } from "./majSequentielle";
import { compteEnProcessus } from "./warmup";
import { ugcVisages } from "./ugcVisages";
import { decouperEnLots, handleTiktokDepuisSaisie } from "./oubliSource";
import { parPaquets, toutesLesLignes, valeursDistinctesDecroissantes } from "@/lib/supabase/toutesLesLignes";

// 30/11 : défini dans `@/lib/supabase/toutesLesLignes` (partagé par toutes les features) ; gardé ici pour les imports existants.
export { toutesLesLignes };

/** Une lecture page par page rendue sous la forme `{ data, error }` d'une requête, pour un `Promise.all` existant. */
function enResultat<T>(p: Promise<T[]>): Promise<{ data: T[] | null; error: unknown }> {
  return p.then(
    (data) => ({ data, error: null }),
    (error: unknown) => ({ data: null, error }),
  );
}
import {
  aggregerStatsSlideshowsParCompte,
  PAGE_STATS_CONTENUS,
  type LigneStatSlideshow,
  type StatsCompteSlideshows,
} from "./statsSlideshowsCompte";
import {
  type ApplicationOs,
} from "./applications";
import { estErreurSchemaAbsent } from "./multiapp/logique";
import type { ApplicationMoteur } from "./multiApp";
import { diagnosticCompteSansSophia, labelsPoolSophiaCompteMixte } from "./repartition/logique";
import { comptePrincipal, normaliserTypeCompte, resoudrePremierCompte } from "./comptesCm";
import { estLabelSysteme, SLUG_HOOK } from "./mediaCaption";
import {
  ELO_MANUEL_DEFAUT,
  hookTexteDepuisDeck,
  SLIDES_MANUEL_MAX,
  SLIDES_MANUEL_MIN,
} from "./creationManuelle";
import type { CompteIdentifiants, CompteResumePoster, TypeCompte } from "./types";
import type { ReponseSuiviRc } from "@/features/revenuecat/types";
import {
  decouperLignesNdjson,
  type AssignationABlancLog,
  type AssignationABlancResultat,
} from "./assignationABlanc";
import { type ContenusABlancResultat, mediasDesSlides, type SlideshowABlanc } from "./contenusABlanc";

export type { EloImportRapport };
export type { ApplicationOs };

export async function listerApplications(): Promise<ApplicationOs[]> {
  const { data, error } = await supabase
    .from("applications")
    .select("id, slug, nom, created_at")
    .order("created_at");
  if (error) throw error;
  return (data ?? []) as ApplicationOs[];
}

/** Date du jour en YYYY-MM-DD, en heure locale — le poster raisonne sur sa
 *  journée, pas sur celle de Greenwich. */
export function aujourdhui(): string {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 10);
}

/** Jour calendaire Paris (YYYY-MM-DD) — aligné sur minuit / assignation / alertes. */
export function aujourdhuiParis(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
}

/** Jour Paris de DEMAIN (YYYY-MM-DD) : celui que prépare la prochaine nuit. */
export function demainParis(maintenant: Date = new Date()): string {
  const jour = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(maintenant);
  const d = new Date(`${jour}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

/** Jour Paris d'un timestamptz ISO (ou null). */
function jourParisDepuisIso(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(d);
}

export async function invoke<T>(name: string, body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (error) {
    // Sur une réponse non-2xx, supabase renvoie un message générique
    // (« Edge Function returned a non-2xx status code ») : on va lire le vrai
    // message dans le corps de la réponse pour l'afficher tel quel.
    let message = error.message;
    if (/idle timeout|150s/i.test(message)) {
      message =
        "Timeout Edge (150s) — le rattrapage doit tourner compte par compte (logs live).";
    }
    try {
      const ctx = (error as { context?: Response }).context;
      if (ctx && typeof ctx.json === "function") {
        const corps = (await ctx.json()) as {
          error?: string;
          message?: string;
          code?: string;
        };
        if (corps?.error) message = corps.error;
        else if (corps?.code === "WORKER_RESOURCE_LIMIT") {
          message =
            "Mémoire Edge saturée (WORKER_RESOURCE_LIMIT) — SeedVR : 1 photo à la fois / JPEG ; sinon Real-ESRGAN.";
        } else if (corps?.message) {
          message = /WORKER_RESOURCE_LIMIT/i.test(corps.message)
            ? "Mémoire Edge saturée (WORKER_RESOURCE_LIMIT) — SeedVR : 1 photo à la fois / JPEG ; sinon Real-ESRGAN."
            : corps.message;
        }
      }
    } catch {
      // corps illisible : on garde le message générique
    }
    throw new Error(message);
  }
  const result = data as { error?: string };
  if (result?.error) throw new Error(result.error);
  return data as T;
}

/**
 * Appelle une edge function de nettoyage en NDJSON streamé : chaque ligne =
 * une étape (Fal → Replicate text-removal → C2PA → ready).
 */
async function invokeNettoyageStream(
  name: string,
  body: Record<string, unknown>,
  onEtape: (e: EvenementEtape) => void,
): Promise<EvenementEtape> {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const anon = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !anon) throw new Error("Supabase non configuré");

  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) throw new Error("Session expirée — reconnecte-toi.");

  const res = await fetch(`${url}/functions/v1/${name}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      apikey: anon,
      "Content-Type": "application/json",
      Accept: "application/x-ndjson",
    },
    body: JSON.stringify({ ...body, stream: true }),
  });

  if (!res.ok || !res.body) {
    let message = `Edge ${name} ${res.status}`;
    try {
      const j = await res.json();
      if (j?.error || j?.erreur) message = j.error ?? j.erreur;
    } catch {
      // ignore
    }
    throw new Error(message);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let dernier: EvenementEtape | null = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lignes = buffer.split("\n");
    buffer = lignes.pop() ?? "";
    for (const ligne of lignes) {
      const trim = ligne.trim();
      if (!trim) continue;
      try {
        const ev = JSON.parse(trim) as EvenementEtape;
        dernier = ev;
        onEtape(ev);
      } catch {
        // ligne partielle / bruit
      }
    }
  }
  if (buffer.trim()) {
    try {
      const ev = JSON.parse(buffer.trim()) as EvenementEtape;
      dernier = ev;
      onEtape(ev);
    } catch {
      // ignore
    }
  }

  if (!dernier) throw new Error("Aucune étape reçue du nettoyage");
  return dernier;
}

// --- Comptes de référence ---------------------------------------------------

/**
 * Toutes les sources, quelle que soit l'application : un post importé sert
 * toutes les applications de ses labels (multi-app), une source n'appartient
 * donc plus à aucune. Sa colonne `application_id` reste, figée à Sophia.
 */
export async function listerSources(): Promise<CompteReference[]> {
  const { data, error } = await supabase
    .from("comptes_reference")
    .select("*")
    .order("handle_tiktok");
  if (error) throw error;
  return data as CompteReference[];
}

export async function creerSource(input: {
  handle: string;
  niche: string;
  langue: string;
  /** Rattache la source à un compte principal (source « conjointe »). */
  parent_id?: string | null;
  /** Genre hérité du principal (les conjoints partagent le même genre). */
  genre?: "homme" | "femme";
}): Promise<CompteReference> {
  // Plus d'application à choisir : `comptes_reference.application_id` prend
  // son défaut (Sophia) et ne sert plus de cloison — ce sont les labels des
  // contenus importés qui décident des applications servies.
  const { data, error } = await supabase
    .from("comptes_reference")
    .insert({
      handle_tiktok: handleTiktokDepuisSaisie(input.handle),
      niche: input.niche.trim() || null,
      langue: input.langue,
      parent_id: input.parent_id ?? null,
      ...(input.genre ? { genre: input.genre } : {}),
    })
    .select()
    .single();
  if (error) throw error;
  return data as CompteReference;
}

/** Slideshows importés par source (tous statuts) et validés prêts (0355). */
export async function contenusParSource(): Promise<Record<string, { importes: number; valides: number }>> {
  const { data, error } = await supabase.from("source_contenus_stats").select("compte_reference_id, importes, valides");
  if (error) throw error;
  const m: Record<string, { importes: number; valides: number }> = {};
  for (const r of data ?? []) {
    m[r.compte_reference_id as string] = { importes: Number(r.importes), valides: Number(r.valides) };
  }
  return m;
}

/** Le r médian de chaque source sur 30 jours, et rapporté à son label (0356, 0357). */
export async function performanceSources(): Promise<Record<string, PerfSource>> {
  const { data, error } = await supabase
    .from("source_performance")
    .select("compte_reference_id, posts, r_mediane, vues_mediane, label_nom, r_label, posts_label, r_vs_label");
  if (error) throw error;
  const m: Record<string, PerfSource> = {};
  for (const l of data ?? []) {
    m[l.compte_reference_id as string] = {
      posts: Number(l.posts),
      r: l.r_mediane === null ? null : Number(l.r_mediane),
      vuesMediane: l.vues_mediane === null ? null : Number(l.vues_mediane),
      labelNom: (l.label_nom as string | null) ?? null,
      rLabel: l.r_label === null ? null : Number(l.r_label),
      postsLabel: Number(l.posts_label ?? 0),
      rVsLabel: l.r_vs_label === null ? null : Number(l.r_vs_label),
    };
  }
  return m;
}

/** Décision de la règle des sources du lundi (A11, 0667). */
export type DecisionSourceLundi = "maj" | "pas_maj" | "peu_de_mesures";

export interface SourceLundi {
  compteReferenceId: string;
  handle: string;
  langue: string | null;
  label: string | null;
  posts: number;
  r: number | null;
  rVsLabel: number | null;
  decision: DecisionSourceLundi;
  /** Pourquoi elle est retenue : toujours, neuve, r, label, 100k ; null si pas cette semaine. */
  raison: string | null;
  /** Son meilleur post chez nous (3 à 30 jours). */
  meilleurVues: number | null;
  /** Quand son lot l'a lancée ; null : lot à venir (ou pas retenue). */
  lanceeLe: string | null;
  importes: number;
  valides: number;
}

export interface SemaineSources {
  /** Le lundi de la semaine (AAAA-MM-JJ). */
  semaine: string;
  sources: SourceLundi[];
}

/**
 * Le compte rendu de la mise à jour des sources du dernier lundi
 * (`bleo_sources_semaine_ui`, 0667) : chaque source active, sa décision, son r
 * et ce que l'import a rapporté dans la semaine. `null` : jamais lancée.
 */
export async function sourcesDeLaSemaine(): Promise<SemaineSources | null> {
  const { data: derniere, error: e1 } = await supabase
    .from("bleo_sources_semaine_ui")
    .select("semaine")
    .order("semaine", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (e1) throw e1;
  if (!derniere) return null;
  const semaine = derniere.semaine as string;
  const { data, error } = await supabase
    .from("bleo_sources_semaine_ui")
    .select(
      "compte_reference_id, handle, langue, label, posts, r_mediane, r_vs_label, decision, raison, meilleur_vues, lancee_le, importes, valides",
    )
    .eq("semaine", semaine);
  if (error) throw error;
  const nombre = (v: unknown) => (v === null || v === undefined ? null : Number(v));
  return {
    semaine,
    sources: (data ?? []).map((l) => ({
      compteReferenceId: l.compte_reference_id as string,
      handle: (l.handle as string | null) ?? "",
      langue: (l.langue as string | null) ?? null,
      label: (l.label as string | null) ?? null,
      posts: Number(l.posts ?? 0),
      r: nombre(l.r_mediane),
      rVsLabel: nombre(l.r_vs_label),
      decision: l.decision as DecisionSourceLundi,
      raison: (l.raison as string | null) ?? null,
      meilleurVues: nombre(l.meilleur_vues),
      lanceeLe: (l.lancee_le as string | null) ?? null,
      importes: Number(l.importes ?? 0),
      valides: Number(l.valides ?? 0),
    })),
  };
}

/**
 * Une source ajoutée passe par la file des mises à jour (0669) : lancée tout de
 * suite si rien ne tourne, sinon en tête du lot suivant (6 h 37). `essai` dit
 * si elle a été mise en essai (ses 30 meilleurs posts d'abord, 0686) : pas dans
 * un label que personne ne porte encore (0721).
 */
export async function ajouterSourceALaFile(
  compteReferenceId: string,
): Promise<{ file: "lancee" | "attente"; essai: boolean }> {
  const { data, error } = await supabase.rpc("maj_sources_ajouter", { p_compte: compteReferenceId });
  if (error) throw error;
  const r = (data ?? {}) as { file?: string; essai_max?: number | null };
  return { file: r.file === "lancee" ? "lancee" : "attente", essai: typeof r.essai_max === "number" };
}

export async function majSource(id: string, patch: Partial<CompteReference>): Promise<void> {
  const { error } = await supabase.from("comptes_reference").update(patch).eq("id", id);
  if (error) throw error;
}

/** Supprime le compte source uniquement. Slideshows, images et labels de
 *  contenus restent (FK ON DELETE SET NULL — jamais de cascade). */
export async function supprimerSource(id: string): Promise<void> {
  const { error } = await supabase.from("comptes_reference").delete().eq("id", id);
  if (error) throw error;
}

export interface OubliSourceApercu {
  compteReferenceId: string;
  handle: string;
  contenus: number;
  medias: number;
  posts: number;
  sujets: number;
  importFile: number;
  /** Comptes de publication rattachés : ils perdront le lien vers cette source. */
  postersLies: number;
  /** Comptes conjoints : conservés, mais détachés du principal. */
  conjoints: number;
}

export interface OubliSourceCompteurs {
  contenus: number;
  medias: number;
  fichiers: number;
  posts: number;
  sujets: number;
  importFile: number;
}

export type { LigneJournalOubli, NiveauJournalOubli } from "./oubliSource";

/** Ce qu'« oublier » cette source détruirait — sans rien toucher. */
export function apercuOubliSource(compteReferenceId: string) {
  return invoke<{ ok: boolean; apercu: OubliSourceApercu }>("oublier-source", {
    compteReferenceId,
    apercu: true,
  });
}

/** Une passe d'oubli côté Edge (lot borné par le mur des 150 s). */
function oublierSourcePasse(compteReferenceId: string) {
  return invoke<{
    ok: boolean;
    handle: string;
    termine: boolean;
    restant: number;
    supprimes: OubliSourceCompteurs;
    journal?: LigneJournalOubli[];
  }>("oublier-source", { compteReferenceId });
}

/** Passes maximum : garde-fou contre une boucle infinie si l'Edge ne progresse plus. */
const OUBLI_PASSES_MAX = 200;

export interface OubliSourceResultat {
  handle: string;
  fait: OubliSourceCompteurs;
  journal: LigneJournalOubli[];
}

/**
 * Oublie une source de bout en bout : slideshows, images, posts, sujets legacy,
 * file d'import, fichiers du bucket, puis le compte lui-même. L'Edge travaille
 * par lots, on enchaîne les passes jusqu'à ce que tout soit effacé.
 */
export async function oublierSource(
  compteReferenceId: string,
  onProgres?: (
    fait: OubliSourceCompteurs,
    restant: number,
    journal: LigneJournalOubli[],
  ) => void,
): Promise<OubliSourceResultat> {
  let total: OubliSourceCompteurs = {
    contenus: 0,
    medias: 0,
    fichiers: 0,
    posts: 0,
    sujets: 0,
    importFile: 0,
  };
  const journal: LigneJournalOubli[] = [];
  const noter = (niveau: LigneJournalOubli["niveau"], message: string) => {
    journal.push({ at: new Date().toISOString(), niveau, message });
    onProgres?.(total, -1, journal);
  };

  noter("info", "Démarrage de l'oubli — l'Edge travaille par lots (~15 slideshows).");

  for (let passe = 0; passe < OUBLI_PASSES_MAX; passe += 1) {
    noter("info", `Passe ${passe + 1} — appel de l'Edge…`);
    const r = await oublierSourcePasse(compteReferenceId);
    total = {
      contenus: total.contenus + r.supprimes.contenus,
      medias: total.medias + r.supprimes.medias,
      fichiers: total.fichiers + r.supprimes.fichiers,
      posts: total.posts + r.supprimes.posts,
      sujets: total.sujets + r.supprimes.sujets,
      importFile: total.importFile + r.supprimes.importFile,
    };
    journal.push(...(r.journal ?? []));
    onProgres?.(total, r.restant, journal);
    if (r.termine) {
      noter("ok", "Oubli terminé — le compte a disparu de la liste.");
      return { handle: r.handle, fait: total, journal };
    }
    noter("info", `Encore ${r.restant} slideshow(s) — prochaine passe.`);
  }

  throw new Error("Oubli interrompu : trop de passages sans fin (relance pour finir).");
}

// --- Sujets -----------------------------------------------------------------

export async function listerSujets(): Promise<Sujet[]> {
  const { data, error } = await supabase
    .from("sujets")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw error;
  return data as Sujet[];
}

// --- Comptes de publication -------------------------------------------------

export async function listerComptes(): Promise<CompteAvecDetails[]> {
  // 30/11 : page par page (1 108 comptes actifs : la liste était coupée à 1 000).
  const data = await toutesLesLignes((de, a) =>
    supabase
      .from("comptes")
      .select("*, comptes_reference(handle_tiktok), applications(slug), profiles(prenom, nom, upwork_url)")
      // Comptes ACTIFS uniquement : un compte désactivé (doublon retiré, ancienne
      // identité…) ne doit plus apparaître ni dans l'éditeur ni dans les tests.
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .order("id")
      .range(de, a),
  );
  return (data as CompteAvecDetails[]).map((c) => {
    const app = (c as { applications?: { slug?: string } }).applications;
    return {
      ...c,
      type_compte: normaliserTypeCompte(c.type_compte),
      application_slug: app?.slug ?? null,
    };
  });
}

/**
 * Page Posters seulement : les comptes actifs ET les comptes en sommeil
 * (`is_active = false`, ex. les comptes repris de micabo-os en attendant leur
 * réveil), pour voir tous les comptes d'un créateur. Un compte en sommeil n'est
 * ni assigné ni mesuré par le serveur, qui ne lit que les comptes actifs.
 * L'éditeur et les tests gardent `listerComptes` (actifs seulement).
 */
export async function listerComptesAvecDormants(): Promise<CompteAvecDetails[]> {
  const data = await toutesLesLignes((de, a) =>
    supabase
      .from("comptes")
      .select("*, comptes_reference(handle_tiktok), applications(slug), profiles(prenom, nom, upwork_url)")
      .order("created_at", { ascending: false })
      .order("id")
      .range(de, a),
  );
  return (data as CompteAvecDetails[]).map((c) => {
    const app = (c as { applications?: { slug?: string } }).applications;
    return {
      ...c,
      type_compte: normaliserTypeCompte(c.type_compte),
      application_slug: app?.slug ?? null,
    };
  });
}

/**
 * Premier jour de posts prévu de chaque compte (`comptes_premier_jour`, 0333) :
 * le jour 0 qui fixe la cohorte du lundi sur la page Posters. Compte absent =
 * aucun post encore (warm-up en cours ou pas lancé).
 */
export async function premiersJoursComptes(): Promise<Map<string, string>> {
  const page = 1000;
  const parCompte = new Map<string, string>();
  for (let from = 0; ; from += page) {
    const { data, error } = await supabase
      .from("comptes_premier_jour")
      .select("compte_id, premier_jour")
      .order("compte_id")
      .range(from, from + page - 1);
    if (error) throw error;
    const lot = (data ?? []) as { compte_id: string; premier_jour: string | null }[];
    for (const l of lot) if (l.premier_jour) parCompte.set(l.compte_id, l.premier_jour);
    if (lot.length < page) break;
  }
  return parCompte;
}

export async function creerCompte(input: {
  posterId: string;
  compteReferenceId: string | null;
  langue: string;
  personaNom: string;
  handleTiktok: string;
}): Promise<void> {
  const { error } = await supabase.from("comptes").insert({
    poster_id: input.posterId,
    type_compte: "perso",
    compte_reference_id: input.compteReferenceId,
    langue: input.langue,
    persona_nom: input.personaNom.trim() || null,
    handle_tiktok: input.handleTiktok.trim().replace(/^@/, "") || null,
    posts_par_jour: 1,
  });
  if (error) throw error;
}

/**
 * Compte UGC vidéo (pod 3) d'un poster qui vient d'être créé sans compte :
 * vidéos uniquement (TikTok + Instagram), jamais de slideshow, ni label ni
 * persona tirés de la file. Le warmup n'est pas démarré : rien n'est servi au
 * compte avant que son poster le lance et qu'il se termine.
 */
export async function creerCompteUgcVideo(input: {
  posterId: string;
  langue: string;
  personaNom: string;
  handleTiktok: string;
  handleInstagram: string;
  /** Voir `ajouterCompte` : uniquement quand la langue ne tranche pas. */
  pays?: string;
}): Promise<void> {
  const { error } = await supabase.from("comptes").insert({
    poster_id: input.posterId,
    type_compte: "perso",
    langue: input.langue,
    ...(input.pays ? { pays: input.pays } : {}),
    persona_nom: input.personaNom.trim() || null,
    handle_tiktok: input.handleTiktok.trim().replace(/^@/, "") || null,
    handle_instagram: input.handleInstagram.trim().replace(/^@/, "") || null,
    videos_uniquement: true,
    posts_par_jour: 1,
  });
  if (error) throw error;
}

/**
 * Choix de l'application à la création d'un compte (admin, Head of Ops, DM,
 * HM). manage-users refuse ces champs à tout autre rôle (403
 * CHOIX_COMPTE_ADMIN).
 *
 * - `partsApplications` : le formulaire n'envoie que `{ <slug>: 100 }` pour une
 *   application autre que Sophia ; manage-users tire alors le label de la File
 *   des créateurs de cette application (langue du compte, puis file
 *   générale), sinon parmi les labels qui la servent.
 * - `labelId` : n'est plus envoyé par le front (champ gardé pour le contrat).
 * - Rien (Sophia) : comportement d'avant (File Sophia puis repli).
 */
export interface OptionsApplicationsCompte {
  labelId?: string | null;
  partsApplications?: Record<string, number> | null;
}

/**
 * Champs `label_id` / `parts_applications` du corps manage-users — AUCUNE clé
 * tant que rien n'est renseigné : un recruteur (ou un admin qui ne choisit
 * rien) envoie exactement le même corps qu'avant.
 */
export function corpsApplicationsCompte(o: OptionsApplicationsCompte): Record<string, unknown> {
  const corps: Record<string, unknown> = {};
  if (o.labelId) corps.label_id = o.labelId;
  if (o.partsApplications && Object.keys(o.partsApplications).length > 0) {
    corps.parts_applications = o.partsApplications;
  }
  return corps;
}

/**
 * Crée le compte d'un poster existant en consommant la file admin
 * (label + UGC + persona) — même logique que la création poster.
 */
export function assurerComptePoster(input: {
  userId: string;
  langue: string;
  posts_par_jour?: number;
} & OptionsApplicationsCompte) {
  return invoke<{
    ok: boolean;
    deja?: boolean;
    compteId?: string;
    compte?: {
      id: string;
      reference: string | null;
      persona: boolean;
      labelId: string | null;
      ugc: boolean;
    };
  }>("manage-users", {
    action: "ensure_compte",
    userId: input.userId,
    langue: input.langue,
    ...(input.posts_par_jour != null
      ? { posts_par_jour: normaliserPostsParJour(Number(input.posts_par_jour)) }
      : {}),
    ...corpsApplicationsCompte(input),
  });
}

/** Clamp le quota poster à 1–3 avant écriture. Défaut 2 si invalide. */
function normaliserPostsParJour(n: number): number {
  if (!Number.isFinite(n)) return 2;
  return Math.min(3, Math.max(1, Math.round(n)));
}

export async function majCompte(id: string, patch: Partial<Compte>): Promise<void> {
  const body = { ...patch };
  if (body.posts_par_jour != null) {
    body.posts_par_jour = normaliserPostsParJour(Number(body.posts_par_jour));
  }
  const { error } = await supabase.from("comptes").update(body).eq("id", id);
  if (error) throw error;
}

export async function supprimerCompte(id: string): Promise<void> {
  const { error } = await supabase.from("comptes").delete().eq("id", id);
  if (error) throw error;
}

// --- Posters ----------------------------------------------------------------

export async function listerPosters(): Promise<PosterProfil[]> {
  // 30/11 : page par page (plus de 1 000 profils, rôles et comptes : la liste était tronquée).
  const profils = await toutesLesLignes((de, a) =>
    supabase
      .from("profiles")
      .select(
        "id, prenom, nom, email, langues, nationalite, upwork_url, upwork_contrat_url, email_perso, manager_id, is_active, must_change_password, cout_mensuel, zone_recrutement, photo_url, cohorte_lundi",
      )
      .order("created_at", { ascending: false })
      .order("id")
      .range(de, a),
  );

  const roles = await toutesLesLignes((de, a) =>
    supabase.from("user_roles").select("user_id, role").order("user_id").order("role").range(de, a),
  );
  const parUtilisateur = new Map((roles ?? []).map((r) => [r.user_id, r.role]));

  // Le pseudo TikTok du poster vit sur son compte de publication ; on rapatrie
  // aussi son compte de RÉFÉRENCE (la source), visible côté admin seulement.
  // Comptes ACTIFS seulement : un doublon désactivé ne doit pas détourner le lien
  // TikTok du header (bug où la liste montrait un @ ≠ de celui de l'éditeur).
  // Erreur remontée, jamais avalée : un select qui échoue (colonne inconnue
  // après une migration, bundle périmé en cache navigateur…) doit afficher une
  // erreur, pas « 0 compte » sur chaque créateur — ce mensonge ressemble à une
  // perte de données.
  const comptes = await toutesLesLignes((de, a) =>
    supabase
      .from("comptes")
      .select(
        "id, poster_id, type_compte, langue, pays, application_id, parts_applications, handle_tiktok, persona_nom, persona_bio, avatar_url, classement, classement_maj_at, warmup_started_at, warmup_ends_at, comptes_reference(handle_tiktok), applications(slug)",
      )
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .order("id")
      .range(de, a),
  );
  const comptesParPoster = new Map<string, CompteResumePoster[]>();
  for (const c of comptes ?? []) {
    const ref = (c as { comptes_reference?: { handle_tiktok?: string } }).comptes_reference;
    const appJoin = (c as { applications?: { slug?: string } }).applications;
    const resume: CompteResumePoster = {
      id: c.id,
      type_compte: normaliserTypeCompte(c.type_compte),
      langue: c.langue,
      pays: (c.pays as string | null) ?? null,
      application_id: (c.application_id as string | null) ?? null,
      application_slug: appJoin?.slug ?? null,
      parts_applications: c.parts_applications ?? null,
      handle_tiktok: c.handle_tiktok,
      persona_nom: c.persona_nom,
      persona_bio: c.persona_bio,
      avatar_url: c.avatar_url,
      classement: estClassement(c.classement) ? c.classement : "passable",
      classement_maj_at: (c.classement_maj_at as string | null) ?? null,
      warmup_started_at: (c.warmup_started_at as string | null) ?? null,
      warmup_ends_at: (c.warmup_ends_at as string | null) ?? null,
      reference_handle: ref?.handle_tiktok ?? null,
    };
    const liste = comptesParPoster.get(c.poster_id) ?? [];
    liste.push(resume);
    comptesParPoster.set(c.poster_id, liste);
  }

  const nomParId = new Map(
    (profils ?? []).map((p) => [
      p.id,
      [p.prenom, p.nom].filter(Boolean).join(" ") || p.email || "—",
    ]),
  );

  return (profils ?? []).map((p) => {
    const liste = comptesParPoster.get(p.id) ?? [];
    const compte = comptePrincipal(liste);
    return {
      ...p,
      role: (parUtilisateur.get(p.id) ?? null) as PosterProfil["role"],
      comptes: liste,
      compte_id: compte?.id ?? null,
      handle_tiktok: compte?.handle_tiktok ?? null,
      reference_handle: compte?.reference_handle ?? null,
      persona_nom: compte?.persona_nom ?? null,
      persona_bio: compte?.persona_bio ?? null,
      avatar_url: compte?.avatar_url ?? null,
      /** Case du compte TikTok principal (INACTIF → STAR). */
      classement: compte?.classement ?? null,
      classement_maj_at: compte?.classement_maj_at ?? null,
      warmup_started_at: compte?.warmup_started_at ?? null,
      warmup_ends_at: compte?.warmup_ends_at ?? null,
      manager_nom: p.manager_id ? (nomParId.get(p.manager_id) ?? null) : null,
    };
  });
}

// --- Reviews -----------------------------------------------------------------

export interface Review {
  id: string;
  poster_id: string;
  body: string;
  note: number | null;
  created_at: string;
  seen_at: string | null;
  post_id: string | null;
  publie_url: string | null;
  source_url: string | null;
  handle_tiktok: string | null;
  compte_label: string | null;
  date_publication: string | null;
  videos: ReviewVideo[];
  /** Remarques génériques utilisées — sert au comptage par créateur. */
  remarques: ReviewRemarqueUtilisee[];
  /** admin : écrit à la main ; agent : envoyé par l'agent de relecture (0296). */
  origine: "admin" | "agent";
  /** Le créateur a dit « ce retour est faux » (0340), avec son mot s'il en a laissé un. */
  contestee_at: string | null;
  contestation: string | null;
  /** Décision de l'admin : fondee (le créateur a raison) ou non_fondee ; null = à vérifier. */
  contestation_verdict: VerdictContestation | null;
  contestation_traitee_at: string | null;
  /** Réponse de l'admin au créateur, montrée dans « Mes retours ». */
  contestation_reponse: string | null;
}

export type VerdictContestation = "fondee" | "non_fondee";

export type ReviewCible = {
  post_id?: string | null;
  publie_url?: string | null;
  source_url?: string | null;
  handle_tiktok?: string | null;
  compte_label?: string | null;
  date_publication?: string | null;
  videos?: ReviewVideo[];
  remarques?: ReviewRemarqueUtilisee[];
};

// Une seule chaîne littérale : supabase-js en déduit le type des lignes.
const REVIEW_COLONNES =
  "id, poster_id, body, note, created_at, seen_at, post_id, publie_url, source_url, handle_tiktok, compte_label, date_publication, videos, remarques, origine, contestee_at, contestation, contestation_verdict, contestation_traitee_at, contestation_reponse";

function mapperReview(
  row: Omit<Review, "videos" | "remarques" | "origine" | "contestation_verdict"> & {
    videos?: unknown;
    remarques?: unknown;
    origine?: unknown;
    contestation_verdict?: unknown;
  },
): Review {
  return {
    ...row,
    videos: normaliserVideosReview(row.videos),
    remarques: normaliserRemarquesReview(row.remarques),
    origine: row.origine === "agent" ? "agent" : "admin",
    contestee_at: row.contestee_at ?? null,
    contestation: row.contestation ?? null,
    contestation_verdict:
      row.contestation_verdict === "fondee" || row.contestation_verdict === "non_fondee" ? row.contestation_verdict : null,
    contestation_traitee_at: row.contestation_traitee_at ?? null,
    contestation_reponse: row.contestation_reponse ?? null,
  };
}

/** L'admin envoie une review (retour) à un poster : elle s'affichera en pop-up
 *  à sa prochaine connexion. Optionnellement liée à un post (file du jour). */
export async function envoyerReview(
  posterId: string,
  body: string,
  cible?: ReviewCible,
): Promise<void> {
  const { data: auth } = await supabase.auth.getUser();
  const { error } = await supabase.from("reviews").insert({
    poster_id: posterId,
    body: body.trim(),
    admin_id: auth.user?.id ?? null,
    post_id: cible?.post_id ?? null,
    publie_url: cible?.publie_url ?? null,
    source_url: cible?.source_url ?? null,
    handle_tiktok: cible?.handle_tiktok ?? null,
    compte_label: cible?.compte_label ?? null,
    date_publication: cible?.date_publication ?? null,
    videos: normaliserVideosReview(cible?.videos),
    remarques: normaliserRemarquesReview(cible?.remarques),
  });
  if (error) throw error;
}

/** Toutes les reviews (admin), les plus récentes d'abord. */
export async function listerReviews(): Promise<Review[]> {
  const { data, error } = await supabase
    .from("reviews")
    .select(REVIEW_COLONNES)
    .order("created_at", { ascending: false })
    .limit(300);
  if (error) throw error;
  return (data ?? []).map((r) => mapperReview(r as Review));
}

/** Reviews non encore vues du poster connecté (RLS ne renvoie que les siennes). */
export async function mesReviewsNonVues(): Promise<Review[]> {
  const moi = await idUtilisateur();
  if (!moi) return [];
  const { data, error } = await supabase
    .from("reviews")
    .select(REVIEW_COLONNES)
    // Filtre explicite : la RLS laisse l'admin tout lire, et l'admin passe
    // aussi par l'espace créateur (relire un post de test). Sans lui, il
    // recevait en pop-up les retours de tous les créateurs, et « Compris »
    // les marquait lus à leur place.
    .eq("poster_id", moi)
    .is("seen_at", null)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data ?? []).map((r) => mapperReview(r as Review));
}

async function idUtilisateur(): Promise<string | null> {
  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? null;
}

/** Tous les retours du créateur connecté, lus ou non, les plus récents d'abord (page « Mes retours »). */
export async function mesReviews(): Promise<Review[]> {
  const moi = await idUtilisateur();
  if (!moi) return [];
  const { data, error } = await supabase
    .from("reviews")
    .select(REVIEW_COLONNES)
    .eq("poster_id", moi)
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw error;
  return (data ?? []).map((r) => mapperReview(r as Review));
}

/** Derniers retours envoyés liés à un post, pour l'aperçu admin (Tests). */
export async function listerReviewsExemples(limite = 25): Promise<Review[]> {
  const { data, error } = await supabase
    .from("reviews")
    .select(REVIEW_COLONNES)
    .not("publie_url", "is", null)
    .order("created_at", { ascending: false })
    .limit(limite);
  if (error) throw error;
  return (data ?? []).map((r) => mapperReview(r as Review));
}

/** Le poster marque une review comme vue (referme le pop-up). */
export async function marquerReviewVue(id: string): Promise<void> {
  const { error } = await supabase
    .from("reviews")
    .update({ seen_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
}

/**
 * Le créateur conteste un retour (« ce retour est faux »), une seule fois, avec
 * son mot s'il en laisse un. L'heure est posée par la base (trigger de 0340).
 */
export async function contesterReview(id: string, commentaire: string): Promise<void> {
  const { error } = await supabase
    .from("reviews")
    .update({ contestee_at: new Date().toISOString(), contestation: commentaire.trim() || null })
    .eq("id", id);
  if (error) throw error;
}

/** Retours contestés (admin), les plus récents d'abord. */
export async function listerReviewsContestees(): Promise<Review[]> {
  const { data, error } = await supabase
    .from("reviews")
    .select(REVIEW_COLONNES)
    .not("contestee_at", "is", null)
    .order("contestee_at", { ascending: false })
    .limit(300);
  if (error) throw error;
  return (data ?? []).map((r) => mapperReview(r as Review));
}

/** Contestations encore à vérifier (compteur du menu admin). */
export async function compterContestationsAVerifier(): Promise<number> {
  const { count, error } = await supabase
    .from("reviews")
    .select("id", { count: "exact", head: true })
    .not("contestee_at", "is", null)
    .is("contestation_verdict", null);
  if (error) throw error;
  return count ?? 0;
}

/** L'admin tranche : le créateur a raison (fondee) ou le retour était juste, avec une réponse facultative. */
export async function trancherContestation(id: string, verdict: VerdictContestation, reponse: string): Promise<void> {
  const { data: auth } = await supabase.auth.getUser();
  const { error } = await supabase
    .from("reviews")
    .update({
      contestation_verdict: verdict,
      contestation_traitee_at: new Date().toISOString(),
      contestation_admin_id: auth.user?.id ?? null,
      contestation_reponse: reponse.trim() || null,
    })
    .eq("id", id);
  if (error) throw error;
}

/** La relecture de l'agent qui a produit ce retour (null pour un retour écrit par l'admin). */
export async function relectureDuRetour(reviewId: string): Promise<(RelectureAuto & { id: string; jour: string }) | null> {
  const { data, error } = await supabase
    .from("relectures_auto")
    .select("id, jour, post_id, statut, defauts, brouillon, remarques, erreur, vues")
    .eq("review_id", reviewId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const r = normaliserRelecture(data as Record<string, unknown>);
  return r ? { ...r, id: String(data.id), jour: String(data.jour) } : null;
}

export interface PostFileReview {
  id: string;
  poster_id: string;
  compte_id: string;
  date_publication_prevue: string | null;
  publie_at: string | null;
  publie_url: string | null;
  source_url: string | null;
  persona_nom: string | null;
  handle_tiktok: string | null;
  avatar_url: string | null;
  poster_prenom: string | null;
  poster_nom: string | null;
  langue: string | null;
  /** Liens des autres posts du même compte ce jour-là (reviewés compris) : repérer un TikTok collé deux fois. */
  autres_liens: string[];
}

function sourceUrlDepuisSujet(row: {
  sujets?: { source_url?: string | null } | { source_url?: string | null }[] | null;
}): string | null {
  const sujet = Array.isArray(row.sujets) ? row.sujets[0] : row.sujets;
  return sujet?.source_url?.trim() || null;
}

function sourceUrlDepuisContenu(row: {
  contenus?: { source_url?: string | null } | { source_url?: string | null }[] | null;
}): string | null {
  const contenu = Array.isArray(row.contenus) ? row.contenus[0] : row.contenus;
  return contenu?.source_url?.trim() || null;
}

type PostFileRow = {
  id: string;
  compte_id: string;
  date_publication_prevue: string | null;
  publie_at: string | null;
  publie_url: string | null;
  sujets?: { source_url?: string | null } | { source_url?: string | null }[] | null;
  comptes?: {
    poster_id: string;
    persona_nom: string | null;
    handle_tiktok: string | null;
    avatar_url: string | null;
    langue: string | null;
    type_compte: string | null;
    ugcv: boolean | null;
    profiles?:
      | { prenom: string | null; nom: string | null }
      | { prenom: string | null; nom: string | null }[]
      | null;
  } | null;
};

/** Slideshows assignés marqués publiés ce jour Paris, hors déjà reviewés / passés. */
export async function listerFileReviewsJour(opts?: {
  jour?: string;
}): Promise<PostFileReview[]> {
  const jour = opts?.jour ?? aujourdhuiParis();
  const { debut, fin } = isoBornesJourParis(jour);
  // Tous les comptes : l'application d'un compte n'est plus un critère (ses
  // labels peuvent servir plusieurs applications) — la review porte sur la
  // publication, pas sur l'application promue.
  // 30/11 : page par page (jusqu'à 890 posts publiés par jour, bientôt plus de 1 000).
  const data = await toutesLesLignes((de, a) =>
    supabase
      .from("posts")
      .select(
        "id, compte_id, date_publication_prevue, publie_at, publie_url, est_test, " +
          "sujets(source_url), " +
          "comptes!inner(poster_id, persona_nom, handle_tiktok, avatar_url, langue, type_compte, ugcv, profiles(prenom, nom))",
      )
      .eq("est_test", false)
      .gte("publie_at", debut)
      .lt("publie_at", fin)
      .order("publie_at", { ascending: true })
      .order("id")
      .range(de, a),
  );
  const rows = data as unknown as PostFileRow[];
  const ids = rows.map((p) => p.id);
  const vus = new Set<string>();
  const sourceParPost = new Map<string, string>();
  const chunk = 80;
  for (let i = 0; i < ids.length; i += chunk) {
    const slice = ids.slice(i, i + chunk);
    const [{ data: deja }, { data: passes }, { data: passages }] = await Promise.all([
      supabase.from("reviews").select("post_id").in("post_id", slice),
      supabase.from("review_passes").select("post_id").in("post_id", slice),
      supabase.from("passages").select("post_id, contenus(source_url)").in("post_id", slice),
    ]);
    for (const r of deja ?? []) if (r.post_id) vus.add(r.post_id as string);
    for (const r of passes ?? []) vus.add(r.post_id as string);
    for (const p of passages ?? []) {
      const pid = p.post_id as string | null;
      const url = sourceUrlDepuisContenu(
        p as { contenus?: { source_url?: string | null } | { source_url?: string | null }[] | null },
      );
      if (pid && url) sourceParPost.set(pid, url);
    }
  }

  // Sur tous les posts du jour, reviewés compris : le doublon peut être déjà traité.
  const autresLiens = liensDesAutresPosts(rows);
  return rows
    .filter((p) => {
      if (vus.has(p.id)) return false;
      return estCompteSlideshowAssigne({
        type_compte: p.comptes?.type_compte ?? null,
        ugcv: Boolean(p.comptes?.ugcv),
      });
    })
    .map((p) => {
      const profil = Array.isArray(p.comptes?.profiles)
        ? p.comptes.profiles[0]
        : p.comptes?.profiles;
      return {
        id: p.id,
        poster_id: p.comptes?.poster_id ?? "",
        compte_id: p.compte_id,
        date_publication_prevue: p.date_publication_prevue ?? null,
        publie_at: p.publie_at ?? null,
        publie_url: p.publie_url ?? null,
        source_url: sourceParPost.get(p.id) ?? sourceUrlDepuisSujet(p),
        persona_nom: p.comptes?.persona_nom ?? null,
        handle_tiktok: p.comptes?.handle_tiktok ?? null,
        avatar_url: p.comptes?.avatar_url ?? null,
        poster_prenom: profil?.prenom ?? null,
        poster_nom: profil?.nom ?? null,
        langue: p.comptes?.langue ?? null,
        autres_liens: autresLiens.get(p.id) ?? [],
      };
    });
}

/** Skip « rien à dire » : le post sort de la file. */
export async function passerPostReview(postId: string): Promise<void> {
  const { data: auth } = await supabase.auth.getUser();
  const { error } = await supabase.from("review_passes").insert({
    post_id: postId,
    admin_id: auth.user?.id ?? null,
  });
  if (error) throw error;
}

/**
 * Relectures automatiques des posts de la file (`relectures_auto`, écrites par
 * le cron de 3 h sur les posts de la veille) : `{ post_id → relecture }`.
 */
export async function listerRelecturesAuto(
  postIds: string[],
): Promise<Record<string, RelectureAuto>> {
  const ids = [...new Set(postIds.filter(Boolean))];
  const out: Record<string, RelectureAuto> = {};
  const chunk = 80;
  for (let i = 0; i < ids.length; i += chunk) {
    const { data, error } = await supabase
      .from("relectures_auto")
      .select("post_id, statut, defauts, brouillon, remarques, erreur, vues")
      .in("post_id", ids.slice(i, i + chunk));
    if (error) throw error;
    for (const row of data ?? []) {
      const r = normaliserRelecture(row as Record<string, unknown>);
      if (r) out[r.post_id] = r;
    }
  }
  return out;
}

/**
 * Fait relire ce post par l'agent tout de suite (bouton « Tester » de la file).
 * Un appel avance la relecture aussi loin qu'il peut (scrape, puis mesure) ;
 * tant que `statut` n'est pas final, il faut rappeler.
 */
export async function testerRelecture(postId: string): Promise<RelectureAuto> {
  const { relecture } = await invoke<{ relecture: Record<string, unknown> }>("relecture-auto", {
    relire: { post_id: postId },
  });
  const r = normaliserRelecture(relecture ?? {});
  if (!r) throw new Error("Réponse de l'agent illisible");
  return r;
}

/** Une relecture vue du banc d'essai : le post, ses deux TikToks, le verdict de l'agent. */
export interface RelectureBanc extends RelectureAuto {
  id: string;
  jour: string;
  origine: "cron" | "test";
  publie_url: string;
  source_url: string | null;
  handle_tiktok: string | null;
  persona_nom: string | null;
  langue: string | null;
  analyse_at: string | null;
  /** Envoi automatique : null (pas traité), « envoye », « envoi en cours », ou la raison du non-envoi. */
  envoi: string | null;
}

/** L'agent envoie-t-il lui-même ses retours (une fois la nuit de relecture finie) ? */
export async function lireEnvoiAutoRelecture(): Promise<boolean> {
  const { data, error } = await supabase.from("reglages").select("valeur").eq("cle", "relecture_envoi_auto").maybeSingle();
  if (error) throw error;
  return (data?.valeur as { actif?: boolean } | null)?.actif === true;
}

export async function ecrireEnvoiAutoRelecture(actif: boolean): Promise<void> {
  await ecrireReglage("relecture_envoi_auto", { actif });
}

/**
 * Les créateurs qu'une nuit d'envoi automatique toucherait : ceux qui ont un
 * brouillon de l'agent la dernière nuit de relecture (un retour chacun au plus).
 */
export async function compterPosteursRelecture(): Promise<number> {
  const { data: dernier, error: errJour } = await supabase
    .from("relectures_auto")
    .select("jour")
    .eq("origine", "cron")
    .order("jour", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (errJour) throw errJour;
  if (!dernier) return 0;
  // 30/11 : page par page (jusqu'à 888 relectures par jour).
  const data = await toutesLesLignes((de, a) =>
    supabase
      .from("relectures_auto")
      .select("poster_id")
      .eq("jour", dernier.jour)
      .eq("origine", "cron")
      .eq("statut", "fait")
      .not("brouillon", "is", null)
      .order("id")
      .range(de, a),
  );
  return new Set(data.map((r) => r.poster_id as string | null).filter(Boolean)).size;
}

/** Combien de jours le banc de relecture propose au plus. */
const JOURS_RELECTURE_MAX = 90;

/** Les jours qui ont des relectures de l'agent, le plus récent d'abord. */
export async function listerJoursRelecture(): Promise<string[]> {
  // 30/11 : `.select("jour").limit(2000)` s'arrêtait à 1 000 lignes (~890 relectures par jour) : seuls les deux
  // derniers jours étaient proposés sur 46. Un jour par requête, du plus récent au plus ancien.
  return valeursDistinctesDecroissantes(async (borne) => {
    let q = supabase.from("relectures_auto").select("jour").not("jour", "is", null);
    if (borne) q = q.lt("jour", borne);
    const { data, error } = await q.order("jour", { ascending: false }).limit(1).maybeSingle();
    return { data: (data?.jour as string | undefined) ?? null, error };
  }, JOURS_RELECTURE_MAX);
}

/** Toutes les relectures d'un jour de publication (lot de test et cron), dans l'ordre d'arrivée. */
export async function listerRelecturesBanc(jour: string): Promise<RelectureBanc[]> {
  // 30/11 : page par page (jusqu'à 888 relectures par jour).
  const data = await toutesLesLignes((de, a) =>
    supabase
      .from("relectures_auto")
      .select(
        "id, post_id, jour, origine, publie_url, statut, defauts, brouillon, remarques, erreur, vues, envoi, analyse_at, created_at, " +
          "passages(contenus(source_url)), comptes(handle_tiktok, persona_nom, langue)",
      )
      .eq("jour", jour)
      .order("created_at", { ascending: true })
      .order("id", { ascending: true })
      .range(de, a),
  );
  const out: RelectureBanc[] = [];
  for (const row of data as unknown as Record<string, unknown>[]) {
    const base = normaliserRelecture(row);
    if (!base) continue;
    const passage = (Array.isArray(row.passages) ? row.passages[0] : row.passages) as
      | { contenus?: { source_url?: string | null } | { source_url?: string | null }[] | null }
      | null
      | undefined;
    const compte = (Array.isArray(row.comptes) ? row.comptes[0] : row.comptes) as
      | { handle_tiktok?: string | null; persona_nom?: string | null; langue?: string | null }
      | null
      | undefined;
    out.push({
      ...base,
      id: row.id as string,
      jour: row.jour as string,
      origine: row.origine === "cron" ? "cron" : "test",
      publie_url: (row.publie_url as string) ?? "",
      source_url: passage ? sourceUrlDepuisContenu(passage) : null,
      handle_tiktok: compte?.handle_tiktok ?? null,
      persona_nom: compte?.persona_nom ?? null,
      langue: compte?.langue ?? null,
      analyse_at: (row.analyse_at as string | null) ?? null,
      envoi: typeof row.envoi === "string" && row.envoi ? row.envoi : null,
    });
  }
  return out;
}

const AVIS_COLONNES = "id, relecture_id, cle, code, verdict, commentaire, detail";

export async function listerAvisRelecture(relectureIds: string[]): Promise<AvisRelecture[]> {
  const ids = [...new Set(relectureIds.filter(Boolean))];
  const out: AvisRelecture[] = [];
  const chunk = 80;
  for (let i = 0; i < ids.length; i += chunk) {
    const { data, error } = await supabase
      .from("relecture_avis")
      .select(AVIS_COLONNES)
      .in("relecture_id", ids.slice(i, i + chunk));
    if (error) throw error;
    for (const row of data ?? []) {
      const a = normaliserAvis(row as Record<string, unknown>);
      if (a) out.push(a);
    }
  }
  return out;
}

/** Pose (ou remplace) le jugement de l'admin sur un point d'une relecture. */
export async function enregistrerAvisRelecture(input: {
  relecture_id: string;
  cle: string;
  code: string;
  verdict: VerdictAvis;
  commentaire?: string | null;
  detail?: string | null;
}): Promise<AvisRelecture> {
  const { data, error } = await supabase
    .from("relecture_avis")
    .upsert(
      {
        relecture_id: input.relecture_id,
        cle: input.cle,
        code: input.code,
        verdict: input.verdict,
        commentaire: input.commentaire?.trim() || null,
        detail: input.detail?.trim() || null,
        maj_at: new Date().toISOString(),
      },
      { onConflict: "relecture_id,cle" },
    )
    .select(AVIS_COLONNES)
    .single();
  if (error) throw error;
  const avis = normaliserAvis(data as Record<string, unknown>);
  if (!avis) throw new Error("Jugement illisible");
  return avis;
}

export async function supprimerAvisRelecture(id: string): Promise<void> {
  const { error } = await supabase.from("relecture_avis").delete().eq("id", id);
  if (error) throw error;
}

type LigneRemarqueCreateur = {
  poster_id: string | null;
  remarque_id: string | null;
  titre: string | null;
  n: number | string | null;
};

/**
 * Remarques génériques déjà envoyées à chaque CRÉATEUR (poster), tous ses
 * comptes TikTok confondus : `{ poster_id → [{ id, titre, n }] }`, la plus
 * fréquente d'abord. Sert à afficher « 3× Texte illisible » dans la file du
 * jour, pour repérer ce qu'on répète à un créateur. Le comptage se fait en SQL
 * (RPC) : la file lit tout l'historique de ses créateurs d'un coup.
 */
export async function compterRemarquesParCreateur(
  posterIds: string[],
): Promise<Record<string, CompteRemarque[]>> {
  const ids = [...new Set(posterIds.filter(Boolean))];
  if (ids.length === 0) return {};
  const { data, error } = await supabase.rpc("compter_remarques_createurs", { p_posters: ids });
  if (error) throw error;
  const out: Record<string, CompteRemarque[]> = {};
  for (const ligne of (data ?? []) as LigneRemarqueCreateur[]) {
    const poster = ligne.poster_id;
    const id = ligne.remarque_id;
    if (!poster || !id) continue;
    const liste = out[poster] ?? (out[poster] = []);
    liste.push({ id, titre: ligne.titre ?? "", n: Number(ligne.n) || 0 });
  }
  return out;
}

export interface ReviewRemarque {
  id: string;
  titre: string;
  corps: string;
  ordre: number;
  video_url: string | null;
  video_path: string | null;
}

const REMARQUE_COLONNES = "id, titre, corps, ordre, video_url, video_path";

function mapperRemarque(row: ReviewRemarque): ReviewRemarque {
  return {
    ...row,
    video_url: row.video_url?.trim() || null,
    video_path: row.video_path?.trim() || null,
  };
}

export async function listerReviewRemarques(): Promise<ReviewRemarque[]> {
  const { data, error } = await supabase
    .from("review_remarques")
    .select(REMARQUE_COLONNES)
    .order("ordre", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data ?? []).map((r) => mapperRemarque(r as ReviewRemarque));
}

export async function creerReviewRemarque(input: {
  titre: string;
  corps: string;
}): Promise<ReviewRemarque> {
  const titre = input.titre.trim();
  const corps = input.corps.trim();
  if (!titre || !corps) throw new Error("titre et corps requis");
  const { data: max, error: maxErr } = await supabase
    .from("review_remarques")
    .select("ordre")
    .order("ordre", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (maxErr) throw maxErr;
  const { data, error } = await supabase
    .from("review_remarques")
    .insert({
      titre,
      corps,
      ordre: (max?.ordre ?? 0) + 10,
    })
    .select(REMARQUE_COLONNES)
    .single();
  if (error) throw error;
  return mapperRemarque(data as ReviewRemarque);
}

export async function majReviewRemarque(
  id: string,
  patch: { titre?: string; corps?: string; ordre?: number },
): Promise<void> {
  const { error } = await supabase.from("review_remarques").update(patch).eq("id", id);
  if (error) throw error;
}

export async function uploaderVideoRemarque(
  remarqueId: string,
  file: File,
): Promise<ReviewRemarque> {
  const path = `reviews/remarques/${remarqueId}/${crypto.randomUUID()}.${extensionVideo(file)}`;
  const { data: ancienne, error: lectureErr } = await supabase
    .from("review_remarques")
    .select("video_path")
    .eq("id", remarqueId)
    .single();
  if (lectureErr) throw lectureErr;
  const { error: upErr } = await supabase.storage.from("medias").upload(path, file, {
    contentType: file.type || "video/mp4",
    upsert: false,
    cacheControl: "3600",
  });
  if (upErr) throw upErr;
  const url = supabase.storage.from("medias").getPublicUrl(path).data.publicUrl;
  const { data, error } = await supabase
    .from("review_remarques")
    .update({ video_url: url, video_path: path })
    .eq("id", remarqueId)
    .select(REMARQUE_COLONNES)
    .single();
  if (error) throw error;
  const vieux = ancienne?.video_path?.trim();
  if (vieux && vieux !== path) {
    await supabase.storage.from("medias").remove([vieux]).catch(() => null);
  }
  return mapperRemarque(data as ReviewRemarque);
}

export async function retirerVideoRemarque(remarqueId: string): Promise<void> {
  const { data, error: lectureErr } = await supabase
    .from("review_remarques")
    .select("video_path")
    .eq("id", remarqueId)
    .single();
  if (lectureErr) throw lectureErr;
  const { error } = await supabase
    .from("review_remarques")
    .update({ video_url: null, video_path: null })
    .eq("id", remarqueId);
  if (error) throw error;
  if (data?.video_path) {
    await supabase.storage.from("medias").remove([data.video_path]).catch(() => null);
  }
}

export async function supprimerReviewRemarque(id: string): Promise<void> {
  const { data } = await supabase
    .from("review_remarques")
    .select("video_path")
    .eq("id", id)
    .maybeSingle();
  const { error } = await supabase.from("review_remarques").delete().eq("id", id);
  if (error) throw error;
  if (data?.video_path) {
    await supabase.storage.from("medias").remove([data.video_path]).catch(() => null);
  }
}

/** Mise en forme + fautes + phrases + traduction anglaise (texte → texte). */
export function ameliorerReview(texte: string) {
  return invoke<{ texte: string }>("ameliorer-review", { texte });
}

/** Lien TikTok court → URL canonique + id + miniature (aperçu admin). */
export function resoudreTiktok(url: string) {
  return invoke<{ url: string; id: string | null; thumbnail: string | null }>("resoudre-tiktok", {
    url,
  });
}

/** Crée un recruteur (hiring manager) avec une ou plusieurs langues gérées
 *  (admin). Il pourra créer des créateurs dans chacune de ces langues. */
export function creerRecruteur(input: {
  prenom: string;
  nom: string;
  /** @deprecated préfère `langues` */
  langue?: string;
  langues?: string[];
}) {
  const langues =
    input.langues?.filter(Boolean) ??
    (input.langue ? [input.langue] : []);
  return invoke<{ userId: string; email: string }>("manage-users", {
    action: "create",
    role: "hiring_manager",
    prenom: input.prenom,
    nom: input.nom,
    password: "12345678",
    langue: langues[0],
    langues,
  });
}

/** Enregistre le lien de la conversation Upwork d'un poster (admin). */
export async function majUpwork(userId: string, url: string): Promise<void> {
  const { error } = await supabase
    .from("profiles")
    .update({ upwork_url: url.trim() || null })
    .eq("id", userId);
  if (error) throw error;
}

/** Change le nom complet d'un poster (premier mot = prénom, le reste = nom). L'email de connexion ne change pas. */
export function renommerPoster(userId: string, nomComplet: string) {
  return invoke<{ ok: boolean; prenom: string; nom: string }>("manage-users", {
    action: "renommer",
    userId,
    nom_complet: nomComplet,
  });
}

/** Liens Upwork et email perso d'un poster (0358), saisis à sa création ou dans sa fiche. */
export interface ContactPoster {
  upwork_url: string | null;
  upwork_contrat_url: string | null;
  email_perso: string | null;
}

/** Même contrôle que le serveur (`contact_poster.ts`) et la contrainte `profiles_email_perso_format`. */
export function emailPersoValide(email: string): boolean {
  const e = email.trim();
  return !e || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);
}

/** Le lien du contrat : vide, ou un lien upwork.com (même contrôle que poster_maj_contact, 0400). */
/** Prompt 21, A5 : accueil automatique sur « on » et ce contrat déjà accueilli → l'OS crée le posteur lui-même. */
export async function contratAccueilliAuto(url: string): Promise<boolean> {
  const { data, error } = await supabase.rpc("accueil_contrat_auto", { p_url: url });
  if (error) throw error;
  return data === true;
}

export function contratUpworkValide(url: string): boolean {
  const u = url.trim();
  return !u || /^https?:\/\/([a-z0-9-]+\.)*upwork\.com\//i.test(u);
}

/** À la création : le lien du contrat obligatoire ; l'email perso facultatif, mais lisible s'il est rempli (29 oct.). */
export function contactCreationComplet(c: { upwork_contrat_url: string; email_perso: string }): boolean {
  return (
    Boolean(c.upwork_contrat_url.trim()) &&
    contratUpworkValide(c.upwork_contrat_url) &&
    emailPersoValide(c.email_perso)
  );
}

/** Contact d'un poster par sa HM (ou l'admin, le Head of Ops) : poster_maj_contact (0400). */
export async function majContactPosterHm(posterId: string, c: { upwork_url: string; upwork_contrat_url: string; email_perso: string }): Promise<void> {
  const { error } = await supabase.rpc("poster_maj_contact", {
    p_poster: posterId,
    p_upwork_url: c.upwork_url,
    p_contrat_url: c.upwork_contrat_url,
    p_email_perso: c.email_perso,
  });
  if (error) throw error;
}

/** Enregistre les liens Upwork et l'email perso d'un poster (fiche admin). Vide = effacé. */
export async function majContactPoster(userId: string, contact: Partial<ContactPoster>): Promise<void> {
  const patch: Partial<ContactPoster> = {};
  for (const [cle, valeur] of Object.entries(contact) as Array<[keyof ContactPoster, string | null]>) {
    const v = (valeur ?? "").trim();
    patch[cle] = v ? (cle === "email_perso" ? v.toLowerCase() : v) : null;
  }
  if (!Object.keys(patch).length) return;
  const { error } = await supabase.from("profiles").update(patch).eq("id", userId);
  if (error) throw error;
}

/** Les champs de contact remplis, pour le corps de `manage-users` (create). */
export function corpsContactPoster(contact: Partial<ContactPoster>): Partial<ContactPoster> {
  const corps: Partial<ContactPoster> = {};
  for (const [cle, valeur] of Object.entries(contact) as Array<[keyof ContactPoster, string | null]>) {
    const v = (valeur ?? "").trim();
    if (v) corps[cle] = v;
  }
  return corps;
}

/**
 * Rattache un créateur à un recruteur (admin, Head of Ops ; RLS `is_admin`).
 * `null` = sans recruteur. Ses comptes, posts et stats suivent : tout se lit
 * par `manager_id`.
 */
export async function majRecruteur(posterId: string, managerId: string | null): Promise<void> {
  const { error } = await supabase
    .from("profiles")
    .update({ manager_id: managerId })
    .eq("id", posterId);
  if (error) throw error;
}

/** Coût mensuel (€) d'un créateur/recruteur, saisi par l'admin (null = vide). */
export async function majCoutMensuel(userId: string, montant: number | null): Promise<void> {
  const { error } = await supabase
    .from("profiles")
    .update({ cout_mensuel: montant })
    .eq("id", userId);
  if (error) throw error;
}

export interface MonCompte {
  id: string;
  type_compte: TypeCompte;
  persona_nom: string | null;
  persona_bio: string | null;
  handle_tiktok: string | null;
  handle_instagram: string | null;
  /** Compte du pod 3 : vidéos uniquement, publiées sur TikTok ET Instagram. */
  videos_uniquement: boolean;
  avatar_url: string | null;
  langue: string;
  /** Marché du compte (0278) : fuseau de l'échéance de publication (0304). */
  pays: string | null;
  warmup_started_at: string | null;
  warmup_ends_at: string | null;
}

/** Tous les comptes du poster connecté (RLS : ses lignes seulement). */
export async function mesComptes(): Promise<MonCompte[]> {
  const { data, error } = await supabase
    .from("comptes")
    .select(
      "id, type_compte, persona_nom, persona_bio, handle_tiktok, handle_instagram, videos_uniquement, avatar_url, langue, pays, warmup_started_at, warmup_ends_at",
    )
    .eq("is_active", true)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return ((data ?? []) as Array<Omit<MonCompte, "type_compte"> & { type_compte?: string }>).map(
    (c) => ({
      ...c,
      type_compte: normaliserTypeCompte(c.type_compte),
    }),
  );
}

/** Premier compte perso (rétrocompat calendrier / warmup). */
export async function monCompte(): Promise<MonCompte | null> {
  const liste = await mesComptes();
  return comptePrincipal(liste) ?? null;
}

/** Le poster met à jour le @ d'un de ses comptes. */
export async function majMonHandle(handle: string, compteId?: string): Promise<void> {
  const { error } = await supabase.rpc("maj_mon_handle", {
    nouveau: handle,
    cible: compteId ?? null,
  });
  if (error) throw error;
}

/** Le poster met à jour le @ Instagram d'un de ses comptes (pod 3). */
export async function majMonHandleInstagram(handle: string, compteId?: string): Promise<void> {
  const { error } = await supabase.rpc("maj_mon_handle_instagram", {
    nouveau: handle,
    cible: compteId ?? null,
  });
  if (error) throw error;
}

export function ajouterCompte(input: {
  posterId: string;
  type_compte: TypeCompte;
  langue: string;
  posts_par_jour?: number;
  handle_tiktok?: string;
  tiktok_email?: string;
  tiktok_password?: string;
  tiktok_2fa_note?: string;
  notes_hm?: string;
  persona_nom?: string;
  /**
   * Marché du compte (ISO-3166-1 alpha-2). À n'envoyer que quand la langue ne
   * le désigne pas (en, ar, es-419, ru) : sinon le trigger
   * `comptes_pays_defaut` le déduit, et deux sources de vérité finissent par
   * diverger. Voir paysAEnvoyer() dans ChampPaysCompte.
   */
  pays?: string;
} & OptionsApplicationsCompte) {
  return invoke<{
    ok: boolean;
    compteId?: string;
    compte?: { id: string; persona?: boolean };
  }>("manage-users", {
    action: "ajouter_compte",
    userId: input.posterId,
    type_compte: input.type_compte,
    langue: input.langue,
    ...(input.posts_par_jour != null
      ? { posts_par_jour: normaliserPostsParJour(Number(input.posts_par_jour)) }
      : {}),
    handle_tiktok: input.handle_tiktok ?? "",
    tiktok_email: input.tiktok_email ?? "",
    tiktok_password: input.tiktok_password ?? "",
    tiktok_2fa_note: input.tiktok_2fa_note ?? "",
    notes_hm: input.notes_hm ?? "",
    persona_nom: input.persona_nom ?? "",
    ...(input.pays ? { pays: input.pays } : {}),
    ...corpsApplicationsCompte(input),
  });
}

/** Rattache un compte TikTok existant à un autre créateur (même id, rien n'est recréé). */
export async function deplacerCompte(input: {
  compteId: string;
  destPosterId: string;
}): Promise<{ ok: boolean; compteId: string; poster_id: string; depuis?: string }> {
  const { data, error } = await supabase.rpc("deplacer_compte", {
    p_compte_id: input.compteId,
    p_dest_poster_id: input.destPosterId,
  });
  if (error) throw new Error(error.message);
  return {
    ok: true,
    compteId: (data as string) || input.compteId,
    poster_id: input.destPosterId,
  };
}

export function ajouterCompteCm(input: {
  posterId: string;
  langue: string;
  tiktok_email: string;
  tiktok_password: string;
  tiktok_2fa_note?: string;
  notes_hm?: string;
  handle_tiktok?: string;
  persona_nom?: string;
}) {
  return ajouterCompte({ ...input, type_compte: "cm" });
}

export function majIdentifiantsCm(input: {
  compteId: string;
  tiktok_email: string;
  tiktok_password: string;
  tiktok_2fa_note?: string;
  notes_hm?: string;
}) {
  return invoke<{ ok: boolean }>("manage-users", {
    action: "maj_identifiants_cm",
    compteId: input.compteId,
    tiktok_email: input.tiktok_email,
    tiktok_password: input.tiktok_password,
    tiktok_2fa_note: input.tiktok_2fa_note ?? "",
    notes_hm: input.notes_hm ?? "",
  });
}

export async function lireIdentifiantsCm(
  compteId: string,
): Promise<CompteIdentifiants | null> {
  const { data, error } = await supabase
    .from("compte_identifiants")
    .select(
      "compte_id, tiktok_email, tiktok_password, tiktok_2fa_note, notes_hm, renseigne_at, vu_par_poster_at",
    )
    .eq("compte_id", compteId)
    .maybeSingle();
  if (error) throw error;
  return (data as CompteIdentifiants) ?? null;
}

/** Le poster met à jour SON lien de conversation Upwork depuis son espace. */
export async function majMonUpwork(url: string): Promise<void> {
  const { error } = await supabase.rpc("maj_mon_upwork", { nouveau: url });
  if (error) throw error;
}

export interface EtatOnboarding {
  /** Parcours terminé : on ne montre plus rien. */
  vu: boolean;
  /** Dernier écran atteint, pour reprendre où on en était. */
  etape: number;
}

/**
 * Où en est le poster dans son accueil ? `vu` à vrai = terminé, rien à
 * afficher. Sinon `etape` dit par quel écran reprendre.
 */
export async function etatOnboarding(): Promise<EtatOnboarding> {
  const { data: sess } = await supabase.auth.getUser();
  const uid = sess.user?.id;
  if (!uid) return { vu: true, etape: 0 };
  const { data, error } = await supabase
    .from("profiles")
    .select("onboarding_vu_at, onboarding_en_boucle, onboarding_etape")
    .eq("id", uid)
    .maybeSingle();
  if (error) throw error;
  // Profil de test : vu seulement pour CETTE connexion, donc revu à la
  // suivante — et toujours repris depuis le premier écran, sinon on ne
  // reteste jamais le début.
  if (data?.onboarding_en_boucle) {
    return { vu: lireVuConnexion(cleVuConnexion(sess.user)), etape: 0 };
  }
  return {
    vu: Boolean(data?.onboarding_vu_at),
    etape: Number(data?.onboarding_etape ?? 0),
  };
}

/**
 * Mémorise l'écran atteint. Jamais bloquant : perdre la progression fait
 * recommencer le parcours, ce qui est désagréable mais pas grave — alors
 * qu'une erreur remontée ici bloquerait un créateur sur son accueil.
 */
/**
 * Le créateur connecté vient-il du site (cohorte Ruul, sans HM) ? Rend aussi
 * l'adresse à utiliser sur Ruul. Aucune ligne = recruté par un HM.
 */
export async function lireCohorteAccueil(): Promise<ContexteAccueil> {
  const { data, error } = await supabase.rpc("hub_ma_cohorte");
  if (error) {
    console.warn(`[onboarding] cohorte non lue : ${error.message}`);
    return { cohorteRuul: false, emailRuul: null };
  }
  const ligne = (Array.isArray(data) ? data[0] : data) as {
    cohorte_ruul?: boolean;
    email_ruul?: string | null;
    prenom_legal?: string | null;
    nom_legal?: string | null;
    debut_le?: string | null;
  } | null;
  return {
    cohorteRuul: Boolean(ligne?.cohorte_ruul),
    emailRuul: ligne?.email_ruul ?? null,
    identite: ligne?.prenom_legal && ligne?.nom_legal ? { prenom: ligne.prenom_legal, nom: ligne.nom_legal } : null,
    debutLe: ligne?.debut_le ?? null,
  };
}

/**
 * Posters de la cohorte Ruul (venus du site) → HM de la zone de leur pays
 * (null s'il n'est pas connu). Lecture admin (RLS de `hub_posteurs`).
 */
export async function lireZonesCohorteRuul(): Promise<Map<string, string | null>> {
  // 30/11 : page par page (671 posteurs Ruul, 655 arrivés en 30 jours : bientôt plus de 1 000).
  let data: { profile_id: string | null; hm_zone_id: string | null }[];
  try {
    data = await toutesLesLignes((de, a) =>
      supabase
        .from("hub_posteurs")
        .select("profile_id, hm_zone_id")
        .eq("statut", "cree")
        .order("hub_id")
        .range(de, a),
    );
  } catch (error) {
    console.warn(`[posters] cohorte Ruul non lue : ${(error as { message?: string })?.message ?? String(error)}`);
    return new Map();
  }
  return new Map(
    data
      .filter((r) => r.profile_id)
      .map((r) => [r.profile_id as string, r.hm_zone_id]),
  );
}

/** Cohorte Ruul : le prénom et le nom de la pièce d'identité, pour l'ajout dans Ruul. */
export async function enregistrerIdentiteRuul(prenom: string, nom: string): Promise<void> {
  const { error } = await supabase.rpc("hub_enregistrer_identite", { p_prenom: prenom, p_nom: nom });
  if (error) throw new Error(error.message);
}

export async function enregistrerOnboardingEtape(etape: number): Promise<void> {
  const { error } = await supabase.rpc("enregistrer_onboarding_etape", { etape });
  if (error) console.warn(`[onboarding] étape ${etape} non enregistrée : ${error.message}`);
}

/** Clé « vu pour cette connexion » : change à chaque connexion (last_sign_in_at). */
function cleVuConnexion(user: { id: string; last_sign_in_at?: string | null } | null): string | null {
  return user ? `onboarding-vu:${user.id}:${user.last_sign_in_at ?? ""}` : null;
}

function lireVuConnexion(cle: string | null): boolean {
  if (!cle) return true;
  try {
    return window.localStorage.getItem(cle) === "1";
  } catch {
    return false;
  }
}

/** Marque la vidéo d'onboarding comme vue (le pop-up ne réapparaîtra plus). */
export async function marquerOnboardingVu(): Promise<void> {
  const { error } = await supabase.rpc("marquer_onboarding_vu");
  if (error) throw error;
  const { data: sess } = await supabase.auth.getUser();
  const cle = cleVuConnexion(sess.user);
  try {
    if (cle) window.localStorage.setItem(cle, "1");
  } catch {
    // Stockage indisponible : le pop-up réapparaîtra, sans gravité pour un profil de test.
  }
}

/** Le lien Upwork du poster connecté (sur sa propre ligne profiles). */
export async function monUpwork(): Promise<string | null> {
  const { data: sess } = await supabase.auth.getUser();
  const uid = sess.user?.id;
  if (!uid) return null;
  const { data, error } = await supabase
    .from("profiles")
    .select("upwork_url")
    .eq("id", uid)
    .maybeSingle();
  if (error) throw error;
  return (data?.upwork_url as string | null) ?? null;
}

export function creerPoster(input: {
  prenom: string;
  nom: string;
  password: string;
  langue?: string;
  /** perso (défaut si langue) | cm | aucun */
  type_compte?: TypeCompte | "aucun";
  /** Quota d'assignation journalier (1–3). Défaut 2 côté Edge. */
  posts_par_jour?: number;
  handle_tiktok?: string;
  tiktok_email?: string;
  tiktok_password?: string;
  tiktok_2fa_note?: string;
  /** Voir `ajouterCompte` : uniquement quand la langue ne tranche pas. */
  pays?: string;
  /** Liens Upwork et email perso (0358) : envoyés seulement s'ils sont remplis. */
  contact?: Partial<ContactPoster>;
} & OptionsApplicationsCompte) {
  return invoke<{
    userId: string;
    email: string;
    /** 31/10 : le mot de passe unique de la recrue (rendu par la création). */
    password?: string;
    type_compte?: TypeCompte | null;
    compte: {
      id: string;
      type_compte?: string;
      reference: string | null;
      persona: boolean;
      labelId: string | null;
    } | null;
  }>("manage-users", {
    action: "create",
    prenom: input.prenom,
    nom: input.nom,
    password: input.password,
    langue: resoudrePremierCompte(input.type_compte, input.langue) === "aucun"
      ? ""
      : (input.langue ?? ""),
    type_compte: resoudrePremierCompte(input.type_compte, input.langue),
    ...(input.posts_par_jour != null
      ? { posts_par_jour: normaliserPostsParJour(Number(input.posts_par_jour)) }
      : {}),
    handle_tiktok: input.handle_tiktok ?? "",
    tiktok_email: input.tiktok_email ?? "",
    tiktok_password: input.tiktok_password ?? "",
    tiktok_2fa_note: input.tiktok_2fa_note ?? "",
    ...(input.pays ? { pays: input.pays } : {}),
    ...corpsContactPoster(input.contact ?? {}),
    ...corpsApplicationsCompte(input),
  });
}

/**
 * Démarre le warmup d'un compte (créateur sur son compte, ou admin). Prompt 25
 * MAJ : avec `handle` (le @ tapé par la recrue), l'OS le lit d'abord sur
 * TikTok ; introuvable → `{ ok: false, error: "compte_introuvable" }` et le
 * warm-up ne démarre pas.
 */
export function demarrerWarmup(compteId: string, handle?: string) {
  return invoke<{
    ok: boolean;
    error?: "compte_introuvable" | "handle_invalide" | string;
    handle?: string;
    deja?: boolean;
    warmup_started_at?: string;
    warmup_ends_at?: string;
    heures?: number;
    verification?: { statut: "trouve" | "illisible"; handle: string };
  }>("manage-users", {
    action: "start_warmup",
    compteId,
    ...(handle !== undefined ? { handle } : {}),
  });
}

/** Admin : coupe le timer warmup — compte immédiatement actif. */
export function skipWarmup(compteId: string) {
  return invoke<{
    ok: boolean;
    warmup_started_at: string;
    warmup_ends_at: string;
  }>("manage-users", {
    action: "skip_warmup",
    compteId,
  });
}

/** Langues distinctes des comptes de référence actifs (pour le hiring manager
 *  et l'admin : on ne propose que des langues qui ont de la matière). */
/** Langues proposées pour un poster = langues CIBLES supportées (ce dans quoi il
 *  publie), pas les langues des comptes sources. Un slideshow source stocké est
 *  re-traduit vers n'importe laquelle de ces langues. */
export async function listerLanguesReference(): Promise<string[]> {
  return [...LANGUES_CIBLES];
}

/** Définit LE rôle d'un utilisateur (admin uniquement, via RLS). On remplace :
 *  un utilisateur a un seul rôle à la fois dans notre modèle.
 *  À la promotion en recruteur, `langues` (ou `nationalite` seule) fixe les
 *  langues dans lesquelles il pourra créer des créateurs. */
export async function definirRole(
  userId: string,
  role: Role,
  nationalite?: string,
  langues?: string[],
): Promise<void> {
  const { error: delErr } = await supabase.from("user_roles").delete().eq("user_id", userId);
  if (delErr) throw delErr;
  const { error } = await supabase.from("user_roles").insert({ user_id: userId, role });
  if (error) throw error;

  if (estRoleManager(role)) {
    const ensemble = [
      ...new Set(
        (langues?.filter(Boolean) ?? (nationalite ? [nationalite] : [])).map((l) =>
          l.toLowerCase(),
        ),
      ),
    ];
    if (ensemble.length > 0) {
      const { error: langErr } = await supabase
        .from("profiles")
        .update({ langues: ensemble, nationalite: ensemble[0] ?? null })
        .eq("id", userId);
      if (langErr) throw langErr;
      return;
    }
  }

  if (nationalite !== undefined) {
    const { error: natErr } = await supabase
      .from("profiles")
      .update({ nationalite: nationalite || null })
      .eq("id", userId);
    if (natErr) throw natErr;
  }
}

export interface SlideApercu {
  position: number;
  texte_original: string | null;
  url_propre: string | null;
  url_brute: string | null;
}

/** Les slides d'un sujet DANS L'ORDRE, avec l'image nettoyée + l'image d'origine
 *  (avec texte) + le texte : c'est le slideshow stocké, prêt à re-traduire. */
export async function apercuSujet(sujetId: string): Promise<SlideApercu[]> {
  const { data: sujet, error } = await supabase
    .from("sujets")
    .select("structure_slides")
    .eq("id", sujetId)
    .single();
  if (error) throw error;
  const slides = (sujet?.structure_slides ?? []) as Array<{
    position: number;
    texte_original: string | null;
    raw_url: string | null;
    media_id: string | null;
  }>;

  const mediaIds = slides.map((s) => s.media_id).filter(Boolean) as string[];
  const urlParMedia = new Map<string, string>();
  if (mediaIds.length > 0) {
    const { data: medias } = await supabase
      .from("media_library")
      .select("id, url")
      .in("id", mediaIds);
    for (const m of medias ?? []) urlParMedia.set(m.id as string, m.url as string);
  }

  return slides
    .slice()
    .sort((a, b) => a.position - b.position)
    .map((s) => ({
      position: s.position,
      texte_original: s.texte_original,
      url_propre: s.media_id ? urlParMedia.get(s.media_id) ?? null : null,
      url_brute: s.raw_url ?? null,
    }));
}

export interface PostReproduisible {
  id: string;
  source_url: string | null;
  /** Le hook = texte de la 1ʳᵉ photo (OCR). Sert de titre sur la page. */
  hook: string | null;
  vues: number | null;
  pertinence_score: number | null;
  reference_id: string | null;
  reference_handle: string | null;
  langue: string;
  /** URLs des visuels dans l'ordre (nettoyée si dispo, sinon brute) pour l'aperçu. */
  apercus: string[];
  /** Pas encore nettoyé (lien ajouté à la main, nettoyage en cours). */
  en_preparation: boolean;
  created_at: string;
}

/**
 * Les « posts reproduisibles » : sujets préparés et retenus (pertinents + assez
 * performants), prêts à être reproduits. Un appel unique résout les visuels.
 */
export async function listerReproduisibles(): Promise<PostReproduisible[]> {
  const { data: sujets, error } = await supabase
    .from("sujets")
    .select(
      "id, source_url, vues, pertinence_score, pertinence_raison, preparation_statut, langue, created_at, structure_slides, compte_reference_id, comptes_reference(handle_tiktok)",
    )
    .in("statut", ["retenu", "utilise"])
    .order("vues", { ascending: false, nullsFirst: false });
  if (error) throw error;

  // On montre TOUT ce qui est retenu (pertinent + performant), aperçu brut, SANS
  // attendre le nettoyage : le stock, c'est le catalogue de TikToks à reproduire.
  // Le nettoyage (retrait du texte) ne sert qu'AU MOMENT de reproduire, pas pour
  // figurer au stock. Un badge « en préparation » signale ceux pas encore nettoyés.
  return (sujets ?? []).map((s) => {
    const slides = ((s.structure_slides ?? []) as SujetSlide[]).slice().sort((a, b) => a.position - b.position);
    // Aperçu = les images D'ORIGINE du TikTok (raw_url), pas les versions
    // nettoyées : un « post reproduisible », c'est le TikTok source qu'on décide
    // de reproduire — on veut le voir tel qu'il est, avec son texte.
    const apercus = slides.map((sl) => sl.raw_url).filter(Boolean) as string[];
    const ref = (s as { comptes_reference?: { handle_tiktok?: string } }).comptes_reference;
    return {
      id: s.id,
      source_url: s.source_url,
      hook: slides[0]?.texte_original ?? null,
      vues: s.vues,
      pertinence_score: s.pertinence_score,
      reference_id: (s as { compte_reference_id?: string | null }).compte_reference_id ?? null,
      reference_handle: ref?.handle_tiktok ?? null,
      langue: s.langue,
      apercus,
      en_preparation: (s as { preparation_statut?: string }).preparation_statut !== "done",
      created_at: s.created_at,
    };
  });
}

// --- Documents (guides, FAQ) -------------------------------------------------

export interface DocumentEditable {
  id: string;
  cle: string;
  /** Version française (défaut). */
  titre: string;
  contenu: string;
  /** Version anglaise (le viewer retombe sur le français si vide). */
  titre_en: string | null;
  contenu_en: string | null;
  audience: "manager" | "poster" | "all";
  ordre: number;
  updated_at: string;
}

/** Documents visibles par l'appelant (RLS : admin tout, manager/poster les leurs). */
export async function listerDocuments(): Promise<DocumentEditable[]> {
  const { data, error } = await supabase
    .from("documents")
    .select("*")
    .order("audience")
    .order("ordre");
  if (error) throw error;
  return (data ?? []) as DocumentEditable[];
}

export async function lireDocument(cle: string): Promise<DocumentEditable | null> {
  const { data, error } = await supabase
    .from("documents")
    .select("*")
    .eq("cle", cle)
    .maybeSingle();
  if (error) throw error;
  return (data as DocumentEditable) ?? null;
}

/** Traduit un document FR → EN (HTML préservé) sans l'enregistrer : le front
 *  remplit les champs anglais, l'admin relit puis sauvegarde. Évite de tout
 *  rédiger deux fois. */
export const traduireDocument = (titre: string, contenu: string) =>
  invoke<{ titre_en: string; contenu_en: string }>("traduire-doc", { titre, contenu });

/** Édition d'un document (admin uniquement via RLS). */
export async function majDocument(
  id: string,
  patch: { titre?: string; contenu?: string; titre_en?: string | null; contenu_en?: string | null },
): Promise<void> {
  const { error } = await supabase
    .from("documents")
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
}

/** Suppression définitive, historique compris : admin et Head of Ops seulement. */
export function supprimerPoster(userId: string) {
  return invoke("manage-users", { action: "delete", userId });
}

/** Désactive (ou réactive) un créateur ET ses comptes : désactivé, il ne reçoit plus de posts. */
export function activerPoster(userId: string, actif: boolean) {
  return invoke("manage-users", { action: "activer", userId, actif });
}

// --- Bibliothèque -----------------------------------------------------------

export async function listerMedias(compteReferenceId?: string): Promise<Media[]> {
  // La bibliothèque ne montre QUE les photos nettoyées (propre/) : une image à
  // texte n'est pas un visuel utilisable, elle n'a rien à y faire. Les brut
  // restent en base pour le banc de test et comme source de nettoyage, mais pas
  // ici. C'est aussi ce qui garantit qu'un remplacement pioche une photo propre.
  let query = supabase
    .from("media_library")
    .select("*")
    .like("storage_path", "propre/%")
    .order("created_at", { ascending: false })
    .limit(200);
  if (compteReferenceId) query = query.eq("compte_reference_id", compteReferenceId);

  const { data, error } = await query;
  if (error) throw error;
  return data as Media[];
}

export type GroupeBiblio = {
  label: Label | null;
  medias: Media[];
};

export const BIBLIO_PAGE_SIZE = 100;

export type PageBiblio = {
  medias: Media[];
  /** Groupes pour l'affichage (labels des médias de la page). */
  groupes: GroupeBiblio[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

/** Regroupe une page de médias par leurs labels (pour l'UI). */
async function grouperMediasParLabels(medias: Media[]): Promise<GroupeBiblio[]> {
  if (medias.length === 0) return [];
  const byId = new Map(medias.map((m) => [m.id, m]));
  const ids = medias.map((m) => m.id);

  const { data: liens, error } = await supabase
    .from("media_labels")
    .select("media_id, label_id, labels(*)")
    .in("media_id", ids);
  if (error) throw error;

  const parLabel = new Map<string, { label: Label; medias: Media[] }>();
  const vus = new Set<string>();

  for (const row of liens ?? []) {
    const r = row as unknown as {
      media_id: string;
      label_id: string;
      labels: Label | null;
    };
    const media = byId.get(r.media_id);
    if (!media || !r.labels) continue;
    vus.add(media.id);
    let g = parLabel.get(r.label_id);
    if (!g) {
      g = { label: r.labels, medias: [] };
      parLabel.set(r.label_id, g);
    }
    if (!g.medias.some((m) => m.id === media.id)) g.medias.push(media);
  }

  const groupes: GroupeBiblio[] = [...parLabel.values()]
    .map((g) => ({
      label: g.label,
      medias: g.medias.sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      ),
    }))
    .sort((a, b) => (a.label?.nom ?? "").localeCompare(b.label?.nom ?? "", "fr"));

  const sans = medias.filter((m) => !vus.has(m.id));
  if (sans.length > 0) groupes.push({ label: null, medias: sans });

  return groupes;
}

/**
 * Bibliothèque paginée (100 / page) — ne charge que la page demandée.
 * Filtre optionnel par label via `media_labels`.
 */
export async function listerBibliothequePage(opts?: {
  labelId?: string;
  page?: number;
  pageSize?: number;
}): Promise<PageBiblio> {
  const pageSize = opts?.pageSize ?? BIBLIO_PAGE_SIZE;
  const page = Math.max(1, opts?.page ?? 1);
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let medias: Media[] = [];
  let total = 0;

  if (opts?.labelId) {
    const q = supabase
      .from("media_library")
      .select("*, media_labels!inner(label_id)", { count: "exact" })
      .eq("media_labels.label_id", opts.labelId)
      .like("storage_path", "propre/%")
      .order("created_at", { ascending: false })
      .range(from, to);
    const { data, error, count } = await q;
    if (error) throw error;
    // deno-lint-ignore no-explicit-any
    medias = ((data ?? []) as any[]).map(({ media_labels: _ml, ...m }) => m as Media);
    total = count ?? 0;
  } else {
    const q = supabase
      .from("media_library")
      .select("*", { count: "exact" })
      .like("storage_path", "propre/%")
      .order("created_at", { ascending: false })
      .range(from, to);
    const { data, error, count } = await q;
    if (error) throw error;
    medias = (data ?? []) as Media[];
    total = count ?? 0;
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const groupes = await grouperMediasParLabels(medias);

  return { medias, groupes, total, page, pageSize, totalPages };
}

/**
 * @deprecated Préférer `listerBibliothequePage` (pagination).
 * Bibliothèque groupée par label — charge tout (lourd).
 */
export async function listerBibliothequeParLabels(labelId?: string): Promise<GroupeBiblio[]> {
  const page = await listerBibliothequePage({
    labelId,
    page: 1,
    pageSize: 10_000,
  });
  return page.groupes;
}

// --- Posts ------------------------------------------------------------------

export async function listerPosts(compteId?: string): Promise<Post[]> {
  let query = supabase
    .from("posts")
    .select("*")
    .order("date_publication_prevue", { ascending: false, nullsFirst: false })
    .limit(200);
  if (compteId) query = query.eq("compte_id", compteId);

  const { data, error } = await query;
  if (error) throw error;
  return data as Post[];
}

export async function lirePost(id: string): Promise<Post | null> {
  const { data } = await supabase.from("posts").select("*").eq("id", id).single();
  return (data as Post) ?? null;
}

/**
 * Pod du contenu de ce post (0347), null pour un post importé. Ses « photos
 * d'origine » sont alors des slides d'inspiration, pas l'original du post.
 */
export async function podDuPost(postId: string): Promise<string | null> {
  const { data, error } = await supabase.rpc("pod_du_post", { p_post_id: postId });
  if (error) throw error;
  return (data as string | null) ?? null;
}

export async function listerSlides(postId: string): Promise<PostSlide[]> {
  const { data, error } = await supabase
    .from("post_slides")
    // storage_path distingue une photo nettoyée (`propre/…`) d'un original
    // gardé faute de nettoyage (`brut/…`), qui porte encore son texte.
    // upscale_le : badge / forcer re-upscale depuis le détail post.
    // texte_restant : une photo `propre/` signalée encore écrite n'est pas propre.
    .select("*, media_library(url, storage_path, upscale_le, texte_restant)")
    .eq("post_id", postId)
    .order("position");
  if (error) throw error;
  return data as PostSlide[];
}

/** Réordonne en réécrivant les positions ; l'ordre visuel du poster fait foi. */
export async function reordonnerSlides(slides: PostSlide[]): Promise<void> {
  for (const [index, slide] of slides.entries()) {
    const { error } = await supabase
      .from("post_slides")
      .update({ position: index + 1 })
      .eq("id", slide.id);
    if (error) throw error;
  }
}

/**
 * L'autre slideshow du compte qui porte déjà ce lien, après un refus
 * LIEN_DEJA_UTILISE : le créateur a souvent collé le lien sur le mauvais des
 * deux posts du jour (Fatma, 19/10) et reste bloqué sur le bon. On lui donne le
 * chemin vers l'autre pour qu'il y corrige le lien. Null si introuvable.
 */
export async function autrePostAvecLien(
  compteId: string,
  postId: string,
  lien: string,
): Promise<string | null> {
  const idTiktok = idTiktokDepuisUrl(lien);
  let q = supabase
    .from("posts")
    .select("id")
    .eq("compte_id", compteId)
    .neq("id", postId)
    .not("publie_url", "is", null);
  q = idTiktok ? q.like("publie_url", `%/${idTiktok}%`) : q.eq("publie_url", lien);
  const { data, error } = await q.limit(1);
  if (error) return null;
  return (data?.[0]?.id as string | undefined) ?? null;
}

export async function majPost(id: string, patch: Partial<Post>): Promise<void> {
  if (patch.statut === "publie" && !String(patch.publie_url ?? "").trim()) {
    throw new Error("Lien TikTok obligatoire pour marquer comme publié");
  }
  // On relit `publie_at` : le trigger `posts_exiger_delai_entre_publications`
  // le RÉÉCRIT à now() côté serveur pour les non-admins, sinon l'horodatage
  // serait celui du navigateur et le délai minimum se contournerait en
  // envoyant une date ancienne. Sans cette relecture, le miroir ci-dessous
  // recopierait la valeur du client et les deux tables divergeraient.
  const { data: stocke, error } = await supabase
    .from("posts")
    .update(patch)
    .eq("id", id)
    .select("publie_at")
    .maybeSingle();
  if (error) throw error;

  // Miroir v-next : un passage lié doit suivre statut / lien TikTok (scoring).
  if (
    patch.statut !== undefined ||
    patch.publie_url !== undefined ||
    patch.publie_at !== undefined
  ) {
    const miroir: Record<string, unknown> = {};
    if (patch.statut !== undefined) miroir.statut = patch.statut;
    if (patch.publie_url !== undefined) miroir.publie_url = patch.publie_url;
    if (patch.publie_at !== undefined) {
      miroir.publie_at = stocke?.publie_at ?? patch.publie_at;
    }
    await supabase.from("passages").update(miroir).eq("post_id", id);
  }
}

/**
 * Ce qu'il faut pour afficher le compte à rebours entre deux publications.
 *
 * LIMITE ASSUMÉE : la policy `posts_select` ne montre au créateur que ses
 * posts en `pipeline_statut = 'done'`. Un post précédent resté en pipeline est
 * donc invisible ici, et le compte à rebours affichera 0 alors que le trigger
 * refusera encore. C'est voulu : le serveur reste la seule autorité, et la
 * page sait rattraper son refus (voir `minutesDepuisErreurPublication`).
 * Mieux vaut un compte à rebours parfois trop optimiste qu'un blocage inventé
 * côté navigateur.
 */
export async function contrainteDelaiPublication(
  compteId: string,
): Promise<{ derniere: string | null; delaiMin: number }> {
  const [pub, reg] = await Promise.all([
    supabase
      .from("posts")
      .select("publie_at")
      .eq("compte_id", compteId)
      .eq("statut", "publie")
      .eq("est_test", false)
      .not("publie_at", "is", null)
      .order("publie_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase.from("reglages").select("valeur").eq("cle", "frequence").maybeSingle(),
  ]);
  if (pub.error) throw pub.error;

  // Un réglage illisible ne doit pas empêcher d'afficher la page : on retombe
  // sur le défaut, et de toute façon c'est le serveur qui tranche.
  const brut = (reg.data?.valeur as { delai_min_entre_posts?: unknown } | null)
    ?.delai_min_entre_posts;
  const delaiMin =
    typeof brut === "number" && Number.isFinite(brut) && brut >= 0
      ? brut
      : DELAI_PUBLICATION_MIN_DEFAUT;

  return { derniere: (pub.data?.publie_at as string | null) ?? null, delaiMin };
}

export async function majPassage(
  id: string,
  patch: Partial<{
    statut: string;
    publie_at: string | null;
    publie_url: string | null;
  }>,
): Promise<void> {
  if (patch.statut === "publie" && !String(patch.publie_url ?? "").trim()) {
    throw new Error("Lien TikTok obligatoire pour marquer comme publié");
  }
  const { error } = await supabase.from("passages").update(patch).eq("id", id);
  if (error) throw error;
}

/** Un TikTok déjà publié par un créateur (passage v-next et/ou post legacy). */
export interface PublicationCompte {
  key: string;
  passage_id: string | null;
  post_id: string | null;
  date_publication_prevue: string | null;
  publie_at: string | null;
  publie_url: string | null;
  titre: string | null;
  langue: string | null;
  statut: string;
}

/** Tous les posts publiés d'un compte (passages + posts legacy, dédupliqués). */
export async function listerPublicationsCompte(
  compteId: string,
): Promise<PublicationCompte[]> {
  const [{ data: passages, error: e1 }, { data: posts, error: e2 }] = await Promise.all([
    supabase
      .from("passages")
      .select(
        "id, post_id, contenu_id, date_publication_prevue, publie_at, publie_url, langue, statut, contenus(titre)",
      )
      .eq("compte_id", compteId)
      .eq("statut", "publie")
      .order("date_publication_prevue", { ascending: false }),
    supabase
      .from("posts")
      .select(
        "id, date_publication_prevue, publie_at, publie_url, statut, sujets(titre)",
      )
      .eq("compte_id", compteId)
      .eq("statut", "publie")
      .eq("est_test", false)
      .order("date_publication_prevue", { ascending: false }),
  ]);
  if (e1) throw e1;
  if (e2) throw e2;

  const byPostId = new Map<string, PublicationCompte>();
  const result: PublicationCompte[] = [];

  for (const p of passages ?? []) {
    // Passage sans contenu = post vidéo UGCV (0662) : pas de titre de slideshow.
    const titre =
      (p as { contenus?: { titre?: string | null } | null }).contenus?.titre ??
      (p.contenu_id ? null : "Vidéo");
    const row: PublicationCompte = {
      key: `passage:${p.id}`,
      passage_id: p.id,
      post_id: p.post_id,
      date_publication_prevue: p.date_publication_prevue,
      publie_at: p.publie_at,
      publie_url: p.publie_url,
      titre,
      langue: p.langue,
      statut: p.statut,
    };
    if (p.post_id) byPostId.set(p.post_id, row);
    result.push(row);
  }

  for (const p of posts ?? []) {
    const existing = byPostId.get(p.id);
    if (existing) {
      if (!existing.publie_url && p.publie_url) existing.publie_url = p.publie_url;
      if (!existing.titre) {
        existing.titre =
          (p as { sujets?: { titre?: string | null } | null }).sujets?.titre ?? null;
      }
      continue;
    }
    result.push({
      key: `post:${p.id}`,
      passage_id: null,
      post_id: p.id,
      date_publication_prevue: p.date_publication_prevue,
      publie_at: p.publie_at,
      publie_url: p.publie_url,
      titre: (p as { sujets?: { titre?: string | null } | null }).sujets?.titre ?? null,
      langue: null,
      statut: p.statut,
    });
  }

  result.sort((a, b) => {
    const da = a.date_publication_prevue ?? a.publie_at ?? "";
    const db = b.date_publication_prevue ?? b.publie_at ?? "";
    return db.localeCompare(da);
  });
  return result;
}

/**
 * Renseigne / corrige le lien TikTok d'une publication déjà faite.
 * Met à jour le post ET le passage lié — sans toucher aux scores ELO langues.
 */
export async function renseignerLienPublie(
  opts: { passageId?: string | null; postId?: string | null },
  url: string,
): Promise<void> {
  const lien = url.trim();
  if (!lien) throw new Error("Lien TikTok requis");

  let postId = opts.postId ?? null;
  let passageId = opts.passageId ?? null;

  if (passageId && !postId) {
    const { data } = await supabase
      .from("passages")
      .select("post_id")
      .eq("id", passageId)
      .maybeSingle();
    postId = data?.post_id ?? null;
  }
  if (postId && !passageId) {
    const { data } = await supabase
      .from("passages")
      .select("id")
      .eq("post_id", postId)
      .maybeSingle();
    passageId = data?.id ?? null;
  }

  if (!postId && !passageId) throw new Error("Publication introuvable");

  if (postId) {
    const { error } = await supabase
      .from("posts")
      .update({ publie_url: lien })
      .eq("id", postId);
    if (error) throw error;
  }
  if (passageId) {
    const { error } = await supabase
      .from("passages")
      .update({ publie_url: lien })
      .eq("id", passageId);
    if (error) throw error;
  }
}

// --- Analyse ----------------------------------------------------------------

export async function statsComptes(): Promise<StatsCompte[]> {
  const { data, error } = await supabase
    .from("stats_comptes")
    .select("*")
    .order("vues_totales", { ascending: false });
  if (error) throw error;
  return data as StatsCompte[];
}

export type PilotageDashboard = {
  /**
   * Vues des posts publiés chaque jour (0640), jusqu'à hier, jour par jour :
   * un jour sans post vaut `null` (un trou, pas un zéro).
   */
  vuesSerie: Array<{
    jour: string;
    vues: number | null;
    posts: number;
    comptes: number;
    /** Encore relu par le rattrapage de minuit : le chiffre monte encore. */
    provisoire: boolean;
    /** Vues médianes par post (0732) ; `null` avant 0732 ou sans post mesuré. */
    mediane: number | null;
    /** Vues figées à J+1, J+3, J+7 (photos de la nuit, 0731/0732). */
    jalons: Record<"j1" | "j3" | "j7", { total: number | null; posts: number; mediane: number | null }>;
  }>;
  recruteurs: Array<{
    id: string;
    nom: string;
    /** Part de comptes en BIEN ou STAR (0–1). */
    partBien: number;
    nbCreateurs: number;
  }>;
  postsVeille: Array<{
    id: string;
    titre: string | null;
    handle: string | null;
    vues: number;
    publie_url: string | null;
    compte_id: string;
    /** L'application que le post promeut. */
    application_id: string | null;
  }>;
  /** Les meilleures cases (STAR puis BIEN). */
  classementTop: Array<{
    compte_id: string;
    nom: string;
    handle: string | null;
    classement: Classement;
  }>;
  /** Les cases à problème (INACTIF puis MAUVAISES VUES). */
  classementBas: Array<{
    compte_id: string;
    nom: string;
    handle: string | null;
    classement: Classement;
  }>;
  alertes: {
    niveau1: Array<{
      compte_id: string;
      nom: string;
      handle: string | null;
    }>;
    niveau2: Array<{
      compte_id: string;
      nom: string;
      handle: string | null;
      joursSansPost: number;
    }>;
  };
  /** Tous les comptes hors warmup, case par case (de STAR à INACTIF). */
  parCase: Array<{
    classement: Classement;
    comptes: Array<{ compte_id: string; nom: string; handle: string | null }>;
  }>;
  /**
   * Posts prévus et publiés, jour par jour (Paris), sur les 14 jours qui
   * finissent hier. Mêmes posts que le Planning : hors tests, prêts côté poster.
   */
  postsJours: Array<{ jour: string; prevus: number; publies: number }>;
};

/** Combien de jours de posts le Pilotage remonte pour « publiés / prévus ». */
const JOURS_POSTS_PILOTAGE = 14;

/**
 * Les vues par jour de publication, avec les vues figées à J+1/J+3/J+7 (0731)
 * et les médianes (0732). Tant qu'une migration n'est pas appliquée, la vue
 * n'a pas ses colonnes : on relit sans elles.
 */
async function lireVuesParJour(du: string, au: string) {
  const lire = (colonnes: string) =>
    supabase
      .from("vues_par_jour_publication")
      .select(colonnes)
      .gte("jour", du)
      .lte("jour", au)
      .order("jour", { ascending: true })
      .returns<Array<{ jour: string; vues: number | null; posts_mesures: number; nb_comptes: number } & Record<string, unknown>>>();
  // Du plus complet (0732 : médianes) au plus simple (avant 0731).
  const base = "jour, vues, posts_mesures, nb_comptes";
  const jalons = "vues_j1, vues_j3, vues_j7, posts_j1, posts_j3, posts_j7";
  const medianes = "med, med_j1, med_j3, med_j7";
  const complet = await lire(`${base}, ${jalons}, ${medianes}`);
  if (!complet.error) return complet;
  const sansMedianes = await lire(`${base}, ${jalons}`);
  if (!sansMedianes.error) return sansMedianes;
  return lire(base);
}

/** Combien de posts la carte « Top posts d'hier » lit (elle en montre 8). */
const TOP_POSTS_VEILLE = 15;

/**
 * Les posts d'hier les plus vus. `applicationId` : seulement ceux qui promeuvent cette application (0887) ; sans
 * lui, toutes applications confondues.
 */
function lireTopPostsVeille(veille: string, applicationId?: string | null) {
  let q = supabase
    .from("passages")
    .select("id, compte_id, application_id, vues, publie_url, contenus(titre), comptes(handle_tiktok, persona_nom)")
    .eq("statut", "publie")
    .eq("date_publication_prevue", veille)
    .not("vues", "is", null);
  if (applicationId) q = q.eq("application_id", applicationId);
  return q.order("vues", { ascending: false }).limit(TOP_POSTS_VEILLE);
}

// deno-lint-ignore no-explicit-any
function versPostsVeille(lignes: any[] | null | undefined): PilotageDashboard["postsVeille"] {
  return (lignes ?? []).map((p) => ({
    id: p.id as string,
    titre: (p.contenus?.titre as string | null) ?? null,
    handle: (p.comptes?.handle_tiktok as string | null) ?? null,
    vues: Number(p.vues ?? 0),
    publie_url: (p.publie_url as string | null) ?? null,
    compte_id: p.compte_id as string,
    application_id: (p.application_id as string | null) ?? null,
  }));
}

/** Pilotage, « Top posts d'hier » d'UNE application (0887). */
export async function chargerTopPostsVeilleApplication(applicationId: string): Promise<PilotageDashboard["postsVeille"]> {
  const veille = ajouterJoursParisCalendaire(aujourdhuiParis(), -1);
  const { data, error } = await lireTopPostsVeille(veille, applicationId);
  if (error) throw error;
  return versPostsVeille(data);
}

/**
 * Pilotage, « Vues par jour » d'UNE application (0887) : la même série que `vuesSerie`, limitée aux posts qui
 * promeuvent cette application (`vues_par_jour_publication_app`).
 */
export async function chargerVuesParJourApplication(applicationId: string): Promise<PilotageDashboard["vuesSerie"]> {
  const auj = aujourdhuiParis();
  const veille = ajouterJoursParisCalendaire(auj, -1);
  const { data, error } = await supabase
    .from("vues_par_jour_publication_app")
    .select("jour, vues, posts_mesures, nb_comptes, vues_j1, vues_j3, vues_j7, posts_j1, posts_j3, posts_j7, med, med_j1, med_j3, med_j7")
    .eq("application_id", applicationId)
    .gte("jour", ajouterJoursParisCalendaire(auj, -JOURS_VUES_PILOTAGE))
    .lte("jour", veille)
    .order("jour", { ascending: true });
  if (error) throw error;
  return serieVuesParJour(data ?? [], veille);
}

/** Données Pilotage : courbe vues, classements ELO / recruteurs, alertes posts. */
export async function chargerPilotageDashboard(): Promise<PilotageDashboard> {
  // Fuseau Paris (comme minuit / assignation) — pas l'heure locale du navigateur.
  const auj = aujourdhuiParis();
  const veille = ajouterJoursParisCalendaire(auj, -1);

  const [
    { data: serie, error: errSerie },
    { data: comptes, error: errComptes },
    { data: roles, error: errRoles },
    { data: profils, error: errProfils },
    { data: postsVeille, error: errPosts },
  ] = await Promise.all([
    // Les 90 derniers jours jusqu'à hier : aujourd'hui n'a pas encore de vues.
    lireVuesParJour(ajouterJoursParisCalendaire(auj, -JOURS_VUES_PILOTAGE), veille),
    // 30/11 : comptes actifs (1 108), rôles et profils (~1 800) page par page : coupés à 1 000, des créateurs
    // manquaient aux cases, aux recruteurs et aux alertes.
    enResultat(
      toutesLesLignes((de, a) =>
        supabase
          .from("comptes")
          .select(
            "id, poster_id, persona_nom, handle_tiktok, classement, is_active, warmup_started_at, warmup_ends_at",
          )
          .eq("is_active", true)
          .order("id")
          .range(de, a),
      ),
    ),
    enResultat(
      toutesLesLignes((de, a) =>
        supabase.from("user_roles").select("user_id, role").order("user_id").order("role").range(de, a),
      ),
    ),
    enResultat(
      toutesLesLignes((de, a) =>
        supabase.from("profiles").select("id, prenom, nom, manager_id, is_active").order("id").range(de, a),
      ),
    ),
    lireTopPostsVeille(veille),
  ]);
  if (errSerie) throw errSerie;
  if (errComptes) throw errComptes;
  if (errRoles) throw errRoles;
  if (errProfils) throw errProfils;
  if (errPosts) throw errPosts;

  const profilParId = new Map((profils ?? []).map((p) => [p.id as string, p]));
  const roleParUser = new Map((roles ?? []).map((r) => [r.user_id as string, r.role as string]));

  const nomCompte = (c: {
    persona_nom: string | null;
    handle_tiktok: string | null;
    poster_id: string;
  }) => {
    const p = profilParId.get(c.poster_id);
    const perso = [p?.prenom, p?.nom].filter(Boolean).join(" ");
    return perso || c.persona_nom || (c.handle_tiktok ? `@${c.handle_tiktok}` : "—");
  };

  // Hors warmup uniquement (pas encore démarré / en cours → exclus classements + alertes).
  const casesListe = (comptes ?? [])
    .filter((c) =>
      compteEnProcessus({
        warmup_started_at: c.warmup_started_at as string | null,
        warmup_ends_at: c.warmup_ends_at as string | null,
      }),
    )
    .map((c) => ({
      compte_id: c.id as string,
      nom: nomCompte(c as never),
      handle: (c.handle_tiktok as string | null) ?? null,
      classement: estClassement(c.classement) ? c.classement : ("passable" as Classement),
      poster_id: c.poster_id as string,
    }))
    .sort((a, b) => rangClassement(b.classement) - rangClassement(a.classement));

  // Recruteurs = tout rôle qui détient des créateurs (HM, DM, Head of Ops) ;
  // part de comptes en BIEN/STAR chez les créateurs rattachés (manager_id)
  // — l'ELO de compte n'existe plus.
  const recruteursIds = [...roleParUser.entries()]
    .filter(([, role]) => estRoleManager(role))
    .map(([id]) => id);

  const recruteurs = recruteursIds
    .map((rid) => {
      const p = profilParId.get(rid);
      const createurs = casesListe.filter((c) => {
        const pr = profilParId.get(c.poster_id);
        return pr?.manager_id === rid;
      });
      if (createurs.length === 0) {
        return {
          id: rid,
          nom: [p?.prenom, p?.nom].filter(Boolean).join(" ") || "—",
          partBien: 0,
          nbCreateurs: 0,
        };
      }
      const bien = createurs.filter(
        (c) => c.classement === "bien" || c.classement === "star",
      ).length;
      return {
        id: rid,
        nom: [p?.prenom, p?.nom].filter(Boolean).join(" ") || "—",
        partBien: bien / createurs.length,
        nbCreateurs: createurs.length,
      };
    })
    .filter((r) => r.nbCreateurs > 0)
    .sort((a, b) => b.partBien - a.partBien);

  /**
   * Alertes = récence du DERNIER post réel (jour Paris de publie_at,
   * fallback date_publication_prevue si publie_at null).
   * - L2 : dernier post ≥ 2 jours
   * - L1 : pas posté hier et pas encore aujourd'hui (dernier = avant-hier serait L2)
   *   → concrètement : dernier post = hier est OK ; si posté aujourd'hui → aucune alerte
   *     (évite les faux positifs « posté il y a 5 h » dans L1).
   */
  const compteIds = casesListe.map((c) => c.compte_id);
  /** Dernier jour de publication (YYYY-MM-DD Paris) par compte. */
  const dernierPostParCompte = new Map<string, string>();
  if (compteIds.length > 0) {
    const depuis = ajouterJoursParisCalendaire(auj, -30);
    // Chunk .in() (limite URL PostgREST) + filtre simple statut=publie.
    // 30/11 : 80 comptes × tous leurs passages publiés (jusqu'à 251 par compte) dépassaient 1 000 lignes : des
    // comptes passaient « sans post » à tort. On ne lit plus que les 30 derniers jours (un jour de marge pour le
    // fuseau ; le filtre `jour < depuis` plus bas reste juge), page par page.
    const margeUtc = `${ajouterJoursParisCalendaire(depuis, -1)}T00:00:00Z`;
    for (const ids of parPaquets(compteIds, 80)) {
      const postsRecents = await toutesLesLignes((de, a) =>
        supabase
          .from("passages")
          .select("compte_id, date_publication_prevue, publie_at")
          .in("compte_id", ids)
          .eq("statut", "publie")
          .or(`date_publication_prevue.gte.${depuis},publie_at.gte.${margeUtc}`)
          .order("id")
          .range(de, a),
      );

      for (const p of postsRecents) {
        const cid = p.compte_id as string;
        const jourPublie = jourParisDepuisIso(p.publie_at as string | null);
        const prevue = p.date_publication_prevue as string | null;
        // Jour effectif = quand c'est parti en ligne ; sinon jour prévu.
        const jour = jourPublie ?? prevue;
        if (!jour || jour < depuis) continue;
        const prev = dernierPostParCompte.get(cid);
        if (!prev || jour > prev) dernierPostParCompte.set(cid, jour);
      }
    }
  }

  const niveau1: PilotageDashboard["alertes"]["niveau1"] = [];
  const niveau2: PilotageDashboard["alertes"]["niveau2"] = [];

  for (const c of casesListe) {
    const dernier = dernierPostParCompte.get(c.compte_id) ?? null;

    let joursSans = 99;
    if (dernier) {
      joursSans = Math.max(0, diffJoursParis(dernier, auj));
    }

    // Posté aujourd'hui → à jour, hors alertes (même s'il a loupé hier).
    if (joursSans === 0) continue;

    // L2 : 2 jours ou + sans post.
    if (joursSans >= 2) {
      niveau2.push({
        compte_id: c.compte_id,
        nom: c.nom,
        handle: c.handle,
        joursSansPost: Math.min(joursSans, 99),
      });
      continue;
    }

    // L1 : dernier post hier, rien aujourd'hui encore.
    if (joursSans === 1) {
      niveau1.push({
        compte_id: c.compte_id,
        nom: c.nom,
        handle: c.handle,
      });
    }
  }

  niveau2.sort((a, b) => b.joursSansPost - a.joursSansPost);

  const parCase = [...CLASSEMENTS].reverse().map((classement) => ({
    classement,
    comptes: casesListe
      .filter((c) => c.classement === classement)
      .map(({ compte_id, nom, handle }) => ({ compte_id, nom, handle })),
  }));

  const postsJours = await chargerPostsJours(ajouterJoursParisCalendaire(auj, -JOURS_POSTS_PILOTAGE), veille);

  const postsVeilleMapped = versPostsVeille(postsVeille);

  return {
    vuesSerie: serieVuesParJour(serie ?? [], veille),
    recruteurs,
    postsVeille: postsVeilleMapped,
    classementTop: casesListe
      .filter((c) => c.classement === "star" || c.classement === "bien")
      .slice(0, 10)
      .map(({ compte_id, nom, handle, classement }) => ({
        compte_id,
        nom,
        handle,
        classement,
      })),
    classementBas: [...casesListe]
      .sort((a, b) => rangClassement(a.classement) - rangClassement(b.classement))
      .filter((c) => c.classement === "inactif" || c.classement === "mauvaises_vues")
      .slice(0, 10)
      .map(({ compte_id, nom, handle, classement }) => ({
        compte_id,
        nom,
        handle,
        classement,
      })),
    alertes: { niveau1, niveau2 },
    parCase,
    postsJours,
  };
}

/** Jours de vues lus pour le Pilotage (le graphique en montre 90 au plus). */
const JOURS_VUES_PILOTAGE = 90;

/**
 * Posts prévus / publiés par jour, de `du` à `au` inclus. Paginé : sur 14 jours
 * la flotte dépasse vite le plafond de lignes de PostgREST, et un total
 * tronqué en silence ferait mentir le taux de publication.
 */
async function chargerPostsJours(
  du: string,
  au: string,
): Promise<PilotageDashboard["postsJours"]> {
  const parJour = new Map<string, { prevus: number; publies: number }>();
  for (let j = du; j <= au; j = ajouterJoursParisCalendaire(j, 1)) parJour.set(j, { prevus: 0, publies: 0 });
  for (let from = 0; ; from += PAGE_POSTS_CALENDRIER) {
    const { data, error } = await supabase
      .from("posts")
      .select("id, date_publication_prevue, statut")
      .eq("est_test", false)
      .eq("pipeline_statut", "done")
      .gte("date_publication_prevue", du)
      .lte("date_publication_prevue", au)
      .order("id", { ascending: true })
      .range(from, from + PAGE_POSTS_CALENDRIER - 1);
    if (error) throw error;
    const lot = data ?? [];
    for (const p of lot) {
      const cur = parJour.get(p.date_publication_prevue as string);
      if (!cur) continue;
      cur.prevus += 1;
      if (p.statut === "publie") cur.publies += 1;
    }
    if (lot.length < PAGE_POSTS_CALENDRIER) break;
  }
  return [...parJour.entries()].map(([jour, v]) => ({ jour, ...v }));
}

/**
 * Posts et leurs dernières métriques, filtrables par compte et par application
 * promue (`stats_posts.application_id`, ajoutée par 0256).
 *
 * Tant que 0256 n'est pas passée, la colonne n'existe pas et le filtre fait
 * échouer la requête : on la rejoue sans lui — tout l'historique est Sophia,
 * donc le résultat est le même que filtré sur Sophia.
 */
export async function statsPosts(
  compteId?: string,
  applicationId?: string | null,
): Promise<StatsPost[]> {
  const lire = (filtrerApplication: boolean) => {
    let query = supabase
      .from("stats_posts")
      .select("*")
      .order("vues", { ascending: false, nullsFirst: false })
      .limit(100);
    if (compteId) query = query.eq("compte_id", compteId);
    if (filtrerApplication && applicationId) query = query.eq("application_id", applicationId);
    return query;
  };

  let { data, error } = await lire(true);
  if (error && applicationId && estErreurSchemaAbsent(error)) {
    ({ data, error } = await lire(false));
  }
  if (error) throw error;
  return data as StatsPost[];
}

/** Réassignation manuelle : change le compte destinataire et/ou la date. */
export async function reassignerPost(
  id: string,
  patch: { compte_id?: string; date_publication_prevue?: string | null },
): Promise<void> {
  const { error } = await supabase.from("posts").update(patch).eq("id", id);
  if (error) throw error;
}

export interface PostCalendrierAdmin {
  id: string;
  compte_id: string;
  date_publication_prevue: string | null;
  type: string;
  statut: string;
  pipeline_statut: string;
  publie_at: string | null;
  publie_url: string | null;
  persona_nom: string | null;
  handle_tiktok: string | null;
  avatar_url: string | null;
  classement: Classement | null;
  poster_prenom: string | null;
  poster_nom: string | null;
  sujet_titre: string | null;
  langue: string | null;
  /** Compte UGC AI slideshow (hors UGCV). */
  ugc_ai: boolean;
  /** Compte UGCV : posts vidéo posés à la main par l'admin. */
  ugcv: boolean;
  /** Nombre de slides (0 = slideshow vide / matérialisation ratée). */
  nb_slides: number;
  /** Slides avec un media_id non null. */
  nb_media: number;
  /** Aucune slide, ou aucune image — inutilisable pour le poster. */
  slideshow_vide: boolean;
  /** Application promue par le post (0256) ; null = Sophia (post d'avant). */
  application_id: string | null;
  /** Pays du compte : fuseau de l'échéance de publication (0304). */
  pays: string | null;
  /** Image de la slide 1 (option `miniatures`), pour comparer avec TikTok. */
  miniature_url: string | null;
}

/** Médias uniques liés aux slides des posts prévus un jour (planning). */
export async function mediasPostsPrevusJour(date: string): Promise<
  Array<{ mediaId: string; postId: string; upscale_le: string | null }>
> {
  // 30/11 : page par page (jusqu'à 1 406 posts prévus un même jour).
  const posts = await toutesLesLignes((de, a) =>
    supabase
      .from("posts")
      .select("id")
      .eq("date_publication_prevue", date)
      .eq("est_test", false)
      .order("id")
      .range(de, a),
  );
  const postIds = posts.map((p) => p.id as string);
  if (postIds.length === 0) return [];

  const out: Array<{ mediaId: string; postId: string; upscale_le: string | null }> = [];
  const vus = new Set<string>();
  const chunk = 80;
  for (let i = 0; i < postIds.length; i += chunk) {
    const ids = postIds.slice(i, i + chunk);
    const { data: slides, error: e2 } = await supabase
      .from("post_slides")
      .select("media_id, post_id, media_library(upscale_le)")
      .in("post_id", ids)
      .not("media_id", "is", null);
    if (e2) throw e2;
    for (const s of slides ?? []) {
      const mediaId = s.media_id as string | null;
      if (!mediaId || vus.has(mediaId)) continue;
      vus.add(mediaId);
      // deno-lint-ignore no-explicit-any
      const lib = (s as any).media_library as { upscale_le?: string | null } | null;
      out.push({
        mediaId,
        postId: s.post_id as string,
        upscale_le: lib?.upscale_le ?? null,
      });
    }
  }
  return out;
}

/**
 * Taille de page des posts du calendrier. Volontairement sous le plafond
 * `max-rows` de PostgREST : une journée de la flotte (470 posts au 20/10)
 * tient en un seul aller-retour, et la boucle enchaîne toute seule au-delà.
 * Les lignes portent des embeds (sujet, compte, profil), d'où 500 et pas 1000.
 */
const PAGE_POSTS_CALENDRIER = 500;

/**
 * Posts (non-test) pour le planning jour par jour, sur la fenêtre `du` → `au`.
 *
 * LA FENÊTRE EST OBLIGATOIRE, et c'est le correctif d'un bug qui a duré. La
 * fonction prenait les 800 posts les plus récents, toutes dates confondues,
 * et laissait l'appelant filtrer par jour. Tant que la flotte tenait sous
 * 400 posts par jour, 800 couvrait deux journées et personne ne voyait rien.
 * À 235 comptes, soit 470 posts par jour, le plafond tombait AU MILIEU d'une
 * journée : la page Calendrier affichait « 1/1 posté » pour les créateurs
 * dont le deuxième post était au-delà de la coupe, et une page vide pour
 * tous les jours antérieurs. Une borne de dates tronque VISIBLEMENT (on ne
 * voit que les jours qu'on a demandés) ; un plafond de lignes tronque en
 * silence, et c'est pour ça qu'il a fallu des mois pour s'en apercevoir.
 *
 * Dans la fenêtre on PAGINE : aucune ligne n'est perdue, quelle que soit la
 * taille de la flotte. Le tri porte aussi sur `id`, sinon deux pages
 * successives pourraient se recouvrir ou se sauter sur les ex aequo de date.
 *
 * `miniatures` ramène l'image de la slide 1 de chaque post.
 */
export async function postsCalendrierAdmin(
  options: { du: string; au: string; miniatures?: boolean },
): Promise<PostCalendrierAdmin[]> {
  // L'embed profiles sous comptes fonctionne depuis la FK
  // comptes.poster_id → profiles.id (migration 0109).
  // deno-lint-ignore no-explicit-any
  const rows: any[] = [];
  for (let from = 0; ; from += PAGE_POSTS_CALENDRIER) {
    const { data, error } = await supabase
      .from("posts")
      .select(
        "id, compte_id, date_publication_prevue, type, statut, pipeline_statut, publie_at, publie_url, application_id, " +
          "sujets(titre), comptes(handle_tiktok, persona_nom, avatar_url, langue, pays, classement, ugc_ai, ugcv, profiles(prenom, nom))",
      )
      .eq("est_test", false)
      .gte("date_publication_prevue", options.du)
      .lte("date_publication_prevue", options.au)
      .order("date_publication_prevue", { ascending: false, nullsFirst: false })
      .order("id", { ascending: true })
      .range(from, from + PAGE_POSTS_CALENDRIER - 1);
    if (error) throw error;
    const lot = (data ?? []) as unknown[];
    rows.push(...lot);
    if (lot.length < PAGE_POSTS_CALENDRIER) break;
  }

  // Embeds profils / sujets : typage PostgREST parfois trop strict.
  const ids = rows.map((p) => p.id as string);
  const slidesParPost = new Map<string, { nb: number; media: number }>();
  const miniatureParPost = new Map<string, string>();
  const chunk = 80;
  for (let i = 0; i < ids.length; i += chunk) {
    const slice = ids.slice(i, i + chunk);
    const { data: slides, error: e2 } = await supabase
      .from("post_slides")
      .select(options.miniatures ? "post_id, media_id, position, media_library(url)" : "post_id, media_id")
      .in("post_id", slice);
    if (e2) throw e2;
    // deno-lint-ignore no-explicit-any
    for (const s of (slides ?? []) as any[]) {
      const pid = s.post_id as string;
      const cur = slidesParPost.get(pid) ?? { nb: 0, media: 0 };
      cur.nb += 1;
      if (s.media_id) cur.media += 1;
      slidesParPost.set(pid, cur);
      const url = s.media_library?.url as string | undefined;
      if (s.position === 1 && url) miniatureParPost.set(pid, url);
    }
  }

  return rows.map((p) => {
    const counts = slidesParPost.get(p.id as string) ?? { nb: 0, media: 0 };
    // Un post vidéo UGCV (0662) n'a pas de slides : il n'est jamais « vide ».
    const slideshow_vide = p.type !== "video" && (counts.nb === 0 || counts.media === 0);
    const ugcv = Boolean(p.comptes?.ugcv);
    return {
      id: p.id as string,
      compte_id: p.compte_id as string,
      date_publication_prevue: p.date_publication_prevue as string | null,
      type: p.type as string,
      statut: p.statut as string,
      pipeline_statut: p.pipeline_statut as string,
      publie_at: (p.publie_at as string | null) ?? null,
      publie_url: (p.publie_url as string | null) ?? null,
      persona_nom: (p.comptes?.persona_nom as string | null) ?? null,
      handle_tiktok: (p.comptes?.handle_tiktok as string | null) ?? null,
      avatar_url: (p.comptes?.avatar_url as string | null) ?? null,
      classement: estClassement(p.comptes?.classement) ? p.comptes.classement : null,
      poster_prenom: (p.comptes?.profiles?.prenom as string | null) ?? null,
      poster_nom: (p.comptes?.profiles?.nom as string | null) ?? null,
      sujet_titre: (p.sujets?.titre as string | null) ?? null,
      langue: (p.comptes?.langue as string | null) ?? null,
      ugc_ai: Boolean(p.comptes?.ugc_ai) && !ugcv,
      ugcv,
      nb_slides: counts.nb,
      nb_media: counts.media,
      slideshow_vide,
      application_id: (p.application_id as string | null) ?? null,
      pays: (p.comptes?.pays as string | null) ?? null,
      miniature_url: miniatureParPost.get(p.id as string) ?? null,
    };
  });
}

/** Pays d'un compte (RLS : le sien, ceux de ses créateurs, tous pour l'admin). */
export async function paysDuCompte(compteId: string): Promise<string | null> {
  const { data, error } = await supabase.from("comptes").select("pays").eq("id", compteId).maybeSingle();
  if (error) throw error;
  return (data?.pays as string | null) ?? null;
}

/** Prompt 25 MAJ, 7d : le @ TikTok du compte, pour vérifier le lien d'un post. */
export async function handleDuCompte(compteId: string): Promise<string | null> {
  const { data, error } = await supabase.from("comptes").select("handle_tiktok").eq("id", compteId).maybeSingle();
  if (error) throw error;
  return (data?.handle_tiktok as string | null) ?? null;
}

export interface CompteCreateurDetail {
  id: string;
  poster_id: string;
  persona_nom: string | null;
  handle_tiktok: string | null;
  avatar_url: string | null;
  langue: string;
  classement: Classement;
  classement_calcule: Classement | null;
  classement_verrou: boolean;
  classement_maj_at: string | null;
  classement_rapport: ClassementRapport | null;
  is_active: boolean;
  poster_prenom: string | null;
  poster_nom: string | null;
  poster_email: string | null;
  stats: StatsCompte | null;
}

/** Fiche créateur admin : identité + case de classement + stats globales. */
export async function lireCompteCreateur(compteId: string): Promise<CompteCreateurDetail | null> {
  const { data, error } = await supabase
    .from("comptes")
    .select(
      "id, poster_id, persona_nom, handle_tiktok, avatar_url, langue, is_active, classement, classement_calcule, classement_verrou, classement_maj_at, classement_rapport, profiles(prenom, nom, email)",
    )
    .eq("id", compteId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;

  const { data: stats } = await supabase
    .from("stats_comptes")
    .select("*")
    .eq("compte_id", compteId)
    .maybeSingle();

  // Supabase type parfois `profiles` en tableau (join) — on normalise.
  const raw = data.profiles as
    | { prenom: string | null; nom: string | null; email: string | null }
    | Array<{ prenom: string | null; nom: string | null; email: string | null }>
    | null;
  const profiles = Array.isArray(raw) ? (raw[0] ?? null) : raw;

  return {
    id: data.id as string,
    poster_id: data.poster_id as string,
    persona_nom: (data.persona_nom as string | null) ?? null,
    handle_tiktok: (data.handle_tiktok as string | null) ?? null,
    avatar_url: (data.avatar_url as string | null) ?? null,
    langue: (data.langue as string) ?? "fr",
    classement: estClassement(data.classement) ? data.classement : "passable",
    classement_calcule: estClassement(data.classement_calcule) ? data.classement_calcule : null,
    classement_verrou: Boolean(data.classement_verrou),
    classement_maj_at: (data.classement_maj_at as string | null) ?? null,
    classement_rapport: (data.classement_rapport as ClassementRapport | null) ?? null,
    is_active: Boolean(data.is_active),
    poster_prenom: profiles?.prenom ?? null,
    poster_nom: profiles?.nom ?? null,
    poster_email: profiles?.email ?? null,
    stats: (stats as StatsCompte | null) ?? null,
  };
}

/** Supprime un post et ses slides (cascade). Action admin, depuis le calendrier. */
/** Supprime TOUS les posts (non-test) d'une journée. Renvoie le nombre supprimé. */
export async function supprimerPostsDuJour(date: string): Promise<number> {
  const { data, error } = await supabase
    .from("posts")
    .delete()
    .eq("date_publication_prevue", date)
    .eq("est_test", false)
    .select("id");
  if (error) throw error;
  return (data ?? []).length;
}

/** Langue (nationalité) d'un recruteur — la langue par défaut de ses futurs
 *  créateurs. Éditable par l'admin. */
export async function majNationalite(userId: string, nationalite: string): Promise<void> {
  const { error } = await supabase.from("profiles").update({ nationalite }).eq("id", userId);
  if (error) throw error;
}

/** Langues gérées par un recruteur (il peut créer des créateurs dans chacune).
 *  `nationalite` = la première, pour compatibilité. */
/**
 * Zone de recrutement d'un recruteur (admin, Head of Ops). Vide = sans zone.
 * Une mise à jour que RLS filtre ne renvoie AUCUNE erreur : sans le contrôle
 * du nombre de lignes, l'écran afficherait « enregistré » sans rien changer.
 */
export async function majZoneRecruteur(userId: string, zone: string | null): Promise<void> {
  const valeur = normaliserZone(zone);
  if (valeur && valeur.length > ZONE_LONGUEUR_MAX) {
    throw new Error(`Zone trop longue (${ZONE_LONGUEUR_MAX} caractères maximum).`);
  }
  const { data, error } = await supabase
    .from("profiles")
    .update({ zone_recrutement: valeur })
    .eq("id", userId)
    .select("id");
  if (error) throw error;
  if (!data?.length) throw new Error("Zone non enregistrée : profil introuvable ou droit refusé.");
}

export async function majLanguesRecruteur(userId: string, langues: string[]): Promise<void> {
  const { error } = await supabase
    .from("profiles")
    .update({ langues, nationalite: langues[0] ?? null })
    .eq("id", userId);
  if (error) throw error;
}

export async function supprimerPost(id: string): Promise<void> {
  const { error } = await supabase.from("posts").delete().eq("id", id);
  if (error) throw error;
}

/** Un post d'un compte, tel que listé pour la suppression (surveillance). */
export interface PostCompte {
  id: string;
  date_publication_prevue: string | null;
  type: string;
  statut: string;
  pipeline_statut: string;
  publie_at: string | null;
  publie_url: string | null;
  sujet_titre: string | null;
}

/**
 * Posts (hors tests) d'un compte, le plus récent d'abord. Sert la suppression
 * post par post depuis la surveillance, sans charger tout le calendrier.
 */
export async function listerPostsCompte(
  compteId: string,
  limite = 40,
): Promise<PostCompte[]> {
  const { data, error } = await supabase
    .from("posts")
    .select(
      "id, date_publication_prevue, type, statut, pipeline_statut, publie_at, publie_url, sujets(titre)",
    )
    .eq("compte_id", compteId)
    .eq("est_test", false)
    .order("date_publication_prevue", { ascending: false, nullsFirst: false })
    .limit(limite);
  if (error) throw error;

  // Embed `sujets` : typage PostgREST parfois trop strict.
  type Ligne = {
    id: string;
    date_publication_prevue: string | null;
    type: string | null;
    statut: string | null;
    pipeline_statut: string | null;
    publie_at: string | null;
    publie_url: string | null;
    sujets?: { titre?: string | null } | null;
  };
  const rows = (data ?? []) as unknown as Ligne[];
  return rows.map((p) => ({
    id: p.id,
    date_publication_prevue: p.date_publication_prevue ?? null,
    type: p.type ?? "",
    statut: p.statut ?? "",
    pipeline_statut: p.pipeline_statut ?? "",
    publie_at: p.publie_at ?? null,
    publie_url: p.publie_url ?? null,
    sujet_titre: p.sujets?.titre ?? null,
  }));
}

/** Modifie le texte d'une slide. Édition manuelle admin, aucun appel IA. */
export async function majTexteSlide(slideId: string, texte: string): Promise<void> {
  const { error } = await supabase
    .from("post_slides")
    .update({ texte_overlay: texte })
    .eq("id", slideId);
  if (error) throw error;
}

/** Relance le nettoyage d'une seule photo (déclenché à la main par l'admin).
 *  `remplacee` = le nettoyage a échoué mais la photo a été remplacée par une
 *  autre déjà propre de la bibliothèque du compte. */
export async function renettoyerSlide(
  postSlideId: string,
  onEtape?: (e: EvenementEtape) => void,
) {
  if (!onEtape) {
    return invoke<{
      ok: boolean;
      nettoyee: boolean;
      remplacee?: boolean;
      moteur?: "text_removal" | "replicate_text_removal";
      erreur?: string;
      motif?: string;
    }>("renettoyer", { postSlideId });
  }
  const fin = await invokeNettoyageStream("renettoyer", { postSlideId }, onEtape);
  return {
    ok: fin.ok !== false && fin.statut !== "echec",
    nettoyee: Boolean(fin.nettoyee),
    remplacee: fin.remplacee,
    moteur: fin.moteur,
    motif: fin.detail,
    erreur: fin.statut === "echec" ? fin.detail : undefined,
  };
}

/** Fait pointer une slide vers un autre visuel déjà en bibliothèque. */
export async function majMediaSlide(slideId: string, mediaId: string): Promise<void> {
  const { error } = await supabase
    .from("post_slides")
    .update({ media_id: mediaId })
    .eq("id", slideId);
  if (error) throw error;
}

/** Retire la photo d'une slide (le visuel reste en bibliothèque, seul le lien
 *  saute). La slide affiche alors « photo manquante », à recharger. */
export async function retirerPhotoSlide(slideId: string): Promise<void> {
  const { error } = await supabase
    .from("post_slides")
    .update({ media_id: null })
    .eq("id", slideId);
  if (error) throw error;
}

/** Supprime une slide ENTIÈRE d'un post, puis renumérote les suivantes pour que
 *  les positions restent contiguës (1, 2, 3…). */
export async function supprimerSlide(slideId: string): Promise<void> {
  const { data: slide } = await supabase
    .from("post_slides")
    .select("post_id, position")
    .eq("id", slideId)
    .single();

  const { error } = await supabase.from("post_slides").delete().eq("id", slideId);
  if (error) throw error;

  if (slide) {
    const { data: apres } = await supabase
      .from("post_slides")
      .select("id, position")
      .eq("post_id", slide.post_id)
      .gt("position", slide.position)
      .order("position");
    for (const s of apres ?? []) {
      await supabase.from("post_slides").update({ position: s.position - 1 }).eq("id", s.id);
    }
  }
}

/** Nettoie une photo de la bibliothèque à la demande (bouton admin). */
export async function nettoyerMedia(
  mediaId: string,
  onEtape?: (e: EvenementEtape) => void,
) {
  if (!onEtape) {
    return invoke<{
      ok: boolean;
      nettoyee: boolean;
      moteur?: "text_removal" | "replicate_text_removal";
      erreur?: string;
    }>("nettoyer-media", { mediaId });
  }
  const fin = await invokeNettoyageStream("nettoyer-media", { mediaId }, onEtape);
  return {
    ok: fin.ok !== false && fin.statut !== "echec",
    nettoyee: Boolean(fin.nettoyee ?? fin.ok),
    moteur: fin.moteur,
    erreur: fin.statut === "echec" ? fin.detail : undefined,
  };
}

export type JobReimportPhoto = {
  contenuId: string;
  position: number;
};

/** Jobs réimport pour un contenu (slides avec brut source). */
export function jobsReimportDepuisSlides(
  contenuId: string,
  slides: ContenuSlide[] | null | undefined,
): JobReimportPhoto[] {
  const jobs: JobReimportPhoto[] = [];
  for (const s of slides ?? []) {
    if (s.raw_url || s.reference_url) {
      jobs.push({ contenuId, position: s.position });
    }
  }
  return jobs;
}

/**
 * Toutes les slides des contenus `valide` qui ont une URL source (brut TikTok).
 * Sert au lot « réimporter photos » — texte / OCR / decks inchangés.
 */
export async function listerJobsReimportPhotosValides(): Promise<JobReimportPhoto[]> {
  const jobs: JobReimportPhoto[] = [];
  const pageSize = 200;
  let from = 0;
  for (;;) {
    const { data, error } = await supabase
      .from("contenus")
      .select("id, structure_slides")
      .eq("statut", "valide")
      .order("created_at", { ascending: false })
      .range(from, from + pageSize - 1);
    if (error) throw error;
    const batch = data ?? [];
    for (const row of batch) {
      jobs.push(
        ...jobsReimportDepuisSlides(
          row.id as string,
          (row.structure_slides ?? []) as ContenuSlide[],
        ),
      );
    }
    if (batch.length < pageSize) break;
    from += pageSize;
  }
  return jobs;
}

/** Re-nettoie une slide d'un slideshow v-next (structure_slides). */
export async function renettoyerSlideContenu(
  contenuId: string,
  position: number,
  onEtape?: (e: EvenementEtape) => void,
) {
  if (!onEtape) {
    return invoke<{
      ok: boolean;
      nettoyee: boolean;
      remplacee?: boolean;
      moteur?: "text_removal" | "replicate_text_removal";
      mediaId?: string;
      url?: string;
      motif?: string;
      erreur?: string;
    }>("renettoyer-contenu", { contenuId, position });
  }
  const fin = await invokeNettoyageStream(
    "renettoyer-contenu",
    { contenuId, position },
    onEtape,
  );
  return {
    ok: fin.ok !== false && fin.statut !== "echec",
    nettoyee: Boolean(fin.nettoyee),
    remplacee: Boolean(fin.remplacee),
    moteur: fin.moteur,
    mediaId: typeof fin.mediaId === "string" ? fin.mediaId : undefined,
    url: fin.url,
    motif: fin.detail,
    erreur: fin.statut === "echec" ? fin.detail : undefined,
  };
}

/** Remplace le visuel d'une slide de contenu par un média bibliothèque. */
export async function majMediaSlideContenu(
  contenuId: string,
  position: number,
  mediaId: string,
): Promise<void> {
  const { data: contenu, error } = await supabase
    .from("contenus")
    .select("structure_slides")
    .eq("id", contenuId)
    .single();
  if (error) throw error;
  const slides = [...((contenu.structure_slides ?? []) as ContenuSlide[])];
  const idx = slides.findIndex((s) => s.position === position);
  if (idx < 0) throw new Error("Slide introuvable");
  slides[idx] = { ...slides[idx], media_id: mediaId };
  const { error: majErr } = await supabase
    .from("contenus")
    .update({ structure_slides: slides })
    .eq("id", contenuId);
  if (majErr) throw majErr;
}

/**
 * Visuels candidats pour remplacer une slide : même compte de référence,
 * plus médias des contenus partageant au moins un label.
 */
export async function listerMediasPourContenu(contenuId: string): Promise<Media[]> {
  const { data: contenu, error } = await supabase
    .from("contenus")
    .select("compte_reference_id")
    .eq("id", contenuId)
    .single();
  if (error) throw error;

  const { data: labs } = await supabase
    .from("contenu_labels")
    .select("label_id")
    .eq("contenu_id", contenuId);
  const labelIds = (labs ?? []).map((l) => l.label_id);

  const byId = new Map<string, Media>();

  if (contenu.compte_reference_id) {
    const { data: memes } = await supabase
      .from("media_library")
      .select("*")
      .eq("compte_reference_id", contenu.compte_reference_id)
      .like("storage_path", "propre/%")
      .eq("texte_restant", false)
      .order("created_at", { ascending: false })
      .limit(80);
    for (const m of memes ?? []) byId.set(m.id, m as Media);
  }

  if (labelIds.length > 0) {
    // Via media_labels (labels du slideshow mère posés à l'import).
    const { data: liens } = await supabase
      .from("media_labels")
      .select("media_id")
      .in("label_id", labelIds)
      .limit(200);
    const mediaIds = [...new Set((liens ?? []).map((l) => l.media_id as string))];
    if (mediaIds.length > 0) {
      const { data: mediaLabels } = await supabase
        .from("media_library")
        .select("*")
        .in("id", mediaIds)
        .like("storage_path", "propre/%")
        .eq("texte_restant", false)
        .order("created_at", { ascending: false })
        .limit(80);
      for (const m of mediaLabels ?? []) byId.set(m.id, m as Media);
    }

    // Repli frères contenu_labels (si media_labels encore partiel).
    const { data: freres } = await supabase
      .from("contenu_labels")
      .select("contenu_id")
      .in("label_id", labelIds)
      .neq("contenu_id", contenuId)
      .limit(60);
    const contenuIds = [...new Set((freres ?? []).map((f) => f.contenu_id))];
    if (contenuIds.length > 0) {
      const { data: mediaFreres } = await supabase
        .from("media_library")
        .select("*")
        .in("contenu_id", contenuIds)
        .like("storage_path", "propre/%")
        .eq("texte_restant", false)
        .order("created_at", { ascending: false })
        .limit(80);
      for (const m of mediaFreres ?? []) byId.set(m.id, m as Media);
    }
  }

  return [...byId.values()];
}

/** Test à blanc stickers : n slideshows valides tirés au hasard, avec leurs images brutes. */
export async function tirerSlideshowsStickers(n: number): Promise<SlideshowStickerTest[]> {
  const r = await invoke<{ slideshows: SlideshowStickerTest[] }>("test-stickers", {
    action: "tirer",
    n,
  });
  return r.slideshows ?? [];
}

/** Test à blanc stickers : l'OCR d'import sur chaque slide d'UN slideshow (rien n'est écrit). */
export async function analyserStickersSlideshow(contenuId: string): Promise<StickerTestResultat> {
  return invoke<StickerTestResultat>("test-stickers", { action: "analyser", contenuId });
}

/** Nettoyage stickers d'un label : lance le scan côté serveur (ou renvoie celui qui tourne déjà). */
export async function lancerNettoyageStickers(labelId: string): Promise<{ nettoyageId: string; deja?: boolean }> {
  return invoke<{ nettoyageId: string; deja?: boolean }>("nettoyer-stickers", { action: "lancer", labelId });
}

/** Nettoyage stickers : « Tout jeter » (retrait + remplacement des posts du jour) ou arrêt du scan. */
export async function actionNettoyageStickers(action: "confirmer" | "annuler", nettoyageId: string): Promise<void> {
  await invoke<{ ok: boolean }>("nettoyer-stickers", { action, nettoyageId });
}

/** Nettoyage stickers : repêche un slideshow (gardé, ou remis en valide s'il était jeté), ou annule le repêchage. */
export async function repecherSlideshowStickers(
  action: "repecher" | "rejeter",
  nettoyageId: string,
  contenuId: string,
): Promise<void> {
  await invoke<{ ok: boolean }>("nettoyer-stickers", { action, nettoyageId, contenuId });
}

const COLONNES_NETTOYAGE =
  "id, label_id, label_nom, statut, total, pods, proteges, sans_images, created_at, scan_fini_at, retrait_lance_at, fini_at";

/** Dernier nettoyage stickers d'un label, ou le dernier tout court. */
export async function dernierNettoyageStickers(labelId?: string): Promise<NettoyageStickers | null> {
  let q = supabase.from("nettoyages_stickers").select(COLONNES_NETTOYAGE);
  if (labelId) q = q.eq("label_id", labelId);
  const { data, error } = await q.order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (error) throw error;
  return (data as NettoyageStickers | null) ?? null;
}

export async function lireNettoyageStickers(id: string): Promise<NettoyageStickers | null> {
  const { data, error } = await supabase.from("nettoyages_stickers").select(COLONNES_NETTOYAGE).eq("id", id).maybeSingle();
  if (error) throw error;
  return (data as NettoyageStickers | null) ?? null;
}

export async function compteursNettoyageStickers(id: string): Promise<CompteursNettoyage> {
  const { data, error } = await supabase.rpc("nettoyage_stickers_compteurs", { p_nettoyage: id });
  if (error) throw error;
  return (data as CompteursNettoyage | null) ?? { slideshows: {}, posts: {} };
}

/** Lignes du journal après `apresId`, dans l'ordre (≤ 1 000 par appel : rappeler tant qu'il en vient 1 000). */
export async function journalNettoyageStickers(id: string, apresId: number): Promise<LigneJournalNettoyage[]> {
  const { data, error } = await supabase
    .from("nettoyages_stickers_journal")
    .select("id, at, ligne")
    .eq("nettoyage_id", id)
    .gt("id", apresId)
    .order("id", { ascending: true })
    .limit(1000);
  if (error) throw error;
  return (data ?? []) as LigneJournalNettoyage[];
}

/** Slideshows à jeter, jetés, repêchés ou laissés d'un nettoyage (les plus récents d'abord). */
export async function slideshowsNettoyageStickers(id: string): Promise<SlideshowNettoyage[]> {
  const { data, error } = await supabase
    .from("nettoyages_stickers_slideshows")
    .select("contenu_id, titre, tier, contenu_cree_at, slides, statut, erreur, raison, avant")
    .eq("nettoyage_id", id)
    .in("statut", [...STATUTS_LISTE])
    .order("contenu_cree_at", { ascending: false })
    .limit(1000);
  if (error) throw error;
  return (data ?? []) as SlideshowNettoyage[];
}

/** Nettoyage de test NON destructif : renvoie l'image nettoyée sans rien écraser. */
export async function nettoyerTest(
  url: string,
  onEtape?: (e: EvenementEtape) => void,
) {
  if (!onEtape) {
    return invoke<{
      ok: boolean;
      url?: string;
      moteur?: "text_removal" | "replicate_text_removal";
      erreur?: string;
      motif?: string;
    }>("nettoyer-test", { url });
  }
  const fin = await invokeNettoyageStream("nettoyer-test", { url }, onEtape);
  return {
    ok: fin.ok !== false && fin.statut === "ok",
    url: fin.url,
    moteur: fin.moteur,
    erreur: fin.statut === "echec" ? fin.detail : undefined,
    motif: fin.detail,
  };
}

/** Événements NDJSON du test burn-in texte (bruler-texte-test). */
export type BurnTexteZone = {
  x: number;
  y: number;
  w: number;
  h: number;
  couleur?: string;
  ombre?: boolean;
  nbLignes?: number;
  role?: "titre" | "corps";
  texte?: string;
  texteSource?: string;
};

export type BurnTexteEvent = {
  etape: string;
  statut?: "encours" | "ok" | "echec" | "saute";
  detail?: string;
  position?: number;
  propreUrl?: string;
  brutUrl?: string;
  texteTraduit?: string;
  /** Zones Gemini brutes (`etape: gemini`) ou normalisées (`analyse` / `payload`). */
  zones?: BurnTexteZone[];
  slides?: number;
  sautes?: number;
  echecs?: number;
};

/** Test admin : analyse brut + payload burn (Canvas front). Aucune sauvegarde. */
export async function brulerTexteTestStream(
  input: { contenuId: string; langue: string },
  onEtape: (e: BurnTexteEvent) => void | Promise<void>,
): Promise<BurnTexteEvent> {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const anon = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !anon) throw new Error("Supabase non configuré");

  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) throw new Error("Session expirée — reconnecte-toi.");

  const res = await fetch(`${url}/functions/v1/bruler-texte-test`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      apikey: anon,
      "Content-Type": "application/json",
      Accept: "application/x-ndjson",
    },
    body: JSON.stringify({ ...input, stream: true }),
  });

  if (!res.ok || !res.body) {
    let message = `Edge bruler-texte-test ${res.status}`;
    try {
      const j = await res.json();
      if (j?.error || j?.erreur) message = j.error ?? j.erreur;
    } catch {
      // ignore
    }
    throw new Error(message);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let dernier: BurnTexteEvent | null = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lignes = buffer.split("\n");
    buffer = lignes.pop() ?? "";
    for (const ligne of lignes) {
      const trim = ligne.trim();
      if (!trim) continue;
      try {
        const ev = JSON.parse(trim) as BurnTexteEvent;
        dernier = ev;
        await onEtape(ev);
      } catch {
        // ligne partielle
      }
    }
  }
  if (buffer.trim()) {
    try {
      const ev = JSON.parse(buffer.trim()) as BurnTexteEvent;
      dernier = ev;
      await onEtape(ev);
    } catch {
      // ignore
    }
  }

  if (!dernier) throw new Error("Aucune étape reçue du burn-in");
  return dernier;
}

/** Visuels bruts (à texte) regroupés par compte de référence, pour l'écran de test. */
export interface MediaTest {
  id: string;
  url: string;
  compte_reference_id: string | null;
  source: string;
}
export async function mediasBrutsParSource(): Promise<
  Array<{ source: string; medias: MediaTest[] }>
> {
  const { data, error } = await supabase
    .from("media_library")
    .select("id, url, compte_reference_id, storage_path, comptes_reference(handle_tiktok)")
    .like("storage_path", "brut/%")
    .order("created_at", { ascending: false })
    .limit(300);
  if (error) throw error;

  const groupes = new Map<string, { source: string; medias: MediaTest[] }>();
  // deno-lint-ignore no-explicit-any
  for (const m of data as any[]) {
    const source = m.comptes_reference?.handle_tiktok ?? "sans compte";
    if (!groupes.has(source)) groupes.set(source, { source, medias: [] });
    groupes.get(source)!.medias.push({
      id: m.id,
      url: m.url,
      compte_reference_id: m.compte_reference_id,
      source,
    });
  }
  return [...groupes.values()];
}

/** Supprime un visuel de la bibliothèque. Les slides qui l'utilisaient
 *  repassent à « photo manquante » (media_id mis à null par la FK). */
export async function supprimerMedia(mediaId: string): Promise<void> {
  const { error } = await supabase.from("media_library").delete().eq("id", mediaId);
  if (error) throw error;
}

/** Retire les Content Credentials (C2PA) d'une photo, sans re-nettoyer. */
export const stripC2paMedia = (mediaId: string) =>
  invoke<{
    ok: boolean;
    mediaId: string;
    saute?: boolean;
    retire?: boolean;
    detail?: string;
    url?: string;
    error?: string;
  }>("strip-c2pa", { mediaId });

export type CaptionMediaResultat = {
  ok: boolean;
  mediaId: string;
  caption: string | null;
  caption_statut: "ok" | "aucune";
  caption_modele: "florence" | "moondream" | "none";
  est_hook: boolean;
  lignes: string[];
  error?: string;
};

/** Caption visuelle d'une photo déjà stockée (Florence → Moondream). Offline. */
export async function captionnerMediaBiblio(
  mediaId: string,
  opts?: { forcer?: boolean },
): Promise<CaptionMediaResultat> {
  const r = await invoke<CaptionMediaResultat>("caption-media", {
    action: "caption_media",
    mediaId,
    forcer: Boolean(opts?.forcer),
  });
  if (r?.error) throw new Error(r.error);
  if (!r?.ok) throw new Error("Réponse caption-media invalide");
  return r;
}

export async function listerMediasARattraperCaption(): Promise<{
  total: number;
  captions: number;
  hooks: number;
  medias: Array<{ id: string; url: string; motif: "caption" | "hook" }>;
}> {
  const r = await invoke<{
    ok?: boolean;
    total?: number;
    captions?: number;
    hooks?: number;
    medias?: Array<{ id: string; url: string; motif: "caption" | "hook" }>;
    error?: string;
  }>("caption-media", { action: "lister", limit: 800 });
  if (r?.error) throw new Error(r.error);
  return {
    total: r.total ?? 0,
    captions: r.captions ?? 0,
    hooks: r.hooks ?? 0,
    medias: r.medias ?? [],
  };
}

export type CaptionRattrapageRun = {
  id: string;
  statut: "running" | "done" | "failed";
  total: number;
  fait: number;
  ok: number;
  aucune: number;
  hooks: number;
  echecs: number;
  logs: string[];
  started_at: string;
  updated_at: string;
};

export async function statutRattrapageCaption(): Promise<CaptionRattrapageRun | null> {
  const r = await invoke<{ ok?: boolean; run?: CaptionRattrapageRun | null; error?: string }>(
    "caption-media",
    { action: "statut" },
  );
  if (r?.error) throw new Error(r.error);
  return r.run ?? null;
}

export async function demarrerRattrapageCaption(): Promise<CaptionRattrapageRun> {
  const r = await invoke<{ ok?: boolean; run?: CaptionRattrapageRun; error?: string }>(
    "caption-media",
    { action: "demarrer" },
  );
  if (r?.error) throw new Error(r.error);
  if (!r.run) throw new Error("Rattrapage sans run");
  return r.run;
}

export type ModeleUpscale = "realesrgan" | "seedvr";

export type UpscaleMediaResultat = {
  ok: boolean;
  mediaId: string;
  saute?: boolean;
  url?: string;
  mime?: string;
  modele?: ModeleUpscale;
  scale?: number;
  upscale_le?: string;
  c2pa_retire?: boolean;
  detail?: string;
  error?: string;
};

/**
 * Upscale biblio (Real-ESRGAN ou SeedVR) → strip C2PA → remplace en place.
 * Toujours en NDJSON streamé : le poll Fal/Replicate dépasse l’idle Edge 150s
 * sans keepalive.
 */
export async function upscaleMedia(
  mediaId: string,
  opts?: {
    forcer?: boolean;
    modele?: ModeleUpscale;
    onProgress?: (detail: string) => void;
  },
): Promise<UpscaleMediaResultat> {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const anon = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !anon) throw new Error("Supabase non configuré");

  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) throw new Error("Session expirée — reconnecte-toi.");

  const modele = opts?.modele ?? "realesrgan";
  const res = await fetch(`${url}/functions/v1/upscale-media`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      apikey: anon,
      "Content-Type": "application/json",
      Accept: "application/x-ndjson",
    },
    body: JSON.stringify({
      mediaId,
      forcer: opts?.forcer ?? false,
      modele,
      stream: true,
    }),
  });

  if (!res.ok || !res.body) {
    let message = `Edge upscale-media ${res.status}`;
    if (/idle timeout|150s/i.test(message)) {
      message =
        "Timeout Edge (150s) — l’upscale doit streamer (UI à jour). Réessaie ou Real-ESRGAN.";
    }
    try {
      const j = (await res.json()) as { error?: string; message?: string; code?: string };
      if (j?.error) message = j.error;
      else if (j?.code === "WORKER_RESOURCE_LIMIT") {
        message =
          "Mémoire Edge saturée (WORKER_RESOURCE_LIMIT) — SeedVR : 1 photo / JPEG ; sinon Real-ESRGAN.";
      } else if (j?.message) message = j.message;
    } catch {
      // ignore
    }
    throw new Error(message);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let dernier: UpscaleMediaResultat | null = null;
  let erreurStream: string | null = null;

  const traiter = (trim: string) => {
    let ev: UpscaleMediaResultat & { statut?: string; detail?: string };
    try {
      ev = JSON.parse(trim) as UpscaleMediaResultat & {
        statut?: string;
        detail?: string;
      };
    } catch {
      return; // ligne partielle / bruit
    }
    if (ev.detail) opts?.onProgress?.(ev.detail);
    if (ev.statut === "echec") {
      erreurStream = ev.detail ?? ev.error ?? "Échec upscale";
      return;
    }
    if (ev.statut === "ok" || ev.ok === true) {
      dernier = {
        ok: true,
        mediaId: ev.mediaId ?? mediaId,
        saute: ev.saute,
        url: ev.url,
        mime: ev.mime,
        modele: ev.modele ?? modele,
        scale: ev.scale,
        upscale_le: ev.upscale_le,
        c2pa_retire: ev.c2pa_retire,
        detail: ev.detail,
      };
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lignes = buffer.split("\n");
    buffer = lignes.pop() ?? "";
    for (const ligne of lignes) {
      const trim = ligne.trim();
      if (trim) traiter(trim);
    }
  }
  if (buffer.trim()) traiter(buffer.trim());

  if (erreurStream) throw new Error(erreurStream);
  if (!dernier) throw new Error("Upscale : aucune réponse (stream coupé ?)");
  return dernier;
}


/** Le compte de référence dont dépend un post — pour filtrer sa bibliothèque. */
export async function compteReferenceDuPost(postId: string): Promise<string | null> {
  const { data, error } = await supabase
    .from("posts")
    .select("comptes(compte_reference_id)")
    .eq("id", postId)
    .single();
  if (error) throw error;
  // deno-lint-ignore no-explicit-any
  return (data as any)?.comptes?.compte_reference_id ?? null;
}

export async function sujetsDisponibles(): Promise<Array<{ id: string; titre: string }>> {
  const { data, error } = await supabase
    .from("sujets")
    .select("id, titre")
    .eq("preparation_statut", "done")
    .in("statut", ["retenu", "utilise"])
    .order("pertinence_score", { ascending: false })
    .limit(50);
  if (error) throw error;
  return data as Array<{ id: string; titre: string }>;
}

// --- Réglages et prompts ----------------------------------------------------

function normaliserFileLabelItems(
  raw: unknown,
): Reglages["file_labels_comptes"]["items"] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((it) => {
      const o = (it ?? {}) as { label_id?: string; ugc?: boolean };
      return {
        label_id: String(o.label_id ?? "").trim(),
        ugc: Boolean(o.ugc),
      };
    })
    .filter((it) => it.label_id);
}

/** Lit `{ items, par_langue }` ou legacy `{ label_ids }` → file normalisée. */
export function normaliserFileLabels(raw: unknown): Reglages["file_labels_comptes"] {
  const v = (raw ?? {}) as {
    items?: Array<{ label_id?: string; ugc?: boolean }>;
    label_ids?: string[];
    par_langue?: Record<string, unknown>;
    par_application?: Record<string, unknown>;
  };

  let items = normaliserFileLabelItems(v.items);
  if (items.length === 0) {
    const ids = (v.label_ids ?? []).map((id) => String(id ?? "").trim()).filter(Boolean);
    items = ids.map((label_id) => ({ label_id, ugc: false }));
  }

  const par_langue: Record<string, Reglages["file_labels_comptes"]["items"]> = {};
  if (v.par_langue && typeof v.par_langue === "object" && !Array.isArray(v.par_langue)) {
    for (const [code, arr] of Object.entries(v.par_langue)) {
      // Clé canonique (`pt-BR`) : c'est elle que lit l'éditeur. Une ancienne
      // clé `pt-br` rejoint la même file, à la suite.
      const lang = canoniserLangue(code);
      if (!lang) continue;
      const liste = normaliserFileLabelItems(arr);
      if (liste.length > 0) par_langue[lang] = [...(par_langue[lang] ?? []), ...liste];
    }
  }

  const par_application: Record<
    string,
    { items: Reglages["file_labels_comptes"]["items"]; par_langue: Record<string, Reglages["file_labels_comptes"]["items"]> }
  > = {};
  if (v.par_application && typeof v.par_application === "object" && !Array.isArray(v.par_application)) {
    for (const [slug, slice] of Object.entries(v.par_application)) {
      const cle = String(slug ?? "").trim().toLowerCase();
      if (!cle) continue;
      const inner = normaliserFileLabels(slice);
      par_application[cle] = { items: inner.items, par_langue: inner.par_langue };
    }
  }

  return { items, par_langue, par_application };
}

export async function lireReglages(): Promise<Reglages> {
  const { data, error } = await supabase.from("reglages").select("cle, valeur");
  if (error) throw error;
  const map = new Map((data ?? []).map((r) => [r.cle, r.valeur]));

  return {
    repartition: map.get("repartition") ?? { recycle: 60, remanie: 20, nouveau: 20 },
    frequence: map.get("frequence") ?? { posts_par_jour: 1 },
    semaine1: map.get("semaine1") ?? {
      actif: true,
      jours: 7,
      posts_par_jour: 1,
      tout_recycle: true,
    },
    scoring: {
      ewma_alpha: 0.3,
      regularisation_k: 5,
      transfert_inter_langue: 0.15,
      variation_seuil_score: 80,
      variation_min_passages: 3,
      variation_age_jours: 5,
      variation_profondeur_max: 2,
      score_prior: 50,
      pertinence_seuil: 50,
      elo_seuil_import: 55,
      elo_poids_vues: 0.7,
      elo_vues_plafond: 80_000,
      elo_regularisation_k: 1,
      elo_vues_force_import: 40_000,
      ...((map.get("scoring") as Partial<Reglages["scoring"]> | undefined) ?? {}),
    },
    tierlist: {
      recul_jours: 1,
      rappel_vues: 50_000,
      rappel_jours: 7,
      rappel_max: 3,
      remix_par_requalif: 3,
      repechage_passages: 1,
      requalif_max_jours: 3,
      ecart_min_meme_contenu: 14,
      ecart_min_meme_accroche: 10,
      plancher_b: 3_000,
      fatigue_passages: 8,
      fatigue_plafond: 10_000,
      ...((map.get("tierlist") as Partial<Reglages["tierlist"]> | undefined) ?? {}),
    },
    classement_comptes: lireClassementReglages(map.get("classement_comptes")),
    nudges: { modeles: lireModelesNudge(map.get("nudges")) },
    paiement: (map.get("paiement") as Reglages["paiement"] | undefined) ?? {
      tarif_base_mensuel: 0,
      tarif_par_post_jour: 0,
    },
    moteur_vnext: (map.get("moteur_vnext") as Reglages["moteur_vnext"] | undefined) ?? {
      actif: false,
    },
    assignation_auto: (map.get("assignation_auto") as Reglages["assignation_auto"] | undefined) ?? {
      actif: true,
    },
    nettoyage: {
      provider_principal: "fal",
      ...((map.get("nettoyage") as Partial<Reglages["nettoyage"]> | undefined) ?? {}),
    },
    file_labels_comptes: normaliserFileLabels(map.get("file_labels_comptes")),
  };
}

export async function ecrireReglage(cle: string, valeur: unknown): Promise<void> {
  const { error } = await supabase
    .from("reglages")
    .upsert({ cle, valeur, updated_at: new Date().toISOString() }, { onConflict: "cle" });
  if (error) throw error;
}

/** Dernier run minuit / Relancer — avertissements quotas baissés. */
export async function lireMinuitDernierRun(): Promise<{
  jour?: string;
  at?: string;
  avertissement?: string | null;
  quotasBaisses?: QuotaBaisseResultat[];
  crees?: number;
} | null> {
  const { data, error } = await supabase
    .from("reglages")
    .select("valeur")
    .eq("cle", "minuit_dernier_run")
    .maybeSingle();
  if (error) throw error;
  return (data?.valeur as {
    jour?: string;
    at?: string;
    avertissement?: string | null;
    quotasBaisses?: QuotaBaisseResultat[];
    crees?: number;
  } | null) ?? null;
}

/** Progression du drain ELO (kick minuit + cron minute `rattrapage-elo-drain`). */
export async function lireEloDernierRun(): Promise<{
  at?: string;
  busy?: boolean;
  drain?: boolean;
  drainGen?: number;
  offset?: number;
  total?: number;
  traitesCumules?: number;
  restants?: number;
  done?: boolean;
  kick?: boolean;
  source?: string;
  jours?: number;
  detail?: string;
  comptesLot?: string[];
  erreurs?: Array<{ compteId: string; handle: string; erreur: string }>;
  /** Requalification des comptes, écrite en fin de drain. */
  classement?: {
    examines: number;
    changes: number;
    verrous: number;
    parCase: Record<Classement, number>;
  } | null;
} | null> {
  const { data, error } = await supabase
    .from("reglages")
    .select("valeur")
    .eq("cle", "elo_dernier_run")
    .maybeSingle();
  if (error) throw error;
  return (data?.valeur as {
    at?: string;
    busy?: boolean;
    drain?: boolean;
    drainGen?: number;
    offset?: number;
    total?: number;
    traitesCumules?: number;
    restants?: number;
    done?: boolean;
    kick?: boolean;
    source?: string;
    jours?: number;
    detail?: string;
    comptesLot?: string[];
    erreurs?: Array<{ compteId: string; handle: string; erreur: string }>;
    classement?: {
      examines: number;
      changes: number;
      verrous: number;
      parCase: Record<Classement, number>;
    } | null;
  } | null) ?? null;
}

export async function lirePrompt(cle: string): Promise<string> {
  const { data } = await supabase
    .from("prompts")
    .select("contenu")
    .eq("cle", cle)
    .maybeSingle();
  return data?.contenu ?? "";
}

export async function ecrirePrompt(cle: string, contenu: string): Promise<void> {
  const { error } = await supabase
    .from("prompts")
    .upsert({ cle, contenu, updated_at: new Date().toISOString() }, { onConflict: "cle" });
  if (error) throw error;
}

// --- Moteur -----------------------------------------------------------------

export const lancerExtraction = (compteReferenceId?: string) =>
  invoke<{ sujetsCrees: number }>("extraction", { compteReferenceId: compteReferenceId ?? null });

export const lancerPreparation = (sujetId?: string) =>
  invoke<{ etape?: string; idle?: boolean }>("preparation", { sujetId: sujetId ?? null });

/** Pipeline v-next : avance d'un pas l'import pré-calculé d'un contenu (ou la file). */
export const lancerImportContenu = (contenuId?: string) =>
  invoke<{
    ok: boolean;
    contenuId?: string;
    etape?: string;
    idle?: boolean;
    elo?: EloImportRapport | null;
    nettoyage?: { texte: string } | null;
  }>("import-contenu", {
    contenuId: contenuId ?? null,
  });

/** Avance le pipeline d'import d'un contenu sur plusieurs pas. */
export async function avancerImportContenuPlusieursPas(
  contenuId: string,
  maxPas = 8,
): Promise<string | undefined> {
  let derniere: string | undefined;
  for (let i = 0; i < maxPas; i += 1) {
    const r = await lancerImportContenu(contenuId).catch(() => null);
    if (!r) break;
    derniere = r.etape;
    if (
      r.idle ||
      r.etape === "done" ||
      r.etape === "rejete" ||
      r.etape === "elo_insuffisant"
    ) {
      break;
    }
  }
  return derniere;
}

/** Import v-next d'un TikTok isolé — enqueue serveur (drain autonome). */
export const importerContenuDepuisLien = (
  postUrl: string,
  compteReferenceId: string | null,
  labelIds?: string[],
) =>
  invoke<{
    ok: boolean;
    batchId: string;
    enqueued: number;
    skipped: number;
  }>("import-contenu", {
    postUrl,
    compteReferenceId,
    labelIds: labelIds ?? null,
  });

/** Liste les URLs photo inédites d'un compte (sans scrape lourd des visuels). */
export const listerSlideshowsCompte = (compteReferenceId: string) =>
  invoke<{
    ok: boolean;
    handle: string;
    urls: string[];
    total: number;
    connus: number;
    nouveaux: number;
    source: "page" | "apify" | "mixte";
  }>("import-contenu", {
    compteReferenceId,
    lister: true,
  });

/** Enfile les URLs d'un compte + kick workers serveur. */
export const enqueueImportCompte = (
  compteReferenceId: string,
  labelIds?: string[],
  langue?: string | null,
  opts?: { nouveauxSeulement?: boolean },
) =>
  invoke<{
    ok: boolean;
    handle: string;
    total: number;
    connus: number;
    /** Découverts sur le profil mais absents du stock. */
    manquants: number;
    nouveaux: number;
    source: string;
    /** Ce que la découverte a vu / raté, à afficher tel quel dans les logs. */
    diagnostic?: string[];
    batchId: string;
    enqueued: number;
    skipped: number;
    /** URLs écartées car elles ne pointaient pas vers un post précis. */
    invalides?: number;
    langue?: string | null;
  }>("import-contenu", {
    enqueueCompte: true,
    compteReferenceId,
    labelIds: labelIds ?? [],
    langue: langue ?? null,
    nouveauxSeulement: opts?.nouveauxSeulement ?? false,
  });

/** Enfile une liste d'URLs pour scrape+pipeline serveur. */
export const enqueueImportUrls = (opts: {
  urls: string[];
  compteReferenceId: string | null;
  labelIds?: string[];
  batchId?: string;
  /** Langue d'origine du TikTok (boost ELO). */
  langue?: string | null;
}) =>
  invoke<{
    ok: boolean;
    batchId: string;
    enqueued: number;
    skipped: number;
    /** URLs écartées car elles ne pointaient pas vers un post précis. */
    invalides?: string[];
  }>("import-contenu", {
    enqueueUrls: true,
    urls: opts.urls,
    compteReferenceId: opts.compteReferenceId,
    labelIds: opts.labelIds ?? [],
    batchId: opts.batchId ?? null,
    langue: opts.langue ?? null,
  });

export interface StatsImportBatch {
  total: number;
  pending: number;
  running: number;
  done: number;
  failed: number;
  contenusPending: number;
  contenusDone: number;
}

/**
 * Ce qui reste en cours côté serveur, tous batches confondus — exactement ce
 * que l'historique montre en « En file » et « Pipeline… ».
 *
 * Les lignes `failed` sont hors compte : le drain les reprend, et elles
 * repassent alors en `running`. Les compter bloquerait la séquence sur un
 * échec définitif.
 */
export async function lireMajSourcesRun(): Promise<MajSourcesRun | null> {
  const { data, error } = await supabase
    .from("reglages")
    .select("valeur")
    .eq("cle", "maj_sources_run")
    .maybeSingle();
  if (error) throw error;
  return (data?.valeur as MajSourcesRun | null) ?? null;
}

/** Démarre (ou reprend) la séquence persistée. Survit à la fermeture de l'onglet. */
export const demarrerMajSourcesServeur = (
  comptes: Array<{ id: string; handle: string; langue: string }>,
) =>
  invoke<{ ok: boolean; deja?: boolean; etat: MajSourcesRun }>("import-contenu", {
    majSourcesDemarrer: true,
    comptes,
  });

export const annulerMajSourcesServeur = () =>
  invoke<{ ok: boolean; etat: MajSourcesRun | null }>("import-contenu", {
    majSourcesAnnuler: true,
  });

/**
 * Progression d'un batch, lue directement en base.
 *
 * Elle passait par l'Edge Function : pendant un import la concurrence Edge est
 * déjà prise par les workers, et le suivi retombait en « Failed to send a
 * request to the Edge Function » toutes les 4 s, sur tous les comptes à la fois.
 * PostgREST suffit — et ne rentre pas en concurrence avec le scrape.
 */
export async function statsImportBatch(batchId: string): Promise<StatsImportBatch> {
  const lignes: Array<{ statut: string; contenu_id: string | null }> = [];
  for (let from = 0; ; from += PAGE_STATS_CONTENUS) {
    const { data, error } = await supabase
      .from("import_file")
      .select("statut, contenu_id")
      .eq("batch_id", batchId)
      .range(from, from + PAGE_STATS_CONTENUS - 1);
    if (error) throw error;
    const lot = (data ?? []) as Array<{ statut: string; contenu_id: string | null }>;
    lignes.push(...lot);
    if (lot.length < PAGE_STATS_CONTENUS) break;
  }

  const contenuIds = lignes.map((r) => r.contenu_id).filter((id): id is string => Boolean(id));
  let contenusPending = 0;
  let contenusDone = 0;
  // `in(...)` va dans l'URL : par lots, sinon un gros batch dépasse la taille max.
  for (const lot of decouperEnLots(contenuIds, 150)) {
    const { data, error } = await supabase
      .from("contenus")
      .select("import_statut, import_etape")
      .in("id", lot);
    if (error) throw error;
    for (const c of data ?? []) {
      if (c.import_statut === "done" || c.import_etape === "elo_insuffisant") contenusDone += 1;
      else contenusPending += 1;
    }
  }

  const parStatut = (s: string) => lignes.filter((r) => r.statut === s).length;
  return {
    total: lignes.length,
    pending: parStatut("pending"),
    running: parStatut("running"),
    done: parStatut("done"),
    failed: parStatut("failed"),
    contenusPending,
    contenusDone,
  };
}

/** Contenu d'un batch avec rapport ELO (pour logs live). */
export async function contenusEloDuBatch(batchId: string): Promise<
  Array<{
    contenuId: string;
    postUrl: string;
    importEtape: string | null;
    importErreur: string | null;
    statut: string | null;
    elo: EloImportRapport | null;
    forceSeuil: boolean;
  }>
> {
  // 30/11 : page par page (jusqu'à ~600 imports par batch, rien n'empêche d'en lancer plus de 1 000), et les
  // slideshows par paquets de 150 ids (un seul `.in(...)` de 600 ids dépassait la taille d'URL).
  const rows = await toutesLesLignes((de, a) =>
    supabase
      .from("import_file")
      .select("contenu_id, post_url")
      .eq("batch_id", batchId)
      .not("contenu_id", "is", null)
      .order("id")
      .range(de, a),
  );
  const ids = rows.map((r) => r.contenu_id as string).filter(Boolean);
  if (ids.length === 0) return [];
  const contenus = (
    await Promise.all(
      decouperEnLots(ids, 150).map(async (lot) => {
        const { data, error: cErr } = await supabase
          .from("contenus")
          .select(
            "id, statut, import_etape, import_erreur, import_elo_rapport, import_elo_force_seuil, source_url",
          )
          .in("id", lot);
        if (cErr) throw cErr;
        return data ?? [];
      }),
    )
  ).flat();
  const byId = new Map(contenus.map((c) => [c.id as string, c]));
  return rows.flatMap((r) => {
    const c = byId.get(r.contenu_id as string);
    if (!c) return [];
    return [
      {
        contenuId: c.id as string,
        postUrl: (r.post_url as string) || (c.source_url as string) || "",
        importEtape: (c.import_etape as string | null) ?? null,
        importErreur: (c.import_erreur as string | null) ?? null,
        statut: (c.statut as string | null) ?? null,
        elo: (c.import_elo_rapport as EloImportRapport | null) ?? null,
        forceSeuil: Boolean(c.import_elo_force_seuil),
      },
    ];
  });
}

export interface ImportHistoriqueLigne {
  fileId: string;
  postUrl: string;
  fileStatut: string;
  fileErreur: string | null;
  batchId: string | null;
  createdAt: string;
  contenuId: string | null;
  contenuStatut: string | null;
  importStatut: string | null;
  importEtape: string | null;
  importErreur: string | null;
  vues: number | null;
  pertinence: number | null;
  elo: EloImportRapport | null;
  forceSeuil: boolean;
  titre: string | null;
}

/** Historique des imports (file serveur + ELO persisté). */
export async function listerHistoriqueImports(
  limit = 15,
): Promise<{ lignes: ImportHistoriqueLigne[]; hasMore: boolean }> {
  // +1 pour savoir s'il reste une page sans compter en SQL.
  const { data, error } = await supabase
    .from("import_file")
    .select(
      "id, post_url, statut, erreur, batch_id, created_at, contenu_id, contenus:contenu_id(id, titre, statut, import_statut, import_etape, import_erreur, vues_source, pertinence_score, import_elo_rapport, import_elo_force_seuil)",
    )
    .order("created_at", { ascending: false })
    .limit(limit + 1);
  if (error) throw error;
  const rows = data ?? [];
  const hasMore = rows.length > limit;
  const lignes = rows.slice(0, limit).map((r) => {
    const c = Array.isArray(r.contenus) ? r.contenus[0] : r.contenus;
    const contenu = c as
      | {
          id: string;
          titre: string | null;
          statut: string;
          import_statut: string;
          import_etape: string | null;
          import_erreur: string | null;
          vues_source: number | null;
          pertinence_score: number | null;
          import_elo_rapport: EloImportRapport | null;
          import_elo_force_seuil: boolean | null;
        }
      | null
      | undefined;
    return {
      fileId: r.id as string,
      postUrl: r.post_url as string,
      fileStatut: r.statut as string,
      fileErreur: (r.erreur as string | null) ?? null,
      batchId: (r.batch_id as string | null) ?? null,
      createdAt: r.created_at as string,
      contenuId: contenu?.id ?? (r.contenu_id as string | null) ?? null,
      contenuStatut: contenu?.statut ?? null,
      importStatut: contenu?.import_statut ?? null,
      importEtape: contenu?.import_etape ?? null,
      importErreur: contenu?.import_erreur ?? null,
      vues: contenu?.vues_source ?? null,
      pertinence: contenu?.pertinence_score ?? null,
      elo: contenu?.import_elo_rapport ?? null,
      forceSeuil: Boolean(contenu?.import_elo_force_seuil),
      titre: contenu?.titre ?? null,
    };
  });
  return { lignes, hasMore };
}

/** Boost ELO au seuil + relance le pipeline (nettoyage…). */
export const forcerImportEloContenu = (contenuId: string) =>
  invoke<{
    ok: boolean;
    contenuId?: string;
    elo?: EloImportRapport | null;
    langues?: string[];
    error?: string;
  }>("import-contenu", { forcerElo: true, contenuId });

/** Scrape v-next d'un compte de référence → jusqu'à N contenus en file (legacy série). */
export const scraperSourceVersContenus = (compteReferenceId: string) =>
  invoke<{ ok: boolean; crees: number; ids: string[]; scrapes?: number }>(
    "import-contenu",
    {
      compteReferenceId,
      scrape: true,
    },
  );

/** Pipeline minuit v-next : stats → (scores PAUSE) → assignation contenus. */
export const lancerMinuitVnext = (body: Record<string, unknown> = {}) =>
  invoke<{ ok: boolean; saute?: boolean; jour?: string }>("minuit-vnext", body);

/** Résultat de l'étape `tierlist` pour un seul contenu. */
export interface RelanceRequalif {
  requalifies: number;
  enAttente: number;
  sansMesure: number;
  details?: Array<{ avant: Tier; apres: Tier; regle: string }>;
}

/**
 * Requalifie un slideshow sans attendre minuit — `forcer` court-circuite le
 * flag moteur et la pause d'assignation, c'est une action admin explicite.
 */
export const relancerRequalifContenu = (contenuId: string) =>
  invoke<{ ok: boolean; saute?: boolean; raison?: string; tierlist?: RelanceRequalif }>(
    "minuit-vnext",
    { etapes: ["tierlist"], contenuId, forcer: true },
  );

export const lancerScoringVnext = (compteId?: string) =>
  invoke<{ ok: boolean; contenus: number; comptes: number }>("scoring", {
    compteId: compteId ?? null,
  });

export type RattrapageEloLog = {
  at: string;
  level: "info" | "ok" | "warn" | "error";
  message: string;
  detail?: string;
};

export type RattrapageEloBrief = {
  resume: string;
  fenetre: string;
  passages: number;
  stats: {
    comptes: number;
    releves: number;
    sansMatch: number;
    fallbackUrl: number;
    fallbackCoherence: number;
    erreurs: number;
  };
  eloLangue: {
    appliques: number;
    ignores: number;
    deltaNet: number;
    hausses: number;
    baisses: number;
    top: Array<{
      passageId: string;
      contenuId: string;
      compteId: string;
      handle: string | null;
      langue: string;
      date: string | null;
      vues: number;
      avant: number;
      apres: number;
      delta: number;
    }>;
  };
};

/** Rattrapage (4 jours Paris) : stats des posts publiés → deltas ELO langue (vues). */
export const lancerRattrapageElo = (opts?: {
  compteId?: string;
  jours?: number;
  forcer?: boolean;
  dryRun?: boolean;
  /** Figé seulement vues_globales_jour (fin de run live). */
  snapshot?: boolean;
}) =>
  invoke<{
    ok: boolean;
    fenetre: { debut: string; fin: string; jours: number };
    stats: {
      comptes: number;
      releves: number;
      fallbackUrl: number;
      fallbackCoherence: number;
      sansMatch: number;
      erreurs: Array<{ compteId: string; handle?: string | null; erreur: string }>;
    };
    eloLangue: {
      appliques: number;
      ignores: number;
      deltas: number;
      hausses: number;
      baisses: number;
    };
    brief: RattrapageEloBrief;
    logs: RattrapageEloLog[];
    dryRun: boolean;
    snapshot?: {
      jour: string;
      vues_totales: number;
      vues_delta: number | null;
      nb_comptes: number;
    };
    error?: string;
  }>("rattrapage-elo", {
    compteId: opts?.compteId ?? null,
    jours: opts?.jours ?? 4,
    forcer: opts?.forcer ?? false,
    dryRun: opts?.dryRun ?? false,
    snapshot: opts?.snapshot ?? false,
  });

export type RattrapageEloResultat = Awaited<ReturnType<typeof lancerRattrapageElo>>;

export type RattrapageEloProgress = {
  index: number;
  total: number;
  compteId: string;
  handle: string | null;
  phase: "start" | "done" | "error";
  logs: RattrapageEloLog[];
  briefPartial: RattrapageEloBrief | null;
  erreur?: string;
};

/** Ajoute des jours calendaires en ancrage Paris (midi UTC → format en-CA). */
function ajouterJoursParisCalendaire(yyyyMmDd: string, delta: number): string {
  const d = new Date(`${yyyyMmDd}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(d);
}

/** Nombre de jours calendaires Paris entre deux YYYY-MM-DD (fin − début). */
function diffJoursParis(debut: string, fin: string): number {
  const a = new Date(`${debut}T12:00:00Z`).getTime();
  const b = new Date(`${fin}T12:00:00Z`).getTime();
  return Math.round((b - a) / 86_400_000);
}

/** Tous les comptes en process (warmup terminé) avec @ — ELO + metrics. */
async function comptesPourRattrapage(
  _jours: number,
): Promise<Array<{ id: string; handle: string | null }>> {
  // 30/11 : page par page (1 108 comptes actifs avec @ : la fin de l'alphabet manquait).
  const comptes = await toutesLesLignes((de, a) =>
    supabase
      .from("comptes")
      .select("id, handle_tiktok, warmup_started_at, warmup_ends_at")
      .eq("is_active", true)
      .not("handle_tiktok", "is", null)
      .order("handle_tiktok")
      .order("id")
      .range(de, a),
  );

  return comptes
    .filter((c) =>
      compteEnProcessus({
        warmup_started_at: c.warmup_started_at as string | null,
        warmup_ends_at: c.warmup_ends_at as string | null,
      }),
    )
    .map((c) => ({
      id: c.id as string,
      handle: (c.handle_tiktok as string | null) ?? null,
    }));
}

function fusionnerBriefs(
  jours: number,
  parts: RattrapageEloBrief[],
  erreurs: number,
): RattrapageEloBrief {
  const empty: RattrapageEloBrief = {
    resume: "",
    fenetre: parts[0]?.fenetre ?? `${jours}j`,
    passages: 0,
    stats: {
      comptes: 0,
      releves: 0,
      sansMatch: 0,
      fallbackUrl: 0,
      fallbackCoherence: 0,
      erreurs,
    },
    eloLangue: {
      appliques: 0,
      ignores: 0,
      deltaNet: 0,
      hausses: 0,
      baisses: 0,
      top: [],
    },
  };
  const agg = parts.reduce((a, b) => {
    a.passages += b.passages;
    a.stats.comptes += b.stats.comptes;
    a.stats.releves += b.stats.releves;
    a.stats.sansMatch += b.stats.sansMatch;
    a.stats.fallbackUrl += b.stats.fallbackUrl;
    a.stats.fallbackCoherence += b.stats.fallbackCoherence;
    a.eloLangue.appliques += b.eloLangue.appliques;
    a.eloLangue.ignores += b.eloLangue.ignores;
    a.eloLangue.deltaNet += b.eloLangue.deltaNet;
    a.eloLangue.hausses += b.eloLangue.hausses;
    a.eloLangue.baisses += b.eloLangue.baisses;
    a.eloLangue.top.push(...b.eloLangue.top);
    return a;
  }, empty);

  agg.eloLangue.top = [...agg.eloLangue.top]
    .sort((x, y) => Math.abs(y.delta) - Math.abs(x.delta))
    .slice(0, 12);
  const delta = Math.round(agg.eloLangue.deltaNet * 10) / 10;
  const deltaStr = delta > 0 ? `+${delta.toFixed(1)}` : delta.toFixed(1);
  agg.resume =
    `${agg.fenetre} · ${agg.stats.releves} stats · ` +
    `${agg.eloLangue.appliques} ELO langue (${agg.eloLangue.hausses}↑ ${agg.eloLangue.baisses}↓, Δ ${deltaStr})` +
    (agg.stats.sansMatch ? ` · ${agg.stats.sansMatch} sans match` : "") +
    (erreurs ? ` · ${erreurs} erreur(s)` : "");
  agg.stats.erreurs = erreurs;
  return agg;
}

function estTimeoutEdge(err: unknown): boolean {
  const m = err instanceof Error ? err.message : String(err);
  return /idle timeout|150s|Timeout Edge/i.test(m);
}

/** Erreur réseau / gateway supabase-js — souvent après un Relancer long. */
function estFetchEdgeEchoue(err: unknown): boolean {
  const m = err instanceof Error ? err.message : String(err);
  return /Failed to send a request to the Edge Function|Failed to fetch|NetworkError|Load failed/i.test(
    m,
  );
}

async function sleepMs(ms: number): Promise<void> {
  await new Promise((r) => setTimeout(r, ms));
}

/** Un compte ELO : 1 essai, puis retry fenêtre courte si timeout 150s. */
async function lancerRattrapageEloCompteRobuste(opts: {
  compteId: string;
  jours: number;
  forcer: boolean;
}): Promise<RattrapageEloResultat> {
  try {
    return await lancerRattrapageElo(opts);
  } catch (e) {
    if (!estTimeoutEdge(e)) throw e;
    // 2e chance : fenêtre plus courte pour rester sous 150s.
    return await lancerRattrapageElo({
      compteId: opts.compteId,
      jours: Math.min(2, opts.jours),
      forcer: opts.forcer,
    });
  }
}

/**
 * Rattrapage compte-par-compte (évite le timeout Edge 150s) avec
 * progression + logs live via `onProgress`.
 * Ne throw jamais pour un timeout partiel — continue les autres comptes.
 */
export async function lancerRattrapageEloLive(opts?: {
  jours?: number;
  forcer?: boolean;
  onProgress?: (p: RattrapageEloProgress) => void;
}): Promise<{
  ok: boolean;
  brief: RattrapageEloBrief;
  logs: RattrapageEloLog[];
  stats: RattrapageEloResultat["stats"];
  eloLangue: RattrapageEloResultat["eloLangue"];
  fenetre: { debut: string; fin: string; jours: number };
}> {
  const jours = opts?.jours ?? 4;
  const forcer = opts?.forcer ?? false;
  const onProgress = opts?.onProgress;

  const comptes = await comptesPourRattrapage(jours);
  const logs: RattrapageEloLog[] = [];
  const briefs: RattrapageEloBrief[] = [];
  const erreurs: Array<{ compteId: string; handle?: string | null; erreur: string }> = [];
  let fenetre = { debut: aujourdhui(), fin: aujourdhui(), jours };
  let releves = 0;
  let sansMatch = 0;
  let fallbackUrl = 0;
  let fallbackCoherence = 0;
  let eloLangue = {
    appliques: 0,
    ignores: 0,
    deltas: 0,
    hausses: 0,
    baisses: 0,
  };
  const pushLog = (level: RattrapageEloLog["level"], message: string, detail?: string) => {
    logs.push({ at: new Date().toISOString(), level, message, detail });
  };

  pushLog(
    "info",
    `Rattrapage ELO live — ${comptes.length} compte(s) actifs (${jours}j)`,
  );
  onProgress?.({
    index: 0,
    total: comptes.length,
    compteId: "",
    handle: null,
    phase: "start",
    logs: [...logs],
    briefPartial: null,
  });

  if (comptes.length === 0) {
    pushLog("warn", "Aucun compte actif avec @ TikTok");
    const brief = fusionnerBriefs(jours, [], 0);
    brief.resume = `Aucun compte à traiter (${jours}j)`;
    return {
      ok: true,
      brief,
      logs,
      stats: {
        comptes: 0,
        releves: 0,
        fallbackUrl: 0,
        fallbackCoherence: 0,
        sansMatch: 0,
        erreurs: [],
      },
      eloLangue,
      fenetre,
    };
  }

  for (let i = 0; i < comptes.length; i++) {
    const c = comptes[i]!;
    pushLog("info", `[${i + 1}/${comptes.length}] @${c.handle ?? c.id.slice(0, 8)} — démarrage`);
    onProgress?.({
      index: i + 1,
      total: comptes.length,
      compteId: c.id,
      handle: c.handle,
      phase: "start",
      logs: [...logs],
      briefPartial: briefs.length ? fusionnerBriefs(jours, briefs, erreurs.length) : null,
    });

    try {
      const r = await lancerRattrapageEloCompteRobuste({
        compteId: c.id,
        jours,
        forcer,
      });
      fenetre = r.fenetre;
      for (const l of r.logs ?? []) logs.push(l);
      if (r.brief) briefs.push(r.brief);
      releves += r.stats.releves;
      sansMatch += r.stats.sansMatch ?? 0;
      fallbackUrl += r.stats.fallbackUrl;
      fallbackCoherence += r.stats.fallbackCoherence;
      erreurs.push(...(r.stats.erreurs ?? []));
      eloLangue.appliques += r.eloLangue.appliques;
      eloLangue.ignores += r.eloLangue.ignores;
      eloLangue.deltas += r.eloLangue.deltas;
      eloLangue.hausses += r.eloLangue.hausses ?? 0;
      eloLangue.baisses += r.eloLangue.baisses ?? 0;
      pushLog(
        "ok",
        `[${i + 1}/${comptes.length}] @${c.handle ?? "?"} — OK`,
        `${r.stats.releves} stats · ${r.eloLangue.appliques} ELO langue`,
      );
      onProgress?.({
        index: i + 1,
        total: comptes.length,
        compteId: c.id,
        handle: c.handle,
        phase: "done",
        logs: [...logs],
        briefPartial: fusionnerBriefs(jours, briefs, erreurs.length),
      });
    } catch (e) {
      const erreur = e instanceof Error ? e.message : String(e);
      const detail = estTimeoutEdge(e)
        ? `${erreur} — compte sauté, on continue`
        : erreur;
      erreurs.push({ compteId: c.id, handle: c.handle, erreur: detail });
      pushLog("error", `[${i + 1}/${comptes.length}] @${c.handle ?? "?"} — échec`, detail);
      onProgress?.({
        index: i + 1,
        total: comptes.length,
        compteId: c.id,
        handle: c.handle,
        phase: "error",
        logs: [...logs],
        briefPartial: briefs.length ? fusionnerBriefs(jours, briefs, erreurs.length) : null,
        erreur: detail,
      });
    }
  }

  // Snapshot vues globales (Pilotage : courbe Δ j0−j1).
  try {
    pushLog("info", "Snapshot vues globales…");
    const snapRes = await lancerRattrapageElo({ snapshot: true });
    for (const l of snapRes.logs ?? []) logs.push(l);
    if (snapRes.snapshot) {
      pushLog(
        "ok",
        `Snapshot ${snapRes.snapshot.jour}`,
        `total ${snapRes.snapshot.vues_totales} · Δ ${snapRes.snapshot.vues_delta ?? "n/a"}`,
      );
    }
  } catch (e) {
    pushLog(
      "warn",
      "Snapshot vues globales échoué",
      e instanceof Error ? e.message : String(e),
    );
  }

  const brief = fusionnerBriefs(jours, briefs, erreurs.length);
  pushLog("ok", "Rattrapage terminé", brief.resume);

  return {
    ok: true,
    brief,
    logs,
    stats: {
      comptes: comptes.length,
      releves,
      fallbackUrl,
      fallbackCoherence,
      sansMatch,
      erreurs,
    },
    eloLangue,
    fenetre,
  };
}

export const lancerAssignationContenu = (opts?: {
  compteId?: string;
  date?: string;
  forcer?: boolean;
}) =>
  invoke<{ ok: boolean; jour: string; resultats: unknown[] }>("assignation-contenu", {
    compteId: opts?.compteId ?? null,
    date: opts?.date ?? null,
    forcer: opts?.forcer ?? false,
  });

/** Drain variations v-next : un contenu gagnant → un remix. */
export const lancerVariations = (forcer = false) =>
  invoke<{ ok: boolean; idle?: boolean; contenuId?: string; parentId?: string; langue?: string }>(
    "variations",
    { forcer },
  );

/** Importe un slideshow depuis un lien TikTok collé à la main : scrape ce seul
 *  post et en fait un sujet, rattaché à un compte de référence (pour que ses
 *  visuels rejoignent la bonne bibliothèque). Le nettoyage et la composition
 *  suivent le cours normal ensuite. */
export const importerDepuisLien = (postUrl: string, compteReferenceId: string | null) =>
  invoke<{ ok: boolean; sujetId: string | null; reused: boolean; error?: string }>("extraction", {
    postUrl,
    compteReferenceId,
  });

/** Rentre un lien TikTok DIRECTEMENT dans le stock reproductible d'une source
 *  (le lien peut venir d'une autre source — il se range ici). On l'importe en le
 *  marquant « à garder » puis on déclenche sa préparation (nettoyage) ; il
 *  apparaît dans le stock une fois nettoyé. */
export async function ajouterLienAuStock(
  postUrl: string,
  compteReferenceId: string,
): Promise<{ sujetId: string | null; reused: boolean }> {
  const r = await invoke<{ ok: boolean; sujetId: string | null; reused: boolean; error?: string }>(
    "extraction",
    { postUrl, compteReferenceId, reproductible: true },
  );
  if (r.sujetId) await lancerPreparation(r.sujetId).catch(() => {});
  return { sujetId: r.sujetId, reused: r.reused };
}

/**
 * Assigne un TikTok précis à un créateur pour une date : on importe le lien (→
 * sujet, rattaché au compte de référence du créateur), puis on fabrique le post
 * pour ce créateur à cette date. Le nettoyage/traduction/Sophia suivent tout
 * seuls (le post attend la préparation avant de se composer).
 */
export async function assignerTikTok(input: {
  url: string;
  compteId: string;
  type?: string;
  date?: string;
  estTest?: boolean;
}): Promise<{ postId: string; reused: boolean }> {
  const { data: compte } = await supabase
    .from("comptes")
    .select("compte_reference_id")
    .eq("id", input.compteId)
    .single();

  const imp = await importerDepuisLien(input.url.trim(), compte?.compte_reference_id ?? null);
  if (!imp.sujetId) throw new Error(imp.error ?? "Aucun post photo trouvé à ce lien.");

  // On crée juste la COQUILLE du post et on rend la main TOUT DE SUITE. Le
  // nettoyage puis la composition (Sophia) sont ensuite PILOTÉS depuis la page du
  // post — progression visible, substitution d'image possible, et REPRISE si
  // l'onglet a dormi. Avant, tout se jouait dans ce seul appel de plusieurs
  // minutes : dès que l'ordi se mettait en veille, le test mourait sans trace.
  const post = await lancerComposition({
    compteId: input.compteId,
    sujetId: imp.sujetId,
    type: input.type,
    date: input.date,
    estTest: input.estTest,
  });
  return { postId: post.postId, reused: imp.reused };
}

export const lancerAssignation = (
  compteId?: string,
  type?: string,
  /** Mode test : crée un post même si le quota du jour est atteint. */
  forcer = false,
) =>
  invoke<{ resultats: Array<{ compteId: string; crees: number; types?: string[] }> }>(
    "assignation",
    { compteId: compteId ?? null, type: type ?? null, forcer, manuel: true },
  );

/** Assignation du jour (v-next) : labels ∩ + score → passages (+ pont posts).
 *  Contourne la pause auto via `manuel`. Appelle `assignation` (cutover côté Edge
 *  — plus de recycle). Quota = posts_par_jour du compte (1–3). */
export type QuotaBaisseResultat = {
  compteId: string;
  nom: string;
  avant: number;
  apres: number;
  raison: string;
};

export type AssignationJourResultat = {
  ok?: boolean;
  jour: string;
  resultats: Array<{
    compteId: string;
    crees: number;
    passageIds?: string[];
    types?: string[];
    erreur?: string;
    raison?: string;
    quotaBaisse?: {
      avant: number;
      apres: number;
      raison: string;
      nom?: string;
    };
  }>;
  quotasBaisses?: QuotaBaisseResultat[];
  avertissement?: string;
  saute?: boolean;
  raison?: string;
};

export const lancerAssignationJour = (date: string, compteId?: string) =>
  invoke<AssignationJourResultat>("assignation", {
    date,
    manuel: true,
    compteId: compteId ?? null,
  });

export type AssignationTestResultat = {
  ok?: boolean;
  jour: string;
  test?: boolean;
  resultats: Array<{
    compteId: string;
    crees: number;
    passageIds?: string[];
    erreur?: string;
    raison?: string;
  }>;
};

export type AssignationTestLog = {
  at: string;
  detail: string;
  statut?: string;
};

/**
 * Assignation test UN compte — NDJSON streamé (évite idle Edge 150s) + logs.
 * Face swap / deck peuvent durer plusieurs minutes.
 */
export async function lancerAssignationTestCompte(
  date: string,
  compteId: string,
  onLog?: (ligne: AssignationTestLog) => void,
): Promise<AssignationTestResultat> {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const anon = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !anon) throw new Error("Supabase non configuré");

  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) throw new Error("Session expirée — reconnecte-toi.");

  const res = await fetch(`${url}/functions/v1/assignation`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      apikey: anon,
      "Content-Type": "application/json",
      Accept: "application/x-ndjson",
    },
    body: JSON.stringify({
      date,
      compteId,
      manuel: true,
      test: true,
      stream: true,
    }),
  });

  if (!res.ok || !res.body) {
    let message = `Edge assignation ${res.status}`;
    try {
      const j = (await res.json()) as { error?: string };
      if (j?.error) message = j.error;
    } catch {
      // ignore
    }
    if (/idle timeout|150s/i.test(message)) {
      message =
        "Timeout Edge (150s) — relance le test (stream NDJSON requis pour UGC / deck).";
    }
    throw new Error(message);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let dernier: Record<string, unknown> | null = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lignes = buffer.split("\n");
    buffer = lignes.pop() ?? "";
    for (const ligne of lignes) {
      const trim = ligne.trim();
      if (!trim) continue;
      try {
        const ev = JSON.parse(trim) as Record<string, unknown>;
        dernier = ev;
        const detail = typeof ev.detail === "string" ? ev.detail : "";
        if (detail) {
          onLog?.({
            at: typeof ev.at === "string" ? ev.at : new Date().toISOString(),
            detail,
            statut: typeof ev.statut === "string" ? ev.statut : undefined,
          });
        }
        if (ev.statut === "echec" && ev.etape !== "ready" && detail) {
          // échec partiel loggé — le ready final tranche
        }
      } catch {
        // ligne partielle
      }
    }
  }

  if (!dernier) throw new Error("Assignation test : aucune réponse stream");

  if (dernier.etape === "ready" && dernier.ok === false) {
    throw new Error(
      typeof dernier.error === "string"
        ? dernier.error
        : typeof dernier.detail === "string"
          ? dernier.detail
          : "Assignation test échouée",
    );
  }

  if (dernier.statut === "echec" && !Array.isArray(dernier.resultats)) {
    throw new Error(
      typeof dernier.detail === "string" ? dernier.detail : "Assignation test échouée",
    );
  }

  return {
    ok: true,
    jour: String(dernier.jour ?? date),
    test: true,
    resultats: Array.isArray(dernier.resultats)
      ? (dernier.resultats as AssignationTestResultat["resultats"])
      : [],
  };
}

/** Rollback assignation test (compte + jour) — posts/passages/médias UGC swap. */
export const annulerAssignationTestCompte = (date: string, compteId: string) =>
  invoke<{
    ok: boolean;
    jour: string;
    compteId: string;
    posts: number;
    passages: number;
    medias: number;
  }>("assignation", {
    action: "annuler_test",
    date,
    compteId,
  });

export type { AssignationABlancLog, AssignationABlancResultat };

/**
 * Appelle la fonction `assignation-a-blanc` et lit son flux NDJSON : chaque
 * ligne qui porte un `detail` part dans `onLog`, la ligne `ready` finale est
 * rendue (elle porte `resultat`, partiel compris). Partagé par le test d'un
 * compte et le test de notation / placement de quelques slideshows.
 */
/** 30/11 : le serveur refuse un 2e test à blanc sur la même instance (409) : on peut réessayer. */
export class InstanceABlancOccupee extends Error {}

/** Attente avant un nouvel essai quand l'instance est occupée : 4 à 8 s. */
const ATTENTE_INSTANCE_MS = () => 4_000 + Math.random() * 4_000;
/** Au plus 10 minutes d'attente (les autres tests finissent en 150 s chacun au plus). */
const ESSAIS_INSTANCE_MAX = 100;

async function posterFluxABlanc(
  corps: Record<string, unknown>,
  onLog?: (ligne: AssignationABlancLog) => void,
): Promise<Record<string, unknown>> {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const anon = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !anon) throw new Error("Supabase non configuré");

  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) throw new Error("Session expirée — reconnecte-toi.");

  const res = await fetch(`${url}/functions/v1/assignation-a-blanc`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      apikey: anon,
      "Content-Type": "application/json",
      Accept: "application/x-ndjson",
    },
    body: JSON.stringify(corps),
  });

  if (!res.ok || !res.body) {
    let message = `Edge assignation-a-blanc ${res.status}`;
    try {
      const j = (await res.json()) as { error?: string };
      if (j?.error) message = j.error;
    } catch {
      // corps non JSON : on garde le statut
    }
    if (/idle timeout|150s/i.test(message)) {
      message = "Timeout Edge (150s) — relance le test à blanc.";
    }
    if (res.status === 409) throw new InstanceABlancOccupee(message);
    throw new Error(message);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let tampon = "";
  let pret: Record<string, unknown> | null = null;
  const traiter = (lignes: unknown[]) => {
    for (const brut of lignes) {
      if (!brut || typeof brut !== "object") continue;
      const ev = brut as Record<string, unknown>;
      if (ev.etape === "ready") pret = ev;
      const detail = typeof ev.detail === "string" ? ev.detail : "";
      if (detail) {
        onLog?.({
          at: typeof ev.at === "string" ? ev.at : new Date().toISOString(),
          detail,
          statut: typeof ev.statut === "string" ? ev.statut : undefined,
          etape: typeof ev.etape === "string" ? ev.etape : undefined,
        });
      }
    }
  };
  try {
    let fini = false;
    while (!fini) {
      const { done, value } = await reader.read();
      fini = done;
      if (done) break;
      const { lignes, reste } = decouperLignesNdjson(tampon + decoder.decode(value, { stream: true }));
      tampon = reste;
      traiter(lignes);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(
      /idle timeout|150s|network|aborted/i.test(message)
        ? "Flux du test à blanc interrompu (timeout Edge ?) — relance le test."
        : message,
    );
  }
  traiter(decouperLignesNdjson(`${tampon}\n`).lignes);

  const fin = pret as Record<string, unknown> | null;
  if (!fin) throw new Error("Test à blanc : aucune réponse du flux");
  // Erreur pendant le run : le résultat PARTIEL (journal compris) est rendu,
  // l'écran affiche `erreurRun`. Sans résultat du tout, c'est une erreur.
  if (!fin.resultat) {
    throw new Error(
      typeof fin.error === "string"
        ? fin.error
        : typeof fin.detail === "string"
          ? fin.detail
          : "Test à blanc échoué",
    );
  }
  return fin;
}

/**
 * Assignation test À BLANC d'un compte (fonction `assignation-a-blanc`) : le
 * vrai code de la nuit, rien d'écrit nulle part. NDJSON streamé + logs, comme
 * l'assignation test. Rend le résultat reconstruit (créneaux, écritures
 * évitées, appels bloqués, limites).
 */
export async function lancerAssignationABlanc(
  date: string,
  compteId: string,
  ia: boolean,
  onLog?: (ligne: AssignationABlancLog) => void,
  /** BLEO : suivre le plan du tirage comme après la bascule. */
  bleo = false,
): Promise<AssignationABlancResultat> {
  const fin = await posterFluxABlanc({ date, compteId, ia, bleo }, onLog);
  return fin.resultat as AssignationABlancResultat;
}

/**
 * Test à blanc « contenus » : la notation (calcul du rattrapage ; pas pour
 * Sophia) puis le placement d'une application, sur 1 à 3 slideshows : la
 * référence (angle actif du label, ou sans angle) et un placement par angle
 * en test du label, pour comparer. IA toujours utilisée, rien n'est
 * enregistré. `langue` absente : langue source de chaque slideshow.
 */
export async function lancerContenusABlanc(
  applicationId: string,
  contenuIds: string[],
  langue: string | null,
  onLog?: (ligne: AssignationABlancLog) => void,
): Promise<ContenusABlancResultat> {
  const corps = {
    mode: "contenus",
    applicationId,
    contenuIds,
    ...(langue ? { langue } : {}),
  };
  // 30/11 : plusieurs tests lancés ensemble (un par lot, un par label) peuvent tomber sur la même instance, qui n'en
  // fait qu'un à la fois (409) : on attend et on réessaie, au lieu d'échouer.
  for (let essai = 1; ; essai += 1) {
    try {
      const fin = await posterFluxABlanc(corps, onLog);
      return fin.resultat as ContenusABlancResultat;
    } catch (e) {
      if (!(e instanceof InstanceABlancOccupee) || essai >= ESSAIS_INSTANCE_MAX) throw e;
      if (essai === 1) {
        onLog?.({ at: new Date().toISOString(), detail: "Un autre test tourne sur le serveur : en attente de son tour…" });
      }
      await new Promise((r) => setTimeout(r, ATTENTE_INSTANCE_MS()));
    }
  }
}

/** Ids des labels qui servent une application (`label_applications`) ; [] avant 0256. */
export async function listerLabelIdsApplication(applicationId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from("label_applications")
    .select("label_id")
    .eq("application_id", applicationId);
  if (error) {
    if (estErreurSchemaAbsent(error)) return [];
    throw error;
  }
  return [...new Set((data ?? []).map((r) => r.label_id as string).filter(Boolean))];
}

/**
 * Slideshows d'un label que le rattrapage noterait : valides et importés, les
 * plus récents d'abord. Filtre serveur par label (jointure), et par titre si
 * `recherche` est donnée — jamais la liste complète du label (> 1 000 lignes).
 */
export async function listerSlideshowsLabelABlanc(
  labelId: string,
  recherche = "",
  limite = 150,
): Promise<SlideshowABlanc[]> {
  let q = supabase
    .from("contenus")
    .select("id, titre, langue_source, vues_source, created_at, structure_slides, contenu_labels!inner(label_id)")
    .eq("contenu_labels.label_id", labelId)
    .eq("statut", "valide")
    .eq("import_statut", "done")
    .order("created_at", { ascending: false })
    .limit(limite);
  const r = recherche.trim();
  if (r) q = q.ilike("titre", `%${r}%`);
  const { data, error } = await q;
  if (error) throw error;
  const lignes = (data ?? []) as Array<Record<string, unknown>>;
  // 30/11 : les images des slides (aperçu dans la liste et les résultats), lues dans la médiathèque. Un échec de
  // lecture ne bloque pas le test : la liste reste, sans images.
  const medias = new Map(lignes.map((c) => [String(c.id), mediasDesSlides(c.structure_slides)]));
  const ids = [...new Set([...medias.values()].flat())];
  const urls = new Map<string, string>();
  for (const lot of decouperEnLots(ids, 300)) {
    const { data: m } = await supabase.from("media_library").select("id, url").in("id", lot);
    for (const x of (m ?? []) as Array<{ id: string; url: string | null }>) if (x.url) urls.set(String(x.id), x.url);
  }
  return lignes.map((c) => ({
    id: String(c.id),
    titre: (c.titre as string | null) ?? null,
    langue_source: (c.langue_source as string | null) ?? null,
    vues_source: c.vues_source === null || c.vues_source === undefined ? null : Number(c.vues_source),
    created_at: String(c.created_at ?? ""),
    slides: (medias.get(String(c.id)) ?? []).map((id) => urls.get(id)).filter((u): u is string => Boolean(u)),
  }));
}

const LARGEUR_ASSIGN_FRONT = 6;

async function assignerCompteAvecRetry(
  date: string,
  compteId: string,
): Promise<AssignationJourResultat["resultats"][number]> {
  let dernierErr: unknown = null;
  for (let essai = 0; essai < 3; essai++) {
    try {
      if (essai > 0) await sleepMs(1500 * essai);
      const r = await lancerAssignationJour(date, compteId);
      return (
        r.resultats?.[0] ?? {
          compteId,
          crees: 0,
          raison: r.raison ?? "Aucun résultat",
        }
      );
    } catch (e) {
      dernierErr = e;
      if (!estFetchEdgeEchoue(e) && !estTimeoutEdge(e)) break;
    }
  }
  const erreur = dernierErr instanceof Error ? dernierErr.message : String(dernierErr);
  return {
    compteId,
    crees: 0,
    erreur: estTimeoutEdge(dernierErr) || estFetchEdgeEchoue(dernierErr)
      ? `${erreur} — compte sauté après retry`
      : erreur,
  };
}

function synthetiserQuotasDepuisResultats(
  resultats: AssignationJourResultat["resultats"],
): Pick<AssignationJourResultat, "quotasBaisses" | "avertissement"> {
  const quotasBaisses: QuotaBaisseResultat[] = resultats
    .filter((r) => r.quotaBaisse)
    .map((r) => ({
      compteId: r.compteId,
      nom: r.quotaBaisse!.nom ?? r.compteId.slice(0, 8),
      avant: r.quotaBaisse!.avant,
      apres: r.quotaBaisse!.apres,
      raison: r.quotaBaisse!.raison,
    }));
  const avertissement =
    quotasBaisses.length > 0
      ? `Lowered quota (${quotasBaisses.length}) — pool trop mince : ` +
        quotasBaisses.map((q) => `${q.nom} ${q.avant}→${q.apres}`).join(" · ")
      : undefined;
  return { quotasBaisses, avertissement };
}

/**
 * Assignation compte-par-compte (évite timeout Edge 150s sur Relancer).
 * Continue même si un compte échoue / timeout.
 * Skip les comptes déjà au quota ; retry les « Failed to send… » (réseau).
 */
export async function lancerAssignationJourLive(
  date: string,
  opts?: {
    onProgress?: (p: {
      index: number;
      total: number;
      compteId: string;
      nom: string;
    }) => void;
    /** Parallélisme (défaut 1 = séquentiel historique Relancer). */
    concurrence?: number;
  },
): Promise<AssignationJourResultat> {
  const lignes = await suiviAssignation(date);
  const aFaire = lignes.filter((l) => l.posts.length < l.quota);
  const concurrence = Math.max(1, opts?.concurrence ?? 1);
  const resultats: AssignationJourResultat["resultats"] = [];
  let done = 0;

  let next = 0;
  async function worker() {
    while (true) {
      const i = next;
      next += 1;
      if (i >= aFaire.length) return;
      const l = aFaire[i]!;
      opts?.onProgress?.({
        index: Math.min(done + 1, aFaire.length),
        total: aFaire.length,
        compteId: l.compteId,
        nom: l.nom,
      });
      const r = await assignerCompteAvecRetry(date, l.compteId);
      resultats.push(r);
      done += 1;
      opts?.onProgress?.({
        index: done,
        total: aFaire.length,
        compteId: l.compteId,
        nom: l.nom,
      });
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(concurrence, Math.max(1, aFaire.length)) }, () =>
      worker(),
    ),
  );

  return {
    ok: true,
    jour: date,
    resultats,
    ...synthetiserQuotasDepuisResultats(resultats),
  };
}

/**
 * Ré-assigne uniquement les comptes incomplets du jour, en parallèle (rapide).
 */
export async function lancerAssignationIncompletsParallele(
  date: string,
  opts?: {
    onProgress?: (p: {
      index: number;
      total: number;
      compteId: string;
      nom: string;
    }) => void;
    concurrence?: number;
  },
): Promise<AssignationJourResultat> {
  return lancerAssignationJourLive(date, {
    onProgress: opts?.onProgress,
    concurrence: opts?.concurrence ?? LARGEUR_ASSIGN_FRONT,
  });
}

/** Une ligne de suivi « minuit » : un compte actif, son quota du jour, et les
 *  passages / posts réellement produits ce jour-là. */
export interface SuiviMinuit {
  compteId: string;
  nom: string;
  handle: string | null;
  avatar_url: string | null;
  langue: string;
  quota: number;
  posts: Array<{
    id: string;
    passage_id: string | null;
    type: Post["type"];
    statut: string;
    pipeline_statut: string;
    pipeline_etape: string | null;
    pipeline_erreur: string | null;
  }>;
}

/** État de l'assignation d'une date, compte par compte : passages v-next
 *  (source de vérité), avec le post pont pour l'ouverture admin / poster. */
const PAGE_SUIVI = 1000;

/** Toutes les lignes d'une requête, par pages de 1 000 (plafond PostgREST), même forme `{ data, error }`. */
async function lireParPagesSuivi<T>(
  requete: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<{ data: T[]; error: unknown }> {
  const toutes: T[] = [];
  for (let from = 0; ; from += PAGE_SUIVI) {
    const { data, error } = await requete(from, from + PAGE_SUIVI - 1);
    if (error) return { data: toutes, error };
    const lot = data ?? [];
    toutes.push(...lot);
    if (lot.length < PAGE_SUIVI) return { data: toutes, error: null };
  }
}

export async function suiviAssignation(date: string): Promise<SuiviMinuit[]> {
  // 27/11 : par pages. Une requête PostgREST s'arrête à 1 000 lignes ; avec ~1 050 passages par jour,
  // les comptes au-delà de la 1 000e ligne apparaissaient « incomplets » (et « Passages prêts » plafonnait à 1 000).
  const [comptesRes, passagesRes, postsRes, regRes] = await Promise.all([
    lireParPagesSuivi((from, to) =>
      supabase
        .from("comptes")
        .select(
          "id, persona_nom, handle_tiktok, avatar_url, langue, posts_par_jour, warmup_started_at, warmup_ends_at",
        )
        .eq("is_active", true)
        .order("persona_nom", { nullsFirst: false })
        .order("id")
        .range(from, to)
    ),
    lireParPagesSuivi((from, to) =>
      supabase
        .from("passages")
        .select("id, compte_id, post_id, statut")
        .eq("date_publication_prevue", date)
        .order("created_at")
        .order("id")
        .range(from, to)
    ),
    lireParPagesSuivi((from, to) =>
      supabase
        .from("posts")
        .select("id, compte_id, type, statut, pipeline_statut, pipeline_etape, pipeline_erreur")
        .eq("date_publication_prevue", date)
        .eq("est_test", false)
        .in("type", ["contenu", "video"])
        .order("created_at")
        .order("id")
        .range(from, to)
    ),
    supabase.from("reglages").select("valeur").eq("cle", "frequence").maybeSingle(),
  ]);
  if (comptesRes.error) throw comptesRes.error;
  if (passagesRes.error) throw passagesRes.error;
  if (postsRes.error) throw postsRes.error;

  const quotaGlobal =
    (regRes.data?.valeur as { posts_par_jour?: number } | null)?.posts_par_jour ?? 1;

  const postsById = new Map(
    (postsRes.data ?? []).map((p) => [p.id as string, p]),
  );

  const parCompte = new Map<string, SuiviMinuit["posts"]>();
  for (const pas of passagesRes.data ?? []) {
    const post = pas.post_id ? postsById.get(pas.post_id as string) : undefined;
    const liste = parCompte.get(pas.compte_id as string) ?? [];
    liste.push({
      id: (pas.post_id as string | null) ?? (pas.id as string),
      passage_id: pas.id as string,
      type: (post?.type as PostType | undefined) ?? "contenu",
      statut: (post?.statut as string) ?? (pas.statut as string),
      pipeline_statut: (post?.pipeline_statut as string) ?? "done",
      pipeline_etape: (post?.pipeline_etape as string | null) ?? null,
      pipeline_erreur: (post?.pipeline_erreur as string | null) ?? null,
    });
    parCompte.set(pas.compte_id as string, liste);
  }

  // deno-lint-ignore no-explicit-any
  return (comptesRes.data ?? [])
    .filter((c: any) =>
      compteEnProcessus({
        warmup_started_at: c.warmup_started_at,
        warmup_ends_at: c.warmup_ends_at,
      }),
    )
    .map((c: any) => ({
      compteId: c.id,
      nom: c.persona_nom ?? c.handle_tiktok ?? c.id.slice(0, 8),
      handle: c.handle_tiktok,
      avatar_url: c.avatar_url,
      langue: c.langue,
      quota: c.posts_par_jour ?? quotaGlobal,
      posts: parCompte.get(c.id) ?? [],
    }));
}

/**
 * Pourquoi minuit n'a pas rempli le quota d'un compte (même logique que l'Edge
 * `diagnostiquerPoolVide`) — sans créer de post.
 */
export async function diagnostiquerQuotaCompte(compteId: string): Promise<string> {
  // LA RAISON ENREGISTRÉE L'EMPORTE SUR LA RECONSTITUTION.
  //
  // Tout ce qui suit rejoue une logique approchante sur l'état COURANT, alors
  // que minuit a décidé cette nuit, sur l'état d'alors. Les deux divergent dès
  // qu'on touche à un réglage dans la journée, et la reconstitution se trompe
  // en silence. Quand minuit a écrit son verdict (0267), on le rend tel quel.
  const { data: journal, error: errJournal } = await supabase
    .from("assignation_journal")
    .select("raison, erreur")
    .eq("compte_id", compteId)
    .eq("jour", new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Paris" }))
    .maybeSingle();
  // Pas de ligne = normal (minuit n'est pas encore passé). Une ERREUR de
  // lecture, elle, n'est pas normale : on retombe sur la reconstitution pour
  // rendre quand même quelque chose, mais sans l'enterrer — c'est exactement
  // le silence qui avait laissé « aucun valide » s'afficher pendant des jours.
  if (errJournal) console.warn(`[diagnostic quota] journal illisible : ${errJournal.message}`);
  if (journal?.erreur) return `Minuit a échoué sur ce compte : ${journal.erreur}`;
  if (journal?.raison) return journal.raison as string;

  const { data: compte, error: errC } = await supabase
    .from("comptes")
    .select(
      "id, langue, type_compte, videos_uniquement, ugc_ai, ugcv, ugc_persona_id, posts_par_jour, parts_applications",
    )
    .eq("id", compteId)
    .maybeSingle();
  if (errC) throw errC;
  if (!compte) return "Compte introuvable.";

  // L'ORDRE SUIT CELUI DE `assignerCompteJour`, et ce n'est pas cosmétique :
  // ce diagnostic doit rendre LA raison que minuit a réellement appliquée. Il
  // lui manquait les deux premières sorties (compte CM, compte vidéos
  // uniquement) ; faute de les tester, il tombait dans l'analyse de pool et
  // inventait une explication de contenu pour un compte que minuit n'avait
  // même pas regardé. C'est ce qui a fait chercher un manque de slideshows
  // inexistant pendant que 4 comptes ne publiaient plus rien.
  if (compte.type_compte === "cm") {
    return "Compte CM — hors assignation slideshow (vidéo papier).";
  }
  if (compte.ugcv) {
    return "Compte UGCV — posts vidéo posés à la main, hors assignation slideshow.";
  }
  if (compte.videos_uniquement) {
    return (
      "Compte vidéos uniquement (pod 3) — hors assignation slideshow. " +
      "Si ce compte doit publier des slideshows, décoche « vidéos uniquement » : " +
      "le quota restera inatteignable tant qu'il est posé."
    );
  }
  if (compte.ugc_ai && !compte.ugc_persona_id) {
    return "Compte UGC AI sans persona — assigne un persona UGC (4 angles) sur le créateur.";
  }

  const langue = (compte.langue as string) || "fr";
  const ugcAi = Boolean(compte.ugc_ai) && !compte.ugcv;

  const { data: labelsCompte, error: errL } = await supabase
    .from("compte_labels")
    .select("label_id, labels(nom, slug)")
    .eq("compte_id", compteId);
  if (errL) throw errL;

  const labelIds = (labelsCompte ?? []).map((l) => l.label_id as string);
  // deno-lint-ignore no-explicit-any
  const labelNoms = (labelsCompte ?? [])
    .map((l: any) => l.labels?.nom as string | undefined)
    .filter(Boolean) as string[];
  const labelsTxt =
    labelNoms.length > 0 ? labelNoms.join(", ") : `${labelIds.length} label(s)`;

  if (labelIds.length === 0) {
    return "Aucun label sur ce compte — ajoute un label pour que minuit puisse piocher.";
  }
  // Labels où minuit pioche le pool Sophia : tous, sauf pour un compte mixte
  // (voir plus bas). Un compte Sophia pur garde exactement les siens.
  let labelIdsPool = labelIds;
  let labelsTxtPool = labelsTxt;

  // MULTI-APPLICATIONS. Tout ce qui suit compte le pool SOPHIA (contenus
  // tagués, prêts, notés dans la langue). Un compte sans repli Sophia — aucun
  // label ne la sert (« 100 % Unswipe »), ou sa répartition explicite lui
  // donne 0 % — n'y pioche jamais : la suite lui annoncerait « pool OK…
  // timeout batch… baisse auto du quota », à tort. On lit donc les
  // applications de ses labels (cochées dans `label_applications`, comme au
  // moteur) et, sans repli Sophia, on rend la vraie cause. Un compte dont un
  // label sert Sophia, sans répartition, continue exactement comme avant.
  const { data: liensApps, error: errApps } = await supabase
    .from("label_applications")
    .select("label_id, application_id, applications(id, slug, nom, actif, langues)")
    .in("label_id", labelIds);
  if (errApps) {
    // Avant 0256 : tous les labels servent Sophia, la suite vaut. Une autre
    // erreur ne doit pas priver le panneau du diagnostic historique : on le
    // rend quand même, sans enterrer l'erreur.
    if (!estErreurSchemaAbsent(errApps)) {
      console.warn(`[diagnostic quota] applications des labels illisibles : ${errApps.message}`);
    }
  } else {
    const lignes = (liensApps ?? []) as Array<Record<string, unknown>>;
    const applications = new Map<string, ApplicationMoteur>();
    for (const r of lignes) {
      const a = (Array.isArray(r.applications) ? r.applications[0] : r.applications) as
        | { id?: string; slug?: string; nom?: string; actif?: boolean | null; langues?: string[] | null }
        | null
        | undefined;
      if (!a?.id) continue;
      applications.set(a.id, {
        id: a.id,
        slug: a.slug ?? "",
        nom: a.nom ?? a.slug ?? a.id,
        actif: a.actif !== false,
        langues: a.langues ?? null,
      });
    }
    const refsLabels = (
      (labelsCompte ?? []) as Array<{
        label_id: string;
        labels?: { nom?: string | null; slug?: string | null } | null;
      }>
    ).map((l) => ({ id: l.label_id, slug: l.labels?.slug ?? null, nom: l.labels?.nom ?? null }));
    const liens = lignes.map((r) => ({
      label_id: String(r.label_id),
      application_id: String(r.application_id),
    }));
    const diagnostic = diagnosticCompteSansSophia({
      compte: { langue, ugc: ugcAi, parts_applications: compte.parts_applications },
      labels: refsLabels,
      liens,
      applications: [...applications.values()],
      labelsTxt,
    });
    if (diagnostic) return diagnostic;
    // Compte MIXTE : minuit ne pioche le pool Sophia que dans ses labels qui
    // servent Sophia. Compté sur tous ses labels, un label « Unswipe seul »
    // bien rempli faisait annoncer « pool OK » sur un pool Sophia vide.
    const poolSophia = labelsPoolSophiaCompteMixte(refsLabels, liens);
    if (poolSophia) {
      labelIdsPool = poolSophia.map((l) => l.id);
      const noms = poolSophia.map((l) => l.nom).filter(Boolean) as string[];
      labelsTxtPool = noms.length > 0 ? noms.join(", ") : `${labelIdsPool.length} label(s)`;
    }
  }

  // COMPTER CÔTÉ SERVEUR, ne jamais rapatrier les identifiants.
  //
  // L'ancienne version lisait tous les `contenu_labels` puis refiltrait avec
  // un `.in(...)` sur la liste obtenue. Deux pièges, qui se sont déclenchés
  // ensemble sur `smart_girl` (1227 contenus) :
  //   1. un select sans `limit` est plafonné à 1000 lignes par PostgREST, donc
  //      « 1000 slideshow(s) » n'était pas un total mais le plafond ;
  //   2. un `.in(...)` sur 1000 UUID fait une URL d'environ 37 ko, que le
  //      serveur refuse — et l'erreur n'était pas lue, donc elle devenait
  //      « 0 résultat », donc « aucun valide ».
  // Résultat : le panneau annonçait « aucun valide » là où 822 slideshows
  // étaient prêts, et envoyait chercher un problème de contenu inexistant.
  //
  // Les filtres imbriqués gardent le travail dans Postgres : l'URL ne porte
  // plus que les quelques `labelIds`, et le nombre de contenus n'a plus
  // d'influence sur elle.
  const { count: nTagues, error: errTag } = await supabase
    .from("contenus")
    .select("id, contenu_labels!inner(label_id)", { count: "exact", head: true })
    .in("contenu_labels.label_id", labelIdsPool);
  if (errTag) throw errTag;
  if ((nTagues ?? 0) === 0) {
    return `Aucun slideshow tagué « ${labelsTxtPool} » dans la bibliothèque.`;
  }

  const { count: nPrets, error: errPrets } = await supabase
    .from("contenus")
    .select("id, contenu_labels!inner(label_id)", { count: "exact", head: true })
    .eq("statut", "valide")
    .eq("import_statut", "done")
    .eq("ugc_compatible", ugcAi)
    .in("contenu_labels.label_id", labelIdsPool);
  if (errPrets) throw errPrets;
  if ((nPrets ?? 0) === 0) {
    return (
      `${nTagues} slideshow(s) « ${labelsTxtPool} » mais aucun valide + import terminé` +
      (ugcAi ? " + checkmark UGC" : " (non-UGC)") +
      "."
    );
  }

  const { count, error: errLangue } = await supabase
    .from("contenu_langues")
    .select("contenu_id, contenus!inner(statut, import_statut, ugc_compatible, contenu_labels!inner(label_id))", {
      count: "exact",
      head: true,
    })
    .eq("langue", langue)
    .eq("contenus.statut", "valide")
    .eq("contenus.import_statut", "done")
    .eq("contenus.ugc_compatible", ugcAi)
    .in("contenus.contenu_labels.label_id", labelIdsPool);
  if (errLangue) throw errLangue;
  const nLangue = count ?? 0;
  if (nLangue === 0) {
    return (
      `${nPrets} slideshow(s) « ${labelsTxtPool} » prêts, mais aucun éligible en ` +
      `${langue.toUpperCase()} (pas de score ELO langue à l'import pour cette langue).`
    );
  }

  if (nLangue >= 15) {
    return (
      `Pool « ${labelsTxtPool} » × ${langue.toUpperCase()} OK (${nLangue} candidat(s) ELO) — ` +
      `minuit n'a probablement pas atteint ce compte (timeout batch). ` +
      `Utilise « Réassigner incomplets » (parallèle) ; sinon baisse auto du quota.`
    );
  }

  return (
    `Pool « ${labelsTxtPool} » × ${langue.toUpperCase()} trop mince ou déjà tout assigné ` +
    `(${nLangue} candidat(s) ELO) — importe / labellise d'autres slideshows ` +
    `(sinon minuit baisse automatiquement le quota du créateur).`
  );
}

/** Un pas de fabrication pour un post précis (avance le pipeline d'une étape). */
export const avancerUnPost = (postId: string) =>
  invoke<{ ok: boolean; etape?: string }>("composition", { postId });

/** Révoque un post inutilisable (rejette son sujet) et en refait un autre pour le
 *  même créateur + date. Renvoie l'id du nouveau post (à faire avancer ensuite).
 *  Côté créateur : max 2 recharges, fabrication avancée jusqu'à done. */
export const revoquerPost = (postId: string) =>
  invoke<{
    ok: boolean;
    newPostId: string | null;
    recharges_createur?: number;
    restantes?: number;
    error?: string;
  }>("revoquer-post", { postId });

/** Alias créateur : même Edge, contrôles ownership + quota côté serveur. */
export const rechargerPostCreateur = revoquerPost;

export interface ResultatSignalementTexte {
  ok: boolean;
  /** La photo vient d'être exclue des pools par ce signalement. */
  signalee: boolean;
  remplacee: boolean;
  mediaId: string | null;
  url: string | null;
  slidesPropagees: number;
  contenusPropages: number;
}

/** « Il reste du texte sur cette photo » : la photo sort des pools et la slide
 *  reçoit un remplaçant du même label (contrôles ownership côté serveur). */
export const signalerTexteSlide = (postSlideId: string) =>
  invoke<ResultatSignalementTexte>("signaler-texte", { postSlideId });

export type StatutSignalementTexte = "ouvert" | "corrige" | "confirme" | "rejete";

export interface SignalementTexte {
  id: string;
  media_id: string;
  post_id: string | null;
  signale_par: string | null;
  remplace_par: string | null;
  slides_propagees: number;
  contenus_propages: number;
  statut: StatutSignalementTexte;
  created_at: string;
  media: {
    url: string;
    storage_path: string;
    texte_restant: boolean;
    contenu_id: string | null;
  } | null;
  remplacant: { url: string } | null;
  /** Prénom + nom du poster, lu à part (`signale_par` pointe sur auth.users). */
  poster: string | null;
}

/** Signalements en attente de l'admin, les plus récents d'abord. */
export async function listerSignalementsTexte(): Promise<SignalementTexte[]> {
  const { data, error } = await supabase
    .from("signalements_texte")
    .select(
      "id, media_id, post_id, signale_par, remplace_par, slides_propagees, contenus_propages, statut, created_at, " +
        "media:media_library!signalements_texte_media_id_fkey(url, storage_path, texte_restant, contenu_id), " +
        "remplacant:media_library!signalements_texte_remplace_par_fkey(url)",
    )
    .eq("statut", "ouvert")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw error;
  const lignes = (data ?? []) as unknown as Omit<SignalementTexte, "poster">[];

  const posterIds = [...new Set(lignes.map((l) => l.signale_par).filter((x): x is string => Boolean(x)))];
  const noms = new Map<string, string>();
  if (posterIds.length > 0) {
    const { data: profils, error: errP } = await supabase
      .from("profiles")
      .select("id, prenom, nom")
      .in("id", posterIds);
    if (errP) throw errP;
    for (const p of profils ?? []) {
      noms.set(p.id as string, [p.prenom, p.nom].filter(Boolean).join(" "));
    }
  }
  return lignes.map((l) => ({ ...l, poster: l.signale_par ? noms.get(l.signale_par) ?? null : null }));
}

/**
 * Renettoie une photo signalée SANS la remettre en circulation : `nettoyer-media`
 * repasse `texte_restant` à false dès qu'il a fini, or le résultat peut encore
 * porter du texte. On la garde exclue jusqu'au verdict de l'admin.
 */
export async function renettoyerPhotoSignalee(
  mediaId: string,
  onEtape?: (e: EvenementEtape) => void,
) {
  const resultat = await nettoyerMedia(mediaId, onEtape);
  if (resultat.nettoyee) {
    const { error } = await supabase
      .from("media_library")
      .update({ texte_restant: true })
      .eq("id", mediaId);
    if (error) throw error;
  }
  return resultat;
}

/**
 * Tranche un signalement. Remettre la photo en circulation la rend aux pools :
 * `corrige` si elle a été renettoyée (chemin `propre/manuel/{id}` posé par
 * `nettoyer-media`), `rejete` sinon — il n'y avait pas de texte. L'exclure la
 * laisse hors des pools (`confirme`). Les remplacements déjà faits restent en
 * place dans tous les cas.
 */
export async function trancherSignalementTexte(
  signalement: Pick<SignalementTexte, "id" | "media_id" | "media">,
  remettre: boolean,
): Promise<StatutSignalementTexte> {
  const renettoyee = Boolean(
    signalement.media?.storage_path?.startsWith(`propre/manuel/${signalement.media_id}`),
  );
  const statut: StatutSignalementTexte = remettre
    ? renettoyee
      ? "corrige"
      : "rejete"
    : "confirme";

  const { error: errM } = await supabase
    .from("media_library")
    .update({ texte_restant: !remettre })
    .eq("id", signalement.media_id);
  if (errM) throw errM;

  const { data: userData } = await supabase.auth.getUser();
  const { error } = await supabase
    .from("signalements_texte")
    .update({
      statut,
      traite_par: userData.user?.id ?? null,
      traite_le: new Date().toISOString(),
    })
    .eq("id", signalement.id);
  if (error) throw error;
  return statut;
}

/**
 * Dernier post done d'un compte pour un jour (hors `exclureId`).
 * Sert de filet si la recharge Edge a timeout après avoir créé le nouveau post.
 */
export async function dernierPostCompteJour(
  compteId: string,
  date: string,
  exclureId?: string,
  /** Créé à partir de cet instant seulement : sans ça, l'AUTRE créneau du jour passait pour le remplaçant. */
  depuis?: string,
): Promise<string | null> {
  let query = supabase
    .from("posts")
    .select("id")
    .eq("compte_id", compteId)
    .eq("date_publication_prevue", date)
    .eq("est_test", false)
    .eq("pipeline_statut", "done");
  if (depuis) query = query.gte("created_at", depuis);
  const { data, error } = await query
    .order("created_at", { ascending: false })
    .limit(5);
  if (error) throw error;
  const trouve = (data ?? []).find((p) => p.id !== exclureId);
  return (trouve?.id as string | undefined) ?? null;
}

/** Les posts d'une date donnée avec leur avancement, pour suivre en direct la
 *  simulation de minuit. */
export async function postsDuJour(date: string): Promise<
  Array<{ id: string; statut: string; nom: string }>
> {
  // 30/11 : page par page (jusqu'à 1 406 posts un même jour).
  const data = await toutesLesLignes((de, a) =>
    supabase
      .from("posts")
      .select("id, pipeline_statut, comptes(persona_nom, handle_tiktok)")
      .eq("date_publication_prevue", date)
      .eq("est_test", false)
      .order("created_at")
      .order("id")
      .range(de, a),
  );
  // deno-lint-ignore no-explicit-any
  return data.map((p: any) => ({
    id: p.id,
    statut: p.pipeline_statut,
    nom: p.comptes?.persona_nom ?? p.comptes?.handle_tiktok ?? p.id.slice(0, 8),
  }));
}

export interface PostTest {
  id: string;
  titre: string | null;
  persona: string | null;
  pipeline_statut: string;
  created_at: string;
}

/** Les posts de TEST récents (invisibles sur les calendriers) — pour les
 *  retrouver après coup au lieu de perdre leur lien. */
export async function listerPostsTest(): Promise<PostTest[]> {
  const { data, error } = await supabase
    .from("posts")
    .select("id, pipeline_statut, created_at, comptes(persona_nom), sujets(titre)")
    .eq("est_test", true)
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) throw error;
  // deno-lint-ignore no-explicit-any
  return (data ?? []).map((p: any) => ({
    id: p.id,
    titre: p.sujets?.titre ?? null,
    persona: p.comptes?.persona_nom ?? null,
    pipeline_statut: p.pipeline_statut,
    created_at: p.created_at,
  }));
}

/** Posts test d'un compte pour un jour (après assignation test / avant rollback). */
export async function listerPostsTestCompte(
  compteId: string,
  date: string,
): Promise<Array<{ id: string; pipeline_statut: string }>> {
  const { data, error } = await supabase
    .from("posts")
    .select("id, pipeline_statut")
    .eq("compte_id", compteId)
    .eq("date_publication_prevue", date)
    .eq("est_test", true)
    .order("created_at");
  if (error) throw error;
  return (data ?? []).map((p) => ({
    id: p.id as string,
    pipeline_statut: p.pipeline_statut as string,
  }));
}

export const genererPersona = (compteId: string, appliquer = false) =>
  invoke<{ pseudos: string[]; bio: string; avatarUrl: string | null; applique: boolean }>(
    "persona",
    { compteId, appliquer },
  );

export const lancerMetriques = (compteId?: string) =>
  invoke<{ resultats: Array<{ compteId: string; releves: number }> }>("metriques", {
    compteId: compteId ?? null,
  });

export const chargerSuiviRc = () => invoke<ReponseSuiviRc>("suivi-rc", {});

/** Répare les liens musique périmés (re-scrape des sons pour un lien stable). */
export const reparerMusique = () =>
  invoke<{ ok: boolean; examines: number; corriges: number; echecs: number }>(
    "backfill-musique",
    {},
  );

export const lancerComposition = (input: {
  compteId: string;
  sujetId: string;
  type?: string;
  date?: string;
  estTest?: boolean;
}) => invoke<{ postId: string }>("composition", input);

export interface PostScrapeTest {
  url: string;
  texte: string;
  photos: number;
  vues: number;
  likes: number;
  estPhoto: boolean;
  dejaVu: boolean;
  pertinence: number;
  raison: string;
  sophia: boolean;
}

/** Teste la traduction d'un texte vers une langue (même prompt que le moteur),
 *  sans fabriquer de post. Sert à régler les prompts de traduction. */
export const testerTraduction = (texte: string, langue: string) =>
  invoke<{ ok: boolean; traduction: string }>("traduire-test", { texte, langue });

export interface ComparaisonTraduction {
  ok: boolean;
  langue: string;
  slides: Array<{ position: number; original: string; actuel: string; natif: string }>;
  hashtags: { actuel: string; natif: string };
  controle: Array<{ position: number; fidele: boolean; remarque: string }>;
  reprises: number[];
  ancres: number;
  error?: string;
}

/** Compare, slide par slide, la traduction actuelle et la « traduction ancrée »
 *  (même texte, formulé comme les créateurs natifs de la langue qui ont marché,
 *  avec un contrôle de fidélité). Plusieurs slides : séparées par une ligne vide.
 *  Rien n'est créé. */
export const comparerTraduction = (texte: string, langue: string) =>
  invoke<ComparaisonTraduction>("traduire-test", { texte, langue, comparer: true });

/** Teste le scrape d'un compte de référence : renvoie ses posts avec leurs vues
 *  (triés par vues), SANS rien créer — pour vérifier que le moteur repère bien
 *  les TikToks qui performent. */
export const testerScrape = (compteReferenceId: string) =>
  invoke<{ ok: boolean; handle: string; posts: PostScrapeTest[]; error?: string }>("extraction", {
    testScrape: compteReferenceId,
  });

// --- Labels / contenus v-next ------------------------------------------------

function slugify(nom: string): string {
  return (
    nom
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "label"
  );
}

/**
 * Labels thématiques (hors label système `hook`), TOUS, labels manuels (UGCV)
 * compris :
 * un label sert une ou plusieurs applications (`label_applications`), il n'est
 * plus rangé sous l'une d'elles. `labels.application_id` reste en base, figé à
 * Sophia, pour les lecteurs historiques (bundles figés, persona) — ce n'est
 * plus un filtre.
 */
export function listerLabels(): Promise<Label[]>;
/**
 * @deprecated L'application n'est plus un filtre de labels : l'argument est
 * ignoré. Signature gardée le temps que les derniers appelants le lâchent.
 */
export function listerLabels(applicationId: string | null | undefined): Promise<Label[]>;
export async function listerLabels(): Promise<Label[]> {
  const { data, error } = await supabase.from("labels").select("*").order("nom");
  if (error) throw error;
  return ((data ?? []) as Label[]).filter((l) => !estLabelSysteme(l));
}

/**
 * Réserve de passages par label — combien de jours avant la panne sèche.
 *
 * Tout le calcul est dans la vue `label_reserve` (migration 0254), et c'est
 * délibéré : le croiser ici demanderait de lire `contenu_labels` (3 369 lignes)
 * et `contenu_tier_etat` (3 375), donc de se faire tronquer en silence au
 * plafond `max-rows` de PostgREST. Le front n'a pas le garde-fou de complétude
 * de `serviceClient` : un chiffre faux sortirait sans un mot. Ici on lit une
 * ligne par label — une dizaine en tout.
 */
export async function listerReserveLabels(
  applicationId?: string | null,
): Promise<LabelReserve[]> {
  let q = supabase
    .from("label_reserve")
    .select(
      "label_id, nom, slug, application_id, contenus_prets, passages_restants, comptes, demande_jour, reserve_jours",
    )
    .order("nom");
  if (applicationId) q = q.eq("application_id", applicationId);
  const { data, error } = await q;
  if (error) throw error;
  return ((data ?? []) as LabelReserve[]).map((r) => ({
    ...r,
    // PostgREST rend `numeric` en chaîne (sum / round) : sans ça, la
    // comparaison au seuil se ferait sur du texte et « 10,6 » passerait pour
    // plus petit que « 5,4 ».
    passages_restants: Number(r.passages_restants ?? 0),
    demande_jour: Number(r.demande_jour ?? 0),
    reserve_jours: r.reserve_jours === null || r.reserve_jours === undefined
      ? null
      : Number(r.reserve_jours),
  }));
}

/** Labels affichés en bibliothèque (inclut Hook, exclut les labels manuels sans slideshow), toutes applications. */
export async function listerLabelsBiblio(): Promise<Label[]> {
  const { data, error } = await supabase.from("labels").select("*").order("nom");
  if (error) throw error;
  return ((data ?? []) as Label[]).filter((l) => !l.manuel);
}

/** Labels qui ont au moins un slideshow `ugc_compatible` (file UGC admin). */
export async function listerLabelIdsAvecUgc(): Promise<string[]> {
  const { data, error } = await supabase
    .from("contenu_labels")
    .select("label_id, contenus!inner(ugc_compatible)")
    .eq("contenus.ugc_compatible", true);
  if (error) throw error;
  return [...new Set((data ?? []).map((r) => r.label_id as string).filter(Boolean))];
}

/**
 * Crée un label et le RENVOIE (l'appelant enchaîne sur ses applications via
 * `definirApplicationsLabel`). Plus d'`application_id` envoyé : la colonne
 * prend son défaut Sophia, sans effet. Tant qu'aucune application n'est
 * cochée dans `label_applications`, le label n'est disponible pour personne
 * (0330).
 */
export async function creerLabel(
  nom: string,
  couleur?: string | null,
  opts?: {
    genre?: "homme" | "femme";
    /** @deprecated Ignoré : les applications d'un label vivent dans `label_applications`. */
    application_id?: string | null;
  },
): Promise<Label> {
  const base = slugify(nom);
  if (base === SLUG_HOOK) {
    throw new Error("LABEL_MARQUE_RESERVE");
  }
  let slug = base;
  const genre = opts?.genre === "homme" || opts?.genre === "femme" ? opts.genre : "femme";
  for (let i = 0; i < 5; i += 1) {
    const { data, error } = await supabase
      .from("labels")
      .insert({
        nom: nom.trim(),
        slug,
        couleur: couleur ?? null,
        genre,
      })
      .select()
      .single();
    if (!error && data) return data as Label;
    if (error?.code !== "23505") throw error;
    slug = `${base}-${i + 2}`;
  }
  throw new Error("Impossible de créer le label (slug pris)");
}

export async function majLabel(
  id: string,
  patch: {
    nom?: string;
    couleur?: string | null;
    manuel?: boolean;
    genre?: "homme" | "femme" | null;
    style_theme?: string | null;
    prompt_creation?: string | null;
    exemples_feed?: string[];
  },
): Promise<void> {
  const body: Record<string, unknown> = { ...patch };
  if (patch.nom) body.slug = slugify(patch.nom);
  const { error } = await supabase.from("labels").update(body).eq("id", id);
  if (error) throw error;
}

export type MediaBiblioLabel = {
  id: string;
  url: string;
  caption: string | null;
  est_hook: boolean;
};

/** Photos propres du label (intersection Hook via `est_hook`). */
export async function listerBiblioDuLabel(
  labelId: string,
  opts: { hookSeulement?: boolean; exclureHook?: boolean } = {},
): Promise<MediaBiblioLabel[]> {
  const { data: liens, error: errL } = await supabase
    .from("media_labels")
    .select("media_id")
    .eq("label_id", labelId)
    .limit(800);
  if (errL) throw errL;
  const ids = [...new Set((liens ?? []).map((l) => l.media_id as string))];
  if (ids.length === 0) return [];

  const out: MediaBiblioLabel[] = [];
  for (const lot of decouperEnLots(ids, 80)) {
    let q = supabase
      .from("media_library")
      .select("id, url, caption, est_hook")
      .in("id", lot)
      .like("storage_path", "propre/%")
      .eq("texte_restant", false);
    if (opts.hookSeulement) q = q.eq("est_hook", true);
    if (opts.exclureHook) q = q.eq("est_hook", false);
    const { data, error } = await q;
    if (error) throw error;
    for (const m of data ?? []) {
      out.push({
        id: m.id as string,
        url: m.url as string,
        caption: (m.caption as string | null) ?? null,
        est_hook: Boolean(m.est_hook),
      });
    }
  }
  return out.slice(0, 400);
}

export const listerImagesHookDuLabel = (labelId: string) =>
  listerBiblioDuLabel(labelId, { hookSeulement: true });

export interface HookDuLabel {
  contenuId: string;
  hook: string;
  titre: string;
  langueSource: string;
  musiqueTitre: string | null;
  createdAt: string;
}

/** Hooks = overlay 1ʳᵉ slide des slideshows du label (langue source). */
export async function listerHooksDuLabel(labelId: string): Promise<HookDuLabel[]> {
  type Ligne = {
    id: string;
    titre: string;
    langue_source: string;
    musique_titre: string | null;
    created_at: string;
    structure_slides: ContenuSlide[];
  };
  // 30/11 : les 200 plus récents du label, filtrés côté serveur (jointure sur contenu_labels). Avant : les liens
  // du label lus d'un coup (coupés à 1 000 sur 2 636), puis tous leurs slideshows par paquets de 80.
  const { data: lignes, error } = await supabase
    .from("contenus")
    .select("id, titre, langue_source, musique_titre, created_at, structure_slides, contenu_labels!inner()")
    .eq("contenu_labels.label_id", labelId)
    .eq("statut", "valide")
    .order("created_at", { ascending: false })
    .order("id")
    .limit(200);
  if (error) throw error;
  const top = (lignes ?? []) as unknown as Ligne[];
  if (top.length === 0) return [];

  // ~6 langues par slideshow : 200 slideshows dépassent 1 000 lignes. Par paquets, page par page.
  const decks: Array<{ contenu_id: string; langue: string; slides: unknown }> = [];
  for (const paquet of parPaquets(
    top.map((c) => c.id),
    100,
  )) {
    decks.push(
      ...(await toutesLesLignes((de, a) =>
        supabase
          .from("contenu_langues")
          .select("contenu_id, langue, slides")
          .in("contenu_id", paquet)
          .order("contenu_id")
          .order("langue")
          .range(de, a),
      )),
    );
  }

  const deckPar = new Map<
    string,
    Array<{ position?: number; texte_overlay?: string | null }>
  >();
  for (const d of decks ?? []) {
    deckPar.set(
      `${d.contenu_id}:${d.langue}`,
      (d.slides ?? []) as Array<{ position?: number; texte_overlay?: string | null }>,
    );
  }

  const firstMediaIds = top
    .map((c) => {
      const slides = [...(c.structure_slides ?? [])].sort((a, b) => a.position - b.position);
      return slides[0]?.media_id ?? null;
    })
    .filter((id): id is string => Boolean(id));
  const captions = new Map<string, string>();
  if (firstMediaIds.length) {
    const { data: medias } = await supabase
      .from("media_library")
      .select("id, caption")
      .in("id", firstMediaIds);
    for (const m of medias ?? []) {
      const cap = String(m.caption ?? "").trim();
      if (cap) captions.set(m.id as string, cap);
    }
  }

  const out: HookDuLabel[] = [];
  const vus = new Set<string>();
  for (const c of top) {
    const deck = deckPar.get(`${c.id}:${c.langue_source}`) ?? [];
    let hook = hookTexteDepuisDeck(deck);
    if (!hook) hook = (c.titre ?? "").trim();
    if (!hook) {
      const slides = [...(c.structure_slides ?? [])].sort((a, b) => a.position - b.position);
      const mid = slides[0]?.media_id;
      hook = (mid && captions.get(mid)) || "";
    }
    if (!hook) continue;
    const cle = hook.toLowerCase();
    if (vus.has(cle)) continue;
    vus.add(cle);
    out.push({
      contenuId: c.id,
      hook,
      titre: c.titre,
      langueSource: c.langue_source,
      musiqueTitre: c.musique_titre,
      createdAt: c.created_at,
    });
  }
  return out;
}

export type SlideBrouillonManuel = {
  position: number;
  texte: string;
  critere: string;
  pinned: boolean;
  media_id: string | null;
  preview_media_id?: string | null;
  preview_url?: string | null;
  fallback?: boolean;
  motif?: string;
};

export async function genererSlideshowManuel(input: {
  labelId: string;
  hook: string;
  nbSlides: number;
  promptExtra?: string;
  hookMediaId?: string | null;
}): Promise<SlideBrouillonManuel[]> {
  const r = await invoke<{ ok: boolean; slides?: SlideBrouillonManuel[] }>(
    "creation-manuelle",
    {
      action: "generer",
      labelId: input.labelId,
      hook: input.hook,
      nbSlides: input.nbSlides,
      promptExtra: input.promptExtra ?? "",
      hookMediaId: input.hookMediaId ?? null,
    },
  );
  return r.slides ?? [];
}

export async function previewTiragesManuel(
  labelId: string,
  slides: SlideBrouillonManuel[],
): Promise<SlideBrouillonManuel[]> {
  const r = await invoke<{ ok: boolean; slides?: SlideBrouillonManuel[] }>(
    "creation-manuelle",
    { action: "preview", labelId, slides },
  );
  return r.slides ?? [];
}

export async function validerSlideshowManuel(input: {
  labelId: string;
  hook: string;
  hookContenuId?: string | null;
  elo?: number;
  langueSource?: string | null;
  slides: SlideBrouillonManuel[];
}): Promise<string> {
  const r = await invoke<{ ok: boolean; contenuId?: string }>("creation-manuelle", {
    action: "valider",
    ...input,
  });
  if (!r.contenuId) throw new Error("Validation sans contenuId");
  return r.contenuId;
}

export { ELO_MANUEL_DEFAUT, SLIDES_MANUEL_MAX, SLIDES_MANUEL_MIN };

export async function supprimerLabel(id: string): Promise<void> {
  const { data: lab } = await supabase
    .from("labels")
    .select("slug, nom")
    .eq("id", id)
    .maybeSingle();
  if (lab && estLabelSysteme(lab)) {
    throw new Error("LABEL_MARQUE_PROTEGE");
  }
  const { error } = await supabase.from("labels").delete().eq("id", id);
  if (error) throw error;
}

export async function labelsDuCompte(compteId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from("compte_labels")
    .select("label_id")
    .eq("compte_id", compteId);
  if (error) throw error;
  return (data ?? []).map((r) => r.label_id as string);
}

/** Labels de plusieurs comptes (pour afficher sur la liste posters). */
export async function labelsDesComptes(
  compteIds: string[],
): Promise<Map<string, Label[]>> {
  const out = new Map<string, Label[]>();
  if (compteIds.length === 0) return out;
  // 15/11 : par paquets. 800 identifiants dans un seul `in` dépassaient la
  // longueur d'URL admise : la requête échouait et la page Posteurs ne
  // trouvait aucun compte par label (Plony, psychologiefaits).
  const PAQUET = 150;
  const data: unknown[] = [];
  for (let i = 0; i < compteIds.length; i += PAQUET) {
    const { data: lot, error } = await supabase
      .from("compte_labels")
      .select("compte_id, labels(*)")
      .in("compte_id", compteIds.slice(i, i + PAQUET));
    if (error) throw error;
    data.push(...(lot ?? []));
  }
  for (const row of data) {
    const r = row as unknown as { compte_id: string; labels: Label | null };
    if (!r.labels) continue;
    const list = out.get(r.compte_id) ?? [];
    list.push(r.labels);
    out.set(r.compte_id, list);
  }
  return out;
}

export async function labelsDeLaSource(compteReferenceId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from("compte_reference_labels")
    .select("label_id")
    .eq("compte_reference_id", compteReferenceId);
  if (error) throw error;
  return (data ?? []).map((r) => r.label_id as string);
}

export async function labelsDuContenu(contenuId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from("contenu_labels")
    .select("label_id")
    .eq("contenu_id", contenuId);
  if (error) throw error;
  return (data ?? []).map((r) => r.label_id as string);
}

async function syncLabels(
  table: "compte_labels" | "compte_reference_labels" | "contenu_labels",
  fk: string,
  fkValue: string,
  labelIds: string[],
): Promise<void> {
  const { error: delErr } = await supabase.from(table).delete().eq(fk, fkValue);
  if (delErr) throw delErr;
  if (labelIds.length === 0) return;
  const rows = labelIds.map((label_id) => ({ [fk]: fkValue, label_id }));
  const { error } = await supabase.from(table).insert(rows);
  if (error) throw error;
}

export async function setLabelsCompte(compteId: string, labelIds: string[]): Promise<void> {
  const uniques = [...new Set(labelIds.filter(Boolean))];
  if (uniques.length === 0) {
    await syncLabels("compte_labels", "compte_id", compteId, []);
    return;
  }
  const { data, error } = await supabase
    .from("labels")
    .select("id, slug, nom")
    .in("id", uniques);
  if (error) throw error;
  const ok = (data ?? [])
    .filter((l) => !estLabelSysteme(l))
    .map((l) => l.id as string);
  await syncLabels("compte_labels", "compte_id", compteId, ok);
}

/** Écrit les labels de la source puis les propage à tous ses slideshows + images. */
export async function setLabelsSource(
  compteReferenceId: string,
  labelIds: string[],
): Promise<number> {
  const { data, error } = await supabase.rpc("set_labels_source", {
    p_compte_reference_id: compteReferenceId,
    p_label_ids: labelIds,
  });
  if (error) throw error;
  return (data as number) ?? 0;
}

export async function setLabelsContenu(
  contenuId: string,
  labelIds: string[],
): Promise<void> {
  const niches = labelIds.filter((id) => id !== undefined);
  await syncLabels("contenu_labels", "contenu_id", contenuId, niches);
  // Propager aux images — le label Hook (1ʳᵉ slide) n'est pas une niche.
  const { data: medias } = await supabase
    .from("media_library")
    .select("id")
    .eq("contenu_id", contenuId);
  const mediaIds = (medias ?? []).map((m) => m.id as string);
  if (mediaIds.length === 0) return;
  // TOUS les labels Hook, et une lecture ratée ARRÊTE la resynchro. Avant :
  // `maybeSingle` échouait dès qu'un second 'hook' existait (copie micabo,
  // 0211), `hookId` tombait à undefined et la branche « tout supprimer »
  // effaçait le Hook des images de chaque slideshow dont on touchait les labels.
  const { data: hooks, error: errHook } = await supabase
    .from("labels")
    .select("id")
    .eq("slug", SLUG_HOOK);
  if (errHook) throw errHook;
  const hookIds = (hooks ?? []).map((h) => h.id as string);
  let suppression = supabase.from("media_labels").delete().in("media_id", mediaIds);
  if (hookIds.length > 0) {
    suppression = suppression.not("label_id", "in", `(${hookIds.join(",")})`);
  }
  const { error: errSuppr } = await suppression;
  if (errSuppr) throw errSuppr;
  const aInserer = niches.filter((id) => !hookIds.includes(id));
  if (aInserer.length === 0) return;
  const rows = mediaIds.flatMap((media_id) =>
    aInserer.map((label_id) => ({ media_id, label_id })),
  );
  const { error } = await supabase.from("media_labels").insert(rows);
  if (error) throw error;
}

/** Applique rétroactivement les labels d'une source à tous ses contenus + images. */
export async function propagerLabelsSource(compteReferenceId: string): Promise<number> {
  const { data, error } = await supabase.rpc("propager_labels_source", {
    p_compte_reference_id: compteReferenceId,
  });
  if (error) throw error;
  return (data as number) ?? 0;
}

export interface ContenuListe extends Contenu {
  labels?: Label[];
  scores?: Array<{ langue: string; score: number; nb_passages: number }>;
  /** Avancement du cycle tierlist (vue `contenu_tier_etat`). */
  tierEtat?: ContenuTierEtat | null;
  /** Nombre de passages / posts assignés sur ce slideshow. */
  nb_posts?: number;
  /** URL des visuels nettoyés indexés par media_id. */
  mediaUrls?: Record<string, string>;
  /** visage_premier_plan par media_id (scan UGC). */
  mediaVisages?: Record<string, boolean | null>;
  /** Captions + Hook par media_id. */
  mediaCaptions?: Record<
    string,
    {
      caption: string | null;
      caption_statut: "ok" | "aucune" | null;
      est_hook: boolean;
    }
  >;
}

async function metasMediasPropres(
  contenus: Contenu[],
): Promise<{
  urls: Record<string, string>;
  visages: Record<string, boolean | null>;
  captions: Record<
    string,
    {
      caption: string | null;
      caption_statut: "ok" | "aucune" | null;
      est_hook: boolean;
    }
  >;
}> {
  const mediaIds = [
    ...new Set(
      contenus.flatMap((c) =>
        ((c.structure_slides ?? []) as Contenu["structure_slides"])
          .map((s) => s.media_id)
          .filter((id): id is string => Boolean(id)),
      ),
    ),
  ];
  if (mediaIds.length === 0) return { urls: {}, visages: {}, captions: {} };
  // Uniquement storage propre/ — jamais le brut TikTok (même si texte_restant
  // est flagué : c'est encore le JPEG Fal, pas le raw).
  // 30/11 : par paquets de 150 ids. 200 à 500 slideshows listés font jusqu'à ~3 000 médias : un seul `.in(...)`
  // dépassait la taille d'URL et, sinon, les 1 000 lignes d'une requête (vignettes manquantes).
  const lots = await Promise.all(
    parPaquets(mediaIds, 150).map((paquet) =>
      supabase
        .from("media_library")
        .select("id, url, storage_path, visage_premier_plan, caption, caption_statut, est_hook")
        .in("id", paquet),
    ),
  );
  const data = lots.flatMap((l) => l.data ?? []);
  const urls: Record<string, string> = {};
  const visages: Record<string, boolean | null> = {};
  const captions: Record<
    string,
    {
      caption: string | null;
      caption_statut: "ok" | "aucune" | null;
      est_hook: boolean;
    }
  > = {};
  for (const m of data ?? []) {
    const path = (m.storage_path as string) ?? "";
    const id = m.id as string;
    if (path.startsWith("propre/")) {
      urls[id] = m.url as string;
    }
    visages[id] = (m.visage_premier_plan as boolean | null) ?? null;
    captions[id] = {
      caption: (m.caption as string | null) ?? null,
      caption_statut: (m.caption_statut as "ok" | "aucune" | null) ?? null,
      est_hook: Boolean(m.est_hook),
    };
  }
  return { urls, visages, captions };
}

export type { StatsCompteSlideshows };

/** Page les lignes : le max PostgREST (~1000) tronquait les stats (10/10 au lieu de 45/45). */
async function listerLignesStatsContenus(): Promise<LigneStatSlideshow[]> {
  const page = PAGE_STATS_CONTENUS;
  const lignes: LigneStatSlideshow[] = [];
  for (let from = 0; ; from += page) {
    const { data, error } = await supabase
      .from("contenus")
      .select("compte_reference_id, statut")
      .range(from, from + page - 1);
    if (error) throw error;
    const lot = (data ?? []) as LigneStatSlideshow[];
    lignes.push(...lot);
    if (lot.length < page) break;
  }
  return lignes;
}

/** Compteurs d'import par compte source (tous les slideshows, pas le top N de la grille). */
export async function statsSlideshowsParSource(): Promise<StatsCompteSlideshows[]> {
  const [lignes, sources] = await Promise.all([listerLignesStatsContenus(), listerSources()]);
  return aggregerStatsSlideshowsParCompte(lignes, sources);
}

export async function listerContenus(opts?: {
  statut?: string;
  limit?: number;
  /** Filtre serveur par label (évite le piège « top N récents » côté client). */
  labelId?: string | null;
  /** Contenu sans aucun label. */
  sansLabel?: boolean;
  /** Filtre serveur par compte source importé. */
  compteReferenceId?: string | null;
  /** Slideshows dont la source a déjà été oubliée (FK nulle). */
  sansCompte?: boolean;
}): Promise<ContenuListe[]> {
  const limit = opts?.limit ?? 80;

  // 30/11 : le filtre par label et « sans label » se font côté serveur, par jointure sur contenu_labels. Avant, les
  // liens étaient lus d'un coup et coupés à 1 000 : un label de 2 636 slideshows n'en montrait qu'une partie au
  // hasard, et « sans label » (15 574 liens, 1 000 lus) classait sans label des slideshows qui en avaient un.
  // Colonnes vides `contenu_labels!inner()` / `contenu_labels()` : la jointure filtre sans rien ajouter aux lignes.
  let select = "*";
  if (opts?.labelId) select = "*, contenu_labels!inner()";
  else if (opts?.sansLabel) select = "*, contenu_labels()";
  let q = supabase
    .from("contenus")
    .select(select)
    .order("created_at", { ascending: false })
    .order("id")
    .limit(limit);
  if (opts?.labelId) q = q.eq("contenu_labels.label_id", opts.labelId);
  else if (opts?.sansLabel) q = q.is("contenu_labels", null);
  if (opts?.statut) q = q.eq("statut", opts.statut);
  if (opts?.compteReferenceId) q = q.eq("compte_reference_id", opts.compteReferenceId);
  if (opts?.sansCompte) q = q.is("compte_reference_id", null);

  const { data, error } = await q;
  if (error) throw error;
  const contenus = (data ?? []) as unknown as Contenu[];
  if (contenus.length === 0) return [];
  return enrichirContenusListe(contenus);
}

async function enrichirContenusListe(contenus: Contenu[]): Promise<ContenuListe[]> {
  if (contenus.length === 0) return [];

  const ids = contenus.map((c) => c.id);
  // 30/11 : jusqu'à 500 slideshows listés, ~6 langues et ~3 passages chacun : les langues et les passages
  // dépassaient 1 000 lignes (scores manquants, « 0 post » à tort). Par paquets de 100 ids, page par page.
  const parPaquetsDe = <T,>(
    lire: (paquet: string[], de: number, a: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
  ): Promise<T[]> =>
    Promise.all(parPaquets(ids, 100).map((paquet) => toutesLesLignes((de, a) => lire(paquet, de, a)))).then((l) =>
      l.flat(),
    );
  const [liens, scores, passages, tierEtats, metas] = await Promise.all([
    parPaquetsDe((paquet, de, a) =>
      supabase
        .from("contenu_labels")
        .select("contenu_id, label_id, labels(*)")
        .in("contenu_id", paquet)
        .order("contenu_id")
        .order("label_id")
        .range(de, a),
    ),
    parPaquetsDe((paquet, de, a) =>
      supabase
        .from("contenu_langues")
        .select("contenu_id, langue, score, nb_passages")
        .in("contenu_id", paquet)
        .order("contenu_id")
        .order("langue")
        .range(de, a),
    ),
    parPaquetsDe((paquet, de, a) =>
      supabase.from("passages").select("contenu_id").in("contenu_id", paquet).order("id").range(de, a),
    ),
    parPaquetsDe((paquet, de, a) =>
      supabase
        .from("contenu_tier_etat")
        .select(
          "contenu_id, tier, passages_prevus, tier_cycle, tier_maj_at, publies, en_vol, restants, moyenne_vues, max_vues, nb_150k, mesures, introuvables, en_attente_mesure, dernier_publie_at",
        )
        .in("contenu_id", paquet)
        .order("contenu_id")
        .range(de, a),
    ),
    metasMediasPropres(contenus),
  ]);

  const labelsPar = new Map<string, Label[]>();
  for (const l of liens ?? []) {
    const row = l as unknown as { contenu_id: string; labels: Label | null };
    if (!row.labels) continue;
    const list = labelsPar.get(row.contenu_id) ?? [];
    list.push(row.labels);
    labelsPar.set(row.contenu_id, list);
  }
  const scoresPar = new Map<string, NonNullable<ContenuListe["scores"]>>();
  for (const s of scores ?? []) {
    const list = scoresPar.get(s.contenu_id) ?? [];
    list.push({ langue: s.langue, score: s.score, nb_passages: s.nb_passages });
    scoresPar.set(s.contenu_id, list);
  }
  const postsPar = new Map<string, number>();
  for (const p of passages ?? []) {
    const cid = p.contenu_id as string;
    postsPar.set(cid, (postsPar.get(cid) ?? 0) + 1);
  }
  const tierPar = new Map<string, ContenuTierEtat>(
    (tierEtats ?? []).map((e) => [e.contenu_id as string, e as ContenuTierEtat]),
  );

  return contenus.map((c) => {
    const idsContenu = new Set(
      (c.structure_slides ?? [])
        .map((s) => s.media_id)
        .filter((id): id is string => Boolean(id)),
    );
    const urls: Record<string, string> = {};
    const visages: Record<string, boolean | null> = {};
    const captions: NonNullable<ContenuListe["mediaCaptions"]> = {};
    for (const mid of idsContenu) {
      if (metas.urls[mid]) urls[mid] = metas.urls[mid];
      if (mid in metas.visages) visages[mid] = metas.visages[mid];
      if (mid in metas.captions) captions[mid] = metas.captions[mid];
    }
    return {
      ...c,
      ugc_compatible: Boolean((c as Contenu).ugc_compatible),
      labels: labelsPar.get(c.id) ?? [],
      scores: scoresPar.get(c.id) ?? [],
      tierEtat: tierPar.get(c.id) ?? null,
      nb_posts: postsPar.get(c.id) ?? 0,
      mediaUrls: urls,
      mediaVisages: visages,
      mediaCaptions: captions,
    };
  });
}

export interface SlideshowDetail extends ContenuListe {
  langues: ContenuLangue[];
  passages: Array<
    Passage & {
      comptes?: { handle_tiktok: string | null; persona_nom: string | null; langue: string } | null;
    }
  >;
  source?: { handle_tiktok: string } | null;
}

/**
 * Change à la main le rang tierlist d'un slideshow.
 *
 * Le compteur de passages repart plein sur un cycle neuf — sinon les passages
 * déjà publiés du cycle en cours compteraient dans le `m` du nouveau rang.
 * Pas d'override permanent : la prochaine requalification reprend la main.
 */
export async function majTierContenu(id: string, tier: Tier): Promise<void> {
  const { data: courant, error: errLire } = await supabase
    .from("contenus")
    .select("tier, tier_cycle")
    .eq("id", id)
    .maybeSingle();
  if (errLire) throw errLire;
  if (!courant) throw new Error("Slideshow introuvable");

  const { error } = await supabase
    .from("contenus")
    .update({
      tier,
      passages_prevus: PASSAGES_PAR_TIER[tier],
      tier_cycle: Number(courant.tier_cycle ?? 0) + 1,
      tier_maj_at: new Date().toISOString(),
      tier_rapport: {
        origine: "manuel",
        avant: courant.tier as Tier,
        apres: tier,
        regle: "changement manuel admin",
        passages: PASSAGES_PAR_TIER[tier],
        cycle: Number(courant.tier_cycle ?? 0) + 1,
      },
    })
    .eq("id", id);
  if (error) throw error;
}

/**
 * Supprime un slideshow (`contenus`) et son entourage :
 * posts pontés via passages, médias liés, puis la ligne (cascade labels /
 * langues / passages). Réservé admin (RLS).
 */
export async function supprimerContenu(id: string): Promise<void> {
  const { data: contenu, error: errC } = await supabase
    .from("contenus")
    .select("id, structure_slides")
    .eq("id", id)
    .maybeSingle();
  if (errC) throw errC;
  if (!contenu) throw new Error("Slideshow introuvable");

  const { data: passages, error: errP } = await supabase
    .from("passages")
    .select("post_id")
    .eq("contenu_id", id);
  if (errP) throw errP;
  const postIds = [
    ...new Set(
      (passages ?? [])
        .map((p) => p.post_id as string | null)
        .filter((pid): pid is string => Boolean(pid)),
    ),
  ];
  if (postIds.length > 0) {
    const { error } = await supabase.from("posts").delete().in("id", postIds);
    if (error) throw error;
  }

  const mediaIds = new Set<string>();
  const slides = (contenu.structure_slides ?? []) as Array<{ media_id?: string | null }>;
  for (const s of slides) {
    if (s.media_id) mediaIds.add(s.media_id);
  }
  const { data: mediasContenu } = await supabase
    .from("media_library")
    .select("id, storage_path")
    .eq("contenu_id", id);
  for (const m of mediasContenu ?? []) {
    mediaIds.add(m.id as string);
  }

  if (mediaIds.size > 0) {
    const ids = [...mediaIds];
    const { data: medias } = await supabase
      .from("media_library")
      .select("id, storage_path")
      .in("id", ids);
    const paths = (medias ?? [])
      .map((m) => m.storage_path as string | null)
      .filter((p): p is string => Boolean(p));
    if (paths.length > 0) {
      await supabase.storage.from("medias").remove(paths);
    }
    const { error: errM } = await supabase.from("media_library").delete().in("id", ids);
    if (errM) throw errM;
  }

  const { error } = await supabase.from("contenus").delete().eq("id", id);
  if (error) throw error;
}

/** Détail d'un slideshow importé : decks propres/traduits, ELO, passages. */
export async function lireSlideshow(id: string): Promise<SlideshowDetail | null> {
  const { data: contenu, error } = await supabase.from("contenus").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!contenu) return null;

  const refId = contenu.compte_reference_id as string | null;
  const [{ data: langues }, { data: passages }, { data: liens }, metas, ref, { data: tierEtat }] =
    await Promise.all([
      supabase
        .from("contenu_langues")
        .select("*")
        .eq("contenu_id", id)
        .order("score", { ascending: false }),
      // `application_id` (0256, en place) : la fiche marque les passages d'une
      // autre application que Sophia — leur budget n'est pas celui de Sophia.
      supabase
        .from("passages")
        .select(
          "id, contenu_id, compte_id, langue, date_publication_prevue, statut, publie_url, vues, likes, commentaires, partages, post_id, application_id, comptes(handle_tiktok, persona_nom, langue)",
        )
        .eq("contenu_id", id)
        .order("date_publication_prevue", { ascending: false }),
      supabase.from("contenu_labels").select("label_id, labels(*)").eq("contenu_id", id),
      metasMediasPropres([contenu as Contenu]),
      refId
        ? supabase
            .from("comptes_reference")
            .select("handle_tiktok")
            .eq("id", refId)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      // Avancement du cycle : la liste l'enrichit, le détail l'oubliait — d'où
      // des passages à 0/N et un `m` à « — » sur la fiche, quoi qu'il arrive.
      supabase
        .from("contenu_tier_etat")
        .select(
          "contenu_id, tier, passages_prevus, tier_cycle, tier_maj_at, publies, en_vol, restants, moyenne_vues, max_vues, nb_150k, mesures, introuvables, en_attente_mesure, dernier_publie_at",
        )
        .eq("contenu_id", id)
        .maybeSingle(),
    ]);

  const source: { handle_tiktok: string } | null = ref.data ?? null;

  const labels: Label[] = [];
  for (const l of liens ?? []) {
    const row = l as unknown as { labels: Label | null };
    if (row.labels) labels.push(row.labels);
  }

  const c = contenu as Contenu;
  return {
    ...c,
    ugc_compatible: Boolean(c.ugc_compatible),
    labels,
    mediaUrls: metas.urls,
    mediaVisages: metas.visages,
    mediaCaptions: metas.captions,
    scores: (langues ?? []).map((l) => ({
      langue: l.langue,
      score: l.score,
      nb_passages: l.nb_passages,
    })),
    langues: (langues ?? []) as ContenuLangue[],
    passages: (passages ?? []) as unknown as SlideshowDetail["passages"],
    tierEtat: (tierEtat as ContenuTierEtat | null) ?? null,
    source,
  };
}

/** IDs médias (propre) d'un slideshow via structure_slides. */
export function mediaIdsDepuisSlides(
  structure: Contenu["structure_slides"] | null | undefined,
): string[] {
  return [
    ...new Set(
      ((structure ?? []) as ContenuSlide[])
        .map((s) => s.media_id)
        .filter((id): id is string => Boolean(id)),
    ),
  ];
}

/** Par défaut à l'activation UGC : tous les Foreground face → Non. */
export async function initialiserVisagesUgcNon(
  mediaIds: string[],
): Promise<void> {
  const ignorer = ugcVisages.idsClics();
  const ids = [
    ...new Set(mediaIds.filter((id) => Boolean(id) && !ignorer.has(id))),
  ];
  if (ids.length === 0) return;
  // Chunk pour éviter les payloads `.in()` trop gros (bulk label).
  const CHUNK = 80;
  for (let i = 0; i < ids.length; i += CHUNK) {
    const slice = ids.slice(i, i + CHUNK);
    const { error } = await supabase
      .from("media_library")
      .update({ visage_premier_plan: false })
      .in("id", slice);
    if (error) throw error;
  }
}

/**
 * Active / désactive le checkmark UGC.
 * `mediaIds` optionnel à l'activation : évite un SELECT structure_slides
 * (le client a déjà les ids) — contenus + faces partent en parallèle.
 */
export async function setContenuUgcCompatible(
  contenuId: string,
  ugc: boolean,
  opts?: { mediaIds?: string[] },
): Promise<void> {
  const majContenu = (async () => {
    const { error } = await supabase
      .from("contenus")
      .update({ ugc_compatible: ugc })
      .eq("id", contenuId);
    if (error) throw error;
  })();

  if (!ugc) {
    await majContenu;
    return;
  }

  let mediaIds = opts?.mediaIds;
  if (mediaIds == null) {
    const { data, error: errS } = await supabase
      .from("contenus")
      .select("structure_slides")
      .eq("id", contenuId)
      .maybeSingle();
    if (errS) throw errS;
    mediaIds = mediaIdsDepuisSlides(
      data?.structure_slides as Contenu["structure_slides"],
    );
  }

  await Promise.all([majContenu, initialiserVisagesUgcNon(mediaIds)]);
}

/** Ids des slideshows d'un compte référence. */
export async function idsContenusParCompte(
  compteReferenceId: string,
): Promise<string[]> {
  // 30/11 : page par page (jusqu'à 4 303 slideshows pour un compte source).
  const data = await toutesLesLignes((de, a) =>
    supabase.from("contenus").select("id").eq("compte_reference_id", compteReferenceId).order("id").range(de, a),
  );
  return data.map((r) => r.id as string);
}

/** Ids des slideshows portant un label. */
export async function idsContenusParLabel(labelId: string): Promise<string[]> {
  // 30/11 : page par page (jusqu'à 2 636 slideshows sur un label).
  const liens = await toutesLesLignes((de, a) =>
    supabase.from("contenu_labels").select("contenu_id").eq("label_id", labelId).order("contenu_id").range(de, a),
  );
  return [...new Set(liens.map((l) => l.contenu_id as string))];
}

/** `structure_slides` des slideshows donnés, par paquets de 100 ids (taille d'URL). */
async function slidesDesContenus(
  ids: string[],
): Promise<Array<{ id: string; structure_slides: Contenu["structure_slides"] }>> {
  const lots = await Promise.all(
    parPaquets(ids, 100).map(async (paquet) => {
      const { data, error } = await supabase.from("contenus").select("id, structure_slides").in("id", paquet);
      if (error) throw error;
      return (data ?? []) as Array<{ id: string; structure_slides: Contenu["structure_slides"] }>;
    }),
  );
  return lots.flat();
}

/** Médias à poser « sans visage » par défaut une fois des slideshows marqués UGC. */
async function initialiserVisagesDesContenus(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const rows = await slidesDesContenus(ids);
  const mediaIds = [...new Set(rows.flatMap((r) => mediaIdsDepuisSlides(r.structure_slides)))];
  await initialiserVisagesUgcNon(mediaIds);
}

/** Marque UGC tous les slideshows d'un compte référence. Renvoie les ids. */
export async function marquerUgcParCompte(
  compteReferenceId: string,
  ugc = true,
): Promise<string[]> {
  // 30/11 : la mise à jour touche tout le compte d'un coup ; les ids (jusqu'à 4 303) sont relus page par page
  // plutôt que rendus par l'update, et les slides par paquets.
  const { error } = await supabase
    .from("contenus")
    .update({ ugc_compatible: ugc })
    .eq("compte_reference_id", compteReferenceId);
  if (error) throw error;
  const ids = await idsContenusParCompte(compteReferenceId);
  if (ugc) await initialiserVisagesDesContenus(ids);
  return ids;
}

/** Marque UGC tous les slideshows portant un label. Renvoie les ids. */
export async function marquerUgcParLabel(
  labelId: string,
  ugc = true,
): Promise<string[]> {
  const ids = await idsContenusParLabel(labelId);
  if (ids.length === 0) return [];
  // 30/11 : par paquets de 100 ids (un label en a jusqu'à 2 636 : un seul `.in(...)` dépasse la taille d'URL).
  const lots = await Promise.all(
    parPaquets(ids, 100).map(async (paquet) => {
      const { data, error } = await supabase
        .from("contenus")
        .update({ ugc_compatible: ugc })
        .in("id", paquet)
        .select("id, structure_slides");
      if (error) throw error;
      return data ?? [];
    }),
  );
  const rows = lots.flat();
  if (ugc && rows.length > 0) {
    const mediaIds = [
      ...new Set(
        rows.flatMap((r) =>
          mediaIdsDepuisSlides(
            r.structure_slides as Contenu["structure_slides"],
          ),
        ),
      ),
    ];
    await initialiserVisagesUgcNon(mediaIds);
  }
  return rows.map((r) => r.id as string);
}

/** Collecte les media_id uniques des slideshows donnés. */
export async function collecterMediaIdsContenus(
  contenuIds: string[],
): Promise<string[]> {
  if (contenuIds.length === 0) return [];
  // 30/11 : par paquets (jusqu'à 2 636 slideshows d'un label marqués UGC d'un coup).
  const rows = await slidesDesContenus(contenuIds);
  const set = new Set<string>();
  for (const row of rows) {
    for (const id of mediaIdsDepuisSlides(row.structure_slides)) {
      set.add(id);
    }
  }
  return [...set];
}

/** Scan vision UGC d'un média (Edge fal openrouter/router/vision). */
export async function scannerVisageUgcMedia(
  mediaId: string,
): Promise<{ visage_premier_plan: boolean; model?: string }> {
  const r = await invoke<{
    ok?: boolean;
    visage_premier_plan?: boolean;
    model?: string;
    error?: string;
  }>("scan-visage-ugc", { action: "scan_media", media_id: mediaId });
  if (r?.error) throw new Error(r.error);
  if (typeof r.visage_premier_plan !== "boolean") {
    throw new Error("Réponse scan-visage-ugc invalide");
  }
  return { visage_premier_plan: r.visage_premier_plan, model: r.model };
}

/** Correction manuelle du flag visage premier plan. */
export async function majVisagePremierPlan(
  mediaId: string,
  valeur: boolean | null,
): Promise<void> {
  const { error } = await supabase
    .from("media_library")
    .update({ visage_premier_plan: valeur })
    .eq("id", mediaId);
  if (error) throw error;
}

/** Coût mensuel = base + posts_par_jour × unitaire. */
export function coutMensuelCalcule(
  postsParJour: number,
  paiement: { tarif_base_mensuel: number; tarif_par_post_jour: number },
): number {
  return paiement.tarif_base_mensuel + postsParJour * paiement.tarif_par_post_jour;
}

// --- Surveillance des comptes -----------------------------------------------

/** Une ligne de la page Surveillance des comptes. */
export interface LigneSurveillance {
  compte_id: string;
  poster_id: string;
  poster_nom: string | null;
  poster_email: string | null;
  handle_tiktok: string | null;
  persona_nom: string | null;
  avatar_url: string | null;
  langue: string;
  created_at: string;
  classement: Classement;
  /** Ce que la requalification a calculé — diffère sous verrou manuel. */
  classement_calcule: Classement | null;
  classement_verrou: boolean;
  classement_maj_at: string | null;
  classement_rapport: ClassementRapport | null;
  surveillance_skip_jusqu: string | null;
  non_renouveler: boolean;
  non_renouveler_at: string | null;
  /** « ckd:<règle> » : arrêté par un Kill de Check, Kill or Double (0328). */
  non_renouveler_raison?: string | null;
  non_renouveler_hm_demande: boolean;
  non_renouveler_hm_demande_at: string | null;
  /** Dernier nudge envoyé à ce compte. */
  dernier_nudge_at: string | null;
  nudges: number;
}

/**
 * Comptes de la surveillance : tous les comptes suivis (hors CM / UGCV),
 * avec leur case et l'état de la file. Le tri des lignes entre « file » et
 * « ne pas renouveler » se fait côté page avec `estSousSurveillance`.
 */
export async function listerSurveillanceComptes(): Promise<LigneSurveillance[]> {
  // 30/11 : page par page (1 108 comptes suivis : les plus récents manquaient à la surveillance).
  const data = await toutesLesLignes((de, a) =>
    supabase
      .from("comptes")
      .select(
        "id, poster_id, handle_tiktok, persona_nom, avatar_url, langue, created_at, surveillance_skip_jusqu, classement, classement_calcule, classement_verrou, classement_maj_at, classement_rapport, non_renouveler, non_renouveler_at, non_renouveler_raison, non_renouveler_hm_demande, non_renouveler_hm_demande_at, profiles(prenom, nom, email)",
      )
      .eq("is_active", true)
      .neq("type_compte", "cm")
      .eq("ugcv", false)
      .order("created_at", { ascending: true })
      .order("id")
      .range(de, a),
  );

  const ids = new Set(data.map((c) => c.id as string));
  const nudges = new Map<string, { n: number; dernier: string | null }>();
  if (ids.size > 0) {
    // Tous les nudges (quelques centaines), page par page, puis gardés pour ces comptes : un `.in(...)` de
    // 1 100 ids dépassait la taille d'URL.
    const rows = await toutesLesLignes((de, a) =>
      supabase
        .from("compte_nudges")
        .select("compte_id, created_at")
        .order("created_at", { ascending: false })
        .order("id")
        .range(de, a),
    ).catch(() => [] as Array<{ compte_id: string; created_at: string }>);
    for (const r of rows) {
      if (!ids.has(r.compte_id as string)) continue;
      const cid = r.compte_id as string;
      const prev = nudges.get(cid);
      nudges.set(cid, {
        n: (prev?.n ?? 0) + 1,
        dernier: prev?.dernier ?? (r.created_at as string),
      });
    }
  }

  return data.map((c) => {
    const raw = c.profiles as
      | { prenom: string | null; nom: string | null; email: string | null }
      | Array<{ prenom: string | null; nom: string | null; email: string | null }>
      | null;
    const profil = Array.isArray(raw) ? (raw[0] ?? null) : raw;
    const n = nudges.get(c.id as string);
    return {
      compte_id: c.id as string,
      poster_id: c.poster_id as string,
      poster_nom:
        [profil?.prenom, profil?.nom].filter(Boolean).join(" ") || profil?.email || null,
      poster_email: profil?.email ?? null,
      handle_tiktok: (c.handle_tiktok as string | null) ?? null,
      persona_nom: (c.persona_nom as string | null) ?? null,
      avatar_url: (c.avatar_url as string | null) ?? null,
      langue: (c.langue as string) ?? "fr",
      created_at: c.created_at as string,
      classement: estClassement(c.classement) ? c.classement : "passable",
      classement_calcule: estClassement(c.classement_calcule) ? c.classement_calcule : null,
      classement_verrou: Boolean(c.classement_verrou),
      classement_maj_at: (c.classement_maj_at as string | null) ?? null,
      classement_rapport: (c.classement_rapport as ClassementRapport | null) ?? null,
      surveillance_skip_jusqu: (c.surveillance_skip_jusqu as string | null) ?? null,
      non_renouveler: Boolean(c.non_renouveler),
      non_renouveler_at: (c.non_renouveler_at as string | null) ?? null,
      non_renouveler_hm_demande: Boolean(c.non_renouveler_hm_demande),
      non_renouveler_hm_demande_at: (c.non_renouveler_hm_demande_at as string | null) ?? null,
      dernier_nudge_at: n?.dernier ?? null,
      nudges: n?.n ?? 0,
    };
  });
}

/** Seuils du classement, pour les helpers de file côté page. */
export async function lireReglagesClassement(): Promise<ClassementReglages> {
  const { data, error } = await supabase
    .from("reglages")
    .select("valeur")
    .eq("cle", "classement_comptes")
    .maybeSingle();
  if (error) throw error;
  return lireClassementReglages(data?.valeur);
}

/** Skip : la ligne sort de la file pour `skip_jours` (7 par défaut). */
export async function skipSurveillance(compteId: string): Promise<void> {
  const reglages = await lireReglagesClassement().catch(() => CLASSEMENT_REGLAGES_DEFAUT);
  const { error } = await supabase
    .from("comptes")
    .update({ surveillance_skip_jusqu: finDuSkip(reglages) })
    .eq("id", compteId);
  if (error) throw error;
}

/** Annule un skip — la ligne revient tout de suite si le compte est flagué. */
export async function annulerSkipSurveillance(compteId: string): Promise<void> {
  const { error } = await supabase
    .from("comptes")
    .update({ surveillance_skip_jusqu: null })
    .eq("id", compteId);
  if (error) throw error;
}

/**
 * Case posée à la main. Le verrou empêche la requalification de la nuit de la
 * réécrire ; `classement_calcule` continue d'être mis à jour pour comparaison.
 */
export async function definirClassementManuel(
  compteId: string,
  classement: Classement,
): Promise<void> {
  const { data: avantRow } = await supabase
    .from("comptes")
    .select("classement")
    .eq("id", compteId)
    .maybeSingle();
  const { data: auth } = await supabase.auth.getUser();
  const { error } = await supabase
    .from("comptes")
    .update({
      classement,
      classement_verrou: true,
      classement_maj_at: new Date().toISOString(),
    })
    .eq("id", compteId);
  if (error) throw error;

  const avant = estClassement(avantRow?.classement) ? avantRow.classement : null;
  if (avant === classement) return;
  await supabase.from("compte_classement_historique").insert({
    compte_id: compteId,
    avant,
    apres: classement,
    source: "manuel",
    regle: "posé à la main depuis la surveillance",
    par: auth.user?.id ?? null,
  });
}

/** Rend le compte à la requalification auto (reprend la case calculée). */
export async function deverrouillerClassement(compteId: string): Promise<void> {
  const { data: row } = await supabase
    .from("comptes")
    .select("classement, classement_calcule")
    .eq("id", compteId)
    .maybeSingle();
  const { data: auth } = await supabase.auth.getUser();
  const avant = estClassement(row?.classement) ? row.classement : null;
  const calcule = estClassement(row?.classement_calcule) ? row.classement_calcule : null;

  const patch: Record<string, unknown> = { classement_verrou: false };
  if (calcule) {
    patch.classement = calcule;
    patch.classement_maj_at = new Date().toISOString();
  }
  const { error } = await supabase.from("comptes").update(patch).eq("id", compteId);
  if (error) throw error;

  if (!calcule || calcule === avant) return;
  await supabase.from("compte_classement_historique").insert({
    compte_id: compteId,
    avant,
    apres: calcule,
    source: "deverrouillage",
    regle: "retour à la case calculée",
    par: auth.user?.id ?? null,
  });
}

/**
 * Nudge : message interne déposé sur le compte. Le créateur le voit dans son
 * espace (bandeau calendrier) et peut l'acquitter.
 */
export async function envoyerNudge(
  compteId: string,
  modele: ModeleNudge,
  classement?: Classement,
): Promise<void> {
  const { data: auth } = await supabase.auth.getUser();
  const { error } = await supabase.from("compte_nudges").insert({
    compte_id: compteId,
    modele_id: modele.id,
    titre: modele.titre || modele.corps.slice(0, 60),
    corps: modele.corps,
    classement: classement ?? null,
    envoye_par: auth.user?.id ?? null,
  });
  if (error) throw error;
}

/** Liste « ne pas renouveler » — pas d'effet sur les assignations. */
export async function basculerNonRenouveler(
  compteId: string,
  valeur: boolean,
): Promise<void> {
  const { data: auth } = await supabase.auth.getUser();
  const { error } = await supabase
    .from("comptes")
    .update(
      valeur
        ? {
          non_renouveler: true,
          non_renouveler_at: new Date().toISOString(),
          non_renouveler_par: auth.user?.id ?? null,
        }
        : {
          non_renouveler: false,
          non_renouveler_at: null,
          non_renouveler_par: null,
          non_renouveler_hm_demande: false,
          non_renouveler_hm_demande_at: null,
        },
    )
    .eq("id", compteId);
  if (error) throw error;
}

/** Checklist : « j'ai demandé au HM de ne pas renouveler ce compte ». */
export async function basculerHmDemande(compteId: string, valeur: boolean): Promise<void> {
  const { error } = await supabase
    .from("comptes")
    .update({
      non_renouveler_hm_demande: valeur,
      non_renouveler_hm_demande_at: valeur ? new Date().toISOString() : null,
    })
    .eq("id", compteId);
  if (error) throw error;
}

/** Historique des changements de case d'un compte. */
export async function listerHistoriqueClassement(compteId: string): Promise<
  Array<{
    id: string;
    avant: Classement | null;
    apres: Classement;
    source: "auto" | "manuel" | "deverrouillage";
    regle: string | null;
    created_at: string;
  }>
> {
  const { data, error } = await supabase
    .from("compte_classement_historique")
    .select("id, avant, apres, source, regle, created_at")
    .eq("compte_id", compteId)
    .order("created_at", { ascending: false })
    .limit(30);
  if (error) throw error;
  return (data ?? []).map((h) => ({
    id: h.id as string,
    avant: estClassement(h.avant) ? h.avant : null,
    apres: estClassement(h.apres) ? h.apres : "passable",
    source: (h.source as "auto" | "manuel" | "deverrouillage") ?? "auto",
    regle: (h.regle as string | null) ?? null,
    created_at: h.created_at as string,
  }));
}

// --- Nudges côté créateur ----------------------------------------------------

export interface NudgeRecu {
  id: string;
  compte_id: string;
  titre: string;
  corps: string;
  /** Lien à copier, affiché avec un bouton (lien à 1 000 abonnés, 0325). */
  lien: string | null;
  created_at: string;
  lu_at: string | null;
}

/** Messages internes reçus par le créateur connecté (RLS : ses comptes). */
export async function mesNudges(): Promise<NudgeRecu[]> {
  const { data, error } = await supabase
    .from("compte_nudges")
    .select("id, compte_id, titre, corps, lien, created_at, lu_at")
    .is("lu_at", null)
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) throw error;
  return (data ?? []) as NudgeRecu[];
}

export async function marquerNudgeLu(id: string): Promise<void> {
  const { error } = await supabase
    .from("compte_nudges")
    .update({ lu_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
}

/**
 * Le créateur connecté a-t-il déjà publié un post slideshow (hors tests), sur
 * n'importe lequel de ses comptes ? Décide la checklist avant le premier post
 * (`ChecklistPremierPost`) : un 2e compte d'un posteur actif ne la voit pas.
 */
export async function aDejaPublie(): Promise<boolean> {
  const { data: sess } = await supabase.auth.getUser();
  const uid = sess.user?.id;
  if (!uid) return true;
  const { data, error } = await supabase
    .from("posts_poster")
    .select("id")
    .eq("poster_id", uid)
    .not("publie_at", "is", null)
    .limit(1);
  if (error) throw error;
  return (data ?? []).length > 0;
}

/**
 * Les comptes qui portent un label (15/11) : une petite requête par label,
 * pour le filtre « Label » de la page Posteurs, sans dépendre du chargement
 * des labels de tous les comptes.
 */
export async function comptesDuLabel(labelId: string): Promise<Set<string>> {
  const { data, error } = await supabase.from("compte_labels").select("compte_id").eq("label_id", labelId);
  if (error) throw error;
  return new Set((data ?? []).map((r) => (r as { compte_id: string }).compte_id));
}
