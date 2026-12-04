/**
 * 03/12 (Max) : le bloc « Get paid » en haut du dashboard d'un posteur payé par MELLOW (tous sauf les US, qui restent
 * sur Ruul), dans sa langue — comme le bloc Ruul (ruul_setup.ts) : les textes anglais (la source) sont traduits pour
 * le posteur par traduction_email.ts (gardés en cache) ; action « setup_textes » de ruul-api avec plateforme "mellow".
 * Faits : help.mellow.io + API Mellow, lus le 03/12. Jamais un mot sur un bot ou une automatisation.
 *
 * Le pendant du dashboard (repli anglais / français) : src/locales/{en,fr}.ts, clés mellow.excuse et mellow.bloc.*.
 * Variables (gardées telles quelles par la traduction) : {email}, {ligne}.
 */
export const TEXTES_MELLOW_SETUP_EN = {
  excuse: "We're sorry: we had a serious problem with our payment contractor, so all payments are moving to Mellow. To keep getting paid (from this Monday), set up your Mellow account below (about 10 minutes). The weeks you've already done are kept and paid on Mellow, and performance bonuses (if you're eligible) go to those who move to Mellow and keep going with us.",
  titre: "To get paid every Monday, set up Mellow (once, about 10 minutes):",
  invitation: "Open the invitation email from Mellow (sent to {email}) and create your account with that same email. Don't change it.",
  invitationSansEmail: "Open the invitation email from Mellow and create your account with that same email. Don't change it.",
  pasDEmail: "No email? Check your spam folder. Still nothing? Tell us with the link below and we'll send it again.",
  profil: "Complete your profile (« Complete Sign Up » in Tasks). In most countries, your tax number is simply your national ID number.",
  fiscalPays: "Your tax number: {ligne}.",
  carte: "Add your Visa or Mastercard debit card (a card in your local currency works too, your bank converts; not Maestro, UnionPay, Payoneer or US cards).",
  paie: "You're paid every Monday through Mellow, and Mellow charges you no withdrawal fee.",
  limite: "Until your Mellow account is ready, your payments wait: the weeks you've already done are kept and paid on Mellow.",
  support: "For any problem with Mellow itself (account, verification, card, tax number, SMS code, withdrawal), contact Mellow support directly: the chat in the Mellow app or support@mellow.io.",
  probleme: "No invitation, email refused or « already exists »? Tell us",
  ouvrir: "Open Mellow",
  pret: "✅ You're all set. You're paid every Monday through Mellow.",
};
export type TextesMellowSetup = typeof TEXTES_MELLOW_SETUP_EN & { fiscal?: string };

/** Les noms à ne jamais traduire (marques, adresse). */
export const SECRETS_MELLOW = ["support@mellow.io", "my.mellow.io", "Mellow", "Ruul", "Visa", "Mastercard", "Maestro", "UnionPay", "Payoneer", "Complete Sign Up", "Tasks"];

/**
 * Où trouver son numéro fiscal, par pays (aide Mellow, 03/12). La même liste que le dashboard
 * (src/features/mellow/setup.ts, NUMEROS_FISCAUX) : le nom local du numéro reste tel quel, le reste est traduit.
 */
export const NUMEROS_FISCAUX: Record<string, string> = {
  HU: "Hungary: your adóazonosító jel (10 digits, on your tax card « adókártya »)",
  BR: "Brazil: your CPF",
  RS: "Serbia: optional (PIB), you can leave it empty",
  TR: "Turkey: your T.C. Kimlik No (11 digits, on your ID card) and your Vergi Kimlik Numarası (VKN, 10 digits, on ivd.gib.gov.tr). Add a card, not a bank account: Turkey is not in Mellow's bank account list, that's normal",
  PL: "Poland: your PESEL (11 digits)",
  RO: "Romania: your CNP (13 digits, on your ID card)",
  LV: "Latvia: your personas kods (11 digits)",
  LT: "Lithuania: your asmens kodas (11 digits, on your ID)",
  IT: "Italy: your codice fiscale (on your health card « tessera sanitaria »)",
  CZ: "Czech Republic: your rodné číslo (on your ID card)",
  SK: "Slovakia: your rodné číslo (on your ID card)",
  GR: "Greece: your AFM (9 digits)",
  FR: "France: your numéro fiscal (13 digits, on your tax notice or impots.gouv.fr)",
  FI: "Finland: your henkilötunnus",
  ME: "Montenegro: your JMBG (13 digits, on your ID card)",
  BA: "Bosnia and Herzegovina: your JMBG/JIB (13 digits, on your ID card)",
  DE: "Germany: your Steuerliche Identifikationsnummer (Steuer-ID, 11 digits)",
  HR: "Croatia: your OIB (11 digits, on your ID card)",
  ES: "Spain: your DNI or NIE",
  BG: "Bulgaria: your EGN (10 digits, on your ID card)",
  SE: "Sweden: your personnummer",
  AR: "Argentina: your CUIL (on your DNI)",
  GB: "United Kingdom: your National Insurance number",
  UK: "United Kingdom: your National Insurance number",
};

/** Les noms locaux des numéros (jamais traduits). */
export const NOMS_NUMEROS_FISCAUX = [
  "adóazonosító jel", "adókártya", "CPF", "PIB", "T.C. Kimlik No", "Vergi Kimlik Numarası", "VKN", "ivd.gib.gov.tr", "PESEL", "CNP", "personas kods", "asmens kodas",
  "codice fiscale", "tessera sanitaria", "rodné číslo", "AFM", "numéro fiscal", "impots.gouv.fr", "henkilötunnus", "JMBG/JIB",
  "JMBG", "Steuerliche Identifikationsnummer", "Steuer-ID", "OIB", "DNI", "NIE", "EGN", "personnummer", "CUIL",
  "National Insurance number",
];

export function ligneFiscale(pays: string | null | undefined): string | null {
  return pays ? (NUMEROS_FISCAUX[pays.trim().toUpperCase()] ?? null) : null;
}

/** Les champs à traduire pour un posteur : les textes du bloc, plus la ligne de son pays (« fiscal ») s'il y en a une. */
export function champsMellowSetup(pays: string | null | undefined): TextesMellowSetup {
  const fiscal = ligneFiscale(pays);
  return fiscal ? { ...TEXTES_MELLOW_SETUP_EN, fiscal } : { ...TEXTES_MELLOW_SETUP_EN };
}
