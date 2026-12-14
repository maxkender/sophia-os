/**
 * 24/11 (Adrien) : les sujets de recherche des agents éclaireurs (0853). Depuis l'onglet « Propositions » de la
 * Bible, l'admin donne un sujet (« l'art : tableaux, sculptures, dans toutes les langues ») ; un des trois agents le
 * prend à son réveil, cherche dans le budget du sujet, dépose ses cartes et rend son compte rendu. Sans sujet en
 * attente, chaque agent cherche librement dans son couloir.
 *
 * 30/11 (Adrien : « plus régulier, même un clic peut lancer direct ») : les trois agents passent chaque heure de 8 h
 * à 21 h (heure de Paris), à 20 minutes d'écart ; un sujet part donc en 20 minutes au plus dans la journée. Un clic
 * lance une recherche libre de plus : c'est un sujet sans thème, que le prochain agent prend comme les autres.
 */
import { supabase } from "@/lib/supabase/client";

export type StatutSujet = "en_attente" | "pris" | "fait" | "annule";

export interface SujetRecherche {
  id: string;
  sujet: string;
  consigne: string | null;
  /** Vide : toutes les langues, au choix de l'agent. */
  langues: string[];
  /** 10/12 (Max) : le label choisi pour la recherche ; l'éclaireur cherche des comptes qui collent à son app. */
  labelId?: string | null;
  labelNom: string | null;
  budgetUsd: number;
  cartesMax: number;
  /** Premier jour où un agent peut le prendre (AAAA-MM-JJ, heure de Paris). */
  jour: string;
  statut: StatutSujet;
  agent: string | null;
  prisLe: string | null;
  faitLe: string | null;
  compteRendu: string | null;
  creeLe: string;
  /** Ce que le sujet a coûté jusqu'ici (journal des recherches). */
  depenseUsd: number;
  /** Les cartes déposées pour lui (écartés non comptés). */
  cartes: number;
}

export interface BudgetEclaireurs {
  plafondUsd: number;
  depenseUsd: number;
  resteUsd: number;
  sujetsEnAttente: number;
}

export interface NouveauSujet {
  sujet: string;
  consigne: string;
  /** « de, it, tr » : codes séparés par des virgules ou des espaces. */
  langues: string;
  budgetUsd: number | null;
  cartesMax: number | null;
  /** 10/12 (Max) : un label précis (vide : tous). */
  labelId?: string | null;
}

export interface LabelChoix { id: string; nom: string }

/** Les labels qu'on peut donner à un sujet, par ordre alphabétique. */
export async function lireLabelsSujet(): Promise<LabelChoix[]> {
  const { data, error } = await supabase.from("labels").select("id, nom").order("nom");
  if (error) throw new Error(error.message);
  return ((data ?? []) as { id: string; nom: string }[]).map((l) => ({ id: String(l.id), nom: String(l.nom) }));
}

const nombre = (v: unknown): number => (typeof v === "number" ? v : Number(v ?? 0) || 0);

export async function lireSujets(): Promise<SujetRecherche[]> {
  const { data, error } = await supabase
    .from("sources_sujets")
    .select("id, sujet, consigne, langues, label_id, budget_usd, cartes_max, jour, statut, agent, pris_le, fait_le, compte_rendu, created_at, labels(nom), sources_recherches(cout_usd), sources_candidats(statut)")
    .order("created_at", { ascending: false })
    .limit(60);
  if (error) throw new Error(error.message);
  type Ligne = Record<string, unknown> & { labels: { nom: string } | null; sources_recherches: { cout_usd: unknown }[] | null; sources_candidats: { statut: string }[] | null };
  return ((data ?? []) as unknown as Ligne[]).map((l) => ({
    id: String(l.id),
    sujet: String(l.sujet),
    consigne: (l.consigne as string | null) ?? null,
    langues: (l.langues as string[] | null) ?? [],
    labelId: (l.label_id as string | null) ?? null,
    labelNom: l.labels?.nom ?? null,
    budgetUsd: nombre(l.budget_usd),
    cartesMax: nombre(l.cartes_max),
    jour: String(l.jour),
    statut: l.statut as StatutSujet,
    agent: (l.agent as string | null) ?? null,
    prisLe: (l.pris_le as string | null) ?? null,
    faitLe: (l.fait_le as string | null) ?? null,
    compteRendu: (l.compte_rendu as string | null) ?? null,
    creeLe: String(l.created_at),
    depenseUsd: Math.round((l.sources_recherches ?? []).reduce((s, r) => s + nombre(r.cout_usd), 0) * 100) / 100,
    cartes: (l.sources_candidats ?? []).filter((c) => c.statut !== "ecarte").length,
  }));
}

