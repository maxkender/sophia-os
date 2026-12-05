/**
 * 04/12 (Max) : la vue « Analyse » de la page Posteurs — une ligne par posteur, des filtres combinables.
 *
 * Règles (fonctions pures, testées dans analyse.test.ts) :
 *   · ET entre les filtres, OU à l'intérieur d'un filtre à choix multiple ;
 *   · le compteur de chaque option compte les posteurs retenus par TOUS LES AUTRES filtres (facettes) ;
 *   · les options viennent des données (jamais une liste écrite en dur qui dérive), sauf les étapes et les tranches
 *     de vues, qui sont les mêmes mots et les mêmes bornes que le reste de l'OS ;
 *   · tout l'état tient dans l'adresse (lien partageable, survit au rechargement).
 */
import { ETAPES, type Etape } from "@/features/moteur/etapes";
import type { Plateforme } from "@/features/ruul/canal";

import { TRANCHES, tranche } from "./tranchesVues";

/** Valeur d'une option « vide » (sans cohorte, sans label, sans pays…). */
export const AUCUN = "__aucun__";

export type FenetreJours = 7 | 14 | 28;
export const FENETRES: readonly FenetreJours[] = [7, 14, 28];

/** Statut Mellow (0962) : du plus avancé au moins avancé. */
export type StatutMellow = "pret" | "inscrit" | "invite" | "a_inviter";

/** Ce que la base dit de l'activité d'un posteur (RPC posteurs_analyse, 0962). */
export interface ActivitePosteur {
  posts7: number;
  posts14: number;
  posts28: number;
  dernierPublie: string | null;
  vuesMediane28: number | null;
  vues28: number;
  postsMesures28: number;
  mellow: StatutMellow | null;
  vendrediLundi: string | null;
  vendrediCategories: string[];
  vendrediDecisions: string[];
}

export interface LignePosteur {
  id: string;
  nom: string;
  email: string | null;
  /** Les @ TikTok de ses comptes, sans « @ ». */
  handles: string[];
  hmId: string | null;
  hmNom: string | null;
  /** Lundi de cohorte (AAAA-MM-JJ), null : pas démarré. */
  cohorte: string | null;
  etape: Etape;
  labels: { id: string; nom: string }[];
  langues: string[];
  pays: string[];
  /** Slugs des applications que ses comptes promeuvent. */
  applications: string[];
  canal: Plateforme;
  /** Comptes slideshow actifs (2 ou plus : il a un 2e compte, un Double). */
  nbComptesActifs: number;
  /** null : la fonction 0962 n'est pas (encore) en base, ou pas encore lue. */
  activite: ActivitePosteur | null;
}

export type TriColonne =
  | "nom"
  | "hm"
  | "cohorte"
  | "etape"
  | "canal"
  | "comptes"
  | "posts"
  | "dernier"
  | "mediane"
  | "vues";
export const TRIS_COLONNES: readonly TriColonne[] = [
  "nom",
  "hm",
  "cohorte",
  "etape",
  "canal",
  "comptes",
  "posts",
  "dernier",
  "mediane",
  "vues",
];

/** Les filtres à choix multiple, dans l'ordre de la barre. */
export type Dimension =
  | "etape"
  | "poste"
  | "cohorte"
  | "label"
  | "langue"
  | "pays"
  | "application"
  | "hm"
  | "canal"
  | "typeCompte"
  | "vues"
  | "vendrediCategorie"
  | "vendrediDecision"
  | "mellow";

export const DIMENSIONS: readonly Dimension[] = [
  "etape",
  "poste",
  "cohorte",
  "label",
  "langue",
  "pays",
  "application",
  "hm",
  "canal",
  "typeCompte",
  "vues",
  "vendrediCategorie",
  "vendrediDecision",
  "mellow",
];

/** Les dimensions qui demandent la fonction 0962 (activité, Mellow, vendredi). */
export const DIMENSIONS_ACTIVITE: ReadonlySet<Dimension> = new Set([
  "poste",
  "vues",
  "vendrediCategorie",
  "vendrediDecision",
  "mellow",
]);

