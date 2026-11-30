/**
 * 30/11 (Max) : « Tester plusieurs labels et itérer » — la logique sans écran.
 * Plusieurs labels d'une même application testés en même temps (quelques
 * slideshows au hasard par label, un appel serveur par label), puis l'angle de
 * chaque label et le placement de l'application modifiés sur la même page.
 */
import { MAX_CONTENUS_A_BLANC } from "./contenusABlanc";

/** Au plus 6 labels à la fois (6 appels serveur en parallèle). */
export const MAX_LABELS_ITERATION = 6;
/** Slideshows par label : un lot serveur, donc au plus MAX_CONTENUS_A_BLANC. */
export const MAX_PAR_LABEL = MAX_CONTENUS_A_BLANC;
export const PAR_LABEL_DEFAUT = 3;

/** Coche ou décoche un label, dans l'ordre de clic, sans dépasser `max`. */
export function basculerLabel(selection: readonly string[], id: string, max = MAX_LABELS_ITERATION): string[] {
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
