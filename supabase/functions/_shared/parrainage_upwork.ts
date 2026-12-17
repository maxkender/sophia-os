/**
 * 17/12 (Max) : « REFERRALS VIA UPWORK » — un posteur recommande un ami par le lien de son profil Upwork.
 * Ce fichier ne touche ni la base ni le réseau (logique pure, testée dans parrainage_upwork_test.ts) ; il est
 * aussi importé par le dashboard (src/features/parrainageUpwork) pour vérifier le lien avant l'envoi.
 *
 *   1. Dashboard : « Refer a friend on Upwork » → lien du profil, pays, langue, prénom.
 *   2. Soumission (SQL parrainage_upwork_soumettre) : pays ouvert, pas de doublon, lien valide ; ligne dans
 *      creator_referrals (canal « upwork », contact_upwork = lien) et parrainage_upwork (étape « a_verifier »).
 *   3. Passage (upwork { action: "parrainage_upwork" }) : profil relu à l'API, doublons (contrats, invitations,
 *      parrainages), puis invitation sur l'annonce du pays (compte de Max, VIk Studios), 20 par jour au plus.
 *   4. « yes » (ou invitation acceptée) → l'offre standard du pays (tarif de la zone, 4 milestones « Week NN »,
 *      début le lundi). Sans réponse : une seule relance à J+5, puis « expiré ».
 *   5. Bonus du parrain : 10 $ partout (pays prioritaires compris, 17/12), après 2 semaines à 12 posts ou plus.
 *      Brésil : 15 offres par semaine au plus.
 *   6. Interrupteur : réglage parrainage_upwork (actif false, simulation true par défaut).
 */

// ---------------------------------------------------------------------------
// Réglage
// ---------------------------------------------------------------------------

export interface ReglageParrainageUpwork {
  /** Interrupteur général : off → le passage ne fait rien et le bouton est caché (sauf admins et testeurs). */
  actif: boolean;
  /** Simulation : le passage lit et rend son plan, n'écrit RIEN sur Upwork ni dans la base. */
  simulation: boolean;
  max_invitations_jour: number;
  plafond_br_semaine: number;
  /** Jours sans réponse avant l'unique relance. */
  relance_jours: number;
  /** Jours après la relance avant « expiré ». */
  expire_jours: number;
  max_par_mois: number;
  /** 10 $ pour tout parrainage, dans tous les pays (17/12, Max). */
  bonus: number;
  /** L'email « côté Upwork c'est bon » (Upwork + email) : préparé, envoyé seulement si true (et hors simulation). */
  email_actif: boolean;
  /**
   * 1131 : l'offre part-elle par l'API ? false (défaut) : l'API Upwork n'a pas de mutation « offre » côté client
   * (createContractProposal est une opération du freelancer) : l'offre est faite à la main par le HM sur upwork.com
   * (offre directe, sans annonce) ; l'OS la met dans la liste « offres à faire » et voit l'acceptation au contrat.
   */
  offre_auto: boolean;
  /** Posteurs (uuid) qui voient le bouton même éteint (tests). */
  testeurs: string[];
}

export const REGLAGE_DEFAUT: ReglageParrainageUpwork = {
  actif: false,
  simulation: true,
  max_invitations_jour: 20,
  plafond_br_semaine: 15,
  relance_jours: 5,
  expire_jours: 5,
  max_par_mois: 10,
  bonus: 10,
  email_actif: false,
  offre_auto: false,
  testeurs: [],
};

const entier = (v: unknown, defaut: number, min: number, max: number) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= min && n <= max ? Math.floor(n) : defaut;
};

/** Le réglage tel qu'il est en base (jsonb) ; tout ce qui manque ou est illisible prend la valeur prudente. */
export function lireReglage(valeur: unknown): ReglageParrainageUpwork {
  const v = (valeur && typeof valeur === "object" ? valeur : {}) as Record<string, unknown>;
  const liste = (x: unknown, defaut: string[]) => (Array.isArray(x) ? x.map((s) => String(s)) : defaut);
  return {
    actif: v.actif === true,
    // Seul un « false » explicite sort de la simulation.
    simulation: v.simulation !== false,
    max_invitations_jour: entier(v.max_invitations_jour, REGLAGE_DEFAUT.max_invitations_jour, 0, 100),
    plafond_br_semaine: entier(v.plafond_br_semaine, REGLAGE_DEFAUT.plafond_br_semaine, 0, 500),
    relance_jours: entier(v.relance_jours, REGLAGE_DEFAUT.relance_jours, 1, 60),
    expire_jours: entier(v.expire_jours, REGLAGE_DEFAUT.expire_jours, 1, 60),
    max_par_mois: entier(v.max_par_mois, REGLAGE_DEFAUT.max_par_mois, 0, 100),
    bonus: entier(v.bonus, REGLAGE_DEFAUT.bonus, 0, 100),
    email_actif: v.email_actif === true,
    // Seul un « true » explicite fait partir l'offre par l'API (non vérifiée en live, voir 1131).
    offre_auto: v.offre_auto === true,
    testeurs: liste(v.testeurs, []),
  };
}

