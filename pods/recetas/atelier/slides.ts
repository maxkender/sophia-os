// Le rendu des remakes de @recetassaludables_3 et @diyetteyz (Calyra).
//
// Sans IA, comme les podz 40 à 42 : on part de LEURS slides (`npm run source`,
// ramenées à 1080 px de large en gardant leur format : leurs posts mêlent
// 3:4, 2:3 et 9:16) ; leurs photos restent au pixel près. Seuls leurs TEXTES
// sont effacés (retouche des seuls pixels du texte, sans aucun modèle) et
// réécrits dans la langue du compte, dans des polices proches des leurs :
// - `titre` : le titre de couverture de @recetassaludables_3 (« ALMUERZOS ALTOS
//   EN PROTEÍNA PARA LA SEMANA »), en Oswald, en capitales, brun foncé ;
// - `serif` : ses jours et ses aliments (« Miércoles », « Aguacate »), en DM
//   Serif Display, brun foncé avec un halo blanc (`couleur: "clair"` : blanc
//   avec une ombre douce) ;
// - `tiktok` : la phrase au centre des collages de @diyetteyz, en TikTok Sans
//   blanc cerné de noir ;
// - `calyra` : la vraie capture de Calyra (l'accueil, sa carte calories et
//   macros), libellés réécrits dans la langue, inclinée ;
// - `image` : une photo posée ou remplacée (banque de l'OS) ; `masque` : un
//   texte effacé sans rien réécrire ; `efface` : une zone rendue à son fond ;
//   `flou` : une marque lisible pixellisée.
// La slide Calyra est AJOUTÉE à la fin de chaque post (demande d'Adrien du
// 01/12, exception à pods/CALYRA.md) : une slide sans `image` source, de la
// taille `taille` [l, h], faite de photos de la banque (`image`), de leurs
// textes et de la capture de Calyra.
// Effacer un texte (`efface` de la zone) :
// - "masque" (défaut des textes) : seuls les pixels du texte (plus clairs ou
//   plus sombres que la photo autour, selon `couleur`), leur halo compris,
//   sont refaits à partir de leurs voisins (retouche par diffusion) ;
// - "rangs" (défaut d'`efface`) : chaque rangée reprend la couleur des bords ;
// - [dx, dy] : la photo décalée de (dx, dy), bords fondus ;
// - "miroir" : chaque colonne du masque reprend en miroir la photo au-dessus et en
//   dessous (un fond à grain uni : leur collage de @diyetteyz) ;
// - "aucun" : rien (le texte a déjà été effacé par des zones `masque` ou `efface`).
// Coordonnées dans la slide ramenée à 1080 px de large, la sortie aussi.

import { type Canvas, createCanvas, loadImage, type Image } from "@napi-rs/canvas";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { POLICE } from "./polices.ts";

export const RACINE = join(import.meta.dirname, "..");
export const L = 1080;
/** La hauteur de la slide en cours de rendu (leurs slides n'ont pas toutes le même format). */
export let H = 1920;
export const CAPTURE_CALYRA = "assets/calyra/capture-accueil.png";
export const LOGO_CALYRA = "assets/calyra/logo.png";

type Style = { police: string; taille: number; espace: number; pas: number; min: number; lignes: number; casse?: "majuscules" };
/** Leurs réglages, mesurés sur leurs slides (01/12). */
const STYLE: Record<"titre" | "serif" | "tiktok" | "etiquette", Style> = {
  titre: { police: POLICE.titre, taille: 72, espace: 0.01, pas: 1.35, min: 0.7, lignes: 4, casse: "majuscules" },
  serif: { police: POLICE.serif, taille: 40, espace: 0, pas: 1.12, min: 0.7, lignes: 4 },
  tiktok: { police: POLICE.tiktok, taille: 42, espace: 0, pas: 1.22, min: 0.7, lignes: 6 },
  // Leurs jours (@recetassaludables_3, 24/06) : l'étiquette blanche de TikTok, texte noir.
  etiquette: { police: POLICE.tiktok, taille: 58, espace: 0, pas: 1.2, min: 0.7, lignes: 1 },
};

