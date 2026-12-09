/**
 * 03/12 (Max) : le support face aux posteurs MELLOW (Mellow remplace Ruul, sauf aux États-Unis où Ruul reste).
 * Partie sans réseau ni base (testée) : le parcours Mellow tel que Mellow le montre (help.mellow.io + API, lus le 03/12),
 * le numéro fiscal par pays, la vérification d'identité seulement quand il le faut, les cartes acceptées, les problèmes
 * connus, et les excuses (une seule fois) pour le changement. Textes en anglais, traduits ensuite dans la langue du message.
 *
 *   Un posteur Mellow est payé chaque lundi via Mellow ; on ne lui parle jamais d'Upwork ni de Ruul (seule exception :
 *   la phrase d'excuses, ajoutée par le code une fois, qui dit qu'on est passés de Ruul à Mellow).
 *   Escalade : cas inconnu, ou on a déjà répondu 2 fois au même problème (comme Ruul).
 */

export type CasMellow =
  | "pourquoi" | "invitation" | "email_signe" | "email_existe" | "fiscal_existe" | "numero_fiscal" | "verification"
  | "carte" | "carte_refusee" | "sms" | "mot_de_passe" | "frais" | "deux_comptes" | "bug" | "pays_banque" | "utilisateur_introuvable";

/** L'avancée d'un posteur dans Mellow (mellow_posteurs). */
export interface SuiviMellow {
  email?: string | null;
  invite_at?: string | null;
  inscrit?: boolean | null;
  profil_complet?: boolean | null;
  verifie?: boolean | null;
  contrat_signe?: boolean | null;
  pret?: boolean | null;
  erreur?: string | null;
  /** Les blocages lus chez Mellow (mellow_posteurs.blocages), dont « forced_update » : un nouvel accord à accepter. */
  blocages?: unknown;
  /** 08/12 : une carte, ou un autre moyen de retrait, déjà ajouté chez Mellow (mellow_posteurs). */
  carte?: boolean | null;
  moyen_paiement?: boolean | null;
}

/** 08/12 : une tâche de paie Mellow (mellow_taches) : a_creer → creee → payee. */
export interface TacheMellow {
  semaine: string | null;
  montant: number | null;
  devise?: string | null;
  statut: string | null;
  payee_at?: string | null;
  source?: string | null;
}

/** 08/12 (Max) : il a déjà une carte (ou un moyen de retrait) chez Mellow : on ne lui dit plus jamais « ajoute ta carte ». */
export function aMoyenPaiement(s: SuiviMellow | null | undefined): boolean {
  return !!s && (s.carte === true || s.moyen_paiement === true);
}

export type EtapeMellow = "pas_invite" | "invitation" | "profil" | "verification" | "accord" | "carte" | "pret";

/**
 * 08/12 (soir) : Mellow bloque les tâches (donc la paie) tant que le posteur n'a pas accepté son NOUVEL accord
 * d'utilisation (blocage « forced_update », lien my.mellow.io/agreement-template). 31 posteurs de la semaine du 30/11
 * en étaient là ; le bot leur disait « ajoute ta carte » alors qu'elle y était.
 */
export function accordMellowAAccepter(blocages: unknown): boolean {
  if (!Array.isArray(blocages)) return false;
  return blocages.some((b) => {
    const d = (b as { data?: { code?: unknown; url?: unknown } } | null)?.data;
    return d?.code === "forced_update" || (typeof d?.url === "string" && d.url.includes("agreement-template"));
  });
}

export const LIEN_MELLOW = "https://my.mellow.io";
export const SUPPORT_MELLOW = "support@mellow.io";

