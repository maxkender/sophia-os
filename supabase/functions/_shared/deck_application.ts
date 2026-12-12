/**
 * Deck placé d'une application AUTRE que Sophia, par contenu × langue.
 *
 * Le deck Sophia ne passe jamais par ici : il reste dans
 * `contenu_langues.slides` (assurerDeckPourLangue, inchangé). Ce module écrit
 * dans `contenu_langue_decks`, à partir d'une base SANS placement :
 *
 *  - langue source : `slides_base` de la ligne source (OCR mis à l'abri avant
 *    la pub Sophia), ou ses `slides` tant qu'elles sont propres ;
 *  - autre langue : `slides_base` de la ligne cible, écrite ici par une
 *    traduction propre (même choix de prompt et de voix que Sophia).
 *
 * Une base qui porte déjà une slide Sophia (pub écrite avant `slides_base`,
 * ou source qui faisait la promo de Sophia) n'est plus refusée : cette slide
 * est remplacée par la pub de l'application, comme une slide concurrente
 * (`analyserSophiaBase`).
 *
 * Il n'écrit JAMAIS `contenu_langues.slides` : c'est le deck Sophia publié.
 * Sur `contenu_langues`, il ne touche qu'à `slides_base` (base de la langue),
 * `hashtags` (s'ils manquent, générés sans pub) et à la création de la ligne,
 * exactement comme le chemin Sophia.
 *
 * Refus métier → résultat (`ineligible` / `echec`, mis en cache) ; seule une
 * lecture base en panne lève.
 */
import {
  citeConcurrent,
  motifConcurrentApplication,
  positionConcurrent,
  sansConcurrent,
} from "./concurrents.ts";
import {
  assurerSlidesBase,
  completerHashtags,
  LANGUES_CIBLES,
  type LigneLangue,
  type SlideLangue,
  type Supabase,
  traduireBaseDeck,
} from "./import_contenu.ts";
import { normaliserAngle } from "./angle_placement.ts";
import { type ApplicationMoteur, ID_SOPHIA, SLUG_SOPHIA } from "./multi_app.ts";
import { chargerAnglePlacement, schemaMultiAppPret } from "./applications_moteur.ts";
import { clePromptPlacement } from "./applications.ts";
import { baseDeTraduction, estDeckPret } from "./deck_langue.ts";
import { integrerApplication, MOT_SOPHIA } from "./placement_application.ts";
import { promptAvecRetoursApplication } from "./corrections_natives.ts";
import { deckLivreApplication, estContenuLivre } from "./pods.ts";
import { positionSlidePromo } from "./nettoyage_stickers.ts";
import { chargerPrompt, messageErreur } from "./supabase.ts";
import {
  deckTexteVideo,
  estContenuVideo,
  integrerApplicationTexte,
  refusTexteVideo,
} from "./placement_texte_video.ts";

/**
 * `cuit` : vrai quand ce résultat vient d'une cuisson (traduction / placement
 * tentés), faux quand il sort du cache. L'assignation ne compte comme « panne
 * systémique » que les échecs réellement cuits.
 */
/**
 * Slide d'un deck d'application.
 *
 *  - `media_id` : image finie d'un contenu livré par un pod (deck fourni) ;
 *  - `image_concurrente` : la slide de la SOURCE à cette position faisait la
 *    promo d'un concurrent de l'application (Countr IA pour Calyra…). Son image
 *    nettoyée montre souvent l'appli concurrente (capture d'écran, logo) : à la
 *    matérialisation, elle n'est jamais recopiée (`positionImageNeutre`). Absent
 *    sur une slide Sophia imposée : son image reste celle d'avant.
 */
export type SlideDeckApplication = SlideLangue & {
  media_id?: string | null;
  image_concurrente?: boolean;
  /**
   * 1078 : la slide de fin de l'application (banque `fins_app_images`), ajoutée après la dernière slide de la base.
   * Son `media_id` est l'image de la banque dans la langue du deck ; `reference_url`, l'exemple qui montre au
   * poster où placer le texte.
   */
  fin_app?: boolean;
  reference_url?: string | null;
};

/** 1078 : la slide de fin d'un contenu pour une application et une langue (`fin_app_slide`). */
export interface SlideFin {
  modele_id: string;
  variante: "telephone" | "carte";
  media_id: string;
  reference_url: string | null;
  /**
   * 1084 (« remplacer_pub ») : la position de la slide qui faisait la pub d'une autre appli. La slide de
   * l'application la remplace SUR PLACE au lieu de s'ajouter à la fin.
   */
  position?: number;
}

/** Les choix de fin qui posent une slide de l'application (1078, 1084). */
const CHOIX_AVEC_SLIDE_FIN = new Set(["remplacer", "remplacer_pub", "ajouter"]);

/** Ce que montre l'image de la slide de fin, dit au modèle qui écrit son texte. */
export function visuelSlideFin(variante: SlideFin["variante"], nom: string): string {
  return variante === "carte"
    ? `un plat, avec par-dessus une capture de l'écran de l'appli ${nom}`
    : `un plat, avec à côté un téléphone qui affiche l'écran de l'appli ${nom}`;
}

/**
 * La slide de fin de `app` pour ce contenu dans cette langue : `null` quand elle ne s'applique pas (pas cochée
 * « remplacer », « remplacer_pub » ou « ajouter », le label n'a pas la slide de fin de cette application, ou
 * « remplacer_pub » sans slide pub repérée), `{ erreur }` quand elle s'applique mais manque (banque vide, langue
 * absente). Une lecture en panne lève.
 */