export async function lireBudgetEclaireurs(): Promise<BudgetEclaireurs> {
  const { data, error } = await supabase.rpc("sources_eclaireur_budget");
  if (error) throw new Error(error.message);
  const b = (data ?? {}) as Record<string, unknown>;
  return { plafondUsd: nombre(b.plafond_usd), depenseUsd: nombre(b.depense_usd), resteUsd: nombre(b.reste_usd), sujetsEnAttente: nombre(b.sujets_en_attente) };
}

/** « DE, it  tr » → ["de", "it", "tr"], sans doublon. */
export function lireLangues(texte: string): string[] {
  return [...new Set(texte.split(/[\s,;]+/).map((x) => x.trim().toLowerCase()).filter(Boolean))];
}

/** Ce qui empêche d'envoyer le sujet, ou `null` s'il est bon. */
export function erreurSujet(n: NouveauSujet): string | null {
  const s = n.sujet.trim();
  if (s.length < 3 && !(s.length === 0 && n.labelId)) return "Écris le sujet en quelques mots, ou choisis seulement un label.";
  if (s.length > 200) return "Le sujet tient en 200 caractères : le détail va dans la consigne.";
  if (n.consigne.length > 4000) return "La consigne est trop longue (4 000 caractères au plus).";
  if (n.budgetUsd !== null && !(n.budgetUsd > 0 && n.budgetUsd <= 50)) return "Le budget d'un sujet va de 1 à 50 $.";
  if (n.cartesMax !== null && !(Number.isInteger(n.cartesMax) && n.cartesMax >= 1 && n.cartesMax <= 60)) return "Un sujet rend de 1 à 60 cartes.";
  return null;
}

/**
 * 10/12 (Max) : « lancer une recherche sur un label, sans explication ni rien ». Un label sans sujet : l'OS écrit
 * la consigne (1056, `sources_sujet_label`) avec nos comptes du label, ses modèles, son app et ses langues ;
 * l'éclaireur comprend le label en les regardant.
 */
export const surLabelSeul = (n: NouveauSujet): boolean => n.sujet.trim() === "" && !!n.labelId;

/** 10/12 (Max) : « je veux 2 nouveaux comptes sur alpha_male » : le nombre de comptes se choisit dans un menu. */
export const NOMBRES_COMPTES = [1, 2, 3, 5, 10, 15, 20, 30] as const;

/** Sans budget écrit, un sujet de quelques comptes ne réserve pas 12 $ : 2,50 $ par compte demandé (3 $ au moins). */
export function budgetParDefaut(n: NouveauSujet): number | null {
  if (n.budgetUsd !== null) return n.budgetUsd;
  if (n.cartesMax === null) return null;
  return Math.min(50, Math.max(3, n.cartesMax * 2.5));
}

export async function ajouterSujet(n: NouveauSujet): Promise<void> {
  const erreur = erreurSujet(n);
  if (erreur) throw new Error(erreur);
  if (surLabelSeul(n)) {
    const { error } = await supabase.rpc("sources_sujet_label", { p_label: n.labelId, p_budget: budgetParDefaut(n), p_cartes: n.cartesMax });
    if (error) throw new Error(error.message);
    return;
  }
  const { error } = await supabase.rpc("sources_sujet_ajouter", {
    p_sujet: n.sujet.trim(),
    p_consigne: n.consigne.trim() || null,
    p_langues: lireLangues(n.langues),
    p_label: n.labelId || null,
    p_budget: budgetParDefaut(n),
    p_cartes: n.cartesMax,
  });
  if (error) throw new Error(error.message);
}

