/**
 * Vidéos « fond + texte » (0951) : les règles pures, testées à part.
 *
 * Une vidéo de ce format = un slideshow d'une slide : un fond (MP4 sans texte
 * ni son) et un texte que le poster pose dans TikTok. Le texte vient d'une
 * vidéo TikTok lue par Gemini ; le fond est monté depuis la banque d'ambiance
 * (Fal) ou fourni tel quel.
 */

import { LANGUES_CIBLES } from "./langues_cibles.ts";

// ---------------------------------------------------------------------------
// Lecture de la vidéo source (Gemini)
// ---------------------------------------------------------------------------

/**
 * Calée le 04/12 sur la vidéo de référence (@sfia.yrl) : texte mot pour mot,
 * 12 plans d'une seconde. On ne demande pas le format à Gemini (il s'y trompe) :
 * la taille vient d'Apify.
 */
export const CONSIGNE_EXTRACTION_VIDEO = `This is a TikTok video. We only reuse its on-screen text (the caption burned or typed over the video), never its images or sound.

Return strict JSON, nothing else:
{
  "textes": [ { "texte": "...", "debut_s": 0.0, "fin_s": 11.9 } ],
  "nb_plans": 12,
  "duree_plan_s": 1.0,
  "ambiance": "one sentence describing the mood and what the images show, in English",
  "mots_cles": ["3 to 8 short English search terms to find similar images in a photo bank"]
}

Rules:
- "textes": every distinct on-screen text, word for word in its original language, with its line breaks, in order of appearance. Ignore the TikTok interface, usernames, watermarks and stickers that are logos. If the same text stays on screen the whole video, give it once with its full time span.
- "nb_plans": the number of distinct shots (cuts) in the video; "duree_plan_s": their average duration in seconds.
- No text on screen: "textes": [].`;

export interface TexteVideo {
  texte: string;
  debut_s: number | null;
  fin_s: number | null;
}

export interface ExtractionVideo {
  textes: TexteVideo[];
  nb_plans: number | null;
  duree_plan_s: number | null;
  ambiance: string;
  mots_cles: string[];
}