// ---------------------------------------------------------------------------
// Lien du profil Upwork
// ---------------------------------------------------------------------------

export type LienProfil = { ok: true; cle: string; url: string } | { ok: false; raison: "vide" | "pas_upwork" | "sans_cle" };

/**
 * La clé du profil (« ~01a2b3… », toujours en minuscules) d'un lien Upwork. Formes acceptées :
 * upwork.com/freelancers/~01…, /freelancers/~01…?viewMode=1, /fl/~01…, /o/profiles/users/~01…/,
 * /freelancers/name~01…, avec ou sans https://, www. ou un code de langue, et la clé seule. Les liens
 * « /freelancers/prenom » (sans ~) ne donnent pas la clé : le posteur doit copier le lien du profil.
 */
export function cleDuLien(brut: string | null | undefined): LienProfil {
  const s = String(brut ?? "").trim();
  if (!s) return { ok: false, raison: "vide" };
  const seule = s.match(/^~?(0[0-9a-f]{9,40})$/i);
  if (seule) return construire(seule[1]);
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
  } catch {
    return { ok: false, raison: "pas_upwork" };
  }
  if (!/(^|\.)upwork\.com$/i.test(url.hostname)) return { ok: false, raison: "pas_upwork" };
  const m = decodeURIComponent(url.pathname).match(/~(0[0-9a-f]{9,40})/i)
    ?? decodeURIComponent(url.search).match(/~(0[0-9a-f]{9,40})/i);
  if (!m) return { ok: false, raison: "sans_cle" };
  return construire(m[1]);
}

function construire(cle: string): LienProfil {
  const c = `~${cle.toLowerCase()}`;
  return { ok: true, cle: c, url: `https://www.upwork.com/freelancers/${c}` };
}

// ---------------------------------------------------------------------------
// Textes (en anglais ; jamais « bot », « AI » ou « automatic »)
// ---------------------------------------------------------------------------

const prenomPropre = (p: string | null | undefined, defaut: string) => {
  const x = String(p ?? "").trim().split(/\s+/)[0] ?? "";
  return x ? x.charAt(0).toUpperCase() + x.slice(1) : defaut;
};

/** Le texte de l'invitation (mot pour mot celui de Max). */
export function texteInvitation(prenom: string, prenomParrain: string): string {
  const p = prenomPropre(prenom, "there");
  const q = prenomPropre(prenomParrain, "A friend");
  return `Hi ${p}! ${q} recommended you for a simple TikTok posting job (about 10 minutes a day, paid weekly). Interested? Just reply "yes" and we'll send you the offer.`;
}

/** L'unique relance, 5 jours sans réponse. */
export function texteRelance(prenom: string, prenomParrain: string): string {
  const p = prenomPropre(prenom, "there");
  const q = prenomPropre(prenomParrain, "your friend");
  return `Hi ${p}, just checking in! ${q} recommended you for our TikTok posting job (about 10 minutes a day, paid weekly). Still interested? Reply "yes" and we'll send you the offer.`;
}

/**
 * Upwork + email (17/12, Max) : UN email à l'ami, une fois l'invitation partie : côté Upwork c'est bon, qu'il
 * regarde l'invitation sur Upwork ; s'il n'a rien reçu, qu'il réponde à cet email.
 */
export function emailUpwork(prenom: string, prenomParrain: string): { objet: string; texte: string; html: string } {
  const p = prenomPropre(prenom, "there");
  const q = prenomPropre(prenomParrain, "A friend");
  const lignes = [
    `Hi ${p}!`,
    `${q} recommended you for our TikTok posting job (about 10 minutes a day, paid weekly).`,
    `You're all set on Upwork: we've sent you an invitation there. Open Upwork, reply "yes" to the invitation and we'll send you the offer.`,
    `Didn't get anything on Upwork? Just reply to this email and we'll sort it out.`,
    `See you soon,`,
    `Sophia`,
  ];
  const echap = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return {
    objet: `${q} recommended you: your invitation is on Upwork`,
    texte: lignes.join("\n\n"),
    html: lignes.map((l) => `<p style="margin:0 0 12px">${echap(l)}</p>`).join(""),
  };
}