export const TEXTES_MELLOW = {
  /** Les excuses, une seule fois par posteur (le code les ajoute devant la 1re réponse Mellow). */
  excuses: "We're sorry: we had a serious problem with our payment contractor, so all payments are moving to Mellow. To keep getting paid every Monday (starting this Monday), set up your Mellow account (about 10 minutes). The weeks you've already done are kept and paid on Mellow.",
  pourquoi: "We're sorry: we had a serious problem with our payment contractor, so all payments are moving to Mellow. To keep getting paid every Monday (starting this Monday), set up your Mellow account (about 10 minutes): open the Mellow invitation email (check your spam), create your account with the email already filled in, complete your profile (your tax number is your national ID number in most countries) and add a Visa or Mastercard debit card (a card in your local currency works too, your bank converts). The weeks you've already done are kept and paid on Mellow.",
  /** 05/12 (Max) : le seul bonus aujourd'hui est le parrainage ; jamais de bonus de performance ni sur les vues. 09/12 : 5 $ (10 $ avant le 9/12). */
  bonus: "For now, the only bonus is the referral bonus: $5 per friend you invite ($10 for friends invited before December 9), paid once their first week has been paid. There's no bonus on views.",
  /** Une nouvelle recrue (jamais passée par Ruul) : pas d'excuses. */
  pourquoi_nouveau: "You get paid every Monday through Mellow. Set up your Mellow account (about 10 minutes): open the Mellow invitation email (check your spam), create your account with the email already filled in, complete your profile (your tax number is your national ID number in most countries) and add a Visa or Mastercard debit card (a card in your local currency works too, your bank converts).",
  paie: "You're paid every Monday via Mellow for the week that just ended. The money lands on your Mellow balance and you withdraw it to your card (it usually arrives in minutes). Mellow charges you no fee for withdrawals.",
  paie_pas_pret: "Not payable yet: {etape} Once your Mellow account is set up, you're paid every Monday via Mellow, and the weeks you've already done are kept and paid on Mellow.",
  paie_en_verification: "We're checking your payment with Mellow, you'll get an answer within 24 h.",
  etape_pas_invite: "nothing to do yet: we're sending you an invitation from Mellow by email (within 24 hours), then the setup takes about 10 minutes.",
  etape_invitation: "open the invitation email from Mellow (about joining Vik Studios), click the link and create your account with the email address already filled in{email} (don't change it). No email? Check your spam folder first; still nothing, tell us and we'll send it again.",
  etape_profil: "in Mellow, open the Tasks tab and click \"Complete Sign Up\": date of birth, citizenship, your phone number (with the SMS code), your country of tax residence with your tax number{fiscal} (in most countries it's your national ID number), and your home address.",
  etape_verification: "in your country, Mellow needs an identity check: in Mellow, Profile → \"Get verified\" (photo of your ID with the 4 corners visible, a short video selfie, and a proof of address less than 6 months old; about 20 minutes, without a VPN).",
  etape_accord: "Mellow has updated its user agreement and holds payments until you accept it: log in on my.mellow.io (or open the Mellow app), accept the new agreement it shows you, and your pay goes through right after. Nothing else to do.",
  etape_carte: "in Mellow, open Finances and add your Visa or Mastercard debit card (a card in your local currency works too, your bank converts; not Maestro, UnionPay, Payoneer, Swedbank or a US-issued card).",
  pret: "Your Mellow account is ready: you're paid every Monday via Mellow.",
  /** 09/12 (Max, Sanja) : « ça bloque » et notre suivi connaît l'étape qui manque de son côté : l'étape exacte. */
  etape_manquante: "Your Mellow account isn't fully set up yet, and that's what's blocking you. Next step: {etape}",
  invitation: "The invitation comes from Mellow (sender: Mellow, about joining Vik Studios){email}. Check your spam folder. If it's not there either, tell us here and we'll send you a new invitation.",
  /** 04/12 (Max) : pas encore invité (mellow_posteurs.invite_at vide) : les invitations partent une fois par jour, vers 11 h (Paris). */
  invitation_en_route: "Your Mellow invitation is on its way: it arrives by email within 24 hours (invitations are sent once a day). Don't sign up on my.mellow.io on your own: wait for the email and use its link.",
  email_signe: "Mellow doesn't accept email addresses with a \"+\" or a \"-\" before the @, and it often refuses Outlook / Hotmail addresses. Reply here with another email address (Gmail for example) and we'll send you a new Mellow invitation.",
  email_existe: "\"Email already exists\" means you already have a Mellow account with this address: log in on my.mellow.io with it. Tell us here and we'll link it to Vik Studios on our side.",
  fiscal_existe: "This means you already have a Mellow account with another email address. Reply here with that email and we'll link it on our side.",
  numero_fiscal: "Mellow asks for your tax number from your country of tax residence (where you live). {fiscal}",
  numero_fiscal_inconnu: "In most countries it's simply your national ID number. If you have no tax number at all, contact Mellow support directly: the chat in the Mellow app or support@mellow.io.",
  verification_pas_besoin: "Most people don't need the identity check: you can withdraw up to €2,500 per year to a card without it. It's only needed in some countries, or to withdraw to a bank account (SEPA) or a crypto wallet. For any problem with Mellow itself (account, verification, card, tax number, SMS code, withdrawal), contact Mellow support directly: the chat in the Mellow app or support@mellow.io.",
  verification_besoin: "In your country, Mellow needs an identity check: in Mellow, Profile → \"Get verified\": a photo of your original ID (4 corners visible, no scan or screenshot), a short video selfie (turn your head), then a proof of address less than 6 months old (bank statement, utility bill). It takes about 20 minutes; don't use a VPN. For any problem with Mellow itself (account, verification, card, tax number, SMS code, withdrawal), contact Mellow support directly: the chat in the Mellow app or support@mellow.io.",
  carte: "Add a Visa or Mastercard debit card in Mellow, under Finances (a card in your local currency works too, your bank converts). Maestro, UnionPay, Payoneer, Swedbank cards and US-issued cards aren't accepted. For any problem with Mellow itself (account, verification, card, tax number, SMS code, withdrawal), contact Mellow support directly: the chat in the Mellow app or support@mellow.io.",
  carte_refusee: "If a withdrawal to your card is refused, the money comes back to your Mellow balance in 1 to 2 business days. Add another Visa or Mastercard debit card (any currency, not Maestro, UnionPay, Payoneer, Swedbank or US-issued) and withdraw again. For any problem with Mellow itself (account, verification, card, tax number, SMS code, withdrawal), contact Mellow support directly: the chat in the Mellow app or support@mellow.io.",
  sms: "The SMS code comes from Mellow. Wait 10 minutes and request it again; one phone number can only be used for one Mellow account. For any problem with Mellow itself (account, verification, card, tax number, SMS code, withdrawal), contact Mellow support directly: the chat in the Mellow app or support@mellow.io.",
  code_email: "The 6-digit code is sent by Mellow, not by Vik Studios: check your inbox and spam folder{email}, wait a few minutes, then ask Mellow for a new code. For any problem with Mellow itself (account, verification, card, tax number, SMS code, withdrawal), contact Mellow support directly: the chat in the Mellow app or support@mellow.io.",
  mot_de_passe: "Mellow needs a password of at least 8 characters with an uppercase letter, a number and a special character (like ! or ?). Use your first and last name exactly as on your ID. For any problem with Mellow itself (account, verification, card, tax number, SMS code, withdrawal), contact Mellow support directly: the chat in the Mellow app or support@mellow.io.",
  /** 04/12 (Max) : son pays n'est pas dans la liste des comptes bancaires de Mellow (Turquie…) : une carte, pas le support Mellow. */
  pays_banque: "That's normal: not every country is in Mellow's bank account list. You don't need a bank account: add a Visa or Mastercard debit card instead, in Mellow under Finances (a card in your local currency works too, your bank converts; not Maestro, UnionPay, Payoneer, Swedbank or a US-issued card). You're paid on your Mellow balance and withdraw to this card.",
  /** 04/12 (Max) : « User … was not found » en ouvrant Mellow : l'ancien bouton du dashboard (corrigé), le compte va bien. */
  utilisateur_introuvable: "Your Mellow account is fine: this message came from an old button on your dashboard, it's fixed now. Log in directly on my.mellow.io with your Mellow email and password.",
  frais: "Mellow charges you no fee for withdrawals: your pay arrives in full on your Mellow balance, and you withdraw it to your card.",
  deux_comptes: "You're paid for both TikTok accounts on your one Mellow account: no second Mellow account is needed.",
  capture: "For any problem with Mellow itself (account, verification, card, tax number, SMS code, withdrawal), contact Mellow support directly: the chat in the Mellow app or support@mellow.io. Show them a screenshot of the screen where you're stuck: they can fix it on their side.",
  support_mellow: "For any problem with Mellow itself (account, verification, card, tax number, SMS code, withdrawal), contact Mellow support directly: the chat in the Mellow app or support@mellow.io. Show them this screen: they can fix it on their side.",
  /** 03/12 (Max) : la ligne « support Mellow », la même partout (dashboard, Join, emails, support). */
  ligne_support: "For any problem with Mellow itself (account, verification, card, tax number, SMS code, withdrawal), contact Mellow support directly: the chat in the Mellow app or support@mellow.io.",
} as const;

