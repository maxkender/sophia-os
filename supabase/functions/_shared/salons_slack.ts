/**
 * 03/12 (Max) : les salons Slack des posteurs, à un seul endroit (noms et ids).
 *
 * Mellow remplace Ruul pour la paie (sauf les posteurs US, qui restent sur Ruul). Le salon de paie #ruul-posters
 * devient #mellow-posters : Max le renomme dans Slack, l'id (C0CA5SH59N0) ne change pas. Les posteurs US payés par
 * Ruul restent dans ce même salon (même id) ; leurs textes nomment SALON_RUUL. Si un jour un salon séparé est créé
 * pour Mellow, changer SALON_PAIE_MELLOW_ID ici et le réglage mellow_slack_salons (migration 0933).
 *
 * Le pendant côté dashboard : src/features/onboarding/contenu.ts (SALON_MELLOW, SALON_RUUL, SALON_UPWORK).
 */
export const SALON_POSTING_HELP = "#posting-help";
export const SALON_RUUL = "#ruul-posters";
export const SALON_MELLOW = "#mellow-posters";
export const SALON_UPWORK = "#upwork-posters";

/** #posting-help (le salon par défaut des questions). */
export const SALON_POSTING_HELP_ID = "C0CGA81NTDH";
/** L'ancien #ruul-posters, renommé #mellow-posters (même id) : posteurs Mellow et posteurs Ruul (US). */
export const SALON_PAIE_RUUL_ID = "C0CA5SH59N0";
export const SALON_PAIE_MELLOW_ID = SALON_PAIE_RUUL_ID;
export const SALON_UPWORK_ID = "C0CG13NM2HM";

export type PlateformePaie = "ruul" | "upwork" | "mellow";

/** Le nom du salon de la plateforme de paie d'un posteur. */
export function nomSalonPlateforme(p: PlateformePaie): string {
  return p === "mellow" ? SALON_MELLOW : p === "ruul" ? SALON_RUUL : SALON_UPWORK;
}

/** Les salons des posteurs, en toutes lettres (prompts, docs). */
export const SALONS_POSTEURS_TEXTE = `${SALON_POSTING_HELP}, ${SALON_MELLOW} (ex-${SALON_RUUL}) ou ${SALON_UPWORK}`;

/**
 * La plateforme d'un message posté dans un salon. Le salon de paie (Mellow et Ruul US, même id) ne la donne pas
 * seul : c'est le canal de paie du posteur qui tranche (mellow → Mellow ; sinon Ruul, comme avant). #posting-help : null.
 */
export function plateformeDuSalon(canal: string, canalPaie?: string | null): PlateformePaie | null {
  if (canal === SALON_UPWORK_ID) return "upwork";
  if (canal === SALON_PAIE_RUUL_ID || canal === SALON_PAIE_MELLOW_ID) return canalPaie === "mellow" ? "mellow" : "ruul";
  return null;
}
