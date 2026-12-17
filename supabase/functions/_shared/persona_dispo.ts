/**
 * 16/12 : un @ n'est donné qu'une fois sa page TikTok lue. Avant, il n'était
 * comparé qu'à nos propres comptes, et les recrues trouvaient le @ déjà pris
 * sur TikTok (seules 19 % ont pu garder le @ des comptes créés depuis le 08/12).
 *
 * La page (`profil_tiktok.ts`) dit « existe » (pris), « introuvable » (libre)
 * ou rien du tout quand TikTok bloque la lecture. Testé le 16/12 depuis
 * Supabase : 20 @ connus pour être pris, aucun dit libre à tort ; 10 @
 * inventés, tous libres. TikTok bloque après une rafale de lectures, quelques
 * minutes.
 *
 * Donc : on tire une identité et on lit la page de son @.
 *  - introuvable : le @ est libre, on le donne ;
 *  - pris : on tire une autre identité (au plus `ESSAIS_DISPO` lectures) ;
 *  - illisible : TikTok bloque, les lectures suivantes le seraient aussi. On
 *    donne ce @ sans relire : il fait au moins 10 caractères, avec des
 *    chiffres sous 13 (`persona_handle.ts`), il est presque toujours libre.
 * Sans réseau dans les tests : `lire` est remplaçable.
 */
import { racineHandle } from "./persona_identite.ts";

export interface Identite {
  handle: string;
  nom: string;
  bio: string;
}

/** Ce que la lecture d'une page dit d'un @ : true = pris, false = libre, null = on ne sait pas. */
export type LirePage = (handle: string) => Promise<{ existe: boolean | null }>;

export type StatutDispo = "libre" | "illisible" | "tous_pris" | "delai";

export const ESSAIS_DISPO = 4;
/** Au-delà, on donne le @ en cours sans le lire : la création d'un compte ne doit pas traîner. */
export const BUDGET_DISPO_MS = 15_000;

/**
 * Une identité dont le @ est libre sur TikTok, si la page le dit.
 * `tirer` reçoit les racines déjà vues prises sur TikTok, à éviter.
 */
export async function identiteLibreSurTiktok(
  tirer: (exclues: ReadonlySet<string>) => Identite,
  lire: LirePage,
  options: { essais?: number; budgetMs?: number; maintenant?: () => number } = {},
): Promise<{ identite: Identite; statut: StatutDispo; lectures: number; pris: string[] }> {
  const essais = options.essais ?? ESSAIS_DISPO;
  const budgetMs = options.budgetMs ?? BUDGET_DISPO_MS;
  const maintenant = options.maintenant ?? Date.now;
  const debut = maintenant();
  const exclues = new Set<string>();
  const pris: string[] = [];
  let lectures = 0;
  for (let essai = 0; essai < essais; essai += 1) {
    const identite = tirer(exclues);
    if (maintenant() - debut > budgetMs) return { identite, statut: "delai", lectures, pris };
    let existe: boolean | null;
    try {
      existe = (await lire(identite.handle)).existe;
    } catch {
      existe = null;
    }
    lectures += 1;
    if (existe === false) return { identite, statut: "libre", lectures, pris };
    if (existe === null) return { identite, statut: "illisible", lectures, pris };
    pris.push(identite.handle);
    exclues.add(racineHandle(identite.handle));
  }
  // Tous pris (jamais vu avec des @ longs) : un dernier tirage, sans le lire.
  return { identite: tirer(exclues), statut: "tous_pris", lectures, pris };
}
