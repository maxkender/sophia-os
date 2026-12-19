// Le rendu des slides du podz 25, au style exact de @polytay (mesuré sur ses
// slides de 1080 × 1440, relevé du 20/11) :
// - la couverture : un collage de deux ou trois photos qui se chevauchent, le
//   titre en minuscules par-dessus (TikTok Sans Medium 52 px, à gauche) ;
// - un élément : deux photos l'une sous l'autre à gauche (345 px puis 518 px
//   de large), à droite « 1. reading with a pen » (Medium 38 px) puis deux
//   paragraphes (Regular 33 px, lignes tous les 58 px), centrés sur x = 815 ;
// - la slide Sophia : un élément dont la photo du haut est le LOGO de Sophia
//   (son icône de l'App Store, coins arrondis), comme les logos de chaînes de
//   ses listes « youtube channels » ; jamais une capture de l'appli ;
// - la fin : « thank you for watching / save & follow ».

import { createCanvas, loadImage, type Image } from "@napi-rs/canvas";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { POLICE } from "./polices.ts";

export const RACINE = join(import.meta.dirname, "..");
export const L = 1080;
export const H = 1440;

const ENCRE = "#111111";
const ICONE_SOPHIA = "assets/sophia/icone.jpg";

export type TypeSlide = "couverture" | "element" | "sophia" | "liste" | "point" | "etude" | "piste" | "reset" | "menu" | "fin";
export type Cadrage = { x?: number; y?: number };
/** Une photo d'élément : `format` paysage (4:3, par défaut), carre, portrait (3:4). */
export type Photo = { image: string; format?: "paysage" | "carre" | "portrait"; cadrage?: Cadrage };
/** Une photo de couverture, posée où on veut (elle peut déborder de la slide). */
export type PhotoCouverture = { image: string; x: number; y: number; l: number; h: number; cadrage?: Cadrage };
export type Slide = {
  type: TypeSlide;
  /** Un élément : [haut, bas] ; la slide Sophia : [bas] (le haut est son logo) ; la couverture : 2 ou 3 photos placées. */
  photos?: (Photo | PhotoCouverture)[];
  /** La couverture : le centre du titre (296 par défaut, à gauche comme chez elle) et sa première ligne. */
  titre?: { cx?: number; base?: number };
  /** « liste » : la mise en page des listes de 50 de @growing.diaries (couverture à une photo,
   * slide Sophia centrée sur son logo). Absent : le style @polytay. */
  mise?: "liste" | "point" | "piste" | "reset" | "menu";
  /** Une liste : des cases rondes devant chaque point (ses listes « 50 things… instead of scrolling »). */
  cases?: boolean;
  [langue: string]: unknown;
};

export type TexteCouverture = { titre: string; sous?: string };
/** Une liste : son titre (« your mind »), sa plage (« 1–10 »), dix points « 1. read 12 books »,
 * chacun avec une petite ligne grise dessous (facultative). */
/** Un point de ses listes « 8 things » : « 01. Walk Every Morning », une petite ligne, trois puces, une chute. */
export type TextePoint = { titre: string; sous: string; puces: string[]; chute: string };
/** Une étude de ses « habits … (backed by actual studies) » (13/12) : « 1. they track their progress »,
 * une phrase d'intro, la photo à gauche, deux ou trois paragraphes à droite, la source en petit.
 * `_mots_` : souligné, comme chez elle. */
export type TexteEtude = { titre: string; intro: string; paragraphes: string[]; source: string };
/** Un point de ses « resets » (@growing.diaries, relevé du 18/12) : « the november 1st reset · 1/6 »,
 * « 1. start the gift list _now_ », la photo, une carte « this week » à trois cases (cochées ou non),
 * « why: … » en bas. */
export type TexteReset = { entete: string; titre: string; etiquette: string; cases: { t: string; fait?: boolean }[]; pourquoi: string; mot_pourquoi: string };
/** Un niveau de ses « menus » (@growing.diaries, relevé du 19/12) : « zero energy (5 minutes, from bed) »,
 * une photo en bandeau, quinze cases sur une colonne. */
export type TexteMenu = { titre: string; items: string[] };
export type TexteListe = { titre: string; plage: string; points: { t: string; s?: string }[] };
export type TexteElement = { titre: string; paragraphes: string[] };
export type TexteFin = { lignes?: [string, string] };

export type Post = {
  id: string;
  /** Le post du compte modèle qui sert de preuve (format et accroche qui ont marché). */
  source?: { url: string; vues: number; publie_le?: string; accroche: string };
  titre: Record<string, string>;
  legendes: Record<string, string>;
  musique: { titre: string; url: string };
  notes?: string;
  /** Les photos de la banque de l'OS utilisées : chemin local → id dans la médiathèque. */
  banque?: Record<string, string>;
  slides: Slide[];
  type_bleo?: "full_test" | "declinaison";
  parent_contenu_id?: string;
};

export function lirePost(id: string): Post {
  return JSON.parse(readFileSync(join(RACINE, "posts", `${id}.json`), "utf8")) as Post;
}
export function contenu<T>(s: Slide, langue: string): T {
  return s[langue] as T;
}
export function languesCompletes(post: Post): string[] {
  return Object.keys(post.titre).filter((l) => post.legendes[l] && post.slides.every((s) => s[l]));
}
/** La slide de l'appli, que l'OS marque `position_sophia`. */
export const estSlideSophia = (s: Slide) => s.type === "sophia";
export const photosSlide = (s: Slide): string[] => (s.photos ?? []).map((p) => p.image);

