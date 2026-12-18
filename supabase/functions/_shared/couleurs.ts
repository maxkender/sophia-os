/**
 * 1101 (14/12, Max : « on peut pas faire sans IA avec détection par couleur de ce qui correspondrait le plus ? ») :
 * la photo qui remplace une slide (slide promo, appli vue, nettoyage raté) est choisie par ses COULEURS, sans IA.
 *
 * La signature d'une image : l'image ramenée à une grille de 48 × 64 cases (la moyenne de chaque case), chaque case
 * passée en Lab et comptée dans un histogramme de 5 × 5 × 5 cases (L 0–100, a et b −60–60, les valeurs au-delà
 * dans la case du bord), en pour mille. Deux images se ressemblent par l'intersection de leurs histogrammes
 * (0 : rien en commun, 1 : mêmes couleurs). Le post est la moyenne de ses autres slides. Testé le 14/12 sur les 15
 * vrais remplacements des 11–12/12 : 7 mieux, 7 pareil, 1 mitigé, 0 pire.
 *
 * Les photos de la banque ont leur signature dans `media_library.couleurs` (cron `couleurs-medias`) ; le choix prend,
 * parmi les 3 plus proches, la moins utilisée (de la variété). Moins de 3 photos avec couleurs : l'ordre d'avant
 * (la moins utilisée).
 */

import { decoderJpegDC } from "./jpeg_dc.ts";

/** Cases de l'histogramme (5 × 5 × 5). */
export const CASES_COULEURS = 125;
/** Les 3 plus proches, puis la moins utilisée. */
export const PROCHES_COULEURS = 3;

const GRILLE_L = 48;
const GRILLE_H = 64;
/** Pixels lus au plus par image (un sur `pas` dans chaque sens au-delà) : la grille n'en demande pas plus. */
const PIXELS_LUS = 250_000;

export interface ImagePixels {
  data: ArrayLike<number>;
  largeur: number;
  hauteur: number;
  canaux: number;
}

const lineaire = (c: number) => {
  const v = c / 255;
  return v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92;
};
const fLab = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
const caseDe = (v: number, min: number, max: number) => Math.min(4, Math.max(0, Math.floor(((v - min) / (max - min)) * 5)));

