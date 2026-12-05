/**
 * 04/12 (Max) : plus de « Start Tuesday », tout le monde commence lundi. Au 1er
 * post (ouverture du 1er post assigné), si l'installation n'est pas finie, un
 * avertissement clair avant le post : « Before starting — you have not finished
 * yet: you need to follow X more people, then scroll and repost for just 5
 * minutes before posting. » Rien de bloquant au-delà de « Got it ».
 *
 * Les mêmes critères que l'accueil (étape 4 des 5 étapes, `mon_warmup`) :
 * Start warmup cliqué et au moins 5 follows (FOLLOWS_MIN) sur le dernier relevé
 * valide ; `pret` (compte_pret, une déclaration validée comprise) vaut fait.
 * Ne parle que de ce qui manque vraiment : les follows seulement s'ils sont
 * lus et sous 5 ; une lecture inconnue (aucun relevé, Start warmup cliqué)
 * n'avertit jamais.
 */
import type { MonWarmup } from "./cinqEtapesApi";

export const FOLLOWS_MIN = 5;

export interface ManqueSetup {
  /** Les personnes à suivre encore (0 : les follows sont faits, ou pas lus). */
  follows: number;
}

export function manqueSetup(
  w: Pick<MonWarmup, "pret" | "abonnements" | "existe" | "warmup_started_at"> | null | undefined,
): ManqueSetup | null {
  if (!w || w.pret) return null;
  const follows = w.existe === true && w.abonnements != null ? Math.max(0, FOLLOWS_MIN - w.abonnements) : 0;
  if (follows > 0 || !w.warmup_started_at) return { follows };
  return null;
}

/** Le texte (clé et variables i18n) : les follows d'abord s'ils manquent, puis les 5 minutes de warm-up. */
export function texteAvantPremierPost(m: ManqueSetup, t: (cle: string, o?: Record<string, unknown>) => string): string {
  return m.follows > 0
    ? t("posts.avantPremierPost.followsEtWarmup", { count: m.follows })
    : t("posts.avantPremierPost.warmup");
}
