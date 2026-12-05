import { supabase } from "@/lib/supabase/client";

import type { ActivitePosteur, StatutMellow } from "./analyse";

interface LigneRpc {
  poster_id: string;
  posts_7: number | null;
  posts_14: number | null;
  posts_28: number | null;
  dernier_publie: string | null;
  vues_mediane_28: number | null;
  vues_28: number | string | null;
  posts_mesures_28: number | null;
  mellow_statut: StatutMellow | null;
  vendredi_lundi: string | null;
  vendredi_categories: string[] | null;
  vendredi_decisions: string[] | null;
}

/**
 * L'activité de chaque posteur (0962, admin) : posts publiés sur 7/14/28 jours, médiane des vues sur 28 jours,
 * statut Mellow, dernière liste du vendredi. ~2 000 posteurs : lus par pages de 500 (l'API coupe à 1 000 lignes),
 * dans l'ordre des posteurs, pour qu'aucun ne manque.
 */
export async function lireActivitePosteurs(): Promise<Map<string, ActivitePosteur>> {
  const PAGE = 500;
  const lignes: LigneRpc[] = [];
  for (let de = 0; ; de += PAGE) {
    const { data, error } = await supabase.rpc("posteurs_analyse").order("poster_id").range(de, de + PAGE - 1);
    if (error) throw error;
    const lot = (data ?? []) as LigneRpc[];
    lignes.push(...lot);
    if (lot.length < PAGE) break;
  }
  return new Map(
    lignes.map((l) => [
      l.poster_id,
      {
        posts7: l.posts_7 ?? 0,
        posts14: l.posts_14 ?? 0,
        posts28: l.posts_28 ?? 0,
        dernierPublie: l.dernier_publie,
        vuesMediane28: l.vues_mediane_28 == null ? null : Number(l.vues_mediane_28),
        // bigint : PostgREST peut le rendre en chaîne.
        vues28: Number(l.vues_28 ?? 0),
        postsMesures28: l.posts_mesures_28 ?? 0,
        mellow: l.mellow_statut,
        vendrediLundi: l.vendredi_lundi,
        vendrediCategories: l.vendredi_categories ?? [],
        vendrediDecisions: l.vendredi_decisions ?? [],
      },
    ]),
  );
}
