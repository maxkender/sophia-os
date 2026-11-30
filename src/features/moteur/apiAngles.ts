/**
 * Angles de placement (`angles_placement`, migration 0285) : plusieurs par
 * label × application, chacun ACTIF (au plus un par paire : ajouté au prompt
 * de placement partout) ou en TEST (lu seulement par le test à blanc
 * « contenus », une variante par angle pour comparer). Écriture admin (RLS).
 */
import { supabase } from "@/lib/supabase/client";

import { ANGLE_LONGUEUR_MAX, normaliserAngle } from "./multiapp/angles";

export type StatutAngle = "test" | "actif";

export interface AnglePlacement {
  id: string;
  label_id: string;
  application_id: string;
  texte: string;
  statut: StatutAngle;
  created_at: string;
  updated_at: string;
}

const COLONNES = "id, label_id, application_id, texte, statut, created_at, updated_at";

function texteValide(texte: string): string {
  const propre = normaliserAngle(texte);
  if (!propre) throw new Error("Angle vide.");
  if (propre.length > ANGLE_LONGUEUR_MAX) throw new Error(`Angle trop long : ${ANGLE_LONGUEUR_MAX} caractères au plus.`);
  return propre;
}

/** Tous les angles (table de quelques dizaines de lignes), du plus ancien au plus récent. */
export async function listerAnglesPlacement(): Promise<AnglePlacement[]> {
  const { data, error } = await supabase
    .from("angles_placement")
    .select(COLONNES)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data ?? []) as AnglePlacement[];
}

/**
 * Active un angle : l'actif précédent de la paire repasse en test, dans la
 * même transaction (fonction `activer_angle_placement`).
 */
export async function activerAnglePlacement(id: string): Promise<void> {
  const { error } = await supabase.rpc("activer_angle_placement", { p_id: id });
  if (error) throw error;
}

/**
 * Nouvel angle, en test ou directement actif, en UNE transaction (fonction
 * `ajouter_angle_placement`) : actif, l'actif précédent de la paire repasse en
 * test ; un échec n'ajoute rien.
 */
export async function creerAnglePlacement(
  labelId: string,
  applicationId: string,
  texte: string,
  statut: StatutAngle,
): Promise<void> {
  const { error } = await supabase.rpc("ajouter_angle_placement", {
    p_label_id: labelId,
    p_application_id: applicationId,
    p_texte: texteValide(texte),
    p_actif: statut === "actif",
  });
  if (error) throw error;
}

export async function modifierTexteAngle(id: string, texte: string): Promise<void> {
  const { error } = await supabase
    .from("angles_placement")
    .update({ texte: texteValide(texte), updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
}

/** L'angle ne sert plus la nuit : il reste, en test. */
export async function passerAngleEnTest(id: string): Promise<void> {
  const { error } = await supabase
    .from("angles_placement")
    .update({ statut: "test", updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
}

export async function supprimerAnglePlacement(id: string): Promise<void> {
  const { error } = await supabase.from("angles_placement").delete().eq("id", id);
  if (error) throw error;
}

/**
 * Les labels dont un podz livre des slides finies (voie 2 de `labels_100_podz`) : l'OS n'y place pas l'appli, donc
 * aucun angle de placement n'y est lu. La page Labels s'en sert pour ne pas y afficher « angles missing ».
 */
export async function listerLabelsSlidesFinies(): Promise<string[]> {
  const { data, error } = await supabase.from("labels_100_podz").select("label_id, voie").eq("voie", 2);
  if (error) throw error;
  return (data ?? []).map((l) => (l as { label_id: string }).label_id);
}

/**
 * Les labels 100 % podz (`labels_100_podz`) : tout leur stock vient d'un podz, aucune source active. `voie` 2 : le
 * podz livre des slides finies (l'OS n'y place pas l'appli) ; 1 : il livre du texte, que l'OS traduit et place.
 */
export async function listerLabels100Podz(): Promise<Array<{ label_id: string; voie: number }>> {
  const { data, error } = await supabase.from("labels_100_podz").select("label_id, voie");
  if (error) throw error;
  return (data ?? []).map((l) => ({ label_id: String((l as { label_id: string }).label_id), voie: Number((l as { voie: number }).voie) }));
}

/**
 * Les podz rattachés à un label (`pods`), pour dire sur la page Labels qu'un label « normal » (avec des sources) a
 * aussi du stock écrit par un podz (alpha_male et son podz « Originaux alpha_male »).
 */
export async function listerPodzDesLabels(): Promise<Array<{ label_id: string; nom: string; actif: boolean }>> {
  const { data, error } = await supabase.from("pods").select("label_id, nom, actif").not("label_id", "is", null);
  if (error) throw error;
  return (data ?? []).map((p) => {
    const l = p as { label_id: string; nom: string | null; actif: boolean | null };
    return { label_id: l.label_id, nom: l.nom ?? "", actif: l.actif !== false };
  });
}
