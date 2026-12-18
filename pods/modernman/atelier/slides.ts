// Le rendu des remakes de @the.modern.man (Calyra), podz 57.
//
// Sans IA, comme les podz 40 à 56 : on part de SES slides (`npm run source`,
// 1080 × 1920) ; ses photos et ses objets détourés restent au pixel près.
// Seuls ses TEXTES sont effacés et réécrits dans la langue du compte, dans des
// polices proches des siennes (polices.ts).
//
// Son papier froissé est LE MÊME sur toutes ses slides (relevé du 02/12 : écart
// moyen de 1 niveau sur 255 entre deux slides, le bruit du JPEG). `npm run
// papier` le recompose sans texte (images/source/<post>/papier.jpg) : chaque
// pixel pris dans une de ses slides où il est nu. Effacer un texte sur le
// papier, c'est donc remettre SON papier à cet endroit (`efface: "papier"`,
// défaut des zones `efface`), sans tache ni dégradé.
//
// Les zones :
// - `efface` : rend la boîte à son papier (ou `efface: "masque"` : seuls les
//   pixels du texte, `teinte` « sombre » ou « clair », refaits de leurs voisins,
//   pour un texte posé sur une photo) ; `masque` : la même chose, « masque »
//   par défaut ; `flou` : une marque lisible pixellisée ;
// - `titre` : ses grands titres, Bebas Neue en capitales, `souligne` pour ses
//   titres soulignés ; `*mot*` passe le mot dans la couleur `accent` (« HOW
//   *CARDIO* CHANGES YOUR FACE ») ;
// - `entete` (« IMPROVE ALL ASPECTS »), `sous` (Montserrat Bold), `pied`
//   (« SLIDE FOR WHY », Roboto Bold Italic), `blanc` (« slide to learn »,
//   Arimo Bold Italic blanc), `intertitre` et `texte` (Arimo Bold) ;
// - `bloc` : un de ses points (son intertitre, son paragraphe, son « Plan: »),
//   les `parties` empilées de ligne de base en ligne de base (`ecart`), le tout
//   réduit ensemble s'il déborde ; textes `<id>.<cle>` ;
// - `piece` : une boîte reprise d'une autre de ses slides (`de`), au même
//   endroit (sa flèche) : le papier étant le même, la pièce ne se voit pas ;
// - `calyra` : la vraie capture de Calyra (l'accueil, sa carte calories et
//   macros), libellés réécrits dans la langue, SANS le logo ni le nom de
//   l'appli en tête de l'écran (Adrien, 02/12 : « pas de logo calyra »).
// La slide Calyra ajoutée (`ajoutee`) n'a pas d'image à lui : elle part de son
// papier recomposé (`fond`).
// Coordonnées dans sa slide (1080 × 1920), la sortie aussi.

import { type Canvas, createCanvas, loadImage, type Image } from "@napi-rs/canvas";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { POLICE } from "./polices.ts";

export const RACINE = join(import.meta.dirname, "..");
export const L = 1080;
/** La hauteur de la slide en cours de rendu. */
export let H = 1920;
export const CAPTURE_CALYRA = "assets/calyra/capture-accueil.png";

