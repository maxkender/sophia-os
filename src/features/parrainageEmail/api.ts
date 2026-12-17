import { supabase } from "@/lib/supabase/client";

import type { Filleul, StatutFilleul, StatutFilleulUpwork } from "./BlocParrainer";
import type { LignePaysParrainage } from "./PaysParrainage";

export interface MonParrainage {
  actif: boolean;
  /** 1131 : le bonus du parrain (réglage bonus.parrainage_montant) ; absent avant la migration. */
  bonus?: number;
  ce_mois: number;
  pays: { code: string; ouvert: boolean }[];
  filleuls: (Omit<Filleul, "statut"> & { statut: StatutFilleul })[];
}

export async function lireMonParrainage(): Promise<MonParrainage> {
  const { data, error } = await supabase.rpc("mon_parrainage");
  if (error) throw error;
  return data as MonParrainage;
}

export async function inviterAmi(f: { email: string; prenom: string; pays: string }): Promise<{ attente: boolean }> {
  const { data, error } = await supabase.rpc("parrainage_inviter", { p_email: f.email, p_prenom: f.prenom, p_pays: f.pays, p_accord: true });
  if (error) throw new Error(error.message);
  return { attente: Boolean((data as { attente?: boolean } | null)?.attente) };
}

export async function lirePaysParrainage(): Promise<Omit<LignePaysParrainage, "nom" | "langue">[]> {
  const { data, error } = await supabase.rpc("parrainage_pays_liste");
  if (error) throw error;
  return (data ?? []) as Omit<LignePaysParrainage, "nom" | "langue">[];
}

export async function changerPaysParrainage(pays: string, champ: "envoi_auto" | "recrutement_ouvert", valeur: boolean): Promise<void> {
  const { error } = await supabase.rpc("parrainage_pays_changer", { p_pays: pays, p_champ: champ, p_valeur: valeur });
  if (error) throw error;
}

export interface SuiviParrainage {
  lignes: {
    pays: string; semaine: string; invites: number; emails: number; ouverts: number; cliques: number;
    candidatures: number; actifs: number; bonus_payes: number; cout: number; cout_par_recrue: number | null;
  }[];
  top: { parrain: string; invites: number; actifs: number }[];
}

export async function lireSuiviParrainage(): Promise<SuiviParrainage> {
  const { data, error } = await supabase.rpc("parrainage_suivi");
  if (error) throw error;
  return data as SuiviParrainage;
}

/** « Greece », « Germany » : le nom anglais d'un pays (posteur) ; « Grèce » en français (admin). */
export function nomPays(code: string, langue: "en" | "fr" = "en"): string {
  try {
    return new Intl.DisplayNames([langue], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** 1130 : le parrainage via Upwork, vu par le parrain (visible = ouvert, admin ou testeur). */
export interface MonParrainageUpwork {
  visible: boolean;
  actif: boolean;
  max_mois: number;
  bonus: number;
  ce_mois: number;
  pays: { code: string; ouvert: boolean; attente: boolean; langue: string }[];
  filleuls: { id: string; prenom: string; pays: string; cree_at: string; statut: StatutFilleulUpwork; raison: string | null }[];
}

export async function lireMonParrainageUpwork(): Promise<MonParrainageUpwork | null> {
  const { data, error } = await supabase.rpc("mon_parrainage_upwork");
  // Avant la migration 1130, la fonction n'existe pas : pas de bloc Upwork.
  if (error) return null;
  return data as MonParrainageUpwork;
}

/** 1130 : un seul point d'entrée : Upwork (lien obligatoire) ou email (le flux existant parrainage_inviter). */
export async function refererAmi(f: {
  aUpwork: boolean; lien: string | null; email: string | null; prenom: string; pays: string; langue: string | null; accord: boolean;
}): Promise<{ attente: boolean; canal: "upwork" | "email" }> {
  const { data, error } = await supabase.rpc("parrainage_referer", {
    p_a_upwork: f.aUpwork, p_lien: f.lien, p_email: f.email, p_pays: f.pays, p_langue: f.langue, p_prenom: f.prenom, p_accord: f.accord,
  });
  if (error) throw new Error(error.message);
  const r = (data ?? {}) as { attente?: boolean; canal?: "upwork" | "email" };
  return { attente: Boolean(r.attente), canal: r.canal ?? (f.aUpwork ? "upwork" : "email") };
}