// ---------------------------------------------------------------------------
// « yes »
// ---------------------------------------------------------------------------

export type Reponse = "oui" | "non" | null;

const sansAccents = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "");

/** Les mots qui disent non (ils passent avant : « not interested », « no thanks »). */
const NON = [
  "no", "nope", "not", "non", "nao", "nein", "nee", "nej", "nei", "nie", "nem", "ne", "hayir", "hayır", "ei", "ochi", "oxi", "όχι", "οχι",
  "ні", "нет", "не", "いいえ", "לא", "아니요", "아니", "不",
];
/** Les mots et expressions qui disent oui (anglais et langues des pays ouverts). */
const OUI = [
  "yes", "yess", "yesss", "yeah", "yea", "yep", "yup", "ya", "sure", "ok", "okay", "okey", "interested", "absolutely", "definitely",
  "of course", "count me in", "i'm in", "im in", "sounds good", "let's do it", "lets do it",
  "sim", "claro", "com certeza", "quero", "tenho interesse", "oui", "ouais", "volontiers", "si", "sí", "vale", "me interesa",
  "ja", "jawohl", "gerne", "klar", "evet", "olur", "tak", "igen", "da", "ναι", "nai", "kylla", "kyllä", "jah", "taip", "jā", "ja",
  "ano", "áno", "jo", "はい", "כן", "네", "예", "是", "好", "da, sigur", "sigur", "certo", "certamente", "sì", "ok!",
];

const echapper = (m: string) => m.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const motif = (mots: string[]) =>
  new RegExp(`(?<![\\p{L}\\p{N}])(${[...new Set(mots.map((m) => sansAccents(m.toLowerCase())))].map(echapper).join("|")})(?![\\p{L}\\p{N}])`, "u");
/** Des « oui » qui contiennent un mot de « non » (« why not », « no problem »). */
const OUI_FORT = ["why not", "no problem", "no problems", "no worries", "por que nao", "pourquoi pas", "warum nicht", "perche no", "neden olmasin"];
const RE_OUI_FORT = motif(OUI_FORT);
const RE_NON = motif(NON);
const RE_OUI = motif(OUI);

