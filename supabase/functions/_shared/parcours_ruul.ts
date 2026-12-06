/**
 * 0688 — PARCOURS POSTEUR RUUL, version définitive (Max, 12/11).
 * Un seul moteur décide, pour chaque posteur Ruul, de l'email à envoyer maintenant (ou de rien) :
 *   bienvenue · « you start tomorrow » (dimanche 20 h) · report au lundi suivant (pas prêt dimanche
 *   minuit) · désactivation après 14 jours sans aucune activité · jamais connecté (J+1) · TikTok ·
 *   warm-up · Slack · Ruul pas prêt (tous les 2 jours, 6 au plus, puis une carte pour Adrien).
 * Règles : une seule relance par étape (sauf Ruul) ; jamais 2 emails le même jour (heure de Paris) ;
 * STOP / « I do not wish to continue » toujours respectés. Tous les textes en anglais, simples.
 * Les emails A/B (« Invited » / « Active » dans Ruul) restent envoyés par l'import Ruul.
 *
 * 03/12 (Max) : LE MÊME parcours pour les recrues payées par Mellow (canal_paie = 'mellow' ; Ruul reste pour les
 * posteurs US). Paramètre « plateforme » de l'état (EtatParcours.plateforme, lu par mellow_parcours_etat, 0930) :
 * mêmes étapes (bienvenue, jamais connecté, TikTok, warm-up, Slack, report, « you start tomorrow », désactivation),
 * mêmes règles (un email par jour, STOP, fenêtre 9 h–20 h), mais l'étape de paie est Mellow : le bloc Mellow dans la
 * bienvenue, la relance « mellow » (étape lue dans mellow_posteurs, tous les 2 jours, 7 au plus en comptant les
 * relances de la fonction mellow, puis une carte « Mellow jamais fini »), le samedi avant lundi, et aucun mot de Ruul.
 * Sans plateforme (ou « ruul ») : rien ne change.
 */
import { ajouterJours, dateAnglaise, partiesLocales } from "./relances.ts";
import { etapeMellow, type EtapeMellow, LIEN_MELLOW, type SuiviMellow, TEXTES_MELLOW, texteEtapeMellow, texteNumeroFiscal, verificationNecessaire } from "./mellow_bot.ts";
import { DELAI_APRES_INVITATION_H, emailRelanceMellow, MAX_RELANCES_MELLOW } from "./parcours_mellow.ts";

const H = 3_600_000;
const JOUR = 24 * H;
export const PARIS = "Europe/Paris";
export const RUUL_MAX = 6;
export const FOLLOWS_MIN = 5;
export const INACTIF_JOURS = 14;
/** 13/11 (Max) : la phrase des messages d'entrée, mot pour mot (accueil Upwork, bienvenue Ruul, encart du dashboard). */
export const PHRASE_QUESTION_OS =
  "Any question about the job? Ask it in the Sophia OS: log in to your dashboard and click Help. You'll get an answer right away, and you can escalate to our team if needed.";
/** 13/11 (Max, confirmé par le support Ruul) : un posteur « Invited » s'inscrit lui-même, sans attendre d'email. */
export const LIEN_RUUL = "https://app.ruul.io/register";
export function texteInviteRuul(email: string | null): string {
  return `Go to app.ruul.io and sign up with this exact email: ${email ?? "your email"}. Then add your ID and bank details (5 minutes). You don't need to wait for an email from Ruul.`;
}
/**
 * 13/11 (Max) : le guide Ruul pas à pas (posteurs Ruul seulement), dans la bienvenue, les relances Ruul
 * et l'étape 6 du dashboard. Tout est fait avant le premier post (dimanche minuit, heure de Paris).
 */
/** 21/11 (Max) : les frais Ruul sont payés par Vik Studios ; le délai de la banque reste dit. */
// 0867 (26/11) : plus d'exemple chiffré (« 10 $ sent = 10 $ received ») : le montant dépend du pays (14 $, 30 $ aux États-Unis…).
export const FRAIS_RUUL = "Ruul fees are paid by Vik Studios: you receive the full amount, nothing is deducted. It usually reaches your bank 1 to 2 business days after the payment is sent.";
/**
 * 02/12 (Max) : Ruul impose 50 € au moins par paiement : un posteur Ruul est payé toutes les N semaines (le temps que
 * ses semaines validées atteignent le minimum). Le tarif par semaine ne change pas ; un 2e compte = payé plus souvent.
 */
export const RYTHME_PAIE_RUUL = "Your weekly rate doesn't change. Because our payment provider requires a minimum of 50 € per payment, " +
  "you are paid every few weeks: as soon as your validated weeks add up to the minimum. Your dashboard shows your next payment date " +
  "and amount. With a 2nd account, you are paid more often.";

export function guideRuul(email: string | null, avant: string | null = "Sunday midnight (Paris time)"): string {
  return [
    "Set up Ruul — required to get paid (5 minutes)",
    ...(avant ? [`Do it before your first post: before ${avant}.`] : []),
    "",
    "1. Go to app.ruul.io/register",
    "2. Choose « Contractor » (not Business).",
    "3. First name + last name exactly as on your ID.",
    `   Email: use exactly ${email ?? "your Ruul email"} (the one in your dashboard).`,
    "   Tip: if it's a Gmail address, you can also click « Continue with Google ».",
    "4. Role: choose « Digital Creator ».",
    "5. Tick « I agree to the Terms of Use » → « Create account ».",
    "6. Enter the code Ruul sent to your email. Didn't get it after 1 minute? Click « Resend » and check your spam.",
    "7. Once inside Ruul: go to « Payment accounts » → « Add my ID » → follow the steps (ID + bank details).",
    "8. That's it. Nothing else to do on Ruul.",
    "",
    `How you get paid: ${RYTHME_PAIE_RUUL} The money arrives in your Ruul space, then goes to your bank.`,
    FRAIS_RUUL,
    "",
    "Problem with Ruul? Click Help in your dashboard.",
  ].join("\n");
}
const BOUTON_RUUL = { texte: "Open Ruul", lien: LIEN_RUUL };

