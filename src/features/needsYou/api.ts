import { invoke } from "@/features/moteur/api";
import { supabase } from "@/lib/supabase/client";

/**
 * Prompt 21, partie U : « Needs you » (devenu Problèmes). Restent le résumé de
 * Vue d'ensemble (needs_you(), 0419) et le relevé d'un handle corrigé par ckd
 * (releve_compte), utilisé par les cartes Problèmes et le check warm-up.
 */
export type Categorie = "pas_pu_repondre" | "bloque" | "pas_sur" | "a_la_main";
export type Urgence = "lundi" | "paie" | "kill" | "rien";

export const CATEGORIES: readonly Categorie[] = ["pas_pu_repondre", "bloque", "pas_sur", "a_la_main"];

export interface CasNeedsYou {
  cle: string;
  categorie: Categorie;
  type: string;
  poster_id: string | null;
  nom: string | null;
  cohorte: string | null;
  hm: string | null;
  pays: string | null;
  vu: string | null;
  pense: string | null;
  confiance: number | null;
  urgence: Urgence;
  rang: number;
  cree_at: string;
  actions: string[];
  ref: string | null;
  lien: string | null;
  valeur: string | null;
  compteur: number;
  contestation: boolean;
}

export async function lireNeedsYou(): Promise<CasNeedsYou[]> {
  const { data, error } = await supabase.rpc("needs_you");
  if (error) throw error;
  return ((data ?? []) as CasNeedsYou[]).map((c) => ({ ...c, confiance: c.confiance === null ? null : Number(c.confiance) }));
}

/** Un handle corrigé est relevé tout de suite (la recrue avance au relevé). */
export async function releverCompte(compteId: string): Promise<{ existe: boolean | null }> {
  const r = await invoke<{ ok: boolean; existe?: boolean | null; error?: string }>("ckd", { action: "releve_compte", compte_id: compteId });
  if (!r.ok) throw new Error(r.error ?? "relevé impossible");
  return { existe: r.existe ?? null };
}
