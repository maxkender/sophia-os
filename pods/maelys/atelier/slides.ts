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
import { ETROIT, POLICE, type NomPolice } from "./polices.ts";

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
  /** Le logo d'Artura (carré `taille`), à la place de l'icône Delesta ; `x`, `y` : sa place exacte sur une slide « photo ». */
  | { type: "logo"; taille: number; avant?: number; x?: number; y?: number }
  /**
   * Un texte incrusté sur sa photo (gabarit « photo ») : `police` (« tiktok » : son texte blanc de l'éditeur de TikTok,
   * « notes », « notes-italique », « notes-gras » : une capture de notes), `taille`, `pas` entre deux lignes, `etroit`
   * (compression horizontale), coupé à `largeur`. `aligne` « centre » : `x` est le milieu des lignes ; « gauche » : leur bord gauche.
   * En hauteur : `cy`, le milieu du bloc (sa ligne du milieu reste en place quand le texte a plus ou moins de lignes),
   * ou `base`, la ligne de base de la première ligne ; sans l'un ni l'autre, il suit l'incrusté précédent (un `pas` plus bas).
   */
  | {
      type: "incruste";
      id: string;
      police: NomPolice;
      taille: number;
      pas: number;
      etroit?: number;
      largeur: number;
      aligne: "centre" | "gauche";
      x: number;
      cy?: number;
      /** Le milieu de SON bloc quand le nôtre est déplacé (un texte plus long) : c'est là que `npm run effacer` retire ses lettres. */
      cy_sien?: number;
      /** Le haut du bloc ne monte jamais au-dessus (le logo d'Artura) : sinon le texte est réduit, jusqu'à 80 %, comme elle réduit ses textes longs. */
      haut_min?: number;
      base?: number;
      couleur?: string;
      /** L'ombre douce de ses textes TikTok. */
      ombre?: boolean;
    }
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
  /**
   * « photo » : ses slides de photos à texte incrusté (4:3, sa taille). La slide est SA photo, dont `npm run effacer`
   * a retiré ses textes, son icône et les marques (`effacer`, sans IA : reconstruction FSR d'OpenCV) dans `fond`, puis
   * nos textes `incruste` posés à leur place.
   */
  gabarit?: "photo";
  /** Sa photo sans ses textes (images/propre/<son post>/<n>.jpg, `npm run effacer`). */
  fond?: string;
  /** Ce que `npm run effacer` retire : `textes`, ses lignes blanches dans ces boîtes [x0, y0, x1, y1] ; `blocs`, des boîtes entières (icône, logo d'une marque) ; `uni` : un fond uni (une capture), repeint de sa couleur. */
  effacer?: { textes?: [number, number, number, number][]; marques?: [number, number, number, number][]; claires?: [number, number, number, number][]; blanc?: [number, number, number, number][]; blocs?: [number, number, number, number][]; uni?: boolean; meilleur?: boolean };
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

function mesure(ctx: SKRSContext2D, s: string, taille: number, etroit: number, police: string = POLICE.texte): number {
  ctx.font = `${taille}px "${police}"`;
  return ctx.measureText(s).width * etroit;
}