/** 17/11 (Max, API Ruul) : ce qu'il reste à faire chez Ruul, selon le statut lu par l'API. */
export function resteRuul(onboarding: string | null | undefined): string {
  switch (onboarding) {
    case "PENDING_KYC":
      return "Next step: add your ID (2 minutes), then your bank account.";
    case "PENDING_COLLECTION_ACCOUNT":
      return "Next step: add your bank account.";
    case "PENDING_AGREEMENTS":
      return "Next step: sign the agreements.";
    default:
      return "Create your account, then add your ID and your bank account.";
  }
}

/**
 * 17/11 (Max, API Ruul) : avec un lien d'onboarding (POST /connect), un bloc court et le bouton « Open my Ruul setup »
 * à la place du guide pas à pas. Sans lien (invitation automatique éteinte) : l'ancien guide, inchangé.
 */
export function blocRuul(d: { ruul_email: string | null; ruul_lien?: string | null; ruul_onboarding?: string | null }, avant: string | null): string {
  if (!d.ruul_lien) return guideRuul(d.ruul_email, avant);
  return [
    "Set up Ruul — required to get paid (5 min): click « Open my Ruul setup » below.",
    resteRuul(d.ruul_onboarding),
    ...(avant ? [`Best done before ${avant}, so your first payment isn't delayed.`] : []),
    "You don't need Ruul to start posting — it's only to get paid.",
    `How you get paid: ${RYTHME_PAIE_RUUL} The money arrives in your Ruul space, then goes to your bank.`,
    FRAIS_RUUL,
    "Problem with Ruul? Click Help in your dashboard.",
  ].join("\n");
}

export function boutonRuul(d: { ruul_lien?: string | null }): { texte: string; lien: string } {
  return d.ruul_lien ? { texte: "Open my Ruul setup", lien: d.ruul_lien } : BOUTON_RUUL;
}

/** 17/11 : l'objet de la relance Ruul, selon ce qu'il reste à faire. */
export function objetRelanceRuul(onboarding: string | null | undefined): string {
  switch (onboarding) {
    case "PENDING_KYC":
      return "Reminder: add your ID on Ruul to get paid";
    case "PENDING_COLLECTION_ACCOUNT":
      return "Reminder: add your bank account on Ruul to get paid";
    case "PENDING_AGREEMENTS":
      return "Reminder: sign the agreements on Ruul to get paid";
    default:
      return "Reminder: set up Ruul to get paid";
  }
}

export const PHRASE_HELP = "Have a question or a problem? Don't reply to this email: click Help on your dashboard, you'll get an answer there.";

export interface EtatParcours {
  poster_id: string;
  prenom: string | null;
  login: string | null;
  email: string | null;
  cohorte_lundi: string | null;
  cree_at: string;
  premiere_connexion_at: string | null;
  handle: string | null;
  tiktok_existe: boolean | null;
  warmup_started_at: string | null;
  abonnements: number | null;
  slack_user_id: string | null;
  ruul_statut: string | null;
  ruul_compte: string | null;
  ruul_email_a_at: string | null;
  ruul_email_b_at: string | null;
  relances_stop_at: string | null;
  ruul_jeton: string | null;
  posts: number;
  envois: { cle: string; type: string; at: string; ok: boolean }[];
  /** 0698 : la vérification d'identité lue dans Ruul (not_started | pending | approved | declined) et le nombre de refus. */
  identite?: string | null;
  identite_refus?: number;
  /** 17/11 : le statut lu par l'API Ruul (READY = payable : plus de relance Ruul). */
  ruul_onboarding?: string | null;
  /** 03/12 : la plateforme de paie du parcours (absente = Ruul). */
  plateforme?: Plateforme;
  /** Mellow : l'avancée dans Mellow (mellow_posteurs ; null = pas encore invité ni suivi). */
  mellow?: SuiviMellow | null;
  /** Mellow : le pays (hub_posteurs.pays_code), pour le numéro fiscal et la vérification d'identité. */
  pays?: string | null;
  /** Mellow : passé par Ruul avant (les excuses pour le changement, une fois) ; une nouvelle recrue n'en reçoit pas. */
  vient_de_ruul?: boolean;
}

export type Plateforme = "ruul" | "mellow";

export type TypeParcours =
  | "bienvenue" | "demain" | "report" | "desactivation" | "jamais_connecte" | "tiktok" | "warmup" | "slack" | "ruul" | "carte_ruul"
  // 13/11 (Réparer Ruul, v2) : les emails A/B passent par le même moteur ; la confirmation d'arrêt.
  | "invite_a" | "invite_b" | "arret"
  // Point 4 : la vérification d'identité Ruul refusée (1re fois : refaire ; 2e : fin de collaboration).
  | "identite_refusee" | "identite_fin"
  // 13/11 (Max) : le samedi, « Invited » qui a posté : finir Ruul avant lundi pour être payé cette semaine.
  | "samedi_ruul"
  // 03/12 : l'étape de paie des posteurs Mellow (relance, carte « Mellow jamais fini », samedi avant lundi).
  | "mellow" | "carte_mellow" | "samedi_mellow";

/** Les types qui sont un email (les cartes « jamais fini » n'en sont pas). */
export type TypeEmailParcours = Exclude<TypeParcours, "carte_ruul" | "carte_mellow">;

export interface Decision {
  type: TypeParcours;
  /** Unique par posteur : une étape n'est envoyée qu'une fois (ruul_1 … ruul_6, demain:<lundi>…). */
  cle: string;
  /** report : le nouveau lundi. */
  lundi?: string;
}

/** Prêt à poster lundi : connecté, TikTok créé, warm-up lancé avec au moins 5 abonnements. */
export function estPret(e: EtatParcours): boolean {
  return !!e.premiere_connexion_at && e.tiktok_existe === true && !!e.warmup_started_at && (e.abonnements ?? 0) >= FOLLOWS_MIN;
}

