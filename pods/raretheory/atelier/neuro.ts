// Le format de @bdnf.milly (compte modèle ajouté le 10/12) : des fiches de neurosciences
// en 9:16 (1080 × 1920), fond rouge uni (#FE0000) ou gris (#808080), texte noir en
// Cormorant Garamond, deux filets blancs.
// - la couverture : quatre lignes centrées (« How to become / obsessed / [figure] / with /
//   Productivity »), le dernier mot très grand ;
// - une page : un titre en gras, un filet blanc, un paragraphe justifié sur toute la largeur,
//   puis un second bloc en colonne étroite à gauche et deux figures à droite ;
// - la slide Sophia : une page dont la figure est le LOGO de Sophia (jamais une capture).
// Mesuré sur ses slides du 07/11 (1080 × 1920) ; ses figures (cerveau, IRM) sont reprises de ses slides
// (images/source/).

import { createCanvas, loadImage, GlobalFonts, type Image } from "@napi-rs/canvas";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import type { Post, Slide } from "./slides.ts";

const RACINE = join(import.meta.dirname, "..");

const DOSSIER = join(RACINE, "polices");
GlobalFonts.registerFromPath(join(DOSSIER, "CormorantGaramond-Regular.ttf"), "NE Texte");
GlobalFonts.registerFromPath(join(DOSSIER, "CormorantGaramond-SemiBold.ttf"), "NE Gras");
// Cormorant n'a pas de grec : le grec (el) prend Liberation Serif (licence SIL OFL / GPL exception, métriques de Times).
GlobalFonts.registerFromPath(join(DOSSIER, "LiberationSerif-Regular.ttf"), "NE Texte el");
GlobalFonts.registerFromPath(join(DOSSIER, "LiberationSerif-Bold.ttf"), "NE Gras el");
let SUFFIXE = "";

export const NL = 1080;
export const NH = 1920;
type Ctx = ReturnType<ReturnType<typeof createCanvas>["getContext"]>;
let NOIR = "#000000";
const BLANC = "#FFFFFF";

export type CouvertureNeuro = { lignes: string[] };
export type PageNeuro = { titre: string; intro: string; suite: string };

