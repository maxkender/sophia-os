import { lireFantomes } from "@/features/fantomes/api";
import { supabase } from "@/lib/supabase/client";

import type { Qualite } from "./etapes";

/** Ce que seule la base sait pour l'étape d'un compte (0363). */
export interface DonneesEtape {
  tiktokExiste: boolean | null;
  premierJour: string | null;
  dernierPublie: string | null;
  arrete: boolean;
  qualite: Qualite | null;
  /** Fantôme ouvert (1129) : le mercredi du passage ; null sinon. */
  fantomeDepuis: string | null;
}

/** Par compte. La base ne rend à une HM que les comptes de ses posteurs. */
export async function lireEtapesComptes(): Promise<Map<string, DonneesEtape>> {
  // 1/12 : une ligne par compte (1 874 comptes) : l'API en rend 1 000 au plus par requête. Les comptes au-delà
  // n'avaient pas de données et s'affichaient « Account not created ». Lus par pages, dans l'ordre des comptes.
  const PAGE = 1000;
  const data: unknown[] = [];
  for (let de = 0; ; de += PAGE) {
    const { data: lot, error } = await supabase.rpc("etapes_comptes").order("compte_id").range(de, de + PAGE - 1);
    if (error) throw error;
    data.push(...((lot ?? []) as unknown[]));
    if ((lot ?? []).length < PAGE) break;
  }
  type Ligne = {
    compte_id: string;
    tiktok_existe: boolean | null;
    premier_jour: string | null;
    dernier_publie: string | null;
    arrete: boolean | null;
    qualite: Qualite | null;
  };
  const parCompte = new Map<string, DonneesEtape>(
    ((data ?? []) as Ligne[]).map((l) => [
      l.compte_id,
      {
        tiktokExiste: l.tiktok_existe,
        premierJour: l.premier_jour,
        dernierPublie: l.dernier_publie,
        arrete: Boolean(l.arrete),
        qualite: l.qualite,
        fantomeDepuis: null,
      },
    ]),
  );
  // 1132 : les fantômes (étape « Ghost »). Sans la liste (droits, migration absente) : comme avant.
  const fantomes = await lireFantomes().catch(() => new Map());
  for (const f of fantomes.values()) {
    const d = parCompte.get(f.compteId);
    if (d) d.fantomeDepuis = f.depuis;
    else
      parCompte.set(f.compteId, {
        tiktokExiste: null,
        premierJour: null,
        dernierPublie: null,
        arrete: false,
        qualite: null,
        fantomeDepuis: f.depuis,
      });
  }
  return parCompte;
}

/**
 * 1/12 : les posteurs qui ont au moins un post publié avec un lien (filtre « Only posters who have already posted »
 * de la page Posters). Un seul tableau, jamais coupé à 1 000.
 */
export async function lirePosteursAyantPublie(): Promise<Set<string>> {
  const { data, error } = await supabase.rpc("posteurs_ont_publie");
  if (error) throw error;
  return new Set(((data ?? []) as string[]).map(String));
}
