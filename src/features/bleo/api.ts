// BLEO — section de l'OS (/admin/bleo), en lecture seule.
// Tables et vues des migrations 0600 à 0607 : la nuit (`bleo_nuits`), les
// plans (`bleo_runs`, `bleo_plan_ui`), les familles d'accroche
// (`bleo_familles_ui`, `bleo_contenus_ui`), la boîte et la jauge des podz
// (`bleo_boite`, `bleo_jauge`) et `reglages.bleo`. Rien ici n'écrit.

import { supabase } from "@/lib/supabase/client";

export const TAILLE_PAGE = 50;

export type VerdictFamille = "gagnante" | "en_attente" | "non_gagnante";
export type VerdictContenu = "gagnant" | "en_attente" | "non_gagnant";
export type EtatBleo = "a_juger" | "en_test" | "juge";

export interface ResumeNuit {
  jour?: string;
  duree_s?: number;
  etats?: Partial<Record<EtatBleo, number>>;
  juges?: number;
  valeurs?: number;
  rattaches?: number;
  r_calcules?: number;
  familles_changees?: number;
  verdicts_familles?: Partial<Record<VerdictFamille, number>>;
  contenus_verdict_change?: number;
  familles_closes?: number;
  releve_fini?: boolean;
}

export interface NuitBleo {
  jour: string;
  demarre_le: string;
  fini_le: string | null;
  resume: ResumeNuit | null;
  erreur: string | null;
}

/** Ce que minuit et la journée ont fait du plan (0646, D50). */
export interface ExecutionPlan {
  creneaux_plan?: number;
  comptes_plan?: number;
  servis_au_plan?: number;
  remplaces_bleo?: number;
  bleo_hors_plan?: number;
  tierlist?: number;
  hors_bleo?: number;
  non_servis?: number;
  non_servis_comptes_bloques?: number;
  comptes_bloques?: number;
  comptes_sans_post?: string[];
  posts?: number;
  publies?: number;
}

export interface RapportPlan {
  jour?: string;
  portes?: Record<string, boolean | number>;
  execution?: ExecutionPlan;
  mix_reel?: Record<string, number>;
  infractions?: Record<string, number>;
  valeur_plan?: number;
  valeur_reel?: number;
  passages_plan?: number;
  passages_reel?: number;
  comptes_compares?: number;
  reel_sans_valeur?: number;
  couples_identiques?: number;
  calcule_le?: string;
}

export interface ResumePlan {
  mode?: string;
  comptes?: number;
  creneaux?: number;
  creneaux_vides?: number;
  comptes_complets?: number;
  duree_s?: number;
  par_file?: Record<string, number>;
  par_categorie?: Record<string, number>;
  par_appli?: Record<string, number>;
  relaches?: Record<string, number>;
  tests_places?: number;
  tests_a_placer?: number;
  testables_recents?: number;
  testables_recents_complets?: number;
  labels_file_juger?: Record<string, { utilise: number; capacite: number }>;
  rapport?: RapportPlan;
}

export interface RunBleo {
  id: string;
  jour_vise: string;
  mode: string;
  demarre_le: string;
  fini_le: string | null;
  resume: ResumePlan | null;
  erreur: string | null;
}

export interface LignePlan {
  id: string;
  run_id: string;
  jour_vise: string;
  compte_id: string;
  handle_tiktok: string | null;
  creneau: number;
  contenu_id: string | null;
  titre: string | null;
  famille_id: string | null;
  accroche: string | null;
  langue: string;
  application: string | null;
  label_id: string | null;
  label: string | null;
  file_bleo: string | null;
  categorie: string | null;
  valeur_tirage: number | null;
  relache: string | null;
  etat_bleo: EtatBleo | null;
  verdict: VerdictContenu | null;
  reel_titres: string | null;
  identique_au_reel: boolean;
  /** 0648 : 0 = racine, 1 = G1, 2 = G2. */
  generation: number | null;
  /** 0648 : declinaison, full_test, remake, historique… */
  type_bleo: string | null;
}