/**
 * Le numéro fiscal que Mellow demande, par pays de résidence fiscale (code ISO). Lu sur help.mellow.io et
 * l'API Mellow (tax-document-types) le 03/12.
 */
export const NUMEROS_FISCAUX: Record<string, string> = {
  HU: "In Hungary it's your adóazonosító jel (10 digits, on your tax card \"adókártya\").",
  BR: "In Brazil it's your CPF.",
  RS: "In Serbia it's optional (PIB): you can leave it empty.",
  TR: "In Turkey Mellow asks for two numbers: your T.C. Kimlik No (11 digits, on your ID card) and your Vergi Kimlik Numarası (VKN, 10 digits, on ivd.gib.gov.tr). Add a Visa or Mastercard card, not a bank account: Turkey is not in Mellow's bank account list, that's normal.",
  PL: "In Poland it's your PESEL (11 digits).",
  RO: "In Romania it's your CNP (13 digits, on your ID card).",
  LV: "In Latvia it's your personas kods (11 digits).",
  LT: "In Lithuania it's your asmens kodas (11 digits, on your ID).",
  IT: "In Italy it's your codice fiscale (on your health card \"tessera sanitaria\").",
  CZ: "In the Czech Republic it's your rodné číslo (on your ID card).",
  SK: "In Slovakia it's your rodné číslo (on your ID card).",
  GR: "In Greece it's your AFM (9 digits).",
  FR: "In France it's your numéro fiscal (13 digits, on your tax notice or impots.gouv.fr).",
  FI: "In Finland it's your henkilötunnus.",
  ME: "In Montenegro it's your JMBG (13 digits, on your ID card).",
  BA: "In Bosnia and Herzegovina it's your JMBG/JIB (13 digits, on your ID card).",
  DE: "In Germany it's your Steuerliche Identifikationsnummer (11 digits).",
  HR: "In Croatia it's your OIB (11 digits, on your ID card).",
  ES: "In Spain it's your DNI or NIE.",
  BG: "In Bulgaria it's your EGN (10 digits, on your ID card).",
  SE: "In Sweden it's your personnummer.",
  AR: "In Argentina it's your CUIL (on your DNI).",
  GB: "In the United Kingdom it's your National Insurance number.",
};

/**
 * Les pays où Mellow demande la vérification d'identité même pour un retrait sur carte (liste de Mellow, pas complète :
 * Mellow le dit lui-même dans l'appli quand c'est le cas).
 */
export const PAYS_VERIFICATION = new Set(["BG", "BA", "KE", "VN", "BO", "DZ", "LB", "PA", "KW", "NA", "NP", "CM", "CI", "AO", "IQ", "VE", "YE"]);

export function verificationNecessaire(pays: string | null | undefined): boolean {
  return PAYS_VERIFICATION.has(String(pays ?? "").toUpperCase());
}

/** La phrase du numéro fiscal pour ce pays (ou la règle générale). */
export function texteNumeroFiscal(pays: string | null | undefined): string {
  return NUMEROS_FISCAUX[String(pays ?? "").toUpperCase()] ?? TEXTES_MELLOW.numero_fiscal_inconnu;
}

/** L'étape Mellow qui manque, dans l'ordre du parcours (la vérification seulement quand le pays l'exige). */
export function etapeMellow(s: SuiviMellow | null | undefined, pays: string | null = null): EtapeMellow {
  if (!s || !s.invite_at) return "pas_invite";
  if (s.pret) return "pret";
  if (!s.inscrit) return "invitation";
  // 09/12 (Sanja, Mia) : Mellow ne rend pas toujours le pays fiscal (tax-info vide) alors que le posteur a fini et que
  // Mellow lui dit « tout est bon » : son moyen de paiement déjà ajouté prouve qu'il a passé le profil. Mellow décide
  // au moment de payer (check-task-requirements) ; on ne lui redemande jamais « Complete Sign Up ».
  if (!s.profil_complet && !aMoyenPaiement(s)) return "profil";
  if (verificationNecessaire(pays) && !s.verifie) return "verification";
  if (accordMellowAAccepter(s.blocages)) return "accord";
  return "carte";
}

/**
 * La prochaine étape, en clair (anglais). 09/12 : `enPublic` (salon Slack, tout le monde lit) : ni son adresse email ni
 * le numéro fiscal de son pays.
 */
export function texteEtapeMellow(s: SuiviMellow | null | undefined, pays: string | null = null, o: { enPublic?: boolean } = {}): string {
  const e = etapeMellow(s, pays);
  const email = s?.email && !o.enPublic ? ` (${s.email})` : "";
  switch (e) {
    case "pas_invite":
      return TEXTES_MELLOW.etape_pas_invite;
    case "invitation":
      return TEXTES_MELLOW.etape_invitation.replace("{email}", email);
    case "profil": {
      const f = o.enPublic ? null : NUMEROS_FISCAUX[String(pays ?? "").toUpperCase()];
      return TEXTES_MELLOW.etape_profil.replace("{fiscal}", f ? ` (${f.replace(/\.$/, "")})` : "");
    }
    case "verification":
      return TEXTES_MELLOW.etape_verification;
    case "accord":
      return TEXTES_MELLOW.etape_accord;
    case "carte":
      return TEXTES_MELLOW.etape_carte;
    case "pret":
      return TEXTES_MELLOW.pret;
  }
}

/**
 * 08/12 (Max) : l'étape qui compte pour la réponse : la carte déjà là (moyen de paiement lu chez Mellow), il ne lui
 * manque rien de notre côté, c'est la paie. L'accord à accepter (forced_update) passe toujours avant, même prêt :
 * Mellow retient la paie tant qu'il n'est pas accepté ; le profil ou la vérification aussi.
 */
function etapeReponse(s: SuiviMellow | null | undefined, pays: string | null): EtapeMellow {
  const e = etapeMellow(s, pays);
  if (e === "pret" && accordMellowAAccepter(s?.blocages)) return "accord";
  return e === "carte" && aMoyenPaiement(s) ? "pret" : e;
}

