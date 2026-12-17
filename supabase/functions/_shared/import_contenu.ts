import {
  downloadImage,
  listerDiaporamas,
  listerPostsProfil,
  normaliserHandleTiktok,
  scrapePost,
  type ScrapedPost,
} from "./apify.ts";
import { octetsDepuisBase64 } from "./base64_octets.ts";
import { deckLivre, estContenuLivre } from "./pods.ts";
import { canoniserLangue, LANGUES_CIBLES } from "./langues_cibles.ts";
import { MOTIF_CONCURRENT, positionConcurrent, sansConcurrent } from "./concurrents.ts";
import {
  baseDeTraduction,
  contientFrancaisResiduel,
  estDeckPret,
  fusionnerDeckTraduit,
  peutSauverBase,
} from "./deck_langue.ts";
import {
  cleanImage,
  comparerLogosPub,
  effacerStickerPub,
  genererHashtagsSlideshow,
  integrateSophia,
  mimeDepuisBase64,
  ocrFrame,
  ocrSlideImport,
  scoreRelevance,
  translateSlideshow,
} from "./gemini.ts";
import {
  assurerHookMedia,
  captionnerMedia,
  slidesSansCaption,
} from "./media_caption.ts";
import {
  attacherLabelsAuMedia,
  mediaPropreMemeLabel,
  photoMemeCompte,
} from "./media_labels.ts";
import { couleursDesImages, slidesPourCouleurs } from "./couleurs.ts";
import {
  MAX_TENTATIVES_NETTOYAGE,
  prochainesSlidesANettoyer,
  slidesEpuisees,
  tentativesSlide,
} from "./nettoyage_file.ts";
import {
  decisionStickerImport,
  estLogoRepete,
  issueStickerEnTrop,
  motifRejetSticker,
  positionSlidePromo,
  sansLignesPub,
  sansSlidesRetirees,
} from "./nettoyage_stickers.ts";
import { chargerImagesObligatoires } from "./images_obligatoires.ts";
import {
  CHOIX_REPERAGE,
  DEPS_VISION_PUB,
  imageAEffacer,
  photoDuType,
  reperageFait,
  reperagerSlidePub,
  typePhotoCompte,
} from "./fin_app_slide_pub.ts";
import {
  incrementerTentativeSlide,
  patchSlideMediaId,
  patchSlideSansSticker,
  trouverPropreExistant,
} from "./slide_media.ts";
import {
  estNouveauDepuisImport,
  garderNouveaux,
  idPostTiktok,
  maxIdTiktok,
  normaliserCreateTime,
  plafondEnfilage,
  profilIllisible,
  separerTropRecents,
  urlsManquantes,
} from "./import_nouveaux.ts";
import {
  clePromptPlacement,
  placementParDefaut,
} from "./applications.ts";
import {
  chargerAnglePlacement,
  chargerApplicationsMoteur,
  erreurSchemaAbsent,
  schemaMultiAppPret,
} from "./applications_moteur.ts";
import {
  chargerMinimumsPertinence,
  majNotesPertinences,
  noteStockee,
  noterPertinenceImport,
  pertinenceSuffisante,
  placementSophiaImport,
  type PertinencesRapport,
  type PlacementSophia,
} from "./pertinence_apps.ts";
import { chargerBlocCorrectionsNatives, promptAvecRetoursApplication } from "./corrections_natives.ts";
import {
  deckTexteVideo,
  estContenuVideo,
  integrerApplicationTexte,
  refusTexteVideo,
} from "./placement_texte_video.ts";
import { regleLocalisationScolaire } from "./localisation_scolaire.ts";
import { lireParLots, lireTout } from "./lots.ts";
import { ID_SOPHIA, SLUG_SOPHIA } from "./multi_app.ts";
import {
  estTier,
  passagesPourTier,
  tierImport,
  type Tier,
} from "./tierlist.ts";
import { sonderSchemaTiersApplication } from "./tiers_application.ts";
import { chargerPrompt, messageErreur, serviceClient } from "./supabase.ts";
import { couperTexte, texteBienFormeOuNull } from "./texte_sur.ts";

export type Supabase = ReturnType<typeof serviceClient>;

const BUCKET = "medias";

/**
 * Un diaporama publiable fait au moins TROIS slides.
 *
 * En dessous il ne reste qu'une accroche et le placement de l'application :
 * le deck n'a plus de corps, et le placement se retrouve seul. C'est là qu'il
 * dérape — le 12/10/2026 un créateur allemand a reçu deux photos dont la
 * seconde s'ouvrait sur « 6. », en continuant une liste que le deck ne
 * contenait pas. 217 contenus étaient dans ce cas, 186 n'avaient jamais servi.
 *
 * Le plancher est posé à l'ENDROIT LE PLUS TÔT possible (la création, avant
 * OCR, pertinence, ELO, nettoyage et traduction), pour qu'un deck trop court
 * ne coûte pas un seul appel de modèle. La validation finale le revérifie :
 * c'est elle qui ouvre le contenu au tirage, et aucun chemin ne doit pouvoir
 * y arriver en passant à côté.
 */
export const SLIDES_MIN = 3;

/** `true` quand le deck n'atteint pas le plancher. */
export function deckTropCourt(slides: readonly unknown[] | null | undefined): boolean {
  return (slides?.length ?? 0) < SLIDES_MIN;
}

/** Le motif écrit dans `import_erreur`, en clair pour l'admin. */
export function motifDeckTropCourt(n: number): string {
  return `${n} slide${n > 1 ? "s" : ""} seulement, minimum ${SLIDES_MIN} — TikTok non importé`;
}

export { LANGUES_CIBLES } from "./langues_cibles.ts";
const SLIDES_PAR_PASSAGE = 2;
/** Captions Florence/Moondream : plus légères que le nettoyage Fal. */
const SLIDES_CAPTION_PAR_PASSAGE = 2;
/** 1 slide / passage nettoyage : Fal≤90s + store doit tenir sous le mur Edge ~150s. */
const SLIDES_NETTOYAGE_PAR_PASSAGE = 1;
/**
 * Apify `resultsPerPage` pour le listing d'un profil. À 100, un compte qui a
 * publié 150 slideshows n'en révélait que la première tranche : le reste était
 * introuvable, y compris via « Mettre à jour ». Surchargeable sans redéploiement
 * par `IMPORT_LISTING_MAX`.
 */
const SCRAPE_TOUS = Number(Deno.env.get("IMPORT_LISTING_MAX") ?? "") || 600;

export interface SlideBrut {
  position: number;
  raw_url: string;
  reference_url?: string | null;
  media_id: string | null;
  texte_original?: string | null;
  tentatives?: number;
  /**
   * Slide promo (sticker pub lu à l'import, toutes les sources depuis le 11/12) : son texte reste, et
   * c'est elle que le placement réécrit pour l'appli (`positionSlidePromo`). Son image : voir `forme_pub`.
   */
  sticker_pub?: boolean;
  /**
   * La forme de sa pub (11/12 au soir) : `sticker` (collé sur la slide) est effacé au nettoyage, la photo
   * reste ; `ecran` (l'appli prend presque toute l'image) ou `slide` (slide de pub entière gardée pour la
   * banque) : l'image est remplacée par une autre photo. Absente (lu avant) : remplacée, comme avant.
   */
  forme_pub?: "slide" | "sticker" | "ecran";
  /**
   * 17/12 : le même petit logo d'appli, au même endroit, sur plusieurs slides du post (`estLogoRepete`). Ce n'est
   * pas une slide promo : le logo est effacé, le placement ne s'y pose pas, et les lignes qui renvoyaient au logo
   * sont sorties de son texte.
   */
  logo_repete?: boolean;
  /** Son sticker est effacé : `raw_url` est l'image sans sticker, l'originale reste dans `reference_url`. */
  sticker_efface?: boolean;
}

/** Une slide sortie du post à l'import (`contenus.slides_retirees`, 11/12) : sa place au retrait, son image, pourquoi. */
export interface SlideRetiree {
  position: number;
  raw_url: string;
  motif: string;
}

export interface SlideLangue {
  position: number;
  texte_overlay: string | null;
  position_sophia: boolean;
}

const idDe = (url: string) => idPostTiktok(url);

export async function lireScoring(supabase: Supabase) {
  // Jumeau de `chargerVariationReglages` : `error` non relu, `data = null` sur
  // échec, et les défauts codés prenaient silencieusement la place des réglages
  // de l'admin. Ici le coût est direct — `seuil` décide « langue non cuite »,
  // et si aucune langue ne passe, le slideshow n'est PAS importé. Un timeout
  // sur `reglages` ne doit pas pouvoir refuser un import à la place de l'admin.
  const { data, error } = await supabase
    .from("reglages")
    .select("valeur")
    .eq("cle", "scoring")
    .maybeSingle();
  if (error) throw new Error(`Réglages de scoring : ${messageErreur(error)}`);
  const v = (data?.valeur ?? {}) as Record<string, number>;
  return {
    prior: v.score_prior ?? 50,
    /**
     * Régularisation ELO à l'import (≠ regularisation_k des comptes).
     * Faible (1) pour ne pas écraser 1k vs 20k vers le prior.
     */
    k: v.elo_regularisation_k ?? 1,
    pertinence: v.pertinence_seuil ?? 50,
    /** Seuil ELO : en-dessous → langue non cuite ; si aucune langue → pas d'import. */
    eloSeuil: v.elo_seuil_import ?? 55,
    /** Poids des vues dans la note d'import (reste = pertinence). Défaut 70 %. */
    poidsVues: v.elo_poids_vues ?? 0.7,
    /**
     * Plafond des vues → score 100.
     * 80k : meilleure résolution dans la zone 1k–20k.
     */
    vuesPlafond: v.elo_vues_plafond ?? 80_000,
    /**
     * Part de la note qui vient de la PISTE du compte source. Le reste se
     * partage entre vues et pertinence selon `poidsVues`, inchangé.
     *
     * Défaut 0 dans le code, 0,45 en base (migration 0264) : le code seul ne
     * change donc rien, et l'activation reste une ligne de réglage que
     * l'admin peut annuler sans déploiement.
     */
    poidsSource: v.elo_poids_source ?? 0,
    /**
     * Au-delà de ces vues sur TikTok, le slideshow entre même sous le seuil,
     * note planchée au seuil comme avec « Forcer » (décision d'Adrien du
     * 25/10 : 40 000). 0 coupe la règle. Elle passe outre les vues et la
     * piste, pas le sujet : une application dont la pertinence est sous le
     * plancher de ses labels reste hors de son pool, comme au forçage manuel.
     */
    vuesForceImport: v.elo_vues_force_import ?? 40_000,
  };
}

/**
 * Pourquoi l'import passe outre la note : vues TikTok au moins égales au
 * plancher de `vuesForceImport`, ou forcé à la main (« Forcer »,
 * `import_elo_force_seuil`). `null` : la note décide seule. Pure.
 *
 * Les vues d'abord : un forçage par les vues est mémorisé dans le même
 * drapeau qu'un forçage manuel, et l'étape 4 repasse à chaque pas ; testé
 * dans l'autre ordre, il se relirait « manuel » dès le pas suivant.
 */
export function motifForceImport(
  contenu: { import_elo_force_seuil?: boolean | null; vues_source?: number | null },
  vuesForceImport: number,
): "manuel" | "vues" | null {
  if (vuesForceImport > 0 && (contenu.vues_source ?? 0) >= vuesForceImport) return "vues";
  if (contenu.import_elo_force_seuil) return "manuel";
  return null;
}

/**
 * Le rapport d'import d'un contenu forcé : note planchée au seuil, tier
 * d'entrée recalculé (C au moins), chaque ligne retenue. `entete` ouvre le
 * texte (la raison du forçage). Pure : rend un nouveau rapport.
 */
export function plancherRapportElo<R extends EloRapport>(rapport: R, seuil: number, entete: string): R {
  const note = Math.max(rapport.elo, seuil);
  const tier = tierImport(note, seuil) ?? "C";
  return {
    ...rapport,
    elo: note,
    tier,
    lignes: rapport.lignes.map((l) => ({ ...l, elo: Math.max(l.elo, seuil), retenue: true })),
    texte: [
      entete,
      rapport.texte,
      `note ${rapport.elo.toFixed(2)} → ${note.toFixed(2)} (forcée ≥ seuil)`,
      `→ premier placement : ${tier} (${passagesPourTier(tier)} passage(s))`,
    ].join("\n"),
  };
}

/**
 * Score « force » du TikTok à partir des vues (0..100).
 * log^1.3 : plus d'écart entre 1k et 20k qu'un log pur (qui compressait le milieu).
 */
export function scoreDepuisVues(
  vues: number | null | undefined,
  plafond = 80_000,
): number {
  const p = Math.max(1, plafond);
  const exp = 1.3;
  const num = Math.log(1 + (vues ?? 0)) ** exp;
  const den = Math.log(1 + p) ** exp;
  return Math.min(100, Math.max(0, (num / den) * 100));
}

/**
 * Piste du compte source, 0-100, ou `null` si on n'a pas de quoi juger
 * (source inconnue, ou moins de 10 contenus mûrs : voir la vue).
 *
 * `null` ne veut pas dire « mauvaise source », il veut dire « pas de preuve »,
 * et l'appelant doit alors désactiver le terme plutôt que de poser 50 : une
 * source neuve ne mérite ni bonus ni malus.
 *
 * Ne lève jamais. Jumeau inversé de `lireScoring`, et pour la raison opposée :
 * là-bas un échec de lecture pouvait REFUSER un import à la place de l'admin,
 * donc il fallait crier. Ici l'échec rend juste la note à sa forme d'avant,
 * ce qui est le sens sûr — on ne va pas bloquer la chaîne d'import parce
 * qu'une statistique de confort n'a pas répondu.
 */
export async function lirePisteSource(
  supabase: Supabase,
  compteReferenceId: string | null | undefined,
): Promise<number | null> {
  if (!compteReferenceId) return null;
  try {
    const { data, error } = await supabase
      .from("piste_comptes_reference")
      .select("piste")
      .eq("compte_reference_id", compteReferenceId)
      .maybeSingle();
    if (error) {
      console.warn(`[piste source] ${compteReferenceId}: ${messageErreur(error)}`);
      return null;
    }
    const v = Number(data?.piste);
    return Number.isFinite(v) ? v : null;
  } catch (e) {
    console.warn(`[piste source] ${compteReferenceId}: ${messageErreur(e)}`);
    return null;
  }
}

export interface EloLigneDetail {
  langue: string;
  estSource: boolean;
  pertinence: number;
  vuesScore: number;
  /** Piste du compte source, ou null si le terme n'a pas été appliqué. */
  pisteSource: number | null;
  /** Part effectivement donnée à la piste (0 quand il n'y a pas de piste). */
  poidsSource: number;
  base: number;
  kk: number;
  prior: number;
  elo: number;
  seuil: number;
  retenue: boolean;
}

export interface EloRapport {
  vues: number;
  /** Note /100 de la langue source — sert au seul premier placement. */
  elo: number;
  /** Tier d'entrée déduit de la note (null = sous le seuil, pas importé). */
  tier: Tier | null;
  pertinence: number;
  vuesScore: number;
  poidsVues: number;
  vuesPlafond: number;
  prior: number;
  k: number;
  seuil: number;
  langueSource: string;
  lignes: EloLigneDetail[];
  /** Texte multiligne prêt pour les logs d'import. */
  texte: string;
}

/**
 * ELO cold-start par langue :
 *   base = (1−poidsVues)×pertinence + poidsVues×scoreVues   (défaut 10/90)
 *   puis légère régularisation vers le prior (elo_regularisation_k, défaut 1),
 *   avec bonus langue d'origine (k/2 vs 2k).
 */
export function eloParLangue(opts: {
  pertinence: number;
  vues: number | null | undefined;
  langue: string;
  langueSource: string;
  prior: number;
  k: number;
  poidsVues?: number;
  vuesPlafond?: number;
  pisteSource?: number | null;
  poidsSource?: number;
}): number {
  return decomposerElo(opts).elo;
}

/** Décomposition complète d'un ELO (pour logs). */
export function decomposerElo(opts: {
  pertinence: number;
  vues: number | null | undefined;
  langue: string;
  langueSource: string;
  prior: number;
  k: number;
  poidsVues?: number;
  vuesPlafond?: number;
  /** Piste du compte source (0-100). `null`/absent = pas de preuve. */
  pisteSource?: number | null;
  poidsSource?: number;
  seuil?: number;
}): EloLigneDetail & { poidsVues: number; vuesPlafond: number; vues: number } {
  const poidsVues = Math.min(1, Math.max(0, opts.poidsVues ?? 0.7));
  const vuesPlafond = opts.vuesPlafond ?? 80_000;
  const vues = opts.vues ?? 0;
  const vuesScore = scoreDepuisVues(vues, vuesPlafond);
  const pertinence = Math.min(100, Math.max(0, opts.pertinence));
  const baseTexte = (1 - poidsVues) * pertinence + poidsVues * vuesScore;

  // Sans piste, le poids retombe à 0 et `base` vaut EXACTEMENT `baseTexte` :
  // la note d'un contenu dont la source est inconnue est celle d'avant 0264,
  // au bit près. C'est voulu — une source neuve ne mérite ni bonus ni malus,
  // et poser 50 à sa place tirerait toutes les notes vers le milieu.
  const pisteSource =
    typeof opts.pisteSource === "number" && Number.isFinite(opts.pisteSource)
      ? Math.min(100, Math.max(0, opts.pisteSource))
      : null;
  const poidsSource =
    pisteSource === null ? 0 : Math.min(1, Math.max(0, opts.poidsSource ?? 0));
  const base = poidsSource === 0
    ? baseTexte
    : poidsSource * pisteSource! + (1 - poidsSource) * baseTexte;

  const estSource = opts.langue === opts.langueSource;
  const kk = estSource ? opts.k / 2 : opts.k * 2;
  const elo = (kk * opts.prior + base) / (kk + 1);
  const seuil = opts.seuil ?? 55;
  return {
    langue: opts.langue,
    estSource,
    pertinence,
    vuesScore,
    pisteSource,
    poidsSource,
    base,
    kk,
    prior: opts.prior,
    elo,
    seuil,
    retenue: elo >= seuil,
    poidsVues,
    vuesPlafond,
    vues,
  };
}

/**
 * Note d'import — une seule note /100, sur la langue source.
 *
 * Plus de note par langue : le placement d'un contenu se joue ensuite sur son
 * rang de tierlist, langue-agnostique. Cette note ne sert qu'au premier
 * placement (sous le seuil → pas d'import ; sinon C / B / A).
 */
