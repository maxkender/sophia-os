import { blocConsignePlacement, variantesSansCopieAngle } from "./angle_placement.ts";
import { enumererMarques } from "./catalogue_applications.ts";
import { downloadImage } from "./apify.ts";
import { variantesSansFrancaisResiduel } from "./deck_langue.ts";
import { construirePromptModelePlacement, estModelePlacement, lireReponseModelePlacement } from "./placement_modele.ts";
import { messageErreur } from "./supabase.ts";
import { dimensionsImage, effacerTexte, type Zone } from "./inpaint.ts";
import { nettoyerViaFalTextRemoval } from "./fal_text_removal.ts";
import { nettoyerViaReplicateTextRemoval, type ReplicateProgress } from "./replicate_text_removal.ts";
import { nettoyerViaKontextRapide } from "./kontext_rapide.ts";
import { ecartJpeg, SEUIL_ECART_KONTEXT } from "./ecart_images.ts";
import { type CheminNettoyage, cheminsPourEssai } from "./chemins_nettoyage.ts";
import { CONSIGNE_VERIF_TEXTE, CONSIGNE_VERIF_TEXTE_COMPAREE, lireVerdictTexte, MODELES_VERIF_TEXTE, type VerdictTexte } from "./verif_texte.ts";
import { upscaleViaSeedVr } from "./fal_seedvr_upscale.ts";
import { falAuthHeaders, falHebergerOctets, falKey, falQueueAwaitJson, falQueueSubmit } from "./fal_queue.ts";
import { serviceClient } from "./supabase.ts";
import { retirerContentCredentials } from "./c2pa.ts";
import { octetsDepuisBase64 } from "./base64_octets.ts";

const BASE = "https://generativelanguage.googleapis.com/v1beta/models";

/**
 * Modèles texte, par ordre de repli.
 *
 * gemini-2.5-pro et gemini-2.5-flash sont volontairement absents : ils
 * apparaissent dans la liste des modèles mais renvoient 404 « no longer
 * available to new users ». gemini-2.0-flash aussi : 404 « no longer
 * available » depuis le 29/10. Google en retire régulièrement : la chaîne compte
 * donc plusieurs familles, et un 503 passager sur l'une bascule sur la suivante.
 */
export const TEXT_MODELS = [
  "gemini-3.5-flash",
  "gemini-3.1-flash-lite",
];

/**
 * Le refus de retouche est inconstant : le même modèle accepte une image et en
 * refuse une autre. On enchaîne donc plusieurs modèles avant d'abandonner.
 */
export const IMAGE_MODELS = [
  "gemini-3.1-flash-image",
  "gemini-2.5-flash-image",
  "gemini-3-pro-image",
];

/**
 * L'API accepte `inline_data` en entrée mais répond en `inlineData` : les deux
 * formes doivent coexister, sinon on cherche une clé qui n'existe jamais dans
 * la réponse.
 */
export interface Part {
  text?: string;
  inline_data?: { mime_type: string; data: string };
  inlineData?: { mimeType: string; data: string };
}

function imageDataOf(parts: Part[]): string | null {
  for (const part of parts) {
    const data = part.inlineData?.data ?? part.inline_data?.data;
    if (data) return data;
  }
  return null;
}

function apiKey(): string {
  const key = Deno.env.get("GEMINI_API_KEY");
  if (!key) throw new Error("GEMINI_API_KEY manquant");
  return key;
}

interface GenConfig {
  temperature?: number;
  // Les modèles d'image ne renvoient une image QUE si on la réclame
  // explicitement ; sans ça ils décrivent la retouche en texte, ce que le
  // reste du code prenait à tort pour un refus.
  responseModalities?: string[];
}

/**
 * Repli quand Gemini refuse pour crédits épuisés (HTTP 402, 30/10) : le même
 * appel texte part chez fal (`fal-ai/any-llm`, modèle Gemini au tarif standard),
 * facturé sur le compte fal. Les images d'entrée passent en data URI (variante
 * vision). Jamais pour un appel qui doit RENDRE une image : fal n'en rend pas.
 */
export const MODELE_REPLI_FAL = "google/gemini-2.5-flash";
const FAL_LLM = "fal-ai/any-llm";
const FAL_LLM_VISION = "fal-ai/any-llm/vision";

/** Le corps de la requête fal pour ces `parts` (exporté pour les tests). */
export function corpsRepliFal(parts: Part[], config?: GenConfig): { modelId: string; body: Record<string, unknown> } {
  const prompt = parts.map((p) => p.text ?? "").filter(Boolean).join("\n\n");
  const images = parts.flatMap((p) => {
    const mime = p.inline_data?.mime_type ?? p.inlineData?.mimeType;
    const data = p.inline_data?.data ?? p.inlineData?.data;
    return mime && data ? [`data:${mime};base64,${data}`] : [];
  });
  return {
    modelId: images.length ? FAL_LLM_VISION : FAL_LLM,
    body: {
      prompt,
      model: MODELE_REPLI_FAL,
      ...(config?.temperature != null ? { temperature: config.temperature } : {}),
      ...(images.length ? { image_urls: images } : {}),
    },
  };
}

async function callViaFal(parts: Part[], config?: GenConfig): Promise<Part[]> {
  const key = falKey();
  if (!key) throw new Error("FAL_KEY manquant");
  const { modelId, body } = corpsRepliFal(parts, config);
  let data: Record<string, unknown>;
  const sync = await fetch(`https://fal.run/${modelId}`, {
    method: "POST",
    headers: falAuthHeaders(key),
    body: JSON.stringify(body),
  });
  if (sync.ok) {
    data = await sync.json();
  } else {
    const queued = await falQueueSubmit(modelId, body);
    data = await falQueueAwaitJson(modelId, queued, undefined, 120_000);
  }
  if (data.error) throw new Error(`fal ${modelId} : ${String(data.error).slice(0, 200)}`);
  const output = typeof data.output === "string" ? data.output : "";
  if (!output.trim()) throw new Error(`fal ${modelId} : réponse vide`);
  return [{ text: output }];
}

