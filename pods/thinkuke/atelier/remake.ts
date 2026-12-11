// Le rendu des remakes de @leah.elizabeth93 (deuxième référence, Adrien 8/12).
//
// Sans IA : on part de SES slides (1080 × 1350, images/source/<son post>/<n>.jpg,
// relevées par `npm run veille`, copiées par `npm run source`). Adrien (8/12) :
// « reprendre mot par mot les posts, juste glisser Artura à la place de là où
// eux ils glissent une ads, changer pas les autres slides, on s'en fout des
// célébrités ». Tout est donc repris : son gabarit (le même que @thinkuke : fond
// blanc, Google Sans Flex, titre numéroté aux mots soulignés, sous-titre, un
// texte à côté d'une photo), SES photos recopiées de sa slide au pixel près
// (célébrités comprises), ses textes réécrits dans la langue du compte. Seule
// sa slide d'appli (`app: true`) change : ses deux captures d'écran et sa phrase
// d'appli deviennent deux œuvres du Met, leurs légendes, la phrase Artura et la
// carte App Store d'Artura (jamais une capture de l'appli).
//
// La mise en page est un flux qui part du haut de sa slide (la première ligne
// de base du titre est à 308 px) : un titre plus long qui passe sur deux lignes
// repousse ce qui suit, comme chez elle.

import { createCanvas, loadImage, type Image, type SKRSContext2D } from "@napi-rs/canvas";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { POLICE } from "./polices.ts";
import { carteArtura, H, L, RACINE } from "./slides.ts";

export { H, L, RACINE };
/** Son fond (mesuré dans ses coins, 8/12) et son encre. */
export const FOND = "#FEFEFE";
const ENCRE = "#111111";
/** Sa photo est recopiée avec 6 px de son fond tout autour (les boîtes mesurées sont à 6 px près). */
const MARGE = 6;

/** Ses tailles et ses pas (px), mesurés sur ses lignes (8/12). */
export const M = {
  titre: { taille: 60, pas: 74 },
  texte: { taille: 40, pas: 49 },
  /** Les légendes au-dessus de ses deux captures. */
  legende: { taille: 32, pas: 40 },
  /** Ligne de base de la première ligne du titre, depuis le haut. */
  base0: 308,
  /** De la dernière ligne de base du titre à celle du sous-titre. */
  titreSous: 81,
  /** De la dernière ligne de base du titre au haut de sa photo (couverture). */
  titrePhoto: 41,
  /** De la dernière ligne de base du sous-titre au haut de la rangée. */
  sousRangee: 53,
  /** Du haut de la rangée à la ligne de base de la première ligne de son texte. */
  rangeeBase: 43,
  /** Soulignés : épaisseur, et distance sous la ligne de base (px, pour 40 px ; mis à l'échelle). */
  souligne: { epaisseur: 3, sous: 7 },
  serrage: 0,
} as const;

export type Box = [number, number, number, number];
export type Bloc =
  /** Le titre (60 px) : le texte `id`. */
  | { type: "titre"; id: string; x?: number; largeur?: number }
  /** Le sous-titre (40 px). */
  | { type: "sous"; id: string; largeur?: number }
  /** Sa couverture : sa photo `de`, recopiée, puis la légende `id` alignée à droite sous elle. */
  | { type: "couverture"; de: Box; id?: string }
  /** Une rangée : sa photo `de` recopiée à son x, et le texte `id` à côté (colonne). */
  | { type: "rangee"; de: Box; id: string; cote: "gauche" | "droite"; largeur?: number }
  /** SA slide d'appli devenue la slide Artura : deux œuvres, leurs légendes, la phrase, la carte App Store. */
  | { type: "artura"; oeuvres: [string, string]; legendes: [string, string]; texte: string };
export type Slide = {
  /** Sa slide (images/source/<son post>/<n>.jpg) : ses photos en sont recopiées. */
  image: string;
  /** Le bord gauche de ses textes (47 ; 95 sur sa couverture). */
  x: number;
  blocs: Bloc[];
  /** La slide d'appli : sa slide, devenue la slide Artura. */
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
  images: Record<string, Provenance>;
  oeuvres?: Record<string, unknown>;
  slides: Slide[];
};