type Style = {
  police: string;
  taille: number;
  /** Interlettrage, en em. */
  espace: number;
  /** Interligne, en tailles. */
  pas: number;
  /** Réduction permise (fraction de la taille de départ). */
  min: number;
  lignes: number;
  /** Hauteur de capitale, en em (pour poser la première ligne de base). */
  cap: number;
  casse?: "majuscules";
  /** Le soulignement : [décalage sous la ligne de base, épaisseur], en em. */
  trait: [number, number];
  /** La police des `^mots^` (son gras au fil d'une ligne regular). */
  gras?: string;
};
/** Ses réglages, mesurés sur ses slides (02/12, `donnees/calibre.mjs`). */
const STYLE: Record<TypeTexte, Style> = {
  titre: { police: POLICE.titre, taille: 143, espace: 0.052, pas: 1.18, min: 0.45, lignes: 3, cap: 0.7, casse: "majuscules", trait: [0.035, 0.063] },
  entete: { police: POLICE.entete, taille: 28.6, espace: 0.045, pas: 1.16, min: 0.6, lignes: 2, cap: 0.7, casse: "majuscules", trait: [0.08, 0.06] },
  sous: { police: POLICE.sous, taille: 53.6, espace: 0, pas: 1.4, min: 0.5, lignes: 3, cap: 0.7, trait: [0.08, 0.06] },
  pied: { police: POLICE.pied, taille: 47, espace: 0.03, pas: 1.1, min: 0.55, lignes: 1, cap: 0.711, casse: "majuscules", trait: [0.08, 0.06] },
  blanc: { police: POLICE.italique, taille: 44, espace: 0, pas: 1.1, min: 0.6, lignes: 1, cap: 0.69, trait: [0.08, 0.06] },
  intertitre: { police: POLICE.arimo, taille: 51, espace: 0, pas: 1.2, min: 0.6, lignes: 2, cap: 0.69, trait: [0.065, 0.065] },
  texte: { police: POLICE.arimo, taille: 37.5, espace: 0, pas: 1.21, min: 0.7, lignes: 5, cap: 0.69, trait: [0.065, 0.065] },
  corps: { police: POLICE.lato, taille: 38, espace: 0, pas: 1.4, min: 0.7, lignes: 6, cap: 0.72, trait: [0.08, 0.06] },
  cellule: { police: POLICE.arimoR, taille: 38, espace: 0, pas: 1.48, min: 0.7, lignes: 3, cap: 0.716, trait: [0.08, 0.06] },
  italique: { police: POLICE.arimoI, taille: 30, espace: 0, pas: 1.2, min: 0.6, lignes: 1, cap: 0.716, trait: [0.08, 0.06] },
  liste: { police: POLICE.entete, gras: POLICE.sous, taille: 40, espace: 0.04, pas: 1.22, min: 0.7, lignes: 6, cap: 0.7, trait: [0.08, 0.06] },
};
/** Ses couleurs (cœur des lettres, relevé du 02/12). */
export const COULEURS = {
  noir: "#161616",
  encre: "#050505",
  rouge: "#CB0307",
  vert: "#158B2E",
  gris: "#444340",
  grisfonce: "#3C3B38",
  blanc: "#F5F4F2",
  marine: "#152849",
  orange: "#E06A1B",
  brun: "#954719",
  bleu: "#2119A3",
} as const;
export type Couleur = keyof typeof COULEURS;