export interface FamilleBleo {
  id: string;
  label_id: string | null;
  label: string | null;
  label_nom: string | null;
  voie: number | null;
  accroche: string | null;
  racine_contenu_id: string | null;
  racine_titre: string | null;
  verdict: VerdictFamille;
  verdict_le: string | null;
  close: boolean;
  close_le: string | null;
  created_at: string;
  n_contenus: number;
  gen_max: number;
  n_passages: number;
  vues_max: number | null;
  vues_total: number | null;
  r_median: number | null;
  dernier_passage: string | null;
  /** r moyen des passages publiés, chaque r plafonné à 20 (la mesure qui ferme une famille, D36). */
  r_moyen: number | null;
  /**
   * Le thème (0642) : la famille en tête des familles quasi identiques du label
   * (elle-même pour une tête). Fatigue, garde-fous, budget et boîte se lisent au thème.
   */
  theme_id: string;
  theme_accroche: string | null;
  /** Nombre de familles du thème (1 : la famille est seule). */
  theme_familles: number;
}

export interface ContenuBleo {
  id: string;
  titre: string | null;
  famille_id: string;
  generation: number | null;
  parent_bleo_id: string | null;
  type_bleo: string | null;
  classe_defaut: string | null;
  etat_bleo: EtatBleo | null;
  verdict: VerdictContenu | null;
  statut: string;
  created_at: string;
  juge_le: string | null;
  pod: string | null;
  source_url: string | null;
  langue_source: string | null;
  n_passages: number;
  vues_max: number | null;
  vues_moyenne: number | null;
  r_median: number | null;
  dernier_passage: string | null;
  valeur_max: number | null;
  n_langues: number;
  r_moyen: number | null;
  /** Texte de la slide 1 (l'accroche telle qu'écrite), langue source d'abord (0613). */
  texte_slide1: string | null;
  /** Première ligne de la slide 2 : ce qui distingue deux contenus de la même accroche. */
  texte_slide2: string | null;
  image_slide1: string | null;
}

export interface PassageFamille {
  id: string;
  contenu_id: string;
  compte_id: string;
  langue: string;
  date_publication_prevue: string;
  statut: string;
  vues: number | null;
  r: number | null;
  publie_at: string | null;
  publie_url: string | null;
  file_bleo: string | null;
  est_rappel: boolean | null;
  comptes: { handle_tiktok: string | null } | null;
}

export interface LigneJauge {
  label_id: string;
  pod: string;
  familles_en_boite: number;
  par_jour: number;
  semaines: number | null;
  part_full_test: number | null;
}

export interface LigneBoite {
  label_id: string;
  famille_id: string;
  accroche: string | null;
  sorte: "g1" | "g2";
  parent_contenu_id: string;
  faites: number;
  verdict_le: string | null;
  au_budget: boolean;
  rang: number;
  accroche_attendue: "identique" | "reformulee";
}

export interface LabelBleo {
  id: string;
  slug: string;
  nom: string;
  voie: number | null;
}

export type ReglagesBleo = Record<string, unknown>;

export async function lireReglagesBleo(): Promise<ReglagesBleo | null> {
  const { data, error } = await supabase.from("reglages").select("valeur").eq("cle", "bleo").maybeSingle();
  if (error) throw error;
  return (data?.valeur as ReglagesBleo | undefined) ?? null;
}

export async function listerNuits(limite = 7): Promise<NuitBleo[]> {
  const { data, error } = await supabase
    .from("bleo_nuits")
    .select("jour, demarre_le, fini_le, resume, erreur")
    .order("jour", { ascending: false })
    .limit(limite);
  if (error) throw error;
  return (data ?? []) as NuitBleo[];
}

