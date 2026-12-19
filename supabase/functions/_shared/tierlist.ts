import {
  decouperEnLots,
  lireParLots,
  lireTout,
  LOT_IDS,
  PLAFOND_LIGNES,
} from "./lots.ts";
import { serviceClient } from "./supabase.ts";
import { SLUG_SOPHIA } from "./applications.ts";

export type Supabase = ReturnType<typeof serviceClient>;

/**
 * Tierlist — le classement unique qui remplace l'ELO par langue.
 *
 * La partie pure (barèmes + `tierImport` + `requalifier`) est une copie Deno de
 * `src/features/moteur/tierlist.ts`, où vivent les tests — garder synchro.
 *
 * Un contenu porte UN rang (D < C < B < A < S < S+) et un nombre de passages à
 * effectuer. Quand les passages du cycle sont publiés (et ont pris un jour de
 * recul), le contenu est requalifié sur la moyenne des vues de ces passages (`m`)
 * et repart avec le compteur de son nouveau rang.
 *
 * L'ELO ne sert plus qu'au tout premier placement, à l'import (voir
 * `tierImport` ci-dessous). Les comptes, eux, portent une case de classement
 * (INACTIF → STAR) — voir `_shared/classement_comptes.ts`.
 */
export const TIERS = ["D", "C", "B", "A", "S", "S+"] as const;
export type Tier = (typeof TIERS)[number];

/** Passages à effectuer par rang — un cran = ×2. */
export const PASSAGES_PAR_TIER: Record<Tier, number> = {
  D: 0,
  C: 1,
  B: 2,
  A: 4,
  S: 8,
  "S+": 16,
};

/** Un passage qui perce : fait monter en S quel que soit `m`. */
export const SEUIL_PASSAGE_S = 30_000;
/** Un passage qui explose : fait monter en S+ quel que soit `m`. */
export const SEUIL_PASSAGE_S_PLUS = 150_000;

export function estTier(v: unknown): v is Tier {
  return typeof v === "string" && (TIERS as readonly string[]).includes(v);
}

export function passagesPourTier(tier: Tier): number {
  return PASSAGES_PAR_TIER[tier];
}

// ---------------------------------------------------------------------------
// Priorité au tirage du jour
// ---------------------------------------------------------------------------

/**
 * Rang plancher de la bande servie en priorité au tirage du jour.
 *
 * Un post sous ce plancher — un C, ou un D encore porteur d'un passage repêché
 * — n'est tiré que si le pool du compte n'a plus **aucun** post en B ou
 * au-dessus. Le bas de tierlist ne sert qu'à combler les créneaux restants.
 */
export const TIER_MIN_PRIORITAIRE: Tier = "B";

/** Position dans l'échelle D < C < B < A < S < S+. */
export function rangTier(tier: Tier): number {
  return TIERS.indexOf(tier);
}

/** Le post est-il dans la bande servie en premier (≥ `TIER_MIN_PRIORITAIRE`) ? */
export function estTierPrioritaire(tier: Tier): boolean {
  return rangTier(tier) >= rangTier(TIER_MIN_PRIORITAIRE);
}

export interface CandidatTirage {
  tier: Tier;
  /** Ce compte a déjà posté ce contenu, à une date quelconque. */
  dejaPoste?: boolean;
  /**
   * Ce compte l'a posté il y a MOINS de `ecart_min_meme_contenu` jours.
   * Implique `dejaPoste`, et relègue le contenu en dernier recours.
   */
  posteRecemment?: boolean;
  /**
   * Jours entre le jour visé et le passage de ce contenu le PLUS PROCHE de ce
   * jour sur ce compte (valeur absolue, donc un passage à venir compte). Sert
   * à départager la zone de dernier recours : à resservir un doublon, autant
   * que ce soit le plus ancien.
   *
   * `null` accepté pour les appelants qui n'ont rien à mettre : traité comme
   * une date inconnue, donc jamais départagé dessus.
   */
  ecartDepuisDernier?: number | null;
}

/**
 * Bandes servies avant la zone de dernier recours. Les bandes d'indice
 * supérieur ou égal portent les contenus que le compte vient de poster, qu'on
 * ne sert qu'à défaut de tout le reste, repêchage compris.
 */
export const BANDES_AVANT_DERNIER_RECOURS = 4;

/**
 * Réduit une bande aux candidats les plus éloignés de leur dernier passage.
 *
 * N'est appliqué qu'à la zone de dernier recours : là, le doublon est déjà
 * acquis, et le seul arbitrage qui reste est de prendre le moins récent. Sans
 * ça, `tirerAuHasard` pouvait resservir le deck de la veille alors qu'un autre
 * doublon vieux de treize jours attendait dans la même bande.
 *
 * Bande sans aucune date connue : rendue telle quelle, on ne filtre pas sur
 * une information absente.
 */
function plusLoinDuDernierPassage<T extends CandidatTirage>(bande: T[]): T[] {
  let max = Number.NEGATIVE_INFINITY;
  for (const c of bande) {
    const e = c.ecartDepuisDernier;
    if (typeof e === "number" && Number.isFinite(e) && e > max) max = e;
  }
  if (!Number.isFinite(max)) return bande;
  return bande.filter((c) => c.ecartDepuisDernier === max);
}

/**
 * Découpe le pool du jour en bandes, dans l'ordre où elles doivent être servies :
 *
 *   1. B+ jamais posté par ce compte
 *   2. B+ posté de longue date
 *   3. C (ou D repêché) jamais posté
 *   4. C (ou D repêché) posté de longue date
 *   5. B+ posté RÉCEMMENT
 *   6. C (ou D repêché) posté RÉCEMMENT
 *
 * Le rang passe avant la fraîcheur — un B déjà vu par le compte est servi avant
 * un C neuf — SAUF pour un contenu que ce compte vient de poster : celui-là
 * tombe derrière tout le reste, bas de tierlist compris.
 *
 * Pourquoi deux bandes de plus et non une exclusion sèche : un compte dont le
 * vivier de frais est à sec (petite langue) perdrait son créneau. Mieux vaut un
 * doublon espacé qu'un jour sans post, donc les bandes 5 et 6 restent tirables
 * en dernier recours — mais seulement après le repêchage d'un contenu dormant,
 * que l'appelant tente entre les deux (voir `BANDES_AVANT_DERNIER_RECOURS`).
 *
 * Le tirage reste uniforme à l'intérieur des bandes 1 à 4. Dans les deux
 * dernières, le doublon étant déjà acquis, on ne garde que les candidats les
 * plus éloignés de leur dernier passage avant de tirer.
 */
export function bandesDeTirage<T extends CandidatTirage>(pool: T[]): T[][] {
  const bandes: T[][] = [[], [], [], [], [], []];
  for (const c of pool) {
    const bas = estTierPrioritaire(c.tier) ? 0 : 1;
    const bande = c.posteRecemment
      ? BANDES_AVANT_DERNIER_RECOURS + bas
      : bas * 2 + (c.dejaPoste ? 1 : 0);
    bandes[bande].push(c);
  }
  // Dans la zone de dernier recours, la date tranche avant le hasard.
  for (let i = BANDES_AVANT_DERNIER_RECOURS; i < bandes.length; i += 1) {
    bandes[i] = plusLoinDuDernierPassage(bandes[i]);
  }
  return bandes;
}

// ---------------------------------------------------------------------------
// Premier placement — à l'import
// ---------------------------------------------------------------------------

/**
 * Premier placement depuis la note /100 de la langue source
 * (30 % pertinence + 70 % vues — ex-« ELO »).
 * Sous le seuil (55 par défaut) : pas d'import du tout → `null`.
 *
 *   ELO < 55       → non importé
 *   55 ≤ ELO < 60  → C
 *   60 ≤ ELO < 70  → B
 *   ELO ≥ 70       → A
 */
export function tierImport(elo: number, seuil = 55): Tier | null {
  if (!Number.isFinite(elo) || elo < seuil) return null;
  if (elo >= 70) return "A";
  if (elo >= 60) return "B";
  return "C";
}

/**
 * Tier d'ENTRÉE d'une application autre que Sophia, depuis SA note d'import
 * (`contenu_pertinences.note`), pour une ligne déjà éligible : le seuil
 * d'import est appliqué par `eligible`, il ne reste que les paliers de
 * `tierImport`. Note absente (ligne forcée) ou non finie → C, le rang minimum
 * d'un contenu importé.
 *
 * Miroir EXACT de la fonction SQL `tier_initial_note` (migration 0270), qui
 * calcule le tier « paresseux » de `contenu_application_tier_etat` tant
 * qu'aucune ligne de `contenu_tiers_application` n'est écrite. Synchro testée.
 */
export function tierInitialDepuisNote(note: number | null | undefined): Tier {
  if (note === null || note === undefined || !Number.isFinite(note)) return "C";
  if (note >= 70) return "A";
  if (note >= 60) return "B";
  return "C";
}

// ---------------------------------------------------------------------------
// Requalification
// ---------------------------------------------------------------------------

/**
 * Conversion de l'ancien ELO de la langue native en rang, pour les posts
 * déjà en base au moment du passage à la tierlist (migration 0237).
 */
export function tierDepuisEloExistant(elo: number): Tier {
  if (elo >= 89) return "S+";
  if (elo >= 85) return "S";
  if (elo >= 75) return "A";
  if (elo >= 65) return "B";
  if (elo >= 55) return "C";
  return "D";
}

