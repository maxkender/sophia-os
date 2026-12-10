/**
 * Suivi Mellow des posteurs (03/12), la partie sans réseau ni base (testable) : ce que la fonction mellow (action
 * « sync ») et le webhook mellow-webhook écrivent dans mellow_posteurs, et quand un posteur est « prêt » à être payé.
 *
 * Prêt = inscrit chez Mellow + un moyen de paiement utilisable (carte vérifiée,
 * ou compte bancaire vérifié) + pas de blocage connu (relevé par check-task-requirements au moment de payer).
 * pret_at garde la PREMIÈRE fois où le posteur a été prêt (jamais effacé : la paie s'en sert comme repère).
 */

/** Mellow renvoie ses drapeaux tantôt en booléen, tantôt en 0/1 (emailConfirmationStatus, phoneConfirmationStatus). */
export function estVrai(v: unknown): boolean {
  return v === true || v === 1 || v === "1" || v === "true";
}

/** Un freelance tel que le rendent GET /customer/freelancers et GET /customer/freelancer-by-email/{email}. */
export interface FreelanceMellow {
  id: number;
  uuid: string;
  email: string;
  isRegistered?: boolean | number;
  isVerified?: boolean | number;
  emailConfirmationStatus?: boolean | number;
  phoneConfirmationStatus?: boolean | number;
  inviteSentAt?: string | null;
  registerDate?: string | null;
}

interface MoyenBrut {
  status?: number | string | null;
}

/** GET /customer/freelancers/payout-endpoints : cartes, comptes bancaires (« ibans », parfois « iban »), e-wallets. */
export interface MoyensPaiement {
  cards?: MoyenBrut[] | null;
  ibans?: MoyenBrut[] | null;
  iban?: MoyenBrut[] | null;
  wallets?: MoyenBrut[] | null;
}

/** Statuts Mellow : carte 4 = ajoutée et vérifiée (1 = liaison commencée, 3 = bloquée, 7 = supprimée) ;
 * compte bancaire 1 = ajouté et vérifié (3 = pas encore vérifié, 2 = supprimé). */
export const CARTE_VERIFIEE = 4;
export const COMPTE_VERIFIE = 1;

export function lireMoyens(m: MoyensPaiement | null | undefined): { carte: boolean; moyen_paiement: boolean } {
  const carte = (m?.cards ?? []).some((c) => Number(c?.status) === CARTE_VERIFIEE);
  const compte = [...(m?.ibans ?? []), ...(m?.iban ?? [])].some((c) => Number(c?.status) === COMPTE_VERIFIE);
  return { carte, moyen_paiement: carte || compte };
}

/** Infos fiscales (GET /customer/freelancers/tax-info/{id}) : complètes dès que le pays de résidence fiscale est donné. */
export function profilComplet(t: { taxResidenceCountry?: string | null } | null | undefined): boolean {
  return typeof t?.taxResidenceCountry === "string" && t.taxResidenceCountry.trim().length > 0;
}

export interface EtatSuivi {
  inscrit?: boolean | null;
  profil_complet?: boolean | null;
  moyen_paiement?: boolean | null;
  blocages?: unknown;
  pret_at?: string | null;
}

export function calculerPret(e: EtatSuivi): boolean {
  const bloque = Array.isArray(e.blocages) && e.blocages.length > 0;
  // 09/12 (Sanja, Mia) : plus de profil_complet ici. L'API Mellow ne rend pas toujours le pays fiscal alors que Mellow
  // dit au posteur que tout est bon ; c'est Mellow qui décide au moment de payer (check-task-requirements).
  return e.inscrit === true && e.moyen_paiement === true && !bloque;
}

/** pret et pret_at à écrire pour l'état fusionné (ancien + nouveau) d'une ligne. */
export function champsPret(e: EtatSuivi, maintenant = new Date()): { pret: boolean; pret_at?: string } {
  const pret = calculerPret(e);
  return pret && !e.pret_at ? { pret, pret_at: maintenant.toISOString() } : { pret };
}

/** Les champs lus sur la liste des freelances (sans appel de plus). */
export function champsListe(f: FreelanceMellow): Record<string, unknown> {
  return {
    freelancer_id: f.id,
    freelancer_uuid: f.uuid,
    inscrit: estVrai(f.isRegistered),
    verifie: estVrai(f.isVerified),
    email_confirme: estVrai(f.emailConfirmationStatus),
    tel_confirme: estVrai(f.phoneConfirmationStatus),
    mellow_invite_at: dateMellow(f.inviteSentAt),
  };
}

