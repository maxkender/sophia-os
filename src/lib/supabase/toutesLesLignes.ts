/**
 * 30/11 : la base (PostgREST) rend 1 000 lignes au plus par requête, même avec `.limit(2000)`. Au-delà (1 793
 * profils, 1 874 comptes ce jour-là), une lecture d'un seul coup n'en voit qu'une partie, sans erreur : la page
 * Posters montrait 9 posteurs italiens au lieu de 64. On lit donc page par page, dans un ordre stable (la requête
 * doit trier sur une clé unique en dernier, ex. `.order("id")`), jusqu'à une page incomplète. Erreur remontée.
 */
export async function toutesLesLignes<T>(
  requete: (de: number, a: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
  taille = 1000,
): Promise<T[]> {
  const tout: T[] = [];
  for (let de = 0; ; de += taille) {
    const { data, error } = await requete(de, de + taille - 1);
    if (error) throw error;
    const lot = data ?? [];
    tout.push(...lot);
    if (lot.length < taille) return tout;
  }
}

/** Ids par paquets : `.in(...)` va dans l'URL, qui a une taille maximale (80 à 200 uuid par requête). */
export function parPaquets<T>(items: readonly T[], taille: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += taille) out.push(items.slice(i, i + taille));
  return out;
}

/**
 * Valeurs distinctes d'une colonne, de la plus grande à la plus petite, sans tout lire : une petite requête par
 * valeur (« la plus grande valeur < la précédente », `.limit(1)`), jusqu'à `max` valeurs. Pour une liste de jours
 * sur une table de dizaines de milliers de lignes, où `.select("jour").limit(2000)` s'arrêtait à 1 000 lignes,
 * soit à peine les deux derniers jours.
 */
export async function valeursDistinctesDecroissantes(
  plusGrandeAvant: (borne: string | null) => PromiseLike<{ data: string | null; error: unknown }>,
  max: number,
): Promise<string[]> {
  const out: string[] = [];
  let borne: string | null = null;
  while (out.length < max) {
    const { data, error } = await plusGrandeAvant(borne);
    if (error) throw error;
    if (data == null || (borne !== null && data >= borne)) return out;
    out.push(data);
    borne = data;
  }
  return out;
}