export async function listerRuns(limite = 10): Promise<RunBleo[]> {
  const { data, error } = await supabase
    .from("bleo_runs")
    .select("id, jour_vise, mode, demarre_le, fini_le, resume, erreur")
    .order("demarre_le", { ascending: false })
    .limit(limite);
  if (error) throw error;
  return (data ?? []) as RunBleo[];
}

/** Le plan officiel : le dernier tirage fini sans erreur (les essais manuels portent une erreur). */
export function runOfficiel(runs: RunBleo[]): RunBleo | null {
  return runs.find((r) => r.fini_le && !r.erreur) ?? null;
}

/** Origine d'un contenu du plan (0648) : déclinaison, full test, ou tout le reste. */
export const ORIGINES_PLAN = ["declinaison", "full_test", "autre"] as const;

export interface FiltresPlan {
  categorie?: string;
  origine?: string;
  label?: string;
  compte?: string;
  page?: number;
}

export async function listerPlan(runId: string, filtres: FiltresPlan = {}): Promise<{ lignes: LignePlan[]; total: number }> {
  const page = filtres.page ?? 0;
  let q = supabase.from("bleo_plan_ui").select("*", { count: "exact" }).eq("run_id", runId);
  if (filtres.categorie) q = q.eq("categorie", filtres.categorie);
  if (filtres.origine === "declinaison" || filtres.origine === "full_test") q = q.eq("type_bleo", filtres.origine);
  else if (filtres.origine === "autre") q = q.or("type_bleo.is.null,type_bleo.not.in.(declinaison,full_test)");
  if (filtres.label) q = q.eq("label", filtres.label);
  if (filtres.compte) q = q.ilike("handle_tiktok", `%${filtres.compte}%`);
  const { data, error, count } = await q
    .order("handle_tiktok", { ascending: true })
    .order("creneau", { ascending: true })
    .range(page * TAILLE_PAGE * 2, (page + 1) * TAILLE_PAGE * 2 - 1);
  if (error) throw error;
  return { lignes: (data ?? []) as LignePlan[], total: count ?? 0 };
}

export type FiltreVerdict = "toutes" | VerdictFamille | "closes";
export type TriFamilles = "vues" | "verdict" | "passages" | "recentes";

export interface FiltresFamilles {
  labelId?: string;
  verdict?: FiltreVerdict;
  recherche?: string;
  tri?: TriFamilles;
  page?: number;
}

const COLONNE_TRI: Record<TriFamilles, string> = {
  vues: "vues_max",
  verdict: "verdict_le",
  passages: "n_passages",
  recentes: "created_at",
};

export async function listerFamilles(f: FiltresFamilles = {}): Promise<{ familles: FamilleBleo[]; total: number }> {
  const page = f.page ?? 0;
  let q = supabase.from("bleo_familles_ui").select("*", { count: "exact" });
  if (f.labelId) q = q.eq("label_id", f.labelId);
  if (f.verdict === "closes") q = q.eq("close", true);
  else if (f.verdict && f.verdict !== "toutes") q = q.eq("verdict", f.verdict);
  const recherche = f.recherche?.trim();
  if (recherche) q = q.ilike("accroche", `%${recherche}%`);
  const { data, error, count } = await q
    .order(COLONNE_TRI[f.tri ?? "vues"], { ascending: false, nullsFirst: false })
    .order("id", { ascending: true })
    .range(page * TAILLE_PAGE, (page + 1) * TAILLE_PAGE - 1);
  if (error) throw error;
  return { familles: (data ?? []) as FamilleBleo[], total: count ?? 0 };
}

export async function lireFamille(id: string): Promise<FamilleBleo | null> {
  const { data, error } = await supabase.from("bleo_familles_ui").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return (data as FamilleBleo | null) ?? null;
}

export async function listerContenusFamille(familleId: string): Promise<ContenuBleo[]> {
  const { data, error } = await supabase
    .from("bleo_contenus_ui")
    .select("*")
    .eq("famille_id", familleId)
    .order("generation", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data ?? []) as ContenuBleo[];
}