/** Coupe le texte en lignes de `largeur` px au plus, mot à mot, comme son appli. */
function couper(ctx: SKRSContext2D, texte: string, taille: number, largeur: number, etroit: number, police: string = POLICE.texte): Ligne[] {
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
      if (ligne.length && mesure(ctx, chaine(essai).trimEnd(), taille, etroit, police) > largeur) {
        lignes.push(ligne);
        ligne = [...m];
      } else ligne = essai;
      if (mesure(ctx, chaine(ligne).trimEnd(), taille, etroit, police) > largeur) throw new Error(`le mot « ${chaine(m).trim()} » ne tient pas en ${largeur} px`);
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
    if (e.type === "incruste") continue; // gabarit « photo » seulement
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
  if (s.gabarit === "photo") return rendrePhoto(post, s, langue, qualite);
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

// ——— Le gabarit « photo » : SA photo sans ses textes, nos textes incrustés à leur place ———

/** Les lignes d'un texte incrusté, placées : x de chaque ligne et ligne de base de la première. */
/** Un bloc plus long que le sien remonte (ou descend) pour rester à 30 px des bords de sa photo. */
let HAUTEUR_PHOTO = Infinity;
function hautBas(base0: number, n: number, e: { taille: number; pas: number; haut_min?: number }): number {
  // Sous le logo : le bloc descend d'abord ; s'il n'a plus la place en bas, il sera réduit (placerIncrustes).
  if (e.haut_min != null && base0 - 0.75 * e.taille < e.haut_min) base0 = e.haut_min + 0.75 * e.taille;
  const haut = base0 - 0.75 * e.taille;
  const bas = base0 + (n - 1) * e.pas + 0.25 * e.taille;
  if (bas > HAUTEUR_PHOTO - 30) base0 -= bas - (HAUTEUR_PHOTO - 30);
  if (base0 - 0.75 * e.taille < 30 && haut >= 30) base0 = 30 + 0.75 * e.taille;
  return base0;
}

export function placerIncrustes(ctx: SKRSContext2D, s: Slide, langue: string, hauteur = Infinity) {
  HAUTEUR_PHOTO = hauteur;
  const t = (s[langue] ?? {}) as Record<string, string>;
  const out: { e: Extract<Element, { type: "incruste" }>; lignes: string[]; base0: number; xs: number[] }[] = [];
  let suite = 0;
  for (const e0 of s.elements) {
    if (e0.type !== "incruste") continue;
    let e = e0;
    if (e0.haut_min != null)
      for (let k = 1; k >= 0.795; k -= 0.025) {
        e = { ...e0, taille: e0.taille * k, pas: e0.pas * k };
        const essai = placerIncrustes(ctx, { ...s, elements: [{ ...e, haut_min: undefined }] }, langue, hauteur)[0];
        const descendu = hautBas(essai.base0, essai.lignes.length, e);
        if (descendu - 0.75 * e.taille >= e0.haut_min - 0.5) break;
      }
    const texte = t[e.id];
    if (!texte) throw new Error(`${langue} : texte « ${e.id} » manquant`);
    const police = POLICE[e.police];
    const etroit = e.etroit ?? 1;
    // Coupure équilibrée, paragraphe par paragraphe : le moins de lignes possible, de longueurs voisines (ses blocs centrés).
    const lignes = texte.split("\n").flatMap((para) => {
      const n = couper(ctx, para, e.taille, e.largeur, etroit, police).length;
      let lo = e.largeur * 0.4, hi = e.largeur;
      for (let k = 0; k < 18; k++) {
        const m = (lo + hi) / 2;
        let ok = false;
        try { ok = couper(ctx, para, e.taille, m, etroit, police).length <= n; } catch { ok = false; }
        if (ok) hi = m; else lo = m;
      }
      return couper(ctx, para, e.taille, hi, etroit, police).map(chaine);
    });
    if (/_/.test(texte)) throw new Error(`${langue} : pas de souligné dans un texte incrusté (« ${e.id} »)`);
    const n = lignes.length;
    const base0 = e.cy != null ? e.cy - ((n - 1) * e.pas) / 2 + 0.365 * e.taille : e.base != null ? e.base : suite + e.pas;
    const xs = lignes.map((l) => (e.aligne === "centre" ? e.x - mesure(ctx, l, e.taille, etroit, police) / 2 : e.x));
    out.push({ e, lignes, base0: hautBas(base0, n, e), xs });
    suite = base0 + (n - 1) * e.pas;
  }
  return out;
}

async function rendrePhoto(post: Post, s: Slide, langue: string, qualite: number): Promise<Buffer> {
  if (!s.fond || !existsSync(join(RACINE, s.fond))) throw new Error(`${post.id} slide ${post.slides.indexOf(s) + 1} : sa photo sans ses textes manque (${s.fond ?? "fond"}) : npm run effacer -- ${post.id}`);
  const fond = await loadImage(join(RACINE, s.fond));
  const c = createCanvas(fond.width, fond.height);
  const ctx = c.getContext("2d");
  ctx.drawImage(fond, 0, 0);
  for (const { e, lignes, base0, xs } of placerIncrustes(ctx, s, langue, fond.height)) {
    const etroit = e.etroit ?? 1;
    if (base0 - 0.75 * e.taille < 20) throw new Error(`${post.id} ${langue} slide ${post.slides.indexOf(s) + 1} : le texte ne tient pas dans la photo, raccourcis-le`);
    lignes.forEach((l, i) => {
      const y = base0 + i * e.pas;
      const larg = mesure(ctx, l, e.taille, etroit, POLICE[e.police]);
      if (xs[i] < 8 || xs[i] + larg > fond.width - 8) throw new Error(`${post.id} ${langue} slide ${post.slides.indexOf(s) + 1} : « ${l} » sort de la photo`);
      ctx.save();
      ctx.translate(xs[i], y);
      ctx.scale(etroit, 1);
      ctx.font = `${e.taille}px "${POLICE[e.police]}"`;
      ctx.textBaseline = "alphabetic";
      if (e.ombre) {
        ctx.shadowColor = "rgba(0, 0, 0, 0.42)";
        ctx.shadowBlur = e.taille * 0.12;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = e.taille * 0.02;
      }
      ctx.fillStyle = e.couleur ?? "#FFFFFF";
      ctx.fillText(l, 0, 0);
      ctx.restore();
    });
  }
  for (const e of s.elements) {
    if (e.type !== "logo") continue;
    if (e.x == null || e.y == null) throw new Error(`${post.id} : le logo d'une slide « photo » a sa place exacte (x, y)`);
    const f = join(RACINE, APPLICATION.icone);
    const logo = await loadImage(f);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(logo, e.x, e.y, e.taille, e.taille);
  }
  return retirerMetadonnees(c.toBuffer("image/jpeg", qualite));
}