export async function lireSlideFin(
  supabase: Supabase,
  contenu: { id: string; fin_app_choix?: string | null },
  app: ApplicationMoteur,
  langue: string,
): Promise<SlideFin | { erreur: string } | null> {
  if (!CHOIX_AVEC_SLIDE_FIN.has(contenu.fin_app_choix ?? "")) return null;
  const { data, error } = await supabase.rpc("fin_app_slide", {
    p_contenu: contenu.id,
    p_application: app.id,
    p_langue: langue,
  });
  if (error) throw new Error(`fin_app_slide : ${messageErreur(error)}`);
  const r = (data ?? {}) as Record<string, unknown>;
  if (!r.applicable) return null;
  if (typeof r.erreur === "string") return { erreur: r.erreur };
  if (typeof r.media_id !== "string" || typeof r.modele_id !== "string") return { erreur: "slide de fin illisible" };
  return {
    modele_id: r.modele_id,
    variante: r.variante === "carte" ? "carte" : "telephone",
    media_id: r.media_id,
    reference_url: typeof r.reference_url === "string" ? r.reference_url : null,
    ...(typeof r.position === "number" && Number.isFinite(r.position) ? { position: r.position } : {}),
  };
}

/**
 * Le deck en cache correspond-il au choix de fin ? Sans slide de fin : aucune slide `fin_app`. Avec : une slide
 * `fin_app`, à la position de la slide pub quand elle est remplacée sur place (1084).
 */
export function finCoherente(slides: readonly SlideDeckApplication[], fin: SlideFin | null): boolean {
  const posee = slides.filter((s) => s.fin_app);
  if (!fin) return posee.length === 0;
  if (posee.length !== 1) return false;
  return fin.position === undefined || Number(posee[0].position) === fin.position;
}

/** Pose l'image et l'exemple de la slide de fin sur la slide `position` du deck (marquée `fin_app`). */
export function poserSlideFin<T extends SlideLangue>(
  deck: readonly T[],
  position: number,
  fin: SlideFin,
): Array<T & SlideDeckApplication> {
  return deck.map((s) =>
    Number(s.position) === position
      ? { ...s, fin_app: true, media_id: fin.media_id, reference_url: fin.reference_url }
      : s
  );
}

export type DeckApplicationResultat =
  | {
    statut: "pret";
    slides: SlideDeckApplication[];
    hashtags: string | null;
    cuit?: boolean;
  }
  | { statut: "ineligible" | "echec"; raison: string; cuit?: boolean };

/** 1078 : la slide de fin cochée, mais une autre slide fait déjà la pub (d'un concurrent, ou de Sophia). */
export const REFUS_FIN_DEUX_PUBS = "slide de fin cochée, mais une autre slide fait déjà une pub";

/** Raison d'un échec par manque de temps : jamais mise en cache (rien à voir avec le contenu). */
export const RAISON_BUDGET = "budget";

export interface OptionsDeckApplication {
  /**
   * Échéance (epoch ms) : passé ce moment, la cuisson s'arrête avant l'étape
   * coûteuse suivante (traduction, placement) et rend `echec` « budget », sans
   * le mettre en cache.
   */
  echeance?: number;
  /**
   * Test à blanc seulement (mode « contenus ») : ne pas servir le cache
   * `contenu_langue_decks`, recuire avec le prompt de placement ACTUEL. Absent
   * ou `false` (la nuit, l'assignation test) : comportement inchangé.
   */
  ignorerCache?: boolean;
  /**
   * Test à blanc seulement : angle à essayer À LA PLACE de l'angle actif du
   * label du contenu (`""` = essayer sans angle) — c'est ainsi que le test
   * compare les angles en test. Absent : l'angle ACTIF (`angles_placement`)
   * est lu comme la nuit ; un angle en test ne l'est jamais.
   */
  angleBrouillon?: string;
}

/**
 * Un `echec` en cache n'est retenté qu'après ce délai. Un prompt manquant ou
 * un modèle muet ne se répare pas d'une minute à l'autre ; sans délai, chaque
 * nuit d'assignation repayait traduction + 4 essais de placement sur les mêmes
 * contenus. Un `ineligible` (deux slides de pub, couverture qui cite une
 * marque…) ne se retente jamais.
 */
export const DELAI_REESSAI_ECHEC_MS = 24 * 60 * 60 * 1000;

const COLONNES_LIGNE = "id, langue, slides, slides_base, hashtags";

type LigneCible = LigneLangue & { langue: string; hashtags?: string | null };

type Placement = {
  mode: string;
  variants: string[];
  bestIndex: number;
  chosenPosition: number;
  /** Slide qui citait un concurrent de l'application, imposée au placement. */
  positionImposee?: number;
  /**
   * Vrai quand `positionImposee` vient d'une slide CONCURRENTE, faux quand
   * c'est une slide Sophia de la base. Absent des placements cuits avant :
   * voir `imposeeEstConcurrente`.
   */
  imposeeConcurrente?: boolean;
  prompt_cle: string;
  /**
   * Angle du label ajouté au prompt (angle_placement.ts). Absent quand il n'y
   * en avait pas : le placement d'un deck sans angle s'écrit comme avant.
   */
  angle?: string;
  /** 1078 : la slide de fin ajoutée (modèle de la banque, position). */
  slideFin?: { modele_id: string; position: number };
};

type Cuisson =
  | {
    statut: "pret";
    slides: SlideDeckApplication[];
    placement: Placement;
    baseCible: SlideLangue[];
  }
  | { statut: "ineligible" | "echec"; raison: string; placement?: Partial<Placement> };

const horsDelai = (opts: OptionsDeckApplication) =>
  opts.echeance !== undefined && Date.now() > opts.echeance;

const aDuTexte = (deck: readonly SlideLangue[]) =>
  deck.length > 0 && deck.some((s) => (s.texte_overlay ?? "").trim());

/** Une slide qui porte Sophia : marquée `position_sophia`, ou qui la nomme. */
const porteSophia = (s: SlideLangue) =>
  Boolean(s.position_sophia) || MOT_SOPHIA.test(s.texte_overlay ?? "");