/**
 * Ce que la page Slideshows montre de BLEO pour un contenu : une ligne de
 * `bleo_contenus_ui` sans les textes ni l'image (la page a déjà les siens).
 */
export type InfosBleoContenu = Pick<
  ContenuBleo,
  | "id"
  | "famille_id"
  | "generation"
  | "type_bleo"
  | "etat_bleo"
  | "verdict"
  | "n_passages"
  | "vues_max"
  | "vues_moyenne"
  | "r_median"
  | "r_moyen"
  | "valeur_max"
  | "n_langues"
  | "dernier_passage"
>;

const COLONNES_INFOS_BLEO =
  "id, famille_id, generation, type_bleo, etat_bleo, verdict, n_passages, vues_max, vues_moyenne, r_median, r_moyen, valeur_max, n_langues, dernier_passage";

/** Ids par requête `.in()`, comme ailleurs dans l'OS : l'URL PostgREST reste courte. */
const LOT_IDS = 80;

const nombreOuNull = (v: unknown): number | null => (v == null ? null : Number(v));

/**
 * Les infos BLEO de ces contenus, lues par lots de 80 ids (en parallèle).
 * Un contenu rattaché à aucune famille n'a pas de ligne : il n'est pas dans
 * la vue. Les colonnes `numeric` sont ramenées en nombres pour les tris.
 */
export async function listerInfosBleoContenus(contenuIds: readonly string[]): Promise<InfosBleoContenu[]> {
  const ids = [...new Set(contenuIds)];
  if (ids.length === 0) return [];
  const lots: string[][] = [];
  for (let i = 0; i < ids.length; i += LOT_IDS) lots.push(ids.slice(i, i + LOT_IDS));
  const pages = await Promise.all(
    lots.map(async (lot) => {
      const { data, error } = await supabase.from("bleo_contenus_ui").select(COLONNES_INFOS_BLEO).in("id", lot);
      if (error) throw error;
      return (data ?? []) as InfosBleoContenu[];
    }),
  );
  return pages.flat().map((c) => ({
    ...c,
    n_passages: Number(c.n_passages ?? 0),
    n_langues: Number(c.n_langues ?? 0),
    vues_max: nombreOuNull(c.vues_max),
    vues_moyenne: nombreOuNull(c.vues_moyenne),
    r_median: nombreOuNull(c.r_median),
    r_moyen: nombreOuNull(c.r_moyen),
    valeur_max: nombreOuNull(c.valeur_max),
  }));
}

export async function listerPassagesFamille(contenuIds: string[], limite = 100): Promise<PassageFamille[]> {
  if (contenuIds.length === 0) return [];
  const { data, error } = await supabase
    .from("passages")
    .select(
      "id, contenu_id, compte_id, langue, date_publication_prevue, statut, vues, r, publie_at, publie_url, file_bleo, est_rappel, comptes(handle_tiktok)",
    )
    .in("contenu_id", contenuIds)
    .order("date_publication_prevue", { ascending: false })
    .limit(limite);
  if (error) throw error;
  return (data ?? []) as unknown as PassageFamille[];
}

/** A5 : la valeur d'un contenu dans une langue, avec ce qui la compose (forme × fatigues × âge). */
export interface ValeurLangue {
  contenu_id: string;
  langue: string;
  forme: number;
  n_post: number;
  n_accroche: number;
  facteur_age: number;
  valeur: number;
  calcule_le: string;
}

