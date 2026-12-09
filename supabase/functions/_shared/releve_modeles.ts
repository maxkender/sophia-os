/**
 * 1020 (8/12, Max) : le relevé d'un compte modèle de podz, fait par l'OS dès que le compte est ajouté
 * (`podz_modele` le met dans `podz_releves_modeles`). Ici, la partie sans base : le corps du run Apify, la
 * conversion d'un post Apify en ligne de `podz_posts_modeles` (comme `pods/manifestes.mjs`, `versPost`), et ce
 * qu'il faut faire d'un run selon son statut. Le passage lui-même (base, Apify) : `pods/releves_modeles.ts`.
 */

export const ACTEUR_RELEVE = "clockworks~tiktok-scraper";
/** Tout le compte, comme le relevé complet du script (`--complet`, 1 000 posts au plus). */
export const POSTS_PAR_COMPTE = 1000;
export const ESSAIS_MAX = 3;
/** Un run plus long que ça est abandonné (le script attend 90 min). */
export const DUREE_MAX_MIN = 90;
/** Un relevé pris (`en_cours`) sans run depuis ce temps : le passage qui le lançait est tombé, on le reprend. */
export const LANCEMENT_PERDU_MIN = 5;
export const SEUIL_PROUVE = 10_000;

/** Un compte comme la base l'écrit : sans @, en minuscules. */
export const pseudoTiktok = (s: unknown): string => String(s ?? "").trim().replace(/^@+/, "").toLowerCase();

/** Le corps du run : les posts du profil, sans image, vidéo, couverture ni sous-titre (facturé au post rendu). */
export function corpsRun(compte: string, parCompte = POSTS_PAR_COMPTE): Record<string, unknown> {
  return {
    profiles: [compte],
    resultsPerPage: parCompte,
    shouldDownloadSlideshowImages: false,
    shouldDownloadVideos: false,
    shouldDownloadCovers: false,
    shouldDownloadSubtitles: false,
    proxyCountryCode: "None",
  };
}

/** Une légende coupée au milieu d'un emoji garde un demi-caractère que la base refuse : coupée par caractère. */
export function legendeDe(t: unknown): string | null {
  if (!t) return null;
  return Array.from(String(t)).slice(0, 500).join("").replace(/[\ud800-\udfff]/gu, "") || null;
}

export interface LignePostModele {
  pod: string;
  tiktok_id: string;
  compte: string;
  url: string;
  publie_le: string | null;
  diaporama: boolean;
  retenu: boolean;
  vues: number;
  likes: number;
  partages: number;
  enregistrements: number;
  commentaires: number;
  legende: string | null;
  releve_le: string;
}

// deno-lint-ignore no-explicit-any
type ItemApify = Record<string, any>;

/**
 * Les lignes de `podz_posts_modeles` d'un relevé : les posts de CE compte (Apify rend parfois des posts d'autres
 * comptes, repostés), une ligne par post. `videos` : le podz refait aussi des vidéos ; sinon une vidéo est gardée
 * mais pas retenue (0984).
 */
export function lignesDuReleve(
  pod: string,
  compte: string,
  items: readonly ItemApify[],
  videos: boolean,
  maintenant: string,
): LignePostModele[] {
  const cible = pseudoTiktok(compte);
  const vus = new Set<string>();
  const out: LignePostModele[] = [];
  for (const item of items) {
    const id = item?.id ? String(item.id) : "";
    if (!/^\d{10,25}$/.test(id) || vus.has(id)) continue;
    const auteur = pseudoTiktok(item.authorMeta?.name);
    if (auteur !== cible) continue;
    vus.add(id);
    const diaporama = Boolean(item.isSlideshow);
    out.push({
      pod,
      tiktok_id: id,
      compte: cible,
      url: `https://www.tiktok.com/@${cible}/${diaporama ? "photo" : "video"}/${id}`,
      publie_le: typeof item.createTimeISO === "string" ? item.createTimeISO : null,
      diaporama,
      retenu: diaporama || videos,
      vues: Number(item.playCount ?? 0) || 0,
      likes: Number(item.diggCount ?? 0) || 0,
      partages: Number(item.shareCount ?? 0) || 0,
      enregistrements: Number(item.collectCount ?? 0) || 0,
      commentaires: Number(item.commentCount ?? 0) || 0,
      legende: legendeDe(item.text),
      releve_le: maintenant,
    });
  }
  return out;
}

/** Les posts à 10 k vues ou plus que le podz refait (`retenu`) : ceux qui entrent dans sa boîte. */
export const postsProuves = (lignes: readonly LignePostModele[]): number =>
  lignes.filter((l) => l.retenu && l.vues >= SEUIL_PROUVE).length;

export type SuiteRun =
  | { faire: "attendre" }
  | { faire: "ramasser" }
  | { faire: "relancer"; erreur: string }
  | { faire: "abandonner"; erreur: string };

/**
 * Ce qu'il faut faire d'un run Apify en cours : attendre, ramasser ses posts, le relancer (un essai de plus) ou
 * abandonner le relevé (3 essais, ou un run trop long).
 */
export function suiteDuRun(o: { statut: string; lanceLe: string | null; essais: number; maintenant: number }): SuiteRun {
  const depuis = o.lanceLe ? (o.maintenant - Date.parse(o.lanceLe)) / 60_000 : 0;
  if (o.statut === "SUCCEEDED") return { faire: "ramasser" };
  // TIMING-OUT et ABORTING finissent en TIMED-OUT et ABORTED : on attend ce statut final.
  if (["READY", "RUNNING", "TIMING-OUT", "ABORTING"].includes(o.statut)) {
    return depuis > DUREE_MAX_MIN ? { faire: "abandonner", erreur: `run Apify toujours ${o.statut} après ${DUREE_MAX_MIN} min` } : { faire: "attendre" };
  }
  const erreur = `run Apify ${o.statut || "inconnu"}`;
  return o.essais >= ESSAIS_MAX ? { faire: "abandonner", erreur } : { faire: "relancer", erreur };
}