export interface RequalifEntree {
  tier: Tier;
  /** Moyenne des vues des passages publiés du cycle (hors rappels). */
  moyenne: number;
  /** Meilleur passage du cycle. */
  maxVues: number;
  /** Nombre de passages du cycle au-dessus de 150k. */
  nb150k: number;
  /**
   * Passages du cycle portant une mesure de vues. Sert au plancher de B :
   * absent, la règle ne s'applique pas (un appelant qui ne sait pas compter
   * ses mesures garde le barème d'avant).
   */
  mesures?: number;
  /**
   * Vues qu'au moins un passage du cycle doit atteindre pour qu'un B reste en
   * B (`reglages.tierlist.plancher_b`, 3 000 par défaut ; 0 désactive).
   */
  plancherB?: number;
  /**
   * Fatigue (24/10) : passages mesurés de TOUTE la vie du contenu (hors
   * rappels) et meilleur passage de toute sa vie, lus dans
   * `contenu_passages_historique` (0342). Absents, la règle ne s'applique pas.
   */
  mesuresTotal?: number;
  maxVuesTotal?: number;
  /** `reglages.tierlist.fatigue_passages` (8 par défaut ; 0 désactive). */
  fatiguePassages?: number;
  /** `reglages.tierlist.fatigue_plafond` (10 000 par défaut ; 0 désactive). */
  fatiguePlafond?: number;
}

export interface RequalifSortie {
  tier: Tier;
  /** Règle appliquée, pour le journal / l'UI. */
  regle: string;
}

/**
 * Table de requalification.
 *
 * Les règles « un passage à plus de 30k / 150k » sont prioritaires sur `m` :
 * un seul passage qui perce suffit à monter, même si la moyenne est basse.
 *
 * Plancher de B (21/10) : un B dont aucun passage mesuré n'atteint
 * `plancherB` sur au moins MESURES_PLANCHER_B mesures descend en C, même avec
 * `m` entre 1 000 et 5 000. Avant, un contenu qui faisait 1 500 vues cycle
 * après cycle restait en B indéfiniment, servi avant tout C : 23 posts par
 * jour à 0,8 fois la normale du compte (analyse du 21/10). Deux mesures au
 * moins : un seul passage faible ne prédit presque rien (un contenu à un
 * passage entre 1,5 et 3 k fait ensuite 0,98 fois la normale), deux sous le
 * plancher tombent à 0,79. Un A n'est pas touché : il descend d'un cran, en
 * B, et c'est le cycle suivant qui tranche.
 *
 * Fatigue (24/10) : un B ou un A qui a `fatiguePassages` passages mesurés
 * dans toute sa vie sans qu'aucun n'atteigne `fatiguePlafond` descend en C,
 * quelle que soit la moyenne du cycle. Le plancher de B ne voit que le cycle
 * en cours : un contenu à 2 000 de moyenne avec une pointe à 4 000 restait B
 * cycle après cycle, et rien ne comptait ses passages. Mesuré le 24/10 : 87
 * contenus B ou A à 8 passages ou plus sans jamais 10 k, 26 posts par jour à
 * 2 800 vues le passage, contre 5 700 pour un premier passage et 10 400 pour
 * un gagnant frais (SUIVI P41). C n'étant servi qu'à pool B+ vide, c'est une
 * sortie de fait. Les règles « un passage ≥ 30 k / 150 k » restent
 * prioritaires ; C et D ne sont pas concernés (ils ne montent que sur mesure).
 */
export const MESURES_PLANCHER_B = 2;

export function requalifier(e: RequalifEntree): RequalifSortie {
  const { tier, moyenne: m, maxVues, nb150k } = e;
  const perce150k = maxVues >= SEUIL_PASSAGE_S_PLUS;
  const perce30k = maxVues >= SEUIL_PASSAGE_S;
  const plancherB = e.plancherB ?? 0;
  const sousPlancherB = plancherB > 0 &&
    (e.mesures ?? 0) >= MESURES_PLANCHER_B && maxVues < plancherB;
  const fatiguePassages = e.fatiguePassages ?? 0;
  const fatiguePlafond = e.fatiguePlafond ?? 0;
  const fatigue = fatiguePassages > 0 && fatiguePlafond > 0 &&
    (e.mesuresTotal ?? 0) >= fatiguePassages &&
    (e.maxVuesTotal ?? 0) < fatiguePlafond;
  const regleFatigue = `${e.mesuresTotal} passages mesurés sans aucun ≥ ${
    fatiguePlafond.toLocaleString("fr-FR")
  } (fatigue)`;

  switch (tier) {
    case "D":
      // Un D n'a 0 passage que tant qu'il dort ; repêché, il en fait un.
      if (m >= 5_000) return { tier: "A", regle: "m ≥ 5 000" };
      if (m >= 1_000) return { tier: "B", regle: "1 000 ≤ m < 5 000" };
      if (m >= 600) return { tier: "C", regle: "600 ≤ m < 1 000" };
      return { tier: "D", regle: "m < 600" };

    case "C":
      if (perce30k) return { tier: "S", regle: "un passage ≥ 30 000" };
      if (m >= 5_000) return { tier: "A", regle: "5 000 ≤ m < 30 000" };
      if (m >= 1_000) return { tier: "B", regle: "1 000 ≤ m < 5 000" };
      if (m >= 600) return { tier: "C", regle: "600 ≤ m < 1 000" };
      return { tier: "D", regle: "m < 600" };

    case "B":
      if (perce150k) return { tier: "S+", regle: "un passage ≥ 150 000" };
      if (perce30k) return { tier: "S", regle: "un passage ≥ 30 000" };
      if (fatigue) return { tier: "C", regle: regleFatigue };
      if (m >= 5_000) return { tier: "A", regle: "5 000 ≤ m < 30 000" };
      if (m >= 1_000 && sousPlancherB) {
        return {
          tier: "C",
          regle: `1 000 ≤ m < 5 000 mais aucun passage ≥ ${
            plancherB.toLocaleString("fr-FR")
          } sur ${e.mesures} mesures`,
        };
      }
      if (m >= 1_000) return { tier: "B", regle: "1 000 ≤ m < 5 000" };
      return { tier: "C", regle: "m < 1 000" };

    case "A":
      if (perce150k) return { tier: "S+", regle: "un passage ≥ 150 000" };
      if (perce30k) return { tier: "S", regle: "un passage ≥ 30 000" };
      if (fatigue) return { tier: "C", regle: regleFatigue };
      if (m >= 5_000) return { tier: "A", regle: "5 000 ≤ m < 30 000" };
      return { tier: "B", regle: "m < 5 000" };

    case "S":
      if (perce150k) return { tier: "S+", regle: "un passage ≥ 150 000" };
      if (perce30k) return { tier: "S", regle: "un passage ≥ 30 000" };
      return { tier: "A", regle: "m < 30 000 et aucun passage ≥ 30 000" };

    case "S+":
      if (nb150k >= 2) return { tier: "S+", regle: "deux passages ≥ 150 000" };
      return { tier: "S", regle: "moins de deux passages ≥ 150 000" };
  }
}

// ---------------------------------------------------------------------------
// Quand requalifier — et quoi faire faute de mesure
// ---------------------------------------------------------------------------

/** Ce qui retient une requalification qui ne part pas. */
export type MotifAttente =
  /** Le cycle n'a pas fini ses passages (ou le contenu dort en D). */
  | "passages"
  /** Dernier passage trop frais — les vues n'ont pas fini de monter. */
  | "recul"
  /** Cycle fini, une mesure peut encore tomber, délai plafond pas atteint. */
  | "mesure";

/** Pourquoi un cycle repart sans note de performance. */
export type MotifSansMesure =
  /** Plus aucune mesure n'arrivera — les posts sont introuvables. */
  | "introuvable"
  /** Le délai plafond est passé, on ne l'attend plus. */
  | "delai";

export type DecisionRequalif =
  | { requalifier: false; motif: MotifAttente }
  | { requalifier: true; surMesure: true }
  | { requalifier: true; surMesure: false; motif: MotifSansMesure };

export interface DecisionRequalifEntree {
  /** Passages publiés du cycle courant (hors rappels J+7). */
  publies: number;
  passagesPrevus: number;
  /** Publiés portant une mesure de vues — informatif, `moyenne` décide. */
  mesures: number;
  /** Publiés dont le post ne sera jamais retrouvé (`introuvable`). */
  introuvables: number;
  /** Publiés dont la mesure peut encore tomber. */
  enAttenteMesure: number;
  /** `m` — null tant qu'aucun passage n'est mesuré. */
  moyenne: number | null;
  /** Dernier passage publié du cycle, ms epoch ; `NaN` si la date manque. */
  dernierPublieMs: number;
  maintenantMs: number;
  /** Recul minimum sur le dernier passage avant de juger. */
  reculJours: number;
  /** Plafond d'attente d'une mesure avant relance au même rang. */
  requalifMaxJours: number;
}

const JOUR_MS = 86_400_000;

/**
 * Décide si un cycle se requalifie maintenant, et sur quelle base.
 *
 * L'invariant : **un cycle terminé finit toujours par repartir**. Avant, un
 * slideshow qui avait fait tous ses passages sans qu'aucune vue soit relevée
 * restait bloqué pour de bon — `restants = 0` le sortait du pool, l'absence de
 * `m` empêchait la requalification de le relancer. Personne ne le voyait.
 *
 * Deux portes de sortie sans mesure, dans cet ordre :
 *
 *   1. **plus rien à attendre** — tous les passages publiés sont `introuvable`
 *      (la résolution a rendu les armes, cf. docs/resolution-publication.md) :
 *      aucune mesure ne viendra, inutile de patienter ;
 *   2. **délai plafond** — `requalifMaxJours` depuis le dernier passage : filet
 *      pour une résolution coincée ou un relevé de vues en panne.
 *
 * Dans les deux cas le cycle repart au **même rang** : pas de dégradation sur
 * une mesure absente, pas de promotion non méritée.
 */