export function rapportEloComplet(opts: {
  pertinence: number;
  vues: number | null | undefined;
  langueSource: string;
  prior: number;
  k: number;
  poidsVues: number;
  vuesPlafond: number;
  pisteSource?: number | null;
  poidsSource?: number;
  seuil: number;
}): EloRapport {
  const head = decomposerElo({
    ...opts,
    langue: opts.langueSource,
    seuil: opts.seuil,
  });
  const tier = tierImport(head.elo, opts.seuil);
  // Les pourcentages affichés sont ceux RÉELLEMENT appliqués : sans piste le
  // terme source disparaît de la ligne au lieu d'afficher un 0 % trompeur.
  const pctSrc = Math.round(head.poidsSource * 100);
  const reste = 1 - head.poidsSource;
  const pctVues = Math.round(reste * opts.poidsVues * 100);
  const pctPert = 100 - pctVues - pctSrc;
  const ligneBase = head.poidsSource > 0
    ? `base = ${pctSrc}%×piste(${head.pisteSource?.toFixed(1)}) + ${pctPert}%×pert + ${pctVues}%×vues = ${head.base.toFixed(2)}`
    : `base = ${pctPert}%×pert + ${pctVues}%×vues = ${head.base.toFixed(2)} (pas de piste pour cette source)`;
  const texte = [
    `vues=${head.vues} → scoreVues=${head.vuesScore.toFixed(2)} (log^1.3, plafond ${opts.vuesPlafond})`,
    `pertinence=${head.pertinence}`,
    ligneBase,
    `régularisation: prior=${opts.prior} k=${opts.k} · seuil=${opts.seuil} · langue source=${opts.langueSource}`,
    `note = (kk×prior + base) / (kk+1) avec kk=${head.kk} → ${head.elo.toFixed(2)}`,
    tier
      ? `→ premier placement : ${tier} (${passagesPourTier(tier)} passage(s) à effectuer)`
      : `→ sous le seuil (${opts.seuil}) : TikTok non importé`,
  ].join("\n");

  return {
    vues: head.vues,
    elo: head.elo,
    tier,
    pertinence: head.pertinence,
    vuesScore: head.vuesScore,
    poidsVues: opts.poidsVues,
    vuesPlafond: opts.vuesPlafond,
    prior: opts.prior,
    k: opts.k,
    seuil: opts.seuil,
    langueSource: opts.langueSource,
    lignes: [
      (({ poidsVues: _p, vuesPlafond: _v, vues: _u, ...l }) => l)(head),
    ],
    texte,
  };
}

/** Hérite les labels du compte de référence + labels explicites. */
export async function attacherLabels(
  supabase: Supabase,
  contenuId: string,
  compteReferenceId: string | null,
  labelIds: string[] | null,
): Promise<void> {
  const ids = await labelsDuContenu(supabase, compteReferenceId, labelIds);
  if (ids.size === 0) return;
  await supabase.from("contenu_labels").upsert(
    [...ids].map((label_id) => ({ contenu_id: contenuId, label_id })),
    { onConflict: "contenu_id,label_id" },
  );
}

/**
 * 1078 : un des labels du contenu a-t-il la slide de fin allumée pour une application
 * (`label_applications.fin_app`), ou (1084) son compte a-t-il une règle de fin
 * (`comptes_reference.fin_app_choix`) ? Le contenu naît alors `a_cocher` : on coche, juste avant
 * le pipeline, s'il faut remplacer sa dernière slide par celle de l'application, l'ajouter,
 * rien, ou ne pas l'importer. Lecture en panne : on lève (l'import est retenté), plutôt que
 * de laisser passer sans cocher un post dont la dernière slide fait la pub d'un concurrent.
 */
export async function finAppACocher(
  supabase: Supabase,
  labelIds: Iterable<string>,
  compteReferenceId: string | null = null,
): Promise<boolean> {
  // 1084 : une règle de compte suffit (« remplacer la slide pub » sur un label sans l'interrupteur).
  if (compteReferenceId) {
    const { data: compte, error: errCompte } = await supabase
      .from("comptes_reference")
      .select("fin_app_choix")
      .eq("id", compteReferenceId)
      .maybeSingle();
    if (errCompte) throw new Error(`Règle de fin du compte : ${messageErreur(errCompte)}`);
    if (compte?.fin_app_choix) return true;
  }
  const ids = [...labelIds];
  if (ids.length === 0) return false;
  const { data, error } = await supabase
    .from("label_applications")
    .select("label_id")
    .in("label_id", ids)
    .eq("fin_app", true)
    .limit(1);
  if (error) throw new Error(`Slide de fin des labels : ${messageErreur(error)}`);
  return (data ?? []).length > 0;
}

/** Le statut d'import d'un contenu qui (re)naît : `a_cocher` quand la slide de fin se coche (1078). */
export function statutImportInitial(tropCourt: boolean, aCocher: boolean): "done" | "pending" | "a_cocher" {
  if (tropCourt) return "done";
  return aCocher ? "a_cocher" : "pending";
}

/** Les labels d'un contenu importé : ceux demandés et ceux de sa source. */
async function labelsDuContenu(
  supabase: Supabase,
  compteReferenceId: string | null,
  labelIds: string[] | null,
): Promise<Set<string>> {
  const ids = new Set<string>(labelIds ?? []);
  if (compteReferenceId) {
    // Labels D'UNE source : quelques unités, bornée par nature. L'erreur se
    // relit quand même — lue comme « aucun label », elle importe un slideshow
    // sans label, donc invisible pour tous les pools d'assignation.
    const { data, error } = await supabase
      .from("compte_reference_labels")
      .select("label_id")
      .eq("compte_reference_id", compteReferenceId);
    if (error) {
      throw new Error(
        `Labels de la source ${compteReferenceId} : ${messageErreur(error)}`,
      );
    }
    for (const row of data ?? []) ids.add(row.label_id);
  }
  return ids;
}

async function stockerVisuelBrut(
  supabase: Supabase,
  postId: string,
  position: number,
  sourceUrl: string,
): Promise<string> {
  try {
    const bytes = await downloadImage(sourceUrl);
    const path = `brut/${postId}/${position}.jpg`;
    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(path, bytes, { contentType: "image/jpeg", upsert: true });
    if (error) throw error;
    return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
  } catch {
    return sourceUrl;
  }
}

/**
 * Contenu déjà importé pour ce post, toutes applications confondues : un post
 * TikTok importé une fois sert toutes les applications de ses labels (plus de
 * copie par application). `limit(1)` : tant que 0257 n'a pas rendu l'unicité
 * globale, un doublon historique ferait échouer `maybeSingle` — lu comme
 * « introuvable », il aurait créé une copie de plus.
 */
async function trouverContenuParUrl(
  supabase: Supabase,
  postUrl: string,
): Promise<{ id: string } | null> {
  const { data: exact } = await supabase
    .from("contenus")
    .select("id")
    .eq("source_url", postUrl)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (exact) return exact;

  const pid = idDe(postUrl);
  if (!pid || pid === postUrl) return null;
  // Variantes /photo/ vs /video/ : match sur l'id TikTok.
  const { data: approx } = await supabase
    .from("contenus")
    .select("id, source_url")
    .or(`source_url.ilike.%/photo/${pid}%,source_url.ilike.%/video/${pid}%`)
    .limit(1)
    .maybeSingle();
  return approx ? { id: approx.id } : null;
}

async function slidesBrutesDepuisPost(
  supabase: Supabase,
  post: ScrapedPost,
): Promise<SlideBrut[]> {
  const slides: SlideBrut[] = [];
  for (const [index, url] of post.imageUrls.entries()) {
    const position = index + 1;
    const raw = await stockerVisuelBrut(supabase, post.postId, position, url);
    slides.push({
      position,
      raw_url: raw,
      reference_url: raw,
      media_id: null,
      texte_original: null,
    });
  }
  return slides;
}

/** 1078 : le choix de fin d'un contenu, effacé quand il se réimporte (ses slides reviennent toutes). */
export const CHOIX_FIN_EFFACE = {
  fin_app_choix: null,
  fin_app_choisi_le: null,
  fin_app_choisi_par: null,
  fin_app_retiree: null,
  fin_app_modele: null,
  fin_app_position: null,
  fin_app_vision: null,
} as const;

/**
 * Réouvre un contenu déjà importé pour un nouveau passage pipeline
 * (OCR → ELO → clean → Sophia source). Même id → l'historique Passages / stats
 * reste branché. Les decks `contenu_langues` sont remis à zéro (recalcul ELO).
 */
async function reouvrirContenuPourReimport(
  supabase: Supabase,
  contenuId: string,
  post: ScrapedPost,
  compteReferenceId: string | null,
  labelIds: string[] | null,
  langueSource: string,
): Promise<void> {
  const slides = await slidesBrutesDepuisPost(supabase, post);
  // Même plancher au RÉIMPORT : un contenu qui revient plus court qu'avant
  // (la source a retiré des photos) ne doit pas se rouvrir au tirage.
  const tropCourt = deckTropCourt(slides);
  // 1078 : ses slides reviennent toutes, l'ancien choix de fin ne tient plus : on recoche.
  const aCocher = await finAppACocher(
    supabase,
    await labelsDuContenu(supabase, compteReferenceId, labelIds),
    compteReferenceId,
  );
  const { error } = await supabase
    .from("contenus")
    .update({
      titre: couperTexte(post.text, 160) || "Sans titre",
      structure_slides: slides,
      compte_reference_id: compteReferenceId,
      source_url: post.webVideoUrl,
      langue_source: langueSource,
      musique_url: post.musicUrl,
      musique_titre: texteBienFormeOuNull(post.musicTitle),
      vues_source: post.stats?.vues ?? null,
      pertinence_score: null,
      pertinence_raison: null,
      statut: tropCourt ? "rejete" : "brouillon",
      import_statut: statutImportInitial(tropCourt, aCocher),
      import_etape: tropCourt ? "trop_court" : null,
      import_erreur: tropCourt ? motifDeckTropCourt(slides.length) : null,
      import_tentatives: 0,
      ...CHOIX_FIN_EFFACE,
    })
    .eq("id", contenuId);
  if (error) throw error;

  // Recalcul ELO / decks à l'import — les passages déjà créés gardent leur snapshot.
  // Les decks des autres applications (contenu_langue_decks) partent avec, en cascade.
  await supabase.from("contenu_langues").delete().eq("contenu_id", contenuId);
  // Pertinences par application : l'étape 2 renote tout. Une ligne restée là
  // passerait pour « déjà notée » et figerait l'ancien score (et un ancien
  // refus Sophia). Suppression TOUJOURS tentée, sans passer par la sonde : seule
  // l'absence de la table (0256 pas encore passée) est ignorée.
  const { error: errP, status: statutP } = await supabase
    .from("contenu_pertinences")
    .delete()
    .eq("contenu_id", contenuId);
  if (errP && !erreurSchemaAbsent(errP, statutP)) throw errP;
  await attacherLabels(supabase, contenuId, compteReferenceId, labelIds);
}

/** Crée un contenu depuis un post scrapé (idempotent sur source_url). */
export async function creerContenuDepuisPost(
  supabase: Supabase,
  post: ScrapedPost,
  compteReferenceId: string | null,
  labelIds: string[] | null = null,
  langueSource = "fr",
): Promise<{ id: string; reused: boolean }> {
  // Plus d'application à l'import : `contenus.application_id` prend son défaut
  // (Sophia) pour les lecteurs historiques, et ce sont les labels du contenu
  // qui disent quelles applications il sert.
  const existant = await trouverContenuParUrl(supabase, post.webVideoUrl);
  if (existant) {
    await reouvrirContenuPourReimport(
      supabase,
      existant.id,
      post,
      compteReferenceId,
      labelIds,
      langueSource,
    );
    return { id: existant.id, reused: true };
  }

  const slides = await slidesBrutesDepuisPost(supabase, post);

  // Plancher (SLIDES_MIN) : on garde une LIGNE, rejetée, plutôt que de ne rien
  // créer. L'admin voit alors pourquoi ce TikTok n'est pas entré, et
  // `trouverContenuParUrl` le reconnaît au prochain scrape au lieu de le
  // retenter indéfiniment.
  const tropCourt = deckTropCourt(slides);
  // 1078 : décidé AVANT l'insertion — inséré `pending`, il pourrait être pris par un worker
  // avant d'être mis en attente.
  const labels = await labelsDuContenu(supabase, compteReferenceId, labelIds);
  const aCocher = !tropCourt && (await finAppACocher(supabase, labels, compteReferenceId));

  const { data: contenu, error } = await supabase
    .from("contenus")
    .insert({
      titre: couperTexte(post.text, 160) || "Sans titre",
      structure_slides: slides,
      compte_reference_id: compteReferenceId,
      source_url: post.webVideoUrl,
      langue_source: langueSource,
      musique_url: post.musicUrl,
      musique_titre: texteBienFormeOuNull(post.musicTitle),
      vues_source: post.stats?.vues ?? null,
      statut: tropCourt ? "rejete" : "brouillon",
      import_statut: statutImportInitial(tropCourt, aCocher),
      import_etape: tropCourt ? "trop_court" : null,
      import_erreur: tropCourt ? motifDeckTropCourt(slides.length) : null,
      profondeur: 0,
    })
    .select("id")
    .single();
  if (error || !contenu) throw error ?? new Error("Création contenu échouée");

  await attacherLabels(supabase, contenu.id, null, [...labels]);
  // Les lignes `contenu_langues` sont créées APRÈS pertinence + gate ELO
  // (uniquement les langues au-dessus du seuil).
  return { id: contenu.id, reused: false };
}

/**
 * Placement du rang SOPHIA à l'import, SOUS la sonde 0270.
 *
 * « partage » (rang Sophia depuis la pertinence Sophia) et « hors_sophia »
 * (pas de rang Sophia) n'ont de sens que si chaque application a SON tier :
 * le code part au merge, 0270 se passe à la main. Tant qu'elle manque, le
 * placement est celui d'avant (« historique » : rang depuis la porte, le max).
 * Sonde illisible : LÈVE — le pas est rejoué, comme sur une lecture ratée du
 * placement, plutôt que de figer un rang (`tier_maj_at`) sur un pari. Un
 * contenu Sophia seul (« historique », tout le stock) ne sonde rien.
 */
export async function placementSophiaSousSonde0270(
  supabase: Supabase,
  contenuId: string,
): Promise<PlacementSophia> {
  const placement = await placementSophiaImport(supabase, contenuId);
  if (placement.mode === "historique") return placement;
  const etat = await sonderSchemaTiersApplication(supabase);
  if (etat === "pret") return placement;
  if (etat === "absent") return { mode: "historique" };
  throw new Error("sonde 0270 (tiers par application) illisible — rang Sophia non posé, pas d'import à rejouer");
}

/**
 * Premier placement en tierlist depuis la note /100 de la langue source.
 *
 * Sous le seuil → `null` (TikTok non importé). Sinon le contenu entre en C / B / A
 * avec le nombre de passages du rang, et la ligne `contenu_langues` de la langue
 * source est créée (deck de base pour les traductions ultérieures).
 *
 * Plus de gate par langue : toutes les langues sont postables, leur deck naît à
 * la demande à l'assignation (`assurerDeckPourLangue`).
 */
export async function assurerTierImport(
  supabase: Supabase,
  contenuId: string,
  langueSource: string,
  vuesSource: number | null,
  pertinence: number,
  /** Piste du compte source. Passée par l'appelant, qui l'a déjà lue pour le
   *  rapport : deux lectures donneraient deux notes si la vue bouge entre les
   *  deux, et c'est la MÊME note qui doit décider du tier et s'afficher. */
  pisteSource: number | null = null,
  /**
   * Placement du rang SOPHIA (0270, « plus de tiers mergés ») :
   * - `historique` (défaut, contenu Sophia seul) : l'UPDATE d'avant, à l'octet
   *   près — le rang vient de la porte (`pertinence`) ;
   * - `partage` : le rang Sophia vient du score SOPHIA (plus du max), D / 0
   *   sous le seuil ;
   * - `hors_sophia` : aucune écriture dans `contenus` (pas de rang Sophia).
   * La porte (rejet sous le seuil), la ligne langue source et la valeur
   * rendue (tier de la PORTE) ne changent dans aucun mode.
   */
  placement: PlacementSophia = { mode: "historique" },
  /**
   * Import forcé (« Forcer », ou vues au-delà de `vuesForceImport`) : la note
   * de la porte et le rang Sophia sont planchés au seuil, comme
   * `forcerImportElo`. Sans ça, un contenu forcé repassait la porte à l'étape
   * 4 et retombait en « sous le seuil » (vu le 25/10 sur six forçages).
   */
  forceSeuil = false,
): Promise<Tier | null> {
  const scoring = await lireScoring(supabase);
  const eloBrut = eloParLangue({
    pertinence,
    vues: vuesSource,
    langue: langueSource,
    langueSource,
    prior: scoring.prior,
    k: scoring.k,
    poidsVues: scoring.poidsVues,
    vuesPlafond: scoring.vuesPlafond,
    pisteSource,
    poidsSource: scoring.poidsSource,
  });
  const elo = forceSeuil ? Math.max(eloBrut, scoring.eloSeuil) : eloBrut;
  const tier = tierImport(elo, scoring.eloSeuil);
  if (!tier) return null;

  // Ligne langue source : deck OCR + base de traduction. `score` reste renseigné
  // pour l'historique, il ne pilote plus le placement.
  const { data: existante } = await supabase
    .from("contenu_langues")
    .select("id")
    .eq("contenu_id", contenuId)
    .eq("langue", langueSource)
    .maybeSingle();
  if (!existante) {
    const { error } = await supabase.from("contenu_langues").insert({
      contenu_id: contenuId,
      langue: langueSource,
      slides: [] as SlideLangue[],
      score: elo,
      nb_passages: 0,
      score_maj_at: new Date().toISOString(),
    });
    if (error) throw error;
  }

  // Ne pas réécraser le rang d'un contenu déjà requalifié (réimport / reprise).
  const { data: courant } = await supabase
    .from("contenus")
    .select("tier_maj_at")
    .eq("id", contenuId)
    .maybeSingle();
  if (!courant?.tier_maj_at && placement.mode === "historique") {
    const { error: errT } = await supabase
      .from("contenus")
      .update({
        tier,
        passages_prevus: passagesPourTier(tier),
        tier_cycle: 0,
        tier_maj_at: new Date().toISOString(),
        tier_rapport: {
          origine: forceSeuil ? "import_force" : "import",
          elo: Math.round(elo * 100) / 100,
          seuil: scoring.eloSeuil,
          tier,
          passages: passagesPourTier(tier),
        },
      })
      .eq("id", contenuId);
    if (errT) throw errT;
  } else if (!courant?.tier_maj_at && placement.mode === "partage") {
    // Contenu partagé : le rang Sophia vient du score SOPHIA, avec la même
    // formule et les mêmes paramètres (piste comprise). Quand Sophia est le
    // max, c'est le tier d'avant ; sous le seuil, D / 0 (la ligne Sophia est
    // alors de toute façon non éligible).
    const brut = tierSophiaPartage(placement.scoreSophia, {
      vues: vuesSource,
      langueSource,
      scoring,
      pisteSource,
    });
    // Forcé : même plancher que `forcerImportElo` sur le rang Sophia.
    const sophia = forceSeuil && brut.elo < scoring.eloSeuil
      ? { elo: scoring.eloSeuil, tier: tierImport(scoring.eloSeuil, scoring.eloSeuil) ?? "C" }
      : brut;
    const { error: errT } = await supabase
      .from("contenus")
      .update({
        tier: sophia.tier,
        passages_prevus: passagesPourTier(sophia.tier),
        tier_cycle: 0,
        tier_maj_at: new Date().toISOString(),
        tier_rapport: {
          origine: forceSeuil ? "import_force" : "import",
          elo: Math.round(sophia.elo * 100) / 100,
          seuil: scoring.eloSeuil,
          tier: sophia.tier,
          passages: passagesPourTier(sophia.tier),
          base: "pertinence_sophia",
          porte: Math.round(elo * 100) / 100,
          tier_porte: tier,
        },
      })
      .eq("id", contenuId);
    if (errT) throw errT;
  }
  // `hors_sophia` : aucun label ne sert Sophia, pas de rang Sophia à poser —
  // `contenus` reste D / 0, cycle 0, `tier_maj_at` nul. Le tier de chaque
  // autre application se déduit de SA note (`contenu_application_tier_etat`).

  return tier;
}

