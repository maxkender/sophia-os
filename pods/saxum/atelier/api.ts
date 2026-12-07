// Constantes du podz 52 et appels à la fonction Edge `pods` de l'OS, avec le
// jeton du pod (POD_JETON). Le jeton ne s'écrit jamais dans un fichier : il
// vient de l'environnement.

export const POD = "remakes_saxum";
/** Le compte modèle : @project.saxum (en anglais, 5,2 k abonnés), ses listes de glow-up pour hommes (« How to ascend each feature », 888,1 k vues ; « Glow up tips for white guys », 213,5 k) : chaque slide est une grille de quatre photos, la légende au centre en blanc cerclé de noir. */
export const COMPTES_SOURCE = ["project.saxum"] as const;
/** L'appli servie : Calyra (compteur de calories et de macros en photo), id du catalogue de l'OS. */
export const APPLICATION = { slug: "calyra", id: "00000000-0000-4000-8000-000000000006", nom: "Calyra" } as const;
/**
 * Les langues du label : les 7 du palier 1 (`pods/LANCEMENT.md`), ouvertes par
 * l'OS à la création du podz (01/12) : l'anglais, sa langue, puis les plus
 * recrutées sur 28 jours. Depuis le MODE TEXTE (01/12), le podz ne traduit
 * plus rien : il écrit en anglais, l'OS traduit pour chaque compte.
 * Déclarée à l'OS à chaque `npm run boite` (0654) : une langue ajoutée ici
 * s'OUVRE pour le label (0781) (pods/ROUTINE.md §5.6).
 */
export const LANGUES = ["en", "hu", "sr", "it", "ro", "pt-BR", "tr"] as const;
/** La langue du texte déposé : l'anglais, sa langue (l'OS traduit le reste). */
export const LANGUE_SOURCE = "en";

/** La déclaration BLEO d'un original (voie 1, pods/ROUTINE.md §4) : « full_test », ou « declinaison » avec son parent. */
export function declarationBleo(o: { type_bleo?: string; parent_contenu_id?: string; remake_de?: string }):
  | { champs: { type_bleo: string; parent_contenu_id: string | null; remake_de?: string }; resume: string }
  | { erreur: string } {
  // 0986 (décision de Max du 6/12) : un remake d'un post prouvé du compte modèle (npm run boite,
  // « Posts prouvés à refaire ») déclare son lien, avec "type_bleo": "full_test".
  const remake = (o.remake_de ?? "").trim();
  if (remake && !/^\d{15,25}$|tiktok\.com\/.*\d{15,25}/.test(remake)) {
    return { erreur: "remake_de : le lien TikTok du post du compte modèle, copié de npm run boite (« Posts prouvés à refaire »)" };
  }
  if (remake && o.type_bleo !== "full_test") {
    return { erreur: "remake_de va avec \"type_bleo\": \"full_test\" (un remake est un post neuf à tester)" };
  }
  if (o.type_bleo !== "full_test" && o.type_bleo !== "declinaison") {
    return { erreur: `type_bleo « ${o.type_bleo ?? ""} » : « full_test » ou « declinaison » (obligatoire)` };
  }
  if (o.type_bleo === "full_test") {
    if (o.parent_contenu_id) return { erreur: "full test : pas de parent_contenu_id (sinon type_bleo « declinaison »)" };
    return { champs: { type_bleo: "full_test", parent_contenu_id: null, ...(remake ? { remake_de: remake } : {}) },
      resume: remake ? `remake de ${remake.match(/\d{15,25}/)?.[0] ?? remake}` : "full test" };
  }
  const parent = (o.parent_contenu_id ?? "").trim().toLowerCase();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(parent)) {
    return { erreur: "déclinaison : parent_contenu_id complet (36 caractères), copié de npm run boite" };
  }
  return { champs: { type_bleo: "declinaison", parent_contenu_id: parent }, resume: `déclinaison de ${parent.slice(0, 8)}` };
}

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
export const PREUVE_VUES_MIN = 50_000;
export const PREUVE_JOURS_MAX = 30;
export const aujourdhui = () => new Date().toISOString().slice(0, 10);
export const jours = (debut: string, fin: string) =>
  Math.round((Date.parse(`${fin}T00:00:00Z`) - Date.parse(`${debut}T00:00:00Z`)) / 86_400_000);