export interface FiltresAnalyse {
  recherche: string;
  choix: Record<Dimension, string[]>;
  /** Fenêtre de « poste » (et de la colonne Posts) : 7, 14 ou 28 jours. */
  jours: FenetreJours;
  tri: TriColonne;
  sens: "asc" | "desc";
}

export function filtresVides(): FiltresAnalyse {
  return {
    recherche: "",
    choix: Object.fromEntries(DIMENSIONS.map((d) => [d, []])) as unknown as Record<Dimension, string[]>,
    jours: 7,
    tri: "nom",
    sens: "asc",
  };
}

/**
 * Recherche insensible à la casse et aux accents (« elodie » trouve « Élodie ») ; ł, ı, ø, đ, æ, œ, ß n'ont pas de
 * décomposition NFD : convertis à la main (même règle que la liste de la page Posters).
 */
export function sansAccents(v: string): string {
  return v
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLocaleLowerCase("fr")
    .replace(/ł/g, "l")
    .replace(/ı/g, "i")
    .replace(/ø/g, "o")
    .replace(/đ/g, "d")
    .replace(/æ/g, "ae")
    .replace(/œ/g, "oe")
    .replace(/ß/g, "ss");
}

/** Les posts de la fenêtre choisie (null : activité inconnue). */
export function postsFenetre(l: LignePosteur, jours: FenetreJours): number | null {
  if (!l.activite) return null;
  return jours === 7 ? l.activite.posts7 : jours === 14 ? l.activite.posts14 : l.activite.posts28;
}

const ouAucun = (v: readonly string[]): string[] => (v.length ? [...new Set(v)] : [AUCUN]);

/** Les valeurs d'une ligne pour une dimension (plusieurs pour les labels, langues, pays…). */
export function valeurs(l: LignePosteur, d: Dimension, jours: FenetreJours): string[] {
  switch (d) {
    case "etape":
      return [l.etape];
    case "poste": {
      const n = postsFenetre(l, jours);
      return [n == null ? AUCUN : n > 0 ? "oui" : "non"];
    }
    case "cohorte":
      return [l.cohorte ?? AUCUN];
    case "label":
      return ouAucun(l.labels.map((x) => x.id));
    case "langue":
      return ouAucun(l.langues);
    case "pays":
      return ouAucun(l.pays.map((p) => p.toUpperCase()));
    case "application":
      return ouAucun(l.applications);
    case "hm":
      return [l.hmId ?? AUCUN];
    case "canal":
      return [l.canal];
    case "typeCompte":
      return [l.nbComptesActifs >= 2 ? "double" : l.nbComptesActifs === 1 ? "un" : AUCUN];
    case "vues": {
      const t = tranche(l.activite?.vuesMediane28 ?? null);
      return [t < 0 ? AUCUN : String(t)];
    }
    case "vendrediCategorie":
      return ouAucun(l.activite?.vendrediCategories ?? []);
    case "vendrediDecision":
      return ouAucun(l.activite?.vendrediDecisions ?? []);
    case "mellow":
      return [l.activite?.mellow ?? AUCUN];
  }
}

function correspondRecherche(l: LignePosteur, q: string): boolean {
  if (!q) return true;
  const champs = [l.nom, l.email, l.hmNom, ...l.handles.flatMap((h) => [h, `@${h}`])];
  return champs.some((v) => v && sansAccents(v).includes(q));
}

/** La ligne passe-t-elle tous les filtres, sauf `sauf` (pour les compteurs de cette dimension) ? */
export function garde(l: LignePosteur, f: FiltresAnalyse, sauf?: Dimension, q = sansAccents(f.recherche.trim())): boolean {
  for (const d of DIMENSIONS) {
    if (d === sauf) continue;
    const choisis = f.choix[d];
    if (choisis.length === 0) continue;
    const siennes = valeurs(l, d, f.jours);
    if (!siennes.some((v) => choisis.includes(v))) return false;
  }
  return correspondRecherche(l, q);
}