export async function annulerSujet(id: string): Promise<void> {
  const { error } = await supabase.rpc("sources_sujet_annuler", { p_id: id });
  if (error) throw new Error(error.message);
}

export const LIBELLE_STATUT: Record<StatutSujet, string> = { en_attente: "en attente", pris: "en cours", fait: "fait", annule: "annulé" };

/** Les sujets à montrer : ceux en attente et en cours d'abord, puis les derniers rendus (les annulés ne restent pas). */
export function rangerSujets(tous: SujetRecherche[], faitsMax = 6): { ouverts: SujetRecherche[]; rendus: SujetRecherche[] } {
  const ordre: Record<StatutSujet, number> = { pris: 0, en_attente: 1, fait: 2, annule: 3 };
  const ouverts = tous.filter((s) => s.statut === "pris" || s.statut === "en_attente")
    .sort((a, b) => ordre[a.statut] - ordre[b.statut] || a.creeLe.localeCompare(b.creeLe));
  const rendus = tous.filter((s) => s.statut === "fait")
    .sort((a, b) => (b.faitLe ?? "").localeCompare(a.faitLe ?? ""))
    .slice(0, faitsMax);
  return { ouverts, rendus };
}

/** Ce que les sujets ouverts peuvent encore coûter : à comparer au reste du jour avant d'en ajouter un. */
export const engageUsd = (ouverts: SujetRecherche[]): number =>
  Math.round(ouverts.reduce((s, x) => s + Math.max(x.budgetUsd - x.depenseUsd, 0), 0) * 100) / 100;

/** Les passages des agents, chaque heure de 8 h à 21 h à Paris : la minute de chacun (tâches planifiées du 30/11). */
export const PASSAGES = { premiereHeure: 8, derniereHeure: 21, minutes: [3, 23, 43] } as const;

/** Dans combien de minutes le prochain agent passe (au moins 1). */
export function minutesAvantPassage(maintenant: Date = new Date()): number {
  const parts = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(maintenant);
  const lu = (t: string): number => Number(parts.find((x) => x.type === t)?.value ?? 0);
  const m = lu("hour") * 60 + lu("minute");
  for (let h = PASSAGES.premiereHeure; h <= PASSAGES.derniereHeure; h += 1) {
    for (const min of PASSAGES.minutes) if (h * 60 + min > m) return h * 60 + min - m;
  }
  return 24 * 60 - m + PASSAGES.premiereHeure * 60 + PASSAGES.minutes[0];
}