/**
 * 09/12 (Max, Sanja) : l'étape qui manque de SON côté d'après notre suivi (mellow_posteurs). null quand on ne sait pas
 * (aucun suivi) ou qu'il a tout fait (prêt, ou sa carte déjà là) : là seulement, le support Mellow a un sens.
 */
export function etapeManquanteMellow(s: SuiviMellow | null | undefined, pays: string | null = null): EtapeMellow | null {
  if (!s) return null;
  const e = etapeReponse(s, pays);
  return e === "pret" ? null : e;
}

/**
 * 09/12 : la réponse à « ça bloque » quand on connaît l'étape qui manque : cette étape, jamais « contact Mellow support ».
 * En public (salon Slack) : sans son adresse email ni son numéro fiscal. null : étape inconnue ou tout est fait.
 */
export function texteEtapeManquanteMellow(s: SuiviMellow | null | undefined, pays: string | null = null, enPublic = false): string | null {
  const e = etapeManquanteMellow(s, pays);
  if (!e) return null;
  if (e === "pas_invite") return TEXTES_MELLOW.invitation_en_route;
  const etape = e === "accord" ? TEXTES_MELLOW.etape_accord : texteEtapeMellow(s, pays, { enPublic });
  return TEXTES_MELLOW.etape_manquante.replace("{etape}", etape);
}

const jourEn = (iso: string, jour = false) =>
  new Date(iso.length <= 10 ? `${iso}T12:00:00Z` : iso).toLocaleDateString("en-US", {
    ...(jour ? { weekday: "long" as const } : {}), month: "long", day: "numeric", timeZone: "Europe/Paris",
  });

/**
 * 08/12 (Max) : le vrai statut de sa dernière semaine chez Mellow (mellow_taches) : « paid on … », « created, on its
 * way », « being prepared ». Les bonus à part ne décident pas du statut de la semaine. null : aucune tâche connue.
 */
export function texteTachesMellow(taches: TacheMellow[] | null | undefined): string | null {
  const toutes = (taches ?? []).filter((t) => t.semaine && t.statut);
  const semaine = toutes.map((t) => t.semaine!).sort().at(-1);
  if (!semaine) return null;
  const lot0 = toutes.filter((t) => t.semaine === semaine);
  const lot = lot0.some((t) => t.source !== "bonus") ? lot0.filter((t) => t.source !== "bonus") : lot0;
  const total = Math.round(lot.reduce((x, t) => x + Number(t.montant ?? 0), 0) * 100) / 100;
  const montant = total > 0 ? ` (${lot[0]?.devise === "EUR" ? `€${total}` : `$${total}`})` : "";
  const de = `Your pay for the week of ${jourEn(semaine)}${montant}`;
  const payee = (t: TacheMellow) => t.statut === "payee" || !!t.payee_at;
  if (lot.every(payee)) {
    const le = lot.map((t) => t.payee_at ?? "").sort().at(-1);
    return `${de} was paid${le ? ` on ${jourEn(le, true)}` : ""} to your Mellow balance.`;
  }
  if (lot.every((t) => payee(t) || t.statut === "creee")) return `${de} has been created in Mellow and is on its way to your Mellow balance.`;
  return `${de} is being prepared and will be sent to your Mellow balance.`;
}

/** « Quand suis-je payé ? » pour un posteur Mellow, d'après son avancée dans Mellow (et ses tâches de paie, 08/12). */
export function textePaieMellow(s: SuiviMellow | null | undefined, pays: string | null = null, taches: TacheMellow[] = []): string {
  // 08/12 (Max) : prêt, ou sa carte déjà là : la paie (et le statut réel de sa dernière semaine), jamais « ajoute ta carte ».
  const e = etapeReponse(s, pays);
  if (e === "pret") {
    const statut = texteTachesMellow(taches);
    return statut ? `${statut} ${TEXTES_MELLOW.paie}` : TEXTES_MELLOW.paie;
  }
  const etape = e === "accord" ? TEXTES_MELLOW.etape_accord : texteEtapeMellow(s, pays);
  return TEXTES_MELLOW.paie_pas_pret.replace("{etape}", `${etape.charAt(0).toUpperCase()}${etape.slice(1)}`);
}

/** Le cas d'après la catégorie du modèle (il comprend toutes les langues). */
const CATEGORIES: Record<string, CasMellow> = {
  mellow_pourquoi: "pourquoi", mellow_invitation: "invitation", mellow_email: "email_signe", mellow_email_existe: "email_existe",
  mellow_fiscal_existe: "fiscal_existe", mellow_numero_fiscal: "numero_fiscal", mellow_verification: "verification",
  mellow_carte: "carte", mellow_carte_refusee: "carte_refusee", mellow_sms: "sms", mellow_mot_de_passe: "mot_de_passe",
  mellow_frais: "frais", mellow_deux_comptes: "deux_comptes", mellow_bug: "bug",
  mellow_pays_banque: "pays_banque", mellow_utilisateur_introuvable: "utilisateur_introuvable",
};
export const CATEGORIES_MELLOW = Object.keys(CATEGORIES);

