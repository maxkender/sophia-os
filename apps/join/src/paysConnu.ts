// 09/12 (Max) : le pays du visiteur, pour montrer sa paie dès l'accueil et dans la présentation, et (depuis le 09/12, Max :
// « la page doit être directement dans la langue du pays ») pour choisir la langue du site. D'abord le lien (?pays=GB, ou
// ?country=GB), sinon le pays de l'adresse IP lu par Vercel (api/pays.ts, une fois par session). Jamais la langue du
// navigateur (beaucoup de téléphones hors des États-Unis sont en en-US : un visiteur des Philippines verrait le tarif des
// États-Unis). Sans pays connu, l'accueil montre la fourchette et la présentation demande le pays.

/** Le code pays (2 lettres, majuscules) du paramètre pays= ou country= ; "" sinon. */
export function paysDe(params: string): string {
  const p = new URLSearchParams(params);
  const brut = (p.get("pays") ?? p.get("country") ?? "").trim().toUpperCase();
  return /^[A-Z]{2}$/.test(brut) ? brut : "";
}

/** Un code pays valable (2 lettres) ou "". */
export const codePays = (brut: unknown): string => {
  const p = String(brut ?? "").trim().toUpperCase();
  return /^[A-Z]{2}$/.test(p) ? p : "";
};

const CLE_SESSION = "join_pays_ip";

/** Le pays de l'adresse IP, une fois lu (detecterPays) ; "" tant qu'il ne l'est pas. */
let paysDetecte = "";

function session(): Storage | null {
  try {
    return globalThis.sessionStorage ?? null;
  } catch {
    return null;
  }
}

/** Le pays du visiteur : celui du lien, sinon celui de son adresse IP ; "" s'il n'est pas connu. */
export function paysConnu(): string {
  try {
    return paysDe(location.search) || paysDetecte;
  } catch {
    return paysDetecte;
  }
}

/**
 * Lit le pays de l'adresse IP (api/pays.ts, en-tête x-vercel-ip-country) avant le premier rendu (main.tsx), en
 * `delai` ms au plus : hors ligne, en local (pas de fonction Vercel) ou trop lent, le site part sans (langue du
 * navigateur). Gardé pour la session : les pages suivantes ne redemandent rien. Inutile quand le lien donne le pays.
 */
export async function detecterPays(delai = 1200): Promise<string> {
  try {
    if (paysDe(location.search)) return paysConnu();
  } catch {
    // pas de location (tests)
  }
  try {
    const garde = session()?.getItem(CLE_SESSION);
    if (garde != null) {
      paysDetecte = codePays(garde);
      return paysConnu();
    }
  } catch {
    // stockage indisponible
  }
  const arret = new AbortController();
  const minuteur = setTimeout(() => arret.abort(), delai);
  try {
    const r = await fetch("/api/pays", { signal: arret.signal, headers: { accept: "application/json" } });
    if (r.ok && (r.headers.get("content-type") ?? "").includes("json")) {
      paysDetecte = codePays(((await r.json()) as { pays?: unknown }).pays);
      try {
        session()?.setItem(CLE_SESSION, paysDetecte);
      } catch {
        // stockage indisponible : redemandé à la page suivante
      }
    }
  } catch {
    // réseau coupé, délai dépassé
  } finally {
    clearTimeout(minuteur);
  }
  return paysConnu();
}
