// Le rendu des remakes de @coolgirllegacy (Artura).
//
// Sans IA, comme les podz 40 à 42 : on part de SES slides (1080 × 1350,
// `npm run source`) ; ses photos restent au pixel près. Seuls ses TEXTES sont
// réécrits dans la langue du compte, et un CONSEIL Artura (demande d'Adrien
// du 01/12 : « learn everything about art, use an app like Artura… ») prend
// la place d'un de ses points, au milieu de sa liste :
// - `carte` : sa carte blanche arrondie (« Culture » et ses sujets à puces),
//   redessinée par-dessus la sienne (au moins aussi grande : la sienne
//   disparaît dessous), en Inter. Son texte : la première ligne est le titre,
//   `- ` une puce, `> ` le conseil en gras. `artura: true` pose le LOGO
//   d'Artura à droite du titre (jamais une capture de l'appli) ;
// - `titre` : son titre blanc en Playfair Display sur la photo (« topics to
//   research / when you're bored », « buying time, not things ») ;
// - `texte` : son paragraphe blanc en Open Sans, centré, sur la photo ;
// - `artura` : le logo d'Artura seul, dans une zone de la photo ;
// - `masque` : un texte effacé sans rien réécrire ; `image` : une photo
//   remplacée par la banque de l'OS ; `efface` : une zone rendue à son fond ;
//   `flou` : une zone pixellisée.
// Effacer un texte posé sur la photo (`titre`, `texte`, `masque`) : par
// défaut, retouche des seuls pixels clairs du texte (et de leur ombre), refaits
// de leurs voisins, sans aucun modèle ; `efface: [dx, dy]` recopie la photo
// décalée. Coordonnées en 1080 × 1350, la sortie aussi.

import { createCanvas, loadImage, type Image } from "@napi-rs/canvas";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { POLICE } from "./polices.ts";

export const RACINE = join(import.meta.dirname, "..");
export const L = 1080;
export const H = 1350;
export const LOGO_ARTURA = "assets/artura/icone.png";

type Style = { police: string; taille: number; espace: number; pas: number; min: number; lignes: number };
/** Ses réglages, mesurés sur ses slides (01/12). */
const STYLE: Record<"titre" | "texte" | "legende", Style> = {
  titre: { police: POLICE.titre, taille: 104, espace: -0.01, pas: 0.87, min: 0.6, lignes: 4 },
  texte: { police: POLICE.texte, taille: 38, espace: 0, pas: 1.37, min: 0.7, lignes: 9 },
  // Ses légendes d'une ligne sur la photo (« if you start playing tennis at 28 », 20/02).
  legende: { police: POLICE.legende, taille: 36, espace: 0, pas: 1.33, min: 0.7, lignes: 5 },
};

