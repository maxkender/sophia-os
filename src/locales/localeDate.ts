import i18next from "i18next";

/**
 * Locale des dates affichées : le jour avant le mois partout (demande d'Aram,
 * 22/10). En anglais, le format britannique (22/10/2026, « 22 Oct ») plutôt que
 * l'américain (10/22/2026, « Oct 22 ») ; le français l'est déjà.
 *
 * Seulement pour l'affichage : les clés de jour (« en-CA » → AAAA-MM-JJ) et les
 * nombres gardent leur locale. Sans argument, la langue de l'interface plutôt
 * que celle du téléphone.
 */
export function localeDate(langue: string | undefined = i18next.language): string {
  if (!langue) return "fr-FR";
  if (langue.startsWith("en")) return "en-GB";
  // 08/12 : langues des écrans posteur (Mellow) : le serbe en alphabet latin, le portugais du Brésil, le bokmål (17/12 : le chinois simplifié).
  return LOCALES_POSTEUR[langue] ?? langue;
}

const LOCALES_POSTEUR: Readonly<Record<string, string>> = { sr: "sr-Latn", pt: "pt-BR", no: "nb", zh: "zh-CN" };

/**
 * Aujourd'hui en toutes lettres (heure de Paris) : « mercredi 28 octobre ».
 * Pour les confirmations qui annoncent la date et le coût (prompt 15, point 1).
 */
export function aujourdhuiEnLettres(langue: string | undefined = i18next.language, maintenant = new Date()): string {
  return maintenant.toLocaleDateString(localeDate(langue), {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Europe/Paris",
  });
}