/** Les valeurs de la dernière nuit pour ces contenus, langue par langue (les couples à 0 ne sont plus candidats). */
export async function listerValeursFamille(contenuIds: string[]): Promise<ValeurLangue[]> {
  if (contenuIds.length === 0) return [];
  const { data, error } = await supabase
    .from("bleo_valeurs")
    .select("contenu_id, langue, forme, n_post, n_accroche, facteur_age, valeur, calcule_le")
    .in("contenu_id", contenuIds)
    .gt("valeur", 0);
  if (error) throw error;
  return ((data ?? []) as ValeurLangue[]).map((v) => ({
    ...v,
    forme: Number(v.forme),
    facteur_age: Number(v.facteur_age),
    valeur: Number(v.valeur),
  }));
}

export async function listerJauge(): Promise<LigneJauge[]> {
  const { data, error } = await supabase.from("bleo_jauge").select("*").order("semaines", { ascending: true, nullsFirst: false });
  if (error) throw error;
  return (data ?? []) as LigneJauge[];
}

export async function listerBoite(labelId: string, limite = 200): Promise<LigneBoite[]> {
  const { data, error } = await supabase
    .from("bleo_boite")
    .select("*")
    .eq("label_id", labelId)
    .order("rang", { ascending: true })
    .limit(limite);
  if (error) throw error;
  return (data ?? []) as LigneBoite[];
}

/** Une slide du post parent, telle que postée (D37). */
export interface SlidePostBoite {
  position: number;
  texte: string | null;
  appli: boolean;
  image: string | null;
  inspiration: string | null;
}

export interface PassageBoite {
  langue: string;
  vues: number | null;
  r: number | null;
  url: string | null;
}

/** Une ligne de la boîte avec le post parent complet (`bleo_boite_posts`, 0609). */
export interface LigneBoitePost {
  rang: number;
  sorte: "g1" | "g2";
  accroche_attendue: "identique" | "reformulee";
  accroche: string | null;
  famille_id: string;
  parent_contenu_id: string;
  faites: number;
  au_budget: boolean;
  verdict_le: string | null;
  parent: { titre: string | null; langue_source: string | null; generation: number | null; source_url: string | null } | null;
  post: (PassageBoite & { slides: SlidePostBoite[] }) | null;
  passages: PassageBoite[];
}

/** Une ligne du suivi avant/après (vue `bleo_suivi_jours`, 0617). */
export interface JourSuivi {
  jour: string;
  assignes: number;
  publies: number;
  mesures: number;
  r_median: number | null;
  part_10k: number | null;
  vues_par_post: number | null;
  plan_bleo: number;
  tierlist: number;
}

export async function listerSuivi(jours = 21): Promise<JourSuivi[]> {
  const { data, error } = await supabase
    .from("bleo_suivi_jours")
    .select("*")
    .order("jour", { ascending: false })
    .limit(jours);
  if (error) throw error;
  return (data ?? []) as JourSuivi[];
}

/** L'alerte du suivi (0617) : r médian des derniers jours mesurés contre les 14 d'avant. */
export interface AlerteSuivi {
  alerte: boolean;
  jour_fin: string | null;
  jours_recents?: number;
  jours_reference?: number;
  r_recent?: number | null;
  r_reference?: number | null;
  baisse?: number | null;
  seuil?: number;
}

export async function lireAlerteSuivi(): Promise<AlerteSuivi> {
  const { data, error } = await supabase.rpc("bleo_suivi_alerte");
  if (error) throw error;
  return data as AlerteSuivi;
}

export type ModeBleo = "off" | "ombre" | "actif";

export interface ChangementModeBleo {
  mode: ModeBleo;
  avant: string | null;
  le: string;
  dernier_plan: { run_id: string; jour_vise: string; lignes: number } | null;
}

/** L'interrupteur (0614) : change `reglages.bleo.mode`, admin seulement. */
export async function changerModeBleo(mode: ModeBleo): Promise<ChangementModeBleo> {
  const { data, error } = await supabase.rpc("bleo_changer_mode", { p_mode: mode });
  if (error) throw error;
  return data as ChangementModeBleo;
}

