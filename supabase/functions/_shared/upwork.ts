/**
 * Upwork (prompt 14, 0386) : ce qui ne dépend ni de Supabase ni du réseau.
 *
 * Adresses relevées dans les SDK officiels d'Upwork (python-upwork-oauth2,
 * node-upwork-oauth2) : la page d'autorisation, l'échange du jeton (secret
 * envoyé dans le corps, `authorizationMethod: 'body'`) et GraphQL. L'en-tête
 * `X-Upwork-API-TenantId` choisit l'organisation (Vik Studios, compte perso,
 * Micabo) ; sans lui, l'organisation par défaut de l'utilisateur.
 */

export const UPWORK_AUTORISATION = "https://www.upwork.com/ab/account-security/oauth2/authorize";
export const UPWORK_JETON = "https://www.upwork.com/api/v3/oauth2/token";
export const UPWORK_GRAPHQL = "https://api.upwork.com/graphql";

/** L'URL de retour déclarée dans la clé Upwork (Callback URL). */
export function urlRetour(supabaseUrl: string): string {
  return `${supabaseUrl.replace(/\/$/, "")}/functions/v1/upwork-callback`;
}

export function urlAutorisation(clientId: string, redirectUri: string, state: string): string {
  const u = new URL(UPWORK_AUTORISATION);
  u.searchParams.set("response_type", "code");
  u.searchParams.set("client_id", clientId);
  u.searchParams.set("redirect_uri", redirectUri);
  u.searchParams.set("state", state);
  return u.toString();
}

/** Le corps de l'échange (code) ou du renouvellement (refresh_token). */
export function corpsJeton(
  o:
    | { type: "code"; code: string; redirectUri: string; clientId: string; clientSecret: string }
    | { type: "refresh"; refreshToken: string; clientId: string; clientSecret: string },
): URLSearchParams {
  const p = new URLSearchParams();
  if (o.type === "code") {
    p.set("grant_type", "authorization_code");
    p.set("code", o.code);
    p.set("redirect_uri", o.redirectUri);
  } else {
    p.set("grant_type", "refresh_token");
    p.set("refresh_token", o.refreshToken);
  }
  p.set("client_id", o.clientId);
  p.set("client_secret", o.clientSecret);
  return p;
}

export interface Jetons {
  access: string;
  refresh: string | null;
  expireAt: string;
  scope: string | null;
}

/** Lit la réponse du serveur de jetons ; lève si elle n'a pas d'access_token. */
// deno-lint-ignore no-explicit-any
export function lireJetons(r: any, maintenant: Date = new Date()): Jetons {
  if (!r || typeof r.access_token !== "string" || !r.access_token) {
    const erreur = r?.error_description ?? r?.error ?? r?.message ?? "réponse sans access_token";
    throw new Error(`jeton Upwork : ${String(erreur).slice(0, 200)}`);
  }
  // Par défaut 24 h (doc Upwork : jeton d'accès valable 24 h).
  const secondes = Number(r.expires_in) > 0 ? Number(r.expires_in) : 86_400;
  return {
    access: r.access_token,
    refresh: typeof r.refresh_token === "string" && r.refresh_token ? r.refresh_token : null,
    expireAt: new Date(maintenant.getTime() + secondes * 1000).toISOString(),
    scope: typeof r.scope === "string" ? r.scope : null,
  };
}

/** À renouveler : expiré, inconnu, ou à moins de 2 h de l'expiration. */
export function aRenouveler(expireAt: string | null, maintenant: Date = new Date()): boolean {
  if (!expireAt) return true;
  return new Date(expireAt).getTime() - maintenant.getTime() < 2 * 3_600_000;
}

/** Une erreur qui vaut un nouvel essai (lecture seulement) : réseau, 429, 5xx. */
export function erreurPassagere(statut: number | null): boolean {
  return statut === null || statut === 429 || statut >= 500;
}

/**
 * Retry-After (prompt 21, B11) : en secondes ou en date HTTP ; borné à 60 s.
 * null : absent ou illisible.
 */
