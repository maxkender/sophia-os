// Le rendu des remakes de @patricia_iz1 (Calyra).
//
// Demande d'Adrien du 01/12 : « un label 100 % podz pour Calyra, en rajoutant
// une page ». Sans IA : on part de SES slides (`npm run source`, posées sur
// 1080 × 1920 : sa couverture en 9:16, ses illustrations d'exercices sur fond
// blanc, centrées) ; ses images restent au pixel près. Seuls ses TEXTES sont
// réécrits dans la langue du compte, en TikTok Sans comme chez elle :
// - `couverture` : sa question en blanc sur la photo de salle (« Tu veux
//   augmenter le volume de ton fessier à la maison ? ») ;
// - `titre` : le nom de l'exercice, en noir (« Glute bridge unilatérale ») ;
// - `sous` : ses répétitions, en noir (« 15 répétitions ») ;
// - `texte` : un paragraphe noir centré (la page Calyra) ;
// - `calyra` : la vraie capture de Calyra (l'accueil et sa carte calories et
//   macros), libellés réécrits dans la langue ;
// - `image` : une photo remplacée par une photo de la banque de l'OS ;
// - `masque` : un texte effacé sans rien réécrire ; `efface` : une zone rendue
//   à son fond ; `flou` : une zone pixellisée (une marque lisible).
// La PAGE CALYRA est ajoutée (elle n'existe pas chez elle) : une slide sans
// `image`, sur `fond` blanc comme ses slides d'exercices, avec un titre, un
// texte et la capture de Calyra, au milieu de la séance (ni la couverture ni
// la dernière, pods/CALYRA.md).
// Effacer un texte (`efface` de la zone) :
// - "clair" (défaut de la couverture) : seuls les pixels du texte blanc, un peu
//   élargis, sont refaits à partir de leurs voisins (retouche par diffusion) ;
// - "sombre" (défaut des titres et des répétitions) : pareil pour un texte noir
//   (il mord parfois son illustration : seul le texte est refait) ;
// - "rangs" : chaque rangée reprend la couleur des bords de la zone ;
// - "aucun" (défaut des textes d'une slide `retouche`) : son texte est déjà retiré par `npm run fond` ;
// - [dx, dy] : on recopie l'image décalée de (dx, dy), bords fondus.
// Coordonnées en 1080 × 1920, la sortie aussi.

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

type Style = { police: string; taille: number; espace: number; pas: number; min: number; lignes: number; blanc?: boolean };
/** Ses réglages, mesurés sur ses slides (01/12) : le texte de TikTok (TikTok Sans). */
const STYLE: Record<"couverture" | "titre" | "sous" | "texte", Style> = {
  couverture: { police: POLICE.gras, taille: 60, espace: -0.02, pas: 1.3, min: 0.7, lignes: 5, blanc: true },
  titre: { police: POLICE.gras, taille: 60, espace: -0.02, pas: 1.2, min: 0.65, lignes: 2 },
  sous: { police: POLICE.gras, taille: 46, espace: -0.02, pas: 1.2, min: 0.7, lignes: 2 },
  texte: { police: POLICE.moyen, taille: 40, espace: -0.01, pas: 1.3, min: 0.7, lignes: 8 },
};

