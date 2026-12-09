/**
 * 30/11 (0888) : l'aperçu d'un label nourri par un podz, pour « DA et comptes de référence » de la page Labels.
 * Un label 100 % podz n'a pas de source : on y montre le contenu du podz (ses slideshows validés les plus vus chez
 * nous) et ses comptes modèles (les comptes TikTok que le podz refait ou dont il prend le style).
 */
import { supabase } from "@/lib/supabase/client";

export interface PodzDuLabel {
  slug: string;
  nom: string;
  actif: boolean;
  /** Les comptes modèles du podz, sans @. */
  modeles: string[];
}

export interface ContenuPodz {
  id: string;
  titre: string | null;
  /** La 1re slide du slideshow. */
  url: string;
  /** Toutes ses slides, dans l'ordre (0889) ; au moins la 1re. */
  slides: string[];
  /** Vues de ses posts publiés chez nous ; nul : pas encore mesuré. */
  vues: number | null;
  posts: number;
}

export interface ApercuPodz {
  podz: PodzDuLabel[];
  contenus: ContenuPodz[];
}

/**
 * Les comptes modèles d'un podz : `pods.modeles` s'il est rempli, sinon les @ écrits dans son nom (« Originaux
 * @charl.focus (Sophia) » : 13 podz sur 28 n'avaient pas `modeles` le 30/11).
 */
export function modelesDuPodz(modeles: unknown, nom: string): string[] {
  const propres = (Array.isArray(modeles) ? modeles : []).map((m) => String(m).trim().replace(/^@+/, "")).filter(Boolean);
  if (propres.length > 0) return propres;
  return [...nom.matchAll(/@([A-Za-z0-9_.]+)/g)].map((m) => m[1]!.replace(/\.+$/, "")).filter(Boolean);
}

/** Les slides d'un slideshow, dans l'ordre ; avant 0889 (ou liste vide), sa seule 1re slide. */
function slidesDuContenu(slides: unknown, premiere: string): string[] {
  const urls = (Array.isArray(slides) ? slides : []).filter((u): u is string => typeof u === "string" && u !== "");
  return urls.length > 0 ? urls : [premiere];
}

export function versApercuPodz(brut: unknown): ApercuPodz {
  const o = (brut ?? {}) as { podz?: unknown; contenus?: unknown };
  const liste = (x: unknown) => (Array.isArray(x) ? (x as Record<string, unknown>[]) : []);
  return {
    podz: liste(o.podz).map((p) => ({
      slug: String(p.slug ?? ""),
      nom: String(p.nom ?? p.slug ?? ""),
      actif: p.actif !== false,
      modeles: modelesDuPodz(p.modeles, String(p.nom ?? "")),
    })),
    contenus: liste(o.contenus)
      .filter((c) => typeof c.url === "string" && c.url)
      .map((c) => ({
        id: String(c.id),
        titre: typeof c.titre === "string" && c.titre.trim() ? c.titre.trim() : null,
        url: String(c.url),
        slides: slidesDuContenu(c.slides, String(c.url)),
        vues: c.vues === null || c.vues === undefined || !Number.isFinite(Number(c.vues)) ? null : Number(c.vues),
        posts: Number(c.posts ?? 0) || 0,
      })),
  };
}

// 8/12 : pour la page des labels, les comptes modèles de tous les podz du label.
/** Violet : un compte modèle de podz se distingue des sources du label. */
export const CLASSE_MODELE =
  "border-violet-500/30 bg-violet-500/10 text-violet-800 hover:border-violet-500/60 dark:bg-violet-500/15 dark:text-violet-200";

export interface ModeleDuLabel {
  handle: string;
  /** Faux : aucun de ses podz n'est actif. */
  actif: boolean;
  /** Les podz qui le refont. */
  podz: string[];
}

