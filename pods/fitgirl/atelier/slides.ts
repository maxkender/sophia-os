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
// Ses slides CRÈME (« I want to start training at home », 02/12) ajoutent :
// - `police: "rond"` (Paytone One, ses titres et ses noms d'exercices ronds et
//   très gras) et des couleurs en hex (`couleur: "#7E1D07"`) ;
// - `*mot*` : un mot dans la couleur `accent` (son « CORE » rose), avec
//   `pinceau` son trait de pinceau dessous ; dans un `texte`, en Nunito 800
//   (son « Gymeo: » orange) ;
// - `eclats` : ses trois éclats de chaque côté de la première ligne (« DAY 1: »),
//   redessinés à la largeur du texte de la langue ;
// - `pastille` : le texte blanc de ses pastilles orange (« 3 × 10 each leg »),
//   en Nunito 800, effacé sur la couleur de la pastille.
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
const STYLE: Record<"titre" | "script" | "texte" | "pastille", Style> = {
  pastille: { police: POLICE.texteNoir, taille: 38, pas: 1.2, min: 0.55, lignes: 1 },
  titre: { police: POLICE.titre, taille: 160, pas: 0.98, min: 0.5, lignes: 4, majuscules: true },
  script: { police: POLICE.script, taille: 200, pas: 1, min: 0.45, lignes: 1 },
  texte: { police: POLICE.texte, taille: 36, pas: 1.3, min: 0.65, lignes: 5 },
};

