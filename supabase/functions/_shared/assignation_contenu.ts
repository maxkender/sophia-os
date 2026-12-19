import {
  resoudreVisuelsAssignation,
  type SlideStructureManuel,
} from "./creation_manuelle.ts";
import {
  APPLICATION_SOPHIA_SECOURS,
  chargerApplicationsMoteur,
  chargerLiensLabels,
  erreurSchemaAbsent,
  type EtatSchemaMultiApp,
  sonderSchemaMultiApp,
} from "./applications_moteur.ts";
import {
  assurerDeckApplication,
  DELAI_REESSAI_ECHEC_MS,
  positionImageNeutre,
  RAISON_BUDGET,
} from "./deck_application.ts";
import { ecartsDoublons, estEmpreinte, type PostRecent, type Signature } from "./doublons.ts";
import { assurerDeckPourLangue } from "./import_contenu.ts";
import { hashtagsPour } from "./hashtags_langue.ts";
import {
  ECART_MIN_JOURS_AUTRE_APPLICATION,
  FENETRE_REPARTITION_DEFAUT,
  ID_SOPHIA,
  SLUG_SOPHIA,
  applicationsDuLabel,
  applicationsEligiblesCompte,
  applicationsServies,
  choisirApplicationCreneau,
  estLabelSystemeSlug,
  labelsParApplication,
  normaliserParts,
  partsEffectives,
  type ApplicationMoteur,
  type EntreeFenetre,
  type LabelRef,
  type LienLabelApplication,
  type PartsApplications,
} from "./multi_app.ts";
import { LOT_IDS, decouperEnLots, lireParLots, lireTout } from "./lots.ts";
import {
  applicationARemplacer,
  applicationsRemplacant,
  colonnesBleoPassage,
  type LignePlanBleo,
  lirePlanBleoCompte,
  lirePlanBleoJour,
  lireRemplacantsBleo,
  type PlanBleoJour,
  prochaineLignePlan,
} from "./bleo_plan.ts";
import { avecMentionPublicite } from "./mention_publicite.ts";
import { mapPool } from "./parallel.ts";
import { contenusLivresHorsApplication, contenusLivresHorsLangue } from "./pods.ts";
import { compteBloque, posteursEnRouge } from "./recrues_bloquees.ts";
import { messageErreur, secretCronConnu, serviceClient } from "./supabase.ts";
import {
  BANDES_AVANT_DERNIER_RECOURS,
  bandesDeTirage,
  estTier,
  programmerRappels,
  type RappelsResultat,
  type Tier,
} from "./tierlist.ts";
import {
  lireEtatsTierApplication,
  sonderSchemaTiersApplication,
  TABLE_TIERS_APPLICATION,
} from "./tiers_application.ts";
import {
  appliquerFaceSwapUgcPost,
  chargerPersonaUgc,
} from "./ugc_face_swap.ts";

/** Comptes traités en parallèle. Gemini (trad + Sophia) est dans assurerDeck —
 *  trop large → 429 ; trop petit → assignation lente. */
const LARGEUR_ASSIGNATION = 6;

export { LOT_IDS, lireParLots };

/** Par invocation drain : assez petit pour finir avant timeout Edge / cron. */
const DRAIN_BATCH = 8;
/** 16/11 : 40 tours × 8 = 320 comptes au plus par chaîne. Avec 489 comptes prêts, le run de minuit
 *  s'arrêtait à 320 et les autres attendaient le rattrapage de 5 h (« pas de posts ce matin »).
 *  150 tours = 1 200 comptes. Un incident durable s'éteint toujours seul (tours en échec en quelques ms). */
const DRAIN_MAX_CHAIN = 150;

/**
 * Contenus essayés pour UN créneau d'une application autre que Sophia avant de
 * le replier sur Sophia. Chaque essai peut cuire un deck (appel modèle) : trois
 * suffisent à passer un contenu dont la base est polluée, sans transformer un
 * placement cassé (prompt manquant) en dizaines d'appels par compte.
 */
const ESSAIS_DECK_APPLICATION = 3;

/**
 * Budget d'un lot du drain pour CUIRE des decks d'autres applications
 * (traduction + jusqu'à 4 essais de placement, ~60 s au pire par contenu).
 * Passé ce délai, les créneaux non-Sophia du lot se replient d'office sur
 * Sophia (motif `budget`) : une invocation tuée avant `kickAssignationDrain`
 * arrêterait la chaîne de la nuit, comptes 100 % Sophia compris. Les decks
 * Sophia, eux, ne sont jamais bornés — comme avant.
 */
export const BUDGET_DECKS_APPLICATION_MS = 60_000;

/**
 * Au-delà de l'échéance de démarrage, une cuisson déjà lancée a encore ce délai
 * pour finir son étape en cours ; elle s'arrête ensuite avant la suivante. Le
 * pire cas reste ainsi bien sous le mur de 150 s d'une invocation, journal du
 * lot et relance de la chaîne compris.
 */
const MARGE_CUISSON_MS = 30_000;

/**
 * Échecs de cuisson (`deck_echec`) d'une même application × langue dans un
 * lot au-delà desquels on cesse d'essayer pour le reste du lot : une panne
 * systémique (prompt cassé, modèle lent) n'est payée qu'une fois par lot, pas
 * une fois par compte.
 */
const ECHECS_DECK_PAR_LOT = 3;

/**
 * Cuisson des decks, derrière un objet pour que les tests de la boucle
 * d'assignation puissent la remplacer : les deux chemins appellent un modèle
 * (traduction, placement). En prod, rien ne les touche.
 */
export const decksAssignation = {
  sophia: assurerDeckPourLangue,
  application: assurerDeckApplication,
};

export type Supabase = ReturnType<typeof serviceClient>;

export interface AssignationReglages {
  postsParJour: number;
  /** Passages offerts à un contenu en D repêché quand le pool ne suffit pas. */
  repechagePassages: number;
  /**
   * Jours minimum avant qu'un contenu puisse repasser sur le MÊME compte.
   * 0 rend exactement le comportement d'avant 0271.
   */
  ecartMinMemeContenu: number;
  /**
   * Jours pendant lesquels un compte ne reçoit pas un AUTRE contenu à la même
   * accroche ou à la même image de couverture (28/10, `doublons.ts`) : relégué
   * en dernier recours, comme un contenu posté récemment. Absent ou 0 : règle
   * éteinte, aucune lecture de plus.
   */
  ecartMinMemeAccroche?: number;
}

export async function chargerAssignationReglages(
  supabase: Supabase,
): Promise<AssignationReglages> {
  // Lecture non bornée ASSUMÉE. `reglages` est la table de configuration du
  // dépôt : une ligne par clé (`frequence`, `tierlist`, …), une dizaine au
  // total, et elle ne grossit que quand un humain ajoute un réglage. Elle ne
  // peut pas approcher les 1000 lignes du plafond PostgREST, donc le garde-fou
  // de complétude restera muet dessus. Si un jour il lève ici, c'est que
  // `reglages` a changé de nature (log ? historique ?) : la réponse sera alors
  // un `.eq("cle", …)` par réglage lu, pas un `.limit()` qui masquerait la
  // troncature. À noter pour ce jour-là : cet appel est fait AVANT la boucle par
  // compte de `assignerDrainLot` / `assignerTousComptes`, donc hors de leur
  // try/catch par compte — un jet ici emporte le lot entier, pas un créateur.
  // Ce n'est plus la fin de la nuit pour autant : le drain relance la génération
  // suivante et le cron de 4 h repasse.
  //
  // L'ERREUR EST RELUE, et le jet est le bon comportement depuis que le drain
  // relance la génération suivante et que les étapes de minuit sont isolées.
  // Avant, `data` nul sur un 502 rendait une Map vide : les défauts du fichier
  // prenaient le relais et toute la flotte passait à 1 post/jour au lieu de 2,
  // sans une ligne de log — une nuit à moitié vide qui ressemble à une nuit
  // normale. C'est la confusion « échec vs vide » qui a motivé ce chantier, et
  // ici elle se paie en posts pour tout le monde.
  const { data, error } = await supabase.from("reglages").select("cle, valeur");
  if (error) {
    throw new Error(`lecture des réglages d'assignation : ${error.message}`);
  }
  const map = new Map((data ?? []).map((r) => [r.cle, r.valeur]));
  const frequence = (map.get("frequence") ?? { posts_par_jour: 1 }) as {
    posts_par_jour?: number;
  };
  const tierlist = (map.get("tierlist") ?? {}) as Record<string, number>;
  return {
    postsParJour: Math.min(3, Math.max(1, frequence.posts_par_jour ?? 1)),
    repechagePassages: Math.max(1, tierlist.repechage_passages ?? 1),
    ecartMinMemeContenu: Math.max(0, tierlist.ecart_min_meme_contenu ?? 14),
    ecartMinMemeAccroche: Math.max(0, tierlist.ecart_min_meme_accroche ?? 10),
  };
}

interface Candidat {
  contenuId: string;
  tier: Tier;
  /** Cycle de requalification en cours — estampillé sur le passage créé. */
  tierCycle: number;
  /** Passages encore à effectuer sur ce cycle. */
  restants: number;
  /** Repêché depuis la D-tier pour combler le pool du jour. */
  repeche: boolean;
  slides: unknown;
  musique_url: string | null;
  musique_titre: string | null;
  musique_plateforme: string | null;
  dejaPoste: boolean;
  /** Posté sur CE compte à moins de `ecartMinMemeContenu` jours du jour visé. */
  posteRecemment: boolean;
  /** Jours jusqu'au passage de ce contenu le PLUS PROCHE du jour visé, sur ce compte. */
  ecartDepuisDernier: number | null;
  derniereDate: string | null;
}

export interface ContenuCandidat {
  id: string;
  musique_url: string | null;
  musique_titre: string | null;
  musique_plateforme: string | null;
  ugc_compatible: boolean | null;
  /** Accroche normalisée (fonction `empreintes`) ; absente : rien à comparer. */
  accroche_norm?: string | null;
  /** Empreinte de l'image de couverture (fonction `empreintes`). */
  couverture_empreinte?: string | null;
}

/* -------------------------------------------------------------------------
 * Mémo de RUN : le mapping label → contenus est invariant, sa lecture ne l'est pas.
 *
 * La boucle de pioche de `assignerCompteJour` appelle `choisirContenu` jusqu'à
 * `manquants + 8` fois par compte, et chaque appel repartait de zéro : lecture
 * de `comptes` pour l'application, puis `contenuIdsDesLabels`, puis le pool des
 * `contenus` prêts. Rien de tout cela ne bouge pendant le run — ni les liens
 * `contenu_labels`, ni `statut` / `import_statut` / `ugc_compatible` /
 * `application_id` des contenus —, et on le repayait pourtant à chaque
 * tentative, sur 131 comptes.
 *
 * Ce coût vient d'AUGMENTER. `contenuIdsDesLabels` pagine désormais LABEL PAR
 * LABEL pour ne plus se faire rogner à `max-rows` : là où l'ancienne version
 * tirait une requête pour tous les labels du compte, il en faut maintenant au
 * moins une par label. Le correctif de la troncature muette aurait donc, sans
 * ce mémo, payé sa justesse en allers-retours — dans la fonction dont le mode
 * de panne documenté est précisément le timeout à 280 s.
 *
 * DURÉE DE VIE : l'invocation d'Edge Function en cours, et rien de plus. Le
 * mémo est un OBJET, créé par `assignerDrainLot` / `assignerTousComptes` (ou, à
 * défaut, par `assignerCompteJour` pour son seul compte) et passé de main en
 * main. Surtout pas un `const cache = new Map()` au niveau module : une Edge
 * Function réutilise son isolat d'une invocation à l'autre, un cache de module
 * survivrait donc au run et servirait un pool périmé au suivant — un contenu
 * importé ou labellisé entre les deux resterait invisible jusqu'au prochain
 * redémarrage de l'isolat, c'est-à-dire de façon imprévisible. On accepte en
 * revanche de ne pas voir un import qui se termine PENDANT le run (≤ 280 s) :
 * c'est la contrepartie assumée, et le run suivant le verra.
 *
 * Ce qui n'est délibérément PAS mémoïsé : `contenu_tier_etat` et l'historique
 * `passages`. Ceux-là bougent à chaque passage créé (`restants` tombe, un
 * contenu doit sortir du pool du jour, y compris pour les comptes traités en
 * parallèle par `mapPool`). Les mémoïser changerait la politique d'assignation
 * et pas seulement son coût — ce n'est pas le chantier.
 *
 * MULTI-APPLICATIONS. Le mémo porte aussi ce que le multi-app lit une fois par
 * run : la sonde du schéma 0256 (une réponse pour TOUT le run, pas une par
 * compte — deux comptes d'un même lot ne doivent pas voir deux schémas si la
 * migration passe au milieu), les applications, les liens label → application
 * par ensemble de labels, et les ensembles de pertinence / decks inéligibles.
 * Ces derniers ne bougent qu'à l'import ou à la révocation, pas à chaque
 * passage : même statut que le mapping label → contenus.
 *
 * L'ancienne entrée `application` (compte → `comptes.application_id`) a
 * disparu avec le partitionnement des contenus par application : la colonne
 * reste en base (figée à Sophia, lue par les bundles figés), le pool ne la lit
 * plus.
 * ---------------------------------------------------------------------- */

/** Mémo porté explicitement pendant un run d'assignation. Voir le bloc ci-dessus. */
export interface MemoAssignation {
  /** clé labels → ids de contenus portant au moins un de ces labels. */
  labels: Map<string, Promise<string[]>>;
  /** clé labels+ugc → contenus prêts (hors règles d'application). */
  pool: Map<string, Promise<ContenuCandidat[]>>;
  /**
   * « schema » → état de la migration 0256 (une sonde par run) ; « tiers0270 »
   * → état de la migration 0270 (tiers par application), sondée seulement pour
   * un compte qui demande une autre application que Sophia.
   */
  schema: Map<string, Promise<EtatSchemaMultiApp>>;
  /** « applications » → applications du moteur (table minuscule). */
  applications: Map<string, Promise<ApplicationMoteur[]>>;
  /** clé labels → liens label_applications de ces labels. */
  liens: Map<string, Promise<LienLabelApplication[]>>;
  /**
   * application_id → ensemble de contenus. Sophia : les contenus EXCLUS (ligne
   * explicite non éligible). Autres : les contenus ÉLIGIBLES (ligne requise).
   */
  pertinences: Map<string, Promise<Set<string>>>;
  /** application_id::langue → contenus dont le deck est `ineligible`. */
  decksIneligibles: Map<string, Promise<Set<string>>>;
  /** application_id::langue → échecs de cuisson dans ce lot. */
  echecsDeck: Map<string, number>;
  /**
   * contenu_id → accroche et empreinte de couverture, pour les contenus que
   * les comptes ont postés récemment hors de leur pool (`doublonsRecents`).
   * Écrites par la fonction `empreintes`, elles ne bougent pas pendant le run.
   */
  signatures?: Map<string, Signature>;
  /**
   * jour → plan BLEO à suivre (mode `actif` et run officiel du jour), lu une
   * fois par lot ; `null` : pas de plan, l'assignation reste celle d'avant.
   */
  bleo?: Map<string, Promise<PlanBleoJour | null>>;
}

export function creerMemoAssignation(): MemoAssignation {
  return {
    labels: new Map(),
    pool: new Map(),
    schema: new Map(),
    applications: new Map(),
    liens: new Map(),
    pertinences: new Map(),
    decksIneligibles: new Map(),
    echecsDeck: new Map(),
    signatures: new Map(),
    bleo: new Map(),
  };
}

/**
 * Clé d'un ensemble de labels : dédupliquée et TRIÉE.
 *
 * Deux comptes qui portent les mêmes labels dans un ordre différent doivent
 * partager l'entrée — sinon le mémo rate justement le cas qui le rend utile,
 * la flotte étant taguée avec une poignée de labels partagés.
 */
function cleLabels(labelIds: string[]): string {
  return [...new Set(labelIds)].sort().join("|");
}

/**
 * Mémoïse une LECTURE, pas une valeur : on range la promesse tout de suite,
 * donc deux comptes traités en parallèle par `mapPool` partagent le même
 * aller-retour au lieu d'en lancer deux.
 *
 * Un ÉCHEC n'est jamais conservé. Une erreur réseau transitoire sur un label
 * resterait sinon collée au mémo pour tout le reste du run et ferait échouer
 * tous les comptes qui partagent ce label : on transformerait une lecture ratée
 * en famine de flotte, exactement ce qu'on cherche à éviter. La prochaine
 * demande relit.
 */
function memoiser<T>(
  cache: Map<string, Promise<T>>,
  cle: string,
  produire: () => Promise<T>,
): Promise<T> {
  const dejaLa = cache.get(cle);
  if (dejaLa) return dejaLa;
  const promesse = produire();
  cache.set(cle, promesse);
  promesse.catch(() => {
    if (cache.get(cle) === promesse) cache.delete(cle);
  });
  return promesse;
}

/** PostgREST rend l'embed `posts(...)` en objet ou en tableau selon la relation. */
type PostLie = { est_test?: boolean | null } | Array<{ est_test?: boolean | null }> | null;

function estPassageDeTest(posts: PostLie | undefined): boolean {
  if (!posts) return false;
  const p = Array.isArray(posts) ? posts[0] : posts;
  return Boolean(p?.est_test);
}

interface PassageHisto {
  /** Ancre de pagination : uuid unique sur toute la table (voir lireHistoriquePassages). */
  id: string;
  contenu_id: string;
  date_publication_prevue: string | null;
  posts?: PostLie;
  /** Lu seulement sur le chemin multi-app (colonne 0256) : écart entre applications. */
  application_id?: string | null;
}

/**
 * Tirage au hasard dans une bande du pool.
 *
 * Plus de softmax sur un score : c'est le nombre de passages du rang tierlist
 * qui décide de la fréquence d'un contenu (D 0 · C 1 · B 2 · A 4 · S 8 · S+ 16).
 * À l'intérieur d'une bande de tirage, tout le monde a la même chance — c'est
 * `bandesDeTirage` qui ordonne les bandes (B+ avant le bas de tierlist).
 */
export function tirerAuHasard<T>(candidats: T[]): T | null {
  if (candidats.length === 0) return null;
  return candidats[Math.floor(Math.random() * candidats.length)];
}

export interface QuotaBaisse {
  avant: number;
  apres: number;
  /** Diagnostic pool qui a déclenché la baisse. */
  raison: string;
}

/**
 * Pourquoi un créneau demandé pour une application autre que Sophia est parti
 * sur Sophia. Écrit tel quel dans `passages.repli_motif`.
 */
export type MotifRepli = "reserve_vide" | "deck_ineligible" | "deck_echec" | "budget";

/** Un créneau replié sur Sophia : l'application visée (slug) et le motif. */
export interface RepliCreneau {
  visee: string;
  motif: MotifRepli;
}

export interface AssignationCompteDetail {
  ids: string[];
  /** Motif si rien (ou pas assez) n'a pu être créé — pour l'UI admin. */
  raison?: string;
  /** Quota posts_par_jour baissé pour coller au pool disponible. */
  quotaBaisse?: QuotaBaisse;
  /** Créneaux repliés sur Sophia (multi-app) ; absent s'il n'y en a aucun. */
  replis?: RepliCreneau[];
  /**
   * Compte qu'aucun repli ne peut servir (ses labels ne servent pas Sophia et
   * son application est inactive, hors langue ou à sec). Le drain l'écarte de
   * la suite de la chaîne : sinon, resté sous quota sans erreur, il reviendrait
   * en tête de chaque lot et affamerait le reste de la flotte. Pas posé quand
   * seul le budget de cuisson du lot a manqué : un lot suivant le reprend.
   */
  nonServable?: boolean;
}