/**
 * Slide Sophia d'une base : sa position, ou pourquoi elle rend la base
 * inutilisable pour une autre application. `{}` = aucune slide Sophia.
 *
 * Une base « polluée » porte une slide Sophia : la pub Sophia a écrasé le
 * texte d'origine (517 lignes sources avant `slides_base`), ou la source
 * faisait déjà la promo de l'appli (@studyavec_lea, carte App Store
 * incrustée). Mesuré sur le stock (2026-10-14) : la slide écrasée était
 * presque toujours DÉJÀ un emplacement de pub (Sophia, ou un concurrent comme
 * Vent Now que Sophia avait remplacé). On la traite donc comme une slide
 * concurrente : c'est la position imposée du placement, réécrite en entier par
 * la pub de l'application. Seul son TEXTE est réécrit, et son image nettoyée
 * n'est PAS forcément neutre : une slide qui fait la promo d'une appli porte
 * souvent sa capture d'écran ou son logo (une source fitness qui vante
 * Countr IA : la slide disait « Calyra » sur une capture de Countr). L'image
 * d'une slide CONCURRENTE imposée n'est donc jamais reprise
 * (`image_concurrente`, `positionImageNeutre`) ; celle d'une slide Sophia
 * imposée l'est toujours, comme avant. Les refus sont
 * ceux des concurrents (`motifConcurrenceRefusee`), pour les mêmes raisons :
 *
 *  - la couverture porte Sophia (elle porte l'accroche) ;
 *  - plusieurs slides portent Sophia (une seule est remplacée, l'autre
 *    partirait avec la marque) ;
 *  - la slide Sophia est la seule à porter du texte.
 *
 * Avant cette règle, toute base polluée était refusée : ≈ 110 contenus
 * servables d'Unswipe et 23 de micabo, et des créneaux perdus quand
 * l'assignation tombait trois fois de suite sur eux.
 */
export function analyserSophiaBase(
  base: readonly SlideLangue[],
): { position?: number; refus?: string } {
  const sophia = base.filter(porteSophia);
  if (sophia.length === 0) return {};
  const premiere = Math.min(...base.map((s) => s.position));
  if (sophia.some((s) => s.position <= 1 || s.position === premiere)) {
    return { refus: "couverture qui cite Sophia" };
  }
  if (sophia.length > 1) return { refus: "plusieurs slides citent Sophia" };
  const position = sophia[0].position;
  if (!aDuTexte(base.filter((s) => s.position !== position))) {
    return { refus: "aucun texte hors de la slide Sophia" };
  }
  return { position };
}

/**
 * Position imposée du placement : la slide concurrente, sinon la slide Sophia,
 * sinon la slide promo lue à l'import (sticker pub, 11/12 : son texte est resté,
 * le placement y met l'appli). Deux emplacements de pub DIFFÉRENTS (un concurrent
 * ici, Sophia ou la slide promo là) feraient un post à deux pubs une fois l'un
 * remplacé : refus. `concurrente` dit d'où vient la position : l'image d'une slide
 * concurrente n'est pas reprise, sauf si c'est la slide promo, dont l'image a déjà
 * été remplacée à l'import par une photo du label.
 */
export function positionPub(
  concurrent: number | undefined,
  sophia: number | undefined,
  promo?: number,
): { position?: number; concurrente?: boolean; refus?: string } {
  if (concurrent !== undefined && sophia !== undefined && concurrent !== sophia) {
    return { refus: "une slide Sophia et une slide concurrente" };
  }
  const autre = concurrent ?? sophia;
  if (promo !== undefined && autre !== undefined && autre !== promo) {
    return { refus: "une slide promo (sticker) et une autre slide de pub" };
  }
  return {
    position: autre ?? promo,
    concurrente: concurrent !== undefined && concurrent !== promo,
  };
}

/**
 * La position imposée d'un placement venait-elle d'une slide concurrente ?
 * Lu sur `placement.imposeeConcurrente` quand il y est ; pour un deck mis en
 * cache avant ce champ, déduit de la base de la langue (`slides_base`) : la
 * slide imposée qui cite le concurrent, ou qui ne porte pas Sophia, était la
 * slide concurrente. Base absente : prudence, on la tient pour concurrente
 * (au pire, la slide reçoit l'image d'une autre slide du contenu).
 */
export function imposeeEstConcurrente(
  placement: { positionImposee?: unknown; imposeeConcurrente?: unknown } | null | undefined,
  base: readonly SlideLangue[] | null | undefined,
  motif: RegExp,
): boolean {
  if (typeof placement?.imposeeConcurrente === "boolean") return placement.imposeeConcurrente;
  const position = placement?.positionImposee;
  if (typeof position !== "number") return false;
  const imposee = (base ?? []).find((s) => Number(s.position) === position);
  if (!imposee) return true;
  return citeConcurrent(imposee.texte_overlay, motif) || !porteSophia(imposee);
}

/** Visuel d'une slide de `contenus.structure_slides` (seuls les champs lus ici). */
export interface VisuelStructure {
  position: number | string;
  media_id?: string | null;
}

/**
 * Image NEUTRE pour la slide `position` dont l'image source montre un
 * concurrent : la position d'une AUTRE slide du même contenu dont on reprend
 * l'image (la plus proche, la précédente à égalité), jamais la couverture
 * (elle porte l'accroche) ni une slide `exclue`. `utilisable` filtre les
 * médias (existants…). `null` : aucune image neutre.
 */
export function positionImageNeutre(
  structure: readonly VisuelStructure[],
  position: number,
  opts: { exclues?: ReadonlySet<number>; utilisable?: (mediaId: string) => boolean } = {},
): number | null {
  const positions = structure.map((s) => Number(s.position)).filter(Number.isFinite);
  if (positions.length === 0) return null;
  const premiere = Math.min(...positions);
  const candidates = structure
    .map((s) => ({ position: Number(s.position), media: s.media_id ?? null }))
    .filter((s) =>
      Number.isFinite(s.position) &&
      s.position !== position &&
      s.position !== premiere &&
      s.position > 1 &&
      !opts.exclues?.has(s.position) &&
      typeof s.media === "string" && s.media.length > 0 &&
      (opts.utilisable ? opts.utilisable(s.media) : true)
    )
    .sort((a, b) =>
      Math.abs(a.position - position) - Math.abs(b.position - position) || a.position - b.position
    );
  return candidates[0]?.position ?? null;
}

/**
 * Pourquoi la slide concurrente imposée en `position` rend le contenu
 * inéligible pour l'application, ou `null`. Son image source montre le
 * concurrent : il faut une autre image du contenu pour la remplacer. Aucune
 * image stockée à cette position (rien à fuiter, la banque du label la tire
 * comme avant) → `null`.
 */