export type Effacement = "clair" | "sombre" | "rangs" | "aucun" | "uni" | [number, number];
export type Zone = {
  id: string;
  type: "couverture" | "titre" | "sous" | "texte" | "calyra" | "image" | "masque" | "efface" | "flou";
  /** x, y, largeur, hauteur, dans sa slide (1080 × 1920). */
  box: [number, number, number, number];
  /** Taille de départ ; sinon celle du type. */
  taille?: number;
  /** Comment effacer son texte (voir plus haut). */
  efface?: Effacement;
  /** Alignement (centré par défaut). */
  align?: "centre" | "gauche" | "droite";
  /** Calé en haut de sa zone (centré par défaut) : ses sous-lignes à côté de son tiret. */
  valign?: "haut";
  /** Couleur du texte noir (« #111111 » par défaut) : son gris d'une page de texte. */
  couleur?: string;
  /** Une autre police que celle du type (une clé de POLICE : `albert`, `albert_lourd`…). */
  police?: keyof typeof POLICE;
  /** Son texte détouré (le style « contour » du texte de TikTok) : blanc détouré de noir par défaut, sinon `couleur` dedans et `contour_couleur` autour. */
  contour?: boolean;
  contour_couleur?: string;
  /** Épaisseur du contour, en tailles (0.14 par défaut). */
  contour_epais?: number;
  /** Son étiquette : un cadre arrondi de cette couleur autour du texte, ajusté à sa largeur (son titre d'exercice en noir sur blanc). */
  pastille?: string;
  /** Marges de l'étiquette autour du texte (x, y), en pixels ([44, 30] par défaut). */
  pastille_marge?: [number, number];
  /** Rayon des coins de l'étiquette, en pixels (20 par défaut). */
  pastille_rayon?: number;
  /** Le bord de son étiquette : [couleur, épaisseur sur les côtés et en haut, épaisseur en plus en bas] (son cadre beige). */
  pastille_bord?: [string, number, number];
  /** Largeur minimale du texte dans l'étiquette, en pixels : son onglet noir recouvert en entier même par un texte plus court. */
  pastille_min?: number;
  /** Un autre espacement des lettres que celui du type (en tailles). */
  espace?: number;
  /** Un autre interligne que celui du type (en tailles). */
  pas?: number;
  /** `calyra` : inclinaison en degrés (0 par défaut). */
  rotation?: number;
  /** `image` : la photo qui remplace la sienne (images/banque/…, id dans `images` du post). */
  src?: string;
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
/** Une de SES slides (`image`) ; ou la page ajoutée (`fond`, sans image : la page Calyra). */
/** `retouche` : la même slide, son texte retiré sans IA (`npm run fond`, retouche FSR d'OpenCV) ; le rendu part d'elle. */
export type Effacer = { zone: [number, number, number, number]; seuil?: number; dilate?: number };
export type Slide = { image?: string; fond?: string; retouche?: string; effacer?: Effacer[]; zones: Zone[]; [langue: string]: unknown };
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
  /** Qualité JPEG du rendu (85 par défaut) : un post de photos pleine page dans 7 langues demande 72, sinon HTTP 546 au dépôt. */
  qualite?: number;
  type_bleo?: "full_test" | "declinaison";
  parent_contenu_id?: string;
};

export function lirePost(id: string): Post {
  return JSON.parse(readFileSync(join(RACINE, "posts", `${id}.json`), "utf8")) as Post;
}
const AVEC_TEXTE = new Set(["couverture", "titre", "sous", "texte"]);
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

