// Constantes du podz 73 et appels à la fonction Edge `pods` de l'OS, avec le
// jeton du pod (POD_JETON). Le jeton ne s'écrit jamais dans un fichier : il
// vient de l'environnement.

export const POD = "remakes_swann";
/** Le compte modèle : @swannapp (en français, ~5 600 abonnés, que des diaporamas depuis fin octobre, 111 posts relevés le 17/12 ; 380 k pour « 5 façons de dire « t'es con » sans être vulgaire », 103 k et 97 k pour « Seuls les gens cultivés connaissent ces 5 mots », sa série). */
export const COMPTES_SOURCE = ["swannapp"] as const;
/**
 * L'appli servie : Bovary seule (un mot par jour pour enrichir son vocabulaire
 * dans sa langue), id du catalogue de l'OS. Ses posts finissent souvent par une
 * slide de pub pour SON appli (Swann) : elle devient LA slide Bovary, à la
 * même place, avec son texte exact, marquée `position_app: "bovary"` dans le
 * deck déposé.
 */
export const APPLICATION = { slug: "bovary", id: "00000000-0000-4000-8000-000000000007", nom: "Bovary" } as const;
/**
 * Les langues livrées : les 7 du palier 1 (`pods/LANCEMENT.md`), ouvertes par
 * l'OS à la création du podz (17/12, 1119), comme les deux autres podz de
 * Bovary. Elle écrit en français : le français n'est pas au palier 1 (Bovary
 * n'a pas de compte français) ; il s'ouvre par `podz_langue` s'il le faut.
 * Écrites à la main, avec les mots DE chaque langue ; sw-001 prêt dans les sept.
 * Déclarée à l'OS à chaque `npm run boite` (0654) : une langue ajoutée ici
 * s'OUVRE pour le label (0781) ; ne l'ajoute qu'une fois prête (pods/ROUTINE.md §5.6).
 * Au palier 2 (14 langues), l'OS en ouvre 7 de plus : `npm run boite` les montre « à PRÉPARER ».
 */
export const LANGUES = ["en", "tr", "hu", "pt-BR", "sr", "it", "pl"] as const;
/** La langue du deck de base déposé (l'OS l'exige dans `decks`) : l'anglais (la sienne, le français, n'est pas livrée). */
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
export const PREUVE_VUES_MIN = 20_000;
export const PREUVE_JOURS_MAX = 30;
export const aujourdhui = () => new Date().toISOString().slice(0, 10);
export const jours = (debut: string, fin: string) =>
  Math.round((Date.parse(`${fin}T00:00:00Z`) - Date.parse(`${debut}T00:00:00Z`)) / 86_400_000);