export function refusImageConcurrente(
  structure: readonly VisuelStructure[] | null | undefined,
  position: number,
): string | null {
  const visuels = structure ?? [];
  const source = visuels.find((s) => Number(s.position) === position);
  if (!source?.media_id) return null;
  return positionImageNeutre(visuels, position) === null
    ? "aucune image neutre pour remplacer l'image de la slide concurrente"
    : null;
}

/** Marque `image_concurrente` sur la slide `position` du deck. */
export function marquerImageConcurrente<T extends SlideLangue>(
  deck: readonly T[],
  position: number,
): Array<T & { image_concurrente?: boolean }> {
  return deck.map((s) => (Number(s.position) === position ? { ...s, image_concurrente: true } : s));
}

/**
 * Pourquoi une base ne peut pas porter le placement d'une application dont les
 * concurrents répondent à `motif`, ou `null`.
 *
 * La slide qui cite un concurrent (`positionImposee`) est REMPLACÉE par la pub.
 * Toute AUTRE mention devrait être nettoyée, et le nettoyage ne tient pas sur
 * le texte d'OCR : `retirerConcurrent` découpe sur les retours à la ligne, donc
 * une phrase coupée sur deux lignes n'est retirée qu'à moitié (« (i use »
 * reste), et une carte App Store incrustée (« unscroll: the curated internet /
 * content worth your time / Open ») laisse « content worth your time / Open ».
 * Mesuré sur le stock (2026-10-08) : un seul contenu a deux slides
 * concurrentes, aucune couverture n'en cite. Plutôt qu'un deck illisible, le
 * contenu est refusé pour CETTE application — Sophia continue de le servir :
 *
 *  - la couverture cite un concurrent (jamais imposée : elle porte l'accroche,
 *    nettoyée elle partait vide) ;
 *  - une autre slide que la slide imposée cite un concurrent ;
 *  - la slide imposée est la seule à porter du texte (le deck ne serait que la
 *    pub).
 */
export function motifConcurrenceRefusee(
  base: readonly SlideLangue[],
  positionImposee: number | undefined,
  motif: RegExp,
): string | null {
  const premiere = Math.min(...base.map((s) => s.position));
  const autres = base.filter((s) => s.position !== positionImposee);
  const citantes = autres.filter((s) => citeConcurrent(s.texte_overlay, motif));
  if (citantes.some((s) => s.position <= 1 || s.position === premiere)) {
    return "couverture qui cite un concurrent de l'application";
  }
  if (citantes.length > 0) return "plusieurs slides citent un concurrent de l'application";
  if (positionImposee !== undefined && !aDuTexte(autres)) {
    return "aucun texte hors de la slide concurrente";
  }
  return null;
}

/**
 * Deck final : la base, avec la slide choisie remplacée par `variante` et
 * marquée `position_sophia` (le drapeau générique « slide pub », même forme
 * que `SlideLangue`). `null` si un garde-fou tombe.
 */
export function construireDeckPlace(
  base: readonly SlideLangue[],
  position: number,
  variante: string,
): SlideLangue[] | null {
  const deck = base.map((s) => ({
    position: s.position,
    texte_overlay: s.position === position ? variante : s.texte_overlay,
    position_sophia: s.position === position,
  }));
  const pubs = deck.filter((s) => s.position_sophia);
  if (pubs.length !== 1) return null;
  const premiere = Math.min(...deck.map((s) => s.position));
  // Jamais la couverture : le placement doit tomber en fin de deck.
  if (pubs[0].position === premiere || pubs[0].position <= 1) return null;
  if (deck.some((s) => MOT_SOPHIA.test(s.texte_overlay ?? ""))) return null;
  return deck;
}

/**
 * Ligne `contenu_langues` de (contenu, langue), créée si besoin comme le fait
 * le chemin Sophia. `null` = langue hors langues cibles.
 */
async function assurerLigneLangue(
  supabase: Supabase,
  contenuId: string,
  langue: string,
): Promise<LigneCible | null> {
  const lire = async (): Promise<LigneCible | null> => {
    const { data, error } = await supabase
      .from("contenu_langues")
      .select(COLONNES_LIGNE)
      .eq("contenu_id", contenuId)
      .eq("langue", langue)
      .maybeSingle();
    if (error) throw new Error(`contenu_langues ${langue} : ${messageErreur(error)}`);
    return (data ?? null) as LigneCible | null;
  };

  const existante = await lire();
  if (existante) return existante;
  if (!(LANGUES_CIBLES as readonly string[]).includes(langue)) return null;

  const { data: creee, error } = await supabase
    .from("contenu_langues")
    .insert({
      contenu_id: contenuId,
      langue,
      slides: [] as SlideLangue[],
      nb_passages: 0,
    })
    .select(COLONNES_LIGNE)
    .single();
  if (creee) return creee as LigneCible;
  // Course avec l'assignation Sophia (ou un autre run) : la ligne vient d'être
  // créée par quelqu'un d'autre. On relit au lieu d'échouer.
  if ((error as { code?: string } | null)?.code === "23505") {
    const relue = await lire();
    if (relue) return relue;
  }
  throw new Error(`Création ligne langue ${langue} échouée : ${messageErreur(error)}`);
}

async function enregistrer(
  supabase: Supabase,
  ligne: LigneCible,
  contenuId: string,
  langue: string,
  app: ApplicationMoteur,
  cuisson: Cuisson,
): Promise<void> {
  const { error } = await supabase.from("contenu_langue_decks").upsert(
    {
      contenu_langue_id: ligne.id,
      contenu_id: contenuId,
      langue,
      application_id: app.id,
      variante: app.slug,
      statut: cuisson.statut,
      raison: cuisson.statut === "pret" ? null : cuisson.raison,
      slides: cuisson.statut === "pret" ? cuisson.slides : [],
      placement: cuisson.placement ?? null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "contenu_langue_id,variante" },
  );
  // Le cache est une économie, pas une condition : un deck prêt reste servi.
  if (error) {
    console.warn(
      `[deck ${app.slug}] cache ${contenuId}/${langue} non écrit : ${messageErreur(error)}`,
    );
  }
}

