// Constantes du podz 42 et appels à la fonction Edge `pods` de l'OS, avec le
// jeton du pod (POD_JETON). Le jeton ne s'écrit jamais dans un fichier : il
// vient de l'environnement.

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { TexteCalyra, Zone } from "./slides.ts";

export const POD = "remakes_louaannee";
/**
 * Les comptes modèles : @louaannee_healthy (en français, 553 abonnés), ses diaporamas d'idées de snacks et de repas
 * sains (« INSPI SNACKS HEALTHY ») avec un compteur de calories en photo (Ora) sur sa dernière slide ; et depuis le
 * 01/12 (Adrien : « rajoute ce compte sur le podz qui met des photos de bouffe avant une dernière page sur Calyra »)
 * @thatgirlvaultco (en anglais, 14,2 k abonnés), ses « healthy alternatives for your cravings » (3,9 M vues) : une envie
 * en haut, son alternative saine en bas, en texte de TikTok ; chez nous, une page Calyra ajoutée à la fin. Depuis le 02/12
 * (demande du 02/12 : « utilise ce compte comme référence aussi ») @visionboards4u (en anglais, 40,6 k abonnés) : « best foods for
 * weight loss » (1,4 M, trois plats par slide) et « healthy snack inspo » (11,8 M, ingrédients de marque à effacer).
 */
export const COMPTES_SOURCE = ["louaannee_healthy", "thatgirlvaultco", "visionboards4u"] as const;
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
/**
 * La langue des originaux (mode texte, depuis le 01/12) : l'ANGLAIS. Le podz écrit le
 * texte de chaque slide en anglais ; l'OS le traduit pour chaque compte du label.
 * (Les remakes lo-001 et lo-002 avaient leur langue source à eux : fr, en.)
 */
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

/** Repères de la veille (`npm run veille`) : un post qui vaut preuve dans la niche. */
export const PREUVE_VUES_MIN = 30_000;
export const PREUVE_JOURS_MAX = 30;
export const aujourdhui = () => new Date().toISOString().slice(0, 10);
export const jours = (debut: string, fin: string) =>
  Math.round((Date.parse(`${fin}T00:00:00Z`) - Date.parse(`${debut}T00:00:00Z`)) / 86_400_000);

// ---------------------------------------------------------------------------
// Les originaux (mode texte, demande d'Adrien du 01/12 : « je veux pas de texte
// burnt in. juste du texte écrit en anglais et après écrivable sur les slides de
// manière normale, distribuée et traduite pas au niveau des podz. juste avoir
// les images créées par les podz »).
// ---------------------------------------------------------------------------

/** Une slide d'original : SA slide (ses zones pour l'effacer), le texte anglais, puis ce que l'OS a rangé. */
export type SlideOriginale = {
  position: number;
  /** Sa slide (images/source/<post>/<n>.jpg, 1080 × 1920, `npm run source`), ou une photo de la banque de l'OS. */
  image: string;
  /** Ce qu'on efface pour l'image propre : ses textes (`tiktok`, `legende`…), ses marques (`masque`, `flou`, `efface`), ses photos remplacées (`image`). */
  zones: Zone[];
  /** Le texte de la slide, en ANGLAIS, SANS appli : l'OS le traduit et le créateur le pose comme sur la référence. */
  texte_overlay: string;
  /** La description anglaise de l'image propre pour la banque (3 mots au moins, 300 caractères au plus). */
  legende_banque: string;
  /**
   * La slide Calyra (Adrien, 01/12 : « il faut rajouter la slide sur calyra du coup, genre la dernière slide ») :
   * TOUJOURS la dernière, une seule. Son image est faite par le podz : une photo de plat propre et la VRAIE
   * capture de Calyra (zone `calyra`, libellés anglais dans `carte`), sans aucun texte. Son `texte_overlay`
   * reste SANS appli (une phrase pont : « bonus: track what you eat too ») : l'OS la réécrit en entier avec
   * la pub Calyra, dans chaque langue. Sa référence est sa propre image.
   */
  slide_app?: boolean;
  /** Les libellés anglais de la capture de Calyra (slide_app). */
  carte?: TexteCalyra;
  /** L'image propre dans la banque du label (`npm run banque -- <id> --envoyer` l'écrit). */
  media_id?: string | null;
  /** Sa slide d'origine, son texte dessus (medias/pods/<pod>/references/<id>/<n>.jpg) : le modèle du créateur. */
  reference_url?: string | null;
};