export function filtrerLignes(lignes: readonly LignePosteur[], f: FiltresAnalyse): LignePosteur[] {
  const q = sansAccents(f.recherche.trim());
  return lignes.filter((l) => garde(l, f, undefined, q));
}

/**
 * Le nombre de posteurs par option d'une dimension, compte tenu de tous les AUTRES filtres (et de la recherche).
 * Une option choisie reste dans la liste même à 0, pour pouvoir la retirer.
 */
export function compterOptions(lignes: readonly LignePosteur[], f: FiltresAnalyse, d: Dimension): Map<string, number> {
  const q = sansAccents(f.recherche.trim());
  const n = new Map<string, number>();
  for (const l of lignes) {
    if (!garde(l, f, d, q)) continue;
    for (const v of new Set(valeurs(l, d, f.jours))) n.set(v, (n.get(v) ?? 0) + 1);
  }
  for (const v of f.choix[d]) if (!n.has(v)) n.set(v, 0);
  return n;
}

export interface Option {
  valeur: string;
  libelle: string;
  n: number;
}

export interface Libelles {
  etape: (e: Etape) => string;
  langue: (code: string) => string;
  pays: (code: string) => string;
  application: (slug: string) => string;
  cohorte: (lundi: string) => string;
}

export const LIBELLE_CANAL: Record<Plateforme, string> = { upwork: "Upwork", ruul: "Ruul (US)", mellow: "Mellow" };
export const LIBELLE_MELLOW: Record<StatutMellow, string> = {
  pret: "Prêt (ready)",
  inscrit: "Inscrit (signed up)",
  invite: "Invité",
  a_inviter: "Pas encore invité",
};
export const LIBELLE_TYPE_COMPTE: Record<string, string> = { un: "Un compte (perso)", double: "2e compte (Double)" };
export const LIBELLE_POSTE: Record<string, string> = { oui: "Poste", non: "Ne poste pas" };
/** Les mêmes mots que la page du vendredi (ckd/vendredi/logique.ts). */
export const LIBELLE_DECISION_VENDREDI: Record<string, string> = {
  keep: "Garder",
  kill_pay: "Kill & pay",
  kill_np: "Kill & don't pay",
  recreate: "Recréer",
};

const LIBELLE_AUCUN: Record<Dimension, string> = {
  etape: "—",
  poste: "Activité inconnue",
  cohorte: "Pas démarré",
  label: "Sans label",
  langue: "Sans langue",
  pays: "Pays à renseigner",
  application: "Aucune",
  hm: "Sans HM",
  canal: "—",
  typeCompte: "Aucun compte actif",
  vues: "Pas de vues relevées",
  vendrediCategorie: "Pas dans la liste",
  vendrediDecision: "Pas dans la liste",
  mellow: "Pas chez Mellow",
};

/**
 * Les options d'une dimension, tirées des données, avec leur compteur. Ordre : celui de l'OS pour les étapes, les
 * tranches et la fenêtre « poste » ; les cohortes de la plus récente à la plus ancienne ; le reste du plus fourni au
 * moins fourni. L'option « vide » (sans label…) toujours en dernier.
 */
