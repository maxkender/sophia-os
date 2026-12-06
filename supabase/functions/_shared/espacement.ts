/**
 * 05/12 (Max) : les posteurs qui publient deux posts à moins d'une heure d'écart sur un même compte. Au moins 1 h
 * entre deux posts (préparer le suivant en brouillon TikTok, le publier plus tard), sinon on ne peut pas les valider.
 * Partie sans réseau : le texte anglais (traduit une fois par langue, repère {prenom} gardé tel quel) et son
 * remplissage. Jamais « bot », « IA » ni « automatique ».
 */

export const REPERE_ESPACEMENT = "{prenom}";

export const ANNONCE_ESPACEMENT_EN = {
  objet: "Important: space your posts at least 1 hour apart",
  corps: "Hi {prenom},\n\n" +
    "**On each TikTok account, your posts must be published at least 1 hour apart.**\n\n" +
    "We noticed some of your posts were published only a few minutes apart. " +
    "Posts published less than 1 hour apart can't be validated.\n\n" +
    "Tip: prepare your next post in advance and save it as a draft in TikTok, then publish it at least 1 hour later.\n\n" +
    "— the Vik Studios team",
} as const;

/** La règle courte (tableau de bord, connaissances du support). */
export const REGLE_ESPACEMENT_EN =
  "On each TikTok account, publish your posts at least 1 hour apart (prepare the next one as a TikTok draft and publish it later). Posts less than 1 hour apart can't be validated.";

/** Une traduction utilisable a gardé son repère {prenom} (sinon : l'anglais). */
export function repereIntact(texte: string): boolean {
  return texte.includes(REPERE_ESPACEMENT);
}

/** Le texte rempli pour un posteur (premier mot du prénom ; « there » s'il manque). */
export function remplirEspacement(texte: string, prenom: string | null | undefined): string {
  const p = String(prenom ?? "").trim().split(/\s+/)[0] || "there";
  return texte.split(REPERE_ESPACEMENT).join(p);
}
