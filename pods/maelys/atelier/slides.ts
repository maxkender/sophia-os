// Le rendu des remakes de @maelys.nrr (Artura).
//
// Sans IA (podz 100 % podz) : on part de SES slides (1080 × 1350,
// images/source/<son post>/<n>.jpg, relevées par `npm run veille` puis
// `npm run source`). Ses listes sont des slides BLANCHES (255, 255, 255) : un
// titre « 1.les bâillements à répétition » et un texte noir (#111) en Arial
// Narrow, alignés à gauche à 107 px, aux mots soulignés ; sur la couverture et
// la dernière slide, une de SES photos (une fille de dos, un livre ouvert).
// Tout le bloc est centré en hauteur (≈ 682 px). On redessine donc la slide
// entière sur son blanc : ses photos recopiées au pixel près depuis sa slide
// (`photo`, `rangee`), ses textes réécrits dans la langue du compte, à ses
// tailles et ses pas mesurés (07/12), le bloc recentré là où était le sien.
// La slide d'appli (`app: true`) est SA slide Delesta : son texte presque mot
// pour mot, Delesta remplacée par Artura, et le LOGO d'Artura (`logo`) à la
// place de l'icône Delesta, même taille, même endroit (jamais une capture).
//
// Ses mesures (Arial Narrow = Arimo × 0,808 à l'horizontale, polices.ts) :
// - titre : 82 px, pas 85,5 ; texte : 48,6 px, pas 52 ; une ligne vide entre
//   ses deux paragraphes (`\n\n`) ;
// - du bas du titre (ligne de base + 0,21 em) au haut du texte (ligne de base
//   − 0,716 em) : 10,5 px ; même écart du titre à la photo de couverture ;
// - soulignés : 3 px d'épaisseur, 6 px sous la ligne de base (`_mots_`) ;
// - couverture : sa photo 460 × 460 à droite (x 510), son sous-titre en bas à
//   gauche, la dernière ligne de base 9 px au-dessus du bas de la photo ;
// - dernière slide : sa photo puis son texte, alignés à x 360, pas 53.
// Un texte qui ne tient pas, même réduit à 80 %, arrête le rendu.

import { createCanvas, loadImage, type Image, type SKRSContext2D } from "@napi-rs/canvas";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { APPLICATION } from "./api.ts";
import { retirerMetadonnees } from "./metadonnees.ts";
import { ETROIT, POLICE } from "./polices.ts";

export const RACINE = join(import.meta.dirname, "..");
export const L = 1080;
export const H = 1350;
/** Son fond : blanc pur (mesuré dans ses coins, 07/12). */
export const FOND = "#FFFFFF";
/** Son encre : un noir à 17 (médiane de ses lettres). */
const ENCRE = "#111111";
/** Hauteurs d'Arimo (en em) : jambage haut d'un « l », jambage bas d'un « p ». */
const ASC = 0.716;
const DESC = 0.21;
/** Ses tailles et ses pas (px). */
export const TAILLES = {
  titre: { taille: 82, pas: 85.5 },
  texte: { taille: 48.6, pas: 52 },
} as const;
/** Du bas d'un élément au haut du suivant (px), mesuré sur ses slides. */
const AVANT = 10.5;
/** Ses soulignés, pour un texte de 48,6 px (mis à l'échelle de la taille). */
const SOULIGNE = { epaisseur: 3, sous: 6 } as const;
/** Le bloc ne sort jamais de cette marge, en haut et en bas (px). */
const MARGE_HAUTE = 70;

export type Box = [number, number, number, number];
export type Element =
  /** Un titre (82 px) : le texte `id` de la langue. */
  | { type: "titre"; id: string; avant?: number; largeur?: number }
  /** Un texte (48,6 px) : `_mots_` soulignés, `\n` retour à la ligne, `\n\n` une ligne vide. */
  | { type: "texte"; id: string; avant?: number; pas?: number; largeur?: number }
  /** Une de SES photos, recopiée de sa slide (`de`, au pixel près), à son x. */
  | { type: "photo"; de: Box; avant?: number }
  /** Le logo d'Artura (carré `taille`), à la place de l'icône Delesta. */
  | { type: "logo"; taille: number; avant?: number }
  /** Sa couverture : sa photo `photo` à son x, et le texte `id` en bas à gauche (dernière ligne de base `marge` px au-dessus du bas de la photo) ; `x` : le bord gauche du texte quand il est à droite de sa photo (ses couvertures à photo à gauche). */
  | { type: "rangee"; photo: Box; id: string; largeur: number; marge: number; avant?: number; x?: number };
