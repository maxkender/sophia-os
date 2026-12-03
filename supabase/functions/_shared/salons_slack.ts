/**
 * 03/12 (Max) : les salons Slack des posteurs, à un seul endroit (noms et ids).
 *
 * Mellow remplace Ruul pour la paie (sauf les posteurs US, qui restent sur Ruul). Option A de Max :
 *   - #ruul-posters (C0CA5SH59N0) est renommé #mellow-posters au lancement (même id) : le salon des posteurs Mellow ;
 *   - les posteurs US payés par Ruul (canal_paie = 'ruul') ont un NOUVEAU petit salon, #us-payments. Il n'est pas encore
 *     créé : son id est dans le réglage us_payments_salon (migration 0936), null tant qu'il n'existe pas. Sans id, rien
 *     ne l'utilise (la tâche Slack de 15 min n'y ajoute personne, slack-faq ne le reconnaît pas).
 *
 * Le pendant côté dashboard : src/features/onboarding/contenu.ts (SALON_MELLOW, SALON_RUUL, SALON_UPWORK).
 */
export const SALON_POSTING_HELP = "#posting-help";
/** Le salon des posteurs US payés par Ruul (nouveau, 03/12). */
export const SALON_RUUL = "#us-payments";
export const SALON_MELLOW = "#mellow-posters";
export const SALON_UPWORK = "#upwork-posters";

/** #posting-help (le salon par défaut des questions). */
export const SALON_POSTING_HELP_ID = "C0CGA81NTDH";
/** L'ancien #ruul-posters, renommé #mellow-posters au lancement (même id). */
export const SALON_PAIE_MELLOW_ID = "C0CA5SH59N0";
export const SALON_UPWORK_ID = "C0CG13NM2HM";
/** Le réglage qui porte l'id de #us-payments ({ nom, id } ; id null tant que le salon n'est pas créé). */
export const REGLAGE_SALON_US = "us_payments_salon";

export type PlateformePaie = "ruul" | "upwork" | "mellow";

/** Le nom du salon de la plateforme de paie d'un posteur. */
export function nomSalonPlateforme(p: PlateformePaie): string {
  return p === "mellow" ? SALON_MELLOW : p === "ruul" ? SALON_RUUL : SALON_UPWORK;
}

/** Les salons des posteurs, en toutes lettres (prompts, docs). */
export const SALONS_POSTEURS_TEXTE =
  `${SALON_POSTING_HELP}, ${SALON_MELLOW} (posteurs Mellow ; ex-#ruul-posters), ${SALON_RUUL} (posteurs US payés par Ruul) ou ${SALON_UPWORK}`;

/** L'id de #us-payments lu dans la valeur du réglage ({ id } ou une chaîne) ; null si absent ou mal formé. */
export function idSalonUs(valeur: unknown): string | null {
  const id = typeof valeur === "string" ? valeur : (valeur as { id?: unknown } | null)?.id;
  return typeof id === "string" && /^C[A-Z0-9]{6,}$/.test(id) ? id : null;
}

/**
 * La plateforme d'un message posté dans un salon. #us-payments (id connu) → Ruul ; #upwork-posters → Upwork ;
 * #mellow-posters (ex-#ruul-posters) → Mellow, sauf un posteur encore payé par Ruul (avant le lancement, ou un US qui
 * n'a pas encore changé de salon) ; #posting-help : null.
 */
export function plateformeDuSalon(canal: string, canalPaie?: string | null, salonUs?: string | null): PlateformePaie | null {
  if (salonUs && canal === salonUs) return "ruul";
  if (canal === SALON_UPWORK_ID) return "upwork";
  if (canal === SALON_PAIE_MELLOW_ID) return canalPaie === "ruul" ? "ruul" : "mellow";
  return null;
}
