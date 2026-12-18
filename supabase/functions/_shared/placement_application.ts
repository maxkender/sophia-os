/**
 * Placement d'une application AUTRE que Sophia dans un slideshow.
 *
 * Jumeau de `integrateSophia` (gemini.ts) : même structure de prompt (langue
 * de sortie en tête, prompt maître de l'admin, données du deck, consignes de
 * sortie), mêmes bornes de position, même JSON, mêmes reprises. Ce qui change :
 *
 *  - les règles de marque sont GÉNÉRIQUES, écrites avec `application.nom` : le
 *    texte Sophia (« une appli de micro-apprentissage comme Sophia », exemples
 *    « die Sophia-App »…) ne doit jamais fuiter dans une pub Unswipe ;
 *  - pas de bloc « corrections » : ce sont des retours de l'admin sur la slide
 *    SOPHIA, ils apprendraient au modèle à citer Sophia ;
 *  - une slide qui cite une appli concurrente de CETTE application
 *    (`positionImposee`, voir concurrents.ts) est la seule position permise et
 *    le prompt demande de la remplacer entièrement ;
 *  - l'angle du label du contenu pour cette application (`angle`, voir
 *    angle_placement.ts) s'ajoute juste après le prompt maître ; vide, le
 *    prompt ne bouge pas d'un octet ;
 *  - les variantes sont filtrées de façon déterministe : nom de l'application
 *    présent, « Sophia » absent, aucun concurrent cité, pas de « l'appli »
 *    française hors français, pas de formule recopiée de l'angle hors
 *    français. Aucune variante valable → on relance ; après 4
 *    essais → `null`, et l'appelant échoue franchement (jamais de texte de
 *    repli : celui de `placementParDefaut` est une pub Sophia).
 */
import { blocConsignePlacement, variantesSansCopieAngle } from "./angle_placement.ts";
import { citeConcurrent, MOTIF_CONCURRENT, motifConcurrentApplication } from "./concurrents.ts";
import { variantesSansFrancaisResiduel } from "./deck_langue.ts";
import {
  callWithFallback,
  LANGUES,
  type SophiaPlacement,
  TEXT_MODELS,
  textOf,
} from "./gemini.ts";

export interface PlacementApplicationEntree {
  /** Prompt maître `placement_<slug>` de l'admin (jamais le texte Sophia). */
  masterPrompt: string;
  slides: Array<{ position: number; text: string }>;
  caption: string;
  /** Langue du compte : la slide de placement doit parler comme ses voisines. */
  langue: string;
  application: { slug: string; nom: string };
  /**
   * Slide qui recommande déjà une appli concurrente (`positionConcurrent` avec
   * le motif de l'application) : c'est ELLE qui est remplacée, même hors des 3
   * dernières slides. Ignorée si c'est la couverture ou une position absente.
   */
  positionImposee?: number;
  /**
   * Angle du label du contenu pour cette application (`angles_placement`).
   * Vide ou absent : prompt identique à celui sans angle.
   */
  angle?: string;
  /**
   * 1078 : la slide de fin de l'application, AJOUTÉE après la dernière slide (sans texte) ; c'est elle la position
   * imposée (`positionImposee`). `visuel` dit au modèle ce que montre son image (un plat et l'écran de l'appli) : il
   * écrit son texte au lieu d'en remplacer un. Absente : prompt identique à celui d'avant.
   *
   * 1084 : `remplace` — la slide de l'application prend SUR PLACE la slide qui faisait la pub d'une autre appli
   * (`remplacer_pub`) : le modèle voit son texte d'origine, le remplace entièrement et garde son préfixe.
   */
  slideFin?: { position: number; visuel: string; remplace?: boolean };
}

export interface OptionsPlacementApplication {
  /** Attente entre deux essais (injectée par les tests pour ne pas dormir). */
  attendre?: (ms: number) => Promise<void>;
  /**
   * Échéance (epoch ms) : passé ce moment, aucun nouvel essai ne démarre (le
   * premier part toujours). Posée par l'assignation de nuit, pour qu'un deck
   * ne tienne pas un lot du drain au-delà de son budget.
   */
  echeance?: number;
}

const NB_ESSAIS = 4;

/** « Sophia » en mot entier, toutes casses : la marque qu'on ne doit jamais citer ici. */
export const MOT_SOPHIA = /\bsophia\b/i;