/** Légende : celle de la ligne, sinon générée depuis une base SANS pub. */
async function hashtagsDe(
  supabase: Supabase,
  ligne: LigneCible,
  baseSansPub: SlideLangue[],
  titre: string | null,
  langue: string,
): Promise<string | null> {
  const existants = (ligne.hashtags ?? "").trim();
  if (existants) return existants;
  // Les hashtags de la ligne sont partagés avec le deck Sophia : jamais
  // générés depuis un deck qui porte la pub d'une autre application.
  const tags = await completerHashtags(supabase, ligne.id, baseSansPub, titre, langue);
  return tags || null;
}

type ContenuACuire = {
  id: string;
  titre: string | null;
  langue_source: string | null;
  compte_reference_id: string | null;
  structure_slides?: VisuelStructure[] | null;
  creation_mode?: string | null;
  fin_app_choix?: string | null;
};

/** Le texte d'un deck d'une seule slide (vidéo « fond + texte »). */
const texteUnique = (deck: readonly SlideLangue[]) => (deck[0]?.texte_overlay ?? "").trim();

/**
 * Hashtags d'un deck en cache : depuis ses slides sans pub. Une vidéo n'a
 * qu'une slide, marquée pub : on prend alors la base de la langue.
 */
function baseHashtags(slides: readonly SlideLangue[], ligne: LigneCible): SlideLangue[] {
  const sansPub = slides.filter((s) => !s.position_sophia);
  if (sansPub.length > 0) return sansPub;
  return [...((ligne.slides_base ?? []) as SlideLangue[])];
}

/**
 * Vidéo « fond + texte » (0951) : une seule slide, l'application se glisse
 * DANS le texte, l'accroche intacte (placement_texte_video.ts). Même base
 * source, même traduction (`slides_base` de la langue), même prompt maître et
 * même angle que les slideshows ; seuls la consigne de sortie et les filtres
 * changent. Jamais de texte de repli.
 */
async function cuireVideo(
  supabase: Supabase,
  contenu: ContenuACuire,
  ligne: LigneCible,
  langue: string,
  app: ApplicationMoteur,
  opts: OptionsDeckApplication,
): Promise<Cuisson> {
  const langueSource = contenu.langue_source ?? "fr";
  const { data: clSource, error: errSource } = await supabase
    .from("contenu_langues")
    .select("id, slides, slides_base")
    .eq("contenu_id", contenu.id)
    .eq("langue", langueSource)
    .maybeSingle();
  if (errSource) throw new Error(`contenu_langues ${langueSource} : ${messageErreur(errSource)}`);
  const ligneSource = (clSource ?? null) as LigneLangue | null;
  if (!ligneSource) return { statut: "echec", raison: `ligne langue source ${langueSource} absente` };
  await assurerSlidesBase(supabase, ligneSource);
  const base = baseDeTraduction(ligneSource) as SlideLangue[];
  if (!aDuTexte(base)) return { statut: "echec", raison: "base source sans texte" };
  const motif = motifConcurrentApplication(app.slug);
  const refusSource = refusTexteVideo(texteUnique(base), app.nom, motif);
  if (refusSource) return { statut: "ineligible", raison: refusSource };

  const cle = clePromptPlacement(app.slug);
  const masterPrompt = ((await chargerPrompt(supabase, cle)) ?? "").trim();
  if (!masterPrompt) {
    return { statut: "echec", raison: `prompt ${cle} manquant`, placement: { prompt_cle: cle } };
  }

  let baseCible: SlideLangue[];
  if (langue === langueSource) {
    baseCible = base.map((s) => ({ ...s }));
  } else if ((ligne.slides_base ?? []).length > 0) {
    baseCible = [...(ligne.slides_base as SlideLangue[])];
  } else {
    if (horsDelai(opts)) return { statut: "echec", raison: RAISON_BUDGET };
    let traduction: Awaited<ReturnType<typeof traduireBaseDeck>>;
    try {
      traduction = await traduireBaseDeck(supabase, contenu, base, langue);
    } catch (error) {
      return { statut: "echec", raison: `traduction ${langue} : ${messageErreur(error)}` };
    }
    if (traduction.traduits === 0) return { statut: "echec", raison: `traduction ${langue} vide` };
    baseCible = traduction.slides;
    const maj: Record<string, unknown> = { slides_base: baseCible };
    if (!(ligne.hashtags ?? "").trim() && traduction.hashtags) maj.hashtags = traduction.hashtags;
    const { error: errMaj } = await supabase.from("contenu_langues").update(maj).eq("id", ligne.id);
    if (errMaj) {
      console.warn(`[deck ${app.slug}] base vidéo ${langue} non sauvegardée : ${messageErreur(errMaj)}`);
    } else {
      ligne.slides_base = baseCible;
      if (maj.hashtags) ligne.hashtags = traduction.hashtags;
    }
  }
  // Une mention de concurrent hors de l'accroche part avant le placement (elle
  // est vérifiée absente de l'accroche par `refusTexteVideo`).
  baseCible = sansConcurrent(baseCible, motif).slides;
  const texte = texteUnique(baseCible);
  const refusCible = refusTexteVideo(texte, app.nom, motif);
  if (refusCible) return { statut: "ineligible", raison: `base ${langue} : ${refusCible}` };

  if (horsDelai(opts)) return { statut: "echec", raison: RAISON_BUDGET };
  // Même règle que les slideshows : un angle en test n'atteint jamais un vrai placement.
  const angle = opts.angleBrouillon !== undefined && opts.ignorerCache === true
    ? normaliserAngle(opts.angleBrouillon)
    : await chargerAnglePlacement(supabase, contenu.id, app.id);
  const traceAngle = angle ? { angle } : {};
  const placement = await integrerApplicationTexte({
    masterPrompt: await promptAvecRetoursApplication(supabase, masterPrompt, langue, app.id),
    texte,
    caption: contenu.titre ?? "",
    langue,
    application: { slug: app.slug, nom: app.nom },
    angle,
  }, { echeance: opts.echeance });
  if (!placement) {
    return {
      statut: "echec",
      raison: angle ? "placement dans le texte impossible (avec angle)" : "placement dans le texte impossible",
      placement: { prompt_cle: cle, ...traceAngle },
    };
  }
  const slides = deckTexteVideo(baseCible, placement.variants[placement.bestIndex]) as SlideLangue[];
  return {
    statut: "pret",
    slides,
    baseCible,
    placement: {
      mode: placement.mode,
      variants: placement.variants,
      bestIndex: placement.bestIndex,
      chosenPosition: slides[0].position,
      prompt_cle: cle,
      ...traceAngle,
    },
  };
}