type NomPolice = "rond" | "noir" | "serif" | "italique" | "sans" | "sansDemi" | "sansGras" | "notes" | "notesGras" | "tiktok" | "anton" | "cond" | "condDemi" | "archivo" | "nunito9" | "barlow" | "barlowGras" | "barlowDemi" | "barlowI" | "barlowGrasI" | "outfit" | "notesI" | "mont" | "montDemi" | "montGras" | "montNoir" | "montMoyen" | "oswald" | "oswaldGras" | "oswaldFin" | "playfair" | "playfairI" | "serifEtroit" | "serifTexte" | "nunito6" | "nunito7" | "sacramento" | "italiqueFin" | "playfairL" | "cookie";
export type Zone = {
  id: string;
  type: "titre" | "script" | "texte" | "pastille" | "calyra" | "efface" | "flou" | "original";
  /** x, y, largeur, hauteur, dans sa slide (1080 × 1920). */
  box: [number, number, number, number];
  /** Taille de départ de la police (px) ; sinon celle du type. */
  taille?: number;
  /** La taille de départ dans une langue (un bloc dont les lignes doivent garder la même taille). */
  tailles?: Record<string, number>;
  /** Nombre de lignes au plus ; sinon celui du type. */
  lignes?: number;
  align?: "gauche" | "centre" | "droite";
  /** Sa pastille redessinée sous le texte (fg-010) : un rectangle arrondi de sa couleur, centré sur la zone, au moins aussi large
   *  que la sienne (`min`) et élargi au texte + `marge` de chaque côté quand une langue est plus longue ; il la recouvre. */
  pilule?: { fond: `#${string}`; min: number; hauteur: number; rayon: number; marge: number };
  vertical?: "haut" | "centre" | "bas";
  /** Une couleur de sa palette lavande, ou un hex (ses slides crème). */
  couleur?: "sombre" | "violet" | "blanc" | "gris" | `#${string}`;
  /** Ses slides crème : `rond` (Paytone One) pour un titre, `noir` (Nunito 800) pour un texte. */
  police?: NomPolice;
  /** La police des segments `*…*` (sinon Nunito 800 dans un texte, la même dans un titre). */
  policeAccent?: NomPolice;
  /** `masque` sur sa photo : ses lettres et leur ombre reprennent sa photo décalée de [dx, dy] (son sol propre), mise à la lumière de l'endroit. */
  recopie?: [number, number];
  /** Une ombre douce sous le texte (son texte blanc sur photo). */
  ombre?: boolean;
  /** L'espacement des lettres, en part de la taille (ses étiquettes « AT HOME » : 0,15). */
  espacement?: number;
  /** La couleur des segments `*…*` (son « CORE » rose, son « Gymeo: » orange). */
  accent?: `#${string}`;
  /** Son trait de pinceau sous les segments `*…*` (couleur `accent`). */
  pinceau?: boolean;
  /** Ses éclats de chaque côté de la première ligne, dans cette couleur. */
  eclats?: `#${string}`;
  /** Un trait de la couleur du texte autour des lettres (part de la taille), pour épaissir. */
  trait?: number;
  /** Effacer seulement son texte de cette couleur (et ses bords adoucis) sur le fond de la zone : ses éclats, sa pastille ou son trait d'une autre couleur restent. */
  masque?: `#${string}`;
  /** `masque` : n'effacer que dans sa forme de cette couleur (sa pastille orange), colonne par colonne, entre son premier et son dernier pixel. */
  dans?: `#${string}`;
  /** Effacer la zone dans cette couleur unie (son papier crème), quand un bord touche un dessin. */
  fond?: `#${string}`;
  /** Effacer toute la zone sur son fond lissé depuis ses 4 bords (son papier à halo, sans dessin dedans) ; `"sans-bas"` : sans son bord du bas, que ses lettres traversent. */
  lisse?: boolean | "sans-bas" | "gauche" | "rangees";
  /** `titre` : son trait violet sous la dernière ligne, à la largeur du texte. */
  souligne?: boolean;
  /** `texte` : Nunito 600 au lieu de 700 (ses petites phrases dans les cases). */
  leger?: boolean;
  /** L'interligne, en part de la taille. */
  pas?: number;
  /** La zone à effacer, si elle n'est pas `box` (le texte est écrit dans `box`). */
  efface?: [number, number, number, number];
  /** `flou` : un flou doux de ce rayon (px), fondu sur ses bords, au lieu de pixels en carrés (une marque sur une photo). */
  doux?: number;
  /** Ses lettres comprimées horizontalement (× ce facteur) : son serif très étroit (fg-013). */
  etire?: number;
  /** `original` : sa slide reprise seulement à gauche d'une limite inclinée [largeur en haut, pente en px par rangée] (fg-021). */
  penche?: [number, number];
  /** `original` : sa slide reprise sur cette largeur (px depuis x de `box`) à chaque rangée. */
  largeurs?: number[];
  /** `calyra` et les textes : inclinaison en degrés (sa couverture penche de -2,5°). */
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
const AVEC_TEXTE = new Set(["titre", "script", "texte", "pastille"]);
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
    .replace(/\n/g, " ")
    .replace(/\*/g, "");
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
/** L'espacement des lettres de la zone en cours, en part de la taille. */
let espacementCourant = 0;
/** Sa police comprimée horizontalement (son serif très étroit, fg-013) : la largeur des lettres × ce facteur. */
let etirementCourant = 1;
function police(ctx: Ctx, nom: string, taille: number) {
  ctx.font = `${taille}px "${nom}"`;
  ctx.letterSpacing = `${(espacementCourant * taille).toFixed(2)}px`;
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

/** La police des segments `*…*` pendant un rendu (Nunito 800 dans un texte, sinon la même). */
let policeAccent: string | null = null;
type Segment = { t: string; acc: boolean };
/** Une ligne en segments, `*` basculant l'accent ; `acc` : l'état en début de ligne. */
function segments(ligne: string, acc: boolean): { segs: Segment[]; acc: boolean } {
  const segs: Segment[] = [];
  let cur = "";
  for (const ch of ligne) {
    if (ch === "*") {
      if (cur) segs.push({ t: cur, acc });
      cur = "";
      acc = !acc;
    } else cur += ch;
  }
  if (cur) segs.push({ t: cur, acc });
  return { segs, acc };
}
const policeDe = (ctx: Ctx, acc: boolean) => (acc && policeAccent ? ctx.font.replace(/"[^"]+"/, `"${policeAccent}"`) : ctx.font);
/** La largeur d'une ligne, sans ses `*`, chaque segment dans sa police. */
function largeur(ctx: Ctx, ligne: string, acc = false): number {
  if (!ligne.includes("*") && !(acc && policeAccent)) return ctx.measureText(ligne).width * etirementCourant;
  const f = ctx.font;
  let w = 0;
  for (const sg of segments(ligne, acc).segs) {
    ctx.font = policeDe(ctx, sg.acc);
    w += ctx.measureText(sg.t).width;
    ctx.font = f;
  }
  return w * etirementCourant;
}
const bascule = (ligne: string, acc: boolean) => ((ligne.match(/\*/g)?.length ?? 0) % 2 ? !acc : acc);

/**
 * Son fond sous une zone, lissé depuis ses quatre bords (un carreau de Coons) : le papier crème
 * de ses slides a un léger halo, qu'un effacement rangée par rangée raierait. Chaque bord est
 * la médiane d'une bande de 5 px, glissée sur 31 px (un éclat ou un dessin qui touche un bord ne
 * déteint pas).
 */
function fondLisse(d: Uint8ClampedArray, l: number, h: number, sansBas = false): Float32Array {
  const px = (i: number, j: number, c: number) => d[(j * l + i) * 4 + c];
  const med = (v: number[]) => v.sort((a, b) => a - b)[v.length >> 1];
  const bande = (n: number, f: (k: number, e: number, c: number) => number) =>
    [0, 1, 2].map((c) => {
      const brut = Array.from({ length: n }, (_, k) => med([0, 1, 2, 3, 4].map((e) => f(k, e, c))));
      return brut.map((_, k) => med(brut.slice(Math.max(0, k - 15), k + 16)));
    });
  const G = bande(h, (j, e, c) => px(e, j, c));
  const D = bande(h, (j, e, c) => px(l - 1 - e, j, c));
  const T = bande(l, (i, e, c) => px(i, e, c));
  // Sans son bord du bas (ses lettres le traversent) : le bas va d'un coin à l'autre.
  const B = sansBas ? [0, 1, 2].map((c) => Array.from({ length: l }, (_, i) => G[c][h - 1] + ((D[c][h - 1] - G[c][h - 1]) * i) / Math.max(1, l - 1))) : bande(l, (i, e, c) => px(i, h - 1 - e, c));
  const f = new Float32Array(l * h * 3);
  for (let j = 0; j < h; j++) {
    const v = h > 1 ? j / (h - 1) : 0;
    for (let i = 0; i < l; i++) {
      const u = l > 1 ? i / (l - 1) : 0;
      for (let c = 0; c < 3; c++) {
        const coins = (1 - u) * (1 - v) * T[c][0] + u * (1 - v) * T[c][l - 1] + (1 - u) * v * B[c][0] + u * v * B[c][l - 1];
        f[(j * l + i) * 3 + c] = (1 - u) * G[c][j] + u * D[c][j] + (1 - v) * T[c][i] + v * B[c][i] - coins;
      }
    }
  }
  return f;
}
/** Toute la zone reprend son fond lissé (aucun dessin dedans). */
function effacerLisse(ctx: Ctx, [x, y, l, h]: Zone["box"], mode: true | "sans-bas" | "gauche" | "rangees") {
  const img = ctx.getImageData(x, y, l, h);
  let f: Float32Array;
  if (mode === "rangees") {
    // Son papier rayé horizontalement (fg-020) : chaque rangée reprise de ses deux bords (médiane de 5 px), sans lissage vertical,
    // pour garder ses rayures. Le milieu prend celui des deux bords le plus proche de son papier (la médiane de tous ses bords) ;
    // l'autre bord (dans l'ombre d'un objet) n'est rejoint que sur le quart de la largeur de son côté.
    const med = (v: number[]) => v.sort((a, b) => a - b)[v.length >> 1];
    f = new Float32Array(l * h * 3);
    const G: number[][] = [], D: number[][] = [];
    for (let j = 0; j < h; j++) {
      G.push([0, 1, 2].map((c) => med([0, 1, 2, 3, 4].map((e) => img.data[(j * l + e) * 4 + c]))));
      D.push([0, 1, 2].map((c) => med([0, 1, 2, 3, 4].map((e) => img.data[(j * l + l - 1 - e) * 4 + c]))));
    }
    const P = [0, 1, 2].map((c) => med([...G, ...D].map((p) => p[c])));
    const ecart = (p: number[]) => Math.abs(p[0] - P[0]) + Math.abs(p[1] - P[1]) + Math.abs(p[2] - P[2]);
    const bord = Math.max(4, Math.round(l * 0.25));
    for (let j = 0; j < h; j++) {
      const g = G[j], d = D[j], m = ecart(g) <= ecart(d) ? g : d;
      for (let i = 0; i < l; i++) {
        const wg = i < bord ? 1 - i / bord : 0, wd = i > l - 1 - bord ? 1 - (l - 1 - i) / bord : 0;
        for (let c = 0; c < 3; c++) f[(j * l + i) * 3 + c] = m[c] + (g[c] - m[c]) * wg + (d[c] - m[c]) * wd;
      }
    }
  } else if (mode === "gauche") {
    // Seulement son bord gauche (les autres touchent un dessin) : chaque rangée reprend son papier de gauche, lissé sur 15 px.
    const med = (v: number[]) => v.sort((a, b) => a - b)[v.length >> 1];
    const brut = Array.from({ length: h }, (_, j) => [0, 1, 2].map((c) => med([0, 1, 2, 3, 4].map((e) => img.data[(j * l + e) * 4 + c]))));
    f = new Float32Array(l * h * 3);
    for (let j = 0; j < h; j++) {
      const v = brut.slice(Math.max(0, j - 7), j + 8);
      const m = [0, 1, 2].map((c) => med(v.map((p) => p[c])));
      for (let i = 0; i < l; i++) for (let c = 0; c < 3; c++) f[(j * l + i) * 3 + c] = m[c];
    }
  } else f = fondLisse(img.data, l, h, mode === "sans-bas");
  for (let k = 0; k < l * h; k++) for (let c = 0; c < 3; c++) img.data[k * 4 + c] = Math.round(f[k * 3 + c]);
  ctx.putImageData(img, x, y);
}
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/**
 * Son fond local sous une zone, case par case (24 px) : la médiane des pixels proches du fond
 * de la zone (la médiane de ses bords) et loin de ses lettres ; les cases sans fond prennent
 * celui de leurs voisines, puis on lisse entre les centres des cases. Ses éclats, sa pastille
 * ou un dessin ne déteignent pas.
 */
function fondLocal(d: Uint8ClampedArray, l: number, h: number, t: number[], exclus: Uint8Array): Float32Array {
  const bord: number[][] = [];
  for (let i = 0; i < l; i++) for (const j of [0, 1, h - 2, h - 1]) { const k = (j * l + i) * 4; bord.push([d[k], d[k + 1], d[k + 2]]); }
  for (let j = 0; j < h; j++) for (const i of [0, 1, l - 2, l - 1]) { const k = (j * l + i) * 4; bord.push([d[k], d[k + 1], d[k + 2]]); }
  const g0 = [0, 1, 2].map((c) => bord.map((p) => p[c]).sort((a, b) => a - b)[bord.length >> 1]);
  const S = 24;
  const nx = Math.ceil(l / S), ny = Math.ceil(h / S);
  const cases: (number[] | null)[] = [];
  for (let cy = 0; cy < ny; cy++)
    for (let cx = 0; cx < nx; cx++) {
      // D'abord les pixels proches du fond des bords (son papier : un éclat ne le teinte pas) ; sinon tous (l'intérieur de sa pastille).
      const proches: number[][] = [];
      const tous: number[][] = [];
      for (let j = cy * S; j < Math.min(h, cy * S + S); j++)
        for (let i = cx * S; i < Math.min(l, cx * S + S); i++) {
          const k = j * l + i;
          if (exclus[k]) continue;
          const p = [d[k * 4], d[k * 4 + 1], d[k * 4 + 2]];
          tous.push(p);
          if (Math.hypot(p[0] - g0[0], p[1] - g0[1], p[2] - g0[2]) < 40) proches.push(p);
        }
      const v = proches.length > 12 ? proches : tous;
      cases.push(v.length > 12 ? [0, 1, 2].map((c) => v.map((p) => p[c]).sort((a, b) => a - b)[v.length >> 1]) : null);
    }
  // Les cases sans fond : la moyenne de leurs voisines, de proche en proche.
  for (let passe = 0; passe < nx + ny && cases.some((c) => !c); passe++) {
    const copie = cases.slice();
    for (let cy = 0; cy < ny; cy++)
      for (let cx = 0; cx < nx; cx++) {
        if (copie[cy * nx + cx]) continue;
        const vs = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => (cx + a >= 0 && cx + a < nx && cy + b >= 0 && cy + b < ny ? copie[(cy + b) * nx + cx + a] : null)).filter((x): x is number[] => !!x);
        if (vs.length) cases[cy * nx + cx] = [0, 1, 2].map((c) => vs.reduce((s, x) => s + x[c], 0) / vs.length);
      }
  }
  const f = new Float32Array(l * h * 3);
  const cel = (cx: number, cy: number) => cases[Math.min(ny - 1, Math.max(0, cy)) * nx + Math.min(nx - 1, Math.max(0, cx))] ?? g0;
  for (let j = 0; j < h; j++) {
    const gy = (j - S / 2) / S, y0 = Math.floor(gy), v = gy - y0;
    for (let i = 0; i < l; i++) {
      const gx = (i - S / 2) / S, x0 = Math.floor(gx), u = gx - x0;
      const a = cel(x0, y0), b = cel(x0 + 1, y0), c2 = cel(x0, y0 + 1), e = cel(x0 + 1, y0 + 1);
      for (let c = 0; c < 3; c++) f[(j * l + i) * 3 + c] = (1 - u) * (1 - v) * a[c] + u * (1 - v) * b[c] + (1 - u) * v * c2[c] + u * v * e[c];
    }
  }
  void t;
  return f;
}
/** Les pixels de ses lettres d'une couleur sur un fond donné : un mélange du fond et de la couleur. */
function lettres(d: Uint8ClampedArray, l: number, h: number, t: number[], fond: (k: number) => number[]): Uint8Array {
  const m = new Uint8Array(l * h);
  // Ses lettres sombres ont un contour blanc : un pixel peut mêler la couleur au fond, ou au blanc de ce contour.
  const autres = t[0] + t[1] + t[2] < 450 ? [null, [255, 255, 255]] : [null];
  for (let k = 0; k < l * h; k++) {
    for (const autre of autres) {
      const fo = autre ?? fond(k);
      const v = [t[0] - fo[0], t[1] - fo[1], t[2] - fo[2]];
      const n2 = v[0] ** 2 + v[1] ** 2 + v[2] ** 2 || 1;
      const p = [d[k * 4] - fo[0], d[k * 4 + 1] - fo[1], d[k * 4 + 2] - fo[2]];
      const a = (p[0] * v[0] + p[1] * v[1] + p[2] * v[2]) / n2;
      if (a < (autre ? 0.2 : 0.07)) continue;
      const r = Math.hypot(p[0] - a * v[0], p[1] - a * v[1], p[2] - a * v[2]);
      if (r < 22 + 28 * Math.min(1, a)) { m[k] = 1; break; }
    }
  }
  return m;
}
const dilate = (m: Uint8Array, l: number, h: number, R: number) => {
  const o = new Uint8Array(l * h);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < l; i++) {
      if (!m[j * l + i]) continue;
      for (let dj = -R; dj <= R; dj++)
        for (let di = -R; di <= R; di++) {
          const jj = j + dj, ii = i + di;
          if (jj >= 0 && ii >= 0 && jj < h && ii < l) o[jj * l + ii] = 1;
        }
    }
  return o;
};
/**
 * Efface son texte d'une couleur sur son fond local : chaque pixel de ses lettres (un mélange du
 * fond et de cette couleur, bords adoucis compris), puis son halo clair autour (3 px), reprend le
 * fond ; un pixel d'une autre teinte (un éclat orange, sa pastille, un dessin) reste.
 */
export function effacerMasque(ctx: Ctx, [x, y, l, h]: Zone["box"], couleur: string, dans?: string, recopie?: [number, number]) {
  const img = ctx.getImageData(x, y, l, h);
  const d = img.data;
  const t = hex(couleur);
  // 1. Un premier repérage sur le fond des bords, 2. le fond local sans ces lettres, 3. le repérage final.
  const bord: number[][] = [];
  for (let i = 0; i < l; i++) for (const j of [0, h - 1]) { const k = (j * l + i) * 4; bord.push([d[k], d[k + 1], d[k + 2]]); }
  for (let j = 0; j < h; j++) for (const i of [0, l - 1]) { const k = (j * l + i) * 4; bord.push([d[k], d[k + 1], d[k + 2]]); }
  const g0 = [0, 1, 2].map((c) => bord.map((p) => p[c]).sort((a, b) => a - b)[bord.length >> 1]);
  // Ses lettres et leur halo clair (son contour blanc) hors du calcul du fond : 8 px.
  // Sur sa photo (`grain`), son ombre douce déborde de ses lettres d'une quinzaine de pixels : 20 px.
  const brut = dilate(lettres(d, l, h, t, () => g0), l, h, recopie ? 20 : 8);
  const f = fondLocal(d, l, h, t, brut);
  const fk = (k: number) => [f[k * 3], f[k * 3 + 1], f[k * 3 + 2]];
  const lettre = lettres(d, l, h, t, fk);
  const zone = dilate(lettre, l, h, 5);
  if (dans) {
    // Seulement dans sa pastille : colonne par colonne, entre son premier et son dernier pixel de sa couleur.
    const cd = hex(dans);
    for (let i = 0; i < l; i++) {
      let a = -1, b = -1;
      for (let j = 0; j < h; j++) {
        const k = (j * l + i) * 4;
        if (Math.hypot(d[k] - cd[0], d[k + 1] - cd[1], d[k + 2] - cd[2]) < 60) { if (a < 0) a = j; b = j; }
      }
      for (let j = 0; j < h; j++) if (a < 0 || j <= a + 5 || j >= b - 3) zone[j * l + i] = 0;
    }
  }
  if (recopie) {
    // Sur sa photo : ses lettres et leur ombre douce (15 px autour) reprennent sa photo décalée de [dx, dy] (son sol propre),
    // corrigée de l'écart de lumière mesuré sur l'anneau juste autour (15 à 22 px), puis fondue sur cet anneau.
    const [dx, dy] = recopie;
    const src = ctx.getImageData(x + dx, y + dy, l, h).data;
    // Seulement ses vraies lettres : nettement plus claires que le sol autour (le tapis plus clair à droite n'en est pas une).
    const vraies = new Uint8Array(l * h);
    for (let k = 0; k < l * h; k++) if (lettre[k] && d[k * 4] + d[k * 4 + 1] + d[k * 4 + 2] - (f[k * 3] + f[k * 3 + 1] + f[k * 3 + 2]) > 150) vraies[k] = 1;
    const coeur = dilate(vraies, l, h, 15);
    const bord = dilate(vraies, l, h, 22);
    // L'écart de lumière entre l'endroit et la copie, mesuré sur l'anneau autour (cases de 20 px), étendu de proche en proche
    // aux cases sans anneau puis lissé : un champ doux, pas une seule moyenne (sa photo n'est pas éclairée pareil partout).
    const C = 20, nx = Math.ceil(l / C), ny = Math.ceil(h / C);
    const som = Array.from({ length: nx * ny }, () => [0, 0, 0, 0]);
    for (let k = 0; k < l * h; k++) if (bord[k] && !coeur[k]) {
      const q = Math.floor(Math.floor(k / l) / C) * nx + Math.floor((k % l) / C);
      for (let c = 0; c < 3; c++) som[q][c] += d[k * 4 + c] - src[k * 4 + c];
      som[q][3]++;
    }
    let champ: (number[] | null)[] = som.map((v) => (v[3] > 8 ? [v[0] / v[3], v[1] / v[3], v[2] / v[3]] : null));
    for (let passe = 0; passe < nx + ny && champ.some((v) => !v); passe++) {
      const avant = champ.slice();
      for (let cy = 0; cy < ny; cy++) for (let cx = 0; cx < nx; cx++) {
        if (avant[cy * nx + cx]) continue;
        const vs = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a2, b2]) => (cx + a2 >= 0 && cx + a2 < nx && cy + b2 >= 0 && cy + b2 < ny ? avant[(cy + b2) * nx + cx + a2] : null)).filter((v): v is number[] => !!v);
        if (vs.length) champ[cy * nx + cx] = [0, 1, 2].map((c) => vs.reduce((t, v) => t + v[c], 0) / vs.length);
      }
    }
    for (let r = 0; r < 3; r++) {
      const avant = champ.slice();
      champ = avant.map((v, q) => {
        const cx = q % nx, cy = Math.floor(q / nx);
        const vs = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([a2, b2]) => (cx + a2 >= 0 && cx + a2 < nx && cy + b2 >= 0 && cy + b2 < ny ? avant[(cy + b2) * nx + cx + a2] : null)).filter((w): w is number[] => !!w);
        return vs.length ? [0, 1, 2].map((c) => vs.reduce((t, w) => t + w[c], 0) / vs.length) : v;
      });
    }
    const cel = (cx: number, cy: number) => champ[Math.min(ny - 1, Math.max(0, cy)) * nx + Math.min(nx - 1, Math.max(0, cx))] ?? [0, 0, 0];
    const ecart = (k: number) => {
      const gy = (Math.floor(k / l) - C / 2) / C, y0 = Math.floor(gy), v = gy - y0;
      const gx = ((k % l) - C / 2) / C, x0 = Math.floor(gx), u = gx - x0;
      const a1 = cel(x0, y0), b1 = cel(x0 + 1, y0), c1 = cel(x0, y0 + 1), e1 = cel(x0 + 1, y0 + 1);
      return [0, 1, 2].map((c) => (1 - u) * (1 - v) * a1[c] + u * (1 - v) * b1[c] + (1 - u) * v * c1[c] + u * v * e1[c]);
    };
    // La distance (en px, jusqu'à 7) de chaque pixel de l'anneau au cœur : le fondu.
    const dist = new Float32Array(l * h).fill(99);
    for (let k = 0; k < l * h; k++) if (coeur[k]) dist[k] = 0;
    for (let r = 1; r <= 7; r++) {
      const prev = dist.slice();
      for (let j = 0; j < h; j++) for (let i = 0; i < l; i++) {
        const k = j * l + i;
        if (prev[k] < 99) continue;
        if ((i > 0 && prev[k - 1] === r - 1) || (i < l - 1 && prev[k + 1] === r - 1) || (j > 0 && prev[k - l] === r - 1) || (j < h - 1 && prev[k + l] === r - 1)) dist[k] = r;
      }
    }
    for (let k = 0; k < l * h; k++) {
      if (dist[k] > 7) continue;
      const a = 1 - dist[k] / 8;
      const ec = ecart(k);
      for (let c = 0; c < 3; c++) d[k * 4 + c] = Math.round(a * (src[k * 4 + c] + ec[c]) + (1 - a) * d[k * 4 + c]);
    }
    ctx.putImageData(img, x, y);
    return;
  }
  // Un texte sombre : ses éclats et sa pastille orange (rouge vif, bleu bas) ne sont jamais touchés, même leurs bords.
  const sombre = t[0] + t[1] + t[2] < 300;
  for (let k = 0; k < l * h; k++) {
    if (!zone[k]) continue;
    if (sombre && d[k * 4] > 235 && d[k * 4] - d[k * 4 + 2] > 110 && d[k * 4 + 1] < 205) continue;
    const fo = fk(k);
    // Son halo : seulement les pixels clairs ou proches du fond (pas un éclat ni un dessin d'une autre couleur).
    if (!lettre[k] && Math.hypot(d[k * 4] - fo[0], d[k * 4 + 1] - fo[1], d[k * 4 + 2] - fo[2]) > 45 && d[k * 4] + d[k * 4 + 1] + d[k * 4 + 2] < fo[0] + fo[1] + fo[2]) continue;
    for (let c = 0; c < 3; c++) d[k * 4 + c] = Math.round(fo[c]);
  }
  ctx.putImageData(img, x, y);
}