export function attenteRetryAfter(valeur: string | null | undefined, maintenant = Date.now()): number | null {
  if (!valeur) return null;
  const s = Number(valeur.trim());
  const ms = Number.isFinite(s) ? s * 1000 : Date.parse(valeur) - maintenant;
  if (!Number.isFinite(ms) || ms < 0) return null;
  return Math.min(ms, 60_000);
}

/**
 * Lectures seulement : jusqu'à `essais` tentatives, attente doublée à chaque
 * fois (1 s, 2 s, 4 s), ou celle que demande Upwork (Retry-After sur un 429).
 * Une écriture (paiement, message) n'y passe JAMAIS.
 */
export async function avecRetry<T>(
  appel: () => Promise<{ statut: number | null; valeur: T; retryAfter?: string | null }>,
  o: { essais?: number; attenteMs?: number; dormir?: (ms: number) => Promise<void> } = {},
): Promise<{ statut: number | null; valeur: T; essais: number }> {
  const essais = o.essais ?? 3;
  const dormir = o.dormir ?? ((ms: number) => new Promise((r) => setTimeout(r, ms)));
  let attente = o.attenteMs ?? 1000;
  let dernier: { statut: number | null; valeur: T; retryAfter?: string | null } | null = null;
  let n429 = 0;
  for (let i = 1; ; i++) {
    dernier = await appel();
    if (!erreurPassagere(dernier.statut)) return { statut: dernier.statut, valeur: dernier.valeur, essais: i };
    // 10/11 : un 429 (trop d'appels) : 3 nouveaux essais, avec un délai qui augmente (Retry-After s'il est plus long).
    if (dernier.statut === 429) {
      if (n429 >= ATTENTES_429_MS.length) return { statut: dernier.statut, valeur: dernier.valeur, essais: i };
      await dormir(attente429(n429++, dernier.retryAfter));
      continue;
    }
    if (i >= essais) return { statut: dernier.statut, valeur: dernier.valeur, essais: i };
    await dormir(attente);
    attente *= 2;
  }
}

/** 10/11 : les délais avant chaque nouvel essai après un 429 (3 essais de plus). */
export const ATTENTES_429_MS = [5_000, 10_000, 20_000] as const;

/** 10/11 : l'attente avant le n-ième nouvel essai (0, 1, 2) après un 429 : le délai prévu, ou Retry-After s'il est plus long. */
export function attente429(n: number, retryAfter?: string | null): number {
  const prevu = ATTENTES_429_MS[Math.min(n, ATTENTES_429_MS.length - 1)];
  return Math.max(prevu, attenteRetryAfter(retryAfter) ?? 0);
}

/**
 * 10/12 : Upwork signale aussi sa limite dans une réponse HTTP 200, avec une erreur GraphQL
 * (« Rate limit was exceeded for Mutation.endContractByClient »). Rien n'a été fait chez
 * Upwork : on la traite comme un 429 (même attente, mêmes nouveaux essais).
 */
// deno-lint-ignore no-explicit-any
export function limiteDansCorps(valeur: any): boolean {
  const erreurs = Array.isArray(valeur?.errors) ? valeur.errors : [];
  // deno-lint-ignore no-explicit-any
  return erreurs.some((e: any) => /rate limit|too many requests|throttl/i.test(String(e?.message ?? "")));
}

/** Le statut à retenir : 429 quand Upwork refuse pour limite, même sous un HTTP 200. */
// deno-lint-ignore no-explicit-any
export function statutEffectif(statut: number | null, valeur: any): number | null {
  return statut !== null && statut < 300 && limiteDansCorps(valeur) ? 429 : statut;
}

/** 10/11 : au moins 2 secondes entre deux envois de message Upwork. */
export const ESPACEMENT_MESSAGES_MS = 2_000;