/** « Yes! », « sim », « oui », « ok 👍 » → oui ; « no thanks », « not interested » → non ; le reste → null (on attend). */
export function lireReponse(texte: string | null | undefined): Reponse {
  const t = sansAccents(String(texte ?? "").toLowerCase()).replace(/[’`]/g, "'").trim();
  if (!t) return null;
  if (/^(👍|✅|👌|🙌|💪)+$/u.test(t.replace(/\s/g, ""))) return "oui";
  if (RE_OUI_FORT.test(t)) return "oui";
  if (RE_NON.test(t)) return "non";
  if (RE_OUI.test(t)) return "oui";
  return null;
}

/** Statuts d'une invitation (ClientInvitationStatus) : acceptée vaut « yes » ; refusée ou retirée, « non ». */
export function reponseInvitation(statut: string | null | undefined): Reponse {
  const s = String(statut ?? "").toLowerCase();
  if (s === "accepted") return "oui";
  if (["declined", "rejected", "withdrawn", "archived", "invalid"].includes(s)) return "non";
  return null;
}

/** La réponse d'un ami : l'invitation acceptée, ou ses messages (le plus récent qui tranche gagne). */
export function reponseAmi(statutInvitation: string | null | undefined, messages: { texte: string; at?: string | null }[]): Reponse {
  const tries = [...messages].sort((a, b) => String(b.at ?? "").localeCompare(String(a.at ?? "")));
  for (const m of tries) {
    const r = lireReponse(m.texte);
    if (r) return r;
  }
  return reponseInvitation(statutInvitation);
}

// ---------------------------------------------------------------------------
// Plafonds, dates, bonus
// ---------------------------------------------------------------------------

/** Le jour (AAAA-MM-JJ) à Paris. */
export function jourParis(d: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

const ajouter = (jour: string, n: number) => {
  const d = new Date(`${jour}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

const isoJour = (jour: string) => new Date(`${jour}T12:00:00Z`).getUTCDay() || 7;

/** Le lundi de la semaine (Paris) d'une date. */
export function lundiDe(d: Date): string {
  const j = jourParis(d);
  return ajouter(j, 1 - isoJour(j));
}

/** Le lundi qui suit (règle de démarrage : un ami commence toujours un lundi, jamais celui du jour même). */
export function prochainLundi(d: Date): string {
  const j = jourParis(d);
  return ajouter(j, 8 - isoJour(j));
}

/** Combien d'invitations peuvent encore partir aujourd'hui (20 par jour au total, et le budget Upwork du jour). */
export function invitationsPossibles(o: { dejaAujourdhui: number; max: number; budgetUpwork: number | null }): number {
  const reste = Math.max(0, o.max - o.dejaAujourdhui);
  return o.budgetUpwork === null ? reste : Math.min(reste, Math.max(0, o.budgetUpwork));
}

/** Brésil : 15 offres par semaine au plus (les autres attendent la semaine suivante). */
export function offrePossibleBresil(pays: string, offresCetteSemaine: number, plafond: number): boolean {
  return pays.toUpperCase() !== "BR" || offresCetteSemaine < plafond;
}

/** Le bonus du parrain : le même partout (10 $), pays prioritaires compris (17/12, Max). */
export function montantBonus(_pays: string, r: Pick<ReglageParrainageUpwork, "bonus">): number {
  return r.bonus;
}

/**
 * Le bonus est dû quand l'ami a fait 2 semaines (lundi → dimanche, terminées) à 12 posts publiés ou plus ;
 * rend le lundi de la 2e, sinon null. Même règle que la fonction SQL parrainage_semaine_filleul (canal upwork).
 */
export function semaineBonus(postsParSemaine: Record<string, number>, avant: string, o = { semaines: 2, posts: 12 }): string | null {
  const ok = Object.entries(postsParSemaine)
    .filter(([lundi, n]) => n >= o.posts && ajouter(lundi, 7) <= avant)
    .map(([lundi]) => lundi)
    .sort();
  return ok.length >= o.semaines ? ok[o.semaines - 1] : null;
}

const JOUR_MS = 86_400_000;

/** Après une invitation sans réponse : rien, l'unique relance, ou « expiré ». */
export function suiteSansReponse(
  o: { invite_at: string; relance_at: string | null },
  maintenant: Date,
  r: Pick<ReglageParrainageUpwork, "relance_jours" | "expire_jours">,
): "attendre" | "relancer" | "expirer" {
  if (!o.relance_at) return maintenant.getTime() - Date.parse(o.invite_at) >= r.relance_jours * JOUR_MS ? "relancer" : "attendre";
  return maintenant.getTime() - Date.parse(o.relance_at) >= r.expire_jours * JOUR_MS ? "expirer" : "attendre";
}

// ---------------------------------------------------------------------------
// L'offre standard
// ---------------------------------------------------------------------------

/** Le numéro ISO de la semaine d'un lundi. */
export function semaineIso(lundi: string): number {
  const t = new Date(`${lundi}T00:00:00Z`);
  const jour = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - jour);
  const debut = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t.getTime() - debut.getTime()) / JOUR_MS + 1) / 7);
}

export const TITRE_OFFRE = "TikTok Content Posting for Slideshows (about 10 minutes a day)";

export interface OffreStandard {
  titre: string;
  description: string;
  debut: string;
  tarif: number;
  jalons: { description: string; montant: number; echeance: string }[];
}

/**
 * L'offre standard du pays, comme celles des HM (src/_shared/offres.ts) : 4 milestones « Week NN » au tarif de la
 * zone, la 1re pour la semaine de démarrage (le lundi qui suit), échéance le dimanche de chaque semaine.
 */
export function offreStandard(o: { pays: string; nomPays: string; tarif: number; maintenant: Date; titreAnnonce?: string | null }): OffreStandard {
  if (!(o.tarif > 0) || o.tarif > 100) throw new Error(`tarif de la zone invalide (${o.tarif})`);
  const debut = prochainLundi(o.maintenant);
  const jalons = [0, 1, 2, 3].map((i) => {
    const lundi = ajouter(debut, 7 * i);
    return { description: `Week ${semaineIso(lundi)}`, montant: o.tarif, echeance: ajouter(lundi, 6) };
  });
  return {
    titre: (o.titreAnnonce?.trim() || `${TITRE_OFFRE} — ${o.nomPays}`).slice(0, 200),
    description: "Post 2 TikTok slideshows a day on the account we give you (about 10 minutes a day). Paid weekly, one milestone per week.",
    debut,
    tarif: o.tarif,
    jalons,
  };
}

/** Les montants d'Upwork (MoneyInput.amount) : une chaîne en dollars, deux décimales. */
export const montantUpwork = (n: number) => n.toFixed(2);

