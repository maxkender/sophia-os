/**
 * 30/11 (Max) : « Tester plusieurs labels et itérer » — la logique sans écran.
 * Plusieurs labels d'une même application testés en même temps (quelques
 * slideshows au hasard par label, un appel serveur par label), puis l'angle de
 * chaque label et le placement de l'application modifiés sur la même page.
 */
import { MAX_CONTENUS_A_BLANC } from "./contenusABlanc";

/**
 * 30/11 (Max) : plus de plafond de labels (« tous d'un coup »). Les tests passent par une file : au plus
 * CONCURRENCE_LABELS à la fois, le serveur n'en faisant qu'un par instance.
 */
export const CONCURRENCE_LABELS = 2;
/** Slideshows par label : un lot serveur, donc au plus MAX_CONTENUS_A_BLANC. */
export const MAX_PAR_LABEL = MAX_CONTENUS_A_BLANC;
export const PAR_LABEL_DEFAUT = 3;

/** Coche ou décoche un label, dans l'ordre de clic, sans dépasser `max`. */
export function basculerLabel(selection: readonly string[], id: string, max = Number.POSITIVE_INFINITY): string[] {
  if (selection.includes(id)) return selection.filter((x) => x !== id);
  if (selection.length >= max) return [...selection];
  return [...selection, id];
}

/** Le nombre de slideshows par label, ramené entre 1 et MAX_PAR_LABEL. */
export function bornerParLabel(n: number): number {
  if (!Number.isFinite(n)) return PAR_LABEL_DEFAUT;
  return Math.min(MAX_PAR_LABEL, Math.max(1, Math.round(n)));
}

/**
 * Ce que fait « Enregistrer l'angle » : modifier l'angle actif du label, en
 * créer un actif s'il n'y en a pas, ou rien (texte vide ou inchangé).
 */
export function actionAngle(
  actif: { id: string; texte: string } | null,
  texte: string,
): { type: "modifier"; id: string } | { type: "creer" } | { type: "rien" } {
  const propre = texte.trim();
  if (!propre) return { type: "rien" };
  if (!actif) return { type: "creer" };
  if (actif.texte.trim() === propre) return { type: "rien" };
  return { type: "modifier", id: actif.id };
}

/**
 * Une file d'attente : au plus `max` tâches en même temps, les autres attendent leur tour dans l'ordre d'arrivée.
 * `onAttente` est appelé quand une tâche doit attendre.
 */
export function creerFile(max = CONCURRENCE_LABELS) {
  let enCours = 0;
  const attente: Array<() => void> = [];
  const suivant = () => {
    enCours -= 1;
    attente.shift()?.();
  };
  return async function executer<T>(tache: () => Promise<T>, onAttente?: () => void): Promise<T> {
    if (enCours >= max) {
      onAttente?.();
      await new Promise<void>((r) => attente.push(r));
    }
    enCours += 1;
    try {
      return await tache();
    } finally {
      suivant();
    }
  };
}
export type FileLabels = ReturnType<typeof creerFile>;