export async function listerBoitePosts(labelId: string, limite = 50): Promise<LigneBoitePost[]> {
  const { data, error } = await supabase.rpc("bleo_boite_posts", { p_label_id: labelId, p_limite: limite });
  if (error) throw error;
  return (data ?? []) as LigneBoitePost[];
}

export async function listerLabelsBleo(): Promise<LabelBleo[]> {
  const { data, error } = await supabase.from("labels").select("id, slug, nom, voie").order("nom", { ascending: true });
  if (error) throw error;
  return (data ?? []) as LabelBleo[];
}

// ---------------------------------------------------------------------------------------
// Tableau de bord BLEO V2 (/admin/bleo/tableau) : `bleo_tableau()` (0977), un JSON, en lecture.

/** La file à juger d'un label (un contenu compte pour le plus petit de ses labels, comme au tirage). */
export interface FileAJuger {
  /** Pas encore leurs passages de test (passages_test). */
  en_attente: number;
  /** En attente et plaçables par le tirage (famille, accroche, âge). */
  testables: number;
  imports_frais: number;
  imports_plus_vieux: number;
  full_tests: number;
  autres_podz: number;
  /** Imports plus vieux que l'âge limite : le tirage ne les teste plus. */
  imports_trop_vieux: number;
  podz_non_testables: number;
  /** Leurs passages de test sont posés : on attend la mesure. */
  en_mesure: number;
  en_mesure_10k: number;
  /** Force des imports testables : les vues de leur source. */
  source_1m: number;
  source_100k: number;
  source_10k: number;
  source_moins_10k: number;
  source_inconnue: number;
}

export interface SemaineLabelBleo {
  semaine: string;
  passages: number;
  dix_k: number;
  tests: number;
  tests_10k: number;
  recolte: number;
  recolte_10k: number;
}

export interface LabelTableauBleo {
  label_id: string;
  label: string;
  slug: string;
  cent_podz: boolean;
  creneaux: number;
  tests_plan: number;
  file_juger: { capacite?: number; utilise?: number } | null;
  age_max_import_jours: number | null;
  a_juger: Partial<FileAJuger>;
  recolte_a_prendre: number;
  recolte_a_prendre_10k: number;
  semaines: SemaineLabelBleo[];
}

export interface LangueTableauBleo {
  label_id: string;
  label: string;
  langue: string;
  creneaux: number;
  tests: number;
  recolte_jour: number;
  gagnants: number;
  a_prendre: number;
  a_prendre_10k: number;
  /** Récolte à prendre en jours de créneaux du label dans la langue. */
  jours: number | null;
  sans_test: boolean;
  /** La décision du plan (resume.langues_test, 0976) ; absente pour une langue sans test. */
  test: { ok?: boolean; max?: number; jours?: number; tests?: number } | null;
}

export interface JourPodzBleo {
  jour: string;
  ft: number;
  decl: number;
  autres: number;
  quota: number | null;
}

export interface PodzTableauBleo {
  pod: string;
  label_id: string;
  label: string;
  mixte: boolean;
  quota: number | null;
  raison: string | null;
  plafond: number | null;
  budget: number | null;
  imports_passages: number | null;
  ft_attente: number | null;
  ft_passages: number | null;
  ft_10k: number | null;
  familles_en_boite: number | null;
  places_boite: number;
  par_jour_mesure: number | null;
  part_full_test: number | null;
  par_jour_reference: number | null;
  jours: JourPodzBleo[] | null;
}

export interface TableauBleo {
  genere_le: string;
  jour: string;
  seuil_10k: number;
  passages_test: number;
  import_frais_jours: number;
  age_max_import_jours: number | null;
  stock_max_jours: number | null;
  langues_sans_test: string[];
  v2: { archives: number; familles_recalculees: number; contenus_recalcules: number };
  plan: {
    run_id: string;
    jour_vise: string;
    fini_le: string | null;
    tests_places: number | null;
    par_categorie: Record<string, number> | null;
    par_file: Record<string, number> | null;
    creneaux: number | null;
  } | null;
  labels: LabelTableauBleo[];
  langues: LangueTableauBleo[];
  podz: PodzTableauBleo[];
}