async function cuire(
  supabase: Supabase,
  contenu: ContenuACuire,
  ligne: LigneCible,
  langue: string,
  app: ApplicationMoteur,
  opts: OptionsDeckApplication = {},
  fin: SlideFin | null = null,
): Promise<Cuisson> {
  if (estContenuVideo(contenu)) return await cuireVideo(supabase, contenu, ligne, langue, app, opts);
  const langueSource = contenu.langue_source ?? "fr";

  // 1. Base source sans placement — sauvegardée au passage comme le fait Sophia.
  const { data: clSource, error: errSource } = await supabase
    .from("contenu_langues")
    .select("id, slides, slides_base")
    .eq("contenu_id", contenu.id)
    .eq("langue", langueSource)
    .maybeSingle();
  if (errSource) throw new Error(`contenu_langues ${langueSource} : ${messageErreur(errSource)}`);
  const ligneSource = (clSource ?? null) as LigneLangue | null;
  if (!ligneSource) return { statut: "echec", raison: `ligne langue source ${langueSource} absente` };
  await assurerSlidesBase(supabase, ligneSource);
  const base = baseDeTraduction(ligneSource) as SlideLangue[];
  if (!aDuTexte(base)) return { statut: "echec", raison: "base source sans texte" };
  // Slide Sophia et applis concurrentes de CETTE application (concurrents.ts) :
  // un refus se lit sur la base source, avant de payer une traduction ou un
  // placement.
  const sophiaSource = analyserSophiaBase(base);
  if (sophiaSource.refus) return { statut: "ineligible", raison: sophiaSource.refus };
  const motif = motifConcurrentApplication(app.slug);
  // 1084 : la slide pub remplacée sur place (« remplacer_pub ») est la seule slide de pub permise.
  const surPlace = fin?.position;
  // 11/12 : la slide promo de l'import (sticker pub) est la slide de pub du post ; avec « remplacer la slide pub »,
  // c'est le repérage qui l'a déjà désignée (`surPlace`).
  const promo = surPlace === undefined ? positionSlidePromo(contenu.structure_slides) : undefined;
  const pubSource = positionPub(positionConcurrent(base, motif), sophiaSource.position, promo);
  if (pubSource.refus) return { statut: "ineligible", raison: pubSource.refus };
  if (surPlace !== undefined && !base.some((s) => Number(s.position) === surPlace)) {
    return { statut: "ineligible", raison: "slide pub repérée absente de la base" };
  }
  const refusSource = motifConcurrenceRefusee(base, pubSource.position ?? surPlace, motif);
  if (refusSource) return { statut: "ineligible", raison: refusSource };
  // 1078 : avec la slide de fin, c'est elle la pub. Une slide qui cite encore un concurrent ou Sophia ferait un post
  // à deux pubs (« ajouter » sur un post dont la dernière slide vante un concurrent : il fallait « remplacer »).
  if (fin && pubSource.position !== undefined && pubSource.position !== surPlace) {
    return { statut: "ineligible", raison: REFUS_FIN_DEUX_PUBS };
  }

  // 2. Prompt de placement AVANT toute traduction : sans lui, rien ne sert de
  //    payer Gemini. Jamais de repli sur le texte Sophia.
  const cle = clePromptPlacement(app.slug);
  const masterPrompt = ((await chargerPrompt(supabase, cle)) ?? "").trim();
  if (!masterPrompt) {
    return { statut: "echec", raison: `prompt ${cle} manquant`, placement: { prompt_cle: cle } };
  }

  // 3. Base dans la langue cible.
  let baseCible: SlideLangue[];
  if (langue === langueSource) {
    baseCible = base.map((s) => ({ ...s }));
  } else if ((ligne.slides_base ?? []).length > 0) {
    baseCible = [...(ligne.slides_base as SlideLangue[])];
  } else {
    if (horsDelai(opts)) return { statut: "echec", raison: RAISON_BUDGET };
    let traduction: Awaited<ReturnType<typeof traduireBaseDeck>>;
    try {
      traduction = await traduireBaseDeck(supabase, contenu, base, langue);
    } catch (error) {
      return { statut: "echec", raison: `traduction ${langue} : ${messageErreur(error)}` };
    }
    // Même règle que Sophia : une traduction vide ne se persiste pas.
    if (traduction.traduits === 0) return { statut: "echec", raison: `traduction ${langue} vide` };
    baseCible = traduction.slides;
    // La slide Sophia de la source reste marquée dans la traduction
    // (`fusionnerDeckTraduit` reporte le drapeau). Une traduction qui ferait
    // apparaître Sophia ailleurs n'est pas sauvegardée.
    const sophiaTraduite = analyserSophiaBase(baseCible);
    if (sophiaTraduite.refus) return { statut: "ineligible", raison: `traduction : ${sophiaTraduite.refus}` };

    // `slides_base` SEULEMENT : `slides` reste au deck Sophia de cette langue.
    const maj: Record<string, unknown> = { slides_base: baseCible };
    const avaitHashtags = Boolean((ligne.hashtags ?? "").trim());
    if (!avaitHashtags && traduction.hashtags) maj.hashtags = traduction.hashtags;
    const { error: errMaj } = await supabase.from("contenu_langues").update(maj).eq("id", ligne.id);
    if (errMaj) {
      console.warn(`[deck ${app.slug}] base ${langue} non sauvegardée : ${messageErreur(errMaj)}`);
    } else {
      ligne.slides_base = baseCible;
      if (maj.hashtags) ligne.hashtags = traduction.hashtags;
    }
  }
  // La slide qui cite un concurrent — ou, à défaut, la slide Sophia — est la
  // position imposée du placement, comme pour Sophia. Positions identiques
  // entre langues : la base source rattrape une traduction qui aurait perdu le
  // nom de la marque. Elle reste telle quelle dans la base envoyée au modèle,
  // qui doit voir son texte pour la remplacer entièrement ; aucune autre slide
  // ne cite de concurrent ni Sophia (refus sinon, voir `motifConcurrenceRefusee`
  // et `analyserSophiaBase`) : il n'y a rien à nettoyer ailleurs.
  const sophiaCible = analyserSophiaBase(baseCible);
  if (sophiaCible.refus) return { statut: "ineligible", raison: `base ${langue} : ${sophiaCible.refus}` };
  const pubCible = positionPub(
    positionConcurrent(baseCible, motif) ?? positionConcurrent(base, motif),
    sophiaCible.position ?? sophiaSource.position,
    promo,
  );
  if (pubCible.refus) return { statut: "ineligible", raison: `base ${langue} : ${pubCible.refus}` };
  if (fin && pubCible.position !== undefined && pubCible.position !== surPlace) {
    return { statut: "ineligible", raison: `base ${langue} : ${REFUS_FIN_DEUX_PUBS}` };
  }
  // 1078 : la slide de fin s'ajoute après la dernière, sans texte, et c'est elle que le placement écrit.
  // 1084 : ou elle prend sur place la slide pub repérée, dont le placement réécrit le texte.
  const positionFin = fin ? surPlace ?? Math.max(...baseCible.map((s) => Number(s.position))) + 1 : undefined;
  const basePlacement: SlideLangue[] = positionFin === undefined || surPlace !== undefined
    ? baseCible
    : [...baseCible, { position: positionFin, texte_overlay: "", position_sophia: false }];
  const positionImposee = positionFin ?? pubCible.position;
  const imposeeConcurrente = positionFin === undefined && positionImposee !== undefined && Boolean(pubCible.concurrente);
  const refusCible = motifConcurrenceRefusee(baseCible, pubCible.position ?? surPlace, motif);
  if (refusCible) return { statut: "ineligible", raison: `base ${langue} : ${refusCible}` };
  // L'image de la slide concurrente ne part jamais : sans autre image du
  // contenu pour la remplacer, plutôt inéligible que la capture du concurrent.
  if (imposeeConcurrente) {
    const refusImage = refusImageConcurrente(contenu.structure_slides, positionImposee);
    if (refusImage) return { statut: "ineligible", raison: refusImage };
  }
  if (!aDuTexte(baseCible)) return { statut: "echec", raison: `base ${langue} sans texte` };

  // 4. Placement, avec l'angle du label du contenu pour cette application
  //    (vide = prompt d'avant). Le test à blanc peut en essayer un autre.
  if (horsDelai(opts)) return { statut: "echec", raison: RAISON_BUDGET };
  // Un angle EN TEST ne doit JAMAIS atteindre un placement véritable : l'angle
  // imposé n'est accepté qu'avec `ignorerCache`, l'option du seul test à blanc
  // (angle_test_seulement_test.ts vérifie qu'aucun autre appelant ne les
  // passe). Sinon, seul l'angle ACTIF est lu.
  const angle = opts.angleBrouillon !== undefined && opts.ignorerCache === true
    ? normaliserAngle(opts.angleBrouillon)
    : await chargerAnglePlacement(supabase, contenu.id, app.id);
  const traceAngle = angle ? { angle } : {};
  const placement = await integrerApplication({
    // 0751 : les retours des relecteurs natifs propres à CETTE application dans
    // cette langue. Aucun retour retenu : prompt identique à celui d'avant.
    masterPrompt: await promptAvecRetoursApplication(supabase, masterPrompt, langue, app.id),
    slides: basePlacement.map((s) => ({ position: s.position, text: s.texte_overlay ?? "" })),
    caption: contenu.titre ?? "",
    langue,
    application: { slug: app.slug, nom: app.nom },
    positionImposee,
    angle,
    ...(fin && positionFin !== undefined
      ? {
        slideFin: {
          position: positionFin,
          visuel: visuelSlideFin(fin.variante, app.nom),
          ...(surPlace !== undefined ? { remplace: true } : {}),
        },
      }
      : {}),
  }, { echeance: opts.echeance });
  if (!placement) {
    return {
      statut: "echec",
      // Un angle trop contraignant se voit dans les échecs, pas en silence.
      raison: angle ? "placement impossible (avec angle)" : "placement impossible",
      placement: { positionImposee, prompt_cle: cle, ...traceAngle },
    };
  }

  // 5. Deck final : la variante préférée d'abord, les autres en secours.
  const ordre = [
    placement.bestIndex,
    ...placement.variants.map((_, i) => i).filter((i) => i !== placement.bestIndex),
  ];
  for (const index of ordre) {
    const deck = construireDeckPlace(basePlacement, placement.chosenPosition, placement.variants[index]);
    if (!deck) continue;
    // La slide de fin n'est jamais ailleurs qu'à sa place (la position imposée y ramène le modèle).
    if (positionFin !== undefined && placement.chosenPosition !== positionFin) continue;
    // Par sécurité : aucune mention de concurrent ne part, même si la slide
    // imposée n'a pas été celle remplacée.
    const propre = sansConcurrent(deck, motif).slides;
    return {
      statut: "pret",
      // L'image source de la slide concurrente n'est jamais reprise ; la slide de fin prend l'image de la banque.
      slides: fin && positionFin !== undefined
        ? poserSlideFin(propre, positionFin, fin)
        : imposeeConcurrente
        ? marquerImageConcurrente(propre, positionImposee!)
        : propre,
      // Base des hashtags : sans pub ET sans la slide concurrente ou Sophia
      // gardée pour le modèle.
      // (1084 : ni la slide pub remplacée sur place.)
      baseCible: sansConcurrent(baseCible, motif).slides.filter((s) =>
        !porteSophia(s) && Number(s.position) !== surPlace
      ),
      placement: {
        mode: placement.mode,
        variants: placement.variants,
        bestIndex: index,
        chosenPosition: placement.chosenPosition,
        positionImposee,
        imposeeConcurrente,
        prompt_cle: cle,
        ...traceAngle,
        ...(fin && positionFin !== undefined ? { slideFin: { modele_id: fin.modele_id, position: positionFin } } : {}),
      },
    };
  }
  return {
    statut: "echec",
    raison: "deck placé refusé par les garde-fous",
    placement: { ...placement, positionImposee, prompt_cle: cle, ...traceAngle },
  };
}

