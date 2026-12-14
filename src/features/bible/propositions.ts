/**
 * 19/11 (Adrien) : « Propositions », le premier onglet de la Bible. Ce sont les comptes que l'agent éclaireur
 * trouve chaque jour (`sources_candidats`, 0684), ceux à décider comme ceux mis à plus tard, rangés par jour.
 * De là, un compte passe dans « À importer » ou directement dans « Prochain batch » (0766) : il devient un compte
 * de la Bible, sous la carte de son label, et suit le chemin comme les autres.
 */
import { type CandidatSource, deciderCandidatSource, versCandidat } from "@/features/moteur/candidatsSources";
import { supabase } from "@/lib/supabase/client";

import type { FicheStyle } from "./ficheStyle";
import type { EtapeManuelle, Section } from "./moodboard";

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
  /** 14/12 (1107) : l'avis du tri sur la carte ; `null` : pas encore triée (déposée après le dernier tri). */
  tri?: TriProposition | null;
  /** 14/12 (1107) : ce qu'on attend d'une source de son label (`labels.attendu`), en une phrase. */
  labelAttendu?: string | null;
}

/**
 * 14/12 (Max) : « mettre en évidence la distinction à valider / à regarder / à refuser ». Chaque carte a été relue
 * contre ce qui marche vraiment sur son label. C'est un avis, pas une décision : le statut ne bouge pas.
 */
export type VerdictTri = "oui" | "a_voir" | "non";
export interface TriProposition {
  verdict: VerdictTri;
  /** Le motif court : colle, irregulier, petit_ou_inactif, doublon, hors_app, pas_importable, modele_podz, label_plein, a_trier. */
  motif: string | null;
  /** La raison, en une phrase. */
  raison: string | null;
  /** Le compte (sans @) que la carte double, s'il y en a un. */
  doublonDe: string | null;
  /** Quand le tri a été fait. */
  le: string | null;
}

export const VERDICTS: readonly { cle: VerdictTri; libelle: string }[] = [
  { cle: "oui", libelle: "À valider" },
  { cle: "a_voir", libelle: "À regarder" },
  { cle: "non", libelle: "À refuser" },
];

/** Le libellé d'un motif de tri, en mots courts. */
export const LIBELLE_MOTIF: Record<string, string> = {
  colle: "colle au label",
  irregulier: "vues irrégulières",
  petit_ou_inactif: "trop petit ou inactif",
  doublon: "doublon",
  hors_app: "hors de l'app",
  pas_importable: "pas importable",
  modele_podz: "déjà modèle d'un podz",
  label_plein: "label déjà plein",
  a_trier: "à trier à la main",
};

const VERDICT_VALIDE = new Set<string>(["oui", "a_voir", "non"]);

/** L'avis du tri tel que la base le rend : un verdict connu, sinon rien. */
export function triDe(l: Record<string, unknown>): TriProposition | null {
  const v = l.tri_verdict;
  if (typeof v !== "string" || !VERDICT_VALIDE.has(v)) return null;
  const t = (x: unknown) => (typeof x === "string" && x.trim() ? x.trim() : null);
  return { verdict: v as VerdictTri, motif: t(l.tri_motif), raison: t(l.tri_raison), doublonDe: t(l.tri_doublon_de)?.replace(/^@+/, "") ?? null, le: t(l.tri_le) };
}

/** L'ordre d'une carte dans son label : à valider, à regarder, pas encore triée, à refuser. */
export const rangDuVerdict = (p: Proposition): number => (p.tri ? { oui: 0, a_voir: 1, non: 3 }[p.tri.verdict] : 2);

export type FiltreVerdict = VerdictTri | "sans" | "";

/** Combien de cartes de chaque verdict (et sans verdict). */
export function compterVerdicts(ps: readonly Proposition[]): Record<VerdictTri | "sans", number> {
  const n = { oui: 0, a_voir: 0, non: 0, sans: 0 };
  for (const p of ps) n[p.tri?.verdict ?? "sans"] += 1;
  return n;
}

/** La raison enregistrée quand on refuse une carte « à refuser » sur l'avis du tri. */
export const raisonDuTri = (p: Proposition): string => p.tri?.raison ?? "À refuser selon le tri.";

/** Le jour du dernier tri, s'il y en a un. */
export function dernierTri(ps: readonly Proposition[]): string | null {
  let max: string | null = null;
  for (const p of ps) if (p.tri?.le && (!max || p.tri.le > max)) max = p.tri.le;
  return max;
}

/** La fiche telle que la base la rend : un objet, sinon rien. */
const ficheDe = (v: unknown): FicheStyle | null => (v && typeof v === "object" && !Array.isArray(v) ? (v as FicheStyle) : null);

