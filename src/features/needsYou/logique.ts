import type { CasNeedsYou, Categorie } from "./api";

/** U5 : ce qui bloque lundi ou la paie d'abord, puis le plus ancien. */
export function trier(cas: CasNeedsYou[]): CasNeedsYou[] {
  return [...cas].sort((a, b) => a.rang - b.rang || new Date(a.cree_at).getTime() - new Date(b.cree_at).getTime());
}

export function parCategorie(cas: CasNeedsYou[]): Record<Categorie, number> {
  const r: Record<Categorie, number> = { pas_pu_repondre: 0, bloque: 0, pas_sur: 0, a_la_main: 0 };
  for (const c of cas) r[c.categorie]++;
  return r;
}
