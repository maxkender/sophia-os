/**
 * 08/12 (1013) : la grille des labels et la page d'un label.
 *
 * Deux lectures faites en base (`labels_grille`, `label_page`) : 26 000 posts par mois, trop pour les compter dans
 * le navigateur. Un post appartient au label de son contenu ; posts publiés et mesurés, hors rappels J+7.
 *
 * La forme compare à âge égal : la médiane des vues À 3 JOURS des posts des 7 derniers jours mesurables (publiés il
 * y a 3 à 10 jours) contre celle des 7 jours d'avant. Avec les vues du jour, tout label serait « en baisse » : un
 * post d'hier n'a pas fini de monter.
 */
import { supabase } from "@/lib/supabase/client";

export const FENETRE_JOURS = 30;
export const FENETRE_EXEMPLES_JOURS = 90;
/** Les langues montrées d'abord, dans cet ordre. */
export const LANGUES_PRIORITAIRES = ["en", "fr"] as const;
/** Sous ce nombre de posts dans une des deux semaines, la forme ne dit rien. */
export const FORME_POSTS_MIN = 5;
/** Écart de médiane (en part) à partir duquel la forme monte ou baisse. */
export const FORME_SEUIL = 0.15;

export type Tendance = "hausse" | "stable" | "baisse";

export interface Forme {
  /** Médiane des vues à 3 jours, posts des 7 derniers jours mesurables. */
  recente: number | null;
  nRecente: number;
  /** La même, sur les 7 jours d'avant. */
  avant: number | null;
  nAvant: number;
}

export interface LectureForme {
  /** `null` : pas assez de posts dans une des deux semaines. */
  tendance: Tendance | null;
  /** Écart en part (0,2 = +20 %) ; `null` sans tendance ou quand la semaine d'avant est à zéro. */
  ecart: number | null;
}

export function lireForme(f: Forme | null | undefined): LectureForme {
  if (!f || f.recente === null || f.avant === null || f.nRecente < FORME_POSTS_MIN || f.nAvant < FORME_POSTS_MIN) {
    return { tendance: null, ecart: null };
  }
  if (f.avant === 0) return { tendance: f.recente > 0 ? "hausse" : "stable", ecart: null };
  const ecart = (f.recente - f.avant) / f.avant;
  return { tendance: ecart >= FORME_SEUIL ? "hausse" : ecart <= -FORME_SEUIL ? "baisse" : "stable", ecart };
}

export interface CarteLabel {
  labelId: string;
  posts: number;
  vues: number;
  mediane: number | null;
  percees: number;
  meilleure: number | null;
  comptes: number;
  forme: Forme;
  /** 1re slide du post le plus vu (anglais, puis français, sinon la langue la plus vue). */
  couverture: string | null;
  couvertureLangue: string | null;
}

export interface JourLabel {
  /** AAAA-MM-JJ, jour de publication (heure de Paris). */
  jour: string;
  posts: number;
  vues: number;
  mediane: number | null;
}

export interface LangueLabel {
  langue: string;
  posts: number;
  vues: number;
  mediane: number | null;
  percees: number;
  comptes: number;
}

export interface SlideExemple {
  position: number;
  url: string | null;
  texte: string | null;
  /** La slide où l'application est placée. */
  appli: boolean;
}

export interface ExempleLabel {
  id: string;
  langue: string;
  vues: number;
  likes: number | null;
  partages: number | null;
  publieAt: string | null;
  publieUrl: string | null;
  applicationId: string | null;
  handle: string | null;
  titre: string | null;
  slides: SlideExemple[];
}

export interface PageLabel {
  jours: JourLabel[];
  langues: LangueLabel[];
  forme: Forme;
  exemples: ExempleLabel[];
}

type Brut = Record<string, unknown>;
const liste = (x: unknown): Brut[] => (Array.isArray(x) ? (x as Brut[]) : []);
const nombre = (x: unknown): number => (Number.isFinite(Number(x)) ? Number(x) : 0);
const nombreOuNul = (x: unknown): number | null => (x === null || x === undefined || !Number.isFinite(Number(x)) ? null : Number(x));
const texte = (x: unknown): string | null => (typeof x === "string" && x.trim() ? x : null);

function versForme(recente: unknown, nRecente: unknown, avant: unknown, nAvant: unknown): Forme {
  return { recente: nombreOuNul(recente), nRecente: nombre(nRecente), avant: nombreOuNul(avant), nAvant: nombre(nAvant) };
}