/** Les comptes modèles des podz du label, une fois chacun (sans tenir compte de la casse), dans l'ordre des podz. */
export function modelesDesPodz(podz: PodzDuLabel[]): ModeleDuLabel[] {
  const parHandle = new Map<string, ModeleDuLabel>();
  for (const p of podz) {
    for (const h of p.modeles) {
      const deja = parHandle.get(h.toLowerCase());
      if (deja) {
        deja.actif ||= p.actif;
        if (!deja.podz.includes(p.nom)) deja.podz.push(p.nom);
      } else {
        parHandle.set(h.toLowerCase(), { handle: h, actif: p.actif, podz: [p.nom] });
      }
    }
  }
  return [...parHandle.values()];
}

export async function lireApercuPodz(labelId: string): Promise<ApercuPodz> {
  const { data, error } = await supabase.rpc("label_podz_apercu", { p_label: labelId });
  if (error) throw new Error(error.message);
  return versApercuPodz(data);
}

/**
 * 8/12 (1020) : le relevé d'un compte modèle ajouté (`podz_releves_modeles`). L'OS le relève tout de suite :
 * à lancer, en cours (run Apify), fini (ses posts sont dans la liste du podz), raté, ou annulé (compte retiré).
 */
export type StatutReleve = "a_lancer" | "en_cours" | "fini" | "echec" | "annule";

export interface ReleveModele {
  pod: string;
  compte: string;
  statut: StatutReleve;
  demandeLe: string;
  finiLe: string | null;
  /** Posts lus ; à 10 k vues ou plus et du genre que le podz refait. */
  posts: number | null;
  posts10k: number | null;
  erreur: string | null;
}

const STATUTS: readonly StatutReleve[] = ["a_lancer", "en_cours", "fini", "echec", "annule"];
const nombreOuNul = (x: unknown): number | null => (x === null || x === undefined || !Number.isFinite(Number(x)) ? null : Number(x));

export function versReleves(brut: unknown): ReleveModele[] {
  return (Array.isArray(brut) ? (brut as Record<string, unknown>[]) : [])
    .filter((r) => STATUTS.includes(r.statut as StatutReleve) && r.pod && r.compte)
    .map((r) => ({
      pod: String(r.pod),
      compte: String(r.compte),
      statut: r.statut as StatutReleve,
      demandeLe: String(r.demande_le ?? ""),
      finiLe: typeof r.fini_le === "string" ? r.fini_le : null,
      posts: nombreOuNul(r.posts),
      posts10k: nombreOuNul(r.posts_10k),
      erreur: typeof r.erreur === "string" && r.erreur.trim() ? r.erreur.trim() : null,
    }));
}

/** La clé d'un compte modèle d'un podz. */
export const cleReleve = (pod: string, compte: string): string => `${pod}/${compte.trim().replace(/^@+/, "").toLowerCase()}`;

/** Le dernier relevé de chaque compte modèle de chaque podz ; un relevé annulé ne compte pas. */
export function derniersReleves(releves: readonly ReleveModele[]): Map<string, ReleveModele> {
  const out = new Map<string, ReleveModele>();
  for (const r of releves) {
    if (r.statut === "annule") continue;
    const cle = cleReleve(r.pod, r.compte);
    const avant = out.get(cle);
    if (!avant || r.demandeLe > avant.demandeLe) out.set(cle, r);
  }
  return out;
}

/** Un relevé attend encore (à lancer ou en cours) : la page se relit d'elle-même. */
export const releveEnAttente = (r: Pick<ReleveModele, "statut"> | undefined): boolean => r?.statut === "a_lancer" || r?.statut === "en_cours";

export async function lireRelevesPodz(pods: readonly string[]): Promise<ReleveModele[]> {
  if (pods.length === 0) return [];
  const { data, error } = await supabase
    .from("podz_releves_modeles")
    .select("pod, compte, statut, demande_le, fini_le, posts, posts_10k, erreur")
    .in("pod", [...pods])
    .order("demande_le", { ascending: false })
    .limit(200);
  if (error) throw new Error(error.message);
  return versReleves(data);
}