export type Effacement = "masque" | "miroir" | "rangs" | "aucun" | [number, number];
export type Zone = {
  id: string;
  type: "titre" | "serif" | "tiktok" | "etiquette" | "calyra" | "image" | "masque" | "efface" | "flou";
  /** x, y, largeur, hauteur, dans sa slide ramenée à 1080 px de large. */
  box: [number, number, number, number];
  /** Taille de départ ; sinon celle du type. */
  taille?: number;
  /** Comment effacer son texte (voir plus haut). */
  efface?: Effacement;
  /** Le texte : sombre (défaut de `titre` et `serif`), clair, ou blanc cerné de noir (« cerne », défaut de `tiktok`) ; décide aussi de la retouche. */
  couleur?: "sombre" | "clair" | "cerne" | "lettres";
  /** Alignement (centré par défaut). */
  align?: "centre" | "gauche";
  /** `calyra` : inclinaison en degrés (ses téléphones penchent de 4 à 6°). */
  rotation?: number;
  /** `image` : la photo qui remplace la sienne (images/banque/…, id dans `images` du post). */
  src?: string;
  /** Un collage (@diyetteyz : quatre photos) : x et y de ses coupures ; la retouche ne mêle pas deux photos. */
  coupes?: [number, number];
  /** Une pièce ([dx, dy]) posée seulement dans ce polygone (x1, y1, x2, y2, …) : le bord de leur assiette sous leur titre. */
  contour?: number[];
  /** « lettres » : le cerne est plus sombre que ce seuil (100 par défaut ; plus bas sur un fond sombre). */
  noir?: number;
  /** Retouche : rend le grain de la photo aux pixels refaits (0 à 1). */
  grain?: number;
  /** `tiktok` : en SemiBold. */
  gras?: boolean;
  /** `etiquette` : la couleur de l'étiquette (blanc par défaut) et celle du texte (noir par défaut) : ses jours turquoise à texte blanc. */
  fond?: string;
  encre?: string;
  /** `flou` : un flou doux de ce rayon (px), fondu sur ses bords, au lieu de la pixellisation : une marque qui ne se lit plus, sans carrés. */
  doux?: number;
  /** `tiktok` : l'épaisseur du cerne noir, en part de la taille (0,09 par défaut ; leurs légendes épaisses : 0,15). */
  cerne?: number;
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
/** Une de leurs slides (`image`), ou la slide Calyra ajoutée (`taille` [l, h], sans image source). */
export type Slide = { image?: string; taille?: [number, number]; ajoutee?: boolean; zones: Zone[]; [langue: string]: unknown };
export type Source = { source: string; url?: string; slide?: number; banque?: string };
export type Post = {
  id: string;
  format: "remake";
  source: { url: string; vues: number; publie_le?: string; accroche: string };
  titre: Record<string, string>;
  legendes: Record<string, string>;
  musique: { titre: string; url: string };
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
const AVEC_TEXTE = new Set(["titre", "serif", "tiktok", "etiquette"]);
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
  ctx.font = `${taille}px "${nom}", "RC Emoji"`;
  ctx.letterSpacing = `${espace * taille}px`;
}
// --- Effacer un texte, sans IA ------------------------------------------------

/** Retouche par diffusion : les pixels du texte (plus clairs, ou plus sombres, que le fond de la zone), élargis, refaits de leurs voisins. */
function retoucher(ctx: Ctx, [x, y, l, h]: Zone["box"], teinte: "clair" | "sombre" | "cerne" | "lettres" = "clair", coupes?: [number, number], remplissage: "diffusion" | "miroir" = "diffusion", noirMax = 100, grain = 0) {
  // (En miroir, on refait le texte de la photo au-dessus et en dessous : on lit plus haut et plus bas.)
  const m = 8, mv = remplissage === "miroir" ? 130 : 8;
  const X = Math.max(0, x - m), Y = Math.max(0, y - mv);
  const W = Math.min(L, x + l + m) - X, Hh = Math.min(H, y + h + mv) - Y;
  const img = ctx.getImageData(X, Y, W, Hh);
  const d = img.data;
  const lum = (i: number) => 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
  // Le fond : la luminance médiane de la zone ; le texte : nettement plus clair, et presque blanc.
  const ls: number[] = [];
  for (let j = y - Y; j < y - Y + h; j++) for (let i = x - X; i < x - X + l; i++) ls.push(lum((j * W + i) * 4));
  ls.sort((a, b) => a - b);
  const med = ls[Math.floor(ls.length / 2)];
  const seuil = Math.min(238, Math.max(med + 22, 175));
  // Leurs lettres sombres (#2A1D19) : nettement plus sombres que la photo autour.
  const seuilSombre = Math.max(18, Math.min(med - 28, 125));
  const masque = new Uint8Array(W * Hh);
  if (teinte === "lettres") {
    // « lettres » (leurs phrases TikTok sur un fond clair ou chargé) : seulement le blanc pur
    // qui touche un cerne noir, et le noir qui touche ce blanc ; jamais un fond clair seul
    // (une nappe, un bord d'assiette), qui n'a pas de cerne.
    const blanc = (k: number) => Math.min(d[k], d[k + 1], d[k + 2]) >= 222;
    const noir = (k: number) => lum(k) < noirMax;
    const pres = (i: number, j: number, test: (k: number) => boolean, r: number) => {
      for (let b = Math.max(0, j - r); b <= Math.min(Hh - 1, j + r); b++)
        for (let a = Math.max(0, i - r); a <= Math.min(W - 1, i + r); a++) if (test((b * W + a) * 4)) return true;
      return false;
    };
    const lettre = new Uint8Array(W * Hh);
    for (let j = y - Y; j < y - Y + h; j++)
      for (let i = x - X; i < x - X + l; i++) if (blanc((j * W + i) * 4) && pres(i, j, noir, 5)) lettre[j * W + i] = 1;
    for (let j = y - Y; j < y - Y + h; j++)
      for (let i = x - X; i < x - X + l; i++) {
        const k = (j * W + i) * 4;
        if (lettre[j * W + i]) masque[j * W + i] = 1;
        else if (noir(k) && pres(i, j, (kk) => lettre[kk / 4] === 1, 5)) masque[j * W + i] = 1;
      }
    for (let pass = 0; pass < 3; pass++) {
      const avant = masque.slice();
      for (let j = 1; j < Hh - 1; j++)
        for (let i = 1; i < W - 1; i++)
          if (!avant[j * W + i] && (avant[j * W + i - 1] || avant[j * W + i + 1] || avant[(j - 1) * W + i] || avant[(j + 1) * W + i])) masque[j * W + i] = 1;
    }
  } else
  for (let j = y - Y; j < y - Y + h; j++)
    for (let i = x - X; i < x - X + l; i++) {
      const k = (j * W + i) * 4;
      if (teinte !== "sombre" ? lum(k) > seuil && Math.min(d[k], d[k + 1], d[k + 2]) > 160 : lum(k) < seuilSombre) masque[j * W + i] = 1;
    }
  // Élargi de 3 px (le liseré clair et l'ombre douce autour des lettres) ; de 6 px pour le
  // texte TikTok (« cerne » : ses lettres blanches cernées de noir, le cerne compris).
  for (let pass = 0; pass < (teinte === "lettres" ? 0 : teinte === "cerne" ? 6 : 3); pass++) {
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
  // (Le texte TikTok : seulement ce qui reste de son cerne noir, à 3 px au plus.)
  for (let j = 0; j < Hh; j++)
    for (let i = 0; i < W; i++) {
      if (teinte === "lettres" || !proche[j * W + i] || masque[j * W + i]) continue;
      const v = lum((j * W + i) * 4);
      if (teinte === "cerne" ? v < Math.max(60, med - 40) : Math.abs(v - med) > 12) masque[j * W + i] = 1;
    }
  // Un collage : chaque pixel n'est refait que de pixels de sa photo.
  const cellule = (i: number, j: number) => (coupes ? (X + i >= coupes[0] ? 1 : 0) + (Y + j >= coupes[1] ? 2 : 0) : 0);
  const rempli = masque.slice();
  if (remplissage === "miroir") {
    // "miroir" : sur une photo à grain (granit, table, clavier) qu'une diffusion lisse en taches,
    // chaque colonne du masque reprend EN MIROIR la photo juste au-dessus et juste en dessous
    // (de la même photo du collage), fondues sur 8 px au milieu. Le grain reste.
    const orig = new Uint8ClampedArray(d);
    const libre = (i: number, j: number, c: number) => j >= 0 && j < Hh && !rempli[j * W + i] && cellule(i, j) === c;
    for (let i = 0; i < W; i++) {
      for (let a = 0; a < Hh; a++) {
        if (!rempli[a * W + i]) continue;
        const c = cellule(i, a);
        let b = a;
        while (b + 1 < Hh && rempli[(b + 1) * W + i] && cellule(i, b + 1) === c) b++;
        let ka = 0, kb = 0;
        while (ka < 120 && libre(i, a - 1 - ka, c)) ka++;
        while (kb < 120 && libre(i, b + 1 + kb, c)) kb++;
        const ligne = (haut: boolean, t: number) => {
          const k = haut ? ka : kb;
          const p = t % (2 * k), u = p < k ? p : 2 * k - 1 - p;
          return haut ? a - 1 - u : b + 1 + u;
        };
        const mil = (b - a) / 2;
        for (let q = a; q <= b; q++) {
          let wh = ka ? 1 : 0, wb = kb ? 1 : 0;
          if (wh && wb) {
            const f = Math.min(1, Math.max(0, (q - a - mil) / 8 + 0.5));
            wh = 1 - f;
            wb = f;
          }
          if (!wh && !wb) continue;
          let r = 0, g = 0, bl = 0;
          if (wh) {
            const k = (ligne(true, q - a) * W + i) * 4;
            r += orig[k] * wh; g += orig[k + 1] * wh; bl += orig[k + 2] * wh;
          }
          if (wb) {
            const k = (ligne(false, b - q) * W + i) * 4;
            r += orig[k] * wb; g += orig[k + 1] * wb; bl += orig[k + 2] * wb;
          }
          const k = (q * W + i) * 4;
          d[k] = r / (wh + wb); d[k + 1] = g / (wh + wb); d[k + 2] = bl / (wh + wb);
        }
        a = b;
      }
    }
    ctx.putImageData(img, X, Y);
    return;
  }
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
            if (ii < 0 || jj < 0 || ii >= W || jj >= Hh || masque[jj * W + ii] || cellule(ii, jj) !== cellule(i, j)) continue;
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
  // Le texte TikTok cerné (de grands trous, des lignes serrées) : puis une relaxation (chaque
  // pixel refait, la moyenne de ses 4 voisins, 250 fois), la pelure y laisse des facettes.
  // (Pas ailleurs : elle lisserait le grain du bois sous leurs petits textes.)
  const refaits: number[] = [];
  for (let q = 0; q < W * Hh; q++) if (rempli[q]) refaits.push(q);
  for (let tour = 0; teinte === "cerne" && tour < 250; tour++)
    for (const q of refaits) {
      const i = q % W, j = (q - i) / W;
      if (i < 1 || j < 1 || i >= W - 1 || j >= Hh - 1) continue;
      const c0 = cellule(i, j);
      for (let c = 0; c < 3; c++) {
        let s = 0, n = 0;
        for (const v of [q - 1, q + 1, q - W, q + W]) {
          const vi = v % W, vj = (v - vi) / W;
          if (cellule(vi, vj) !== c0) continue;
          s += d[v * 4 + c];
          n++;
        }
        if (n) d[q * 4 + c] = s / n;
      }
    }
  // Un léger lissage des seuls pixels refaits.
  for (let pass = 0; pass < 2; pass++) {
    const src = new Uint8ClampedArray(d);
    for (let j = 1; j < Hh - 1; j++)
      for (let i = 1; i < W - 1; i++) {
        if (!rempli[j * W + i]) continue;
        for (let c = 0; c < 3; c++) {
          let s = 0;
          let n = 0;
          for (let dj = -1; dj <= 1; dj++)
            for (let di = -1; di <= 1; di++) {
              if (cellule(i + di, j + dj) !== cellule(i, j)) continue;
              s += src[((j + dj) * W + i + di) * 4 + c];
              n++;
            }
          d[(j * W + i) * 4 + c] = s / n;
        }
      }
  }
  if (grain) {
    // Le grain de la photo (une assiette mouchetée, un granit) : chaque pixel refait reçoit
    // l'écart à sa moyenne locale d'un pixel intact tiré au hasard tout près (même photo).
    const orig = new Uint8ClampedArray(d);
    const moy = (i: number, j: number, c: number) => {
      let s = 0, n = 0;
      for (let dj = -3; dj <= 3; dj++)
        for (let di = -3; di <= 3; di++) {
          const ii = i + di, jj = j + dj;
          if (ii < 0 || jj < 0 || ii >= W || jj >= Hh || rempli[jj * W + ii]) continue;
          s += orig[(jj * W + ii) * 4 + c]; n++;
        }
      return n ? s / n : orig[(j * W + i) * 4 + c];
    };
    let graine = 12345;
    const alea = () => ((graine = (graine * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    for (let j = 0; j < Hh; j++)
      for (let i = 0; i < W; i++) {
        if (!rempli[j * W + i]) continue;
        for (let essai = 0; essai < 40; essai++) {
          const ii = Math.round(i + (alea() - 0.5) * 60), jj = Math.round(j + (alea() - 0.5) * 60);
          if (ii < 3 || jj < 3 || ii >= W - 3 || jj >= Hh - 3 || rempli[jj * W + ii] || cellule(ii, jj) !== cellule(i, j)) continue;
          const k = (jj * W + ii) * 4, q = (j * W + i) * 4;
          for (let c = 0; c < 3; c++) d[q + c] = orig[q + c] + (orig[k + c] - moy(ii, jj, c)) * grain;
          break;
        }
      }
  }
  ctx.putImageData(img, X, Y);
}
/** Chaque rangée de la zone reprend la couleur de ses bords (un fond uni ou un dégradé). */
function rangs(ctx: Ctx, [x, y, l, h]: Zone["box"]) {
  // Chaque point de la zone : le fond des quatre bords, mêlé selon sa distance à chacun
  // (un fond uni ou en dégradé, sans bande visible ; les bords lus sur 4 px et lissés).
  const img = ctx.getImageData(x, y, l, h);
  const d = img.data;
  const lis = (i: number, j: number, c: number) => {
    let s = 0, n = 0;
    for (let dj = -3; dj <= 3; dj++)
      for (let di = -3; di <= 3; di++) {
        const ii = Math.min(l - 1, Math.max(0, i + di)), jj = Math.min(h - 1, Math.max(0, j + dj));
        s += d[(jj * l + ii) * 4 + c]; n++;
      }
    return s / n;
  };
  const G: number[][] = [], D: number[][] = [], Hh: number[][] = [], B: number[][] = [];
  for (let j = 0; j < h; j++) { G.push([0, 1, 2].map((c) => lis(2, j, c))); D.push([0, 1, 2].map((c) => lis(l - 3, j, c))); }
  for (let i = 0; i < l; i++) { Hh.push([0, 1, 2].map((c) => lis(i, 2, c))); B.push([0, 1, 2].map((c) => lis(i, h - 3, c))); }
  for (let j = 0; j < h; j++)
    for (let i = 0; i < l; i++) {
      const wg = 1 / (i + 1), wd = 1 / (l - i), wh = 1 / (j + 1), wb = 1 / (h - j);
      const t = wg + wd + wh + wb, k = (j * l + i) * 4;
      for (let c = 0; c < 3; c++) d[k + c] = (G[j][c] * wg + D[j][c] * wd + Hh[i][c] * wh + B[i][c] * wb) / t;
    }
  ctx.putImageData(img, x, y);
}
/**
 * La lumière d'une pièce : la photo prise ailleurs n'a pas la même (le haut de leur table est
 * plus clair que sous leur titre, l'ombre de l'assiette assombrit sa gauche). Chaque colonne de
 * la pièce reçoit l'écart (photo − pièce) mesuré sur 6 px juste au-dessus de son bord haut et juste
 * en dessous de son bord bas, sans les pixels d'un texte (écart de plus de 35), lissé sur 161 px
 * (des écarts colonne par colonne feraient des bandes), les colonnes sans mesure interpolées
 * entre leurs voisines, puis du haut vers le bas de la colonne. Un bord coupé par le `contour`
 * (le bord d'une assiette) ne compte pas.
 */
function raccorder(ctx: Ctx, p: Ctx, src: Image, [X0, Y0, W, Hp]: Zone["box"], [dx, dy]: [number, number], contour?: number[]) {
  const m = 6;
  const cw = ctx.canvas.width, ch = ctx.canvas.height;
  const xa = Math.max(0, X0), xb = Math.min(cw, X0 + W);
  const ya = Math.max(0, Y0 - m), yb = Math.min(ch, Y0 + Hp + m);
  const w = xb - xa, hh = yb - ya;
  if (w <= 0 || hh <= 0) return;
  const D = ctx.getImageData(xa, ya, w, hh).data;
  const tc = createCanvas(w, hh).getContext("2d");
  tc.drawImage(src, xa + dx, ya + dy, w, hh, 0, 0, w, hh);
  const S = tc.getImageData(0, 0, w, hh).data;
  let dedans: Uint8ClampedArray | null = null;
  if (contour) {
    const mx = createCanvas(w, hh).getContext("2d");
    mx.beginPath();
    for (let k = 0; k < contour.length; k += 2) mx.lineTo(contour[k] - xa, contour[k + 1] - ya);
    mx.closePath();
    mx.fillStyle = "#fff";
    mx.fill();
    dedans = mx.getImageData(0, 0, w, hh).data;
  }
  const pa = Y0 - ya, pb = Y0 + Hp - 1 - ya;
  const A = new Int32Array(w).fill(-1), Z = new Int32Array(w).fill(-1);
  const bord = (n: number) => ({ v: new Float32Array(n * 3), ok: new Uint8Array(n) });
  const haut = bord(w), bas = bord(w);
  const ecart = (i: number, j0: number, j1: number, o: { v: Float32Array; ok: Uint8Array }) => {
    const sm = [0, 0, 0];
    let n = 0;
    for (let j = Math.max(0, j0); j <= Math.min(hh - 1, j1); j++) {
      const k = (j * w + i) * 4;
      const e = [D[k] - S[k], D[k + 1] - S[k + 1], D[k + 2] - S[k + 2]];
      if (Math.abs(0.299 * e[0] + 0.587 * e[1] + 0.114 * e[2]) > 35) continue;
      for (let c = 0; c < 3; c++) sm[c] += e[c];
      n++;
    }
    if (!n) return;
    for (let c = 0; c < 3; c++) o.v[i * 3 + c] = sm[c] / n;
    o.ok[i] = 1;
  };
  for (let i = 0; i < w; i++) {
    for (let j = Math.max(0, pa); j <= Math.min(hh - 1, pb); j++)
      if (!dedans || dedans[(j * w + i) * 4 + 3] > 127) {
        if (A[i] < 0) A[i] = j;
        Z[i] = j;
      }
    if (A[i] < 0) continue;
    if (A[i] === pa) ecart(i, A[i] - m, A[i] - 1, haut);
    if (Z[i] === pb) ecart(i, Z[i] + 1, Z[i] + m, bas);
  }
  const lisse = (o: { v: Float32Array; ok: Uint8Array }) => {
    const v = new Float32Array(w * 3), ok = new Uint8Array(w);
    for (let i = 0; i < w; i++) {
      if (!o.ok[i]) continue;
      const sm = [0, 0, 0];
      let n = 0;
      for (let q = Math.max(0, i - 80); q <= Math.min(w - 1, i + 80); q++) {
        if (!o.ok[q]) continue;
        for (let c = 0; c < 3; c++) sm[c] += o.v[q * 3 + c];
        n++;
      }
      for (let c = 0; c < 3; c++) v[i * 3 + c] = sm[c] / n;
      ok[i] = 1;
    }
    const mesures = [...ok.keys()].filter((i) => ok[i]);
    if (!mesures.length) return null;
    // Les colonnes sans mesure : interpolées entre les deux mesures voisines (ou la plus proche).
    for (let i = 0; i < w; i++) {
      if (ok[i]) continue;
      const g = mesures.filter((q) => q < i).pop(), d = mesures.find((q) => q > i);
      for (let c = 0; c < 3; c++)
        v[i * 3 + c] = g === undefined ? v[d! * 3 + c] : d === undefined ? v[g * 3 + c] : v[g * 3 + c] + ((v[d * 3 + c] - v[g * 3 + c]) * (i - g)) / (d - g);
    }
    return v;
  };
  const H1 = lisse(haut), B1 = lisse(bas);
  if (!H1 && !B1) return;
  const P = p.getImageData(0, 0, W, Hp);
  const pd = P.data;
  for (let pj = 0; pj < Hp; pj++)
    for (let pi = 0; pi < W; pi++) {
      const i = X0 + pi - xa, j = Y0 + pj - ya;
      if (i < 0 || i >= w || A[i] < 0) continue;
      const t = Z[i] > A[i] ? Math.min(1, Math.max(0, (j - A[i]) / (Z[i] - A[i]))) : 0;
      const k = (pj * W + pi) * 4;
      for (let c = 0; c < 3; c++) pd[k + c] += H1 && B1 ? H1[i * 3 + c] * (1 - t) + B1[i * 3 + c] * t : (H1 ?? B1)![i * 3 + c];
    }
  p.putImageData(P, 0, 0);
}
/** Recopie la photo décalée de (dx, dy) sur la zone, bords fondus sur 14 px, sa lumière raccordée. */
function rapiecer(ctx: Ctx, src: Image, [x, y, l, h]: Zone["box"], [dx, dy]: [number, number], contour?: number[]) {
  const f = 14;
  const piece = createCanvas(l + 2 * f, h + 2 * f);
  const p = piece.getContext("2d");
  p.drawImage(src, x - f + dx, y - f + dy, l + 2 * f, h + 2 * f, 0, 0, l + 2 * f, h + 2 * f);
  raccorder(ctx, p, src, [x - f, y - f, l + 2 * f, h + 2 * f], [dx, dy], contour);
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
  ctx.save();
  if (contour) {
    ctx.beginPath();
    for (let k = 0; k < contour.length; k += 2) ctx.lineTo(contour[k], contour[k + 1]);
    ctx.closePath();
    ctx.clip();
  }
  ctx.drawImage(piece, x - f, y - f);
  ctx.restore();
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
/** Coupé au même nombre de lignes, mais les plus égales possible (jamais un mot seul en dernière ligne). */
function coupeEgale(ctx: Ctx, texte: string, max: number): string[] {
  const ls = coupe(ctx, texte, max);
  if (ls.length < 2) return ls;
  let bas = 0, haut = max;
  while (haut - bas > 2) {
    const m = (bas + haut) / 2;
    if (coupe(ctx, texte, m).length <= ls.length && !coupe(ctx, texte, m).some((x) => ctx.measureText(x).width > m)) haut = m;
    else bas = m;
  }
  return coupe(ctx, texte, haut);
}
function ajuste(ctx: Ctx, st: Style, texte: string, depart: number, l: number, h: number, ou: string): { taille: number; lignes: string[] } {
  for (let t = depart; t >= depart * st.min; t -= Math.max(0.5, depart * 0.015)) {
    police(ctx, st.police, t, st.espace);
    const ls = coupeEgale(ctx, texte, l);
    if (!ls.some((x) => ctx.measureText(x).width > l) && ls.length <= st.lignes && (ls.length - 1) * t * st.pas + t * 0.95 <= h) return { taille: t, lignes: ls };
  }
  throw new Error(`${ou} : « ${texte.slice(0, 80)} » ne tient pas dans sa zone (${l} × ${h}), même réduit à ${Math.round(st.min * 100)} %`);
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
/** Un flou gaussien dans la box, fondu sur 16 px à ses bords (la photo autour ne bouge pas). */
function adoucir(ctx: Ctx, [x, y, l, h]: Zone["box"], rayon: number) {
  const f = 16, m = rayon * 3;
  const W = ctx.canvas.width, Hc = ctx.canvas.height;
  const sx = Math.max(0, x - m), sy = Math.max(0, y - m);
  const sw = Math.min(W, x + l + m) - sx, sh = Math.min(Hc, y + h + m) - sy;
  const flou = createCanvas(sw, sh);
  const g = flou.getContext("2d");
  g.filter = `blur(${rayon}px)`;
  g.drawImage(ctx.canvas, sx, sy, sw, sh, 0, 0, sw, sh);
  const piece = createCanvas(l, h);
  const p = piece.getContext("2d");
  p.drawImage(flou, x - sx, y - sy, l, h, 0, 0, l, h);
  p.globalCompositeOperation = "destination-in";
  // Pas de fondu du côté où la box touche le bord de la slide (sinon le bord reste net).
  const bords = [[x <= 0, x + l >= W], [y <= 0, y + h >= Hc]];
  for (const [k, [a, b]] of ([[l, 0], [0, h]] as const).entries()) {
    const gr = p.createLinearGradient(0, 0, a, b);
    const n = a || b;
    const [debut, fin] = bords[k];
    gr.addColorStop(0, debut ? "rgba(0,0,0,1)" : "rgba(0,0,0,0)");
    gr.addColorStop(Math.min(0.5, f / n), "rgba(0,0,0,1)");
    gr.addColorStop(Math.max(0.5, 1 - f / n), "rgba(0,0,0,1)");
    gr.addColorStop(1, fin ? "rgba(0,0,0,1)" : "rgba(0,0,0,0)");
    p.fillStyle = gr;
    p.fillRect(0, 0, l, h);
  }
  ctx.drawImage(piece, x, y);
}
async function remplacer(ctx: Ctx, [x, y, l, h]: Zone["box"], src: string) {
  const im = await image(src);
  const k = Math.max(l / im.width, h / im.height);
  const sw = l / k, sh = h / k;
  ctx.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, x, y, l, h);
}

// ---------------------------------------------------------------------------

export async function rendreSlide(post: Post, s: Slide, langue: string): Promise<Buffer> {
  const n = post.slides.indexOf(s) + 1;
  const ou = `${post.id} ${langue} #${n}`;
  let src: Image | null = null;
  let c;
  if (s.image) {
    src = await image(s.image);
    if (src.width !== L) throw new Error(`${ou} : ${s.image} fait ${src.width} px de large, attendu ${L} (npm run source les y ramène)`);
    c = createCanvas(L, src.height);
  } else {
    if (!s.ajoutee || !s.taille) throw new Error(`${ou} : une slide sans image est la slide Calyra ajoutée (\`ajoutee\`, \`taille\`)`);
    c = createCanvas(s.taille[0], s.taille[1]);
  }
  H = c.height;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, c.width, c.height);
  if (src) ctx.drawImage(src, 0, 0);
  const t = textes(s, langue) ?? {};
  for (const z of s.zones) {
    const [x, y, l, h] = z.box;
    if (x < 0 || y < 0 || x + l > c.width || y + h > c.height) throw new Error(`${ou} : la zone ${z.id} sort de la slide`);
    if (z.type === "flou") {
      if (z.doux) adoucir(ctx, z.box, z.doux);
      else flouter(ctx, z.box);
      continue;
    }
    if (z.type === "image") {
      if (!z.src) throw new Error(`${ou} : la zone image ${z.id} sans \`src\``);
      await remplacer(ctx, z.box, z.src);
      continue;
    }
    const couleur = z.couleur ?? (z.type === "tiktok" ? "cerne" : "sombre");
    if (z.type === "etiquette") {
      // Leur étiquette effacée en entier (sa box la serre, 4 px autour), puis la nôtre,
      // à sa hauteur, centrée au même endroit, à la largeur du texte de la langue.
      const methode: Effacement = z.efface ?? "rangs";
      if (src && methode !== "aucun") {
        if (methode === "rangs") rangs(ctx, z.box);
        else if (methode === "masque" || methode === "miroir") retoucher(ctx, z.box, "clair", z.coupes, methode === "miroir" ? "miroir" : "diffusion", 100, z.grain ?? 0);
        else rapiecer(ctx, src, z.box, methode, z.contour);
      }
      const texte = t[z.id];
      if (typeof texte !== "string" || !texte.trim()) throw new Error(`${ou} : texte manquant pour la zone ${z.id}`);
      const st = STYLE.etiquette;
      const marge = 4, pad = 29; // marge : leur étiquette dans sa box
      let taille = z.taille ?? st.taille;
      let lignes = [texte];
      if (src) {
        // Sur leur slide : une ligne, à leur hauteur d'étiquette.
        police(ctx, st.police, taille, 0);
        while (ctx.measureText(texte).width + 2 * pad > L - 120 && taille > st.taille * st.min) police(ctx, st.police, --taille, 0);
      } else {
        // Sur la slide ajoutée : le bloc tient dans sa box, sur plusieurs lignes au besoin.
        const r = ajuste(ctx, { ...st, lignes: 5 }, texte, taille, l - 2 * pad, h - 2 * marge - 30, `${ou} ${z.id}`);
        taille = r.taille;
        lignes = r.lignes;
        police(ctx, st.police, taille, 0);
      }
      const cap = ctx.measureText("H").actualBoundingBoxAscent;
      const pasL = taille * 1.22;
      // Sur leur slide, la nôtre couvre toute la leur (sa box moins 1 px) : rien de la leur
      // ni de la retouche ne dépasse ; un mot plus long l'élargit, à leurs marges.
      const nat = Math.round(Math.max(...lignes.map((x) => ctx.measureText(x).width)) + 2 * pad);
      const lw = src ? Math.max(nat, l - 2) : nat;
      const hl = src ? h - 2 : Math.round((lignes.length - 1) * pasL + cap + taille * 0.78);
      const cx = x + l / 2, cy = y + h / 2;
      ctx.save();
      ctx.fillStyle = z.fond ?? "#FFFFFF";
      ctx.beginPath();
      ctx.roundRect(Math.round(cx - lw / 2), Math.round(cy - hl / 2), lw, hl, 11);
      ctx.fill();
      ctx.fillStyle = z.encre ?? "#000000";
      // Les capitales centrées dans l'étiquette, comme les leurs (accents et jambages débordent).
      const base0 = cy - ((lignes.length - 1) * pasL) / 2 + cap / 2;
      for (const [i, ln] of lignes.entries()) ctx.fillText(ln, cx - ctx.measureText(ln).width / 2, base0 + i * pasL);
      ctx.restore();
      continue;
    }
    const sombre = couleur === "sombre";
    if (z.type !== "calyra" && src && z.efface !== "aucun") {
      const methode: Effacement = z.efface ?? (z.type === "efface" ? "rangs" : "masque");
      if (methode === "masque" || methode === "miroir") retoucher(ctx, z.box, couleur, z.coupes, methode === "miroir" ? "miroir" : "diffusion", z.noir ?? 100, z.grain ?? 0);
      else if (methode === "rangs") rangs(ctx, z.box);
      else rapiecer(ctx, src, z.box, methode, z.contour);
    }
    if (z.type === "masque" || z.type === "efface") continue;
    if (z.type === "calyra") {
      if (!carteComplete(t.carte)) throw new Error(`${ou} : la capture de Calyra sans ses libellés (carte)`);
      await caseCalyra(ctx, z.box, t.carte!, z.rotation ?? 0);
      continue;
    }
    let texte = t[z.id];
    if (typeof texte !== "string" || !texte.trim()) throw new Error(`${ou} : texte manquant pour la zone ${z.id}`);
    // `gras` : le texte TikTok en SemiBold (les jours de @recetassaludables_3, plus épais que ses phrases).
    const st = z.gras ? { ...STYLE[z.type], police: POLICE.gras } : STYLE[z.type];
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
      if (z.type === "tiktok") {
        // Leur texte TikTok : blanc, cerné de noir.
        ctx.lineJoin = "round";
        ctx.lineWidth = r.taille * (z.cerne ?? 0.09);
        ctx.strokeStyle = "rgba(0,0,0,0.85)";
        ctx.strokeText(ln, lx, ly);
        ctx.fillStyle = "#FFFFFF";
        ctx.fillText(ln, lx, ly);
      } else if (z.type === "titre") {
        ctx.fillStyle = "#3B2A22";
        ctx.fillText(ln, lx, ly);
      } else if (sombre) {
        // Ses jours et ses aliments : brun foncé, avec un halo blanc.
        ctx.save();
        ctx.shadowColor = "rgba(255,255,255,0.9)";
        ctx.shadowBlur = r.taille * 0.35;
        ctx.fillStyle = "#2A1D19";
        ctx.fillText(ln, lx, ly);
        ctx.fillText(ln, lx, ly);
        ctx.restore();
      } else {
        ctx.save();
        ctx.shadowColor = "rgba(0,0,0,0.45)";
        ctx.shadowBlur = r.taille * 0.2;
        ctx.shadowOffsetY = 1;
        ctx.fillStyle = "#FFFFFF";
        ctx.fillText(ln, lx, ly);
        ctx.restore();
      }
    }
    ctx.letterSpacing = "0px";
  }
  // Qualité 82 : 7 langues × 7 à 8 photos doivent tenir dans un dépôt (la fonction `pods`
  // refuse un corps de 30 Mo : HTTP 546).
  return retirerMetadonnees(c.toBuffer("image/jpeg", 82));
}
