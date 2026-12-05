/**
 * Placement d'une application DANS le texte d'une vidéo « fond + texte » (0951).
 *
 * Une vidéo est un slideshow d'une seule slide : il n'y a pas de slide à
 * remplacer, et les placements de slideshow (`integrateSophia`,
 * `integrerApplication`) n'ont aucune position permise (jamais la slide 1).
 * Sans ce module, l'assignation retombait sur `placementParDefaut`, qui
 * ÉCRASAIT la seule slide (le texte de la vidéo) par une pub Sophia.
 *
 * Ici l'application se glisse dans le texte lui-même :
 *  - l'accroche (premier bloc du texte) ne change jamais, mot pour mot ;
 *  - le reste est gardé, dans l'ordre ; le modèle réécrit une ligne après
 *    l'accroche pour amener l'appli, ou ajoute une ligne courte à la fin ;
 *  - même doctrine que les slideshows : prompt maître de l'appli
 *    (`placement_<slug>`), angle du label pour cette appli, mêmes règles de
 *    marque, mêmes filtres déterministes (nom présent, ni Sophia hors Sophia,
 *    ni concurrent, ni « l'appli » française hors français, ni formule de
 *    l'angle recopiée).
 *
 * Sophia et les autres applications passent par la même fonction : la
 * différence (Sophia jamais citée par une autre appli) est dans les filtres.
 */
import { blocConsignePlacement, variantesSansCopieAngle } from "./angle_placement.ts";
import { citeConcurrent, motifConcurrentApplication } from "./concurrents.ts";
import { variantesSansFrancaisResiduel } from "./deck_langue.ts";
import { callWithFallback, LANGUES, TEXT_MODELS, textOf } from "./gemini.ts";

/** Mode écrit dans le placement d'un deck vidéo (`contenu_langue_decks.placement.mode`). */
export const MODE_TEXTE_VIDEO = "texte_video";

const NB_ESSAIS = 4;
const MOT_SOPHIA = /\bsophia\b/i;

/** Un contenu « vidéo fond + texte » : son deck est une seule slide, l'appli va dans le texte. */
export function estContenuVideo(
  contenu: { creation_mode?: string | null; format?: string | null } | null | undefined,
): boolean {
  return contenu?.creation_mode === "video" || contenu?.format === "video";
}

/** Blocs du texte : séparés par une ligne vide, comme ils apparaissent l'un après l'autre. */
export function blocsDuTexte(texte: string): string[] {
  return texte
    .replace(/\r\n?/g, "\n")
    .split(/\n[ \t]*\n/)
    .map((b) => b.trim())
    .filter(Boolean);
}

/** L'accroche : le premier bloc. Elle ne change jamais (règle BLEO). */
export function accrocheDuTexte(texte: string): string {
  return blocsDuTexte(texte)[0] ?? "";
}

/** Blancs ramenés à une espace : on compare les mots, pas la mise en page. */
function aplatir(texte: string): string {
  return texte.replace(/\s+/g, " ").trim();
}

/** La variante commence-t-elle par l'accroche, mot pour mot ? */
export function garderAccroche(variante: string, accroche: string): boolean {
  const a = aplatir(accroche);
  return a.length > 0 && aplatir(variante).startsWith(a);
}

/**
 * Bornes de longueur : le texte reste sur la vidéo, il ne doit ni fondre (le
 * modèle a supprimé des lignes) ni enfler (un paragraphe de pub en plus).
 */
export function longueurAcceptable(variante: string, texte: string): boolean {
  const base = aplatir(texte).length;
  const n = aplatir(variante).length;
  return n >= Math.floor(base * 0.85) && n <= base + Math.max(140, Math.ceil(base * 0.5));
}

export interface PlacementTexteEntree {
  /** Prompt maître `placement_<slug>` de l'admin (avec les retours natifs). */
  masterPrompt: string;
  /** Le texte de la vidéo dans la langue du compte, sans appli. */
  texte: string;
  caption: string;
  langue: string;
  application: { slug: string; nom: string };
  /** Angle du label du contenu pour cette application ; vide = sans angle. */
  angle?: string;
}

/**
 * Pourquoi ce texte ne peut pas porter cette application, avant de payer le
 * modèle : l'accroche ne change jamais, donc une accroche qui cite déjà l'appli
 * ou un de ses concurrents ne laisse aucune variante valable. `null` = possible.
 */
