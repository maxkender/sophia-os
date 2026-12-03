// Le rendu des remakes de @bittersheeps (Sophia).
//
// Sans IA, comme les podz 40 à 52 (« l'idée est de scrape », Adrien, 30/11) :
// on part de SES slides (carrées, 1080 × 1080, images/siennes/<post>/<n>.jpg,
// relevées par `npm run veille` puis `npm run reprendre`). Son fond est blanc
// (un gris très clair en dégradé sur ses couvertures photo) : ses images
// restent telles quelles, au pixel près ; seuls ses TEXTES sont effacés et
// réécrits dans la langue du compte, en Archivo Narrow (OFL), la grotesque
// étroite la plus proche de la sienne, en minuscules comme elle :
// - `titre` : son titre en haut à gauche (« creating a *blog* related… ») ;
// - `texte` : un paragraphe, une liste à puces (« • … »), un exemple ;
// - `petit` : sa petite note (« (can be more unserious) »), souvent en italique ;
// Dans un texte : `*mot*` prend la couleur d'accent de la zone (`accent` : son
// vert, son rouge, son orange), `~mot~` passe en italique, une ligne qui
// commence par « • » est une puce (retrait suspendu).
// - `image` : une de ses images remplacée (un personnage sous licence, une
//   figurine de marque) par un VRAI objet du domaine public (Met, CC0,
//   `npm run objet`), détouré sans IA, posé dans la case (`pose` : en bas ou
//   au centre) ;
// - `sophia` : le LOGO de Sophia avec son nom dessous (jamais une capture de
//   l'appli : demande d'Adrien du 20/11), dans la case ;
// - `efface` : une zone rendue à son fond (un reste de texte, son personnage
//   retiré) ;
// - `flou` : une zone pixellisée (une marque lisible).
// L'effacement reprend son fond : chaque ligne de la zone est remplie du
// dégradé entre les pixels juste à gauche et juste à droite de la zone (le
// gris en dégradé de ses couvertures). Sur un fond uni, `fond` (« #FFFFFF »,
// son blanc cassé « #FAF9F7 ») remplit la zone d'une couleur : un dessin qui
// dépasse la zone n'y laisse alors aucune traînée. Les effacements passent
// d'abord, dans l'ordre des zones, puis les objets et les textes.
// Les coordonnées sont celles de sa slide (1080 × 1080), la sortie aussi. Un
// texte qui ne tient pas dans sa zone (même réduit) arrête le rendu.

import { createCanvas, loadImage, type Image } from "@napi-rs/canvas";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { POLICE } from "./polices.ts";

export const RACINE = join(import.meta.dirname, "..");
export const L = 1080;
export const H = 1080;
const NOIR = "#111111";
const BLANC = "#FFFFFF";
export const ICONE_SOPHIA = "assets/sophia/icone.jpg";

/** Ses réglages, mesurés sur ses slides (02/12). */
const STYLE = {
  titre: { taille: 66, espace: 0, pas: 1.42, min: 0.68, lignes: 5 },
  texte: { taille: 40, espace: 0, pas: 1.45, min: 0.7, lignes: 12 },
  petit: { taille: 30, espace: 0, pas: 1.5, min: 0.7, lignes: 6 },
} as const;

export type Zone = {
  id: string;
  type: "titre" | "texte" | "petit" | "image" | "sophia" | "efface" | "flou";
  /** x, y, largeur, hauteur, dans sa slide (1080 × 1080). */
  box: [number, number, number, number];
  /** Taille de départ ; sinon celle du type. */
  taille?: number;
  /** Interligne (multiple de la taille) ; sinon celui du type. */
  pas?: number;
  align?: "centre" | "gauche";
  /** `titre` et `texte` : en haut (défaut) ; `petit` : en haut aussi, sauf demande. */
  vertical?: "haut" | "centre" | "bas";
  /** Largeur de coupure du texte, quand elle est plus étroite que la zone effacée. */
  largeur?: number;
  /** Couleur du texte (son noir, son bleu nuit sur ses couvertures). */
  couleur?: string;
  /** Couleur des `*mots*` (son vert, son rouge, son orange). */
  accent?: string;
  /** Tout le texte en italique. */
  italique?: boolean;
  /** Toute zone : la rendre à une couleur unie (« #FFFFFF », son blanc cassé…) au lieu de
   *  reprendre son fond ligne à ligne : pour un dessin qu'on retire d'un fond uni. */
  fond?: string;
  /** `image` : l'objet qui remplace la sienne (images/objets/… PNG détouré), provenance dans `images` du post. */
  src?: string;
  /** `image` : où poser l'objet dans la case (défaut : en bas, centré). */
  pose?: "bas" | "centre";
};
export type Slide = { image: string; zones: Zone[]; [langue: string]: unknown };
export type Source = { source: string; url?: string; slide?: number; met?: number; titre?: string; banque?: string };
export type Post = {
  id: string;
  format: "remake";
  source: { url: string; vues: number; publie_le?: string; accroche: string };
  titre: Record<string, string>;
  legendes: Record<string, string>;
  musique: { titre: string; url: string };
  notes?: string;
  /** D'où vient chaque image : ses slides (son post, sa slide), les objets du Met (id, titre). */
  images?: Record<string, Source>;
  slides: Slide[];
  type_bleo?: "full_test" | "declinaison";
  parent_contenu_id?: string;
};