export function ruulPret(e: EtatParcours): boolean {
  return e.ruul_statut === "pret" || e.ruul_statut === "paye_1x" || e.ruul_onboarding === "READY";
}

/** Aucune activité depuis la création : ni connexion, ni TikTok, ni warm-up, ni post. */
export function inactif14(e: EtatParcours, maintenant: Date): boolean {
  return maintenant.getTime() - new Date(e.cree_at).getTime() >= INACTIF_JOURS * JOUR &&
    !e.premiere_connexion_at && e.tiktok_existe !== true && !e.warmup_started_at && e.posts === 0;
}

function envoye(e: EtatParcours, cle: string): boolean {
  return e.envois.some((x) => x.cle === cle && x.ok);
}

/** Un email est-il déjà parti aujourd'hui (Paris) : un email du parcours ou un email A/B ? */
export function emailAujourdhui(e: EtatParcours, maintenant: Date): boolean {
  const auj = partiesLocales(maintenant, PARIS).date;
  const dates = [...e.envois.filter((x) => x.ok && x.type !== "carte_ruul" && x.type !== "carte_mellow").map((x) => x.at), e.ruul_email_a_at, e.ruul_email_b_at]
    .filter((x): x is string => !!x);
  return dates.some((d) => partiesLocales(new Date(d), PARIS).date === auj);
}

/** Les relances Ruul déjà parties (ruul_1 … ruul_6) et la date de la dernière (ou de l'email A/B). */
export function etatRuul(e: EtatParcours): { n: number; depuis: string | null } {
  const r = e.envois.filter((x) => x.ok && x.type === "ruul").sort((a, b) => a.at.localeCompare(b.at));
  const ab = [e.ruul_email_a_at, e.ruul_email_b_at].filter((x): x is string => !!x).sort();
  return { n: r.length, depuis: r.at(-1)?.at ?? ab.at(-1) ?? null };
}

/**
 * L'email à envoyer maintenant à ce posteur (ou rien). `bienvenue` : l'interrupteur de l'email de
 * bienvenue ; `bienvenueDepuis` : seuls les comptes créés après l'allumage la reçoivent (jamais les
 * posteurs déjà en place).
 */
/**
 * 13/11 (Max) : les emails partent entre 9 h et 20 h (heure de Paris). Exceptions : « you start tomorrow »
 * (dimanche 20 h → minuit) et la carte « Ruul jamais fini » (pas un email).
 */
export function dansFenetre(maintenant: Date, type: TypeParcours): boolean {
  if (type === "carte_ruul" || type === "carte_mellow" || type === "demain") return true;
  const h = partiesLocales(maintenant, PARIS).heure;
  return h >= 9 && h < 20;
}

/**
 * 25/11 (Max, « une seule voix ») : les étapes de la checklist de Join. Pour un posteur créé par Join dont Join fait les
 * rappels (join_voix_posteurs, drapeau join_reel.rappels), ce moteur ne les envoie plus : invitation et relances Ruul
 * (invite_a, invite_b, samedi_ruul, ruul_N), TikTok, warm-up, Slack, « you start tomorrow ». Le reste ne change pas
 * (bienvenue — notée par Join quand il l'envoie —, jamais connecté, report, désactivation, identité refusée).
 */
export const TYPES_VOIX_JOIN: readonly TypeParcours[] = [
  "invite_a", "invite_b", "samedi_ruul", "demain", "tiktok", "warmup", "slack", "ruul",
  // 03/12 : le samedi Mellow de la checklist de Join (join_etapes « mellow »).
  // 04/12 (Max) : la relance « mellow » (tous les 2 jours, 7 au plus) n'en fait plus partie : les rappels de Join sont
  // trop rares pour finir Mellow ; ce moteur la relance aussi pour eux. Jamais le même jour qu'un rappel de Join : un
  // rappel parti est noté « join_rappel » dans ruul_parcours_envois et compte comme l'email du jour (emailAujourdhui) ;
  // dans l'autre sens, Join lit l'email du jour du parcours (email_jour).
  "samedi_mellow",
];

/** Un rappel de Join (checklist) est-il parti aujourd'hui (Paris) ? Il tient lieu d'email du jour. */
export function rappelJoinAujourdhui(e: EtatParcours, maintenant: Date): boolean {
  const auj = partiesLocales(maintenant, PARIS).date;
  return e.envois.some((x) => x.ok && x.type === "join_rappel" && partiesLocales(new Date(x.at), PARIS).date === auj);
}

/** Mellow : l'étape qui manque (dans l'ordre de Mellow ; la vérification seulement si le pays l'exige). */
export function etapeMellowParcours(e: EtatParcours): EtapeMellow {
  return etapeMellow(e.mellow ?? null, e.pays ?? null);
}

/** Mellow : invité et pas encore prêt (le seul cas où l'on relance). */
export function mellowEnCours(e: EtatParcours): boolean {
  const x = etapeMellowParcours(e);
  return x !== "pas_invite" && x !== "pret";
}

/**
 * Mellow : les relances déjà parties, celles du parcours (« mellow ») ET celles de la fonction mellow (action
 * « relances », journal mellow_relances, lues par mellow_parcours_etat comme « mellow_relance ») : 7 au plus en tout.
 * La date de la dernière, sinon celle de l'invitation sur Mellow.
 */
export function etatMellow(e: EtatParcours): { n: number; depuis: string | null } {
  const r = e.envois.filter((x) => x.ok && (x.type === "mellow" || x.type === "mellow_relance")).sort((a, b) => a.at.localeCompare(b.at));
  return { n: r.length, depuis: r.at(-1)?.at ?? e.mellow?.invite_at ?? null };
}

/** Une ligne de mellow_parcours_etat (0930), telle que la base la rend. */
export type LigneParcoursMellow = EtatParcours & {
  mellow_email?: string | null; mellow_invite_at?: string | null; mellow_inscrit?: boolean | null;
  mellow_profil_complet?: boolean | null; mellow_verifie?: boolean | null; mellow_pret?: boolean | null;
};

