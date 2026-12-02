// Le rendu des remakes de @fitgirlglowup (Calyra).
//
// Comme les podz 40 à 44 (« l'idée est de scrape », Adrien, 30/11), sans IA :
// on part de SES slides (9:16, ramenées à 1080 × 1920 par `npm run reprendre`) :
// ses planches d'anatomie, sa fille dessinée et ses exercices restent au pixel
// près. Son fond est lavande uni (#F9F1FD) : ses TEXTES sont effacés (chaque
// rangée de la zone reprend la couleur de ses bords : son fond, ou sa
// pastille et son bouton quand la zone est dedans) et réécrits dans la langue
// du compte, dans ses polices :
// - `titre` : ses titres et ses noms d'exercices en League Gothic, en
//   capitales, prune foncé (`couleur: "sombre"`, défaut), violet (`"violet"`,
//   en léger dégradé comme les siens) ou blanc (son bouton) ; `souligne` :
//   son trait violet sous la dernière ligne, à la largeur du texte ;
// - `script` : ses mots manuscrits (« properly », « 2 or 3 ») en Great Vibes violet ;
// - `texte` : ses phrases en Nunito, gris violet (`"gris"`, défaut), blanc
//   (sa pastille rose) ou prune ;
// - `calyra` : la vraie capture de Calyra (son téléphone et sa carte calories
//   et macros, libellés réécrits dans la langue), posée à la place du
//   téléphone de sa slide d'appli ;
// - `efface` : une zone rendue au fond ; `flou` : une zone pixellisée.
// Les coordonnées sont celles de sa slide ramenée à 1080 × 1920, la sortie
// aussi. Un texte qui ne tient pas dans sa zone (même réduit) arrête le rendu.

import { type Canvas, createCanvas, loadImage, type Image } from "@napi-rs/canvas";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { POLICE } from "./polices.ts";

export const RACINE = join(import.meta.dirname, "..");
export const L = 1080;
export const H = 1920;
export const CAPTURE_CALYRA = "assets/calyra/capture-accueil.png";

/** Sa palette, mesurée sur ses slides (01/12). */
const C = { sombre: "#33103B", violet: "#A473CB", violetHaut: "#AE80D8", violetBas: "#9A68C2", gris: "#8A6A9C", blanc: "#FFFFFF" } as const;

type Style = { police: string; taille: number; pas: number; min: number; lignes: number; majuscules?: boolean };
const STYLE: Record<"titre" | "script" | "texte", Style> = {
  titre: { police: POLICE.titre, taille: 160, pas: 0.98, min: 0.5, lignes: 4, majuscules: true },
  script: { police: POLICE.script, taille: 200, pas: 1, min: 0.45, lignes: 1 },
  texte: { police: POLICE.texte, taille: 36, pas: 1.3, min: 0.65, lignes: 5 },
};