export function versCartes(brut: unknown): Map<string, CarteLabel> {
  const cartes = new Map<string, CarteLabel>();
  for (const l of liste(brut)) {
    const labelId = String(l.label_id ?? "");
    if (!labelId) continue;
    cartes.set(labelId, {
      labelId,
      posts: nombre(l.posts),
      vues: nombre(l.vues),
      mediane: nombreOuNul(l.mediane),
      percees: nombre(l.percees),
      meilleure: nombreOuNul(l.meilleure),
      comptes: nombre(l.comptes),
      forme: versForme(l.forme_recente, l.forme_n_recente, l.forme_avant, l.forme_n_avant),
      couverture: texte(l.couverture),
      couvertureLangue: texte(l.couverture_langue),
    });
  }
  return cartes;
}

export function versPageLabel(brut: unknown): PageLabel {
  const o = (brut ?? {}) as Brut;
  const f = (o.forme ?? {}) as Brut;
  return {
    jours: liste(o.jours).map((j) => ({ jour: String(j.jour ?? ""), posts: nombre(j.posts), vues: nombre(j.vues), mediane: nombreOuNul(j.mediane) })),
    langues: liste(o.langues).map((l) => ({
      langue: String(l.langue ?? ""),
      posts: nombre(l.posts),
      vues: nombre(l.vues),
      mediane: nombreOuNul(l.mediane),
      percees: nombre(l.percees),
      comptes: nombre(l.comptes),
    })),
    forme: versForme(f.recente, f.n_recente, f.avant, f.n_avant),
    exemples: liste(o.exemples).map((e) => ({
      id: String(e.id ?? ""),
      langue: String(e.langue ?? ""),
      vues: nombre(e.vues),
      likes: nombreOuNul(e.likes),
      partages: nombreOuNul(e.partages),
      publieAt: texte(e.publie_at),
      publieUrl: texte(e.publie_url),
      applicationId: texte(e.application_id),
      handle: texte(e.handle),
      titre: texte(e.titre),
      slides: liste(e.slides)
        .map((s) => ({ position: nombre(s.position), url: texte(s.url), texte: texte(s.texte), appli: s.appli === true }))
        .sort((a, b) => a.position - b.position),
    })),
  };
}

/** Les langues des exemples : anglais et français d'abord, puis les autres par vues de leur meilleur post. */
export function languesDesExemples(exemples: readonly ExempleLabel[]): string[] {
  const meilleure = new Map<string, number>();
  for (const e of exemples) meilleure.set(e.langue, Math.max(meilleure.get(e.langue) ?? 0, e.vues));
  const prioritaires = LANGUES_PRIORITAIRES.filter((l) => meilleure.has(l));
  const autres = [...meilleure.keys()]
    .filter((l) => !(LANGUES_PRIORITAIRES as readonly string[]).includes(l))
    .sort((a, b) => (meilleure.get(b) ?? 0) - (meilleure.get(a) ?? 0) || a.localeCompare(b));
  return [...prioritaires, ...autres];
}

/**
 * Les 30 derniers jours, un par un, du plus ancien à aujourd'hui : un jour sans post est un zéro, pas un trou
 * (le label n'a rien publié ce jour-là).
 */
export function serieJours(jours: readonly JourLabel[], aujourdhui: string, n = FENETRE_JOURS): JourLabel[] {
  const parJour = new Map(jours.map((j) => [j.jour, j]));
  const fin = new Date(`${aujourdhui}T00:00:00Z`).getTime();
  return Array.from({ length: n }, (_, i) => {
    const jour = new Date(fin - (n - 1 - i) * 86_400_000).toISOString().slice(0, 10);
    return parJour.get(jour) ?? { jour, posts: 0, vues: 0, mediane: null };
  });
}

/** Aujourd'hui à Paris, AAAA-MM-JJ : les jours de la base sont comptés à l'heure de Paris. */
export function jourDeParis(maintenant = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(maintenant);
}

export async function lireGrilleLabels(): Promise<Map<string, CarteLabel>> {
  const { data, error } = await supabase.rpc("labels_grille");
  if (error) throw new Error(error.message);
  return versCartes(data);
}

export async function lirePageLabel(labelId: string): Promise<PageLabel> {
  const { data, error } = await supabase.rpc("label_page", { p_label: labelId });
  if (error) throw new Error(error.message);
  return versPageLabel(data);
}
