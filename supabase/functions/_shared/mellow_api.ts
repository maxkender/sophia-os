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

/** Connexion (jeton gardé en mémoire de l'instance seulement, jamais en base). */
export async function connecterMellow(): Promise<Session> {
  if (session && session.expire > Date.now() + 60_000) return session;
  const username = Deno.env.get("MELLOW_USERNAME");
  const password = Deno.env.get("MELLOW_PASSWORD");
  if (!username || !password) throw new ErreurMellow("secrets MELLOW_USERNAME / MELLOW_PASSWORD absents");
  const r = await fetch(`${BASE_MELLOW}/login`, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ username, password }),
  }).catch(() => null);
  if (!r) throw new ErreurMellow("Mellow injoignable (réseau)");
  const corps = (await r.json().catch(() => ({}))) as Record<string, unknown>;
  if (!r.ok) throw new ErreurMellow(`connexion refusée (HTTP ${r.status}) ${resumeErreur(corps)}`, r.status);
  if (typeof corps.token !== "string") {
    // Double authentification : Mellow envoie un SMS et renvoie un objet 2FA au lieu du jeton.
    throw new ErreurMellow("double authentification active sur ce compte : un code SMS est demandé à chaque connexion");
  }
  const envCompany = Deno.env.get("MELLOW_COMPANY_ID") ?? null;
  session = { token: corps.token, expire: Date.now() + 55 * 60_000, companyId: envCompany };
  return session;
}

function resumeErreur(corps: Record<string, unknown>): string {
  const m = corps.message ?? corps.error ?? corps.errors ?? corps.title;
  return m ? JSON.stringify(m).slice(0, 300) : "";
}

/** Un appel à l'API Mellow, authentifié. */
export async function appelMellow<T = unknown>(
  methode: "GET" | "POST" | "PUT" | "DELETE",
  chemin: string,
  corps?: unknown,
): Promise<T> {
  const s = await connecterMellow();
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
    const det = donnees && typeof donnees === "object" ? resumeErreur(donnees as Record<string, unknown>) : String(donnees ?? "");
    throw new ErreurMellow(`${methode} ${chemin} : HTTP ${r.status} ${det}`, r.status);
  }
  return donnees as T;
}
