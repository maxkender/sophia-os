/**
 * 09/12 (Max : « oui vas y pour le lead ») : l'événement « Lead » du pixel Meta « Sophia Recrutement » envoyé aussi
 * par l'API Conversions (CAPI), côté serveur, pour que Meta optimise sur de vrais candidats : seulement quand le code
 * reçu par email est vérifié, pour un pays ouvert. Le navigateur envoie le même Lead (même event_id = l'id de la
 * candidature) : Meta dédoublonne.
 *
 * Données personnelles : jamais en clair, hachées en SHA-256 après normalisation (règles de Meta). Le jeton
 * (META_CAPI_TOKEN, secret de la fonction) n'est jamais journalisé ; sans jeton, rien ne part (un seul log).
 * Un échec CAPI ne bloque jamais le parcours : délai court, erreurs journalisées, jamais d'exception.
 */
import { GRAPH } from "./whatsapp.ts";

export const PIXEL_RECRUTEMENT = "1755822698850602";
export const URL_CAPI = `${GRAPH}/${PIXEL_RECRUTEMENT}/events`;
export const DELAI_CAPI_MS = 4000;

export async function sha256(texte: string): Promise<string> {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texte));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Email : sans espaces, en minuscules. */
export const normaliserEmail = (s: string | null | undefined): string => String(s ?? "").trim().toLowerCase();
/** Téléphone : chiffres seulement, indicatif compris, sans « + » ni zéros de tête (« +33 6 12… » → « 33612… »). */
export const normaliserTelephone = (s: string | null | undefined): string =>
  String(s ?? "").replace(/\D/g, "").replace(/^0+/, "");
/** Prénom / nom : minuscules, sans espaces ni ponctuation (les lettres accentuées restent, UTF-8). */
export const normaliserNom = (s: string | null | undefined): string =>
  String(s ?? "").trim().toLowerCase().replace(/[\s\p{P}\p{S}]/gu, "");
/** Pays : code ISO à deux lettres en minuscules. */
export const normaliserPays = (s: string | null | undefined): string => {
  const p = String(s ?? "").trim().toLowerCase();
  return /^[a-z]{2}$/.test(p) ? p : "";
};

/**
 * Le cookie `_fbc` : celui du navigateur s'il est bien formé, sinon reconstruit depuis le fbclid gardé avec la
 * candidature (`fb.1.<horodatage du clic en ms>.<fbclid>`, l'horodatage = la capture de la provenance).
 */
export function fbcDe(fbcNavigateur: unknown, source: Record<string, string> | null | undefined, maintenant = new Date()): string | null {
  if (typeof fbcNavigateur === "string" && /^fb\.\d\.\d+\..+/.test(fbcNavigateur) && fbcNavigateur.length <= 500) return fbcNavigateur;
  const fbclid = source?.fbclid?.trim();
  if (!fbclid) return null;
  const at = source?.at ? Date.parse(source.at) : NaN;
  return `fb.1.${Number.isFinite(at) ? at : maintenant.getTime()}.${fbclid}`;
}

/** Le cookie `_fbp` du navigateur, s'il est bien formé. */
export function fbpDe(v: unknown): string | null {
  return typeof v === "string" && /^fb\.\d\.\d+\.\d+/.test(v) && v.length <= 200 ? v : null;
}

/** L'adresse de la page envoyée par le navigateur, seulement sur le domaine de Join ; sinon l'adresse de Join. */
export function urlSource(v: unknown, joinUrl: string): string {
  try {
    const u = new URL(String(v ?? ""));
    if (u.origin === new URL(joinUrl).origin) return `${u.origin}${u.pathname}`;
  } catch {
    // adresse absente ou illisible
  }
  return joinUrl;
}

export interface LeadCandidat {
  /** L'id de la candidature : l'event_id partagé avec le pixel (dédoublonnage). */
  id: string;
  email: string;
  whatsapp_e164?: string | null;
  prenom?: string | null;
  nom?: string | null;
  pays?: string | null;
  source?: Record<string, string> | null;
}

