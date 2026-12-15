// Le rendu des remakes de @typisktadhd (Artura).
//
// Sans IA (podz 100 % podz) : on part de SES slides (images/source/<son
// post>/<n>.jpg, relevées par `npm run veille` puis `npm run source`). Ses
// diaporamas sont des listes Canva sur l'ADHD : une couverture bleu clair (son
// titre en Bree Serif bleu-gris, son « ADHD » manuscrit, un personnage
// dessiné), un point par slide sur un fond beige UNI (son texte blanc en Bree
// Serif, centré, au-dessus d'un personnage), et une dernière slide bleue à lui
// (« Om du vill veta mer… », son site ou son e-book), qui devient la slide
// ARTURA (Adrien, 15/12 : « learning about art helped me reduce my anxiety »).
//
// Le rendu garde SA slide entière (ses personnages, ses flèches, ses fonds, au
// pixel près) et ne touche qu'à ses textes : chaque `bloc` efface sa `zone`
// (repeinte de la couleur de son fond, mesurée sur le pourtour de la zone :
// ses fonds sont unis, rien n'est inventé), puis écrit le texte de la langue à
// SA taille, SON pas et SA couleur, centré sur SON axe. `effacer` retire
// d'autres choses à lui (sa flèche vers sa bio, son e-book) de la même façon ;
// `logo` pose le logo d'Artura (slide Artura seulement).
//
// Un bloc garde sa première ligne de base (`ancre: "haut"`, ses points de
// liste : le texte descend vers son personnage) ou sa dernière (`ancre:
// "bas"`, son titre de couverture, posé sur son « ADHD »). Un texte qui sort de
// ses bornes (`min`, `max`) est réduit, jusqu'à 80 % ; au-delà, le rendu
// s'arrête : raccourcis-le.
// Dans un texte : `\n` force un retour à la ligne, `*mots*` prend sa couleur
// d'accent (`accent` du bloc : ses mots bleu ciel de la slide bleue).

import { createCanvas, loadImage, type Image, type SKRSContext2D } from "@napi-rs/canvas";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { APPLICATION } from "./api.ts";
import { retirerMetadonnees } from "./metadonnees.ts";
import { PENTE_MAIN, POLICE } from "./polices.ts";

export const RACINE = join(import.meta.dirname, "..");
export const L = 1080;
/** Ses slides en 4:5 (1350) ; quelques-unes en 9:16 (1920) : la hauteur est celle de SA slide. */
export const H = 1350;
/** Hauteurs de Bree Serif (en em) : haut d'un « Å » ou d'un « l », bas d'un « p ». */
const ASC = 0.81;
const DESC = 0.21;

export type Box = [number, number, number, number];
export type Bloc = {
  /** L'id du texte dans la langue. */
  id: string;
  /** « texte » (Bree Serif, défaut) ou « main » (son « ADHD » manuscrit). */
  police?: "texte" | "main";
  /** Taille (px) et pas des lignes (px), mesurés sur sa slide. */
  taille: number;
  pas: number;
  /** Son encre (#rrggbb) ; `accent` : la couleur de ses `*mots*`. */
  couleur: string;
  accent?: string;
  /** Son axe (le centre de ses lignes, px) et la largeur où ses lignes se coupent. */
  cx: number;
  largeur: number;
  /** La ligne de base de SA première ligne (`ancre: "haut"`, défaut) ou de SA dernière (`ancre: "bas"`). */
  base: number;
  ancre?: "haut" | "bas";
  /** Bornes du texte écrit : le haut de la première ligne ≥ `min`, le bas de la dernière ≤ `max`. */
  min: number;
  max: number;
  /** Ses lignes soulignées (le titre de sa slide bleue) : `[écart sous la ligne de base, épaisseur]`. */
  souligne?: [number, number];
  /** La zone de SON texte, effacée (repeinte de son fond) avant d'écrire le nôtre. */
  zone: Box;
  /** Si la langue écrit exactement ce texte, on garde SES pixels (ni effacé ni réécrit) : son « ADHD » manuscrit. */
  garder?: string;
};
export type Slide = {
  /** Sa slide (images/source/<son post>/<n>.jpg) : gardée entière, seuls ses textes changent. */
  image: string;
  blocs: Bloc[];
  /** D'autres zones à lui, effacées de la même façon (sa flèche vers sa bio, son e-book). */
  effacer?: Box[];
  /** Le logo d'Artura (slide Artura seulement) : coin haut gauche et côté (px). */
  logo?: { x: number; y: number; taille: number };
  /** La slide d'appli : sa dernière slide de pub, devenue la slide Artura. */
  app?: boolean;
  [langue: string]: unknown;
};
export type Provenance = { source: string; url: string; slide: number };
export type Post = {
  id: string;
  format: "remake";
  source: { url: string; vues: number; publie_le?: string; accroche: string };
  titre: Record<string, string>;
  legendes: Record<string, string>;
  musique: { titre: string; url: string };
  notes?: string;
  /** D'où vient chaque image : ses slides (son post, sa slide). */
  images: Record<string, Provenance>;
  slides: Slide[];
  type_bleo?: "full_test" | "declinaison";
  parent_contenu_id?: string;
};