export type Slide = {
  /** Sa slide (images/source/<son post>/<n>.jpg) : ses photos en sont recopiées. */
  image: string;
  /** Le bord gauche de ses textes (107 ; 360 sur sa dernière slide). */
  x: number;
  /** Le milieu de son bloc, en hauteur (px). */
  centre: number;
  /** La largeur où ses lignes se coupent (px, depuis `x`). */
  largeur: number;
  elements: Element[];
  /** La slide d'appli : sa slide Delesta, devenue la slide Artura. */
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
const ids = (s: Slide) => s.elements.flatMap((e) => ("id" in e ? [e.id] : []));
/** Les textes d'une slide dans une langue, sans les marques de soulignement. */
export function textesSlide(s: Slide, langue: string): string {
  const t = (s[langue] ?? {}) as Record<string, string>;
  return ids(s)
    .map((i) => (t[i] ?? "").replace(/_/g, ""))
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

// ——— Le texte : lignes, coupures, soulignés ———

type Car = { c: string; u: boolean };
type Ligne = Car[];
const chaine = (l: Ligne) => l.map((k) => k.c).join("");

function lireMarques(t: string): Car[] {
  const out: Car[] = [];
  let u = false;
  for (const c of t) {
    if (c === "_") u = !u;
    else out.push({ c, u });
  }
  if (u) throw new Error(`soulignement non fermé : « ${t} »`);
  return out;
}

function mesure(ctx: SKRSContext2D, s: string, taille: number, etroit: number): number {
  ctx.font = `${taille}px "${POLICE.texte}"`;
  return ctx.measureText(s).width * etroit;
}

/** Coupe le texte en lignes de `largeur` px au plus, mot à mot, comme son appli. */
function couper(ctx: SKRSContext2D, texte: string, taille: number, largeur: number, etroit: number): Ligne[] {
  const lignes: Ligne[] = [];
  for (const para of texte.split("\n")) {
    const cars = lireMarques(para);
    if (!cars.length) {
      lignes.push([]);
      continue;
    }
    // Les mots, chacun avec l'espace qui le suit.
    const mots: Ligne[] = [];
    let mot: Ligne = [];
    for (const k of cars) {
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
      if (ligne.length && mesure(ctx, chaine(essai).trimEnd(), taille, etroit) > largeur) {
        lignes.push(ligne);
        ligne = [...m];
      } else ligne = essai;
      if (mesure(ctx, chaine(ligne).trimEnd(), taille, etroit) > largeur) throw new Error(`le mot « ${chaine(m).trim()} » ne tient pas en ${largeur} px`);
    }
    lignes.push(ligne);
  }
  // Les espaces en bout de ligne ne comptent pas.
  return lignes.map((l) => {
    const r = [...l];
    while (r.length && r[r.length - 1].c === " ") r.pop();
    return r;
  });
}

function ecrire(ctx: SKRSContext2D, ligne: Ligne, x: number, base: number, taille: number, etroit: number) {
  if (!ligne.length) return;
  const s = chaine(ligne);
  ctx.save();
  ctx.translate(x, base);
  ctx.scale(etroit, 1);
  ctx.font = `${taille}px "${POLICE.texte}"`;
  ctx.fillStyle = ENCRE;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(s, 0, 0);
  ctx.restore();
  // Les soulignés : chaque suite de caractères soulignés de la ligne.
  // Ses soulignés gardent 3 px et 6 px, même sous un titre (mesuré le 11/12) ; réduits seulement avec un texte réduit.
  const k = Math.min(1, taille / TAILLES.texte.taille);
  let i = 0;
  while (i < ligne.length) {
    if (!ligne[i].u || ligne[i].c === " ") {
      i++;
      continue;
    }
    let j = i;
    while (j + 1 < ligne.length && ligne[j + 1].u) j++;
    let fin = j;
    while (fin > i && ligne[fin].c === " ") fin--;
    const x0 = x + mesure(ctx, s.slice(0, i), taille, etroit);
    const x1 = x + mesure(ctx, s.slice(0, fin + 1), taille, etroit);
    ctx.fillStyle = ENCRE;
    ctx.fillRect(x0, base + SOULIGNE.sous * k, x1 - x0, SOULIGNE.epaisseur * k);
    i = j + 1;
  }
}

// ——— La mise en page ———

type Place =
  | { type: "texte"; lignes: Ligne[]; taille: number; pas: number; etroit: number; x: number; base0: number }
  | { type: "photo"; de: Box; x: number; y: number }
  | { type: "logo"; taille: number; x: number; y: number };

/** Place les éléments d'une slide dans une langue, réduits de `k`, centrés sur son milieu. */
function placer(ctx: SKRSContext2D, s: Slide, langue: string, k: number): { places: Place[]; haut: number; bas: number } {
  const t = (s[langue] ?? {}) as Record<string, string>;
  const places: Place[] = [];
  let bas = 0;
  let premier = true;
  for (const e of s.elements) {
    const avant = premier ? 0 : (e.avant ?? AVANT) * k;
    premier = false;
    const haut = bas + avant;
    if (e.type === "titre" || e.type === "texte") {
      const m = TAILLES[e.type];
      const taille = m.taille * k;
      const pas = (e.type === "texte" && e.pas ? e.pas : m.pas) * k;
      const texte = t[e.id];
      if (!texte) throw new Error(`${langue} : texte « ${e.id} » manquant`);
      const etroit = ETROIT[e.type];
      const lignes = couper(ctx, texte, taille, e.largeur ?? s.largeur, etroit);
      const base0 = haut + ASC * taille;
      places.push({ type: "texte", lignes, taille, pas, etroit, x: s.x, base0 });
      bas = base0 + (lignes.length - 1) * pas + DESC * taille;
    } else if (e.type === "photo") {
      places.push({ type: "photo", de: e.de, x: e.de[0], y: haut });
      bas = haut + e.de[3];
    } else if (e.type === "logo") {
      places.push({ type: "logo", taille: e.taille, x: s.x, y: haut });
      bas = haut + e.taille;
    } else {
      // Sa couverture : la photo à son x ; le texte en bas à gauche, collé au bas de la photo.
      const [, , , ph] = e.photo;
      places.push({ type: "photo", de: e.photo, x: e.photo[0], y: haut });
      const taille = TAILLES.texte.taille * k;
      const pas = TAILLES.texte.pas * k;
      const texte = t[e.id];
      if (!texte) throw new Error(`${langue} : texte « ${e.id} » manquant`);
      const lignes = couper(ctx, texte, taille, e.largeur, ETROIT.texte);
      const baseN = haut + ph - e.marge;
      const base0 = baseN - (lignes.length - 1) * pas;
      if (base0 - ASC * taille < haut) throw new Error(`${langue} : le texte « ${e.id} » dépasse le haut de sa photo (${lignes.length} lignes)`);
      places.push({ type: "texte", lignes, taille, pas, etroit: ETROIT.texte, x: e.x ?? s.x, base0 });
      bas = haut + ph;
    }
  }
  // Recentré sur son milieu.
  const dy = s.centre - bas / 2;
  for (const p of places) {
    if (p.type === "texte") p.base0 += dy;
    else p.y += dy;
  }
  return { places, haut: dy, bas: bas + dy };
}

/** Rend une slide dans une langue : JPEG 1080 × 1350 sans métadonnées. */
export async function rendreSlide(post: Post, s: Slide, langue: string, qualite = 92): Promise<Buffer> {
  const c = createCanvas(L, H);
  const ctx = c.getContext("2d");
  ctx.fillStyle = FOND;
  ctx.fillRect(0, 0, L, H);
  // La plus grande taille (100 % à 80 %) où le bloc tient dans la slide.
  let mise: ReturnType<typeof placer> | null = null;
  for (let k = 1; k >= 0.795; k -= 0.025) {
    const m = placer(ctx, s, langue, k);
    if (m.haut >= MARGE_HAUTE && m.bas <= H - MARGE_HAUTE) {
      mise = m;
      break;
    }
  }
  if (!mise) throw new Error(`${post.id} ${langue} : la slide ${post.slides.indexOf(s) + 1} ne tient pas, même réduite à 80 % : raccourcis le texte`);
  const sienne = mise.places.some((p) => p.type === "photo") ? await loadImage(join(RACINE, s.image)) : null;
  let logo: Image | null = null;
  for (const p of mise.places) {
    if (p.type === "texte") p.lignes.forEach((l, i) => ecrire(ctx, l, p.x, p.base0 + i * p.pas, p.taille, p.etroit));
    else if (p.type === "photo") {
      const [sx, sy, w, h] = p.de;
      ctx.drawImage(sienne as Image, sx, sy, w, h, Math.round(p.x), Math.round(p.y), w, h);
    } else {
      const f = join(RACINE, APPLICATION.icone);
      if (!existsSync(f)) throw new Error(`logo d'Artura absent : ${APPLICATION.icone}`);
      logo ??= await loadImage(f);
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(logo, Math.round(p.x), Math.round(p.y), p.taille, p.taille);
    }
  }
  return retirerMetadonnees(c.toBuffer("image/jpeg", qualite));
}
