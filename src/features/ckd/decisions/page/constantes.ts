export const CLE = ["ckd"] as const;

export const selectClass =
  "h-8 max-w-full rounded-md border border-input bg-background px-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-60";

/** Les tableaux de la page Allocation : en-têtes en petites capitales, lignes fines. */
export const LIGNE = "border-b border-border/40";

/**
 * Prompt 22, partie 5 : les onglets de Weekly decisions. Thursday (le nudge du
 * jeudi), Saturday (Kill / Double), Dead accounts (Recreate et Shadowban),
 * Settings (les seuils). Les anciennes vues (`?vue=`) ouvrent le bon onglet.
 */
export const ONGLETS = ["jeudi", "samedi", "dimanche", "reglages"] as const;
export type Onglet = (typeof ONGLETS)[number];
/** Prompt 25 : « Dead accounts » est fusionné dans Thursday. */
export const ANCIENNES_VUES: Readonly<Record<string, Onglet>> = {
  decisions: "samedi",
  historique: "samedi",
  shadowban: "jeudi",
  recreer: "jeudi",
  morts: "jeudi",
};

/** Les groupes du samedi comptés dans l'onglet (Kill, Double). */
export const GROUPES_SAMEDI = ["kill", "double"] as const;
