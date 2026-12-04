// Le rendu des remakes de @louaannee_healthy et de @thatgirlvaultco (Calyra).
//
// Demande d'Adrien du 01/12 : « seul changement c'est la dernière slide,
// parler de Calyra à la place d'Ora », puis « rajoute ce compte
// (@thatgirlvaultco) sur le podz qui met des photos de bouffe avant une
// dernière page sur Calyra ». Sans IA : on part de LEURS slides (9:16,
// ramenées à 1080 × 1920 par `npm run source`) ; leurs photos de plats
// restent au pixel près. Seuls leurs TEXTES sont réécrits dans la langue du
// compte, et seule la dernière slide (sa slide d'appli, ou une page ajoutée
// sur une photo de la banque de l'OS) parle de Calyra :
// - `legende` : la petite légende blanche posée sur la photo (« carottes &
//   houmous »), en EB Garamond espacé, centrée, avec une ombre douce ;
// - `titre` : le titre blanc en gras de la couverture (« INSPI SNACKS
//   HEALTHY »), en TikTok Sans, en capitales ;
// - `texte` : le texte noir cerné de blanc de sa slide d'appli (« n'oublie
//   pas de tracker tes macros ! »), en TikTok Sans ;
// - `tiktok` : le texte « Classique » de TikTok que pose @thatgirlvaultco
//   (« burger », « homemade burger bowl »), blanc, en TikTok Sans SemiBold
//   serré, centré, avec l'ombre légère de TikTok. `ancien` donne SON texte :
//   il est recalé au pixel sur sa slide (sa police, sa taille, sa place), et
//   seuls les pixels de ses lettres (et leur ombre) sont refaits ; le nouveau
//   texte prend sa place et sa taille. Dans sa langue, un texte inchangé
//   garde ses pixels (rien n'est effacé ni réécrit) ;
// - `calyra` : la vraie capture de Calyra (l'accueil et sa carte calories et
//   macros), libellés réécrits dans la langue, inclinée comme ses téléphones ;
// - `image` : une de ses photos qu'on ne reprend pas (une célébrité, une
//   marque lisible), remplacée par une photo de la banque de l'OS ;
// - `masque` : un texte effacé sans rien réécrire (un « by @compte ») ;
// - `efface` : une zone rendue à son fond ; `flou` : une zone pixellisée.
// Effacer un texte (`efface` de la zone) :
// - "masque" (défaut des légendes et du titre) : seuls les pixels du texte
//   (plus clairs que la photo autour), un peu élargis, sont refaits à partir
//   de leurs voisins (retouche par diffusion, aucun modèle) ;
// - "rangs" (défaut du texte de la slide d'appli) : chaque rangée reprend la
//   couleur des bords de la zone (son fond uni, son dégradé) ;
// - [dx, dy] : on recopie la photo décalée de (dx, dy), bords fondus (un
//   texte gras sur une texture : le bois de sa planche) ;
// - "police" (défaut d'une zone qui a son `ancien`) : la forme exacte de ses
//   lettres (sa police recalée sur sa slide), élargie de son ombre, refaite
//   à partir de la photo décalée de `decalage` (la texture d'à côté : des
//   frites, une salade), ou de ses voisins sans `decalage` (un fond lisse) ;
// - "motif" : toute la zone refaite par retouche par exemples (`inpainter`) :
//   des emojis, un sticker posés sur la photo ;
// - "aucun" : rien n'est effacé (un texte posé sur une page ajoutée).
// L'image PROPRE d'un original (mode texte) n'a plus de texte par-dessus pour
// cacher une couture : ses lettres (« police ») y sont refaites par
// `inpainter`, la retouche par exemples, au lieu de la photo décalée.
// Coordonnées en 1080 × 1920, la sortie aussi. Un texte qui ne tient pas
// dans sa zone (même réduit) arrête le rendu.

import { type Canvas, createCanvas, loadImage, type Image } from "@napi-rs/canvas";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { POLICE } from "./polices.ts";

export const RACINE = join(import.meta.dirname, "..");
export const L = 1080;
export const H = 1920;
export const CAPTURE_CALYRA = "assets/calyra/capture-accueil.png";
export const LOGO_CALYRA = "assets/calyra/logo.png";

type Style = { police: string; taille: number; espace: number; pas: number; min: number; lignes: number; casse?: "majuscules" };
/** Ses réglages, mesurés sur ses slides (01/12). */
const STYLE: Record<"legende" | "titre" | "texte" | "tiktok", Style> = {
  legende: { police: POLICE.legende, taille: 31, espace: 0.07, pas: 1.27, min: 0.72, lignes: 6 },
  titre: { police: POLICE.gras, taille: 44, espace: 0.01, pas: 1.12, min: 0.7, lignes: 3, casse: "majuscules" },
  texte: { police: POLICE.gras, taille: 62, espace: -0.015, pas: 1.18, min: 0.7, lignes: 4 },
  // @thatgirlvaultco (01/12) : « homemade burger bowl » fait 706 px de large en 66 px (SemiBold serré), interligne 1,13.
  tiktok: { police: POLICE.gras, taille: 67, espace: -0.035, pas: 1.13, min: 0.62, lignes: 3 },
};

export type Effacement = "masque" | "rangs" | "police" | "motif" | "aucun" | [number, number];
export type Zone = {
  id: string;
  type: "legende" | "titre" | "texte" | "tiktok" | "calyra" | "image" | "masque" | "efface" | "flou";
  /** x, y, largeur, hauteur, dans sa slide (1080 × 1920). */
  box: [number, number, number, number];
  /** Taille de départ ; sinon celle du type. */
  taille?: number;
  /** Comment effacer son texte (voir plus haut). */
  efface?: Effacement;
  /** `legende` : alignement (centré par défaut). */
  align?: "centre" | "gauche";
  /** `calyra` : inclinaison en degrés (ses téléphones penchent de 4 à 6°). */
  rotation?: number;
  /** `image` : la photo qui remplace la sienne (images/banque/…, id dans `images` du post). */
  src?: string;
  /** `tiktok` : SON texte, tel qu'il est sur sa slide (`\n` entre ses lignes) : recalé pour effacer ses lettres. */
  ancien?: string;
  /** `tiktok` : d'où vient la texture qui refait ses lettres : la photo décalée de [dx, dy] (une texture : des frites, une salade), ou sans : ses voisins (un fond lisse). */
  decalage?: [number, number];
  /** `tiktok` : les lettres posées sur un décor à part (x de début et de fin), refaites de la photo décalée qui le continue. */
  pieces?: { x: [number, number]; decalage: [number, number] }[];
  /** `tiktok` : l'image PROPRE aussi refaite de la photo décalée (`decalage`), pas par la retouche par exemples (une texture répétée : des quartiers de fruits). */
  copie?: boolean;
  /** `tiktok` : sa taille et son centre imposés au recalage (une ligne sur une texture qui trompe le calage : ses autres lignes donnent la taille). */
  fixe?: { taille: number; cx: number };
  /** `tiktok` : pixels de plus autour de ses lettres et de leur ombre (une ombre plus large que celle de TikTok). */
  marge?: number;
  /** `tiktok` : largeur où le nouveau texte peut s’étaler, centré sur le sien (840 par défaut, comme les retours à la ligne de TikTok). */
  largeur?: number;
  /** `flou` : un flou doux en ellipse de ce rayon (px) au lieu de la pixellisation (le relief d'une marque). */
  doux?: number;
  /**
   * Mode texte : les rendus où la zone s'applique (toujours sinon). Ex. une de
   * ses photos qu'on ne sait pas rendre propre sans IA, remplacée par la
   * banque sur l'image propre seulement (`["propre"]`), et ses marques sur
   * cette photo effacées sur la référence seulement (`["reference"]`).
   */
  seulement?: ModeRendu[];
};
/** Les libellés de la capture de Calyra, dans la langue du compte. */
export type TexteCalyra = {
  mois: string;
  jours: [string, string, string, string, string, string, string];
  calories: string;
  proteines: string;
  lipides: string;
  glucides: string;
  micronutriments: string;
  voir_tout: string;
  calcium: string;
};
export type Slide = { image: string; zones: Zone[]; [langue: string]: unknown };
export type Source = { source: string; url?: string; slide?: number; banque?: string };
export type Post = {
  id: string;
  format: "remake";
  source: { url: string; vues: number; publie_le?: string; accroche: string };
  titre: Record<string, string>;
  legendes: Record<string, string>;
  musique: { titre: string; url: string };
  /** La langue de son compte (le deck de base déposé) ; `LANGUE_SOURCE` (fr) par défaut. */
  langue_source?: string;
  notes?: string;
  /** D'où vient chaque image : ses slides (son post, sa slide), la banque de l'OS (id). */
  images?: Record<string, Source>;
  slides: Slide[];
  type_bleo?: "full_test" | "declinaison";
  parent_contenu_id?: string;
};

