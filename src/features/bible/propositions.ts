/**
 * 19/11 (Adrien) : « Propositions », le premier onglet de la Bible. Ce sont les comptes que l'agent éclaireur
 * trouve chaque jour (`sources_candidats`, 0684), ceux à décider comme ceux mis à plus tard, rangés par jour.
 * De là, un compte passe dans « À importer » ou directement dans « Prochain batch » (0766) : il devient un compte
 * de la Bible, sous la carte de son label, et suit le chemin comme les autres.
 */
import { type CandidatSource, deciderCandidatSource, versCandidat, vuesCourtes } from "@/features/moteur/candidatsSources";
import { supabase } from "@/lib/supabase/client";

import type { FicheStyle } from "./ficheStyle";
import { type EtapeManuelle, type Section, SECTIONS, TITRE_PODZ_A_CREER } from "./moodboard";

export interface Proposition extends CandidatSource {
  /** Quand l'agent l'a déposée. */
  creeLe: string;
  /** Le nom du label proposé (ou du plus proche, pour un concept). */
  labelNom: string | null;
  /** Le sujet de recherche auquel la carte répond (0853) ; `null` pour une recherche libre. */
  sujetId: string | null;
  /** Le sujet tel que l'admin l'a écrit : « weight loss, gym, fitness ». */
  sujetNom: string | null;
  /** 08/12 (veille 0b) : la fiche de style relevée par l'éclaireur (`sources_candidats.style_profile`), même grille que la Bible. */
  ficheStyle?: FicheStyle | null;
  /** 18/12 (1122) : le rangeur l'a rangée (Plus tard : pas adaptée), avec sa raison ; rien : un humain, ou personne. */
  rangeAuto?: RangementAuto | null;
}

/** 17/12 (Max) : « chaque jour, après le passage de l'éclaireur, tu ranges les posts nouveaux ». Le rangement du rangeur. */
export interface RangementAuto { rangement: "a_importer" | "prochain_batch" | "plus_tard"; raison: string | null; le: string }

const rangementDe = (l: Record<string, unknown>): RangementAuto | null => {
  const r = l.rangement_auto;
  if ((r !== "a_importer" && r !== "prochain_batch" && r !== "plus_tard") || typeof l.rangement_auto_le !== "string") return null;
  return { rangement: r, raison: typeof l.rangement_auto_raison === "string" ? l.rangement_auto_raison : null, le: l.rangement_auto_le };
};

/** La fiche telle que la base la rend : un objet, sinon rien. */
const ficheDe = (v: unknown): FicheStyle | null => (v && typeof v === "object" && !Array.isArray(v) ? (v as FicheStyle) : null);

export async function lirePropositions(): Promise<Proposition[]> {
  const { data, error } = await supabase
    .from("sources_candidats")
    .select("id, handle_tiktok, langue, sorte, label_id, concept, pourquoi, risques, score, chiffres, exemples, piste, statut, raison_refus, note, created_at, sujet_id, style_profile, rangement_auto, rangement_auto_raison, rangement_auto_le, labels(nom), sources_sujets(sujet)")
    .in("statut", ["propose", "plus_tard"])
    .order("created_at", { ascending: false })
    .limit(2000);
  if (error) throw new Error(error.message);
  type Ligne = Record<string, unknown> & { created_at: string; sujet_id: string | null; labels: { nom: string } | null; sources_sujets: { sujet: string } | null; style_profile?: FicheStyle | null };
  return ((data ?? []) as unknown as Ligne[])
    .map((l) => ({ ...versCandidat(l), creeLe: l.created_at, labelNom: l.labels?.nom ?? null, sujetId: l.sujet_id ?? null, sujetNom: l.sources_sujets?.sujet ?? null, ficheStyle: ficheDe(l.style_profile), rangeAuto: rangementDe(l) }));
}

/** Le dernier passage du rangeur (table `sources_rangements`, 1122) : ce qu'il a rangé, et son compte rendu. */
export interface PassageRangeur { fin: string; cartes: number; aImporter: number; prochainBatch: number; plusTard: number; compteRendu: string | null }

export async function lireDernierRangement(): Promise<PassageRangeur | null> {
  const { data, error } = await supabase
    .from("sources_rangements")
    .select("fin, cartes, a_importer, prochain_batch, plus_tard, compte_rendu")
    .not("fin", "is", null)
    .order("debut", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const l = data as { fin: string; cartes: number; a_importer: number; prochain_batch: number; plus_tard: number; compte_rendu: string | null };
  return { fin: l.fin, cartes: l.cartes, aImporter: l.a_importer, prochainBatch: l.prochain_batch, plusTard: l.plus_tard, compteRendu: l.compte_rendu };
}

const HEURE_PARIS = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "numeric", minute: "2-digit" });