/** La requête d'introspection standard de GraphQL (les noms exacts de l'API). */
export const INTROSPECTION = `query Introspection {
  __schema {
    queryType { name }
    mutationType { name }
    types {
      kind name description
      fields(includeDeprecated: true) {
        name description isDeprecated
        args { name description type { kind name ofType { kind name ofType { kind name ofType { kind name } } } } }
        type { kind name ofType { kind name ofType { kind name ofType { kind name } } } }
      }
      inputFields { name description type { kind name ofType { kind name ofType { kind name ofType { kind name } } } } }
      enumValues(includeDeprecated: true) { name }
    }
  }
}`;

/** Les champs racine (requêtes et mutations) d'un schéma lu par introspection. */
// deno-lint-ignore no-explicit-any
export function racinesSchema(schema: any): { requetes: string[]; mutations: string[] } {
  const s = schema?.__schema ?? schema;
  // deno-lint-ignore no-explicit-any
  const types: any[] = s?.types ?? [];
  // deno-lint-ignore no-explicit-any
  const champs = (nom: string | undefined) => (types.find((t) => t.name === nom)?.fields ?? []).map((f: any) => f.name as string);
  return {
    requetes: champs(s?.queryType?.name).sort(),
    mutations: champs(s?.mutationType?.name).sort(),
  };
}

/** Le texte d'une erreur GraphQL (erreurs de la réponse), ou null. */
// deno-lint-ignore no-explicit-any
export function erreurGraphql(r: any): string | null {
  // deno-lint-ignore no-explicit-any
  const e: any[] = Array.isArray(r?.errors) ? r.errors : [];
  if (e.length === 0) return null;
  return e.map((x) => x?.message ?? JSON.stringify(x)).join(" · ").slice(0, 500);
}

/** Pour le journal : la réponse sans les longues listes (au plus ~20 Ko). */
export function abregerPourJournal(valeur: unknown, max = 20_000): unknown {
  const texte = JSON.stringify(valeur ?? null);
  if (texte.length <= max) return valeur ?? null;
  return { abrege: true, taille: texte.length, debut: texte.slice(0, max) };
}

// ---------------------------------------------------------------------------
// Lectures du point 2 (noms vérifiés dans le schéma lu à l'API, 28/10) :
// CurrentOrganization.clientOffers(offerByClientFilter, pagination: Pagination!)
// → ContractOfferConnection { totalCount, edges { node: ContractOfferResult }, pageInfo }.
// ---------------------------------------------------------------------------

/**
 * Sans `milestoneState` : Upwork rend parfois une valeur absente de son propre
 * schéma (« PaidBySystem », 28/10), ce qui vide toute la ligne du contrat.
 */
export function requeteContrats(): string {
  return `query ContratsActifs($pagination: Pagination!) {
  organization {
    id
    name
    clientOffers(offerByClientFilter: { commonFilter: { states_any: [Active] } }, pagination: $pagination) {
      totalCount
      edges {
        cursor
        node {
          id title type state startDateTime
          team { id name }
          freelancer { id name }
          contractDetails { id status }
        }
      }
      pageInfo { endCursor hasNextPage }
    }
  }
}`;
}

/** clientOffers rend 50 lignes au plus par page, même si on en demande plus (testé le 28/10). */
export const TAILLE_PAGE_OFFRES = 50;

/**
 * Le curseur de la page suivante. Upwork laisse `endCursor` vide (testé le
 * 28/10) : on prend alors le `cursor` de la dernière ligne (sa position, « 50 »
 * → la page suivante commence à 51). Null : plus de page.
 */
// deno-lint-ignore no-explicit-any
export function curseurSuivant(offres: any): string | null {
  if (!offres?.pageInfo?.hasNextPage) return null;
  const edges = offres.edges ?? [];
  const dernier = edges.length > 0 ? edges[edges.length - 1]?.cursor : null;
  return offres.pageInfo.endCursor ?? dernier ?? null;
}

/** Les jalons d'un contrat au forfait (contractDetails(id: ID!) → terms.fixedPriceTerms.milestones). */
export const REQUETE_JALONS = `query Jalons($id: ID!) {
  contractDetails(id: $id) {
    id status
    terms { fixedPriceTerms { id fixedAmount { rawValue currency } milestones { id description state sequenceId depositAmount { rawValue currency displayValue } paid { rawValue currency displayValue } dueDateTime } } }
  }
}`;

