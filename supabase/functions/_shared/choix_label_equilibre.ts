/**
 * Choix du label d'un compte, quand la File des créateurs n'impose rien : à la
 * création (manage-users) et quand l'assignation de nuit retire un label fermé
 * à un compte (minuit-vnext, `fermeture_labels.ts`).
 *
 * Historique : « le moins présent dans la langue » (souvent le plus maigre),
 * puis 0275 : √(contenus validés) × performance lissée. Analyse du 15/10 : le
 * stock écrasait la performance (RH, meilleur label à 1,45, recevait 8,9 % des
 * nouveaux comptes, alpha_male à 0,90 en recevait 19,5 %), le stock comptait ce
 * qui avait été validé et pas ce qui reste à poster, rien ne pouvait fermer un
 * label, et la diversité ne regardait que la langue.
 *
 * Maintenant, sans aucun hasard :
 *   1. FERMETURE. Un label dont la médiane des vues (rapportées à leur langue,
 *      15 jours glissants depuis 0353, 28 avant) reste sous `fermeturePerf` (0,75) de celle de la flotte, sur
 *      au moins `fermetureMinPosts` (150) posts, est fermé : plus aucun compte
 *      ne le reçoit, et l'assignation de nuit le retire aux comptes qui le
 *      portent. Une fermeture est mémorisée (`fermesAuto`) : un label fermé ne
 *      poste plus, ses chiffres s'éteignent, il ne doit pas se rouvrir tout
 *      seul. Réouverture = décision humaine (`labels_ouverts` dans le réglage).
 *   2. POIDS = facteur de performance ^ `perfExposant` (3 depuis le 24/10, 2
 *      avant : la performance pèse plus) × capacité.
 *      Facteur : la performance du label face à la flotte, lissée vers 1 par
 *      `perfLissage` (30) posts fictifs, bornée à [×0,25 ; ×4]. Capacité : les
 *      jours de réserve qui resteraient au label avec un compte de plus
 *      (passages restants ÷ (demande + `postsParJourNouveau`)), rapportés à
 *      `reserveCibleJours` (14) et plafonnés à 1 : au-delà de deux semaines de
 *      stock, le stock ne compte plus, seule la performance départage.
 *   3. RÉSERVE. Un label à moins de `reserveMinJours` (5 depuis le 24/10, 7
 *      avant) jours avec ce compte
 *      en plus passe après les autres (il recevrait un compte qu'il nourrirait
 *      mal), rafales mises à part (voir 6) ; à moins d'un jour (`JOURS_A_SEC`),
 *      il passe après TOUS les autres : un compte sans contenu à poster perd
 *      ses créneaux.
 *   4. PARTS = poids ÷ somme, aucune au-dessus de `partMax` (1/2).
 *   5. DIVERSITÉ, dans la LANGUE et dans le PAYS du compte : retard = part ×
 *      (comptes + 1) − comptes de ce label, dans chacune des deux dimensions.
 *      Un label en retard dans les deux passe d'abord, puis en retard dans une
 *      seule : un pays déjà rempli d'un label (5 fois le même en Suisse) ne le
 *      reçoit plus tant que les autres n'ont pas rattrapé.
 *      PAYS SATURÉ (0354), L'ÉLÉMENT CENTRAL : un label qui tient déjà plus de
 *      `partMaxPays` (1/2) des comptes du pays passe après tous les autres,
 *      seuls « à sec » et la rafale de langue passent avant. Avant, la réserve basse passait AVANT la
 *      diversité : 4 alpha_male sur 5 en Pologne, les autres sous 7 jours de
 *      réserve, et alpha_male prenait le 6e. Les mêmes posts tournaient sur
 *      tout un marché.
 *   6. PAS DE RAFALE : un label présent sur `rafaleRecents` (2) des 3 derniers
 *      comptes de la langue attend ; de même dans le pays, mais APRÈS la
 *      langue. Même label + même langue = le même contenu traduit à
 *      l'identique sur plusieurs comptes : c'est la répétition la plus chère.
 *      Ordre des écarts : à sec > rafale langue > pays saturé > rafale pays >
 *      réserve basse (une réserve sous 5 jours reste un signal souple : le label a encore de
 *      quoi poster, le sourcing est prévenu ; une rafale dans un pays se voit).
 *      Chaque règle ne joue que si elle ne frappe pas tous les candidats.
 *   7. Parmi les labels en retard, celui qui a servi le moins récemment (langue
 *      ou pays) passe d'abord ; puis le plus en retard (le plus petit des deux
 *      retards), puis la flotte, puis le poids, puis l'identifiant (stable).
 *
 * LABEL 100 % POD (0352). Un seul podz le nourrit, aucune source : la
 * définition unique de l'OS, vue `labels_100_podz` (0650), lue par
 * `stats_choix_label`. Son stock suit les comptes (le pod produit pour eux) :
 * sans compte il ne produit pas, et la règle de réserve l'enfermait dehors.
 * Pour lui, la réserve ne compte plus (capacité 1, pas de « réserve basse ») ;
 * il ne va que dans une langue que son pod sert (sinon « à sec ») et se
 * remplit langue par langue : plus de comptes dans cette langue que dans sa
 * langue la moins remplie (parmi les autres où l'application recrute) = il
 * attend, à la place de « réserve basse ».
 *
 * TEST D'UN LABEL 100 % POD (0353). Avant d'être rempli langue par langue, un
 * tel label est testé sur `testPodComptes` (3) comptes au plus, toutes langues
 * confondues (le remplissage en largeur les met dans trois langues). Il sort du
 * test à `testPodPosts` (30) posts mesurés si sa performance atteint
 * `fermeturePerf` (0,75 de la flotte), ou quand un humain le tient « Ouvert ».
 * Sinon il reste à 3 comptes, et la fermeture habituelle le juge à 150 posts.
 * Plein, il est écarté comme un label fermé, mais ce n'est pas une fermeture :
 * la nuit ne le retire à personne.
 *
 * PLACE LIBRE D'UN PODZ (0794, décision d'Adrien du 20/11) : une langue OUVERTE
 * par un podz actif (`pods.langues`) où son label n'a aucun compte passe AVANT
 * TOUT, tout le temps : pendant le test (même au-delà de `testPodComptes`) et
 * après. Ouvrir une langue est la décision ; le compte suivant de cette langue
 * la remplit. Seuls restent écartés un label fermé, et un podz qui n'a encore
 * rien livré (aucun contenu : il n'aurait rien à poster). La langue ouverte vient de
 * `podz_labels_langue_ouverte` (`statsChoixLabel`), pas de `livre_langue` : un
 * label 100 % podz en texte + banque (aucune liste de langues) ou dont le podz
 * est en pause n'a pas de place.
 *
 * PALIERS DES LABELS 100 % PODZ (0874, décision d'Adrien du 27/11 ; 0980,
 * go de Max du 6/12). Un label au palier n'est plus testé : palier 1 = 7
 * langues × 1 compte, palier 2 = 14 × 1, palier 3 = 21 × 1, un seul compte par
 * langue (2,3 % de posts à 10 k sur 14 jours, sur 30 posts au moins, fait
 * monter ; tâche `podz_paliers_maj`, qui ouvre aussi les langues). Ses places (langue
 * ouverte, moins de comptes que sa cible) passent avant tout, comme la place
 * libre ; hors de ses places il est écarté (`palierPlein`). Les nouveaux
 * labels 100 % podz y entrent d'office, un ancien par `podz_passer_en_paliers`.
 * Palier et cible viennent de `podz_places_langue` (`statsChoixLabel`).
 *
 * PODZ D'ABORD (08/12, décision de Max). Remplir les podz passe avant le choix
 * de l'application (`choisirApplicationPourCompte`, manage-users) : une
 * application qui a une place de podz dans la langue prend le compte, la plus
 * en retard sur sa cible d'abord. Ici, entre deux places de podz d'une même
 * application, le podz le plus PERFORMANT prend le compte : sa part de posts à
 * 10 k sur 14 jours, lissée vers la moyenne (`partDixKLissee`), puis le palier
 * le plus haut ; à égalité, les règles habituelles.
 *
 * ÉQUILIBRE PAR LANGUE (0877, décision de Max du 28/11). Avec le réglage
 * `decroissance_langue` (d) sous 1, les étapes 2, 4, 5 et 7 ci-dessus
 * (poids, parts, retards, récence) laissent la place à UN score :
 *
 *     score = performance × capacité de la langue × d ^ comptes dans la langue
 *
 * Le plus haut score prend le compte. Pourquoi : la performance était un
 * chiffre de flotte, la réserve aussi, et rien ne baissait quand un label
 * s'empilait dans une langue. psychologiefaits (×20 mesuré sur 16 comptes,
 * surtout hongrois) et History ont reçu 31 et 25 des 89 comptes hongrois, 19 et
 * 17 des 57 serbes, sans un post serbe mesuré, avec 302 et 173 contenus quand
 * alpha_male en avait 1 745 pour 7 comptes. Or même label + même langue = les
 * mêmes posts : chaque compte de plus y vaut moins que le précédent.
 *   - `d ^ comptes` code cette baisse : à d = 0,5, un label à ×2 n'a jamais
 *     plus d'un compte d'avance sur un label à ×1 dans une langue, quelle que
 *     soit la taille du marché. La performance (bornée par `perfMin` /
 *     `perfMax`, sans exposant) ne fait plus que départager.
 *   - Le STOCK est celui de la LANGUE : les contenus valides du label jamais
 *     postés dans cette langue (`stock_langue`, fonction `stock_langue_labels`).
 *     Jours = stock ÷ ((comptes de la langue + 1) × `postsParJourNouveau`) ; la
 *     capacité les rapporte à `reserveCibleJours`, « à sec » et « réserve
 *     basse » les lisent aussi (`joursReserve`). Sans chiffre pour la langue :
 *     la réserve de flotte, comme avant.
 *   - Les écarts gardent leur ordre (places de podz, à sec, langue saturée,
 *     rafales, pays saturé, réserve basse) ; à score égal, le moins de comptes
 *     dans le pays, puis dans la flotte.
 * Sans le réglage (d = 1, le défaut) : rien ne change, ni le classement ni
 * les écarts.
 *
 * Module pur : les chiffres viennent de `stats_choix_label` (migration 0287),
 * les réglages de `reglages.choix_labels` (`lireReglagesChoixLabel`).
 */