export function lirePost(id: string): Post {
  return JSON.parse(readFileSync(join(RACINE, "posts", `${id}.json`), "utf8")) as Post;
}
const AVEC_TEXTE = new Set(["legende", "titre", "texte", "tiktok"]);
type Textes = Record<string, string> & { carte?: TexteCalyra };
export const textes = (s: Slide, langue: string) => s[langue] as Textes | undefined;
const carteComplete = (c?: TexteCalyra) => !!c && c.jours?.length === 7 && [c.mois, c.calories, c.proteines, c.lipides, c.glucides, c.micronutriments, c.voir_tout, c.calcium, ...c.jours].every((v) => typeof v === "string" && v.trim() !== "");
/** Une langue est complète quand le titre, la légende et chaque zone ont le leur (et la capture de Calyra ses libellés). */
export function languesCompletes(post: Post): string[] {
  return Object.keys(post.titre).filter(
    (l) =>
      post.legendes[l] &&
      post.slides.every((s) => {
        const t = textes(s, l);
        const besoin = s.zones.filter((z) => AVEC_TEXTE.has(z.type) || z.type === "calyra");
        if (!besoin.length) return true;
        if (!t) return false;
        return besoin.every((z) => (z.type === "calyra" ? carteComplete(t.carte) : typeof t[z.id] === "string" && t[z.id].trim() !== ""));
      }),
  );
}
/** La slide de l'appli, que l'OS marque `position_app: "calyra"`. */
export const estSlideApp = (s: Slide) => s.zones.some((z) => z.type === "calyra");
export function textesSlide(s: Slide, langue: string): string {
  const t = textes(s, langue);
  if (!t) return "";
  return s.zones
    .filter((z) => AVEC_TEXTE.has(z.type))
    .map((z) => t[z.id] ?? "")
    .join(" — ")
    .replace(/\n/g, " ");
}

// ---------------------------------------------------------------------------

type Ctx = ReturnType<ReturnType<typeof createCanvas>["getContext"]>;

const cache = new Map<string, Image>();
async function image(chemin: string): Promise<Image> {
  const f = join(RACINE, chemin);
  if (!existsSync(f)) throw new Error(`image introuvable : ${chemin}`);
  if (!cache.has(f)) cache.set(f, await loadImage(f));
  return cache.get(f)!;
}
function police(ctx: Ctx, nom: string, taille: number, espace = 0) {
  ctx.font = `${taille}px "${nom}"`;
  ctx.letterSpacing = `${espace * taille}px`;
}
// --- Effacer un texte, sans IA ------------------------------------------------

/** Retouche par diffusion : les pixels du texte (plus clairs que le fond de la zone), élargis, refaits de leurs voisins. */
function retoucher(ctx: Ctx, [x, y, l, h]: Zone["box"], exemplaire = false) {
  // L'image propre (mode texte) : ses pixels refaits par retouche par exemples, avec de la photo autour pour modèle.
  const m = exemplaire ? 40 : 8;
  const X = Math.max(0, x - m), Y = Math.max(0, y - m);
  const W = Math.min(L, x + l + m) - X, Hh = Math.min(H, y + h + m) - Y;
  const img = ctx.getImageData(X, Y, W, Hh);
  const d = img.data;
  const lum = (i: number) => 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
  // Le fond : la luminance médiane de la zone ; le texte : nettement plus clair, et presque blanc.
  const ls: number[] = [];
  for (let j = y - Y; j < y - Y + h; j++) for (let i = x - X; i < x - X + l; i++) ls.push(lum((j * W + i) * 4));
  ls.sort((a, b) => a - b);
  const med = ls[Math.floor(ls.length / 2)];
  const seuil = Math.min(238, Math.max(med + 22, 175));
  const masque = new Uint8Array(W * Hh);
  for (let j = y - Y; j < y - Y + h; j++)
    for (let i = x - X; i < x - X + l; i++) {
      const k = (j * W + i) * 4;
      if (lum(k) > seuil && Math.min(d[k], d[k + 1], d[k + 2]) > 160) masque[j * W + i] = 1;
    }
  // Élargi de 3 px (le liseré clair et l'ombre douce autour des lettres).
  for (let pass = 0; pass < 3; pass++) {
    const avant = masque.slice();
    for (let j = 1; j < Hh - 1; j++)
      for (let i = 1; i < W - 1; i++)
        if (!avant[j * W + i] && (avant[j * W + i - 1] || avant[j * W + i + 1] || avant[(j - 1) * W + i] || avant[(j + 1) * W + i])) masque[j * W + i] = 1;
  }
  // Son ombre et ses franges : les pixels qui s'écartent du fond, à 4 px au plus des lettres.
  const proche = masque.slice();
  for (let pass = 0; pass < 4; pass++) {
    const avant = proche.slice();
    for (let j = 1; j < Hh - 1; j++)
      for (let i = 1; i < W - 1; i++)
        if (!avant[j * W + i] && (avant[j * W + i - 1] || avant[j * W + i + 1] || avant[(j - 1) * W + i] || avant[(j + 1) * W + i])) proche[j * W + i] = 1;
  }
  for (let j = 0; j < Hh; j++)
    for (let i = 0; i < W; i++) if (proche[j * W + i] && !masque[j * W + i] && Math.abs(lum((j * W + i) * 4) - med) > 12) masque[j * W + i] = 1;
  if (exemplaire) {
    inpainter(d, masque, W, Hh);
    ctx.putImageData(img, X, Y);
    return;
  }
  const rempli = masque.slice();
  // Pelure d'oignon : chaque pixel du masque prend la moyenne de ses voisins connus.
  let reste = masque.reduce((a, v) => a + v, 0);
  for (let tour = 0; reste > 0 && tour < 400; tour++) {
    const maj: [number, number, number, number][] = [];
    for (let j = 0; j < Hh; j++)
      for (let i = 0; i < W; i++) {
        if (!masque[j * W + i]) continue;
        let r = 0, g = 0, b = 0, n = 0;
        for (let dj = -2; dj <= 2; dj++)
          for (let di = -2; di <= 2; di++) {
            const ii = i + di, jj = j + dj;
            if (ii < 0 || jj < 0 || ii >= W || jj >= Hh || masque[jj * W + ii]) continue;
            const k = (jj * W + ii) * 4;
            const p = 1 / (1 + Math.abs(di) + Math.abs(dj));
            r += d[k] * p; g += d[k + 1] * p; b += d[k + 2] * p; n += p;
          }
        if (n > 0) maj.push([j * W + i, r / n, g / n, b / n]);
      }
    for (const [q, r, g, b] of maj) {
      d[q * 4] = r; d[q * 4 + 1] = g; d[q * 4 + 2] = b;
      masque[q] = 0;
    }
    reste -= maj.length;
    if (!maj.length) break;
  }
  // Un léger lissage des seuls pixels refaits.
  for (let pass = 0; pass < 2; pass++) {
    const src = new Uint8ClampedArray(d);
    for (let j = 1; j < Hh - 1; j++)
      for (let i = 1; i < W - 1; i++) {
        if (!rempli[j * W + i]) continue;
        for (let c = 0; c < 3; c++) {
          let s = 0;
          for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) s += src[((j + dj) * W + i + di) * 4 + c];
          d[(j * W + i) * 4 + c] = s / 9;
        }
      }
  }
  ctx.putImageData(img, X, Y);
}
/** Chaque rangée de la zone reprend la couleur de ses bords (un fond uni ou un dégradé). */
function rangs(ctx: Ctx, [x, y, l, h]: Zone["box"]) {
  const img = ctx.getImageData(x, y, l, h);
  const d = img.data;
  for (let j = 0; j < h; j++) {
    let r = 0, g = 0, b = 0, n = 0;
    for (const i of [0, 1, 2, 3, 4, 5, l - 6, l - 5, l - 4, l - 3, l - 2, l - 1]) {
      const k = (j * l + i) * 4;
      r += d[k]; g += d[k + 1]; b += d[k + 2]; n++;
    }
    for (let i = 0; i < l; i++) {
      const k = (j * l + i) * 4;
      d[k] = r / n; d[k + 1] = g / n; d[k + 2] = b / n;
    }
  }
  ctx.putImageData(img, x, y);
}
/** Recopie la photo décalée de (dx, dy) sur la zone, bords fondus sur 14 px. */
function rapiecer(ctx: Ctx, src: Image, [x, y, l, h]: Zone["box"], [dx, dy]: [number, number]) {
  const f = 14;
  const piece = createCanvas(l + 2 * f, h + 2 * f);
  const p = piece.getContext("2d");
  p.drawImage(src, x - f + dx, y - f + dy, l + 2 * f, h + 2 * f, 0, 0, l + 2 * f, h + 2 * f);
  p.globalCompositeOperation = "destination-in";
  const gx = p.createLinearGradient(0, 0, l + 2 * f, 0);
  gx.addColorStop(0, "rgba(0,0,0,0)");
  gx.addColorStop(f / (l + 2 * f), "rgba(0,0,0,1)");
  gx.addColorStop(1 - f / (l + 2 * f), "rgba(0,0,0,1)");
  gx.addColorStop(1, "rgba(0,0,0,0)");
  p.fillStyle = gx;
  p.fillRect(0, 0, l + 2 * f, h + 2 * f);
  const gy = p.createLinearGradient(0, 0, 0, h + 2 * f);
  gy.addColorStop(0, "rgba(0,0,0,0)");
  gy.addColorStop(f / (h + 2 * f), "rgba(0,0,0,1)");
  gy.addColorStop(1 - f / (h + 2 * f), "rgba(0,0,0,1)");
  gy.addColorStop(1, "rgba(0,0,0,0)");
  p.fillStyle = gy;
  p.fillRect(0, 0, l + 2 * f, h + 2 * f);
  ctx.drawImage(piece, x - f, y - f);
}

