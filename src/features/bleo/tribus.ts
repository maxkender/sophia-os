// BLEO — tribus de labels et sens fermés (migration 1098), réglés sur /admin/bleo/tribus.
// Une tribu groupe des labels qui se passent leurs patates chaudes, d'une appli ou cross-app (1100) ; un sens
// fermé (source → receveur) interdit aux comptes du receveur de poster les contenus de la source.
// Rien ne lit encore ces tables : la réservation des patates reste dans le label du contenu.

import { supabase } from "@/lib/supabase/client";

export interface Tribu {
  id: string;
  nom: string;
  /** L'appli de la tribu ; null = cross-app (1100), ouverte aux labels de toutes les applis. */
  application_id: string | null;
  active: boolean;
  /** L'emoji qui représente la tribu (1099) ; null = aucun. */
  emoji: string | null;
  note: string | null;
  cree_le: string;
  modifie_le: string;
}

/** Un label tel que la page le montre (`bleo_tribus_labels()`). */
export interface LabelTribu {
  label_id: string;
  nom: string;
  slug: string;
  genre: string | null;
  applications: string[];
  comptes: number;
  langues: number;
  podz_100: boolean;
  palier_podz: number | null;
  tribu_id: string | null;
  envoie: boolean;
  /** null = automatique (non si le label est 100 % podz). */
  recoit: boolean | null;
  recoit_effectif: boolean;
}

export interface Fermeture {
  label_source_id: string;
  label_receveur_id: string;
  raison: string | null;
  cree_le: string;
}

export interface Application {
  id: string;
  slug: string;
  nom: string;
  actif: boolean;
}

export const CLE_TRIBUS = ["bleo", "tribus"] as const;

export async function listerTribus(): Promise<Tribu[]> {
  const { data, error } = await supabase
    .from("bleo_tribus")
    .select("id, nom, application_id, active, emoji, note, cree_le, modifie_le")
    .order("nom", { ascending: true });
  if (error) throw error;
  return (data ?? []) as Tribu[];
}

export async function listerLabelsTribus(): Promise<LabelTribu[]> {
  const { data, error } = await supabase.rpc("bleo_tribus_labels");
  if (error) throw error;
  return (data ?? []) as LabelTribu[];
}