import { ID_SOPHIA } from "./multi_app.ts";

export interface StatLabelCreation {
  label_id: string;
  /** Liens actifs compte ↔ label dans la langue du compte. */
  comptes_langue: number;
  /** Liens actifs compte ↔ label dans le pays du compte (0 si pays inconnu). */
  comptes_pays: number;
  /** Liens actifs compte ↔ label dans toute la flotte. */
  comptes_total: number;
  /** Passages encore à poster pour l'application (vue `label_application_reserve`). */
  passages_restants: number;
  /** Passages consommés par jour par les comptes du label, pour l'application. */
  demande_jour: number;
  /** Posts publiés sur 15 j (application du compte) avec des vues (0353). */
  passages: number;
  /** Médiane des vues de ses posts, chacune rapportée à la médiane de sa langue. */
  perf_label: number | null;
  /** La même médiane sur tous les labels candidats (≈ 1). */
  perf_flotte: number | null;
  /** Combien des derniers comptes créés dans la langue portent ce label. */
  recents_langue: number;
  /** Récence dans la langue : 0 = absent ; plus c'est grand, plus il vient de servir. */
  recence_langue: number;
  /** Combien des derniers comptes créés dans le pays portent ce label. */
  recents_pays: number;
  /** Récence dans le pays, même échelle. */
  recence_pays: number;
  /**
   * Label 100 % podz (0352 ; définition unique depuis 0650, vue
   * `labels_100_podz`) : un seul podz le nourrit, aucune source. Son stock suit
   * les comptes (le pod produit pour eux) : la réserve ne le juge pas, il se
   * remplit langue par langue.
   */
  pod_seul?: boolean;
  /** Le pod sert la langue du compte (vrai sans langue, vrai partout pour un podz d'originaux). */
  livre_langue?: boolean;
  /**
   * Comptes du label dans sa langue la moins remplie, parmi les AUTRES langues
   * servies où l'application recrute ; `null` s'il n'y en a aucune.
   */
  niveau_pod?: number | null;
  /**
   * Contenus valides du label que l'application peut servir (0867), lus à part
   * (`contenus_valides_labels`). Absent : la règle « langue saturée » ne joue pas.
   */
  contenus_valides?: number | null;
  /**
   * Contenus valides du label JAMAIS POSTÉS dans la langue du compte (0877),
   * lus à part (`stock_langue_labels`). Absent : la réserve de flotte.
   */
  stock_langue?: number | null;
  /**
   * Un podz ACTIF du label a ouvert la langue du compte (`pods.langues`, 0794).
   * Posé par `statsChoixLabel`, absent des vieilles lectures : faux.
   */
  langue_ouverte?: boolean;
  /**
   * PALIER du label 100 % podz (0874) : 1, 2 ou 3 ; nul ou absent = l'ancien
   * test (`testPodComptes` comptes, `testPodPosts` posts). Posé par
   * `statsChoixLabel` (`podz_places_langue`).
   */
  palier_podz?: number | null;
  /**
   * Comptes que le label peut avoir dans la langue du compte (0874) : celle de
   * son palier (1 depuis 0980) si un podz actif l'a ouverte, 1 sans palier, 0
   * pour un label au palier hors de ses langues. Absent : 1.
   */
  cible_langue?: number | null;
  /**
   * PERFORMANCE DU PODZ (08/12, Max) : sa part de posts à 10 k sur 14 jours
   * (`podz_label_dix_k`, 0980), lissée vers la moyenne (`partDixKLissee`).
   * Départage deux places de podz dans la même langue : la plus performante
   * prend le compte. Posée par `statsChoixLabel` quand au moins deux places
   * sont en concurrence ; absente : la moyenne.
   */
  perf_podz?: number | null;
}