export function lirePost(id: string): Post {
  return JSON.parse(readFileSync(join(RACINE, "posts", `${id}.json`), "utf8")) as Post;
}
export const estSlideApp = (s: Slide) => s.app === true;
const ids = (s: Slide) => s.blocs.map((b) => b.id);
/** Les textes d'une slide dans une langue, sans les marques d'accent. */
export function textesSlide(s: Slide, langue: string): string {
  const t = (s[langue] ?? {}) as Record<string, string>;
  return ids(s)
    .map((i) => (t[i] ?? "").replace(/\*/g, ""))
    .join("\n");
}
/** Une langue est complète quand le titre, la légende et chaque texte de chaque slide sont écrits. */
export function languesCompletes(post: Post): string[] {
  return Object.keys(post.titre).filter(
    (l) =>
      (post.titre[l] ?? "").trim() !== "" &&
      (post.legendes[l] ?? "").trim() !== "" &&
      post.slides.every((s) => ids(s).every((i) => typeof (s[l] as Record<string, string> | undefined)?.[i] === "string" && (s[l] as Record<string, string>)[i].trim() !== "")),
  );
}

// ——— L'effacement : la zone repeinte de son fond ———

/** La couleur de son fond autour d'une zone : la médiane de son pourtour (fond uni). */
function fondAutour(ctx: SKRSContext2D, [x, y, w, h]: Box): string {
  const x0 = Math.max(0, x - 3), y0 = Math.max(0, y - 3);
  const x1 = Math.min(ctx.canvas.width - 1, x + w + 2), y1 = Math.min(ctx.canvas.height - 1, y + h + 2);
  const d = ctx.getImageData(x0, y0, x1 - x0 + 1, y1 - y0 + 1);
  const W = x1 - x0 + 1, Hh = y1 - y0 + 1;
  const r: number[] = [], g: number[] = [], b: number[] = [];
  const prendre = (i: number, j: number) => {
    const p = (j * W + i) * 4;
    r.push(d.data[p]); g.push(d.data[p + 1]); b.push(d.data[p + 2]);
  };
  for (let i = 0; i < W; i++) { prendre(i, 0); prendre(i, Hh - 1); }
  for (let j = 0; j < Hh; j++) { prendre(0, j); prendre(W - 1, j); }
  const med = (v: number[]) => v.sort((a, c) => a - c)[v.length >> 1];
  // Un pourtour qui n'est pas uni (la zone touche un dessin) : on le dit.
  const ecart = (v: number[]) => { const s = [...v].sort((a, c) => a - c); return s[Math.floor(s.length * 0.9)] - s[Math.floor(s.length * 0.1)]; };
  if (Math.max(ecart(r), ecart(g), ecart(b)) > 30) throw new Error(`zone [${x}, ${y}, ${w}, ${h}] : son pourtour n'est pas un fond uni (elle touche un dessin) : resserre-la`);
  const hex = (n: number) => n.toString(16).padStart(2, "0");
  return `#${hex(med(r))}${hex(med(g))}${hex(med(b))}`;
}

// ——— Le texte : lignes, coupures, accents ———

type Car = { c: string; a: boolean };
type Ligne = Car[];
const chaine = (l: Ligne) => l.map((k) => k.c).join("");

function lireMarques(t: string): Car[] {
  const out: Car[] = [];
  let a = false;
  for (const c of t) {
    if (c === "*") a = !a;
    else out.push({ c, a });
  }
  if (a) throw new Error(`accent non fermé : « ${t} »`);
  return out;
}

const fonte = (b: Bloc, taille: number) => `${taille}px "${b.police === "main" ? POLICE.main : POLICE.texte}"`;
function mesure(ctx: SKRSContext2D, s: string, b: Bloc, taille: number): number {
  ctx.font = fonte(b, taille);
  return ctx.measureText(s).width;
}

/** Coupe le texte en lignes de `largeur` px au plus, mot à mot, comme Canva. */
function couper(ctx: SKRSContext2D, texte: string, b: Bloc, taille: number): Ligne[] {
  const lignes: Ligne[] = [];
  for (const para of texte.split("\n")) {
    const mots: Ligne[] = [];
    let mot: Ligne = [];
    for (const k of lireMarques(para)) {
      mot.push(k);
      if (k.c === " ") {
        mots.push(mot);
        mot = [];
      }
    }
    if (mot.length) mots.push(mot);
    let ligne: Ligne = [];
    for (const m of mots) {
      const essai = [...ligne, ...m];
      if (ligne.length && mesure(ctx, chaine(essai).trimEnd(), b, taille) > b.largeur) {
        lignes.push(ligne);
        ligne = [...m];
      } else ligne = essai;
      if (mesure(ctx, chaine(ligne).trimEnd(), b, taille) > b.largeur) throw new Error(`le mot « ${chaine(m).trim()} » ne tient pas en ${b.largeur} px`);
    }
    lignes.push(ligne);
  }
  return lignes.map((l) => {
    const r = [...l];
    while (r.length && r[r.length - 1].c === " ") r.pop();
    return r;
  });
}