function nombreOuNull(v: unknown): number | null {
  const n = typeof v === "string" ? Number(v.replace(",", ".")) : Number(v);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** Réponse de Gemini → lecture propre. Lève si ce n'est pas du JSON lisible. */
export function lireExtractionVideo(reponse: string): ExtractionVideo {
  const brut = reponse.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  const debut = brut.indexOf("{");
  const fin = brut.lastIndexOf("}");
  if (debut < 0 || fin <= debut) throw new Error("Lecture de la vidéo : pas de JSON dans la réponse");
  let o: Record<string, unknown>;
  try {
    o = JSON.parse(brut.slice(debut, fin + 1)) as Record<string, unknown>;
  } catch {
    throw new Error("Lecture de la vidéo : JSON illisible");
  }
  const textes: TexteVideo[] = (Array.isArray(o.textes) ? o.textes : [])
    .map((t) => {
      const x = (t ?? {}) as Record<string, unknown>;
      return {
        texte: String(x.texte ?? "").replace(/\r\n/g, "\n").trim(),
        debut_s: nombreOuNull(x.debut_s),
        fin_s: nombreOuNull(x.fin_s),
      };
    })
    .filter((t) => t.texte.length > 0);
  const motsCles = (Array.isArray(o.mots_cles) ? o.mots_cles : [])
    .map((m) => String(m ?? "").trim())
    .filter(Boolean)
    .slice(0, 12);
  const nbPlans = nombreOuNull(o.nb_plans);
  return {
    textes,
    nb_plans: nbPlans === null ? null : Math.round(nbPlans) || null,
    duree_plan_s: nombreOuNull(o.duree_plan_s) || null,
    ambiance: String(o.ambiance ?? "").trim(),
    mots_cles: motsCles,
  };
}

/**
 * Le texte du contenu : les textes de la source à la suite, séparés par une
 * ligne vide (l'admin le retouche sur la page). Un seul texte par vidéo pour
 * l'instant ; leurs moments restent dans `video_source`.
 */
export function texteDepuisExtraction(e: ExtractionVideo): string {
  return e.textes.map((t) => t.texte).join("\n\n").trim();
}

/** La recherche proposée dans la banque : les mots-clés, sinon l'ambiance. */
export function requeteDepuisExtraction(e: ExtractionVideo): string {
  return (e.mots_cles.length ? e.mots_cles.join(", ") : e.ambiance).trim();
}

// ---------------------------------------------------------------------------
// Rythme du montage
// ---------------------------------------------------------------------------

export const DUREE_PLAN_DEFAUT_MS = 1000;
export const DUREE_PLAN_MIN_MS = 300;
export const DUREE_PLAN_MAX_MS = 5000;
export const NB_PLANS_DEFAUT = 12;
export const NB_PLANS_MIN = 2;
export const NB_PLANS_MAX = 40;

function borner(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

/** La durée d'un plan : celle de la source, bornée, sinon 1 s. */
export function dureePlanMs(e: Pick<ExtractionVideo, "duree_plan_s"> | null | undefined): number {
  const s = e?.duree_plan_s;
  if (!s || !Number.isFinite(s)) return DUREE_PLAN_DEFAUT_MS;
  return borner(Math.round(s * 1000), DUREE_PLAN_MIN_MS, DUREE_PLAN_MAX_MS);
}

/**
 * Le nombre d'images à monter : celui de la source ; sinon sa durée divisée par
 * la durée d'un plan ; sinon 12.
 */
export function nbPlansConseille(
  e: Pick<ExtractionVideo, "nb_plans" | "duree_plan_s"> | null | undefined,
  dureeSourceMs: number | null | undefined,
): number {
  if (e?.nb_plans) return borner(e.nb_plans, NB_PLANS_MIN, NB_PLANS_MAX);
  if (dureeSourceMs && dureeSourceMs > 0) {
    return borner(Math.round(dureeSourceMs / dureePlanMs(e)), NB_PLANS_MIN, NB_PLANS_MAX);
  }
  return NB_PLANS_DEFAUT;
}

// ---------------------------------------------------------------------------
// Recherche dans la banque, par la description des images
// ---------------------------------------------------------------------------

/** Mots trop vagues pour départager deux descriptions. */
const MOTS_VIDES = new Set([
  "the", "and", "with", "for", "from", "that", "this", "image", "photo", "picture", "aesthetic", "des", "les", "une", "avec", "pour",
]);

function sansAccents(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "");
}

/** « late night study, desk setup » → ["late", "night", "study", "desk", "setup"]. */
export function termesRecherche(requete: string): string[] {
  const mots = sansAccents(requete.toLowerCase())
    .split(/[^a-z0-9]+/)
    .filter((m) => m.length >= 3 && !MOTS_VIDES.has(m));
  return [...new Set(mots)];
}

/** Combien de termes la description contient (au début d'un mot : « study » trouve « studying »). */
export function scoreDescription(description: string | null | undefined, termes: string[]): number {
  if (!description || termes.length === 0) return 0;
  const mots = sansAccents(description.toLowerCase()).split(/[^a-z0-9]+/).filter(Boolean);
  let score = 0;
  for (const t of termes) {
    if (mots.some((m) => m.startsWith(t))) score += 1;
  }
  return score;
}

/** Les images qui contiennent au moins un terme, les plus proches d'abord (ordre stable à égalité). */
export function classerParDescription<T extends { caption: string | null }>(
  images: T[],
  termes: string[],
): Array<T & { score: number }> {
  return images
    .map((img, i) => ({ img, i, score: scoreDescription(img.caption, termes) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .map((x) => ({ ...x.img, score: x.score }));
}

// ---------------------------------------------------------------------------
// Montage Fal (fal-ai/ffmpeg-api/compose)
// ---------------------------------------------------------------------------

export const LARGEUR_FOND = 1080;
export const HAUTEUR_FOND = 1920;
export const MODELE_COMPOSE = "fal-ai/ffmpeg-api/compose";

/**
 * L'image recadrée en 1080 × 1920 (centrée, sans déformation) par Supabase
 * (`/storage/v1/render/image`), pour que toutes les images du montage aient la
 * même taille. Une URL qui n'est pas un objet public de notre stockage reste
 * telle quelle.
 */
export function urlImageCadree(url: string): string {
  const marque = "/storage/v1/object/public/";
  const i = url.indexOf(marque);
  if (i < 0) return url;
  const sansParams = url.split("?")[0]!;
  return `${sansParams.replace(marque, "/storage/v1/render/image/public/")}?width=${LARGEUR_FOND}&height=${HAUTEUR_FOND}&resize=cover&quality=90`;
}

export interface PlanImage {
  media_id: string;
  url: string;
  duree_ms: number;
}

/** Les images dans l'ordre, chacune pour la même durée. */
export function planMontage(images: Array<{ media_id: string; url: string }>, dureeMs: number): PlanImage[] {
  const duree = borner(Math.round(dureeMs), DUREE_PLAN_MIN_MS, DUREE_PLAN_MAX_MS);
  return images.map((img) => ({ media_id: img.media_id, url: img.url, duree_ms: duree }));
}

/** Le corps envoyé à Fal : une piste d'images à la suite (temps en millisecondes). */
export function corpsCompose(plan: PlanImage[]): Record<string, unknown> {
  if (plan.length < NB_PLANS_MIN) throw new Error(`Montage : au moins ${NB_PLANS_MIN} images`);
  let t = 0;
  const keyframes = plan.map((p) => {
    const k = { url: urlImageCadree(p.url), timestamp: t, duration: p.duree_ms };
    t += p.duree_ms;
    return k;
  });
  return { tracks: [{ id: "images", type: "image", keyframes }] };
}

export function dureeTotaleMs(plan: PlanImage[]): number {
  return plan.reduce((s, p) => s + p.duree_ms, 0);
}

/** L'URL de la vidéo dans la réponse de Fal (`video.url` ou `video_url`, avec ou sans `data`). */
export function videoUrlFal(data: Record<string, unknown> | null | undefined): string | null {
  const root = (data ?? {}) as Record<string, unknown>;
  const inner = (root.data ?? root) as { video_url?: string; video?: { url?: string } };
  return inner.video_url || inner.video?.url || null;
}

// ---------------------------------------------------------------------------
// Divers
// ---------------------------------------------------------------------------

export const DOSSIER_FONDS = "fonds-video";
export const DOSSIER_SOURCES = "videos-source";
/** Où l'admin dépose un MP4 fourni, avant nettoyage. */
export const DOSSIER_FOURNIS_BRUTS = "fonds-video/bruts";

export function cheminFond(id: string): string {
  return `${DOSSIER_FONDS}/${id}.mp4`;
}

export function cheminSource(postId: string): string {
  return `${DOSSIER_SOURCES}/${postId.replace(/[^0-9A-Za-z_-]/g, "")}.mp4`;
}

/** Un MP4 fourni ne se prend que dans son dossier de dépôt (pas n'importe quel fichier du bucket). */
export function cheminFourniValide(chemin: string): boolean {
  return chemin.startsWith(`${DOSSIER_FOURNIS_BRUTS}/`) && !chemin.includes("..") && /\.mp4$/i.test(chemin);
}

/** La langue d'origine, parmi les langues de l'OS (« pt-br » → « pt-BR »). */
export function langueVideo(raw: string | null | undefined): string | null {
  const v = String(raw ?? "").trim().toLowerCase();
  if (!v) return null;
  return (LANGUES_CIBLES as readonly string[]).find((l) => l.toLowerCase() === v) ?? null;
}

/** Au-delà, Gemini ne prend plus la vidéo dans la requête (20 Mo, base64 compris). */
export const TAILLE_MAX_LECTURE = 14 * 1024 * 1024;