export function lirePost(id: string): Post {
  return JSON.parse(readFileSync(join(RACINE, "posts", `${id}.json`), "utf8")) as Post;
}
export const estSlideApp = (s: Slide) => s.app === true;
const ids = (s: Slide): string[] => s.blocs.flatMap((b) => (b.type === "artura" ? ["c1", "c2", b.texte] : b.id ? [b.id] : []));
const texte = (s: Slide, l: string) => (s[l] ?? {}) as Record<string, string>;
/** Les textes d'une slide dans une langue, sans les marques de soulignement. */
export function textesSlide(s: Slide, l: string): string {
  const t = texte(s, l);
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
      post.slides.every((s) => ids(s).every((i) => typeof texte(s, l)[i] === "string" && texte(s, l)[i].trim() !== "")),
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

function regler(ctx: SKRSContext2D, taille: number) {
  ctx.font = `${taille}px "${POLICE.texte}"`;
  (ctx as unknown as { letterSpacing: string }).letterSpacing = `${(taille * M.serrage).toFixed(2)}px`;
}
const mesure = (ctx: SKRSContext2D, s: string, taille: number) => (regler(ctx, taille), ctx.measureText(s).width);

/** Coupe en lignes de `largeur` px au plus, mot à mot ; `\n` force une ligne. */
function couper(ctx: SKRSContext2D, t: string, taille: number, largeur: number): Ligne[] {
  const lignes: Ligne[] = [];
  for (const para of t.split("\n")) {
    const mots: Ligne[] = [];
    let mot: Ligne = [];
    for (const k of lireMarques(para)) {
      mot.push(k);
      if (k.c === " ") (mots.push(mot), (mot = []));
    }
    if (mot.length) mots.push(mot);
    let ligne: Ligne = [];
    for (const m of mots) {
      const essai = [...ligne, ...m];
      if (ligne.length && mesure(ctx, chaine(essai).trimEnd(), taille) > largeur) (lignes.push(ligne), (ligne = [...m]));
      else ligne = essai;
      if (mesure(ctx, chaine(ligne).trimEnd(), taille) > largeur) throw new Error(`le mot « ${chaine(m).trim()} » ne tient pas en ${largeur} px`);
    }
    lignes.push(ligne);
  }
  return lignes.map((l) => {
    const r = [...l];
    while (r.length && r[r.length - 1].c === " ") r.pop();
    return r;
  });
}

type Align = "gauche" | "centre" | "droite";
function ecrire(ctx: SKRSContext2D, ligne: Ligne, x: number, base: number, taille: number, align: Align = "gauche") {
  if (!ligne.length) return;
  const s = chaine(ligne);
  const w = mesure(ctx, s, taille);
  const x0 = align === "gauche" ? x : align === "centre" ? x - w / 2 : x - w;
  regler(ctx, taille);
  ctx.fillStyle = ENCRE;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(s, x0, base);
  const k = taille / M.texte.taille;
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
    const a = x0 + mesure(ctx, s.slice(0, i), taille);
    const b = x0 + mesure(ctx, s.slice(0, fin + 1), taille);
    ctx.fillStyle = ENCRE;
    ctx.fillRect(a, base + M.souligne.sous * k, b - a, M.souligne.epaisseur * k);
    i = j + 1;
  }
}

// ——— La slide ———

const images = new Map<string, Image>();
async function charger(chemin: string): Promise<Image> {
  const f = join(RACINE, chemin);
  if (!existsSync(f)) throw new Error(`image introuvable : ${chemin}`);
  if (!images.has(f)) images.set(f, await loadImage(f));
  return images.get(f)!;
}

function rectArrondi(ctx: SKRSContext2D, x: number, y: number, l: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + l, y, x + l, y + h, r);
  ctx.arcTo(x + l, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + l, y, r);
  ctx.closePath();
}

/** Une œuvre recadrée en carré (`taille`), coins arrondis, comme ses deux captures. */
async function tuile(ctx: SKRSContext2D, chemin: string, x: number, y: number, taille: number) {
  const im = await charger(chemin);
  const c = Math.min(im.width, im.height);
  ctx.save();
  rectArrondi(ctx, x, y, taille, taille, 42);
  ctx.clip();
  ctx.drawImage(im, (im.width - c) / 2, (im.height - c) / 3, c, c, x, y, taille, taille);
  ctx.restore();
}