export interface ContexteLead {
  ip?: string | null;
  userAgent?: string | null;
  fbp?: unknown;
  fbc?: unknown;
  page?: unknown;
  joinUrl: string;
  maintenant?: Date;
  testEventCode?: string | null;
}

/** Le corps de l'appel CAPI pour un Lead (données personnelles hachées, champs vides omis). */
export async function corpsLead(c: LeadCandidat, ctx: ContexteLead): Promise<Record<string, unknown>> {
  const maintenant = ctx.maintenant ?? new Date();
  const hache = async (v: string) => (v ? [await sha256(v)] : undefined);
  const user_data: Record<string, unknown> = {
    em: await hache(normaliserEmail(c.email)),
    ph: await hache(normaliserTelephone(c.whatsapp_e164)),
    fn: await hache(normaliserNom(c.prenom)),
    ln: await hache(normaliserNom(c.nom)),
    country: await hache(normaliserPays(c.pays)),
    external_id: await hache(c.id),
    client_ip_address: ctx.ip || undefined,
    client_user_agent: ctx.userAgent ? ctx.userAgent.slice(0, 500) : undefined,
    fbc: fbcDe(ctx.fbc, c.source, maintenant) ?? undefined,
    fbp: fbpDe(ctx.fbp) ?? undefined,
  };
  for (const k of Object.keys(user_data)) if (user_data[k] === undefined) delete user_data[k];
  return {
    data: [{
      event_name: "Lead",
      event_time: Math.floor(maintenant.getTime() / 1000),
      event_id: c.id,
      action_source: "website",
      event_source_url: urlSource(ctx.page, ctx.joinUrl),
      user_data,
      custom_data: { content_category: "candidature", pays: c.pays ?? "" },
    }],
    ...(ctx.testEventCode ? { test_event_code: ctx.testEventCode } : {}),
  };
}

let absenceJournalisee = false;

export type ResultatCapi = "envoye" | "sans_jeton" | "erreur";

/**
 * Envoie le Lead à Meta. Ne lève jamais : sans jeton, rien ne part (journalisé une fois) ; une erreur ou un délai
 * dépassé est journalisé. `fetchFn` et `token` sont injectables pour les tests.
 */
export async function envoyerLeadCapi(
  c: LeadCandidat,
  ctx: ContexteLead,
  opts: { token?: string | null; fetchFn?: typeof fetch; delaiMs?: number } = {},
): Promise<ResultatCapi> {
  const token = opts.token !== undefined ? opts.token : Deno.env.get("META_CAPI_TOKEN");
  if (!token) {
    if (!absenceJournalisee) console.log("meta_capi : META_CAPI_TOKEN absent, Lead serveur non envoyé");
    absenceJournalisee = true;
    return "sans_jeton";
  }
  try {
    const corps = await corpsLead(c, ctx);
    // Le jeton dans le corps (jamais dans l'adresse, qui peut finir dans un journal).
    const r = await (opts.fetchFn ?? fetch)(URL_CAPI, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...corps, access_token: token }),
      signal: AbortSignal.timeout(opts.delaiMs ?? DELAI_CAPI_MS),
    });
    if (!r.ok) {
      console.error(`meta_capi : Lead refusé (${r.status}) ${(await r.text().catch(() => "")).slice(0, 300)}`);
      return "erreur";
    }
    return "envoye";
  } catch (e) {
    console.error(`meta_capi : Lead non envoyé (${e instanceof Error ? e.name : "erreur"})`);
    return "erreur";
  }
}

/** Le Lead est dû quand le code email vient d'être vérifié, pour une vraie candidature d'un pays ouvert. */
export function leadDu(c: { test: boolean; manques?: string[] | null }, canal: string, etat: string): boolean {
  return canal === "email" && etat === "ok" && !c.test && !(c.manques ?? []).some((m) => m.startsWith("pays fermé"));
}