/** « Rangement auto du jeudi 18 décembre à 9 h 52 : 14 cartes — 4 dans À importer, 1 en Prochain batch, 9 en Plus tard. » */
export function phrasePassage(r: PassageRangeur): string {
  const quand = `Rangement auto du ${jourEnLettres(jourDe(r.fin))} à ${HEURE_PARIS.format(new Date(r.fin)).replace(":", " h ")}`;
  if (r.cartes === 0) return `${quand} : aucune carte rangée.`;
  const parts = [
    r.aImporter > 0 && `${r.aImporter} dans À importer`,
    r.prochainBatch > 0 && `${r.prochainBatch} en Prochain batch`,
    r.plusTard > 0 && `${r.plusTard} en Plus tard`,
  ].filter(Boolean);
  return `${quand} : ${r.cartes} carte${r.cartes > 1 ? "s" : ""} rangée${r.cartes > 1 ? "s" : ""} — ${parts.join(", ")}.`;
}

/**
 * La proposition devient un compte de la Bible, à l'étape demandée. Rend l'id du compte (pour ses miniatures).
 * `carte` absent : sous le label que l'agent proposait (un concept arrive sans label) ; « À importer » sans choix
 * arrive sans label (0997). `carte` donné : c'est le bloc que l'admin a choisi (`null` : sans label), 0768, et depuis
 * le 11/12 (1083) pour « À importer » aussi. `langue` : la langue choisie dans la fenêtre (absente : celle de la
 * proposition). Les miniatures déjà copiées de ses posts d'exemple suivent : `miniatures` vaut « ok », rien à relever.
 */
export async function passerDansLaBible(
  id: string, etape: EtapeManuelle, carte?: { id: string } | null, langue?: string,
): Promise<{ bibleId: string; handle: string; deja: boolean; miniatures: string }> {
  const { data, error } = await supabase.rpc("sources_candidats_vers_bible", {
    p_id: id,
    p_etape: etape,
    ...(carte === undefined ? {} : { p_carte: carte?.id ?? null, p_choisir: true }),
    ...(langue ? { p_langue: langue } : {}),
  });
  if (error) throw new Error(error.message);
  const r = (data ?? {}) as { bible_id?: string; handle?: string; deja?: boolean; miniatures?: string };
  return { bibleId: r.bible_id ?? "", handle: r.handle ?? "", deja: Boolean(r.deja), miniatures: r.miniatures ?? "a_faire" };
}

/** Un vrai lien de post TikTok (comme `estLienPost` côté fonction). */
const LIEN_POST = /^https?:\/\/(?:www\.|m\.)?tiktok\.com\/@[A-Za-z0-9._]{1,40}\/(?:video|photo)\/\d{8,25}/i;

/** Il reste une miniature à chercher parmi les 3 premiers posts d'exemple de la proposition. */
export const sansApercu = (p: Proposition): boolean =>
  p.exemples.slice(0, 3).some((e) => LIEN_POST.test(e.url.trim()) && !e.miniature && !e.sansMiniature);

/** Combien de propositions la fonction traite par appel (un seul relevé Apify pour leurs posts). */
export const LOT_APERCUS = 5;

/**
 * Cherche et copie les miniatures des posts d'exemple de quelques propositions (fonction `bible`). Rend `false`
 * si le relevé n'a pas répondu : on n'insiste pas pendant cette visite.
 */
export async function chargerApercus(ids: string[]): Promise<boolean> {
  const { data, error } = await supabase.functions.invoke("bible", { body: { action: "miniatures_propositions", ids: ids.slice(0, LOT_APERCUS) } });
  if (error) throw error;
  return Boolean((data as { ok?: boolean } | null)?.ok);
}

/** Plus tard, remettre à décider, ou refuser avec la raison (l'agent éclaireur la relit). */
export async function deciderProposition(id: string, statut: "plus_tard" | "propose" | "refuse", raison?: string): Promise<void> {
  try {
    await deciderCandidatSource(id, statut, raison);
  } catch (e) {
    throw new Error((e as { message?: string }).message ?? "La décision n'a pas pu être enregistrée.");
  }
}

const JOUR_PARIS = new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" });
const JOUR_LONG = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", weekday: "long", day: "numeric", month: "long" });

/** Le jour (heure de Paris) où l'agent a déposé la proposition : « 2026-11-19 ». */
export function jourDe(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : JOUR_PARIS.format(d);
}

/** « jeudi 19 novembre ». */
export function jourEnLettres(jour: string): string {
  const d = new Date(`${jour}T12:00:00Z`);
  return Number.isNaN(d.getTime()) ? jour : JOUR_LONG.format(d);
}

export type FiltreStatut = "toutes" | "a_decider" | "plus_tard";

export const compterPropositions = (tous: Proposition[]): { toutes: number; a_decider: number; plus_tard: number } => ({
  toutes: tous.length,
  a_decider: tous.filter((p) => p.statut === "propose").length,
  plus_tard: tous.filter((p) => p.statut === "plus_tard").length,
});

/**
 * Les propositions rangées par jour, le plus récent d'abord, et dans un jour le meilleur score d'abord.
 * `sectionDe` donne l'app d'un label (filtre « app ») ; un concept sans label n'a pas d'app.
 */