export function refusTexteVideo(texte: string, nom: string, motif: RegExp): string | null {
  const accroche = accrocheDuTexte(texte);
  if (!accroche) return "texte vide";
  if (accroche.toLowerCase().includes(nom.trim().toLowerCase())) return `l'accroche cite déjà ${nom}`;
  if (nom.trim().toLowerCase() !== "sophia" && MOT_SOPHIA.test(texte)) return "le texte cite Sophia";
  if (citeConcurrent(accroche, motif)) return "l'accroche cite un concurrent";
  return null;
}

/** Le prompt envoyé au modèle. Pur : testé sans réseau. */
export function construirePromptPlacementTexte(input: PlacementTexteEntree): string {
  const code = input.langue || "fr";
  const langue = LANGUES[code] ?? code;
  const nom = input.application.nom;
  const accroche = accrocheDuTexte(input.texte);
  const autresMarques = nom.toLowerCase() === "sophia"
    ? "aucun concurrent"
    : "jamais Sophia, jamais un concurrent";

  return `LANGUE DE SORTIE : ${langue.toUpperCase()}.
Les variantes que tu écris doivent être en ${langue}, quelle que soit la langue
des consignes ci-dessous.

${input.masterPrompt}${blocConsignePlacement(input.angle, nom, langue)}

--- FORMAT PARTICULIER : UNE VIDÉO, UN SEUL TEXTE ---
Ce contenu n'est pas un slideshow : c'est une vidéo d'ambiance avec un seul texte
posé dessus. Il n'y a pas de slide à remplacer : ${nom} se glisse DANS ce texte.
Les règles ci-dessus qui parlent de « slide » valent pour la partie du texte que
tu réécris.

--- DONNÉES ---
Application à placer : ${nom}
Légende de la vidéo : ${input.caption || "(aucune)"}
Texte de la vidéo (les blocs séparés par une ligne vide s'affichent l'un après l'autre) :
"""
${input.texte}
"""
Accroche (le premier bloc) :
"""
${accroche}
"""

--- SORTIE ---
Écris 3 variantes du texte ENTIER, avec ${nom} glissée dedans. Chaque variante DOIT :
- commencer par l'accroche EXACTEMENT, mot pour mot, avec ses retours à la ligne.
  ${nom} n'apparaît jamais dans l'accroche ;
- garder tout le reste du texte, dans le même ordre. Pour amener ${nom}, réécris
  UNE seule ligne après l'accroche, ou ajoute UNE ligne courte à la fin. Rien
  d'autre ne change ;
- citer ${nom} une seule fois, selon le TON du texte. S'il s'adresse au lecteur
  à la 2e personne du singulier, la mention est INDIRECTE : pas d'impératif
  publicitaire du type « utilise / télécharge ${nom} », mais une formule du type
  « une appli comme ${nom} », rendue en ${langue}. S'il est à la 1re personne,
  une mention directe est parfaitement acceptable (« j'utilise l'appli ${nom}… »,
  rendue en ${langue}) ;
- le nom « ${nom} » ne se traduit jamais et ne se déforme pas, mais tout ce qui
  l'entoure, si : le mot pour « appli » est celui de la langue de sortie
  (anglais « the ${nom} app », allemand « die ${nom}-App », italien « l'app
  ${nom} », turc « ${nom} uygulaması », espagnol « la app ${nom} »…). N'écris
  JAMAIS la forme française « l'appli » dans un texte qui n'est pas en français ;
- ne citer aucune autre application ni marque que ${nom} : ${autresMarques}. Si
  le texte cite une autre appli, c'est cette mention que ${nom} remplace ;
- COPIER la mise en forme du texte : la même casse (tout en minuscules s'il l'est),
  la même ponctuation, les mêmes emojis, les mêmes retours à la ligne. La ligne
  qui cite ${nom} doit être indistinguable des autres ;
- rester dans le même mode grammatical et le même ton, sans rupture.

Puis désigne la MEILLEURE des trois (accroche intacte, ton, longueur, zéro tiret,
zéro jargon). Indique son index (0, 1 ou 2) dans "best".

Rappel : les trois variantes sont en ${langue} et citent ${nom}.

Réponds UNIQUEMENT en JSON, sans bloc de code ni commentaire (les retours à la
ligne du texte s'écrivent \\n) :
{"variants": ["A","B","C"], "best": 0}`;
}

/**
 * Garde-fous déterministes : un prompt n'est qu'une consigne. Liste vide =
 * l'appelant relance le modèle.
 */