/** Une fermeture mémorisée : clé `cleFermeture(application, label)`. */
export interface FermetureAuto {
  depuis: string;
  perf: number | null;
  posts: number;
  nom?: string | null;
}

export interface ReglagesChoixLabel {
  perfExposant: number;
  perfLissage: number;
  perfMin: number;
  perfMax: number;
  fermeturePerf: number;
  fermetureMinPosts: number;
  reserveMinJours: number;
  reserveCibleJours: number;
  postsParJourNouveau: number;
  partMax: number;
  /** Part des comptes d'un PAYS au-delà de laquelle un label n'en reçoit plus (0354). */
  partMaxPays: number;
  rafaleRecents: number;
  /** Contenus valides qu'il faut au label pour UN compte de plus dans une langue (0867). */
  contenusParCompteLangue: number;
  /**
   * ÉQUILIBRE PAR LANGUE (0877) : ce par quoi le score d'un label est multiplié
   * à chaque compte qu'il a déjà dans la langue (entre 0 et 1, 0,5 = divisé par
   * deux). 1 (le défaut) : l'ancienne règle (parts et retards), rien ne change.
   */
  decroissanceLangue: number;
  /** Comptes réaffectés au plus par nuit (garde-fou d'un réglage mal posé). */
  relabelsMaxParNuit: number;
  /** Label 100 % pod en test : comptes au plus, toutes langues confondues (0353). */
  testPodComptes: number;
  /** Posts mesurés qu'il lui faut pour sortir du test (à `fermeturePerf` au moins). */
  testPodPosts: number;
  /** Labels jamais fermés (réouverture manuelle), toutes applications. */
  ouverts: string[];
  /** Labels toujours fermés (fermeture manuelle), toutes applications. */
  fermes: string[];
  /**
   * Fermeture et réouverture manuelles POUR UNE APPLICATION, clés
   * `application:label`. `fermes` et `ouverts` sont globaux : fermer
   * `white_bg` le fermait partout, y compris là où il marche. Ces deux
   * listes-ci permettent de le fermer sur Unswipe en le gardant sur Sophia.
   * Elles gagnent sur les listes globales : le plus précis l'emporte.
   */
  fermesApp: string[];
  ouvertsApp: string[];
  /** Fermetures décidées par la nuit, mémorisées. */
  fermesAuto: Record<string, FermetureAuto>;
}

export const REGLAGES_CHOIX_LABEL_DEFAUT: Readonly<ReglagesChoixLabel> = Object.freeze({
  perfExposant: 3,
  perfLissage: 30,
  perfMin: 0.25,
  perfMax: 4,
  fermeturePerf: 0.75,
  fermetureMinPosts: 150,
  reserveMinJours: 5,
  reserveCibleJours: 14,
  postsParJourNouveau: 2,
  partMax: 0.5,
  partMaxPays: 0.5,
  rafaleRecents: 2,
  contenusParCompteLangue: 30,
  decroissanceLangue: 1,
  relabelsMaxParNuit: 20,
  testPodComptes: 3,
  testPodPosts: 30,
  ouverts: [],
  fermes: [],
  fermesApp: [],
  ouvertsApp: [],
  fermesAuto: {},
});

/** Plancher de capacité : un label sans réserve garde un poids infime, jamais nul. */
export const CAPACITE_MIN = 0.05;
/** Sous un jour de réserve (avec le compte en plus), le label est à sec. */
export const JOURS_A_SEC = 1;
const EPS = 1e-9;

/** Clé de tri tolérante ET transitive : deux valeurs à moins de EPS près se valent. */
function cle(x: number): number {
  return Math.round(x / EPS);
}

/**
 * Clé de tri d'un SCORE (0877), sur son logarithme : un score est un produit
 * qui descend très bas (0,5 ^ 30 comptes), l'écart qui compte est relatif.
 */
function cleScore(x: number): number {
  return Math.round(Math.log(Math.max(x, Number.MIN_VALUE)) / EPS);
}