export interface FiltrePropositions {
  statut: FiltreStatut; recherche: string; section: Section | "sans" | "";
  /**
   * 16/12 (Max) : les labels choisis (leurs ids, `CLE_CONCEPTS` pour les concepts nouveaux), cochés dans l'onglet ;
   * vide ou absent : tous. (Le 14/12, un seul label à la fois.)
   */
  labels?: readonly string[];
  /**
   * 14/12 (Max) : le résultat d'une recherche (un sujet, libre ou donné) : ses cartes à décider et celles mises à plus
   * tard, ensemble ; vide ou absent : toutes les recherches.
   */
  sujetId?: string;
}

/**
 * 17/12 (Max, 1120) : une carte « Label podz à créer (Calyra) » n'est pas un concept nouveau : c'est un compte au
 * format podz (texte au design spécial, pas retapable dans TikTok), rangé sous son application. Rend la section de
 * cette application (« calyra »), ou `null` pour une autre carte.
 */
export function sectionPodzDe(p: Pick<Proposition, "sorte" | "labelId" | "concept">): Section | null {
  if (p.sorte === "label" && p.labelId) return null;
  const m = /^Label podz à créer \((.+)\)$/i.exec((p.concept ?? "").trim());
  if (!m) return null;
  const nom = m[1]!.trim().toLowerCase();
  return SECTIONS.find((s) => s.applicationId && (s.cle === nom || s.libelle.toLowerCase() === nom))?.cle ?? nom;
}

/** La clé du groupe « Label podz à créer » d'une application. */
export const clePodzACreer = (section: Section): string => `${PREFIXE_CLE_PODZ}${section}`;
const PREFIXE_CLE_PODZ = "podz_a_creer:";
/** La section d'une clé « Label podz à créer », ou `null` pour un label ou les concepts. */
export const sectionDeClePodz = (cle: string): Section | null => (cle.startsWith(PREFIXE_CLE_PODZ) ? cle.slice(PREFIXE_CLE_PODZ.length) : null);
/** « Label podz à créer (Calyra) ». */
export const nomPodzACreer = (section: Section): string =>
  `${TITRE_PODZ_A_CREER} (${SECTIONS.find((s) => s.cle === section)?.libelle ?? section})`;

/**
 * La clé de label d'une proposition : l'id de son label, « podz_a_creer:<app> » pour une carte « Label podz à créer »
 * (17/12), ou « concepts » pour un concept nouveau.
 */
export const cleLabelDe = (p: Proposition): string => {
  if (p.sorte === "label" && p.labelId) return p.labelId;
  const podz = sectionPodzDe(p);
  return podz ? clePodzACreer(podz) : CLE_CONCEPTS;
};

/** Le nom d'une clé de label : « Concepts nouveaux », « Label podz à créer (Calyra) », ou celui du label. */
const nomDeCle = (cle: string, labelNom: string | null | undefined, sinon: string): string => {
  if (cle === CLE_CONCEPTS) return "Concepts nouveaux";
  const podz = sectionDeClePodz(cle);
  return podz ? nomPodzACreer(podz) : labelNom ?? sinon;
};

/** Les propositions que les filtres laissent voir (statut, recherche, app du label proposé, label, recherche d'origine). */
export function filtrerPropositions(tous: Proposition[], filtre: FiltrePropositions, sectionDe: (labelId: string) => Section): Proposition[] {
  const q = filtre.recherche.trim().toLowerCase().replace(/^@/, "");
  const sectionDeLa = (p: Proposition): Section | "sans" => (p.sorte === "label" && p.labelId ? sectionDe(p.labelId) : sectionPodzDe(p) ?? "sans");
  return tous.filter((p) =>
    (filtre.sujetId
      ? p.sujetId === filtre.sujetId
      : filtre.statut === "toutes" || (filtre.statut === "plus_tard" ? p.statut === "plus_tard" : p.statut === "propose"))
    && (!filtre.section || sectionDeLa(p) === filtre.section)
    && (!filtre.labels?.length || filtre.labels.includes(cleLabelDe(p)))
    && (!q || p.handle.includes(q) || (p.labelNom ?? "").toLowerCase().includes(q) || (p.concept ?? "").toLowerCase().includes(q)));
}

/** Les labels d'abord, puis les « Label podz à créer » des applications, les concepts nouveaux à la fin. */
const rangCle = (cle: string): number => (cle === CLE_CONCEPTS ? 2 : sectionDeClePodz(cle) ? 1 : 0);

/**
 * 14/12 (Max) : les labels qu'on peut choisir dans l'onglet, avec leur nombre de cartes, par ordre alphabétique ; les
 * « Label podz à créer » de chaque application ensuite (17/12), les concepts nouveaux à la fin. Un label choisi reste
 * dans la liste même quand il n'a plus de carte.
 */
export function labelsDesPropositions(ps: readonly Proposition[], choisis: readonly string[] = []): { cle: string; nom: string; n: number }[] {
  const m = new Map<string, { cle: string; nom: string; n: number }>();
  for (const p of ps) {
    const cle = cleLabelDe(p);
    const x = m.get(cle) ?? { cle, nom: nomDeCle(cle, p.labelNom, "Label"), n: 0 };
    x.n += 1;
    m.set(cle, x);
  }
  for (const choisi of choisis) {
    if (choisi && !m.has(choisi)) m.set(choisi, { cle: choisi, nom: nomDeCle(choisi, null, "Label choisi"), n: 0 });
  }
  return [...m.values()].sort((a, b) => rangCle(a.cle) - rangCle(b.cle) || a.nom.localeCompare(b.nom, "fr", { sensitivity: "base" }));
}