/** Le statut d'un seul contrat (décisions finales : fermé par le freelance ?). */
export const REQUETE_STATUT_CONTRAT = `query StatutContrat($id: ID!) {
  contractDetails(id: $id) { id status }
}`;

/**
 * 31/10 : la connexion (compte de Max) voit 4 organisations. 2/11 (0510) :
 * l'OS ne lit et n'agit QUE sur « VIk Studios » : accueil, Contracts to link,
 * relances, paie, Who to fund. « Micabo », « Maximilien Kender » (Calyra) et
 * « Louis Kender » sont ignorées : ni lecture, ni posteur, ni message, ni paie, ni carte.
 */
export const ORG_VIK = "2074065383597823773";
export const ORG_MICABO = "1990051114607612379";
export const ORGS_OS: readonly string[] = [ORG_VIK];

export function orgDeLOs(id: string | null | undefined): boolean {
  return Boolean(id) && ORGS_OS.includes(String(id));
}

/**
 * 07/12 (Max, Calyra) : l'OS LIT aussi « Maximilien Kender » (contrats, offres, milestones,
 * conversations) et peut y écrire un message à la main. Il n'y AGIT pas encore : ni accueil,
 * ni relance, ni paie, ni kill, ni liaison automatique (tout cela reste sur ORGS_OS).
 */
export const ORG_MK = "1908160914854122444";
export const ORGS_LECTURE: readonly string[] = [ORG_VIK, ORG_MK];

export function orgLue(id: string | null | undefined): boolean {
  return Boolean(id) && ORGS_LECTURE.includes(String(id));
}

/**
 * 09/12 (Max) : l'ACCUEIL (posteur, bienvenue, cohorte, étapes et relances de recrue) se fait sur VIk Studios
 * et, sur « Maximilien Kender », seulement pour les NOUVEAUX contrats à prix fixe qui commencent à partir du
 * réglage accueil_mk_depuis (les HM recrutent sur ce compte depuis le 09/12). Les contrats MK déjà en place
 * (HM à l'heure, créateurs Calyra migrés) ne sont jamais accueillis ni relancés. Paie, bonus, kill : inchangés
 * (ORGS_OS). Même règle que la fonction SQL org_os_accueil (migration 1038).
 */
export function accueilOs(
  c: { organisation_id: string | null | undefined; debut_at: string | null | undefined; type: string | null | undefined },
  mkDepuis: string | null | undefined,
): boolean {
  if (orgDeLOs(c.organisation_id)) return true;
  if (String(c.organisation_id ?? "") !== ORG_MK) return false;
  if (c.type === "Hourly" || !mkDepuis || !c.debut_at) return false;
  const debut = Date.parse(c.debut_at);
  const depuis = Date.parse(mkDepuis);
  return Number.isFinite(debut) && Number.isFinite(depuis) && debut >= depuis;
}

/** La date du réglage accueil_mk_depuis (jsonb : une chaîne ISO), null s'il n'est pas posé. */
export function lireMkDepuis(valeur: unknown): string | null {
  return typeof valeur === "string" && valeur ? valeur : null;
}

/**
 * 09/12 (Max : « oui il faut on a pas le choix ») : la PAIE de l'OS (milestones, paiement, kill, fermeture)
 * se fait sur VIk Studios et, sur « Maximilien Kender », seulement quand Max a allumé le réglage
 * paie_mk_active (éteint par défaut). Éteint : l'aperçu et la simulation montrent le plan, rien ne part.
 * Bonus et parrainage restent sur VIk seul.
 */
export function orgPaieOs(id: string | null | undefined, mkActive: boolean): boolean {
  return orgDeLOs(id) || (mkActive && String(id ?? "") === ORG_MK);
}

/** Le réglage paie_mk_active (jsonb) : allumé seulement s'il vaut true. */
export function lirePaieMkActive(valeur: unknown): boolean {
  return valeur === true || valeur === "true";
}