/**
 * 03/12 : une ligne de mellow_parcours_etat → l'état du moteur. Les colonnes Ruul (statut, compte, A/B) y sont toujours
 * nulles : le moteur ne les lit jamais pour un posteur Mellow. Pas de ligne mellow_posteurs : mellow = null (pas invité).
 */
export function etatDepuisLigneMellow(l: LigneParcoursMellow): EtatParcours {
  const { mellow_email, mellow_invite_at, mellow_inscrit, mellow_profil_complet, mellow_verifie, mellow_pret, ...e } = l;
  const suivi = !!mellow_email || !!mellow_invite_at;
  return {
    ...e, plateforme: "mellow", pays: e.pays ? String(e.pays).toUpperCase() : null, vient_de_ruul: e.vient_de_ruul === true,
    mellow: suivi
      ? {
        email: mellow_email ?? null, invite_at: mellow_invite_at ?? null, inscrit: mellow_inscrit === true,
        profil_complet: mellow_profil_complet === true, verifie: mellow_verifie === true, pret: mellow_pret === true,
      }
      : null,
  };
}

const H_MS = 3_600_000;

/** Mellow : la carte « Mellow jamais fini » (pas un email), 2 jours après la 7e relance. */
function carteMellow(e: EtatParcours, t: number): Decision | null {
  if (!mellowEnCours(e)) return null;
  const m = etatMellow(e);
  if (m.n >= MAX_RELANCES_MELLOW && m.depuis && t - new Date(m.depuis).getTime() >= 2 * JOUR && !envoye(e, "carte_mellow")) {
    return { type: "carte_mellow", cle: "carte_mellow" };
  }
  return null;
}

/**
 * Mellow : la relance de l'étape Mellow (la 1re au plus tôt 20 h après l'invitation, puis tous les 2 jours). 04/12 :
 * aussi pour un posteur dont Join fait les rappels, mais jamais le jour d'un rappel de Join.
 */
function relanceMellow(e: EtatParcours, maintenant: Date): Decision | null {
  const t = maintenant.getTime();
  if (!mellowEnCours(e) || rappelJoinAujourdhui(e, maintenant)) return null;
  const m = etatMellow(e);
  if (m.n >= MAX_RELANCES_MELLOW || !m.depuis) return null;
  const attente = m.n === 0 ? DELAI_APRES_INVITATION_H * H_MS : 2 * JOUR;
  return t - new Date(m.depuis).getTime() >= attente ? { type: "mellow", cle: `mellow_${m.n + 1}` } : null;
}

export function prochainEnvoi(
  e: EtatParcours, maintenant: Date, o: { bienvenue: boolean; bienvenueDepuis?: string | null; v2?: boolean; voixJoin?: boolean },
): Decision | null {
  if (e.relances_stop_at || !e.email) return null;
  // 25/11 : une étape dont Join est la voix pour ce posteur est sautée (la décision suivante est prise, s'il y en a une).
  const joinParle = (type: TypeParcours) => !!o.voixJoin && TYPES_VOIX_JOIN.includes(type);
  const t = maintenant.getTime();
  const p = partiesLocales(maintenant, PARIS);

  // 03/12 : un posteur Mellow : l'étape de paie est Mellow (jamais un email Ruul).
  const mellow = e.plateforme === "mellow";

  // La carte « Ruul jamais fini » n'est pas un email : elle passe même un jour où un email est parti.
  const ruul = etatRuul(e);
  // 13/11 (règle Ruul) : « Active » dans Ruul = payable le lundi : plus de relance « Ruul pas prêt ».
  const ruulEnCours = !mellow && !ruulPret(e) && e.ruul_compte !== "active" && (!!e.ruul_email_a_at || !!e.ruul_email_b_at);
  if (ruulEnCours && ruul.n >= RUUL_MAX && ruul.depuis && t - new Date(ruul.depuis).getTime() >= 2 * JOUR && !envoye(e, "carte_ruul")) {
    return { type: "carte_ruul", cle: "carte_ruul" };
  }
  const carte = mellow ? carteMellow(e, t) : null;
  if (carte) return carte;
  if (emailAujourdhui(e, maintenant)) return null;

  if (o.bienvenue && o.bienvenueDepuis && e.cree_at >= o.bienvenueDepuis && !envoye(e, "bienvenue")) {
    return { type: "bienvenue", cle: "bienvenue" };
  }
  // La relance de paie : Ruul pas prêt (tous les 2 jours, 6 au plus) ou l'étape Mellow (tous les 2 jours, 7 au plus).
  const relancePaie = (): Decision | null => {
    if (mellow) return relanceMellow(e, maintenant);
    return ruulEnCours && !joinParle("ruul") && ruul.n < RUUL_MAX && ruul.depuis && t - new Date(ruul.depuis).getTime() >= 2 * JOUR
      ? { type: "ruul", cle: `ruul_${ruul.n + 1}` } : null;
  };
  if (mellow) {
    // Le samedi (Paris), invité sur Mellow, pas prêt et déjà posté : finir Mellow avant lundi (une fois par samedi).
    if (o.v2 && mellowEnCours(e) && e.posts > 0 && p.isoJour === 6 && !joinParle("samedi_mellow")) {
      const cle = `samedi_mellow:${p.date}`;
      if (!envoye(e, cle)) return { type: "samedi_mellow", cle };
    }
  } else {
    // 0698 : identité refusée par Ruul. 21/11 (Max) : 2e refus : on propose Upwork (lien de profil attendu).
    if (o.v2 && e.identite === "declined") {
      if ((e.identite_refus ?? 0) >= 2 && !envoye(e, "identite_fin")) return { type: "identite_fin", cle: "identite_fin" };
      if ((e.identite_refus ?? 0) === 1 && !envoye(e, "identite_refus_1")) return { type: "identite_refusee", cle: "identite_refus_1" };
    }
    // v2 : l'email A (« Invited » dans Ruul) ou B (« Active »), une fois chacun, par ce moteur (plus par `envoyer`).
    if (o.v2 && !ruulPret(e) && !joinParle("invite_a")) {
      if (e.ruul_compte === "invited" && !e.ruul_email_a_at && !e.ruul_email_b_at) return { type: "invite_a", cle: "invite_a" };
      if (e.ruul_compte === "active" && !e.ruul_email_b_at) return { type: "invite_b", cle: "invite_b" };
    }
    // 13/11 (Max) : le samedi (Paris), un « Invited » qui a posté : une relance spéciale, une fois par samedi.
    if (o.v2 && e.ruul_compte === "invited" && e.posts > 0 && p.isoJour === 6 && !joinParle("samedi_ruul")) {
      const cle = `samedi_ruul:${p.date}`;
      if (!envoye(e, cle)) return { type: "samedi_ruul", cle };
    }
  }

  // Dimanche 20 h → minuit : « you start tomorrow » à qui est prêt pour le lendemain.
  if (e.cohorte_lundi && p.isoJour === 7 && p.heure >= 20 && e.cohorte_lundi === ajouterJours(p.date, 1) && estPret(e) && !joinParle("demain")) {
    const cle = `demain:${e.cohorte_lundi}`;
    if (!envoye(e, cle)) return { type: "demain", cle };
  }
  // Lundi (Paris) : pas prêt pour la cohorte du jour (ou d'avant) → lundi suivant, sans décision.
  if (e.cohorte_lundi && e.cohorte_lundi <= p.date && p.isoJour === 1 && e.posts === 0 && !estPret(e)) {
    const lundi = ajouterJours(p.date, 7);
    return { type: "report", cle: `report:${lundi}`, lundi };
  }
  if (inactif14(e, maintenant)) return { type: "desactivation", cle: "desactivation" };

  // Les relances d'étape ne concernent qu'un posteur qui a un lundi de début (pas les anciens sans cohorte).
  if (!e.cohorte_lundi) return relancePaie();
  const cree = new Date(e.cree_at).getTime();
  if (!e.premiere_connexion_at) {
    if (t - cree >= JOUR && !envoye(e, "jamais_connecte")) return { type: "jamais_connecte", cle: "jamais_connecte" };
  } else {
    const co = new Date(e.premiere_connexion_at).getTime();
    if (e.tiktok_existe !== true && t - co >= JOUR && !envoye(e, "tiktok") && !joinParle("tiktok")) return { type: "tiktok", cle: "tiktok" };
    if (e.tiktok_existe === true && (!e.warmup_started_at || (e.abonnements ?? 0) < FOLLOWS_MIN) && t - co >= JOUR && !envoye(e, "warmup") &&
      !joinParle("warmup")) {
      return { type: "warmup", cle: "warmup" };
    }
    if (!e.slack_user_id && t - co >= 2 * JOUR && !envoye(e, "slack") && !joinParle("slack")) return { type: "slack", cle: "slack" };
  }
  return relancePaie();
}