export type Effacement = "masque" | "rangs" | "lignes" | "rien" | [number, number];
export type Zone = {
  id: string;
  type: "carte" | "carteC" | "titre" | "texte" | "legende" | "artura" | "masque" | "image" | "efface" | "flou";
  /** x, y, largeur, hauteur, dans sa slide (1080 × 1350). Pour `carte` : sa carte blanche. */
  box: [number, number, number, number];
  /** Taille de départ (pour `carte` : celle des puces ; le titre en fait 1,63 fois). */
  taille?: number;
  efface?: Effacement;
  /** `carte` : le logo d'Artura à droite du titre (la carte du conseil). */
  artura?: boolean;
  /** `carte` : largeur maximale (sinon 1,3 fois la sienne, 1000 au plus). `titre`, `texte` : largeur de mise en page, centrée sur la zone (le texte peut déborder de la zone effacée). */
  largeur?: number;
  /** `titre`, `texte` : interligne (en fois la taille) mesuré sur ses slides, sinon celui du style. */
  pas?: number;
  /** Retouche (`masque`) : luminance au-dessus de laquelle un pixel est du texte (sinon calculée sur la zone) ; plus haut sur un fond clair. */
  seuil?: number;
  /** `titre`, `texte`, `legende` : interlettrage (en fois la taille), mesuré sur ses slides (« well spoken » : -0,03). */
  espace?: number;
  /** `texte`, `legende` : aligné à gauche dans sa largeur de mise en page (son paragraphe de « practice speaking without filler words »). */
  aligne?: "gauche";
  /** `legende` : en Open Sans Bold Italic (ses catégories « cultural hobbies »). */
  italique?: boolean;
  /** Son contour sombre autour des lettres (« 8 psychology concepts », cg-013) : l'épaisseur du trait en px. */
  contour?: number;
  /** Son texte barré (« Change the way you talk », cg-017) : un trait blanc à mi-hauteur des minuscules. */
  barre?: boolean;
  /** Une autre de ses polices (cg-014) : `spartan`, `nunito` ou `caslon` (atelier/polices.ts). */
  police?: "spartan" | "nunito" | "caslon" | "oran" | "quest" | "corm" | "cormi";
  /** `titre` : en Playfair Display Bold (ses titres en gras). */
  gras?: boolean;
  /** `image` : la photo qui remplace la sienne (images/banque/…, id dans `images` du post). */
  src?: string;
};
export type Slide = { image: string; fond?: string; zones: Zone[]; [langue: string]: unknown };
export type Source = { source: string; url?: string; slide?: number; banque?: string };
export type Post = {
  id: string;
  format: "remake";
  source: { url: string; vues: number; publie_le?: string; accroche: string };
  titre: Record<string, string>;
  legendes: Record<string, string>;
  musique: { titre: string; url: string };
  notes?: string;
  images?: Record<string, Source>;
  slides: Slide[];
  type_bleo?: "full_test" | "declinaison";
  parent_contenu_id?: string;
};

export function lirePost(id: string): Post {
  return JSON.parse(readFileSync(join(RACINE, "posts", `${id}.json`), "utf8")) as Post;
}
const AVEC_TEXTE = new Set(["carte", "carteC", "titre", "texte", "legende"]);
type Textes = Record<string, string>;
export const textes = (s: Slide, langue: string) => s[langue] as Textes | undefined;
export function languesCompletes(post: Post): string[] {
  return Object.keys(post.titre).filter(
    (l) =>
      post.legendes[l] &&
      post.slides.every((s) => {
        const besoin = s.zones.filter((z) => AVEC_TEXTE.has(z.type));
        if (!besoin.length) return true;
        const t = textes(s, l);
        if (!t) return false;
        return besoin.every((z) => typeof t[z.id] === "string" && t[z.id].trim() !== "");
      }),
  );
}
/** La slide du conseil Artura (son logo), que l'OS marque `position_app: "artura"`. */
export const estSlideApp = (s: Slide) => s.zones.some((z) => z.type === "artura" || ((z.type === "carte" || z.type === "carteC") && z.artura));
export function textesSlide(s: Slide, langue: string): string {
  const t = textes(s, langue);
  if (!t) return "";
  return s.zones
    .filter((z) => AVEC_TEXTE.has(z.type))
    .map((z) => (t[z.id] ?? "").replace(/^[->] /gm, ""))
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
function rectArrondi(ctx: Ctx, x: number, y: number, l: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + l, y, x + l, y + h, r);
  ctx.arcTo(x + l, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + l, y, r);
  ctx.closePath();
}

// --- Effacer un texte, sans IA ------------------------------------------------