export const RAISON_PAIE_MK_ETEINTE = "paie MK éteinte (réglage paie_mk_active) : plan seulement, rien ne part";

/**
 * Les écritures Upwork de la paie (milestones, paiement, bonus, kill, fermeture) : refusées sur MK tant que
 * paie_mk_active est éteint, même si un chemin oublie de vérifier. Les messages passent toujours, et la
 * création à la main d'une milestone non financée (« jalon_creer ») aussi : aucun argent n'en part.
 */
const ECRITURES_DE_PAIE = /^(paie_|plan_paie_|kill_|fermer_|aligner_|decalage_|bonus_|fin_|inactif_|sans_posteur_|test_fermeture_)/;
export function ecritureDePaie(action: string): boolean {
  return ECRITURES_DE_PAIE.test(action);
}

/** Fin d'un contrat : la date et qui l'a terminé (le freelance ou nous). Lecture seule. */
export const REQUETE_FIN_CONTRAT = `query FinContrat($id: ID!) {
  contractDetails(id: $id) { id status endDate freelancer { id } endedBy { id name } }
}`;

/** « freelance » si celui qui a terminé est le freelance, « nous » sinon (inconnu : « nous »). */
// deno-lint-ignore no-explicit-any
export function lireFinContrat(c: any): { fin: string | null; par: "freelance" | "nous" } {
  const fin = c?.endDate ? new Date(isNaN(Number(c.endDate)) ? c.endDate : Number(c.endDate)) : null;
  const freelance = c?.freelancer?.id ? String(c.freelancer.id) : null;
  const termine = c?.endedBy?.id ? String(c.endedBy.id) : null;
  return {
    fin: fin && !isNaN(fin.getTime()) ? fin.toISOString().slice(0, 10) : null,
    par: freelance && termine && freelance === termine ? "freelance" : "nous",
  };
}

/**
 * Le contrat est-il fermé ? Seulement un statut lu et clairement terminé :
 * actif, en pause, suspendu ou vide → non (jamais de désactivation sur un doute).
 */
export function contratFerme(statut: string | null | undefined): boolean {
  const s = String(statut ?? "").trim().toUpperCase();
  if (!s || s === "ACTIVE" || s.includes("PAUS") || s.includes("SUSPEND") || s.includes("PENDING")) return false;
  return s.includes("CLOS") || s.includes("END") || s.includes("TERMINAT") || s.includes("CANCEL");
}

/** Une milestone financée et pas encore payée (MilestoneState, schéma lu le 28/10). */
export const ETATS_FINANCES = ["Active", "Submitted", "Rejected"];

export interface JalonAApprouver {
  jalon_id: string | null;
  nom: string | null;
  montant: number | null;
  etat: string | null;
  sequence: number | null;
  /** Combien de milestones financées et non payées (plus d'une : à vérifier). */
  nb_finances: number;
}

/**
 * La milestone à approuver (chantier du 28 oct., F1) : la PREMIÈRE financée et
 * pas encore payée du contrat (plus petit sequenceId), quel que soit son nom.
 * Aucune : tout à null.
 */
// deno-lint-ignore no-explicit-any
export function jalonAApprouver(contractDetails: any): JalonAApprouver {
  // deno-lint-ignore no-explicit-any
  const jalons: any[] = (contractDetails?.terms?.fixedPriceTerms ?? []).flatMap((t: any) => t?.milestones ?? []);
  const finances = jalons
    .filter((m) => ETATS_FINANCES.includes(m?.state))
    .sort((a, b) => Number(a?.sequenceId ?? 0) - Number(b?.sequenceId ?? 0));
  const m = finances[0];
  // rawValue est en centimes (« 1500 » = 15 $, vérifié le 28/10) ; displayValue en dollars (« 15.00 »).
  const brut = m?.depositAmount;
  const montant = brut?.displayValue !== undefined && brut?.displayValue !== null
    ? Number(String(brut.displayValue).replace(/[^0-9.]/g, ""))
    : brut?.rawValue !== undefined ? Number(brut.rawValue) / 100 : NaN;
  return {
    jalon_id: m?.id ? String(m.id) : null,
    nom: m?.description?.trim() || null,
    montant: Number.isFinite(montant) ? montant : null,
    etat: m?.state ?? null,
    sequence: m?.sequenceId !== undefined && m?.sequenceId !== null ? Number(m.sequenceId) : null,
    nb_finances: finances.length,
  };
}

