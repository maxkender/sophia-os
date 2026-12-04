import { supabase } from "@/lib/supabase/client";
import { fuseauPays } from "@/features/moteur/echeancePublication";

/**
 * 04/12 (Max) : plus de « Start Tuesday ». Le posteur qui se connecte le LUNDI
 * de sa cohorte (heure de son pays) sans compte TikTok (Start warmup jamais
 * cliqué, compte absent ou introuvable) passe au lundi suivant, par le chemin Postpone existant
 * (`debut_lundi_sans_tiktok`, 0950, qui refait les mêmes contrôles en base).
 * Ici : la règle sans réseau (testée), qui décide si l'appel vaut la peine.
 */
export interface EtatLundi {
  cohorteLundi: string | null;
  /** Le pays du 1er compte perso (son fuseau) ; absent : le fuseau par défaut (Honolulu, comme la base). */
  pays: string | null;
  warmupStartedAt: string | null;
  /** upwork | ruul | mellow ; Ruul et Mellow ont leur propre parcours. */
  canalPaie?: string | null;
  /** Déjà un post publié avec lien : jamais reporté. */
  aPublie?: boolean;
  /**
   * Le dernier relevé fiable (mon_warmup : « introuvable » seulement lu par la page ET Apify). Compte trouvé :
   * pas de report, il clique Start warmup et ses posts arrivent dès mardi. Inconnu : la base tranche
   * (pas de compte ni de @ → report ; un @ pas encore lu → pas de report).
   */
  compteExiste?: boolean | null;
}

/**
 * Le jour (AAAA-MM-JJ) dans le fuseau du pays du posteur. Sans pays : le défaut existant (FUSEAU_PAR_DEFAUT,
 * Pacific/Honolulu), le même que `fuseau_pays` en base.
 */
export function jourLocal(maintenant: Date, pays: string | null): string {
  const fuseau = fuseauPays(pays);
  return new Intl.DateTimeFormat("en-CA", { timeZone: fuseau, year: "numeric", month: "2-digit", day: "2-digit" }).format(maintenant);
}

export function doitReporterLundi(e: EtatLundi, maintenant: Date): boolean {
  if (!e.cohorteLundi) return false;
  if (e.canalPaie === "ruul" || e.canalPaie === "mellow") return false;
  if (e.warmupStartedAt || e.aPublie || e.compteExiste === true) return false;
  return jourLocal(maintenant, e.pays) === e.cohorteLundi;
}

export interface ReportLundi {
  reporte: boolean;
  nouveau_lundi?: string;
  compte_existe?: boolean;
}

export async function reporterLundiSansTiktok(): Promise<ReportLundi> {
  const { data, error } = await supabase.rpc("debut_lundi_sans_tiktok");
  if (error) throw error;
  return (data ?? { reporte: false }) as ReportLundi;
}