function nombre(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function nombreOuNull(v: unknown): number | null {
  return v === null || v === undefined ? null : nombre(v);
}

function positif(v: unknown, defaut: number): number {
  const n = Number(v);
  return v !== null && v !== undefined && Number.isFinite(n) && n > 0 ? n : defaut;
}

function listeIds(v: unknown): string[] {
  return Array.isArray(v) ? [...new Set(v.map((x) => String(x ?? "").trim()).filter(Boolean))] : [];
}

/** `reglages.choix_labels` (JSON, clés en snake_case) → réglages complets. */
export function lireReglagesChoixLabel(valeur: unknown): ReglagesChoixLabel {
  const v = (valeur && typeof valeur === "object" && !Array.isArray(valeur) ? valeur : {}) as Record<
    string,
    unknown
  >;
  const d = REGLAGES_CHOIX_LABEL_DEFAUT;
  const fermesAuto: Record<string, FermetureAuto> = {};
  const brut = v.fermes_auto;
  if (brut && typeof brut === "object" && !Array.isArray(brut)) {
    for (const [k, f] of Object.entries(brut as Record<string, unknown>)) {
      if (!k.includes(":") || !f || typeof f !== "object") continue;
      const o = f as Record<string, unknown>;
      fermesAuto[k] = {
        depuis: String(o.depuis ?? ""),
        perf: nombreOuNull(o.perf),
        posts: Math.max(0, nombre(o.posts)),
        nom: o.nom === undefined || o.nom === null ? null : String(o.nom),
      };
    }
  }
  return {
    perfExposant: positif(v.perf_exposant, d.perfExposant),
    perfLissage: Math.max(0, nombre(v.perf_lissage ?? d.perfLissage)),
    perfMin: positif(v.perf_min, d.perfMin),
    perfMax: positif(v.perf_max, d.perfMax),
    fermeturePerf: positif(v.fermeture_perf, d.fermeturePerf),
    fermetureMinPosts: positif(v.fermeture_min_posts, d.fermetureMinPosts),
    reserveMinJours: Math.max(0, nombre(v.reserve_min_jours ?? d.reserveMinJours)),
    reserveCibleJours: positif(v.reserve_cible_jours, d.reserveCibleJours),
    postsParJourNouveau: positif(v.posts_par_jour_nouveau, d.postsParJourNouveau),
    partMax: Math.min(1, positif(v.part_max, d.partMax)),
    partMaxPays: Math.min(1, positif(v.part_max_pays, d.partMaxPays)),
    rafaleRecents: positif(v.rafale_recents, d.rafaleRecents),
    contenusParCompteLangue: positif(v.contenus_par_compte_langue, d.contenusParCompteLangue),
    decroissanceLangue: Math.min(1, positif(v.decroissance_langue, d.decroissanceLangue)),
    relabelsMaxParNuit: Math.max(0, Math.round(nombre(v.relabels_max_par_nuit ?? d.relabelsMaxParNuit))),
    testPodComptes: Math.max(1, Math.round(positif(v.test_pod_comptes, d.testPodComptes))),
    testPodPosts: Math.max(1, Math.round(positif(v.test_pod_posts, d.testPodPosts))),
    ouverts: listeIds(v.labels_ouverts),
    fermes: listeIds(v.labels_fermes),
    fermesApp: listeIds(v.labels_fermes_app),
    ouvertsApp: listeIds(v.labels_ouverts_app),
    fermesAuto,
  };
}

/** Statistique brute (ligne RPC, nombres en texte compris) → valeurs propres. */
export function normaliserStatLabel(brut: Record<string, unknown>): StatLabelCreation {
  return {
    label_id: String(brut.label_id ?? ""),
    comptes_langue: Math.max(0, nombre(brut.comptes_langue)),
    comptes_pays: Math.max(0, nombre(brut.comptes_pays)),
    comptes_total: Math.max(0, nombre(brut.comptes_total)),
    passages_restants: Math.max(0, nombre(brut.passages_restants)),
    demande_jour: Math.max(0, nombre(brut.demande_jour)),
    passages: Math.max(0, nombre(brut.passages)),
    perf_label: nombreOuNull(brut.perf_label),
    perf_flotte: nombreOuNull(brut.perf_flotte),
    recents_langue: Math.max(0, nombre(brut.recents_langue)),
    recence_langue: Math.max(0, nombre(brut.recence_langue)),
    recents_pays: Math.max(0, nombre(brut.recents_pays)),
    recence_pays: Math.max(0, nombre(brut.recence_pays)),
    pod_seul: brut.pod_seul === true,
    livre_langue: brut.livre_langue !== false,
    niveau_pod: nombreOuNull(brut.niveau_pod),
    contenus_valides: nombreOuNull(brut.contenus_valides),
    stock_langue: nombreOuNull(brut.stock_langue),
    langue_ouverte: brut.langue_ouverte === true,
    palier_podz: nombreOuNull(brut.palier_podz),
    cible_langue: nombreOuNull(brut.cible_langue),
  };
}

export function cleFermeture(applicationId: string, labelId: string): string {
  return `${applicationId}:${labelId}`;
}

/** Performance brute face à la flotte (1 = comme la flotte), `null` sans mesure. */
export function perfRelative(s: StatLabelCreation): number | null {
  const flotte = s.perf_flotte ?? 0;
  if (flotte <= 0 || s.perf_label === null || s.passages <= 0) return null;
  return s.perf_label / flotte;
}

/** Les chiffres d'aujourd'hui suffisent-ils à fermer ce label ? */
export function doitFermer(s: StatLabelCreation, r: ReglagesChoixLabel): boolean {
  const rel = perfRelative(s);
  return rel !== null && s.passages >= r.fermetureMinPosts && rel < r.fermeturePerf;
}

/**
 * Label fermé pour une application : ouverture forcée > fermeture forcée >
 * fermeture mémorisée > chiffres du jour (si fournis).
 */
export function estFerme(
  labelId: string,
  applicationId: string,
  r: ReglagesChoixLabel,
  s?: StatLabelCreation | null,
): boolean {
  const k = cleFermeture(applicationId, labelId);
  // Du plus précis au moins précis : une décision prise POUR une application
  // l'emporte sur la même décision prise pour toutes.
  if (r.ouvertsApp.includes(k)) return false;
  if (r.fermesApp.includes(k)) return true;
  if (r.ouverts.includes(labelId)) return false;
  if (r.fermes.includes(labelId)) return true;
  if (r.fermesAuto[k]) return true;
  return s ? doitFermer(s, r) : false;
}

/** Labels fermés connus SANS chiffres (forcés + mémorisés) : pour filtrer la File. */
export function labelsFermesConnus(r: ReglagesChoixLabel, applicationId: string): Set<string> {
  const prefixe = `${applicationId}:`;
  const ids = new Set(r.fermes);
  for (const k of Object.keys(r.fermesAuto)) {
    if (k.startsWith(prefixe)) ids.add(k.slice(prefixe.length));
  }
  for (const id of r.ouverts) ids.delete(id);
  // Le plus précis en dernier, pour qu'il écrase les listes globales.
  for (const k of r.fermesApp) if (k.startsWith(prefixe)) ids.add(k.slice(prefixe.length));
  for (const k of r.ouvertsApp) if (k.startsWith(prefixe)) ids.delete(k.slice(prefixe.length));
  return ids;
}

/** Facteur de performance d'un label (1 = comme la flotte), lissé et borné. */
export function facteurPerformance(
  s: StatLabelCreation,
  r: ReglagesChoixLabel = REGLAGES_CHOIX_LABEL_DEFAUT,
): number {
  const flotte = s.perf_flotte ?? 0;
  if (flotte <= 0) return 1;
  const n = s.passages > 0 && s.perf_label !== null ? s.passages : 0;
  const perf = n > 0 ? (s.perf_label as number) : flotte;
  const lissee = (perf * n + flotte * r.perfLissage) / Math.max(n + r.perfLissage, 1);
  return Math.min(r.perfMax, Math.max(r.perfMin, lissee / flotte));
}

/** Jours de réserve qui resteraient au label avec un compte de plus. */
export function joursApresCompte(
  s: StatLabelCreation,
  r: ReglagesChoixLabel = REGLAGES_CHOIX_LABEL_DEFAUT,
): number {
  return s.passages_restants / (s.demande_jour + r.postsParJourNouveau);
}

/** Label 100 % pod (0352) : la réserve ne le juge pas, il se remplit langue par langue. */
export function estPodSeul(s: StatLabelCreation): boolean {
  return s.pod_seul === true;
}

/**
 * Label 100 % pod déjà plus présent dans cette langue que dans sa langue la
 * moins remplie : il attend que les autres rattrapent (1 compte par langue,
 * puis 2…). Un post livré sert toutes les langues : la charge du pod suit les
 * comptes PAR LANGUE, remplir en largeur la garde égale.
 */
export function enAvanceRemplissage(s: StatLabelCreation): boolean {
  return estPodSeul(s) && s.niveau_pod !== null && s.niveau_pod !== undefined && s.comptes_langue > s.niveau_pod;
}

/**
 * Label 100 % pod encore EN TEST (0353) : il n'a pas `testPodPosts` posts
 * mesurés, ou sa performance reste sous `fermeturePerf`. Un label tenu
 * « Ouvert » à la main (pour l'application ou partout) sort du test.
 *
 * Au-delà de `testPodComptes` comptes (toutes applications), le test est
 * passé une fois pour toutes : il n'a pu en avoir plus qu'en sortant du test
 * (ou par la File, une décision humaine). Le nombre de comptes sert de
 * mémoire : sans lui, un label validé replongerait « en test », donc bloqué,
 * dès que ses posts sur 15 jours faiblissent ; et un label servi par deux
 * applications, validé sur l'une, resterait bloqué sur l'autre où il n'a
 * aucun post à mesurer.
 */
export function enTestPod(s: StatLabelCreation, r: ReglagesChoixLabel, applicationId: string): boolean {
  if (!estPodSeul(s)) return false;
  // 0874 : un label au palier n'est jamais en test, ses places font la règle.
  if (s.palier_podz) return false;
  if (s.comptes_total > r.testPodComptes) return false;
  if (r.ouvertsApp.includes(cleFermeture(applicationId, s.label_id)) || r.ouverts.includes(s.label_id)) return false;
  const rel = perfRelative(s);
  return !(s.passages >= r.testPodPosts && rel !== null && rel >= r.fermeturePerf);
}

/**
 * Label en test qui a déjà ses `testPodComptes` comptes : il n'en reçoit pas
 * d'autre tant que le test n'est pas fini. Ce n'est PAS une fermeture : la nuit
 * ne le retire à personne, il attend ses chiffres.
 */
export function testPodPlein(s: StatLabelCreation, r: ReglagesChoixLabel, applicationId: string): boolean {
  return enTestPod(s, r, applicationId) && s.comptes_total >= r.testPodComptes;
}

/**
 * DÉMARRAGE D'UN PODZ (0716, décision d'Adrien du 14/11) : un label en test
 * qui n'a pas encore ses `testPodComptes` comptes, dans une langue où il n'en
 * a aucun (et que son podz sert), passe AVANT les autres. Ses comptes de test
 * arrivent donc d'office, chacun dans une langue différente ; il est jugé à
 * `testPodPosts` posts, comme avant. Seul « à sec » passe avant lui.
 */
export function demarragePod(s: StatLabelCreation, r: ReglagesChoixLabel, applicationId: string): boolean {
  return enTestPod(s, r, applicationId) && s.comptes_total < r.testPodComptes && s.comptes_langue === 0 &&
    s.livre_langue !== false;
}

/**
 * PLACE LIBRE D'UN PODZ (0794) : un podz actif du label a ouvert cette langue
 * et le label n'y a aucun compte. Passe avant tout, tout le temps.
 */
export function placeLibrePod(s: StatLabelCreation): boolean {
  // `livre_langue` faux : le label n'a encore AUCUN contenu pour l'application
  // (0654). Un podz qui n'a rien livré ne tire pas de compte : il n'aurait rien
  // à poster.
  // 0874 : jusqu'à la cible de la langue (1 compte, ou 2 au palier 3), plus seulement une langue vide.
  return estPodSeul(s) && s.langue_ouverte === true && s.livre_langue !== false &&
    s.comptes_langue < Math.max(1, s.cible_langue ?? 1);
}

/**
 * Part de posts à 10 k d'un label sur 14 jours (0980) prise comme moyenne des
 * labels 100 % podz : le seuil de montée des paliers (`podz_paliers.dix_k.part_min`).
 */
export const PODZ_PART_10K_MOYENNE = 0.023;
/** Posts fictifs à la moyenne ajoutés à un label avant de comparer sa part à 10 k (`dix_k.posts_min`). */
export const PODZ_LISSAGE_POSTS = 30;

/**
 * La part de posts à 10 k d'un podz, LISSÉE (08/12, Max : « entre deux podz
 * d'une même appli, le plus performant ») : `lissage` posts fictifs à la
 * `moyenne` s'ajoutent aux siens. Sans posts, il vaut la moyenne ; 2 posts sur
 * 2 à 10 k ne battent pas 24 sur 123 (8 % contre 16 %) ; 0 sur 56 passe sous un
 * label neuf (0,8 % contre 2,3 %). Même idée que `perfLissage` pour les vues.
 */
export function partDixKLissee(
  posts: number,
  posts10k: number,
  moyenne = PODZ_PART_10K_MOYENNE,
  lissage = PODZ_LISSAGE_POSTS,
): number {
  const n = Number.isFinite(posts) && posts > 0 ? posts : 0;
  const k = Number.isFinite(posts10k) && posts10k > 0 ? Math.min(posts10k, n) : 0;
  const m = Number.isFinite(moyenne) && moyenne >= 0 ? moyenne : PODZ_PART_10K_MOYENNE;
  const l = Number.isFinite(lissage) && lissage > 0 ? lissage : PODZ_LISSAGE_POSTS;
  return (k + m * l) / (n + l);
}

/**
 * PALIER PLEIN (0874) : un label au palier ne reçoit un compte QUE sur une de
 * ses places (langue ouverte, sous sa cible). Ailleurs, il est écarté comme un
 * label fermé : il attend sa semaine à r > 0,9 (tâche `podz_paliers_maj`).
 */
export function palierPlein(s: StatLabelCreation): boolean {
  return estPodSeul(s) && Boolean(s.palier_podz) && !placeLibrePod(s);
}

/** Stock compté dans le poids ; un label 100 % pod n'est pas jugé sur son stock. */
export function capacite(
  s: StatLabelCreation,
  r: ReglagesChoixLabel = REGLAGES_CHOIX_LABEL_DEFAUT,
): number {
  if (estPodSeul(s)) return 1;
  return Math.min(1, Math.max(CAPACITE_MIN, joursApresCompte(s, r) / r.reserveCibleJours));
}

/**
 * Jours de contenu qui resteraient au label avec ce compte en plus, pour les
 * règles de réserve. ÉQUILIBRE PAR LANGUE (0877) : le stock est celui de la
 * langue du compte (contenus jamais postés dans cette langue), partagé entre
 * les comptes que le label y aurait. Sans le réglage, ou sans chiffre pour la
 * langue : la réserve de flotte (`joursApresCompte`).
 */
export function joursReserve(
  s: StatLabelCreation,
  r: ReglagesChoixLabel = REGLAGES_CHOIX_LABEL_DEFAUT,
): number {
  const stock = s.stock_langue;
  if (!(r.decroissanceLangue < 1) || stock === null || stock === undefined || !Number.isFinite(stock)) {
    return joursApresCompte(s, r);
  }
  return Math.max(0, stock) / ((s.comptes_langue + 1) * r.postsParJourNouveau);
}

/** Capacité lue sur `joursReserve` ; un label 100 % pod n'est pas jugé sur son stock. */
export function capaciteLangue(
  s: StatLabelCreation,
  r: ReglagesChoixLabel = REGLAGES_CHOIX_LABEL_DEFAUT,
): number {
  if (estPodSeul(s)) return 1;
  return Math.min(1, Math.max(CAPACITE_MIN, joursReserve(s, r) / r.reserveCibleJours));
}

/**
 * LE score de l'équilibre par langue (0877) : performance × capacité de la
 * langue × `decroissanceLangue` ^ comptes du label dans la langue. Toujours
 * strictement positif (planchers de la performance et de la capacité).
 */
export function scoreEquilibre(
  s: StatLabelCreation,
  r: ReglagesChoixLabel = REGLAGES_CHOIX_LABEL_DEFAUT,
): number {
  return facteurPerformance(s, r) * capaciteLangue(s, r) * r.decroissanceLangue ** s.comptes_langue;
}

/** Passe après les autres : réserve basse, ou, pour un label 100 % pod, en avance de remplissage. */
export function estSuspendu(
  s: StatLabelCreation,
  r: ReglagesChoixLabel = REGLAGES_CHOIX_LABEL_DEFAUT,
): boolean {
  if (estPodSeul(s)) return enAvanceRemplissage(s);
  return joursReserve(s, r) < r.reserveMinJours;
}

/**
 * Le label tient déjà plus de `partMaxPays` des comptes du PAYS (parmi les
 * labels candidats) : les mêmes posts tourneraient sur trop de comptes d'un
 * même marché. Exemple : 4 comptes alpha_male sur 5 en Pologne, le 6e va à un
 * autre label, même si alpha_male a une bonne réserve et une bonne perf.
 * Sans pays connu (`nPays` nul), la règle ne joue pas.
 */
export function estSaturePays({ comptes_pays }: StatLabelCreation, nPays: number, r: ReglagesChoixLabel): boolean {
  return nPays > 0 && comptes_pays > r.partMaxPays * nPays + EPS;
}

/**
 * LANGUE SATURÉE (0867, décision de Max du 27/11) : avec un compte de plus,
 * le label aurait moins de `contenusParCompteLangue` contenus valides par
 * compte dans cette langue. Même label + même langue = le même post traduit
 * à l'identique sur tous ces comptes : psychologiefaits (244 contenus) a reçu
 * 27 recrues hongroises en une semaine. Ne juge pas un label 100 % pod (son
 * stock suit ses comptes) ni un label sans chiffre de contenus.
 */
export function estSatureLangue(s: StatLabelCreation, r: ReglagesChoixLabel): boolean {
  if (estPodSeul(s)) return false;
  const n = s.contenus_valides;
  if (n === null || n === undefined || !Number.isFinite(n)) return false;
  return (s.comptes_langue + 1) * r.contenusParCompteLangue > n + EPS;
}

/** Passe après TOUS : à sec, ou, pour un label 100 % pod, langue que son pod ne sert pas (compte muet). */
export function estASec(
  s: StatLabelCreation,
  r: ReglagesChoixLabel = REGLAGES_CHOIX_LABEL_DEFAUT,
): boolean {
  // 15/11 : un label 100 % podz qui a déjà un compte dans cette langue n'empile
  // qu'en dernier recours (après tous les autres labels) : on étale d'abord,
  // la soupape (0722) lui ouvre des langues neuves. Kaja avait reçu un 2e
  // compte allemand (paul.bildung326) parce que ses 3 langues étaient servies.
  if (estPodSeul(s)) return s.livre_langue === false || s.comptes_langue >= 1;
  return joursReserve(s, r) < JOURS_A_SEC;
}

export function poidsLabel(
  s: StatLabelCreation,
  r: ReglagesChoixLabel = REGLAGES_CHOIX_LABEL_DEFAUT,
): number {
  return facteurPerformance(s, r) ** r.perfExposant * capacite(s, r);
}

/**
 * Parts proportionnelles aux poids, aucune au-dessus de `partMax` (ou de 1/n
 * s'il y a trop peu de labels) : l'excédent est redistribué aux autres au
 * prorata de leurs poids, jusqu'à ce que plus aucune ne dépasse.
 */
export function partsPlafonnees(poids: readonly number[], partMax = REGLAGES_CHOIX_LABEL_DEFAUT.partMax): number[] {
  const n = poids.length;
  if (n === 0) return [];
  const total = poids.reduce((a, b) => a + b, 0);
  if (!(total > 0)) return poids.map(() => 1 / n);
  const plafond = Math.max(partMax, 1 / n);
  const parts = poids.map((p) => p / total);
  const plafonnes = new Set<number>();
  for (;;) {
    const libres = parts.map((_, i) => i).filter((i) => !plafonnes.has(i));
    const reste = 1 - plafonnes.size * plafond;
    const somme = libres.reduce((a, i) => a + poids[i], 0);
    for (const i of libres) parts[i] = somme > 0 ? (reste * poids[i]) / somme : reste / libres.length;
    const trop = libres.filter((i) => parts[i] > plafond + EPS);
    if (trop.length === 0) return parts;
    for (const i of trop) {
      plafonnes.add(i);
      parts[i] = plafond;
    }
  }
}

export interface LabelClasse {
  label_id: string;
  poids: number;
  part: number;
  retardLangue: number;
  retardPays: number;
  retardFlotte: number;
  /** Score de l'équilibre par langue (0877) ; `null` sous l'ancienne règle. */
  score: number | null;
  /** Récence la plus forte des deux dimensions (0 = absent des derniers comptes). */
  recence: number;
  /** Déjà sur `rafaleRecents` des derniers comptes de la langue. */
  rafaleLangue: boolean;
  /** Déjà sur `rafaleRecents` des derniers comptes du pays. */
  rafalePays: boolean;
  /** Déjà plus de `partMaxPays` des comptes du pays (0354). */
  saturePays: boolean;
  /** Moins de `contenusParCompteLangue` contenus par compte dans la langue avec ce compte en plus (0867). */
  satureLangue: boolean;
  /** Moins de `reserveMinJours` de réserve avec ce compte en plus. */
  suspendu: boolean;
  /** Label de podz en démarrage, absent de cette langue : passe avant les autres (0716). */
  demarrage: boolean;
  /** Langue ouverte par son podz, sans aucun compte : passe avant TOUT (0794). */
  placeLibre: boolean;
  /** Part de posts à 10 k lissée du podz (`perf_podz`, la moyenne sans chiffre) : départage deux places. */
  perfPodz: number;
  /** Palier du podz (0 sans palier) : départage deux places à performance égale. */
  palier: number;
  /** Moins de `JOURS_A_SEC` de réserve avec ce compte en plus. */
  aSec: boolean;
}

export interface OptionsClassement {
  /** Application des chiffres (fermetures mémorisées) ; Sophia par défaut. */
  applicationId?: string;
  /** Classer aussi les labels fermés (dernier recours : ne jamais bloquer une création). */
  ignorerFermeture?: boolean;
}

/** Les candidats ouverts, du meilleur au moins bon (le premier est le choix). */
export function classerLabels(
  stats: readonly StatLabelCreation[],
  r: ReglagesChoixLabel = REGLAGES_CHOIX_LABEL_DEFAUT,
  opts: OptionsClassement = {},
): LabelClasse[] {
  const app = opts.applicationId ?? ID_SOPHIA;
  const uniques = new Map<string, StatLabelCreation>();
  for (const s of stats) if (s.label_id && !uniques.has(s.label_id)) uniques.set(s.label_id, s);
  const liste = [...uniques.values()].filter(
    // 0794 : une place libre passe le plafond du test (la langue ouverte est la décision).
    (s) =>
      opts.ignorerFermeture ||
      (!estFerme(s.label_id, app, r, s) && !palierPlein(s) && (!testPodPlein(s, r, app) || placeLibrePod(s))),
  );
  if (liste.length === 0) return [];

  const poids = liste.map((s) => poidsLabel(s, r));
  const parts = partsPlafonnees(poids, r.partMax);
  const nLangue = liste.reduce((a, s) => a + s.comptes_langue, 0);
  const nPays = liste.reduce((a, s) => a + s.comptes_pays, 0);
  const nFlotte = liste.reduce((a, s) => a + s.comptes_total, 0);

  const classes = liste.map((s, i): LabelClasse => ({
    label_id: s.label_id,
    poids: poids[i],
    part: parts[i],
    retardLangue: parts[i] * (nLangue + 1) - s.comptes_langue,
    retardPays: parts[i] * (nPays + 1) - s.comptes_pays,
    retardFlotte: parts[i] * (nFlotte + 1) - s.comptes_total,
    score: r.decroissanceLangue < 1 ? scoreEquilibre(s, r) : null,
    recence: Math.max(s.recence_langue, s.recence_pays),
    rafaleLangue: s.recents_langue >= r.rafaleRecents,
    rafalePays: s.recents_pays >= r.rafaleRecents,
    saturePays: estSaturePays(s, nPays, r),
    satureLangue: estSatureLangue(s, r),
    suspendu: estSuspendu(s, r),
    aSec: estASec(s, r),
    demarrage: demarragePod(s, r, app),
    placeLibre: placeLibrePod(s),
    perfPodz: Number.isFinite(s.perf_podz) ? Number(s.perf_podz) : PODZ_PART_10K_MOYENNE,
    palier: Number(s.palier_podz) || 0,
  }));
  // Un écart ne joue que s'il ne frappe pas tous les candidats.
  const regles: Array<(c: LabelClasse) => boolean> = [
    // PRIORITÉ ABSOLUE (0794) : une langue ouverte par un podz, sans compte.
    (c) => !c.placeLibre,
    (c) => c.aSec,
    // Démarrage d'un podz (0716) : ses comptes de test d'abord, une langue chacun.
    (c) => !c.demarrage,
    // 0867 : plus assez de contenus pour un compte de plus dans cette langue.
    (c) => c.satureLangue,
    (c) => c.rafaleLangue,
    // L'ÉLÉMENT CENTRAL (0354) : un label qui tient déjà plus de la moitié d'un
    // pays n'y reçoit plus de compte, quels que soient sa réserve et sa perf.
    // Seuls « à sec » et l'anti-rafale de la langue (2 des 3 derniers comptes,
    // la répétition la plus fraîche) passent avant.
    (c) => c.saturePays,
    (c) => c.rafalePays,
    (c) => c.suspendu,
  ];
  const ecarts = regles.filter((f) => !classes.every(f));
  const niveau = (c: LabelClasse) => (cle(c.retardLangue) > 0 ? 1 : 0) + (cle(c.retardPays) > 0 ? 1 : 0);
  const retardMin = (c: LabelClasse) => Math.min(c.retardLangue, c.retardPays);

  return classes.sort((a, b) => {
    // 08/12 (Max) : entre deux places de podz, le podz le plus performant (part
    // de posts à 10 k lissée), puis le palier le plus haut ; à égalité, les
    // règles habituelles. Une place passe toujours devant ce qui n'en est pas
    // une (premier écart ci-dessous).
    if (a.placeLibre && b.placeLibre) {
      if (cle(a.perfPodz) !== cle(b.perfPodz)) return cle(b.perfPodz) - cle(a.perfPodz);
      if (a.palier !== b.palier) return b.palier - a.palier;
    }
    for (const ecarte of ecarts) {
      if (ecarte(a) !== ecarte(b)) return ecarte(a) ? 1 : -1;
    }
    // ÉQUILIBRE PAR LANGUE (0877) : le plus haut score, puis le moins de
    // comptes dans le pays, puis dans la flotte.
    if (a.score !== null && b.score !== null) {
      if (cleScore(a.score) !== cleScore(b.score)) return cleScore(b.score) - cleScore(a.score);
      const sa = uniques.get(a.label_id)!;
      const sb = uniques.get(b.label_id)!;
      if (sa.comptes_pays !== sb.comptes_pays) return sa.comptes_pays - sb.comptes_pays;
      if (sa.comptes_total !== sb.comptes_total) return sa.comptes_total - sb.comptes_total;
      return a.label_id < b.label_id ? -1 : a.label_id > b.label_id ? 1 : 0;
    }
    if (niveau(a) !== niveau(b)) return niveau(b) - niveau(a);
    // La récence ne départage que des labels EN RETARD (dans les deux
    // dimensions) : entre labels déjà servis, le moins en avance d'abord, sinon
    // un petit label trop servi repasserait sans fin devant les gros.
    if (niveau(a) === 2 && a.recence !== b.recence) return a.recence - b.recence;
    if (cle(retardMin(a)) !== cle(retardMin(b))) return cle(retardMin(b)) - cle(retardMin(a));
    if (cle(a.retardLangue) !== cle(b.retardLangue)) return cle(b.retardLangue) - cle(a.retardLangue);
    if (cle(a.retardFlotte) !== cle(b.retardFlotte)) return cle(b.retardFlotte) - cle(a.retardFlotte);
    if (cle(a.poids) !== cle(b.poids)) return cle(b.poids) - cle(a.poids);
    return a.label_id < b.label_id ? -1 : a.label_id > b.label_id ? 1 : 0;
  });
}

/**
 * Le label à donner. Aucun label ouvert : création → on classe quand même les
 * fermés (une recrue ne reste jamais sans label) ; réaffectation de nuit →
 * `ignorerFermeture: false` par l'appelant, qui saute alors le compte.
 */
export function choisirLabel(
  stats: readonly StatLabelCreation[],
  r: ReglagesChoixLabel = REGLAGES_CHOIX_LABEL_DEFAUT,
  opts: OptionsClassement & { jamaisSansLabel?: boolean } = {},
): string | null {
  const ouverts = classerLabels(stats, r, opts);
  if (ouverts.length > 0) return ouverts[0].label_id;
  if (!opts.jamaisSansLabel) return null;
  return classerLabels(stats, r, { ...opts, ignorerFermeture: true })[0]?.label_id ?? null;
}