/** 14/12 : les cartes d'une recherche déjà décidées (validées ou refusées), qui ne sont plus dans l'onglet. */
export interface CarteDecidee { handle: string; statut: "valide" | "refuse"; labelNom: string | null }

export async function lireCartesDecideesDuSujet(sujetId: string): Promise<CarteDecidee[]> {
  const { data, error } = await supabase
    .from("sources_candidats")
    .select("handle_tiktok, statut, labels(nom)")
    .eq("sujet_id", sujetId)
    .in("statut", ["valide", "refuse"])
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  type Ligne = { handle_tiktok: string; statut: "valide" | "refuse"; labels: { nom: string } | null };
  return ((data ?? []) as unknown as Ligne[]).map((l) => ({ handle: String(l.handle_tiktok).replace(/^@+/, ""), statut: l.statut, labelNom: l.labels?.nom ?? null }));
}

export function rangerPropositions(
  tous: Proposition[],
  filtre: FiltrePropositions,
  sectionDe: (labelId: string) => Section,
): { jour: string; propositions: Proposition[] }[] {
  const visibles = filtrerPropositions(tous, filtre, sectionDe);
  const parJour = new Map<string, Proposition[]>();
  for (const p of visibles) {
    const j = jourDe(p.creeLe);
    parJour.set(j, [...(parJour.get(j) ?? []), p]);
  }
  return [...parJour.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([jour, propositions]) => ({ jour, propositions: propositions.sort((a, b) => b.score - a.score || a.handle.localeCompare(b.handle)) }));
}

/**
 * 30/11 (Adrien) : dans un jour, les cartes qui répondent à un sujet de recherche se rangent dans le cadre de leur
 * sujet, à part des recherches libres. Les sujets gardent l'ordre de leur meilleure carte, les cartes celui du jour.
 */
export function parSujet(propositions: Proposition[]): { sujets: { id: string; sujet: string; propositions: Proposition[] }[]; libres: Proposition[] } {
  const sujets: { id: string; sujet: string; propositions: Proposition[] }[] = [];
  const libres: Proposition[] = [];
  for (const p of propositions) {
    if (!p.sujetId) { libres.push(p); continue; }
    const cadre = sujets.find((s) => s.id === p.sujetId);
    if (cadre) cadre.propositions.push(p);
    else sujets.push({ id: p.sujetId, sujet: p.sujetNom ?? "Sujet de recherche", propositions: [p] });
  }
  return { sujets, libres };
}

/**
 * 17/12 (Max) : « mets toutes les nouvelles trouvailles dans un carré tout en haut qui s'appelle Recherche spéciale ».
 * Une recherche spéciale : un sujet demandé exprès (run ADHD + éloquence, sujet écrit à la main), pas un des sujets
 * automatiques du matin « Sources pour le label … ».
 */
export const estRechercheSpeciale = (p: Pick<Proposition, "sujetId" | "sujetNom">): boolean =>
  !!p.sujetId && !!p.sujetNom?.trim() && !/^\s*sources pour le label\b/i.test(p.sujetNom);

/**
 * 11/12 (Max) : « comment avoir une meilleure vision sur le tri ». On décide par label (« de quoi a besoin History ? »),
 * pas par jour de dépôt : les propositions se rangent aussi par label, le label le plus en manque d'abord, avec ce
 * dont il a besoin à côté de ses cartes.
 */
export interface BesoinLabel {
  /** Passages par jour que nos comptes réclament sur ce label (`label_reserve.demande_jour`). */
  demandeJour: number;
  /** Jours de réserve avant la panne sèche ; `null` : aucun compte ne porte le label. */
  reserveJours: number | null;
  /** Sources actives du label ; `null` tant qu'elles ne sont pas lues. */
  sources: number | null;
  /** Comptes de la Bible déjà en route vers ce label (« À importer » ou « Prochain batch »). */
  enRoute: number;
  /**
   * 16/12 (Max) : la file de test des imports du label (`bleo_imports_manquants`) ; `null` : aucune place de test pour
   * lui au dernier tirage ; absente : pas encore lue.
   */
  fileTest?: FileTestLabel | null;
  /** 16/12 : un label qui ne fait que du podz (`labels_100_podz`) : « Importer » y ajoute un compte modèle au podz. */
  centPodz?: boolean;
  /**
   * 17/12 (Max) : la réserve du podz d'un label 100 % podz (`podz_reserve_modeles`, 1118) ; `null` : pas lue (pas
   * d'accès, ou le podz n'a pas de ligne) ; absente : pas encore lue.
   */
  reservePodz?: ReservePodz | null;
}

/**
 * 17/12 (Max) : « ça dépend du nombre de remakes à faire ». La réserve du podz d'un label 100 % podz : les posts
 * prouvés de ses modèles qu'il n'a pas encore refaits, et son rythme de remakes réel.
 */