export type Zone = {
  id: string;
  type: "titre" | "script" | "texte" | "calyra" | "efface" | "flou";
  /** x, y, largeur, hauteur, dans sa slide (1080 × 1920). */
  box: [number, number, number, number];
  /** Taille de départ de la police (px) ; sinon celle du type. */
  taille?: number;
  /** Nombre de lignes au plus ; sinon celui du type. */
  lignes?: number;
  align?: "gauche" | "centre";
  vertical?: "haut" | "centre" | "bas";
  couleur?: "sombre" | "violet" | "blanc" | "gris";
  /** `titre` : son trait violet sous la dernière ligne, à la largeur du texte. */
  souligne?: boolean;
  /** `texte` : Nunito 600 au lieu de 700 (ses petites phrases dans les cases). */
  leger?: boolean;
  /** L'interligne, en part de la taille. */
  pas?: number;
  /** La zone à effacer, si elle n'est pas `box` (le texte est écrit dans `box`). */
  efface?: [number, number, number, number];
  /** `calyra` : inclinaison en degrés. */
  rotation?: number;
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
export type Source = { source: string; url?: string; slide?: number };
export type Post = {
  id: string;
  format: "remake";
  source: { url: string; vues: number; publie_le?: string; accroche: string };
  titre: Record<string, string>;
  legendes: Record<string, string>;
  musique: { titre: string; url: string };
  notes?: string;
  /** D'où vient chaque slide : son post, sa slide. */
  images?: Record<string, Source>;
  slides: Slide[];
  type_bleo?: "full_test" | "declinaison";
  parent_contenu_id?: string;
};

export function lirePost(id: string): Post {
  return JSON.parse(readFileSync(join(RACINE, "posts", `${id}.json`), "utf8")) as Post;
}
const AVEC_TEXTE = new Set(["titre", "script", "texte"]);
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
function police(ctx: Ctx, nom: string, taille: number) {
  ctx.font = `${taille}px "${nom}"`;
  ctx.letterSpacing = "0px";
}

/** Chaque rangée de la zone reprend la couleur de ses bords (son fond lavande, ou sa pastille quand la zone est dedans). */
function effacer(ctx: Ctx, [x, y, l, h]: Zone["box"]) {
  const img = ctx.getImageData(x, y, l, h);
  const d = img.data;
  for (let j = 0; j < h; j++) {
    const px: number[][] = [];
    for (const i of [0, 1, 2, 3, l - 4, l - 3, l - 2, l - 1]) {
      const k = (j * l + i) * 4;
      px.push([d[k], d[k + 1], d[k + 2]]);
    }
    // La médiane des bords (un bord qui touche une illustration ne compte pas plus que les autres).
    const m = (c: number) => px.map((p) => p[c]).sort((a, b) => a - b)[Math.floor(px.length / 2)];
    const [r, g, b] = [m(0), m(1), m(2)];
    for (let i = 0; i < l; i++) {
      const k = (j * l + i) * 4;
      d[k] = r; d[k + 1] = g; d[k + 2] = b;
    }
  }
  ctx.putImageData(img, x, y);
}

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
/** La plus grande taille (de `depart` à `depart × min`) où le texte tient dans la zone, en `lignes` lignes au plus. */
function ajuste(ctx: Ctx, st: Style, texte: string, depart: number, l: number, h: number, ou: string, lignesMax: number): { taille: number; lignes: string[] } {
  const haut = st.police === POLICE.titre ? 0.78 : 0.98;
  for (let t = depart; t >= depart * st.min; t -= Math.max(0.5, depart * 0.01)) {
    police(ctx, st.police, t);
    const ls = coupe(ctx, texte, l);
    // Ses mots manuscrits : la hauteur réelle du tracé (boucles et jambages compris).
    const hauteur = st.police === POLICE.script ? Math.max(...ls.map((x) => { const m = ctx.measureText(x); return m.actualBoundingBoxAscent + m.actualBoundingBoxDescent; })) : (ls.length - 1) * t * st.pas + t * haut;
    if (!ls.some((x) => ctx.measureText(x).width > l) && ls.length <= lignesMax && hauteur <= h) return { taille: t, lignes: ls };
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
    const med = (k: number) => px.map((p) => p[k]).sort((a, b) => a - b)[Math.floor(px.length / 2)];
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
  };
  efface(262, 500, 116, 24);
  ecrit(t.mois, 320, 518, 17, POLICE.appliGras, "#2A2A2A", true, 150);
  efface(150, 539, 340, 22);
  const xs = [172, 221, 271, 320, 370, 420, 469];
  t.jours.forEach((j, i) => ecrit(j, xs[i], 555, 16.5, POLICE.appliGras, "#2A2A2A", true, 46));
  efface(280, 742, 76, 20);
  ecrit(t.calories, 317, 757, 15, POLICE.appli, "#5B5B5B", true, 110);
  efface(173, 872, 72, 22);
  ecrit(t.proteines, 174, 889, 14.5, POLICE.appli, "#5B5B5B", false, 92);
  efface(305, 872, 52, 22);
  ecrit(t.lipides, 306, 889, 14.5, POLICE.appli, "#5B5B5B", false, 80);
  efface(423, 872, 62, 22);
  ecrit(t.glucides, 424, 889, 14.5, POLICE.appli, "#5B5B5B", false, 80);
  efface(134, 1005, 160, 22);
  ecrit(t.micronutriments, 136, 1022, 17.5, POLICE.appliGras, "#1E1E1E", false, 250);
  efface(418, 1006, 58, 18);
  ecrit(t.voir_tout, 446, 1020, 12.5, POLICE.appli, "#6A6A6A", true, 54);
  efface(210, 1079, 68, 20);
  ecrit(t.calcium, 212, 1094, 15.5, POLICE.appliGras, "#1E1E1E", false, 110);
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
  ctx.shadowColor = "rgba(60,20,80,0.22)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 18;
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

// ---------------------------------------------------------------------------

export async function rendreSlide(post: Post, s: Slide, langue: string): Promise<Buffer> {
  const n = post.slides.indexOf(s) + 1;
  const ou = `${post.id} ${langue} #${n}`;
  const src = await image(s.image);
  if (src.width !== L || src.height !== H) throw new Error(`${ou} : ${s.image} fait ${src.width} × ${src.height}, attendu ${L} × ${H} (npm run reprendre les y ramène)`);
  const c = createCanvas(L, H);
  const ctx = c.getContext("2d");
  ctx.drawImage(src, 0, 0);
  const t = textes(s, langue) ?? {};
  // 1. On efface tout d'abord (ses textes, son téléphone d'appli) : une zone effacée après coup
  //    rognerait les accents ou les cédilles d'un texte déjà écrit au-dessus (« ȘI », « SEÇ »).
  for (const z of s.zones) {
    for (const b of [z.box, z.efface].filter((b): b is Zone["box"] => !!b)) {
      const [x, y, l, h] = b;
      if (x < 0 || y < 0 || x + l > L || y + h > H) throw new Error(`${ou} : la zone ${z.id} sort de la slide`);
    }
    if (z.type === "flou") flouter(ctx, z.box);
    else if (z.type !== "calyra") effacer(ctx, z.efface ?? z.box);
  }
  // 2. Puis on pose la capture de Calyra et on écrit les textes.
  for (const z of s.zones) {
    if (z.type === "flou" || z.type === "efface") continue;
    if (z.type === "calyra") {
      if (!carteComplete(t.carte)) throw new Error(`${ou} : la capture de Calyra sans ses libellés (carte)`);
      await caseCalyra(ctx, z.box, t.carte!, z.rotation ?? 0);
      continue;
    }
    let texte = t[z.id];
    if (typeof texte !== "string" || !texte.trim()) throw new Error(`${ou} : texte manquant pour la zone ${z.id}`);
    const base = STYLE[z.type];
    const st: Style = { ...base, police: z.type === "texte" && z.leger ? POLICE.texteLeger : base.police, pas: z.pas ?? base.pas };
    if (st.majuscules) texte = texte.toLocaleUpperCase(langue);
    const [x, y, l, h] = z.box;
    const r = ajuste(ctx, st, texte, z.taille ?? st.taille, l, h, `${ou} ${z.id}`, z.lignes ?? st.lignes);
    police(ctx, st.police, r.taille);
    const pasL = r.taille * st.pas;
    // La hauteur visible d'une ligne : la capitale (League Gothic 0,74), l'ascendante et la jambe (Great Vibes), Nunito.
    const capK = z.type === "titre" ? 0.74 : z.type === "script" ? 0.8 : 0.71;
    const bloc = (r.lignes.length - 1) * pasL + r.taille * capK;
    const vertical = z.vertical ?? "centre";
    let haut = vertical === "haut" ? y : vertical === "bas" ? y + h - bloc : y + (h - bloc) / 2;
    let base0 = haut + r.taille * capK;
    if (z.type === "script") {
      // Ses mots manuscrits : centrés sur la hauteur réelle du tracé.
      const m = ctx.measureText(r.lignes[0]);
      const hr = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
      haut = vertical === "haut" ? y : vertical === "bas" ? y + h - hr : y + (h - hr) / 2;
      base0 = haut + m.actualBoundingBoxAscent;
    }
    const couleur = z.couleur ?? (z.type === "texte" ? "gris" : z.type === "script" ? "violet" : "sombre");
    // Les bords de la dernière ligne : son trait souligne seulement celle-là, comme chez elle (« + MINIMUS »).
    let gauche = 0, droite = 0;
    for (const [i, ln] of r.lignes.entries()) {
      const w = ctx.measureText(ln).width;
      const lx = z.align === "gauche" ? x : x + (l - w) / 2;
      const ly = base0 + i * pasL;
      gauche = lx;
      droite = lx + w;
      if (couleur === "violet") {
        // Son violet en léger dégradé, du plus clair en haut au plus soutenu en bas.
        const g = ctx.createLinearGradient(0, ly - r.taille * capK, 0, ly);
        g.addColorStop(0, C.violetHaut);
        g.addColorStop(1, C.violetBas);
        ctx.fillStyle = g;
        ctx.strokeStyle = g;
      } else {
        ctx.fillStyle = C[couleur];
        ctx.strokeStyle = C[couleur];
      }
      ctx.fillText(ln, lx, ly);
      // Ses titres sont un peu plus gras que League Gothic : un trait de la même couleur autour de chaque lettre.
      if (z.type === "titre") {
        ctx.lineWidth = r.taille * 0.022;
        ctx.lineJoin = "round";
        ctx.strokeText(ln, lx, ly);
      }
    }
    if (z.souligne) {
      // Son trait sous la dernière ligne : à 9 % de la taille sous la ligne de base, épais de 3 %.
      const yl = base0 + (r.lignes.length - 1) * pasL + r.taille * 0.09;
      ctx.fillStyle = C.violet;
      ctx.fillRect(gauche - r.taille * 0.02, yl, droite - gauche + r.taille * 0.04, Math.max(3, r.taille * 0.03));
    }
  }
  // Qualité 82 (comme le podz 42 en 1080 × 1920) : 7 langues × 7 slides doivent tenir dans un dépôt (la fonction `pods` refuse un corps trop lourd : HTTP 546).
  return retirerMetadonnees(c.toBuffer("image/jpeg", 82));
}