/**
 * Assure (cache ou cuisson) le deck de `app` pour (contenu, langue).
 * Ne lève pas pour un refus métier : renvoie `ineligible` / `echec`, que
 * l'assignation traite comme « prends un autre contenu ou replie sur Sophia ».
 * Lève seulement sur une panne d'infrastructure (lecture base impossible).
 */
export async function assurerDeckApplication(
  supabase: Supabase,
  contenuId: string,
  langue: string,
  app: ApplicationMoteur,
  opts: OptionsDeckApplication = {},
): Promise<DeckApplicationResultat> {
  if (app.id === ID_SOPHIA || app.slug === SLUG_SOPHIA) {
    // Erreur de programmation : le deck Sophia vit dans contenu_langues.slides.
    throw new Error("assurerDeckApplication appelé pour Sophia : utiliser assurerDeckPourLangue");
  }
  if (!(await schemaMultiAppPret(supabase))) {
    return { statut: "echec", raison: "schéma multi-app absent" };
  }
  // Contenu livré par un pod (images finies, texte en dur) : rien à traduire ni
  // à placer. Seul le deck fourni par le pod pour CETTE application est servi
  // (lecture seule, ni cache ni ligne langue créée) ; sinon inéligible.
  if (await estContenuLivre(supabase, contenuId)) {
    return await deckLivreApplication(supabase, contenuId, langue, app);
  }

  const { data: contenu, error: errContenu } = await supabase
    .from("contenus")
    .select("id, titre, langue_source, compte_reference_id, structure_slides, creation_mode, fin_app_choix")
    .eq("id", contenuId)
    .maybeSingle();
  if (errContenu) throw new Error(`contenus : ${messageErreur(errContenu)}`);
  if (!contenu) return { statut: "echec", raison: "contenu introuvable" };

  // 1078 : la slide de fin cochée pour ce contenu. Manquante (banque pas encore déposée dans cette langue) : échec
  // sans cache ni « cuisson » — rien n'a été payé, et le deck se fera dès que la banque aura la langue.
  const fin = await lireSlideFin(supabase, contenu, app, langue);
  if (fin && "erreur" in fin) return { statut: "echec", raison: fin.erreur, cuit: false };

  const ligne = await assurerLigneLangue(supabase, contenuId, langue);
  if (!ligne) return { statut: "echec", raison: `langue ${langue} hors langues cibles` };

  const { data: cache, error: errCache } = await supabase
    .from("contenu_langue_decks")
    .select("statut, raison, slides, placement, updated_at")
    .eq("contenu_langue_id", ligne.id)
    .eq("variante", app.slug)
    .maybeSingle();
  if (errCache) throw new Error(`contenu_langue_decks : ${messageErreur(errCache)}`);

  if (cache && !opts.ignorerCache) {
    let slides = (cache.slides ?? []) as SlideDeckApplication[];
    const motif = motifConcurrentApplication(app.slug);
    // Un deck en cache qui cite un concurrent de l'application (motif élargi
    // depuis) est recuit plutôt que servi.
    const sansMention = !sansConcurrent(slides, motif).modifie;
    // 1078 : un deck cuit avec (ou sans) slide de fin qui ne correspond plus au choix est recuit.
    if (cache.statut === "pret" && estDeckPret(slides) && sansMention && finCoherente(slides, fin)) {
      // Deck cuit avant `image_concurrente` : la slide concurrente imposée est
      // retrouvée (placement + base de la langue) pour que son image ne parte
      // pas, ou le contenu refusé s'il n'a pas d'autre image.
      const placement = (cache.placement ?? null) as Partial<Placement> | null;
      const position = placement?.positionImposee;
      if (
        typeof position === "number" &&
        !slides.some((s) => s.image_concurrente) &&
        imposeeEstConcurrente(placement, ligne.slides_base as SlideLangue[] | null, motif)
      ) {
        const refusImage = refusImageConcurrente(
          (contenu.structure_slides ?? null) as VisuelStructure[] | null,
          position,
        );
        if (refusImage) return { statut: "ineligible", raison: refusImage };
        slides = marquerImageConcurrente(slides, position);
      }
      // L'image de la banque suit la banque (un modèle redessiné garde sa slide, avec sa nouvelle image).
      const slideFinCache = slides.find((s) => s.fin_app);
      if (fin && slideFinCache) slides = poserSlideFin(slides, Number(slideFinCache.position), fin);
      const hashtags = await hashtagsDe(supabase, ligne, baseHashtags(slides, ligne), contenu.titre, langue);
      return { statut: "pret", slides, hashtags };
    }
    if (cache.statut === "ineligible") {
      return { statut: "ineligible", raison: cache.raison ?? "inéligible" };
    }
    if (cache.statut === "echec") {
      const depuis = Date.now() - Date.parse(cache.updated_at ?? "");
      if (Number.isFinite(depuis) && depuis < DELAI_REESSAI_ECHEC_MS) {
        return { statut: "echec", raison: cache.raison ?? "échec" };
      }
    }
  }

  const cuisson = await cuire(supabase, contenu, ligne, langue, app, opts, fin);
  // Un arrêt « budget » ne dit rien du contenu : pas de cache, on recuira.
  const parBudget = cuisson.statut === "echec" && cuisson.raison === RAISON_BUDGET;
  if (!parBudget) await enregistrer(supabase, ligne, contenuId, langue, app, cuisson);
  if (cuisson.statut !== "pret") {
    return { statut: cuisson.statut, raison: cuisson.raison, cuit: !parBudget };
  }

  const hashtags = await hashtagsDe(supabase, ligne, cuisson.baseCible, contenu.titre, langue);
  return { statut: "pret", slides: cuisson.slides, hashtags, cuit: true };
}