export function deciderRequalif(e: DecisionRequalifEntree): DecisionRequalif {
  // Un contenu en D (0 passage) dort : il n'est pas dans un cycle.
  if (e.passagesPrevus <= 0) return { requalifier: false, motif: "passages" };
  if (e.publies < e.passagesPrevus) {
    return { requalifier: false, motif: "passages" };
  }

  // Vues encore trop fraîches — on requalifiera au prochain minuit.
  const age = e.maintenantMs - e.dernierPublieMs;
  const date = Number.isFinite(e.dernierPublieMs);
  if (date && age < e.reculJours * JOUR_MS) {
    return { requalifier: false, motif: "recul" };
  }

  // Au moins une mesure : le barème s'applique, sur ce qui est mesuré. `m` non
  // nul vaut `mesures > 0` par construction de la vue — on s'aligne sur `m`,
  // c'est lui que le barème consomme.
  if (e.moyenne !== null) return { requalifier: true, surMesure: true };

  if (e.enAttenteMesure <= 0 && e.introuvables > 0) {
    return { requalifier: true, surMesure: false, motif: "introuvable" };
  }

  // Une date de publication absente ne doit pas geler le cycle : échue d'office.
  if (!date || age >= e.requalifMaxJours * JOUR_MS) {
    return { requalifier: true, surMesure: false, motif: "delai" };
  }

  return { requalifier: false, motif: "mesure" };
}

/** Colonnes de `contenu_tier_etat` dont dépend la décision. */
export interface EtatCycle {
  passages_prevus: number;
  publies: number;
  mesures: number;
  introuvables: number;
  en_attente_mesure: number;
  moyenne_vues: number | null;
  dernier_publie_at: string | null;
}

/**
 * Même décision, depuis une ligne de `contenu_tier_etat` — l'admin affiche
 * ainsi exactement ce que minuit fera, sans le faire tourner.
 */
export function decisionDepuisEtat(
  etat: EtatCycle,
  reglages: { recul_jours: number; requalif_max_jours: number },
  maintenant: Date = new Date(),
): DecisionRequalif {
  return deciderRequalif({
    publies: etat.publies ?? 0,
    passagesPrevus: etat.passages_prevus ?? 0,
    mesures: etat.mesures ?? 0,
    introuvables: etat.introuvables ?? 0,
    enAttenteMesure: etat.en_attente_mesure ?? 0,
    moyenne: etat.moyenne_vues ?? null,
    dernierPublieMs: etat.dernier_publie_at
      ? Date.parse(etat.dernier_publie_at)
      : Number.NaN,
    maintenantMs: maintenant.getTime(),
    reculJours: reglages.recul_jours,
    requalifMaxJours: reglages.requalif_max_jours,
  });
}

// ---------------------------------------------------------------------------
// Réglages
// ---------------------------------------------------------------------------

export interface TierlistReglages {
  /** Jours de recul minimum sur le dernier passage publié avant de requalifier. */
  reculJours: number;
  /** Vues d'un passage qui déclenchent le rappel automatique sur le même compte. */
  rappelVues: number;
  /** Décalage du rappel après la publication du passage source. */
  rappelJours: number;
  /** Rappels enchaînés maximum (un rappel > 50k peut en redéclencher un). */
  rappelMax: number;
  /** Remix débloqués à chaque requalification en S+. */
  remixParRequalif: number;
  /** Passages offerts à un contenu en D repêché pour combler le pool. */
  repechagePassages: number;
  /** Jours d'attente d'une mesure avant de relancer le cycle au même rang. */
  requalifMaxJours: number;
  /** Vues qu'un passage d'un B doit atteindre pour qu'il reste en B (0 désactive). */
  plancherB: number;
  /** Fatigue : passages mesurés (toute la vie) sans percée au-delà desquels un B ou un A descend en C (0 désactive). */
  fatiguePassages: number;
  /** Fatigue : vues qu'au moins un passage de toute la vie doit avoir atteintes pour échapper à la règle (0 désactive). */
  fatiguePlafond: number;
}

export async function chargerTierlistReglages(
  supabase: Supabase,
): Promise<TierlistReglages> {
  const { data } = await supabase
    .from("reglages")
    .select("valeur")
    .eq("cle", "tierlist")
    .maybeSingle();
  const v = (data?.valeur ?? {}) as Record<string, number>;
  return {
    reculJours: v.recul_jours ?? 1,
    rappelVues: v.rappel_vues ?? 50_000,
    rappelJours: v.rappel_jours ?? 7,
    rappelMax: v.rappel_max ?? 3,
    remixParRequalif: v.remix_par_requalif ?? 3,
    repechagePassages: v.repechage_passages ?? 1,
    requalifMaxJours: v.requalif_max_jours ?? 3,
    plancherB: v.plancher_b ?? 3_000,
    fatiguePassages: v.fatigue_passages ?? 8,
    fatiguePlafond: v.fatigue_plafond ?? 10_000,
  };
}

// ---------------------------------------------------------------------------
// Historique de toute la vie d'un contenu (règle de fatigue, 0342)
// ---------------------------------------------------------------------------

export interface HistoriquePassages {
  mesuresTotal: number;
  maxVuesTotal: number;
}

/**
 * `contenu_passages_historique` pour ces contenus et cette application : Sophia
 * par son slug (un passage sans application est un passage Sophia), les autres
 * par leur id. Lu seulement pour les cycles terminés, donc quelques dizaines
 * d'id par nuit, par lots. L'erreur remonte : une fatigue illisible ne doit pas
 * passer pour une absence de fatigue en silence.
 */