/** « 2024-01-31 12:46:53 » (heure de Mellow, prise pour UTC) → ISO ; null si illisible. */
export function dateMellow(v: string | null | undefined): string | null {
  if (!v) return null;
  const d = new Date(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2})?$/.test(v) ? `${v.replace(" ", "T")}Z` : v);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/**
 * Les appels de détail à faire pour une ligne suivie (infos fiscales, moyens de paiement) : seulement pour un inscrit,
 * et seulement ce qui n'est pas encore acquis (un retrait de carte arrive par le webhook, qui remet moyen_paiement à faux).
 */
export function detailsAFaire(inscrit: boolean, actuel: { profil_complet?: boolean | null; moyen_paiement?: boolean | null }) {
  return { fiscal: inscrit && actuel.profil_complet !== true, moyens: inscrit && actuel.moyen_paiement !== true };
}

/** 04/12 : les candidats éligibles qui ne sont pas dans la fenêtre récente (un compte, pour l'aperçu de l'invitation). */
export function compterPlusAnciens(tous: { poster_id: string }[], recents: { poster_id: string }[]): number {
  const r = new Set(recents.map((c) => c.poster_id));
  return new Set(tous.map((c) => c.poster_id).filter((id) => !r.has(id))).size;
}

/** Des blocages connus (check-task-requirements) : une liste non vide. */
export function aDesBlocages(b: unknown): boolean {
  return Array.isArray(b) && b.length > 0;
}

/**
 * 04/12 : un freelance tel que le rend GET /customer/freelancer-by-email/{email} (l'id y est parfois nommé
 * freelancerId) ; null s'il manque l'id ou l'uuid.
 */
export function normaliserFreelance(x: unknown): FreelanceMellow | null {
  if (!x || typeof x !== "object") return null;
  const o = x as Record<string, unknown>;
  const id = Number(o.id ?? o.freelancerId);
  const uuid = typeof o.uuid === "string" && o.uuid ? o.uuid : null;
  if (!Number.isInteger(id) || id <= 0 || !uuid) return null;
  return { ...(o as unknown as FreelanceMellow), id, uuid, email: typeof o.email === "string" ? o.email : "" };
}

export interface ListeFreelances {
  parEmail: Map<string, FreelanceMellow>;
  parUuid: Map<string, FreelanceMellow>;
  parId: Map<number, FreelanceMellow>;
}

export function indexerFreelances(tous: FreelanceMellow[]): ListeFreelances {
  return {
    parEmail: new Map(tous.map((f) => [String(f.email).toLowerCase(), f])),
    parUuid: new Map(tous.filter((f) => f.uuid).map((f) => [String(f.uuid).toLowerCase(), f])),
    parId: new Map(tous.filter((f) => f.id).map((f) => [Number(f.id), f])),
  };
}

/**
 * 04/12 : le freelance Mellow d'une ligne suivie, dans la liste lue : par email, sinon par uuid ou id déjà connus
 * (l'email a pu changer chez Mellow) ; null s'il n'y est pas.
 */
export function trouverFreelance(
  m: { email?: string | null; freelancer_uuid?: string | null; freelancer_id?: number | null },
  liste: ListeFreelances,
): FreelanceMellow | null {
  return liste.parEmail.get(String(m.email ?? "").toLowerCase()) ??
    (m.freelancer_uuid ? liste.parUuid.get(String(m.freelancer_uuid).toLowerCase()) : undefined) ??
    (m.freelancer_id ? liste.parId.get(Number(m.freelancer_id)) : undefined) ?? null;
}

/** 04/12 : rattaché (uuid connu) mais jamais trouvé dans la liste (lu_at nul) : à chercher par email chez Mellow. */
export function aChercherParEmail(m: { email?: string | null; freelancer_uuid?: string | null; lu_at?: string | null }): boolean {
  return !!m.freelancer_uuid && !m.lu_at && !!String(m.email ?? "").trim();
}

/**
 * 04/12 : l'ordre des lectures de détail de la sync (le plafond par passage laissait toujours les mêmes de côté) :
 * jamais relus d'abord (moyens_lu_at nul), puis les plus anciennement relus. La sync pose moyens_lu_at à chaque passage
 * de détail sur la ligne (moyens, infos fiscales ou blocages) : chacun passe à son tour. Tri stable.
 */
export function prioriserDetails<T extends { moyens_lu_at?: string | null }>(lignes: T[]): T[] {
  const cle = (l: T) => {
    const t = l.moyens_lu_at ? Date.parse(l.moyens_lu_at) : NaN;
    return Number.isFinite(t) ? t : -Infinity;
  };
  return lignes.map((l, i) => ({ l, i })).sort((a, b) => (cle(a.l) - cle(b.l)) || (a.i - b.i)).map((x) => x.l);
}