/**
 * Prompt 14, point 3 : les ÉCRITURES de la paie (noms et types vérifiés dans
 * le schéma lu à l'API le 28/10). Montants en centimes (« 1000 » = 10 $).
 * Jamais de nouvel essai automatique.
 * - approveMilestone(input: ApproveMilestoneInput! { id, paidAmount!,
 *   paymentComment, underpaymentReason }) → Milestone ;
 * - createMilestoneV2(input: CreateMilestoneInput! { contractId, description,
 *   depositAmount }) → Milestone ;
 * - editMilestone(input: EditMilestoneInput { id!, description, depositAmount }) ;
 * - activateMilestone(input: ActivateMilestoneInput { id!, message }) : la doc
 *   dit qu'hors compte « enterprise », Upwork ouvre un paiement (checkout) et
 *   ne finance qu'après : l'état est relu, jamais supposé.
 */
export const MUTATION_APPROUVER = `mutation Approuver($input: ApproveMilestoneInput!) { approveMilestone(input: $input) { id state } }`;
export const MUTATION_CREER_JALON = `mutation CreerJalon($input: CreateMilestoneInput!) { createMilestoneV2(input: $input) { id state } }`;
export const MUTATION_EDITER_JALON = `mutation EditerJalon($input: EditMilestoneInput) { editMilestone(input: $input) { id state } }`;
export const MUTATION_FINANCER_JALON = `mutation FinancerJalon($input: ActivateMilestoneInput) { activateMilestone(input: $input) { id state } }`;

/** La conversation d'un contrat (contractRoom(contractId: ID!)), lecture seule. */
export const REQUETE_SALON = `query Salon($id: ID!) { contractRoom(contractId: $id) { id roomName roomType } }`;

/**
 * Un message dans une conversation (prompt 17) : createRoomStoryV2(input:
 * RoomStoryCreateInputV2! { roomId, message }) → RoomStory { id }. Noms
 * vérifiés dans le schéma lu à l'API (28/10). Une écriture : jamais de retry.
 */
export const MUTATION_MESSAGE = `mutation Message($input: RoomStoryCreateInputV2!) { createRoomStoryV2(input: $input) { id } }`;

export interface ContratLu {
  offre_id: string;
  contrat_id: string | null;
  titre: string | null;
  type: string | null;
  etat: string | null;
  jalon_etat: string | null;
  debut_at: string | null;
  freelancer_id: string | null;
  freelancer_nom: string | null;
  freelancer_pays: string | null;
  equipe_id: string | null;
  equipe_nom: string | null;
}

// deno-lint-ignore no-explicit-any
export function lireContrat(node: any): ContratLu {
  const debut = node?.startDateTime ? new Date(isNaN(Number(node.startDateTime)) ? node.startDateTime : Number(node.startDateTime)) : null;
  return {
    offre_id: String(node?.id ?? ""),
    contrat_id: node?.contractDetails?.id ? String(node.contractDetails.id) : null,
    titre: node?.title ?? null,
    type: node?.type ?? null,
    etat: node?.state ?? null,
    jalon_etat: node?.milestoneState ?? null,
    debut_at: debut && !isNaN(debut.getTime()) ? debut.toISOString() : null,
    freelancer_id: node?.freelancer?.id ? String(node.freelancer.id) : null,
    freelancer_nom: node?.freelancer?.name ?? null,
    freelancer_pays: node?.freelancer?.freelancerProfile?.countryDetails?.twoLetterAbbreviation ?? null,
    equipe_id: node?.team?.id ? String(node.team.id) : null,
    equipe_nom: node?.team?.name ?? null,
  };
}