const attendreParDefaut = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** La position imposée si elle est valable (hors couverture, présente dans le deck). */
function imposeeValable(
  slides: Array<{ position: number }>,
  positionImposee: number | undefined,
): number | undefined {
  return positionImposee != null && positionImposee >= 2 &&
      slides.some((s) => s.position === positionImposee)
    ? positionImposee
    : undefined;
}

/**
 * Positions où la pub peut tomber : la slide concurrente imposée si elle est
 * valable, sinon les 3 dernières, jamais la couverture (slide 1). Mêmes bornes
 * que Sophia (`integrateSophia`).
 */
export function positionsAutorisees(
  slides: Array<{ position: number }>,
  positionImposee?: number,
): number[] {
  const imposee = imposeeValable(slides, positionImposee);
  if (imposee != null) return [imposee];
  const positions = slides.map((s) => s.position).sort((a, b) => a - b);
  return positions.filter((p) => p >= 2).slice(-3);
}

const REGLES_SLIDE_REMPLACEE = `- reprendre EXACTEMENT le préfixe de la slide remplacée : si son texte commence
  par un numéro ("5.", "3)"), une puce ou un emoji, la variante commence par le
  MÊME. Ne change jamais le numéro, ne saute pas de numéro.
- faire une longueur comparable à ce texte (à ±20 % du nombre de caractères) :
  ni beaucoup plus courte, ni plus longue — elle occupe la même place à l'écran.`;

/** 1078 : la slide de fin ajoutée n'a pas de texte à remplacer : ni numéro à reprendre, ni longueur à copier. */
const REGLES_SLIDE_FIN = `- ne PAS porter de numéro de liste : c'est la conclusion du slideshow, pas un
  point de plus (pas de "6." après une liste en 5 points).
- faire entre 60 et 140 caractères, une ou deux phrases courtes : le texte se
  pose sur l'image, il ne doit pas la couvrir.`;

/**
 * 1084 : la slide pub remplacée sur place n'avait presque pas de texte (« 5. » sur un écran verrouillé) : on garde
 * son préfixe, mais sa longueur ne sert pas de mesure.
 */
const REGLES_SLIDE_PUB_COURTE = `- reprendre EXACTEMENT le préfixe de la slide remplacée s'il en a un : si son
  texte commence par un numéro ("5.", "3)"), une puce ou un emoji, la variante
  commence par le MÊME. Ne change jamais le numéro. Sans préfixe, n'en invente pas.
- faire entre 50 et 130 caractères : son texte d'origine n'était qu'un numéro
  ou presque, écris un vrai point du slideshow.`;

/** Le texte d'une slide, sans son préfixe (numéro, puce, emoji) : presque rien ? */
export function texteQuasiVide(texte: string | null | undefined): boolean {
  const reste = (texte ?? "")
    .replace(/^\s*(?:\d{1,2}\s*[.)\-:]?|[-•*·]|\p{Extended_Pictographic})\s*/u, "")
    .replace(/[\s\p{P}]/gu, "");
  return reste.length < 12;
}