type TypeTexte = "titre" | "entete" | "sous" | "pied" | "blanc" | "intertitre" | "texte" | "corps" | "liste" | "cellule" | "italique";
const TEXTES = new Set<string>(["titre", "entete", "sous", "pied", "blanc", "intertitre", "texte", "corps", "liste", "cellule", "italique"]);
export type Effacement = "papier" | "masque" | "miroir" | "rangs" | "aucun" | [number, number];
export type Partie = {
  cle: string;
  type: "intertitre" | "texte";
  couleur?: Couleur;
  /** De la dernière ligne de base de la partie précédente à la première de celle-ci (px, à taille pleine). */
  ecart?: number;
  souligne?: boolean;
  lignes?: number;
  taille?: number;
  pas?: number;
};
export type Zone = {
  id: string;
  type: TypeTexte | "bloc" | "calyra" | "piece" | "masque" | "efface" | "flou";
  /** x, y, largeur, hauteur, dans sa slide (1080 × 1920). */
  box: [number, number, number, number];
  /** Taille de départ, interlettrage (em), interligne, lignes : sinon ceux du type. */
  taille?: number;
  espace?: number;
  pas?: number;
  lignes?: number;
  /** Comment effacer : « papier » (défaut d'`efface`), « masque » (défaut de `masque`), … Les zones de texte n'effacent rien par défaut. */
  efface?: Effacement;
  /** `masque` : le texte à retoucher est « sombre » (défaut) ou « clair » (blanc sur sa photo). */
  teinte?: "sombre" | "clair";
  /** `masque` : le seuil de luminance du texte (au-dessus pour « clair », en dessous pour « sombre »), s'il faut épargner une bande de sa photo. */
  seuil?: number;
  couleur?: Couleur;
  /** La couleur des `*mots*`. */
  accent?: Couleur;
  /** La couleur des `~mots~` (vert par défaut). */
  accent2?: Couleur;
  souligne?: boolean;
  align?: "centre" | "gauche" | "droite";
  valign?: "haut" | "centre" | "bas";
  /** `bloc` : ses parties. */
  parties?: Partie[];
  /** `piece` : l'autre de ses slides d'où vient la boîte (images/source/<post>/<n>.jpg). */
  de?: string;
  /** `calyra` : inclinaison en degrés. */
  rotation?: number;
  /** `titre`, `sous` : lignes pleines (coupe au plus long, comme ses paragraphes centrés) au lieu de lignes égales. */
  remplir?: boolean;
  /** Liste numérotée (« 1. … ») : le numéro de chaque paragraphe à gauche, son texte en retrait de tant de px (lignes suivantes comprises). */
  retrait?: number;
  /** Une pièce ([dx, dy]) ou un `papier` posés seulement dans ce polygone (x1, y1, x2, y2, …). */
  contour?: number[];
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
/** Une de ses slides (`image`), ou la slide Calyra ajoutée (`ajoutee`, sur son papier recomposé : `fond`). */
export type Slide = { image?: string; fond?: string; ajoutee?: boolean; zones: Zone[]; [langue: string]: unknown };
export type Source = { source: string; url?: string; slide?: number; slides?: number[] };
export type Post = {
  id: string;
  format: "remake";
  source: { url: string; vues: number; publie_le?: string; accroche: string };
  /** Son papier recomposé, sans texte (`npm run papier`). */
  papier?: string;
  titre: Record<string, string>;
  legendes: Record<string, string>;
  musique: { titre: string; url: string };
  notes?: string;
  /** D'où vient chaque image : ses slides (son post, sa slide), son papier recomposé. */
  images?: Record<string, Source>;
  slides: Slide[];
  type_bleo?: "full_test" | "declinaison";
  parent_contenu_id?: string;
};

export function lirePost(id: string): Post {
  return JSON.parse(readFileSync(join(RACINE, "posts", `${id}.json`), "utf8")) as Post;
}
type Textes = Record<string, string> & { carte?: TexteCalyra };
export const textes = (s: Slide, langue: string) => s[langue] as Textes | undefined;
const carteComplete = (c?: TexteCalyra) => !!c && c.jours?.length === 7 && [c.mois, c.calories, c.proteines, c.lipides, c.glucides, c.micronutriments, c.voir_tout, c.calcium, ...c.jours].every((v) => typeof v === "string" && v.trim() !== "");
/** Les clés de texte d'une zone (une par partie pour un `bloc`). */
const cles = (z: Zone) => (z.type === "bloc" ? (z.parties ?? []).map((p) => `${z.id}.${p.cle}`) : TEXTES.has(z.type) ? [z.id] : []);
/** Une langue est complète quand le titre, la légende et chaque zone ont le leur (et la capture de Calyra ses libellés). */
export function languesCompletes(post: Post): string[] {
  return Object.keys(post.titre).filter(
    (l) =>
      post.legendes[l] &&
      post.slides.every((s) => {
        const t = textes(s, l);
        const besoin = s.zones.filter((z) => cles(z).length || z.type === "calyra");
        if (!besoin.length) return true;
        if (!t) return false;
        return besoin.every((z) => (z.type === "calyra" ? carteComplete(t.carte) : cles(z).every((k) => typeof t[k] === "string" && t[k].trim() !== "")));
      }),
  );
}
/** La slide de l'appli, que l'OS marque `position_app: "calyra"`. */
export const estSlideApp = (s: Slide) => s.zones.some((z) => z.type === "calyra");
export function textesSlide(s: Slide, langue: string): string {
  const t = textes(s, langue);
  if (!t) return "";
  return s.zones
    .flatMap((z) => cles(z).map((k) => t[k] ?? ""))
    .join(" — ")
    .replace(/[*~^]/g, "")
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

/** Retouche par diffusion : les pixels du texte (plus clairs, ou plus sombres, que le fond de la zone), élargis, refaits de leurs voisins. */
export function retoucher(ctx: Ctx, [x, y, l, h]: Zone["box"], teinte: "clair" | "sombre" = "sombre", seuilFixe?: number, contour?: number[]) {
  const m = 8;
  const W0 = ctx.canvas.width, H0 = ctx.canvas.height;
  const X = Math.max(0, x - m), Y = Math.max(0, y - m);
  const W = Math.min(W0, x + l + m) - X, Hh = Math.min(H0, y + h + m) - Y;
  const img = ctx.getImageData(X, Y, W, Hh);
  const d = img.data;
  const lum = (i: number) => 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
  // Le fond : la luminance médiane de la zone ; le texte : nettement plus clair, ou plus sombre.
  const ls: number[] = [];
  for (let j = y - Y; j < y - Y + h; j++) for (let i = x - X; i < x - X + l; i++) ls.push(lum((j * W + i) * 4));
  ls.sort((a, b) => a - b);
  const med = ls[Math.floor(ls.length / 2)];
  const seuil = seuilFixe ?? Math.min(238, Math.max(med + 22, 120));
  const seuilSombre = seuilFixe ?? Math.max(18, Math.min(med - 28, 150));
  // Un `contour` (polygone) : seuls ses pixels peuvent être retouchés (une virgule sur une chaussure, pas le papier autour).
  let dedans: Uint8ClampedArray | null = null;
  if (contour) {
    const mc = createCanvas(W, Hh).getContext("2d");
    mc.beginPath();
    for (let k = 0; k < contour.length; k += 2) mc.lineTo(contour[k] - X, contour[k + 1] - Y);
    mc.closePath();
    mc.fillStyle = "#fff";
    mc.fill();
    dedans = mc.getImageData(0, 0, W, Hh).data;
  }
  const permis = (q: number) => !dedans || dedans[q * 4 + 3] > 127;
  const masque = new Uint8Array(W * Hh);
  for (let j = y - Y; j < y - Y + h; j++)
    for (let i = x - X; i < x - X + l; i++) {
      const k = (j * W + i) * 4;
      if (permis(j * W + i) && (teinte === "clair" ? lum(k) > seuil : lum(k) < seuilSombre)) masque[j * W + i] = 1;
    }
  // Élargi de 3 px (le liseré et l'ombre douce autour des lettres).
  for (let pass = 0; pass < 3; pass++) {
    const avant = masque.slice();
    for (let j = 1; j < Hh - 1; j++)
      for (let i = 1; i < W - 1; i++)
        if (!avant[j * W + i] && permis(j * W + i) && (avant[j * W + i - 1] || avant[j * W + i + 1] || avant[(j - 1) * W + i] || avant[(j + 1) * W + i])) masque[j * W + i] = 1;
  }
  // Ses franges : les pixels qui s'écartent du fond, à 4 px au plus des lettres.
  const proche = masque.slice();
  for (let pass = 0; pass < 4; pass++) {
    const avant = proche.slice();
    for (let j = 1; j < Hh - 1; j++)
      for (let i = 1; i < W - 1; i++)
        if (!avant[j * W + i] && (avant[j * W + i - 1] || avant[j * W + i + 1] || avant[(j - 1) * W + i] || avant[(j + 1) * W + i])) proche[j * W + i] = 1;
  }
  for (let j = 0; j < Hh; j++)
    for (let i = 0; i < W; i++) {
      if (!proche[j * W + i] || masque[j * W + i] || !permis(j * W + i)) continue;
      if (Math.abs(lum((j * W + i) * 4) - med) > 12) masque[j * W + i] = 1;
    }
  // Refaits seulement de leur fond : des pixels de l'autre côté du seuil (jamais le papier blanc
  // autour d'une chaussure noire, ni sa semelle), et dans le `contour` s'il y en a un.
  const source = new Uint8Array(W * Hh);
  for (let q = 0; q < W * Hh; q++) source[q] = !masque[q] && permis(q) && (teinte === "clair" ? lum(q * 4) <= seuil : lum(q * 4) >= seuilSombre) ? 1 : 0;
  diffuser(d, masque, W, Hh, source);
  ctx.putImageData(img, X, Y);
}
/** Pelure d'oignon : chaque pixel du masque prend la moyenne pondérée de ses voisins connus ; puis un léger lissage des seuls pixels refaits. */
export function diffuser(d: Uint8ClampedArray, masque: Uint8Array, W: number, Hh: number, source?: Uint8Array) {
  const rempli = masque.slice();
  // (Sans `source`, tout pixel hors du masque peut servir ; un pixel refait sert ensuite à ses voisins.)
  const sert = source ? source.slice() : null;
  let reste = masque.reduce((a, v) => a + v, 0);
  for (let tour = 0; reste > 0 && tour < 600; tour++) {
    const maj: [number, number, number, number][] = [];
    for (let j = 0; j < Hh; j++)
      for (let i = 0; i < W; i++) {
        if (!masque[j * W + i]) continue;
        let r = 0, g = 0, b = 0, n = 0;
        for (let dj = -2; dj <= 2; dj++)
          for (let di = -2; di <= 2; di++) {
            const ii = i + di, jj = j + dj;
            if (ii < 0 || jj < 0 || ii >= W || jj >= Hh || masque[jj * W + ii] || (sert && !sert[jj * W + ii])) continue;
            const k = (jj * W + ii) * 4;
            const p = 1 / (1 + Math.abs(di) + Math.abs(dj));
            r += d[k] * p; g += d[k + 1] * p; b += d[k + 2] * p; n += p;
          }
        if (n > 0) maj.push([j * W + i, r / n, g / n, b / n]);
      }
    for (const [q, r, g, b] of maj) {
      d[q * 4] = r; d[q * 4 + 1] = g; d[q * 4 + 2] = b;
      masque[q] = 0;
      if (sert) sert[q] = 1;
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
          let s = 0, n = 0;
          for (let dj = -1; dj <= 1; dj++)
            for (let di = -1; di <= 1; di++) {
              const q = (j + dj) * W + i + di;
              if (sert && !sert[q]) continue;
              s += src[q * 4 + c];
              n++;
            }
          if (n) d[(j * W + i) * 4 + c] = s / n;
        }
      }
  }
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
/** Recopie l'image décalée de (dx, dy) sur la zone, bords fondus sur 14 px. */
function rapiecer(ctx: Ctx, src: Image, [x, y, l, h]: Zone["box"], [dx, dy]: [number, number], contour?: number[]) {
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
  ctx.save();
  if (contour) clip(ctx, contour);
  ctx.drawImage(piece, x - f, y - f);
  ctx.restore();
}
function clip(ctx: Ctx, contour: number[]) {
  ctx.beginPath();
  for (let k = 0; k < contour.length; k += 2) ctx.lineTo(contour[k], contour[k + 1]);
  ctx.closePath();
  ctx.clip();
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
async function effacer(ctx: Ctx, z: Zone, src: Image | null, papier: Image | null, ou: string) {
  const methode: Effacement = z.efface ?? (z.type === "masque" ? "masque" : "papier");
  if (methode === "aucun") return;
  if (methode === "papier") {
    if (!papier) throw new Error(`${ou} ${z.id} : effacer au papier demande \`papier\` dans le post (npm run papier)`);
    const [x, y, l, h] = z.box;
    ctx.save();
    if (z.contour) clip(ctx, z.contour);
    ctx.drawImage(papier, x, y, l, h, x, y, l, h);
    ctx.restore();
  } else if (methode === "masque" || methode === "miroir") retoucher(ctx, z.box, z.teinte ?? "sombre", z.seuil, z.contour);
  else if (methode === "rangs") rangs(ctx, z.box);
  else rapiecer(ctx, src ?? papier!, z.box, methode, z.contour);
}

// --- Le texte ---------------------------------------------------------------

type Morceau = { t: string; accent: 0 | 1 | 2; gras?: boolean };
type Mot = { morceaux: Morceau[]; texte: string };
/** Les mots d'un texte, paragraphe par paragraphe ; `*…*` passe en couleur d'accent, `~…~` en seconde couleur d'accent (`accent2`), `^…^` dans la police grasse du style (`liste`), y compris sur plusieurs mots. */
function paragraphes(texte: string): Mot[][] {
  let accent: 0 | 1 | 2 = 0;
  let gras = false;
  return texte.split("\n").map((para) => {
    const out: Mot[] = [];
    // Seulement les espaces ordinaires : l'espace insécable garde la ponctuation avec son mot.
    for (const brut of para.split(" ").filter(Boolean)) {
      const m: Mot = { morceaux: [], texte: "" };
      let cur = "";
      for (const ch of brut) {
        if (ch === "^") {
          if (cur) m.morceaux.push({ t: cur, accent, gras });
          cur = "";
          gras = !gras;
          continue;
        }
        if (ch === "*" || ch === "~") {
          if (cur) m.morceaux.push({ t: cur, accent, gras });
          cur = "";
          const a = ch === "*" ? 1 : 2;
          accent = accent === a ? 0 : a;
          continue;
        }
        cur += ch;
      }
      if (cur) m.morceaux.push({ t: cur, accent, gras });
      m.texte = m.morceaux.map((x) => x.t).join("");
      if (m.texte) out.push(m);
    }
    return out;
  });
}
const texteLigne = (ln: Mot[]) => ln.map((m) => m.texte).join(" ");
/** La police en cours, quand le style a un gras (`liste`) : pour mesurer et poser les `^mots^`. */
let G: { police: string; gras: string; taille: number; espace: number } | null = null;
/** La largeur d'une ligne (morceau par morceau s'il y a du gras). */
function largeur(ctx: Ctx, ln: Mot[]): number {
  if (!G || !ln.some((m) => m.morceaux.some((x) => x.gras))) return ctx.measureText(texteLigne(ln)).width;
  let w = 0;
  for (const m of ln) for (const x of m.morceaux) {
    police(ctx, x.gras ? G.gras : G.police, G.taille, G.espace);
    w += ctx.measureText(x.t).width;
  }
  police(ctx, G.police, G.taille, G.espace);
  return w + ctx.measureText(" ").width * (ln.length - 1);
}
function coupe(ctx: Ctx, paras: Mot[][], max: number): Mot[][] {
  const out: Mot[][] = [];
  for (const para of paras) {
    let cur: Mot[] = [];
    for (const mot of para) {
      const essai = [...cur, mot];
      if (cur.length && largeur(ctx, essai) > max) {
        out.push(cur);
        cur = [mot];
      } else cur = essai;
    }
    out.push(cur);
  }
  return out;
}
/** Coupé au même nombre de lignes, mais les plus égales possible (ses titres centrés). */
function coupeEgale(ctx: Ctx, paras: Mot[][], max: number): Mot[][] {
  const ls = coupe(ctx, paras, max);
  if (ls.length < 2) return ls;
  let bas = 0, haut = max;
  while (haut - bas > 2) {
    const m = (bas + haut) / 2;
    const c = coupe(ctx, paras, m);
    if (c.length <= ls.length && !c.some((x) => largeur(ctx, x) > m)) haut = m;
    else bas = m;
  }
  return coupe(ctx, paras, haut);
}
type Regle = Style & { couleur: string; accent: string; accent2: string; souligne: boolean; align: "centre" | "gauche" | "droite" };
/** Une ligne : ses morceaux dans leur couleur, puis son soulignement. Rend sa largeur. */
function poserLigne(ctx: Ctx, r: Regle, taille: number, ln: Mot[], x: number, l: number, base: number, superposer: boolean) {
  const w = largeur(ctx, ln);
  // (La largeur mesurée compte l'interlettrage après la dernière lettre : on centre sur l'encre.)
  const we = w - r.espace * taille;
  let lx = r.align === "centre" ? x + (l - we) / 2 : r.align === "droite" ? x + l - we : x;
  const x0 = lx;
  const espaceMot = ctx.measureText(" ").width;
  for (const [i, mot] of ln.entries()) {
    for (const m of mot.morceaux) {
      ctx.fillStyle = superposer ? "rgba(255,0,255,0.55)" : m.accent === 1 ? r.accent : m.accent === 2 ? r.accent2 : r.couleur;
      if (G) police(ctx, m.gras ? G.gras : G.police, G.taille, G.espace);
      ctx.fillText(m.t, lx, base);
      lx += ctx.measureText(m.t).width;
      if (G && m.gras) police(ctx, G.police, G.taille, G.espace);
    }
    if (i < ln.length - 1) lx += espaceMot;
  }
  if (r.souligne && ln.length) {
    ctx.fillStyle = superposer ? "rgba(255,0,255,0.55)" : ln[0].morceaux[0]?.accent === 1 ? r.accent : ln[0].morceaux[0]?.accent === 2 ? r.accent2 : r.couleur;
    ctx.fillRect(Math.round(x0 - 0.01 * taille), Math.round(base + r.trait[0] * taille), Math.round(w + 0.01 * taille), Math.max(2, Math.round(r.trait[1] * taille)));
  }
}
function regle(z: Zone | Partie, type: TypeTexte, base?: Zone): Regle {
  const st = STYLE[type];
  const zz = z as Zone;
  return {
    ...st,
    taille: z.taille ?? st.taille,
    espace: zz.espace ?? st.espace,
    pas: zz.pas ?? st.pas,
    lignes: z.lignes ?? st.lignes,
    couleur: COULEURS[z.couleur ?? base?.couleur ?? (type === "blanc" ? "blanc" : type === "entete" ? "gris" : "noir")],
    accent: COULEURS[zz.accent ?? base?.accent ?? "rouge"],
    accent2: COULEURS[zz.accent2 ?? base?.accent2 ?? "vert"],
    souligne: !!z.souligne,
    align: zz.align ?? base?.align ?? (type === "intertitre" || type === "texte" || type === "corps" || type === "liste" || type === "cellule" ? "gauche" : "centre"),
  };
}
const casse = (r: Regle, texte: string, langue: string) => (r.casse === "majuscules" ? texte.toLocaleUpperCase(langue === "sr" ? "sr-Latn" : langue) : texte);

function ecrire(ctx: Ctx, z: Zone, texte: string, langue: string, ou: string, superposer: boolean) {
  const type = z.type as TypeTexte;
  const r = regle(z, type);
  const [x, y, l, h] = z.box;
  const paras = paragraphes(casse(r, texte, langue));
  for (let t = r.taille; t >= r.taille * r.min; t -= Math.max(0.5, r.taille * 0.01)) {
    police(ctx, r.police, t, r.espace);
    G = r.gras ? { police: r.police, gras: r.gras, taille: t, espace: r.espace } : null;
    const ret = z.retrait ?? 0;
    const marques: (Mot | null)[] = [];
    let ls: Mot[][];
    if (ret) {
      ls = [];
      for (const p of paras) {
        const lab = /^\d+[.)]$/.test(p[0]?.texte ?? "") ? p[0] : null;
        coupe(ctx, [lab ? p.slice(1) : p], l - ret).forEach((x, j) => { ls.push(x); marques.push(j === 0 ? lab : null); });
      }
    } else ls = (type === "titre" || type === "sous") && !z.remplir ? coupeEgale(ctx, paras, l) : coupe(ctx, paras, l);
    const bloc = (ls.length - 1) * t * r.pas + r.cap * t;
    if (ls.some((x) => largeur(ctx, x) - r.espace * t > l - ret) || ls.length > r.lignes || bloc > h) continue;
    if (t < r.taille * 0.9 && (type === "texte" || type === "intertitre" || type === "sous" || type === "corps" || type === "liste" || type === "cellule") && !superposer) console.warn(`${ou} ${z.id} : réduit à ${Math.round((t / r.taille) * 100)} %`);
    const valign = z.valign ?? "centre";
    const haut = valign === "haut" ? y : valign === "bas" ? y + h - bloc : y + (h - bloc) / 2;
    for (const [i, ln] of ls.entries()) {
      const base = haut + r.cap * t + i * t * r.pas;
      if (marques[i]) poserLigne(ctx, { ...r, align: "gauche" }, t, [marques[i]!], x, ret, base, superposer);
      poserLigne(ctx, r, t, ln, x + ret, l - ret, base, superposer);
    }
    ctx.letterSpacing = "0px";
    G = null;
    return;
  }
  G = null;
  throw new Error(`${ou} ${z.id} : « ${texte.slice(0, 80)} » ne tient pas dans sa zone (${l} × ${h}), même réduit à ${Math.round(r.min * 100)} %`);
}
/** Un de ses points : intertitre, paragraphe, « Plan: », de ligne de base en ligne de base, réduits ensemble s'ils débordent. */
function ecrireBloc(ctx: Ctx, z: Zone, t: Textes, langue: string, ou: string, superposer: boolean) {
  const [x, y, l, h] = z.box;
  const parties = z.parties ?? [];
  for (let k = 1; k >= 0.72; k -= 0.01) {
    let base = y;
    let ok = true;
    const poses: { r: Regle; taille: number; ls: Mot[][]; bases: number[] }[] = [];
    for (const [i, p] of parties.entries()) {
      const r = regle(p, p.type, z);
      const taille = r.taille * k;
      police(ctx, r.police, taille, r.espace);
      const ls = coupe(ctx, paragraphes(casse(r, t[`${z.id}.${p.cle}`] ?? "", langue)), l);
      if (ls.length > (p.lignes ?? r.lignes) || ls.some((x) => largeur(ctx, x) > l + 1)) { ok = false; break; }
      const premiere = i === 0 ? y + r.cap * taille : base + (p.ecart ?? 60) * k;
      const bases = ls.map((_, j) => premiere + j * taille * r.pas);
      base = bases[bases.length - 1];
      poses.push({ r, taille, ls, bases });
    }
    if (!ok || base + 0.22 * (poses.at(-1)?.taille ?? 0) > y + h) continue;
    // (Réduit de plus de 4 % : un texte trop long pour sa place, à raccourcir de préférence.)
    if (k < 0.96 && !superposer) console.warn(`${ou} ${z.id} : bloc réduit à ${Math.round(k * 100)} %`);
    for (const p of poses) {
      police(ctx, p.r.police, p.taille, p.r.espace);
      for (const [j, ln] of p.ls.entries()) poserLigne(ctx, p.r, p.taille, ln, x, l, p.bases[j], superposer);
    }
    ctx.letterSpacing = "0px";
    return;
  }
  throw new Error(`${ou} ${z.id} : le bloc ne tient pas dans sa zone (${l} × ${h}), même réduit à 72 %`);
}

// --- La capture de Calyra -----------------------------------------------------

/** La capture (648 × 1400, fond transparent) : le téléphone et sa carte flottante, x 77-553, y 336-1268. */
const CAP = { x: 77, y: 336, l: 477, h: 933 };
/** Le logo et le nom de Calyra en tête de l'écran : effacés (« pas de logo calyra », 02/12). */
export const LOGO_DANS_CAPTURE = { x: 126, y: 410, l: 160, h: 62 } as const;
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
  // Le logo (l'icône verte) et le nom « calyra » en tête de l'écran : jamais montrés.
  efface(LOGO_DANS_CAPTURE.x, LOGO_DANS_CAPTURE.y, LOGO_DANS_CAPTURE.l, LOGO_DANS_CAPTURE.h);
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
  // Les libellés de la barre du bas (illisibles sur la capture) : effacés, les icônes de l'interface restent.
  efface(130, 1181, 375, 13);
  return c;
}
/**
 * Contrôle de `npm run livrer` : sur la capture préparée, la place du logo et du
 * nom de Calyra est unie (aucun pixel ne s'écarte de plus de 6 niveaux de sa médiane).
 */
export async function logoAbsent(t: TexteCalyra): Promise<boolean> {
  const c = await captureCalyra(t);
  const { x, y, l, h } = LOGO_DANS_CAPTURE;
  // (La place du logo et du nom, relevée le 02/12 : l'icône x 135-170, le nom x 175-266, y 422-466.)
  if (x > 133 || y > 420 || x + l < 268 || y + h < 468) return false;
  const d = c.getContext("2d").getImageData(x, y, l, h).data;
  const lum: number[] = [];
  for (let k = 0; k < d.length; k += 4) lum.push(0.299 * d[k] + 0.587 * d[k + 1] + 0.114 * d[k + 2]);
  const med = [...lum].sort((a, b) => a - b)[Math.floor(lum.length / 2)];
  return lum.every((v) => Math.abs(v - med) <= 6);
}
async function caseCalyra(ctx: Ctx, [x, y, l, h]: Zone["box"], t: TexteCalyra, rotation: number) {
  const cap = await captureCalyra(t);
  const k = Math.min(l / CAP.l, h / CAP.h);
  const w = CAP.l * k, hh = CAP.h * k;
  ctx.save();
  ctx.translate(x + l / 2, y + h / 2);
  ctx.rotate((rotation * Math.PI) / 180);
  ctx.shadowColor = "rgba(40,40,40,0.28)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 20;
  ctx.drawImage(cap, CAP.x, CAP.y, CAP.l, CAP.h, -w / 2, -hh / 2, w, hh);
  ctx.restore();
}

// ---------------------------------------------------------------------------

export async function rendreSlide(post: Post, s: Slide, langue: string, opts: { superposer?: boolean } = {}): Promise<Buffer> {
  const n = post.slides.indexOf(s) + 1;
  const ou = `${post.id} ${langue} #${n}`;
  const superposer = !!opts.superposer;
  let src: Image | null = null;
  let base: Image;
  if (s.image) {
    src = await image(s.image);
    if (src.width !== L) throw new Error(`${ou} : ${s.image} fait ${src.width} px de large, attendu ${L} (npm run source)`);
    base = src;
  } else {
    if (!s.ajoutee || !s.fond) throw new Error(`${ou} : une slide sans image est la slide Calyra ajoutée (\`ajoutee\`, \`fond\` : son papier recomposé)`);
    base = await image(s.fond);
  }
  const c = createCanvas(L, base.height);
  H = c.height;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(base, 0, 0);
  const papier = post.papier ? await image(post.papier) : null;
  const t = textes(s, langue) ?? {};
  for (const z of s.zones) {
    const [x, y, l, h] = z.box;
    if (x < 0 || y < 0 || x + l > c.width || y + h > c.height) throw new Error(`${ou} : la zone ${z.id} sort de la slide`);
    if (z.type === "flou") {
      if (!superposer) flouter(ctx, z.box);
      continue;
    }
    if (z.type === "piece") {
      if (!z.de) throw new Error(`${ou} : la pièce ${z.id} sans \`de\``);
      ctx.drawImage(await image(z.de), x, y, l, h, x, y, l, h);
      continue;
    }
    if (z.type === "masque" || z.type === "efface") {
      if (!superposer) await effacer(ctx, z, src, papier, ou);
      continue;
    }
    if (z.type === "calyra") {
      if (!carteComplete(t.carte)) throw new Error(`${ou} : la capture de Calyra sans ses libellés (carte)`);
      await caseCalyra(ctx, z.box, t.carte!, z.rotation ?? 0);
      continue;
    }
    if (z.efface && z.efface !== "aucun" && !superposer) await effacer(ctx, z, src, papier, ou);
    if (z.type === "bloc") {
      for (const k of cles(z)) if (typeof t[k] !== "string" || !t[k].trim()) throw new Error(`${ou} : texte manquant pour ${k}`);
      ecrireBloc(ctx, z, t, langue, ou, superposer);
      continue;
    }
    const texte = t[z.id];
    if (typeof texte !== "string" || !texte.trim()) throw new Error(`${ou} : texte manquant pour la zone ${z.id}`);
    ecrire(ctx, z, texte, langue, ou, superposer);
  }
  // Qualité 82 : 7 langues × 6 slides doivent tenir dans un dépôt (la fonction `pods`
  // refuse un corps de 30 Mo : HTTP 546).
  return retirerMetadonnees(c.toBuffer("image/jpeg", 82));
}