const FIN_DEFAUT: [string, string] = ["thank you for watching", "save & follow"];
export function textesSlide(s: Slide, langue: string): string {
  const c = contenu<Record<string, unknown>>(s, langue);
  if (s.type === "couverture") return [(c as TexteCouverture).titre.replace(/\n/g, " "), (c as TexteCouverture).sous].filter(Boolean).join(" — ");
  if (s.type === "fin") return ((c as TexteFin).lignes ?? FIN_DEFAUT).join(" — ");
  if (s.type === "point") {
    const t = c as TextePoint;
    return [t.titre, t.sous, ...t.puces, t.chute].join(" — ");
  }
  if (s.type === "liste") {
    const t = c as TexteListe;
    return [t.titre, ...t.points.map((p) => (p.s ? `${p.t} (${p.s})` : p.t))].join(" — ");
  }
  if (s.type === "menu") return [(c as TexteMenu).titre, ...(c as TexteMenu).items].join(" — ");
  if (s.type === "reset") {
    const t = c as TexteReset;
    return [t.entete, t.titre, t.etiquette, ...t.cases.map((x) => x.t), `${t.mot_pourquoi} ${t.pourquoi}`].join(" — ").replace(/_/g, "");
  }
  if (s.type === "piste") return [(c as TexteElement).titre, ...(c as TexteElement).paragraphes].join(" — ");
  if (s.type === "etude") {
    const t = c as TexteEtude;
    return [t.titre, t.intro, ...t.paragraphes, t.source].join(" — ").replace(/_/g, "");
  }
  const t = c as TexteElement;
  return [t.titre, ...t.paragraphes].join(" — ");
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

/** La boîte remplie par l'image (recadrée selon `cadrage`, au centre par défaut). */
function remplir(ctx: Ctx, img: Image, x: number, y: number, l: number, h: number, cadrage: Cadrage = {}) {
  const k = Math.max(l / img.width, h / img.height);
  const lw = l / k;
  const hh = h / k;
  const borne = (v: number | undefined) => Math.min(1, Math.max(0, v ?? 0.5));
  ctx.drawImage(img, (img.width - lw) * borne(cadrage.x), (img.height - hh) * borne(cadrage.y), lw, hh, x, y, l, h);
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

function couper(ctx: Ctx, t: string, largeur: number): string[] {
  const lignes: string[] = [];
  let cur = "";
  for (const m of t.split(/\s+/).filter(Boolean)) {
    const essai = cur ? `${cur} ${m}` : m;
    if (cur && ctx.measureText(essai).width > largeur) {
      lignes.push(cur);
      cur = m;
    } else cur = essai;
  }
  if (cur) lignes.push(cur);
  return lignes;
}

// --- Un élément ---------------------------------------------------------------------

/** Ses mesures (« 1. reading with a pen ») : photo du haut 345 px de large à (130, 101),
 * photo du bas 518 px à x = 65, 44 px plus bas ; le titre Medium 38 px à y = 153 ; le
 * texte Regular 33 px 103 px plus bas, lignes tous les 58 px, 30 px de plus entre
 * deux paragraphes, sur 385 px de large, centré sur x = 815. */
const ELEMENT = {
  haut: { x: 130, y: 101, l: 345 },
  bas: { x: 65, l: 518, ecart: 44, fin: 1250 },
  colonne: { cx: 815, largeur: 385 },
  titre: { taille: 38, base: 153, pas: 50 },
  texte: { taille: 33, ecart: 103, pas: 58, entre: 30, fin: 1180 },
} as const;
const RATIOS = { paysage: 4 / 3, carre: 1, portrait: 3 / 4 } as const;

async function element(ctx: Ctx, s: Slide, c: TexteElement, sophia: boolean) {
  const photos = (s.photos ?? []) as Photo[];
  if (photos.length !== (sophia ? 1 : 2)) throw new Error(`« ${c.titre} » : ${sophia ? "une photo (le bas ; le haut est le logo de Sophia)" : "deux photos (haut, bas)"}`);
  const [haut, bas] = sophia ? [undefined, photos[0]] : photos;
  // La photo du haut, ou le logo de Sophia (carré, coins arrondis comme sur l'écran d'accueil).
  const h1 = haut ? ELEMENT.haut.l / RATIOS[haut.format ?? "paysage"] : ELEMENT.haut.l;
  if (haut) remplir(ctx, await image(haut.image), ELEMENT.haut.x, ELEMENT.haut.y, ELEMENT.haut.l, h1, haut.cadrage);
  else {
    ctx.save();
    rectArrondi(ctx, ELEMENT.haut.x, ELEMENT.haut.y, ELEMENT.haut.l, ELEMENT.haut.l, ELEMENT.haut.l * 0.2237);
    ctx.clip();
    ctx.drawImage(await image(ICONE_SOPHIA), ELEMENT.haut.x, ELEMENT.haut.y, ELEMENT.haut.l, ELEMENT.haut.l);
    ctx.restore();
  }
  const y2 = ELEMENT.haut.y + h1 + ELEMENT.bas.ecart;
  const h2 = ELEMENT.bas.l / RATIOS[bas.format ?? "paysage"];
  if (y2 + h2 > ELEMENT.bas.fin) throw new Error(`« ${c.titre} » : les deux photos sont trop hautes (${Math.round(y2 + h2)} px) : paysage ou carre`);
  remplir(ctx, await image(bas.image), ELEMENT.bas.x, y2, ELEMENT.bas.l, h2, bas.cadrage);

  ctx.fillStyle = ENCRE;
  ctx.textAlign = "center";
  ctx.font = `${ELEMENT.titre.taille}px "${POLICE.titre}"`;
  const titre = couper(ctx, c.titre, ELEMENT.colonne.largeur);
  if (titre.length > 2) throw new Error(`« ${c.titre} » : le titre tient en deux lignes au plus`);
  let y: number = ELEMENT.titre.base;
  for (const [i, l] of titre.entries()) ctx.fillText(l, ELEMENT.colonne.cx, y + i * ELEMENT.titre.pas);
  y += (titre.length - 1) * ELEMENT.titre.pas + ELEMENT.texte.ecart;
  ctx.font = `${ELEMENT.texte.taille}px "${POLICE.texte}"`;
  for (const [k, p] of c.paragraphes.entries()) {
    for (const l of couper(ctx, p, ELEMENT.colonne.largeur)) {
      ctx.fillText(l, ELEMENT.colonne.cx, y);
      y += ELEMENT.texte.pas;
    }
    if (k < c.paragraphes.length - 1) y += ELEMENT.texte.entre;
  }
  if (y - ELEMENT.texte.pas > ELEMENT.texte.fin) throw new Error(`« ${c.titre} » : texte trop long (dernière ligne à y = ${y - ELEMENT.texte.pas}) : raccourcis`);
}


// --- Les listes de 50 (@growing.diaries, relevé du 10/12) ----------------------------
// Ses slides (1200 × 1500, ramenées à nos 1080 × 1440) : marges de 50 px ; le titre
// de section (« your mind ») en haut à gauche, la plage (« 1–10 ») en gris à droite ;
// deux photos côte à côte (4:2,5 environ) ; puis deux colonnes de cinq points
// (« 1. read 12 books », une petite ligne grise dessous), ou des cases rondes devant
// chaque point. La couverture : le titre en haut à gauche, une photo, une légende
// grise. La slide de l'appli (chez elle, des captures) devient la slide Sophia :
// son LOGO, une photo de la banque, deux phrases.

const GRIS = "#7a7a7a";
const LISTE = {
  marge: 50,
  titre: { taille: 52, base: 190 },
  plage: { taille: 32 },
  photos: { y: 240, h: 320, ecart: 16 },
  points: { y: 660, pas: 128, colonne: 482, ecart: 16, taille: 33, sous: 26, entre: 40, case: 15 },
} as const;

async function liste(ctx: Ctx, s: Slide, c: TexteListe) {
  const photos = (s.photos ?? []) as Photo[];
  if (photos.length !== 2) throw new Error(`liste « ${c.titre} » : deux photos`);
  if (c.points.length !== 10) throw new Error(`liste « ${c.titre} » : dix points`);
  const m = LISTE.marge;
  ctx.fillStyle = ENCRE;
  ctx.textAlign = "left";
  ctx.font = `${LISTE.titre.taille}px "${POLICE.texte}"`;
  ctx.fillText(c.titre, m, LISTE.titre.base);
  const largeurTitre = ctx.measureText(c.titre).width;
  ctx.fillStyle = GRIS;
  ctx.textAlign = "right";
  ctx.font = `${LISTE.plage.taille}px "${POLICE.texte}"`;
  ctx.fillText(c.plage, L - m, LISTE.titre.base - 10);
  if (m + largeurTitre > L - m - ctx.measureText(c.plage).width - 30) throw new Error(`liste « ${c.titre} » : titre trop long`);
  const lp = (L - 2 * m - LISTE.photos.ecart) / 2;
  for (const [i, p] of photos.entries()) remplir(ctx, await image(p.image), m + i * (lp + LISTE.photos.ecart), LISTE.photos.y, lp, LISTE.photos.h, p.cadrage);
  const P = LISTE.points;
  const decal = s.cases ? P.entre : 0;
  // Avec une ligne grise sous chaque point, ses titres sont plus petits (27 px chez elle) : 30 px.
  const taille = c.points.some((p) => p.s) ? 30 : P.taille;
  for (const [i, p] of c.points.entries()) {
    const x = m + (i < 5 ? 0 : P.colonne + P.ecart);
    const y = P.y + (i % 5) * P.pas;
    const largeur = P.colonne - decal - 10;
    if (s.cases) {
      ctx.strokeStyle = "#b5b5b5";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(x + P.case, y - 11, P.case, 0, 2 * Math.PI);
      ctx.stroke();
    }
    ctx.fillStyle = ENCRE;
    ctx.textAlign = "left";
    ctx.font = `${taille}px "${POLICE.texte}"`;
    const l1 = couper(ctx, p.t, largeur);
    const maxT = p.s ? 1 : 2;
    if (l1.length > maxT) throw new Error(`liste « ${c.titre} » : « ${p.t} » tient en ${maxT} ligne(s) au plus`);
    for (const [k, l] of l1.entries()) ctx.fillText(l, x + decal, y + k * 40);
    if (p.s) {
      ctx.fillStyle = GRIS;
      ctx.font = `${P.sous}px "${POLICE.texte}"`;
      if (ctx.measureText(p.s).width > largeur) throw new Error(`liste « ${c.titre} » : « ${p.s} » trop long`);
      ctx.fillText(p.s, x + decal, y + 44);
    }
  }
}

/** Sa couverture : le titre en haut à gauche (deux lignes), une photo, une légende grise. */
const COUV_LISTE = { x: 100, titre: { taille: 50, base: 330, pas: 66 }, photo: { y: 470, l: 680, h: 540 }, sous: { taille: 30, ecart: 62 } } as const;
async function couvertureListe(ctx: Ctx, s: Slide, c: TexteCouverture) {
  const photos = (s.photos ?? []) as Photo[];
  if (photos.length !== 1) throw new Error("couverture (liste) : une photo");
  const C = COUV_LISTE;
  ctx.fillStyle = ENCRE;
  ctx.textAlign = "left";
  ctx.font = `${C.titre.taille}px "${POLICE.texte}"`;
  const lignes = c.titre.split("\n");
  if (lignes.length > 3) throw new Error("couverture (liste) : trois lignes au plus");
  for (const [i, l] of lignes.entries()) {
    if (ctx.measureText(l).width > L - 2 * C.x) throw new Error(`couverture (liste) : « ${l} » déborde`);
    ctx.fillText(l, C.x, C.titre.base + (i - (lignes.length - 2)) * C.titre.pas);
  }
  const yp = C.photo.y;
  remplir(ctx, await image(photos[0].image), C.x, yp, C.photo.l, C.photo.h, photos[0].cadrage);
  if (c.sous) {
    ctx.fillStyle = GRIS;
    ctx.font = `${C.sous.taille}px "${POLICE.texte}"`;
    let y = yp + C.photo.h + C.sous.ecart;
    for (const l of couper(ctx, c.sous, C.photo.l)) {
      ctx.fillText(l, C.x, y);
      y += 42;
    }
  }
}

/** La slide Sophia des listes : un titre centré, son LOGO, une photo, deux phrases. */
async function sophiaListe(ctx: Ctx, s: Slide, c: TexteElement) {
  const photos = (s.photos ?? []) as Photo[];
  if (photos.length !== 1) throw new Error("slide Sophia (liste) : une photo");
  ctx.fillStyle = ENCRE;
  ctx.textAlign = "center";
  ctx.font = `46px "${POLICE.texte}"`;
  const t = couper(ctx, c.titre, 900);
  if (t.length > 1) throw new Error(`slide Sophia (liste) : « ${c.titre} » tient en une ligne`);
  ctx.fillText(c.titre, L / 2, 190);
  const lg = 250;
  ctx.save();
  rectArrondi(ctx, (L - lg) / 2, 250, lg, lg, lg * 0.2237);
  ctx.clip();
  ctx.drawImage(await image(ICONE_SOPHIA), (L - lg) / 2, 250, lg, lg);
  ctx.restore();
  remplir(ctx, await image(photos[0].image), 190, 550, 700, 420, photos[0].cadrage);
  ctx.font = `33px "${POLICE.texte}"`;
  let y = 1050;
  for (const [k, p] of c.paragraphes.entries()) {
    ctx.fillStyle = k === 0 ? ENCRE : GRIS;
    for (const l of couper(ctx, p, 820)) {
      ctx.fillText(l, L / 2, y);
      y += 50;
    }
    y += 20;
  }
  if (y - 70 > 1390) throw new Error("slide Sophia (liste) : texte trop long");
}


// --- Ses listes « 8 things » (@growing.diaries, relevé du 11/12) ---------------------
// Un point par slide : « 01. Walk Every Morning » en haut à gauche, une petite ligne
// grise (« Twenty minutes: »), une photo carrée à gauche, trois puces à sa droite, puis
// une chute centrée. La couverture : une photo en haut, l'accroche centrée dessous.

const POINT = { x: 90, titre: { taille: 46, base: 330 }, sous: { taille: 29, base: 390 }, photo: { y: 440, l: 430, h: 500 }, puces: { x: 570, largeur: 420, taille: 30, pas: 42, entre: 22 }, chute: { taille: 31, base: 1040 } } as const;

async function point(ctx: Ctx, s: Slide, c: TextePoint) {
  const photos = (s.photos ?? []) as Photo[];
  if (photos.length !== 1) throw new Error(`point « ${c.titre} » : une photo`);
  if (c.puces.length !== 3) throw new Error(`point « ${c.titre} » : trois puces`);
  const P = POINT;
  ctx.textAlign = "left";
  ctx.fillStyle = ENCRE;
  ctx.font = `${P.titre.taille}px "${POLICE.texte}"`;
  if (ctx.measureText(c.titre).width > L - 2 * P.x) throw new Error(`point « ${c.titre} » : titre trop long`);
  ctx.fillText(c.titre, P.x, P.titre.base);
  ctx.fillStyle = GRIS;
  ctx.font = `${P.sous.taille}px "${POLICE.texte}"`;
  ctx.fillText(c.sous, P.x, P.sous.base);
  remplir(ctx, await image(photos[0].image), P.x, P.photo.y, P.photo.l, P.photo.h, photos[0].cadrage);
  // Les puces, centrées verticalement sur la photo.
  ctx.font = `${P.puces.taille}px "${POLICE.texte}"`;
  const blocs = c.puces.map((t) => couper(ctx, t, P.puces.largeur - 30));
  if (blocs.some((b) => b.length > 3)) throw new Error(`point « ${c.titre} » : une puce tient en trois lignes au plus`);
  const hauteur = blocs.reduce((h, b) => h + b.length * P.puces.pas, 0) + (blocs.length - 1) * P.puces.entre;
  let y = P.photo.y + (P.photo.h - hauteur) / 2 + P.puces.taille;
  ctx.fillStyle = ENCRE;
  for (const b of blocs) {
    ctx.fillText("•", P.puces.x, y);
    for (const l of b) {
      ctx.fillText(l, P.puces.x + 30, y);
      y += P.puces.pas;
    }
    y += P.puces.entre;
  }
  ctx.textAlign = "center";
  ctx.fillStyle = "#333333";
  ctx.font = `${P.chute.taille}px "${POLICE.texte}"`;
  const ch = couper(ctx, c.chute, L - 2 * P.x);
  if (ch.length > 2) throw new Error(`point « ${c.titre} » : la chute tient en deux lignes`);
  for (const [i, l] of ch.entries()) ctx.fillText(l, L / 2, P.chute.base + i * 44);
}

/** Sa couverture des « 8 things » : une photo en haut, l'accroche centrée dessous (trois lignes). */
async function couverturePoint(ctx: Ctx, s: Slide, c: TexteCouverture) {
  const photos = (s.photos ?? []) as Photo[];
  if (photos.length !== 1) throw new Error("couverture (point) : une photo");
  remplir(ctx, await image(photos[0].image), 100, 250, 880, 600, photos[0].cadrage);
  ctx.fillStyle = ENCRE;
  ctx.textAlign = "center";
  ctx.font = `40px "${POLICE.texte}"`;
  const lignes = c.titre.split("\n");
  if (lignes.length > 4) throw new Error("couverture (point) : quatre lignes au plus");
  for (const [i, l] of lignes.entries()) {
    if (ctx.measureText(l).width > 900) throw new Error(`couverture (point) : « ${l} » déborde`);
    ctx.fillText(l, L / 2, 940 + i * 56);
  }
}


// --- Ses « habits … (backed by actual studies) » (@growing.diaries, relevé du 13/12) -------
// « 1. they track their progress » en haut à gauche, une phrase d'intro dessous, la photo à
// gauche, le texte à droite, la référence de l'étude en petit en bas. Quelques mots soulignés.

const ETUDE = { x: 55, titre: { taille: 44, base: 250, pas: 56 }, intro: { taille: 29, ecart: 70, pas: 40, largeur: 700 }, photo: { y: 470, l: 480, h: 400 }, colonne: { x: 575, largeur: 450, taille: 29, pas: 40, entre: 26 }, source: { taille: 19, base: 1040, pas: 26 }, fin: 1000 } as const;

type Mot = { m: string; s: boolean };
/** Coupe un texte à `_soulignés_` en lignes de mots (chacun sait s'il est souligné). */
function couperSouligne(ctx: Ctx, t: string, largeur: number): Mot[][] {
  const mots: Mot[] = [];
  let dedans = false;
  for (let m of t.split(/\s+/).filter(Boolean)) {
    let s = dedans;
    if (m.startsWith("_")) { s = true; dedans = true; m = m.slice(1); }
    if (m.endsWith("_") || /_[.,;:!?»”"')]*$/.test(m)) { dedans = false; m = m.replace(/_(?=[.,;:!?»”"')]*$)/, ""); }
    mots.push({ m, s });
  }
  const lignes: Mot[][] = [];
  let cur: Mot[] = [];
  const texte = (l: Mot[]) => l.map((w) => w.m).join(" ");
  for (const w of mots) {
    if (cur.length && ctx.measureText(texte([...cur, w])).width > largeur) { lignes.push(cur); cur = [w]; }
    else cur.push(w);
  }
  if (cur.length) lignes.push(cur);
  return lignes;
}
function ecrireSouligne(ctx: Ctx, ligne: Mot[], x: number, y: number, taille: number) {
  const esp = ctx.measureText(" ").width;
  let cx = x;
  for (const [i, w] of ligne.entries()) {
    const lw = ctx.measureText(w.m).width;
    ctx.fillText(w.m, cx, y);
    if (w.s) {
      const suiv = ligne[i + 1]?.s;
      ctx.fillRect(cx, y + taille * 0.14, lw + (suiv ? esp : 0), Math.max(2, taille / 16));
    }
    cx += lw + esp;
  }
}

async function etude(ctx: Ctx, s: Slide, c: TexteEtude) {
  const photos = (s.photos ?? []) as Photo[];
  if (photos.length !== 1) throw new Error(`étude « ${c.titre} » : une photo`);
  const E = ETUDE;
  ctx.textAlign = "left";
  ctx.fillStyle = ENCRE;
  ctx.font = `${E.titre.taille}px "${POLICE.texte}"`;
  const tl = couperSouligne(ctx, c.titre, L - 2 * E.x);
  if (tl.length > 2) throw new Error(`étude « ${c.titre} » : titre en deux lignes au plus`);
  let y: number = E.titre.base;
  for (const l of tl) { ecrireSouligne(ctx, l, E.x, y, E.titre.taille); y += E.titre.pas; }
  y += E.intro.ecart - E.titre.pas;
  ctx.font = `${E.intro.taille}px "${POLICE.texte}"`;
  const il = couperSouligne(ctx, c.intro, E.intro.largeur);
  if (il.length > 3) throw new Error(`étude « ${c.titre} » : intro en trois lignes au plus`);
  for (const l of il) { ecrireSouligne(ctx, l, E.x, y, E.intro.taille); y += E.intro.pas; }
  const py = Math.max(E.photo.y, y + 30);
  remplir(ctx, await image(photos[0].image), E.x, py, E.photo.l, E.photo.h, photos[0].cadrage);
  ctx.font = `${E.colonne.taille}px "${POLICE.texte}"`;
  let cy = py + E.colonne.taille;
  for (const p of c.paragraphes) {
    for (const l of couperSouligne(ctx, p, E.colonne.largeur)) { ecrireSouligne(ctx, l, E.colonne.x, cy, E.colonne.taille); cy += E.colonne.pas; }
    cy += E.colonne.entre;
  }
  if (cy - E.colonne.entre - E.colonne.pas > E.fin) throw new Error(`étude « ${c.titre} » : texte de droite trop long`);
  ctx.fillStyle = GRIS;
  ctx.font = `${E.source.taille}px "${POLICE.texte}"`;
  const sl = couper(ctx, c.source, L - 2 * E.x);
  if (sl.length > 2) throw new Error(`étude « ${c.titre} » : source en deux lignes au plus`);
  const sb = Math.max(E.source.base, py + E.photo.h + 70, cy + 30);
  for (const [i, l] of sl.entries()) ctx.fillText(l, E.x, sb + i * E.source.pas);
}

// --- Ses « things i track that sound boring but quietly changed my life » (@growing.diaries,
// relevé du 16/12) : une photo en bandeau sur toute la largeur, « 1. every book i finish »
// en demi-gras, deux ou trois lignes courtes dessous. Sa capture d'appli à droite n'existe
// pas chez nous : le texte prend toute la largeur. La couverture : une grande photo en haut,
// le titre en demi-gras à gauche, une petite ligne grise. La slide Sophia : son logo à la
// place de la photo, puis le même texte.

const PISTE = { x: 70, largeur: 940, bandeau: 720, titre: { taille: 72, pas: 88, ecart: 115 }, texte: { taille: 44, pas: 62, ecart: 55, entre: 34, couleur: "#3a3a3a" }, fin: 1390, couv: { photo: 900, base: 1010, taille: 66, pas: 84, sous: 34 } } as const;

async function piste(ctx: Ctx, s: Slide, c: TexteElement, sophia: boolean) {
  const P = PISTE;
  const photos = (s.photos ?? []) as Photo[];
  if (sophia) {
    if (photos.length) throw new Error("slide Sophia (piste) : pas de photo, son logo");
    const lg = 300;
    ctx.save();
    rectArrondi(ctx, (L - lg) / 2, (P.bandeau - lg) / 2, lg, lg, lg * 0.2237);
    ctx.clip();
    ctx.drawImage(await image(ICONE_SOPHIA), (L - lg) / 2, (P.bandeau - lg) / 2, lg, lg);
    ctx.restore();
  } else {
    if (photos.length !== 1) throw new Error(`piste « ${c.titre} » : une photo`);
    remplir(ctx, await image(photos[0].image), 0, 0, L, P.bandeau, photos[0].cadrage);
  }
  ctx.textAlign = "left";
  ctx.fillStyle = ENCRE;
  ctx.font = `${P.titre.taille}px "${POLICE.gras}"`;
  const tl = couper(ctx, c.titre, P.largeur);
  if (tl.length > 2) throw new Error(`piste « ${c.titre} » : le titre tient en deux lignes au plus`);
  let y = P.bandeau + P.titre.ecart;
  for (const l of tl) { ctx.fillText(l, P.x, y); y += P.titre.pas; }
  y += P.texte.ecart - P.titre.pas + P.texte.taille;
  ctx.fillStyle = P.texte.couleur;
  ctx.font = `${P.texte.taille}px "${POLICE.texte}"`;
  for (const p of c.paragraphes) {
    for (const l of couper(ctx, p, P.largeur)) { ctx.fillText(l, P.x, y); y += P.texte.pas; }
    y += P.texte.entre;
  }
  if (y - P.texte.entre - P.texte.pas > P.fin) throw new Error(`piste « ${c.titre} » : texte trop long`);
}

async function couverturePiste(ctx: Ctx, s: Slide, c: TexteCouverture) {
  const P = PISTE;
  const photos = (s.photos ?? []) as Photo[];
  if (photos.length !== 1) throw new Error("couverture (piste) : une photo");
  remplir(ctx, await image(photos[0].image), 0, 0, L, P.couv.photo, photos[0].cadrage);
  ctx.textAlign = "left";
  ctx.fillStyle = ENCRE;
  ctx.font = `${P.couv.taille}px "${POLICE.gras}"`;
  const lignes = c.titre.split("\n");
  if (lignes.length > 3) throw new Error("couverture (piste) : trois lignes au plus");
  let y = P.couv.base;
  for (const l of lignes) {
    if (ctx.measureText(l).width > P.largeur) throw new Error(`couverture (piste) : « ${l} » déborde`);
    ctx.fillText(l, P.x, y);
    y += P.couv.pas;
  }
  if (c.sous) {
    ctx.fillStyle = GRIS;
    ctx.font = `${P.couv.sous}px "${POLICE.texte}"`;
    const sl = couper(ctx, c.sous, P.largeur);
    if (sl.length > 2) throw new Error("couverture (piste) : la ligne grise tient en deux lignes");
    y += 10 - P.couv.pas + P.couv.sous + 30;
    for (const l of sl) { ctx.fillText(l, P.x, y); y += 46; }
  }
  if (y > H - 40) throw new Error("couverture (piste) : trop bas");
}

// --- Ses « resets » (@growing.diaries, relevé du 18/12) ------------------------------
// En haut, petit et gris, « the november 1st reset · 1/6 » ; le titre numéroté, un mot souligné ;
// la photo à gauche, à droite une carte beige « this week » à trois cases (roses cochées, ou vides) ;
// en bas « why: » souligné et une ou deux lignes. La couverture : titre, sous-titre gris, une photo,
// une petite ligne grise.

const RESET = { x: 51, entete: { base: 191, taille: 21 }, titre: { base: 290, taille: 46, pas: 58 }, photo: { y: 394, l: 464, h: 604 }, carte: { x: 547, l: 483, rayon: 30, fond: "#f4f2ef", etiquette: 62, taille: 22 }, case: { premiere: 160, pas: 148, r: 19, taille: 30, pasLigne: 40, largeur: 330 }, pourquoi: { base: 1068, taille: 28, pas: 40 }, rose: "#ea8fb0", clair: "#9a9a9a" } as const;

async function reset(ctx: Ctx, s: Slide, c: TexteReset) {
  const R = RESET;
  const photos = (s.photos ?? []) as Photo[];
  if (photos.length !== 1) throw new Error(`reset « ${c.titre} » : une photo`);
  if (c.cases.length !== 3) throw new Error(`reset « ${c.titre} » : trois cases`);
  ctx.textAlign = "left";
  ctx.fillStyle = GRIS;
  ctx.font = `${R.entete.taille}px "${POLICE.texte}"`;
  ctx.fillText(c.entete, R.x, R.entete.base);
  ctx.fillStyle = ENCRE;
  ctx.font = `${R.titre.taille}px "${POLICE.texte}"`;
  const tl = couperSouligne(ctx, c.titre, L - 2 * R.x);
  if (tl.length > 2) throw new Error(`reset « ${c.titre} » : titre en deux lignes au plus`);
  let decal = 0;
  for (const [i, l] of tl.entries()) ecrireSouligne(ctx, l, R.x, R.titre.base + i * R.titre.pas, R.titre.taille);
  decal = (tl.length - 1) * R.titre.pas;
  const py = R.photo.y + decal;
  remplir(ctx, await image(photos[0].image), R.x, py, R.photo.l, R.photo.h, photos[0].cadrage);
  ctx.save();
  ctx.fillStyle = R.carte.fond;
  rectArrondi(ctx, R.carte.x, py, R.carte.l, R.photo.h, R.carte.rayon);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = GRIS;
  ctx.font = `${R.carte.taille}px "${POLICE.texte}"`;
  ctx.fillText(c.etiquette, R.carte.x + 40, py + R.carte.etiquette);
  ctx.font = `${R.case.taille}px "${POLICE.texte}"`;
  for (const [i, k] of c.cases.entries()) {
    const cy = py + R.case.premiere + i * R.case.pas;
    const cx = R.carte.x + 60;
    ctx.beginPath();
    ctx.arc(cx, cy - R.case.taille * 0.33, R.case.r, 0, Math.PI * 2);
    if (k.fait) {
      ctx.fillStyle = R.rose; ctx.fill();
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3.5;
      ctx.beginPath();
      const oy = cy - R.case.taille * 0.33;
      ctx.moveTo(cx - 8, oy); ctx.lineTo(cx - 2, oy + 6); ctx.lineTo(cx + 9, oy - 6); ctx.stroke();
    } else { ctx.strokeStyle = "#bdbdbd"; ctx.lineWidth = 2.5; ctx.stroke(); }
    ctx.fillStyle = k.fait ? R.clair : ENCRE;
    const ll = couper(ctx, k.t, R.case.largeur);
    if (ll.length > 2) throw new Error(`reset « ${c.titre} » : « ${k.t} » en deux lignes au plus`);
    for (const [j, l] of ll.entries()) ctx.fillText(l, cx + 45, cy + j * R.case.pasLigne);
  }
  ctx.fillStyle = "#555555";
  ctx.font = `${R.pourquoi.taille}px "${POLICE.texte}"`;
  const pl = couperSouligne(ctx, `_${c.mot_pourquoi}_ ${c.pourquoi}`, L - 2 * R.x);
  if (pl.length > 3) throw new Error(`reset « ${c.titre} » : « why » en trois lignes au plus`);
  for (const [i, l] of pl.entries()) ecrireSouligne(ctx, l, R.x, R.pourquoi.base + decal + i * R.pourquoi.pas, R.pourquoi.taille);
}

async function couvertureReset(ctx: Ctx, s: Slide, c: TexteCouverture) {
  const photos = (s.photos ?? []) as Photo[];
  if (photos.length !== 1) throw new Error("couverture (reset) : une photo");
  const [titre, sousTitre] = c.titre.split("\n");
  ctx.textAlign = "left";
  ctx.fillStyle = ENCRE;
  ctx.font = `52px "${POLICE.texte}"`;
  if (ctx.measureText(titre).width > 960) throw new Error(`couverture (reset) : « ${titre} » déborde`);
  ctx.fillText(titre, 108, 216);
  ctx.fillStyle = "#555555";
  ctx.font = `29px "${POLICE.texte}"`;
  const sl = couper(ctx, sousTitre ?? "", 900);
  if (sl.length > 2) throw new Error("couverture (reset) : sous-titre en deux lignes au plus");
  for (const [i, l] of sl.entries()) ctx.fillText(l, 108, 290 + i * 40);
  const py = 290 + (sl.length - 1) * 40 + 110;
  remplir(ctx, await image(photos[0].image), 108, py, 722, 547, photos[0].cadrage);
  if (c.sous) {
    ctx.fillStyle = GRIS;
    ctx.font = `27px "${POLICE.texte}"`;
    ctx.fillText(c.sous, 108, py + 547 + 75);
  }
}

// --- Ses « menus » (@growing.diaries, relevé du 19/12) -----------------------------
// « zero energy (5 minutes, from bed) » en demi-gras, une photo en bandeau, quinze cases rondes
// vides sur une colonne. La couverture : le titre sur trois lignes, une photo, une ligne grise.

const MENU = { x: 64, titre: { base: 132, taille: 38 }, photo: { y: 172, l: 954, h: 250 }, items: { base: 498, pas: 55.5, taille: 27, r: 12, largeur: 880 } } as const;

async function menu(ctx: Ctx, s: Slide, c: TexteMenu) {
  const M = MENU;
  const photos = (s.photos ?? []) as Photo[];
  if (photos.length !== 1) throw new Error(`menu « ${c.titre} » : une photo`);
  if (c.items.length !== 15) throw new Error(`menu « ${c.titre} » : quinze cases`);
  ctx.textAlign = "left";
  ctx.fillStyle = ENCRE;
  ctx.font = `${M.titre.taille}px "${POLICE.gras}"`;
  if (ctx.measureText(c.titre).width > M.photo.l) throw new Error(`menu « ${c.titre} » : titre trop long`);
  ctx.fillText(c.titre, M.x, M.titre.base);
  remplir(ctx, await image(photos[0].image), M.x, M.photo.y, M.photo.l, M.photo.h, photos[0].cadrage);
  ctx.font = `${M.items.taille}px "${POLICE.texte}"`;
  for (const [i, t] of c.items.entries()) {
    const y = M.items.base + i * M.items.pas;
    ctx.beginPath();
    ctx.arc(M.x + M.items.r + 2, y - M.items.taille * 0.33, M.items.r, 0, Math.PI * 2);
    ctx.strokeStyle = "#c4c4c4"; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = "#333333";
    if (ctx.measureText(t).width > M.items.largeur) throw new Error(`menu « ${c.titre} » : « ${t} » trop long`);
    ctx.fillText(t, M.x + 2 * M.items.r + 22, y);
  }
}

async function couvertureMenu(ctx: Ctx, s: Slide, c: TexteCouverture) {
  const photos = (s.photos ?? []) as Photo[];
  if (photos.length !== 1) throw new Error("couverture (menu) : une photo");
  const lignes = c.titre.split("\n");
  if (lignes.length > 4) throw new Error("couverture (menu) : quatre lignes au plus");
  ctx.textAlign = "left";
  ctx.fillStyle = ENCRE;
  ctx.font = `54px "${POLICE.texte}"`;
  for (const [i, l] of lignes.entries()) {
    if (ctx.measureText(l).width > 860) throw new Error(`couverture (menu) : « ${l} » déborde`);
    ctx.fillText(l, 108, 207 + i * 73);
  }
  const py = 207 + (lignes.length - 1) * 73 + 70;
  remplir(ctx, await image(photos[0].image), 108, py, 722, 547, photos[0].cadrage);
  if (c.sous) {
    ctx.fillStyle = GRIS;
    ctx.font = `28px "${POLICE.texte}"`;
    ctx.fillText(c.sous, 108, py + 547 + 70);
  }
}

// --- La couverture et la fin -------------------------------------------------------

/** Ses mesures (« hobbies that make you / impossible to bore ») : la grande photo à
 * (416, 94) en 664 × 906, la seconde à (0, 870) en 648 × 535 ; le titre Medium 52 px
 * centré sur x = 296, lignes à y = 576 puis tous les 71 px. Chez elle, le titre noir
 * déborde sur une page de livre claire ; nos photos sont souvent sombres : la grande
 * part de x = 560 pour laisser le titre sur le blanc (pt-001). */
const COUV = {
  photos: [
    { x: 560, y: 94, l: 520, h: 800 },
    { x: 0, y: 850, l: 660, h: 560 },
  ],
  titre: { taille: 52, cx: 282, base: 560, pas: 71 },
} as const;

async function couverture(ctx: Ctx, s: Slide, c: TexteCouverture) {
  const photos = (s.photos ?? []) as PhotoCouverture[];
  if (photos.length < 2 || photos.length > 3) throw new Error("couverture : deux ou trois photos");
  for (const [i, p] of photos.entries()) {
    const b = { ...(COUV.photos[i] ?? {}), ...p };
    if ([b.x, b.y, b.l, b.h].some((v) => typeof v !== "number")) throw new Error(`couverture : la photo ${i + 1} a besoin de x, y, l, h`);
    remplir(ctx, await image(p.image), b.x, b.y, b.l, b.h, p.cadrage);
  }
  ctx.fillStyle = ENCRE;
  ctx.textAlign = "center";
  ctx.font = `${COUV.titre.taille}px "${POLICE.titre}"`;
  const cx = s.titre?.cx ?? COUV.titre.cx;
  const base = s.titre?.base ?? COUV.titre.base;
  const lignes = c.titre.split("\n");
  for (const [i, l] of lignes.entries()) {
    if (ctx.measureText(l).width > 2 * Math.min(cx, L - cx)) throw new Error(`couverture : « ${l} » déborde (coupe la ligne ou déplace titre.cx)`);
    ctx.fillText(l, cx, base + i * COUV.titre.pas);
  }
  // Sa petite ligne grise sous le titre (« from the alarm to the last page », relevé du 17/12).
  if (c.sous) {
    ctx.fillStyle = GRIS;
    ctx.font = `26px "${POLICE.texte}"`;
    const sl = couper(ctx, c.sous, 2 * Math.min(cx, L - cx) - 20);
    if (sl.length > 2) throw new Error("couverture : la ligne grise tient en deux lignes");
    for (const [i, l] of sl.entries()) ctx.fillText(l, cx, base + (lignes.length - 1) * COUV.titre.pas + 50 + i * 34);
  }
}

/** Ses mesures : « thank you for watching » Medium 42 px à y = 524, « save & follow » à y = 638. */
function fin(ctx: Ctx, c: TexteFin) {
  const [a, b] = c.lignes ?? FIN_DEFAUT;
  ctx.fillStyle = ENCRE;
  ctx.textAlign = "center";
  ctx.font = `42px "${POLICE.titre}"`;
  ctx.fillText(a, L / 2, 524);
  ctx.fillText(b, L / 2, 638);
}

// ---------------------------------------------------------------------------

export async function rendreSlide(post: Post, s: Slide, langue: string): Promise<Buffer> {
  const canvas = createCanvas(L, H);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, L, H);
  ctx.textBaseline = "alphabetic";
  const c = contenu<Record<string, unknown>>(s, langue);
  if (!c) throw new Error(`${post.id} : slide ${s.type} sans texte en ${langue}`);
  if (s.type === "couverture") await (s.mise === "liste" ? couvertureListe(ctx, s, c as TexteCouverture) : s.mise === "point" ? couverturePoint(ctx, s, c as TexteCouverture) : s.mise === "piste" ? couverturePiste(ctx, s, c as TexteCouverture) : s.mise === "reset" ? couvertureReset(ctx, s, c as TexteCouverture) : s.mise === "menu" ? couvertureMenu(ctx, s, c as TexteCouverture) : couverture(ctx, s, c as TexteCouverture));
  else if (s.type === "element") await element(ctx, s, c as TexteElement, false);
  else if (s.type === "point") await point(ctx, s, c as TextePoint);
  else if (s.type === "etude") await etude(ctx, s, c as TexteEtude);
  else if (s.type === "piste") await piste(ctx, s, c as TexteElement, false);
  else if (s.type === "reset") await reset(ctx, s, c as TexteReset);
  else if (s.type === "menu") await menu(ctx, s, c as TexteMenu);
  else if (s.type === "sophia" && s.mise === "piste") await piste(ctx, s, c as TexteElement, true);
  else if (s.type === "sophia") await (s.mise === "liste" || s.mise === "point" ? sophiaListe(ctx, s, c as TexteElement) : element(ctx, s, c as TexteElement, true));
  else if (s.type === "liste") await liste(ctx, s, c as TexteListe);
  else if (s.type === "fin") fin(ctx, c as TexteFin);
  else throw new Error(`type de slide inconnu : ${s.type}`);
  return retirerMetadonnees(canvas.toBuffer("image/jpeg", 92));
}