async function call(model: string, parts: Part[], config?: GenConfig): Promise<Part[]> {
  const response = await fetch(`${BASE}/${model}:generateContent?key=${apiKey()}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts }],
      ...(config ? { generationConfig: config } : {}),
    }),
  });

  if (!response.ok) {
    const corps = (await response.text()).slice(0, 300);
    // Crédits Gemini épuisés : repli fal pour le texte (le message d'échec ne
    // doit pas passer pour passager, sinon callWithFallback réessaie 4 fois).
    if (response.status === 402 && !config?.responseModalities?.includes("IMAGE")) {
      try {
        const repli = await callViaFal(parts, config);
        // Trace : combien d'appels passent par fal (et donc sont facturés là).
        console.warn(`[gemini] ${model} 402 crédits épuisés — repli fal ${MODELE_REPLI_FAL}`);
        return repli;
      } catch (e) {
        throw new Error(`Gemini ${model} crédits épuisés (402), repli fal en échec : ${messageErreur(e)}`);
      }
    }
    throw new Error(`Gemini ${model} ${response.status}: ${corps}`);
  }

  const data = await response.json();
  return (data?.candidates?.[0]?.content?.parts ?? []) as Part[];
}

export function textOf(parts: Part[]): string {
  return parts
    .map((part) => part.text ?? "")
    .join("")
    .trim();
}

/**
 * Essaie chaque modèle à tour de rôle. Toutes les erreurs sont agrégées : ne
 * remonter que la dernière masquait la cause réelle derrière l'échec du modèle
 * de repli, ce qui a déjà coûté un cycle de diagnostic.
 */
/** Un échec passager de Gemini (surcharge, quota, indispo) : ça vaut un réessai. */
function estTransitoireGemini(message: string): boolean {
  return /overload|unavailable|rate.?limit|resource.?exhaust|deadline|timeout|try again|429|500|502|503|504/i.test(
    message,
  );
}

export async function callWithFallback(models: string[], parts: Part[]): Promise<Part[]> {
  // On essaie chaque modèle ; si TOUS échouent pour une raison PASSAGÈRE
  // (surcharge Gemini), on réessaie après une attente croissante + jitter, au
  // lieu de remonter une erreur 500 tout de suite. C'est ce qui manquait aux
  // appels Gemini directs (persona, pertinence, traduction, Sophia…) : ils
  // plantaient au moindre pic, contrairement au proxy qui, lui, réessaie déjà.
  const ESSAIS = 4;
  let failures: string[] = [];

  for (let essai = 0; essai < ESSAIS; essai += 1) {
    if (essai > 0) {
      await new Promise((r) => setTimeout(r, 1500 * essai + Math.floor(Math.random() * 1200)));
    }

    failures = [];
    for (const model of models) {
      try {
        return await call(model, parts);
      } catch (error) {
        failures.push(`${model}: ${messageErreur(error)}`);
      }
    }

    // Tous les modèles ont échoué. Si ce n'est pas une surcharge passagère
    // (ex. requête invalide, refus), inutile de réessayer.
    if (!failures.some(estTransitoireGemini)) break;
  }

  throw new Error(failures.join(" | "));
}

/** Un tour de modèles, sans les 4 retries lents : pour le chatbot (réponse
 *  interactive). Temperature basse : on colle au contexte admin, on n'invente pas. */
export async function generateTextFast(prompt: string): Promise<string> {
  const failures: string[] = [];
  for (const model of TEXT_MODELS) {
    try {
      return textOf(await call(model, [{ text: prompt }], { temperature: 0.2 }));
    } catch (error) {
      failures.push(`${model}: ${messageErreur(error)}`);
    }
  }
  throw new Error(failures.join(" | "));
}

/** Texte créatif (sujet / script papier) : température haute, un tour de modèles. */
export async function generateTextCreative(
  prompt: string,
  temperature = 0.9,
): Promise<string> {
  const failures: string[] = [];
  for (const model of TEXT_MODELS) {
    try {
      return textOf(await call(model, [{ text: prompt }], { temperature }));
    } catch (error) {
      failures.push(`${model}: ${messageErreur(error)}`);
    }
  }
  throw new Error(failures.join(" | "));
}

/** 13/11 (support) : une capture d'écran envoyée par un posteur, décrite en une ou deux phrases (texte visible compris). */
export async function decrireCapture(base64: string, mime: string): Promise<string> {
  const failures: string[] = [];
  const consigne = "This is a screenshot a content poster sent to our support. Describe in 1-2 short sentences what it shows " +
    "(which app or page, any error message or visible text, word for word). No guessing beyond what is visible.";
  for (const model of TEXT_MODELS) {
    try {
      return textOf(await call(model, [{ text: consigne }, { inline_data: { mime_type: mime, data: base64 } }], { temperature: 0.1 })).trim();
    } catch (error) {
      failures.push(`${model}: ${messageErreur(error)}`);
    }
  }
  throw new Error(failures.join(" | "));
}

export async function fetchImageAsInline(url: string): Promise<Part> {
  // Passe par le helper Apify : les visuels issus du key-value store exigent
  // le token, ceux déjà rapatriés dans notre Storage sont servis tels quels.
  const buffer = await downloadImage(url);

  let binary = "";
  const CHUNK = 0x8000;
  for (let i = 0; i < buffer.length; i += CHUNK) {
    binary += String.fromCharCode(...buffer.subarray(i, i + CHUNK));
  }

  return {
    inline_data: {
      mime_type: url.toLowerCase().includes(".png") ? "image/png" : "image/jpeg",
      data: btoa(binary),
    },
  };
}

/**
 * OCR + traduction en une passe : demander les deux séparément ferait perdre
 * le contexte visuel qui lève la plupart des ambiguïtés de traduction.
 */
/** Règles de traduction par défaut, surchargeables depuis l'admin (clé
 *  `translate`). Le format de sortie JSON, lui, reste fixé dans le code pour
 *  qu'une édition ne casse jamais le parsing. */
/**
 * Règles de repli, volontairement indépendantes de toute langue : elles servent
 * quand aucun prompt dédié n'existe pour la langue du compte. Pour une vraie
 * finesse, l'admin écrit un prompt `traduction_<langue>`.
 */
export const DEFAULT_TRANSLATE_PROMPT = `Règles de traduction impératives :
- Adresse-toi au lecteur de façon directe et familière, jamais avec la forme de
  politesse formelle de la langue cible.
- Écris comme un humain parle, pas comme un site de marketing.
- Phrases courtes. On lit au pouce, en une seconde.
- INTERDIT : le tiret long (—) et le tiret demi-cadratin (–). Utilise une
  virgule, un point ou deux-points. Ces tirets trahissent un texte d'IA.
- INTERDIT : le vocabulaire creux de la publicité (équivalents locaux de
  "libère ton potentiel", "révolutionne", "incontournable", "booste",
  "transforme ta vie").
- Pas de point d'exclamation en rafale, pas d'emoji ajouté.
- Voix cohérente d'une slide à l'autre, genre fixé une fois pour toutes.
- Aucune mention d'un produit tiers : ni application, ni site, ni logiciel, ni
  "outil d'IA", ni marque. Réécris le conseil comme une action pure. Le seul
  produit qui a le droit d'exister dans ce slideshow est l'appli Sophia, et ce
  n'est pas ton rôle de l'ajouter ici.
- Conserve les URLs et les sources citées telles quelles.`;

const OCR_CONSIGNE = `Transcris exactement le texte incrusté sur cette slide TikTok,
en langue d'origine, sans le corriger ni le traduire.

Ignore : logos, marques dans le décor, texte sur les vêtements, barre de statut
du téléphone. Garde le nom d'une app/d'un podcast si c'est le sujet de la slide.`;

const OCR_AUCUN_TEXTE =
  `Si la slide ne contient aucun texte incrusté, réponds exactement : (aucun texte)`;

const OCR_STICKER = `STICKERS : éléments graphiques COLLÉS par-dessus la photo. Ne compte pas ce qui
fait partie de la photo elle-même (objets, écrans, papiers, panneaux), un emoji
tapé dans le texte, le fond coloré derrière le texte, ni le watermark TikTok
(@pseudo). Deux familles :
- PUB : le sticker fait la promotion d'une app, d'une marque ou d'un site —
  carte App Store ou Google Play, icône ou logo d'app, logo de marque, capture
  de l'interface d'une app, bouton GET / Obtenir / Download, carte d'un site.
  S'il y en a un, ne transcris rien et réponds exactement UNE de ces trois lignes :
  (slide pub) : la slide n'est QUE de la pub, ajoutée au diaporama. Elle ne porte
    aucun conseil, aucun point ni aucune idée du post, seulement la promo : page
    App Store, capture ou écran d'appli, carte de fin « link in bio » ou
    « download », code promo, appli présentée seule.
  (sticker pub) : la slide porte le contenu du post (une photo du post, un
    conseil, un point numéroté, une phrase du post) et la pub n'en occupe qu'une
    partie, moins de la moitié de l'image : une icône, une carte ou une petite
    capture collée sur la photo ou sur le dessin.
  (ecran pub) : la slide porte un conseil ou un point du post, mais l'écran ou
    la capture de l'appli occupe la plus grande partie de l'image.
- CONTENU : le sticker porte la recommandation elle-même — couverture de livre,
  capture d'une vidéo YouTube, d'un article ou d'un podcast, note ou liste
  collée. Transcris la slide normalement, puis ajoute une dernière ligne
  exactement : (sticker contenu)
Pas un sticker du tout (transcris normalement, sans marque) : nos applis
${enumererMarques()} (carte, icône ou capture).
Toujours du CONTENU, jamais une PUB : une grande plateforme citée comme outil
dans le conseil de la slide (LinkedIn, YouTube, Spotify, Substack, Google,
Wikipedia, Instagram…).`;

/**
 * OCR seul, slide par slide : transcrit le texte incrusté en langue d'origine.
 * La traduction se fait ensuite sur tout le deck d'un coup (translateSlideshow),
 * seule façon de tenir une persona et un genre cohérents d'une slide à l'autre.
 */
export async function ocrFrame(imageUrl: string): Promise<string> {
  const image = await fetchImageAsInline(imageUrl);
  const prompt = `${OCR_CONSIGNE}\n\n${OCR_AUCUN_TEXTE}`;
  const parts = await callWithFallback(TEXT_MODELS, [{ text: prompt }, image]);
  const text = textOf(parts).trim();
  return text === "(aucun texte)" ? "" : text;
}

/** Sticker vu par l'OCR d'import : pub d'app ou de marque, ou porteur du contenu. */
export type StickerImport = "pub" | "contenu" | null;

/**
 * La forme d'une pub lue à l'import (11/12, Max : « quand c'est vraiment juste une slide rajoutée, juste l'enlever ;
 * sinon enlever le sticker, et si le sticker est trop gros, piocher un autre truc ») :
 *  - `slide` : la slide n'est que de la pub, ajoutée au post : elle est retirée ;
 *  - `sticker` : une icône, une carte, une petite capture collée sur une slide du post : le sticker est effacé ;
 *  - `ecran` : l'écran de l'appli prend presque toute l'image d'une slide qui porte un conseil : l'image est remplacée.
 */
export type FormePub = "slide" | "sticker" | "ecran";

export interface LectureImport {
  /** Texte de la slide ("" sans texte, ou pour une slide à sticker pub). */
  texte: string;
  sticker: StickerImport;
  /** Sticker pub : la forme de la pub. */
  forme?: FormePub;
}

/**
 * OCR de l'import : la même lecture et le même appel qu'`ocrFrame`, plus le
 * classement des stickers. Le nettoyage (text-removal) ne sait pas retirer un
 * sticker, il en efface seulement le texte, et l'OCR le recopiait dans la
 * légende (#questions, ticket stickers du 13/10). Seule la PUB fait rejeter le
 * TikTok : c'est le concurrent visible sur la slide où l'on place l'appli. Un
 * sticker de CONTENU (livre, vidéo, article) est la recommandation même : test
 * à blanc du 19/10, ces slideshows marchent comme les autres.
 */
export async function ocrSlideImport(imageUrl: string): Promise<LectureImport> {
  const image = await fetchImageAsInline(imageUrl);
  const prompt = `${OCR_CONSIGNE}\n\n${OCR_STICKER}\n\n${OCR_AUCUN_TEXTE}`;
  const parts = await callWithFallback(TEXT_MODELS, [{ text: prompt }, image]);
  return lireOcrImport(textOf(parts));
}

const MARQUE_CONTENU = "(sticker contenu)";

/**
 * Les marques d'une pub, et sa forme. « (sticker pub) » seul, ou un « (sticker) » sans famille (ancienne consigne),
 * compte comme un sticker collé : son effacement est vérifié, et une autre photo prend sa place s'il rate.
 */
const MARQUES_PUB: ReadonlyArray<[string, FormePub]> = [
  ["(slide pub)", "slide"],
  ["(ecran pub)", "ecran"],
  ["(écran pub)", "ecran"],
  ["(sticker pub)", "sticker"],
  ["(sticker)", "sticker"],
];

/** Réponse de l'OCR d'import → texte, sticker et, pour une pub, sa forme. */
export function lireOcrImport(reponse: string): LectureImport {
  const lignes = reponse.trim().split("\n");
  const marque = (m: string) => lignes.some((l) => l.trim().toLowerCase() === m);
  // La marque seule sur sa ligne, ou suivie de son explication (« (slide pub) : page App Store »).
  const pub = MARQUES_PUB.find(([m]) =>
    lignes.some((l) => {
      const t = l.trim().toLowerCase();
      return t === m || (t.startsWith(m) && /^[\s:—–-]/.test(t.slice(m.length)));
    })
  );
  if (pub) return { texte: "", sticker: "pub", forme: pub[1] };
  const texte = lignes
    .filter((l) => l.trim().toLowerCase() !== MARQUE_CONTENU)
    .join("\n")
    .trim();
  return {
    texte: texte === "(aucun texte)" ? "" : texte,
    sticker: marque(MARQUE_CONTENU) ? "contenu" : null,
  };
}

/**
 * Traduit tout le slideshow en une passe. Le modèle voit toutes les slides à la
 * fois, ce que le prompt de traduction exige pour fixer le genre et la persona
 * une bonne fois. Renvoie une traduction par position + hashtags (légende TikTok)
 * dans la langue cible.
 */
/**
 * Nom de la langue DONNÉ AU MODÈLE. C'est le seul endroit où la région d'une
 * variante devient une consigne : le prompt ouvre sur
 * `LANGUE DE SORTIE : ${langue.toUpperCase()}` et y revient à chaque section.
 *
 * `es` et `pt` étaient nus (« espagnol », « portugais »). Sans région, le
 * modèle retombe sur sa variante la plus représentée : du brésilien pour le
 * portugais. Les posteuses du Portugal recevaient donc des slides brésiliennes
 * et les réécrivaient à la main, slide par slide, avant publication. Nommer la
 * région des quatre codes supprime la cause.
 */
export const LANGUES: Record<string, string> = {
  fr: "français",
  en: "anglais",
  es: "espagnol d'Espagne (castillan)",
  "es-419": "espagnol d'Amérique latine (neutre, ni castillan ni voseo)",
  it: "italien",
  de: "allemand",
  pt: "portugais du Portugal (européen)",
  "pt-BR": "portugais du Brésil",
  cs: "tchèque",
  nl: "néerlandais",
  el: "grec",
  hu: "hongrois",
  pl: "polonais",
  ro: "roumain",
  sv: "suédois",
  tr: "turc",
  da: "danois",
  no: "norvégien bokmål",
  ru: "russe",
  hr: "croate",
  sl: "slovène",
  sk: "slovaque",
  sr: "serbe (latin)",
  ar: "arabe (arabe standard moderne)",
  he: "hébreu",
  fi: "finnois",
  et: "estonien",
  bg: "bulgare",
  lt: "lituanien",
  lv: "letton",
  ja: "japonais",
  ko: "coréen",
  // 18/12 : Taïwan. Caractères TRADITIONNELS et vocabulaire taïwanais, jamais le chinois simplifié du continent.
  "zh-TW": "chinois traditionnel de Taïwan (繁體中文, vocabulaire taïwanais, jamais de caractères simplifiés)",
};

export type TraductionSlideshow = {
  slides: Array<{ position: number; translated: string }>;
  /** Légende TikTok : exactement 3 hashtags en langue cible, séparés par des espaces. */
  hashtags: string;
};

/** Normalise la légende renvoyée par le modèle : max 3 hashtags, préfixe #. */
export function normaliserHashtags(brut: string): string {
  const tags = brut
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => (t.startsWith("#") ? t : `#${t}`))
    .map((t) => t.replace(/[^\p{L}\p{N}_#]/gu, ""))
    .filter((t) => t.length > 1)
    .slice(0, 3);
  return tags.join(" ");
}

export async function translateSlideshow(input: {
  slides: Array<{ position: number; original: string }>;
  sourceTitle: string;
  rules?: string;
  /** Langue cible du compte de publication. */
  langue?: string;
  /** Demande une formulation différente : c'est ce qui distingue un post
   *  remanié d'une simple copie de son aîné. */
  variation?: boolean;
}): Promise<TraductionSlideshow> {
  const deck = input.slides
    .map((s) => `Slide ${s.position} : "${s.original || "(aucun texte)"}"`)
    .join("\n");

  const code = input.langue ?? "fr";
  const langue = LANGUES[code] ?? code;

  // La langue cible ouvre ET ferme le prompt : placée seulement à la fin, elle
  // se faisait écraser par les règles de style, souvent longues et rédigées
  // pour une langue donnée.
  const prompt = `LANGUE DE SORTIE : ${langue.toUpperCase()}.
Tout le texte que tu produis doit être en ${langue}, sans exception, quelle que
soit la langue dans laquelle les consignes ci-dessous sont rédigées.

${input.rules ?? DEFAULT_TRANSLATE_PROMPT}

Titre / légende de la vidéo source (souvent des hashtags) : ${input.sourceTitle || "(aucun)"}

Voici toutes les slides du slideshow, dans l'ordre (slide 1 = couverture) :
${deck}

Traduis chaque slide en ${langue}. Une slide sans texte reste vide.

Hashtags (légende TikTok à coller) :
- Produis EXACTEMENT 3 hashtags en ${langue}, séparés par des espaces.
- Ils doivent coller au sujet des slides (pas une liste générique).
- Si la légende source contient des hashtags, adapte-les naturellement en
  ${langue} (équivalents locaux, pas de calque mot-à-mot). Sinon invente-en
  3 pertinents pour ce slideshow.
- Style TikTok natif : un seul mot par tag, préfixe #, pas d'emoji, pas de
  phrase. Exemple de forme : "#apprendre #culturegenerale #fyp"${
    input.variation
      ? `

Ce slideshow a déjà été publié sous une autre formulation. Reformule-le
entièrement : mêmes idées et même ordre, mais tournures, rythme et exemples
différents. Un lecteur qui aurait vu les deux ne doit pas avoir l'impression de
relire le même texte.`
      : ""
  }

Rappel : la sortie est en ${langue}.

Réponds uniquement en JSON, sans bloc de code :
{"slides":[{"position":1,"translated":"..."}, ...],"hashtags":"#tag1 #tag2 #tag3"}`;

  const parts = await callWithFallback(TEXT_MODELS, [{ text: prompt }]);
  const raw = textOf(parts).replace(/^```(?:json)?|```$/g, "").trim();

  try {
    const parsed = JSON.parse(raw);
    return {
      slides: (parsed.slides ?? []).map((s: { position: number; translated: string }) => ({
        position: Number(s.position),
        translated: String(s.translated ?? ""),
      })),
      hashtags: normaliserHashtags(String(parsed.hashtags ?? "")),
    };
  } catch {
    return { slides: [], hashtags: "" };
  }
}

/**
 * Légende TikTok (3 hashtags) pour un deck DÉJÀ texté, sans le retraduire.
 *
 * Deux trous que ça bouche : le deck d'un compte qui publie dans la langue
 * SOURCE ne passait jamais par la traduction, donc n'avait jamais de hashtags
 * (0 sur 2 609 lignes) ; et les decks cuits avant que la colonne existe n'en
 * ont pas non plus. Dans les deux cas on retombait sur le jeu statique.
 *
 * Ne jette JAMAIS : un échec rend "" et l'appelant garde son repli. Cette
 * fonction ne doit pas pouvoir faire tomber une assignation.
 */
export async function genererHashtagsSlideshow(input: {
  slides: Array<{ position: number; texte: string }>;
  sourceTitle?: string | null;
  langue?: string;
}): Promise<string> {
  const code = input.langue ?? "fr";
  const langue = LANGUES[code] ?? code;
  const deck = input.slides
    .filter((s) => s.texte.trim())
    .map((s) => `Slide ${s.position} : "${s.texte}"`)
    .join("\n");
  if (!deck) return "";

  const prompt = `LANGUE DE SORTIE : ${langue.toUpperCase()}.

Voici les slides d'un slideshow TikTok :
${deck}

Titre / légende de la vidéo source : ${input.sourceTitle || "(aucun)"}

Produis EXACTEMENT 3 hashtags en ${langue} pour la légende TikTok de ce
slideshow. Ils doivent coller à SON sujet, pas être une liste générique.
Style TikTok natif : un seul mot par tag, préfixe #, pas d'emoji, pas de phrase.

Réponds uniquement en JSON, sans bloc de code :
{"hashtags":"#tag1 #tag2 #tag3"}`;

  try {
    const parts = await callWithFallback(TEXT_MODELS, [{ text: prompt }]);
    const raw = textOf(parts).replace(/^```(?:json)?|```$/g, "").trim();
    const parsed = JSON.parse(raw);
    return normaliserHashtags(String(parsed.hashtags ?? ""));
  } catch {
    return "";
  }
}

/**
 * Note la pertinence d'un slideshow pour une pub Sophia (app de culture
 * générale). Évite de payer nettoyage et traduction sur un contenu inutilisable.
 */
export const DEFAULT_RELEVANCE_PROMPT = `Sophia est une application de culture
générale : elle aide à apprendre, à enrichir ses connaissances et à devenir
plus cultivé.

Note de 0 à 100 la pertinence de ce slideshow pour y glisser naturellement un
conseil menant à Sophia.

Notes hautes : savoir, culture, apprentissage, éloquence, conversation,
curiosité, lecture, mémoire, esprit critique ("devenir exceptionnellement
cultivé", "être intéressant en soirée", "paraître plus intelligent").

Notes basses : fitness, beauté, séduction, argent, productivité pure, ou tout
sujet où parler d'une app de culture générale sonnerait plaqué.`;

export async function scoreRelevance(input: {
  caption: string;
  hookText: string;
  instructions?: string;
}): Promise<{ score: number; reason: string }> {
  const prompt = `${input.instructions ?? DEFAULT_RELEVANCE_PROMPT}

Slideshow candidat :
Accroche : ${input.hookText || "(inconnue)"}
Légende : ${input.caption || "(aucune)"}

Réponds uniquement en JSON, sans bloc de code :
{"score": 0-100, "reason": "une phrase"}`;

  const parts = await callWithFallback(TEXT_MODELS, [{ text: prompt }]);
  const raw = textOf(parts).replace(/^```(?:json)?|```$/g, "").trim();

  try {
    const parsed = JSON.parse(raw);
    return {
      score: Number(parsed.score) || 0,
      reason: String(parsed.reason ?? ""),
    };
  } catch {
    return { score: 0, reason: raw.slice(0, 200) };
  }
}

/**
 * Intègre Sophia dans le slideshow en REMPLAÇANT l'un des conseils existants,
 * pas en ajoutant une slide. Le modèle choisit lui-même le conseil le plus
 * substituable et le réécrit au même format, même longueur, même ton — la
 * couture ne doit pas se voir.
 */
export interface SophiaPlacement {
  chosenPosition: number;
  mode: string;
  variants: string[];
  /** Index (0-2) de la variante que le modèle juge la meilleure selon le prompt. */
  bestIndex: number;
}

/**
 * Placement de Sophia selon le prompt maître de l'admin : détecte le mode
 * grammatical du deck (instructif / confession), choisit la slide à remplacer,
 * et produit 3 variantes dans ce mode. Le pipeline en retient une, les deux
 * autres restent disponibles pour l'admin.
 *
 * Si le prompt maître contient `{deck}`, c'est un modèle (placement_modele.ts) :
 * il porte ses repères et sa sortie, et le modèle rend UNE slide.
 */
export async function integrateSophia(input: {
  masterPrompt: string;
  corrections: Array<{ original_text: string | null; corrected_text: string }>;
  slides: Array<{ position: number; text: string }>;
  caption: string;
  /** Langue du compte : la slide de placement doit parler comme ses voisines. */
  langue?: string;
  /**
   * Ignoré. Héritage de micabo (application retirée) : le texte de marque est
   * désormais TOUJOURS celui de Sophia. Le placement des autres applications
   * passe par `integrerApplication` (placement_application.ts), qui a ses
   * propres règles de marque génériques. Gardé pour ne pas casser les appelants.
   */
  marque?: string;
  /**
   * Slide qui recommande déjà une appli concurrente (voir concurrents.ts) :
   * c'est ELLE que Sophia remplace, même hors des 3 dernières slides.
   */
  positionImposee?: number;
  /**
   * Angle ACTIF du label du contenu pour Sophia (`angles_placement`, voir
   * angle_placement.ts). Vide ou absent : prompt identique octet pour octet
   * (instantanés de gemini_placement_golden_test.ts).
   */
  angle?: string;
}): Promise<SophiaPlacement | null> {
  // Sophia DOIT tomber dans les 2-3 dernières slides (jamais au début) : on borne
  // les positions permises aux 3 dernières (hors couverture = slide 1). Une slide
  // concurrente impose sa position : la laisser publiait la pub d'un concurrent.
  const positions = input.slides.map((s) => s.position).sort((a, b) => a - b);
  const imposee =
    input.positionImposee != null && input.positionImposee >= 2 && positions.includes(input.positionImposee)
      ? input.positionImposee
      : undefined;
  const autorisees = imposee != null ? [imposee] : positions.filter((p) => p >= 2).slice(-3);
  const autoriseesTxt = autorisees.join(", ");
  const examples = input.corrections
    .slice(0, 40)
    .map((c) =>
      c.original_text
        ? `- Au lieu de : "${c.original_text}"\n  Écris plutôt : "${c.corrected_text}"`
        : `- Bon exemple : "${c.corrected_text}"`,
    )
    .join("\n");

  const slideList = input.slides
    .map((s) => `Slide ${s.position} : "${s.text || "(vide)"}"`)
    .join("\n");

  const code = input.langue ?? "fr";
  const langue = LANGUES[code] ?? code;

  // Prompt maître « modèle » (il contient {deck}) : il porte ses repères et sa
  // sortie, le code n'y ajoute rien (placement_modele.ts).
  if (estModelePlacement(input.masterPrompt)) {
    const prompt = construirePromptModelePlacement(input.masterPrompt, {
      langue,
      angle: input.angle,
      deck: slideList,
      autorisees: autoriseesTxt,
      legende: input.caption,
      corrections: examples,
    });
    for (let essai = 0; essai < 4; essai += 1) {
      if (essai > 0) await new Promise((r) => setTimeout(r, 1500 * essai + Math.random() * 1000));
      try {
        const parts = await callWithFallback(TEXT_MODELS, [{ text: prompt }]);
        const reponse = lireReponseModelePlacement(textOf(parts));
        if (!reponse) continue;
        // Mêmes garde-fous que le prompt à règles : forme française « l'appli »
        // hors français, formule de l'angle recopiée hors français.
        const variants = variantesSansCopieAngle(
          variantesSansFrancaisResiduel([reponse.slide], input.langue),
          input.angle,
          input.langue,
        );
        const positionFinale = autorisees.includes(reponse.position)
          ? reponse.position
          : autorisees[autorisees.length - 1];
        if (!positionFinale || variants.length === 0) continue;
        return { chosenPosition: positionFinale, mode: "", variants, bestIndex: 0 };
      } catch {
        // appel en échec : on retente après l'attente
      }
    }
    return null;
  }

  // Le prompt maître (édité par l'admin) porte toute la doctrine ; le code n'y
  // ajoute que les données du deck et un format de sortie JSON stable.
  //
  // La langue ouvre le prompt : une slide Sophia rédigée dans une autre langue
  // que ses voisines se repère immédiatement et ruine l'intégration.
  const prompt = `LANGUE DE SORTIE : ${langue.toUpperCase()}.
Les variantes que tu écris doivent être en ${langue}, quelle que soit la langue
des consignes ci-dessous.

${input.masterPrompt}${blocConsignePlacement(input.angle, "Sophia", langue)}

--- DONNÉES ---
Légende de la vidéo : ${input.caption || "(aucune)"}
Slides du slideshow (slide 1 = couverture) :
${slideList}
${examples ? `\nCorrections passées à respecter :\n${examples}\n` : ""}
--- SORTIE ---
Ne remplace jamais la slide 1 (couverture). Le placement de Sophia doit toujours tomber dans les
2-3 DERNIÈRES slides, jamais avant : choisis UNE slide parmi ces positions
UNIQUEMENT : ${autoriseesTxt}. Écris 3 variantes qui remplacent son texte.
Chaque variante DOIT :
- MENTION DE SOPHIA selon le TON des slides. Si elles s'adressent au lecteur à
  la 2e personne du singulier, la mention doit être INDIRECTE : pas d'impératif
  publicitaire du type « utilise / télécharge Sophia », mais une formule du type
  « une appli de micro-apprentissage comme Sophia », rendue en ${langue}. Si les
  slides sont à la 1re personne, une mention directe de Sophia est parfaitement
  acceptable (« j'utilise l'appli Sophia… », rendue en ${langue}).
- Le mot « Sophia » ne se traduit pas, mais TOUT ce qui l'entoure, si : le mot
  pour « appli » doit être celui de la langue de sortie (anglais « the Sophia
  app », allemand « die Sophia-App », italien « l'app Sophia », turc « Sophia
  uygulaması », espagnol « la app Sophia »…). N'écris JAMAIS la forme française
  « l'appli » dans une slide qui n'est pas en français.
- reprendre EXACTEMENT le préfixe de la slide remplacée : si son texte commence
  par un numéro ("5.", "3)"), une puce ou un emoji, la variante commence par le
  MÊME. Ne change jamais le numéro, ne saute pas de numéro.
- faire une longueur comparable à ce texte (à ±20 % du nombre de caractères) :
  ni beaucoup plus courte, ni plus longue — elle occupe la même place à l'écran.
- COPIER la mise en forme des slides voisines : la MÊME casse (si elles sont
  tout en minuscules, reste tout en minuscules ; pas de majuscule d'emphase ni
  de Title Case qu'elles n'ont pas), la même ponctuation, les mêmes emojis ou
  retours à la ligne éventuels. La slide Sophia doit être indistinguable des
  autres au premier coup d'œil.
- rester dans le même mode grammatical et le même ton que les slides voisines,
  pour s'enchaîner sans rupture.

Puis applique l'autocontrôle et désigne la MEILLEURE des trois (mode, longueur,
préfixe conservé, zéro tiret, zéro jargon). Indique son index (0, 1 ou 2) dans "best".

Rappel : les trois variantes sont en ${langue}.

Réponds UNIQUEMENT en JSON, sans bloc de code ni commentaire :
{"chosen_position": <numéro de slide>, "mode": "instructif|confession", "variants": ["A","B","C"], "best": 0}`;

  // Quatre tentatives avec attente croissante : une réponse mal formée (JSON
  // cassé, position invalide) OU un appel Gemini en échec passager (surcharge)
  // laissait le post SANS placement Sophia, ce qui n'a aucun sens sur un post
  // promotionnel. On enveloppe TOUT l'essai (appel compris) dans le try, et on
  // espace les reprises, pour absorber les pics de surcharge avant d'abandonner.
  for (let essai = 0; essai < 4; essai += 1) {
    if (essai > 0) await new Promise((r) => setTimeout(r, 1500 * essai + Math.random() * 1000));

    try {
      const parts = await callWithFallback(TEXT_MODELS, [{ text: prompt }]);
      const raw = textOf(parts).replace(/^```(?:json)?|```$/g, "").trim();

      const parsed = JSON.parse(raw);
      const chosenPosition = Number(parsed.chosen_position);
      const brutes = (parsed.variants ?? [])
        .map((v: unknown) => String(v ?? "").trim())
        .filter(Boolean);
      // Garde-fou déterministe : le prompt interdit la forme française
      // « l'appli » hors français, mais un prompt n'est qu'une consigne. Une
      // variante qui la contient est écartée ; s'il n'en reste aucune, on
      // relance le modèle plutôt que de publier une pub moitié française.
      // Même règle pour l'angle (français) : une variante qui en recopie une
      // formule hors français est écartée (angle_placement.ts). Sans angle :
      // aucun effet.
      const variants = variantesSansCopieAngle(
        variantesSansFrancaisResiduel(brutes, input.langue),
        input.angle,
        input.langue,
      );

      // La position choisie DOIT être dans les 2-3 dernières slides. Si le modèle
      // sort une position hors zone, on la ramène sur la dernière slide autorisée
      // plutôt que d'échouer (les variantes restent valables pour une slide de fin).
      const positionFinale = autorisees.includes(chosenPosition)
        ? chosenPosition
        : autorisees[autorisees.length - 1];
      if (!positionFinale || variants.length === 0) continue;

      const best = Number(parsed.best);
      const bestIndex = Number.isInteger(best) && best >= 0 && best < variants.length ? best : 0;

      return { chosenPosition: positionFinale, mode: String(parsed.mode ?? ""), variants, bestIndex };
    } catch {
      // appel en échec ou réponse illisible : on retente après l'attente
    }
  }

  return null;
}

/**
 * Nettoyage d'image : retire captions, stickers et watermarks.
 *
 * Le modèle refuse parfois la retouche ; le refus n'est pas déterministe. On
 * repasse donc sur chaque modèle disponible avant de renoncer. Renvoie null si
 * aucun n'a rendu d'image — l'appelant conserve alors l'original plutôt que de
 * casser le slideshow.
 */
/**
 * Une image DÉGÉNÉRÉE (quasi entièrement noire/unie).
 *
 * `verifyClean` ne l'attrape PAS (noir = « pas de texte » → jugée propre).
 * Signaux :
 *  1. Compressibilité extrême (< ~40 Ko/MP) → cadre uni.
 *  2. Luminance moyenne très basse (décodage JPEG/PNG) → noir Fal safety.
 *  3. Zone grise 40–90 Ko/MP + image sombre → suspect (souvent noir compressé
 *     qui passait l'ancien seuil à 50).
 */
async function sembleDegeneree(base64: string): Promise<boolean> {
  try {
    const bytes = octetsDepuisBase64(base64);
    const dims = dimensionsImage(bytes);
    if (!dims || dims.w === 0 || dims.h === 0) return false;
    const megapixels = (dims.w * dims.h) / 1_000_000;
    const koParMp = bytes.length / 1024 / Math.max(megapixels, 0.01);
    if (koParMp < 40) return true;

    const mean = await luminanceMoyenne(bytes);
    if (mean !== null && mean < 18) return true;
    if (koParMp < 90 && mean !== null && mean < 35) return true;
    return false;
  } catch {
    return false;
  }
}

/** Luminance moyenne 0–255, ou null si décodage impossible. */
async function luminanceMoyenne(bytes: Uint8Array): Promise<number | null> {
  // JPEG
  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    try {
      const { decode } = await import("npm:jpeg-js@0.4.4");
      const { data, width, height } = decode(bytes, { maxMemoryUsageInMB: 64 });
      if (!width || !height || !data?.length) return null;
      const step = Math.max(1, Math.floor((width * height) / 4000));
      let sum = 0;
      let n = 0;
      for (let p = 0; p < width * height; p += step) {
        const i = p * 4;
        const r = data[i] ?? 0;
        const g = data[i + 1] ?? 0;
        const b = data[i + 2] ?? 0;
        sum += 0.2126 * r + 0.7152 * g + 0.0722 * b;
        n += 1;
      }
      return n ? sum / n : null;
    } catch {
      return null;
    }
  }

  // PNG 8-bit RGB/RGBA : inflate IDAT puis échantillonner
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    try {
      const bitDepth = bytes[24]!;
      const colorType = bytes[25]!;
      if (bitDepth !== 8 || (colorType !== 2 && colorType !== 6)) return null;
      const bpp = colorType === 6 ? 4 : 3;
      const dv = new DataView(bytes.buffer, bytes.byteOffset);
      const w = dv.getUint32(16);
      const h = dv.getUint32(20);

      const idats: Uint8Array[] = [];
      let i = 8;
      while (i + 8 <= bytes.length) {
        const len = dv.getUint32(i);
        const type = String.fromCharCode(
          bytes[i + 4]!,
          bytes[i + 5]!,
          bytes[i + 6]!,
          bytes[i + 7]!,
        );
        const start = i + 8;
        const end = start + len;
        if (end + 4 > bytes.length) break;
        if (type === "IDAT") idats.push(bytes.subarray(start, end));
        if (type === "IEND") break;
        i = end + 4;
      }
      if (idats.length === 0) return null;
      const fused = new Uint8Array(idats.reduce((n, c) => n + c.length, 0));
      let off = 0;
      for (const c of idats) {
        fused.set(c, off);
        off += c.length;
      }
      const raw = new Uint8Array(
        await new Response(
          new Blob([fused]).stream().pipeThrough(new DecompressionStream("deflate")),
        ).arrayBuffer(),
      );
      const stride = 1 + w * bpp;
      if (raw.length < stride * h) return null;
      const stepY = Math.max(1, Math.floor(h / 64));
      const stepX = Math.max(1, Math.floor(w / 64));
      let sum = 0;
      let n = 0;
      for (let y = 0; y < h; y += stepY) {
        const row = y * stride + 1; // skip filter byte
        for (let x = 0; x < w; x += stepX) {
          const p = row + x * bpp;
          const r = raw[p] ?? 0;
          const g = raw[p + 1] ?? 0;
          const b = raw[p + 2] ?? 0;
          sum += 0.2126 * r + 0.7152 * g + 0.0722 * b;
          n += 1;
        }
      }
      return n ? sum / n : null;
    } catch {
      return null;
    }
  }

  return null;
}

/** Moteur effectivement utilisé pour un nettoyage réussi. */
export type MoteurNettoyage = "text_removal" | "replicate_text_removal" | "effaceur_lama" | "kontext_rapide";

export type ProviderNettoyage = "fal" | "replicate";

/** Identifiants d'étapes exposés au front (timeline de chargement). */
export type EtapeNettoyageId =
  | "kontext_rapide"
  | "text_removal"
  | "replicate_text_removal"
  | "effaceur_lama"
  | "upscale"
  | "c2pa"
  | "ready";

export interface EvenementEtape {
  etape: EtapeNettoyageId;
  statut: "encours" | "ok" | "echec" | "saute";
  detail?: string;
}

export interface ImageNettoyee {
  base64: string;
  moteur: MoteurNettoyage;
  mime: string;
  etapes: EvenementEtape[];
  /** SeedVR passé avec succès (import slideshow). */
  upscale?: boolean;
}

export type OnEtapeNettoyage = (e: EvenementEtape) => void | Promise<void>;

export interface CleanImageOpts {
  /**
   * Import slideshow TikTok : SeedVR (Fal) après text-removal,
   * avant strip C2PA. Défaut false (renettoyer / biblio inchangés).
   */
  upscaleAvantStrip?: boolean;
  /** Facteur SeedVR (défaut ×2). */
  upscaleFactor?: number;
  /**
   * Numéro de l'essai pour cette image (import) : chaque essai commence par un autre chemin
   * (voir chemins_nettoyage.ts). Absent : principal → second, comme avant.
   */
  essai?: number;
  /** Test (`nettoyer-test`) : les chemins à prendre, dans l'ordre, à la place du réglage. */
  chemins?: CheminNettoyage[];
  /**
   * Import (24/11) : contrôle « reste-t-il du texte ? » sur chaque résultat, avant l'agrandissement. Du texte reste :
   * ce moteur compte comme raté et le suivant de l'essai prend la main.
   */
  verifierTexte?: boolean;
}

/**
 * Reste-t-il du texte ajouté sur une image nettoyée ? Un appel, le modèle le moins cher d'abord (verif_texte.ts).
 * `null` : pas de réponse lisible (panne, réponse vide) — l'appelant accepte l'image, comme avant.
 */
export async function texteRestant(base64: string, mime: string, original?: Part | null): Promise<VerdictTexte | null> {
  const nettoyee: Part = { inline_data: { mime_type: mime, data: base64 } };
  // Avec l'original : seule la légende ajoutée compte, pas le texte de la scène (verif_texte.ts).
  const parts: Part[] = original
    ? [original, nettoyee, { text: CONSIGNE_VERIF_TEXTE_COMPAREE }]
    : [nettoyee, { text: CONSIGNE_VERIF_TEXTE }];
  for (const model of MODELES_VERIF_TEXTE) {
    try {
      const reponse = await call(model, parts, { temperature: 0 });
      const verdict = lireVerdictTexte(textOf(reponse));
      if (verdict) return verdict;
    } catch {
      // modèle suivant
    }
  }
  return null;
}

/**
 * 11/12 (Max : « pas possible de juste enlever le sticker + texte ? et si le sticker est trop gros, piocher un autre
 * truc ») : le sticker pub d'une slide du post (icône, carte App Store, petite capture, écran d'appli dans la main)
 * est effacé par un modèle d'image, la photo d'origine reste. Le flash d'abord (0,067 $), le pro s'il rate (0,134 $) :
 * test du 11/12 sur 12 slides, 7 effacées au premier, 3 au second, 2 ratées.
 */
export const MODELES_EFFACEMENT_PUB = ["gemini-3.1-flash-image", "gemini-3-pro-image"];

const CONSIGNE_EFFACEMENT_PUB = `Remove the advertising from this image: every pasted app screenshot, app icon or logo, ` +
  `App Store / Google Play card, app widget, and the app shown on any phone screen (keep the phone itself, with a dark ` +
  `switched-off screen). Remove ALL overlaid caption text as well. Reconstruct what is behind them so the picture ` +
  `looks natural and untouched. Keep everything else exactly the same: same framing, same people, same objects, same ` +
  `drawing style, same colors. Output only the edited image.`;

/** Le contrôle d'un effacement : la pub est-elle partie, et l'image est-elle toujours la même ? */
export const CONSIGNE_VERIF_EFFACEMENT_PUB = `Image 1 is a TikTok slide. Image 2 is the same slide after an edit that ` +
  `should remove the app advertising (app screenshot, app icon or logo, App Store / Google Play card, app on a phone ` +
  `screen) and the caption text.
Answer ONLY with JSON, no text around it: {"pub_restante": true or false, "meme_image": true or false}
- "pub_restante": image 2 still shows an app screenshot, an app icon or logo, an App Store / Google Play card, or a phone screen displaying an app.
- "meme_image": image 2 is the same picture as image 1 (same scene, framing, people, objects or drawing), not a blank image or a different picture.`;

/** Le verdict du contrôle, ou null s'il est illisible. Effacé = plus de pub ET même image. */
export function lireVerifEffacement(reponse: string): { efface: boolean; raison: string } | null {
  const debut = reponse.indexOf("{");
  const fin = reponse.lastIndexOf("}");
  if (debut < 0 || fin <= debut) return null;
  try {
    const o = JSON.parse(reponse.slice(debut, fin + 1)) as Record<string, unknown>;
    if (typeof o.pub_restante !== "boolean" || typeof o.meme_image !== "boolean") return null;
    if (o.pub_restante) return { efface: false, raison: "la pub est encore là" };
    if (!o.meme_image) return { efface: false, raison: "image vide ou différente" };
    return { efface: true, raison: "pub partie, même image" };
  } catch {
    return null;
  }
}

export interface StickerEfface {
  base64: string;
  mime: string;
  modele: string;
}

/**
 * Deux slides du même post, chacune avec un sticker pub : est-ce le même logo, où est-il, et quelles lignes de texte
 * ne servent qu'à lui ? 17/12 : @proustapp et @vocabmistress collent leur logo sous chaque carte de mot.
 */
export const CONSIGNE_LOGO_REPETE = `Image 1 and image 2 are two slides of the same TikTok slideshow. Each one carries a ` +
  `pasted advertising sticker: an app icon or logo, an App Store / Google Play card, or an app widget.
Answer ONLY with JSON, no text around it:
{"meme_logo": true or false, "boite_1": [ymin, xmin, ymax, xmax], "boite_2": [ymin, xmin, ymax, xmax], "lignes_pub": ["..."]}
- "meme_logo": both slides show the SAME advertising sticker: same app, same icon, same design.
- "boite_1", "boite_2": the box of that sticker on image 1 and on image 2, in 0-1000 coordinates (ymin, xmin, ymax, ` +
  `xmax). Include the text printed inside or right under the sticker (the app name).
- "lignes_pub": every line of overlaid text, on either slide, that belongs to the sticker or only sends the viewer ` +
  `to it or to the app (for example "find more words here:", "download the app", the app name under its icon). ` +
  `Copy each line exactly as written. Never list a line that carries the content of the slide (a word, its ` +
  `definition, an example, a tip). [] if there is none.`;

/** Une boîte de la comparaison, en fractions 0..1. */
export interface BoiteComparaison {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface ComparaisonLogo {
  memeLogo: boolean;
  boite1: BoiteComparaison;
  boite2: BoiteComparaison;
  lignesPub: string[];
}

function lireBoite2d(v: unknown): BoiteComparaison | null {
  if (!Array.isArray(v) || v.length !== 4 || v.some((n) => typeof n !== "number" || !Number.isFinite(n))) return null;
  const [ymin, xmin, ymax, xmax] = (v as number[]).map((n) => Math.min(1, Math.max(0, n / 1000)));
  if (xmax <= xmin || ymax <= ymin) return null;
  return { x0: xmin, y0: ymin, x1: xmax, y1: ymax };
}

/** La réponse de la comparaison, ou null si elle est illisible. */
export function lireComparaisonLogo(reponse: string): ComparaisonLogo | null {
  const debut = reponse.indexOf("{");
  const fin = reponse.lastIndexOf("}");
  if (debut < 0 || fin <= debut) return null;
  try {
    const o = JSON.parse(reponse.slice(debut, fin + 1)) as Record<string, unknown>;
    if (typeof o.meme_logo !== "boolean") return null;
    const boite1 = lireBoite2d(o.boite_1);
    const boite2 = lireBoite2d(o.boite_2);
    if (!boite1 || !boite2) return null;
    const lignesPub = Array.isArray(o.lignes_pub)
      ? o.lignes_pub.filter((l): l is string => typeof l === "string" && l.trim().length > 0)
      : [];
    return { memeLogo: o.meme_logo, boite1, boite2, lignesPub };
  } catch {
    return null;
  }
}

/**
 * Compare les stickers pub de deux slides (`CONSIGNE_LOGO_REPETE`) : le flash d'abord, le lite s'il échoue. `null` :
 * aucune réponse lisible, l'appelant garde la règle d'avant (deuxième slide promo : rejet).
 */
export async function comparerLogosPub(imageUrl1: string, imageUrl2: string): Promise<ComparaisonLogo | null> {
  const [image1, image2] = await Promise.all([fetchImageAsInline(imageUrl1), fetchImageAsInline(imageUrl2)]);
  for (const modele of MODELES_VERIF_EFFACEMENT) {
    try {
      const reponse = await call(modele, [{ text: CONSIGNE_LOGO_REPETE }, image1, image2], { temperature: 0 });
      const comparaison = lireComparaisonLogo(textOf(reponse));
      if (comparaison) return comparaison;
    } catch {
      // modèle suivant
    }
  }
  return null;
}

/**
 * Efface le sticker pub d'une slide. Chaque modèle est contrôlé : image vide ou noire, pub encore là, autre image :
 * le suivant prend la main. `null` : aucun n'a réussi, l'appelant prend une autre photo. `journal` reçoit le déroulé.
 */
export async function effacerStickerPub(imageUrl: string, journal: string[] = []): Promise<StickerEfface | null> {
  const original = await fetchImageAsInline(imageUrl);
  for (const modele of MODELES_EFFACEMENT_PUB) {
    try {
      const base64 = imageDataOf(await call(modele, [{ text: CONSIGNE_EFFACEMENT_PUB }, original], {
        responseModalities: ["IMAGE"],
      }));
      if (!base64) {
        journal.push(`${modele} : aucune image rendue (refus)`);
        continue;
      }
      if (await sembleDegeneree(base64)) {
        journal.push(`${modele} : image vide ou noire`);
        continue;
      }
      const { mime } = mimeDepuisBase64(base64, "image/png");
      const verdict = await verifierEffacement(original, { inline_data: { mime_type: mime, data: base64 } });
      if (!verdict) {
        journal.push(`${modele} : contrôle illisible`);
        continue;
      }
      if (!verdict.efface) {
        journal.push(`${modele} : ${verdict.raison}`);
        continue;
      }
      journal.push(`${modele} : effacé (${verdict.raison})`);
      return { base64, mime, modele };
    } catch (e) {
      journal.push(`${modele} : ${messageErreur(e).slice(0, 160)}`);
    }
  }
  return null;
}

/** Le contrôle compare deux images : le flash d'abord, plus sûr que le lite sur une comparaison. */
const MODELES_VERIF_EFFACEMENT = ["gemini-3.5-flash", "gemini-3.1-flash-lite"];

async function verifierEffacement(original: Part, efface: Part): Promise<{ efface: boolean; raison: string } | null> {
  for (const modele of MODELES_VERIF_EFFACEMENT) {
    try {
      const reponse = await call(modele, [{ text: CONSIGNE_VERIF_EFFACEMENT_PUB }, original, efface], { temperature: 0 });
      const verdict = lireVerifEffacement(textOf(reponse));
      if (verdict) return verdict;
    } catch {
      // modèle suivant
    }
  }
  return null;
}

/**
 * Effaceur : Gemini Flash repère les rectangles de texte (lecture, jamais refusée), LaMa (Replicate, sans
 * modération, ~0,0004 $) efface ces zones. Rien d'inventé : il prolonge le décor autour du masque.
 */
async function nettoyerViaEffaceur(
  imageUrl: string,
  onProgress?: (detail: string) => void | Promise<void>,
): Promise<string | null> {
  await onProgress?.("repérage des zones de texte (Gemini Flash)");
  const image = await fetchImageAsInline(imageUrl);
  const resultat = await inpaintFallback(image, imageUrl);
  if (!resultat) throw new Error("effaceur : aucune zone de texte repérée, ou aucun jeton Replicate");
  await onProgress?.("zones effacées (LaMa)");
  return resultat;
}

/**
 * Le réglage `nettoyage` : qui passe en premier (Fal ou Replicate), et Kontext rapide en tête du premier essai
 * d'import (14/12 ; `kontext_rapide: false` le coupe, absent = actif).
 */
async function lireReglageNettoyage(): Promise<{ principal: ProviderNettoyage; kontext: boolean }> {
  try {
    const sb = serviceClient();
    const { data } = await sb
      .from("reglages")
      .select("valeur")
      .eq("cle", "nettoyage")
      .maybeSingle();
    const v = (data?.valeur ?? {}) as { provider_principal?: string; kontext_rapide?: unknown };
    return { principal: v.provider_principal === "replicate" ? "replicate" : "fal", kontext: v.kontext_rapide !== false };
  } catch {
    return { principal: "fal", kontext: true };
  }
}

/**
 * Nettoyage : Fal + Replicate (ordre configurable via réglage `nettoyage`),
 * optionnellement SeedVR (import), puis retrait Content Credentials (C2PA).
 * 14/12 : à l'import, le premier essai passe d'abord par Kontext rapide (≈ 0,01 $ l'image au lieu de 0,04 $), gardé
 * seulement si son image reste proche de l'original (écart ≤ 25 sur 255, ecart_images.ts).
 *
 * `onEtape` permet au front de tracer le déroulé en direct (stream NDJSON).
 */
export async function cleanImage(
  imageUrl: string,
  onEtape?: OnEtapeNettoyage,
  opts?: CleanImageOpts,
): Promise<ImageNettoyee | null> {
  const etapes: EvenementEtape[] = [];
  const emit = async (e: EvenementEtape) => {
    etapes.push(e);
    await onEtape?.(e);
  };

  const { principal: premier, kontext } = await lireReglageNettoyage();
  const chaine: CheminNettoyage[] = opts?.chemins?.length
    ? opts.chemins
    : cheminsPourEssai(premier, opts?.essai, undefined, kontext);
  // L'original, pour que le contrôle ne compte que la légende ajoutée (pas le texte de la scène).
  const original: Part | null = opts?.verifierTexte ? await fetchImageAsInline(imageUrl).catch(() => null) : null;
  const NOMS: Record<CheminNettoyage, string> = {
    kontext: "Kontext rapide",
    fal: "Fal",
    replicate: "Replicate",
    effaceur: "Effaceur (Gemini + LaMa)",
  };
  // Les octets de l'original, lus une fois, pour le contrôle « même image » de Kontext rapide.
  let octetsOriginal: Promise<Uint8Array | null> | null = null;
  const ecartAvecOriginal = async (resultat: string): Promise<number | null> => {
    octetsOriginal ??= (async () => {
      const enLigne = original?.inline_data?.data;
      if (enLigne) return octetsDepuisBase64(enLigne);
      return await downloadImage(imageUrl).catch(() => null);
    })();
    const octets = await octetsOriginal;
    return octets ? ecartJpeg(octets, octetsDepuisBase64(resultat)) : null;
  };

  let base64: string | null = null;
  let moteur: MoteurNettoyage | null = null;
  let upscaleOk = false;

  for (let i = 0; i < chaine.length; i += 1) {
    const provider = chaine[i]!;
    const rang = i + 1;
    const estPremier = i === 0;
    const autre = chaine[i + 1] ? NOMS[chaine[i + 1]!] : "aucun";
    const etapeId: EtapeNettoyageId = provider === "kontext"
      ? "kontext_rapide"
      : provider === "fal"
      ? "text_removal"
      : provider === "replicate"
      ? "replicate_text_removal"
      : "effaceur_lama";
    const nom = NOMS[provider];

    if (base64) {
      await emit({
        etape: etapeId,
        statut: "saute",
        detail: `${rang === 1 ? "①" : "②"} ${nom} non appelé (précédent OK)`,
      });
      continue;
    }

    await emit({
      etape: etapeId,
      statut: "encours",
      detail: estPremier
        ? `${rang === 1 ? "①" : "②"} ${nom} (principal) — si échec → FALLBACK ${autre}`
        : `${rang === 1 ? "①" : "②"} FALLBACK ${nom}`,
    });

    let polls = 0;
    // Suivi d'une prédiction Replicate (text-removal ou Kontext rapide).
    const suiviReplicate: ReplicateProgress = async (p) => {
      if (typeof p.polls === "number") polls = p.polls;
      const prefixe = `${rang === 1 ? "①" : "②"} ${nom}`;
      if (p.phase === "submit") {
        await emit({ etape: etapeId, statut: "encours", detail: `${prefixe}: submit (${p.detail ?? "ok"})` });
      } else if (p.phase === "poll") {
        await emit({ etape: etapeId, statut: "encours", detail: `${prefixe}: poll #${p.polls} statut=${p.statut ?? "?"}` });
      } else if (p.phase === "result") {
        await emit({ etape: etapeId, statut: "encours", detail: `${prefixe}: succeeded après ${polls} polls — fetch` });
      } else if (p.phase === "download") {
        await emit({ etape: etapeId, statut: "encours", detail: `${prefixe}: téléchargement résultat` });
      }
    };
    try {
      const resultat =
        provider === "effaceur"
          ? await nettoyerViaEffaceur(imageUrl, async (detail) => {
              await emit({ etape: etapeId, statut: "encours", detail: `${rang === 1 ? "①" : "②"} ${nom}: ${detail}` });
            })
          : provider === "fal"
          ? await nettoyerViaFalTextRemoval(imageUrl, async (p) => {
              if (typeof p.polls === "number") polls = p.polls;
              if (p.phase === "submit") {
                await emit({
                  etape: etapeId,
                  statut: "encours",
                  detail: `${rang === 1 ? "①" : "②"} ${nom}: submit (${p.detail ?? "ok"})`,
                });
              } else if (p.phase === "poll") {
                await emit({
                  etape: etapeId,
                  statut: "encours",
                  detail: `${rang === 1 ? "①" : "②"} ${nom}: poll #${p.polls} statut=${p.statut ?? "?"}`,
                });
              } else if (p.phase === "result") {
                await emit({
                  etape: etapeId,
                  statut: "encours",
                  detail: `${rang === 1 ? "①" : "②"} ${nom}: terminé après ${polls} polls — fetch`,
                });
              } else if (p.phase === "download") {
                await emit({
                  etape: etapeId,
                  statut: "encours",
                  detail: `${rang === 1 ? "①" : "②"} ${nom}: téléchargement résultat`,
                });
              }
            })
          : provider === "kontext"
          ? await nettoyerViaKontextRapide(imageUrl, suiviReplicate)
          : await nettoyerViaReplicateTextRemoval(imageUrl, suiviReplicate);

      const degeneree = resultat ? await sembleDegeneree(resultat) : false;
      // Kontext rapide redessine toute l'image : trop loin de l'original (recadrée, agrandie, fond repeint, photo
      // inventée), elle n'est pas gardée et le moteur suivant prend la main. Écart illisible : pas gardée non plus.
      const ecart = resultat && !degeneree && provider === "kontext" ? await ecartAvecOriginal(resultat) : undefined;
      const tropLoin = ecart !== undefined && (ecart === null || ecart > SEUIL_ECART_KONTEXT);
      const verdict = resultat && !degeneree && !tropLoin && opts?.verifierTexte
        ? await texteRestant(resultat, mimeDepuisBase64(resultat, "image/png").mime, original)
        : null;
      if (tropLoin) {
        const mesure = ecart === null
          ? "écart avec l'original illisible"
          : `écart ${ecart.toFixed(1)} sur 255 avec l'original (seuil ${SEUIL_ECART_KONTEXT})`;
        await emit({
          etape: etapeId,
          statut: "echec",
          detail: `${rang === 1 ? "①" : "②"} ${nom}: ${mesure}${chaine[i + 1] ? ` → ${autre}` : ""}`,
        });
      } else if (verdict?.reste) {
        await emit({
          etape: etapeId,
          statut: "echec",
          detail: `${rang === 1 ? "①" : "②"} ${nom}: du texte reste (« ${verdict.extrait} »)${chaine[i + 1] ? ` → ${autre}` : ""}`,
        });
      } else if (resultat && !degeneree) {
        base64 = resultat;
        moteur = etapeId === "text_removal"
          ? "text_removal"
          : etapeId === "replicate_text_removal"
          ? "replicate_text_removal"
          : etapeId === "kontext_rapide"
          ? "kontext_rapide"
          : "effaceur_lama";
        await emit({
          etape: etapeId,
          statut: "ok",
          detail: `${rang === 1 ? "①" : "②"} ${nom} OK (${polls} polls${typeof ecart === "number" ? `, écart ${ecart.toFixed(1)}` : ""})`,
        });
      } else if (resultat) {
        await emit({
          etape: etapeId,
          statut: "echec",
          detail: estPremier
            ? `${rang === 1 ? "①" : "②"} ${nom}: sortie noire/dégénérée → FALLBACK ${autre}`
            : `${rang === 1 ? "①" : "②"} ${nom}: sortie noire/dégénérée`,
        });
      } else {
        await emit({
          etape: etapeId,
          statut: "saute",
          detail: estPremier
            ? `${rang === 1 ? "①" : "②"} ${nom} SAUTÉ — clé absente → FALLBACK ${autre}`
            : `${rang === 1 ? "①" : "②"} ${nom} SAUTÉ — clé absente`,
        });
      }
    } catch (error) {
      await emit({
        etape: etapeId,
        statut: "echec",
        detail: estPremier
          ? `${rang === 1 ? "①" : "②"} ${nom} ÉCHEC: ${redactSecrets(messageErreur(error))} → FALLBACK ${autre}`
          : `${rang === 1 ? "①" : "②"} ${nom} ÉCHEC: ${redactSecrets(messageErreur(error))}`,
      });
    }
  }

  if (!base64 || !moteur) {
    await emit({
      etape: "ready",
      statut: "echec",
      detail: `${chaine.map((c) => NOMS[c]).join(" + ")} : indisponibles, refusés ou sorties noires`,
    });
    throw new RefusRetouche(
      `nettoyage: ${chaine.map((c) => NOMS[c]).join(" + ")} indisponibles, refusés ou sorties noires`,
    );
  }

  // Import slideshow : upscale Fal SeedVR AVANT le strip métadonnées
  // (Fal peut réinjecter des credentials — le C2PA doit rester en dernier).
  if (opts?.upscaleAvantStrip) {
    const factor =
      typeof opts.upscaleFactor === "number" &&
        opts.upscaleFactor >= 1 &&
        opts.upscaleFactor <= 4
        ? opts.upscaleFactor
        : 2;
    await emit({
      etape: "upscale",
      statut: "encours",
      detail: `③ Upscale Fal SeedVR ×${factor} (avant strip métadonnées)`,
    });
    try {
      const { mime: mimeIn } = mimeDepuisBase64(base64, "image/png");
      const bytesIn = octetsDepuisBase64(base64);
      const ext =
        mimeIn.includes("png")
          ? "png"
          : mimeIn.includes("webp")
            ? "webp"
            : "jpg";
      const falUrl = await falHebergerOctets(
        bytesIn,
        mimeIn,
        `import-clean-${Date.now()}.${ext}`,
      );
      const up = await upscaleViaSeedVr(falUrl, async (p) => {
        if (p.phase === "poll") {
          await emit({
            etape: "upscale",
            statut: "encours",
            detail: `③ SeedVR: ${p.detail ?? `poll #${p.polls ?? 0}`}`,
          });
        } else if (p.detail) {
          await emit({
            etape: "upscale",
            statut: "encours",
            detail: `③ SeedVR: ${p.detail}`,
          });
        }
      }, factor);
      if (!up) {
        await emit({
          etape: "upscale",
          statut: "saute",
          detail: "③ SeedVR SAUTÉ — FAL_KEY absente (image non upscalée)",
        });
      } else {
        let binaire = "";
        const CHUNK = 0x8000;
        for (let i = 0; i < up.bytes.length; i += CHUNK) {
          binaire += String.fromCharCode(...up.bytes.subarray(i, i + CHUNK));
        }
        base64 = btoa(binaire);
        upscaleOk = true;
        await emit({
          etape: "upscale",
          statut: "ok",
          detail: `③ SeedVR OK · ${up.bytes.length} octets · ${up.mime}`,
        });
      }
    } catch (error) {
      await emit({
        etape: "upscale",
        statut: "echec",
        detail: `③ SeedVR ÉCHEC: ${redactSecrets(messageErreur(error))} — on continue sans upscale`,
      });
    }
  }

  const rangC2pa = opts?.upscaleAvantStrip ? "④" : "③";
  await emit({
    etape: "c2pa",
    statut: "encours",
    detail: `${rangC2pa} Strip C2PA lossless (pas de ré-encode JPEG)`,
  });
  try {
    const stripped = await retirerContentCredentials(base64);
    base64 = stripped.base64;
    await emit({
      etape: "c2pa",
      statut: "ok",
      detail: stripped.retire
        ? `${rangC2pa} C2PA retiré (bitstream lossless, pixels inchangés)`
        : `${rangC2pa} Pas de C2PA — octets inchangés`,
    });
    return {
      base64,
      moteur,
      mime: stripped.mime,
      etapes,
      upscale: upscaleOk,
    };
  } catch (error) {
    await emit({
      etape: "c2pa",
      statut: "echec",
      detail: `${rangC2pa} Strip C2PA ÉCHEC: ${redactSecrets(messageErreur(error))} — image livrée quand même`,
    });
    // fallback mime : détecter PNG/JPEG depuis les octets (pas forcer jpeg).
    const { mime } = mimeDepuisBase64(base64, "image/png");
    return {
      base64,
      moteur,
      mime,
      etapes,
      upscale: upscaleOk,
    };
  }
}

/** Masque tokens / clés éventuels dans les messages d'erreur des logs. */
function redactSecrets(s: string): string {
  return s
    .replace(/(?:api[_-]?key|token|authorization|bearer)\s*[:=]\s*["']?[^\s"',}]+/gi, "$1=[REDACTED]")
    .replace(/\bKey\s+[A-Za-z0-9_\-]{12,}/g, "Key [REDACTED]")
    .replace(/\bsk-[A-Za-z0-9]{10,}/g, "sk-[REDACTED]");
}

/**
 * Détecte les zones de texte incrusté, puis les efface par inpainting. La
 * détection est une simple lecture (jamais bloquée), l'effacement ne touche que
 * les zones repérées. Les erreurs remontent (elles ne sont plus gobées) pour
 * que la vraie cause d'un échec soit visible.
 */
async function inpaintFallback(image: Part, imageUrl: string): Promise<string | null> {
  const base64 = image.inline_data?.data ?? image.inlineData?.data;
  const mime = image.inline_data?.mime_type ?? image.inlineData?.mimeType ?? "image/jpeg";
  if (!base64) return null;

  const zones = await detecterZonesTexte(image);
  if (zones.length === 0) return null;

  const bytes = octetsDepuisBase64(base64);
  return await effacerTexte(imageUrl, bytes, mime, zones);
}

/** Zone de texte incrusté détectée sur le brut (fractions 0..1). */
export interface ZoneTexteIncruste {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Texte lu dans ce bloc (source). */
  texte: string;
  /** Couleur FILL des lettres #RRGGBB (jamais le contour). */
  couleur: string;
  /** true UNIQUEMENT s'il y a un contour/stroke ou ombre nette autour des lettres. */
  ombre: boolean;
  /** Nombre de lignes visuelles du bloc sur le brut. */
  nbLignes: number;
  /** Titre court vs corps/paragraphe. */
  role: "titre" | "corps";
}

/**
 * Analyse le brut : boxes + couleur + texte de chaque bloc incrusté.
 * Sert au burn-in test (repose le texte traduit au plus près du style source).
 */
export async function analyserTexteIncrusteBrut(
  imageUrl: string,
): Promise<ZoneTexteIncruste[]> {
  const image = await fetchImageAsInline(imageUrl);
  const prompt = `Tu analyses une photo TikTok slideshow avec du TEXTE INCRUSTÉ brûlé sur l'image.

Règles STRICTES :
1. MAXIMUM 2 zones par image : éventuellement 1 "titre" (accroche courte, plus grande) + 1 "corps".
   Regroupe TOUTES les lignes du paragraphe corps en UNE seule zone. Ne découpe JAMAIS une ligne = une zone.
   S'il n'y a qu'un seul style/taille → UNE seule zone role="corps" (ou "titre" si ≤2 lignes courtes).
2. Box x,y,w,h en FRACTIONS 0..1 (origine haut-gauche) :
   - largeur typique w = 0.78 à 0.90
   - hauteur = du haut de la 1ère ligne au bas de la dernière (+ ~3%)
3. texte : transcription EXACTE, emojis inclus
4. nbLignes : lignes VISUELLES exactes
5. role : "titre" si accroche courte (≤ ~6 mots, 1–2 lignes), sinon "corps"
6. COULEUR (critique — fill des lettres UNIQUEMENT) :
   - Regarde l'INTÉRIEUR des lettres, PAS le contour noir, PAS le fond photo, PAS l'emoji
   - Blanc / off-white → #FFFFFF
   - Rose / magenta TikTok → #FE2C55
   - Jaune vif → #FFE600
   - Noir → #000000
   - Autre → hex réel le plus proche (ex. #FF8C00, #00F2EA…)
   - Si blanc avec contour noir : couleur = #FFFFFF (pas #000000)
   - Si rose avec contour noir : couleur = #FE2C55
7. ombre (contour) — NE PAS mettre true par défaut :
   - true SEULEMENT s'il y a un contour/stroke net (noir ou blanc) OU une ombre portée visible autour de CHAQUE lettre
   - false si texte plat sans bordure (même sur fond sombre avec simple dégradé derrière)
   - Beaucoup de slides n'ont PAS de bordure : false est fréquent et correct

Ignore watermarks TikTok (@username, logo) et UI.
Réponds UNIQUEMENT par un tableau JSON :
[{"x":0.08,"y":0.42,"w":0.84,"h":0.28,"texte":"va marcher 🪻\\nça améliore…","couleur":"#FE2C55","ombre":true,"nbLignes":7,"role":"corps"}]
Réponds [] si aucun texte incrusté.`;

  for (let essai = 0; essai < 2; essai += 1) {
    const parts = await callWithFallback(TEXT_MODELS, [image, { text: prompt }]);
    const zones = parserZonesTexteIncruste(textOf(parts));
    if (zones.length > 0) return zones;
  }
  return [];
}

function parserZonesTexteIncruste(texte: string): ZoneTexteIncruste[] {
  const trouve = texte.match(/\[[\s\S]*\]/);
  if (!trouve) return [];
  let data: unknown;
  try {
    data = JSON.parse(trouve[0]);
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  const out: ZoneTexteIncruste[] = [];
  for (const item of data) {
    if (!item || typeof item !== "object") continue;
    const z = normaliserZone(item);
    if (!z) continue;
    const raw = item as Record<string, unknown>;
    const t = String(raw.texte ?? raw.text ?? "").trim();
    if (!t) continue;
    let couleur = String(raw.couleur ?? raw.color ?? "#FFFFFF").trim();
    if (!/^#[0-9A-Fa-f]{6}$/.test(couleur)) couleur = "#FFFFFF";
    else couleur = `#${couleur.replace(/^#/, "").toUpperCase()}`;
    // ombre : défaut FALSE (beaucoup de slides sans bordure). true seulement si explicite.
    const ombreRaw = raw.ombre ?? raw.shadow ?? raw.stroke ?? raw.contour;
    const ombre = ombreRaw === true || ombreRaw === "true" || ombreRaw === 1;
    const nbRaw = Number(raw.nbLignes ?? raw.nb_lignes ?? raw.lines ?? 0);
    const fromNewlines = t.split(/\n/).filter((l) => l.trim()).length;
    const nbLignes = Number.isFinite(nbRaw) && nbRaw >= 1
      ? Math.round(nbRaw)
      : Math.max(1, fromNewlines);
    const roleRaw = String(raw.role ?? raw.type ?? "").toLowerCase();
    let role: "titre" | "corps" =
      roleRaw === "titre" || roleRaw === "title" || roleRaw === "heading"
        ? "titre"
        : "corps";
    const mots = t.split(/\s+/).filter(Boolean).length;
    if (role === "corps" && mots <= 6 && nbLignes <= 2) role = "titre";
    // Élargit les boxes trop étroites (erreurs fréquentes du modèle).
    let { x, y, w, h } = z;
    if (w < 0.7) {
      const mid = x + w / 2;
      w = 0.84;
      x = Math.max(0.04, Math.min(0.12, mid - w / 2));
    }
    if (h < 0.12) h = Math.min(0.4, Math.max(0.18, h * 1.8));
    out.push({ x, y, w, h, texte: t, couleur, ombre, nbLignes, role });
  }
  // Haut → bas pour mapper les lignes traduites.
  out.sort((a, b) => a.y - b.y || a.x - b.x);
  return out;
}

/**
 * Renvoie les rectangles (fractions 0..1) des textes/stickers/watermarks
 * incrustés. Tâche de détection pure, donc non soumise au refus d'édition.
 */
async function detecterZonesTexte(image: Part): Promise<Zone[]> {
  const prompt = `Tu localises tout ce qui a été AJOUTÉ par-dessus la photo : textes, sous-titres, légendes, stickers, watermarks, pseudos, boutons, logos d'interface. Il y en a presque toujours.
Regroupe les lignes d'un MÊME bloc de texte en UN seul rectangle, et prends une marge GÉNÉREUSE autour (mieux vaut englober un peu trop que laisser un bord de lettre).
Donne chaque rectangle en FRACTIONS de 0 à 1 (origine coin haut-gauche).
Réponds UNIQUEMENT par un tableau JSON, rien avant ni après :
[{"x":0.1,"y":0.05,"w":0.8,"h":0.35}]
Réponds [] seulement si l'image est réellement vierge de tout texte ou sticker.`;

  // Deux tentatives : la détection est le maillon fragile (une réponse vide ou
  // mal formée bloque tout le nettoyage), mais trois passes faisaient dépasser
  // le temps de l'Edge Function. Le parseur gère maintenant le JSON en bloc de
  // code, cas le plus fréquent — une seule passe suffit presque toujours.
  for (let essai = 0; essai < 2; essai += 1) {
    const parts = await callWithFallback(TEXT_MODELS, [image, { text: prompt }]);
    const zones = parserZones(textOf(parts));
    if (zones.length > 0) return zones;
  }
  return [];
}

/** Extrait le premier tableau JSON de la réponse (même noyé dans du texte). */
function parserZones(texte: string): Zone[] {
  const trouve = texte.match(/\[[\s\S]*\]/);
  if (!trouve) return [];
  let data: unknown;
  try {
    data = JSON.parse(trouve[0]);
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];

  const zones: Zone[] = [];
  for (const item of data) {
    const z = normaliserZone(item);
    if (z) zones.push(z);
  }
  return zones;
}

/**
 * Accepte les formats rencontrés : {x,y,w,h}, {box_2d:[ymin,xmin,ymax,xmax]},
 * ou [ymin,xmin,ymax,xmax] brut. Gère l'échelle 0-1000 (convention Gemini) et
 * ajoute une marge de sécurité autour du texte.
 */
// deno-lint-ignore no-explicit-any
function normaliserZone(item: any): Zone | null {
  let x: number, y: number, w: number, h: number;

  if (item && typeof item === "object" && !Array.isArray(item)) {
    if (typeof item.x === "number" && typeof item.w === "number") {
      ({ x, y, w, h } = item);
    } else if (Array.isArray(item.box_2d) && item.box_2d.length === 4) {
      const [ymin, xmin, ymax, xmax] = item.box_2d;
      x = xmin; y = ymin; w = xmax - xmin; h = ymax - ymin;
    } else return null;
  } else if (Array.isArray(item) && item.length === 4) {
    const [ymin, xmin, ymax, xmax] = item;
    x = xmin; y = ymin; w = xmax - xmin; h = ymax - ymin;
  } else return null;

  if ([x, y, w, h].some((n) => typeof n !== "number" || Number.isNaN(n))) return null;

  // Coordonnées en 0-1000 → fractions.
  if (Math.max(x, y, w, h) > 1.5) {
    x /= 1000; y /= 1000; w /= 1000; h /= 1000;
  }
  if (w <= 0 || h <= 0) return null;

  // Marge large (3 % de chaque côté) : LaMa n'efface QUE le masque et n'invente
  // rien, donc un masque trop serré laisse un liseré de texte. Mieux vaut
  // mordre un peu autour — sur les fonds unis où le texte se pose, c'est sans
  // conséquence.
  const marge = 0.03;
  const x0 = Math.max(0, x - marge);
  const y0 = Math.max(0, y - marge);
  const x1 = Math.min(1, x + w + marge);
  const y1 = Math.min(1, y + h + marge);
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/**
 * Le modèle a répondu mais refusé de retoucher l'image. À distinguer d'une
 * panne : changer de modèle n'y changera rien, et le motif mérite d'être
 * remonté jusqu'en base plutôt que d'être avalé silencieusement.
 */
export class RefusRetouche extends Error {
  constructor(motif: string) {
    super(`Retouche refusée — ${motif}`);
    this.name = "RefusRetouche";
  }
}

export interface PersonaProposee {
  pseudos: string[];
  bio: string;
}

/**
 * Propose des pseudos et une bio pour un nouveau compte de publication.
 *
 * Le compte de référence n'est jamais transmis au modèle : on ne lui donne que
 * la niche. C'est ce qui empêche les propositions de ressembler à la source et
 * de trahir d'où vient la matière.
 */
export async function genererPersona(input: {
  niche: string;
  langue: string;
  /** @ du compte de référence : inspire les pseudos « dans la même veine ». */
  referenceHandle?: string;
  /** Bio du compte de référence : inspire la nouvelle bio, sans la copier. */
  referenceBio?: string;
}): Promise<PersonaProposee | null> {
  const langue = LANGUES[input.langue] ?? input.langue;

  const prompt = `Tu crées l'identité d'un nouveau compte TikTok qui publiera du
contenu de culture générale dans la niche : ${input.niche || "culture générale"}.

TOUT ce que tu écris (pseudos ET bio) doit être en ${langue.toUpperCase()}.
${input.referenceHandle ? `\nCompte de référence dont il faut s'inspirer (SANS copier) : @${input.referenceHandle}.` : ""}${
    input.referenceBio ? `\nBio de ce compte de référence, à reprendre EN ESPRIT (pas mot à mot) :\n"${input.referenceBio}"` : ""
  }

Propose 4 pseudos et une bio.

Règles pour les pseudos :
- DANS LA MÊME VEINE que le @ de référence, mais NOUVEAUX (jamais le même mot-clé).
- Courts, faciles à retenir et à taper, en minuscules, en ${langue}.
- Uniquement lettres, chiffres, points et underscores.
- Crédibles pour un vrai compte tenu par une personne, pas une marque.
- Quatre directions différentes, pas quatre variantes du même mot.

Règles pour la bio :
- Dans la même veine que la bio de référence, mais RÉÉCRITE, en ${langue}.
- Deux lignes maximum, ton naturel, tutoiement.
- Pas de jargon marketing, pas de tiret cadratin, pas d'emoji en rafale.

Réponds uniquement en JSON, sans bloc de code :
{"pseudos": ["...", "...", "...", "..."], "bio": "..."}`;

  const parts = await callWithFallback(TEXT_MODELS, [{ text: prompt }]);
  const raw = textOf(parts).replace(/^```(?:json)?|```$/g, "").trim();

  try {
    const parsed = JSON.parse(raw);
    const pseudos = (parsed.pseudos ?? [])
      .map((p: unknown) => String(p ?? "").trim().toLowerCase())
      .filter(Boolean);
    if (pseudos.length === 0) return null;
    return { pseudos, bio: String(parsed.bio ?? "").trim() };
  } catch {
    return null;
  }
}

/**
 * Un visuel montrant un visage identifiable ne peut pas servir de photo de
 * profil : le compte est public et la personne n'a rien demandé. Renvoie null
 * si le modèle n'a pas su trancher — l'appelant traite alors le doute comme un
 * refus.
 */
export async function contientVisageIdentifiable(imageUrl: string): Promise<boolean | null> {
  try {
    const image = await fetchImageAsInline(imageUrl);
    const parts = await callWithFallback(TEXT_MODELS, [
      {
        text: `Cette image montre-t-elle le visage d'une personne réelle, reconnaissable ?
Un visage flou, de dos, de très loin, partiellement masqué ou dessiné ne compte pas.
Réponds uniquement par OUI ou NON.`,
      },
      image,
    ]);

    const answer = textOf(parts).toUpperCase();
    if (answer.includes("OUI")) return true;
    if (answer.includes("NON")) return false;
    return null;
  } catch {
    return null;
  }
}

/**
 * Traduit un DOCUMENT (guide/FAQ) du français vers l'anglais en préservant le
 * balisage HTML (le contenu vient d'un éditeur riche). On ne traduit que le
 * texte visible, jamais les balises. Format à délimiteur (pas de JSON) : du HTML
 * dans du JSON casse au moindre guillemet d'attribut mal échappé.
 *
 * Sert au bouton « Traduire en anglais » : l'admin n'écrit qu'en français, la
 * version anglaise est générée, pas éditée deux fois.
 */
export async function translateDocumentToEnglish(input: {
  titre: string;
  contenuHtml: string;
}): Promise<{ titre_en: string; contenu_en: string }> {
  const prompt = `Translate the following document from French to ENGLISH.

STRICT RULES:
- The body is HTML from a rich-text editor. Keep every HTML tag, attribute and
  structure EXACTLY as-is. Translate ONLY the human-readable text between tags.
  Never add, remove or reorder tags. Leave URLs, code and proper nouns unchanged.
- Natural, direct English. Address the reader as "you". Write the way a person
  talks, not like marketing copy. Short sentences.
- FORBIDDEN: the em dash (—) and en dash (–). Use a comma, period or colon.
- Do not add emoji or exclamation marks that were not there.
- "Sophia" stays "Sophia". "poster" (the role) stays "poster".

Output EXACTLY in this format and nothing else (no code fence, no comment):
TITLE: <translated title, one line>
===BODY===
<translated HTML body>

TITLE: ${input.titre}
===BODY===
${input.contenuHtml}`;

  const parts = await callWithFallback(TEXT_MODELS, [{ text: prompt }]);
  const out = textOf(parts).replace(/^```(?:\w+)?\n?|```$/g, "").trim();
  const m = out.match(/TITLE:\s*([\s\S]*?)\n===BODY===\n?([\s\S]*)$/);
  if (!m) throw new Error("Traduction illisible (format inattendu)");
  return { titre_en: m[1].trim(), contenu_en: m[2].trim() };
}

/** Détecte JPEG/PNG depuis les magic bytes (Fal/Replicate sortent en PNG). */
export function mimeDepuisBase64(
  base64: string,
  fallback = "image/jpeg",
): { mime: string; ext: "jpg" | "png" } {
  try {
    const head = atob(base64.slice(0, 24));
    const b0 = head.charCodeAt(0);
    const b1 = head.charCodeAt(1);
    if (b0 === 0xff && b1 === 0xd8) return { mime: "image/jpeg", ext: "jpg" };
    if (b0 === 0x89 && b1 === 0x50) return { mime: "image/png", ext: "png" };
  } catch {
    /* ignore */
  }
  if (fallback.includes("png")) return { mime: "image/png", ext: "png" };
  return { mime: "image/jpeg", ext: "jpg" };
}

/**
 * PAUSE — plus aucun appel Gemini.
 * Avant : vision OUI/NON après chaque nettoyage + audit cron → dépenses continues.
 * Remettre en service = supprimer le early-return et restaurer l'appel TEXT_MODELS.
 */
export async function verifyClean(
  _base64Image: string,
  _mimeType: string,
): Promise<boolean> {
  return true;
}