export function optionsDimension(
  lignes: readonly LignePosteur[],
  f: FiltresAnalyse,
  d: Dimension,
  libelles: Libelles,
  libelleCategorie: (c: string) => string = (c) => c,
): Option[] {
  const n = compterOptions(lignes, f, d);
  const nomLabel = new Map<string, string>();
  const nomHm = new Map<string, string>();
  if (d === "label") for (const l of lignes) for (const x of l.labels) nomLabel.set(x.id, x.nom);
  if (d === "hm") for (const l of lignes) if (l.hmId) nomHm.set(l.hmId, l.hmNom ?? "?");
  const libelle = (v: string): string => {
    if (v === AUCUN) return LIBELLE_AUCUN[d];
    switch (d) {
      case "etape":
        return libelles.etape(v as Etape);
      case "poste":
        return LIBELLE_POSTE[v] ?? v;
      case "cohorte":
        return libelles.cohorte(v);
      case "label":
        return nomLabel.get(v) ?? v;
      case "langue":
        return libelles.langue(v);
      case "pays":
        return libelles.pays(v);
      case "application":
        return libelles.application(v);
      case "hm":
        return nomHm.get(v) ?? v;
      case "canal":
        return LIBELLE_CANAL[v as Plateforme] ?? v;
      case "typeCompte":
        return LIBELLE_TYPE_COMPTE[v] ?? v;
      case "vues":
        return TRANCHES[Number(v)]?.libelle ?? v;
      case "vendrediCategorie":
        return libelleCategorie(v);
      case "vendrediDecision":
        return LIBELLE_DECISION_VENDREDI[v] ?? v;
      case "mellow":
        return LIBELLE_MELLOW[v as StatutMellow] ?? v;
    }
  };
  const ordreFixe: string[] | null =
    d === "etape"
      ? [...ETAPES]
      : d === "vues"
        ? TRANCHES.map((_, i) => String(i))
        : d === "poste"
          ? ["oui", "non"]
          : d === "mellow"
            ? ["pret", "inscrit", "invite", "a_inviter"]
            : d === "typeCompte"
              ? ["un", "double"]
              : null;
  const cles = [...n.keys()].filter((v) => v !== AUCUN);
  if (ordreFixe) {
    cles.sort((a, b) => (ordreFixe.indexOf(a) + 1 || 999) - (ordreFixe.indexOf(b) + 1 || 999));
  } else if (d === "cohorte") {
    cles.sort().reverse();
  } else {
    cles.sort((a, b) => n.get(b)! - n.get(a)! || libelle(a).localeCompare(libelle(b), "fr"));
  }
  if (n.has(AUCUN)) cles.push(AUCUN);
  return cles.map((v) => ({ valeur: v, libelle: libelle(v), n: n.get(v)! }));
}

/** Trie les lignes ; les valeurs inconnues (null) toujours en bas, quel que soit le sens. */
export function trierLignes(lignes: readonly LignePosteur[], f: FiltresAnalyse): LignePosteur[] {
  const cle = (l: LignePosteur): string | number | null => {
    switch (f.tri) {
      case "nom":
        return sansAccents(l.nom);
      case "hm":
        return l.hmNom ? sansAccents(l.hmNom) : null;
      case "cohorte":
        return l.cohorte;
      case "etape":
        return ETAPES.indexOf(l.etape);
      case "canal":
        return l.canal;
      case "comptes":
        return l.nbComptesActifs;
      case "posts":
        return postsFenetre(l, f.jours);
      case "dernier":
        return l.activite?.dernierPublie ?? null;
      case "mediane":
        return l.activite?.vuesMediane28 ?? null;
      case "vues":
        return l.activite ? l.activite.vues28 : null;
    }
  };
  const s = f.sens === "asc" ? 1 : -1;
  return [...lignes].sort((a, b) => {
    const x = cle(a);
    const y = cle(b);
    if (x == null && y == null) return a.nom.localeCompare(b.nom, "fr");
    if (x == null) return 1;
    if (y == null) return -1;
    const c = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "fr");
    return c * s || a.nom.localeCompare(b.nom, "fr");
  });
}

export function mediane(valeursNum: readonly number[]): number | null {
  if (valeursNum.length === 0) return null;
  const v = [...valeursNum].sort((a, b) => a - b);
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m]! : Math.round((v[m - 1]! + v[m]!) / 2);
}

export interface Resume {
  posteurs: number;
  /** Posteurs avec au moins un post publié dans la fenêtre (null : activité inconnue). */
  postent: number | null;
  posts: number | null;
  /** Médiane des médianes de vues par posteur (28 j), posteurs relevés seulement. */
  medianeVues: number | null;
  vues28: number | null;
  comptesActifs: number;
}