const n = (t: string) => t.replace(/[’‘`]/g, "'");

const POURQUOI = /why[^.?!]{0,40}(mellow|change|switch|move|new\s+(platform|app|provider))|(what|who)\s+is\s+mellow|(no\s+longer|not\s+anymore|stop(ped)?)\s[^.?!]{0,20}ruul|ruul[^.?!]{0,40}(mellow|anymore|no\s+longer|stopp?ed|changed?)|mellow[^.?!]{0,40}(instead\s+of|replace|ruul)|is\s+mellow\s+(safe|legit|real|a\s+scam)|pourquoi\s+mellow|por\s*qu[eé]\s+mellow|perch[eé]\s+mellow|warum\s+mellow|neden\s+mellow/i;
const EMAIL_SIGNE = /(\+|plus\s+sign|dash|hyphen|-)[^.?!]{0,30}(e-?mail|address)|(e-?mail|address)[^.?!]{0,40}(not\s+(valid|accepted)|invalid|refused|rejected)|(refus|reject|invalid|not\s+accept|doesn'?t\s+accept|won'?t\s+accept|can'?t\s+use)[^.?!]{0,40}\b(outlook|hotmail)\b|\b(outlook|hotmail)\b[^.?!]{0,40}(not\s+(valid|accepted|work)|invalid|refuse|reject|doesn'?t|won'?t|can'?t)/i;
const EMAIL_EXISTE = /(e-?mail|account)[^.?!]{0,20}already\s+(exists?|registered|in\s+use|taken|used)|already\s+(have|got|had)\s+(a\s+|an\s+)?(mellow\s+)?account/i;
const FISCAL_EXISTE = /(tax|tin)[^.?!]{0,30}(number|id|code)?[^.?!]{0,30}already\s+(exists?|used|in\s+use|registered|taken)|already\s+an?\s+account\s+(using|with)\s+(this|my)\s+tax/i;
const NUMERO_FISCAL = /\b(tax|tin|fiscal|fiscale|steuer|adó|pesel|cnp|cpf|oib|jmbg|afm|nie|dni|cuil|kimlik|rodné)\b[^.?!]{0,40}(number|id|code|numéro|número|numero|nummer|szám|no\b|identification|\?)|(where|how|what)[^.?!]{0,40}\b(tax|tin)\b|codice\s+fiscale|numéro\s+fiscal|número\s+fiscal|steuer-?id|adóazonosító|vergi\s+(numarası|no)/i;
const VERIFICATION = /(verif(y|ication|ied)|get\s+verified|kyc|identity|\bid\b\s+(check|verification)|passport|selfie|proof\s+of\s+address)/i;
const CARTE_REFUSEE = /(card|withdraw(al)?)[^.?!]{0,40}(refused|declined|rejected|failed|not\s+(accepted|working|go\s+through)|didn'?t\s+(work|go|arrive))|(refused|declined|rejected)[^.?!]{0,20}(card|withdraw)/i;
const CARTE = /\b(card|cards|visa|mastercard|maestro|unionpay|payoneer|revolut|debit|iban|bank\s+account|withdraw(al)?)\b|carte\s+bancaire|tarjeta|carta\s+(di\s+credito|prepagata)|karte|kart(ı|im)|kártya|karta/i;
/** 08/12 (Max) : « card already added », « I added my card, done » : la carte est là, sa question est la paie. */
const CARTE_FAITE = /\b(added|already|done|linked|connected|finished|completed)\b|\bset\s+up\b/i;
// 08/12 (Max) : « Too many verification attempts » (le code SMS de Mellow) partait en « vérification d'identité ».
const SMS = /\b(sms|text\s+message|phone\s+(code|number))\b[^.?!]{0,40}(not|never|didn'?t|doesn'?t|no|isn'?t|arriv|receiv|come|work)|(no|never|(didn'?t|don'?t|do\s+not|can'?t)\s+(get|receive))\s[^.?!]{0,20}\bsms\b|too\s+many\s+(\w+\s+){0,2}(attempts|tries|requests)|\b(sms|phone)\s+(verification\s+)?code\b/i;
const MOT_DE_PASSE = /password[^.?!]{0,40}(not\s+(accepted|valid|working)|invalid|requirements?|rules?|weak|refused|error)|(which|what)\s+password/i;
const FRAIS = /(fees?|commission|charges?|costs?|deduct|kezelési|költség|komisyon|comisi[oó]n|commissione|gebühr|prowizj|taxa|frais)/i;
const DEUX_COMPTES = /(second|2nd|another|two|2|both|separate|new|other)\s+(different\s+|separate\s+|new\s+)?(mellow\s+)?(accounts?|profiles?|sign[\s-]?ups?|e-?mails?)\b[^.?!]{0,40}(mellow|tiktok|paid|pay)|(paid|payments?|pay)\s+for\s+(both|two|2|my\s+(second|2nd|other))\s+accounts?/i;
const BUG = /(can'?t|cannot|unable\s+to|won'?t\s+let\s+me)\s+(submit|send|upload|continue|proceed|click|save|finish|complete|move\s+on|go\s+further|sign\s?up|register|log\s?in)|(stuck|blocked|frozen|keeps\s+loading|blank\s+(page|screen)|error|bug|crash|glitch)|(bloqué|erreur)|(atascad|bloquead)|(bloccat|errore)|(hängt|fehler)|(takıldı|hata)/i;
const INVITATION = /(invit(e|ation)|e-?mail|link)[^.?!]{0,40}(not|never|didn'?t|haven'?t|no)\s*(receiv|got|get|arriv|come|found|see)|(no|(never|didn'?t|haven'?t)\s+(got|get|received?)\s+(the|an?|any)?)\s*(mellow\s+)?(invit(e|ation)|e-?mail|link)\b|where\s+(is|do\s+i\s+find)\s+(the\s+)?(mellow\s+)?(invit(e|ation)|link)|how\s+(do\s+i|to)\s+(sign\s?up|register|join|create)[^.?!]{0,30}mellow/i;
/** 04/12 : son pays manque dans la liste des comptes bancaires de Mellow (« Turkey is not in the list »). */
const PAYS_BANQUE = /(country|turkey|türkiye|t[uü]rkiye|my\s+bank)[^.?!]{0,50}(not\s+(in|on|listed|available|there|supported)|isn'?t\s+(in|on|listed|available|there|supported)|missing|doesn'?t\s+(appear|exist|show))|(bank\s+account|bank)[^.?!]{0,40}(list|countr)[^.?!]{0,40}(not|isn'?t|missing|no\s)|(no|can'?t\s+(find|select|choose))\s+(my\s+)?(country|turkey)[^.?!]{0,40}(bank|list)/i;
/** 04/12 : « User … was not found » en cliquant « Open Mellow » (l'ancien lien du dashboard). */
const UTILISATEUR_INTROUVABLE = /user\b[^.?!]{0,80}\b(was\s+)?not\s+found|utilisateur[^.?!]{0,60}introuvable/i;
const PARLE_MELLOW = /mellow|tax|tin|fiscal|kyc|verif|identity|selfie|passport|card|visa|mastercard|withdraw|sign\s?up|register|account|invit|sms|password/i;

/**
 * Le cas connu, d'après le message (règles, plusieurs langues) puis la catégorie du modèle. Le message doit parler de
 * Mellow ou de son installation (sinon une question générale sur TikTok tomberait ici).
 */
export function detecterCasMellow(message: string, o: { categorie?: string | null } = {}): CasMellow | null {
  const t = n(message);
  const mellow = /mellow/i.test(t);
  if (POURQUOI.test(t)) return "pourquoi";
  if (UTILISATEUR_INTROUVABLE.test(t)) return "utilisateur_introuvable";
  if (PAYS_BANQUE.test(t) && (mellow || /bank/i.test(t))) return "pays_banque";
  if (FISCAL_EXISTE.test(t)) return "fiscal_existe";
  if (EMAIL_EXISTE.test(t) && (mellow || /exist/i.test(t))) return "email_existe";
  if (EMAIL_SIGNE.test(t) && PARLE_MELLOW.test(t) && /[+-]|plus|dash|hyphen|invalid|not\s+(valid|accepted)|outlook|hotmail/i.test(t)) return "email_signe";
  if (NUMERO_FISCAL.test(t)) return "numero_fiscal";
  if (CARTE_REFUSEE.test(t)) return "carte_refusee";
  if (SMS.test(t)) return "sms";
  if (MOT_DE_PASSE.test(t)) return "mot_de_passe";
  if (DEUX_COMPTES.test(t)) return "deux_comptes";
  if (FRAIS.test(t) && mellow) return "frais";
  if (INVITATION.test(t) && (mellow || /invit/i.test(t))) return "invitation";
  if (VERIFICATION.test(t) && (mellow || /verif|kyc|selfie|passport|proof\s+of\s+address/i.test(t))) return "verification";
  if (CARTE.test(t) && !CARTE_FAITE.test(t) && (mellow || /visa|mastercard|maestro|unionpay|payoneer|card/i.test(t))) return "carte";
  if (BUG.test(t) && mellow) return "bug";
  return o.categorie ? CATEGORIES[o.categorie] ?? null : null;
}

/** 08/12 (Max) : il dit avoir déjà ajouté sa carte : ce n'est plus une question de carte (on lui répond sur sa paie). */
export function carteDejaAjoutee(message: string): boolean {
  const t = n(message);
  return CARTE.test(t) && CARTE_FAITE.test(t) && !CARTE_REFUSEE.test(t);
}

/** Une adresse email dans le message. */
export function emailDansMessage(message: string): string | null {
  const m = message.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
  return m ? m[0].toLowerCase() : null;
}

/**
 * Mellow refuse les adresses avec « + » ou « - » avant le @, et les adresses Outlook / Hotmail / Live / MSN (04/12 :
 * le premier mot du domaine, toute extension : outlook.fr, hotmail.co.uk… ; jamais olive.com).
 */
export function emailRefuseParMellow(email: string | null | undefined): boolean {
  const e = String(email ?? "").trim().toLowerCase();
  const at = e.lastIndexOf("@");
  const local = at >= 0 ? e.slice(0, at) : e;
  if (/[+-]/.test(local)) return true;
  const domaine = at >= 0 ? e.slice(at + 1) : "";
  const premier = domaine.includes(".") ? domaine.split(".")[0] : "";
  return ["outlook", "hotmail", "live", "msn"].includes(premier);
}

export interface ReponseMellow {
  texte: string;
  /** La nouvelle adresse donnée par le posteur (à inviter de nouveau par l'équipe : jamais faite par le code ici). */
  nouvelle_adresse: string | null;
  /** Le problème est chez Mellow : le posteur contacte le support Mellow. */
  support_mellow: boolean;
  /**
   * 05/12 : la réponse ne regarde que lui (son adresse email, son compte) : dans un salon Slack, elle part en message
   * privé. Une question générale (inscription, carte, Turquie / IBAN, numéro fiscal, sécurité, bonus…) : dans le fil.
   */
  personnel: boolean;
}

/** 05/12 : les cas Mellow qui ne regardent que lui (son adresse email, son compte) : message privé dans un salon Slack. */
export const CAS_MELLOW_PERSONNELS: ReadonlySet<CasMellow> = new Set(["email_signe", "email_existe", "fiscal_existe", "utilisateur_introuvable"]);

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
/** Une adresse email personnelle dans le texte (celle du support Mellow n'en est pas une). */
function contientEmailPerso(texte: string): boolean {
  return (texte.match(EMAIL) ?? []).some((e) => e.toLowerCase() !== SUPPORT_MELLOW);
}

/** La réponse à un cas connu (avant escalade). `demandesAvant` : réponses déjà faites au même problème. */
export function reponseCasMellow(
  cas: CasMellow,
  o: { message: string; suivi: SuiviMellow | null; pays: string | null; demandesAvant: number; nouveau?: boolean; enPublic?: boolean; taches?: TacheMellow[] },
): ReponseMellow {
  const brute = reponseBruteMellow(cas, o);
  const personnel = brute.personnel || CAS_MELLOW_PERSONNELS.has(cas) || !!brute.nouvelle_adresse || contientEmailPerso(brute.texte);
  return { ...brute, personnel };
}

function reponseBruteMellow(
  cas: CasMellow,
  o: { message: string; suivi: SuiviMellow | null; pays: string | null; demandesAvant: number; nouveau?: boolean; enPublic?: boolean; taches?: TacheMellow[] },
): ReponseMellow {
  const r = (texte: string, extra: Partial<ReponseMellow> = {}): ReponseMellow => ({ texte, nouvelle_adresse: null, support_mellow: false, personnel: false, ...extra });
  // 05/12 : dans un salon Slack (tout le monde lit), jamais son adresse ni son étape à lui dans une réponse générale.
  const email = o.suivi?.email && !o.enPublic ? ` to ${o.suivi.email}` : "";
  switch (cas) {
    case "pourquoi": {
      const texte = o.nouveau ? TEXTES_MELLOW.pourquoi_nouveau : TEXTES_MELLOW.pourquoi;
      return r(o.enPublic ? texte : `${texte} Your next step: ${texteEtapeMellow(o.suivi, o.pays)}`);
    }
    case "invitation":
      // Son adresse est refusée par Mellow : ça ne regarde que lui.
      if (emailRefuseParMellow(o.suivi?.email)) return r(TEXTES_MELLOW.email_signe, { personnel: true });
      // 04/12 : pas encore invité : l'invitation part (une fois par jour) ; jamais « regarde tes spams » avant l'envoi.
      if (!o.suivi?.invite_at) return r(TEXTES_MELLOW.invitation_en_route);
      return r(TEXTES_MELLOW.invitation.replace("{email}", email ? `, sent${email}` : ""));
    case "email_signe":
    case "fiscal_existe": {
      const autre = emailDansMessage(o.message);
      if (autre && !emailRefuseParMellow(autre)) {
        return r(`Thanks, we've noted ${autre}: the team will link your Mellow account with this address and tell you here.`, { nouvelle_adresse: autre });
      }
      return r(cas === "email_signe" ? TEXTES_MELLOW.email_signe : TEXTES_MELLOW.fiscal_existe);
    }
    case "email_existe":
      return r(TEXTES_MELLOW.email_existe);
    case "numero_fiscal":
      return r(TEXTES_MELLOW.numero_fiscal.replace("{fiscal}", texteNumeroFiscal(o.pays)));
    case "verification":
    case "carte": {
      // 08/12 (Max) : prêt, ou sa carte déjà là : on lui répond sur sa paie (en privé), jamais « ajoute une carte » ;
      // un accord Mellow à accepter passe avant (forced_update). Dans un salon Slack, la réponse générale reste.
      const etape = o.enPublic ? null : etapeReponse(o.suivi, o.pays);
      if (etape === "pret") return r(textePaieMellow(o.suivi, o.pays, o.taches ?? []), { personnel: true });
      if (etape === "accord") return r(TEXTES_MELLOW.etape_accord, { personnel: true });
      if (cas === "verification") return r(verificationNecessaire(o.pays) ? TEXTES_MELLOW.verification_besoin : TEXTES_MELLOW.verification_pas_besoin);
      return r(TEXTES_MELLOW.carte);
    }
    case "carte_refusee":
      return r(TEXTES_MELLOW.carte_refusee);
    case "sms":
      return o.demandesAvant >= 1 ? r(TEXTES_MELLOW.support_mellow, { support_mellow: true }) : r(TEXTES_MELLOW.sms);
    case "mot_de_passe":
      return r(TEXTES_MELLOW.mot_de_passe);
    case "frais":
      return r(TEXTES_MELLOW.frais);
    case "deux_comptes":
      return r(TEXTES_MELLOW.deux_comptes);
    case "pays_banque":
      return r(TEXTES_MELLOW.pays_banque);
    case "utilisateur_introuvable":
      return r(TEXTES_MELLOW.utilisateur_introuvable);
    case "bug": {
      // 09/12 (Max, Sanja) : notre suivi connaît l'étape qui manque de son côté : on la lui donne, sur Help comme dans un
      // salon Slack (sans son adresse ni son numéro fiscal), au lieu de « contact Mellow support » ou d'une capture.
      const etape = texteEtapeManquanteMellow(o.suivi, o.pays, !!o.enPublic);
      if (etape) return r(etape);
      // Tout est fait de son côté (prêt, ou inscrit avec un moyen de paiement), ou il dit que le support Mellow lui a déjà
      // répondu : jamais renvoyé en boucle chez Mellow (« contact Mellow support » partait 4 fois dans le même fil) : sa
      // paie, en privé (dans un salon Slack, seulement s'il a déjà vu le support Mellow : message privé).
      const fait = !!o.suivi && (mellowEnOrdre(o.suivi) || etapeReponse(o.suivi, o.pays) === "pret");
      const dejaVu = supportMellowDejaVu(o.message);
      if (o.enPublic ? fait && dejaVu : fait || dejaVu) {
        return r(textePaieMellow(o.suivi, o.pays, o.taches ?? []), { personnel: true });
      }
      // Étape inconnue, ou tout est fait de son côté et Mellow refuse encore : là seulement, le support Mellow.
      return o.demandesAvant >= 1 ? r(TEXTES_MELLOW.support_mellow, { support_mellow: true }) : r(TEXTES_MELLOW.capture);
    }
  }
}