/** Retouche par diffusion : les pixels du texte (plus clairs, ou plus sombres, que le fond de la zone), élargis, refaits de leurs voisins. */
/** Son fond uni (une page blanche) : la zone remplie de la couleur médiane de son pourtour. */
function uni(ctx: Ctx, [x, y, l, h]: Zone["box"]) {
  const px: number[][] = [];
  const bord = (X: number, Y: number, W: number, Hh: number) => {
    const d = ctx.getImageData(Math.max(0, X), Math.max(0, Y), W, Hh).data;
    for (let i = 0; i < d.length; i += 4) px.push([d[i], d[i + 1], d[i + 2]]);
  };
  bord(x, y - 3, l, 2); bord(x, y + h + 1, l, 2); bord(x - 3, y, 2, h); bord(x + l + 1, y, 2, h);
  const med = (c: number) => px.map((p) => p[c]).sort((a, b) => a - b)[Math.floor(px.length / 2)];
  ctx.fillStyle = `rgb(${med(0)},${med(1)},${med(2)})`;
  ctx.fillRect(x, y, l, h);
}
function retoucher(ctx: Ctx, [x, y, l, h]: Zone["box"], sombre = false) {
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
  const seuil = sombre ? Math.min(med - 45, 120) : Math.min(238, Math.max(med + 22, 175));
  const masque = new Uint8Array(W * Hh);
  for (let j = y - Y; j < y - Y + h; j++)
    for (let i = x - X; i < x - X + l; i++) {
      const k = (j * W + i) * 4;
      const gris = Math.max(d[k], d[k + 1], d[k + 2]) - Math.min(d[k], d[k + 1], d[k + 2]) < 70;
      if (sombre ? lum(k) < seuil && gris : lum(k) > seuil && Math.min(d[k], d[k + 1], d[k + 2]) > 160) masque[j * W + i] = 1;
    }
  // Élargi de 2 à 3 px (le liseré et l'ombre douce autour des lettres).
  for (let pass = 0; pass < (sombre ? 2 : 3); pass++) {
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
  // Sur son fond blanc (un texte noir) : les restes gris clairs de ses lettres (les franges de la
  // compression) repassent au blanc du fond ; une couleur (un pied, une main) n'est pas touchée.
  if (sombre && med > 235) {
    for (let j = y - Y; j < y - Y + h; j++)
      for (let i = x - X; i < x - X + l; i++) {
        const k = (j * W + i) * 4;
        const sat = Math.max(d[k], d[k + 1], d[k + 2]) - Math.min(d[k], d[k + 1], d[k + 2]);
        if (lum(k) > med - 40 && sat < 22) d[k] = d[k + 1] = d[k + 2] = med;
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

/** Une zone floutée : une marque lisible. Réduite à 1/12 puis agrandie (un flou doux, sans carrés),
 * fondue dans la photo par une ellipse aux bords progressifs (pas de rectangle visible). */
function flouter(ctx: Ctx, [x, y, l, h]: Zone["box"]) {
  const k = 12;
  const petit = createCanvas(Math.max(1, Math.round(l / k)), Math.max(1, Math.round(h / k)));
  const p = petit.getContext("2d");
  p.imageSmoothingQuality = "high";
  p.drawImage(ctx.canvas, x, y, l, h, 0, 0, petit.width, petit.height);
  const flou = createCanvas(l, h);
  const f = flou.getContext("2d");
  f.imageSmoothingEnabled = true;
  f.imageSmoothingQuality = "high";
  f.drawImage(petit, 0, 0, petit.width, petit.height, 0, 0, l, h);
  f.globalCompositeOperation = "destination-in";
  const g = f.createRadialGradient(l / 2, h / 2, 0, l / 2, h / 2, Math.max(l, h) / 2);
  g.addColorStop(0, "rgba(0,0,0,1)");
  g.addColorStop(0.62, "rgba(0,0,0,1)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  f.save();
  f.translate(l / 2, h / 2);
  f.scale(l / Math.max(l, h), h / Math.max(l, h));
  f.translate(-l / 2, -h / 2);
  f.fillStyle = g;
  f.fillRect(-l, -h, 3 * l, 3 * h);
  f.restore();
  ctx.drawImage(flou, x, y);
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
  const c = createCanvas(L, H);
  const ctx = c.getContext("2d");
  let src: Image | null = null;
  if (s.image) {
    if (s.effacer?.length && !s.retouche) throw new Error(`${ou} : son texte n'est pas encore retiré (npm run fond -- ${post.id})`);
    src = await image(s.retouche ?? s.image);
    if (src.width !== L || src.height !== H) throw new Error(`${ou} : ${s.image} fait ${src.width} × ${src.height}, attendu ${L} × ${H} (npm run source les y ramène)`);
    ctx.drawImage(src, 0, 0);
  } else {
    if (!s.fond) throw new Error(`${ou} : une slide a son \`image\` (une des siennes) ou un \`fond\` (la page ajoutée)`);
    ctx.fillStyle = s.fond;
    ctx.fillRect(0, 0, L, H);
  }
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
    if (src) {
      const methode: Effacement = z.efface ?? (s.retouche && ["couverture", "titre", "sous", "texte"].includes(z.type) ? "aucun" : z.type === "couverture" ? "clair" : z.type === "efface" || z.type === "calyra" ? "rangs" : "sombre");
      if (methode === "aucun") { /* son texte déjà retiré (`retouche`, npm run fond) */ }
      else if (methode === "clair" || methode === "sombre") retoucher(ctx, z.box, methode === "sombre");
      else if (methode === "rangs") rangs(ctx, z.box);
      else if (methode === "uni") uni(ctx, z.box);
      else rapiecer(ctx, src, z.box, methode);
    }
    if (z.type === "masque" || z.type === "efface") continue;
    if (z.type === "calyra") {
      if (!carteComplete(t.carte)) throw new Error(`${ou} : la capture de Calyra sans ses libellés (carte)`);
      await caseCalyra(ctx, z.box, t.carte!, z.rotation ?? 0);
      continue;
    }
    const texte = t[z.id];
    if (typeof texte !== "string" || !texte.trim()) throw new Error(`${ou} : texte manquant pour la zone ${z.id}`);
    const st0 = STYLE[z.type];
    const st = { ...st0, police: z.police ? POLICE[z.police] : st0.police, pas: z.pas ?? st0.pas, espace: z.espace ?? st0.espace };
    const r = ajuste(ctx, st, texte, z.taille ?? st.taille, l, h, `${ou} ${z.id}`);
    police(ctx, st.police, r.taille, st.espace);
    const pasL = r.taille * st.pas;
    const bloc = (r.lignes.length - 1) * pasL + r.taille * 0.95;
    const base0 = (z.valign === "haut" ? y : y + (h - bloc) / 2) + r.taille * 0.74;
    const align = z.align ?? "centre";
    if (z.pastille) {
      const [mx, my] = z.pastille_marge ?? [44, 30];
      const cap = ctx.measureText("H").actualBoundingBoxAscent;
      const larg = Math.max(z.pastille_min ?? 0, ...r.lignes.map((ln) => ctx.measureText(ln).width));
      const px = align === "centre" ? x + (l - larg) / 2 : align === "droite" ? x + l - larg : x;
      const haut = base0 - cap - my, bas = base0 + (r.lignes.length - 1) * pasL + my;
      ctx.save();
      const rayon = z.pastille_rayon ?? 20;
      if (z.pastille_bord) {
        const [cb, e, eb] = z.pastille_bord;
        ctx.fillStyle = cb;
        ctx.beginPath();
        ctx.roundRect(px - mx - e, haut - e, larg + 2 * mx + 2 * e, bas - haut + 2 * e + eb, rayon + e);
        ctx.fill();
      }
      ctx.fillStyle = z.pastille;
      ctx.beginPath();
      ctx.roundRect(px - mx, haut, larg + 2 * mx, bas - haut, rayon);
      ctx.fill();
      ctx.restore();
    }
    for (const [i, ln] of r.lignes.entries()) {
      const w = ctx.measureText(ln).width;
      const lx = align === "centre" ? x + (l - w) / 2 : align === "droite" ? x + l - w : x;
      const ly = base0 + i * pasL;
      if (st.blanc) {
        // Son texte blanc sur la photo, avec l'ombre douce du texte de TikTok.
        ctx.save();
        ctx.shadowColor = "rgba(0,0,0,0.45)";
        ctx.shadowBlur = 6;
        ctx.shadowOffsetY = 1;
        ctx.fillStyle = "#FFFFFF";
        ctx.fillText(ln, lx, ly);
        ctx.restore();
      } else if (z.contour) {
        ctx.save();
        ctx.lineJoin = "round";
        ctx.lineWidth = r.taille * (z.contour_epais ?? 0.14);
        ctx.strokeStyle = z.contour_couleur ?? "#000000";
        ctx.strokeText(ln, lx, ly);
        ctx.fillStyle = z.couleur ?? "#FFFFFF";
        ctx.fillText(ln, lx, ly);
        ctx.restore();
      } else {
        ctx.fillStyle = z.couleur ?? "#111111";
        ctx.fillText(ln, lx, ly);
      }
    }
    ctx.letterSpacing = "0px";
  }
  // Qualité 85 : 7 langues de photos doivent tenir dans un dépôt (la fonction `pods` refuse un corps trop lourd : HTTP 546).
  return retirerMetadonnees(c.toBuffer("image/jpeg", post.qualite ?? 85));
}