export interface ReservePodz {
  /** Le slug du podz (`remakes_kai`) et son nom (« Remakes @kai.maxed (Calyra) »). */
  pod: string;
  podNom: string | null;
  actif: boolean;
  /** Posts prouvés de ses comptes modèles, pas encore refaits (`podz_posts_prouves.restants`). */
  restants: number;
  /** Remakes livrés par jour : sur 7 jours, ou depuis sa première livraison s'il est plus jeune. */
  parJour: number;
}

/** 16/12 (Max) : la file de test des imports d'un label, telle que la compte `bleo_imports_manquants()`. */
export interface FileTestLabel {
  /** Tests par jour au dernier tirage (le plus grand des tests posés et de la capacité du label). */
  rythme: number;
  /** Jours de tests déjà en attente, à ce rythme, sans les imports à venir. */
  jours: number;
  /** Imports qui attendent leur test (dans leur limite d'âge), dont les récents (moins de `fraisJours`). */
  imports: number;
  importsFrais: number;
  /** Imports acceptés ces 14 derniers jours : ce que ses sources actuelles apportent. */
  acceptes14j: number;
  /** Tests par contenu (2). */
  passagesTest: number;
  /** Un import récent (moins de 10 jours) passe en tête de la file de test. */
  fraisJours: number;
}

/**
 * Le besoin d'un label, de 0 à 65 : les trois premières parts du score des sujets du jour (1027), pour que la page
 * et les éclaireurs voient les mêmes labels en manque. Sans demande, la réserve ne compte pas : seul le nombre de
 * sources joue, et le label passe après ceux qui publient.
 */
export function prioriteDuLabel(b: BesoinLabel | null | undefined): number {
  if (!b) return 0;
  const demande = Math.max(b.demandeJour, 0);
  const pDemande = 35 * Math.sqrt(Math.min(demande, 200) / 200);
  const pReserve = demande > 0 ? 15 / (1 + Math.max(b.reserveJours ?? 0, 0) / 7) : 0;
  const pSources = b.sources === null ? 0 : 15 / (1 + (b.sources + b.enRoute) / 3);
  return Math.round((pDemande + pReserve + pSources) * 10) / 10;
}

/** Pourquoi le label est en manque, en mots courts ; vide : il ne l'est pas. */
export function manquesDuLabel(b: BesoinLabel | null | undefined): string[] {
  if (!b || b.demandeJour <= 0) return [];
  const manques: string[] = [];
  if (b.reserveJours !== null && b.reserveJours < 7) manques.push("réserve basse");
  if (b.sources !== null && b.sources + b.enRoute < 3) manques.push("peu de sources");
  return manques;
}

/**
 * 16/12 (Max) : « pour chaque label une notice sur le besoin ou pas d'importer (genre sur psycho pas besoin carrément,
 * y'a peu de chance qu'ils aient le temps d'être testés) ». Un import neuf doit passer 2 tests avant d'être reposté ;
 * il passe en tête de la file de test pendant 10 jours, puis derrière les autres. Il ne sert donc que si le label a des
 * places de test libres :
 *  - pas besoin : ses sources actuelles apportent déjà autant d'imports qu'il peut en tester (ou plus), ses imports
 *    récents attendent déjà 10 jours ou plus, ou 14 jours de tests attendent : un import de plus a peu de chance d'être
 *    testé à temps ;
 *  - pas urgent : ses sources remplissent déjà 70 % de ses places de test, ou ses imports récents attendent 5 jours ;
 *  - à importer : le reste (ses places de test partent ailleurs).
 * Un label 100 % podz suit la réserve de son podz (`conseilPodz`, 17/12) ; un label sur lequel aucun compte ne publie,
 * ou sans place de test, n'en a pas besoin pour l'instant.
 */
export type VerdictImport = "importer" | "pas_urgent" | "pas_besoin";

export interface ConseilImport {
  verdict: VerdictImport;
  /** En deux mots : « À importer », « Pas urgent », « Pas besoin d'importer »… */
  titre: string;
  /** Pourquoi, en une phrase, avec les chiffres. */
  raison: string;
}

/** Part des places de test que les sources actuelles remplissent, au-delà de laquelle importer ne sert plus. */
export const CHARGE_PLEINE = 1;
export const CHARGE_PAS_URGENTE = 0.7;
/** Jours de tests en attente au-delà desquels un import de plus n'a plus sa chance. */
export const FILE_LONGUE_JOURS = 14;
/**
 * 17/12 : un label 100 % podz. Sous 7 jours de remakes restants, un nouveau modèle sert (« À importer ») ; de 7 à 14
 * jours, pas urgent ; au-delà, pas besoin.
 */
export const PODZ_A_SEC_JOURS = 7;
export const PODZ_RESERVE_JOURS = 14;

const pluriel = (n: number, mot: string) => `${mot}${n > 1 ? "s" : ""}`;

