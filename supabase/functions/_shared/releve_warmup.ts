/**
 * 10/12 : le relevé du warm-up (8 h et 20 h, Paris) en plusieurs passages.
 *
 * Avant : un seul appel lisait toute la liste (702 comptes le 09/12, chacun lu
 * deux fois) et n'enregistrait qu'à la fin. Au-delà de 150 s la passerelle
 * coupait la fonction (504 IDLE_TIMEOUT) : rien n'était enregistré, et le
 * compteur du dashboard restait sur le relevé pris au clic « Start warmup »
 * (0 follow). Maintenant : chaque lot est enregistré tout de suite, un passage
 * s'arrête avant la limite, et le passage suivant (toutes les 10 min) reprend
 * les comptes pas encore relevés.
 */

export interface CompteARelever {
  compte_id: string;
  handle: string;
}

export interface ProfilLu {
  existe: boolean | null;
  creeLe: string | null;
  abonnements: number | null;
  likes: number | null;
  abonnes: number | null;
  videos: number | null;
  erreur: string | null;
}

export interface LigneReleve {
  compte_id: string;
  handle: string;
  existe: boolean | null;
  cree_tiktok_at: string | null;
  abonnements: number | null;
  likes: number | null;
  abonnes: number | null;
  videos: number | null;
  erreur: string | null;
}

export interface BilanReleve {
  ok: true;
  comptes: number;
  existent: number;
  introuvables: number;
  illisibles: number;
  deja: number;
  restants: number;
}

/** Les comptes à lire dans ce passage : ceux qui n'ont pas de relevé récent. */
export function comptesAReleverCePassage(comptes: CompteARelever[], dejaLus: Set<string>): CompteARelever[] {
  const vus = new Set<string>();
  return comptes.filter((c) => {
    if (dejaLus.has(c.compte_id) || vus.has(c.compte_id)) return false;
    vus.add(c.compte_id);
    return true;
  });
}

export function ligneDeReleve(c: CompteARelever, p: ProfilLu): LigneReleve {
  return {
    compte_id: c.compte_id,
    handle: c.handle,
    existe: p.existe,
    cree_tiktok_at: p.creeLe,
    abonnements: p.abonnements,
    likes: p.likes,
    abonnes: p.abonnes,
    videos: p.videos,
    erreur: p.erreur,
  };
}

/**
 * Lit les comptes par lots de `parallele`, enregistre chaque lot dès qu'il est
 * lu, et s'arrête quand `budgetMs` est dépassé (le reste attend le passage
 * suivant).
 */
export async function releverParLots(opts: {
  comptes: CompteARelever[];
  dejaLus: Set<string>;
  lire: (handle: string) => Promise<ProfilLu>;
  enregistrer: (lignes: LigneReleve[]) => Promise<void>;
  parallele: number;
  budgetMs: number;
  maintenant?: () => number;
}): Promise<BilanReleve> {
  const horloge = opts.maintenant ?? (() => Date.now());
  const debut = horloge();
  const liste = comptesAReleverCePassage(opts.comptes, opts.dejaLus);
  const bilan: BilanReleve = { ok: true, comptes: 0, existent: 0, introuvables: 0, illisibles: 0, deja: opts.comptes.length - liste.length, restants: 0 };
  const pas = Math.max(1, opts.parallele);
  for (let i = 0; i < liste.length; i += pas) {
    if (horloge() - debut > opts.budgetMs) {
      bilan.restants = liste.length - i;
      break;
    }
    const lot = liste.slice(i, i + pas);
    const profils = await Promise.all(lot.map((c) => opts.lire(c.handle)));
    const lignes = lot.map((c, k) => ligneDeReleve(c, profils[k]!));
    await opts.enregistrer(lignes);
    bilan.comptes += lignes.length;
    for (const l of lignes) {
      if (l.existe === true) bilan.existent++;
      else if (l.existe === false) bilan.introuvables++;
      else bilan.illisibles++;
    }
  }
  return bilan;
}