export async function rendreSlide(post: Post, s: Slide, langue: string, qualite = 92): Promise<Buffer> {
  const ou = `${post.id} slide ${post.slides.indexOf(s) + 1} (${langue})`;
  const c = createCanvas(L, H);
  const ctx = c.getContext("2d");
  ctx.fillStyle = FOND;
  ctx.fillRect(0, 0, L, H);
  const t = texte(s, langue);
  const sienne = await charger(s.image);
  const lire = (id: string) => {
    const v = t[id];
    if (!v) throw new Error(`${ou} : texte « ${id} » manquant`);
    return v;
  };
  // `base` : la dernière ligne de base posée ; `bas` : le bas du dernier bloc.
  let base = 0;
  let premier = true;
  let bas = 0;
  let sortie = 0;
  for (const b of s.blocs) {
    if (b.type === "titre") {
      const lignes = couper(ctx, lire(b.id), M.titre.taille, b.largeur ?? L - 2 * s.x);
      if (lignes.length > 3) throw new Error(`${ou} : le titre fait ${lignes.length} lignes (3 au plus) : raccourcis`);
      lignes.forEach((l, i) => ecrire(ctx, l, b.x ?? s.x, M.base0 + i * M.titre.pas, M.titre.taille));
      base = M.base0 + (lignes.length - 1) * M.titre.pas;
      bas = base + 0.25 * M.titre.taille;
      premier = false;
    } else if (b.type === "sous") {
      const lignes = couper(ctx, lire(b.id), M.texte.taille, b.largeur ?? L - 2 * s.x);
      if (lignes.length > 3) throw new Error(`${ou} : le sous-titre fait ${lignes.length} lignes (3 au plus) : raccourcis`);
      const b0 = base + M.titreSous;
      lignes.forEach((l, i) => ecrire(ctx, l, s.x, b0 + i * M.texte.pas, M.texte.taille));
      base = b0 + (lignes.length - 1) * M.texte.pas;
      bas = base + 0.25 * M.texte.taille;
    } else if (b.type === "couverture") {
      const [sx, sy, w, h] = b.de;
      const y = Math.round(base + M.titrePhoto);
      ctx.drawImage(sienne, sx - MARGE, sy - MARGE, w + 2 * MARGE, h + 2 * MARGE, sx - MARGE, y - MARGE, w + 2 * MARGE, h + 2 * MARGE);
      if (b.id) {
        const lignes = couper(ctx, lire(b.id), M.texte.taille, w);
        lignes.forEach((l, i) => ecrire(ctx, l, sx + w, y + h + 75 + i * M.texte.pas, M.texte.taille, "droite"));
      }
      bas = y + h;
      base = bas;
    } else if (b.type === "rangee") {
      const [sx, sy, w, h] = b.de;
      const y = Math.round(base + M.sousRangee);
      ctx.drawImage(sienne, sx - MARGE, sy - MARGE, w + 2 * MARGE, h + 2 * MARGE, sx - MARGE, y - MARGE, w + 2 * MARGE, h + 2 * MARGE);
      // La colonne : 22 px entre elle et sa photo, jusqu'au bord de ses textes.
      const x = b.cote === "droite" ? s.x : sx + w + 22;
      const largeur = b.largeur ?? (b.cote === "droite" ? sx - 22 - s.x : L - s.x - x);
      const lignes = couper(ctx, lire(b.id), M.texte.taille, largeur);
      lignes.forEach((l, i) => ecrire(ctx, l, x, y + M.rangeeBase + i * M.texte.pas, M.texte.taille));
      const fin = y + M.rangeeBase + (lignes.length - 1) * M.texte.pas;
      if (fin > y + h) throw new Error(`${ou} : le texte dépasse sa photo (${lignes.length} lignes) : raccourcis`);
      bas = y + h;
      base = bas;
    } else {
      // SA slide d'appli devenue la slide Artura : deux œuvres à la place de ses deux captures.
      const ty = Math.round(base + 108);
      const taille = 300;
      const xs = [205, 575];
      for (const [k, id] of (["c1", "c2"] as const).entries()) {
        await tuile(ctx, b.oeuvres[k], xs[k], ty, taille);
        const lignes = couper(ctx, lire(id), M.legende.taille, 366);
        lignes.forEach((l, i) => ecrire(ctx, l, xs[k] + taille / 2, ty - 20 - (lignes.length - 1 - i) * M.legende.pas, M.legende.taille, "centre"));
      }
      const lignes = couper(ctx, lire(b.texte), M.texte.taille, L - 2 * s.x);
      const b0 = ty + taille + 98;
      lignes.forEach((l, i) => ecrire(ctx, l, s.x, b0 + i * M.texte.pas, M.texte.taille));
      bas = b0 + (lignes.length - 1) * M.texte.pas;
      base = bas;
      await carteArtura(ctx, langue, 4000);
      sortie = 1;
    }
    void premier;
  }
  if (bas > H - 60 && !sortie) throw new Error(`${ou} : la slide ne tient pas (${Math.round(bas)} px) : raccourcis`);
  if (bas > 1100 && sortie) throw new Error(`${ou} : le texte touche la carte App Store (${Math.round(bas)} px) : raccourcis`);
  return retirerMetadonnees(c.toBuffer("image/jpeg", qualite));
}