// ---------------------------------------------------------------------------
// Les textes (anglais, simples ; jamais « bot », « IA », « automatique »)
// ---------------------------------------------------------------------------

export interface DonneesEmail {
  prenom: string | null;
  login: string | null;
  motDePasse: string;
  dashboard: string;
  handle: string | null;
  slack: string;
  cohorte_lundi: string | null;
  ruul_email: string | null;
  /** 13/11 : le statut du compte dans Ruul (invited | active) : le texte de la relance Ruul en dépend. */
  ruul_compte?: string | null;
  /** 17/11 (API Ruul) : le lien d'onboarding frais (< 48 h) et le statut lu chez Ruul. */
  ruul_lien?: string | null;
  ruul_onboarding?: string | null;
  abonnements: number | null;
  /** report : le nouveau lundi. */
  lundi?: string;
  /** relance Ruul : son numéro (1 à 6). */
  numero?: number;
  /** report : ce qui est déjà fait (sa checklist personnelle). */
  faites?: { connexion: boolean; tiktok: boolean; warmup: boolean; slack: boolean };
  /** 03/12 : la plateforme de paie (absente = Ruul) ; Mellow : son avancée, son pays, passé par Ruul ou non. */
  plateforme?: Plateforme;
  mellow?: SuiviMellow | null;
  pays?: string | null;
  vient_de_ruul?: boolean;
}

export interface Email {
  objet: string;
  corps: string;
  bouton?: { texte: string; lien: string };
}

/** « Monday, November 16 » et l'échéance « Sunday, November 15 at midnight (Paris time) ». */
export function jourLundi(lundi: string): string {
  return `Monday, ${dateAnglaise(lundi)}`;
}
export function echeance(lundi: string): string {
  return `Sunday, ${dateAnglaise(ajouterJours(lundi, -1))} at midnight (Paris time)`;
}

function bonjour(d: DonneesEmail): string {
  return `Hi ${d.prenom?.trim() || "there"},`;
}

function acces(d: DonneesEmail): string {
  return [
    "Your access:",
    `- Dashboard: ${d.dashboard}`,
    `- Login: ${d.login ?? "(see your dashboard)"}`,
    `- Password: ${d.motDePasse}`,
    ...(d.handle ? [`- Your TikTok account, with this exact name: @${d.handle}`] : []),
    `- Our Slack (sign up with your personal email and your full name): ${d.slack}`,
  ].join("\n");
}

// ---------------------------------------------------------------------------
// 03/12 : l'étape de paie Mellow (faits : help.mellow.io + API Mellow, lus le 03/12 ; voir mellow_bot.ts)
// ---------------------------------------------------------------------------

/** Mellow paie chaque lundi : pas de minimum ni de rythme « toutes les N semaines » comme Ruul. */
export const PAIE_MELLOW = TEXTES_MELLOW.paie;

/** L'étape Mellow qui manque, pour un email. */
function etapeMellowEmail(d: DonneesEmail): EtapeMellow {
  return etapeMellow(d.mellow ?? null, d.pays ?? null);
}

/** « Your next step: … » (la phrase de mellow_bot.ts, avec une majuscule). */
function prochaineEtapeMellow(d: DonneesEmail): string {
  const t = texteEtapeMellow(d.mellow ?? null, d.pays ?? null);
  return `${t.charAt(0).toUpperCase()}${t.slice(1)}`;
}

