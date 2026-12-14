/**
 * 14/12 (demande : « passe kontext rapide en prod avec le seuil 25 ») : le contrôle « même image » du nettoyage par
 * Kontext rapide. Kontext redessine l'image entière ; parfois il la recadre, l'agrandit jusqu'aux bords, repeint le
 * fond ou invente une photo (essai du 14/12 sur 111 slides). Text-removal ne fait presque jamais ça.
 *
 * L'écart : moyenne de la différence absolue entre les deux images, de 0 à 255, en niveaux de gris, ramenées à 180 px
 * de large aux proportions de l'original puis floutées (σ = 1,2 px). Le texte effacé ne pèse presque rien ; un
 * recadrage, un fond repeint ou une photo inventée pèsent lourd. Sur l'essai, au-delà de 25 : 7 des 8 défauts de
 * Kontext sur 91 slides prises au hasard, et ses 18 ratés sur 20 images posées sur un fond uni ; 4 fausses alertes.
 *
 * Lecture rapide des JPEG (`jpeg_dc.ts`, la couleur moyenne de chaque bloc 8 × 8) : quelques millisecondes de calcul,
 * là où un décodage entier en prendrait des centaines (une fonction Edge n'a que 2 s de calcul).
 */
import { decoderJpegDC } from "./jpeg_dc.ts";

/** Au-delà, l'image de Kontext rapide n'est pas gardée : on repasse à text-removal. */
export const SEUIL_ECART_KONTEXT = 25;

const LARGEUR = 180;
const SIGMA = 1.2;

/** Une image en niveaux de gris, valeurs de 0 à 255. */
export interface ImageGrise {
  data: Float32Array;
  largeur: number;
  hauteur: number;
}

/** Luminance (ITU-R 601, comme Pillow en mode « L ») d'une image RVB ou RVBA. */
export function versGris(data: ArrayLike<number>, largeur: number, hauteur: number, canaux: number): ImageGrise {
  const n = largeur * hauteur;
  const gris = new Float32Array(n);
  for (let p = 0; p < n; p += 1) {
    const o = p * canaux;
    gris[p] = canaux >= 3 ? 0.299 * data[o] + 0.587 * data[o + 1] + 0.114 * data[o + 2] : data[o];
  }
  return { data: gris, largeur, hauteur };
}

/** Poids d'un rééchantillonnage bilinéaire sur un axe, élargi en réduction (comme Pillow). */
function poidsAxe(entree: number, sortie: number): { debut: Int32Array; poids: Float32Array[] } {
  const echelle = entree / sortie;
  const etendue = Math.max(echelle, 1);
  const debut = new Int32Array(sortie);
  const poids: Float32Array[] = [];
  for (let i = 0; i < sortie; i += 1) {
    const centre = (i + 0.5) * echelle;
    const min = Math.max(Math.floor(centre - etendue + 0.5), 0);
    const max = Math.min(Math.floor(centre + etendue + 0.5), entree);
    const w = new Float32Array(Math.max(max - min, 1));
    let total = 0;
    for (let x = min; x < max; x += 1) {
      const t = Math.abs((x - centre + 0.5) / etendue);
      const v = t < 1 ? 1 - t : 0;
      w[x - min] = v;
      total += v;
    }
    if (total > 0) for (let k = 0; k < w.length; k += 1) w[k] /= total;
    else w[0] = 1;
    debut[i] = Math.min(min, entree - 1);
    poids.push(w);
  }
  return { debut, poids };
}

/** L'image ramenée à `largeur` × `hauteur` (bilinéaire, sans recadrage : les proportions peuvent changer). */
export function redimensionner(img: ImageGrise, largeur: number, hauteur: number): ImageGrise {
  const ax = poidsAxe(img.largeur, largeur);
  const ay = poidsAxe(img.hauteur, hauteur);
  const inter = new Float32Array(largeur * img.hauteur);
  for (let y = 0; y < img.hauteur; y += 1) {
    const ligne = y * img.largeur;
    for (let x = 0; x < largeur; x += 1) {
      const w = ax.poids[x];
      const d = ax.debut[x];
      let s = 0;
      for (let k = 0; k < w.length; k += 1) s += w[k] * img.data[ligne + Math.min(d + k, img.largeur - 1)];
      inter[y * largeur + x] = s;
    }
  }
  const sortie = new Float32Array(largeur * hauteur);
  for (let y = 0; y < hauteur; y += 1) {
    const w = ay.poids[y];
    const d = ay.debut[y];
    for (let x = 0; x < largeur; x += 1) {
      let s = 0;
      for (let k = 0; k < w.length; k += 1) s += w[k] * inter[Math.min(d + k, img.hauteur - 1) * largeur + x];
      sortie[y * largeur + x] = s;
    }
  }
  return { data: sortie, largeur, hauteur };
}

/** Flou gaussien séparable, bords prolongés. */
export function flouter(img: ImageGrise, sigma = SIGMA): ImageGrise {
  const rayon = Math.max(1, Math.ceil(3 * sigma));
  const noyau = new Float32Array(2 * rayon + 1);
  let total = 0;
  for (let k = -rayon; k <= rayon; k += 1) {
    const v = Math.exp(-(k * k) / (2 * sigma * sigma));
    noyau[k + rayon] = v;
    total += v;
  }
  for (let k = 0; k < noyau.length; k += 1) noyau[k] /= total;
  const { largeur: L, hauteur: H } = img;
  const inter = new Float32Array(L * H);
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < L; x += 1) {
      let s = 0;
      for (let k = -rayon; k <= rayon; k += 1) s += noyau[k + rayon] * img.data[y * L + Math.min(Math.max(x + k, 0), L - 1)];
      inter[y * L + x] = s;
    }
  }
  const sortie = new Float32Array(L * H);
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < L; x += 1) {
      let s = 0;
      for (let k = -rayon; k <= rayon; k += 1) s += noyau[k + rayon] * inter[Math.min(Math.max(y + k, 0), H - 1) * L + x];
      sortie[y * L + x] = s;
    }
  }
  return { data: sortie, largeur: L, hauteur: H };
}

/**
 * L'écart entre deux images en niveaux de gris : ramenées à 180 px de large aux proportions de la première,
 * floutées, puis la moyenne des différences absolues (0 = identiques, 255 = noir contre blanc).
 */
export function ecartGris(original: ImageGrise, autre: ImageGrise): number {
  const hauteur = Math.max(1, Math.round((LARGEUR * original.hauteur) / original.largeur));
  const a = flouter(redimensionner(original, LARGEUR, hauteur));
  const b = flouter(redimensionner(autre, LARGEUR, hauteur));
  let somme = 0;
  for (let p = 0; p < a.data.length; p += 1) somme += Math.abs(Math.round(a.data[p]) - Math.round(b.data[p]));
  return somme / a.data.length;
}

/** L'écart entre deux JPEG (lecture rapide), ou null si l'un des deux n'est pas lisible ainsi. */
export function ecartJpeg(original: Uint8Array, autre: Uint8Array): number | null {
  const a = decoderJpegDC(original);
  const b = decoderJpegDC(autre);
  if (!a || !b || a.largeur < 2 || a.hauteur < 2 || b.largeur < 2 || b.hauteur < 2) return null;
  return ecartGris(versGris(a.data, a.largeur, a.hauteur, 3), versGris(b.data, b.largeur, b.hauteur, 3));
}
