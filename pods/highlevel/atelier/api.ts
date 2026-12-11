// Constantes du podz 30 et appels à la fonction Edge `pods` de l'OS, avec le
// jeton du pod (POD_JETON). Le jeton ne s'écrit jamais dans un fichier : il
// vient de l'environnement.

export const POD = "originaux_highlevel";
/** Le compte modèle : @highlevelgame_ (en anglais, 101 k abonnés), ses conseils de séduction pour hommes (« HOW TO TEXT LIKE A MAN NOT A BOY. »). */
export const COMPTES_SOURCE = ["highlevelgame_"] as const;
/** L'appli servie : Artura (une grande œuvre par jour et son histoire), id du catalogue de l'OS. Encore inactive le 25/11. */
export const APPLICATION = { slug: "artura", id: "00000000-0000-4000-8000-000000000005", nom: "Artura" } as const;
/**
 * Les langues livrées : l'anglais (celle du compte modèle) depuis le 24/11 ; el, es-419, it,
 * hu, sr (en latin), pt-BR, es (Espagne) ouvertes le 25/11 à la demande d'Adrien ; ro, de, tr,
 * lv, cs, sk préparées le 30/11 (palier 2, ouvertes par l'OS) ; pl, hr, lt, fr, fi, bg préparées le 09/12 (sv préparée le 10/12).
 * Déclarée à l'OS à chaque `npm run boite` (0654) : une langue ajoutée ici
 * s'OUVRE pour le label (0781) ; ne l'ajoute qu'une fois prête (pods/ROUTINE.md §5.6).
 */
export const LANGUES = ["en", "el", "es-419", "it", "hu", "sr", "pt-BR", "es", "ro", "de", "tr", "lv", "cs", "sk", "pl", "hr", "lt", "fr", "fi", "bg", "sv"] as const;
/** La langue du deck de base déposé (l'OS l'exige dans `decks`). */
export const LANGUE_SOURCE = "en";

const URL_DEFAUT = "https://mbikecieskoobeizixig.supabase.co";

export async function appelPod<T = Record<string, unknown>>(corps: Record<string, unknown>): Promise<T & { ok: boolean; error?: string }> {
  const jeton = process.env.POD_JETON;
  if (!jeton) throw new Error("POD_JETON manquant");
  const r = await fetch(`${process.env.SUPABASE_URL ?? URL_DEFAUT}/functions/v1/pods`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-pod-jeton": jeton },
    body: JSON.stringify({ pod: POD, ...corps }),
  });
  const json = (await r.json().catch(() => ({ ok: false, error: `HTTP ${r.status}` }))) as T & { ok: boolean; error?: string };
  if (!r.ok && json.ok !== false) return { ...json, ok: false, error: `HTTP ${r.status}` };
  return json;
}

/**
 * Les langues du podz vues par l'OS (0654). Il déclare `LANGUES` (l'attribution
 * des comptes la lit) et l'OS rend celles à livrer : les langues où le label a
 * un compte actif. `null` sans jeton (essai) ou si l'OS ne répond pas : on
 * livre alors `LANGUES` comme avant.
 */
export async function languesDuLabel(): Promise<{ a_livrer: string[] | null; comptes: Record<string, number> } | null> {
  if (!process.env.POD_JETON) return null;
  try {
    const r = await appelPod<{ a_livrer?: string[] | null; comptes?: Record<string, number> }>({ action: "langues", langues: [...LANGUES] });
    if (!r.ok) throw new Error(r.error);
    return { a_livrer: r.a_livrer ?? null, comptes: r.comptes ?? {} };
  } catch (e) {
    console.warn(`langues de l'OS indisponibles (${e instanceof Error ? e.message : String(e)}) : toutes les langues de LANGUES`);
    return null;
  }
}

/** Repères de la veille (`npm run veille`) : un post qui vaut preuve dans la niche. */
export const PREUVE_VUES_MIN = 200_000;
export const PREUVE_JOURS_MAX = 30;
export const aujourdhui = () => new Date().toISOString().slice(0, 10);
export const jours = (debut: string, fin: string) =>
  Math.round((Date.parse(`${fin}T00:00:00Z`) - Date.parse(`${debut}T00:00:00Z`)) / 86_400_000);