/** Le guide Mellow pas à pas (bienvenue) : le parcours tel que Mellow le montre, la vérification seulement si besoin. */
export function guideMellow(d: DonneesEmail): string[] {
  const email = d.mellow?.email ?? d.ruul_email;
  const verif = verificationNecessaire(d.pays);
  return [
    `1. Open the invitation email from Mellow (about joining Vik Studios)${email ? `, sent to ${email}` : ""}, and click the link. Keep the email address that's already filled in: don't change it, otherwise we can't pay you. No email? Check your spam folder first; still nothing, tell us (Help in your dashboard) and we'll send it again.`,
    "2. Create your account: your first and last name exactly as on your ID, a password (8+ characters with an uppercase letter, a number and a special character like ! or ?), then the 6-digit code Mellow sends you by email.",
    `3. Complete your profile (Tasks tab → « Complete Sign Up »): date of birth, citizenship, phone number with the SMS code, your country of tax residence and tax number, and your home address. ${texteNumeroFiscal(d.pays)}`,
    ...(verif ? ["4. Verify your identity (Profile → « Get verified »): a photo of your original ID with the 4 corners visible, a short video selfie and a proof of address less than 6 months old. About 20 minutes, without a VPN."] : []),
    `${verif ? 5 : 4}. Add your card (Finances): a Visa or Mastercard debit card (a card in your local currency works too, your bank converts). Maestro, UnionPay, Payoneer cards and US-issued cards aren't accepted.`,
  ];
}

/** Le bloc Mellow de la bienvenue (à la place du bloc Ruul). */
export function blocMellow(d: DonneesEmail, avant: string | null): string {
  const etape = etapeMellowEmail(d);
  if (etape === "pret") return ["Your Mellow account is ready: nothing to do to get paid.", PAIE_MELLOW].join("\n");
  return [
    "Set up Mellow — required to get paid (about 10 minutes)",
    ...(avant ? [`Best done before ${avant}, so your first payment isn't delayed.`] : []),
    "You don't need Mellow to start posting — it's only to get paid.",
    etape === "pas_invite" ? "You'll receive an invitation email from Mellow in the next few days. Then:" : "How to set it up:",
    ...guideMellow(d),
    "",
    `How you get paid: ${PAIE_MELLOW}`,
    TEXTES_MELLOW.ligne_support,
    "Tell us (Help in your dashboard) only if Mellow refuses your email or says it already exists, or if you got no invitation after checking your spam.",
  ].join("\n");
}

/** Le bouton Mellow (seulement une fois invité : avant, le lien ne mène à aucune invitation). */
export function boutonMellow(d: DonneesEmail): { texte: string; lien: string } | undefined {
  const etape = etapeMellowEmail(d);
  return etape === "pas_invite" || etape === "pret" ? undefined : { texte: "Open Mellow", lien: LIEN_MELLOW };
}

/** Le bloc de paie d'un email (Ruul ou Mellow) et son bouton. */
function blocPaie(d: DonneesEmail, avant: string | null): string {
  return d.plateforme === "mellow" ? blocMellow(d, avant) : blocRuul(d, avant);
}
function boutonPaie(d: DonneesEmail): { texte: string; lien: string } | undefined {
  return d.plateforme === "mellow" ? boutonMellow(d) : boutonRuul(d);
}

/**
 * La relance Mellow du parcours : le texte de parcours_mellow.ts (le même que l'action « relances » de la fonction
 * mellow), les excuses pour le changement seulement à qui vient de Ruul et seulement la 1re fois.
 */
export function emailRelanceMellowParcours(d: DonneesEmail): Email {
  const numero = d.numero ?? 1;
  const m = emailRelanceMellow({ ...(d.mellow ?? {}), prenom: d.prenom, pays: d.pays ?? null }, numero, { excuses: d.vient_de_ruul === true && numero <= 1 });
  return {
    objet: m.objet,
    corps: [m.corps, ...(d.vient_de_ruul ? [] : ["You don't need Mellow to start posting — it's only to get paid."])].join("\n\n"),
    bouton: boutonMellow(d),
  };
}