export async function listerFermetures(): Promise<Fermeture[]> {
  const { data, error } = await supabase
    .from("bleo_label_fermetures")
    .select("label_source_id, label_receveur_id, raison, cree_le")
    .order("cree_le", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Fermeture[];
}

export async function listerApplications(): Promise<Application[]> {
  const { data, error } = await supabase.from("applications").select("id, slug, nom, actif").order("nom", { ascending: true });
  if (error) throw error;
  return (data ?? []) as Application[];
}

export async function creerTribu(nom: string, applicationId: string | null, emoji: string | null = null): Promise<void> {
  const { error } = await supabase.from("bleo_tribus").insert({ nom: nom.trim(), application_id: applicationId, emoji });
  if (error) throw error;
}

export async function modifierTribu(id: string, changement: Partial<Pick<Tribu, "nom" | "active" | "emoji" | "application_id">>): Promise<void> {
  const { error } = await supabase.from("bleo_tribus").update(changement).eq("id", id);
  if (error) throw error;
}

/** Supprime la tribu ; ses labels repassent hors tribu (cascade). Les sens fermés restent. */
export async function supprimerTribu(id: string): Promise<void> {
  const { error } = await supabase.from("bleo_tribus").delete().eq("id", id);
  if (error) throw error;
}

/** Met le label dans la tribu ; s'il était dans une autre, il la quitte (un label, une tribu). */
export async function mettreLabelDansTribu(labelId: string, tribuId: string): Promise<void> {
  const { error } = await supabase
    .from("bleo_tribu_labels")
    .upsert({ label_id: labelId, tribu_id: tribuId }, { onConflict: "label_id" });
  if (error) throw error;
}

export async function retirerLabelDeTribu(labelId: string): Promise<void> {
  const { error } = await supabase.from("bleo_tribu_labels").delete().eq("label_id", labelId);
  if (error) throw error;
}

export async function reglerLabelTribu(labelId: string, changement: { envoie?: boolean; recoit?: boolean | null }): Promise<void> {
  const { error } = await supabase.from("bleo_tribu_labels").update(changement).eq("label_id", labelId);
  if (error) throw error;
}

export async function fermerSens(sourceId: string, receveurId: string, raison: string | null): Promise<void> {
  const { error } = await supabase
    .from("bleo_label_fermetures")
    .upsert(
      { label_source_id: sourceId, label_receveur_id: receveurId, raison: raison?.trim() || null },
      { onConflict: "label_source_id,label_receveur_id" },
    );
  if (error) throw error;
}

export async function rouvrirSens(sourceId: string, receveurId: string): Promise<void> {
  const { error } = await supabase
    .from("bleo_label_fermetures")
    .delete()
    .eq("label_source_id", sourceId)
    .eq("label_receveur_id", receveurId);
  if (error) throw error;
}

/** Un label entre dans une tribu cross-app (appli null), ou dans une tribu d'une appli qu'il sert. */
export function entreDansTribu(label: Pick<LabelTribu, "applications">, appliSlug: string | null): boolean {
  return appliSlug == null || label.applications.includes(appliSlug);
}

/** Des emojis proposés pour une tribu ; on peut aussi en taper un autre. */
export const EMOJIS_TRIBU = [
  "🧠", "💪", "🏋️", "🏃", "🧘", "🥗", "🍎", "🌿", "🌸", "✨", "💄", "👑",
  "🦁", "🐺", "🗿", "🔥", "⚡", "🎯", "📚", "🎓", "🎨", "🖼️", "🌙", "💎",
] as const;

/**
 * L'emoji saisi, nettoyé : vide → null ; sinon il doit contenir un pictogramme (ou un drapeau) et
 * tenir en 16 caractères, comme la contrainte de la base. Renvoie undefined s'il n'est pas valable.
 */
export function nettoyerEmoji(saisie: string): string | null | undefined {
  const e = saisie.trim();
  if (e === "") return null;
  if (e.length > 16 || !/\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(e)) return undefined;
  return e;
}

/** Le nom d'une tribu précédé de son emoji, pour les listes. */
export function nomAvecEmoji(tribu: Pick<Tribu, "nom" | "emoji">): string {
  return tribu.emoji ? `${tribu.emoji} ${tribu.nom}` : tribu.nom;
}

/** L'état d'un sens « contenu de source → posté par les comptes de receveur » dans une tribu. */
export type EtatSens = "meme" | "ferme" | "pas_envoie" | "pas_recoit" | "ouvert";

export function cleSens(sourceId: string, receveurId: string): string {
  return `${sourceId}>${receveurId}`;
}

/**
 * Un sens fermé l'emporte sur tout (il reste fermé même si les réglages changent) ; ensuite, la
 * source doit envoyer et le receveur recevoir (réception effective : auto = non si 100 % podz).
 */
export function etatSens(source: LabelTribu, receveur: LabelTribu, fermes: ReadonlySet<string>): EtatSens {
  if (source.label_id === receveur.label_id) return "meme";
  if (fermes.has(cleSens(source.label_id, receveur.label_id))) return "ferme";
  if (!source.envoie) return "pas_envoie";
  if (!receveur.recoit_effectif) return "pas_recoit";
  return "ouvert";
}

/** Les sens ouverts d'une tribu : combien de paires (source, receveur) peuvent se passer une patate. */
export function sensOuverts(labels: LabelTribu[], fermes: ReadonlySet<string>): number {
  let n = 0;
  for (const s of labels) for (const r of labels) if (etatSens(s, r, fermes) === "ouvert") n += 1;
  return n;
}