type ScoringImport = Awaited<ReturnType<typeof lireScoring>>;

/**
 * Rang Sophia d'un contenu PARTAGÉ (noté pour Sophia et une autre
 * application) : la note d'import calculée avec le score Sophia, mêmes
 * paramètres que la porte. Sous le seuil : D (0 passage). Pure.
 */
export function tierSophiaPartage(
  scoreSophia: number,
  ctx: {
    vues: number | null | undefined;
    langueSource: string;
    scoring: ScoringImport;
    pisteSource: number | null;
  },
): { elo: number; tier: Tier } {
  const elo = eloParLangue({
    pertinence: scoreSophia,
    vues: ctx.vues,
    langue: ctx.langueSource,
    langueSource: ctx.langueSource,
    prior: ctx.scoring.prior,
    k: ctx.scoring.k,
    poidsVues: ctx.scoring.poidsVues,
    vuesPlafond: ctx.scoring.vuesPlafond,
    pisteSource: ctx.pisteSource,
    poidsSource: ctx.scoring.poidsSource,
  });
  return { elo, tier: tierImport(elo, ctx.scoring.eloSeuil) ?? "D" };
}

/** Résumé du placement Sophia dans `import_elo_rapport` (hors chemin historique). */
export interface ResumePlacementSophia {
  mode: "partage" | "hors_sophia";
  /** Rang Sophia posé ; `null` = aucun (hors Sophia). */
  tier: Tier | null;
  /** Note Sophia ; `null` = aucune (hors Sophia). */
  elo: number | null;
}

/**
 * Ce que l'écran d'import doit dire du rang Sophia, SEULEMENT hors historique
 * (un contenu Sophia seul garde son rapport d'avant, sans clé de plus).
 *
 * `placement` n'est lu que tant que le rang n'est pas posé (`tier_maj_at`
 * nul) ; ensuite il vaut `null`, et un partage déjà écrit se relit dans
 * `tier_rapport.base` — l'étape 4 repasse à chaque pas et réécrit le rapport,
 * il ne doit pas perdre la ligne en route. Pure.
 */
export function resumePlacementSophia(
  placement: PlacementSophia | null,
  tierRapport: unknown,
  ctx: {
    vues: number | null | undefined;
    langueSource: string;
    scoring: ScoringImport;
    pisteSource: number | null;
  },
): ResumePlacementSophia | null {
  if (placement?.mode === "hors_sophia") return { mode: "hors_sophia", tier: null, elo: null };
  if (placement?.mode === "partage") {
    const sophia = tierSophiaPartage(placement.scoreSophia, ctx);
    return { mode: "partage", tier: sophia.tier, elo: Math.round(sophia.elo * 100) / 100 };
  }
  if (placement) return null;
  const r = tierRapport as { base?: unknown; tier?: unknown; elo?: unknown } | null | undefined;
  if (r && r.base === "pertinence_sophia" && estTier(r.tier)) {
    const elo = Number(r.elo);
    return { mode: "partage", tier: r.tier, elo: Number.isFinite(elo) ? elo : null };
  }
  return null;
}

/** Ligne ajoutée au texte du rapport d'import pour un placement hors historique. */
export function lignePlacementSophia(r: ResumePlacementSophia, seuil: number): string {
  if (r.mode === "hors_sophia") {
    return "→ rang Sophia : aucun — les labels de ce contenu ne servent pas Sophia (tier par application)";
  }
  const note = r.elo === null ? "?" : r.elo.toFixed(2);
  const tier = r.tier ?? "D";
  return tier === "D"
    ? `→ rang Sophia : D (0 passage) — note ${note} sur la pertinence SOPHIA, sous le seuil ${seuil}`
    : `→ rang Sophia : ${tier} (${passagesPourTier(tier)} passage(s)) — note ${note} sur la pertinence SOPHIA (plus le max des applications)`;
}

/** Normalise un code langue (fr, en, pt-BR, …) ou null si invalide. */
function normaliserLangue(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const code = canoniserLangue(raw.trim().slice(0, 8));
  if (!(LANGUES_CIBLES as readonly string[]).includes(code)) return null;
  return code;
}

/**
 * Import d'un lien TikTok isolé.
 * `langueExplicit` = langue d'origine choisie à l'import (prioritaire).
 * Sinon `comptes_reference.langue`. Plus de défaut silencieux « fr ».
 */
export async function importerLien(
  supabase: Supabase,
  postUrl: string,
  compteReferenceId: string | null,
  labelIds: string[] | null,
  langueExplicit: string | null = null,
): Promise<{ id: string; reused: boolean }> {
  const [post] = await scrapePost(postUrl);
  if (!post) throw new Error("Post introuvable ou non scrapable");
  if (post.imageUrls.length === 0) throw new Error("Pas un diaporama (aucune image)");

  let langue = normaliserLangue(langueExplicit);
  if (!langue && compteReferenceId) {
    const { data: ref } = await supabase
      .from("comptes_reference")
      .select("langue")
      .eq("id", compteReferenceId)
      .maybeSingle();
    langue = normaliserLangue(ref?.langue ?? null);
  }
  if (!langue) {
    throw new Error(
      "Langue d'origine du TikTok requise (précise-la à l'import)",
    );
  }
  return creerContenuDepuisPost(
    supabase,
    post,
    compteReferenceId,
    labelIds,
    langue,
  );
}

/**
 * Liste les URLs de diaporamas à importer pour un compte (sans scraper les
 * visuels). Le client lance ensuite 1 agent scrapePost par URL en parallèle.
 */
/**
 * Ids TikTok déjà en stock.
 *
 * Pagination KEYSET sur la clé primaire, et non plus `.range(from, from + 999)`.
 * Trois défauts dans l'ancienne forme, tous du même incident :
 *
 * 1. aucun `.order()`. PostgREST ne promet alors AUCUN ordre, donc aucune
 *    disjonction entre deux pages : sous MVCC une ligne réécrite pendant la
 *    lecture part en fin de tas et se retrouve sautée (ou lue deux fois).
 *    Un id TikTok sauté ici est un slideshow déjà importé qu'on ré-enfile —
 *    exactement ce que la fonction existe pour empêcher.
 * 2. la page valait 1000, c'est-à-dire `max-rows` PILE. Si le plafond serveur
 *    baissait, `lot.length < PAGE` serait vrai dès la première page et la
 *    boucle s'arrêterait en silence après 1000 lignes, en se croyant complète.
 *    `lireTout` dérive sa page de `PLAFOND_LIGNES` au lieu de la recopier :
 *    elle reste STRICTEMENT sous le plafond, donc le serveur n'a jamais rien à
 *    rogner et une page courte ne peut venir que d'une table épuisée.
 * 3. `offset` présent dans l'URL, donc le garde-fou de complétude tenait la
 *    lecture pour bornée et restait muet sur la troncature.
 *
 * L'ancre est `contenus.id` (uuid, clé primaire, jamais réécrite) : elle est
 * unique sur l'ENSEMBLE du résultat, pas seulement dans sa page.
 *
 * Stock GLOBAL, toutes applications : un post déjà importé (par n'importe
 * quelle source) n'est pas ré-enfilé, il sert déjà toutes les applications de
 * ses labels.
 */
async function idsTiktokConnus(
  supabase: Supabase,
  compteReferenceId: string,
): Promise<{ tous: Set<string>; deCetteSource: string[] }> {
  const lignes = await lireTout<
    { id: string; source_url: string | null; compte_reference_id: string | null }
  >(
    "Ids TikTok déjà en stock",
    (curseur, taille) => {
      let q = supabase
        .from("contenus")
        .select("id, source_url, compte_reference_id")
        .not("source_url", "is", null);
      if (curseur) q = q.gt("id", curseur.id);
      return q.order("id", { ascending: true }).limit(taille);
    },
    { ancre: (l) => l.id },
  );

  const tous = new Set<string>();
  const deCetteSource: string[] = [];
  for (const row of lignes) {
    const id = idDe(row.source_url ?? "");
    tous.add(id);
    if (row.compte_reference_id === compteReferenceId) deCetteSource.push(id);
  }
  return { tous, deCetteSource };
}

export interface ListingCompte {
  handle: string;
  /** URLs à enfiler, déjà ordonnées par vues décroissantes. */
  urls: string[];
  /** Slideshows découverts sur le profil. */
  total: number;
  /** Parmi eux, ceux déjà en stock. */
  connus: number;
  /** Découverts mais jamais importés — ce que « Mettre à jour » rattrape. */
  manquants: number;
  /** Sous-ensemble des manquants publié depuis le dernier import (indicatif). */
  nouveaux: number;
  source: "page" | "apify" | "mixte" | "aucune";
  /** Pourquoi la découverte a donné ça — remonté tel quel dans les logs UI. */
  diagnostic: string[];
  /** Manquants laissés pour la mise à jour suivante : publiés depuis moins de `ageMinJours`. */
  tropRecents?: number;
  /** Manquants laissés pour la suite par le plafond (essai de la source, tranche par mise à jour ; 0686). */
  reportes?: number;
  /** Le profil n'a pas pu être lu (0698) : la raison. Absent : lu, même vide. */
  illisible?: string;
}

/**
 * Découvre les slideshows d'un compte source.
 *
 * `nouveauxSeulement` (bouton « Mettre à jour ») enfile **tout ce qui manque**,
 * pas seulement ce qui est postérieur au dernier scrape : un premier import
 * tronqué (plafond de listing, handle invalide, Apify en carafe) laissait sinon
 * des dizaines de slideshows inatteignables à vie, l'update répondant « aucun
 * nouveau » alors que le stock était incomplet.
 */
export async function listerUrlsCompteReference(
  supabase: Supabase,
  compteReferenceId: string,
  opts: {
    nouveauxSeulement?: boolean;
    marquerScrape?: boolean;
    /**
     * Avec `nouveauxSeulement` : un slideshow publié depuis moins de ce nombre
     * de jours n'est pas enfilé (ses vues ne sont pas faites, le score d'import
     * le refuserait pour toujours) ; il reste manquant pour la fois suivante.
     */
    ageMinJours?: number;
    /**
     * Avec `nouveauxSeulement` (0686) : au plus ce nombre de slideshows par
     * mise à jour, les plus vus d'abord. L'essai de la source
     * (`comptes_reference.essai_max`) s'applique en plus, lu ici.
     */
    maxParMaj?: number | null;
    /** 15/11 : « recents » trie les slideshows par date de publication, les plus récents d'abord. */
    ordre?: "vues" | "recents";
    /** 15/11 : ignorer l'essai de la source pour ce passage (plafond `maxParMaj` posé à la main). */
    sansEssai?: boolean;
    /**
     * 1055 (P113) : avec `nouveauxSeulement`, ne prendre que les posts publiés depuis le dernier relevé (source
     * « épuisée » : sa dernière tranche n'a presque rien gardé, la suite de son catalogue n'est plus reprise).
     */
    nouveauxDepuisImport?: boolean;
  } = {},
): Promise<ListingCompte> {
  const { data: ref } = await supabase
    .from("comptes_reference")
    .select("id, handle_tiktok, dernier_scrape_at, essai_max")
    .eq("id", compteReferenceId)
    .single();
  if (!ref) throw new Error("Compte de référence introuvable");

  // Le champ contient parfois l'URL du profil collée telle quelle : sans
  // normalisation, la page publique était interrogée sur une URL absurde et
  // seule la première tranche Apify remontait.
  const handle = normaliserHandleTiktok(String(ref.handle_tiktok ?? ""));
  if (!handle) throw new Error(`Handle TikTok illisible : « ${ref.handle_tiktok} »`);

  const { tous: deja, deCetteSource } = await idsTiktokConnus(supabase, compteReferenceId);
  const maxIdConnu = maxIdTiktok(deCetteSource);

  const vues = new Map<string, number>();
  const createTimeParId = new Map<string, number>();
  const urlsSet = new Set<string>();
  const diagnostic: string[] = [];
  let viaPage = 0;
  let viaApify = 0;
  let apifyErreur: string | null = null;

  // 1) Page publique TikTok (gratuit, rapide) — IDs photo uniquement.
  try {
    const depuisPage = await listerDiaporamas(handle);
    for (const u of depuisPage) urlsSet.add(u);
    viaPage = depuisPage.length;
    diagnostic.push(`page TikTok: ${viaPage} slideshow(s)`);
  } catch (error) {
    diagnostic.push(`page TikTok indisponible: ${messageErreur(error)}`);
  }

  // 2) Apify profil sans télécharger les images — complète / ordonne par vues.
  //    Chaque slideshow sera re-scrapé individuellement ensuite (1 agent / post).
  try {
    const posts = await listerPostsProfil(handle, SCRAPE_TOUS);
    for (const p of posts) {
      if (!p.webVideoUrl) continue;
      const estPhoto =
        p.imageUrls.length > 0 ||
        /\/photo\//.test(p.webVideoUrl) ||
        urlsSet.has(p.webVideoUrl);
      if (!estPhoto) continue;
      urlsSet.add(p.webVideoUrl);
      viaApify += 1;
      const pid = idDe(p.webVideoUrl);
      vues.set(pid, p.stats?.vues ?? 0);
      const ct = normaliserCreateTime(p.createTime);
      if (ct) createTimeParId.set(pid, ct);
    }
    diagnostic.push(
      `Apify: ${viaApify} slideshow(s) sur ${posts.length} post(s) (plafond ${SCRAPE_TOUS})`,
    );
    if (posts.length >= SCRAPE_TOUS) {
      diagnostic.push(
        `plafond de listing atteint — relance pour aller plus loin ou monte IMPORT_LISTING_MAX`,
      );
    }
  } catch (error) {
    apifyErreur = messageErreur(error);
    diagnostic.push(`Apify indisponible: ${apifyErreur}`);
  }

  const source: ListingCompte["source"] =
    viaPage > 0 && viaApify > 0 ? "mixte" : viaApify > 0 ? "apify" : viaPage > 0 ? "page" : "aucune";

  // Tous les slideshows (inédits + déjà connus) : les connus seront réouverts
  // sur le même contenu (re-pipeline, historique Passages conservé) — sauf
  // `nouveauxSeulement`, qui ne reprend que ce qui manque.
  const toutes = [...urlsSet].sort(
    opts.ordre === "recents"
      ? (a, b) => (createTimeParId.get(idDe(b)) ?? 0) - (createTimeParId.get(idDe(a)) ?? 0)
      : (a, b) => (vues.get(idDe(b)) ?? 0) - (vues.get(idDe(a)) ?? 0),
  );
  const manquantes = urlsManquantes(toutes, deja);
  const dernierImportAt = ref.dernier_scrape_at
    ? new Date(String(ref.dernier_scrape_at))
    : null;
  const nouveaux = manquantes.filter((u) =>
    estNouveauDepuisImport({
      url: u,
      createTime: createTimeParId.get(idDe(u)) ?? null,
      connusIds: deja,
      dernierImportAt,
      maxIdConnu,
    }),
  ).length;
  const { murs, tropRecents } = opts.nouveauxSeulement && (opts.ageMinJours ?? 0) > 0
    ? separerTropRecents(manquantes, createTimeParId, Math.floor(Date.now() / 1000), opts.ageMinJours ?? 0)
    : { murs: manquantes, tropRecents: [] as string[] };
  if (tropRecents.length > 0) {
    diagnostic.push(
      `trop récents (moins de ${opts.ageMinJours} j) : ${tropRecents.length}, repris à la mise à jour suivante`,
    );
  }
  // 0686 : l'essai de la source et la tranche par mise à jour. `murs` est trié
  // par vues, on garde donc les meilleurs ; le reste attend la fois suivante.
  // 1055 (P113) : source épuisée, seulement ses posts publiés depuis son dernier relevé.
  const candidats = opts.nouveauxSeulement && opts.nouveauxDepuisImport
    ? garderNouveaux(murs, createTimeParId, dernierImportAt)
    : murs;
  if (candidats.length < murs.length) {
    diagnostic.push(
      `source épuisée : seulement les posts publiés depuis le dernier relevé, ${murs.length - candidats.length} ancien(s) du catalogue laissé(s)`,
    );
  }
  const essaiMax = opts.sansEssai ? null : (ref as { essai_max?: number | null }).essai_max ?? null;
  const plafond = opts.nouveauxSeulement
    ? plafondEnfilage({ essaiMax, dejaDeLaSource: deCetteSource.length, maxParMaj: opts.maxParMaj ?? null })
    : null;
  const retenus = plafond === null ? candidats : candidats.slice(0, plafond);
  const reportes = candidats.length - retenus.length;
  if (reportes > 0) {
    diagnostic.push(
      essaiMax !== null
        ? `essai de la source (${essaiMax} posts, ${deCetteSource.length} déjà en stock) : ${reportes} laissé(s) pour après l'essai`
        : `plafond de ${plafond} par mise à jour : ${reportes} laissé(s) pour la mise à jour suivante`,
    );
  }
  const urls = opts.nouveauxSeulement ? retenus : toutes;

  // Ne dater le scrape que s'il a réellement vu le profil : sinon un listing
  // en échec marquait le compte « à jour » et gelait les updates suivants.
  if (opts.marquerScrape && toutes.length > 0) {
    await supabase
      .from("comptes_reference")
      .update({ dernier_scrape_at: new Date().toISOString() })
      .eq("id", compteReferenceId);
  }

  return {
    handle,
    urls,
    total: toutes.length,
    connus: toutes.length - manquantes.length,
    manquants: manquantes.length,
    nouveaux,
    source,
    diagnostic,
    tropRecents: tropRecents.length,
    reportes,
    illisible: profilIllisible({ vus: toutes.length, apifyErreur }) ?? undefined,
  };
}

/**
 * Legacy : scrape profil + crée tous les contenus en série.
 * Préférer listerUrls + 1 agent scrapePost / slideshow côté client.
 */
export async function importerCompteReference(
  supabase: Supabase,
  compteReferenceId: string,
): Promise<{ crees: number; ids: string[]; scrapes: number }> {
  const listed = await listerUrlsCompteReference(supabase, compteReferenceId, {
    marquerScrape: true,
  });
  const ids: string[] = [];
  let crees = 0;
  for (const url of listed.urls) {
    try {
      const r = await importerLien(supabase, url, compteReferenceId, null);
      if (!r.reused) {
        crees += 1;
        ids.push(r.id);
      } else {
        ids.push(r.id);
      }
    } catch {
      // un post isolé en échec n'arrête pas le lot
    }
  }
  return { crees, ids, scrapes: listed.total };
}

async function marquer(
  supabase: Supabase,
  contenuId: string,
  patch: Record<string, unknown>,
): Promise<void> {
  const { error } = await supabase.from("contenus").update(patch).eq("id", contenuId);
  if (error) throw error;
}

export interface NettoyageSlideRapport {
  position: number;
  ok: boolean;
  moteur?: string;
  motif?: string;
  lignes: string[];
}

export interface NettoyageRapport {
  slides: NettoyageSlideRapport[];
  /** Texte multiligne pour les logs d'import. */
  texte: string;
}