// deno-lint-ignore no-explicit-any
export function entreeOffre(o: { offre: OffreStandard; equipe: string; client: string; freelancer: string; job: string; room: string | null }): Record<string, any> {
  const budget = o.offre.jalons.reduce((s, j) => s + j.montant, 0);
  return {
    clientTeamId: o.equipe,
    clientPersonId: o.client,
    freelancerId: o.freelancer,
    source: o.room ? { roomId: o.room } : { useClientInfo: true },
    title: o.offre.titre,
    description: o.offre.description,
    deliveryModel: "TALENT_MARKETPLACE",
    jobPostingUid: o.job,
    startDateTime: `${o.offre.debut}T00:00:00Z`,
    offerTerms: {
      milestoneTerms: {
        budget: { amount: montantUpwork(budget), currency: "USD" },
        wholeAmount: false,
        milestones: o.offre.jalons.map((j) => ({
          amount: { amount: montantUpwork(j.montant), currency: "USD" },
          description: j.description,
          dueDate: j.echeance,
        })),
      },
    },
  };
}

// ---------------------------------------------------------------------------
// Requêtes GraphQL (noms vérifiés dans le schéma lu à l'API, table upwork_schema)
// ---------------------------------------------------------------------------

/** Le profil d'une clé « ~01… » : son id (pour l'invitation et l'offre), son prénom et son pays. */
export const REQUETE_PROFIL = `query ProfilParCle($cle: String!) {
  freelancerProfileByProfileKey(profileKey: $cle) {
    firstName fullName
    countryDetails { twoLetterAbbreviation }
    userDetails { id nid name }
  }
}`;

/** Les invitations ouvertes d'une annonce pour ce freelance (doublon). */
export const REQUETE_INVITATIONS = `query InvitationsAnnonce($job: ID!, $freelancers: [ID!]) {
  clientInvitationsActive(jobPostingId: $job, filter: { freelancerIds_any: $freelancers }, pagination: { first: 10 }) {
    totalCount
    edges { node { id statusDetails { status } freelancer { userId } } }
  }
}`;

/** Une invitation : son statut, et la conversation ouverte quand l'ami l'accepte. */
export const REQUETE_INVITATION = `query Invitation($org: ID!, $job: ID!, $id: ID!) {
  clientInvitation(filter: { organizationId_eq: $org, jobPostingId_eq: $job, invitationId_eq: $id }) {
    id
    statusDetails { status }
    acceptanceDetails { room { id } jobProposal { id } }
  }
}`;

/** La conversation à deux avec l'ami (sans la créer). */
export const REQUETE_SALON_AMI = `query SalonAmi($user: ID!, $org: ID!) { oneOnOneRoom(userId: $user, organizationId: $org) { id } }`;

/** Les derniers messages d'une conversation. */
export const REQUETE_MESSAGES = `query Messages($room: ID!) {
  roomStories(filter: { roomId_eq: $room, storyFilter: { pagination: { first: 20 } } }) {
    edges { node { id message createdDateTime user { id } } }
  }
}`;

/** L'annonce : ouverte ? (une annonce pourvue ou annulée refuse les invitations). */
export const REQUETE_ANNONCE = `query Annonce($id: ID!) { jobPosting(jobPostingId: $id) { id info { status } content { title } } }`;

/** L'état d'une offre envoyée (ACTIVE, ACCEPTED, DECLINED, WITHDRAWN, EXPIRED). */
export const REQUETE_OFFRE = `query EtatOffre($id: ID!) { contractProposal(id: $id) { id state } }`;

export const MUTATION_INVITER = `mutation Inviter($input: ClientJobInvitationCreateRequestInput!) {
  createClientJobInvitation(clientJobInvitationCreateRequest: $input)
}`;

export const MUTATION_SALON_AMI = `mutation SalonAmi($user: ID!, $org: ID!) { roomCreate1on1IfNotExists(userId: $user, orgId: $org) { id } }`;

export const MUTATION_OFFRE = `mutation Offre($input: ContractProposalCreateRequest!) { createContractProposal(input: $input) { id } }`;

/** Statuts d'annonce qui refusent une invitation. */
export function annonceFermee(statut: string | null | undefined): boolean {
  return ["CANCELLED", "FILLED", "DRAFT", "DELETED_DRAFT"].includes(String(statut ?? "").toUpperCase());
}

/** L'état d'une offre (ContractProposalStateV2) → ce que devient le parrainage. */
export function suiteOffre(etat: string | null | undefined): "attendre" | "accepte" | "refuse" {
  const s = String(etat ?? "").toUpperCase();
  if (s === "ACCEPTED") return "accepte";
  if (["DECLINED", "WITHDRAWN", "EXPIRED"].includes(s)) return "refuse";
  return "attendre";
}