export function variantesTexteValides(
  variantes: readonly string[],
  opts: {
    texte: string;
    langue: string;
    nom: string;
    motif: RegExp;
    angle?: string;
  },
): string[] {
  const nom = opts.nom.trim().toLowerCase();
  const estSophia = nom === "sophia";
  const accroche = accrocheDuTexte(opts.texte);
  return variantesSansCopieAngle(
    variantesSansFrancaisResiduel([...variantes], opts.langue),
    opts.angle,
    opts.langue,
  ).filter((v) => {
    const bas = v.toLowerCase();
    if (!nom || !bas.includes(nom)) return false;
    // L'appli n'est pas dans l'accroche, et l'accroche ne bouge pas.
    if (!garderAccroche(v, accroche) || accroche.toLowerCase().includes(nom)) return false;
    if (!estSophia && MOT_SOPHIA.test(v)) return false;
    if (citeConcurrent(v, opts.motif)) return false;
    return longueurAcceptable(v, opts.texte);
  });
}

/** Lecture tolérante de la réponse : JSON nu, ou entouré d'un bloc de code. */
export function lireReponsePlacementTexte(brut: string): { variants: string[]; best: number | null } | null {
  const nettoye = brut.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  let parsed: { variants?: unknown; best?: unknown };
  try {
    parsed = JSON.parse(nettoye);
  } catch {
    return null;
  }
  const variants = (Array.isArray(parsed.variants) ? parsed.variants : [])
    .map((v: unknown) => String(v ?? "").trim())
    .filter(Boolean);
  const best = Number(parsed.best);
  return {
    variants,
    best: Number.isInteger(best) && best >= 0 && best < variants.length ? best : null,
  };
}

export interface PlacementTexte {
  mode: typeof MODE_TEXTE_VIDEO;
  variants: string[];
  bestIndex: number;
}

export interface OptionsPlacementTexte {
  /** Attente entre deux essais (injectée par les tests pour ne pas dormir). */
  attendre?: (ms: number) => Promise<void>;
  /** Échéance (epoch ms) : passé ce moment, aucun nouvel essai ne démarre. */
  echeance?: number;
  /** Appel du modèle (injecté par les tests) ; par défaut Gemini avec repli. */
  appeler?: (prompt: string) => Promise<string>;
}

const attendreParDefaut = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

async function appelerGemini(prompt: string): Promise<string> {
  return textOf(await callWithFallback(TEXT_MODELS, [{ text: prompt }]));
}

/**
 * Glisse `application` dans le texte. `null` quand le modèle n'a rien rendu
 * d'utilisable après 4 essais : l'appelant échoue franchement, jamais de texte
 * de repli (il écraserait le texte de la vidéo).
 */
export async function integrerApplicationTexte(
  input: PlacementTexteEntree,
  options: OptionsPlacementTexte = {},
): Promise<PlacementTexte | null> {
  const motif = motifConcurrentApplication(input.application.slug);
  if (refusTexteVideo(input.texte, input.application.nom, motif)) return null;
  const attendre = options.attendre ?? attendreParDefaut;
  const appeler = options.appeler ?? appelerGemini;
  const prompt = construirePromptPlacementTexte(input);

  for (let essai = 0; essai < NB_ESSAIS; essai += 1) {
    if (essai > 0 && options.echeance !== undefined && Date.now() > options.echeance) break;
    if (essai > 0) await attendre(1500 * essai + Math.random() * 1000);
    try {
      const lu = lireReponsePlacementTexte(await appeler(prompt));
      if (!lu) continue;
      const preferee = lu.best === null ? null : lu.variants[lu.best];
      const variants = variantesTexteValides(lu.variants, {
        texte: input.texte,
        langue: input.langue,
        nom: input.application.nom,
        motif,
        angle: input.angle,
      });
      if (variants.length === 0) continue;
      const indexPreferee = preferee === null ? -1 : variants.indexOf(preferee);
      return { mode: MODE_TEXTE_VIDEO, variants, bestIndex: indexPreferee >= 0 ? indexPreferee : 0 };
    } catch {
      // appel en échec ou réponse illisible : on retente après l'attente
    }
  }
  return null;
}

/** Le deck d'une vidéo : sa seule slide, avec le texte placé, marquée comme slide pub. */
export function deckTexteVideo(
  base: ReadonlyArray<{ position: number }>,
  variante: string,
): Array<{ position: number; texte_overlay: string; position_sophia: boolean }> {
  const position = base[0]?.position ?? 1;
  return [{ position, texte_overlay: variante, position_sophia: true }];
}