/** « dans 12 min », « dans 10 h 40 ». */
export function dansCombien(minutes: number): string {
  if (minutes < 60) return `dans ${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `dans ${h} h` : `dans ${h} h ${String(m).padStart(2, "0")}`;
}

/** Le sujet sans thème qu'un clic met dans la file : le prochain agent qui passe cherche librement dans son couloir. */
export const RECHERCHE_LIBRE: NouveauSujet = {
  sujet: "Recherche libre",
  consigne: "Pas de thème imposé : cherche librement dans ton couloir, comme pour ta recherche libre du jour, avec le budget et les cartes de ce sujet.",
  langues: "",
  budgetUsd: 5,
  cartesMax: 5,
};

export const lancerRechercheLibre = (): Promise<void> => ajouterSujet(RECHERCHE_LIBRE);

/**
 * 08/12 (Max) : « Améliorer la recherche ». L'admin dit ce qu'il faut changer à un sujet ; on le relance en nouvelle
 * version (« … (v2) »), mêmes langues, budget et cartes, avec la consigne d'origine, sa demande et le bilan de la
 * version précédente : les comptes validés, refusés (et pourquoi), et ceux encore à décider. L'éclaireur n'en
 * repropose aucun.
 */
export interface BilanSujet {
  /** Toutes les cartes de la version précédente (écartées comprises). */
  total: number;
  valides: string[];
  refuses: { handle: string; raison: string | null }[];
  /** Encore à décider (proposées ou mises à plus tard). */
  ouverts: string[];
}

interface LigneBilan { handle_tiktok: string; statut: string; raison_refus: string | null }

export function bilanDesCartes(lignes: LigneBilan[]): BilanSujet {
  const b: BilanSujet = { total: lignes.length, valides: [], refuses: [], ouverts: [] };
  for (const l of lignes) {
    const handle = String(l.handle_tiktok).trim().replace(/^@+/, "");
    if (l.statut === "valide") b.valides.push(handle);
    else if (l.statut === "refuse" || l.statut === "ecarte") b.refuses.push({ handle, raison: l.raison_refus?.trim() || null });
    else if (l.statut === "propose" || l.statut === "plus_tard") b.ouverts.push(handle);
  }
  return b;
}

/** Les cartes d'un sujet (`sources_candidats.sujet_id`), rangées pour le bilan. */
export async function lireBilanSujet(sujetId: string): Promise<BilanSujet> {
  const { data, error } = await supabase
    .from("sources_candidats")
    .select("handle_tiktok, statut, raison_refus, created_at")
    .eq("sujet_id", sujetId)
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return bilanDesCartes((data ?? []) as LigneBilan[]);
}

/** « weight loss » → « weight loss (v2) » ; « weight loss (v2) » → « weight loss (v3) ». Tient en 200 caractères. */
export function sujetVersionSuivante(sujet: string): string {
  const s = sujet.trim();
  const m = /^(.*?)\s*\(v(\d+)\)$/i.exec(s);
  const base = m ? m[1] : s;
  const suffixe = ` (v${m ? Number(m[2]) + 1 : 2})`;
  return `${base.slice(0, 200 - suffixe.length).trimEnd()}${suffixe}`;
}

const JOUR_MOIS = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "2-digit", month: "2-digit" });
const RAISON_MAX = 100;
const CONSIGNE_MAX = 4000;

/** La consigne de la nouvelle version : celle d'origine, puis le bloc de l'itération. */
export function consigneIteration(origine: string | null, demande: string, bilan: BilanSujet, le: Date = new Date()): string {
  const comptes = (hs: string[]) => hs.map((h) => `@${h}`).join(", ");
  const rediger = (avecRaisons: boolean): string => {
    const refuses = bilan.refuses.map((r) => {
      if (!avecRaisons || !r.raison) return `@${r.handle}`;
      const raison = r.raison.length > RAISON_MAX ? `${r.raison.slice(0, RAISON_MAX - 1).trimEnd()}…` : r.raison;
      return `@${r.handle} (${raison})`;
    }).join(", ");
    const pluriel = bilan.total > 1 ? "s" : "";
    const bilanTexte = [
      `Version précédente : ${bilan.total} carte${pluriel} proposée${pluriel}.`,
      `Validées : ${bilan.valides.length ? comptes(bilan.valides) : "aucune"}.`,
      `Refusées : ${refuses || "aucune"}.`,
      bilan.ouverts.length ? `Déjà proposés : ${comptes(bilan.ouverts)}.` : null,
      bilan.total > 0 ? "Ne repropose aucun de ces comptes." : null,
    ].filter(Boolean).join(" ");
    return [
      origine?.trim() || null,
      `— Itération du ${JOUR_MOIS.format(le)} (demandée dans la Bible) —\n${demande.trim()}\n${bilanTexte}`,
    ].filter(Boolean).join("\n\n");
  };
  const complet = rediger(true);
  // Trop long pour un sujet : on garde les comptes, sans les raisons.
  return complet.length <= CONSIGNE_MAX ? complet : rediger(false);
}

/** Le nouveau sujet à envoyer : mêmes langues, budget et cartes que l'original. */
export function sujetIteration(s: SujetRecherche, demande: string, bilan: BilanSujet, le: Date = new Date()): NouveauSujet {
  return {
    sujet: sujetVersionSuivante(s.sujet),
    consigne: consigneIteration(s.consigne, demande, bilan, le),
    langues: s.langues.join(", "),
    budgetUsd: s.budgetUsd,
    cartesMax: s.cartesMax,
    labelId: s.labelId ?? null,
  };
}