export interface CaptionSlideRapport {
  position: number;
  ok: boolean;
  modele?: string;
  caption?: string | null;
  hook?: boolean;
  lignes: string[];
}

export interface CaptionRapport {
  slides: CaptionSlideRapport[];
  texte: string;
}

export interface AvancerImportResultat {
  etape: string;
  /**
   * Le passage a-t-il fait avancer le pipeline ? Un passage stérile incrémente
   * `import_tentatives`, qui sert de priorité inverse dans `claimContenu` :
   * un diaporama récalcitrant laisse ainsi passer les autres imports.
   */
  progres: boolean;
  /** Présent sur les étapes elo / elo_insuffisant. */
  elo?: EloRapport;
  /** Présent sur l'étape nettoyage. */
  nettoyage?: NettoyageRapport;
  /** Présent sur l'étape caption. */
  captions?: CaptionRapport;
  /** Passages stériles de suite après ce passage (0 s'il a avancé) : `import_tentatives`. */
  echecsDeSuite?: number;
}

/**
 * Échecs de suite au-delà desquels les workers ne reprennent plus un contenu.
 * `import_tentatives` compte les passages stériles DE SUITE (remis à 0 dès
 * qu'un pas avance). Sans plafond, un diaporama qu'une étape ne peut pas
 * traiter était repris sans fin dès que la file se vidait : le 13/11, un post
 * de @_plony_ dont Gemini refusait l'image a été retenté 670 fois en 1 h 30,
 * en occupant un des deux workers. Le contenu reste `failed` avec son erreur ;
 * un pas ciblé (`contenuId`, relance à la main) le reprend toujours.
 */
export const MAX_ECHECS_CONTENU = 8;

/**
 * Bail posé sur un contenu après un passage : aucun s'il a avancé ; sinon une
 * attente qui double à chaque échec de suite (1, 2, 4… minutes, 60 au plus),
 * pour qu'une panne passagère (Gemini, fal) ne brûle pas les essais en
 * quelques minutes. Les 8 échecs de suite couvrent ainsi environ 2 h.
 */
export function bailApresPassage(
  echecsDeSuite: number,
  progres: boolean,
  maintenant = Date.now(),
): string | null {
  if (progres || !(echecsDeSuite > 0)) return null;
  const minutes = Math.min(2 ** (echecsDeSuite - 1), 60);
  return new Date(maintenant + minutes * 60_000).toISOString();
}

/** Ligne `contenus` telle que renvoyée par le claim (colonnes non typées). */
// deno-lint-ignore no-explicit-any
type ContenuRow = any;

/**
 * Avance le pipeline d'UN pas et tient à jour le compteur d'échecs stériles.
 */
export async function avancerImport(
  supabase: Supabase,
  contenu: ContenuRow,
): Promise<AvancerImportResultat> {
  const r = await executerPasImport(supabase, contenu);
  const tentatives = Number(contenu.import_tentatives ?? 0);
  const echecsDeSuite = r.progres ? 0 : tentatives + 1;
  try {
    await marquer(supabase, contenu.id, {
      import_tentatives: echecsDeSuite,
    });
  } catch {
    // Bookkeeping de priorité : ne doit jamais faire échouer le passage.
  }
  return { ...r, echecsDeSuite };
}

/**
 * Règle stickers : `reglages.stickers.rejet_import` allumée = l'OCR d'import lit les
 * stickers pub (page Tests → « Stickers à l'import »). Ligne absente ou lecture ratée →
 * éteinte, l'import reste celui d'avant (aucun sticker lu). Le nom de la clé est resté
 * celui du 21/10 : depuis le 11/12, un sticker pub ne rejette plus, il remplace.
 */
async function reglesStickers(supabase: Supabase): Promise<{ actif: boolean }> {
  const { data } = await supabase
    .from("reglages")
    .select("valeur")
    .eq("cle", "stickers")
    .maybeSingle();
  const v = (data?.valeur ?? null) as { rejet_import?: unknown } | null;
  return { actif: v?.rejet_import === true };
}

/**
 * Le cas d'une slide à sticker pub (`decisionStickerImport`) : sur la couverture, ou une deuxième
 * slide promo, le TikTok est rejeté. Une slide promo de plus que la dernière slide retirée au cochage
 * (« remplacer » : elle faisait la pub) en est une deuxième. « Remplacer la slide pub » (1084) garde
 * le passe-droit de son compte : chaque slide qui montre l'appli concurrente y perd son image.
 */
export function casStickerImport(
  contenu: { fin_app_choix?: string | null },
  slide: { position: number },
  slides: ReadonlyArray<{ position: number; sticker_pub?: boolean; logo_repete?: boolean }>,
): { couverture: boolean; dejaUne: boolean; slidePubBanque: boolean } {
  const premiere = Math.min(...slides.map((s) => s.position));
  const slidePub = contenu.fin_app_choix === "remplacer_pub";
  const derniereRetiree = contenu.fin_app_choix === "remplacer";
  return {
    couverture: slide.position === premiere,
    dejaUne: !slidePub &&
      (derniereRetiree ||
        slides.some((s) => (s.sticker_pub || s.logo_repete) && s.position !== slide.position)),
    slidePubBanque: slidePub,
  };
}

/**
 * La slide d'avant à laquelle comparer un sticker collé qui ferait une deuxième slide promo (17/12) : la première
 * slide déjà marquée logo répété, sinon la slide promo à sticker collé. Aucune (la promo est un écran d'appli, ou
 * la dernière slide a été retirée au cochage) : `undefined`, la règle d'avant s'applique.
 */
export function slideLogoAComparer<T extends { position: number; sticker_pub?: boolean; logo_repete?: boolean; forme_pub?: string }>(
  slide: { position: number },
  slides: readonly T[],
): T | undefined {
  const autres = slides
    .filter((s) => s.position !== slide.position)
    .sort((a, b) => a.position - b.position);
  return autres.find((s) => s.logo_repete) ??
    autres.find((s) => s.sticker_pub && (s.forme_pub ?? "sticker") === "sticker");
}

/**
 * Une vraie slide promo est déjà prise dans le post (17/12) : une slide `sticker_pub` autre que celle-ci, ou la
 * dernière slide retirée au cochage (« remplacer » : elle faisait la pub). Les logos répétés n'en sont pas.
 */
export function promoDejaPrise(
  contenu: { fin_app_choix?: string | null },
  slide: { position: number },
  slides: ReadonlyArray<{ position: number; sticker_pub?: boolean }>,
): boolean {
  return contenu.fin_app_choix === "remplacer" || slides.some((s) => s.sticker_pub && s.position !== slide.position);
}

/**
 * Le même logo vu sur une deuxième slide (17/12) : les deux slides passent en logo répété, et les lignes qui
 * renvoyaient au logo sortent de leur texte. La slide d'avant cesse d'être la slide promo : le placement ne réécrit
 * pas une carte du post.
 */
export function marquerLogoRepete(
  slides: SlideBrut[],
  slide: SlideBrut,
  reference: number,
  texte: string,
  lignesPub: readonly string[],
): void {
  slide.texte_original = sansLignesPub(texte, lignesPub);
  slide.logo_repete = true;
  slide.forme_pub = "sticker";
  delete slide.sticker_pub;
  const ref = slides.find((s) => s.position === reference);
  if (!ref) return;
  ref.logo_repete = true;
  ref.forme_pub = "sticker";
  delete ref.sticker_pub;
  if (typeof ref.texte_original === "string") ref.texte_original = sansLignesPub(ref.texte_original, lignesPub);
}

/**
 * OCR d'une slide à l'import. Un sticker de contenu (livre, vidéo, article) est
 * importé avec son texte. Une slide qui n'est que de la pub (`slide pub`) revient
 * `retirer` : elle sort du post. Une slide promo gardée (sticker PUB collé, ou écran
 * d'appli, règle allumée) revient avec son texte, `stickerPub` et la forme de sa pub :
 * son sticker sera effacé (ou son image remplacée) au nettoyage, et le placement y
 * mettra l'appli. Sur la couverture, ou deuxième slide promo gardée : `refus`, le
 * TikTok est rejeté (`decisionStickerImport`). Les contenus d'un pod (`contenus.pod`)
 * ont un passe-droit : jamais rejetés pour sticker, même s'ils repassent par ici
 * (reprise d'un deck sans texte).
 */
async function lireSlideImport(
  supabase: Supabase,
  contenu: { pod?: string | null; compte_reference_id?: string | null; fin_app_choix?: string | null },
  slide: SlideBrut,
  slides: SlideBrut[],
): Promise<
  | { texte: string; stickerPub: boolean; forme?: "slide" | "sticker" | "ecran" }
  | { texte: string; logoRepete: { reference: number; lignesPub: string[] } }
  | { refus: string }
  | { retirer: true }
> {
  const regles = contenu.pod ? null : await reglesStickers(supabase);
  if (!regles?.actif) return { texte: await ocrFrame(slide.raw_url), stickerPub: false };
  const lecture = await ocrSlideImport(slide.raw_url);
  const cas = casStickerImport(contenu, slide, slides);
  const decision = decisionStickerImport({ sticker: lecture.sticker, forme: lecture.forme, ...cas });
  if (decision === "rejeter") {
    // 17/12 : le même petit logo, au même endroit, qu'une slide d'avant n'est pas une deuxième slide promo ; et
    // quand les seules pubs d'avant sont des logos répétés, celle-ci devient la slide promo (`issueStickerEnTrop`).
    const forme = lecture.forme ?? "sticker";
    const reference = !cas.couverture && forme === "sticker" ? slideLogoAComparer(slide, slides) : undefined;
    const comparaison = reference
      ? await comparerLogosPub(reference.reference_url ?? reference.raw_url, slide.raw_url)
      : null;
    const issue = issueStickerEnTrop({
      couverture: cas.couverture,
      reference: reference ? (reference.logo_repete ? "logo_repete" : "promo") : null,
      logoRepete: comparaison ? estLogoRepete(comparaison) : null,
      promoPrise: promoDejaPrise(contenu, slide, slides),
    });
    if (issue === "logo_repete" && reference && comparaison) {
      return {
        texte: await ocrFrame(slide.raw_url),
        logoRepete: { reference: reference.position, lignesPub: comparaison.lignesPub },
      };
    }
    if (issue === "promo") return { texte: await ocrFrame(slide.raw_url), stickerPub: true, forme };
    return { refus: motifRejetSticker(slide.position, cas.couverture ? "couverture" : "deux") };
  }
  if (decision === "retirer") return { retirer: true };
  if (decision === "garder") return { texte: lecture.texte, stickerPub: false };
  // L'OCR d'import ne rend pas le texte d'une slide pub : on le relit.
  return { texte: await ocrFrame(slide.raw_url), stickerPub: true, forme: lecture.forme ?? "sticker" };
}

/**
 * Sticker PUB qu'on ne peut pas remplacer (sur la couverture, deuxième slide promo, aucune
 * photo du label) : le TikTok n'est pas importé.
 */
async function rejeterSticker(
  supabase: Supabase,
  contenuId: string,
  motif: string,
): Promise<AvancerImportResultat> {
  await marquer(supabase, contenuId, {
    statut: "rejete",
    import_statut: "done",
    import_etape: "sticker",
    import_erreur: motif,
  });
  return { etape: "sticker", progres: true };
}

/**
 * Label où l'image est le sujet (`reglages.nettoyage`, voir images_obligatoires.ts) : une slide restée sale après
 * tous ses essais n'est ni remplacée ni gardée brute. Le slideshow est écarté.
 */
async function rejeterNettoyageRate(
  supabase: Supabase,
  contenuId: string,
  position: number,
  tentatives: number,
): Promise<AvancerImportResultat> {
  await marquer(supabase, contenuId, {
    statut: "rejete",
    import_statut: "done",
    import_etape: "nettoyage_rate",
    import_erreur: `Slide ${position} impossible à nettoyer après ${tentatives} essais ; image d'origine obligatoire dans ce label, pas de remplacement — TikTok non importé`,
    import_tentatives: 0,
  });
  return { etape: "nettoyage_rate", progres: true };
}

/**
 * Un pas du pipeline. Ordre :
 * OCR hook → pertinence → OCR reste → ELO par langue (gate) → nettoyage (1×)
 * → caption visuelle (Florence → Moondream) → valide (texte OCR source uniquement).
 *
 * Sophia + traduction hors-source = à l'assignation minuit
 * (`assurerDeckPourLangue`), pas à l'import.
 */