/** Le prompt envoyé au modèle. Pur : testé sans réseau. */
export function construirePromptPlacementApplication(input: PlacementApplicationEntree): string {
  const imposee = imposeeValable(input.slides, input.positionImposee);
  const autoriseesTxt = positionsAutorisees(input.slides, input.positionImposee).join(", ");
  const fin = input.slideFin && imposee != null && input.slideFin.position === imposee ? input.slideFin : null;
  const ajoutee = fin && !fin.remplace ? fin : null;
  const surPlace = fin && fin.remplace ? fin : null;
  const texteSurPlace = surPlace ? input.slides.find((s) => s.position === surPlace.position)?.text ?? "" : "";
  const slideList = input.slides
    .map((s) =>
      ajoutee && s.position === ajoutee.position
        ? `Slide ${s.position} : (slide ajoutée à la fin, sans texte ; son image : ${ajoutee.visuel})`
        : surPlace && s.position === surPlace.position
        ? `Slide ${s.position} : "${s.text || "(vide)"}" (slide pub d'une autre appli ; sa nouvelle image : ${surPlace.visuel})`
        : `Slide ${s.position} : "${s.text || "(vide)"}"`
    )
    .join("\n");

  const code = input.langue || "fr";
  const langue = LANGUES[code] ?? code;
  const nom = input.application.nom;

  // Slide concurrente : le choix est fait par le code, le modèle n'a plus qu'à
  // la réécrire en entier (la laisser publiait la pub d'un concurrent).
  const consignePosition = ajoutee
    ? `Ne remplace jamais la slide 1 (couverture). La slide ${ajoutee.position} est une slide AJOUTÉE après la dernière :
son image montre ${ajoutee.visuel}. Elle n'a pas encore de texte : écris-le. C'est la pub ${nom}, qui
conclut le slideshow dans la continuité des slides précédentes.
Position imposée : choisis la slide ${ajoutee.position} UNIQUEMENT. Écris 3 variantes de son texte.`
    : surPlace
    ? `Ne remplace jamais la slide 1 (couverture). La slide ${surPlace.position} faisait la pub d'une autre appli :
remplace-la ENTIÈREMENT par la pub ${nom}, aucune trace de l'autre appli ne doit rester. Son image
devient ${surPlace.visuel} : le texte doit aller avec, à sa place dans le slideshow.
Position imposée : choisis la slide ${surPlace.position} UNIQUEMENT. Écris 3 variantes qui remplacent son texte.`
    : imposee != null
    ? `Ne remplace jamais la slide 1 (couverture). La slide ${imposee} cite une appli concurrente :
remplace-la ENTIÈREMENT par la pub ${nom}, aucune trace du concurrent ne doit rester.
Position imposée : choisis la slide ${imposee} UNIQUEMENT. Écris 3 variantes qui remplacent son texte.`
    : `Ne remplace jamais la slide 1 (couverture). Le placement de ${nom} doit toujours tomber dans les
2-3 DERNIÈRES slides, jamais avant : choisis UNE slide parmi ces positions
UNIQUEMENT : ${autoriseesTxt}. Écris 3 variantes qui remplacent son texte.`;

  // Les exemples du mot « appli » sont ceux du prompt Sophia, réécrits avec le
  // nom de l'application : c'est eux qui ont fait disparaître le calque
  // français « l'appli » des slides étrangères (212 slides, 13 langues).
  return `LANGUE DE SORTIE : ${langue.toUpperCase()}.
Les variantes que tu écris doivent être en ${langue}, quelle que soit la langue
des consignes ci-dessous.

${input.masterPrompt}${blocConsignePlacement(input.angle, nom, langue)}

--- DONNÉES ---
Application à placer : ${nom}
Légende de la vidéo : ${input.caption || "(aucune)"}
Slides du slideshow (slide 1 = couverture) :
${slideList}

--- SORTIE ---
${consignePosition}
Chaque variante DOIT :
- MENTIONNER ${nom} selon le TON des slides. Si elles s'adressent au lecteur à
  la 2e personne du singulier, la mention doit être INDIRECTE : pas d'impératif
  publicitaire du type « utilise / télécharge ${nom} », mais une formule du type
  « une appli comme ${nom} », rendue en ${langue}. Si les slides sont à la
  1re personne, une mention directe de ${nom} est parfaitement acceptable
  (« j'utilise l'appli ${nom}… », rendue en ${langue}).
- Le nom « ${nom} » ne se traduit jamais et ne se déforme pas (seule sa casse
  peut suivre celle des slides), mais TOUT ce qui l'entoure, si : le mot pour
  « appli » doit être celui de la langue de sortie (anglais « the ${nom} app »,
  allemand « die ${nom}-App », italien « l'app ${nom} », turc « ${nom}
  uygulaması », espagnol « la app ${nom} »…). N'écris JAMAIS la forme française
  « l'appli » dans une slide qui n'est pas en français.
- ne citer AUCUNE autre application ni marque que ${nom} : jamais Sophia, jamais
  un concurrent.
${
    ajoutee ? REGLES_SLIDE_FIN : surPlace && texteQuasiVide(texteSurPlace) ? REGLES_SLIDE_PUB_COURTE : REGLES_SLIDE_REMPLACEE
  }
- COPIER la mise en forme des slides voisines : la MÊME casse (si elles sont
  tout en minuscules, reste tout en minuscules ; pas de majuscule d'emphase ni
  de Title Case qu'elles n'ont pas), la même ponctuation, les mêmes emojis ou
  retours à la ligne éventuels. La slide ${nom} doit être indistinguable des
  autres au premier coup d'œil.
- rester dans le même mode grammatical et le même ton que les slides voisines,
  pour s'enchaîner sans rupture.

Puis applique l'autocontrôle et désigne la MEILLEURE des trois (mode, longueur,
préfixe conservé, zéro tiret, zéro jargon). Indique son index (0, 1 ou 2) dans "best".

Rappel : les trois variantes sont en ${langue} et citent ${nom}.

Réponds UNIQUEMENT en JSON, sans bloc de code ni commentaire :
{"chosen_position": <numéro de slide>, "mode": "instructif|confession", "variants": ["A","B","C"], "best": 0}`;
}