function coupe(ctx: Ctx, texte: string, max: number): string[] {
  const out: string[] = [];
  let acc = false;
  for (const para of texte.split("\n")) {
    let cur = "";
    // Seulement les espaces ordinaires : l'espace insécable garde la ponctuation avec son mot.
    for (const mot of para.split(" ").filter(Boolean)) {
      const essai = cur ? `${cur} ${mot}` : mot;
      if (largeur(ctx, essai, acc) > max && cur) {
        out.push(cur);
        acc = bascule(cur, acc);
        cur = mot;
      } else cur = essai;
    }
    out.push(cur);
    acc = bascule(cur, acc);
  }
  return out;
}
/** Le haut d'une capitale, en part de la taille, mesuré sur la police. */
function capitale(ctx: Ctx, nom: string): number {
  const f = ctx.font;
  ctx.font = `100px "${nom}"`;
  const k = ctx.measureText("H").actualBoundingBoxAscent / 100;
  ctx.font = f;
  return k;
}
/** La plus grande taille (de `depart` à `depart × min`) où le texte tient dans la zone, en `lignes` lignes au plus. */
function ajuste(ctx: Ctx, st: Style, texte: string, depart: number, l: number, h: number, ou: string, lignesMax: number): { taille: number; lignes: string[] } {
  const haut = st.police === POLICE.titre ? 0.78 : st.police === POLICE.rond ? capitale(ctx, POLICE.rond) + 0.04 : 0.98;
  for (let t = depart; t >= depart * st.min; t -= Math.max(0.5, depart * 0.01)) {
    police(ctx, st.police, t);
    const ls = coupe(ctx, texte, l);
    // Ses mots manuscrits : la hauteur réelle du tracé (boucles et jambages compris).
    const hauteur = st.police === POLICE.script ? Math.max(...ls.map((x) => { const m = ctx.measureText(x); return m.actualBoundingBoxAscent + m.actualBoundingBoxDescent; })) : (ls.length - 1) * t * st.pas + t * haut;
    let acc = false;
    const trop = ls.some((x) => { const w = largeur(ctx, x, acc); acc = bascule(x, acc); return w > l; });
    if (!trop && ls.length <= lignesMax && hauteur <= h) return { taille: t, lignes: ls };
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

/** Un flou doux (une marque sur une photo) : la zone floutée, fondue dans la photo sur ses bords (ellipse). */
function flouterDoux(ctx: Ctx, [x, y, l, h]: Zone["box"], rayon: number) {
  // Trois passes de flou en boîte (horizontal puis vertical) : proche d'un flou gaussien.
  const m = rayon * 3;
  const X = Math.max(0, x - m), Y = Math.max(0, y - m);
  const W = Math.min(L, x + l + m) - X, Hh = Math.min(H, y + h + m) - Y;
  const src = ctx.getImageData(X, Y, W, Hh).data;
  let buf = new Float32Array(W * Hh * 3);
  for (let k = 0; k < W * Hh; k++) for (let q = 0; q < 3; q++) buf[k * 3 + q] = src[k * 4 + q];
  const passe = (horiz: boolean) => {
    const out = new Float32Array(buf.length);
    const n = horiz ? W : Hh, lignes = horiz ? Hh : W;
    for (let a = 0; a < lignes; a++) for (let q = 0; q < 3; q++) {
      const idx = (i: number) => ((horiz ? a * W + i : i * W + a) * 3 + q);
      let somme = 0, cnt = 0;
      for (let i = -rayon; i <= rayon; i++) if (i >= 0 && i < n) { somme += buf[idx(i)]; cnt++; }
      for (let i = 0; i < n; i++) {
        out[idx(i)] = somme / cnt;
        const sort = i - rayon, entre = i + rayon + 1;
        if (sort >= 0) { somme -= buf[idx(sort)]; cnt--; }
        if (entre < n) { somme += buf[idx(entre)]; cnt++; }
      }
    }
    buf = out;
  };
  for (let p = 0; p < 3; p++) { passe(true); passe(false); }
  const img = ctx.getImageData(x, y, l, h);
  const d = img.data;
  for (let j = 0; j < h; j++) for (let i = 0; i < l; i++) {
    const u = (i - l / 2) / (l / 2), v = (j - h / 2) / (h / 2);
    const r = Math.sqrt(u * u + v * v);
    const a = r < 0.7 ? 1 : r > 1 ? 0 : (1 - r) / 0.3;
    const k = (j * l + i) * 4;
    const kb = ((y - Y + j) * W + (x - X + i)) * 3;
    for (let q = 0; q < 3; q++) d[k + q] = Math.round(a * buf[kb + q] + (1 - a) * d[k + q]);
  }
  ctx.putImageData(img, x, y);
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

/** Son trait de pinceau sous un mot (« CORE ») : un trait épais qui monte un peu vers la droite, et un fin dessous. */
function pinceau(ctx: Ctx, x0: number, x1: number, base: number, taille: number, couleur: string) {
  ctx.save();
  ctx.strokeStyle = couleur;
  ctx.lineCap = "round";
  ctx.globalAlpha = 0.9;
  ctx.lineWidth = taille * 0.1;
  ctx.beginPath();
  ctx.moveTo(x0 - taille * 0.06, base + taille * 0.1);
  ctx.quadraticCurveTo((x0 + x1) / 2, base + taille * 0.07, x1 + taille * 0.1, base + taille * 0.01);
  ctx.stroke();
  ctx.lineWidth = taille * 0.045;
  ctx.globalAlpha = 0.75;
  ctx.beginPath();
  ctx.moveTo(x0 - taille * 0.01, base + taille * 0.22);
  ctx.quadraticCurveTo((x0 + x1) / 2, base + taille * 0.19, x1 + taille * 0.04, base + taille * 0.13);
  ctx.stroke();
  ctx.restore();
}
/** Ses trois éclats de chaque côté d'une ligne (« ≡ DAY 1: ≡ ») : en éventail vers le texte. */
function eclats(ctx: Ctx, gauche: number, droite: number, hautL: number, basL: number, couleur: string) {
  const hc = basL - hautL;
  const yc = (hautL + basL) / 2;
  const ecart = hc * 0.22;
  const long = hc * 0.55;
  ctx.save();
  ctx.strokeStyle = couleur;
  ctx.lineCap = "round";
  ctx.lineWidth = hc * 0.13;
  for (const sens of [-1, 1]) {
    const bord = sens < 0 ? gauche - ecart : droite + ecart;
    // Le haut monte, le milieu est à plat, le bas descend, chacun en partant du texte.
    for (const [dy, pente] of [[-0.3, -0.26], [0, 0], [0.3, 0.26]] as const) {
      const y1 = yc + dy * hc;
      const lg = dy === 0 ? long : long * 0.88;
      ctx.beginPath();
      ctx.moveTo(bord, y1);
      ctx.lineTo(bord + sens * lg, y1 + pente * lg);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export async function rendreSlide(post: Post, s: Slide, langue: string, effaceSeul = false): Promise<Buffer> {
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
    if (z.type === "flou" && z.doux) flouterDoux(ctx, z.box, z.doux);
    else if (z.type === "flou") flouter(ctx, z.box);
    else if (z.type === "calyra" || z.type === "original") continue;
    else if (z.masque) effacerMasque(ctx, z.efface ?? z.box, z.masque, z.dans, z.recopie);
    else if (z.lisse) effacerLisse(ctx, z.efface ?? z.box, z.lisse);
    else if (z.fond) {
      ctx.fillStyle = z.fond;
      ctx.fillRect(...(z.efface ?? z.box));
    } else effacer(ctx, z.efface ?? z.box);
  }
  // 1 bis. Ses dessins que touchait un effacement (son épaule contre son titre, fg-021) : leur cadre reprend sa slide telle quelle.
  // `penche` : seulement à gauche d'une limite inclinée x = x0 + penche[0] + (y − y0) × penche[1] (le bord de son « A »).
  for (const z of s.zones) {
    if (z.type !== "original") continue;
    const [x0, y0, l0, h0] = z.box;
    if (!z.penche && !z.largeurs) { ctx.drawImage(src, ...z.box, ...z.box); continue; }
    for (let j = 0; j < h0; j++) {
      const w = Math.max(0, Math.min(l0, Math.round(z.largeurs ? z.largeurs[j] ?? 0 : z.penche![0] + j * z.penche![1])));
      if (w) ctx.drawImage(src, x0, y0 + j, w, 1, x0, y0 + j, w, 1);
    }
  }
  // 2. Puis on pose la capture de Calyra et on écrit les textes (sauf `--efface` : ses fonds effacés seuls, pour y chercher un reste de ses lettres).
  for (const z of effaceSeul ? [] : s.zones) {
    if (z.type === "flou" || z.type === "efface" || z.type === "original") continue;
    if (z.type === "calyra") {
      if (!carteComplete(t.carte)) throw new Error(`${ou} : la capture de Calyra sans ses libellés (carte)`);
      await caseCalyra(ctx, z.box, t.carte!, z.rotation ?? 0);
      continue;
    }
    let texte = t[z.id];
    if (typeof texte !== "string" || !texte.trim()) throw new Error(`${ou} : texte manquant pour la zone ${z.id}`);
    const base = STYLE[z.type];
    const POL = { rond: POLICE.rond, noir: POLICE.texteNoir, serif: POLICE.serif, italique: POLICE.italique, sans: POLICE.sans, sansDemi: POLICE.sansDemi, sansGras: POLICE.sansGras, notes: POLICE.notes, notesGras: POLICE.notesGras, tiktok: POLICE.tiktok, anton: POLICE.anton, cond: POLICE.cond, condDemi: POLICE.condDemi, archivo: POLICE.archivo, nunito9: POLICE.nunito9, barlow: POLICE.barlow, barlowGras: POLICE.barlowGras, barlowDemi: POLICE.barlowDemi, barlowI: POLICE.barlowI, barlowGrasI: POLICE.barlowGrasI, outfit: POLICE.outfit, notesI: POLICE.notesI, mont: POLICE.mont, montDemi: POLICE.montDemi, montGras: POLICE.montGras, montNoir: POLICE.montNoir, montMoyen: POLICE.montMoyen, oswald: POLICE.oswald, oswaldGras: POLICE.oswaldGras, oswaldFin: POLICE.oswaldFin, playfair: POLICE.playfair, playfairI: POLICE.playfairI, serifEtroit: POLICE.serifEtroit, serifTexte: POLICE.serifTexte, nunito6: POLICE.texteLeger, nunito7: POLICE.texte, sacramento: POLICE.sacramento, italiqueFin: POLICE.italiqueFin, playfairL: POLICE.playfairL, cookie: POLICE.cookie } as const;
    // Paytone One seulement pour un titre et Nunito 800 pour un texte (fg-002) ; ses polices serif et Inter partout.
    const nomPolice = z.police === "rond" ? (z.type === "titre" ? POLICE.rond : base.police) : z.police === "noir" ? (z.type === "texte" ? POLICE.texteNoir : base.police) : z.police ? POL[z.police] : z.type === "texte" && z.leger ? POLICE.texteLeger : base.police;
    espacementCourant = z.espacement ?? 0;
    etirementCourant = z.etire ?? 1;
    const st: Style = { ...base, police: nomPolice, pas: z.pas ?? base.pas };
    if (st.majuscules) texte = texte.toLocaleUpperCase(langue);
    // Les segments `*…*` d'un texte en Nunito 800 (son « Gymeo: »), d'un titre dans sa police.
    policeAccent = !texte.includes("*") ? null : z.policeAccent ? POL[z.policeAccent] : z.type === "texte" ? POLICE.texteNoir : null;
    const [x, y, l, h] = z.box;
    ctx.save();
    if (z.rotation) {
      ctx.translate(x + l / 2, y + h / 2);
      ctx.rotate((z.rotation * Math.PI) / 180);
      ctx.translate(-(x + l / 2), -(y + h / 2));
    }
    const r = ajuste(ctx, st, texte, z.tailles?.[langue] ?? z.taille ?? st.taille, l, h, `${ou} ${z.id}`, z.lignes ?? st.lignes);
    police(ctx, st.police, r.taille);
    const pasL = r.taille * st.pas;
    // La hauteur visible d'une ligne : la capitale (League Gothic 0,74), l'ascendante et la jambe (Great Vibes), Nunito ; mesurée pour Paytone One.
    const mesuree = [POLICE.rond, POLICE.serif, POLICE.italique, POLICE.sans, POLICE.sansDemi, POLICE.sansGras, POLICE.notes, POLICE.notesGras, POLICE.tiktok, POLICE.anton, POLICE.cond, POLICE.condDemi, POLICE.archivo, POLICE.nunito9, POLICE.barlow, POLICE.barlowGras, POLICE.barlowDemi, POLICE.barlowI, POLICE.barlowGrasI, POLICE.outfit, POLICE.notesI, POLICE.mont, POLICE.montDemi, POLICE.montGras, POLICE.montNoir, POLICE.montMoyen, POLICE.oswald, POLICE.oswaldGras, POLICE.oswaldFin, POLICE.playfair, POLICE.playfairI, POLICE.serifEtroit, POLICE.serifTexte, POLICE.sacramento, POLICE.italiqueFin, POLICE.playfairL, POLICE.cookie] as string[];
    const capK = mesuree.includes(st.police) ? capitale(ctx, st.police) : z.type === "titre" ? 0.74 : z.type === "script" ? 0.8 : 0.71;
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
    const couleur = z.couleur ?? (z.type === "texte" ? "gris" : z.type === "script" ? "violet" : z.type === "pastille" ? "blanc" : "sombre");
    const teinte = (c: string) => (c.startsWith("#") ? c : C[c as keyof typeof C]);
    // Les bords de la dernière ligne : son trait souligne seulement celle-là, comme chez elle (« + MINIMUS »).
    let gauche = 0, droite = 0;
    let acc = false;
    for (const [i, ln] of r.lignes.entries()) {
      const w = largeur(ctx, ln, acc);
      const lx = z.align === "gauche" ? x : z.align === "droite" ? x + l - w : x + (l - w) / 2;
      const ly = base0 + i * pasL;
      gauche = lx;
      droite = lx + w;
      if (i === 0 && z.eclats) eclats(ctx, lx, lx + w, ly - r.taille * capK, ly, z.eclats);
      if (i === 0 && z.pilule) {
        const p = z.pilule;
        const pw = Math.max(p.min, w + 2 * p.marge);
        ctx.save();
        ctx.fillStyle = p.fond;
        ctx.beginPath();
        ctx.roundRect(x + l / 2 - pw / 2, y + h / 2 - p.hauteur / 2, pw, p.hauteur, p.rayon);
        ctx.fill();
        ctx.restore();
      }
      const fixe = () => {
        if (couleur === "violet") {
          // Son violet en léger dégradé, du plus clair en haut au plus soutenu en bas.
          const g = ctx.createLinearGradient(0, ly - r.taille * capK, 0, ly);
          g.addColorStop(0, C.violetHaut);
          g.addColorStop(1, C.violetBas);
          ctx.fillStyle = g;
          ctx.strokeStyle = g;
        } else {
          ctx.fillStyle = teinte(couleur);
          ctx.strokeStyle = teinte(couleur);
        }
      };
      const { segs, acc: apres } = segments(ln, acc);
      acc = apres;
      // Son trait de pinceau d'abord, sous les lettres de ses mots accentués.
      if (z.pinceau && z.accent) {
        let sx = lx;
        const f0 = ctx.font;
        for (const sg of segs) {
          ctx.font = policeDe(ctx, sg.acc);
          const sw = ctx.measureText(sg.t).width;
          ctx.font = f0;
          if (sg.acc) pinceau(ctx, sx + (sg.t.startsWith(" ") ? ctx.measureText(" ").width : 0), sx + sw, ly, r.taille, z.accent);
          sx += sw;
        }
      }
      let sx = lx;
      const f0 = ctx.font;
      for (const sg of segs) {
        ctx.font = policeDe(ctx, sg.acc);
        if (sg.acc && z.accent) {
          ctx.fillStyle = z.accent;
          ctx.strokeStyle = z.accent;
        } else fixe();
        if (z.ombre) {
          // Son texte blanc TikTok : un contour sombre net autour des lettres, puis une ombre douce.
          ctx.save();
          ctx.shadowColor = "rgba(0,0,0,0.35)";
          ctx.shadowBlur = r.taille * 0.15;
          ctx.strokeStyle = "rgba(20,10,25,0.85)";
          ctx.lineWidth = r.taille * 0.09;
          ctx.lineJoin = "round";
          ctx.strokeText(sg.t, sx, ly);
          ctx.restore();
        }
        if (etirementCourant !== 1) {
          ctx.save();
          ctx.translate(sx, ly);
          ctx.scale(etirementCourant, 1);
          ctx.fillText(sg.t, 0, 0);
          ctx.restore();
        } else ctx.fillText(sg.t, sx, ly);
        ctx.shadowColor = "transparent";
        // Ses titres sont un peu plus gras que League Gothic : un trait de la même couleur autour de chaque lettre.
        const tr = z.trait ?? (z.type === "titre" && st.police === POLICE.titre ? 0.022 : 0);
        if (tr) {
          ctx.lineWidth = r.taille * tr;
          ctx.lineJoin = "round";
          if (etirementCourant !== 1) {
            // le trait suit la même compression que les lettres (fg-020)
            ctx.save();
            ctx.translate(sx, ly);
            ctx.scale(etirementCourant, 1);
            ctx.strokeText(sg.t, 0, 0);
            ctx.restore();
          } else ctx.strokeText(sg.t, sx, ly);
        }
        sx += ctx.measureText(sg.t).width * etirementCourant;
        ctx.font = f0;
      }
    }
    policeAccent = null;
    espacementCourant = 0;
    etirementCourant = 1;
    ctx.restore();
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