async function executerPasImport(
  supabase: Supabase,
  contenu: ContenuRow,
): Promise<AvancerImportResultat> {
  const slides: SlideBrut[] = [...(contenu.structure_slides ?? [])];
  const langueSource: string = contenu.langue_source ?? "fr";

  try {
    if (slides.length === 0) throw new Error("Contenu sans visuel");

    await marquer(supabase, contenu.id, {
      import_statut: "running",
      import_erreur: null,
    });

    // Reprise : réhydrate l'OCR depuis la langue source si besoin.
    if (slides.some((s) => s.texte_original == null)) {
      const { data: srcLang } = await supabase
        .from("contenu_langues")
        .select("slides")
        .eq("contenu_id", contenu.id)
        .eq("langue", langueSource)
        .maybeSingle();
      const srcSlides = (srcLang?.slides ?? []) as SlideLangue[];
      if (srcSlides.length > 0) {
        const parPos = new Map(srcSlides.map((s) => [s.position, s.texte_overlay]));
        for (const s of slides) {
          if (s.texte_original == null && parPos.has(s.position)) {
            s.texte_original = parPos.get(s.position) ?? "";
          }
        }
      }
    }

    // 1 — OCR du hook
    if (slides[0] && (slides[0].texte_original === null || slides[0].texte_original === undefined)) {
      const lecture = await lireSlideImport(supabase, contenu, slides[0], slides);
      if ("refus" in lecture) return await rejeterSticker(supabase, contenu.id, lecture.refus);
      // La couverture n'est jamais retirée : une pub y est un refus (`decisionStickerImport`).
      if ("retirer" in lecture) throw new Error("couverture à retirer : cas impossible");
      slides[0].texte_original = lecture.texte;
      await marquer(supabase, contenu.id, {
        structure_slides: slides,
        import_etape: "ocr",
      });
      return { etape: "ocr", progres: true };
    }

    // 2 — Pertinence (métrique ELO ; pas de rejet dur ici)
    if (contenu.pertinence_score === null || contenu.pertinence_score === undefined) {
      // Multi-app : une application notée par passage (Sophia d'abord), le
      // score de la porte n'est écrit qu'au dernier — le max. Un contenu
      // Sophia seul fait toujours UN passage, UN appel Gemini, mêmes valeurs.
      if (await schemaMultiAppPret(supabase)) {
        const pas = await noterPertinenceImport(
          supabase,
          contenu,
          slides[0]?.texte_original ?? "",
        );
        if (!pas.fini) {
          await marquer(supabase, contenu.id, { import_etape: "pertinence" });
          return { etape: "pertinence", progres: true };
        }
        await marquer(supabase, contenu.id, {
          pertinence_score: pas.score,
          pertinence_raison: pas.raison,
          statut: "brouillon",
          import_etape: "pertinence",
        });
        return { etape: "pertinence", progres: true };
      }

      // Sans 0256 : chemin historique (prompt Sophia).
      const { score, reason } = await scoreRelevance({
        caption: contenu.titre ?? "",
        hookText: slides[0]?.texte_original ?? "",
        instructions: await chargerPrompt(supabase, "pertinence"),
      });
      await marquer(supabase, contenu.id, {
        pertinence_score: score,
        pertinence_raison: reason,
        statut: "brouillon",
        import_etape: "pertinence",
      });
      return { etape: "pertinence", progres: true };
    }

    if (contenu.statut === "rejete") {
      await marquer(supabase, contenu.id, { import_statut: "done", import_etape: "rejete" });
      return { etape: "rejete", progres: true };
    }

    // 3 — OCR du reste
    const aOcr = slides.filter((s) => s.texte_original === null || s.texte_original === undefined);
    if (aOcr.length > 0) {
      // 11/12 : une slide qui n'est que de la pub (ajoutée au post) en sort ; les autres sont renumérotées.
      const retirees = new Set<number>();
      for (const slide of aOcr.slice(0, SLIDES_PAR_PASSAGE)) {
        const lecture = await lireSlideImport(
          supabase,
          contenu,
          slide,
          slides.filter((s) => !retirees.has(s.position)),
        );
        if ("refus" in lecture) return await rejeterSticker(supabase, contenu.id, lecture.refus);
        if ("retirer" in lecture) {
          retirees.add(slide.position);
          continue;
        }
        if ("logoRepete" in lecture) {
          marquerLogoRepete(slides, slide, lecture.logoRepete.reference, lecture.texte, lecture.logoRepete.lignesPub);
          continue;
        }
        slide.texte_original = lecture.texte;
        if (lecture.stickerPub) {
          slide.sticker_pub = true;
          slide.forme_pub = lecture.forme;
        }
      }
      if (retirees.size > 0) {
        const restantes = sansSlidesRetirees(slides, retirees);
        const notees = [
          ...((contenu.slides_retirees ?? []) as SlideRetiree[]),
          ...slides.filter((s) => retirees.has(s.position)).map((s) => ({
            position: s.position,
            raw_url: s.raw_url,
            motif: "slide de pub ajoutée au post",
          })),
        ];
        if (deckTropCourt(restantes)) {
          await marquer(supabase, contenu.id, {
            statut: "rejete",
            import_statut: "done",
            import_etape: "trop_court",
            import_erreur: `${motifDeckTropCourt(restantes.length)} (slides de pub retirées : ${
              [...retirees].sort((a, b) => a - b).join(", ")
            })`,
            slides_retirees: notees,
          });
          return { etape: "trop_court", progres: true };
        }
        await marquer(supabase, contenu.id, {
          structure_slides: restantes,
          slides_retirees: notees,
          import_etape: "ocr",
        });
        return { etape: "ocr", progres: true };
      }
      await marquer(supabase, contenu.id, {
        structure_slides: slides,
        import_etape: "ocr",
      });
      return { etape: "ocr", progres: true };
    }

    // 4 — Note /100 de la langue source → premier placement en tierlist
    {
      const scoring = await lireScoring(supabase);
      const pisteSource = await lirePisteSource(supabase, contenu.compte_reference_id);
      const elo: EloRapport & {
        pertinences?: PertinencesRapport;
        placement_sophia?: ResumePlacementSophia;
      } = rapportEloComplet({
        pertinence: Number(contenu.pertinence_score ?? 0),
        vues: contenu.vues_source ?? null,
        langueSource,
        prior: scoring.prior,
        k: scoring.k,
        poidsVues: scoring.poidsVues,
        vuesPlafond: scoring.vuesPlafond,
        pisteSource,
        poidsSource: scoring.poidsSource,
        seuil: scoring.eloSeuil,
      });
      // Forcé (à la main, ou vues TikTok au-delà de `vuesForceImport`) : la
      // note est planchée au seuil ici, comme dans `forcerImportElo`, pour que
      // la porte, le placement et le rapport disent la même chose.
      const motifForce = motifForceImport(contenu, scoring.vuesForceImport);
      if (motifForce && elo.elo < scoring.eloSeuil) {
        Object.assign(
          elo,
          plancherRapportElo(
            elo,
            scoring.eloSeuil,
            motifForce === "vues"
              ? `FORCÉ : ${contenu.vues_source} vues sur TikTok (≥ ${scoring.vuesForceImport}) → note plancher = seuil (${scoring.eloSeuil})`
              : `FORCÉ manuellement → note plancher = seuil (${scoring.eloSeuil})`,
          ),
        );
      }
      // Multi-app : même note, calculée avec le score de CHAQUE application,
      // décide de son éligibilité (pool de l'application). La porte et le
      // tier ci-dessous restent sur `pertinence_score` (le max), inchangés.
      // Une panne ici ne bloque pas l'import : les lignes sans note sont
      // reprises au pas suivant (l'étape 4 repasse à chaque pas), et d'ici là
      // l'éligibilité provisoire va dans le sens sûr (Sophia oui, autres non).
      const multiPret = await schemaMultiAppPret(supabase);
      if (multiPret) {
        const pertinences = await majNotesPertinences(supabase, contenu.id, {
          noteDe: (score) =>
            eloParLangue({
              pertinence: score,
              vues: contenu.vues_source ?? null,
              langue: langueSource,
              langueSource,
              prior: scoring.prior,
              k: scoring.k,
              poidsVues: scoring.poidsVues,
              vuesPlafond: scoring.vuesPlafond,
              pisteSource,
              poidsSource: scoring.poidsSource,
            }),
          seuil: scoring.eloSeuil,
          force: motifForce !== null,
        }).catch((e) => {
          console.warn(`[import pertinences] contenu=${contenu.id} ${messageErreur(e)}`);
          return null;
        });
        if (pertinences && Object.keys(pertinences).length > 0) {
          elo.pertinences = pertinences;
        }
      }
      // Tiers par application (0270) : le rang SOPHIA d'un contenu partagé
      // vient de SA pertinence, plus du max ; un contenu hors Sophia n'en a
      // pas — seulement une fois 0270 appliquée (sinon : « historique »).
      // Lu seulement tant que le rang n'est pas posé (une écriture va
      // suivre) ; une lecture ou une sonde ratée LÈVE : le pas est rejoué
      // plutôt que de figer un rang Sophia sur une lecture ratée. Contenu
      // Sophia seul : « historique », rapport et UPDATE d'avant. Contenu rejeté
      // par la porte (`elo.tier` nul) : aucun rang à poser, rien à lire.
      const placement = multiPret && !contenu.tier_maj_at && elo.tier
        ? await placementSophiaSousSonde0270(supabase, contenu.id)
        : null;
      const resumeSophia = resumePlacementSophia(placement, contenu.tier_rapport, {
        vues: contenu.vues_source ?? null,
        langueSource,
        scoring,
        pisteSource,
      });
      // Même plancher que `assurerTierImport` forcé, pour que le rapport dise
      // vrai — seulement quand ce pas pose le rang (`placement` lu) : relu
      // d'un `tier_rapport` existant, le rang n'est pas réécrit et le
      // rapport doit rester celui qui est en base. Même test, sur la note non
      // arrondie, que dans `assurerTierImport`.
      if (resumeSophia && motifForce && placement?.mode === "partage") {
        const brut = tierSophiaPartage(placement.scoreSophia, {
          vues: contenu.vues_source ?? null,
          langueSource,
          scoring,
          pisteSource,
        });
        if (brut.elo < scoring.eloSeuil) {
          resumeSophia.elo = scoring.eloSeuil;
          resumeSophia.tier = tierImport(scoring.eloSeuil, scoring.eloSeuil) ?? "C";
        }
      }
      if (resumeSophia && elo.tier) {
        elo.placement_sophia = resumeSophia;
        elo.texte = `${elo.texte}\n${lignePlacementSophia(resumeSophia, scoring.eloSeuil)}`;
      }
      // Toujours persister le détail (historique + logs UI). Un forçage par
      // les vues est mémorisé comme un forçage manuel : les étapes suivantes
      // (deck, pertinences, à blanc) lisent `import_elo_force_seuil`.
      await marquer(supabase, contenu.id, {
        import_elo_rapport: elo,
        ...(motifForce === "vues" && !contenu.import_elo_force_seuil ? { import_elo_force_seuil: true } : {}),
      });

      // Contenu hors Sophia dont AUCUNE application ne veut (pertinence sous
      // le seuil de ses labels partout, 50 au moins) : la porte (le max) le laisserait
      // passer, mais aucun pool ne pourrait le servir. Rejeté ici, avant les
      // appels modèle des étapes suivantes. Un contenu servi par Sophia n'est
      // jamais concerné (son mode n'est pas « hors_sophia »).
      const notesApps = Object.entries(elo.pertinences ?? {});
      if (
        placement?.mode === "hors_sophia" && elo.tier && notesApps.length > 0 &&
        notesApps.every(([, p]) => !p.eligible)
      ) {
        const detail = notesApps.map(([slug, p]) => `${slug} ${p.score}`).join(", ");
        await marquer(supabase, contenu.id, {
          statut: "rejete",
          import_statut: "done",
          import_etape: "elo_insuffisant",
          import_erreur:
            `Pertinence sous le seuil de ses labels pour toutes ses applications (${detail}) — TikTok non importé`,
          import_elo_rapport: elo,
        });
        return { etape: "elo_insuffisant", elo, progres: true };
      }

      const tier = await assurerTierImport(
        supabase,
        contenu.id,
        langueSource,
        contenu.vues_source ?? null,
        Number(contenu.pertinence_score ?? 0),
        pisteSource,
        placement ?? { mode: "historique" },
        motifForce !== null,
      );
      if (!tier) {
        await marquer(supabase, contenu.id, {
          statut: "rejete",
          import_statut: "done",
          import_etape: "elo_insuffisant",
          import_erreur:
            `Note ${elo.elo.toFixed(1)} sous le seuil ${elo.seuil} — TikTok non importé`,
          import_elo_rapport: elo,
        });
        return { etape: "elo_insuffisant", elo, progres: true };
      }

      // Sync OCR → deck langue source (toujours, base pour traductions ultérieures).
      {
        const { data: cl } = await supabase
          .from("contenu_langues")
          .select("id, slides")
          .eq("contenu_id", contenu.id)
          .eq("langue", langueSource)
          .maybeSingle();
        const vides = !cl?.slides || (Array.isArray(cl.slides) && cl.slides.length === 0);
        if (vides && cl) {
          const slidesSource: SlideLangue[] = slides.map((s) => ({
            position: s.position,
            texte_overlay: s.texte_original ?? "",
            position_sophia: false,
          }));
          await supabase
            .from("contenu_langues")
            .update({ slides: slidesSource })
            .eq("id", cl.id);
        }
      }

      if (contenu.import_etape !== "elo" && contenu.import_etape !== "nettoyage" &&
          contenu.import_etape !== "caption" &&
          contenu.import_etape !== "traduction" && contenu.import_etape !== "sophia" &&
          contenu.import_etape !== "done") {
        await marquer(supabase, contenu.id, { import_etape: "elo" });
        return { etape: "elo", elo, progres: true };
      }
    }

    // 5 — Nettoyage image UNE fois (language-agnostique)
    if (slides.some((s) => !s.media_id)) {
      const rapports: NettoyageSlideRapport[] = [];
      let progres = false;
      let reperageCePassage = false;
      let effacementCePassage = false;
      // Label où l'image est le sujet : jamais d'image d'un autre post, jamais de slide brute.
      const imagesOrigine = await chargerImagesObligatoires(supabase, contenu);

      // 5° — 1084 : la slide de fin de l'application (« remplacer la slide pub », et depuis le 11/12 « remplacer »
      // et « ajouter »). Avant tout nettoyage : la slide pub (texte, slide promo, sinon vision) est notée pour le
      // deck, et l'image de chaque slide qui montre une appli est remplacée par une photo du label. Un post
      // « ajouter » dont une slide fait la pub d'une autre appli passe en « remplacer la slide pub » : la slide
      // de la banque prend sa place.
      if (CHOIX_REPERAGE.has(contenu.fin_app_choix ?? "") && !reperageFait(contenu.fin_app_vision)) {
        const reperage = await reperagerSlidePub(supabase, contenu, slides, { imagesOrigine, effacer: true }, {
          vision: DEPS_VISION_PUB,
          poserMedia: (position, mediaId) => patchSlideMediaId(supabase, contenu.id, position, mediaId),
        });
        contenu.fin_app_vision = reperage;
        if (!reperage.fait) {
          await marquer(supabase, contenu.id, { import_etape: "nettoyage" });
          return { etape: "nettoyage", progres: true };
        }
        if (reperage.converti) contenu.fin_app_choix = "remplacer_pub";
        const lignes = [
          `slide pub : ${reperage.pub ?? "aucune"}${reperage.source ? ` (${reperage.source})` : ""} · ${reperage.raison}`,
          ...(reperage.converti
            ? [`« ${reperage.converti} » → « remplacer la slide pub » : la slide de la banque prend la place de la slide ${reperage.pub}`]
            : []),
          ...(reperage.remplacees ?? []).map((r) =>
            `slide #${r.position} → ${r.media_id ? `photo ${r.type} ${r.media_id}` : "aucune photo du label"}`
          ),
          ...(reperage.a_effacer ?? []).map((p) => `slide #${p} → son appli sera effacée`),
        ];
        rapports.push({ position: reperage.pub ?? 0, ok: true, motif: "repérage de la slide pub", lignes });
        progres = true;
        reperageCePassage = true;
      }

      // 5· — Slide promo (sticker pub, toutes les sources depuis le 11/12), et en banque les slides où la vision a vu
      // une appli. 11/12 au soir (Max : « pas possible de juste enlever le sticker + texte ? worst case si sticker
      // trop gros piocher un autre truc ») : un sticker collé est EFFACÉ, la photo du post reste, puis la slide passe
      // au nettoyage habituel ; si l'effacement rate, ou si l'écran de l'appli prend toute l'image, une autre photo
      // prend sa place (du même compte d'abord). Le texte reste, le placement y mettra l'appli. Un effacement par
      // passage, jamais après le repérage du même passage : un effacement tient jusqu'à deux appels d'image.
      const aEffacerVision = new Set<number>(
        reperageFait(contenu.fin_app_vision) ? (contenu.fin_app_vision.a_effacer ?? []) : [],
      );
      // 17/12 : un logo répété (même logo, même endroit sur plusieurs slides) est effacé comme un sticker collé.
      const promos = slides.filter((s) =>
        !s.media_id && !s.sticker_efface && (s.sticker_pub || s.logo_repete || aEffacerVision.has(s.position))
      );
      for (const slide of promos) {
        const rapport: NettoyageSlideRapport = {
          position: slide.position,
          ok: false,
          lignes: [
            `slide #${slide.position} · ${
              slide.sticker_pub
                ? `slide promo (${slide.forme_pub ?? "sticker pub"})`
                : slide.logo_repete
                ? "logo répété (même logo, même endroit)"
                : "appli vue par la vision"
            }`,
          ],
        };
        // 14/12 (1101) : la slide de la banque prend la place de la slide pub : son image ne sert qu'aux decks sans
        // banque. Une autre photo d'abord (pas d'effacement payé pour elle) ; aucune : on efface, comme avant.
        if (!imagesOrigine && slideDeLaBanque(contenu, slide.position)) {
          const remplacant = await tenterRemplacementLabel(supabase, contenu, slides, rapport);
          if (remplacant) {
            rapport.motif = `slide pub (la banque la remplace) : image ${(rapport.motif ?? "remplacé").replace("remplacé", "remplacée")}`;
            slide.media_id = remplacant;
            await patchSlideMediaId(supabase, contenu.id, slide.position, remplacant);
            rapports.push(rapport);
            progres = true;
            continue;
          }
        }
        if (imageAEffacer(slide) && tentativesSlide(slide) < ESSAIS_EFFACEMENT) {
          if (reperageCePassage || effacementCePassage) {
            // Le repérage, ou un autre effacement, a déjà pris ce passage : celui-ci attend le suivant (jamais le
            // nettoyage habituel avant).
            await marquer(supabase, contenu.id, { import_etape: "nettoyage" });
            return { etape: "nettoyage", nettoyage: rapportNettoyage(rapports), progres: true };
          }
          const efface = await effacerStickerSlide(supabase, contenu, slide, rapport);
          rapports.push(rapport);
          progres = true;
          effacementCePassage = true;
          if (efface) {
            slide.raw_url = efface;
            slide.sticker_efface = true;
            slide.tentatives = undefined;
            await marquer(supabase, contenu.id, { import_etape: "nettoyage" });
            return { etape: "nettoyage", nettoyage: rapportNettoyage(rapports), progres };
          }
          slide.tentatives = tentativesSlide(slide) + 1;
          // Effacement raté : une autre photo, ci-dessous.
        }
        // Une slide où seule la vision a vu une appli n'est jamais une raison d'écarter le post : sans autre photo,
        // elle passe au nettoyage habituel, comme avant. Un logo répété qu'on ne sait ni effacer ni remplacer, si :
        // le logo du concurrent resterait sur la slide.
        const promo = Boolean(slide.sticker_pub || slide.logo_repete);
        if (imagesOrigine) {
          if (!promo) continue;
          return await rejeterSticker(supabase, contenu.id, motifRejetSticker(slide.position, "image_sujet"));
        }
        const remplacant = await tenterRemplacementLabel(supabase, contenu, slides, rapport);
        if (!remplacant) {
          if (!promo) continue;
          return await rejeterSticker(supabase, contenu.id, motifRejetSticker(slide.position, "sans_photo"));
        }
        rapport.motif = `${promo ? "slide promo" : "appli vue"} : image ${(rapport.motif ?? "remplacé").replace("remplacé", "remplacée")}`;
        slide.media_id = remplacant;
        await patchSlideMediaId(supabase, contenu.id, slide.position, remplacant);
        if (!rapports.includes(rapport)) rapports.push(rapport);
        progres = true;
      }

      // 5a — Slides à bout d'essais : on les sort de la file SANS rappeler le
      // provider. Sinon elles repassent en tête à chaque passage et le reste du
      // diaporama (puis les autres comptes) n'est jamais nettoyé.
      for (const slide of slidesEpuisees(slides)) {
        const rapport: NettoyageSlideRapport = {
          position: slide.position,
          ok: false,
          lignes: [
            `slide #${slide.position} · ${tentativesSlide(slide)} tentatives épuisées`,
          ],
        };
        const propre = (await trouverPropreExistant(supabase, contenu.id, slide.position))?.id ?? null;
        if (!propre && imagesOrigine) {
          return await rejeterNettoyageRate(supabase, contenu.id, slide.position, tentativesSlide(slide));
        }
        const secours = propre ?? (await tenterRemplacementLabel(supabase, contenu, slides, rapport));
        slide.media_id = secours ?? (await stockerBrut(supabase, contenu, slide));
        slide.tentatives = undefined;
        rapport.ok = Boolean(secours);
        rapport.motif = secours
          ? "récupéré après tentatives épuisées"
          : "brut après max tentatives";
        rapport.lignes.push(`→ media_id=${slide.media_id} · file débloquée`);
        await patchSlideMediaId(supabase, contenu.id, slide.position, slide.media_id);
        rapports.push(rapport);
        progres = true;
      }

      // 5b — Une slide « fraîche » par passage, la moins tentée d'abord : une
      // slide capricieuse ne monopolise pas le diaporama.
      for (
        const slide of prochainesSlidesANettoyer(slides, SLIDES_NETTOYAGE_PAR_PASSAGE)
      ) {
        const r = await nettoyerSlide(supabase, contenu, slide);
        rapports.push(r.rapport);
        slide.tentatives = r.tentatives;

        let lie = r.mediaId;
        if (!lie) {
          // Fal a peut‑être uploadé puis le worker est mort avant le lien.
          const orphelin = await trouverPropreExistant(
            supabase,
            contenu.id,
            slide.position,
          );
          if (orphelin) {
            lie = orphelin.id;
            r.rapport.ok = true;
            r.rapport.motif = "propre orphelin rattache";
            r.rapport.lignes.push(
              `→ propre deja en storage rattache media_id=${orphelin.id}`,
            );
          } else {
            // 24/11 : plus de remplacement au premier échec. La slide repasse avec un autre chemin
            // (chemins_nettoyage.ts) ; le remplacement n'arrive qu'à bout d'essais (5a), et jamais
            // dans un label où l'image est le sujet.
            r.rapport.lignes.push("⑥ pas de remplacement à ce stade : nouvel essai par un autre chemin");
          }
        }

        if (lie) {
          slide.media_id = lie;
          slide.tentatives = undefined;
          // Patch atomique : survit aux lost-updates / timeout après upload,
          // et remet `tentatives` à zéro côté base.
          await patchSlideMediaId(supabase, contenu.id, slide.position, lie);
          progres = true;
        } else {
          r.rapport.lignes.push(
            r.tentatives >= MAX_TENTATIVES_NETTOYAGE
              ? `→ tentatives épuisées (${r.tentatives}/${MAX_TENTATIVES_NETTOYAGE}) — repli brut au prochain passage`
              : `→ retry prévu (${r.tentatives}/${MAX_TENTATIVES_NETTOYAGE})`,
          );
          // 25/11 : un essai raté a consommé un des 4 essais de la slide : ce n'est pas un passage stérile.
          // Sinon les passages stériles du diaporama (8 au plus, `MAX_ECHECS_CONTENU`) s'épuisaient AVANT les
          // essais de ses slides (3 slides × 3 essais), et le diaporama n'était plus jamais repris : ni fini, ni
          // écarté (@jawpotential, 24/11). Les essais de chaque slide sont bornés : la fin (5a) arrive toujours.
          if (r.tentatives > 0) progres = true;
        }
      }

      // `structure_slides` n'est pas réécrit en entier ici : media_id et
      // tentatives passent par les RPC atomiques, un write complet écraserait
      // le travail d'un worker parallèle (la boucle d'origine).
      await marquer(supabase, contenu.id, { import_etape: "nettoyage" });

      return { etape: "nettoyage", nettoyage: rapportNettoyage(rapports), progres };
    }

    // 6 — Caption visuelle (Florence → Moondream → aucune) + Hook 1ʳᵉ slide
    {
      const aCaption = await slidesSansCaption(supabase, slides);
      if (aCaption.length > 0) {
        const rapports: CaptionSlideRapport[] = [];
        for (const slide of aCaption.slice(0, SLIDES_CAPTION_PAR_PASSAGE)) {
          rapports.push(await capturerCaptionSlide(supabase, contenu, slide));
        }
        await marquer(supabase, contenu.id, { import_etape: "caption" });
        const captions: CaptionRapport = {
          slides: rapports,
          texte: rapports
            .map((s) => {
              const head =
                `══ slide #${s.position} · ${s.ok ? "OK" : "aucune"}` +
                (s.modele ? ` · ${s.modele}` : "") +
                (s.hook ? " · Hook" : "");
              const cap = s.caption ? `  « ${s.caption} »` : "";
              return [head, cap, ...s.lignes.map((l) => `  ${l}`)]
                .filter(Boolean)
                .join("\n");
            })
            .join("\n"),
        };
        return { etape: "caption", captions, progres: rapports.length > 0 };
      }
    }

    // 7 — Rafraîchit la note d'import (langue source) puis valide.
    // Cette note est un historique : le placement se joue sur `contenus.tier`.
    // Texte stocké = OCR source uniquement (pas de pub Sophia, pas de trad).
    // Sophia + traduction hors-source → `assurerDeckPourLangue` à l'assignation.
    const { data: langueSourceRow } = await supabase
      .from("contenu_langues")
      .select("id")
      .eq("contenu_id", contenu.id)
      .eq("langue", langueSource)
      .maybeSingle();

    const scoring = await lireScoring(supabase);
    const forcerSeuil = Boolean(contenu.import_elo_force_seuil);
    if (langueSourceRow) {
      let score = eloParLangue({
        pertinence: Number(contenu.pertinence_score ?? 0),
        vues: contenu.vues_source,
        langue: langueSource,
        langueSource,
        prior: scoring.prior,
        k: scoring.k,
        poidsVues: scoring.poidsVues,
        vuesPlafond: scoring.vuesPlafond,
        pisteSource: await lirePisteSource(supabase, contenu.compte_reference_id),
        poidsSource: scoring.poidsSource,
      });
      if (forcerSeuil) score = Math.max(score, scoring.eloSeuil);
      await supabase
        .from("contenu_langues")
        .update({
          score,
          score_maj_at: new Date().toISOString(),
        })
        .eq("id", langueSourceRow.id);
    }

    // Multi-app : jamais « done » avec une pertinence dont l'éligibilité est
    // encore provisoire (note absente) — rien ne la recalculerait plus, le
    // contenu ne repassant plus dans le pipeline. On échoue le pas : il sera
    // rejoué, et l'étape 4 (qui repasse à chaque pas) posera la note.
    if (await schemaMultiAppPret(supabase)) {
      const { count: sansNote, error: errNotes } = await supabase
        .from("contenu_pertinences")
        .select("contenu_id", { count: "exact", head: true })
        .eq("contenu_id", contenu.id)
        .is("note", null);
      if (errNotes) throw errNotes;
      if ((sansNote ?? 0) > 0) {
        throw new Error(`${sansNote} pertinence(s) sans note — étape 4 à rejouer`);
      }
    }

    const slidesPropres = slidesPartagees(slides);

    // Dernier filet du plancher : c'est CETTE écriture qui ouvre le contenu au
    // tirage (le pool ne lit que `statut = valide`). Quel que soit le chemin
    // parcouru, un deck sous SLIDES_MIN n'en sort pas validé.
    if (deckTropCourt(slidesPropres)) {
      await marquer(supabase, contenu.id, {
        structure_slides: slidesPropres,
        statut: "rejete",
        import_statut: "done",
        import_etape: "trop_court",
        import_erreur: motifDeckTropCourt(slidesPropres.length),
        import_tentatives: 0,
      });
      return { etape: "trop_court", progres: true };
    }

    await marquer(supabase, contenu.id, {
      structure_slides: slidesPropres,
      statut: "valide",
      import_statut: "done",
      import_etape: "done",
      import_erreur: null,
      import_tentatives: 0,
    });
    return { etape: "done", progres: true };
  } catch (error) {
    await marquer(supabase, contenu.id, {
      import_statut: "failed",
      import_erreur: messageErreur(error),
    });
    return { etape: "failed", progres: false };
  }
}