export async function lireTableauBleo(jours = 21): Promise<TableauBleo> {
  const { data, error } = await supabase.rpc("bleo_tableau", { p_jours: jours });
  if (error) throw error;
  return data as TableauBleo;
}

// ---------------------------------------------------------------------------------------
// Tenue des labels (0983) : `bleo_tenue()` en lecture, et les trois boutons de l'admin.
// Rien ne part seul : chaque écriture est un clic de l'admin, avec confirmation.

export type EtatTenue = "vert" | "orange" | "rouge";

export interface ResultatPlanB {
  avec_posts: number;
  avec_10k: number;
  temoins_posts: number;
  temoins_10k: number;
}

export type StatutPlanB = "en_cours" | "garde" | "etendu" | "retire" | "deplace";
export type DecisionPlanB = "garder" | "etendre" | "retirer" | "deplacer";

export interface PlanBTenue {
  id: string;
  secours_label_id: string;
  secours: string;
  statut: StatutPlanB;
  debut: string;
  fin_prevue: string;
  lance_le: string;
  clos_le: string | null;
  n_avec: number;
  n_temoins: number;
  /** Posts publiés depuis le début du plan, mûrs (plus de 3 jours), hors rappels. */
  resultat: ResultatPlanB | null;
}

export interface LabelTenue {
  label_id: string;
  label: string;
  slug: string;
  genre: string | null;
  applications: string[];
  etat: EtatTenue;
  /** Jours de suite dans cet état, celui du dernier calcul compris. */
  jours_etat: number;
  historique: Array<{ jour: string; etat: EtatTenue }> | null;
  creneaux: number;
  tests: number;
  g10k: number;
  gsans: number;
  perdants: number;
  /** Part des créneaux hors anglais que le stock de 10 k neufs pourrait remplir à J+3, J+7, J+14, J+21. */
  r3: number | null;
  r7: number | null;
  r14: number | null;
  r21: number | null;
  nouveaux_10k_sem: number | null;
  /** Jours de tests en stock (null : pas de place pour tester). */
  t_jours: number | null;
  /** Imports valides par semaine ÷ besoin. */
  f: number | null;
  imports_testables: number;
  podz_testables: number;
  /** Imports plus vieux que la limite d'âge et de moins de `vieux_imports_jours` jours. */
  imports_vieux: number;
  imp7: number;
  imp14: number;
  dernier_import: string | null;
  capacite_test: number | null;
  besoin_sem: number | null;
  age_max_import: number | null;
  vieux_imports_ouverts: boolean;
  /** Candidats des éclaireurs en attente de décision. */
  candidats: number;
  secours_propose: { label_id: string; label: string } | null;
  plan_b: PlanBTenue | null;
}

export interface AutreLabelTenue {
  label_id: string;
  label: string;
  slug: string;
  genre: string | null;
  applications: string[];
  etat: EtatTenue | null;
  r14: number | null;
  creneaux: number | null;
}

export interface TenueBleo {
  /** Le jour de plan du dernier calcul (null : jamais calculé). */
  jour: string | null;
  calcule_le: string | null;
  seuils: Partial<Record<"r14_vert" | "f_vert" | "t_vert" | "r7_rouge" | "t_rouge", number>>;
  jours_rouges_plan_b: number;
  duree_plan_b_jours: number;
  vieux_imports_jours: number;
  labels: LabelTenue[];
  autres_labels: AutreLabelTenue[];
}

export async function lireTenueBleo(historique = 14): Promise<TenueBleo> {
  const { data, error } = await supabase.rpc("bleo_tenue", { p_historique: historique });
  if (error) throw error;
  return data as TenueBleo;
}