/** 09/12 : inscrit chez Mellow avec un moyen de paiement : rien à faire chez Mellow (sauf un accord à accepter). */
export function mellowEnOrdre(s: SuiviMellow | null | undefined): boolean {
  return !!s && s.inscrit === true && aMoyenPaiement(s);
}

const SUPPORT_MELLOW_DEJA = /(mellow|support)[^.?!]{0,60}(say|said|says|told|tell|answer|replied|respond)[^.?!]{0,40}(all\s*right|alright|fine|ok(ay)?|good|complete|nothing|ask\s+you|contact\s+you)|(task|tasks)[^.?!]{0,20}(is|are)?\s*(empty|nothing)|nothing\s+to\s+(finish|complete|do)|(i|i'?ve)\s+(already\s+)?(wrote|written|write|contacted|sent)[^.?!]{0,30}(mellow|support)/i;

/** 09/12 : il a déjà vu le support Mellow (« Mellow says it's all right », « they tell me to ask you », « tasks is empty »). */
export function supportMellowDejaVu(message: string): boolean {
  return SUPPORT_MELLOW_DEJA.test(n(message));
}

/** Le code à 6 chiffres (email ou SMS) vient de Mellow. */
export function texteCodeMellow(email: string | null): string {
  return TEXTES_MELLOW.code_email.replace("{email}", email ? ` (the code goes to ${email})` : "");
}

/** Le bot a déjà répondu 2 fois au même problème : escalade (la 3e fois). */
export function escaladerMellow(demandesAvant: number): boolean {
  return demandesAvant >= 2;
}

/**
 * 08/12 (Max) : jamais d'excuses pour le changement à un posteur déjà prêt chez Mellow ou déjà payé par Mellow (elles
 * partaient encore à des posteurs payés le 08/12).
 */
export function excusesInutiles(s: SuiviMellow | null | undefined, taches: TacheMellow[] | null | undefined = []): boolean {
  return !!s?.pret || (taches ?? []).some((t) => t.statut === "payee" || !!t.payee_at);
}

/** Les excuses devant la réponse, une seule fois par posteur (et jamais deux fois dans le même texte). */
export function avecExcuses(texte: string, dejaExcuse: boolean): string {
  if (dejaExcuse || /payment contractor|from Ruul to Mellow/i.test(texte)) return texte;
  return `${TEXTES_MELLOW.excuses} ${texte}`.trim();
}

/** La clé de support_ruul_tentatives qui note les excuses déjà faites (une fois par posteur). */
export const CLE_EXCUSES_MELLOW = "mellow_excuses";

/**
 * Le parcours Mellow complet, pour le prompt du support (en français pour le modèle, les textes à dire en anglais).
 * Source : help.mellow.io + API Mellow, lus le 03/12.
 */
export const GUIDE_MELLOW = `PARCOURS MELLOW (posteur payé par Mellow ; source : Mellow, 03/12)
- Pourquoi : nous avons eu un grave problème avec notre prestataire de paiement, donc tous les paiements passent sur Mellow. Le code ajoute lui-même, une seule fois, les excuses ; toi, ne parle jamais de Ruul ni d'Upwork. Pour continuer d'être payé (dès ce lundi), il crée son compte Mellow (environ 10 minutes). Les semaines déjà faites sont gardées et payées sur Mellow. Bonus (05/12, Max) : ne promets JAMAIS de bonus de performance ni de bonus sur les vues. S'il demande un bonus, dis : « ${TEXTES_MELLOW.bonus} » Ne parle jamais de bot, d'IA ni d'automatisation.
- Paie : chaque lundi via Mellow, pour la semaine qui vient de finir. L'argent arrive sur son solde Mellow, il le retire sur sa carte (en quelques minutes en général). Mellow ne lui prend aucun frais de retrait.
- Étapes (environ 10 minutes) :
  0. Pas encore invité (fiche Mellow sans date d'invitation) : l'invitation arrive par email dans les 24 heures (envoyée une fois par jour) ; ne lui dis pas de regarder ses spams. Ne pas s'inscrire seul sur my.mellow.io : utiliser le lien de l'email d'invitation.
  1. Ouvrir l'email d'invitation de Mellow (expéditeur Mellow, « rejoindre Vik Studios »), cliquer le lien. L'email est déjà rempli : NE PAS le changer (sinon le compte n'est pas relié à nous). Pas d'email : regarder les spams ; toujours rien : qu'il nous le dise, on renvoie l'invitation.
  2. Créer le compte : prénom et nom comme sur la pièce d'identité, mot de passe de 8 caractères au moins avec une majuscule, un chiffre et un caractère spécial (! ou ?). Confirmer le code à 6 chiffres reçu par email.
  3. Compléter le profil (onglet Tasks, « Complete Sign Up ») : date de naissance, nationalité (pays du passeport ou de la carte d'identité), téléphone + code SMS (un numéro = un compte Mellow), pays de résidence fiscale (où il vit) et numéro fiscal (le plus souvent son numéro d'identité national), adresse.
  4. Ajouter sa carte (Finances) : Visa ou Mastercard de débit (une carte en monnaie locale marche aussi, la banque convertit). Refusées : Maestro, UnionPay, Payoneer, Swedbank, cartes émises aux États-Unis. Son pays n'est pas dans la liste des comptes bancaires de Mellow (Turquie…) : normal, une carte suffit (pas le support Mellow).
  5. C'est tout : payé chaque lundi.
- Vérification d'identité : PAS nécessaire pour la plupart (retrait jusqu'à 2 500 € par an sur carte sans elle). Nécessaire seulement : s'il vit dans un pays de la liste Mellow (Bulgarie, Bosnie-Herzégovine, Kenya, Vietnam, Bolivie, Algérie, Liban, Panama, Koweït, Namibie, Népal, Cameroun, Côte d'Ivoire, Angola, Irak, Venezuela, Yémen…), ou pour retirer sur un compte bancaire (SEPA) ou un portefeuille crypto. Comment : Profile → « Get verified » : photo de la pièce originale (4 coins visibles, pas de scan ni capture), selfie vidéo (tourner la tête), justificatif de domicile de moins de 6 mois. Environ 20 minutes. Pas de VPN. Ne lui demande jamais de se vérifier s'il n'en a pas besoin.
- Numéro fiscal par pays : Hongrie adóazonosító jel (10 chiffres, carte « adókártya ») ; Brésil CPF ; Serbie facultatif (PIB, peut rester vide) ; Turquie T.C. Kimlik No (11 chiffres) ET VKN (10 chiffres, ivd.gib.gov.tr), et une carte (pas de compte bancaire : la Turquie n'est pas dans la liste, normal) ; Pologne PESEL (11) ; Roumanie CNP (13, carte d'identité) ; Lettonie personas kods (11) ; Lituanie asmens kodas (11) ; Italie codice fiscale (tessera sanitaria) ; Tchéquie et Slovaquie rodné číslo (carte d'identité) ; Grèce AFM (9) ; France numéro fiscal (13, avis d'impôt ou impots.gouv.fr) ; Finlande henkilötunnus ; Monténégro JMBG (13) ; Bosnie JMBG/JIB (13) ; Allemagne Steuerliche Identifikationsnummer (11) ; Croatie OIB (11) ; Espagne DNI ou NIE ; Bulgarie EGN (10) ; Suède personnummer ; Argentine CUIL (sur le DNI) ; Royaume-Uni National Insurance number. Aucun numéro fiscal : support Mellow (chat dans l'appli ou support@mellow.io).
- Support Mellow : pour tout problème avec Mellow lui-même (compte, vérification, carte, numéro fiscal, SMS, retrait), il contacte DIRECTEMENT le support Mellow : le chat dans l'appli Mellow ou support@mellow.io. Dis-le à chaque réponse sur ces sujets.
- Ce que NOUS réglons (seulement ça, « dis-le-nous ») : email refusé par Mellow (« + » ou « - » avant le @ ; Mellow refuse souvent les adresses Outlook / Hotmail / Live / MSN) ou mauvaise adresse → qu'il nous donne une autre adresse, on l'invite de nouveau ; « Email already exists » → il a déjà un compte Mellow : il se connecte et nous le dit, on le relie ; « There's already an account using this tax number » → il a un compte Mellow avec un autre email : qu'il nous dise lequel ; aucune invitation reçue après avoir regardé les spams → on la renvoie.
- Conseils avant le support Mellow : carte refusée au retrait → l'argent revient sur son solde Mellow en 1 à 2 jours ouvrés ; ajouter une autre Visa/Mastercard. Code SMS qui n'arrive pas → attendre 10 minutes et redemander. Sinon : support Mellow.
- « User … was not found » en ouvrant Mellow : son compte va bien, le message venait d'un ancien bouton du dashboard (corrigé) ; qu'il se connecte directement sur my.mellow.io.
- États-Unis : les posteurs US restent sur leur plateforme actuelle ; ils ne sont pas concernés par Mellow.`;