export function conseilImport(b: BesoinLabel | null | undefined): ConseilImport | null {
  if (!b) return null;
  if (b.centPodz) return conseilPodz(b.reservePodz);
  if (b.demandeJour <= 0) return { verdict: "pas_besoin", titre: "Pas besoin pour l'instant", raison: "Aucun compte ne publie sur ce label : un import n'y servirait à personne." };
  const f = b.fileTest;
  if (f === undefined) return null;
  if (f === null || f.rythme <= 0) {
    return { verdict: "pas_besoin", titre: "Pas besoin pour l'instant", raison: "Aucune place de test pour ses imports au dernier tirage : un import n'y serait pas testé." };
  }
  const parContenu = Math.max(f.passagesTest, 1);
  const testables = f.rythme / parContenu;
  const flux = f.acceptes14j / 14;
  const charge = flux / testables;
  const attenteFrais = (f.importsFrais * parContenu) / f.rythme;
  const pct = `${Math.round(charge * 100)} %`;
  const debit = `~${nombreFr(flux, flux < 10 ? 1 : 0)} import${flux >= 2 ? "s" : ""} par jour pour ${nombreFr(testables, 1)} testable${testables >= 2 ? "s" : ""}`;
  const attente = f.jours < 1
    ? "sa file de test est vide"
    : `${nombreFr(f.jours, f.jours < 10 ? 1 : 0)} j de tests déjà en attente (${f.imports} ${pluriel(f.imports, "import")})`;

  if (charge >= CHARGE_PLEINE || attenteFrais >= f.fraisJours || f.jours >= FILE_LONGUE_JOURS) {
    const recents = attenteFrais >= f.fraisJours
      ? `, ${f.importsFrais} ${pluriel(f.importsFrais, "import")} ${f.importsFrais > 1 ? "récents attendent" : "récent attend"} déjà leur test (~${nombreFr(attenteFrais, 0)} j)`
      : "";
    return {
      verdict: "pas_besoin",
      titre: "Pas besoin d'importer",
      raison: `Un nouvel import a peu de chance d'être testé à temps : ${attente}${recents}, et ses sources en apportent déjà ${debit}.`,
    };
  }
  if (charge >= CHARGE_PAS_URGENTE || attenteFrais >= f.fraisJours / 2) {
    return {
      verdict: "pas_urgent",
      titre: "Pas urgent",
      raison: `Ses sources remplissent déjà ${pct} de ses places de test (${debit}) ; ${attente}. Seulement une très bonne source.`,
    };
  }
  return {
    verdict: "importer",
    titre: "À importer",
    raison: f.jours < 1
      ? `Sa file de test est à sec : ses places de test partent ailleurs. Ses sources n'en remplissent que ${pct} (${debit}).`
      : `Ses sources ne remplissent que ${pct} de ses places de test (${debit}) ; ${attente}.`,
  };
}

/**
 * 17/12 (Max) : « mais ça dépend du nombre de remakes à faire, non ? ». Sur un label 100 % podz, « Importer » n'importe
 * rien : le compte devient un modèle du podz, qui refait ses posts qui ont marché. Un modèle de plus ne sert que si le
 * podz arrive au bout des posts prouvés qu'il lui reste à refaire : jours restants = posts prouvés pas encore refaits ÷
 * remakes livrés par jour.
 *  - à importer : moins de 7 jours, ou plus aucun post prouvé à refaire ;
 *  - pas urgent : de 7 à 14 jours ;
 *  - pas besoin : 14 jours ou plus, podz en pause, ou podz qui n'a rien refait en 7 jours (un modèle de plus n'y
 *    changerait rien).
 */
export function conseilPodz(r: ReservePodz | null | undefined): ConseilImport | null {
  if (r === undefined) return null;
  const ajout = "Importer = ajouter ce compte à ses modèles.";
  if (r === null) {
    return { verdict: "pas_besoin", titre: "Modèle du podz", raison: `Label 100 % podz : rien ne s'importe, « Importer » ajoute le compte aux modèles du podz. Sa réserve de posts à refaire n'a pas pu être lue.` };
  }
  const podz = `Le podz « ${r.podNom ?? r.pod} »`;
  if (!r.actif) {
    return { verdict: "pas_besoin", titre: "Pas besoin (podz en pause)", raison: `${podz} est en pause : un nouveau modèle n'y serait pas refait.` };
  }
  const posts = `${r.restants} ${pluriel(r.restants, "post")} ${r.restants > 1 ? "prouvés" : "prouvé"} à refaire`;
  if (r.restants <= 0) {
    return { verdict: "importer", titre: "À importer", raison: `${podz} n'a plus aucun post prouvé à refaire. ${ajout}` };
  }
  if (r.parJour <= 0) {
    return { verdict: "pas_besoin", titre: "Pas besoin d'importer", raison: `${podz} n'a rien refait ces 7 derniers jours et a encore ${posts} : un modèle de plus n'y changerait rien.` };
  }
  const jours = r.restants / r.parJour;
  const reste = `${podz} a encore ${posts}, soit ~${nombreFr(jours, jours < 10 ? 1 : 0)} j au rythme de ${nombreFr(r.parJour, 1)} remake${r.parJour >= 2 ? "s" : ""} par jour (7 derniers jours).`;
  if (jours < PODZ_A_SEC_JOURS) return { verdict: "importer", titre: "À importer", raison: `${reste} ${ajout}` };
  if (jours < PODZ_RESERVE_JOURS) return { verdict: "pas_urgent", titre: "Pas urgent", raison: `${reste} Seulement un très bon modèle.` };
  return { verdict: "pas_besoin", titre: "Pas besoin d'importer", raison: reste };
}

