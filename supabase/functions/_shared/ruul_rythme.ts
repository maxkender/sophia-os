/**
 * 2/12 (Max) : l'annonce du rythme de paiement Ruul (minimum 50 € par paiement imposé par Ruul). Partie sans réseau :
 * le texte anglais (source, traduit une fois par langue avec ses repères {prenom} {semaines} {date} {montant} gardés
 * tels quels), le remplissage par posteur et la date dans sa langue. Jamais « bot », « IA » ni « automatique ».
 */

export const REPERES_RYTHME = ["{prenom}", "{semaines}", "{date}", "{montant}"] as const;

export const ANNONCE_RYTHME_EN = {
  objet: "Your payment schedule",
  corps: "Hi {prenom},\n\n" +
    "**A change to how you are paid.**\n\n" +
    "Our payment provider (Ruul) requires a minimum of 50 € per payment. Your weekly rate does not change, but from now on " +
    "you are paid every {semaines} weeks, once your validated weeks add up to the minimum.\n\n" +
    "**Your next payment: {date}, about ${montant}** (if all your weeks until then are validated).\n\n" +
    "Weeks that are not validated are not paid, as before. With a 2nd account, you are paid more often.\n\n" +
    "Your dashboard shows each week of the period and your next payment.",
} as const;

export interface ValeursRythme {
  prenom: string | null | undefined;
  semaines: number;
  date: string; // AAAA-MM-JJ
  montant: number;
  langue: string;
}

/** « Monday, January 11 » dans la langue du posteur (repli anglais). */
export function dateLisible(iso: string, langue: string): string {
  const d = new Date(`${iso}T12:00:00Z`);
  for (const l of [langue, "en"]) {
    try {
      return new Intl.DateTimeFormat(l, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(d);
    } catch {
      // langue inconnue d'Intl : on passe à l'anglais
    }
  }
  return iso;
}

/** Le texte (déjà traduit, repères intacts) rempli pour un posteur. Le gras « ** » reste pour le pop-up. */
export function remplirRythme(texte: string, v: ValeursRythme): string {
  const prenom = String(v.prenom ?? "").trim().split(/\s+/)[0] || "there";
  const montant = Number.isInteger(v.montant) ? String(v.montant) : v.montant.toFixed(2);
  return texte
    .split("{prenom}").join(prenom)
    .split("{semaines}").join(String(v.semaines))
    .split("{date}").join(dateLisible(v.date, v.langue))
    .split("{montant}").join(montant);
}

/** Un texte traduit est utilisable s'il a gardé ses quatre repères (sinon : l'anglais). */
export function reperesIntacts(texte: string): boolean {
  return REPERES_RYTHME.every((r) => texte.includes(r));
}

/** L'email n'a pas de gras : les « ** » du pop-up sont retirés. */
export function sansGras(texte: string): string {
  return texte.split("**").join("");
}

/**
 * Les 4 variables du modèle WhatsApp ruul_payment_schedule (anglais : prénom, semaines, date, montant). Le modèle
 * n'existe qu'en anglais : la date est donc en anglais aussi.
 */
export function variablesRythmeWhatsApp(v: Omit<ValeursRythme, "langue">): string[] {
  const t = remplirRythme("{prenom}|{semaines}|{date}|{montant}", { ...v, langue: "en" });
  return t.split("|");
}
