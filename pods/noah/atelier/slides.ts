// Le rendu des remakes de @noah.growth (Sophia).
//
// Comme le podz 40 (« l'idée est de scrape », Adrien, 30/11), sans IA : on part
// de SES slides (1080 × 1350, images/source/<post>/<n>.jpg, relevées par
// `npm run veille` puis `npm run source`). Son fond est blanc pur : ses images
// (son moine dessiné, ses photos, ses tableaux) restent telles quelles, au
// pixel près ; seuls ses TEXTES sont effacés (rendus au blanc) et réécrits
// dans la langue du compte, en TikTok Sans comme chez lui :
// - `titre` : le titre centré (« understand / human nature »), 86 px, serré ;
// - `texte` : un paragraphe (35,5 px), à gauche par défaut, `_mot_` souligné ;
// - `petit` : une petite ligne centrée (« (realist edition) », « (save this) ») ;
// - `image` : une de ses images remplacée (une célébrité, une scène de film,
//   une marque) par une autre (`src` : une de ses images reprise, ou une photo
//   de la banque de l'OS), recadrée dans la même case ;
// - `sophia` : sa case d'appli (Wondering : ses captures, sa carte App Store),
//   effacée, devient le LOGO de Sophia avec son nom dessous (jamais une
//   capture de l'appli : demande d'Adrien du 20/11) ;
// - `efface` : une zone rendue au blanc (un reste de texte, un badge) ;
// - `flou` : une zone pixellisée (une marque lisible).
// Les coordonnées sont celles de sa slide (1080 × 1350), la sortie aussi. Un
// texte qui ne tient pas dans sa zone (même réduit) arrête le rendu.

import { createCanvas, loadImage, type Image } from "@napi-rs/canvas";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { POLICE } from "./polices.ts";

export const RACINE = join(import.meta.dirname, "..");
export const L = 1080;
export const H = 1350;
const NOIR = "#1A1A1A";
const BLANC = "#FFFFFF";
export const ICONE_SOPHIA = "assets/sophia/icone.jpg";

/** Ses réglages, mesurés sur ses slides (01/12). */
const STYLE = {
  titre: { taille: 86, espace: -0.03, pas: 1.12, min: 0.7, lignes: 4 },
  texte: { taille: 35.5, espace: 0, pas: 1.16, min: 0.78, lignes: 20 },
  petit: { taille: 38, espace: 0, pas: 1.15, min: 0.75, lignes: 2 },
} as const;