export async function voixSource(
  supabase: Supabase,
  compteReferenceId: string | null,
): Promise<string | null> {
  if (!compteReferenceId) return null;
  const { data } = await supabase
    .from("comptes_reference")
    .select("style_profile")
    .eq("id", compteReferenceId)
    .maybeSingle();
  return data?.style_profile ?? null;
}

/** Place Sophia sur un deck déjà texté. Renvoie "ok" | "retry". */
async function placerSophiaSurDeck(
  supabase: Supabase,
  // deno-lint-ignore no-explicit-any
  contenu: any,
  contenuLangueId: string,
  deck: SlideLangue[],
  langue: string,
  positionImposee?: number,
): Promise<"ok" | "retry"> {
  const { data: corrections } = await supabase
    .from("corrections")
    .select("texte_origine, texte_corrige")
    .order("created_at", { ascending: false })
    .limit(40);

  // Ce chemin ne pose QUE Sophia : `contenu_langues.slides` est le deck Sophia.
  // Il résolvait l'application « du contenu » (via sa source, faute
  // d'`application_id` sélectionné plus haut) — un reste de micabo, et deux
  // lectures de plus par placement. Les autres applications cuisent leur deck
  // dans `contenu_langue_decks` (deck_application.ts).
  //
  // Angle du label du contenu pour Sophia (angle_placement.ts) : vide tant
  // qu'aucun n'est saisi, et le prompt reste alors octet pour octet le même.
  const angle = await chargerAnglePlacement(supabase, contenu.id, ID_SOPHIA);
  // Boucle de correction (0630, 0751) : les retours des relecteurs natifs
  // propres à Sophia dans cette langue suivent le prompt maître.
  const placement = await integrateSophia({
    masterPrompt: await promptAvecRetoursApplication(
      supabase,
      (await chargerPrompt(supabase, clePromptPlacement("sophia"))) ?? "",
      langue,
      ID_SOPHIA,
    ),
    corrections: (corrections ?? []).map((c) => ({
      original_text: c.texte_origine,
      corrected_text: c.texte_corrige,
    })),
    slides: deck.map((s) => ({ position: s.position, text: s.texte_overlay ?? "" })),
    caption: contenu.titre ?? "",
    langue,
    positionImposee,
    ...(angle ? { angle } : {}),
  });

  if (placement) {
    const idx = deck.findIndex((s) => s.position === placement.chosenPosition);
    if (idx >= 0) {
      deck[idx] = {
        ...deck[idx],
        texte_overlay: placement.variants[placement.bestIndex],
        position_sophia: true,
      };
      await supabase.from("contenu_langues").update({ slides: deck }).eq("id", contenuLangueId);
      if (angle) await tracerAngleSophia(supabase, { id: contenuLangueId }, angle);
      return "ok";
    }
  }
  return "retry";
}

/**
 * Vidéo « fond + texte » (0951) : une seule slide, donc pas de slide à
 * remplacer. Sophia se glisse DANS le texte, l'accroche intacte
 * (placement_texte_video.ts). Renvoie la raison d'un refus, ou `null` une fois
 * le deck écrit. Jamais de texte de repli : il écraserait le texte de la vidéo.
 */
async function placerSophiaDansTexteVideo(
  supabase: Supabase,
  contenu: { id: string; titre?: string | null },
  contenuLangueId: string,
  deck: SlideLangue[],
  langue: string,
): Promise<string | null> {
  const texte = (deck[0]?.texte_overlay ?? "").trim();
  const refus = refusTexteVideo(texte, "Sophia", MOTIF_CONCURRENT);
  if (refus) return refus;
  const angle = await chargerAnglePlacement(supabase, contenu.id, ID_SOPHIA);
  const placement = await integrerApplicationTexte({
    masterPrompt: await promptAvecRetoursApplication(
      supabase,
      (await chargerPrompt(supabase, clePromptPlacement("sophia"))) ?? "",
      langue,
      ID_SOPHIA,
    ),
    texte,
    caption: contenu.titre ?? "",
    langue,
    application: { slug: SLUG_SOPHIA, nom: "Sophia" },
    ...(angle ? { angle } : {}),
  });
  if (!placement) return "placement dans le texte impossible";
  const slides = deckTexteVideo(deck, placement.variants[placement.bestIndex]) as SlideLangue[];
  const { error } = await supabase.from("contenu_langues").update({ slides }).eq("id", contenuLangueId);
  if (error) return `deck non écrit : ${messageErreur(error)}`;
  if (angle) await tracerAngleSophia(supabase, { id: contenuLangueId }, angle);
  return null;
}

/**
 * Garde l'angle qui a servi au placement Sophia de ce deck
 * (`contenu_langues.angle_placement`, migration 0279), pour comparer plus tard
 * les posts avec et sans angle. Écriture à part, après celle du deck : une
 * colonne absente ou une écriture refusée ne coûte jamais le deck. Ligne visée
 * par son id, ou par (contenu, langue) quand elle vient d'être insérée.
 */
export async function tracerAngleSophia(
  supabase: Supabase,
  ligne: { id: string } | { contenuId: string; langue: string },
  angle: string,
): Promise<void> {
  let requete = supabase.from("contenu_langues").update({ angle_placement: angle });
  requete = "id" in ligne
    ? requete.eq("id", ligne.id)
    : requete.eq("contenu_id", ligne.contenuId).eq("langue", ligne.langue);
  const { error } = await requete;
  if (error) {
    console.warn(`[angle] ${JSON.stringify(ligne)} : angle non tracé (${messageErreur(error)})`);
  }
}

export type LigneLangue = {
  id: string;
  slides?: SlideLangue[] | null;
  slides_base?: SlideLangue[] | null;
};

/**
 * Met la version BRUTE du deck source à l'abri dans `slides_base`.
 *
 * Sans ça, le placement Sophia d'un compte qui publie dans la langue SOURCE
 * écrasait le texte d'une slide DANS la ligne qui sert de base de traduction à
 * toutes les autres langues : 517 lignes sources sur 2 609 portaient déjà une
 * pub, et 2 063 decks traduits en ont hérité. On sauvegarde donc avant de
 * cuire. Une ligne déjà polluée n'est pas récupérable (le texte d'origine de la
 * slide est perdu) : on la laisse telle quelle plutôt que de figer la pub
 * comme si c'était la base.
 */
export async function assurerSlidesBase(
  supabase: Supabase,
  ligneSource: LigneLangue | null | undefined,
): Promise<void> {
  if (!peutSauverBase(ligneSource)) return;
  const slides = (ligneSource.slides ?? []) as SlideLangue[];
  await supabase
    .from("contenu_langues")
    .update({ slides_base: slides })
    .eq("id", ligneSource.id);
  ligneSource.slides_base = slides;
}

/**
 * Complète une légende manquante sans retraduire le deck. Ne jette jamais :
 * un échec laisse "" et l'appelant retombe sur le jeu statique de la langue.
 */
export async function completerHashtags(
  supabase: Supabase,
  ligneId: string,
  deck: SlideLangue[],
  titre: string | null,
  langue: string,
): Promise<string> {
  try {
    const tags = await genererHashtagsSlideshow({
      slides: deck.map((s) => ({ position: s.position, texte: s.texte_overlay ?? "" })),
      sourceTitle: titre,
      langue,
    });
    if (!tags) return "";
    await supabase.from("contenu_langues").update({ hashtags: tags }).eq("id", ligneId);
    return tags;
  } catch {
    return "";
  }
}

/**
 * Traduit la base (sans pub) d'un contenu vers `langue`. N'écrit RIEN : c'est
 * à l'appelant de décider où persister (`slides` pour Sophia, `slides_base`
 * pour les autres applications) et quoi faire d'une traduction vide
 * (`traduits === 0`).
 *
 * Partagé par le deck Sophia et par deck_application.ts : les deux doivent
 * faire EXACTEMENT le même choix de prompt (`traduction_<langue>`, puis
 * `traduction` pour le français seulement) et de voix de source.
 */
export async function traduireBaseDeck(
  supabase: Supabase,
  contenu: { titre?: string | null; compte_reference_id?: string | null },
  deckSource: SlideLangue[],
  langue: string,
): Promise<{ slides: SlideLangue[]; traduits: number; hashtags: string }> {
  const voix = await voixSource(supabase, contenu.compte_reference_id ?? null);
  const dedie = await chargerPrompt(supabase, `traduction_${langue}`);
  const base =
    dedie ?? (langue === "fr" ? await chargerPrompt(supabase, "traduction") : undefined);
  const scolaire = await regleLocalisationScolaire(supabase, langue);
  // Boucle de correction (0630) : les règles et corrections de LANGUE des
  // relecteurs natifs, en dernier pour peser sur le reste. Celles qui sont
  // propres à une application (0751) n'y sont pas : cette traduction sert
  // toutes les applications, elles vont au placement de la leur.
  const retours = await chargerBlocCorrectionsNatives(supabase, langue);
  const regles = [base, scolaire, voix ? `Voix propre à cette source :\n${voix}` : null, retours]
    .filter(Boolean)
    .join("\n\n");

  const traductions = await translateSlideshow({
    slides: deckSource.map((s) => ({
      position: s.position,
      original: s.texte_overlay ?? "",
    })),
    sourceTitle: contenu.titre ?? "",
    rules: regles || undefined,
    langue,
    variation: false,
  });
  const fusion = fusionnerDeckTraduit(deckSource, traductions.slides);
  return {
    slides: fusion.slides as SlideLangue[],
    traduits: fusion.traduits,
    hashtags: traductions.hashtags,
  };
}

/**
 * Garantit un deck prêt (texte + Sophia) pour une langue à l'assignation minuit.
 * - Import ne stocke que l'OCR source (sans Sophia).
 * - Ici : si langue ≠ source → traduit depuis la base source ; puis place Sophia.
 * - Une fois cuit, le deck langue est persisté (réutilisé aux passages suivants).
 * - Hashtags : produits avec la traduction, sinon complétés à part — y compris
 *   pour un compte qui publie dans la langue source, qui n'en avait jamais.
 */
/**
 * Deck Sophia écrit par un pod (original validé, non livré) : la ligne source
 * porte sa slide Sophia dans `slides`, la base sans appli dans `slides_base`.
 * C'est ce deck-là qu'on traduit pour les autres langues, au lieu de placer.
 */
export function deckSophiaDuPod(
  contenu: { pod?: string | null },
  ligneSource: LigneLangue | null,
): SlideLangue[] | null {
  if (!contenu.pod) return null;
  const slides = (ligneSource?.slides ?? []) as SlideLangue[];
  if (slides.filter((s) => s.position_sophia).length !== 1) return null;
  if (!slides.some((s) => !s.position_sophia && s.texte_overlay)) return null;
  return slides.map((s) => ({ ...s }));
}

/** La slide Sophia traduite nomme encore Sophia, et sans calque français. */
function slideSophiaTraduiteValide(slides: SlideLangue[], deckPod: SlideLangue[], langue: string): boolean {
  const position = deckPod.find((s) => s.position_sophia)?.position;
  const traduite = slides.find((s) => s.position === position);
  const texte = traduite?.texte_overlay ?? "";
  const source = deckPod.find((s) => s.position === position)?.texte_overlay ?? "";
  if (!traduite?.position_sophia || !texte.trim() || texte.trim() === source.trim()) return false;
  if (!/sophia/i.test(texte)) return false;
  return langue === "fr" || !contientFrancaisResiduel(texte);
}

export async function assurerDeckPourLangue(
  supabase: Supabase,
  contenuId: string,
  langue: string,
): Promise<{ slides: SlideLangue[]; hashtags: string }> {
  // Contenu livré par un pod : images finies par langue, rien à traduire ni à
  // placer (voir _shared/pods.ts).
  if (await estContenuLivre(supabase, contenuId)) return await deckLivre(supabase, contenuId, langue);

  const { data: contenu } = await supabase
    .from("contenus")
    .select("id, titre, langue_source, compte_reference_id, structure_slides, pod, creation_mode")
    .eq("id", contenuId)
    .single();
  if (!contenu) throw new Error("Contenu introuvable");

  let { data: cl } = await supabase
    .from("contenu_langues")
    .select("id, langue, slides, slides_base, hashtags")
    .eq("contenu_id", contenuId)
    .eq("langue", langue)
    .maybeSingle();
  if (!cl) {
    // Plus de gate par langue : toutes les langues sont postables, leur deck
    // naît ici, à la première assignation d'un compte de cette langue.
    if (!(LANGUES_CIBLES as readonly string[]).includes(langue)) {
      throw new Error(`Langue ${langue} hors langues cibles`);
    }
    const { data: creee, error: errCl } = await supabase
      .from("contenu_langues")
      .insert({
        contenu_id: contenuId,
        langue,
        slides: [] as SlideLangue[],
        nb_passages: 0,
      })
      .select("id, langue, slides, slides_base, hashtags")
      .single();
    if (errCl || !creee) {
      throw errCl ?? new Error(`Création ligne langue ${langue} échouée`);
    }
    cl = creee;
  }

  let deck = [...((cl.slides ?? []) as SlideLangue[])];
  let hashtags = ((cl as { hashtags?: string | null }).hashtags ?? "").trim();
  if (estDeckPret(deck)) {
    // Deck cuit avant le garde-fou concurrents : on retire ce qui reste.
    const propre = sansConcurrent(deck);
    if (propre.modifie) {
      deck = propre.slides;
      await supabase.from("contenu_langues").update({ slides: deck }).eq("id", cl.id);
    }
    if (!hashtags) {
      hashtags = await completerHashtags(supabase, cl.id, deck, contenu.titre, langue);
    }
    return { slides: deck, hashtags };
  }

  const langueSource = contenu.langue_source ?? "fr";

  // Base de traduction : la ligne source, dans sa version NON polluée si on l'a.
  const { data: clSource } = await supabase
    .from("contenu_langues")
    .select("id, slides, slides_base")
    .eq("contenu_id", contenuId)
    .eq("langue", langueSource)
    .maybeSingle();
  const ligneSource = (clSource ?? null) as LigneLangue | null;
  const deckSource = baseDeTraduction(ligneSource) as SlideLangue[];
  if (deckSource.length === 0 || !deckSource.some((s) => s.texte_overlay)) {
    throw new Error("Deck langue source vide — impossible de traduire");
  }

  if (langue === langueSource) {
    // Le compte publie dans la langue de la source : on va cuire cette ligne
    // même. On met donc la version brute à l'abri AVANT d'y poser Sophia.
    await assurerSlidesBase(supabase, ligneSource);
    deck = deckSource.map((s) => ({ ...s }));
  } else if (deck.length === 0 || deck.every((s) => !s.texte_overlay)) {
    // Original de pod : sa slide Sophia est écrite par le pod dans la langue
    // source. Les autres langues la TRADUISENT avec le reste du deck (le drapeau
    // est reporté par fusionnerDeckTraduit), donc aucun placement derrière.
    const deckPod = deckSophiaDuPod(contenu, ligneSource);
    let traductions = deckPod
      ? await traduireBaseDeck(supabase, contenu, deckPod, langue)
      : await traduireBaseDeck(supabase, contenu, deckSource, langue);
    if (deckPod && !slideSophiaTraduiteValide(traductions.slides, deckPod, langue)) {
      // Traduction qui a perdu Sophia (ou glissé « l'appli ») : on repart de la
      // base sans appli, et le placement classique s'en charge.
      console.log(`[deck] contenu=${contenuId} ${langue} : slide Sophia du pod mal traduite, placement classique`);
      traductions = await traduireBaseDeck(supabase, contenu, deckSource, langue);
    }
    // Traduction totalement vide (JSON modèle illisible) : on ARRÊTE. Persister
    // ce deck le figeait sans texte pour toujours (il passait « prêt » grâce à
    // la seule slide pub). L'appelant piochera un autre contenu.
    if (traductions.traduits === 0) {
      throw new Error(`Traduction ${langue} vide — deck non persisté`);
    }
    deck = traductions.slides;
    if (traductions.hashtags) hashtags = traductions.hashtags;
    await supabase
      .from("contenu_langues")
      .update({ slides: deck, hashtags: hashtags || null })
      .eq("id", cl.id);
  }

  // Slide qui recommande une appli concurrente : cible imposée du placement
  // (lue sur la base ET sur le deck traduit), puis plus aucune mention ne part.
  // Sinon la slide promo lue à l'import (sticker pub, 11/12) : son texte est
  // resté, c'est là que Sophia prend la place.
  const cibleConcurrent = positionConcurrent(deck) ?? positionConcurrent(deckSource) ??
    positionSlidePromo(contenu.structure_slides);
  const propre = sansConcurrent(deck);
  if (propre.modifie) {
    deck = propre.slides;
    await supabase.from("contenu_langues").update({ slides: deck }).eq("id", cl.id);
  }

  if (!deck.some((s) => s.position_sophia) && estContenuVideo(contenu)) {
    // Vidéo : Sophia va dans le texte. Un refus lève (l'assignation prend un
    // autre contenu) : la traduction reste écrite, le placement sera retenté.
    const refus = await placerSophiaDansTexteVideo(supabase, contenu, cl.id, deck, langue);
    if (refus) throw new Error(`Vidéo ${langue} : Sophia non placée (${refus})`);
  } else if (!deck.some((s) => s.position_sophia)) {
    const r = await placerSophiaSurDeck(supabase, contenu, cl.id, deck, langue, cibleConcurrent);
    if (r === "retry") {
      const derniere = deck[deck.length - 1];
      if (derniere) {
        // Repli SOPHIA uniquement : aucune autre application ne reçoit jamais
        // de texte de repli (deck_application.ts échoue franchement).
        derniere.texte_overlay = placementParDefaut(langue);
        derniere.position_sophia = true;
        await supabase.from("contenu_langues").update({ slides: deck }).eq("id", cl.id);
      }
    }
  }

  if (!hashtags) {
    hashtags = await completerHashtags(supabase, cl.id, deck, contenu.titre, langue);
  }

  const { data: frais } = await supabase
    .from("contenu_langues")
    .select("slides, hashtags")
    .eq("id", cl.id)
    .single();
  return {
    slides: (frais?.slides ?? deck) as SlideLangue[],
    hashtags: ((frais as { hashtags?: string | null } | null)?.hashtags ?? hashtags ?? "").trim(),
  };
}