/** La case (0–124) d'une couleur sRGB moyenne (0–255). */
export function caseCouleur(r: number, g: number, b: number): number {
  const R = lineaire(r);
  const G = lineaire(g);
  const B = lineaire(b);
  const x = (0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.9505;
  const y = 0.2126 * R + 0.7152 * G + 0.0722 * B;
  const z = (0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.089;
  const fx = fLab(x);
  const fy = fLab(y);
  const fz = fLab(z);
  const L = 116 * fy - 16;
  const a = 500 * (fx - fy);
  const bb = 200 * (fy - fz);
  return caseDe(L, 0, 100) * 25 + caseDe(a, -60, 60) * 5 + caseDe(bb, -60, 60);
}

/** La signature d'une image décodée : 125 nombres en pour mille. null : image vide ou illisible. */
export function signatureCouleurs(img: ImagePixels): number[] | null {
  const { data, largeur: w, hauteur: h, canaux: n } = img;
  if (!(w > 0 && h > 0 && n >= 3) || data.length < w * h * n) return null;
  const somme = new Float64Array(GRILLE_L * GRILLE_H * 3);
  const nb = new Uint32Array(GRILLE_L * GRILLE_H);
  const pas = Math.max(1, Math.round(Math.sqrt((w * h) / PIXELS_LUS)));
  for (let y = 0; y < h; y += pas) {
    const ligne = Math.min(GRILLE_H - 1, Math.floor((y * GRILLE_H) / h)) * GRILLE_L;
    for (let x = 0; x < w; x += pas) {
      const c = ligne + Math.min(GRILLE_L - 1, Math.floor((x * GRILLE_L) / w));
      const p = (y * w + x) * n;
      somme[c * 3] += data[p];
      somme[c * 3 + 1] += data[p + 1];
      somme[c * 3 + 2] += data[p + 2];
      nb[c] += 1;
    }
  }
  const histo = new Array<number>(CASES_COULEURS).fill(0);
  let total = 0;
  for (let c = 0; c < nb.length; c += 1) {
    if (!nb[c]) continue;
    histo[caseCouleur(somme[c * 3] / nb[c], somme[c * 3 + 1] / nb[c], somme[c * 3 + 2] / nb[c])] += 1;
    total += 1;
  }
  if (!total) return null;
  return histo.map((v) => Math.round((v * 1000) / total));
}

/** Une signature lisible (125 nombres) ? */
export function signatureValide(s: unknown): s is number[] {
  return Array.isArray(s) && s.length === CASES_COULEURS && s.every((v) => typeof v === "number" && Number.isFinite(v));
}

/** Proximité de deux signatures : 0 (rien en commun) à 1 (mêmes couleurs). */
export function proximiteCouleurs(a: readonly number[], b: readonly number[]): number {
  let s = 0;
  for (let i = 0; i < CASES_COULEURS; i += 1) s += Math.min(a[i] ?? 0, b[i] ?? 0);
  return s / 1000;
}

/** La signature moyenne de plusieurs images (celles du post). null : aucune. */
export function moyenneSignatures(signatures: ReadonlyArray<readonly number[] | null | undefined>): number[] | null {
  const ok = signatures.filter(signatureValide) as number[][];
  if (ok.length === 0) return null;
  return Array.from({ length: CASES_COULEURS }, (_, i) => Math.round(ok.reduce((t, s) => t + s[i], 0) / ok.length));
}

/**
 * La photo choisie par la couleur : parmi les candidates avec couleurs, les `PROCHES_COULEURS` plus proches du post,
 * puis la moins utilisée (à égalité : la plus proche). null : pas de couleur du post, ou moins de
 * `PROCHES_COULEURS` candidates avec couleurs (l'appelant garde l'ordre d'avant).
 */
export function choisirParCouleur<T extends { couleurs?: unknown; used_count?: unknown }>(
  candidates: readonly T[],
  cible: readonly number[] | null | undefined,
): T | null {
  if (!signatureValide(cible)) return null;
  const notees = candidates
    .filter((c) => signatureValide(c.couleurs))
    .map((c) => ({ c, proche: proximiteCouleurs(c.couleurs as number[], cible) }))
    .sort((a, b) => b.proche - a.proche);
  if (notees.length < PROCHES_COULEURS) return null;
  const usage = (c: T) => Number(c.used_count ?? 0) || 0;
  const top = notees.slice(0, PROCHES_COULEURS);
  return top.reduce((m, x) => (usage(x.c) < usage(m.c) ? x : m)).c;
}

export interface SlideCouleurs {
  position: number;
  raw_url?: string | null;
  sticker_pub?: boolean;
  /** Logo répété (17/12) : la slide porte encore le logo du concurrent tant qu'il n'est pas effacé. */
  logo_repete?: boolean;
}

/**
 * Les slides qui donnent les couleurs du post pour remplacer la slide `position` : ni elle, ni une slide promo ou à
 * logo répété, ni une slide où la vision a vu une appli (`eviter`) ; les plus proches d'elle d'abord, la couverture
 * (souvent un gros texte) en dernier. `max` au plus.
 */
export function slidesPourCouleurs(
  slides: readonly SlideCouleurs[],
  position: number,
  eviter: readonly number[] = [],
  max = 2,
): SlideCouleurs[] {
  const couverture = Math.min(...slides.map((s) => s.position));
  return slides
    .filter((s) =>
      s.position !== position && s.raw_url && !s.sticker_pub && !s.logo_repete && !eviter.includes(s.position)
    )
    .sort((a, b) =>
      Number(a.position === couverture) - Number(b.position === couverture) ||
      Math.abs(a.position - position) - Math.abs(b.position - position) ||
      a.position - b.position
    )
    .slice(0, max);
}

export interface DepsCouleurs {
  telecharger: (url: string) => Promise<Uint8Array | null>;
  decoder: (octets: Uint8Array) => Promise<ImagePixels | null>;
}

/** Au-delà, une slide n'est pas lue pour la couleur (le décodage coûte du temps de calcul). */
export const OCTETS_MAX_COULEURS = 1_500_000;

async function telechargerBorne(url: string): Promise<Uint8Array | null> {
  const r = await fetch(url);
  if (!r.ok) {
    await r.body?.cancel();
    return null;
  }
  const taille = Number(r.headers.get("content-length") ?? 0);
  if (taille > OCTETS_MAX_COULEURS) {
    await r.body?.cancel();
    return null;
  }
  const octets = new Uint8Array(await r.arrayBuffer());
  return octets.length > OCTETS_MAX_COULEURS ? null : octets;
}

/** Au-delà, un PNG n'est pas décodé pour la couleur (le décodage entier d'un PNG coûte cher). */
export const OCTETS_MAX_PNG = 3_000_000;

const estJpeg = (o: Uint8Array) => o[0] === 0xff && o[1] === 0xd8;
const estPng = (o: Uint8Array) => o[0] === 0x89 && o[1] === 0x50 && o[2] === 0x4e && o[3] === 0x47;

/** Un PNG (décodage entier, plus cher qu'un JPEG) ? */
export function imagePng(octets: Uint8Array): boolean {
  return estPng(octets);
}

/**
 * L'image pour la couleur : un JPEG en lecture rapide (`jpeg_dc.ts`, la couleur moyenne de chaque bloc 8 × 8), un PNG
 * pas trop gros décodé en entier, sinon (WebP, inconnu) null.
 */
export async function decoderPourCouleurs(octets: Uint8Array): Promise<ImagePixels | null> {
  if (estJpeg(octets)) return decoderJpegDC(octets);
  if (estPng(octets) && octets.length <= OCTETS_MAX_PNG) return (await import("./doublons.ts")).decoderImage(octets);
  return null;
}

export const DEPS_COULEURS: DepsCouleurs = {
  telecharger: telechargerBorne,
  decoder: decoderPourCouleurs,
};

/** Les couleurs moyennes de quelques images (les slides du post). null : aucune lisible. Ne lève jamais. */
export async function couleursDesImages(urls: readonly string[], deps: DepsCouleurs = DEPS_COULEURS): Promise<number[] | null> {
  const signatures = await Promise.all(urls.map(async (url) => {
    try {
      const octets = await deps.telecharger(url);
      const img = octets ? await deps.decoder(octets) : null;
      return img ? signatureCouleurs(img) : null;
    } catch {
      return null;
    }
  }));
  return moyenneSignatures(signatures);
}