export async function lireHistoriquePassages(
  supabase: Supabase,
  contenuIds: string[],
  application: { slug: string } | { id: string },
): Promise<Map<string, HistoriquePassages>> {
  const out = new Map<string, HistoriquePassages>();
  if (!contenuIds.length) return out;
  const lignes = await lireParLots<
    {
      contenu_id: string;
      mesures_total: number | null;
      max_vues_total: number | null;
    }
  >(
    contenuIds,
    "Historique des passages (fatigue)",
    (lot) => {
      const q = supabase
        .from("contenu_passages_historique")
        .select("contenu_id, mesures_total, max_vues_total")
        .in("contenu_id", lot);
      return "slug" in application
        ? q.eq("slug", application.slug)
        : q.eq("application_id", application.id);
    },
  );
  for (const l of lignes) {
    out.set(l.contenu_id, {
      mesuresTotal: Number(l.mesures_total ?? 0),
      maxVuesTotal: Number(l.max_vues_total ?? 0),
    });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Run de requalification (minuit)
// ---------------------------------------------------------------------------

export interface TierEtat {
  contenu_id: string;
  tier: Tier;
  passages_prevus: number;
  tier_cycle: number;
  publies: number;
  en_vol: number;
  restants: number;
  moyenne_vues: number | null;
  max_vues: number | null;
  nb_150k: number;
  /** Publiés portant une mesure de vues. */
  mesures: number;
  /** Publiés dont le post ne sera jamais retrouvé. */
  introuvables: number;
  /** Publiés dont la mesure peut encore tomber. */
  en_attente_mesure: number;
  dernier_publie_at: string | null;
}

export interface RequalifDetail {
  contenuId: string;
  titre: string;
  avant: Tier;
  apres: Tier;
  moyenne: number;
  maxVues: number;
  passages: number;
  regle: string;
  remix: number;
  /** Relancé faute de mesure — `avant` et `apres` sont alors identiques. */
  sansMesure?: MotifSansMesure;
}

/** Cycle terminé qui attend encore une mesure — remonté pour l'admin. */
export interface AttenteMesureDetail {
  contenuId: string;
  titre: string;
  tier: Tier;
  publies: number;
  introuvables: number;
  enAttenteMesure: number;
  dernierPublieAt: string | null;
}

/* -------------------------------------------------------------------------
 * Contrôle de complétude de la lecture.
 *
 * La pagination keyset de `lireTout` rend déjà la lecture complète par
 * construction. Ce contrôle ne la remplace pas : il sert de TÉMOIN. La panne
 * qu'on répare a vécu des semaines parce qu'une lecture amputée n'a aucune
 * signature — pas d'erreur, pas de log, un compteur `examines` qui a l'air
 * plein. On se donne donc un chiffre à confronter au nôtre, et on l'écrit dans
 * le JSON de run pour qu'il soit lisible sans rejouer quoi que ce soit.
 * ---------------------------------------------------------------------- */

export interface CoherenceLecture {
  /** Lignes réellement lues, donc réellement soumises à `deciderRequalif`. */
  lues: number;
  /**
   * `count(*)` de la vue, pris AVANT la lecture. `null` quand le comptage n'a
   * pas eu lieu (lecture ciblée) ou a échoué : on ne sait alors rien, ce qui
   * n'est pas la même chose que de savoir que tout va bien.
   */
  attendues: number | null;
  /** Faux dès qu'un écart est CONSTATÉ. Vrai aussi quand rien n'est vérifiable. */
  ok: boolean;
  /** Phrase pour le JSON de run et l'admin. `null` seulement si tout concorde. */
  alerte: string | null;
}

/**
 * Confronte le nombre de lignes lues au `count(*)` de la vue.
 *
 * Pure, donc testable sans réseau — c'est le seul moyen d'avoir ce garde-fou
 * couvert par les tests, la lecture elle-même ne l'étant pas.
 *
 * Le cas qui compte est `lues < attendues` : c'est la signature d'une
 * troncature. Quand en plus le nombre lu est un multiple exact du plafond
 * `max-rows`, le diagnostic n'est plus une hypothèse — 1000, 2000, 3000 lignes
 * pile ne sont pas des volumétries, ce sont des plafonds, et c'est très
 * exactement ce que la prod affichait (« 1000 examinés » sur 2521).
 *
 * `lues > attendues` reste un écart, mais bénin et attendu : entre le comptage
 * et la fin de la pagination, un passage a pu être publié et faire entrer un
 * cycle de plus. On le dit sans dramatiser.
 */
export function verifierCoherenceLecture(
  lues: number,
  attendues: number | null,
  motifNonVerifie?: string,
  // Vue lue, nommée dans l'alerte. Par défaut la vue Sophia : le texte est
  // alors celui d'avant 0270, à l'octet près. Les applications non-Sophia
  // passent `contenu_application_a_requalifier`.
  vue = "contenu_a_requalifier",
): CoherenceLecture {
  if (attendues === null) {
    return {
      lues,
      attendues: null,
      ok: true,
      alerte: `Complétude non vérifiée (${
        motifNonVerifie ?? "comptage indisponible"
      }).`,
    };
  }
  if (lues === attendues) return { lues, attendues, ok: true, alerte: null };

  if (lues < attendues) {
    const plafond = lues > 0 && lues % PLAFOND_LIGNES === 0
      ? ` ${lues} est un multiple exact du plafond max-rows (${PLAFOND_LIGNES}) : la réponse a été rognée par PostgREST, pas par la donnée.`
      : "";
    return {
      lues,
      attendues,
      ok: false,
      alerte:
        `Lecture INCOMPLÈTE de ${vue} : ${lues} ligne(s) lue(s) pour ${attendues} annoncée(s).` +
        plafond +
        ` ${
          attendues - lues
        } cycle(s) terminé(s) n'ont pas été examinés ce run.`,
    };
  }

  return {
    lues,
    attendues,
    ok: false,
    alerte:
      `Lecture de ${vue} plus longue que le comptage : ${lues} ligne(s) pour ` +
      `${attendues} annoncée(s). Sans gravité — des cycles se sont terminés pendant la lecture —, ` +
      `mais l'écart est noté plutôt que tu.`,
  };
}

export interface RequalificationResultat {
  /**
   * Lignes lues dans `contenu_a_requalifier`, donc cycles TERMINÉS examinés.
   *
   * Changement de sémantique assumé : le compteur couvrait auparavant tous les
   * cycles vivants (`passages_prevus > 0`), y compris ceux qui n'avaient pas
   * fini leurs passages. Il valait donc 1000 — la taille de la fenêtre lue, pas
   * celle de la population. Il vaut désormais ce que la requalification a
   * vraiment eu sous les yeux, et `coherence` dit s'il est complet.
   */
  examines: number;
  requalifies: number;
  /**
   * Examinés non requalifiés. Ne couvre plus les cycles non terminés, que la
   * vue écarte en amont : un contenu qui n'a pas fini ses passages n'était de
   * toute façon « en attente » que par abus de langage.
   */
  enAttente: number;
  /** Parmi les requalifiés : ceux relancés au même rang, sans mesure. */
  sansMesure: number;
  remixDebloques: number;
  details: RequalifDetail[];
  /**
   * Cycles finis encore en attente d'une mesure, sous le délai plafond. Le
   * comptage `enAttente` mélange tout ; ceux-là sont les seuls à risque.
   */
  attentesMesure: AttenteMesureDetail[];
  /** Témoin de complétude de la lecture — voir `verifierCoherenceLecture`. */
  coherence: CoherenceLecture;
  /**
   * Vrai quand le run a tourné SANS la vue 0253, sur le repli
   * `contenu_tier_etat` (voir `lireCyclesTerminesRepli`). Remonté jusqu'ici, et
   * jusque dans le JSON de run, parce qu'un mode dégradé qu'on ne voit pas
   * devient l'état normal : la migration s'applique à la main, donc rien ne
   * garantit que quelqu'un se souvienne de la passer.
   */
  repli: boolean;
}

/* -------------------------------------------------------------------------
 * Trace du run dans `reglages.minuit_dernier_run`.
 *
 * C'est la couche qui manquait le plus. La requalification ne laissait aucune
 * trace nulle part : `out.tierlist` ne vivait que dans la réponse HTTP de
 * minuit-vnext — or pour le cron, c'est pg_cron/net.http_post qui la reçoit et
 * la jette. Aucun compteur n'était persisté, donc personne ne pouvait voir que
 * « examines » collait au plafond depuis des semaines. La panne n'a pas duré
 * parce qu'elle était subtile, elle a duré parce qu'elle était invisible.
 * ---------------------------------------------------------------------- */

/** Bloc `tierlist` du JSON `reglages.minuit_dernier_run`. */
export interface RunTierlist {
  at: string;
  /** Cycles terminés examinés (voir `RequalificationResultat.examines`). */
  examines: number;
  requalifies: number;
  enAttente: number;
  sansMesure: number;
  /** `count(*)` de la vue au moment de la lecture. `null` = non vérifié. */
  attendues: number | null;
  /** Faux = écart constaté entre le comptage et la lecture. */
  complet: boolean;
  /** Vrai = run tourné sans la vue 0253, sur le repli `contenu_tier_etat`. */
  repli: boolean;
  alerte: string | null;
}

export function blocRunTierlist(
  res: RequalificationResultat,
  maintenant: Date = new Date(),
): RunTierlist {
  return {
    at: maintenant.toISOString(),
    examines: res.examines,
    requalifies: res.requalifies,
    enAttente: res.enAttente,
    sansMesure: res.sansMesure,
    attendues: res.coherence.attendues,
    complet: res.coherence.ok,
    repli: res.repli,
    alerte: res.coherence.alerte,
  };
}

/**
 * Reporte le bloc `tierlist` d'une valeur `minuit_dernier_run` précédente.
 *
 * À étaler (`...`) dans TOUT littéral qui reconstruit cette valeur — et il y en
 * a trois : les deux upserts de minuit-vnext et `fusionnerDernierRun` du drain
 * d'assignation. Ces littéraux rebâtissent l'objet de zéro, donc toute clé non
 * recopiée est DÉTRUITE. Comme minuit lance la tierlist puis kicke le drain, le
 * premier lot d'assignation effacerait le bloc quelques secondes après son
 * écriture : le compteur qu'on ajoute pour rendre l'étape visible disparaîtrait
 * avant d'avoir été lu une seule fois.
 *
 * Rien à reporter d'un autre jour : `minuit_dernier_run` décrit le run du jour,
 * et un bloc de la veille mentirait plus qu'il n'informerait.
 */
export function reporterBlocTierlist(
  ancien: unknown,
  memeJour: boolean,
): { tierlist?: RunTierlist } {
  if (!memeJour || !ancien || typeof ancien !== "object") return {};
  const bloc = (ancien as { tierlist?: unknown }).tierlist;
  if (!bloc || typeof bloc !== "object") return {};
  return { tierlist: bloc as RunTierlist };
}

/**
 * Colonnes dont dépend la décision.
 *
 * Une seule chaîne pour les deux sources : `contenu_a_requalifier` reprend les
 * colonnes de `contenu_tier_etat` sous les mêmes noms et dans le même ordre
 * (migration 0253), précisément pour que cette chaîne n'ait pas à se dédoubler.
 * Si elles divergeaient un jour, ce point unique le ferait apparaître tout de
 * suite au lieu de laisser deux `select` se désynchroniser en silence.
 *
 * Exportée pour les vues par application (0270, `tiers_application.ts`), qui
 * reprennent ces colonnes sous les mêmes noms.
 */
export const COLONNES_ETAT =
  "contenu_id, tier, passages_prevus, tier_cycle, publies, en_vol, restants, moyenne_vues, max_vues, nb_150k, mesures, introuvables, en_attente_mesure, dernier_publie_at";

interface LectureEtats {
  etats: TierEtat[];
  coherence: CoherenceLecture;
  /**
   * Vrai quand la vue 0253 était absente et qu'on a lu `contenu_tier_etat` à
   * sa place. Un mode dégradé qui ne se voit pas est un mode dégradé qui
   * s'installe : c'est la leçon du « 1000 examinés ».
   */
  repli: boolean;
}

/**
 * Le filtre de la vue `contenu_a_requalifier`, mot pour mot, en TypeScript.
 *
 * Existe pour le repli : quand la vue manque, c'est ce prédicat qui refait son
 * travail côté TS, faute de pouvoir comparer deux colonnes dans un filtre
 * PostgREST (`publies >= passages_prevus` n'a pas d'écriture en query string).
 * Sans lui, `examines` retomberait à « tous les cycles vivants » — exactement
 * le compteur trompeur qu'on vient de corriger — et `enAttente` se remettrait
 * à gonfler de cycles non terminés.
 *
 * `deciderRequalif` tranche de toute façon derrière : aucune décision ne change
 * selon la source. Ce que ce prédicat préserve, ce sont les COMPTEURS, donc la
 * comparabilité d'un run dégradé avec un run normal.
 */
export function estCycleTermine(
  e: Pick<TierEtat, "passages_prevus" | "publies">,
): boolean {
  return e.passages_prevus > 0 && e.publies >= e.passages_prevus;
}

/** Forme minimale d'une erreur PostgREST — seuls le code et le message servent ici. */
type ErreurPostgrest = { code?: string; message?: string } | null;

/**
 * « Cette relation n'existe pas » — et RIEN d'autre.
 *
 * Le repli ne doit se déclencher que sur l'absence de la vue, jamais sur une
 * coupure réseau ou un 500 : retomber sur `contenu_tier_etat` parce que le
 * réseau a hoqueté masquerait une vraie panne derrière un mode dégradé silencieux.
 *
 * Deux codes, deux couches distinctes du même symptôme :
 *  - `42P01` : Postgres ne connaît pas la relation — la migration 0253 n'est pas
 *    passée. Elle s'applique À LA MAIN (voir l'en-tête de
 *    .github/workflows/deploy-edge-functions.yml : « CE WORKFLOW NE TOUCHE PAS
 *    À LA BASE »), donc le déploiement des fonctions PEUT précéder la vue.
 *  - `PGRST205` : la vue existe, mais le cache de schéma de PostgREST ne l'a pas
 *    encore rechargée après le `create view`. Fenêtre courte, mais elle tombe
 *    pile au moment d'une mise en production.
 *
 * Le repli sur le message reste borné au nom de la relation : un « does not
 * exist » qui parlerait d'autre chose n'a rien à voir avec ce correctif.
 */
function relationAbsente(erreur: ErreurPostgrest): boolean {
  if (!erreur) return false;
  const code = String(erreur.code ?? "");
  if (code === "42P01" || code === "PGRST205") return true;
  const message = String(erreur.message ?? "");
  if (!message.includes("contenu_a_requalifier")) return false;
  return /does not exist/i.test(message) ||
    /could not find the table/i.test(message) ||
    /schema cache/i.test(message);
}

/**
 * Compte les cycles terminés, AVANT de les lire.
 *
 * Avant et pas après, et c'est structurant : les UPDATE de requalification
 * font SORTIR de la vue les contenus qu'on vient de relancer (leur nouveau
 * cycle repart à 0 publié, donc `publies >= passages_prevus` retombe faux). Un
 * comptage pris à la fin du run mesurerait un autre ensemble et ne prouverait
 * rien du tout.
 *
 * `head: true` : on veut un nombre, pas des lignes. Un second `select` complet
 * rejouerait exactement la lecture qu'on cherche à contrôler — et se ferait
 * tronquer de la même façon, donc concorderait avec elle sans rien démontrer.
 *
 * L'échec du comptage ne lève pas. C'est un témoin, pas une dépendance : la
 * lecture, elle, est déjà complète par construction (`lireTout`). Faire tomber
 * la requalification parce que son thermomètre est cassé serait exactement le
 * travers inverse de celui qu'on répare.
 */
async function compterCyclesTermines(
  supabase: Supabase,
): Promise<number | null> {
  const { count, error } = await supabase
    .from("contenu_a_requalifier")
    .select("contenu_id", { count: "exact", head: true });
  if (error || typeof count !== "number") return null;
  return count;
}

/**
 * Lecture du run complet : tous les cycles terminés, par pagination keyset.
 *
 * La vue `contenu_a_requalifier` fait le dégrossissage (202 lignes au lieu de
 * 2521) et `lireTout` supprime l'hypothèse : la vue réduit le volume, elle ne
 * garantit pas qu'il restera sous `max-rows` demain. Les deux ensemble, et pas
 * l'un ou l'autre.
 *
 * Ancre `contenu_id` : unique sur la vue, qui rend une ligne par contenu. C'est
 * la condition de la pagination keyset — sur `contenu_labels`, où `contenu_id`
 * n'est pas unique, il faudrait le couple (voir `OptionsLireTout.ancre`).
 *
 * Pas de `.gt("passages_prevus", 0)` ici : le filtre est DANS la vue. Le
 * redoubler laisserait croire que la vue ne suffit pas et inviterait, le jour
 * où l'un des deux bougerait, à se demander lequel fait foi.
 */
async function lireCyclesTermines(supabase: Supabase): Promise<LectureEtats> {
  const attendues = await compterCyclesTermines(supabase);

  // Erreur BRUTE de la dernière page, retenue AVANT que `lireTout` ne l'emballe
  // dans un `Error` de texte : l'emballage garde le message mais perd le `code`,
  // or c'est lui qui sépare proprement « la vue n'existe pas encore » d'un
  // incident réseau. On ne veut pas décider du repli sur une regex hasardeuse.
  let derniereErreur: ErreurPostgrest = null;

  try {
    const etats = await lireTout<TierEtat>(
      "Requalification — cycles terminés",
      async (curseur, taille) => {
        let q = supabase
          .from("contenu_a_requalifier")
          .select(COLONNES_ETAT)
          .order("contenu_id", { ascending: true })
          .limit(taille);
        if (curseur) q = q.gt("contenu_id", curseur.contenu_id);
        const { data, error } = await q;
        derniereErreur = (error ?? null) as ErreurPostgrest;
        return { data: (data ?? null) as TierEtat[] | null, error };
      },
      { ancre: (e) => e.contenu_id },
    );

    return {
      etats,
      repli: false,
      coherence: verifierCoherenceLecture(etats.length, attendues),
    };
  } catch (erreur) {
    // Toute autre erreur LÈVE : c'est la doctrine, une lecture douteuse ne doit
    // pas passer pour complète.
    if (!relationAbsente(derniereErreur)) throw erreur;
    console.warn(
      "[tierlist] vue contenu_a_requalifier absente (migration 0253 non appliquée, ou cache " +
        "de schéma PostgREST pas encore rechargé) : repli sur contenu_tier_etat + filtre TS. " +
        "Le run continue en mode dégradé — appliquer 0253 à la main pour en sortir.",
    );
    return await lireCyclesTerminesRepli(supabase);
  }
}

/**
 * Repli quand la vue 0253 n'est pas (encore) en base.
 *
 * POURQUOI un repli plutôt qu'un échec franc. Les deux moitiés du chantier ne
 * partent pas ensemble : le workflow d'Edge Functions ne touche pas à la base,
 * les migrations s'appliquent à la main. Il existe donc une fenêtre où le code
 * qui lit la vue tourne avant que la vue n'existe. Sans repli, cette fenêtre
 * rend un 42P01 → `requalifierContenus` lève → minuit répond 500 → l'étape
 * assignation, qui vient APRÈS dans la même fonction, n'est jamais atteinte, et
 * 131 comptes se réveillent à 0 post. On aurait remplacé une famine silencieuse
 * par une famine franche, rejouée à l'identique par le cron de 4 h.
 *
 * La lecture de repli est la lecture d'AVANT le chantier — `contenu_tier_etat`
 * filtré `passages_prevus > 0` — mais PAGINÉE : c'est justement cette lecture-là
 * qui butait sur `max-rows` (2521 lignes matchées, 1000 rendues). Dégradé veut
 * dire « sans le dégrossissage SQL », pas « avec le bug d'origine ».
 *
 * Le filtre des cycles terminés est refait en TS (`estCycleTermine`) pour que
 * les compteurs du run gardent le même sens qu'en mode nominal.
 *
 * Pas de comptage de contrôle ici : `count(*)` ne sait pas comparer deux
 * colonnes, et compter `passages_prevus > 0` donnerait 2521 en face de 202 lues
 * — une alerte de troncature permanente et fausse. On déclare donc la
 * complétude NON VÉRIFIÉE, ce qui est exactement la vérité.
 */
async function lireCyclesTerminesRepli(
  supabase: Supabase,
): Promise<LectureEtats> {
  const brut = await lireTout<TierEtat>(
    "Requalification — repli contenu_tier_etat (vue 0253 absente)",
    async (curseur, taille) => {
      let q = supabase
        .from("contenu_tier_etat")
        .select(COLONNES_ETAT)
        .gt("passages_prevus", 0)
        .order("contenu_id", { ascending: true })
        .limit(taille);
      if (curseur) q = q.gt("contenu_id", curseur.contenu_id);
      const { data, error } = await q;
      return { data: (data ?? null) as TierEtat[] | null, error };
    },
    { ancre: (e) => e.contenu_id },
  );

  const etats = brut.filter(estCycleTermine);
  return {
    etats,
    repli: true,
    coherence: verifierCoherenceLecture(
      etats.length,
      null,
      "repli sur contenu_tier_etat, vue contenu_a_requalifier absente — le nombre de cycles " +
        "terminés n'est pas comptable sans elle",
    ),
  };
}

/**
 * Lecture ciblée — bouton admin « requalifier ce contenu ».
 *
 * Elle vise `contenu_tier_etat` et surtout PAS la vue de dégrossissage, à
 * dessein. Un contenu dont le cycle n'est pas terminé ne figure pas dans
 * `contenu_a_requalifier` : lu là, il rendrait zéro ligne et l'admin lirait
 * « 0 examiné », c'est-à-dire un contenu devenu introuvable d'un clic. Sur la
 * source complète il est examiné normalement, `deciderRequalif` rend l'attente
 * « passages », et l'admin retrouve le verdict que `decisionDepuisEtat` lui
 * affiche déjà sur la page Slideshows. Un clic ne doit jamais répondre « rien »
 * quand la bonne réponse est « pas encore ».
 *
 * Une ligne, donc ni pagination ni témoin de complétude : `maybeSingle()` ne
 * peut pas être tronqué par `max-rows`.
 */
async function lireUnContenu(
  supabase: Supabase,
  contenuId: string,
): Promise<LectureEtats> {
  const { data, error } = await supabase
    .from("contenu_tier_etat")
    .select(COLONNES_ETAT)
    .eq("contenu_id", contenuId)
    .maybeSingle();
  if (error) throw error;
  return {
    etats: data ? [data as TierEtat] : [],
    // `contenu_tier_etat` est la source NOMINALE de ce chemin, pas un repli :
    // le clic admin doit voir les cycles non terminés (voir ci-dessus).
    repli: false,
    coherence: verifierCoherenceLecture(
      data ? 1 : 0,
      null,
      "lecture ciblée d'un seul contenu, sans objet",
    ),
  };
}

/**
 * Requalifie tous les contenus dont le cycle est terminé.
 *
 * Un cycle est terminé quand tous les passages prévus sont **publiés** (un
 * passage assigné mais jamais publié n'est pas consommé — il revient au pool)
 * et que le dernier publié a pris `reculJours` jour(s), le temps que les vues
 * remontent.
 *
 * Faute de mesure, le cycle repart quand même au même rang — dès que plus
 * aucune vue ne peut tomber, ou au bout de `requalifMaxJours`. Voir
 * `deciderRequalif` : un cycle terminé ne doit jamais rester bloqué.
 *
 * LECTURE : la source est la vue `contenu_a_requalifier` (migration 0253), lue
 * page par page. Elle ne garde que les cycles terminés — les deux premières
 * gardes de `deciderRequalif`, et rien d'autre : la décision et le barème
 * restent ici, en TypeScript, pour que minuit et la page Slideshows de l'admin
 * ne puissent pas trancher différemment.
 *
 * Avant ce changement, la requête lisait `contenu_tier_etat` d'un bloc : 2521
 * lignes matchées, 1000 rendues par PostgREST, en 200. ~1500 contenus n'étaient
 * jamais examinés, et `examines` affichait 1000 avec l'air d'un inventaire
 * complet. Le mécanisme s'auto-entretenait : sous MVCC une ligne requalifiée
 * est réécrite en fin de tas, donc les contenus actifs sortaient d'eux-mêmes de
 * la fenêtre lue.
 */
export async function requalifierContenus(
  supabase: Supabase,
  opts: { dryRun?: boolean; contenuId?: string | null } = {},
): Promise<RequalificationResultat> {
  const reglages = await chargerTierlistReglages(supabase);
  const dryRun = Boolean(opts.dryRun);

  // Deux sources, un seul traitement derrière. Le run complet passe par la vue
  // de dégrossissage + pagination ; le clic admin sur UN contenu reste sur la
  // source non filtrée, faute de quoi un cycle non terminé disparaîtrait au
  // lieu d'afficher son attente (voir `lireUnContenu`).
  const { etats, coherence, repli } = opts.contenuId
    ? await lireUnContenu(supabase, opts.contenuId)
    : await lireCyclesTermines(supabase);

  const out: RequalificationResultat = {
    examines: etats.length,
    requalifies: 0,
    enAttente: 0,
    sansMesure: 0,
    remixDebloques: 0,
    details: [],
    attentesMesure: [],
    coherence,
    repli,
  };

  type Mur = {
    etat: TierEtat;
    decision: Extract<DecisionRequalif, { requalifier: true }>;
  };
  const mursOk: Mur[] = [];
  const attentes: TierEtat[] = [];
  const maintenantMs = Date.now();
  for (const e of etats) {
    const decision = deciderRequalif({
      publies: e.publies,
      passagesPrevus: e.passages_prevus,
      mesures: e.mesures ?? 0,
      introuvables: e.introuvables ?? 0,
      enAttenteMesure: e.en_attente_mesure ?? 0,
      moyenne: e.moyenne_vues ?? null,
      dernierPublieMs: e.dernier_publie_at
        ? Date.parse(e.dernier_publie_at)
        : Number.NaN,
      maintenantMs,
      reculJours: reglages.reculJours,
      requalifMaxJours: reglages.requalifMaxJours,
    });
    if (!decision.requalifier) {
      out.enAttente += 1;
      // Cycle fini qui attend une mesure : le seul cas qui peut traîner, donc
      // le seul qu'on remonte nommément.
      if (decision.motif === "mesure") attentes.push(e);
      continue;
    }
    mursOk.push({ etat: e, decision });
  }
  if (mursOk.length === 0 && attentes.length === 0) return out;

  const ids = [
    ...mursOk.map((m) => m.etat.contenu_id),
    ...attentes.map((e) => e.contenu_id),
  ];
  // Découpé, et l'erreur remontée. Deux raisons, dans cet ordre.
  // 1) `ids` n'était borné que par la troncature : la fenêtre de 1000 lignes
  //    tenait indirectement la liste sous les 400 valeurs de `verifierTailleIn`.
  //    En lisant enfin tout, un run normal (143 requalifiables + les attentes
  //    « mesure ») dépasse ce seuil et l'étape tierlist entière partirait en
  //    500. Corriger la lecture sans corriger ceci aurait troqué une famine
  //    silencieuse contre un crash — le correctif se doit d'être solidaire.
  // 2) L'erreur n'était pas relue du tout ici. L'impact restait modeste (des
  //    titres vides), mais c'est le même geste qui a coûté 41 créateurs à
  //    0 post/jour le 20/08 : une lecture ratée qui passe pour un résultat.
  //
  // NON FATALE, et c'est la seule lecture de ce fichier qui le soit. La doctrine
  // « lever bruyamment au call site » protège les DÉCISIONS : une lecture
  // amputée qui passe pour complète fait requalifier de travers, baisser un
  // quota, déclarer un pool vide. Celle-ci n'alimente aucune décision — elle
  // remplit la colonne `titre` du journal et de l'écran admin. La faire tomber
  // ferait perdre 143 requalifications pour un libellé manquant, et comme
  // l'étape assignation vient APRÈS la tierlist dans minuit-vnext, un 500 ici
  // laisse en plus la flotte à 0 post. Le compromis est donc explicite : titres
  // vides, trace dans les logs, run qui continue.
  let titreParId = new Map<string, string>();
  try {
    const titres = await lireParLots<{ id: string; titre: string | null }>(
      ids,
      "Requalification — titres des contenus",
      (lot) => supabase.from("contenus").select("id, titre").in("id", lot),
    );
    titreParId = new Map(titres.map((c) => [c.id, c.titre ?? ""]));
  } catch (e) {
    console.warn(
      `[tierlist] titres des contenus illisibles (${ids.length} id) : ` +
        `${
          e instanceof Error ? e.message : String(e)
        }. Les ${mursOk.length} requalification(s) ` +
        `se font quand même, avec des titres vides dans le rapport.`,
    );
  }

  for (const e of attentes) {
    out.attentesMesure.push({
      contenuId: e.contenu_id,
      titre: titreParId.get(e.contenu_id) ?? "",
      tier: e.tier,
      publies: e.publies,
      introuvables: e.introuvables ?? 0,
      enAttenteMesure: e.en_attente_mesure ?? 0,
      dernierPublieAt: e.dernier_publie_at,
    });
  }

  // Règle de fatigue : l'historique de toute la vie des seuls contenus qu'on
  // va trancher sur mesure. Désactivée (0), on ne lit rien.
  const fatigueActive = reglages.fatiguePassages > 0 &&
    reglages.fatiguePlafond > 0;
  const historique = fatigueActive
    ? await lireHistoriquePassages(
      supabase,
      mursOk.filter((m) => m.decision.surMesure).map((m) => m.etat.contenu_id),
      { slug: SLUG_SOPHIA },
    )
    : new Map<string, HistoriquePassages>();

  for (const { etat: e, decision } of mursOk) {
    if (!estTier(e.tier)) continue;
    const moyenne = Number(e.moyenne_vues ?? 0);
    const maxVues = Number(e.max_vues ?? 0);
    // Sans mesure, on relance au même rang : le barème n'a rien à mordre, et
    // dégrader sur une absence de données punirait un relevé en panne.
    const verdict = decision.surMesure
      ? requalifier({
        tier: e.tier,
        moyenne,
        maxVues,
        nb150k: e.nb_150k ?? 0,
        mesures: e.mesures ?? 0,
        plancherB: reglages.plancherB,
        mesuresTotal: historique.get(e.contenu_id)?.mesuresTotal,
        maxVuesTotal: historique.get(e.contenu_id)?.maxVuesTotal,
        fatiguePassages: reglages.fatiguePassages,
        fatiguePlafond: reglages.fatiguePlafond,
      })
      : {
        tier: e.tier,
        regle: decision.motif === "introuvable"
          ? `aucune mesure possible (${
            e.introuvables ?? 0
          } post(s) introuvable(s)) — cycle relancé au même rang`
          : `aucune vue relevée après ${reglages.requalifMaxJours} j — cycle relancé au même rang`,
      };
    const passages = passagesPourTier(verdict.tier);
    const cycle = e.tier_cycle + 1;
    // Rester / arriver en S+ redébloque 3 remix, envoyés en A-tier — sur une
    // vraie mesure seulement : une relance à l'aveugle n'a rien prouvé.
    const remix = decision.surMesure && verdict.tier === "S+"
      ? reglages.remixParRequalif
      : 0;

    const detail: RequalifDetail = {
      contenuId: e.contenu_id,
      titre: titreParId.get(e.contenu_id) ?? "",
      avant: e.tier,
      apres: verdict.tier,
      moyenne,
      maxVues,
      passages,
      regle: verdict.regle,
      remix,
      ...(decision.surMesure ? {} : { sansMesure: decision.motif }),
    };

    // `m` / `max_vues` restent absents d'une relance sans mesure : écrire 0
    // laisserait croire à un cycle mesuré à zéro vue.
    const rapport: Record<string, unknown> = {
      avant: e.tier,
      apres: verdict.tier,
      regle: verdict.regle,
      nb_150k: e.nb_150k ?? 0,
      passages_mesures: e.publies,
      cycle,
    };
    if (decision.surMesure) {
      rapport.m = Math.round(moyenne);
      rapport.max_vues = maxVues;
    } else {
      rapport.sans_mesure = decision.motif;
    }

    if (!dryRun) {
      const { error: errU } = await supabase
        .from("contenus")
        .update({
          tier: verdict.tier,
          passages_prevus: passages,
          tier_cycle: cycle,
          tier_maj_at: new Date().toISOString(),
          tier_rapport: rapport,
        })
        .eq("id", e.contenu_id)
        // Garde-fou concurrence : personne d'autre n'a fait tourner le cycle.
        .eq("tier_cycle", e.tier_cycle);
      if (errU) throw errU;

      if (remix > 0) {
        // Un seul déblocage par cycle (contrainte unique) — rejouer minuit
        // ne multiplie pas les remix.
        const { error: errR } = await supabase.from("remix_debloques").insert({
          contenu_id: e.contenu_id,
          tier_cycle: cycle,
          nb: remix,
          tier_cible: "A",
        });
        if (errR && !`${errR.message}`.includes("duplicate")) throw errR;
      }
    }

    out.requalifies += 1;
    if (!decision.surMesure) out.sansMesure += 1;
    out.remixDebloques += remix;
    out.details.push(detail);
  }

  return out;
}

// ---------------------------------------------------------------------------
// Étalement des rappels J+7
// ---------------------------------------------------------------------------

/** Jour ISO (`YYYY-MM-DD`) suivant — arithmétique en UTC, sans fuseau. */
export function jourSuivant(jour: string): string {
  return new Date(Date.parse(`${jour}T00:00:00Z`) + 86_400_000)
    .toISOString()
    .slice(0, 10);
}

export interface CandidatRappel {
  /** Passage source — sert d'ancre stable au tri à date égale. */
  id: string;
  compteId: string;
  /** Jour de publication de la source, ISO. */
  publieLe: string;
  /** Jour visé avant arbitrage : `publieLe` + `rappel_jours`. */
  jourCible: string;
}

export interface PlacementRappel extends CandidatRappel {
  /** Jour retenu : ≥ `jourCible`, ≥ `premierJour`, et sous le quota du compte. */
  jour: string;
}

export interface EtalementRappels {
  /** Premier jour ouvrable — en pratique demain, le jour même étant figé. */
  premierJour: string;
  /** Places d'un compte pour une journée (`comptes.posts_par_jour`). */
  quota: (compteId: string) => number;
  /** Passages déjà posés ce jour-là sur ce compte, rappels compris. */
  occupation?: (compteId: string, jour: string) => number;
}

/**
 * Répartit les rappels sur les jours à venir sans jamais dépasser le quota
 * quotidien d'un compte.
 *
 * Un rappel **prend la place** d'un post classique : un créateur à 2 posts/jour
 * qui a deux rappels le même jour ne reçoit aucun contenu neuf ce jour-là — et
 * jamais un troisième post. Le surplus glisse au premier jour qui a de la place.
 *
 * Sans cet étalement, une reprise d'historique (le scan remonte 30 jours) fait
 * tomber tous les J+7 échus sur le même lendemain : c'est ce qui a donné 9 posts
 * en un jour à un compte qui en prévoit 2.
 *
 * Les plus anciens passent en premier — un rappel en retard ne double pas les
 * suivants.
 */
export function etalerRappels(
  candidats: CandidatRappel[],
  opts: EtalementRappels,
): PlacementRappel[] {
  const pris = new Map<string, number>();
  const cle = (compteId: string, jour: string) => `${compteId}@${jour}`;
  const occupe = (compteId: string, jour: string): number => {
    const k = cle(compteId, jour);
    if (!pris.has(k)) pris.set(k, opts.occupation?.(compteId, jour) ?? 0);
    return pris.get(k)!;
  };

  const ordonnes = [...candidats].sort((a, b) =>
    a.publieLe === b.publieLe
      ? a.id.localeCompare(b.id)
      : a.publieLe.localeCompare(b.publieLe)
  );

  const places: PlacementRappel[] = [];
  for (const c of ordonnes) {
    // Plancher 1 : un quota à 0 boucherait la boucle sans jamais poser le rappel.
    const quota = Math.max(1, Math.round(opts.quota(c.compteId) || 0));
    let jour = c.jourCible < opts.premierJour ? opts.premierJour : c.jourCible;
    while (occupe(c.compteId, jour) >= quota) jour = jourSuivant(jour);
    pris.set(cle(c.compteId, jour), occupe(c.compteId, jour) + 1);
    places.push({ ...c, jour });
  }
  return places;
}

// ---------------------------------------------------------------------------
// Rappel J+7 des passages qui percent (> 50k vues)
// ---------------------------------------------------------------------------

export interface RappelDetail {
  passageSourceId: string;
  compteId: string;
  contenuId: string;
  vues: number;
  jour: string;
  rang: number;
}

export interface RappelsResultat {
  candidats: number;
  programmes: number;
  details: RappelDetail[];
  erreurs: string[];
}

/**
 * Ligne de `passages` lue par les rappels.
 *
 * Typée juste assez pour l'ancre de pagination (`id`), le reste des colonnes
 * restant `unknown` comme avant : le code les lit déjà avec des `as`, et
 * inventer ici un type complet de `passages` créerait une deuxième vérité à
 * maintenir en face du schéma.
 */
interface LignePassage {
  id: string;
  [colonne: string]: unknown;
}

const COLONNES_PASSAGE_RAPPEL =
  "id, contenu_id, compte_id, langue, vues, publie_at, date_publication_prevue, slides, musique_url, musique_titre, musique_plateforme, hashtags, rappel_rang, tier_cycle";

/**
 * Colonnes lues, selon que la migration 0256 est passée. `application_id`
 * n'entre JAMAIS dans la liste statique : avant 0256, PostgREST répondrait 400
 * sur la colonne inconnue, et les rappels de toute la flotte s'arrêteraient
 * pour une colonne dont ils n'ont pas besoin.
 */
function colonnesPassageRappel(multiApp: boolean): string {
  return multiApp
    ? `${COLONNES_PASSAGE_RAPPEL}, application_id`
    : COLONNES_PASSAGE_RAPPEL;
}

/**
 * Les passages qui ont percé sur les 30 derniers jours, lus EN ENTIER.
 *
 * La fenêtre porte ~7650 passages (255 créneaux/jour x 30 j) avant filtrage :
 * la lecture était donc candidate au plafond `max-rows`, c'est-à-dire au même
 * mode de panne que la requalification — une réponse de 1000 lignes en 200,
 * sans erreur, et des percées jamais rappelées sans que rien ne le signale.
 *
 * Ancre `id` : clé primaire de `passages`, donc unique et stable, ce qu'exige
 * la pagination keyset.
 */
async function lirePercesRecents(
  supabase: Supabase,
  reglages: TierlistReglages,
  depuis: string,
  colonnes: string = COLONNES_PASSAGE_RAPPEL,
): Promise<LignePassage[]> {
  return await lireTout<LignePassage>(
    "Rappels J+7 — passages percés",
    async (curseur, taille) => {
      let q = supabase
        .from("passages")
        .select(colonnes)
        .eq("statut", "publie")
        // Un post vidéo UGCV (0662) n'a pas de contenu : rien à rappeler.
        .not("contenu_id", "is", null)
        .gte("vues", reglages.rappelVues)
        .lt("rappel_rang", reglages.rappelMax)
        // 1138 : un post dont le rappel a été rechargé ou révoqué n'est plus rappelé.
        .is("rappel_refuse_le", null)
        .gte("date_publication_prevue", depuis)
        .order("id", { ascending: true })
        .limit(taille);
      if (curseur) q = q.gt("id", curseur.id);
      const { data, error } = await q;
      return { data: (data ?? null) as LignePassage[] | null, error };
    },
    { ancre: (p) => p.id },
  );
}

/**
 * Note qu'un rappel J+7 a été refusé (1138, 18/12) : rechargé par le posteur,
 * révoqué par un admin ou par le support. `passageSourceId` est le post rejoué
 * (`rappel_source_id` du rappel).
 *
 * Sans cette note, « un seul rappel par source » se lisait sur les rappels
 * EXISTANTS : le rappel supprimé par la recharge, sa source redevenait candidate
 * et minuit la reprogrammait au premier jour libre, souvent le jour même. Du 1er
 * au 18/12, 62 rappels sont revenus au moins deux fois, dix de 4 à 9 fois sans
 * jamais être publiés, et chaque retour prenait la place d'un contenu du plan.
 *
 * Jamais bloquant : rend `false` et logue si l'écriture échoue (la recharge
 * elle-même ne doit pas en dépendre).
 */
export async function noterRappelRefuse(
  supabase: Supabase,
  passageSourceId: string,
): Promise<boolean> {
  try {
    const { error } = await supabase
      .from("passages")
      .update({ rappel_refuse_le: new Date().toISOString() })
      .eq("id", passageSourceId)
      .is("rappel_refuse_le", null);
    if (error) {
      console.error(`[rappels] refus non noté sur ${passageSourceId} — ${error.message}`);
      return false;
    }
    return true;
  } catch (e) {
    console.error(`[rappels] refus non noté sur ${passageSourceId} — ${e instanceof Error ? e.message : String(e)}`);
    return false;
  }
}

/**
 * Sources déjà rappelées — le test d'idempotence de l'étape.
 *
 * Découpé : `perces` n'était borné que par la troncature de la lecture
 * ci-dessus. En la paginant, la liste d'ids peut dépasser les 400 valeurs de
 * `verifierTailleIn`, qui lèverait alors avec un message parlant de débordement
 * d'URL — un diagnostic qui désignerait la mauvaise cause.
 *
 * `lireParLots` suffit, sans pagination par-dessus : un lot de 100 sources ne
 * peut pas rendre 1000 lignes, la table ne portant qu'un rappel par source (la
 * raison d'être de cette lecture).
 *
 * L'erreur est REMONTÉE. Une liste incomplète ici ne rate pas un rappel, elle
 * en crée un DOUBLON : chaque source manquante repasse pour jamais rappelée.
 */
async function lireSourcesDejaRappelees(
  supabase: Supabase,
  sourceIds: string[],
): Promise<Set<string>> {
  const lignes = await lireParLots<{ rappel_source_id: string | null }>(
    sourceIds,
    "Rappels J+7 — sources déjà rappelées",
    (lot) =>
      supabase.from("passages").select("rappel_source_id").in(
        "rappel_source_id",
        lot,
      ),
  );
  return new Set(
    lignes.map((r) => r.rappel_source_id as string).filter(Boolean),
  );
}

/** Quota quotidien des comptes concernés. Une ligne par id : le découpage suffit. */
async function lireQuotasComptes(
  supabase: Supabase,
  compteIds: string[],
): Promise<Map<string, number>> {
  const comptes = await lireParLots<
    { id: string; posts_par_jour: number | null }
  >(
    compteIds,
    "Rappels J+7 — quotas des comptes",
    (lot) =>
      supabase.from("comptes").select("id, posts_par_jour").in("id", lot),
  );
  return new Map(
    comptes.map((
      c,
    ) => [c.id, Math.min(3, Math.max(1, Number(c.posts_par_jour ?? 1)))]),
  );
}

/**
 * Ce qui occupe déjà les jours à venir, par compte.
 *
 * La seule lecture du fichier qui cumule les DEUX garde-fous, et c'est la
 * démonstration qu'ils sont bien distincts : `lireParLots` borne l'URL (jusqu'à
 * 131 comptes actifs dans le `in`), `lireTout` borne la RÉPONSE. Un lot de
 * 100 comptes sur plusieurs semaines de planning, à 1 à 3 passages par jour et
 * par compte, dépasse largement les 1000 lignes — la relation est many-to-one,
 * 100 valeurs ramènent des milliers de lignes.
 *
 * Sous-lire ici n'est pas neutre : chaque ligne manquante est une place qu'on
 * croit libre, donc un rappel posé en trop sur un compte déjà plein. C'est
 * exactement le dépassement de quota que `etalerRappels` existe pour éviter
 * (9 posts en un jour à un compte qui en prévoit 2).
 *
 * `id` est ajouté au `select` uniquement pour servir d'ancre keyset.
 */
async function lireOccupationFuture(
  supabase: Supabase,
  compteIds: string[],
  premierJour: string,
): Promise<Map<string, number>> {
  const occupes = new Map<string, number>();
  for (const lot of decouperEnLots(compteIds, LOT_IDS)) {
    const futurs = await lireTout<LignePassage>(
      `Rappels J+7 — planning à venir (${lot.length} compte(s))`,
      async (curseur, taille) => {
        let q = supabase
          .from("passages")
          .select(
            "id, compte_id, date_publication_prevue, posts!inner(est_test)",
          )
          .in("compte_id", lot)
          .gte("date_publication_prevue", premierJour)
          .eq("posts.est_test", false)
          .order("id", { ascending: true })
          .limit(taille);
        if (curseur) q = q.gt("id", curseur.id);
        const { data, error } = await q;
        return { data: (data ?? null) as LignePassage[] | null, error };
      },
      { ancre: (p) => p.id },
    );
    for (const f of futurs) {
      const k = `${f.compte_id}@${f.date_publication_prevue}`;
      occupes.set(k, (occupes.get(k) ?? 0) + 1);
    }
  }
  return occupes;
}

/**
 * Repère les passages publiés au-delà de `rappelVues` et reprogramme le MÊME
 * contenu sur le MÊME compte à J+7.
 *
 * Le rappel est hors tierlist — il ne consomme pas de passage prévu et ne compte
 * pas dans `m` — mais il **prend la place** d'un post classique dans la journée
 * du compte : le quota quotidien n'est jamais dépassé, et le surplus glisse aux
 * jours suivants (voir `etalerRappels`). Un rappel qui perce à son tour en
 * redéclenche un, jusqu'à `rappelMax` d'affilée.
 *
 * `creerRappel` fait le pont avec l'assignation (création passage + post) —
 * injecté pour éviter une dépendance circulaire avec `assignation_contenu.ts`.
 */
export async function programmerRappels(
  supabase: Supabase,
  creerRappel: (args: {
    passageSource: {
      id: string;
      contenu_id: string;
      compte_id: string;
      langue: string;
      slides: unknown;
      musique_url: string | null;
      musique_titre: string | null;
      musique_plateforme: string | null;
      hashtags: string | null;
      rappel_rang: number;
      tier_cycle: number;
      /**
       * Application promue par la source (0256), à recopier sur le rappel :
       * un rappel rejoue le MÊME post, placement compris. `null` quand la
       * colonne n'a pas été lue (schéma 0256 absent).
       */
      application_id: string | null;
    };
    jour: string;
  }) => Promise<void>,
  // `multiApp` : la migration 0256 est passée (sondé par l'appelant), on lit
  // donc aussi `application_id` de la source.
  opts: { dryRun?: boolean; multiApp?: boolean } = {},
): Promise<RappelsResultat> {
  const reglages = await chargerTierlistReglages(supabase);
  const out: RappelsResultat = {
    candidats: 0,
    programmes: 0,
    details: [],
    erreurs: [],
  };

  // Borné à un mois : au-delà, reprogrammer un J+7 n'a plus de sens, et ça
  // évite de rescanner tout l'historique des passages à chaque minuit.
  const depuis = new Date(Date.now() - 30 * 86_400_000).toISOString().slice(
    0,
    10,
  );
  // Le jour même est figé (posts déjà distribués) : on part de demain.
  const premierJour = new Date(Date.now() + 86_400_000).toISOString().slice(
    0,
    10,
  );

  const parId = new Map<string, LignePassage>();
  let places: PlacementRappel[] = [];

  // PHASE DE LECTURE, contenue à l'étape.
  //
  // Les quatre lectures ci-dessous lèvent désormais au lieu de rendre
  // discrètement une liste courte (URL trop longue, réponse tronquée, erreur
  // ignorée). C'est voulu : aucune ne peut être à moitié vraie sans fabriquer
  // des doublons ou dépasser un quota. Mais l'étape tierlist s'exécute AVANT
  // l'étape assignation dans minuit-vnext, sous un unique try/catch qui répond
  // 500 : laisser une de ces exceptions remonter reviendrait à priver 131
  // comptes de leurs posts du lendemain parce qu'un rappel J+7 — un bonus —
  // n'a pas pu être calculé. On arrête donc les rappels, on le dit fort
  // (`erreurs` + log), et on rend la main aux étapes suivantes.
  //
  // Fail-closed, et c'est ce qui rend l'arrêt acceptable : on sort AVANT la
  // moindre écriture. Zéro rappel programmé, jamais une moitié de plan posée
  // sur des lectures incomplètes. Le prochain minuit rejouera l'étape entière.
  try {
    const perces = await lirePercesRecents(
      supabase,
      reglages,
      depuis,
      colonnesPassageRappel(Boolean(opts.multiApp)),
    );
    if (perces.length === 0) return out;

    // Un seul rappel par passage source — idempotent si minuit rejoue.
    const dejaRappeles = await lireSourcesDejaRappelees(
      supabase,
      perces.map((p) => p.id),
    );

    const candidats = perces.filter((p) => !dejaRappeles.has(p.id));
    out.candidats = candidats.length;
    if (candidats.length === 0) return out;

    for (const p of candidats) parId.set(p.id, p);

    const aPlacer: CandidatRappel[] = [];
    for (const p of candidats) {
      // Jour de publication de la source : `publie_at` fait foi, la date prévue
      // sert de repli pour un passage publié sans horodatage.
      const publieLe = ((p.publie_at as string | null) ??
        (p.date_publication_prevue as string | null) ?? "").slice(0, 10);
      if (!publieLe) continue;
      aPlacer.push({
        id: p.id,
        compteId: p.compte_id as string,
        publieLe,
        jourCible: new Date(
          Date.parse(`${publieLe}T00:00:00Z`) +
            reglages.rappelJours * 86_400_000,
        )
          .toISOString()
          .slice(0, 10),
      });
    }

    // Quota quotidien des comptes concernés — un rappel prend la place d'un post
    // classique, il ne s'y ajoute pas.
    const compteIds = [...new Set(aPlacer.map((c) => c.compteId))];
    const quotas = await lireQuotasComptes(supabase, compteIds);
    // Ce qui occupe déjà les jours à venir (rappels d'un run précédent compris).
    const occupes = await lireOccupationFuture(
      supabase,
      compteIds,
      premierJour,
    );

    places = etalerRappels(aPlacer, {
      premierJour,
      quota: (id) => quotas.get(id) ?? 1,
      occupation: (id, jour) => occupes.get(`${id}@${jour}`) ?? 0,
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    out.erreurs.push(
      `lecture des rappels impossible, aucun rappel programmé : ${message}`,
    );
    console.error(`[tierlist] rappels J+7 — ${message}`);
    return out;
  }

  for (const place of places) {
    const p = parId.get(place.id)!;
    const jour = place.jour;
    if (opts.dryRun) {
      out.programmes += 1;
      out.details.push({
        passageSourceId: p.id as string,
        compteId: p.compte_id as string,
        contenuId: p.contenu_id as string,
        vues: Number(p.vues ?? 0),
        jour,
        rang: Number(p.rappel_rang ?? 0) + 1,
      });
      continue;
    }

    try {
      await creerRappel({
        passageSource: {
          id: p.id as string,
          contenu_id: p.contenu_id as string,
          compte_id: p.compte_id as string,
          langue: (p.langue as string) ?? "fr",
          slides: p.slides,
          musique_url: (p.musique_url as string | null) ?? null,
          musique_titre: (p.musique_titre as string | null) ?? null,
          musique_plateforme: (p.musique_plateforme as string | null) ?? null,
          hashtags: (p.hashtags as string | null) ?? null,
          rappel_rang: Number(p.rappel_rang ?? 0),
          tier_cycle: Number(p.tier_cycle ?? 0),
          application_id: (p.application_id as string | null | undefined) ??
            null,
        },
        jour,
      });
      out.programmes += 1;
      out.details.push({
        passageSourceId: p.id as string,
        compteId: p.compte_id as string,
        contenuId: p.contenu_id as string,
        vues: Number(p.vues ?? 0),
        jour,
        rang: Number(p.rappel_rang ?? 0) + 1,
      });
    } catch (e) {
      out.erreurs.push(
        `passage ${String(p.id).slice(0, 8)} : ${
          e instanceof Error ? e.message : String(e)
        }`,
      );
    }
  }

  return out;
}