/** Options d'assignation (test admin = posts invisibles + rollback). */
export interface AssignationOpts {
  forcer?: boolean;
  /** Posts `est_test` — hors calendriers créateurs. */
  test?: boolean;
  /** Ignore le budget de passages tierlist (mode test admin). */
  ignorerTierlist?: boolean;
  /** Ignore `warmup_ends_at` (compte hors process OK). */
  ignorerWarmup?: boolean;
  /**
   * BLEO : suit le plan du tirage même quand `bleo.mode` n'est pas `actif`
   * (répétition de la bascule par l'assignation à blanc, rien n'est écrit).
   */
  suivrePlanBleo?: boolean;
  /** Logs progression (stream NDJSON / UI test). */
  onLog?: (detail: string) => void;
  /**
   * Contenus à écarter de ce tirage (recharge créateur). Le slideshow reste
   * valide pour le reste de la flotte — on ne le ressert juste pas tout de
   * suite au créateur qui vient de le refuser.
   */
  exclureContenus?: string[];
  /**
   * Slug de l'application à servir pour ces créneaux, au lieu de la répartition
   * (recharge d'un post révoqué : on refait un post de la MÊME application).
   * Toujours soumis à l'éligibilité du compte, et au repli sur Sophia. Avec
   * une répartition explicite, ignorée si elle n'y a pas de part effective
   * (le créneau suit alors la répartition), et le repli Sophia n'existe que
   * si Sophia y garde une part.
   */
  applicationImposee?: string | null;
  /**
   * Échéance (epoch ms) au-delà de laquelle on ne CUIT plus de deck d'une autre
   * application : ses créneaux se replient sur Sophia (motif `budget`). Posée
   * par le drain ; absente ailleurs (pas de borne, comme avant).
   */
  echeance?: number;
}

/**
 * Matérialisation ratée = passage sans `post_id` + post sans slides.
 * Sans purge, le quota compte ces passages et le Planning affiche des
 * slideshows « assignés » vides.
 */
async function purgerAssignationIncomplete(
  supabase: Supabase,
  compteId: string,
  jour: string,
): Promise<void> {
  // Toutes les lectures de cette fonction sont bornées par la clé métier
  // (UN compte, UN jour) : le quota est de 1 à 3 posts, les coquilles
  // s'ajoutent à la marge. Structurellement hors d'atteinte du plafond de 1000,
  // et ce ne sont pas des relations many-to-one — pas de pagination ici.
  const { data: orphelins } = await supabase
    .from("passages")
    .select("id")
    .eq("compte_id", compteId)
    .eq("date_publication_prevue", jour)
    .is("post_id", null);
  for (const o of orphelins ?? []) {
    await supabase.from("passages").delete().eq("id", o.id);
  }

  const { data: posts } = await supabase
    .from("posts")
    .select("id")
    .eq("compte_id", compteId)
    .eq("date_publication_prevue", jour)
    .eq("est_test", false)
    .in("statut", ["brouillon", "assigne"]);
  for (const p of posts ?? []) {
    const { count } = await supabase
      .from("post_slides")
      .select("id", { count: "exact", head: true })
      .eq("post_id", p.id);
    if ((count ?? 0) > 0) continue;
    const { data: lie } = await supabase
      .from("passages")
      .select("id")
      .eq("post_id", p.id)
      .maybeSingle();
    if (!lie) {
      await supabase.from("posts").delete().eq("id", p.id);
    }
  }
}

/**
 * Assignation v-next pour un compte : labels ∩, score langue, top-K,
 * pénalité saturation, non-écrasement, fallbacks.
 */