/** Bouton « ouvrir les vieux imports » (ou les refermer) : limite d'âge du label à 60 jours, pris au tirage suivant. */
export async function changerVieuxImports(labelId: string, ouvrir: boolean): Promise<{ label: string; age_max: number | null; change: boolean }> {
  const { data, error } = await supabase.rpc("bleo_tenue_vieux_imports", { p_label: labelId, p_ouvrir: ouvrir });
  if (error) throw error;
  return data as { label: string; age_max: number | null; change: boolean };
}

export interface LancementPlanB {
  plan: string;
  label: string;
  secours: string;
  avec: number;
  temoins: number;
  debut: string;
  fin_prevue: string;
}

/** Bouton « plan B » : le secours choisi est ajouté à la moitié des comptes du label, l'autre moitié en témoin. */
export async function lancerPlanB(labelId: string, secoursId: string, note?: string): Promise<LancementPlanB> {
  const { data, error } = await supabase.rpc("bleo_plan_b_lancer", { p_label: labelId, p_secours: secoursId, p_note: note ?? null });
  if (error) throw error;
  return data as LancementPlanB;
}

export async function clorePlanB(planId: string, decision: DecisionPlanB, note?: string): Promise<{ comptes: number }> {
  const { data, error } = await supabase.rpc("bleo_plan_b_clore", { p_plan: planId, p_decision: decision, p_note: note ?? null });
  if (error) throw error;
  return data as { comptes: number };
}

// ---------------------------------------------------------------------------------------
// Où il manque des imports neufs (0997) : `bleo_imports_manquants()`, en lecture seule.

/** Les motifs de refus d'un post à l'import (contenus.import_erreur). */
export type MotifRefus = "note" | "sticker" | "slides" | "pertinence" | "nettoyage" | "autre";

export interface LabelImportsManquants {
  label_id: string;
  label: string;
  slug: string;
  /** Les places du plan, par catégorie. */
  creneaux: number;
  tests: number;
  recolte: number;
  gagnant_servi: number;
  non_gagnant: number;
  /** Places de test par jour de la file à juger (hors anglais), et celles que le plan utilise. */
  capacite: number;
  utilise: number;
  /** Tests posés au-delà de la part, à la place d'un non-gagnant (0992). */
  tests_au_dela: number;
  /** Limite d'âge d'un import à tester, en jours. */
  age_max: number;
  /** Tests par jour pris pour compter les jours : max(tests du plan, capacité). */
  rythme: number;
  /** Imports à tester (dans leur limite d'âge), dont frais (moins de `import_frais_jours`). */
  imports: number;
  imports_frais: number;
  /** Contenus de podz à tester. */
  podz: number;
  /** Tests qui restent à faire (2 par contenu, moins ceux déjà faits ou posés). */
  tests_restants: number;
  /** Ceux qui seront faits avant que leur import passe la limite d'âge. */
  tests_servis: number;
  /** Jours de tests à partir de demain, au rythme du plan, sans les imports à venir. */
  jours: number;
  sources_actives: number;
  /** Comptes proposés par les éclaireurs, en attente dans la Bible. */
  candidats: number;
  recus_14j: number;
  acceptes_14j: number;
  refuses_14j: number;
  refus: Record<MotifRefus, number>;
  /** Dernier import accepté (60 jours au plus), jour de Paris. */
  dernier_import: string | null;
}

export interface ImportsManquants {
  /** Le jour du dernier plan actif (null : aucun plan). */
  jour: string | null;
  run_id?: string;
  tirage_le?: string;
  calcule_le?: string;
  import_frais_jours?: number;
  passages_test?: number;
  labels: LabelImportsManquants[];
}

export async function lireImportsManquants(): Promise<ImportsManquants> {
  const { data, error } = await supabase.rpc("bleo_imports_manquants");
  if (error) throw error;
  return data as ImportsManquants;
}