// deno-lint-ignore no-explicit-any
async function prolongerLease(supabase: Supabase, contenuId: string): Promise<void> {
  await supabase
    .from("contenus")
    .update({
      import_lease_until: new Date(Date.now() + LEASE_MS).toISOString(),
      import_statut: "running",
    })
    .eq("id", contenuId);
}

/**
 * Stocke le résultat Fal/Replicate. Depuis le 24/11, `cleanImage` vérifie qu'il ne reste pas de texte (verif_texte.ts).
 *
 * Ne relance jamais : tout échec revient en `mediaId: null` avec le compteur de
 * tentatives à jour, pour que l'appelant décide (orphelin, biblio, brut).
 */
async function nettoyerSlide(
  supabase: Supabase,
  contenu: any,
  slide: SlideBrut,
): Promise<{
  mediaId: string | null;
  tentatives: number;
  rapport: NettoyageSlideRapport;
}> {
  const labelEtape: Record<string, string> = {
    kontext_rapide: "① Kontext rapide",
    text_removal: "① Fal",
    replicate_text_removal: "② FALLBACK Replicate",
    effaceur_lama: "Effaceur (Gemini + LaMa)",
    upscale: "③ Upscale SeedVR",
    c2pa: "④ Enlève clés C2PA",
    ready: "⑤ Ready",
  };
  const lignes: string[] = [
    `slide #${slide.position} · url=${(slide.raw_url ?? "").slice(0, 72)}…`,
    `pipeline: ① Kontext rapide (1er essai, écart ≤ 25) → ② Replicate / Fal → ③ Upscale SeedVR → ④ C2PA → ⑤ stockage`,
  ];
  const rapport: NettoyageSlideRapport = {
    position: slide.position,
    ok: false,
    lignes,
  };

  await prolongerLease(supabase, contenu.id);

  // Reprise : upload OK lors d'un passage précédent, lien media_id perdu.
  const deja = await trouverPropreExistant(supabase, contenu.id, slide.position);
  if (deja) {
    rapport.ok = true;
    rapport.moteur = "reuse";
    lignes.push(`reuse propre existant ${deja.storage_path} → ${deja.id}`);
    await patchSlideMediaId(supabase, contenu.id, slide.position, deja.id);
    if (slide.position === 1) {
      try {
        await assurerHookMedia(supabase, deja.id);
        lignes.push("label Hook (1ʳᵉ slide)");
      } catch (e) {
        lignes.push(`warn hook: ${messageErreur(e)}`);
      }
    }
    return { mediaId: deja.id, tentatives: 0, rapport };
  }

  // Tentative comptée AVANT l'appel provider : le mur Edge (~150 s) tue le
  // worker en plein nettoyage, et un compteur écrit après ne serait jamais
  // persisté — la slide repartirait indéfiniment pour un tour.
  let tentatives = tentativesSlide(slide) + 1;
  try {
    tentatives = await incrementerTentativeSlide(supabase, contenu.id, slide.position);
  } catch (e) {
    lignes.push(`warn compteur tentatives: ${messageErreur(e)}`);
  }
  lignes.push(`tentative ${tentatives}/${MAX_TENTATIVES_NETTOYAGE}`);

  let propreBase64: string | null = null;
  let moteur: string | undefined;
  let mimeDeclare = "image/jpeg";
  let upscaleFait = false;
  try {
    const propre = await cleanImage(
      slide.raw_url,
      (e) => {
        const nom = labelEtape[e.etape] ?? e.etape;
        const line = `${nom} · ${e.statut}${e.detail ? ` — ${e.detail}` : ""}`;
        if (
          (e.etape === "text_removal" || e.etape === "upscale") &&
          e.statut === "encours" &&
          e.detail?.includes("poll #") &&
          lignes.length > 0 &&
          lignes[lignes.length - 1]?.includes("poll #")
        ) {
          lignes[lignes.length - 1] = line;
        } else {
          lignes.push(line);
        }
        console.log(
          `[import nettoyage] contenu=${contenu.id} slide=${slide.position} ${line}`,
        );
      },
      // Import TikTok slideshow : upscale Fal avant strip métadonnées ; chaque essai part d'un autre chemin.
      { upscaleAvantStrip: true, essai: tentatives, verifierTexte: true },
    );
    propreBase64 = propre?.base64 ?? null;
    moteur = propre?.moteur;
    mimeDeclare = propre?.mime ?? "image/jpeg";
    upscaleFait = Boolean(propre?.upscale);
    rapport.moteur = moteur;
  } catch (error) {
    const msg = messageErreur(error);
    lignes.push(`exception: ${msg}`);
    rapport.motif = msg;
    console.warn(
      `[import nettoyage] contenu=${contenu.id} slide=${slide.position} ${msg}`,
    );
    return { mediaId: null, tentatives, rapport };
  }

  await prolongerLease(supabase, contenu.id);

  if (!propreBase64) {
    rapport.motif = "aucune image renvoyée";
    lignes.push("échec: aucune image après Fal + fallbacks");
    return { mediaId: null, tentatives, rapport };
  }

  await prolongerLease(supabase, contenu.id);

  // Stockage : une erreur ici ne doit pas remonter, sinon `avancerImport`
  // bascule en `failed` sans laisser l'appelant tenter orphelin / biblio / brut.
  let media: { id: string };
  try {
    const { mime, ext } = mimeDepuisBase64(propreBase64, mimeDeclare);
    const path = `propre/${contenu.id}/${slide.position}.${ext}`;
    const bytes = octetsDepuisBase64(propreBase64);
    const { error: upErr } = await supabase.storage
      .from(BUCKET)
      .upload(path, bytes, {
        contentType: mime,
        upsert: true,
        cacheControl: "0",
      });
    if (upErr) throw upErr;

    // Lien media_id AVANT labels (labels ne doivent pas faire perdre le Fal OK).
    const publicUrl = supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
    const url = `${publicUrl}?v=${Date.now()}`;

    const { data, error } = await supabase
      .from("media_library")
      .upsert(
        {
          compte_reference_id: contenu.compte_reference_id,
          contenu_id: contenu.id,
          storage_path: path,
          url,
          source: "nettoye_reference",
          langue: contenu.langue_source,
          visage_identifiable: null,
          verifie_le: new Date().toISOString(),
          texte_restant: false,
          // Évite un 2ᵉ SeedVR au minuit si l'upscale import a réussi.
          ...(upscaleFait ? { upscale_le: new Date().toISOString() } : {}),
        },
        { onConflict: "storage_path" },
      )
      .select("id")
      .single();
    if (error) throw error;
    media = data;
  } catch (e) {
    const msg = messageErreur(e);
    rapport.motif = `stockage KO: ${msg}`;
    lignes.push(`échec stockage après nettoyage: ${msg}`);
    console.warn(
      `[import nettoyage] contenu=${contenu.id} slide=${slide.position} stockage ${msg}`,
    );
    return { mediaId: null, tentatives, rapport };
  }

  try {
    await patchSlideMediaId(supabase, contenu.id, slide.position, media.id);
  } catch (e) {
    lignes.push(`warn patch media_id: ${messageErreur(e)}`);
  }

  try {
    const labels = await attacherLabelsAuMedia(supabase, media.id, contenu.id);
    lignes.push(
      `upload OK → media_id=${media.id} · moteur=${moteur ?? "?"}` +
        (upscaleFait ? " · upscale=SeedVR" : "") +
        (labels.length ? ` · labels=${labels.length}` : ""),
    );
  } catch (e) {
    lignes.push(
      `upload OK → media_id=${media.id} · labels KO: ${messageErreur(e)}`,
    );
  }

  rapport.ok = true;
  if (slide.position === 1) {
    try {
      await assurerHookMedia(supabase, media.id);
      lignes.push("label Hook (1ʳᵉ slide)");
    } catch (e) {
      lignes.push(`warn hook: ${messageErreur(e)}`);
    }
  }
  return { mediaId: media.id, tentatives: 0, rapport };
}

async function capturerCaptionSlide(
  supabase: Supabase,
  contenu: ContenuRow,
  slide: { position: number; media_id: string; raw_url?: string | null },
): Promise<CaptionSlideRapport> {
  const lignes: string[] = [`slide #${slide.position}`];
  try {
    const r = await captionnerMedia(supabase, slide.media_id, {
      imageUrl: slide.raw_url ?? null,
    });
    lignes.push(...r.lignes);
    return {
      position: slide.position,
      ok: r.statut === "ok",
      modele: r.modele,
      caption: r.caption,
      hook: r.estHook,
      lignes,
    };
  } catch (e) {
    const msg = messageErreur(e);
    lignes.push(`exception: ${msg}`);
    console.warn(
      `[import caption] contenu=${contenu.id} slide=${slide.position} ${msg}`,
    );
    return { position: slide.position, ok: false, lignes };
  }
}

// deno-lint-ignore no-explicit-any
async function stockerBrut(
  supabase: Supabase,
  contenu: any,
  slide: SlideBrut,
): Promise<string> {
  const { data: media, error } = await supabase
    .from("media_library")
    .upsert(
      {
        compte_reference_id: contenu.compte_reference_id,
        contenu_id: contenu.id,
        storage_path: `brut/${contenu.id}/${slide.position}`,
        url: slide.raw_url,
        source: "nettoye_reference",
        langue: contenu.langue_source,
        visage_identifiable: null,
        verifie_le: new Date().toISOString(),
        texte_restant: true,
      },
      { onConflict: "storage_path" },
    )
    .select("id")
    .single();
  if (error) throw error;
  await attacherLabelsAuMedia(supabase, media.id, contenu.id);
  if (slide.position === 1) {
    try {
      await assurerHookMedia(supabase, media.id);
    } catch {
      // Hook : ne bloque pas le repli brut
    }
  }
  return media.id;
}

/**
 * 1101 (14/12) : les couleurs du post, lues sur deux de ses autres slides (images brutes, quelques centaines de Ko),
 * une fois par passage. null : aucune lisible (le choix reste à la moins utilisée).
 */
const COULEURS_POST = new WeakMap<object, Promise<number[] | null>>();

function couleursPost(
  // deno-lint-ignore no-explicit-any
  contenu: any,
  slides: SlideBrut[],
  position: number,
): Promise<number[] | null> {
  const deja = COULEURS_POST.get(contenu);
  if (deja) return deja;
  const eviter = reperageFait(contenu.fin_app_vision) ? (contenu.fin_app_vision.montrent ?? []) : [];
  const urls = slidesPourCouleurs(slides, position, eviter).map((s) => String(s.raw_url));
  const calcul = couleursDesImages(urls).catch(() => null);
  COULEURS_POST.set(contenu, calcul);
  return calcul;
}

/** Remplace une slide ratée par un propre même label (biblio). */
async function tenterRemplacementLabel(
  supabase: Supabase,
  // deno-lint-ignore no-explicit-any
  contenu: any,
  slides: SlideBrut[],
  rapport: NettoyageSlideRapport,
): Promise<string | null> {
  const exclus = slides
    .map((s) => s.media_id)
    .filter((id): id is string => Boolean(id));
  // 1084 : le compte a choisi un type de photo (repas, salle…) : la slide prend une photo de ce type d'abord.
  const type = await typePhotoCompte(supabase, contenu.compte_reference_id).catch(() => "label" as const);
  const typee = type === "label" ? null : await photoDuType(supabase, contenu.id, type, exclus).catch(() => null);
  // 11/12 : sinon une photo d'un autre post du même compte (même style), puis une du label. 14/12 (1101) : la plus
  // proche des couleurs du post (parmi les 3 plus proches, la moins utilisée).
  const couleurs = typee ? null : await couleursPost(contenu, slides, rapport.position);
  const memeCompte = typee ? null : await photoMemeCompte(supabase, contenu.id, exclus, couleurs).catch(() => null);
  const alt = typee ?? memeCompte ?? await mediaPropreMemeLabel(supabase, {
    contenuId: contenu.id,
    excludeMediaIds: exclus,
    compteReferenceId: contenu.compte_reference_id,
    couleurs,
  });
  if (!alt) {
    rapport.lignes.push(
      "⑥ remplacement biblio : aucun propre avec le même label",
    );
    return null;
  }
  const origine = (typee ? `photo ${type}` : memeCompte ? "photo du même compte" : "biblio même label") +
    (couleurs ? ", choisie par la couleur" : "");
  rapport.ok = true;
  rapport.motif = `remplacé (${origine})`;
  rapport.lignes.push(
    `⑥ remplacement → ${origine} → media_id=${alt.id}`,
  );
  console.log(
    `[import nettoyage] contenu=${contenu.id} slide=#${rapport.position} remplacé par ${alt.id}`,
  );
  return alt.id;
}

/** Un seul passage d'effacement par slide (deux modèles d'image) : raté, une autre photo prend sa place. */
const ESSAIS_EFFACEMENT = 1;

/** La slide de la banque prend-elle la place de cette slide (« remplacer la slide pub », 1084) ? */
// deno-lint-ignore no-explicit-any
export function slideDeLaBanque(contenu: any, position: number): boolean {
  return contenu?.fin_app_choix === "remplacer_pub" && reperageFait(contenu.fin_app_vision) &&
    contenu.fin_app_vision.pub === position;
}

/**
 * Efface le sticker pub d'une slide (`effacerStickerPub`) et la fait pointer sur l'image sans sticker
 * (`sans_sticker/{contenu}/{position}`), l'originale gardée en `reference_url`. Le nettoyage habituel la reprend
 * ensuite (texte, agrandissement, métadonnées). L'essai est compté AVANT l'appel : un worker tué au mur Edge laisse
 * sa trace, la slide prend alors une autre photo. Renvoie la nouvelle adresse, ou null si l'effacement a raté.
 */
async function effacerStickerSlide(
  supabase: Supabase,
  // deno-lint-ignore no-explicit-any
  contenu: any,
  slide: SlideBrut,
  rapport: NettoyageSlideRapport,
): Promise<string | null> {
  await prolongerLease(supabase, contenu.id);
  try {
    await incrementerTentativeSlide(supabase, contenu.id, slide.position);
  } catch (e) {
    rapport.lignes.push(`warn compteur tentatives: ${messageErreur(e)}`);
  }
  const journal: string[] = [];
  let efface: Awaited<ReturnType<typeof effacerStickerPub>> = null;
  try {
    efface = await effacerStickerPub(slide.raw_url, journal);
  } catch (e) {
    journal.push(`exception : ${messageErreur(e)}`);
  }
  rapport.lignes.push(...journal.map((l) => `effacement · ${l}`));
  if (!efface) {
    rapport.motif = "effacement du sticker raté";
    return null;
  }
  await prolongerLease(supabase, contenu.id);
  try {
    const { mime, ext } = mimeDepuisBase64(efface.base64, efface.mime);
    const path = `sans_sticker/${contenu.id}/${slide.position}.${ext}`;
    const { error: upErr } = await supabase.storage
      .from(BUCKET)
      .upload(path, octetsDepuisBase64(efface.base64), { contentType: mime, upsert: true, cacheControl: "0" });
    if (upErr) throw upErr;
    const url = `${supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl}?v=${Date.now()}`;
    await patchSlideSansSticker(supabase, contenu.id, slide.position, url);
    rapport.ok = true;
    rapport.moteur = efface.modele;
    rapport.motif = "sticker pub effacé, la photo du post reste";
    rapport.lignes.push(`→ ${path} : la slide passe au nettoyage habituel`);
    return url;
  } catch (e) {
    rapport.motif = `effacement : stockage KO (${messageErreur(e)})`;
    return null;
  }
}

/** Le rapport d'un passage de nettoyage, slide par slide. */
function rapportNettoyage(rapports: NettoyageSlideRapport[]): NettoyageRapport {
  return {
    slides: rapports,
    texte: rapports
      .map((s) => {
        const moteurLabel =
          s.moteur === "kontext_rapide"
            ? "Kontext rapide"
            : s.moteur === "text_removal"
            ? "Fal"
            : s.moteur === "replicate_text_removal"
              ? "FALLBACK Replicate"
              : s.moteur === "effaceur_lama"
              ? "Effaceur (Gemini + LaMa)"
              : s.moteur ?? "—";
        const head =
          `══ slide #${s.position} · ${s.ok ? "OK" : "ÉCHEC"} · moteur=${moteurLabel}` +
          (s.motif ? ` · ${s.motif}` : "");
        return [head, ...s.lignes.map((l) => `  ${l}`)].join("\n");
      })
      .join("\n"),
  };
}

/**
 * Les slides que garde un contenu importé : sans texte (il vit dans
 * `contenu_langues`, le deck reste sans langue). La marque de la slide promo
 * reste : le placement de minuit y met l'appli (`positionSlidePromo`).
 */
export function slidesPartagees(slides: ReadonlyArray<SlideBrut>) {
  return slides.map((s) => ({
    position: s.position,
    media_id: s.media_id,
    raw_url: s.raw_url,
    reference_url: s.reference_url ?? s.raw_url,
    ...(s.sticker_pub ? { sticker_pub: true } : {}),
  }));
}

/** Prochain contenu à faire avancer (file d'import). */
export async function prochainContenu(
  supabase: Supabase,
  contenuId: string | null,
  // deno-lint-ignore no-explicit-any
): Promise<any | null> {
  let query = supabase
    .from("contenus")
    .select("*")
    .in("import_statut", ["pending", "running", "failed"]);

  if (contenuId) query = query.eq("id", contenuId);
  else {
    query = query
      .lt("import_tentatives", MAX_ECHECS_CONTENU)
      .order("import_tentatives", { ascending: true })
      .order("pertinence_score", { ascending: true, nullsFirst: true })
      .order("created_at");
  }

  const { data } = await query.limit(1);
  return data?.[0] ?? null;
}