/** Le texte d'un email du parcours (le pied « Help » et « I do not wish to continue » sont ajoutés au rendu). */
export function emailParcours(type: TypeEmailParcours, d: DonneesEmail, lienPret: string): Email {
  const lundi = d.cohorte_lundi;
  const debut = lundi ? jourLundi(lundi) : "your start Monday";
  const avant = lundi ? echeance(lundi) : "Sunday at midnight (Paris time)";
  const mellow = d.plateforme === "mellow";
  switch (type) {
    case "bienvenue":
      return {
        objet: "Welcome to Vik Studios — your access and next steps",
        corps: [
          bonjour(d),
          "Welcome to Vik Studios! Your job: post 2 slideshows a day on TikTok. Everything you post is ready for you on your dashboard.",
          `You start on ${debut}.`,
          acces(d),
          `Before ${avant}:\n1. Log in to your dashboard.\n2. Create your TikTok account with the exact name above.\n3. Click « Start warmup » on your dashboard, follow at least 5 accounts and use TikTok normally.\n4. Join Slack.`,
          PHRASE_QUESTION_OS,
          blocPaie(d, avant),
        ].join("\n\n"),
        bouton: boutonPaie(d),
      };
    case "jamais_connecte":
      return {
        objet: "Your Vik Studios access",
        corps: [bonjour(d), "You haven't logged in to your dashboard yet. Here are your access details again:", acces(d),
          `Log in before ${avant} so you can start on ${debut}.`].join("\n\n"),
      };
    case "tiktok":
      return {
        objet: "Next step: create your TikTok account",
        corps: [bonjour(d),
          `Next step: create your TikTok account${d.handle ? ` with this exact name: @${d.handle}` : ""}. The name, bio and photo are on your dashboard (${d.dashboard}).`,
          `Do it before ${avant} so you can start on ${debut}.`].join("\n\n"),
      };
    case "warmup": {
      const manque = Math.max(0, FOLLOWS_MIN - (d.abonnements ?? 0));
      return {
        objet: "Next step: start your TikTok warm-up",
        corps: [bonjour(d),
          `Next step: click « Start warmup » on your dashboard (${d.dashboard}), follow at least 5 accounts${manque && manque < FOLLOWS_MIN ? ` (${manque} more to go)` : ""} and use TikTok normally for a few minutes a day.`,
          `Do it before ${avant} so you can start on ${debut}.`].join("\n\n"),
      };
    }
    case "slack":
      return {
        objet: "Join our Slack",
        corps: [bonjour(d), `Last step: join our Slack. Sign up with your personal email and your full name: ${d.slack}`,
          "That's where you'll get news and tips from the team."].join("\n\n"),
      };
    case "ruul":
      // 17/11 (API Ruul) : avec un lien, la relance dit ce qu'il reste à faire (ID, banque, contrats) + le bouton.
      if (d.ruul_lien) {
        return {
          objet: objetRelanceRuul(d.ruul_onboarding),
          corps: [bonjour(d), "Your Ruul account isn't ready yet, so we can't pay you.", blocRuul(d, avant)].join("\n\n"),
          bouton: boutonRuul(d),
        };
      }
      // 13/11 (Max) : « Invited » dans Ruul : il s'inscrit lui-même sur app.ruul.io avec l'email exact.
      if (d.ruul_compte !== "active") {
        return {
          objet: "Reminder: create your Ruul account to get paid",
          corps: [bonjour(d), "Your Ruul account isn't ready yet, so we can't pay you.", guideRuul(d.ruul_email, avant),
            `You don't need Ruul to start posting — it's only to get paid. ${RYTHME_PAIE_RUUL}`].join("\n\n"),
          bouton: BOUTON_RUUL,
        };
      }
      return {
        objet: "Reminder: finish your Ruul account to get paid",
        corps: [bonjour(d),
          `Your Ruul account isn't ready yet, so we can't pay you. It takes about 10 minutes:\n1. Open the email from Ruul sent to ${d.ruul_email ?? "your email"} (check spam too).\n2. Create your account with that same email address, using your real name as on your ID.\n3. Verify your identity (ID + selfie).\n4. Add your bank account.\n5. Click the button below.`,
          RYTHME_PAIE_RUUL].join("\n\n"),
        bouton: { texte: "It's done", lien: lienPret },
      };
    case "report": {
      const nouveau = d.lundi ? jourLundi(d.lundi) : "next Monday";
      const f = d.faites ?? { connexion: false, tiktok: false, warmup: false, slack: false };
      const etapes = [
        !f.connexion ? `Log in to your dashboard (${d.dashboard}).` : null,
        !f.tiktok ? `Create your TikTok account${d.handle ? ` with this exact name: @${d.handle}` : ""}.` : null,
        !f.warmup ? "Click « Start warmup » on your dashboard, follow at least 5 accounts and use TikTok normally." : null,
        !f.slack ? `Join Slack: ${d.slack}` : null,
      ].filter((x): x is string => !!x);
      return {
        objet: `You'll start on ${nouveau}`,
        corps: [bonjour(d),
          `Your setup wasn't finished by Sunday midnight, so you'll start one week later, on ${nouveau}.`,
          `Finish these steps before ${d.lundi ? echeance(d.lundi) : "next Sunday at midnight (Paris time)"}:\n${etapes.map((x, i) => `${i + 1}. ${x}`).join("\n") || "1. Log in to your dashboard and check your checklist."}`].join("\n\n"),
      };
    }
    case "demain":
      return {
        objet: "Reminder: you start posting tomorrow",
        corps: [bonjour(d), "You start posting tomorrow. Here's how it works:",
          `- Your posts are on your dashboard from Monday morning.\n- 2 slideshows a day, 7 days a week.\n- Keep at least 5 follows and keep using TikTok normally.\n- Paste the link of each post on your dashboard.\n- ${mellow
            ? "You're paid every Monday via Mellow for the week that just ended."
            : "You're paid as soon as your validated weeks add up to our payment provider's 50 € minimum: your dashboard shows the date."}`,
          `Dashboard: ${d.dashboard}`].join("\n\n"),
      };
    case "invite_a":
      return {
        objet: "Create your Ruul account to get paid",
        corps: [bonjour(d),
          d.ruul_lien ? "We use Ruul to pay you." : "We use Ruul to pay you. You don't need to wait for an email from Ruul: create your account now.",
          blocRuul(d, avant),
          `You start posting on ${debut}. Keep setting up your dashboard and TikTok meanwhile.`].join("\n\n"),
        bouton: boutonRuul(d),
      };
    case "samedi_ruul":
      return {
        objet: "Finish your Ruul account so we can pay you",
        corps: [bonjour(d),
          "Finish your Ruul account before Monday so your next payment isn't held.",
          blocRuul(d, null),
          "If it's not done by Monday, your pay isn't lost: it's added to your next payment once your account is ready."].join("\n\n"),
        bouton: boutonRuul(d),
      };
    case "invite_b":
      if (d.ruul_lien) {
        return {
          objet: "You're connected on Ruul: one last step to get paid",
          corps: [bonjour(d), "Your Ruul account is connected.", blocRuul(d, null)].join("\n\n"),
          bouton: boutonRuul(d),
        };
      }
      return {
        objet: "You're connected on Ruul: one last check to get paid",
        corps: [bonjour(d),
          "Your Ruul account is connected. Just make sure your ID is verified and your bank account is added, then click the button below.",
          RYTHME_PAIE_RUUL].join("\n\n"),
        bouton: { texte: "It's done", lien: lienPret },
      };
    case "identite_refusee":
      return {
        objet: "Ruul couldn't verify your identity: please try again",
        corps: [bonjour(d),
          "Ruul couldn't verify your identity, so we can't pay you yet. Please try again in Ruul:",
          "1. Use a valid ID (passport, ID card or driving licence) that isn't expired.\n2. Take clear photos in good light, with the 4 corners of the ID visible.\n3. Make sure the name on your Ruul account is exactly the name on your ID.\n4. Take the selfie in good light, without glasses or a hat.\n5. Then click the button below.",
          "If it's declined a second time, we'll pay you on Upwork instead."].join("\n\n"),
        bouton: { texte: "It's done", lien: lienPret },
      };
    case "identite_fin":
      return {
        // 21/11 (Max) : 2e refus d'identité : on propose Upwork (plus de fin de collaboration).
        objet: "We'll pay you on Upwork instead",
        corps: [bonjour(d),
          "Ruul couldn't verify your identity a second time, so we'll pay you on Upwork instead.",
          "Reply to this email with the link to your Upwork freelancer profile (it looks like https://www.upwork.com/freelancers/...) and we'll send you an offer. Keep posting as usual: your weeks are paid."].join("\n\n"),
      };
    case "arret":
      return {
        objet: "You've stopped working with Vik Studios",
        corps: [bonjour(d),
          "As you asked, your access is closed and you won't receive any more emails from us.",
          `Your validated weeks that aren't paid yet are still paid through ${mellow ? "Mellow" : "Ruul"}. Thank you for your time with us.`].join("\n\n"),
      };
    // 03/12 : l'étape de paie Mellow (posteurs Mellow seulement).
    case "mellow":
      return emailRelanceMellowParcours(d);
    case "samedi_mellow":
      return {
        objet: "Finish your Mellow account so we can pay you",
        corps: [bonjour(d),
          "Finish your Mellow account before Monday so your next payment isn't held.",
          `Your next step: ${prochaineEtapeMellow(d)}`,
          "If it's not done by Monday, your pay isn't lost: the weeks you've already done are kept and paid on Mellow once your account is ready.",
          TEXTES_MELLOW.ligne_support].join("\n\n"),
        bouton: boutonMellow(d),
      };
    case "desactivation":
      return {
        objet: "Your Vik Studios access has been closed",
        corps: [bonjour(d),
          "We haven't seen any activity on your account for 14 days, so we've closed your access. You won't receive any more emails from us.",
          "If you'd still like to work with us, you can apply again on our website."].join("\n\n"),
      };
  }
}

