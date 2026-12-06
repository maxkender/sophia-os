/**
 * Mellow (my.mellow.io) — 03/12 (Max) : remplace Ruul pour la paie. Authentification JWT :
 * POST /api/login { username, password } → { token, refreshToken } (jeton 60 min, refresh 40 jours).
 * Les identifiants restent dans les secrets MELLOW_USERNAME / MELLOW_PASSWORD (l'email et le mot de passe
 * de connexion à Mellow) ; ni eux ni le jeton n'apparaissent jamais dans une réponse ou un log.
 */
export const BASE_MELLOW = "https://my.mellow.io/api";

export class ErreurMellow extends Error {
  constructor(message: string, readonly statut: number | null = null) {
    super(message);
  }
}

interface Session {
  token: string;
  expire: number;
  companyId: string | null;
}

let session: Session | null = null;

/** Lecture / écriture du jeton de renouvellement (chiffré dans Vault, migration 0924). */
export interface CoffreMellow {
  lire(): Promise<string | null>;
  ecrire(token: string): Promise<void>;
}

async function posterAuth(chemin: string, corps: unknown): Promise<{ r: Response | null; corps: Record<string, unknown> }> {
  const r = await fetch(`${BASE_MELLOW}${chemin}`, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify(corps),
  }).catch(() => null);
  return { r, corps: r ? ((await r.json().catch(() => ({}))) as Record<string, unknown>) : {} };
}

async function garder(coffre: CoffreMellow | undefined, corps: Record<string, unknown>): Promise<Session> {
  const refresh = corps.refreshToken ?? corps.refresh_token;
  if (coffre && typeof refresh === "string") await coffre.ecrire(refresh);
  else if (coffre) console.warn(`mellow : pas de jeton de renouvellement dans la réponse (champs : ${Object.keys(corps).join(",")})`);
  session = { token: String(corps.token), expire: Date.now() + 55 * 60_000, companyId: Deno.env.get("MELLOW_COMPANY_ID") ?? null };
  return session;
}

/**
 * Connexion (jeton d'accès en mémoire de l'instance seulement). Ordre : jeton encore valable → jeton de
 * renouvellement du coffre (POST /token/refresh, sans SMS) → identifiants (+ code SMS s'il est donné).
 */
export async function connecterMellow(coffre?: CoffreMellow, code?: string): Promise<Session> {
  if (!code && session && session.expire > Date.now() + 60_000) return session;
  if (!code && coffre) {
    const refresh = await coffre.lire();
    if (refresh) {
      const { r, corps } = await posterAuth("/token/refresh", { refreshToken: refresh });
      if (r?.ok && typeof corps.token === "string") return await garder(coffre, corps);
      // 03/12 : Mellow change le jeton de renouvellement à chaque usage. Si une autre instance vient de le
      // changer, celui qu'on a lu est périmé : on relit le coffre une fois et on réessaie, avant tout SMS.
      const relu = await coffre.lire();
      if (relu && relu !== refresh) {
        const essai = await posterAuth("/token/refresh", { refreshToken: relu });
        if (essai.r?.ok && typeof essai.corps.token === "string") return await garder(coffre, essai.corps);
      }
      // 03/12 : le renouvellement a échoué une fois sans trace. On note le statut et les NOMS des champs reçus
      // (jamais leurs valeurs), pour comprendre pourquoi Mellow redemande un code SMS.
      console.warn(`mellow : /token/refresh refusé (HTTP ${r?.status ?? "réseau"}), champs : ${Object.keys(corps).join(",")} ${resumeErreur(corps)}`);
    } else {
      console.warn("mellow : aucun jeton de renouvellement dans le coffre");
    }
  }
  const username = Deno.env.get("MELLOW_USERNAME");
  const password = Deno.env.get("MELLOW_PASSWORD");
  if (!username || !password) throw new ErreurMellow("secrets MELLOW_USERNAME / MELLOW_PASSWORD absents");
  const { r, corps } = await posterAuth("/login", code ? { username, password, code } : { username, password });
  if (!r) throw new ErreurMellow("Mellow injoignable (réseau)");
  if (!r.ok) throw new ErreurMellow(`connexion refusée (HTTP ${r.status}) ${resumeErreur(corps)}`, r.status);
  if (typeof corps.token !== "string") {
    // Double authentification : Mellow envoie un SMS et renvoie un objet 2FA au lieu du jeton.
    throw new ErreurMellow("double authentification : code SMS envoyé, relancer avec { action: \"code\", code }");
  }
  return await garder(coffre, corps);
}