export type Zone = {
  id: string;
  type: "titre" | "texte" | "petit" | "image" | "sophia" | "efface" | "flou" | "calque";
  /** x, y, largeur, hauteur, dans sa slide (1080 × 1350). */
  box: [number, number, number, number];
  /** Taille de départ ; sinon celle du type. */
  taille?: number;
  align?: "centre" | "gauche";
  /** `titre` et `petit` : centré verticalement (défaut) ; `texte` : en haut (défaut). */
  vertical?: "haut" | "centre" | "bas";
  /** Largeur de coupure du texte, quand elle est plus étroite que la zone effacée (son soulignement déborde de ses lignes). */
  largeur?: number;
  /** `image` : l'image qui remplace la sienne (images/compte/… ou images/banque/…, provenance dans `images` du post). */
  src?: string;
  /** Texte posé sur SA photo (sa couverture en collage, 15/12) : lettres blanches cernées de noir, sans case blanche dessous. */
  contour?: boolean;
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
  /** D'où vient chaque image : ses slides (son post, sa slide), ses images reprises, la banque de l'OS (id). */
  images?: Record<string, Source>;
  slides: Slide[];
  type_bleo?: "full_test" | "declinaison";
  parent_contenu_id?: string;
  remake_de?: string;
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
export function textesSlide(s: Slide, langue: string): string {
  const t = textes(s, langue);
  if (!t) return "";
  return s.zones
    .filter((z) => AVEC_TEXTE.has(z.type))
    .map((z) => t[z.id] ?? "")
    .join(" — ")
    .replace(/_/g, "")
    .replace(/\n/g, " ");
}
/** Toutes les images d'un post : ses slides et les images posées dans les zones `image`. */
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
function police(ctx: Ctx, nom: string, taille: number, espace: number) {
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

// --- Le texte : `_souligné_`, coupure en lignes, taille qui tient ------------

type Morceau = { t: string; souligne: boolean };
function morceaux(s: string): Morceau[] {
  const out: Morceau[] = [];
  let sou = false;
  let cur = "";
  for (const ch of s) {
    if (ch === "_") {
      if (cur) out.push({ t: cur, souligne: sou });
      cur = "";
      sou = !sou;
      continue;
    }
    cur += ch;
  }
  if (cur) out.push({ t: cur, souligne: sou });
  return out;
}
const nu = (s: string) => s.replace(/_/g, "");
function coupe(ctx: Ctx, texte: string, max: number): string[] {
  const out: string[] = [];
  for (const para of texte.split("\n")) {
    if (!para.trim()) {
      out.push("");
      continue;
    }
    let cur = "";
    // Seulement les espaces ordinaires : l'espace insécable garde la ponctuation avec son mot.
    for (const mot of para.split(" ").filter(Boolean)) {
      const essai = cur ? `${cur} ${mot}` : mot;
      if (ctx.measureText(nu(essai)).width > max && cur) {
        out.push(cur);
        cur = mot;
      } else cur = essai;
    }
    out.push(cur);
  }
  // Un soulignement ouvert sur une ligne continue sur la suivante.
  let ouvert = false;
  return out.map((l) => {
    const r = (ouvert ? "_" : "") + l;
    for (const ch of l) if (ch === "_") ouvert = !ouvert;
    return ouvert ? `${r}_` : r;
  });
}
function ecrireLigne(ctx: Ctx, l: string, x0: number, largeur: number, y: number, align: "centre" | "gauche", taille: number, contour = false) {
  const m = morceaux(l);
  const total = ctx.measureText(nu(l)).width;
  let x = align === "centre" ? x0 + (largeur - total) / 2 : x0;
  for (const p of m) {
    const w = ctx.measureText(p.t).width;
    if (contour) {
      ctx.lineJoin = "round";
      ctx.lineWidth = Math.max(3.5, taille * 0.09);
      ctx.strokeStyle = NOIR;
      ctx.strokeText(p.t, x, y);
      ctx.fillStyle = BLANC;
    } else ctx.fillStyle = NOIR;
    ctx.fillText(p.t, x, y);
    if (p.souligne) {
      // Son soulignement : un trait fin sous le mot, sans les espaces autour.
      const debut = p.t.length - p.t.trimStart().length;
      const avant = ctx.measureText(p.t.slice(0, debut)).width;
      const mot = ctx.measureText(p.t.trim()).width;
      ctx.fillRect(x + avant, y + taille * 0.12, mot, Math.max(2, taille * 0.06));
    }
    x += w;
  }
}
type Style = { taille: number; espace: number; pas: number; min: number; lignes: number };
/** La plus grande taille (de `depart` jusqu'à `min`) où le texte tient dans la boîte. */
function ajuste(ctx: Ctx, st: Style, texte: string, depart: number, l: number, h: number, ou: string): { taille: number; lignes: string[] } {
  for (let t = depart; t >= depart * st.min; t -= Math.max(0.5, depart * 0.015)) {
    police(ctx, POLICE.texte, t, st.espace);
    const ls = coupe(ctx, texte, l);
    const trop = ls.some((x) => ctx.measureText(nu(x)).width > l);
    if (!trop && ls.length <= st.lignes && (ls.length - 1) * t * st.pas + t * 0.95 <= h) return { taille: t, lignes: ls };
  }
  throw new Error(`${ou} : « ${texte.slice(0, 80)} » ne tient pas dans sa zone (${l} × ${h}), même réduit à ${Math.round(st.min * 100)} %`);
}

// --- Les cases : image remplacée, logo de Sophia, flou ---------------------

/** Pose `src` dans la case, recadrée au centre (comme une photo posée chez lui). */
async function remplacer(ctx: Ctx, [x, y, l, h]: Zone["box"], src: string) {
  const im = await image(src);
  const k = Math.max(l / im.width, h / im.height);
  const sw = l / k;
  const sh = h / k;
  ctx.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, x, y, l, h);
}
/** Le logo de Sophia (icône arrondie, ombre douce) et son nom dessous, centrés dans la case. */
async function caseSophia(ctx: Ctx, [x, y, l, h]: Zone["box"]) {
  const nomT = Math.min(64, h * 0.16);
  const lg = Math.min(l * 0.6, h - nomT * 2.2, 280);
  const lx = x + (l - lg) / 2;
  const ly = y + (h - lg - nomT * 1.9) / 2;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.20)";
  ctx.shadowBlur = 30;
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
  police(ctx, POLICE.gras, nomT, -0.01);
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

export async function rendreSlide(post: Post, s: Slide, langue: string): Promise<Buffer> {
  const n = post.slides.indexOf(s) + 1;
  const ou = `${post.id} ${langue} #${n}`;
  const src = await image(s.image);
  if (src.width !== L || src.height !== H) throw new Error(`${ou} : ${s.image} fait ${src.width} × ${src.height}, ses slides font ${L} × ${H} (npm run source les y ramène)`);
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
    if (z.type === "calque") {
      // Un découpage de SA slide (son dessin détouré, en PNG transparent), reposé tel quel par-dessus les photos qui remplacent les siennes.
      if (!z.src) throw new Error(`${ou} : la zone calque ${z.id} sans \`src\``);
      ctx.drawImage(await image(z.src), x, y, l, h);
      continue;
    }
    if (!z.contour) {
      ctx.fillStyle = BLANC;
      ctx.fillRect(x, y, l, h);
    }
    if (z.type === "efface") continue;
    if (z.type === "image") {
      if (!z.src) throw new Error(`${ou} : la zone image ${z.id} sans \`src\``);
      await remplacer(ctx, z.box, z.src);
      continue;
    }
    if (z.type === "sophia") {
      await caseSophia(ctx, z.box);
      continue;
    }
    const texte = t[z.id];
    if (typeof texte !== "string" || !texte.trim()) throw new Error(`${ou} : texte manquant pour la zone ${z.id}`);
    const st = STYLE[z.type];
    const align = z.align ?? (z.type === "texte" ? "gauche" : "centre");
    const vertical = z.vertical ?? (z.type === "texte" ? "haut" : "centre");
    const lt = Math.min(l, z.largeur ?? l);
    const r = ajuste(ctx, st, texte, z.taille ?? st.taille, lt, h, `${ou} ${z.id}`);
    police(ctx, POLICE.texte, r.taille, st.espace);
    const pasL = r.taille * st.pas;
    const bloc = (r.lignes.length - 1) * pasL + r.taille * 0.95;
    const haut = vertical === "haut" ? y : vertical === "bas" ? y + h - bloc : y + (h - bloc) / 2;
    const base0 = haut + r.taille * 0.74;
    r.lignes.forEach((ln, i) => ecrireLigne(ctx, ln, align === "centre" ? x + (l - lt) / 2 : x, lt, base0 + i * pasL, align, r.taille, z.contour));
    ctx.letterSpacing = "0px";
  }
  return retirerMetadonnees(c.toBuffer("image/jpeg", 92));
}