// ---------------------------------------------------------------------------
// Point 12 : le point du soir de Max (21 h, 5 lignes), dans le bilan du soir
// ---------------------------------------------------------------------------

const LIBELLES_ENVOIS: Record<string, string> = {
  bienvenue: "bienvenue",
  jamais_connecte: "jamais connecté",
  tiktok: "TikTok",
  warmup: "warm-up",
  slack: "Slack",
  ruul: "Ruul pas prêt",
  report: "report d'une semaine",
  demain: "you start tomorrow",
  desactivation: "désactivation",
  carte_ruul: "carte Ruul jamais fini",
  invite_a: "Ruul Invited",
  invite_b: "Ruul Active",
  samedi_ruul: "Ruul avant lundi (samedi)",
  // 25/11 : les rappels de la checklist de Join (notés ici : un seul email par jour pour les deux).
  join_rappel: "rappel Join",
  // 03/12 : le parcours des posteurs Mellow.
  mellow: "Mellow pas prêt",
  carte_mellow: "carte Mellow jamais fini",
  samedi_mellow: "Mellow avant lundi (samedi)",
};

export interface PointSoirRuul {
  /** Les posteurs Ruul actifs (ruul_parcours_etat). */
  etats: EtatParcours[];
  /** Les envois du parcours d'aujourd'hui (Paris). */
  envois: { type: string; ok: boolean }[];
  /** Les arrêts Ruul d'aujourd'hui, par source. */
  arrets: { source: string }[];
}

/** Les 5 lignes : prêts / pas prêts, emails par type, désactivés, erreurs, ce que Max doit faire. */
export function lignesPointSoirRuul(d: PointSoirRuul): string[] {
  // Réparer Ruul (point 6) : prêt = connecté + TikTok + warm-up lancé + 5 abonnements ; Slack et Ruul ne bloquent pas.
  const prets = d.etats.filter((e) => estPret(e)).length;
  const pasPrets = d.etats.length - prets;
  const sansRuul = d.etats.filter((e) => !ruulPret(e)).length;
  const ok = d.envois.filter((x) => x.ok && x.type !== "carte_ruul");
  const parType = new Map<string, number>();
  for (const x of ok) parType.set(x.type, (parType.get(x.type) ?? 0) + 1);
  const emails = [...parType.entries()].sort((a, b) => b[1] - a[1]).map(([t, n]) => `${LIBELLES_ENVOIS[t] ?? t} ${n}`).join(" · ");
  const sources: Record<string, string> = { je_ne_veux_plus: "arrêtés par le posteur", manuel: "14 jours inactifs", kill_samedi: "Kill du samedi" };
  const parSource = new Map<string, number>();
  for (const a of d.arrets) parSource.set(a.source, (parSource.get(a.source) ?? 0) + 1);
  const desactives = [...parSource.entries()].map(([s, n]) => `${n} ${sources[s] ?? s}`).join(" · ");
  const erreurs = d.envois.filter((x) => !x.ok).length;
  const cartes = d.envois.filter((x) => x.ok && x.type === "carte_ruul").length;
  const aFaire = [
    ...(cartes ? [`${cartes} carte${cartes > 1 ? "s" : ""} « Ruul jamais fini » (Problèmes)`] : []),
    ...(erreurs ? [`${erreurs} envoi${erreurs > 1 ? "s" : ""} en erreur à regarder`] : []),
  ];
  return [
    `Ruul : ${prets} prêts · ${pasPrets} pas prêts (dont ${sansRuul} sans Ruul fini)`,
    `• Emails envoyés : ${emails || "aucun"}`,
    `• Désactivés : ${desactives || "aucun"}`,
    `• Erreurs : ${erreurs}`,
    `• À faire : ${aFaire.length ? aFaire.join(" ; ") : "rien"}`,
  ];
}