export function lirePost(id: string): Post {
  return JSON.parse(readFileSync(join(RACINE, "posts", `${id}.json`), "utf8")) as Post;
}
const AVEC_TEXTE = new Set(["titre", "texte", "petit"]);
type Textes = Record<string, string>;
export const textes = (s: Slide, langue: string) => s[langue] as Textes | undefined;
/** Une langue est complète quand le titre, la légende et chaque zone de texte ont le leur. */
export function languesCompletes(post: Post): string[] {
  return Object.keys(post.titre).filter(
    (l) =>
      post.legendes[l] &&
      post.slides.every((s) => {
        const t = textes(s, l);
        if (!t) return !s.zones.some((z) => AVEC_TEXTE.has(z.type));
        return s.zones.every((z) => !AVEC_TEXTE.has(z.type) || (typeof t[z.id] === "string" && t[z.id].trim() !== ""));
      }),
  );
}
/** La slide de l'appli, que l'OS marque `position_sophia`. */
export const estSlideApp = (s: Slide) => s.zones.some((z) => z.type === "sophia");
/** Le texte d'une slide, sans balises (`*`, `~`). */
export function textesSlide(s: Slide, langue: string): string {
  const t = textes(s, langue);
  if (!t) return "";
  return s.zones
    .filter((z) => AVEC_TEXTE.has(z.type))
    .map((z) => t[z.id] ?? "")
    .join(" — ")
    .replace(/[*~]/g, "")
    .replace(/\n/g, " ");
}
/** Toutes les images d'un post : ses slides et les objets posés dans les zones `image`. */
export const imagesPost = (post: Post) => post.slides.flatMap((s) => [s.image, ...s.zones.flatMap((z) => (z.type === "image" && z.src ? [z.src] : []))]);

// ---------------------------------------------------------------------------

type Ctx = ReturnType<ReturnType<typeof createCanvas>["getContext"]>;