// deno-lint-ignore no-explicit-any
export async function assignerCompteJour(
  supabase: Supabase,
  compte: any,
  jour: string,
  reglages: AssignationReglages,
  opts: AssignationOpts | boolean = {},
  // Mémo du run, fourni par `assignerDrainLot` / `assignerTousComptes` pour que
  // les comptes d'un même lot partagent le mapping label → contenus. Absent (appel
  // direct), on en crée un pour ce compte : la boucle de pioche en profite quand
  // même, ce qui est le gros du gain.
  memo: MemoAssignation = creerMemoAssignation(),
): Promise<AssignationCompteDetail> {
  const o: AssignationOpts = typeof opts === "boolean" ? { forcer: opts } : (opts ?? {});
  const forcer = Boolean(o.forcer);
  const estTest = Boolean(o.test);
  const ignorerTierlist = Boolean(o.ignorerTierlist ?? estTest);
  const log = (detail: string) => {
    try {
      o.onLog?.(detail);
    } catch {
      // ignore
    }
  };

  const brut = Number(compte.posts_par_jour ?? reglages.postsParJour ?? 1);
  // Toujours 1–3 : un compte actif doit TOUJOURS viser au moins 1 post/jour.
  // (L'ancien fallback « pool mince → 0 » est interdit.)
  const quota = !Number.isFinite(brut) ? 1 : Math.min(3, Math.max(1, Math.round(brut)));
  const langue: string = compte.langue ?? "fr";
  const ugcv = Boolean(compte.ugcv);
  const ugcAi = Boolean(compte.ugc_ai) && !ugcv;
  const ugcPersonaId = (compte.ugc_persona_id as string | null) ?? null;
  const nomCompte =
    (compte.persona_nom as string | null) ??
    (compte.handle_tiktok as string | null) ??
    String(compte.id).slice(0, 8);

  if (compte.type_compte === "cm") {
    log(`Compte ${nomCompte} · CM — skip assignation slideshow`);
    return {
      ids: [],
      raison: "Compte CM — hors assignation slideshow (vidéo papier).",
    };
  }

  // Compte UGCV (label manuel, 0661) : jamais de slideshow, l'admin y pose
  // lui-même ses posts vidéo.
  if (ugcv) {
    log(`Compte ${nomCompte} · UGCV — skip assignation slideshow`);
    return {
      ids: [],
      raison: "Compte UGCV — posts vidéo posés à la main, hors assignation slideshow.",
    };
  }

  // Compte du pod 3 (vidéos uniquement) : jamais de slideshow, ses vidéos
  // arrivent par pod_videos.
  if (compte.videos_uniquement) {
    log(`Compte ${nomCompte} · vidéos uniquement (pod 3) — skip assignation slideshow`);
    return {
      ids: [],
      raison: "Compte vidéos uniquement (pod 3) — hors assignation slideshow.",
    };
  }

  // Soigne les comptes restés à 0 après l'ancien fallback.
  if (!estTest && Number.isFinite(brut) && brut <= 0) {
    const { error: errHeal } = await supabase
      .from("comptes")
      .update({ posts_par_jour: 1 })
      .eq("id", compte.id);
    if (!errHeal) log(`Compte ${nomCompte} · quota 0→1 (plancher obligatoire)`);
  }

  log(`Compte ${nomCompte} · langue=${langue} · quota=${quota}${ugcAi ? " · UGC" : ""}${estTest ? " · test" : ""}`);

  if (ugcAi && !ugcPersonaId) {
    log("Échec : compte UGC sans persona");
    return {
      ids: [],
      raison:
        "Compte UGC AI sans persona — assigne un persona UGC (4 angles) sur le créateur.",
    };
  }

  // Purge les coquilles legacy recycle/remanie/nouveau du jour (non publiées,
  // sans passage) — sinon « Assigner » empile du Recyclé à côté du v-next.
  // Comme `purgerAssignationIncomplete` : UN compte, UN jour — bornée par le
  // quota (1–3) plus les coquilles legacy. Le plafond de 1000 est hors sujet.
  if (!forcer && !estTest) {
    const { data: legacy } = await supabase
      .from("posts")
      .select("id, type, statut")
      .eq("compte_id", compte.id)
      .eq("date_publication_prevue", jour)
      .eq("est_test", false)
      .in("type", ["recycle", "remanie", "nouveau"])
      .in("statut", ["brouillon", "assigne"]);
    for (const lp of legacy ?? []) {
      const { data: lie } = await supabase
        .from("passages")
        .select("id")
        .eq("post_id", lp.id)
        .maybeSingle();
      if (!lie) {
        await supabase.from("posts").delete().eq("id", lp.id);
      }
    }
  }

  // Toujours : passages orphelins / posts sans slides ne doivent pas
  // bloquer le quota ni apparaître comme « assignés ».
  if (!estTest) {
    await purgerAssignationIncomplete(supabase, compte.id as string, jour);
  }

  // Quota prod / test séparés : les posts `est_test` n'entrent pas dans le
  // calendrier ni le quota de minuit réel. Bornée elle aussi par (compte, jour).
  const { data: existants } = await supabase
    .from("passages")
    .select("id, contenu_id, posts!inner(est_test)")
    .eq("compte_id", compte.id)
    .eq("date_publication_prevue", jour)
    .eq("posts.est_test", estTest);

  const dejaLa = existants?.length ?? 0;
  // Les contenus déjà posés ce jour sur ce compte : ni le plan BLEO ni la
  // tierlist ne les reprennent (rattrapage du 2/11 : le créneau 1 du plan,
  // déjà posé la nuit, avait été resservi à 309 comptes).
  const contenusDuJour = (existants ?? [])
    .map((e: { contenu_id?: string | null }) => e.contenu_id)
    .filter((c): c is string => typeof c === "string");
  // Non-écrasement : on ne touche pas aux passages déjà là, on complète
  // seulement jusqu'au quota (1–3) du compte.
  const manquants = forcer ? 1 : Math.max(0, quota - dejaLa);
  log(`Passages déjà là : ${dejaLa}/${quota} → à créer : ${manquants}`);
  if (manquants <= 0) {
    return { ids: [], raison: `Quota déjà rempli (${dejaLa}/${quota} passage(s) ce jour).` };
  }

  // Bornée par le nombre de labels du dépôt (9 en base) : un compte ne peut pas
  // en porter plus, la table n'a qu'une ligne par couple (compte, label).
  // Le slug vient avec, dans la MÊME requête : il sert à écarter les labels
  // système (hook) du calcul labels → applications.
  const { data: labelsCompte } = await supabase
    .from("compte_labels")
    .select("label_id, labels(nom, slug)")
    .eq("compte_id", compte.id);
  const labelIds = (labelsCompte ?? []).map((l) => l.label_id as string);
  // deno-lint-ignore no-explicit-any
  const labelNoms = (labelsCompte ?? [])
    .map((l: any) => l.labels?.nom as string | undefined)
    .filter(Boolean) as string[];
  type LabelLu = { slug?: string | null; nom?: string | null };
  const labelRefs: LabelRef[] = (labelsCompte ?? []).map((l) => {
    const brut = (l as { labels?: LabelLu | LabelLu[] | null }).labels;
    const ref = Array.isArray(brut) ? brut[0] : brut;
    return { id: l.label_id as string, slug: ref?.slug ?? null, nom: ref?.nom ?? null };
  });
  // Sans labels : impossible d'intersecter → baisse le quota à ce qui est déjà là.
  if (labelIds.length === 0) {
    log("Échec : aucun label sur le compte");
    const diag =
      "Aucun label sur ce compte — ajoute un label (Bibliothèque / Compte) pour piocher.";
    const quotaBaisse = await baisserQuotaSiBesoin(
      supabase,
      compte.id as string,
      quota,
      dejaLa,
      diag,
      estTest,
      forcer,
      log,
    );
    return {
      ids: [],
      raison: quotaBaisse
        ? `Lowered quota ${quotaBaisse.avant}→${quotaBaisse.apres} — ${diag}`
        : diag,
      quotaBaisse,
    };
  }
  log(`Labels : ${labelNoms.length ? labelNoms.join(", ") : `${labelIds.length} id(s)`}`);

  // Multi-applications : quelles applications ce compte peut promouvoir, dans
  // quelles parts, et où en est sa fenêtre glissante. Sans 0256, ou pour un
  // compte 100 % Sophia (le cas de TOUTE la flotte au déploiement), on reste
  // sur le chemin d'aujourd'hui : pas de fenêtre lue, pas de colonne nouvelle
  // écrite, mêmes labels, même pool.
  const repartition = await preparerRepartition(
    supabase,
    {
      compteId: compte.id as string,
      jour,
      langue,
      ugcAi,
      labelIds,
      labelRefs,
      partsBrutes: compte.parts_applications,
      imposee: o.applicationImposee ?? null,
    },
    memo,
  );
  const labelsSophia = repartition.labelsSophia;
  const setSophia = new Set(labelsSophia);
  // Mêmes noms, même ordre que `labelNoms` quand tous les labels servent
  // Sophia : le diagnostic (et donc la baisse de quota) reste au mot près. Sans
  // 0256, c'est `labelNoms` lui-même.
  const nomsSophia = labelsSophia === labelIds ? labelNoms : labelRefs
    .filter((r) => setSophia.has(r.id))
    .map((r) => r.nom ?? undefined)
    .filter(Boolean) as string[];
  if (repartition.multi) {
    log(
      `Répartition : ${Object.entries(repartition.parts).map(([s, p]) => `${s} ${Math.round(p)} %`).join(" · ")}` +
        ` · fenêtre ${repartition.fenetre.map((e) => e.application).join(",") || "vide"}`,
    );
  }

  const crees: string[] = [];
  /** Créneaux repliés sur Sophia (passages créés seulement). */
  const replis: RepliCreneau[] = [];
  /**
   * Application → motif, dès qu'un créneau s'est replié. Les créneaux suivants
   * du compte se replient sans relire ni recuire : la réserve ne se remplit pas
   * en cours de run, et chaque essai de deck peut coûter un appel modèle.
   */
  const appsRepliees = new Map<string, MotifRepli>();
  /**
   * Application → dernière raison de deck refusé ou raté (deck.raison). La
   * raison d'un compte non servable la cite : « deck_echec » couvre aussi bien
   * un prompt manquant qu'un 429 de traduction ou une panne réseau.
   */
  const detailsRepli = new Map<string, string>();

  // Tiers PAR APPLICATION (0270). Une autre application que Sophia tire dans
  // SON budget (`contenu_application_tier_etat`), jamais dans celui de Sophia.
  // Le code part au merge, 0270 se passe à la main : on sonde, une fois par
  // lot, et SEULEMENT pour un compte qui peut demander une autre application —
  // un compte 100 % Sophia (toute la flotte aujourd'hui) ne passe jamais ici.
  // Sonde AVANT la boucle, donc avant toute création de passage :
  //   - illisible : le compte lève et sera rejoué (pas de nonServable, pas de
  //     baisse de quota) — même règle que la sonde 0256 ;
  //   - absente : aucune autre application n'est servie, ses créneaux partent
  //     sur Sophia (`reserve_vide`, raison citant 0270).
  if (repartition.multi && repartition.eligibles.some((a) => a.id !== ID_SOPHIA)) {
    const sondeTiers = memoiser(memo.schema, "tiers0270", () => sonderSchemaTiersApplication(supabase));
    const etatTiers = await sondeTiers;
    if (etatTiers === "illisible") {
      // Comme « schema » : une lecture ratée n'est pas un état, le compte
      // suivant du lot resonde.
      if (memo.schema.get("tiers0270") === sondeTiers) memo.schema.delete("tiers0270");
      throw new Error("[multi-app] sonde 0270 (tiers par application) illisible — compte à rejouer");
    }
    if (etatTiers === "absent") {
      for (const app of repartition.eligibles) {
        if (app.id === ID_SOPHIA) continue;
        appsRepliees.set(app.id, "reserve_vide");
        detailsRepli.set(app.id, "tiers par application indisponibles (migration 0270 non appliquée)");
      }
      log("Tiers par application (0270) absents — aucune autre application servie, repli Sophia");
    }
  }

  // BLEO (bascule du 2/11) : en mode `actif`, chaque créneau suit le plan du
  // tirage de 14 h ; un créneau hors plan est servi par un remplaçant BLEO
  // (D49), puis seulement par la tierlist. Hors test et hors UGC (le tirage ne
  // connaît pas les personas). Une lecture ratée n'arrête jamais l'assignation :
  // on reste sur la tierlist.
  let planJour: PlanBleoJour | null = null;
  let planCompte: LignePlanBleo[] = [];
  if (!estTest && !ugcAi) {
    const cache = memo.bleo ?? (memo.bleo = new Map());
    planJour = await memoiser(cache, jour, () =>
      lirePlanBleoJour(supabase, jour, { forcer: Boolean(o.suivrePlanBleo) }).catch((e) => {
        console.error(`[bleo] plan du ${jour} illisible, assignation tierlist — ${e instanceof Error ? e.message : String(e)}`);
        return null;
      })
    );
    if (planJour) {
      try {
        planCompte = await lirePlanBleoCompte(supabase, planJour, compte.id as string);
      } catch (e) {
        log(`Plan BLEO illisible pour ce compte (${e instanceof Error ? e.message : String(e)}) — tierlist`);
      }
      log(`BLEO actif : ${planCompte.length} créneau(x) au plan pour ce compte`);
    }
  }
  /** Le plan du compte tel que lu (planCompte se consomme créneau par créneau). */
  const planCompteInitial: ReadonlyArray<LignePlanBleo> = [...planCompte];

  /** Contenu IDs déjà pris / exclus cette session (choisirContenu filtre dessus). */
  const contenusSession: string[] = [...(o.exclureContenus ?? []), ...contenusDuJour];
  const maxTentatives = manquants + 8;
  const finir = (detail: AssignationCompteDetail): AssignationCompteDetail =>
    replis.length > 0 ? { ...detail, replis } : detail;

  /**
   * Un créneau d'une application autre que Sophia : jusqu'à
   * ESSAIS_DECK_APPLICATION contenus de SA réserve, chacun avec SON deck. Rend
   * le motif du repli si aucun ne passe — l'appelant bascule alors le créneau
   * sur Sophia, AVANT la branche « pool trop mince » : une réserve Unswipe vide
   * ne doit jamais baisser le quota d'un compte (décision persistante) alors
   * que Sophia peut encore le servir.
   */
  const piocherPourApplication = async (
    app: ApplicationMoteur,
  ): Promise<
    | { choisi: Candidat; slides: SlideLangue[]; hashtags: string }
    | { motif: MotifRepli; detail?: string }
  > => {
    const labelsApp = repartition.parApp.get(app.id) ?? [];
    const cleEchecs = `${app.id}::${langue}`;
    let motif: MotifRepli = "reserve_vide";
    /** Raison du dernier deck refusé ou raté de ce créneau. */
    let detail: string | undefined;
    for (let essai = 0; essai < ESSAIS_DECK_APPLICATION; essai += 1) {
      if (o.echeance !== undefined && Date.now() > o.echeance) {
        log(`Budget de cuisson ${app.nom} du lot épuisé — repli Sophia`);
        return essai === 0 ? { motif: "budget" } : { motif, detail };
      }
      if ((memo.echecsDeck.get(cleEchecs) ?? 0) >= ECHECS_DECK_PAR_LOT) {
        log(`Decks ${app.nom} ${langue} en échec répété dans ce lot — repli Sophia`);
        return {
          motif: "deck_echec",
          detail: detail ?? `${ECHECS_DECK_PAR_LOT} cuissons ${app.nom} ${langue} ratées dans ce lot`,
        };
      }
      const candidat = await choisirContenu(
        supabase,
        compte.id,
        langue,
        labelsApp,
        jour,
        reglages,
        contenusSession,
        ugcAi,
        {
          ignorerTierlist,
          exclureTestsHisto: true,
          regle: { application: app, langue },
          espacement: app.id,
          // Budget et tier de CETTE application (0270), jamais ceux de Sophia.
          tiersApplication: app.id,
        },
        memo,
      );
      if (!candidat) {
        log(`Réserve ${app.nom} vide pour ce compte`);
        return { motif, detail };
      }
      contenusSession.push(candidat.contenuId);
      log(
        `Contenu ${candidat.contenuId.slice(0, 8)} · ${app.nom} ${candidat.tier}-tier` +
          `${candidat.repeche ? " (repêché de D)" : ` · ${candidat.restants} passage(s) restant(s)`}` +
          ` — deck ${app.nom} ${langue}…`,
      );
      let deck: Awaited<ReturnType<typeof assurerDeckApplication>>;
      try {
        deck = await decksAssignation.application(supabase, candidat.contenuId, langue, app, {
          echeance: o.echeance !== undefined ? o.echeance + MARGE_CUISSON_MS : undefined,
        });
      } catch (e) {
        // Panne d'infrastructure : traitée comme un échec de deck — le créneau
        // a encore Sophia pour lui.
        deck = { statut: "echec", raison: e instanceof Error ? e.message : String(e), cuit: true };
      }
      if (deck.statut === "pret" && deck.slides.length > 0) {
        return { choisi: candidat, slides: deck.slides, hashtags: deck.hashtags ?? "" };
      }
      if (deck.statut === "ineligible") {
        motif = "deck_ineligible";
        detail = deck.raison;
        await noterDeckIneligible(memo, app, langue, candidat.contenuId);
      } else if (deck.statut === "echec" && deck.raison === RAISON_BUDGET) {
        log(`Budget de cuisson ${app.nom} du lot épuisé en cours de deck — repli Sophia`);
        return { motif: "budget" };
      } else {
        motif = "deck_echec";
        detail = deck.statut === "pret" ? "deck vide" : deck.raison;
        // Seule une cuisson ratée compte comme panne systémique : un échec
        // relu en cache n'a rien coûté et ne dit rien des autres contenus.
        if (deck.cuit) {
          memo.echecsDeck.set(cleEchecs, (memo.echecsDeck.get(cleEchecs) ?? 0) + 1);
        }
        await noterDeckIneligible(memo, app, langue, candidat.contenuId);
      }
      log(
        `Deck ${app.nom} ${deck.statut === "pret" ? "vide" : deck.statut}` +
          `${"raison" in deck ? ` : ${deck.raison}` : ""} — contenu suivant`,
      );
    }
    return { motif, detail };
  };

  /**
   * BLEO : sert un créneau du plan — le contenu, l'application et la langue
   * tirés à 14 h, avec le deck du circuit actuel. `null` : le créneau retombe
   * sur la tierlist (application plus servie par le compte, contenu retiré,
   * deck refusé ou raté).
   */
  const servirLignePlan = async (
    ligne: LignePlanBleo,
  ): Promise<{ choisi: Candidat; slides: SlideLangue[]; hashtags: string; app: ApplicationMoteur } | null> => {
    const appPlan = !ligne.applicationId || ligne.applicationId === ID_SOPHIA
      ? (labelsSophia.length > 0 ? repartition.sophia : null)
      : repartition.eligibles.find((a) => a.id === ligne.applicationId) ?? null;
    if (!appPlan) {
      log(`Plan BLEO : application du créneau ${ligne.creneau} plus servie par ce compte — tierlist`);
      return null;
    }
    const { data: c, error } = await supabase
      .from("contenus")
      .select("id, statut, tier, tier_cycle, musique_url, musique_titre, musique_plateforme")
      .eq("id", ligne.contenuId)
      .maybeSingle();
    if (error || !c || c.statut !== "valide") {
      log(`Plan BLEO : contenu ${ligne.contenuId.slice(0, 8)} plus disponible — tierlist`);
      return null;
    }
    contenusSession.push(ligne.contenuId);
    const choisiPlan: Candidat = {
      contenuId: ligne.contenuId,
      tier: (c.tier ?? "B") as Tier,
      tierCycle: Number(c.tier_cycle ?? 0),
      restants: 0,
      repeche: false,
      slides: null,
      musique_url: c.musique_url ?? null,
      musique_titre: c.musique_titre ?? null,
      musique_plateforme: c.musique_plateforme ?? null,
      dejaPoste: false,
      posteRecemment: false,
      ecartDepuisDernier: null,
      derniereDate: null,
    };
    log(
      `Plan BLEO · créneau ${ligne.creneau} · ${ligne.categorie ?? ligne.fileBleo} · contenu ${ligne.contenuId.slice(0, 8)}` +
        ` · ${appPlan.nom} — deck ${langue}…`,
    );
    try {
      if (appPlan.id !== ID_SOPHIA) {
        const deck = await decksAssignation.application(supabase, ligne.contenuId, langue, appPlan, {
          echeance: o.echeance !== undefined ? o.echeance + MARGE_CUISSON_MS : undefined,
        });
        if (deck.statut === "pret" && deck.slides.length > 0) {
          return { choisi: choisiPlan, slides: deck.slides, hashtags: deck.hashtags ?? "", app: appPlan };
        }
        // Livré A d'un autre label de la tribu (1139) : pas de deck pour cette
        // appli, le deck d'origine part tel quel, avec la slide d'appli de son
        // podz (règle d'Adrien du 18/12). Le passage garde l'appli du créneau.
        if (ligne.livreTribu) {
          const origine = await decksAssignation.sophia(supabase, ligne.contenuId, langue);
          if (origine.slides.length > 0) {
            log(`Plan BLEO : livré de la tribu, deck d'origine ${langue} tel quel sur ${appPlan.nom}`);
            return { choisi: choisiPlan, slides: origine.slides, hashtags: origine.hashtags, app: appPlan };
          }
        }
        log(`Plan BLEO : deck ${appPlan.nom} ${deck.statut}${"raison" in deck ? ` (${deck.raison})` : ""} — tierlist`);
        return null;
      }
      const deck = await decksAssignation.sophia(supabase, ligne.contenuId, langue);
      if (!deck.slides.length) {
        log("Plan BLEO : deck vide — tierlist");
        return null;
      }
      return { choisi: choisiPlan, slides: deck.slides, hashtags: deck.hashtags, app: repartition.sophia };
    } catch (e) {
      log(`Plan BLEO : deck échoué (${e instanceof Error ? e.message : String(e)}) — tierlist`);
      return null;
    }
  };

  let persona = null;
  if (ugcAi && ugcPersonaId) {
    log("Chargement persona UGC…");
    persona = await chargerPersonaUgc(supabase, ugcPersonaId);
    if (!persona) {
      log("Échec : persona UGC introuvable");
      return {
        ids: [],
        raison: "Persona UGC introuvable — recrée / réassigne le persona du créateur.",
      };
    }
    log(`Persona UGC OK (${persona.id.slice(0, 8)})`);
  }

  /**
   * Decks Sophia ratés pendant la pioche. Quand il y en a, c'est EUX la cause
   * d'un créneau vide, pas le pool : sans ce compte, le diagnostic du pool
   * concluait « pool OK, minuit n'a pas atteint ce compte » alors que chaque
   * deck levait (19/10 : `pt-br` hors langues cibles, 0 post sur 4 comptes).
   */
  let decksSophiaRates = 0;
  let derniereErreurDeckSophia = "";

  for (let t = 0; t < maxTentatives && crees.length < manquants; t += 1) {
    log(`Pioche contenu ${crees.length + 1}/${manquants} (tentative ${t + 1})…`);

    // Application du créneau : Sophia sur le chemin historique ; sinon
    // l'application imposée (recharge) ou la plus en retard sur la fenêtre.
    const appCreneau = repartition.multi ? applicationDuCreneau(repartition) : repartition.sophia;
    let appEffective = repartition.sophia;
    let repli: { visee: ApplicationMoteur; motif: MotifRepli } | null = null;
    let choisi: Candidat | null = null;
    let slides: SlideLangue[] = [];
    let hashtagsDeck = "";

    // BLEO actif : le créneau suivant du plan d'abord.
    let lignePlan = planCompte.length > 0 ? prochaineLignePlan(planCompte, langue, contenusSession) : null;
    /** Application d'un créneau du plan qui n'a pas pu être servi (son remplaçant la garde). */
    let appARemplacer: string | null = null;
    if (lignePlan) {
      const servi = await servirLignePlan(lignePlan);
      if (servi) {
        choisi = servi.choisi;
        slides = servi.slides;
        hashtagsDeck = servi.hashtags;
        appEffective = servi.app;
        log(`Deck prêt (${slides.length} slides, plan BLEO) — matérialisation…`);
      } else {
        appARemplacer = lignePlan.applicationId;
        lignePlan = null;
      }
    }

    // D49 (0643) : créneau hors plan (remplacement dans la journée une fois le
    // plan du compte posé, créneau du plan non servable, compte absent du plan) :
    // un remplaçant BLEO, choisi par valeur avec les garde-fous du tirage, avant
    // la tierlist. Les contenus encore au plan du compte sont réservés.
    if (!choisi && planJour) {
      const appDuCreneau = repartition.multi ? appCreneau.id : ID_SOPHIA;
      const appVisee = appARemplacer ??
        applicationARemplacer(planCompteInitial, o.exclureContenus ?? [], appDuCreneau);
      // D52 (5/11) : l'application du plan peut ne plus être servie par le compte
      // (UnSwipe arrêté le 4/11 : 59 remplacements partis à la tierlist, faute de
      // candidat UnSwipe servable). On retente alors avec l'application du créneau.
      for (const applicationId of applicationsRemplacant(appVisee, appDuCreneau)) {
        let candidats: LignePlanBleo[] = [];
        try {
          candidats = await lireRemplacantsBleo(supabase, planJour, {
            compteId: compte.id as string,
            jour,
            applicationId,
            exclure: [...contenusSession, ...planCompte.map((l) => l.contenuId)],
          });
        } catch (e) {
          log(`Remplaçant BLEO illisible (${e instanceof Error ? e.message : String(e)})`);
        }
        for (const candidat of candidats) {
          const servi = await servirLignePlan(candidat);
          if (!servi) continue;
          choisi = servi.choisi;
          slides = servi.slides;
          hashtagsDeck = servi.hashtags;
          appEffective = servi.app;
          lignePlan = candidat;
          log(`Deck prêt (${slides.length} slides, remplaçant BLEO) — matérialisation…`);
          break;
        }
        if (choisi) break;
        if (candidats.length > 0) log(`Aucun des ${candidats.length} remplaçant(s) BLEO servable (application ${applicationId})`);
      }
      if (!choisi) log(`Aucun remplaçant BLEO servable — tierlist`);
    }

    if (!choisi && appCreneau.id !== ID_SOPHIA) {
      const dejaRepliee = appsRepliees.get(appCreneau.id);
      const servi = dejaRepliee ? { motif: dejaRepliee } : await piocherPourApplication(appCreneau);
      if ("choisi" in servi) {
        choisi = servi.choisi;
        slides = servi.slides;
        hashtagsDeck = servi.hashtags;
        appEffective = appCreneau;
        log(`Deck ${appCreneau.nom} prêt (${slides.length} slides) — matérialisation…`);
      } else {
        repli = { visee: appCreneau, motif: servi.motif };
        appsRepliees.set(appCreneau.id, servi.motif);
        if ("detail" in servi && servi.detail) detailsRepli.set(appCreneau.id, servi.detail);
        log(
          labelsSophia.length > 0
            ? `Créneau ${appCreneau.nom} replié sur Sophia (${servi.motif})`
            : `Créneau ${appCreneau.nom} sans repli Sophia (${servi.motif})`,
        );
      }
    }

    if (!choisi) {
      choisi = await choisirContenu(
        supabase,
        compte.id,
        langue,
        labelsSophia,
        jour,
        reglages,
        contenusSession,
        ugcAi,
        {
          ignorerTierlist,
          exclureTestsHisto: true,
          regle: repartition.pret ? { application: repartition.sophia, langue } : null,
          espacement: repartition.multi ? ID_SOPHIA : null,
        },
        memo,
      );
      if (!choisi) {
        log("Plus de candidat dans le pool");
        break;
      }
      contenusSession.push(choisi.contenuId);
      log(
        `Contenu ${choisi.contenuId.slice(0, 8)} · ${choisi.tier}-tier` +
          `${choisi.repeche ? " (repêché de D)" : ` · ${choisi.restants} passage(s) restant(s)`}` +
          ` — deck ${langue}…`,
      );

      // Traduction + Sophia à la demande (hors langue source) — pas à l'import.
      try {
        const deck = await decksAssignation.sophia(supabase, choisi.contenuId, langue);
        slides = deck.slides;
        hashtagsDeck = deck.hashtags;
      } catch (e) {
        decksSophiaRates += 1;
        derniereErreurDeckSophia = e instanceof Error ? e.message : String(e);
        log(`Deck échoué : ${derniereErreurDeckSophia}`);
        continue;
      }
      if (!slides.length) {
        decksSophiaRates += 1;
        derniereErreurDeckSophia = "deck vide";
        log("Deck vide — contenu suivant");
        continue;
      }
      log(`Deck prêt (${slides.length} slides) — matérialisation…`);
    }
    // Hashtags issus de la traduction si dispo, sinon jeu localisé de repli.
    // La mention publicitaire locale (turc : #Tanıtım) est posée ici, donc sur
    // le créneau ET sur le post pont matérialisé juste après.
    const hashtags = avecMentionPublicite(
      hashtagsDeck || hashtagsPour(langue, `${compte.id}-${jour}-${crees.length}`),
      langue,
    );

    const { data: passage, error } = await supabase
      .from("passages")
      .insert({
        contenu_id: choisi.contenuId,
        compte_id: compte.id,
        langue,
        date_publication_prevue: jour,
        statut: "assigne",
        slides,
        musique_url: choisi.musique_url,
        musique_titre: choisi.musique_titre,
        musique_plateforme: choisi.musique_plateforme,
        hashtags,
        // Fenêtre de mesure : ce passage comptera dans le `m` de ce cycle.
        tier_cycle: choisi.tierCycle,
        // Chemin multi-app seulement : l'application promue, et le repli s'il
        // y en a eu un. Sur le chemin historique, l'objet inséré reste celui
        // d'avant 0256 — la colonne prend son défaut (Sophia).
        ...(repartition.multi ? colonnesApplicationPassage(appEffective, repli) : {}),
        // BLEO : servi par le plan (`bleo`) ou rendu à la tierlist en mode actif (`temoin`).
        ...colonnesBleoPassage(lignePlan, Boolean(planJour)),
      })
      .select("id")
      .single();
    if (error) throw error;

    // Pont poster : le calendrier / détail créateur lit encore `posts` +
    // `post_slides`. On matérialise un post déjà cuit (pipeline done) et on
    // le lie via passages.post_id — plus de type recycle/remanie/nouveau.
    let postId: string;
    try {
      postId = await materialiserPostDepuisPassage(supabase, {
        passageId: passage.id,
        compteId: compte.id as string,
        contenuId: choisi.contenuId,
        jour,
        slides,
        musique_url: choisi.musique_url,
        musique_titre: choisi.musique_titre,
        musique_plateforme: choisi.musique_plateforme,
        hashtags,
        estTest,
        applicationId: repartition.multi ? appEffective.id : null,
      });
    } catch (e) {
      // Pas de transaction multi-tables : nettoyer le passage pour ne pas
      // bloquer le quota, puis piocher un autre contenu.
      log(`Matérialisation échouée : ${messageErreur(e)}`);
      await supabase.from("passages").delete().eq("id", passage.id);
      continue;
    }
    log(`Post ${postId.slice(0, 8)} créé`);

    // UGC AI : swap Nano Banana sur slides à visage (hors upscale ensuite).
    if (persona) {
      try {
        log("UGC face swap (Nano Banana)…");
        const swap = await appliquerFaceSwapUgcPost(supabase, {
          postId,
          compteId: compte.id as string,
          contenuId: choisi.contenuId,
          persona,
          onLog: log,
        });
        log(`Face swap : ${swap.swaps} ok · ${swap.echecs} échec(s)`);
      } catch (e) {
        // Post déjà utilisable avec médias d'origine — on ne rollback pas.
        log(`Face swap erreur (post gardé) : ${e instanceof Error ? e.message : String(e)}`);
      }
    }

    crees.push(passage.id);
    if (repartition.multi) {
      // La fenêtre en mémoire suit les créneaux du jour : sans ça, les trois
      // créneaux d'un compte à 3 posts verraient la même fenêtre et iraient
      // tous à la même application.
      repartition.fenetre.push({ application: appEffective.slug, poids: 1 });
    }
    if (repli) replis.push({ visee: repli.visee.slug, motif: repli.motif });
    log(`Passage ${crees.length}/${manquants} prêt`);
  }

  if (crees.length < manquants && labelsSophia.length === 0) {
    // Pas de repli Sophia : aucun label du compte ne la sert (compte 100 %
    // autre application), ou sa répartition explicite lui donne 0 %. Il n'y a
    // pas de pool Sophia à diagnostiquer, et surtout pas de quota à baisser
    // sur la foi d'une réserve d'une autre application — c'est un réglage
    // (application inactive, langue non ciblée, réserve à remplir,
    // répartition), pas un pool mince. La raison dit LEQUEL : c'est elle que
    // le journal de minuit garde et que le panneau affiche.
    const diag = raisonCompteNonServable({
      applications: repartition.applications,
      parApp: repartition.parApp,
      replis: appsRepliees,
      details: detailsRepli,
      langue,
      ugc: ugcAi,
      parts: repartition.partsDemandees,
    });
    log(diag);
    // Toutes les applications tentées ont manqué de TEMPS (budget de cuisson
    // du lot), pas de stock ni de deck : un lot suivant, budget neuf, peut le
    // servir. Il reste donc dans la chaîne du drain au lieu d'en sortir jusqu'au
    // rattrapage de 4 h — « non servable » est réservé à ce qu'aucun lot ne
    // réglera (application éteinte, langue, réserve vide, deck refusé).
    const parManqueDeTemps = appsRepliees.size > 0 &&
      [...appsRepliees.values()].every((motif) => motif === "budget");
    return finir({
      ids: crees,
      raison: crees.length === 0 ? diag : `${crees.length}/${manquants} créé(s). ${diag}`,
      ...(parManqueDeTemps ? {} : { nonServable: true }),
    });
  }

  if (crees.length < manquants) {
    const diag = decksSophiaRates > 0
      ? raisonDecksRates(langue, decksSophiaRates, derniereErreurDeckSophia)
      : await diagnostiquerPoolVide(
        supabase,
        labelsSophia,
        nomsSophia,
        langue,
        ugcAi,
        ignorerTierlist,
        memo,
      );
    log(diag);

    // Fallback : baisser posts_par_jour au nombre réellement assigné aujourd'hui
    // (plancher 1 — jamais 0 : on doit toujours retenter au moins 1 post).
    const totalAssignes = dejaLa + crees.length;
    const quotaBaisse = estRaisonPoolPourBaisseQuota(diag)
      ? await baisserQuotaSiBesoin(
        supabase,
        compte.id as string,
        quota,
        totalAssignes,
        diag,
        estTest,
        forcer,
        log,
      )
      : undefined;

    const quotaEffectif = quotaBaisse?.apres ?? quota;
    if (totalAssignes >= quotaEffectif) {
      return finir({
        ids: crees,
        quotaBaisse,
        raison: quotaBaisse
          ? `Lowered quota ${quotaBaisse.avant}→${quotaBaisse.apres} — pool trop mince / déjà assigné.`
          : undefined,
      });
    }
    if (crees.length === 0) {
      return finir({ ids: [], raison: diag, quotaBaisse });
    }
    return finir({
      ids: crees,
      raison: `${crees.length}/${manquants} créé(s). ${diag}`,
      quotaBaisse,
    });
  }
  log(`Terminé : ${crees.length} passage(s)`);
  return finir({ ids: crees });
}

/**
 * Créneaux vides parce que les decks ont échoué. Le pool n'est pas en cause :
 * la raison donne l'erreur réelle, et le quota ne baisse pas (voir
 * `estRaisonPoolPourBaisseQuota`).
 */
function raisonDecksRates(langue: string, rates: number, derniereErreur: string): string {
  return (
    `Deck ${langue.toUpperCase()} impossible : ${rates} essai(s) échoué(s), dernier « ${derniereErreur} ». ` +
    `Le pool n'est pas en cause, quota inchangé.`
  );
}

