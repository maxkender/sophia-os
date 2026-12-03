/**
 * 2/12 (Max) : les posteurs payés par Ruul (profiles.canal_paie = 'ruul') sont payés toutes les N semaines (Ruul
 * demande au moins 50 € par paiement). Deux RPC : le rythme du posteur connecté (null : pas payé par Ruul) et
 * l'estimation pour un nouveau posteur (null : inconnu).
 */
import { supabase } from "@/lib/supabase/client";

export type EtatSemaineRuul = "validee" | "non_validee" | "en_cours" | "a_venir";

export interface CompteSemaineRuul {
  handle: string;
  faits: number;
  objectif: number;
}

export interface SemaineRuul {
  /** Lundi de la semaine (AAAA-MM-JJ). */
  semaine: string;
  /** Dimanche de la semaine (AAAA-MM-JJ). */
  fin: string;
  etat: EtatSemaineRuul;
  /** $ validés pour la semaine (null tant qu'elle n'est pas comptée). */
  montant: number | null;
  comptes: CompteSemaineRuul[];
}

export interface MonRythmeRuul {
  minimum_eur: number;
  minimum_usd: number;
  /** Tarif par compte et par semaine, en $. */
  tarif: number;
  /** Comptes TikTok actifs. */
  comptes: number;
  /** tarif × comptes, en $. */
  gain_semaine: number;
  /** Semaines par paiement. */
  rythme: number;
  periode_debut: string;
  periode_fin: string;
  prochain_paiement: string;
  /** $ attendus au prochain paiement si toutes les semaines sont validées (bonus en attente compris). */
  montant_prevu: number;
  /** $ déjà validés dans la période. */
  cumul_valide: number;
  bonus_en_attente: number;
  semaines: SemaineRuul[];
}

export interface RythmeRuulEstime {
  minimum_eur: number;
  gain_semaine: number;
  rythme: number;
  premier_paiement_estime: string | null;
}

export async function lireMonRythmeRuul(): Promise<MonRythmeRuul | null> {
  const { data, error } = await supabase.rpc("mon_rythme_ruul");
  if (error) throw new Error(error.message);
  return (data ?? null) as MonRythmeRuul | null;
}

export async function lireRythmeRuulEstime(comptes = 1): Promise<RythmeRuulEstime | null> {
  const { data, error } = await supabase.rpc("ruul_rythme_estime", { p_comptes: comptes });
  if (error) throw new Error(error.message);
  return (data ?? null) as RythmeRuulEstime | null;
}