/** Retouche par diffusion : les pixels du texte (plus clairs que le fond de la zone), élargis, refaits de leurs voisins. */
function retoucher(ctx: Ctx, [x, y, l, h]: Zone["box"], seuilMin?: number) {
  const m = 8;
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
  // `seuil` (zone) : plus strict sur un fond clair (des pages, un gobelet), pour ne prendre que le blanc du texte.
  const seuil = seuilMin ?? Math.min(238, Math.max(med + 22, 175));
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
/** Chaque rangée refaite en fondu de son bord gauche à son bord droit (6 px moyennés de chaque côté) : un filigrane gris sur un fond rayé à l'horizontale. */
function lignes(ctx: Ctx, [x, y, l, h]: Zone["box"]) {
  const img = ctx.getImageData(x, y, l, h);
  const d = img.data;
  for (let j = 0; j < h; j++) {
    const moy = (i0: number) => {
      const m = [0, 0, 0];
      for (let i = i0; i < i0 + 6; i++) for (let c = 0; c < 3; c++) m[c] += d[(j * l + i) * 4 + c] / 6;
      return m;
    };
    const a = moy(0), b = moy(l - 6);
    for (let i = 6; i < l - 6; i++) {
      const t = (i - 6) / (l - 12);
      for (let c = 0; c < 3; c++) d[(j * l + i) * 4 + c] = a[c] * (1 - t) + b[c] * t;
    }
  }
  ctx.putImageData(img, x, y);
}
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


// --- Sa carte blanche ---------------------------------------------------------

/** La couleur de sa carte : la médiane des pixels très clairs de sa zone. */
function couleurCarte(ctx: Ctx, [x, y, l, h]: Zone["box"]): string {
  const d = ctx.getImageData(x, y, l, h).data;
  const px: number[][] = [];
  for (let i = 0; i < d.length; i += 16) if (d[i] > 235 && d[i + 1] > 235 && d[i + 2] > 235) px.push([d[i], d[i + 1], d[i + 2]]);
  if (px.length < 100) return "#FBFBFB";
  const med = (c: number) => px.map((p) => p[c]).sort((a, b) => a - b)[Math.floor(px.length / 2)];
  return `rgb(${med(0)},${med(1)},${med(2)})`;
}
type Ligne = { t: string; puce: boolean; gras: boolean; suite: boolean };
async function carte(ctx: Ctx, z: Zone, texte: string, ou: string) {
  const [x, y, l, h] = z.box;
  const fond = couleurCarte(ctx, z.box);
  const lignes = texte.split("\n").map((s) => s.trimEnd()).filter(Boolean);
  const titre = lignes[0];
  const corps = lignes.slice(1);
  const largeurMax = Math.min(L - 40, z.largeur ?? Math.max(l, Math.round(l * 1.3)));
  const logo = z.artura ? await image(LOGO_ARTURA) : null;
  for (let t = z.taille ?? 24.5; t >= (z.taille ?? 24.5) * 0.75; t -= 0.5) {
    const tt = t * 1.63;
    const padT = t * 1.39, xPuce = t * 2.45, xTexte = t * 3.51, padD = t * 1.39;
    const pas = t * 1.47;
    const lg = logo ? tt * 1.3 : 0;
    // Les lignes du corps, coupées à la largeur de la carte (retrait sous la puce).
    const maxTexte = largeurMax - xTexte - padD;
    const out: Ligne[] = [];
    let larg = 0;
    police(ctx, POLICE.titreCarte, tt);
    larg = Math.max(larg, padT + ctx.measureText(titre).width + (lg ? lg + t : 0) + padD);
    for (const c of corps) {
      const conseil = c.startsWith("> ");
      const puce = c.startsWith("- ");
      const s = conseil || puce ? c.slice(2) : c;
      police(ctx, conseil ? POLICE.titreCarte : POLICE.carte, t);
      const max = conseil ? largeurMax - padT - padD : maxTexte;
      let cur = "";
      const morceaux: string[] = [];
      for (const mot of s.split(" ").filter(Boolean)) {
        const essai = cur ? `${cur} ${mot}` : mot;
        if (ctx.measureText(essai).width > max && cur) {
          morceaux.push(cur);
          cur = mot;
        } else cur = essai;
      }
      morceaux.push(cur);
      morceaux.forEach((m, i) => {
        out.push({ t: m, puce: puce && i === 0, gras: conseil, suite: i > 0 });
        larg = Math.max(larg, (conseil ? padT : xTexte) + ctx.measureText(m).width + padD);
      });
    }
    if (out.some((o) => o.t.length && larg > largeurMax + 1)) continue;
    // La hauteur : le titre, les lignes (un demi-pas de plus avant le conseil), la marge du bas.
    const avantConseil = out.findIndex((o) => o.gras);
    const hauteur = t * 2.05 + t * 1.88 + (out.length - 1) * pas + (avantConseil >= 0 ? pas * 0.5 : 0) + t * 1.22;
    // Au moins aussi grande que la sienne, au même coin ; décalée si elle sort de la slide.
    const W = Math.max(l, Math.ceil(larg));
    const Hc = Math.max(h, Math.ceil(hauteur));
    if (Hc > H - 40) continue;
    const cx = Math.min(x, L - 20 - W);
    const cy = Math.min(y, H - 20 - Hc);
    if (cx < 10) continue;
    ctx.fillStyle = fond;
    rectArrondi(ctx, cx, cy, W, Hc, t * 1.84);
    ctx.fill();
    const base0 = cy + t * 2.05;
    police(ctx, POLICE.titreCarte, tt);
    ctx.fillStyle = "#333333";
    ctx.fillText(titre, cx + padT, base0);
    // Son titre est en gras (SF Pro Bold) : l'Inter SemiBold, un peu épaissi d'un trait.
    ctx.strokeStyle = "#333333";
    ctx.lineWidth = tt * 0.028;
    ctx.lineJoin = "round";
    ctx.strokeText(titre, cx + padT, base0);
    if (logo) {
      // Centré sur la hauteur des capitales du titre, sans sortir du haut de la carte.
      const lx = cx + W - padD - lg, ly = Math.max(cy + t * 0.45, base0 - (tt * 0.73) / 2 - lg / 2);
      ctx.save();
      rectArrondi(ctx, lx, ly, lg, lg, lg * 0.24);
      ctx.clip();
      ctx.drawImage(logo, lx, ly, lg, lg);
      ctx.restore();
      rectArrondi(ctx, lx, ly, lg, lg, lg * 0.24);
      ctx.strokeStyle = "#E2E2E2";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    let yb = base0 + t * 1.88;
    for (const [i, o] of out.entries()) {
      if (i === avantConseil) yb += pas * 0.5;
      police(ctx, o.gras ? POLICE.titreCarte : POLICE.carte, t);
      ctx.fillStyle = o.gras ? "#333333" : "#3F3F3F";
      if (o.puce) {
        ctx.beginPath();
        ctx.arc(cx + xPuce, yb - t * 0.33, t * 0.19, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillText(o.t, cx + (o.gras ? padT : xTexte), yb);
      yb += pas;
    }
    ctx.letterSpacing = "0px";
    return;
  }
  throw new Error(`${ou} : la carte « ${titre} » ne tient pas dans la slide, même réduite à 75 %`);
}

/**
 * Sa carte blanche CENTRÉE (« things you should NEVER tell people », 26/02) : le titre en
 * Playfair Display Bold, les puces « • » en Open Sans centrées (une ligne coupée continue sans
 * puce), `> ` le conseil en Open Sans Bold. Mesures (taille t = ses puces, 36 px) : titre 1,39 t,
 * interligne 1,39 t, haut → ligne de base du titre 2,53 t, titre → 1re puce 2,47 t, bas 2,3 t,
 * coins de 2,5 t, fond #FDFDFD, texte noir. Même largeur et même haut que la sienne, plus haute si
 * le texte l'exige (jamais plus petite : la sienne est entièrement recouverte).
 */
async function carteCentree(ctx: Ctx, z: Zone, texte: string, ou: string) {
  const [x, y, l, h] = z.box;
  const lignes = texte.split("\n").map((s) => s.trimEnd()).filter(Boolean);
  const titre = lignes[0];
  const logo = z.artura ? await image(LOGO_ARTURA) : null;
  for (let t = z.taille ?? 36; t >= (z.taille ?? 36) * 0.75; t -= 0.5) {
    const tt = t * 1.39, pas = t * 1.39, marge = t * 1.5;
    const max = l - 2 * marge;
    const out: { t: string; gras: boolean }[] = [];
    for (const c of lignes.slice(1)) {
      const conseil = c.startsWith("> ");
      const s = conseil ? c.slice(2) : c.startsWith("- ") ? "• " + c.slice(2) : c;
      police(ctx, conseil ? POLICE.legende : POLICE.texte, t);
      let cur = "";
      for (const mot of s.split(" ").filter(Boolean)) {
        const essai = cur ? `${cur} ${mot}` : mot;
        if (ctx.measureText(essai).width > max && cur) { out.push({ t: cur, gras: conseil }); cur = mot; }
        else cur = essai;
      }
      out.push({ t: cur, gras: conseil });
    }
    police(ctx, POLICE.titreGras, tt);
    const lg = logo ? tt * 1.25 : 0;
    if (ctx.measureText(titre).width + (lg ? lg + t * 0.6 : 0) > max) continue;
    const avantConseil = out.findIndex((o) => o.gras);
    const hauteur = t * 2.53 + t * 2.47 + (out.length - 1) * pas + (avantConseil > 0 ? pas * 0.5 : 0) + t * 2.3;
    const Hc = Math.max(h, Math.ceil(hauteur));
    if (y + Hc > H - 20) continue;
    ctx.fillStyle = "#FDFDFD";
    rectArrondi(ctx, x, y, l, Hc, t * 2.5);
    ctx.fill();
    ctx.fillStyle = "#000000";
    const cx = x + l / 2;
    const base0 = y + t * 2.53;
    police(ctx, POLICE.titreGras, tt);
    const wt = ctx.measureText(titre).width;
    const xt = cx - (wt + (lg ? lg + t * 0.6 : 0)) / 2;
    ctx.fillText(titre, xt, base0);
    if (logo) {
      const lx = xt + wt + t * 0.6, ly = base0 - tt * 0.36 - lg / 2;
      ctx.save();
      rectArrondi(ctx, lx, ly, lg, lg, lg * 0.24);
      ctx.clip();
      ctx.drawImage(logo, lx, ly, lg, lg);
      ctx.restore();
      rectArrondi(ctx, lx, ly, lg, lg, lg * 0.24);
      ctx.strokeStyle = "#E2E2E2";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    let yb = base0 + t * 2.47;
    for (const [i, o] of out.entries()) {
      if (i === avantConseil && i > 0) yb += pas * 0.5;
      police(ctx, o.gras ? POLICE.legende : POLICE.texte, t);
      ctx.fillStyle = "#000000";
      ctx.fillText(o.t, cx - ctx.measureText(o.t).width / 2, yb);
      yb += pas;
    }
    return;
  }
  throw new Error(`${ou} : la carte centrée « ${titre} » ne tient pas, même réduite à 75 %`);
}

// ---------------------------------------------------------------------------

export async function rendreSlide(post: Post, s: Slide, langue: string): Promise<Buffer> {
  const n = post.slides.indexOf(s) + 1;
  const ou = `${post.id} ${langue} #${n}`;
  const src = await image(s.image);
  if (src.width !== L || src.height !== H) throw new Error(`${ou} : ${s.image} fait ${src.width} × ${src.height}, attendu ${L} × ${H} (npm run source les y ramène)`);
  const c = createCanvas(L, H);
  const ctx = c.getContext("2d");
  // `fond` : sa slide, ses textes déjà retirés par `npm run fond` (reconstruction FSR d'OpenCV, sans IA) ;
  // les zones de texte n'effacent alors plus rien, elles écrivent seulement.
  const fond = typeof s.fond === "string" ? await image(s.fond) : null;
  ctx.drawImage(fond ?? src, 0, 0);
  const t = textes(s, langue) ?? {};
  for (const z of s.zones) {
    const [x, y, l, h] = z.box;
    if (x < 0 || y < 0 || x + l > L || y + h > H) throw new Error(`${ou} : la zone ${z.id} sort de la slide`);
    if (z.type === "flou") {
      flouter(ctx, z.box);
      continue;
    }
    if (z.type === "image") {
      if (!z.src) throw new Error(`${ou} : la zone image ${z.id} sans \`src\``);
      await remplacer(ctx, z.box, z.src);
      continue;
    }
    if (z.type === "artura") {
      const lg = Math.min(l, h);
      const lx = x + (l - lg) / 2, ly = y + (h - lg) / 2;
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.35)";
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 6;
      rectArrondi(ctx, lx, ly, lg, lg, lg * 0.24);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
      ctx.restore();
      ctx.save();
      rectArrondi(ctx, lx, ly, lg, lg, lg * 0.24);
      ctx.clip();
      ctx.drawImage(await image(LOGO_ARTURA), lx, ly, lg, lg);
      ctx.restore();
      continue;
    }
    if (z.type === "carteC") {
      const texte = t[z.id];
      if (typeof texte !== "string" || !texte.trim()) throw new Error(`${ou} : texte manquant pour la carte ${z.id}`);
      await carteCentree(ctx, z, texte, `${ou} ${z.id}`);
      continue;
    }
    if (z.type === "carte") {
      const texte = t[z.id];
      if (typeof texte !== "string" || !texte.trim()) throw new Error(`${ou} : texte manquant pour la carte ${z.id}`);
      await carte(ctx, z, texte, `${ou} ${z.id}`);
      continue;
    }
    const methode: Effacement = z.efface ?? (z.type === "efface" ? "rangs" : "masque");
    if ((fond && !z.efface) || methode === "rien") {
      // déjà effacée sur le fond, ou `efface: "rien"` (une zone qui écrit seulement ; des zones `masque` serrées effacent son texte)
    } else if (methode === "masque") retoucher(ctx, z.box, z.seuil);
    else if (methode === "rangs") rangs(ctx, z.box);
    else if (methode === "lignes") lignes(ctx, z.box);
    else rapiecer(ctx, src, z.box, methode);
    if (z.type === "masque" || z.type === "efface") continue;
    const texte = t[z.id];
    if (typeof texte !== "string" || !texte.trim()) throw new Error(`${ou} : texte manquant pour la zone ${z.id}`);
    const st = { ...STYLE[z.type], pas: z.pas ?? STYLE[z.type].pas, ...(z.gras && z.type === "titre" ? { police: POLICE.titreGras } : {}), ...(z.italique && z.type === "legende" ? { police: POLICE.legendeItalique } : {}), ...(z.espace !== undefined ? { espace: z.espace } : {}), ...(z.police ? { police: POLICE[z.police] } : {}) };
    const lm = Math.min(L - 40, z.largeur ?? l);
    const r = ajuste(ctx, st, texte, z.taille ?? st.taille, lm, h, `${ou} ${z.id}`);
    police(ctx, st.police, r.taille, st.espace);
    const pasL = r.taille * st.pas;
    const bloc = (r.lignes.length - 1) * pasL + r.taille * 0.95;
    const base0 = y + (h - bloc) / 2 + r.taille * 0.74;
    for (const [i, ln] of r.lignes.entries()) {
      const w = ctx.measureText(ln).width;
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.35)";
      ctx.shadowBlur = z.type === "titre" ? 10 : 6;
      ctx.shadowOffsetY = 1;
      ctx.fillStyle = "#FFFFFF";
      const gauche = z.aligne === "gauche" ? x + (l - lm) / 2 : x + (l - w) / 2;
      const gx = Math.max(20, Math.min(L - 20 - w, gauche));
      if (z.contour) {
        ctx.save();
        ctx.shadowColor = "transparent";
        ctx.strokeStyle = "rgba(20,20,20,0.9)";
        ctx.lineWidth = z.contour * 2;
        ctx.lineJoin = "round";
        ctx.strokeText(ln, gx, base0 + i * pasL);
        ctx.restore();
      }
      ctx.fillText(ln, gx, base0 + i * pasL);
      if (z.barre) ctx.fillRect(gx - r.taille * 0.03, base0 + i * pasL - r.taille * 0.3, w + r.taille * 0.06, Math.max(2, r.taille * 0.055));
      ctx.restore();
    }
    ctx.letterSpacing = "0px";
  }
  // Qualité 84 (QUALITE_JPEG=76 pour un post de 14 slides, cg-010) : 7 langues × 8 photos doivent tenir dans un dépôt (la fonction `pods` refuse un corps trop lourd : HTTP 546).
  return retirerMetadonnees(c.toBuffer("image/jpeg", Number(process.env.QUALITE_JPEG ?? 84)));
}