/** Écrit une ligne centrée sur `cx`, ses accents dans leur couleur ; soulignée si demandé. */
function ecrire(ctx: SKRSContext2D, ligne: Ligne, b: Bloc, base: number, taille: number) {
  if (!ligne.length) return;
  const s = chaine(ligne);
  const largeur = mesure(ctx, s, b, taille);
  const x0 = b.cx - largeur / 2;
  ctx.save();
  ctx.font = fonte(b, taille);
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  if (b.police === "main") {
    // Penchée comme la sienne, autour de sa ligne de base.
    ctx.translate(x0, base);
    ctx.transform(1, 0, -PENTE_MAIN, 1, 0, 0);
    ctx.fillStyle = b.couleur;
    ctx.fillText(s, 0, 0);
    ctx.restore();
    return;
  }
  // Par morceaux de même couleur.
  let i = 0;
  while (i < ligne.length) {
    let j = i;
    while (j + 1 < ligne.length && ligne[j + 1].a === ligne[i].a) j++;
    const x = x0 + mesure(ctx, s.slice(0, i), b, taille);
    ctx.font = fonte(b, taille);
    ctx.fillStyle = ligne[i].a ? (b.accent ?? b.couleur) : b.couleur;
    ctx.fillText(s.slice(i, j + 1), x, base);
    i = j + 1;
  }
  ctx.restore();
  if (b.souligne) {
    const k = taille / b.taille;
    ctx.fillStyle = b.couleur;
    ctx.fillRect(Math.round(x0), Math.round(base + b.souligne[0] * k), Math.round(largeur), Math.max(2, Math.round(b.souligne[1] * k)));
  }
}

/** Place un bloc dans une langue : ses lignes et leurs lignes de base, à la plus grande taille (100 % à 80 %) qui tient dans ses bornes. */
function placer(ctx: SKRSContext2D, s: Slide, b: Bloc, langue: string, idPost: string) {
  const texte = ((s[langue] ?? {}) as Record<string, string>)[b.id];
  if (!texte) throw new Error(`${langue} : texte « ${b.id} » manquant`);
  for (let k = 1; k >= 0.795; k -= 0.025) {
    const taille = b.taille * k;
    const pas = b.pas * k;
    const lignes = couper(ctx, texte, b, taille);
    const n = lignes.length;
    const base0 = (b.ancre ?? "haut") === "haut" ? b.base : b.base - (n - 1) * pas;
    const haut = base0 - ASC * taille;
    const bas = base0 + (n - 1) * pas + DESC * taille;
    if (haut >= b.min && bas <= b.max) return { lignes, base0, pas, taille };
  }
  throw new Error(`${idPost} ${langue} : le texte « ${b.id} » de la slide ${s.image} ne tient pas entre ${b.min} et ${b.max} px, même réduit à 80 % : raccourcis-le`);
}

/** Rend une slide dans une langue : JPEG à SON format (1080 × 1350 ou 1080 × 1920), sans métadonnées. */
export async function rendreSlide(post: Post, s: Slide, langue: string, qualite = 92): Promise<Buffer> {
  const sienne = await loadImage(join(RACINE, s.image));
  if (sienne.width !== L || ![1350, 1920].includes(sienne.height)) throw new Error(`${s.image} : ${sienne.width} × ${sienne.height}, pas ${L} × 1350 ni ${L} × 1920 (npm run source)`);
  const c = createCanvas(L, sienne.height);
  const ctx = c.getContext("2d");
  ctx.drawImage(sienne, 0, 0);
  const t = (s[langue] ?? {}) as Record<string, string>;
  // D'abord tout effacer (sur SA slide intacte), puis écrire.
  const aEcrire = s.blocs.filter((b) => !(b.garder && t[b.id] === b.garder));
  const zones = [...(s.effacer ?? []), ...aEcrire.map((b) => b.zone)];
  const couleurs = zones.map((z) => fondAutour(ctx, z));
  zones.forEach((z, i) => {
    ctx.fillStyle = couleurs[i];
    ctx.fillRect(z[0], z[1], z[2], z[3]);
  });
  for (const b of aEcrire) {
    const p = placer(ctx, s, b, langue, post.id);
    p.lignes.forEach((l, i) => ecrire(ctx, l, b, p.base0 + i * p.pas, p.taille));
  }
  if (s.logo) {
    const f = join(RACINE, APPLICATION.icone);
    if (!existsSync(f)) throw new Error(`logo d'Artura absent : ${APPLICATION.icone}`);
    const logo: Image = await loadImage(f);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(logo, s.logo.x, s.logo.y, s.logo.taille, s.logo.taille);
  }
  return retirerMetadonnees(c.toBuffer("image/jpeg", qualite));
}