/**
 * 03/12 : teste le seul renouvellement (POST /token/refresh) sans jamais retomber sur /login, donc sans SMS.
 * Renvoie le statut et les NOMS des champs reçus (jamais les valeurs) ; garde le nouveau jeton s'il y en a un.
 */
export async function testerRenouvellement(coffre: CoffreMellow): Promise<Record<string, unknown>> {
  const refresh = await coffre.lire();
  if (!refresh) return { ok: false, raison: "aucun jeton de renouvellement dans le coffre" };
  const { r, corps } = await posterAuth("/token/refresh", { refreshToken: refresh });
  const champs = Object.keys(corps);
  if (r?.ok && typeof corps.token === "string") {
    await garder(coffre, corps);
    return { ok: true, statut: r.status, champs, nouveau_jeton_garde: typeof (corps.refreshToken ?? corps.refresh_token) === "string" };
  }
  return { ok: false, statut: r?.status ?? null, champs, erreur: resumeErreur(corps) };
}

function resumeErreur(corps: Record<string, unknown>): string {
  const m = corps.message ?? corps.error ?? corps.errors ?? corps.title;
  return m ? JSON.stringify(m).slice(0, 300) : "";
}

/**
 * 05/12 : le détail d'une erreur de l'API Mellow (jamais d'une connexion : pas de jeton dans ces corps). Le 03/12, trois
 * invitations ont fini en « HTTP 422 » sans rien d'autre : le corps n'avait ni message, ni error, ni errors, ni title.
 * On lit aussi detail / violations / fields, sinon un extrait du corps ; un corps vide est dit tel quel.
 */
export function detailErreurApi(donnees: unknown): string {
  if (donnees == null || donnees === "") return "(corps vide)";
  if (typeof donnees !== "object") return String(donnees).slice(0, 300);
  const o = donnees as Record<string, unknown>;
  const connu = resumeErreur(o);
  if (connu) return connu;
  const autre = o.detail ?? o.violations ?? o.fields ?? o.data;
  if (autre) return JSON.stringify(autre).slice(0, 300);
  const brut = JSON.stringify(o);
  return brut === "{}" || brut === "[]" ? "(corps vide)" : brut.slice(0, 300);
}

/**
 * 05/12 : l'erreur d'une invitation à une adresse que Mellow connaît peut-être déjà (« email already exists », ou un 422
 * muet comme le 03/12) : on la cherche alors par GET /customer/freelancer-by-email (lecture seule).
 */
export function peutEtreAdresseConnue(message: string): boolean {
  return /already|exist|HTTP 422 (\(corps vide\)|$)/i.test(message.trim());
}

/** Un appel à l'API Mellow, authentifié. */
export async function appelMellow<T = unknown>(
  methode: "GET" | "POST" | "PUT" | "DELETE",
  chemin: string,
  corps?: unknown,
  coffre?: CoffreMellow,
): Promise<T> {
  const s = await connecterMellow(coffre);
  const headers: Record<string, string> = { authorization: `Bearer ${s.token}`, accept: "application/json" };
  if (s.companyId) headers["x-company-id"] = s.companyId;
  if (corps !== undefined) headers["content-type"] = "application/json";
  const r = await fetch(`${BASE_MELLOW}${chemin}`, {
    method: methode,
    headers,
    body: corps === undefined ? undefined : JSON.stringify(corps),
  }).catch(() => null);
  if (!r) throw new ErreurMellow(`${methode} ${chemin} : réseau`);
  if (r.status === 401) session = null;
  const texte = await r.text();
  let donnees: unknown = null;
  try {
    donnees = texte ? JSON.parse(texte) : null;
  } catch {
    donnees = texte.slice(0, 300);
  }
  if (!r.ok) {
    throw new ErreurMellow(`${methode} ${chemin} : HTTP ${r.status} ${detailErreurApi(donnees)}`, r.status);
  }
  return donnees as T;
}