const cache = new Map<string, Image>();
async function image(chemin: string): Promise<Image> {
  const f = join(RACINE, chemin);
  if (!existsSync(f)) throw new Error(`image introuvable : ${chemin}`);
  if (!cache.has(f)) cache.set(f, await loadImage(f));
  return cache.get(f)!;
}
const police = (px: number, gras: boolean) => `${px}px "${gras ? "NE Gras" : "NE Texte"}${SUFFIXE}"`;
function larg(ctx: Ctx, t: string, px: number, gras: boolean) {
  ctx.font = police(px, gras);
  return ctx.measureText(t).width;
}
function filet(ctx: Ctx, y: number) {
  ctx.fillStyle = BLANC;
  ctx.fillRect(90, y, 900, 7);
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

/** Coupe un texte en lignes de `boite` px au plus. */
function couper(ctx: Ctx, texte: string, px: number, boite: number, gras: boolean): string[][] {
  const mots = texte.split(/\s+/).filter(Boolean);
  const lignes: string[][] = [];
  let cur: string[] = [];
  for (const m of mots) {
    if (cur.length && larg(ctx, [...cur, m].join(" "), px, gras) > boite) {
      lignes.push(cur);
      cur = [m];
    } else cur.push(m);
  }
  if (cur.length) lignes.push(cur);
  return lignes;
}
/** Paragraphe justifié (la dernière ligne à gauche) ; rend la ligne de base suivante. */
function paragraphe(ctx: Ctx, texte: string, x: number, y: number, px: number, boite: number, pas: number, gras = true): number {
  const lignes = couper(ctx, texte, px, boite, gras);
  ctx.font = police(px, gras);
  for (const [i, l] of lignes.entries()) {
    if (i < lignes.length - 1 && l.length > 1) {
      const total = l.reduce((s, m) => s + larg(ctx, m, px, gras), 0);
      const esp = (boite - total) / (l.length - 1);
      let cx = x;
      for (const m of l) {
        ctx.fillText(m, cx, y);
        cx += larg(ctx, m, px, gras) + esp;
      }
    } else ctx.fillText(l.join(" "), x, y);
    y += pas;
  }
  return y;
}

async function couverture(ctx: Ctx, s: Slide, c: CouvertureNeuro) {
  const [l1, l2, l3, l4] = c.lignes;
  if (c.lignes.length !== 4) throw new Error("couverture neuro : quatre lignes");
  ctx.fillStyle = NOIR;
  ctx.textAlign = "center";
  const cible = [128, 128, 82, 200];
  const base = [415, 650, 1300, 1580];
  for (const [i, t] of [l1, l2, l3, l4].entries()) {
    let px = cible[i];
    while (larg(ctx, t, px, false) > 880) px -= 2;
    if (px < cible[i] * 0.7) throw new Error(`couverture : « ${t} » trop longue (${px} px)`);
    ctx.font = police(px, false);
    ctx.fillText(t, NL / 2, base[i]);
  }
  ctx.textAlign = "left";
  filet(ctx, 210);
  filet(ctx, 1715);
  const f = s.photos?.[0];
  if (f) {
    const img = await image(f.image);
    const h = 90 * (img.height / img.width) > 130 ? 130 : 0;
    const w = Math.min(330, (130 * img.width) / img.height);
    const hh = (w * img.height) / img.width;
    ctx.drawImage(img, NL / 2 - w / 2, 960 - hh / 2, w, hh);
    void h;
  }
}

const PAGE = {
  titre: { x: 95, base: 292, px: 74 },
  filet: 425,
  intro: { x: 95, base: 537, px: 38, pas: 45, boite: 890 },
  suite: { x: 95, base: 905, px: 43, pas: 51, boite: 430, fin: 1790 },
  figures: [
    { x: 650, y: 940, lmax: 240, hmax: 260 },
    { x: 620, y: 1350, lmax: 340, hmax: 260 },
  ],
};

async function page(ctx: Ctx, s: Slide, c: PageNeuro, sophia: boolean) {
  ctx.fillStyle = NOIR;
  const P = PAGE;
  let px = P.titre.px;
  while (larg(ctx, c.titre, px, true) > 900) px -= 2;
  if (px < 56) throw new Error(`« ${c.titre} » : titre trop long`);
  ctx.font = police(px, true);
  ctx.fillText(c.titre, P.titre.x, P.titre.base);
  filet(ctx, P.filet);
  ctx.fillStyle = NOIR;
  const fin1 = paragraphe(ctx, c.intro, P.intro.x, P.intro.base, P.intro.px, P.intro.boite, P.intro.pas);
  if (fin1 > 880) throw new Error(`« ${c.titre} » : intro trop longue (y = ${Math.round(fin1)})`);
  const fin2 = paragraphe(ctx, c.suite, P.suite.x, Math.max(P.suite.base, fin1 + 55), P.suite.px, P.suite.boite, P.suite.pas);
  if (fin2 - P.suite.pas > P.suite.fin) throw new Error(`« ${c.titre} » : suite trop longue (y = ${Math.round(fin2)})`);
  if (sophia) {
    const g = 300;
    ctx.save();
    rectArrondi(ctx, 650, 1000, g, g, g * 0.2237);
    ctx.clip();
    ctx.drawImage(await image("assets/sophia/icone.jpg"), 650, 1000, g, g);
    ctx.restore();
    return;
  }
  for (const [i, ph] of (s.photos ?? []).entries()) {
    const slot = P.figures[i];
    if (!slot) throw new Error("page neuro : deux figures au plus");
    const img = await image(ph.image);
    const k = Math.min(slot.lmax / img.width, slot.hmax / img.height);
    ctx.drawImage(img, slot.x, slot.y, img.width * k, img.height * k);
  }
}

export async function rendreNeuro(post: Post & { fond?: string; encre?: string }, s: Slide, langue: string): Promise<Buffer> {
  SUFFIXE = langue === "el" ? " el" : "";
  NOIR = post.encre ?? "#000000";
  const canvas = createCanvas(NL, NH);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = post.fond ?? "#FE0000";
  ctx.fillRect(0, 0, NL, NH);
  ctx.textBaseline = "alphabetic";
  const c = s[langue] as Record<string, unknown> | undefined;
  if (!c) throw new Error(`${post.id} : slide ${s.type} sans texte en ${langue}`);
  if (s.type === "couverture") await couverture(ctx, s, c as unknown as CouvertureNeuro);
  else if (s.type === "point") await page(ctx, s, c as unknown as PageNeuro, false);
  else if (s.type === "sophia") await page(ctx, s, c as unknown as PageNeuro, true);
  else throw new Error(`format neuro : type de slide inconnu ${s.type}`);
  return retirerMetadonnees(canvas.toBuffer("image/jpeg", 92));
}