export async function lirePropositions(): Promise<Proposition[]> {
  const { data, error } = await supabase
    .from("sources_candidats")
    .select("id, handle_tiktok, langue, sorte, label_id, concept, pourquoi, risques, score, chiffres, exemples, piste, statut, raison_refus, note, created_at, sujet_id, style_profile, tri_verdict, tri_motif, tri_raison, tri_doublon_de, tri_le, labels(nom, attendu), sources_sujets(sujet)")
    .in("statut", ["propose", "plus_tard"])
    .order("created_at", { ascending: false })
    .limit(2000);
  if (error) throw new Error(error.message);
  type Ligne = Record<string, unknown> & { created_at: string; sujet_id: string | null; labels: { nom: string; attendu?: string | null } | null; sources_sujets: { sujet: string } | null; style_profile?: FicheStyle | null };
  return ((data ?? []) as unknown as Ligne[])
    .map((l) => ({
      ...versCandidat(l), creeLe: l.created_at, labelNom: l.labels?.nom ?? null, sujetId: l.sujet_id ?? null, sujetNom: l.sources_sujets?.sujet ?? null,
      ficheStyle: ficheDe(l.style_profile), tri: triDe(l), labelAttendu: l.labels?.attendu?.trim() || null,
    }));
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
 * Les propositions rangées par jour, le plus récent d'abord, et dans un jour les cartes « à valider » d'abord (14/12),
 * puis le meilleur score.
 * `sectionDe` donne l'app d'un label (filtre « app ») ; un concept sans label n'a pas d'app.
 */
export interface FiltrePropositions {
  statut: FiltreStatut; recherche: string; section: Section | "sans" | "";
  /** 14/12 : un verdict du tri (« sans » : pas encore triées) ; vide ou absent : toutes. */
  verdict?: FiltreVerdict;
}

/** Les propositions que les filtres laissent voir (statut, recherche, app du label proposé, verdict du tri). */
export function filtrerPropositions(tous: Proposition[], filtre: FiltrePropositions, sectionDe: (labelId: string) => Section): Proposition[] {
  const q = filtre.recherche.trim().toLowerCase().replace(/^@/, "");
  const sectionDeLa = (p: Proposition): Section | "sans" => (p.sorte === "label" && p.labelId ? sectionDe(p.labelId) : "sans");
  return tous.filter((p) =>
    (filtre.statut === "toutes" || (filtre.statut === "plus_tard" ? p.statut === "plus_tard" : p.statut === "propose"))
    && (!filtre.section || sectionDeLa(p) === filtre.section)
    && (!filtre.verdict || (p.tri?.verdict ?? "sans") === filtre.verdict)
    && (!q || p.handle.includes(q) || (p.labelNom ?? "").toLowerCase().includes(q) || (p.concept ?? "").toLowerCase().includes(q)));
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
    .map(([jour, propositions]) => ({ jour, propositions: propositions.sort((a, b) => rangDuVerdict(a) - rangDuVerdict(b) || b.score - a.score || a.handle.localeCompare(b.handle)) }));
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

export interface GroupeLabel {
  /** L'id du label, ou « concepts » pour les concepts nouveaux (sans label). */
  cle: string;
  labelId: string | null;
  nom: string;
  besoin: BesoinLabel | null;
  priorite: number;
  /** 14/12 : ce qu'on attend d'une source de ce label (`labels.attendu`) ; `null` : rien d'écrit. */
  attendu: string | null;
  propositions: Proposition[];
}

export const CLE_CONCEPTS = "concepts";

/**
 * Les propositions rangées par label : le plus en manque d'abord (à besoin égal, celui qui a le plus de cartes), et
 * dans un label les cartes « à valider » d'abord, puis « à regarder », celles pas encore triées et « à refuser » (14/12) ;
 * à verdict égal la meilleure carte, puis la plus récente. Les concepts nouveaux ferment la liste.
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
    const cle = labelId ?? CLE_CONCEPTS;
    let g = parLabel.get(cle);
    if (!g) {
      const besoin = labelId ? besoins.get(labelId) ?? null : null;
      g = { cle, labelId, nom: labelId ? p.labelNom ?? "Label" : "Concepts nouveaux", besoin, priorite: labelId ? prioriteDuLabel(besoin) : -1, attendu: null, propositions: [] };
      parLabel.set(cle, g);
    }
    if (labelId && !g.attendu && p.labelAttendu) g.attendu = p.labelAttendu;
    g.propositions.push(p);
  }
  for (const g of parLabel.values()) {
    g.propositions.sort((a, b) => rangDuVerdict(a) - rangDuVerdict(b) || b.score - a.score || b.creeLe.localeCompare(a.creeLe) || a.handle.localeCompare(b.handle));
  }
  return [...parLabel.values()].sort((a, b) =>
    (a.labelId ? 0 : 1) - (b.labelId ? 0 : 1)
    || b.priorite - a.priorite
    || b.propositions.length - a.propositions.length
    || a.nom.localeCompare(b.nom));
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
