// Appels à la fonction Edge `pods` de l'OS, avec le jeton du pod (POD_JETON).
// Le jeton ne s'écrit jamais dans un fichier : il vient de l'environnement.

export const POD = "originaux_art_histoire";
/**
 * Les originaux du label art_histoire s'écrivent en français, comme sa
 * source @glacis1 : l'OS les traduit pour ses comptes (24 langues) et y
 * place Artura (le label ne sert pas Sophia).
 */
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

export type SlideOriginale = {
  position: number;
  media_id: string;
  /** Le texte de la slide, SANS aucune appli : l'OS le traduit pour chaque compte et place Artura lui-même. */
  texte_overlay: string;
  /** Slide TikTok d'inspiration (medias/brut/…) : le modèle de mise en page du poster. */
  reference_url: string;
};

/** Un original, tel qu'écrit dans originaux/<source_id>.json. */
export type Original = {
  source_id: string;
  titre: string;
  musique_titre?: string | null;
  musique_url?: string | null;
  /** Contenus du label dont l'original s'inspire (ids). */
  inspirations?: string[];
  /** Notes de l'agent : angle, accroches écartées, faits et leurs sources, ce qui est testé. */
  notes?: string;
  /** BLEO (L4) : « full_test » (accroche neuve) ou « declinaison » (famille de la boîte, avec son parent). */
  type_bleo?: "full_test" | "declinaison";
  /** BLEO : pour une déclinaison, l'id complet du parent (colonne parent_contenu_id de npm run boite). */
  parent_contenu_id?: string;
  /** 0986 : un remake (full test) : le lien du post prouvé du compte modèle qu'il refait (npm run boite). */
  remake_de?: string;
  /** Une déclinaison s'écrit dans la langue source de son parent (ROUTINE §4.3). */
  langue_source?: string;
  slides: SlideOriginale[];
};

/**
 * BLEO (L4) : ce que l'original déclare (voir npm run boite). `full_test` : une
 * accroche neuve pour le label, sans parent. `declinaison` : une famille de la
 * boîte, avec son `parent_contenu_id` complet. Obligatoire pour ce podz.
 */
export function declarationBleo(o: { type_bleo?: string; parent_contenu_id?: string; remake_de?: string }):
  | { type_bleo: "full_test" | "declinaison"; champs: { type_bleo: string; parent_contenu_id: string | null; remake_de?: string }; resume: string }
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
    return { type_bleo: "full_test", champs: { type_bleo: "full_test", parent_contenu_id: null, ...(remake ? { remake_de: remake } : {}) },
      resume: remake ? `remake de ${remake.match(/\d{15,25}/)?.[0] ?? remake}` : "full test" };
  }
  const parent = (o.parent_contenu_id ?? "").trim().toLowerCase();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(parent)) {
    return { erreur: "déclinaison : parent_contenu_id complet (36 caractères), copié de npm run boite" };
  }
  return { type_bleo: "declinaison", champs: { type_bleo: "declinaison", parent_contenu_id: parent }, resume: `déclinaison de ${parent.slice(0, 8)}` };
}