/** Pool labels×langue trop mince / épuisé → candidat au fallback baisse de quota. */
function estRaisonPoolPourBaisseQuota(diag: string): boolean {
  // Ne pas baisser le quota si le pool est OK (timeout batch) — on doit réessayer.
  if (/Pool « .+ » × .+ OK \(/i.test(diag) || /n'a probablement pas atteint/i.test(diag)) {
    return false;
  }
  // Ni quand les decks ont échoué : c'est une panne à corriger, pas un pool mince.
  if (/^Deck .+ impossible/.test(diag)) return false;
  return (
    /trop mince|épuisé|déjà tout assigné|importe \/ labellise/i.test(diag) ||
    /aucun éligible|pas de ligne ELO|pas de score ELO/i.test(diag) ||
    /aucun valide \+ import/i.test(diag) ||
    /Aucun slideshow tagué/i.test(diag) ||
    /Aucun label sur ce compte/i.test(diag)
  );
}

/**
 * Aligne posts_par_jour sur le nombre de posts réellement assignés ce jour.
 * Plancher strict = 1 (jamais 0) : un jour sans post ne doit pas désactiver
 * le compte pour les jours suivants.
 */
async function baisserQuotaSiBesoin(
  supabase: Supabase,
  compteId: string,
  quota: number,
  totalAssignes: number,
  diag: string,
  estTest: boolean,
  forcer: boolean,
  log: (detail: string) => void,
): Promise<QuotaBaisse | undefined> {
  if (estTest || forcer || totalAssignes >= quota) return undefined;
  // 0 assigné → on ne touche pas au quota (reste ≥1 pour retenter demain).
  if (totalAssignes <= 0) {
    log(`Quota inchangé (${quota}) — 0 assigné aujourd'hui, plancher 1 conservé`);
    return undefined;
  }
  const apres = Math.min(3, Math.max(1, totalAssignes));
  if (apres >= quota) return undefined;
  const { error: errQ } = await supabase
    .from("comptes")
    .update({ posts_par_jour: apres })
    .eq("id", compteId);
  if (errQ) {
    log(`Quota non baissé : ${errQ.message}`);
    return undefined;
  }
  log(`Quota baissé ${quota}→${apres} (pool trop mince, plancher 1)`);
  return { avant: quota, apres, raison: diag };
}

/* -------------------------------------------------------------------------
 * Multi-applications : l'application de chaque créneau.
 *
 * Un compte porte des labels ; chaque label sert une ou plusieurs applications
 * (`label_applications`, et un label SANS ligne sert Sophia). Le compte publie
 * selon `comptes.parts_applications` (NULL = 100 % Sophia), restreint aux
 * applications servies par ses labels, actives, ciblant sa langue — un compte
 * UGC reste Sophia. La part est tenue par DÉFICIT sur ses 10 derniers posts
 * (`choisirApplicationCreneau`) : en 70/30, toute suite de 10 posts compte 7/3.
 *
 * DEUX NIVEAUX. Les labels disent ce que le compte PEUT promouvoir ; une
 * répartition EXPLICITE (non NULL) dit ce qu'il promeut, et rien d'autre :
 * seules ses applications à part > 0 sont jamais publiées. Le repli Sophia
 * n'existe donc que si Sophia y a une part (ou par défaut, NULL) — un compte
 * réglé 100 % Unswipe dont le label sert aussi Sophia ne publie QUE de
 * l'Unswipe, et rien (non servable, sans baisse de quota) quand sa réserve
 * Unswipe est vide.
 *
 * DEUX CHEMINS, et le premier est celui de toute la flotte au déploiement :
 *
 * - historique : schéma 0256 absent (ou sonde illisible, une fois passé le
 *   filet `verifierLabelsSophiaHorsSonde` : tous les labels du compte servent
 *   Sophia), OU parts effectives 100 % Sophia sans
 *   application imposée. Aucune fenêtre lue, labels Sophia, pool Sophia, deck
 *   `assurerDeckPourLangue`, passage inséré SANS les colonnes nouvelles. Seule
 *   différence une fois 0256 passée : le pool Sophia écarte les contenus notés
 *   explicitement non pertinents pour Sophia (une lecture par run, vide tant
 *   que personne n'importe pour une autre application).
 * - multi : fenêtre lue une fois par compte, application choisie par créneau,
 *   repli sur Sophia, écart de 7 jours entre deux applications sur un même
 *   contenu, colonnes `application_id` / `application_visee_id` / `repli_motif`.
 *
 * Le critère du chemin multi est la répartition EFFECTIVE et non la seule
 * éligibilité : quand Unswipe sera cochée sur les labels partagés, presque
 * tous les comptes seront éligibles à Unswipe sans en avoir la moindre part —
 * leur lire une fenêtre pour choisir Sophia à coup sûr coûterait 131 requêtes
 * pour rien.
 * ---------------------------------------------------------------------- */

interface Repartition {
  /** Migration 0256 en place (pool Sophia filtré par les pertinences). */
  pret: boolean;
  /** Chemin multi : fenêtre, application par créneau, colonnes nouvelles. */
  multi: boolean;
  sophia: ApplicationMoteur;
  /** Toutes les applications du moteur (déjà chargées) : raison d'un compte non servable. */
  applications: ApplicationMoteur[];
  /**
   * Labels du compte qui servent Sophia — le pool et le diagnostic Sophia, et
   * donc le repli. VIDE quand une répartition explicite ne laisse aucune part
   * effective à Sophia : pas de pool Sophia, pas de repli, le compte sort par
   * la branche « non servable » (sans baisse de quota) s'il n'a rien publié.
   */
  labelsSophia: string[];
  /**
   * `comptes.parts_applications` normalisé, AVANT restriction aux éligibles :
   * `null` = répartition par défaut. Sert la raison d'un compte non servable.
   */
  partsDemandees: PartsApplications | null;
  /** application_id → labels du compte qui la servent. */
  parApp: Map<string, string[]>;
  eligibles: ApplicationMoteur[];
  parts: PartsApplications;
  imposee: ApplicationMoteur | null;
  /** Derniers posts du compte, du plus ancien au plus récent (chemin multi). */
  fenetre: EntreeFenetre[];
}

async function preparerRepartition(
  supabase: Supabase,
  args: {
    compteId: string;
    jour: string;
    langue: string;
    ugcAi: boolean;
    labelIds: string[];
    labelRefs: LabelRef[];
    partsBrutes: unknown;
    imposee: string | null;
  },
  memo: MemoAssignation,
): Promise<Repartition> {
  const sondeDuLot = memoiser(memo.schema, "schema", () => sonderSchemaMultiApp(supabase));
  const etat = await sondeDuLot;
  if (etat === "illisible") {
    // « Illisible » n'est pas un état du schéma, c'est une lecture ratée : on
    // l'oublie du mémo, comme une promesse rejetée, pour que le compte suivant
    // du lot resonde. Gardé, il valait pour les 8 comptes du lot : une seconde
    // de panne en début de lot les envoyait tous sur le chemin dégradé, même
    // la base revenue.
    if (memo.schema.get("schema") === sondeDuLot) memo.schema.delete("schema");
    // Sonde illisible (réseau, 5xx). Un compte qui ne demande que Sophia garde
    // le chemin d'avant, après le filet ci-dessous : une panne passagère ne
    // doit pas lui coûter sa nuit.
    // Un compte qui demande une autre application échoue (il sera rejoué au
    // rattrapage) plutôt que de publier Sophia à la place, en silence. Toute
    // répartition explicite sans part Sophia en demande une autre
    // (`normaliserParts` ne garde que des parts > 0) : elle lève ici, jamais
    // servie en Sophia.
    const parts = normaliserParts(args.partsBrutes);
    const demandeAutre =
      Object.keys(parts ?? {}).some((slug) => slug !== SLUG_SOPHIA) ||
      (args.imposee !== null && args.imposee !== SLUG_SOPHIA);
    if (demandeAutre) {
      throw new Error("[multi-app] schéma illisible pour un compte multi-applications — à rejouer");
    }
  }
  if (etat !== "pret") {
    // Le chemin d'avant prend TOUS les labels du compte pour des labels Sophia.
    // Un compte dont les labels ne servent que Unswipe n'a pas de répartition
    // (la carte ne s'affiche pas pour lui, `parts` reste NULL) : sans ce filet,
    // une panne de la sonde lui servait un deck Sophia.
    await verifierLabelsSophiaHorsSonde(supabase, args.labelRefs);
    // Avant 0256, ou tous les labels servent Sophia : le code d'avant, labels
    // compris (tous, tels que lus). Seule exception, qui ne touche aucun
    // compte NULL : une répartition explicite sans part Sophia (sonde
    // illisible, elle a déjà levé plus haut ; schéma absent, elle n'a pas pu
    // être réglée) n'a pas de pool Sophia — rien plutôt qu'une application
    // qu'elle exclut.
    const partsDemandees = normaliserParts(args.partsBrutes);
    const sansSophia = partsDemandees !== null && !((partsDemandees[SLUG_SOPHIA] ?? 0) > 0);
    return {
      pret: false,
      multi: false,
      sophia: APPLICATION_SOPHIA_SECOURS,
      applications: [APPLICATION_SOPHIA_SECOURS],
      labelsSophia: sansSophia ? [] : args.labelIds,
      partsDemandees,
      parApp: new Map([[ID_SOPHIA, args.labelIds]]),
      eligibles: [APPLICATION_SOPHIA_SECOURS],
      parts: sansSophia ? {} : { [SLUG_SOPHIA]: 100 },
      imposee: null,
      fenetre: [],
    };
  }

  const [applications, liens] = await Promise.all([
    memoiser(memo.applications, "applications", () => chargerApplicationsMoteur(supabase)),
    memoiser(
      memo.liens,
      cleLabels(args.labelIds),
      () => chargerLiensLabels(supabase, args.labelIds),
    ),
  ]);
  const parApp = labelsParApplication(args.labelRefs, liens);
  const eligibles = applicationsEligiblesCompte({
    applications,
    servies: [...parApp.keys()],
    langue: args.langue,
    ugc: args.ugcAi,
  });
  const partsDemandees = normaliserParts(args.partsBrutes);
  const parts = partsEffectives(partsDemandees, eligibles.map((a) => a.slug));
  const sophia = applications.find((a) => a.id === ID_SOPHIA) ?? APPLICATION_SOPHIA_SECOURS;
  // Une recharge ne ressert l'application du post révoqué que si la
  // répartition lui laisse une part effective — sinon le créneau suit la
  // répartition, comme un autre. Par défaut (NULL) aussi : un compte dont un
  // label sert Sophia est 100 % Sophia, il ne refait pas un post Unswipe. La
  // flotte (posts Sophia, parts {sophia: 100}) : inchangé.
  const imposee = args.imposee
    ? eligibles.find((a) => a.slug === args.imposee && (parts[a.slug] ?? 0) > 0) ?? null
    : null;
  // Le repli Sophia (et le pool d'un créneau Sophia) n'existe que si la
  // répartition lui laisse une part effective. NULL : les labels qui la
  // servent, comme avant, quelle que soit son éligibilité.
  const sansSophia = partsDemandees !== null && !((parts[SLUG_SOPHIA] ?? 0) > 0);
  const multi =
    Object.keys(parts).some((slug) => slug !== SLUG_SOPHIA) ||
    (imposee !== null && imposee.id !== ID_SOPHIA);

  const fenetre = multi
    ? await lireFenetreRepartition(
      supabase,
      args.compteId,
      args.jour,
      new Map(applications.map((a) => [a.id, a.slug])),
    )
    : [];

  return {
    pret: true,
    multi,
    sophia,
    applications,
    labelsSophia: sansSophia ? [] : parApp.get(ID_SOPHIA) ?? [],
    partsDemandees,
    parApp,
    eligibles,
    parts,
    imposee,
    fenetre,
  };
}

/**
 * Borne de la lecture du filet : une ligne par couple (label, application),
 * donc au plus « labels du compte × applications » — quelques dizaines (9
 * labels en base). Très loin du plafond de 1000, et déclarée pour le garde-fou
 * de complétude.
 */
const LIMITE_LIENS_FILET = 500;

/**
 * FILET du chemin historique, quand la sonde n'a pas dit « prête ».
 *
 * Le chemin historique prend tous les labels du compte pour des labels Sophia.
 * C'est juste pour un compte dont chaque label sert Sophia — et faux pour un
 * compte dont un label ne sert que Unswipe : une panne de la base en début de
 * lot (sonde illisible) lui donnait un slideshow avec la pub Sophia. On relit
 * donc DIRECTEMENT `label_applications` pour les labels de ce compte, sans
 * repasser par la sonde (c'est elle qui vient d'échouer) :
 *
 * - chaque label sert Sophia (aucune ligne, ou une ligne Sophia) → on rend la
 *   main, chemin historique inchangé ;
 * - un label ne sert pas Sophia → lève : le compte est rejoué, jamais servi en
 *   Sophia à la place ;
 * - lecture en échec : table absente (avant 0256) → chemin historique, c'est le
 *   cas qu'il sert ; toute autre erreur → lève, à rejouer.
 *
 * Une seconde tentative après 500 ms, comme la sonde : un compte 100 % Sophia
 * ne doit pas perdre sa nuit sur un hoquet. Les labels système (hook,
 * labels manuels) sont ignorés, comme sur le chemin « prêt ».
 */
async function verifierLabelsSophiaHorsSonde(
  supabase: Supabase,
  labelRefs: LabelRef[],
): Promise<void> {
  const ids = [...new Set(labelRefs.map((l) => l.id).filter(Boolean))];
  if (ids.length === 0) return;
  const lire = () =>
    supabase
      .from("label_applications")
      .select("label_id, application_id")
      .in("label_id", ids)
      .limit(LIMITE_LIENS_FILET);
  let reponse = await lire();
  if (reponse.error && !erreurSchemaAbsent(reponse.error, reponse.status)) {
    await new Promise((ok) => setTimeout(ok, 500));
    reponse = await lire();
  }
  const { data, error, status } = reponse;
  if (error || status === 404) {
    if (erreurSchemaAbsent(error, status)) return;
    throw new Error(
      `[multi-app] applications des labels illisibles (${error?.message || `HTTP ${status}`}) — à rejouer`,
    );
  }
  const liens = (data ?? []) as LienLabelApplication[];
  const horsSophia = labelRefs.some(
    (l) => !estLabelSystemeSlug(l.slug) && !applicationsDuLabel(l.id, liens).includes(ID_SOPHIA),
  );
  if (horsSophia) {
    throw new Error(
      "[multi-app] schéma illisible pour un compte dont un label ne sert pas Sophia — à rejouer",
    );
  }
}

/**
 * Les FENETRE_REPARTITION_DEFAUT derniers posts réels du compte (hors test),
 * jusqu'au jour assigné inclus, rendus du plus ancien au plus récent.
 *
 * Bornée par construction (`limit` 10, très loin du plafond de 1000) : c'est
 * une fenêtre, pas un inventaire. Le jour même est inclus — un passage déjà
 * posé aujourd'hui (rappel, run précédent) compte dans la répartition.
 *
 * Une lecture ratée NE lève PAS, et c'est délibéré à rebours de la règle
 * « échec ≠ vide » du fichier : aucune décision persistante n'en découle (ni
 * quota, ni rejet), seulement le choix d'application du créneau. Fenêtre vide
 * = la plus grosse part d'abord ; faire tomber le compte entier pour ça lui
 * coûterait ses posts du jour.
 */
export async function lireFenetreRepartition(
  supabase: Supabase,
  compteId: string,
  jour: string,
  slugParId: Map<string, string>,
  taille: number = FENETRE_REPARTITION_DEFAUT,
): Promise<EntreeFenetre[]> {
  const { data, error } = await supabase
    .from("passages")
    .select("application_id, date_publication_prevue, created_at, posts!inner(est_test)")
    .eq("compte_id", compteId)
    .eq("posts.est_test", false)
    .lte("date_publication_prevue", jour)
    .order("date_publication_prevue", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(taille);
  if (error) {
    console.warn(`[assignation] fenêtre de répartition illisible (${compteId}) : ${error.message}`);
    return [];
  }
  return ((data ?? []) as Array<{ application_id: string | null }>)
    .map((p): EntreeFenetre => ({
      application: slugParId.get(String(p.application_id)) ?? String(p.application_id),
      poids: 1,
    }))
    .reverse();
}

/** Application du prochain créneau : imposée (recharge) sinon par déficit. */
function applicationDuCreneau(r: Repartition): ApplicationMoteur {
  if (r.imposee) return r.imposee;
  const slug = choisirApplicationCreneau(r.parts, r.fenetre);
  return r.eligibles.find((a) => a.slug === slug) ?? r.sophia;
}

/** Colonnes 0256 d'un passage du chemin multi. */
function colonnesApplicationPassage(
  app: ApplicationMoteur,
  repli: { visee: ApplicationMoteur; motif: MotifRepli } | null,
): Record<string, string> {
  const colonnes: Record<string, string> = { application_id: app.id };
  if (repli) {
    colonnes.application_visee_id = repli.visee.id;
    colonnes.repli_motif = repli.motif;
  }
  return colonnes;
}

/** Longueur gardée de la raison d'un deck dans la phrase du journal. */
const LONGUEUR_DETAIL_REPLI = 160;

/**
 * Ce que veut dire le repli d'une application éligible, en clair. `detail` :
 * la raison du dernier deck refusé ou raté (`deck.raison`), citée telle quelle
 * — « deck_echec » couvre un prompt manquant comme un 429 de traduction ou une
 * panne réseau, et « deck_ineligible » une base polluée comme une seconde
 * slide concurrente : en deviner la cause enverrait chercher au mauvais endroit.
 */
function phraseMotifRepli(nom: string, motif: MotifRepli | undefined, detail?: string): string {
  const brut = (detail ?? "").replace(/\s+/g, " ").trim().replace(/[.;\s]+$/, "");
  const cite = brut.length > LONGUEUR_DETAIL_REPLI
    ? `${brut.slice(0, LONGUEUR_DETAIL_REPLI - 1)}…`
    : brut;
  switch (motif) {
    case "reserve_vide":
      // Le détail n'existe que pour une cause connue (tiers 0270 absents) ;
      // sans lui, la phrase est celle d'avant.
      return `réserve ${nom} vide pour ses labels${cite ? ` (${cite})` : ""}`;
    case "deck_ineligible":
      return `aucun deck ${nom} utilisable${cite ? ` (dernier refus : ${cite})` : ""}`;
    case "deck_echec":
      return `decks ${nom} en échec${cite ? ` (dernier : ${cite})` : ""}`;
    case "budget":
      return `budget de cuisson des decks ${nom} dépassé pour ce lot`;
    default:
      return `${nom} n'a pas pu servir tous les créneaux`;
  }
}

/**
 * Pourquoi un compte SANS repli Sophia n'a rien (ou pas assez) publié, en
 * français simple. Deux cas :
 *
 * - répartition par défaut (`parts` absent ou `null`) : AUCUN label du compte
 *   ne sert Sophia. Une cause par application servie par ses labels : ce qui
 *   la rend inéligible (désactivée, langue du compte non ciblée, compte UGC),
 *   sinon le motif de son repli (réserve vide, deck en échec, budget) ;
 * - répartition EXPLICITE : une cause par application à part > 0, les seules
 *   que le compte peut publier — aucun label ne la sert, inéligible, ou motif
 *   du repli. Et la vraie raison de l'absence de repli : si ses labels servent
 *   Sophia, c'est la répartition qui lui donne 0 %, pas les labels.
 *
 * Avant, la raison disait seulement « aucun label ne sert Sophia — repli
 * impossible » : vrai, mais muet sur ce qu'il fallait régler, et c'est cette
 * phrase que le journal de minuit garde et que le panneau affiche. Pure, sur ce
 * que la répartition a déjà chargé : aucune requête.
 */
export function raisonCompteNonServable(args: {
  applications: readonly ApplicationMoteur[];
  /** application_id → labels du compte qui la servent. */
  parApp: ReadonlyMap<string, readonly string[]>;
  /** application_id → motif du repli, pour les applications tentées. */
  replis: ReadonlyMap<string, MotifRepli>;
  /** application_id → raison du dernier deck refusé ou raté, citée dans la phrase. */
  details?: ReadonlyMap<string, string>;
  langue: string;
  ugc: boolean;
  /**
   * Répartition demandée (`normaliserParts`), avant restriction aux
   * éligibles. Absente ou `null` : répartition par défaut, phrase d'avant.
   */
  parts?: PartsApplications | null;
}): string {
  const sansRepli = "Pas de repli Sophia : aucun label de ce compte ne sert Sophia.";
  const parId = new Map(args.applications.map((a) => [a.id, a]));
  const cause = (id: string): string => {
    const app = parId.get(id);
    if (!app) return `application ${id} introuvable`;
    // Mêmes conditions, dans le même ordre, que `applicationsEligiblesCompte`.
    const empeche: string[] = [];
    if (!app.actif) empeche.push("est désactivée");
    if (app.langues !== null && app.langues.length === 0) {
      empeche.push("ne cible encore aucune langue (à cocher dans Pilotage → Applications)");
    } else if (app.langues !== null && !app.langues.includes(args.langue)) {
      empeche.push(`ne cible pas la langue de ce compte (${args.langue})`);
    }
    if (args.ugc && id !== ID_SOPHIA) {
      empeche.push("ne sert pas les comptes UGC (slideshows classiques uniquement)");
    }
    if (empeche.length > 0) return `${app.nom} ${empeche.join(" et ")}`;
    return phraseMotifRepli(app.nom, args.replis.get(id), args.details?.get(id));
  };

  if (args.parts) {
    const parts = args.parts;
    const parSlug = new Map(args.applications.map((a) => [a.slug, a]));
    const visees = Object.keys(parts).filter((slug) => parts[slug] > 0);
    // Dans l'ordre des applications, puis les slugs inconnus.
    const ordre = [
      ...args.applications.filter((a) => visees.includes(a.slug)).map((a) => a.slug),
      ...visees.filter((slug) => !parSlug.has(slug)).sort(),
    ];
    const nom = (slug: string) => parSlug.get(slug)?.nom ?? slug;
    const causes = ordre.map((slug) => {
      const app = parSlug.get(slug);
      if (!app) return `application « ${slug} » introuvable`;
      if (!(args.parApp.get(app.id)?.length)) return `aucun label de ce compte ne sert ${app.nom}`;
      return cause(app.id);
    });
    const tete = `Répartition ${ordre.map((slug) => `${nom(slug)} ${Math.round(parts[slug])} %`).join(" · ")}`;
    if ((parts[SLUG_SOPHIA] ?? 0) > 0) return `${tete} : ${causes.join(" ; ")}.`;
    const fin = (args.parApp.get(ID_SOPHIA)?.length ?? 0) > 0
      ? "Pas de repli Sophia : la répartition du compte lui donne 0 %."
      : sansRepli;
    return `${tete} : ${causes.join(" ; ")}. ${fin}`;
  }

  const servies = [...args.parApp.keys()].filter((id) => id !== ID_SOPHIA);
  if (servies.length === 0) {
    return `Aucun label de ce compte ne sert une application (labels système seulement). ${sansRepli}`;
  }
  // Dans l'ordre des applications (Sophia, puis par date de création).
  const ordre = [
    ...args.applications.filter((a) => servies.includes(a.id)).map((a) => a.id),
    ...servies.filter((id) => !parId.has(id)),
  ];
  const causes = ordre.map(cause);
  const noms = ordre.map((id) => parId.get(id)?.nom ?? id).join(" + ");
  return `Compte 100 % ${noms} : ${causes.join(" ; ")}. ${sansRepli}`;
}

/** Écart en jours entre deux dates `YYYY-MM-DD` (valeur absolue). */
function ecartJours(a: string, b: string): number {
  const ta = Date.parse(`${a.slice(0, 10)}T00:00:00Z`);
  const tb = Date.parse(`${b.slice(0, 10)}T00:00:00Z`);
  if (!Number.isFinite(ta) || !Number.isFinite(tb)) return Number.POSITIVE_INFINITY;
  return Math.abs(ta - tb) / 86_400_000;
}

/** Règle d'application d'un pool : quelle application, pour quelle langue. */
export interface RegleApplication {
  application: ApplicationMoteur;
  langue: string;
}

/**
 * Contenus d'une application dans `contenu_pertinences`, filtrés sur
 * `eligible`. Sophia : on lit les EXCLUS (`eligible = false`) — pas de ligne
 * vaut éligible. Autres : on lit les ÉLIGIBLES — pas de ligne vaut absent.
 *
 * Lu EN ENTIER (le stock Unswipe se comptera en milliers) : ancre
 * `contenu_id`, unique à application fixée (clé primaire du couple).
 */
function contenusPertinence(
  supabase: Supabase,
  applicationId: string,
  eligible: boolean,
  memo?: MemoAssignation,
): Promise<Set<string>> {
  const lire = async () => {
    const lignes = await lireTout<{ contenu_id: string }>(
      `Pertinences ${eligible ? "éligibles" : "exclues"} (application ${applicationId})`,
      (curseur, taille) => {
        let q = supabase
          .from("contenu_pertinences")
          .select("contenu_id")
          .eq("application_id", applicationId)
          .eq("eligible", eligible);
        if (curseur) q = q.gt("contenu_id", curseur.contenu_id);
        return q.order("contenu_id", { ascending: true }).limit(taille);
      },
      { ancre: (l) => l.contenu_id },
    );
    return new Set(lignes.map((l) => l.contenu_id));
  };
  if (!memo) return lire();
  return memoiser(memo.pertinences, `${applicationId}::${eligible ? "ok" : "ko"}`, lire);
}

/**
 * Contenus dont le deck de cette application, dans cette langue, ne servira
 * pas : `ineligible`, ou `echec` de moins de 24 h (le délai avant nouvel essai
 * de `assurerDeckApplication`). Inutile de les tirer, le deck le redirait —
 * et un tirage gaspillé sur eux épuiserait les essais du créneau.
 * Ancre `id` (la ligne de deck), pas `contenu_id`.
 */
function decksIneligibles(
  supabase: Supabase,
  app: ApplicationMoteur,
  langue: string,
  memo?: MemoAssignation,
): Promise<Set<string>> {
  const lire = async () => {
    const lignes = await lireTout<
      { id: string; contenu_id: string; statut: string; updated_at: string | null }
    >(
      `Decks ${app.slug} à écarter (${langue})`,
      (curseur, taille) => {
        let q = supabase
          .from("contenu_langue_decks")
          .select("id, contenu_id, statut, updated_at")
          .eq("application_id", app.id)
          .eq("langue", langue)
          .eq("variante", app.slug)
          .in("statut", ["ineligible", "echec"]);
        if (curseur) q = q.gt("id", curseur.id);
        return q.order("id", { ascending: true }).limit(taille);
      },
      { ancre: (l) => l.id },
    );
    const maintenant = Date.now();
    return new Set(
      lignes
        .filter((l) =>
          l.statut === "ineligible" ||
          maintenant - Date.parse(l.updated_at ?? "") < DELAI_REESSAI_ECHEC_MS
        )
        .map((l) => l.contenu_id),
    );
  };
  if (!memo) return lire();
  return memoiser(memo.decksIneligibles, `${app.id}::${langue}`, lire);
}

/**
 * Un deck vient d'être déclaré inéligible : les comptes suivants du run ne le
 * tirent plus. On n'ajoute qu'à un ensemble DÉJÀ lu (sinon la lecture suivante
 * le verra de toute façon en base).
 */
async function noterDeckIneligible(
  memo: MemoAssignation,
  app: ApplicationMoteur,
  langue: string,
  contenuId: string,
): Promise<void> {
  const ensemble = memo.decksIneligibles.get(`${app.id}::${langue}`);
  if (!ensemble) return;
  try {
    (await ensemble).add(contenuId);
  } catch {
    // Lecture en échec : déjà retirée du mémo, rien à noter.
  }
}

/**
 * Règles d'application posées SUR le pool labels × prêts × UGC.
 *
 * - Sophia : tout le pool, moins les contenus notés explicitement non
 *   pertinents pour Sophia (importés pour une autre application).
 * - Autre application : il FAUT une ligne éligible ; jamais d'UGC (Unswipe =
 *   slideshows classiques) ; et pas un contenu dont le deck est inéligible.
 */
async function appliquerRegleApplication(
  supabase: Supabase,
  base: ContenuCandidat[],
  regle: RegleApplication,
  ugcAi: boolean,
  memo?: MemoAssignation,
): Promise<ContenuCandidat[]> {
  if (base.length === 0) return base;
  if (regle.application.id === ID_SOPHIA) {
    const exclus = await contenusPertinence(supabase, ID_SOPHIA, false, memo);
    return exclus.size === 0 ? base : base.filter((c) => !exclus.has(c.id));
  }
  if (ugcAi) return [];
  const [eligibles, ineligibles] = await Promise.all([
    contenusPertinence(supabase, regle.application.id, true, memo),
    decksIneligibles(supabase, regle.application, regle.langue, memo),
  ]);
  return base.filter(
    (c) => c.ugc_compatible === false && eligibles.has(c.id) && !ineligibles.has(c.id),
  );
}

/* -------------------------------------------------------------------------
 * Le pool d'assignation, lu EN ENTIER.
 *
 * `lireParLots` découpe le FILTRE (100 `label_id` par requête), jamais le
 * RÉSULTAT. Sur `contenu_labels` la relation est many-to-one, et c'est ce qui
 * rend le découpage inopérant ici : les 9 labels du dépôt tiennent tous dans UN
 * lot, donc une seule requête part — et elle ramène aujourd'hui 965 lignes pour
 * alpha_male, 951 pour smart_girl. Un compte qui porte les deux en demande
 * 1916 : PostgREST en rend 1000 et répond 200.
 *
 * Il n'y a alors rien à relire. `contenusLabel.length === 0` ne se déclenche
 * pas, le pool amputé passe pour le pool entier, le tirage puise dans ~900
 * contenus de moins, et en bout de chaîne `baisserQuotaSiBesoin` abaisse
 * `posts_par_jour` parce que le pool « paraît mince ». C'est la panne du 20/08
 * — un pool plein pris pour un pool vide, 41 créateurs à 0 post/jour — sous sa
 * forme silencieuse : aucune erreur 400 cette fois, juste un inventaire
 * amputé qui a l'air complet.
 * ---------------------------------------------------------------------- */

/**
 * Contenus portant au moins un des labels, sans troncature possible.
 *
 * Boucle LABEL PAR LABEL, et c'est le point à ne pas rater. L'autre forme —
 * un seul passage sur tous les labels à la fois, ancré sur `contenu_id` — a
 * une ancre NON UNIQUE : la clé primaire de `contenu_labels` est le couple
 * `(contenu_id, label_id)`, un contenu y a une ligne par label qu'il porte.
 * Quand une page se termine au milieu des lignes d'un contenu, reprendre à
 * `contenu_id > curseur` saute les autres ; reprendre à `>=` reboucle sur lui
 * sans fin.
 *
 * Le piège, ici, est que ça MARCHERAIT quand même — et c'est pour ça qu'il faut
 * l'écarter explicitement. Les lignes perdues sont d'autres liens du MÊME
 * contenu, dont l'id est déjà dans l'ensemble : la fonction rendrait le bon
 * résultat, mais par une propriété de son APPELANT (il déduplique) et non par
 * une propriété de sa LECTURE. Le jour où quelqu'un ajoute `label_id` au select
 * pour savoir quel label a matché, ou compte les liens, la lecture se remet à
 * mentir sans qu'une ligne de code de la pagination ait bougé. C'est exactement
 * la forme de raisonnement implicite que cet incident punit.
 *
 * L'ancre réellement unique serait le couple, exprimable en PostgREST par
 * `.or("label_id.gt.X,and(label_id.eq.X,contenu_id.gt.Y)")` : correct, mais
 * illisible pour un gain nul. Les labels sont une poignée (9 en base), et à
 * l'intérieur d'UN label `contenu_id` est unique — l'ancre redevient vérifiable
 * de tête. On paie un aller-retour par label.
 *
 * Le résultat reste dédupliqué (un contenu peut porter deux labels du compte).
 * Son ORDRE change — labels puis `contenu_id` au lieu de l'ordre de tas — et
 * c'est sans effet sur l'assignation : les deux appelants n'en font qu'un
 * ensemble d'ids, le tirage (`bandesDeTirage` + `tirerAuHasard`) est aléatoire
 * et le repêchage (`repecherContenuD`) mélange avant de choisir.
 */
export async function contenuIdsDesLabels(
  supabase: Supabase,
  labelIds: string[],
  quoi: string,
  memo?: MemoAssignation,
): Promise<string[]> {
  if (!memo) return await lireContenuIdsDesLabels(supabase, labelIds, quoi);
  // Copie à chaque service : le mémo rend la MÊME instance à tous les
  // appelants, et l'un d'eux finira par trier ou filtrer en place.
  const ids = await memoiser(
    memo.labels,
    cleLabels(labelIds),
    () => lireContenuIdsDesLabels(supabase, labelIds, quoi),
  );
  return [...ids];
}

async function lireContenuIdsDesLabels(
  supabase: Supabase,
  labelIds: string[],
  quoi: string,
): Promise<string[]> {
  const ids = new Set<string>();
  for (const labelId of labelIds) {
    const liens = await lireTout<{ contenu_id: string }>(
      `${quoi} (label ${labelId})`,
      (curseur, taille) => {
        let q = supabase.from("contenu_labels").select("contenu_id").eq("label_id", labelId);
        if (curseur) q = q.gt("contenu_id", curseur.contenu_id);
        return q.order("contenu_id", { ascending: true }).limit(taille);
      },
      { ancre: (l) => l.contenu_id },
    );
    for (const l of liens) ids.add(l.contenu_id);
  }
  return [...ids];
}

/**
 * Pool des slideshows assignables : labels ∩ prêts ∩ UGC, puis la règle de
 * l'application du créneau (multi-app) par-dessus.
 *
 * La lecture de base est mémoïsée par (labels, ugc) — les DEUX, et pas
 * seulement les labels. `ugc_compatible` est un filtre de cette lecture : une
 * clé qui l'oublierait servirait le pool d'un créateur UGC à un créateur
 * classique, ce qui n'est plus une optimisation mais un changement d'ensemble
 * de candidats. La clé porte donc exactement ce que la requête filtre.
 *
 * `contenus.application_id` n'en fait PLUS partie : les contenus ne sont plus
 * rattachés à une application (un post importé une fois sert toutes les
 * applications de ses labels). La colonne reste en base, figée à Sophia, pour
 * les lecteurs historiques. Ce qui sépare les applications, c'est désormais
 * `regle` — appliquée APRÈS la base, sur des ensembles eux-mêmes mémoïsés par
 * run (`appliquerRegleApplication`). Sans `regle` (schéma 0256 absent), le
 * pool est celui d'avant au contenu près : le filtre application était un
 * no-op en prod (comptes actifs et contenus labellisés prêts tous Sophia,
 * vérifié en base avant ce changement).
 *
 * Les messages d'erreur (« Slideshows du label », « Slideshows prêts ») sont
 * conservés au mot près : ils remontent tels quels dans les rapports de run.
 */
export async function poolContenusPrets(
  supabase: Supabase,
  labelIds: string[],
  args: { ugcAi: boolean; regle?: RegleApplication | null },
  memo?: MemoAssignation,
): Promise<ContenuCandidat[]> {
  const lire = async () => {
    const contenusLabel = await contenuIdsDesLabels(
      supabase,
      labelIds,
      "Slideshows du label",
      memo,
    );
    if (contenusLabel.length === 0) return [];
    // UGC AI ↔ slideshows ugc_compatible ; créateurs classiques ↔ non-UGC.
    return await lireParLots<ContenuCandidat>(
      contenusLabel,
      "Slideshows prêts",
      (lot) =>
        supabase
          .from("contenus")
          .select(
            "id, musique_url, musique_titre, musique_plateforme, ugc_compatible, accroche_norm, couverture_empreinte",
          )
          .eq("statut", "valide")
          .eq("import_statut", "done")
          .eq("ugc_compatible", args.ugcAi)
          .in("id", lot),
    );
  };
  // Copie du tableau, même raison que pour les ids de labels : l'appelant en
  // dérive `contenuIds` / `meta` et ne doit pas pouvoir abîmer l'entrée du mémo.
  const base = memo
    ? [...(await memoiser(memo.pool, `${cleLabels(labelIds)}::${args.ugcAi ? "ugc" : "std"}`, lire))]
    : await lire();
  if (!args.regle) return base;
  return await appliquerRegleApplication(supabase, base, args.regle, args.ugcAi, memo);
}

/**
 * Historique des passages de CE compte sur les contenus candidats.
 *
 * DEUX bornes à tenir, et une seule était tenue. `lireParLots` découpe le
 * FILTRE (100 `contenu_id` par requête) : il protège du 400 sur URL trop
 * longue, pas de la troncature à `max-rows`. Or la relation est many-to-one —
 * un compte a plusieurs passages par contenu, et un lot de 100 contenus peut
 * donc ramener bien plus de 100 lignes. Découper le filtre ne borne pas le
 * résultat.
 *
 * Volumétrie d'aujourd'hui, faite honnêtement : un compte tourne à ~2 passages
 * par jour (quota 1–3, plus les rappels J+7), l'historique remonte à juillet,
 * soit ~120 passages sur 60 jours. Le résultat est de toute façon borné par le
 * nombre TOTAL de passages du compte, et encore réparti sur ~19 lots. Les 1000
 * lignes sont hors d'atteinte aujourd'hui : il faudrait ~500 jours de compte à
 * quota plein, tous ses passages tombant sur les mêmes 100 contenus.
 *
 * On pagine quand même, parce qu'ici ça ne coûte RIEN. `lireTout` sort sur page
 * courte : une lecture qui rend 120 lignes pour une page de 999 demandées fait
 * exactement UN aller-retour, comme avant. On n'échange donc pas du temps
 * contre de la sûreté, on retire une échéance — celle du jour où le compte le
 * plus ancien de la flotte franchit le plafond, et où le garde-fou de
 * complétude se mettrait à lever dans la boucle de pioche.
 *
 * L'ancre est `passages.id` (uuid, unique sur toute la table) et non
 * `contenu_id` : avec plusieurs passages par contenu, `contenu_id` n'est pas
 * unique et la pagination sauterait ou reboucherait — c'est le piège décrit
 * dans `lots.ts`. L'ordre de lecture n'a aucun effet en aval : l'appelant
 * n'agrège qu'un maximum de dates par contenu.
 */
export async function lireHistoriquePassages(
  supabase: Supabase,
  compteId: string,
  contenuIds: string[],
  // Chemin multi-app seulement : `application_id` (colonne 0256) pour l'écart
  // minimal entre deux applications. Ailleurs, le select reste celui d'avant.
  avecApplication = false,
): Promise<PassageHisto[]> {
  const colonnes = avecApplication
    ? "id, contenu_id, date_publication_prevue, application_id, posts(est_test)"
    : "id, contenu_id, date_publication_prevue, posts(est_test)";
  const hist: PassageHisto[] = [];
  for (const lot of decouperEnLots(contenuIds, LOT_IDS)) {
    const lignes = await lireTout<PassageHisto>(
      `Historique des passages (${lot.length} contenu(s))`,
      async (curseur, taille) => {
        let q = supabase
          .from("passages")
          .select(colonnes)
          .eq("compte_id", compteId)
          .in("contenu_id", lot);
        if (curseur) q = q.gt("id", curseur.id);
        // Select dynamique : le typage de postgrest-js ne sait pas le lire.
        const { data, error } = await q.order("id", { ascending: true }).limit(taille);
        return { data: (data ?? null) as unknown as PassageHisto[] | null, error };
      },
      { ancre: (h) => h.id },
    );
    hist.push(...lignes);
  }
  return hist;
}

const signatureDe = (c: { accroche_norm?: string | null; couverture_empreinte?: string | null }): Signature => ({
  accroche: c.accroche_norm || null,
  empreinte: estEmpreinte(c.couverture_empreinte) ? c.couverture_empreinte : null,
});

/**
 * Doublons d'accroche ou de couverture (décision d'Adrien du 28/10) : pour
 * chaque contenu du pool qui partage l'accroche ou l'image de couverture d'un
 * AUTRE contenu posté (ou assigné) sur CE compte à moins de
 * `ecartMinMemeAccroche` jours du jour visé, l'écart en jours au plus proche.
 * Le contenu n'est pas écarté : l'appelant le relègue en dernier recours,
 * comme un contenu posté récemment (0271). Les contenus déjà pris dans cette
 * session comptent pour le jour même.
 *
 * Ne bloque jamais un créneau : règle éteinte, pool sans signature ou lecture
 * en panne rendent une carte vide, et le tirage d'avant s'applique.
 */
async function doublonsRecents(
  supabase: Supabase,
  compteId: string,
  jour: string,
  jours: number,
  pool: ContenuCandidat[],
  session: string[],
  exclureTests: boolean,
  memo?: MemoAssignation,
): Promise<Map<string, number>> {
  if (jours <= 0) return new Map();
  const candidats: Array<[string, Signature]> = pool
    .map((c): [string, Signature] => [c.id, signatureDe(c)])
    .filter(([, s]) => s.accroche !== null || s.empreinte !== null);
  if (candidats.length === 0) return new Map();
  try {
    const debut = new Date(Date.parse(`${jour}T00:00:00Z`) - jours * 86_400_000).toISOString().slice(0, 10);
    const fin = new Date(Date.parse(`${jour}T00:00:00Z`) + jours * 86_400_000).toISOString().slice(0, 10);
    const lignes = await lireTout<{ id: string; contenu_id: string; date_publication_prevue: string | null; posts?: PostLie }>(
      "Posts récents du compte",
      async (curseur, taille) => {
        let q = supabase
          .from("passages")
          .select("id, contenu_id, date_publication_prevue, posts(est_test)")
          .eq("compte_id", compteId)
          .gte("date_publication_prevue", debut)
          .lte("date_publication_prevue", fin);
        if (curseur) q = q.gt("id", curseur.id);
        const { data, error } = await q.order("id", { ascending: true }).limit(taille);
        return {
          data: (data ?? null) as unknown as Array<
            { id: string; contenu_id: string; date_publication_prevue: string | null; posts?: PostLie }
          > | null,
          error,
        };
      },
      { ancre: (l) => l.id },
    );
    const recents: PostRecent[] = [];
    for (const l of lignes) {
      if (exclureTests && estPassageDeTest(l.posts)) continue;
      if (!l.date_publication_prevue) continue;
      const ecart = ecartJours(l.date_publication_prevue, jour);
      if (ecart < jours) recents.push({ contenuId: l.contenu_id, ecart });
    }
    for (const cid of session) recents.push({ contenuId: cid, ecart: 0 });
    if (recents.length === 0) return new Map();

    // Signatures : celles du pool, puis celles des autres contenus postés
    // (autre label, autre application), lues une fois par run.
    const signatures = new Map<string, Signature>(candidats);
    const connues = memo?.signatures ?? new Map<string, Signature>();
    const aLire = [...new Set(recents.map((r) => r.contenuId))].filter((id) => !signatures.has(id) && !connues.has(id));
    if (aLire.length > 0) {
      const lues = await lireParLots<{ id: string; accroche_norm: string | null; couverture_empreinte: string | null }>(
        aLire,
        "Signatures des posts récents",
        (lot) => supabase.from("contenus").select("id, accroche_norm, couverture_empreinte").in("id", lot),
      );
      for (const id of aLire) connues.set(id, { accroche: null, empreinte: null });
      for (const c of lues) connues.set(c.id, signatureDe(c));
    }
    for (const r of recents) {
      const s = connues.get(r.contenuId);
      if (s && !signatures.has(r.contenuId)) signatures.set(r.contenuId, s);
    }
    return ecartsDoublons({ candidats, recents, signatures });
  } catch (e) {
    console.warn(`doublons d'accroche ignorés pour ${compteId} : ${e instanceof Error ? e.message : String(e)}`);
    return new Map();
  }
}

/** Explique pourquoi le pool labels ∩ langue est vide / trop petit. */
async function diagnostiquerPoolVide(
  supabase: Supabase,
  labelIds: string[],
  labelNoms: string[],
  langue: string,
  ugcAi = false,
  ignorerTierlist = false,
  memo?: MemoAssignation,
): Promise<string> {
  const labelsTxt = labelNoms.length > 0 ? labelNoms.join(", ") : `${labelIds.length} label(s)`;

  // Un diagnostic tronqué est pire qu'un diagnostic absent : il ferme
  // l'enquête. C'est ce texte que l'admin lit pour comprendre pourquoi un
  // créateur est tombé à 0 post/jour, et c'est lui qui sert de justification
  // écrite à la baisse de quota — il doit porter sur le pool entier.
  //
  // Mémo partagé avec la pioche : le diagnostic tombe juste après elle, sur les
  // mêmes labels, et relire tout le mapping pour écrire un message serait payer
  // une seconde fois la lecture la plus chère du chemin. Le `quoi` ne diverge
  // que dans le message d'une lecture en ÉCHEC — et un échec n'est jamais
  // mémoïsé, donc le message reste juste.
  const idsLabel = await contenuIdsDesLabels(
    supabase,
    labelIds,
    "Diagnostic — slideshows du label",
    memo,
  );
  if (idsLabel.length === 0) {
    return `Aucun slideshow tagué « ${labelsTxt} » dans la bibliothèque.`;
  }

  const prets = await lireParLots<{ id: string }>(
    idsLabel,
    "Diagnostic — slideshows prêts",
    (lot) =>
      supabase
        .from("contenus")
        .select("id")
        .eq("statut", "valide")
        .eq("import_statut", "done")
        .eq("ugc_compatible", ugcAi)
        .in("id", lot),
  );
  const idsPrets = prets.map((c) => c.id);
  if (idsPrets.length === 0) {
    return (
      `${idsLabel.length} slideshow(s) « ${labelsTxt} » mais aucun valide + import terminé` +
      (ugcAi ? " + checkmark UGC" : " (non-UGC)") +
      "."
    );
  }

  if (ignorerTierlist) {
    return (
      `Pool « ${labelsTxt} » × ${langue.toUpperCase()} épuisé (mode test sans tierlist) — ` +
      `${idsPrets.length} slideshow(s) prêt(s), déjà tout assigné ou deck impossible.`
    );
  }

  const etats = await lireParLots<{ contenu_id: string; restants: number; passages_prevus: number }>(
    idsPrets,
    "Diagnostic — état tierlist",
    (lot) =>
      supabase
        .from("contenu_tier_etat")
        .select("contenu_id, restants, passages_prevus")
        .in("contenu_id", lot),
  );
  const avecPassages = etats.filter((e) => (e.restants ?? 0) > 0).length;
  const dormants = etats.filter((e) => (e.passages_prevus ?? 0) <= 0).length;

  if (avecPassages === 0 && dormants === 0) {
    return (
      `${idsPrets.length} slideshow(s) « ${labelsTxt} » prêts, mais tous ont épuisé ` +
      `leurs passages et attendent leur requalification (minuit).`
    );
  }
  if (avecPassages === 0) {
    return (
      `Pool « ${labelsTxt} » épuisé : plus aucun passage à effectuer, ` +
      `${dormants} slideshow(s) en D disponibles au repêchage — ` +
      `le repêchage a échoué (concurrence) ou le deck ${langue.toUpperCase()} n'a pas pu être produit.`
    );
  }

  // Beaucoup de candidats : le pool n'est PAS vide — minuit a souvent
  // timeout avant d'atteindre ce compte (batch trop long).
  if (avecPassages >= 15) {
    return (
      `Pool « ${labelsTxt} » × ${langue.toUpperCase()} OK (${avecPassages} slideshow(s) avec passages à faire) — ` +
      `minuit n'a probablement pas atteint ce compte (timeout batch). ` +
      `Réassigne les incomplets (bouton parallèle) ; sinon baisse auto du quota.`
    );
  }

  return (
    `Pool « ${labelsTxt} » × ${langue.toUpperCase()} trop mince ` +
    `(${avecPassages} slideshow(s) avec passages à faire, ${dormants} en D) — ` +
    `importe / labellise d'autres slideshows (sinon minuit baisse le quota du créateur).`
  );
}

interface SlideStructure {
  position: number;
  media_id?: string | null;
  raw_url?: string | null;
  reference_url?: string | null;
  pinned?: boolean;
  critere?: string | null;
}

interface SlideLangue {
  position: number;
  texte_overlay: string | null;
  position_sophia: boolean;
  /** Contenu livré par un pod : l'image finie de CETTE langue (texte en dur). */
  media_id?: string | null;
  /**
   * Deck d'une autre application (deck_application.ts) : la slide source à
   * cette position faisait la promo d'un concurrent, son image n'est jamais
   * recopiée (`imageSlidePost`).
   */
  image_concurrente?: boolean;
  /**
   * 1078 : slide de fin d'une application (deck_application.ts) : son image vient de la banque (`media_id`) et
   * `reference_url` est l'exemple qui montre au poster où placer le texte.
   */
  reference_url?: string | null;
  fin_app?: boolean;
}

/**
 * Image et photo d'origine d'une slide du post matérialisé.
 *
 * Deck livré (pod) : l'image de la langue prime, et le poster n'a pas de
 * « photo d'origine » à recopier — tout est déjà sur l'image. Slide de fin
 * d'une application (1078) : l'image de la banque, et son exemple de placement. Sinon : l'image
 * résolue de la position (stockée, ou tirée de la banque du label).
 *
 * Slide `image_concurrente` dont la position a une image STOCKÉE : cette image
 * (capture de l'appli concurrente, logo…) n'est jamais reprise. On prend celle
 * d'une autre slide du même contenu (`positionImageNeutre` : la plus proche,
 * jamais la couverture), photo d'origine comprise ; aucune → pas d'image
 * (deck_application.ts refuse déjà un tel contenu en amont). Sans image
 * stockée, la position est tirée de la banque du label comme avant : rien du
 * concurrent à fuiter.
 */
export function imageSlidePost(
  s: SlideLangue,
  structure: readonly SlideStructure[],
  mediaResolus: ReadonlyMap<number, string | null>,
  mediaOk: ReadonlySet<string>,
  concurrentes: ReadonlySet<number> = new Set(),
): { media_id: string | null; reference_url: string | null } {
  const position = Number(s.position);
  const parPos = new Map(structure.map((v) => [Number(v.position), v]));
  const livree = s.media_id ?? null;
  let source = parPos.get(position);
  let mid = livree ?? mediaResolus.get(position) ?? source?.media_id ?? null;
  if (!livree && s.image_concurrente && source?.media_id) {
    const neutre = positionImageNeutre(
      structure.map((v) => ({
        position: Number(v.position),
        media_id: mediaResolus.get(Number(v.position)) ?? v.media_id ?? null,
      })),
      position,
      { exclues: concurrentes, utilisable: (id) => mediaOk.has(id) },
    );
    source = neutre === null ? undefined : parPos.get(neutre);
    mid = neutre === null ? null : (mediaResolus.get(neutre) ?? source?.media_id ?? null);
  }
  return {
    media_id: mid && mediaOk.has(mid) ? mid : null,
    // 1078 : la slide de fin porte son propre exemple (où placer le texte sur l'image de la banque).
    reference_url: s.reference_url ?? (livree ? null : (source?.reference_url ?? source?.raw_url ?? null)),
  };
}

/**
 * Crée le `posts` + `post_slides` que le poster consomme, liés au passage.
 * Deck déjà traduit + Sophia (assurerDeckPourLangue) → pipeline_statut = done.
 *
 * Important : un `media_id` fantôme (média supprimé) faisait échouer l'INSERT
 * `post_slides` (FK) après création du post — passage orphelin + post vide.
 * On nullifie les médias absents, et on rollback le post si les slides
 * n'ont pas pu être écrites.
 */
async function materialiserPostDepuisPassage(
  supabase: Supabase,
  args: {
    passageId: string;
    compteId: string;
    contenuId: string;
    jour: string;
    slides: SlideLangue[];
    musique_url: string | null;
    musique_titre: string | null;
    musique_plateforme: string | null;
    hashtags: string;
    estTest?: boolean;
    /**
     * Application promue (copie de `passages.application_id`). Absente ou
     * nulle : la colonne n'est pas écrite — défaut Sophia, et insert identique
     * à celui d'avant 0256 sur le chemin historique.
     */
    applicationId?: string | null;
  },
): Promise<string> {
  const { data: contenu, error: errC } = await supabase
    .from("contenus")
    .select("id, sujet_id, structure_slides, titre")
    .eq("id", args.contenuId)
    .single();
  if (errC || !contenu) throw errC ?? new Error("Contenu introuvable pour pont post");

  if (!args.slides.length) {
    throw new Error("Deck vide — impossible de matérialiser le post");
  }

  // Positions parfois number / parfois string selon JSONB : `imageSlidePost`
  // normalise la clé.
  const structure = (contenu.structure_slides ?? []) as SlideStructure[];

  const { parPos: mediaResolus, logs: visuelsLogs } = await resoudreVisuelsAssignation(
    supabase,
    args.contenuId,
    structure.map((s) => ({
      position: Number(s.position),
      media_id: s.media_id ?? null,
      pinned: Boolean(s.pinned && s.media_id),
      critere: s.critere ?? null,
      raw_url: s.raw_url ?? null,
      reference_url: s.reference_url ?? null,
    })) as SlideStructureManuel[],
  );
  if (visuelsLogs.some((l) => l.fallback)) {
    console.log(
      `[assignation] contenu=${args.contenuId} visuels ` +
        visuelsLogs
          .map((l) => `#${l.position}:${l.motif}`)
          .join(" · "),
    );
  }

  const mediaIds = [
    ...new Set(
      [...mediaResolus.values(), ...structure.map((s) => s.media_id), ...args.slides.map((s) => s.media_id)]
        .filter((id): id is string => typeof id === "string" && id.length > 0),
    ),
  ];
  const mediaOk = new Set<string>();
  if (mediaIds.length > 0) {
    // Bornée par le nombre de slides d'UN deck (une dizaine) : un média par id,
    // donc ni l'URL ni la réponse ne peuvent approcher leurs plafonds. On passe
    // quand même par `lireParLots` plutôt que de le supposer — le découpage est
    // sans coût sur un seul lot, et un deck qui exploserait un jour ne
    // casserait pas la matérialisation du post.
    const existants = await lireParLots<{ id: string }>(
      mediaIds,
      "Médias des slides du deck",
      (lot) => supabase.from("media_library").select("id").in("id", lot),
    );
    for (const m of existants) mediaOk.add(m.id);
  }

  const { data: post, error: errP } = await supabase
    .from("posts")
    .insert({
      compte_id: args.compteId,
      sujet_id: contenu.sujet_id ?? null,
      type: "contenu",
      statut: "assigne",
      date_publication_prevue: args.jour,
      musique_url: args.musique_url,
      musique_titre: args.musique_titre,
      musique_plateforme: args.musique_plateforme,
      hashtags: args.hashtags,
      pipeline_statut: "done",
      pipeline_etape: null,
      pipeline_erreur: null,
      est_test: Boolean(args.estTest),
      ...(args.applicationId ? { application_id: args.applicationId } : {}),
    })
    .select("id")
    .single();
  if (errP || !post) throw errP ?? new Error("Création post pont échouée");

  // Slides dont l'image source montre un concurrent : jamais données en
  // remplacement à une autre.
  const concurrentes = new Set(
    args.slides.filter((s) => s.image_concurrente).map((s) => Number(s.position)),
  );
  const rows = args.slides.map((s) => {
    const image = imageSlidePost(s, structure, mediaResolus, mediaOk, concurrentes);
    return {
      post_id: post.id,
      position: Number(s.position),
      media_id: image.media_id,
      texte_overlay: s.texte_overlay ?? "",
      position_sophia: Boolean(s.position_sophia),
      reference_url: image.reference_url,
    };
  });

  const { error: errS } = await supabase.from("post_slides").insert(rows);
  if (errS) {
    await supabase.from("posts").delete().eq("id", post.id);
    throw errS;
  }

  const { error: errL } = await supabase
    .from("passages")
    .update({
      post_id: post.id,
      visuels_resolution: visuelsLogs,
    })
    .eq("id", args.passageId);
  if (errL) {
    await supabase.from("posts").delete().eq("id", post.id);
    throw errL;
  }
  return post.id as string;
}

async function choisirContenu(
  supabase: Supabase,
  compteId: string,
  langue: string,
  labelIds: string[],
  jour: string,
  reglages: AssignationReglages,
  dejaCreesCetteSession: string[],
  ugcAi = false,
  opts: {
    ignorerTierlist?: boolean;
    exclureTestsHisto?: boolean;
    /** Règle d'application du pool (schéma 0256 en place) ; absente = pool d'avant. */
    regle?: RegleApplication | null;
    /**
     * Chemin multi-app : id de l'application du créneau. Écarte un contenu que
     * CE compte a passé pour une AUTRE application à moins de
     * ECART_MIN_JOURS_AUTRE_APPLICATION jours du jour assigné.
     */
    espacement?: string | null;
    /**
     * Application NON-Sophia du créneau (0270) : l'état tierlist (tier, cycle,
     * restants) et le repêchage D viennent de SES vues et de SA table, jamais
     * de `contenu_tier_etat` ni de `contenus`. Absente (tous les appels
     * Sophia) : lecture et repêchage d'avant, ligne pour ligne.
     */
    tiersApplication?: string | null;
  } = {},
  memo?: MemoAssignation,
): Promise<Candidat | null> {
  const ignorerTierlist = Boolean(opts.ignorerTierlist);
  // Labels du compte → contenus prêts. Invariant pendant le run : mémoïsé (voir
  // le bloc « Mémo de RUN »), au lieu d'être relu à chaque tentative de pioche.
  // Contenus livrés par un pod sans deck dans la langue du compte : hors pool.
  // Créneau d'une autre application : il leur faut le deck de CETTE application
  // fourni par le pod (jamais cuit pour un contenu livré).
  const appSlot = opts.regle?.application && opts.regle.application.id !== ID_SOPHIA
    ? opts.regle.application
    : null;
  const horsLangue = appSlot
    ? await contenusLivresHorsApplication(supabase, langue, appSlot)
    : await contenusLivresHorsLangue(supabase, langue);
  const contenus = (await poolContenusPrets(
    supabase,
    labelIds,
    { ugcAi, regle: opts.regle ?? null },
    memo,
  )).filter((c) => !horsLangue.has(c.id));
  if (contenus.length === 0) return null;

  const contenuIds = contenus.map((c) => c.id);
  const meta = new Map(contenus.map((c) => [c.id, c]));

  // État tierlist : passages publiés / en vol / restants sur le cycle courant.
  // Autre application (0270) : SON état, sur ses seuls passages.
  const tiersApplication = opts.tiersApplication ?? null;
  const etats: TierEtatLigne[] = tiersApplication
    ? await lireEtatsTierApplication(supabase, tiersApplication, contenuIds)
    : await lireParLots<TierEtatLigne>(
      contenuIds,
      "État tierlist",
      (lot) =>
        supabase
          .from("contenu_tier_etat")
          .select("contenu_id, tier, tier_cycle, passages_prevus, restants")
          .in("contenu_id", lot),
    );
  const etatParContenu = new Map(etats.map((e) => [e.contenu_id, e]));

  // Historique passages de CE compte (hors posts test si demandé).
  const espacement = opts.espacement ?? null;
  const hist = await lireHistoriquePassages(supabase, compteId, contenuIds, espacement !== null);
  const derniere = new Map<string, string>();
  /**
   * Même contenu, autre application, à moins de 7 jours sur CE compte : deux
   * decks quasi identiques se voleraient leurs stats au rattrapage et passeraient
   * pour du doublon aux yeux de TikTok. Écart SEC : le contenu sort du pool.
   *
   * À ne pas confondre avec `estPosteRecemment` plus bas, qui regarde le même
   * compte TOUTES applications confondues sur `ecartMinMemeContenu` jours, et
   * qui ne fait que reléguer. `dejaPoste`, lui, reste sans date : il n'ordonne
   * que les bandes de tirage.
   */
  const tropProches = new Set<string>();
  /**
   * Écart MINIMUM, en jours, entre le jour visé et un passage de ce contenu sur
   * ce compte. C'est lui, et non `derniere`, qui décide de la récence.
   *
   * La distinction n'est pas cosmétique : `derniere` ne garde que la date la
   * plus GRANDE, or `ecartJours` est une valeur absolue. Un passage à venir
   * au-delà de l'écart minimum — typiquement un rappel J+7 repoussé jour après
   * jour par `etalerRappels` sur un compte saturé — écrasait donc la date d'une
   * publication de la veille, et le contenu redevenait « de longue date ».
   * Reproduit : contenu publié il y a 2 jours ET reprogrammé dans 30 jours,
   * resservi devant un contenu jamais posté. C'était le symptôme d'origine,
   * rouvert par l'agrégat.
   */
  const ecartLePlusProche = new Map<string, number>();
  for (const h of hist) {
    if (opts.exclureTestsHisto && estPassageDeTest(h.posts)) continue;
    const d = h.date_publication_prevue ?? "";
    const prev = derniere.get(h.contenu_id);
    if (!prev || d > prev) derniere.set(h.contenu_id, d);
    if (d) {
      const ecart = ecartJours(d, jour);
      const connu = ecartLePlusProche.get(h.contenu_id);
      if (connu === undefined || ecart < connu) {
        ecartLePlusProche.set(h.contenu_id, ecart);
      }
    }
    if (
      espacement !== null &&
      d &&
      h.application_id &&
      h.application_id !== espacement &&
      ecartJours(d, jour) < ECART_MIN_JOURS_AUTRE_APPLICATION
    ) {
      tropProches.add(h.contenu_id);
    }
  }
  const idsTirables = tropProches.size === 0
    ? contenuIds
    : contenuIds.filter((cid) => !tropProches.has(cid));

  /**
   * Ce compte a-t-il posté ce contenu à moins de `ecartMinMemeContenu` jours du
   * jour visé ?
   *
   * C'est la règle anti-doublon rapproché. Avant elle, un poster recevait le
   * même deck — mêmes images ET même texte — à un ou deux jours d'intervalle :
   * `dejaPoste` ne faisait que rétrograder le contenu d'une bande, sans jamais
   * regarder la date, et le seul garde-fou daté ne valait qu'entre applications
   * différentes. Les langues à petit vivier (5 comptes en nl) épuisaient leur
   * bande de frais et retombaient sur du déjà vu dès le lendemain.
   *
   * Le contenu n'est pas écarté pour autant : `bandesDeTirage` le relègue en
   * dernier recours, derrière le bas de tierlist. Un doublon espacé vaut mieux
   * qu'un créneau vide.
   *
   * L'écart est en valeur absolue, donc un passage DÉJÀ PROGRAMMÉ pour demain
   * compte aussi — sans quoi la même nuit pourrait servir deux fois le contenu
   * à deux jours de suite. Une date illisible rend `ecartJours` infini, donc
   * « pas récent » : dans le doute on sert, on ne bloque pas.
   *
   * Ce sont les passages du compte, ASSIGNÉS et pas seulement publiés, qui
   * comptent : c'est bien ce que le créateur reçoit qui se répétait, et c'est
   * déjà la règle de `dejaPoste` depuis toujours. Un deck qu'il a sauté
   * compte donc comme vu, ce qui est le comportement voulu.
   */
  const ecartMin = reglages.ecartMinMemeContenu;
  const estPosteRecemment = (cid: string): boolean => {
    if (ecartMin <= 0) return false;
    const ecart = ecartLePlusProche.get(cid);
    return ecart !== undefined && ecart < ecartMin;
  };

  /**
   * Même accroche ou même couverture qu'un AUTRE contenu posté sur ce compte à
   * moins de `ecartMinMemeAccroche` jours (28/10) : relégué comme un contenu
   * posté récemment, dans le tirage comme dans le repêchage. Dans la zone de
   * dernier recours, l'écart retenu est celui du doublon le plus proche.
   */
  const tirables = new Set(idsTirables);
  const doublons = await doublonsRecents(
    supabase,
    compteId,
    jour,
    reglages.ecartMinMemeAccroche ?? 0,
    contenus.filter((c) => tirables.has(c.id)),
    dejaCreesCetteSession,
    Boolean(opts.exclureTestsHisto),
    memo,
  );
  const estRelegue = (cid: string): boolean => estPosteRecemment(cid) || doublons.has(cid);
  const ecartRetenu = (cid: string): number | null => {
    const ecarts = [ecartLePlusProche.get(cid), doublons.get(cid)].filter((e): e is number => e !== undefined);
    return ecarts.length ? Math.min(...ecarts) : null;
  };

  const construire = (cid: string, e: TierEtatLigne | undefined, repeche: boolean): Candidat | null => {
    const m = meta.get(cid);
    if (!m) return null;
    const tier = estTier(e?.tier) ? e!.tier : "D";
    return {
      contenuId: cid,
      tier,
      tierCycle: e?.tier_cycle ?? 0,
      restants: e?.restants ?? 0,
      repeche,
      slides: null,
      musique_url: m.musique_url,
      musique_titre: m.musique_titre,
      musique_plateforme: m.musique_plateforme,
      dejaPoste: derniere.has(cid),
      posteRecemment: estRelegue(cid),
      ecartDepuisDernier: ecartRetenu(cid),
      derniereDate: derniere.get(cid) ?? null,
    };
  };

  // Pool du jour : les contenus qui ont encore des passages à effectuer.
  // Un passage assigné mais jamais publié n'est pas consommé — la vue le
  // compte « en vol » une semaine, puis il retourne au pool.
  const pool: Candidat[] = [];
  for (const cid of idsTirables) {
    if (dejaCreesCetteSession.includes(cid)) continue;
    const e = etatParContenu.get(cid);
    if (!ignorerTierlist && (e?.restants ?? 0) <= 0) continue;
    const candidat = construire(cid, e, false);
    if (!candidat) continue;
    pool.push(candidat);
  }

  // Bandes servies dans l'ordre : B+ d'abord, et seulement si le pool n'a plus
  // rien en B ou au-dessus, le bas de tierlist (C, D repêché dont le passage
  // est encore en vol). Un contenu peut repasser sur le même compte, mais plus
  // à n'importe quel rythme : posté depuis moins de `ecartMinMemeContenu`
  // jours, il part dans la zone de dernier recours, servie plus bas.
  const bandes = bandesDeTirage(pool);
  for (const bande of bandes.slice(0, BANDES_AVANT_DERNIER_RECOURS)) {
    const pick = tirerAuHasard(bande);
    if (pick) return pick;
  }

  /** Resservir un contenu que ce compte vient de poster. Vraiment en dernier. */
  const dernierRecours = (): Candidat | null => {
    for (const bande of bandes.slice(BANDES_AVANT_DERNIER_RECOURS)) {
      const pick = tirerAuHasard(bande);
      if (pick) return pick;
    }
    return null;
  };

  // Il ne reste que du récent, ou rien : on repêche un contenu en D et on lui
  // redonne un passage. Le repêchage est par compte — inutile de réveiller un D
  // que personne ne peut poster (labels / application / UGC).
  //
  // Il passe AVANT le dernier recours, et c'est tout l'intérêt : le pool du
  // jour ne retient que les contenus à `restants > 0`, alors que les labels du
  // compte portent souvent des dizaines de D dormants qu'il n'a JAMAIS postés,
  // atteignables par ce seul chemin. Un contenu neuf en D vaut mieux que le
  // deck d'hier. Sur le label le plus maigre de la flotte, 12 contenus ont du
  // budget contre 53 dormants : c'est la différence entre de la variété et une
  // boucle.
  if (ignorerTierlist) return dernierRecours();
  const repeche = tiersApplication
    ? await repecherContenuDApplication(
      supabase,
      tiersApplication,
      idsTirables,
      etatParContenu,
      dejaCreesCetteSession,
      reglages.repechagePassages,
      construire,
      estRelegue,
    )
    : await repecherContenuD(
      supabase,
      idsTirables,
      etatParContenu,
      dejaCreesCetteSession,
      reglages.repechagePassages,
      construire,
      estRelegue,
    );
  return repeche ?? dernierRecours();
}

interface TierEtatLigne {
  contenu_id: string;
  tier: Tier;
  tier_cycle: number;
  passages_prevus: number;
  restants: number;
  /** Vues par application (0270) seulement : une ligne existe dans la table. */
  materialise?: boolean;
}

/**
 * Repêche un contenu en D (0 passage prévu) et lui rend un passage, pour
 * combler le pool quand il y a plus de créneaux que de passages à effectuer.
 *
 * Le `eq("passages_prevus", 0)` rend l'opération atomique : deux comptes
 * assignés en parallèle ne peuvent pas repêcher le même contenu.
 */
async function repecherContenuD(
  supabase: Supabase,
  contenuIds: string[],
  etatParContenu: Map<string, TierEtatLigne>,
  dejaCreesCetteSession: string[],
  passages: number,
  construire: (cid: string, e: TierEtatLigne | undefined, repeche: boolean) => Candidat | null,
  estPosteRecemment: (cid: string) => boolean,
): Promise<Candidat | null> {
  const dormants = contenuIds.filter((cid) => {
    if (dejaCreesCetteSession.includes(cid)) return false;
    const e = etatParContenu.get(cid);
    return e !== undefined && e.passages_prevus <= 0;
  });
  if (dormants.length === 0) return null;

  // Ordre aléatoire : le repêchage ne doit pas toujours réveiller les mêmes.
  for (let i = dormants.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [dormants[i], dormants[j]] = [dormants[j], dormants[i]];
  }

  // Puis les fraîchement postés en queue. Le repêchage ne passe pas par
  // `bandesDeTirage` : c'était le dernier chemin par lequel un doublon
  // rapproché pouvait encore sortir. Il reste tirable, mais après les autres.
  const ordonnes = [
    ...dormants.filter((cid) => !estPosteRecemment(cid)),
    ...dormants.filter((cid) => estPosteRecemment(cid)),
  ];

  for (const cid of ordonnes.slice(0, 10)) {
    const { data, error } = await supabase
      .from("contenus")
      .update({ passages_prevus: passages })
      .eq("id", cid)
      .eq("passages_prevus", 0)
      .select("id, tier, tier_cycle")
      .maybeSingle();
    if (error || !data) continue;
    const etat: TierEtatLigne = {
      contenu_id: cid,
      tier: estTier(data.tier) ? (data.tier as Tier) : "D",
      tier_cycle: Number(data.tier_cycle ?? 0),
      passages_prevus: passages,
      restants: passages,
    };
    etatParContenu.set(cid, etat);
    return construire(cid, etat, true);
  }
  return null;
}

/**
 * Repêchage D d'une application NON-Sophia (0270) : même règle que
 * `repecherContenuD`, sur `contenu_tiers_application` et jamais sur `contenus`.
 *
 * Seule une ligne MATÉRIALISÉE à 0 passage dort : une ligne paresseuse
 * éligible a toujours son tier d'entrée (C au moins), et une ligne non
 * éligible n'est pas dans le pool. Le `eq("passages_prevus", 0)` rend
 * l'opération atomique, comme côté Sophia.
 */
async function repecherContenuDApplication(
  supabase: Supabase,
  applicationId: string,
  contenuIds: string[],
  etatParContenu: Map<string, TierEtatLigne>,
  dejaCreesCetteSession: string[],
  passages: number,
  construire: (cid: string, e: TierEtatLigne | undefined, repeche: boolean) => Candidat | null,
  estPosteRecemment: (cid: string) => boolean,
): Promise<Candidat | null> {
  const dormants = contenuIds.filter((cid) => {
    if (dejaCreesCetteSession.includes(cid)) return false;
    const e = etatParContenu.get(cid);
    return e !== undefined && e.materialise === true && e.passages_prevus <= 0;
  });
  if (dormants.length === 0) return null;

  // Ordre aléatoire : le repêchage ne doit pas toujours réveiller les mêmes.
  for (let i = dormants.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [dormants[i], dormants[j]] = [dormants[j], dormants[i]];
  }

  // Puis les fraîchement postés en queue, comme côté Sophia : le repêchage ne
  // passe pas par `bandesDeTirage`, il lui faut sa propre mise en queue.
  const ordonnes = [
    ...dormants.filter((cid) => !estPosteRecemment(cid)),
    ...dormants.filter((cid) => estPosteRecemment(cid)),
  ];

  for (const cid of ordonnes.slice(0, 10)) {
    const { data, error } = await supabase
      .from(TABLE_TIERS_APPLICATION)
      .update({ passages_prevus: passages, updated_at: new Date().toISOString() })
      .eq("contenu_id", cid)
      .eq("application_id", applicationId)
      .eq("passages_prevus", 0)
      .select("tier, tier_cycle")
      .maybeSingle();
    if (error || !data) continue;
    const etat: TierEtatLigne = {
      contenu_id: cid,
      tier: estTier(data.tier) ? (data.tier as Tier) : "D",
      tier_cycle: Number(data.tier_cycle ?? 0),
      passages_prevus: passages,
      restants: passages,
      materialise: true,
    };
    etatParContenu.set(cid, etat);
    return construire(cid, etat, true);
  }
  return null;
}

/** Assigne tous les comptes actifs pour un jour. */
export type AssignationCompteResultat = {
  compteId: string;
  crees: number;
  passageIds?: string[];
  erreur?: string;
  raison?: string;
  quotaBaisse?: QuotaBaisse & { nom?: string };
  /** Créneaux repliés sur Sophia (multi-app) — Pilotage les affiche. */
  replis?: RepliCreneau[];
  /** Voir AssignationCompteDetail.nonServable. */
  nonServable?: boolean;
};

/**
 * Tous les comptes actifs (`select("*")`), paginés sur `id`.
 *
 * Une seule lecture non bornée suffisait tant que la flotte tenait sous le
 * plafond PostgREST (max-rows = 1000) ; elle l'a passé le 27/11 et le garde-fou
 * de complétude a arrêté l'assignation de la nuit. `compteId` cible un compte.
 */
// deno-lint-ignore no-explicit-any
export async function lireComptesActifs(supabase: Supabase, compteId: string | null = null): Promise<any[]> {
  // deno-lint-ignore no-explicit-any
  return await lireTout<any>(
    "Comptes actifs",
    (curseur, taille) => {
      let q = supabase.from("comptes").select("*").eq("is_active", true);
      if (compteId) q = q.eq("id", compteId);
      if (curseur) q = q.gt("id", curseur.id as string);
      return q.order("id", { ascending: true }).limit(taille);
    },
    { ancre: (c) => c.id as string },
  );
}

/** Comptes en process (warmup OK, pas UGC video ni vidéos uniquement) encore sous leur quota du jour. */
export async function listerComptesSousQuota(
  supabase: Supabase,
  jour: string,
  opts: { ignorerWarmup?: boolean } = {},
  // deno-lint-ignore no-explicit-any
): Promise<any[]> {
  // 28/11 : la flotte a passé 1000 comptes actifs (1037) et la lecture non
  // bornée d'ici a levé sur le garde-fou de complétude, comme annoncé : le drain
  // de minuit s'est arrêté avant le premier compte et la journée est partie sans
  // posts. Pagination keyset sur `id` (voir `lireComptesActifs`). L'ordre de
  // service du drain devient celui des `id` : déterministe, et sans effet sur qui
  // est servi — la chaîne écarte déjà les comptes en échec (`exclus`), donc la
  // tête de file ne peut plus retenir le reste.
  const comptesBruts = await lireComptesActifs(supabase);

  const maintenant = Date.now();
  // Une recrue en rouge pas encore décidée ne reçoit pas de posts (0392).
  const rouges = opts.ignorerWarmup ? new Set<string>() : await posteursEnRouge(supabase);
  const comptes = (comptesBruts ?? []).filter((c) => {
    if (c.type_compte === "cm") return false;
    if (Boolean(c.ugcv)) return false;
    if (c.videos_uniquement) return false;
    // Quota 0 (legacy) = toujours à traiter (plancher 1).
    if (opts.ignorerWarmup) return true;
    if (compteBloque(c, rouges)) return false;
    const ends = c.warmup_ends_at as string | null | undefined;
    if (!ends) return false;
    return new Date(ends).getTime() <= maintenant;
  });
  if (comptes.length === 0) return [];

  const ids = comptes.map((c) => c.id as string);
  const faits = new Map<string, number>();
  // Découpage du filtre ET pagination de la réponse : ce sont deux bornes
  // différentes et il faut les deux ici. `in(compte_id, …)` borne l'URL (la
  // panne 400 du 20/08) ; la relation est many-to-one — plusieurs posts par
  // compte et par jour —, donc un lot de 100 comptes peut rendre bien plus de
  // 100 lignes et c'est la RÉPONSE qui peut être rognée à `max-rows`.
  //
  // Aujourd'hui : 100 comptes × (quota ≤ 3 + rappels J+7) ≈ 400 lignes, sous le
  // plafond de 1000. On pagine quand même parce que `lireTout` sort sur page
  // courte : une page de 400 lignes pour 999 demandées, c'est UN aller-retour,
  // exactement comme avant. Ce qu'on retire, c'est l'échéance — le jour où le
  // plafond serait franchi, le garde-fou lèverait ICI, c'est-à-dire AVANT la
  // boucle par compte et hors de son try/catch : le drain entier s'arrêterait
  // et la flotte passerait la nuit sans post. Une lecture placée sur ce
  // chemin-là n'a pas le droit d'avoir une échéance.
  //
  // L'ancre est `posts.id` (uuid unique) : `compte_id` en aurait plusieurs par
  // valeur. L'ordre de lecture est sans effet, on ne fait que compter.
  for (const lot of decouperEnLots(ids, LOT_IDS)) {
    const posts = await lireTout<{ id: string; compte_id: string }>(
      `Posts du jour (${lot.length} compte(s))`,
      (curseur, taille) => {
        let q = supabase
          .from("posts")
          .select("id, compte_id")
          .in("compte_id", lot)
          .eq("date_publication_prevue", jour)
          .eq("est_test", false);
        if (curseur) q = q.gt("id", curseur.id);
        return q.order("id", { ascending: true }).limit(taille);
      },
      { ancre: (p) => p.id },
    );
    for (const p of posts) {
      const cid = p.compte_id as string;
      faits.set(cid, (faits.get(cid) ?? 0) + 1);
    }
  }

  return comptes.filter((c) => {
    const brut = Number(c.posts_par_jour ?? 1);
    const q = !Number.isFinite(brut) ? 1 : Math.min(3, Math.max(1, Math.round(brut)));
    return (faits.get(c.id as string) ?? 0) < q;
  });
}

/**
 * Drain : un lot de comptes sous-quota, puis auto-chaîne tant qu'il en reste.
 * Évite le timeout cron (280s) qui laissait 50+ comptes sans post.
 */
export async function assignerDrainLot(
  supabase: Supabase,
  jour: string,
  opts: AssignationOpts = {},
  exclus: string[] = [],
): Promise<{
  resultats: AssignationCompteResultat[];
  restants: number;
  traites: number;
  echecs: string[];
}> {
  const sousQuota = await listerComptesSousQuota(supabase, jour, {
    ignorerWarmup: Boolean(opts.ignorerWarmup),
  });
  // BLOCAGE EN TÊTE DE FILE — le lot est toujours pris en tête d'une liste sans
  // `order()`, donc dans l'ordre de tas de `comptes`. Un compte dont
  // `assignerCompteJour` lève n'écrit rien : il reste sous quota, sa ligne ne
  // bouge pas dans le tas, et il revient dans les 8 premiers à la génération
  // suivante. Huit comptes en échec suffisaient donc à retenir les 123 autres
  // pendant les 40 générations de la chaîne. Tant que l'échec restait rare
  // (l'ancienne sortie gracieuse baissait le quota, donc écrivait, donc faisait
  // avancer la file) ça ne se voyait pas ; le garde-fou de complétude, qui lève
  // sur une lecture douteuse, en fait un mode de panne ordinaire.
  //
  // La chaîne transporte donc les comptes déjà tentés en échec, et ils sortent
  // du calcul des restants : la file avance, et le drain s'arrête quand il ne
  // reste que des comptes qu'on a déjà tentés — leurs erreurs sont dans le
  // journal du run, pas noyées dans 40 générations identiques.
  const ecartes = new Set(exclus);
  const eligibles = ecartes.size > 0
    ? sousQuota.filter((c) => !ecartes.has(c.id as string))
    : sousQuota;
  const lot = eligibles.slice(0, DRAIN_BATCH);
  if (lot.length === 0) {
    return { resultats: [], restants: 0, traites: 0, echecs: [] };
  }
  const reglages = await chargerAssignationReglages(supabase);
  // Budget de cuisson des decks des autres applications pour CE lot (voir
  // BUDGET_DECKS_APPLICATION_MS) : la chaîne de la nuit ne doit jamais mourir
  // sur un modèle lent.
  opts = { ...opts, echeance: opts.echeance ?? Date.now() + BUDGET_DECKS_APPLICATION_MS };
  // Un mémo pour TOUT le lot : les comptes d'une même application partagent
  // largement leurs labels, donc le mapping label → contenus n'est lu qu'une
  // fois pour les 8 comptes du lot au lieu d'une fois par tentative de pioche.
  const memo = creerMemoAssignation();
  const resultats = await mapPool(lot, LARGEUR_ASSIGNATION, async (compte) => {
    const nom =
      (compte.persona_nom as string | null) ??
      (compte.handle_tiktok as string | null) ??
      String(compte.id).slice(0, 8);
    try {
      const detail = await assignerCompteJour(supabase, compte, jour, reglages, opts, memo);
      return {
        compteId: compte.id as string,
        crees: detail.ids.length,
        passageIds: detail.ids,
        raison: detail.raison,
        quotaBaisse: detail.quotaBaisse
          ? { ...detail.quotaBaisse, nom }
          : undefined,
        replis: detail.replis,
        nonServable: detail.nonServable,
      };
    } catch (e) {
      return {
        compteId: compte.id as string,
        crees: 0,
        // Une erreur PostgREST n'est pas une Error : String() donnait « [object Object] » (2/11).
        erreur: messageErreur(e),
      };
    }
  });
  // Le verdict de la nuit, compte par compte (0267). Minuit passe par CE drain,
  // pas par `assignerTousComptes` : sans cette ligne, le journal restait vide
  // la nuit et le panneau retombait sur une raison reconstituée après coup,
  // donc fausse. `journaliser` rattrape ses erreurs : jamais d'échec du lot ni
  // de la chaîne pour une trace. Les lignes de `lot` viennent de
  // `listerComptesSousQuota` (`select("*")`) : `posts_par_jour` y est.
  await journaliser(supabase, jour, lot, resultats);
  return {
    resultats,
    restants: Math.max(0, eligibles.length - lot.length),
    traites: lot.length,
    // Un compte non servable (multi-app) sort de la chaîne comme un compte en
    // échec : il ne lève pas, ne baisse pas son quota, donc ne quitterait
    // jamais la tête de file. Les autres comptes à 0 créé gardent leur
    // comportement d'avant.
    echecs: resultats
      .filter((r) => r.erreur !== undefined || r.nonServable)
      .map((r) => r.compteId),
  };
}

/** Kick fire-and-forget du drain assignation (auto-chaîne côté Edge). */
export function kickAssignationDrain(
  request: Request,
  body: Record<string, unknown>,
): void {
  const url = Deno.env.get("SUPABASE_URL");
  if (!url) return;
  const secret = secretCronConnu();
  const auth = request.headers.get("Authorization");
  const headers: Record<string, string> = {
    "content-type": "application/json",
  };
  if (secret) headers["x-cron-secret"] = secret;
  else if (auth) headers.Authorization = auth;

  const target = `${url}/functions/v1/assignation`;
  const edge = (globalThis as {
    EdgeRuntime?: { waitUntil: (p: Promise<unknown>) => void };
  }).EdgeRuntime;

  const p = fetch(target, {
    method: "POST",
    headers,
    body: JSON.stringify({ ...body, drain: true }),
  }).catch(() => null);
  if (edge?.waitUntil) edge.waitUntil(p);
}

export async function assignerTousComptes(
  supabase: Supabase,
  jour: string,
  compteId: string | null = null,
  opts: AssignationOpts | boolean = {},
): Promise<AssignationCompteResultat[]> {
  const o: AssignationOpts = typeof opts === "boolean" ? { forcer: opts } : (opts ?? {});
  const reglages = await chargerAssignationReglages(supabase);
  // Paginée comme `listerComptesSousQuota` (plus de 1000 comptes actifs depuis le 27/11).
  const comptesBruts = await lireComptesActifs(supabase, compteId);

  // Warmup : uniquement les comptes dont warmup_ends_at est passé (en process).
  // Mode test : on peut cibler un compte hors process (ignorerWarmup).
  // UGCV : hors pipeline slideshow (même en test ciblé on laisse
  // assignerCompteJour renvoyer la raison — sauf filtre batch minuit).
  const maintenant = Date.now();
  // Une recrue en rouge pas encore décidée ne reçoit pas de posts (0392) ;
  // un compte ciblé à la main passe.
  const rouges = o.ignorerWarmup || compteId ? new Set<string>() : await posteursEnRouge(supabase);
  const comptes = (comptesBruts ?? []).filter((c) => {
    if (c.type_compte === "cm" && !compteId) return false;
    if (Boolean(c.ugcv) && !compteId) return false;
    if (c.videos_uniquement && !compteId) return false;
    if (o.ignorerWarmup) return true;
    if (compteBloque(c, rouges)) return false;
    const ends = c.warmup_ends_at as string | null | undefined;
    if (!ends) return false; // pas démarré → hors process
    return new Date(ends).getTime() <= maintenant;
  });

  // Même mémo pour toute la flotte de ce run : voir `assignerDrainLot`.
  const memo = creerMemoAssignation();
  const resultats = await mapPool(comptes, LARGEUR_ASSIGNATION, async (compte) => {
    const nom =
      (compte.persona_nom as string | null) ??
      (compte.handle_tiktok as string | null) ??
      String(compte.id).slice(0, 8);
    try {
      const detail = await assignerCompteJour(supabase, compte, jour, reglages, o, memo);
      return {
        compteId: compte.id as string,
        crees: detail.ids.length,
        passageIds: detail.ids,
        raison: detail.raison,
        quotaBaisse: detail.quotaBaisse
          ? { ...detail.quotaBaisse, nom }
          : undefined,
        replis: detail.replis,
        nonServable: detail.nonServable,
      };
    } catch (e) {
      return {
        compteId: compte.id as string,
        crees: 0,
        // Une erreur PostgREST n'est pas une Error : String() donnait « [object Object] » (2/11).
        erreur: messageErreur(e),
      };
    }
  });

  // Le journal garde le VERDICT DU JOUR, celui que le panneau Minuit affiche.
  // Une assignation TEST n'en est pas un (posts invisibles, hors quota) : rien
  // n'est écrit. Une assignation FORCÉE (recharge posteur, révocation, post de
  // plus) refait UN créneau : elle n'écrase pas le verdict de la nuit, elle ne
  // l'écrit que s'il n'y en a pas encore. Une réassignation manuelle ordinaire,
  // elle, le remplace : c'est elle qui explique l'état courant.
  if (!o.test) {
    await journaliser(supabase, jour, comptes, resultats, { garderExistant: Boolean(o.forcer) });
  }
  return resultats;
}

/**
 * Écrit le verdict de minuit, compte par compte.
 *
 * NE DOIT JAMAIS FAIRE ÉCHOUER L'ASSIGNATION. Les passages sont déjà créés
 * quand on arrive ici : perdre la trace est regrettable, perdre les posts
 * serait grave. Une panne d'écriture se contente donc d'un warn.
 *
 * `upsert` et non `insert` : une réassignation manuelle dans la journée doit
 * remplacer le verdict de la nuit, pas en empiler un second. C'est le dernier
 * qui explique l'état courant. `garderExistant` (assignation forcée : un
 * créneau refait, pas un verdict) : `ignoreDuplicates`, la ligne déjà écrite
 * pour ce (compte, jour) reste telle quelle.
 */
async function journaliser(
  supabase: Supabase,
  jour: string,
  // deno-lint-ignore no-explicit-any
  comptes: any[],
  resultats: Array<{ compteId: string; crees: number; raison?: string; erreur?: string }>,
  opts: { garderExistant?: boolean } = {},
): Promise<void> {
  if (resultats.length === 0) return;
  const quotaParCompte = new Map<string, number | null>(
    comptes.map((c) => [c.id as string, (c.posts_par_jour as number | null) ?? null]),
  );
  try {
    const { error } = await supabase.from("assignation_journal").upsert(
      resultats.map((r) => ({
        compte_id: r.compteId,
        jour,
        quota: quotaParCompte.get(r.compteId) ?? null,
        crees: r.crees,
        raison: r.raison ?? null,
        erreur: r.erreur ?? null,
        maj_at: new Date().toISOString(),
      })),
      { onConflict: "compte_id,jour", ignoreDuplicates: Boolean(opts.garderExistant) },
    );
    if (error) console.warn(`[journal assignation] ${error.message}`);
  } catch (e) {
    console.warn(`[journal assignation] ${e instanceof Error ? e.message : String(e)}`);
  }
}

export { DRAIN_MAX_CHAIN };

/**
 * Annule une assignation test : supprime posts `est_test` + passages liés
 * (+ médias UGC face-swap créés pour ces posts). Comme si rien n'avait existé.
 */
export async function annulerAssignationTest(
  supabase: Supabase,
  compteId: string,
  jour: string,
): Promise<{ posts: number; passages: number; medias: number }> {
  // Un compte, un jour, et seulement les posts `est_test` : quelques unités.
  // Mais RIEN ne les purge à part cette fonction — un admin qui enchaîne les
  // essais sans annuler les accumule. La lecture reste donc non bornée ici (le
  // garde-fou lèverait à 1000 posts de test sur un même jour, ce qui serait une
  // information en soi) ; ce sont les lectures DÉRIVÉES ci-dessous qui doivent
  // être découpées, parce qu'elles partent de cette liste.
  const { data: posts } = await supabase
    .from("posts")
    .select("id")
    .eq("compte_id", compteId)
    .eq("date_publication_prevue", jour)
    .eq("est_test", true);
  const postIds = (posts ?? []).map((p) => p.id as string);
  if (postIds.length === 0) {
    return { posts: 0, passages: 0, medias: 0 };
  }

  // `in(post_id, …)` sur une liste non bornée : au-delà de ~400 valeurs l'URL
  // PostgREST déborde et `verifierTailleIn` lève. Un passage par post au plus,
  // donc la réponse, elle, ne peut pas dépasser la taille du lot.
  const passages = await lireParLots<{ id: string }>(
    postIds,
    "Annulation test — passages liés",
    (lot) => supabase.from("passages").select("id").in("post_id", lot),
  );
  const passageIds = passages.map((p) => p.id);

  // Many-to-one : une dizaine de slides par post, donc 100 posts par lot
  // peuvent rendre un millier de lignes et se faire rogner à `max-rows`. Une
  // troncature ici laisserait des médias UGC orphelins en base après une
  // annulation qui se déclare complète — on pagine sur `post_slides.id`
  // (`post_id` n'est pas unique). Page courte = un seul aller-retour dans le
  // cas normal.
  const slides: Array<{ id: string; media_id: string | null }> = [];
  for (const lot of decouperEnLots(postIds, LOT_IDS)) {
    const page = await lireTout<{ id: string; media_id: string | null }>(
      `Annulation test — slides (${lot.length} post(s))`,
      (curseur, taille) => {
        let q = supabase
          .from("post_slides")
          .select("id, media_id")
          .in("post_id", lot)
          .not("media_id", "is", null);
        if (curseur) q = q.gt("id", curseur.id);
        return q.order("id", { ascending: true }).limit(taille);
      },
      { ancre: (s) => s.id },
    );
    slides.push(...page);
  }
  const mediaIds = [...new Set(slides.map((s) => s.media_id as string).filter(Boolean))];

  let mediasUgc: string[] = [];
  const cheminsUgc: string[] = [];
  if (mediaIds.length > 0) {
    // Un média par id : le découpage du filtre borne aussi la réponse.
    const medias = await lireParLots<{ id: string; storage_path: string | null }>(
      mediaIds,
      "Annulation test — médias UGC",
      (lot) =>
        supabase
          .from("media_library")
          .select("id, ugc_face_regen, storage_path")
          .in("id", lot)
          .eq("ugc_face_regen", true),
    );
    mediasUgc = medias.map((m) => m.id);
    for (const m of medias) {
      if (m.storage_path) cheminsUgc.push(m.storage_path);
    }
    if (cheminsUgc.length > 0) {
      await supabase.storage.from("medias").remove(cheminsUgc).catch(() => null);
    }
  }

  // Les suppressions passent par le même découpage : un `in(...)` trop long y
  // échouerait exactement comme en lecture, mais en laissant la base à moitié
  // nettoyée.
  for (const lot of decouperEnLots(passageIds, LOT_IDS)) {
    await supabase.from("passages").delete().in("id", lot);
  }
  for (const lot of decouperEnLots(postIds, LOT_IDS)) {
    await supabase.from("posts").delete().in("id", lot);
  }
  for (const lot of decouperEnLots(mediasUgc, LOT_IDS)) {
    await supabase.from("media_library").delete().in("id", lot);
  }

  return {
    posts: postIds.length,
    passages: passageIds.length,
    medias: mediasUgc.length,
  };
}

// ---------------------------------------------------------------------------
// Rappel J+7 — un passage qui perce repart sur le même compte
// ---------------------------------------------------------------------------

/**
 * Le compte sert-il encore l'application d'un rappel ?
 *
 * Un rappel recopie les slides de sa source, pub comprise. Si les labels du
 * compte ont changé depuis (compte existant passé en « Unswipe seul »),
 * rejouer la source publierait la pub d'une application qu'il ne sert plus :
 * une pub Sophia sur un compte 100 % Unswipe.
 *
 * Sophia : servie si un de ses labels la sert, ou s'il n'a aucun label utile
 * (aucun, ou des labels système seulement) — le rappel d'avant, inchangé.
 * Autre application : il faut un label qui la serve.
 *
 * DEUX NIVEAUX, comme l'assignation : avec une répartition EXPLICITE
 * (`repartition.parts` non `null`), l'application doit en plus y avoir une
 * part effective (`partsEffectives` sur les applications servies par ses
 * labels). Un compte réglé 100 % Unswipe dont le label sert aussi Sophia ne
 * rejoue pas un ancien post Sophia. Répartition absente ou `null` : la règle
 * d'avant, à l'identique. Pure.
 */
export function compteSertApplicationRappel(
  labels: readonly LabelRef[],
  liens: readonly LienLabelApplication[],
  applicationId: string,
  repartition: {
    parts: PartsApplications | null;
    /** application_id → slug (les parts sont par slug). */
    slugParId: ReadonlyMap<string, string>;
  } | null = null,
): boolean {
  const parApp = labelsParApplication(labels, liens);
  const servie = applicationId === ID_SOPHIA
    ? parApp.size === 0 || parApp.has(ID_SOPHIA)
    : parApp.has(applicationId);
  if (!servie || !repartition?.parts) return servie;
  const slug = (id: string) => repartition.slugParId.get(id) ?? (id === ID_SOPHIA ? SLUG_SOPHIA : id);
  const effectives = partsEffectives(repartition.parts, applicationsServies(labels, liens).map(slug));
  return (effectives[slug(applicationId)] ?? 0) > 0;
}

/**
 * Programme les rappels J+7 des passages au-delà du seuil de vues (50k).
 *
 * Le rappel rejoue l'EXACT même post sur le MÊME compte, hors de toute
 * assignation classique : il ne consomme pas de passage du budget tierlist et ne
 * compte pas dans le `m` de la requalification. Il occupe en revanche un créneau
 * du quota du jour — posé avant l'assignation, il lui prend sa place.
 *
 * Multi-applications : pas de rappel sur un compte dont les labels ne servent
 * plus l'application de la source, ni dont la répartition explicite ne lui
 * laisse plus de part (`compteSertApplicationRappel`). Le refus va dans
 * `erreurs`, sans lever : la source reste candidate, et repassera si les
 * labels ou la répartition reviennent.
 */
export async function programmerRappelsJ7(
  supabase: Supabase,
  opts: { dryRun?: boolean } = {},
): Promise<RappelsResultat> {
  // Un rappel rejoue le même post, donc la même application. Sans 0256 : ni
  // lecture ni écriture de la colonne, le rappel est celui d'avant (Sophia par
  // défaut). Sonde illisible : même repli (un rappel n'est pas une raison de
  // perdre l'étape ; au pire un rappel Unswipe serait compté Sophia).
  const etat = await sonderSchemaMultiApp(supabase);
  const multiApp = etat === "pret";
  // Labels → applications de chaque compte, lus une fois par compte et par run.
  // Avant 0256 (« absent ») : rien à vérifier, aucun label ne sert autre chose
  // que Sophia — le rappel d'avant, sans lecture de plus. Sonde illisible : on
  // vérifie quand même (`chargerLiensLabels` resonde, et lève si la base ne
  // répond toujours pas : le rappel est alors noté en erreur et repassera).
  //
  // La répartition du compte (`comptes.parts_applications`) est lue avec, en
  // parallèle : une ligne `comptes` par sa clé, pour chaque compte à rappel
  // (une poignée par nuit). NULL (toute la flotte) : le catalogue des
  // applications n'est pas chargé, la décision sort des labels seuls.
  // Explicite : les applications (id ↔ slug) sont chargées une fois pour le run.
  type ApplicationsDuCompte = {
    labels: LabelRef[];
    liens: LienLabelApplication[];
    parts: PartsApplications | null;
  };
  const applicationsDuCompte = new Map<string, Promise<ApplicationsDuCompte>>();
  const lireApplicationsDuCompte = (compteId: string) =>
    memoiser(applicationsDuCompte, compteId, async () => {
      // Un compte porte au plus les 9 labels du dépôt : pas de pagination.
      const [{ data, error }, lecturesParts] = await Promise.all([
        supabase
          .from("compte_labels")
          .select("label_id, labels(slug)")
          .eq("compte_id", compteId),
        supabase
          .from("comptes")
          .select("parts_applications")
          .eq("id", compteId)
          .maybeSingle(),
      ]);
      if (error) throw new Error(`labels du compte : ${error.message}`);
      // Illisible : on ne sait pas ce que la répartition permet — rappel noté
      // en erreur, il repassera.
      if (lecturesParts.error) {
        throw new Error(`répartition du compte : ${lecturesParts.error.message}`);
      }
      type LabelLu = { slug?: string | null };
      const labels: LabelRef[] = (data ?? []).map((l) => {
        const brut = (l as { labels?: LabelLu | LabelLu[] | null }).labels;
        const ref = Array.isArray(brut) ? brut[0] : brut;
        return { id: l.label_id as string, slug: ref?.slug ?? null };
      });
      const parts = normaliserParts(
        (lecturesParts.data as { parts_applications?: unknown } | null)?.parts_applications,
      );
      return { labels, liens: await chargerLiensLabels(supabase, labels.map((l) => l.id)), parts };
    });
  let slugsApplications: Promise<Map<string, string>> | null = null;
  const lireSlugsApplications = () => {
    slugsApplications ??= chargerApplicationsMoteur(supabase).then(
      (apps) => new Map(apps.map((a) => [a.id, a.slug])),
    );
    // Une lecture ratée n'est pas gardée : le rappel suivant relit.
    slugsApplications.catch(() => {
      slugsApplications = null;
    });
    return slugsApplications;
  };
  return await programmerRappels(
    supabase,
    async ({ passageSource, jour }) => {
      const applicationId = multiApp ? passageSource.application_id : null;
      if (etat !== "absent") {
        const { labels, liens, parts } = await lireApplicationsDuCompte(passageSource.compte_id);
        const appRappel = applicationId ?? ID_SOPHIA;
        const nomApp = applicationId && applicationId !== ID_SOPHIA ? `application ${applicationId}` : "Sophia";
        if (!compteSertApplicationRappel(labels, liens, appRappel)) {
          throw new Error(
            `les labels du compte ne servent plus l'application de ce post` +
              ` (${nomApp})` +
              ` — rappel non programmé, sa pub n'y a plus sa place`,
          );
        }
        // Répartition par défaut (NULL) : un compte dont un label sert Sophia
        // est 100 % Sophia (`partsEffectives`) — il ne rejoue pas un post d'une
        // autre application, même si un label partagé la sert aussi. Sans
        // lecture de plus : les labels suffisent.
        if (parts === null && appRappel !== ID_SOPHIA && labelsParApplication(labels, liens).has(ID_SOPHIA)) {
          throw new Error(
            `répartition par défaut (100 % Sophia) — rappel ${nomApp} non programmé, sa pub n'y a plus sa place`,
          );
        }
        // Répartition explicite : l'application doit y garder une part.
        if (
          parts !== null &&
          !compteSertApplicationRappel(labels, liens, appRappel, {
            parts,
            slugParId: await lireSlugsApplications(),
          })
        ) {
          throw new Error(
            `la répartition du compte ne donne plus de part à l'application de ce post` +
              ` (${nomApp}) — rappel non programmé, sa pub n'y a plus sa place`,
          );
        }
      }
      // Source d'une autre application : son placement doit être encore dans
      // la réserve de l'application (une révocation met `eligible = false`).
      // Le rappel reste hors budget ; on refuse seulement de rejouer un post
      // dont le placement a été retiré. Refus noté dans les erreurs, sans
      // lever plus haut : la source reste candidate. Sophia : inchangé.
      if (applicationId && applicationId !== ID_SOPHIA) {
        const { data: pertinence, error: errPertinence } = await supabase
          .from("contenu_pertinences")
          .select("eligible")
          .eq("contenu_id", passageSource.contenu_id)
          .eq("application_id", applicationId)
          .maybeSingle();
        if (errPertinence) {
          throw new Error(`éligibilité illisible (${errPertinence.message}) — rappel reporté`);
        }
        if (!(pertinence as { eligible?: boolean } | null)?.eligible) {
          throw new Error(
            "placement retiré de la réserve de l'application — rappel non programmé",
          );
        }
      }
      const slides = (passageSource.slides ?? []) as SlideLangue[];
      if (!Array.isArray(slides) || slides.length === 0) {
        throw new Error("Deck du passage source vide — rappel impossible");
      }
      // Le passage source peut dater d'avant la mention : on la repose ici.
      const hashtags = avecMentionPublicite(passageSource.hashtags ?? "", passageSource.langue);

      const { data: passage, error } = await supabase
        .from("passages")
        .insert({
          contenu_id: passageSource.contenu_id,
          compte_id: passageSource.compte_id,
          langue: passageSource.langue,
          date_publication_prevue: jour,
          statut: "assigne",
          slides,
          musique_url: passageSource.musique_url,
          musique_titre: passageSource.musique_titre,
          musique_plateforme: passageSource.musique_plateforme,
          hashtags,
          est_rappel: true,
          rappel_rang: passageSource.rappel_rang + 1,
          rappel_source_id: passageSource.id,
          tier_cycle: passageSource.tier_cycle,
          ...(applicationId ? { application_id: applicationId } : {}),
        })
        .select("id")
        .single();
      if (error || !passage) throw error ?? new Error("Création passage rappel échouée");

      try {
        await materialiserPostDepuisPassage(supabase, {
          passageId: passage.id,
          compteId: passageSource.compte_id,
          contenuId: passageSource.contenu_id,
          jour,
          slides,
          musique_url: passageSource.musique_url,
          musique_titre: passageSource.musique_titre,
          musique_plateforme: passageSource.musique_plateforme,
          hashtags,
          applicationId,
        });
      } catch (e) {
        await supabase.from("passages").delete().eq("id", passage.id);
        throw e;
      }
    },
    { ...opts, multiApp },
  );
}