/**
 * 16/12 (Max) : « Labels en manque » coche les labels où importer sert (conseil « À importer ») ; tant que la file de
 * test n'est pas lue, ceux à réserve basse ou à peu de sources.
 */
export function estEnManque(b: BesoinLabel | null | undefined): boolean {
  const c = conseilImport(b);
  return c ? c.verdict === "importer" : manquesDuLabel(b).length > 0;
}

/** 16/12 : la file de test de chaque label (par id), à partir de `bleo_imports_manquants()`. */
export function filesTestParLabel(r: {
  import_frais_jours?: number; passages_test?: number;
  labels: readonly { label_id: string; rythme: number; jours: number; imports: number; imports_frais: number; acceptes_14j: number }[];
}): Map<string, FileTestLabel> {
  const m = new Map<string, FileTestLabel>();
  for (const l of r.labels) {
    m.set(l.label_id, {
      rythme: Number(l.rythme) || 0,
      jours: Number(l.jours) || 0,
      imports: Number(l.imports) || 0,
      importsFrais: Number(l.imports_frais) || 0,
      acceptes14j: Number(l.acceptes_14j) || 0,
      passagesTest: r.passages_test ?? 2,
      fraisJours: r.import_frais_jours ?? 10,
    });
  }
  return m;
}

export interface GroupeLabel {
  /** L'id du label, « podz_a_creer:<app> » (17/12), ou « concepts » pour les concepts nouveaux (sans label). */
  cle: string;
  labelId: string | null;
  /** 17/12 : la section de l'application d'un groupe « Label podz à créer » ; `null` sinon. */
  podz: Section | null;
  nom: string;
  besoin: BesoinLabel | null;
  priorite: number;
  propositions: Proposition[];
}

export const CLE_CONCEPTS = "concepts";

/**
 * Les propositions rangées par label : le plus en manque d'abord (à besoin égal, celui qui a le plus de cartes), et
 * dans un label la meilleure carte d'abord, puis la plus récente. Les « Label podz à créer » de chaque application
 * suivent (17/12), les concepts nouveaux ferment la liste.
 */
export function rangerParLabel(
  tous: Proposition[],
  filtre: FiltrePropositions,
  sectionDe: (labelId: string) => Section,
  besoins: ReadonlyMap<string, BesoinLabel>,
): GroupeLabel[] {
  const parLabel = new Map<string, GroupeLabel>();
  for (const p of filtrerPropositions(tous, filtre, sectionDe)) {
    const labelId = p.sorte === "label" && p.labelId ? p.labelId : null;
    const cle = cleLabelDe(p);
    let g = parLabel.get(cle);
    if (!g) {
      const besoin = labelId ? besoins.get(labelId) ?? null : null;
      g = { cle, labelId, podz: sectionDeClePodz(cle), nom: nomDeCle(cle, p.labelNom, "Label"), besoin, priorite: labelId ? prioriteDuLabel(besoin) : -1, propositions: [] };
      parLabel.set(cle, g);
    }
    g.propositions.push(p);
  }
  for (const g of parLabel.values()) {
    g.propositions.sort((a, b) => b.score - a.score || b.creeLe.localeCompare(a.creeLe) || a.handle.localeCompare(b.handle));
  }
  return [...parLabel.values()].sort((a, b) =>
    rangCle(a.cle) - rangCle(b.cle)
    || b.priorite - a.priorite
    || b.propositions.length - a.propositions.length
    || a.nom.localeCompare(b.nom));
}

/** 16/12 : les applications pour « Podz à créer », celle du label de la carte d'abord. */
export function appsDAbord<T extends { cle: string }>(apps: readonly T[], app: string | null | undefined): T[] {
  return [...apps.filter((a) => a.cle === app), ...apps.filter((a) => a.cle !== app)];
}

/** La ligne de chiffres d'une carte : slideshows, médiane, pic, posts à 100 k ou plus, abonnés. */
export function ligneChiffres(p: Proposition): string {
  const c = p.chiffres;
  return [
    c.slideshows != null ? `${c.slideshows} slideshow${c.slideshows > 1 ? "s" : ""}${c.posts != null ? ` sur ${c.posts} posts` : ""}` : null,
    c.vuesMediane != null ? `méd. ${vuesCourtes(c.vuesMediane)}` : null,
    c.vuesMax != null ? `pic ${vuesCourtes(c.vuesMax)}` : null,
    c.posts100k ? `${c.posts100k} à 100 k ou plus` : null,
    c.abonnes != null ? `${vuesCourtes(c.abonnes)} abonnés` : null,
  ].filter(Boolean).join(" · ");
}

/**
 * 11/12 : refuser en un clic. Les raisons qui reviennent, en phrases entières : l'agent éclaireur les relit
 * (`raison_refus`) et en fait des règles. « Autre raison… » reste possible, en texte libre.
 */