/** Un original, tel qu'écrit dans originaux/<source_id>.json. */
export type Original = {
  source_id: string;
  /** Le compte modèle dont viennent ses slides. */
  compte: (typeof COMPTES_SOURCE)[number];
  /** Son post : la preuve (vues) et la mise en page reprise. */
  source: { url: string; vues: number; publie_le?: string; accroche: string };
  /** La légende du post, en anglais, avec des hashtags (sans appli ni @). */
  titre: string;
  langue_source?: string;
  musique_titre?: string | null;
  musique_url?: string | null;
  /** Contenus du label dont l'original s'inspire (ids). */
  inspirations?: string[];
  notes?: string;
  /** BLEO : « full_test » (accroche neuve) ou « declinaison » (avec son parent, voir npm run boite). */
  type_bleo?: "full_test" | "declinaison";
  parent_contenu_id?: string;
  /** 0986 : un remake (full test) : le lien du post prouvé du compte modèle qu'il refait (npm run boite). */
  remake_de?: string;
  /** D'où vient chaque image (sa slide, la banque de l'OS). */
  images?: Record<string, { source: string; url?: string; slide?: number; banque?: string }>;
  slides: SlideOriginale[];
};

export const DOSSIER_ORIGINAUX = join(import.meta.dirname, "..", "originaux");
export function lireOriginal(id: string): Original {
  return JSON.parse(readFileSync(join(DOSSIER_ORIGINAUX, `${id}.json`), "utf8")) as Original;
}
export function ecrireOriginal(o: Original) {
  writeFileSync(join(DOSSIER_ORIGINAUX, `${o.source_id}.json`), `${JSON.stringify(o, null, 2)}\n`);
}

/**
 * BLEO : ce que l'original déclare (voir npm run boite). `full_test` : une
 * accroche neuve pour le label, sans parent. `declinaison` : une famille de la
 * boîte, avec son `parent_contenu_id` complet. Obligatoire.
 */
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

/**
 * Envoie sa slide d'origine (JPEG déjà sans métadonnées) dans
 * medias/pods/<pod>/references/<id>/<n>.jpg : une URL d'envoi signée de l'OS
 * (`upload_url`), puis un PUT. Rend l'URL publique : la `reference_url` de la slide.
 */
export async function envoyerReference(id: string, n: number, jpeg: Buffer): Promise<string> {
  const chemin = `references/${id}/${n}.jpg`;
  const u = await appelPod<{ chemin: string; upload_url: string; url: string }>({ action: "upload_url", chemin });
  if (!u.ok) throw new Error(`upload_url ${chemin} : ${u.error}`);
  const r = await fetch(u.upload_url, { method: "PUT", headers: { "content-type": "image/jpeg", "x-upsert": "true" }, body: new Uint8Array(jpeg) });
  if (!r.ok) throw new Error(`envoi ${chemin} : HTTP ${r.status} ${await r.text()}`);
  return u.url;
}

/** Ajoute une image propre (JPEG 9:16 sans métadonnées) à la banque du label (`ajouter_image`, 40 par 24 h). */
export async function ajouterALaBanque(jpeg: Buffer, legende: string): Promise<{ id: string; url: string }> {
  const r = await appelPod<{ id: string; url: string }>({ action: "ajouter_image", jpeg_base64: jpeg.toString("base64"), legende });
  if (!r.ok) throw new Error(`ajouter_image : ${r.error}`);
  return { id: r.id, url: r.url };
}
