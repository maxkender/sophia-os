// Constantes du podz 42 et appels à la fonction Edge `pods` de l'OS, avec le
// jeton du pod (POD_JETON). Le jeton ne s'écrit jamais dans un fichier : il
// vient de l'environnement.

export const POD = "remakes_louaannee";
/**
 * Les comptes modèles : @louaannee_healthy (en français, 553 abonnés), ses diaporamas d'idées de snacks et de repas
 * sains (« INSPI SNACKS HEALTHY ») avec un compteur de calories en photo (Ora) sur sa dernière slide ; et depuis le
 * 01/12 (Adrien : « rajoute ce compte sur le podz qui met des photos de bouffe avant une dernière page sur Calyra »)
 * @thatgirlvaultco (en anglais, 14,2 k abonnés), ses « healthy alternatives for your cravings » (3,9 M vues) : une envie
 * en haut, son alternative saine en bas, en texte de TikTok ; chez nous, une page Calyra ajoutée à la fin.
 */
export const COMPTES_SOURCE = ["louaannee_healthy", "thatgirlvaultco"] as const;
/** L'appli servie : Calyra (compteur de calories et de macros en photo), id du catalogue de l'OS. */
export const APPLICATION = { slug: "calyra", id: "00000000-0000-4000-8000-000000000006", nom: "Calyra" } as const;
/**
 * Les langues livrées : les 7 du palier 1 (`pods/LANCEMENT.md`), ouvertes par
 * l'OS à la création du podz (01/12) : le français, sa langue, puis les plus
 * recrutées sur 28 jours. Traduites à la main ; lo-001 prêt dans les sept.
 * Déclarée à l'OS à chaque `npm run boite` (0654) : une langue ajoutée ici
 * s'OUVRE pour le label (0781) ; ne l'ajoute qu'une fois prête (pods/ROUTINE.md §5.6).
 * Au palier 2 (14 langues), l'OS en ouvre 7 de plus : `npm run boite` les montre « à PRÉPARER ».
 */
export const LANGUES = ["fr", "en", "hu", "sr", "it", "ro", "pt-BR"] as const;
/** La langue du deck de base déposé (l'OS l'exige dans `decks`) : le français de @louaannee_healthy ; un post de @thatgirlvaultco donne la sienne (`langue_source: "en"`). */
export const LANGUE_SOURCE = "fr";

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
export const PREUVE_VUES_MIN = 30_000;
export const PREUVE_JOURS_MAX = 30;
export const aujourdhui = () => new Date().toISOString().slice(0, 10);
export const jours = (debut: string, fin: string) =>
  Math.round((Date.parse(`${fin}T00:00:00Z`) - Date.parse(`${debut}T00:00:00Z`)) / 86_400_000);
