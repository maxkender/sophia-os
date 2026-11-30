/**
 * Angles de placement par label × application, côté admin : décisions pures
 * de la page « Angles de placement » (Configuration) et du test à blanc.
 *
 * Un angle est une consigne libre ajoutée au prompt de placement de
 * l'application pour les slideshows du label (placement seulement, pas la
 * pertinence). Statuts (table `angles_placement`, migration 0285) :
 *  - actif : utilisé partout (nuit, assignation), au plus un par paire ;
 *  - test  : utilisé SEULEMENT par le test à blanc « contenus » (Tests), une
 *            variante par angle en test, à côté de la référence.
 * Le moteur le lit dans `supabase/functions/_shared/angle_placement.ts`.
 */
import { applicationsDuLabel, estLabelSystemeSlug } from "@/features/moteur/multiApp";

/** Même borne que le moteur (`ANGLE_LONGUEUR_MAX` de angle_placement.ts). */
export const ANGLE_LONGUEUR_MAX = 2000;

/** Angles en test comparés par le test à blanc (`MAX_ANGLES_TEST` du moteur). */
export const MAX_ANGLES_TEST = 4;

export interface LabelPourAngle {
  id: string;
  nom: string | null;
  slug?: string | null;
}

export interface LienLabelApp {
  label_id: string;
  application_id: string;
}

export interface AngleLigne {
  id: string;
  label_id: string;
  application_id: string;
  texte: string;
  statut: string;
  created_at: string;
}

export interface GroupeAngles<A extends AngleLigne = AngleLigne> {
  labelId: string;
  nom: string;
  /** Le label sert l'application (ligne `label_applications`). */
  sert: boolean;
  actif: A | null;
  /** Du plus ancien au plus récent (l'ordre du test à blanc). */
  tests: A[];
}

/** Angle saisi, sans les blancs de bord ; chaîne vide = pas d'angle. */
export function normaliserAngle(angle: string | null | undefined): string {
  return (angle ?? "").trim();
}

/** Pourquoi le test à blanc ne compare pas un angle en test. */
export type MotifAngleNonCompare = "identique_actif" | "doublon" | "au_dela_max";

/**
 * Angles en test que le test à blanc compare pour un slideshow de CE SEUL
 * label, avec la règle du moteur (`anglesTestPourApplication` puis le filtre
 * de la référence dans a_blanc_contenus.ts) : sans ceux identiques à l'actif,
 * sans doublon (le plus ancien reste), les `MAX_ANGLES_TEST` plus anciens.
 * Un slideshow à plusieurs labels mélange ceux de tous ses labels (le moteur
 * fait foi). `tests` : du plus ancien au plus récent. `nonCompares` : id → motif.
 */
export function anglesTestCompares<A extends { id: string; texte: string }>(
  actif: A | null,
  tests: readonly A[],
): { compares: A[]; nonCompares: Map<string, MotifAngleNonCompare> } {
  const reference = normaliserAngle(actif?.texte);
  const vus = new Set<string>();
  const compares: A[] = [];
  const nonCompares = new Map<string, MotifAngleNonCompare>();
  for (const a of tests) {
    const texte = normaliserAngle(a.texte);
    if (reference && texte === reference) nonCompares.set(a.id, "identique_actif");
    else if (vus.has(texte)) nonCompares.set(a.id, "doublon");
    else if (compares.length >= MAX_ANGLES_TEST) {
      vus.add(texte);
      nonCompares.set(a.id, "au_dela_max");
    } else {
      vus.add(texte);
      compares.push(a);
    }
  }
  return { compares, nonCompares };
}

/**
 * Une carte par label pour l'application : ceux qui la servent (ligne
 * `label_applications` cochée), plus ceux qui ont
 * encore des angles pour elle sans la servir (angles gardés, inutilisés : le
 * moteur ne les lit pas). Labels système exclus ; ceux qui servent d'abord,
 * puis par nom.
 */
export function groupesAnglesApplication<A extends AngleLigne>(
  applicationId: string,
  labels: readonly LabelPourAngle[],
  liens: readonly LienLabelApp[],
  angles: readonly A[],
): Array<GroupeAngles<A>> {
  const parId = new Map(labels.map((l) => [l.id, l]));
  const servent = new Set(
    labels.filter((l) => applicationsDuLabel(l.id, liens).includes(applicationId)).map((l) => l.id),
  );
  const anglesApp = angles.filter((a) => a.application_id === applicationId);
  const ids = new Set([...servent, ...anglesApp.map((a) => a.label_id)]);
  const groupes: Array<GroupeAngles<A>> = [];
  for (const id of ids) {
    const label = parId.get(id);
    if (!label || estLabelSystemeSlug(label.slug)) continue;
    const siens = anglesApp
      .filter((a) => a.label_id === id)
      .sort((a, b) => a.created_at.localeCompare(b.created_at));
    groupes.push({
      labelId: id,
      nom: (label.nom ?? label.slug ?? id).trim(),
      sert: servent.has(id),
      actif: siens.find((a) => a.statut === "actif") ?? null,
      tests: siens.filter((a) => a.statut === "test"),
    });
  }
  return groupes.sort((a, b) => Number(b.sert) - Number(a.sert) || a.nom.localeCompare(b.nom, "fr"));
}

/** Un label créé depuis moins de tant de jours est « new » sur la page Labels (30/11). */
export const LABEL_NEUF_JOURS = 7;

/** Le label a-t-il été créé il y a moins de `LABEL_NEUF_JOURS` jours ? Date absente ou illisible : non. */
export function estLabelNeuf(createdAt: string | null | undefined, maintenant: number = Date.now()): boolean {
  const cree = Date.parse(createdAt ?? "");
  if (!Number.isFinite(cree)) return false;
  return maintenant - cree < LABEL_NEUF_JOURS * 86_400_000;
}

/**
 * « angles missing » (30/11) : le label sert l'application mais n'a pas d'angle ACTIF pour elle, alors que l'OS place
 * lui-même l'appli dans ses slideshows. Pas pour un label manuel.
 *
 * Un label dont un podz livre des slides finies (voie 2 de `labels_100_podz`) ne peut avoir que des angles « à
 * blanc » (statut `test`, voir CarteAnglesLabel) : il lui en manque un tant qu'il n'en a AUCUN, quel que soit le
 * statut (Max, 30/11 : « mets angles missing dans les podz aussi qui n'ont pas d'angle »).
 */
export function anglesManquants(o: {
  labelId: string;
  applicationId: string | null;
  /** Le label sert cette application (`label_applications`). */
  sert: boolean;
  manuel?: boolean | null;
  slidesFinies: boolean;
  angles: ReadonlyArray<{ label_id: string; application_id: string; statut: string }>;
}): boolean {
  if (!o.applicationId || !o.sert || o.manuel) return false;
  return !o.angles.some((a) => a.label_id === o.labelId && a.application_id === o.applicationId && (o.slidesFinies || a.statut === "actif"));
}