/**
 * Garde-fous déterministes sur les variantes : un prompt n'est qu'une
 * consigne. Une pub qui ne nomme pas l'application ne sert à rien ; une pub
 * qui nomme Sophia sur un créneau Unswipe fausse les stats des deux et brouille
 * le compte ; une pub qui cite encore un concurrent (`motif`, celui de
 * l'application) lui fait de la publicité. Liste vide = l'appelant relance le
 * modèle.
 */
export function variantesValidesApplication(
  variantes: string[],
  langue: string,
  nom: string,
  motif: RegExp = MOTIF_CONCURRENT,
  angle?: string,
): string[] {
  const nomMinuscule = nom.trim().toLowerCase();
  return variantesSansCopieAngle(variantesSansFrancaisResiduel(variantes, langue), angle, langue).filter(
    (v) =>
      !!nomMinuscule &&
      v.toLowerCase().includes(nomMinuscule) &&
      !MOT_SOPHIA.test(v) &&
      !citeConcurrent(v, motif),
  );
}

/**
 * Place `application` dans le deck selon son prompt maître. Même forme de
 * résultat que `integrateSophia` ; `null` quand le modèle n'a rien rendu
 * d'utilisable après 4 essais.
 */
export async function integrerApplication(
  input: PlacementApplicationEntree,
  options: OptionsPlacementApplication = {},
): Promise<SophiaPlacement | null> {
  const attendre = options.attendre ?? attendreParDefaut;
  const autorisees = positionsAutorisees(input.slides, input.positionImposee);
  if (autorisees.length === 0) return null;
  const prompt = construirePromptPlacementApplication(input);
  const motif = motifConcurrentApplication(input.application.slug);

  // Quatre essais espacés, comme Sophia : une réponse mal formée, des
  // variantes toutes rejetées ou une surcharge passagère ne doivent pas faire
  // perdre le deck du premier coup.
  for (let essai = 0; essai < NB_ESSAIS; essai += 1) {
    if (essai > 0 && options.echeance !== undefined && Date.now() > options.echeance) break;
    if (essai > 0) await attendre(1500 * essai + Math.random() * 1000);

    try {
      const parts = await callWithFallback(TEXT_MODELS, [{ text: prompt }]);
      const raw = textOf(parts).replace(/^```(?:json)?|```$/g, "").trim();

      const parsed = JSON.parse(raw);
      const chosenPosition = Number(parsed.chosen_position);
      const brutes: string[] = (Array.isArray(parsed.variants) ? parsed.variants : [])
        .map((v: unknown) => String(v ?? "").trim())
        .filter(Boolean);

      // `best` désigne une variante BRUTE : on le suit à travers le filtre
      // pour ne pas retenir la mauvaise quand une variante est écartée.
      const best = Number(parsed.best);
      const preferee = Number.isInteger(best) && best >= 0 && best < brutes.length
        ? brutes[best]
        : null;
      const variants = variantesValidesApplication(brutes, input.langue, input.application.nom, motif, input.angle);

      // Position hors zone : ramenée sur la dernière autorisée (comme Sophia) ;
      // avec une slide imposée, c'est toujours elle.
      const positionFinale = autorisees.includes(chosenPosition)
        ? chosenPosition
        : autorisees[autorisees.length - 1];
      if (!positionFinale || variants.length === 0) continue;

      const indexPreferee = preferee === null ? -1 : variants.indexOf(preferee);
      const bestIndex = indexPreferee >= 0 ? indexPreferee : 0;

      return { chosenPosition: positionFinale, mode: String(parsed.mode ?? ""), variants, bestIndex };
    } catch {
      // appel en échec ou réponse illisible : on retente après l'attente
    }
  }

  return null;
}