/**
 * Retouche par exemples, sans IA, en deux temps :
 * 1. `combler` (Criminisi, Pérez et Toyama, 2004) : le trou est comblé du bord
 *    vers l'intérieur, les contours d'abord ; à chaque pas, le carré au bord
 *    du trou prend le carré de photo intacte le plus ressemblant dans un rayon
 *    de `rayon` px, qui recopie ses pixels dans le trou ;
 * 2. `voter` (Wexler, Shechtman et Irani, 2007, recherche PatchMatch de Barnes
 *    et al., 2009) : chaque petit carré qui touche le trou cherche son plus
 *    proche carré intact, et chaque pixel du trou prend la moyenne pondérée de
 *    ce que ses carrés y mettent : les coutures entre carrés recopiés se
 *    fondent, la texture reste nette.
 * Les sources sont toujours des carrés entièrement hors du trou d'origine.
 */
export function inpainter(d: Uint8ClampedArray, masque: Uint8Array, W: number, Hh: number) {
  // Réglages essayés sur lo-003 (01/12) : des carrés de 9 px pour combler, de 11 px pour voter (les plus petits laissent des pointes).
  combler(d, masque, W, Hh, 4, 64);
  voter(d, masque, W, Hh, 5, 96, 4);
}
/** Table cumulée d'un masque : `vide(x, y, demi)` dit si le carré centré en (x, y) est dans l'image et entièrement hors du masque. */
function carresIntacts(masque: Uint8Array, W: number, Hh: number) {
  const S = new Int32Array((W + 1) * (Hh + 1));
  for (let j = 0; j < Hh; j++) {
    let ligne = 0;
    for (let i = 0; i < W; i++) {
      ligne += masque[j * W + i];
      S[(j + 1) * (W + 1) + i + 1] = S[j * (W + 1) + i + 1] + ligne;
    }
  }
  return (x: number, y: number, demi: number) => {
    const x0 = x - demi, y0 = y - demi, x1 = x + demi + 1, y1 = y + demi + 1;
    if (x0 < 0 || y0 < 0 || x1 > W || y1 > Hh) return false;
    return S[y1 * (W + 1) + x1] - S[y0 * (W + 1) + x1] - S[y1 * (W + 1) + x0] + S[y0 * (W + 1) + x0] === 0;
  };
}
function combler(d: Uint8ClampedArray, masque: Uint8Array, W: number, Hh: number, demi: number, rayon: number) {
  const N = W * Hh;
  const trou = masque.slice();
  const conf = new Float32Array(N);
  for (let p = 0; p < N; p++) conf[p] = trou[p] ? 0 : 1;
  const vide = carresIntacts(masque, W, Hh);
  const lum = (q: number) => 0.299 * d[q * 4] + 0.587 * d[q * 4 + 1] + 0.114 * d[q * 4 + 2];
  const cout = (cx: number, cy: number, sx: number, sy: number, plafond: number) => {
    let e = 0, n = 0;
    for (let dj = -demi; dj <= demi; dj++) {
      const ty = cy + dj;
      if (ty < 0 || ty >= Hh) continue;
      for (let di = -demi; di <= demi; di++) {
        const tx = cx + di;
        if (tx < 0 || tx >= W) continue;
        const t = ty * W + tx;
        if (trou[t]) continue;
        const a = t * 4, b = ((sy + dj) * W + sx + di) * 4;
        const r = d[a] - d[b], g = d[a + 1] - d[b + 1], bl = d[a + 2] - d[b + 2];
        e += r * r + g * g + bl * bl;
        n++;
      }
      if (n > 8 && e / n > plafond) return Infinity;
    }
    return n ? e / n : Infinity;
  };
  const priorite = (p: number) => {
    const i = p % W, j = (p / W) | 0;
    let c = 0, n = 0, gmax = 0, gx0 = 0, gy0 = 0;
    for (let dj = -demi; dj <= demi; dj++)
      for (let di = -demi; di <= demi; di++) {
        const x = i + di, y = j + dj;
        if (x < 0 || y < 0 || x >= W || y >= Hh) continue;
        const q = y * W + x;
        c += conf[q];
        n++;
        if (trou[q] || x < 1 || y < 1 || x >= W - 1 || y >= Hh - 1) continue;
        if (trou[q - 1] || trou[q + 1] || trou[q - W] || trou[q + W]) continue;
        const gx = (lum(q + 1) - lum(q - 1)) / 2, gy = (lum(q + W) - lum(q - W)) / 2;
        const m = gx * gx + gy * gy;
        if (m > gmax) { gmax = m; gx0 = gx; gy0 = gy; }
      }
    const nx = (i < W - 1 ? trou[p + 1] : 1) - (i > 0 ? trou[p - 1] : 1);
    const ny = (j < Hh - 1 ? trou[p + W] : 1) - (j > 0 ? trou[p - W] : 1);
    const nn = Math.hypot(nx, ny) || 1;
    // L'isophote (le contour) est perpendiculaire au gradient : (-gy, gx).
    const dterm = Math.abs(-gy0 * (nx / nn) + gx0 * (ny / nn)) / 255;
    return (c / n) * (dterm + 0.02);
  };
  const auBord = (p: number) => {
    const i = p % W, j = (p / W) | 0;
    return (i > 0 && !trou[p - 1]) || (i < W - 1 && !trou[p + 1]) || (j > 0 && !trou[p - W]) || (j < Hh - 1 && !trou[p + W]);
  };
  const prio = new Float32Array(N).fill(-1);
  for (let p = 0; p < N; p++) if (trou[p] && auBord(p)) prio[p] = priorite(p);
  let reste = 0;
  for (let p = 0; p < N; p++) reste += trou[p];
  let x0 = 0, x1 = W - 1, y0 = 0, y1 = Hh - 1;
  for (let pas = 0; reste > 0 && pas < 200_000; pas++) {
    let p = -1, pm = -1, nx0 = W, nx1 = 0, ny0 = Hh, ny1 = 0;
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const q = y * W + x;
        if (!trou[q]) continue;
        if (x < nx0) nx0 = x;
        if (x > nx1) nx1 = x;
        if (y < ny0) ny0 = y;
        if (y > ny1) ny1 = y;
        if (prio[q] > pm) { pm = prio[q]; p = q; }
      }
    x0 = nx0; x1 = nx1; y0 = ny0; y1 = ny1;
    if (p < 0) break;
    const cx = p % W, cy = (p / W) | 0;
    let bx = -1, by = -1, best = Infinity;
    for (let r = rayon; bx < 0 && r <= rayon * 4; r *= 2)
      for (let sy = Math.max(demi, cy - r); sy <= Math.min(Hh - 1 - demi, cy + r); sy += 2)
        for (let sx = Math.max(demi, cx - r); sx <= Math.min(W - 1 - demi, cx + r); sx += 2) {
          // Jamais le carré voisin qui chevauche la cible : il étirerait la photo en traînées.
          if (Math.abs(sx - cx) <= demi && Math.abs(sy - cy) <= demi) continue;
          if (!vide(sx, sy, demi)) continue;
          const c = cout(cx, cy, sx, sy, best);
          if (c < best) { best = c; bx = sx; by = sy; }
        }
    if (bx < 0) { prio[p] = -1; trou[p] = 0; reste--; continue; }
    const gx = bx, gy = by;
    for (let sy = gy - 1; sy <= gy + 1; sy++)
      for (let sx = gx - 1; sx <= gx + 1; sx++) {
        if ((Math.abs(sx - cx) <= demi && Math.abs(sy - cy) <= demi) || !vide(sx, sy, demi)) continue;
        const c = cout(cx, cy, sx, sy, best);
        if (c < best) { best = c; bx = sx; by = sy; }
      }
    let cConf = 0, nConf = 0;
    for (let dj = -demi; dj <= demi; dj++)
      for (let di = -demi; di <= demi; di++) {
        const tx = cx + di, ty = cy + dj;
        if (tx < 0 || ty < 0 || tx >= W || ty >= Hh) continue;
        cConf += conf[ty * W + tx];
        nConf++;
      }
    const confPatch = cConf / nConf;
    for (let dj = -demi; dj <= demi; dj++)
      for (let di = -demi; di <= demi; di++) {
        const tx = cx + di, ty = cy + dj;
        if (tx < 0 || ty < 0 || tx >= W || ty >= Hh) continue;
        const t = ty * W + tx;
        if (!trou[t]) continue;
        const a = t * 4, b = ((by + dj) * W + bx + di) * 4;
        d[a] = d[b]; d[a + 1] = d[b + 1]; d[a + 2] = d[b + 2];
        trou[t] = 0;
        conf[t] = confPatch;
        prio[t] = -1;
        reste--;
      }
    for (let ty = Math.max(0, cy - 2 * demi - 1); ty <= Math.min(Hh - 1, cy + 2 * demi + 1); ty++)
      for (let tx = Math.max(0, cx - 2 * demi - 1); tx <= Math.min(W - 1, cx + 2 * demi + 1); tx++) {
        const q = ty * W + tx;
        prio[q] = trou[q] && auBord(q) ? priorite(q) : -1;
      }
  }
}
function voter(d: Uint8ClampedArray, masque: Uint8Array, W: number, Hh: number, demi: number, rayon: number, iterations: number) {
  const N = W * Hh;
  const c = new Float32Array(N * 3);
  for (let p = 0; p < N; p++) for (let k = 0; k < 3; k++) c[p * 3 + k] = d[p * 4 + k];
  const vide = carresIntacts(masque, W, Hh);
  const valide = (x: number, y: number) => vide(x, y, demi);
  const touche = new Uint8Array(N);
  for (let p = 0; p < N; p++) {
    if (!masque[p]) continue;
    const i = p % W, j = (p / W) | 0;
    for (let dj = -demi; dj <= demi; dj++)
      for (let di = -demi; di <= demi; di++) {
        const x = i + di, y = j + dj;
        if (x >= demi && y >= demi && x < W - demi && y < Hh - demi) touche[y * W + x] = 1;
      }
  }
  const cibles: number[] = [];
  for (let p = 0; p < N; p++) if (touche[p]) cibles.push(p);
  if (!cibles.length) return;
  const dist = (t: number, s: number, plafond: number) => {
    const ti = t % W, tj = (t / W) | 0, si = s % W, sj = (s / W) | 0;
    let e = 0;
    for (let dj = -demi; dj <= demi; dj++) {
      const a0 = ((tj + dj) * W + ti - demi) * 3, b0 = ((sj + dj) * W + si - demi) * 3;
      for (let k = 0; k < (2 * demi + 1) * 3; k++) {
        const v = c[a0 + k] - c[b0 + k];
        e += v * v;
      }
      if (e > plafond) return Infinity;
    }
    return e;
  };
  let alea = 12345;
  const hasard = () => (alea = (alea * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const f = new Int32Array(N).fill(-1);
  const fd = new Float64Array(N).fill(Infinity);
  const essayer = (t: number, x: number, y: number) => {
    if (!valide(x, y)) return;
    const s = y * W + x;
    if (s === f[t]) return;
    const e = dist(t, s, fd[t]);
    if (e < fd[t]) { fd[t] = e; f[t] = s; }
  };
  for (let it = 0; it < iterations; it++) {
    const sens = it % 2 === 0 ? 1 : -1;
    // Plusieurs passes PatchMatch avant chaque vote.
    for (let passe = 0; passe < 3; passe++)
      for (let k = 0; k < cibles.length; k++) {
        const t = cibles[(passe + it) % 2 === 0 ? k : cibles.length - 1 - k];
        const sn = (passe + it) % 2 === 0 ? sens : -sens;
        const ti = t % W, tj = (t / W) | 0;
        fd[t] = f[t] >= 0 ? dist(t, f[t], Infinity) : Infinity;
        if (f[t] < 0) for (let k2 = 0; k2 < 40 && f[t] < 0; k2++) essayer(t, ti + Math.round((hasard() * 2 - 1) * rayon), tj + Math.round((hasard() * 2 - 1) * rayon));
        for (const v of [t - sn, t - sn * W]) {
          if (v < 0 || v >= N || f[v] < 0) continue;
          const s = f[v] + (t - v);
          essayer(t, s % W, (s / W) | 0);
        }
        for (let r = rayon; r >= 1; r = Math.floor(r / 2)) {
          const base = f[t] >= 0 ? f[t] : t;
          let x = (base % W) + Math.round((hasard() * 2 - 1) * r), y = ((base / W) | 0) + Math.round((hasard() * 2 - 1) * r);
          if (Math.abs(x - ti) > rayon) x = ti + Math.sign(x - ti) * rayon;
          if (Math.abs(y - tj) > rayon) y = tj + Math.sign(y - tj) * rayon;
          essayer(t, x, y);
        }
      }
    const ds = cibles.map((t) => fd[t]).filter((e) => Number.isFinite(e)).sort((a, b) => a - b);
    // Des poids serrés : les carrés qui collent bien l'emportent (la texture reste nette).
    const sigma2 = Math.max(1, ds[Math.floor(ds.length * 0.25)] ?? 1);
    const acc = new Float64Array(N * 3), poids = new Float64Array(N);
    for (const t of cibles) {
      if (f[t] < 0) continue;
      const wgt = Math.exp(-fd[t] / (2 * sigma2));
      const ti = t % W, tj = (t / W) | 0, si = f[t] % W, sj = (f[t] / W) | 0;
      for (let dj = -demi; dj <= demi; dj++)
        for (let di = -demi; di <= demi; di++) {
          const q = (tj + dj) * W + ti + di;
          if (!masque[q]) continue;
          const sq = ((sj + dj) * W + si + di) * 3;
          acc[q * 3] += wgt * c[sq];
          acc[q * 3 + 1] += wgt * c[sq + 1];
          acc[q * 3 + 2] += wgt * c[sq + 2];
          poids[q] += wgt;
        }
    }
    for (let q = 0; q < N; q++) if (masque[q] && poids[q] > 1e-12) for (let k = 0; k < 3; k++) c[q * 3 + k] = acc[q * 3 + k] / poids[q];
  }
  for (let p = 0; p < N; p++) if (masque[p]) for (let k = 0; k < 3; k++) d[p * 4 + k] = Math.round(c[p * 3 + k]);
}
/** Toute la zone refaite par retouche par exemples, depuis la photo autour (des emojis, un sticker). */
function motif(ctx: Ctx, [x, y, l, h]: Zone["box"]) {
  const m = 70;
  const X = Math.max(0, x - m), Y = Math.max(0, y - m);
  const W = Math.min(L, x + l + m) - X, Hh = Math.min(H, y + h + m) - Y;
  const img = ctx.getImageData(X, Y, W, Hh);
  const masque = new Uint8Array(W * Hh);
  for (let j = y - Y; j < y - Y + h; j++) for (let i = x - X; i < x - X + l; i++) masque[j * W + i] = 1;
  inpainter(img.data, masque, W, Hh);
  ctx.putImageData(img, X, Y);
}

// --- Le texte ---------------------------------------------------------------

function coupe(ctx: Ctx, texte: string, max: number): string[] {
  const out: string[] = [];
  for (const para of texte.split("\n")) {
    let cur = "";
    // Seulement les espaces ordinaires : l'espace insécable garde la ponctuation avec son mot.
    for (const mot of para.split(" ").filter(Boolean)) {
      const essai = cur ? `${cur} ${mot}` : mot;
      if (ctx.measureText(essai).width > max && cur) {
        out.push(cur);
        cur = mot;
      } else cur = essai;
    }
    out.push(cur);
  }
  return out;
}
function ajuste(ctx: Ctx, st: Style, texte: string, depart: number, l: number, h: number, ou: string): { taille: number; lignes: string[] } {
  for (let t = depart; t >= depart * st.min; t -= Math.max(0.5, depart * 0.015)) {
    police(ctx, st.police, t, st.espace);
    const ls = coupe(ctx, texte, l);
    if (!ls.some((x) => ctx.measureText(x).width > l) && ls.length <= st.lignes && (ls.length - 1) * t * st.pas + t * 0.95 <= h) return { taille: t, lignes: ls };
  }
  throw new Error(`${ou} : « ${texte.slice(0, 80)} » ne tient pas dans sa zone (${l} × ${h}), même réduit à ${Math.round(st.min * 100)} %`);
}

// --- Effacer ses lettres par leur forme (`tiktok`, efface "police") -----------

/** Les pixels de sa slide (1080 × 1920, RGBA). */
type Pixels = { data: Uint8ClampedArray };
/** Une de ses lignes recalée sur sa slide : sa taille, le centre de son encre, sa ligne de base. */
type Calage = { taille: number; cx: number; base: number; haut: number; bas: number };

/** Le blanc de son texte : 1 sur ses lettres (presque blanches, peu saturées), 0 sur la photo. */
function blancheur(r: number, g: number, b: number): number {
  const mn = Math.min(r, g, b), mx = Math.max(r, g, b);
  return Math.max(0, Math.min(1, (mn - 180) / 55)) * (mx - mn < 45 ? 1 : 0.4);
}
/** L'encre d'une ligne en TikTok Sans SemiBold serré : ses débords autour du point d'écriture. */
function encre(g: Ctx, ligne: string, taille: number) {
  police(g, STYLE.tiktok.police, taille, STYLE.tiktok.espace);
  const m = g.measureText(ligne);
  return { gauche: m.actualBoundingBoxLeft, droite: m.actualBoundingBoxRight, haut: m.actualBoundingBoxAscent, bas: m.actualBoundingBoxDescent };
}
/** Le point d'écriture qui centre l'encre de la ligne sur cx. */
const xCentre = (cx: number, e: ReturnType<typeof encre>) => cx - (e.droite - e.gauche) / 2;

/**
 * Recale une de SES lignes (`ligne`, dans la zone `[bx, by, bl, bh]`) : on rend
 * la ligne dans sa police et on cherche la taille, le centre et la ligne de base
 * où ses lettres tombent sur le blanc de sa slide (et leurs creux sur la photo).
 */
function calerLigne(base: Pixels, ligne: string, [bx, by, bl, bh]: Zone["box"], ou: string, fixe?: { taille: number; cx: number }): Calage & { score: number } {
  const m = 18;
  const X = Math.max(0, bx - m), Y = Math.max(0, by - m);
  const W = Math.min(L, bx + bl + m) - X, Hh = Math.min(H, by + bh + m) - Y;
  const w = new Float32Array(W * Hh);
  for (let j = 0; j < Hh; j++)
    for (let i = 0; i < W; i++) {
      const k = ((Y + j) * L + X + i) * 4;
      w[j * W + i] = blancheur(base.data[k], base.data[k + 1], base.data[k + 2]);
    }
  // Une première estimation : l'étendue du blanc dans la zone.
  const col = new Float32Array(W), rang = new Float32Array(Hh);
  for (let j = by - Y; j < by - Y + bh; j++)
    for (let i = bx - X; i < bx - X + bl; i++) {
      col[i] += w[j * W + i];
      rang[j] += w[j * W + i];
    }
  const etendue = (p: Float32Array, seuil: number) => {
    let max = 0;
    for (const v of p) max = Math.max(max, v);
    let a = -1, b = -1;
    p.forEach((v, i) => {
      if (v > max * seuil) {
        if (a < 0) a = i;
        b = i;
      }
    });
    return [a, b];
  };
  // En hauteur, un seuil bas : le haut de ses lettres montantes (t, f, l), pas celui des minuscules.
  const [x0, x1] = etendue(col, 0.2), [y0] = etendue(rang, 0.04);
  if (x0 < 0) throw new Error(`${ou} : aucun texte blanc dans la zone pour recaler « ${ligne} »`);
  const tmp = createCanvas(W, Hh);
  const g = tmp.getContext("2d");
  const e100 = encre(g, ligne, 100);
  const s0 = fixe?.taille ?? (100 * (x1 - x0 + 1)) / (e100.gauche + e100.droite);
  const cx0 = fixe?.cx ?? X + (x0 + x1) / 2;
  const base0 = Y + y0 + encre(g, ligne, s0).haut;
  const score = (taille: number, cx: number, b: number) => {
    const e = encre(g, ligne, taille);
    g.clearRect(0, 0, W, Hh);
    g.fillStyle = "#FFFFFF";
    g.fillText(ligne, xCentre(cx, e) - X, b - Y);
    const ix0 = Math.max(0, Math.floor(cx - X - (e.gauche + e.droite) / 2) - 2), ix1 = Math.min(W, Math.ceil(cx - X + (e.gauche + e.droite) / 2) + 2);
    const iy0 = Math.max(0, Math.floor(b - Y - e.haut) - 2), iy1 = Math.min(Hh, Math.ceil(b - Y + e.bas) + 2);
    if (ix1 <= ix0 || iy1 <= iy0) return -1;
    const a = g.getImageData(ix0, iy0, ix1 - ix0, iy1 - iy0).data;
    let sa = 0, saw = 0, n0 = 0, s0w = 0;
    for (let j = iy0; j < iy1; j++)
      for (let i = ix0; i < ix1; i++) {
        const al = a[((j - iy0) * (ix1 - ix0) + (i - ix0)) * 4 + 3] / 255;
        const v = w[j * W + i];
        if (al > 0) {
          sa += al;
          saw += al * v;
        } else {
          n0++;
          s0w += v;
        }
      }
    return saw / Math.max(1, sa) - s0w / Math.max(1, n0);
  };
  let best = { taille: s0, cx: cx0, base: base0, s: -Infinity };
  if (fixe) {
    // Une autre ligne du même bloc : sa taille et son centre sont ceux de la ligne la plus nette, seule sa ligne de base reste à trouver.
    for (let dy = -14; dy <= 14; dy += 0.5) {
      const s = score(s0, cx0, base0 + dy);
      if (s > best.s) best = { taille: s0, cx: cx0, base: base0 + dy, s };
    }
  } else {
    // D'abord la hauteur seule, large (un fond clair trompe l'estimation), puis taille, centre et hauteur ensemble.
    let by0 = base0, sy = -Infinity;
    for (let dy = -30; dy <= 30; dy += 1) {
      const s = score(s0, cx0, base0 + dy);
      if (s > sy) [sy, by0] = [s, base0 + dy];
    }
    for (let k = -6; k <= 6; k++)
      for (let dx = -8; dx <= 8; dx += 2)
        for (let dy = -6; dy <= 6; dy += 2) {
          const t = s0 * (1 + k * 0.012), s = score(t, cx0 + dx, by0 + dy);
          if (s > best.s) best = { taille: t, cx: cx0 + dx, base: by0 + dy, s };
        }
    const b1 = best;
    for (let k = -2; k <= 2; k++)
      for (let dx = -1.5; dx <= 1.5; dx += 0.5)
        for (let dy = -1.5; dy <= 1.5; dy += 0.5) {
          const t = b1.taille * (1 + k * 0.004), s = score(t, b1.cx + dx, b1.base + dy);
          if (s > best.s) best = { taille: t, cx: b1.cx + dx, base: b1.base + dy, s };
        }
  }
  if (process.env.CALAGE) console.log(`${ou} « ${ligne} » : ${best.taille.toFixed(1)} px, centre ${best.cx.toFixed(1)}, base ${best.base.toFixed(1)}, score ${best.s.toFixed(2)}`);
  const e = encre(g, ligne, best.taille);
  return { taille: best.taille, cx: best.cx, base: best.base, haut: best.base - e.haut, bas: best.base + e.bas, score: best.s };
}
/** Ses lignes (`ancien`, séparées par `\n`) recalées, chacune dans sa part de la zone. */
export function caler(base: Pixels, z: Zone, ou: string): Calage[] {
  const lignes = (z.ancien ?? "").split("\n");
  const [x, y, l, h] = z.box;
  const part = (i: number): Zone["box"] => [x, Math.round(y + (i * h) / lignes.length), l, Math.round(h / lignes.length)];
  const net = (c: Calage & { score: number }, ln: string, min: number) => {
    if (c.score < min) throw new Error(`${ou} ${z.id} : « ${ln} » mal recalé sur sa slide (score ${c.score.toFixed(2)}) : vérifie \`ancien\` et la zone`);
    return c;
  };
  const cal = lignes.map((ln, i) => calerLigne(base, ln, part(i), `${ou} ${z.id}`, z.fixe));
  if (cal.length < 2) return [net(cal[0], lignes[0], Number(process.env.CALAGE_MIN ?? 0.3))];
  // TikTok pose un bloc : une taille, des lignes centrées. La ligne la plus nette donne la taille et le centre des autres.
  const ref = net(cal.reduce((a, b) => (b.score > a.score ? b : a)), "", 0.3);
  return lignes.map((ln, i) => (cal[i] === ref ? ref : net(calerLigne(base, ln, part(i), `${ou} ${z.id}`, { taille: ref.taille, cx: ref.cx }), ln, 0.1)));
}

/** Efface ses lettres : leur forme recalée, élargie de son ombre, refaite de la photo décalée (`decalage`) ou de ses voisins. */
function effacerPolice(ctx: Ctx, base: Pixels, z: Zone, cal: Calage[], lignes: string[], exemplaire = false) {
  const m = 14;
  const X = Math.max(0, Math.floor(Math.min(...cal.map((c) => c.cx - 560))));
  const Xd = Math.min(L, Math.ceil(Math.max(...cal.map((c) => c.cx + 560))));
  const Y = Math.max(0, Math.floor(Math.min(...cal.map((c) => c.haut)) - m));
  const Yb = Math.min(H, Math.ceil(Math.max(...cal.map((c) => c.bas)) + m));
  const W = Xd - X, Hh = Yb - Y;
  const tmp = createCanvas(W, Hh);
  const g = tmp.getContext("2d");
  g.fillStyle = "#FFFFFF";
  cal.forEach((c, i) => {
    const e = encre(g, lignes[i], c.taille);
    g.fillText(lignes[i], xCentre(c.cx, e) - X, c.base - Y);
  });
  const a = g.getImageData(0, 0, W, Hh).data;
  const masque = new Uint8Array(W * Hh);
  for (let p = 0; p < W * Hh; p++) if (a[p * 4 + 3] > 8) masque[p] = 1;
  const dilate = (mq: Uint8Array, passes: number, condition?: (p: number) => boolean) => {
    for (let pass = 0; pass < passes; pass++) {
      const av = mq.slice();
      for (let j = 1; j < Hh - 1; j++)
        for (let i = 1; i < W - 1; i++) {
          const p = j * W + i;
          if (!av[p] && (av[p - 1] || av[p + 1] || av[p - W] || av[p + W]) && (!condition || condition(p))) mq[p] = 1;
        }
    }
  };
  // Ses lettres, leur liseré, puis l'ombre de TikTok (un peu plus bas).
  dilate(masque, 4 + (z.marge ?? 0));
  const ombre = masque.slice();
  for (let j = Hh - 1; j >= 4; j--) for (let i = 0; i < W; i++) if (ombre[(j - 2) * W + i] || ombre[(j - 3) * W + i] || ombre[(j - 4) * W + i]) masque[j * W + i] = 1;
  // Les franges claires qui restent autour (jusqu'à 4 px de plus).
  const cur = ctx.getImageData(X, Y, W, Hh);
  const d = cur.data;
  dilate(masque, 4, (p) => blancheur(d[p * 4], d[p * 4 + 1], d[p * 4 + 2]) > 0.2);
  // Ses lettres posées sur un décor à part (le cadre d'une fenêtre) : la photo décalée qui le continue, avant le reste.
  for (const pc of z.pieces ?? []) {
    const [dx, dy] = pc.decalage;
    for (let j = 0; j < Hh; j++)
      for (let i = 0; i < W; i++) {
        const p = j * W + i;
        if (!masque[p] || X + i < pc.x[0] || X + i >= pc.x[1]) continue;
        const k = ((Math.min(H - 1, Math.max(0, Y + j + dy))) * L + Math.min(L - 1, Math.max(0, X + i + dx))) * 4;
        for (let c = 0; c < 3; c++) d[p * 4 + c] = base.data[k + c];
        masque[p] = 0;
      }
  }
  if (exemplaire && !(z.copie && z.decalage)) inpainter(d, masque, W, Hh);
  else if (z.decalage) {
    const [dx, dy] = z.decalage;
    // Le masque adouci d'un pixel vers l'extérieur : la texture recopiée se fond dans la photo.
    const large = masque.slice();
    dilate(large, 1);
    const alpha = Float32Array.from(large);
    for (let pass = 0; pass < 2; pass++) {
      const av = alpha.slice();
      for (let j = 1; j < Hh - 1; j++)
        for (let i = 1; i < W - 1; i++) {
          let s = 0;
          for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) s += av[(j + dj) * W + i + di];
          alpha[j * W + i] = s / 9;
        }
    }
    for (let p = 0; p < W * Hh; p++) if (masque[p]) alpha[p] = 1;
    for (let j = 0; j < Hh; j++)
      for (let i = 0; i < W; i++) {
        const p = j * W + i, al = alpha[p];
        if (al <= 0) continue;
        const sx = Math.min(L - 1, Math.max(0, X + i + dx)), sy = Math.min(H - 1, Math.max(0, Y + j + dy));
        const k = (sy * L + sx) * 4;
        for (let c = 0; c < 3; c++) d[p * 4 + c] = al * base.data[k + c] + (1 - al) * d[p * 4 + c];
      }
  } else diffuser(d, masque, W, Hh);
  ctx.putImageData(cur, X, Y);
}
/** Pelure d'oignon : chaque pixel du masque prend la moyenne de ses voisins connus, puis un léger lissage des pixels refaits. */
function diffuser(d: Uint8ClampedArray, masque: Uint8Array, W: number, Hh: number) {
  const rempli = masque.slice();
  let reste = masque.reduce((a, v) => a + v, 0);
  for (let tour = 0; reste > 0 && tour < 400; tour++) {
    const maj: [number, number, number, number][] = [];
    for (let j = 0; j < Hh; j++)
      for (let i = 0; i < W; i++) {
        if (!masque[j * W + i]) continue;
        let r = 0, g = 0, b = 0, n = 0;
        for (let dj = -2; dj <= 2; dj++)
          for (let di = -2; di <= 2; di++) {
            const ii = i + di, jj = j + dj;
            if (ii < 0 || jj < 0 || ii >= W || jj >= Hh || masque[jj * W + ii]) continue;
            const k = (jj * W + ii) * 4;
            const p = 1 / (1 + Math.abs(di) + Math.abs(dj));
            r += d[k] * p; g += d[k + 1] * p; b += d[k + 2] * p; n += p;
          }
        if (n > 0) maj.push([j * W + i, r / n, g / n, b / n]);
      }
    for (const [q, r, g, b] of maj) {
      d[q * 4] = r; d[q * 4 + 1] = g; d[q * 4 + 2] = b;
      masque[q] = 0;
    }
    reste -= maj.length;
    if (!maj.length) break;
  }
  for (let pass = 0; pass < 2; pass++) {
    const src = new Uint8ClampedArray(d);
    for (let j = 1; j < Hh - 1; j++)
      for (let i = 1; i < W - 1; i++) {
        if (!rempli[j * W + i]) continue;
        for (let c = 0; c < 3; c++) {
          let s = 0;
          for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) s += src[((j + dj) * W + i + di) * 4 + c];
          d[(j * W + i) * 4 + c] = s / 9;
        }
      }
  }
}
/** Écrit un texte `tiktok` : blanc, TikTok Sans SemiBold serré, centré sur le sien (sa taille, sa ligne de base), avec l'ombre légère de TikTok. */
function ecrireTiktok(ctx: Ctx, texte: string, z: Zone, cal: Calage[] | null, ou: string) {
  const st = STYLE.tiktok;
  const [x, y, l, h] = z.box;
  const cx = cal ? cal.reduce((s, c) => s + c.cx, 0) / cal.length : x + l / 2;
  const depart = z.taille ?? (cal ? cal.reduce((s, c) => s + c.taille, 0) / cal.length : st.taille);
  const largeur = Math.min(z.largeur ?? (cal ? 840 : l), 2 * Math.min(cx - 28, L - 28 - cx));
  // Sans son texte (une page ajoutée) : le bloc tient dans la zone.
  const hauteur = cal ? Infinity : h;
  let r: { taille: number; lignes: string[] } | null = null;
  for (let t = depart; t >= depart * st.min && !r; t -= Math.max(0.5, depart * 0.015)) {
    police(ctx, st.police, t, st.espace);
    const ls = coupe(ctx, texte, largeur);
    const tient = !ls.some((ln) => ctx.measureText(ln).width > largeur) && ls.length <= st.lignes && (ls.length - 1) * t * st.pas + t * 0.95 <= hauteur;
    if (tient) r = { taille: t, lignes: ls };
  }
  if (!r) throw new Error(`${ou} : « ${texte.slice(0, 80)} » ne tient pas (${Math.round(largeur)} px de large, ${st.lignes} lignes)`);
  const { taille, lignes } = r;
  const pas = taille * st.pas;
  // La ligne de base du milieu du bloc : celle de ses lignes (leur moyenne), ou le centre de la zone.
  const ref = cal ? cal.reduce((s, c) => s + c.base, 0) / cal.length : y + h / 2 + taille * 0.36;
  lignes.forEach((ln, i) => {
    const e = encre(ctx, ln, taille);
    const by = ref + (i - (lignes.length - 1) / 2) * pas;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.28)";
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 1.5;
    ctx.fillStyle = "#FDFDFB";
    ctx.fillText(ln, xCentre(cx, e), by);
    ctx.restore();
  });
  ctx.letterSpacing = "0px";
}
/** Un flou doux en ellipse : le relief d'une marque (une tablette de chocolat), une étiquette. */
function flouDoux(c: Canvas, ctx: Ctx, [x, y, l, h]: Zone["box"], rayon: number) {
  const pad = Math.ceil(rayon * 3);
  const X = Math.max(0, x - pad), Y = Math.max(0, y - pad);
  const W = Math.min(L, x + l + pad) - X, Hh = Math.min(H, y + h + pad) - Y;
  const flou = createCanvas(W, Hh);
  const g = flou.getContext("2d");
  g.filter = `blur(${rayon}px)`;
  g.drawImage(c, X, Y, W, Hh, 0, 0, W, Hh);
  g.filter = "none";
  // L'ellipse : floue au centre, fondue sur ses bords.
  const masque = createCanvas(W, Hh);
  const mg = masque.getContext("2d");
  mg.translate(x - X + l / 2, y - Y + h / 2);
  mg.scale(l / 2, h / 2);
  const grad = mg.createRadialGradient(0, 0, 0, 0, 0, 1);
  grad.addColorStop(0, "rgba(0,0,0,1)");
  grad.addColorStop(0.7, "rgba(0,0,0,1)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  mg.fillStyle = grad;
  mg.beginPath();
  mg.arc(0, 0, 1, 0, Math.PI * 2);
  mg.fill();
  g.globalCompositeOperation = "destination-in";
  g.drawImage(masque, 0, 0);
  ctx.drawImage(flou, X, Y);
}

// --- La capture de Calyra -----------------------------------------------------

/** La capture (648 × 1400, fond transparent) : le téléphone et sa carte flottante, x 77-553, y 336-1268. */
const CAP = { x: 77, y: 336, l: 477, h: 933 };
async function captureCalyra(t: TexteCalyra): Promise<Canvas> {
  const cap = await image(CAPTURE_CALYRA);
  const c = createCanvas(cap.width, cap.height);
  const g = c.getContext("2d");
  g.drawImage(cap, 0, 0);
  const efface = (x: number, y: number, l: number, h: number) => {
    // La couleur du fond : la médiane des rangées juste au-dessus et juste en dessous de la zone.
    const px: number[][] = [];
    for (const yy of [y - 2, y + h + 1]) {
      const d = g.getImageData(x, yy, l, 1).data;
      for (let i = 0; i < l; i++) px.push([d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]);
    }
    const med = (c: number) => px.map((p) => p[c]).sort((a, b) => a - b)[Math.floor(px.length / 2)];
    g.fillStyle = `rgb(${med(0)},${med(1)},${med(2)})`;
    g.fillRect(x, y, l, h);
  };
  const ecrit = (s: string, x: number, base: number, taille: number, nom: string, couleur: string, centre: boolean, max: number) => {
    let tt = taille;
    police(g, nom, tt);
    while (g.measureText(s).width > max && tt > 8) police(g, nom, (tt -= 0.5));
    g.fillStyle = couleur;
    const w = g.measureText(s).width;
    g.fillText(s, centre ? x - w / 2 : x, base);
    g.letterSpacing = "0px";
  };
  // Le mois et les jours.
  efface(262, 500, 116, 24);
  ecrit(t.mois, 320, 518, 17, POLICE.gras, "#2A2A2A", true, 150);
  efface(150, 539, 340, 22);
  const xs = [172, 221, 271, 320, 370, 420, 469];
  t.jours.forEach((j, i) => ecrit(j, xs[i], 555, 16.5, POLICE.gras, "#2A2A2A", true, 46));
  // La carte calories et macros.
  efface(280, 742, 76, 20);
  ecrit(t.calories, 317, 757, 15, POLICE.texte, "#5B5B5B", true, 110);
  efface(173, 872, 72, 22);
  ecrit(t.proteines, 174, 889, 14.5, POLICE.texte, "#5B5B5B", false, 92);
  efface(305, 872, 52, 22);
  ecrit(t.lipides, 306, 889, 14.5, POLICE.texte, "#5B5B5B", false, 80);
  efface(423, 872, 62, 22);
  ecrit(t.glucides, 424, 889, 14.5, POLICE.texte, "#5B5B5B", false, 80);
  // Le reste de l'accueil.
  efface(134, 1005, 160, 22);
  ecrit(t.micronutriments, 136, 1022, 17.5, POLICE.gras, "#1E1E1E", false, 250);
  efface(418, 1006, 58, 18);
  ecrit(t.voir_tout, 446, 1020, 12.5, POLICE.texte, "#6A6A6A", true, 54);
  efface(210, 1079, 68, 20);
  ecrit(t.calcium, 212, 1094, 15.5, POLICE.gras, "#1E1E1E", false, 110);
  // Les libellés de la barre du bas (illisibles sur la capture) : effacés, les icônes restent.
  efface(130, 1181, 375, 13);
  return c;
}
async function caseCalyra(ctx: Ctx, [x, y, l, h]: Zone["box"], t: TexteCalyra, rotation: number) {
  const cap = await captureCalyra(t);
  const k = Math.min(l / CAP.l, h / CAP.h);
  const w = CAP.l * k, hh = CAP.h * k;
  ctx.save();
  ctx.translate(x + l / 2, y + h / 2);
  ctx.rotate((rotation * Math.PI) / 180);
  ctx.shadowColor = "rgba(40,50,70,0.22)";
  ctx.shadowBlur = 50;
  ctx.shadowOffsetY = 26;
  ctx.drawImage(cap, CAP.x, CAP.y, CAP.l, CAP.h, -w / 2, -hh / 2, w, hh);
  ctx.restore();
}

/** Une zone pixellisée : une marque lisible. */
function flouter(ctx: Ctx, [x, y, l, h]: Zone["box"]) {
  const pas = 14;
  const d = ctx.getImageData(x, y, l, h);
  for (let by = 0; by < h; by += pas)
    for (let bx = 0; bx < l; bx += pas) {
      let r = 0, g = 0, b = 0, n = 0;
      for (let yy = by; yy < Math.min(by + pas, h); yy++)
        for (let xx = bx; xx < Math.min(bx + pas, l); xx++) {
          const i = (yy * l + xx) * 4;
          r += d.data[i]; g += d.data[i + 1]; b += d.data[i + 2]; n++;
        }
      ctx.fillStyle = `rgb(${r / n},${g / n},${b / n})`;
      ctx.fillRect(x + bx, y + by, Math.min(pas, l - bx), Math.min(pas, h - by));
    }
}
async function remplacer(ctx: Ctx, [x, y, l, h]: Zone["box"], src: string) {
  const im = await image(src);
  const k = Math.max(l / im.width, h / im.height);
  const sw = l / k, sh = h / k;
  ctx.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, x, y, l, h);
}