/** Fal peut prendre ~2 min/slide × 2 slides — lease court → double worker écrase le résultat. */
const LEASE_MS = 8 * 60_000;

/**
 * Claim atomique d'un contenu libre (lease) pour workers parallèles.
 *
 * `import_tentatives` en premier critère : un diaporama qui enchaîne les
 * passages stériles passe derrière les imports frais au lieu d'aspirer tous
 * les workers. Au-delà de `MAX_ECHECS_CONTENU` échecs de suite, il n'est plus
 * pris du tout.
 */
export async function claimContenu(
  supabase: Supabase,
  // deno-lint-ignore no-explicit-any
): Promise<any | null> {
  const now = new Date().toISOString();
  const libre = `import_lease_until.is.null,import_lease_until.lt."${now}"`;
  const { data: candidats } = await supabase
    .from("contenus")
    .select("id")
    .in("import_statut", ["pending", "running", "failed"])
    .lt("import_tentatives", MAX_ECHECS_CONTENU)
    .or(libre)
    .order("import_tentatives", { ascending: true })
    .order("pertinence_score", { ascending: true, nullsFirst: true })
    .order("created_at")
    .limit(8);

  for (const c of candidats ?? []) {
    const lease = new Date(Date.now() + LEASE_MS).toISOString();
    const { data: claimed } = await supabase
      .from("contenus")
      .update({
        import_statut: "running",
        import_lease_until: lease,
      })
      .eq("id", c.id)
      .in("import_statut", ["pending", "running", "failed"])
      .lt("import_tentatives", MAX_ECHECS_CONTENU)
      .or(libre)
      .select("*")
      .maybeSingle();
    if (claimed) return claimed;
  }
  return null;
}

export interface ImportFileRow {
  id: string;
  post_url: string;
  compte_reference_id: string | null;
  label_ids: string[];
  /** Langue d'origine du TikTok (boost ELO). */
  langue: string | null;
  application_id?: string | null;
  batch_id: string | null;
  statut: string;
  contenu_id: string | null;
  erreur: string | null;
  tentatives: number;
  created_at?: string | null;
}

/** Une URL scrapable est celle d'un post précis, pas celle d'un profil. */
export function estUrlDePost(url: string): boolean {
  return /\/(?:photo|video)\/\d+/.test(url);
}

const LOT_ENQUEUE = 100;

/** Enfile des URLs pour scrape+pipeline serveur (idempotent sur pending/running). */
export async function enqueueImportUrls(
  supabase: Supabase,
  opts: {
    urls: string[];
    compteReferenceId: string | null;
    labelIds?: string[] | null;
    batchId?: string | null;
    /** Langue d'origine — stockée sur chaque ligne import_file. */
    langue?: string | null;
  },
): Promise<{ batchId: string; enqueued: number; skipped: number; invalides: string[] }> {
  const batchId = opts.batchId ?? crypto.randomUUID();
  const langue = normaliserLangue(opts.langue ?? null);
  let enqueued = 0;
  let skipped = 0;
  const invalides: string[] = [];

  // Une URL de profil enfilée comme un post consomme un run Apify, échoue,
  // et brûle ses tentatives jusqu'à mourir en file. Autant la refuser ici.
  const aEnfiler: string[] = [];
  for (const url of opts.urls) {
    if (estUrlDePost(url)) aEnfiler.push(url);
    else invalides.push(url);
  }

  const ligne = (url: string) => ({
    post_url: url,
    compte_reference_id: opts.compteReferenceId,
    label_ids: opts.labelIds ?? [],
    batch_id: batchId,
    langue,
    // `application_id` : défaut de la colonne (Sophia). La file n'est plus
    // partitionnée par application.
    statut: "pending",
  });

  // Par paquets : 230 insertions unitaires approchaient le mur Edge de 150 s.
  // L'index unique est partiel, donc pas d'`on conflict` possible — en cas de
  // doublon dans un paquet, on retombe ligne à ligne pour ne perdre que lui.
  for (let i = 0; i < aEnfiler.length; i += LOT_ENQUEUE) {
    const lot = aEnfiler.slice(i, i + LOT_ENQUEUE);
    const { error } = await supabase.from("import_file").insert(lot.map(ligne));
    if (!error) {
      enqueued += lot.length;
      continue;
    }
    for (const url of lot) {
      const { error: unitaire } = await supabase.from("import_file").insert(ligne(url));
      if (unitaire) skipped += 1;
      else enqueued += 1;
    }
  }

  return { batchId, enqueued, skipped, invalides };
}

export const MAX_TENTATIVES_IMPORT = 5;

/** Statuts qu'un worker peut reprendre — `running` compris si le bail a expiré. */
export const STATUTS_REPRENABLES = ["pending", "failed", "running"] as const;

/**
 * Claim d'une ligne import_file libre.
 *
 * `running` est repris quand le bail a expiré : un worker tué en plein scrape
 * (timeout Edge, redéploiement) laissait sinon sa ligne bloquée à vie — et,
 * l'index unique couvrant `running`, la ré-enfiler était impossible.
 */
export async function claimImportFile(
  supabase: Supabase,
): Promise<ImportFileRow | null> {
  const now = new Date().toISOString();
  const libre = `lease_until.is.null,lease_until.lt."${now}"`;
  const { data: candidats } = await supabase
    .from("import_file")
    .select("id")
    .in("statut", STATUTS_REPRENABLES)
    .lt("tentatives", MAX_TENTATIVES_IMPORT)
    .or(libre)
    .order("created_at")
    .limit(8);

  for (const c of candidats ?? []) {
    const lease = new Date(Date.now() + LEASE_MS).toISOString();
    const { data: claimed } = await supabase
      .from("import_file")
      .update({
        statut: "running",
        lease_until: lease,
        updated_at: now,
      })
      .eq("id", c.id)
      .in("statut", ["pending", "failed", "running"])
      .or(libre)
      .select("*")
      .maybeSingle();
    if (claimed) return claimed as ImportFileRow;
  }
  return null;
}

/**
 * Panne de capacité côté fournisseur, pas défaut du post : budget Apify saturé,
 * quota, ou erreur serveur. Ça se retente — ça ne se compte pas comme un échec.
 */
export function estErreurCapacite(message: string): boolean {
  return (
    /memory-limit-exceeded|rate.?limit|too many requests|quota/i.test(message) ||
    /Apify (?:402|429|5\d\d)\b/.test(message)
  );
}

/** Fenêtre au-delà de laquelle une ligne qui ne fait que se reporter est abandonnée. */
const REPORT_MAX_MS = 12 * 3600_000;
const REPORT_MS = 3 * 60_000;

/** Scrape une URL en file → crée/réouvre le contenu (pipeline ensuite via claimContenu). */
export async function traiterImportFile(
  supabase: Supabase,
  row: ImportFileRow,
): Promise<{ ok: boolean; contenuId?: string; erreur?: string; reporte?: boolean }> {
  try {
    const cree = await importerLien(
      supabase,
      row.post_url,
      row.compte_reference_id,
      row.label_ids?.length ? row.label_ids : null,
      row.langue ?? null,
    );
    await supabase
      .from("import_file")
      .update({
        statut: "done",
        contenu_id: cree.id,
        erreur: null,
        lease_until: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", row.id);
    return { ok: true, contenuId: cree.id };
  } catch (error) {
    const msg = messageErreur(error);
    const depuis = row.created_at ? Date.now() - new Date(row.created_at).getTime() : 0;

    // Un pic de charge sur Apify renvoie 402 « memory limit » sur des posts
    // parfaitement valides. En comptant ça comme un échec, cinq rafales
    // suffisaient à condamner définitivement le slideshow.
    if (estErreurCapacite(msg) && depuis < REPORT_MAX_MS) {
      const report = new Date(Date.now() + REPORT_MS + Math.random() * REPORT_MS);
      await supabase
        .from("import_file")
        .update({
          statut: "pending",
          erreur: `Report (capacité fournisseur) — ${msg}`,
          lease_until: report.toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", row.id);
      return { ok: false, erreur: msg, reporte: true };
    }

    await supabase
      .from("import_file")
      .update({
        statut: "failed",
        erreur: msg,
        tentatives: (row.tentatives ?? 0) + 1,
        lease_until: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", row.id);
    return { ok: false, erreur: msg };
  }
}

/**
 * Relance un import rejeté pour note insuffisante : planche la note au seuil,
 * fait entrer le contenu au rang minimum (C, 1 passage), et remet le pipeline
 * en file (nettoyage → valide).
 */
export async function forcerImportElo(
  supabase: Supabase,
  contenuId: string,
): Promise<{ ok: true; elo: EloRapport; langues: string[] } | { ok: false; erreur: string }> {
  const { data: contenu, error } = await supabase
    .from("contenus")
    .select("*")
    .eq("id", contenuId)
    .maybeSingle();
  if (error) return { ok: false, erreur: error.message };
  if (!contenu) return { ok: false, erreur: "Contenu introuvable" };

  const etape = contenu.import_etape as string | null;
  const statut = contenu.statut as string;
  if (statut !== "rejete" && etape !== "elo_insuffisant") {
    return {
      ok: false,
      erreur: "Forçage réservé aux imports rejetés / sous seuil ELO",
    };
  }

  const slides = (contenu.structure_slides ?? []) as SlideBrut[];
  if (slides.length === 0) {
    return { ok: false, erreur: "Aucune slide — scrape incomplet" };
  }

  const langueSource = (contenu.langue_source as string) || "fr";
  const scoring = await lireScoring(supabase);
  const pisteSource = await lirePisteSource(supabase, contenu.compte_reference_id);
  const eloBase = rapportEloComplet({
    pertinence: Number(contenu.pertinence_score ?? 0),
    vues: contenu.vues_source ?? null,
    langueSource,
    prior: scoring.prior,
    k: scoring.k,
    poidsVues: scoring.poidsVues,
    vuesPlafond: scoring.vuesPlafond,
    pisteSource,
    poidsSource: scoring.poidsSource,
    seuil: scoring.eloSeuil,
  });

  const elo: EloRapport & { pertinences?: PertinencesRapport } = plancherRapportElo(
    eloBase,
    scoring.eloSeuil,
    `FORCÉ manuellement → note plancher = seuil (${scoring.eloSeuil})`,
  );
  const noteForcee = elo.elo;
  const tierForce = elo.tier ?? "C";

  // Remplace les lignes langues éventuelles (souvent absentes si rejet).
  await supabase.from("contenu_langues").delete().eq("contenu_id", contenuId);

  const { error: insErr } = await supabase.from("contenu_langues").insert({
    contenu_id: contenuId,
    langue: langueSource,
    slides: [] as SlideLangue[],
    score: noteForcee,
    nb_passages: 0,
    score_maj_at: new Date().toISOString(),
  });
  if (insErr) return { ok: false, erreur: insErr.message };

  // Tiers par application (0270) : même placement Sophia qu'à l'étape 4 —
  // historique (contenu Sophia seul, ou 0270 absente) inchangé ; partagé :
  // rang depuis la note SOPHIA, planchée au seuil comme la porte ; hors
  // Sophia : pas de rang Sophia.
  let placement: PlacementSophia = { mode: "historique" };
  try {
    if (await schemaMultiAppPret(supabase)) {
      placement = await placementSophiaSousSonde0270(supabase, contenuId);
    }
  } catch (e) {
    return { ok: false, erreur: messageErreur(e) };
  }

  if (placement.mode === "historique") {
    const { error: tierErr } = await supabase
      .from("contenus")
      .update({
        tier: tierForce,
        passages_prevus: passagesPourTier(tierForce),
        tier_maj_at: new Date().toISOString(),
        tier_rapport: {
          origine: "import_force",
          elo: Math.round(noteForcee * 100) / 100,
          seuil: scoring.eloSeuil,
          tier: tierForce,
          passages: passagesPourTier(tierForce),
        },
      })
      .eq("id", contenuId);
    if (tierErr) return { ok: false, erreur: tierErr.message };
  } else if (placement.mode === "partage") {
    const sophia = tierSophiaPartage(placement.scoreSophia, {
      vues: contenu.vues_source ?? null,
      langueSource,
      scoring,
      pisteSource,
    });
    const noteSophia = Math.max(sophia.elo, scoring.eloSeuil);
    const tierSophia = tierImport(noteSophia, scoring.eloSeuil) ?? "C";
    const { error: tierErr } = await supabase
      .from("contenus")
      .update({
        tier: tierSophia,
        passages_prevus: passagesPourTier(tierSophia),
        tier_maj_at: new Date().toISOString(),
        tier_rapport: {
          origine: "import_force",
          elo: Math.round(noteSophia * 100) / 100,
          seuil: scoring.eloSeuil,
          tier: tierSophia,
          passages: passagesPourTier(tierSophia),
          base: "pertinence_sophia",
        },
      })
      .eq("id", contenuId);
    if (tierErr) return { ok: false, erreur: tierErr.message };
  }
  // `hors_sophia` : aucun label ne sert Sophia — le rang Sophia n'est pas
  // posé ; chaque autre application tire son tier de SA note.

  // Deck OCR → langue source (comme après un passage ELO OK).
  const { data: cl } = await supabase
    .from("contenu_langues")
    .select("id, slides")
    .eq("contenu_id", contenuId)
    .eq("langue", langueSource)
    .maybeSingle();
  if (cl) {
    const slidesSource: SlideLangue[] = slides.map((s) => ({
      position: s.position,
      texte_overlay: s.texte_original ?? "",
      position_sophia: false,
    }));
    await supabase.from("contenu_langues").update({ slides: slidesSource }).eq("id", cl.id);
  }

  // Multi-app : le forçage vaut pour chaque application déjà notée. La ligne
  // Sophia garde sa note (l'étape 4 ne recalcule que les lignes sans note, et
  // `import_elo_force_seuil` couvre celles-là). Une ligne d'une AUTRE
  // application sous le seuil est planchée au seuil, comme la note Sophia
  // forcée ci-dessus (`noteStockee`) : son tier d'entrée (0270) en dépend.
  // Forcer passe outre les vues et la piste, PAS le sujet : une ligne d'une
  // autre application sous le seuil de ses labels (PERTINENCE_MIN_HORS_SOPHIA
  // au moins, `label_applications.pertinence_min`) reste hors de son pool.
  if (await schemaMultiAppPret(supabase)) {
    const minimums = await chargerMinimumsPertinence(supabase, contenuId);
    const eligibleParApp = new Map<string, boolean>();
    // Éligibilité posée ligne par ligne (Sophia : toujours ; autres : selon le
    // plancher), jamais « tout à true puis corrigé » : un échec en cours de
    // route ne laisse pas de ligne sous le plancher éligible.
    const { data: notees, error: errN } = await supabase
      .from("contenu_pertinences")
      .select("application_id, note, score")
      .eq("contenu_id", contenuId);
    if (errN) return { ok: false, erreur: errN.message };
    for (
      const l of (notees ?? []) as Array<{
        application_id: string;
        note: number | string | null;
        score: number | string | null;
      }>
    ) {
      const brute = l.note === null || l.note === undefined ? null : Number(l.note);
      const noteForcee = brute === null ? null : noteStockee(brute, l.application_id, scoring.eloSeuil, true);
      const maj: { note?: number; eligible: boolean } = {
        eligible: pertinenceSuffisante(l.application_id, Number(l.score), {
          minimum: minimums.get(l.application_id),
          note: noteForcee,
        }),
      };
      if (brute !== null && noteForcee !== null && noteForcee !== brute) maj.note = noteForcee;
      eligibleParApp.set(l.application_id, maj.eligible);
      const { error: errU } = await supabase
        .from("contenu_pertinences")
        .update({ ...maj, updated_at: new Date().toISOString() })
        .eq("contenu_id", contenuId)
        .eq("application_id", l.application_id);
      if (errU) return { ok: false, erreur: errU.message };
    }
    const avant = (contenu.import_elo_rapport as { pertinences?: PertinencesRapport } | null)
      ?.pertinences;
    const idParSlug = new Map((await chargerApplicationsMoteur(supabase)).map((a) => [a.slug, a.id] as const));
    if (avant && typeof avant === "object") {
      elo.pertinences = Object.fromEntries(
        Object.entries(avant).map(([slug, p]) => [
          slug,
          {
            ...p,
            // Même règle que la ligne : hors Sophia, seuil de ses labels.
            eligible: slug === SLUG_SOPHIA ||
              (eligibleParApp.get(idParSlug.get(slug) ?? "") ??
                pertinenceSuffisante(idParSlug.get(slug) ?? slug, Number(p.score))),
            // Même plancher que la ligne (Sophia : note brute, inchangée).
            ...(slug !== SLUG_SOPHIA && p.note !== null && Number.isFinite(p.note)
              ? { note: Math.max(p.note, scoring.eloSeuil) }
              : {}),
          },
        ]),
      );
    }
  }

  await marquer(supabase, contenuId, {
    statut: "brouillon",
    import_statut: "pending",
    import_etape: "elo",
    import_erreur: null,
    import_tentatives: 0,
    import_lease_until: null,
    import_elo_rapport: elo,
    import_elo_force_seuil: true,
  });

  return { ok: true, elo, langues: [langueSource] };
}

/** Stats d'un batch pour le panneau UI. */
export async function statsImportBatch(
  supabase: Supabase,
  batchId: string,
): Promise<{
  total: number;
  pending: number;
  running: number;
  done: number;
  failed: number;
  contenusPending: number;
  contenusDone: number;
}> {
  // Un batch de rattrapage enfile jusqu'à `SCRAPE_TOUS` URLs PAR compte source,
  // et un rattrapage multi-comptes les partage : ce lot dépasse le plafond
  // PostgREST bien avant qu'on le remarque. Tronqué, il rendait des stats
  // fausses — et c'est sur ces stats que l'UI déclare un import « terminé ».
  // Ancre : `import_file.id` (uuid, clé primaire).
  const list = await lireTout<{ id: string; statut: string; contenu_id: string | null }>(
    `Stats du batch ${batchId}`,
    (curseur, taille) => {
      let q = supabase
        .from("import_file")
        .select("id, statut, contenu_id")
        .eq("batch_id", batchId);
      if (curseur) q = q.gt("id", curseur.id);
      return q.order("id", { ascending: true }).limit(taille);
    },
    { ancre: (r) => r.id },
  );
  const contenuIds = list.map((r) => r.contenu_id).filter(Boolean) as string[];
  let contenusPending = 0;
  let contenusDone = 0;
  if (contenuIds.length > 0) {
    // Un gros rattrapage enfile plusieurs centaines d'URLs dans un même batch.
    const contenus = await lireParLots<
      { id: string; import_statut: string; statut: string; import_etape: string | null }
    >(contenuIds, "Stats du batch", (lot) =>
      supabase
        .from("contenus")
        .select("id, import_statut, statut, import_etape")
        .in("id", lot));
    for (const c of contenus) {
      if (c.import_statut === "done" || c.import_etape === "elo_insuffisant") {
        contenusDone += 1;
      } else {
        contenusPending += 1;
      }
    }
  }
  return {
    total: list.length,
    pending: list.filter((r) => r.statut === "pending").length,
    running: list.filter((r) => r.statut === "running").length,
    done: list.filter((r) => r.statut === "done").length,
    failed: list.filter((r) => r.statut === "failed").length,
    contenusPending,
    contenusDone,
  };
}