export function resumer(lignes: readonly LignePosteur[], jours: FenetreJours): Resume {
  const avecActivite = lignes.filter((l) => l.activite);
  const connu = avecActivite.length > 0;
  return {
    posteurs: lignes.length,
    postent: connu ? avecActivite.filter((l) => (postsFenetre(l, jours) ?? 0) > 0).length : null,
    posts: connu ? avecActivite.reduce((s, l) => s + (postsFenetre(l, jours) ?? 0), 0) : null,
    medianeVues: mediane(
      avecActivite.map((l) => l.activite!.vuesMediane28).filter((v): v is number => v != null),
    ),
    vues28: connu ? avecActivite.reduce((s, l) => s + l.activite!.vues28, 0) : null,
    comptesActifs: lignes.reduce((s, l) => s + l.nbComptesActifs, 0),
  };
}

/* ---------- L'adresse : un paramètre court par filtre, les listes séparées par des virgules ---------- */

export const PARAM: Record<Dimension, string> = {
  etape: "a_etape",
  poste: "a_poste",
  cohorte: "a_cohorte",
  label: "a_label",
  langue: "a_langue",
  pays: "a_pays",
  application: "a_app",
  hm: "a_hm",
  canal: "a_canal",
  typeCompte: "a_type",
  vues: "a_vues",
  vendrediCategorie: "a_vcat",
  vendrediDecision: "a_vdec",
  mellow: "a_mellow",
};
const P_RECHERCHE = "a_q";
const P_JOURS = "a_jours";
const P_TRI = "a_tri";
const P_SENS = "a_sens";

export function lireFiltres(params: URLSearchParams): FiltresAnalyse {
  const f = filtresVides();
  f.recherche = params.get(P_RECHERCHE) ?? "";
  for (const d of DIMENSIONS) {
    const brut = params.get(PARAM[d]);
    f.choix[d] = brut ? [...new Set(brut.split(",").filter(Boolean))] : [];
  }
  const j = Number(params.get(P_JOURS));
  f.jours = (FENETRES as readonly number[]).includes(j) ? (j as FenetreJours) : 7;
  const tri = params.get(P_TRI) as TriColonne | null;
  f.tri = tri && TRIS_COLONNES.includes(tri) ? tri : "nom";
  f.sens = params.get(P_SENS) === "desc" ? "desc" : "asc";
  return f;
}

/** Écrit les filtres dans `params` (les autres paramètres de la page restent) ; les valeurs par défaut sont omises. */
export function ecrireFiltres(f: FiltresAnalyse, params: URLSearchParams): URLSearchParams {
  const suite = new URLSearchParams(params);
  const poser = (cle: string, v: string) => (v ? suite.set(cle, v) : suite.delete(cle));
  poser(P_RECHERCHE, f.recherche);
  for (const d of DIMENSIONS) poser(PARAM[d], f.choix[d].join(","));
  poser(P_JOURS, f.jours === 7 ? "" : String(f.jours));
  poser(P_TRI, f.tri === "nom" ? "" : f.tri);
  poser(P_SENS, f.sens === "asc" ? "" : "desc");
  return suite;
}

/** Retire tous les filtres de l'analyse (la recherche comprise), garde le tri et la fenêtre. */
export function sansFiltres(f: FiltresAnalyse): FiltresAnalyse {
  return { ...filtresVides(), jours: f.jours, tri: f.tri, sens: f.sens };
}

export function nbFiltresActifs(f: FiltresAnalyse): number {
  return DIMENSIONS.reduce((s, d) => s + f.choix[d].length, 0) + (f.recherche.trim() ? 1 : 0);
}

export function basculer(f: FiltresAnalyse, d: Dimension, v: string): FiltresAnalyse {
  const avant = f.choix[d];
  const apres = avant.includes(v) ? avant.filter((x) => x !== v) : [...avant, v];
  return { ...f, choix: { ...f.choix, [d]: apres } };
}

/** Clic sur un en-tête : même colonne = sens inverse ; nouvelle colonne = croissant (décroissant pour les chiffres). */
export function trierPar(f: FiltresAnalyse, col: TriColonne): FiltresAnalyse {
  if (f.tri === col) return { ...f, sens: f.sens === "asc" ? "desc" : "asc" };
  const chiffre = col === "comptes" || col === "posts" || col === "dernier" || col === "mediane" || col === "vues";
  return { ...f, tri: col, sens: chiffre ? "desc" : "asc" };
}
