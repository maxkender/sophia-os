// Le rendu des remakes de @louaannee_healthy (Calyra).
//
// Demande d'Adrien du 01/12 : « seul changement c'est la dernière slide,
// parler de Calyra à la place d'Ora ». Sans IA : on part de SES slides
// (9:16, ramenées à 1080 × 1920 par `npm run source`) ; ses photos de plats
// restent au pixel près. Seuls ses TEXTES sont réécrits dans la langue du
// compte, et seule sa slide d'appli change de fond :
// - `legende` : la petite légende blanche posée sur la photo (« carottes &
//   houmous »), en EB Garamond espacé, centrée, avec une ombre douce ;
// - `titre` : le titre blanc en gras de la couverture (« INSPI SNACKS
//   HEALTHY »), en TikTok Sans, en capitales ;
// - `texte` : le texte noir cerné de blanc de sa slide d'appli (« n'oublie
//   pas de tracker tes macros ! »), en TikTok Sans ;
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
//   texte gras sur une texture : le bois de sa planche).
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
const STYLE: Record<"legende" | "titre" | "texte", Style> = {
  legende: { police: POLICE.legende, taille: 31, espace: 0.07, pas: 1.27, min: 0.72, lignes: 6 },
  titre: { police: POLICE.gras, taille: 44, espace: 0.01, pas: 1.12, min: 0.7, lignes: 3, casse: "majuscules" },
  texte: { police: POLICE.gras, taille: 62, espace: -0.015, pas: 1.18, min: 0.7, lignes: 4 },
};

export type Effacement = "masque" | "rangs" | [number, number];
export type Zone = {
  id: string;
  type: "legende" | "titre" | "texte" | "calyra" | "image" | "masque" | "efface" | "flou";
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
const AVEC_TEXTE = new Set(["legende", "titre", "texte"]);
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
function retoucher(ctx: Ctx, [x, y, l, h]: Zone["box"]) {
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

export async function rendreSlide(post: Post, s: Slide, langue: string): Promise<Buffer> {
  const n = post.slides.indexOf(s) + 1;
  const ou = `${post.id} ${langue} #${n}`;
  const src = await image(s.image);
  if (src.width !== L || src.height !== H) throw new Error(`${ou} : ${s.image} fait ${src.width} × ${src.height}, attendu ${L} × ${H} (npm run source les y ramène)`);
  const c = createCanvas(L, H);
  const ctx = c.getContext("2d");
  ctx.drawImage(src, 0, 0);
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
    const methode: Effacement = z.efface ?? (z.type === "texte" || z.type === "efface" || z.type === "calyra" ? "rangs" : "masque");
    if (methode === "masque") retoucher(ctx, z.box);
    else if (methode === "rangs") rangs(ctx, z.box);
    else rapiecer(ctx, src, z.box, methode);
    if (z.type === "masque" || z.type === "efface") continue;
    if (z.type === "calyra") {
      if (!carteComplete(t.carte)) throw new Error(`${ou} : la capture de Calyra sans ses libellés (carte)`);
      await caseCalyra(ctx, z.box, t.carte!, z.rotation ?? 0);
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
  // refuse un corps de 30 Mo : HTTP 546).
  return retirerMetadonnees(c.toBuffer("image/jpeg", 82));
}