const cache = new Map<string, Image>();
async function image(chemin: string): Promise<Image> {
  const f = join(RACINE, chemin);
  if (!existsSync(f)) throw new Error(`image introuvable : ${chemin}`);
  if (!cache.has(f)) cache.set(f, await loadImage(f));
  return cache.get(f)!;
}
function police(ctx: Ctx, italique: boolean, taille: number, espace = 0) {
  ctx.font = `${taille}px "${italique ? POLICE.italique : POLICE.texte}"`;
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

// --- L'effacement : son fond, ligne par ligne -------------------------------

/** Rend la zone à son fond : chaque ligne, le dégradé entre le pixel juste à gauche et juste à droite. */
function effacer(ctx: Ctx, [x, y, l, h]: Zone["box"], fond?: string) {
  if (fond) {
    ctx.fillStyle = fond;
    ctx.fillRect(x, y, l, h);
    return;
  }
  const g = Math.max(0, x - 3);
  const d = Math.min(L - 1, x + l + 2);
  const bande = ctx.getImageData(0, y, L, h);
  const out = ctx.createImageData(l, h);
  const px = (row: number, col: number) => {
    // La médiane de 3 pixels de bord, pour ne pas reprendre un point isolé.
    const vals = [col - 1, col, col + 1].map((c) => {
      const cc = Math.min(L - 1, Math.max(0, c));
      const i = (row * L + cc) * 4;
      return [bande.data[i], bande.data[i + 1], bande.data[i + 2]];
    });
    return [0, 1, 2].map((k) => vals.map((v) => v[k]).sort((a, b) => a - b)[1]);
  };
  for (let r = 0; r < h; r++) {
    const a = px(r, g);
    const b = px(r, d);
    for (let c = 0; c < l; c++) {
      const t = l > 1 ? c / (l - 1) : 0;
      const i = (r * l + c) * 4;
      out.data[i] = a[0] + (b[0] - a[0]) * t;
      out.data[i + 1] = a[1] + (b[1] - a[1]) * t;
      out.data[i + 2] = a[2] + (b[2] - a[2]) * t;
      out.data[i + 3] = 255;
    }
  }
  ctx.putImageData(out, x, y);
}

// --- Le texte : `*accent*`, `~italique~`, puces, coupure en lignes ----------

type Morceau = { t: string; accent: boolean; italique: boolean };
function morceaux(s: string, italiqueZone: boolean): Morceau[] {
  const out: Morceau[] = [];
  let acc = false;
  let ita = false;
  let cur = "";
  const pousse = () => {
    if (cur) out.push({ t: cur, accent: acc, italique: italiqueZone !== ita });
    cur = "";
  };
  for (const ch of s) {
    if (ch === "*") {
      pousse();
      acc = !acc;
      continue;
    }
    if (ch === "~") {
      pousse();
      ita = !ita;
      continue;
    }
    cur += ch;
  }
  pousse();
  return out;
}
/** Largeur d'une ligne balisée (l'italique a sa propre chasse). */
function largeurLigne(ctx: Ctx, l: string, taille: number, italiqueZone: boolean): number {
  let w = 0;
  for (const m of morceaux(l, italiqueZone)) {
    police(ctx, m.italique, taille);
    w += ctx.measureText(m.t).width;
  }
  return w;
}
const PUCE = "• ";
type Ligne = { texte: string; retrait: boolean };
/** Coupe le texte en lignes ; une puce garde son retrait sur ses lignes suivantes ; les balises ouvertes continuent. */
function coupe(ctx: Ctx, texte: string, max: number, taille: number, italiqueZone: boolean): Ligne[] {
  police(ctx, false, taille);
  const retraitPx = ctx.measureText(PUCE).width;
  const out: Ligne[] = [];
  for (const para of texte.split("\n")) {
    if (!para.trim()) {
      out.push({ texte: "", retrait: false });
      continue;
    }
    const puce = para.startsWith(PUCE);
    let cur = "";
    let premiere = true;
    for (const mot of para.split(" ").filter(Boolean)) {
      const essai = cur ? `${cur} ${mot}` : mot;
      const dispo = max - (puce && !premiere ? retraitPx : 0);
      if (largeurLigne(ctx, essai, taille, italiqueZone) > dispo && cur) {
        out.push({ texte: cur, retrait: puce && !premiere });
        premiere = false;
        cur = mot;
      } else cur = essai;
    }
    out.push({ texte: cur, retrait: puce && !premiere });
  }
  // Une balise ouverte sur une ligne continue sur la suivante.
  let acc = false;
  let ita = false;
  return out.map((l) => {
    const r = (acc ? "*" : "") + (ita ? "~" : "") + l.texte;
    for (const ch of l.texte) {
      if (ch === "*") acc = !acc;
      if (ch === "~") ita = !ita;
    }
    return { texte: r + (ita ? "~" : "") + (acc ? "*" : ""), retrait: l.retrait };
  });
}
function ecrireLigne(ctx: Ctx, l: Ligne, x0: number, largeur: number, y: number, align: "centre" | "gauche", taille: number, z: Zone, retraitPx: number) {
  const total = largeurLigne(ctx, l.texte, taille, Boolean(z.italique));
  let x = align === "centre" ? x0 + (largeur - total) / 2 : x0 + (l.retrait ? retraitPx : 0);
  for (const m of morceaux(l.texte, Boolean(z.italique))) {
    police(ctx, m.italique, taille);
    ctx.fillStyle = m.accent ? (z.accent ?? NOIR) : (z.couleur ?? NOIR);
    ctx.fillText(m.t, x, y);
    x += ctx.measureText(m.t).width;
  }
}
type Style = { taille: number; espace: number; pas: number; min: number; lignes: number };
/** La plus grande taille (de `depart` jusqu'à `min`) où le texte tient dans la boîte. */
function ajuste(ctx: Ctx, st: Style, pas: number, texte: string, depart: number, l: number, h: number, ita: boolean, ou: string): { taille: number; lignes: Ligne[] } {
  for (let t = depart; t >= depart * st.min; t -= Math.max(0.5, depart * 0.015)) {
    const ls = coupe(ctx, texte, l, t, ita);
    police(ctx, false, t);
    const retraitPx = ctx.measureText(PUCE).width;
    const trop = ls.some((x) => largeurLigne(ctx, x.texte, t, ita) + (x.retrait ? retraitPx : 0) > l);
    if (!trop && ls.length <= st.lignes && (ls.length - 1) * t * pas + t * 0.95 <= h) return { taille: t, lignes: ls };
  }
  throw new Error(`${ou} : « ${texte.slice(0, 80)} » ne tient pas dans sa zone (${l} × ${h}), même réduit à ${Math.round(st.min * 100)} %`);
}

// --- Les cases : objet du Met, logo de Sophia, flou -------------------------

/** Pose l'objet détouré dans la case, entier (sans recadrage), en bas ou au centre. */
async function poser(ctx: Ctx, [x, y, l, h]: Zone["box"], src: string, pose: "bas" | "centre") {
  const im = await image(src);
  const k = Math.min(l / im.width, h / im.height);
  const w = im.width * k;
  const hh = im.height * k;
  const px = x + (l - w) / 2;
  const py = pose === "bas" ? y + h - hh : y + (h - hh) / 2;
  ctx.drawImage(im, px, py, w, hh);
}
/** Le logo de Sophia (icône arrondie, ombre douce) et son nom dessous, centrés dans la case. */
async function caseSophia(ctx: Ctx, [x, y, l, h]: Zone["box"]) {
  const nomT = Math.min(52, h * 0.14);
  const lg = Math.min(l * 0.62, h - nomT * 2.2, 300);
  const lx = x + (l - lg) / 2;
  const ly = y + (h - lg - nomT * 1.9) / 2;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.18)";
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 10;
  rectArrondi(ctx, lx, ly, lg, lg, lg * 0.225);
  ctx.fillStyle = BLANC;
  ctx.fill();
  ctx.restore();
  ctx.save();
  rectArrondi(ctx, lx, ly, lg, lg, lg * 0.225);
  ctx.clip();
  ctx.drawImage(await image(ICONE_SOPHIA), lx, ly, lg, lg);
  ctx.restore();
  rectArrondi(ctx, lx, ly, lg, lg, lg * 0.225);
  ctx.strokeStyle = "#E4E4E4";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.font = `${nomT}px "${POLICE.moyen}"`;
  ctx.letterSpacing = "0px";
  ctx.fillStyle = NOIR;
  const nw = ctx.measureText("Sophia").width;
  ctx.fillText("Sophia", x + l / 2 - nw / 2, ly + lg + nomT * 1.45);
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

/** Rend une slide ; `sansTexte` : seulement l'effacement (pour vérifier qu'aucune trace de son texte ne reste). */
export async function rendreSlide(post: Post, s: Slide, langue: string, sansTexte = false): Promise<Buffer> {
  const n = post.slides.indexOf(s) + 1;
  const ou = `${post.id} ${langue} #${n}`;
  const src = await image(s.image);
  if (src.width !== L || src.height !== H) throw new Error(`${ou} : ${s.image} fait ${src.width} × ${src.height}, ses slides font ${L} × ${H} (npm run reprendre les y ramène)`);
  const c = createCanvas(L, H);
  const ctx = c.getContext("2d");
  ctx.drawImage(src, 0, 0);
  const t = textes(s, langue) ?? {};
  // D'abord tous les effacements (une zone de texte peut border une autre), puis les poses et les textes.
  for (const z of s.zones) {
    const [x, y, l, h] = z.box;
    if (x < 0 || y < 0 || x + l > L || y + h > H) throw new Error(`${ou} : la zone ${z.id} sort de la slide`);
    if (z.type === "flou") flouter(ctx, z.box);
    else effacer(ctx, z.box, z.fond);
  }
  if (sansTexte) return retirerMetadonnees(c.toBuffer("image/jpeg", 92));
  for (const z of s.zones) {
    const [x, y, l, h] = z.box;
    if (z.type === "flou" || z.type === "efface") continue;
    if (z.type === "image") {
      if (!z.src) throw new Error(`${ou} : la zone image ${z.id} sans \`src\``);
      await poser(ctx, z.box, z.src, z.pose ?? "bas");
      continue;
    }
    if (z.type === "sophia") {
      await caseSophia(ctx, z.box);
      continue;
    }
    const texte = t[z.id];
    if (typeof texte !== "string" || !texte.trim()) throw new Error(`${ou} : texte manquant pour la zone ${z.id}`);
    const st = STYLE[z.type];
    const pas = z.pas ?? st.pas;
    const align = z.align ?? "gauche";
    const vertical = z.vertical ?? "haut";
    const lt = Math.min(l, z.largeur ?? l);
    const ita = Boolean(z.italique);
    const r = ajuste(ctx, st, pas, texte, z.taille ?? st.taille, lt, h, ita, `${ou} ${z.id}`);
    police(ctx, false, r.taille);
    const retraitPx = ctx.measureText(PUCE).width;
    const pasL = r.taille * pas;
    const bloc = (r.lignes.length - 1) * pasL + r.taille * 0.95;
    const haut = vertical === "haut" ? y : vertical === "bas" ? y + h - bloc : y + (h - bloc) / 2;
    const base0 = haut + r.taille * 0.76;
    r.lignes.forEach((ln, i) => ecrireLigne(ctx, ln, align === "centre" ? x + (l - lt) / 2 : x, lt, base0 + i * pasL, align, r.taille, z, retraitPx));
    ctx.letterSpacing = "0px";
  }
  return retirerMetadonnees(c.toBuffer("image/jpeg", 92));
}
