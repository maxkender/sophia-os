// BLEO — où il manque des imports neufs (0997) : le classement et les totaux de la carte, sans React.
// Le stock et les jours de tests sont comptés en base par `bleo_imports_manquants()` ; ici, seulement
// les trois groupes (à sec, bientôt à sec, les autres) et ce que la carte en dit.

import type { LabelImportsManquants, MotifRefus } from "./api";

export type GroupeImports = "aSec" | "bientot" | "autres";

/** Moins d'un jour de tests devant lui : à sec. Moins de 8 jours : bientôt à sec. */
export const SEUIL_A_SEC_JOURS = 1;
export const SEUIL_BIENTOT_JOURS = 8;

export function groupeImports(l: LabelImportsManquants): GroupeImports {
  if (l.jours < SEUIL_A_SEC_JOURS) return "aSec";
  if (l.jours < SEUIL_BIENTOT_JOURS) return "bientot";
  return "autres";
}

export interface GroupesImports {
  /** Les plus grandes places de test d'abord : ce sont elles qui partent ailleurs. */
  aSec: LabelImportsManquants[];
  /** Le plus court d'abord. */
  bientot: LabelImportsManquants[];
  /** Le plus court d'abord. */
  autres: LabelImportsManquants[];
}

export function grouperImports(labels: LabelImportsManquants[]): GroupesImports {
  const out: GroupesImports = { aSec: [], bientot: [], autres: [] };
  for (const l of labels) out[groupeImports(l)].push(l);
  const parNom = (a: LabelImportsManquants, b: LabelImportsManquants) => a.label.localeCompare(b.label);
  out.aSec.sort((a, b) => b.capacite - a.capacite || a.jours - b.jours || parNom(a, b));
  out.bientot.sort((a, b) => a.jours - b.jours || parNom(a, b));
  out.autres.sort((a, b) => a.jours - b.jours || parNom(a, b));
  return out;
}

/** L'ordre d'affichage des motifs de refus quand ils sont à égalité. */
export const MOTIFS_REFUS: MotifRefus[] = ["note", "sticker", "slides", "pertinence", "nettoyage", "autre"];

/** Les motifs de refus d'un ou plusieurs labels, du plus fréquent au moins fréquent, sans les zéros. */
export function motifsRefus(labels: LabelImportsManquants[]): Array<{ motif: MotifRefus; n: number }> {
  return MOTIFS_REFUS.map((motif) => ({ motif, n: labels.reduce((s, l) => s + (l.refus?.[motif] ?? 0), 0) }))
    .filter((m) => m.n > 0)
    .sort((a, b) => b.n - a.n || MOTIFS_REFUS.indexOf(a.motif) - MOTIFS_REFUS.indexOf(b.motif));
}

export interface BilanImports {
  labels: number;
  /** Places de test par jour (file à juger) et celles que le plan utilise. */
  places: number;
  utilisees: number;
  /** Les places du plan de ces labels. */
  tests: number;
  recolte: number;
  gagnantServi: number;
  nonGagnant: number;
  /** Posts importés en 14 jours, et ceux refusés. */
  recus: number;
  refuses: number;
  /** Part refusée (null : aucun post reçu). */
  partRefusee: number | null;
  motifs: Array<{ motif: MotifRefus; n: number }>;
  sourcesActives: number;
  candidats: number;
}

/** Les totaux d'un groupe de labels, pour les phrases de la carte. */
export function bilanImports(labels: LabelImportsManquants[]): BilanImports {
  const somme = (f: (l: LabelImportsManquants) => number) => labels.reduce((s, l) => s + f(l), 0);
  const recus = somme((l) => l.recus_14j);
  const refuses = somme((l) => l.refuses_14j);
  return {
    labels: labels.length,
    places: somme((l) => l.capacite),
    utilisees: somme((l) => l.utilise),
    tests: somme((l) => l.tests),
    recolte: somme((l) => l.recolte),
    gagnantServi: somme((l) => l.gagnant_servi),
    nonGagnant: somme((l) => l.non_gagnant),
    recus,
    refuses,
    partRefusee: recus > 0 ? refuses / recus : null,
    motifs: motifsRefus(labels),
    sourcesActives: somme((l) => l.sources_actives),
    candidats: somme((l) => l.candidats),
  };
}

export interface Duree {
  unite: "jours" | "semaines";
  n: number;
}

/** Une durée à dire : en jours sous une semaine (au moins 1), sinon en semaines arrondies (au moins 1). */
export function dureeTests(jours: number): Duree {
  if (jours < 7) return { unite: "jours", n: Math.max(1, Math.round(jours)) };
  return { unite: "semaines", n: Math.max(1, Math.round(jours / 7)) };
}

/** Les semaines de tests des « autres » labels, de la plus courte à la plus longue (null : aucun label). */
export function fourchetteSemaines(labels: LabelImportsManquants[]): { min: number; max: number } | null {
  if (labels.length === 0) return null;
  const semaines = labels.map((l) => Math.max(1, Math.round(l.jours / 7)));
  return { min: Math.min(...semaines), max: Math.max(...semaines) };
}

/** Le motif de refus le plus fréquent d'un label (null : aucun refus). */
export function motifPrincipal(l: LabelImportsManquants): { motif: MotifRefus; n: number } | null {
  return motifsRefus([l])[0] ?? null;
}

/** « a, b et c » (« a, b and c ») : `et` est le mot de la langue. */
export function enListe(items: string[], et: string): string {
  if (items.length <= 1) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} ${et} ${items[items.length - 1]}`;
}
