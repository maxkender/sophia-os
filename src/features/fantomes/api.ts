import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/lib/supabase/client";

/**
 * Les fantômes (1129, Adrien le 17/12 : « inactif c'est genre un fantôme ») : des comptes passés inactifs le
 * mercredi soir parce qu'ils n'ont jamais rien publié. Mis de côté (plus de posts, hors des pods et des stats), mais
 * contrat ouvert : ils peuvent revenir (réactivation automatique ou à la main) ou être coupés au Kill du samedi.
 * Pas dans l'Archive : l'OS les montre grisés, avec l'icône fantôme.
 */
export type RegleFantome = "assigne_sans_post" | "jamais_demarre";

export interface Fantome {
  compteId: string;
  posterId: string | null;
  /** A : a reçu des posts sans en publier aucun ; B : n'a jamais reçu de post. */
  regle: RegleFantome;
  /** Le mercredi du passage (AAAA-MM-JJ). */
  depuis: string;
}

/** Les fantômes ouverts, par compte (comptes_fantomes, 1132 ; staff seulement). */
export async function lireFantomes(): Promise<Map<string, Fantome>> {
  const PAGE = 1000;
  const lignes: Array<{ compte_id: string; poster_id: string | null; regle: RegleFantome; depuis: string }> = [];
  for (let de = 0; ; de += PAGE) {
    const { data, error } = await supabase.rpc("comptes_fantomes").order("compte_id").range(de, de + PAGE - 1);
    if (error) throw error;
    const lot = (data ?? []) as typeof lignes;
    lignes.push(...lot);
    if (lot.length < PAGE) break;
  }
  return new Map(
    lignes.map((l) => [l.compte_id, { compteId: l.compte_id, posterId: l.poster_id, regle: l.regle, depuis: l.depuis }]),
  );
}

const AUCUN: ReadonlyMap<string, Fantome> = new Map();

/**
 * Les fantômes, partagés par toutes les pages (même clé). En erreur (droits, migration absente) : aucun, et l'OS
 * montre ces comptes comme avant (inactifs).
 */
export function useFantomes(): ReadonlyMap<string, Fantome> {
  const q = useQuery({
    queryKey: ["comptes-fantomes"],
    queryFn: () => lireFantomes().catch(() => new Map<string, Fantome>()),
    staleTime: 5 * 60_000,
  });
  return q.data ?? AUCUN;
}

/** Une ligne de compte fantôme : grisée (le badge garde l'icône lisible). */
export const CLASSE_FANTOME = "opacity-60 grayscale";

export type IssueRevenir = { ok: true; deja?: boolean } | { ok: false; error: string };

/**
 * Le posteur remet son compte fantôme en route (1136, `fantome_revenir`) : « I'm here, sorry, I can start ». Le
 * compte redevient actif ; il reçoit des posts au tirage suivant. Refusé pour un compte coupé au Kill du samedi.
 */
export async function fantomeRevenir(compteId: string): Promise<IssueRevenir> {
  const { data, error } = await supabase.rpc("fantome_revenir", { p_compte: compteId, p_raison: "posteur_revenu" });
  if (error) throw error;
  const r = (data ?? {}) as { ok?: boolean; deja?: boolean; error?: string };
  return r.ok === false ? { ok: false, error: String(r.error ?? "erreur") } : { ok: true, ...(r.deja ? { deja: true } : {}) };
}