// ---------------------------------------------------------------------------

/** Ses textes recalés, gardés d'une langue à l'autre (le recalage ne dépend que de sa slide). */
const CALAGES = new Map<string, Calage[]>();

/**
 * Ce que rend `rendreSlide` :
 * - "langue" : la slide finie dans une langue (les remakes lo-001 et lo-002, texte gravé) ;
 * - "propre" : l'image PROPRE d'un original (mode texte, depuis le 01/12) : ses
 *   textes effacés, rien de réécrit, ses marques effacées : elle va dans la banque du label ;
 * - "reference" : sa slide d'origine AVEC son texte, seules ses marques et ses
 *   photos remplacées traitées : le modèle de mise en page montré au créateur.
 */
export type ModeRendu = "langue" | "propre" | "reference";

export async function rendreSlide(post: Pick<Post, "id" | "slides">, s: Slide, langue: string, mode: ModeRendu = "langue"): Promise<Buffer> {
  const n = post.slides.indexOf(s) + 1;
  const ou = mode === "langue" ? `${post.id} ${langue} #${n}` : `${post.id} ${mode} #${n}`;
  const src = await image(s.image);
  const c = createCanvas(L, H);
  const ctx = c.getContext("2d");
  if (src.width === L && src.height === H) ctx.drawImage(src, 0, 0);
  else if (s.image.startsWith("images/banque/")) {
    // Une page ajoutée (la page Calyra de @thatgirlvaultco) : une photo de la banque de l'OS, en plein cadre.
    ctx.imageSmoothingQuality = "high";
    await remplacer(ctx, [0, 0, L, H], s.image);
  } else throw new Error(`${ou} : ${s.image} fait ${src.width} × ${src.height}, attendu ${L} × ${H} (npm run source les y ramène)`);
  // Sa slide telle quelle : on y recale ses textes et on y prend la texture qui refait ses lettres.
  const base = ctx.getImageData(0, 0, L, H);
  const t = mode === "langue" ? (textes(s, langue) ?? {}) : {};
  for (const z of s.zones) {
    const [x, y, l, h] = z.box;
    if (x < 0 || y < 0 || x + l > L || y + h > H) throw new Error(`${ou} : la zone ${z.id} sort de la slide`);
    if (z.seulement && !z.seulement.includes(mode)) continue;
    if (z.type === "flou") {
      if (z.doux) flouDoux(c, ctx, z.box, z.doux);
      else flouter(ctx, z.box);
      continue;
    }
    if (z.type === "tiktok" && mode !== "langue") {
      // Mode texte : son texte reste sur la référence ; sur l'image propre, il est effacé et rien n'est réécrit.
      if (mode === "reference") continue;
      const methode: Effacement = z.efface ?? (z.ancien ? "police" : "aucun");
      if (methode === "aucun") continue;
      if (methode === "police") {
        if (!z.ancien) throw new Error(`${ou} : la zone ${z.id} efface « police » sans son texte (\`ancien\`)`);
        const cle = `${s.image}|${z.id}|${z.box.join(",")}|${z.ancien}`;
        if (!CALAGES.has(cle)) CALAGES.set(cle, caler(base, z, `${post.id} #${n}`));
        effacerPolice(ctx, base, z, CALAGES.get(cle)!, z.ancien.split("\n"), true);
      } else if (methode === "motif") motif(ctx, z.box);
      else if (methode === "masque") retoucher(ctx, z.box, true);
      else if (methode === "rangs") rangs(ctx, z.box);
      else rapiecer(ctx, src, z.box, methode);
      continue;
    }
    if (z.type === "tiktok") {
      const texte = t[z.id];
      if (typeof texte !== "string" || !texte.trim()) throw new Error(`${ou} : texte manquant pour la zone ${z.id}`);
      // Dans sa langue, son texte inchangé garde ses pixels.
      if (z.ancien !== undefined && texte === z.ancien) continue;
      const cle = `${s.image}|${z.id}|${z.box.join(",")}|${z.ancien}`;
      if (z.ancien && !CALAGES.has(cle)) CALAGES.set(cle, caler(base, z, `${post.id} #${n}`));
      const cal = z.ancien ? CALAGES.get(cle)! : null;
      const methode: Effacement = z.efface ?? (z.ancien ? "police" : "aucun");
      if (methode === "police") {
        if (!cal) throw new Error(`${ou} : la zone ${z.id} efface « police » sans son texte (\`ancien\`)`);
        effacerPolice(ctx, base, z, cal, z.ancien!.split("\n"));
      } else if (methode === "masque") retoucher(ctx, z.box);
      else if (methode === "rangs") rangs(ctx, z.box);
      else if (methode === "motif") motif(ctx, z.box);
      else if (Array.isArray(methode)) rapiecer(ctx, src, z.box, methode);
      ecrireTiktok(ctx, texte, z, cal, `${ou} ${z.id}`);
      continue;
    }
    if (z.type === "image") {
      if (!z.src) throw new Error(`${ou} : la zone image ${z.id} sans \`src\``);
      await remplacer(ctx, z.box, z.src);
      continue;
    }
    // La slide d'appli d'un original (`slide_app`) : la vraie capture de Calyra, libellés anglais (`carte` de la slide), sans aucun texte.
    if (mode !== "langue" && z.type === "calyra" && !carteComplete(s.carte as TexteCalyra | undefined)) {
      throw new Error(`${ou} : la capture de Calyra d'un original demande ses libellés anglais (\`carte\` de la slide)`);
    }
    // La référence garde ses textes (legende, titre, texte) : le créateur y voit où les poser.
    if (mode === "reference" && AVEC_TEXTE.has(z.type)) continue;
    const methode: Effacement = z.efface ?? (z.type === "texte" || z.type === "efface" || z.type === "calyra" ? "rangs" : "masque");
    if (methode === "masque") retoucher(ctx, z.box, mode === "propre");
    else if (methode === "rangs") rangs(ctx, z.box);
    else if (methode === "motif") motif(ctx, z.box);
    else if (Array.isArray(methode)) rapiecer(ctx, src, z.box, methode);
    else if (methode === "police") throw new Error(`${ou} : l'effacement « police » ne sert qu'aux zones \`tiktok\``);
    if (z.type === "masque" || z.type === "efface") continue;
    // L'image propre : son texte effacé, rien de réécrit (l'OS traduit et le créateur pose le texte) ; la capture de Calyra se pose.
    if (mode === "propre" && z.type !== "calyra") continue;
    if (z.type === "calyra") {
      const carte = mode === "langue" ? t.carte : (s.carte as TexteCalyra);
      if (!carteComplete(carte)) throw new Error(`${ou} : la capture de Calyra sans ses libellés (carte)`);
      await caseCalyra(ctx, z.box, carte!, z.rotation ?? 0);
      continue;
    }
    let texte = t[z.id];
    if (typeof texte !== "string" || !texte.trim()) throw new Error(`${ou} : texte manquant pour la zone ${z.id}`);
    const st = STYLE[z.type];
    if (st.casse === "majuscules") texte = texte.toLocaleUpperCase(langue);
    const r = ajuste(ctx, st, texte, z.taille ?? st.taille, l, h, `${ou} ${z.id}`);
    police(ctx, st.police, r.taille, st.espace);
    const pasL = r.taille * st.pas;
    const bloc = (r.lignes.length - 1) * pasL + r.taille * 0.95;
    const base0 = y + (h - bloc) / 2 + r.taille * 0.74;
    const align = z.align ?? "centre";
    for (const [i, ln] of r.lignes.entries()) {
      const w = ctx.measureText(ln).width;
      const lx = align === "centre" ? x + (l - w) / 2 : x;
      const ly = base0 + i * pasL;
      if (z.type === "texte") {
        // Son texte noir cerné de blanc.
        ctx.lineJoin = "round";
        ctx.lineWidth = r.taille * 0.09;
        ctx.strokeStyle = "#FFFFFF";
        ctx.strokeText(ln, lx, ly);
        ctx.fillStyle = "#111111";
        ctx.fillText(ln, lx, ly);
      } else {
        // Ses textes blancs sur la photo, avec une ombre douce.
        ctx.save();
        ctx.shadowColor = "rgba(0,0,0,0.35)";
        ctx.shadowBlur = z.type === "titre" ? 8 : 5;
        ctx.shadowOffsetY = 1;
        ctx.fillStyle = "#FFFFFF";
        ctx.fillText(ln, lx, ly);
        ctx.restore();
      }
    }
    ctx.letterSpacing = "0px";
  }
  // Qualité 82 : 7 langues × 7 photos plein format doivent tenir dans un dépôt (la fonction `pods`
  // refuse un corps de 30 Mo : HTTP 546). Une image d'original part seule (4 Mo au plus) : 90.
  return retirerMetadonnees(c.toBuffer("image/jpeg", mode === "langue" ? 82 : 90));
}
