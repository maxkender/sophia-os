import { supabase } from "@/lib/supabase/client";

export interface Annonce {
  id: string;
  texte: string;
  cree_at: string;
}

export async function lireAnnonces(): Promise<Annonce[]> {
  const { data, error } = await supabase.rpc("mes_annonces");
  if (error) throw error;
  return (data ?? []) as Annonce[];
}

/** 04/12 (0947) : l'annonce qui demande une réponse (« You haven't posted this week »), une à la fois. */
export async function lireAnnonceReponse(): Promise<Annonce | null> {
  const { data, error } = await supabase.rpc("mes_annonces_reponse");
  if (error) throw error;
  return ((data ?? []) as Annonce[])[0] ?? null;
}

export async function repondreAnnonce(id: string, texte: string): Promise<void> {
  const { error } = await supabase.rpc("annonce_repondre", { p_id: id, p_texte: texte });
  if (error) throw error;
}

export async function annonceVue(id: string): Promise<void> {
  const { error } = await supabase.rpc("annonce_vue", { p_id: id });
  if (error) throw error;
}