export const RAISONS_REFUS: readonly { libelle: string; raison: string }[] = [
  { libelle: "Ne colle pas à l'app", raison: "Ne colle pas à l'app du label : ses sujets ou son public ne mènent pas vers l'app." },
  { libelle: "Trop proche d'un compte qu'on a", raison: "Trop proche d'une source ou d'un compte qu'on a déjà : il n'apporte rien de nouveau." },
  { libelle: "Images pas réutilisables", raison: "Images IA, floues ou pas réutilisables pour nos posts." },
  { libelle: "Format pas importable", raison: "Format pas importable : trop de texte, vidéo, collage ou contenu trop local." },
  { libelle: "Pas assez régulier", raison: "Pas assez régulier : trop peu de slideshows au-dessus de 10 000 vues." },
  { libelle: "Thème qu'on ne veut pas", raison: "Thème qu'on ne veut pas sur nos comptes." },
];

const JOUR_COURT = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "short" });

/** « 8 déc. » : le jour (heure de Paris) où l'agent a déposé la proposition, lu sur sa carte. */
export function jourCourtDe(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : JOUR_COURT.format(d);
}

const nombreFr = (n: number, decimales: number): string =>
  n.toLocaleString("fr-FR", { maximumFractionDigits: decimales }).replace(/[\u202f\u00a0]/g, " ");

/** Le besoin d'un label en une ligne : « 2 sources actives · 1 en route · réserve 3,4 j · 40 passages par jour ». */
export function phraseBesoin(b: BesoinLabel | null | undefined): string {
  if (!b) return "Besoin inconnu : ce label n'a pas de réserve suivie.";
  const morceaux: string[] = [];
  if (b.sources !== null) morceaux.push(`${b.sources} source${b.sources > 1 ? "s" : ""} active${b.sources > 1 ? "s" : ""}`);
  if (b.enRoute > 0) morceaux.push(`${b.enRoute} en route`);
  if (b.demandeJour > 0) {
    if (b.reserveJours !== null) morceaux.push(`réserve ${nombreFr(b.reserveJours, b.reserveJours < 10 ? 1 : 0)} j`);
    morceaux.push(`${nombreFr(Math.round(b.demandeJour), 0)} passage${Math.round(b.demandeJour) > 1 ? "s" : ""} par jour`);
  } else {
    morceaux.push("aucun compte ne publie sur ce label");
  }
  return morceaux.join(" · ");
}

/**
 * 11/12 (Max) : un compte proposé peut déjà être « en référence » chez nous : une source de l'import
 * (`comptes_reference`, même arrêtée), ou le compte modèle d'un podz (`pods.modeles`, même d'un podz arrêté), comme
 * @studyingsmiski. La carte le dit.
 */
export interface ReferenceCompte {
  source: { actif: boolean } | null;
  podz: { nom: string; actif: boolean }[];
}

/** « Déjà en référence : source de l'import (arrêtée) ; modèle du podz « … » (arrêté) » ; `null` : pas en référence. */
export function phraseReference(r: ReferenceCompte | null | undefined): string | null {
  if (!r || (!r.source && r.podz.length === 0)) return null;
  const morceaux: string[] = [];
  if (r.source) morceaux.push(`source de l'import${r.source.actif ? "" : " (arrêtée)"}`);
  for (const p of r.podz) morceaux.push(`modèle du podz « ${p.nom} »${p.actif ? "" : " (arrêté)"}`);
  return `Déjà en référence : ${morceaux.join(" ; ")}.`;
}

/** Les références de chaque compte (handle sans @, en minuscules), à partir des sources et des podz. */
export function referencesParHandle(
  sources: readonly { handle: string; actif: boolean }[],
  podz: readonly { nom: string; actif: boolean; modeles: readonly string[] }[],
): Map<string, ReferenceCompte> {
  const norme = (h: string) => h.trim().replace(/^@+/, "").toLowerCase();
  const m = new Map<string, ReferenceCompte>();
  const de = (h: string) => {
    const k = norme(h);
    let r = m.get(k);
    if (!r) { r = { source: null, podz: [] }; m.set(k, r); }
    return r;
  };
  for (const s of sources) {
    if (!norme(s.handle)) continue;
    const r = de(s.handle);
    // Une source active l'emporte sur une arrêtée du même nom.
    r.source = { actif: Boolean(r.source?.actif) || s.actif };
  }
  for (const p of podz) {
    for (const h of p.modeles) {
      if (!norme(h)) continue;
      const r = de(h);
      if (!r.podz.some((x) => x.nom === p.nom)) r.podz.push({ nom: p.nom, actif: p.actif });
    }
  }
  return m;
}

/** 11/12 (Max) : le bloc « Autre » de la section Idées, où un bouton de la carte envoie directement le compte. */
export function blocAutreIdees<T extends { section: string; nom: string; titre: string | null; statut?: string }>(cartes: readonly T[]): T | null {
  const idees = cartes.filter((c) => c.section === "idees" && c.statut !== "refuse");
  return idees.find((c) => c.nom === "autre_idee") ?? idees.find((c) => (c.titre ?? "").trim().toLowerCase() === "autre") ?? null;
}
