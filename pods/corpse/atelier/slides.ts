// Le rendu des remakes de @corpseprize (Sophia ET Artura, une slide par appli).
//
// Sans IA (podz 100 % podz) : on part de SES slides (1080 × 1350,
// images/source/<son post>/<n>.jpg, relevées par `npm run veille` puis
// `npm run source`). Son fond est un blanc cassé uni (250, 250, 250) ; ses
// collages (carnets ouverts, cafés, photos découpées) restent tels quels, au
// pixel près. Seuls ses TEXTES sont effacés (rendus au fond, `efface`) et
// réécrits dans la langue du compte, dans sa mise en page : un titre en
// minuscules (grotesque noire, 88 à 116 px selon la slide), aligné à gauche
// dans la bande libre entre ses deux images, et son sous-titre plus petit
// juste dessous. Le bloc de texte (`bloc`) part de SON premier titre et coule
// ligne à ligne : chaque ligne s'arrête avant ses images (`obstacles`), le
// tout réduit ensemble (jusqu'à `min`) s'il ne tient pas au-dessus de `bas`.
// - `retouches` : une marque, un nom lisible sur ses photos, effacés à la
//   couleur de leur pourtour (`efface`, couleur « auto ») ou floutés (`flou`) ;
// - `decor` : son gribouillis après le dernier mot du titre (la couverture),
//   repris de sa slide et recollé après la dernière ligne, dans chaque langue ;
// - la slide d'appli (`appli`) : SON fond, une de SES images reprise d'un
//   autre de ses posts (`colle`), le titre et le sous-titre de l'appli de la
//   variante, et le LOGO de cette appli avec son nom dessous (jamais une
//   capture de l'appli). Le deck Sophia porte le logo de Sophia, la variante
//   Artura celui d'Artura, à la même position. La variante Artura remplace son
//   image par un VRAI tableau du domaine public (`oeuvre.artura`, le Met,
//   `npm run oeuvre`), posé comme ses photos découpées (Adrien, 02/12).
// Les coordonnées sont celles de sa slide (1080 × 1350), la sortie aussi.
// Un texte qui ne tient pas (même réduit) arrête le rendu.

import { createCanvas, loadImage, type Canvas, type Image } from "@napi-rs/canvas";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { APPLICATIONS, type App } from "./api.ts";
import { retirerMetadonnees } from "./metadonnees.ts";
import { CHIFFRES, FAMILLES, POLICE, type Famille } from "./polices.ts";

export const RACINE = join(import.meta.dirname, "..");
export const L = 1080;
export const H = 1350;
/** Son fond, mesuré dans les coins et entre ses images (02/12). */
export const FOND = "#FAFAFA";
/** Son texte : noir pur. */
const NOIR = "#000000";
/** Hauteurs d'Arimo (en em) : jambage haut d'un « l », jambage bas d'un « p ». */
const ASC = 0.716;
const DESC = 0.21;
/** Marges entre une ligne et une de ses images (à droite, au-dessus et dessous) ; sa marge droite. */
const MARGE_IMAGE = 18;
const MARGE_VERTICALE = 8;
const MARGE_DROITE = 34;

export type Box = [number, number, number, number];
export type Retouche =
  | { type: "efface"; box: Box; couleur?: "auto" | "fond" | string }
  | { type: "flou"; box: Box; rayon?: number; pas?: number }
  /** Ses lettres sombres posées sur un fond clair varié (le bec d'une théière) : seuls les pixels sombres prennent la couleur claire voisine. */
  | { type: "encre"; box: Box; seuil?: number; rose?: number; vert?: number };
/** Une de SES images reprise d'une de ses slides (`de`, provenance dans `images` du post), posée en `a`. */
export type Colle = { de: string; box: Box; a: [number, number]; echelle?: number };
/** Un tableau du domaine public (images/oeuvres/<nom>.jpg, fiche dans `oeuvres` du post), recadré pour remplir `a`, penché de `angle` degrés. */
export type Oeuvre = { de: string; a: Box; angle?: number };
export type Bloc = {
  /** Bord gauche du titre et ligne de base de son premier titre (px). */
  x: number;
  base: number;
  /** Taille (px) et pas des lignes (px) du titre. */
  titre: number;
  pas: number;
  /** Son sous-titre : taille, pas, bord gauche (un peu en retrait chez elle), et l'écart entre la ligne de base du dernier titre et celle du premier sous-titre. */
  sous?: number;
  pasSous?: number;
  xSous?: number;
  ecart?: number;
  /** Ajouté à `ecart` quand le dernier titre a des jambages (son titre à elle n'en avait pas). */
  jambage?: number;
  /** Rien sous cette ligne (le haut de son image du bas, ou le bas de la slide). */
  bas: number;
  /** Bords droits permis, du titre et du sous-titre (défaut : la slide moins sa marge). */
  droite?: number;
  droiteSous?: number;
  /** Réduction permise (défaut 0,72). */
  min?: number;
  /** Son titre en gras (« unique date ideas », « boardgame »). */
  titreGras?: boolean;
  /** Son sous-titre en gras (sa couverture « simple ways to / make life exiting »). */
  sousGras?: boolean;
  /** Le sous-titre ne descend pas sous cette taille quand le bloc se réduit (px). */
  sousMin?: number;
  /** Son surtitre (« step II ») : une ligne fixe au-dessus du titre, à la couleur du titre. */
  sur?: { x: number; base: number; taille: number };
  /** Ses lignes centrées sur la slide (son « step I » : le paragraphe au milieu). */
  centre?: boolean;
  /** Ses listes à puces (○) dans le sous-titre : le bord gauche du texte d'une puce (px). Un paragraphe qui commence par « ○ » est une puce ; un paragraphe vide, un quart de ligne en plus. */
  puce?: number;
  /** Sa police pour ce bloc (gabarit @anngela830 : « montserrat », « script ») ; sinon celle du post, sinon Arimo. */
  police?: Famille;
  /** Son sous-titre justifié (ses paragraphes d'@anngela830), sauf la dernière ligne de chaque paragraphe. */
  justifie?: boolean;
  /** La forme de ses puces : un rond creux (défaut) ou une petite étoile pleine (« pay attention »). */
  formePuce?: "rond" | "etoile";
};
/** Son approche, plus serrée qu'Arimo (mesurée sur ses 18 lignes du 02/12) : en em. */
const APPROCHE = { titre: -0.016, sous: -0.006 } as const;
/** Les lettres qui descendent sous la ligne de base, dans les 7 langues. */
const JAMBAGES = /[gjpqyçşţșțğ,;]/;
export type Decor = { de: Box; ecart: number; dy: number };
export type Textes = { sur?: string; titre: string; sous?: string; blocs?: Textes[] };
export type Slide = {
  /** Une de ses slides (images/source/<son post>/<n>.jpg), ou « fond » pour la slide d'appli. */
  image: string;
  efface?: Box[];
  retouches?: Retouche[];
  colle?: Colle[];
  obstacles: Box[];
  bloc: Bloc;
  /** D'autres blocs posés sur la même slide (ses jours « 01 DE DICIEMBRE » + paragraphe) : leurs textes dans `blocs` des textes. */
  blocs?: Bloc[];
  decor?: Decor;
  /** La slide d'appli : la case du logo. Ses textes : `<langue>: { sophia: Textes, artura: Textes }`. */
  appli?: { box: Box };
  /** La slide d'appli : l'image d'une variante (Artura : un tableau), à la place de `colle`. */
  oeuvre?: Partial<Record<App, Oeuvre>>;
  /** Ses couleurs sur cette slide (son titre change de couleur d'une slide à l'autre), à la place de celles du post. */
  couleurs?: { fond?: string; titre?: string; sous?: string; sur?: string };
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
  /** Les tableaux de la slide d'appli : leur fiche au musée (`npm run oeuvre` la donne). */
  oeuvres?: Record<string, { musee: string; id: string; titre: string; artiste: string; date: string; url: string }>;
  slides: Slide[];
  /** Ses couleurs quand ce ne sont pas celles par défaut (ses posts roses : fond rose pâle, titre rose, sous-titre noir). */
  couleurs?: { fond?: string; titre?: string; sous?: string };
  /** Sa police par défaut pour tout le post (gabarit @anngela830 : « montserrat »). */
  police?: Famille;
  /** Ses chiffres en serif (Liberation Serif) dans le texte sans serif. */
  chiffresSerif?: boolean;
  type_bleo?: "full_test" | "declinaison";
  parent_contenu_id?: string;
};

export function lirePost(id: string): Post {
  return JSON.parse(readFileSync(join(RACINE, "posts", `${id}.json`), "utf8")) as Post;
}
export const estSlideApp = (s: Slide) => !!s.appli;
/** Les textes d'une slide dans une langue, pour la variante d'une appli. */
export function textes(s: Slide, langue: string, app: App = "sophia"): Textes | undefined {
  const t = s[langue] as Record<string, unknown> | undefined;
  if (!t) return undefined;
  return (estSlideApp(s) ? t[app] : t) as Textes | undefined;
}
const complet = (t: Textes | undefined, s: Slide) =>
  !!t && typeof t.titre === "string" && t.titre.trim() !== "" && (s.bloc.sous === undefined || (typeof t.sous === "string" && t.sous.trim() !== "")) &&
  (s.bloc.sur === undefined || (typeof t.sur === "string" && t.sur.trim() !== "")) &&
  (s.blocs ?? []).every((b, i) => !!t.blocs?.[i]?.titre?.trim() && (b.sous === undefined || !!t.blocs?.[i]?.sous?.trim()));
/** Une langue est complète quand le titre, la légende et chaque slide (les deux applis pour la sienne) ont leurs textes. */
export function languesCompletes(post: Post): string[] {
  return Object.keys(post.titre).filter(
    (l) =>
      post.legendes[l] &&
      post.slides.every((s) => (estSlideApp(s) ? (Object.keys(APPLICATIONS) as App[]).every((a) => complet(textes(s, l, a), s)) : complet(textes(s, l), s))),
  );
}
export function textesSlide(s: Slide, langue: string, app: App = "sophia"): string {
  const t = textes(s, langue, app);
  if (!t) return "";
  return [t.sur, t.titre, t.sous, ...(t.blocs ?? []).flatMap((x) => [x.titre, x.sous])].filter(Boolean).join(" — ").replace(/\n/g, " ").replace(/○ ?/g, "");
}
/** Toutes ses images d'un post : ses slides et celles reprises sur la slide d'appli. */
export const imagesPost = (post: Post) => post.slides.flatMap((s) => [...(s.image === "fond" ? [] : [s.image]), ...(s.colle ?? []).map((c) => c.de)]);

// ---------------------------------------------------------------------------

type Ctx = ReturnType<Canvas["getContext"]>;

const cache = new Map<string, Image>();
async function image(chemin: string): Promise<Image> {
  const f = join(RACINE, chemin);
  if (!existsSync(f)) throw new Error(`image introuvable : ${chemin}`);
  if (!cache.has(f)) cache.set(f, await loadImage(f));
  return cache.get(f)!;
}
/** Ses chiffres en serif (posts avec `chiffresSerif`) : posé par rendreSlide. */
let chiffresSerif = false;
/** La police du bloc en cours (posée par mettreEnPage et au dessin) ; null = Arimo. */
let famille: string | null = null;
function police(ctx: Ctx, taille: number, approche = 0, gras = false) {
  const nom = famille ?? (gras ? POLICE.gras : POLICE.texte);
  ctx.font = `${taille}px ${chiffresSerif ? `"${CHIFFRES}", ` : ""}"${nom}"`;
  ctx.letterSpacing = `${famille ? 0 : approche * taille}px`;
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
function dansLaSlide([x, y, l, h]: Box, ou: string) {
  if (x < 0 || y < 0 || l <= 0 || h <= 0 || x + l > L || y + h > H) throw new Error(`${ou} : la zone [${x}, ${y}, ${l}, ${h}] sort de la slide`);
}

// --- Retouches : une marque ou un nom effacés, une photo floutée -----------

/** La couleur médiane du pourtour d'une zone (3 px autour) : le papier, la tasse, le bandeau. */
function couleurPourtour(ctx: Ctx, [x, y, l, h]: Box): string {
  const x0 = Math.max(0, x - 3), y0 = Math.max(0, y - 3);
  const x1 = Math.min(L, x + l + 3), y1 = Math.min(H, y + h + 3);
  const d = ctx.getImageData(x0, y0, x1 - x0, y1 - y0).data;
  const r: number[] = [], g: number[] = [], b: number[] = [];
  for (let yy = y0; yy < y1; yy++)
    for (let xx = x0; xx < x1; xx++) {
      if (xx >= x && xx < x + l && yy >= y && yy < y + h) continue;
      const i = ((yy - y0) * (x1 - x0) + (xx - x0)) * 4;
      r.push(d[i]); g.push(d[i + 1]); b.push(d[i + 2]);
    }
  const med = (a: number[]) => a.sort((p, q) => p - q)[a.length >> 1];
  return `rgb(${med(r)},${med(g)},${med(b)})`;
}
function copie(c: Canvas): Canvas {
  const k = createCanvas(L, H);
  k.getContext("2d").drawImage(c, 0, 0);
  return k;
}
function flouter(c: Canvas, ctx: Ctx, [x, y, l, h]: Box, rayon?: number, pas?: number) {
  if (pas) {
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
    return;
  }
  const avant = copie(c);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, l, h);
  ctx.clip();
  ctx.filter = `blur(${rayon ?? 8}px)`;
  ctx.drawImage(avant, 0, 0);
  ctx.restore();
  ctx.filter = "none";
}

/** Remplace, de proche en proche, chaque pixel sombre (luminance < seuil) par la moyenne de ses voisins clairs. */
const dist = (d: Uint8ClampedArray, i: number, c: number[]) => (d[i] - c[0]) ** 2 + (d[i + 1] - c[1]) ** 2 + (d[i + 2] - c[2]) ** 2;
/** `vert` : efface les pixels dont le vert dépasse le bleu de plus de `vert` (son titre olive posé contre son gribouillis rose), même traitement que `rose`.
 * `rose` : efface aussi les pixels dont le rouge dépasse le vert de plus de `rose` (son texte rose posé sur un motif clair), ses franges vertes ou bleues de JPEG, plus deux pixels autour. */
function effacerEncre(ctx: Ctx, [x, y, l, h]: Box, seuil = 140, rose?: number, vert?: number) {
  const teinte = rose !== undefined || vert !== undefined;
  const m = 4;
  const x0 = Math.max(0, x - m), y0 = Math.max(0, y - m), W = Math.min(L, x + l + m) - x0, Hh = Math.min(H, y + h + m) - y0;
  const img = ctx.getImageData(x0, y0, W, Hh);
  const d = img.data;
  const lum = (i: number) => 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
  const sombre = new Uint8Array(W * Hh);
  for (let yy = y - y0; yy < y - y0 + h; yy++) for (let xx = x - x0; xx < x - x0 + l; xx++) {
    const i = (yy * W + xx) * 4;
    if (lum(i) < seuil || (rose !== undefined && (d[i] - d[i + 1] > rose || d[i] - d[i + 1] < -4 || d[i + 2] - d[i] > 6)) || (vert !== undefined && d[i + 1] - d[i + 2] > vert)) sombre[yy * W + xx] = 1;
  }
  if (teinte) {
    const avant = sombre.slice();
    for (let yy = y - y0; yy < y - y0 + h; yy++) for (let xx = x - x0; xx < x - x0 + l; xx++) {
      if (avant[yy * W + xx]) continue;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (avant[(yy + dy) * W + xx + dx]) sombre[yy * W + xx] = 1;
    }
  }
  const rebouche = sombre.slice();
  if (teinte) {
    // Chaque pixel de lettre reprend le motif d'à côté dans le sens où son trait est le plus court (ses lettres sont fines).
    const src = d.slice();
    for (let k = 0; k < W * Hh; k++) {
      if (!sombre[k]) continue;
      const xx = k % W, yy = (k / W) | 0;
      let a = xx, b = xx; while (a >= 0 && rebouche[yy * W + a]) a--; while (b < W && rebouche[yy * W + b]) b++;
      let c = yy, e = yy; while (c >= 0 && rebouche[c * W + xx]) c--; while (e < Hh && rebouche[e * W + xx]) e++;
      const hOk = a >= 0 && b < W, vOk = c >= 0 && e < Hh;
      if (!hOk && !vOk) continue;
      const horiz = hOk && (!vOk || b - a <= e - c);
      const [i0, i1, t] = horiz ? [(yy * W + a) * 4, (yy * W + b) * 4, (xx - a) / (b - a)] : [(c * W + xx) * 4, (e * W + xx) * 4, (yy - c) / (e - c)];
      for (let q = 0; q < 3; q++) d[k * 4 + q] = src[i0 + q] * (1 - t) + src[i1 + q] * t;
      sombre[k] = 0;
    }
  }
  for (let passe = 0; passe < 80; passe++) {
    const faits: [number, number, number, number][] = [];
    for (let k = 0; k < W * Hh; k++) {
      if (!sombre[k]) continue;
      const xx = k % W, yy = (k / W) | 0;
      let r = 0, g = 0, b = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const X = xx + dx, Y = yy + dy;
        if (X < 0 || Y < 0 || X >= W || Y >= Hh || sombre[Y * W + X]) continue;
        const i = (Y * W + X) * 4; r += d[i]; g += d[i + 1]; b += d[i + 2]; n++;
      }
      if (n) faits.push([k, r / n, g / n, b / n]);
    }
    if (!faits.length) break;
    for (const [k, r, g, b] of faits) { d[k * 4] = r; d[k * 4 + 1] = g; d[k * 4 + 2] = b; sombre[k] = 0; }
  }
  if (teinte) {
    // Son motif n'a que deux couleurs (son fond, le blanc de son motif) : chaque pixel rebouché prend la plus proche, sans le grain gris.
    let c: number[][] = [[0, 0, 0], [255, 255, 255]];
    for (let it = 0; it < 8; it++) {
      const somme = [[0, 0, 0, 0], [0, 0, 0, 0]];
      for (let k = 0; k < W * Hh; k++) {
        if (rebouche[k]) continue;
        const i = k * 4, j = dist(d, i, c[0]) <= dist(d, i, c[1]) ? 0 : 1;
        for (let q = 0; q < 3; q++) somme[j][q] += d[i + q];
        somme[j][3]++;
      }
      c = somme.map((t, j) => (t[3] ? t.slice(0, 3).map((v) => v / t[3]) : c[j]));
    }
    for (let k = 0; k < W * Hh; k++) {
      if (!rebouche[k]) continue;
      const i = k * 4, j = dist(d, i, c[0]) <= dist(d, i, c[1]) ? 0 : 1;
      for (let q = 0; q < 3; q++) d[i + q] = c[j][q];
    }
  }
  ctx.putImageData(img, x0, y0);
}

// --- Le bloc de texte : titre puis sous-titre, qui coulent entre ses images --

type Ligne = { texte: string; taille: number; base: number; x: number; approche: number; gras?: boolean; puce?: boolean; famille?: string | null; justif?: number };
/** Sa puce : un rond creux, de 0,38 em, centré 0,385 em au-dessus de la ligne de base, 0,83 em avant le texte (mesuré sur ses 3 listes). */
const ETOILE = { avant: 0.49, haut: 0.33, rayon: 0.1 } as const;
const PUCE = { diametre: 0.38, haut: 0.385, avant: 0.83, trait: 0.045 } as const;
/** La largeur libre d'une ligne qui part de `x` et occupe [haut, bas] : jusqu'à la première de ses images à droite. */
function largeurLibre(s: Slide, x: number, haut: number, bas: number, sous = false): number {
  let droite = (sous ? s.bloc.droiteSous : s.bloc.droite) ?? L - MARGE_DROITE;
  for (const [ox, oy, ol, oh] of s.obstacles) {
    if (oy >= bas + MARGE_VERTICALE || oy + oh <= haut - MARGE_VERTICALE) continue;
    if (ox + ol <= x) continue;
    droite = Math.min(droite, ox - MARGE_IMAGE);
  }
  return droite - x;
}
/** Coupe un paragraphe ligne à ligne, chaque ligne à SA largeur libre ; `null` si un mot seul ne tient pas. */
function couler(ctx: Ctx, s: Slide, para: string, taille: number, approche: number, x: number, base0: number, pas: number, sous = false): Ligne[] | null {
  const out: Ligne[] = [];
  let base = base0;
  let cur = "";
  const max = () => largeurLibre(s, x, base - ASC * taille, base + DESC * taille, sous);
  const ligne = (texte: string): Ligne => ({ texte, taille, base, x, approche, famille, justif: max() });
  for (const mot of para.split(" ").filter(Boolean)) {
    const essai = cur ? `${cur} ${mot}` : mot;
    if (ctx.measureText(essai).width <= max()) {
      cur = essai;
      continue;
    }
    if (!cur) return null;
    out.push(ligne(cur));
    base += pas;
    cur = mot;
    if (ctx.measureText(cur).width > max()) return null;
  }
  if (cur) out.push(ligne(cur));
  return out;
}
function mettreEnPage(ctx: Ctx, s: Slide, t: Textes, ou: string, defaut?: Famille): { lignes: Ligne[]; k: number; nTitre: number } {
  const b = s.bloc;
  const f = b.police ?? defaut;
  famille = f ? FAMILLES[f] : null;
  const min = b.min ?? 0.72;
  for (let k = 1; k >= min - 1e-9; k -= 0.01) {
    const tt = b.titre * k;
    police(ctx, tt, APPROCHE.titre, b.titreGras);
    // Réduit, le bloc garde le haut de son premier titre.
    let base = b.base - ASC * b.titre * (1 - k);
    const lignes: Ligne[] = [];
    let ok = true;
    for (const para of t.titre.split("\n")) {
      const ls = couler(ctx, s, para, tt, APPROCHE.titre, b.x, base, b.pas * k);
      if (!ls) { ok = false; break; }
      if (b.titreGras) for (const l of ls) l.gras = true;
      for (const l of ls) l.justif = undefined;
      lignes.push(...ls);
      base = (ls.at(-1)?.base ?? base) + b.pas * k;
    }
    if (!ok) continue;
    const nTitre = lignes.length;
    // Son gribouillis suit le dernier titre : le bloc se réduit jusqu'à ce qu'il tienne aussi.
    if (s.decor) {
      const der = lignes[nTitre - 1];
      police(ctx, der.taille, der.approche, der.gras);
      const gx = der.x + ctx.measureText(der.texte).width + s.decor.ecart * k;
      const gy = der.base + s.decor.dy * k;
      if (gx + s.decor.de[2] > largeurLibre(s, b.x, gy, gy + s.decor.de[3]) + b.x) continue;
    }
    if (t.sous && b.sous) {
      const ks = Math.max(k, (b.sousMin ?? 0) / b.sous);
      const ts = b.sous * ks;
      const pasS = (b.pasSous ?? b.sous) * ks;
      police(ctx, ts, APPROCHE.sous);
      // Son écart est mesuré sur SES titres ; un dernier titre à jambages (g, p, y, ç, ș…) pousse le sous-titre de `jambage`.
      // Seuls comptent les jambages au-dessus du sous-titre (à droite de son retrait).
      const der = lignes[nTitre - 1];
      police(ctx, der.taille, der.approche, der.gras);
      const xs = b.xSous ?? b.x;
      const sousLeJambage = [...der.texte].some(
        (ch, i) => JAMBAGES.test(ch) && der.x + ctx.measureText(der.texte.slice(0, i + 1)).width > xs,
      );
      police(ctx, ts, APPROCHE.sous, b.sousGras);
      const jambage = sousLeJambage ? (b.jambage ?? 0) : 0;
      // Un sous-titre gardé plus grand que le bloc réduit (`sousMin`) descend d'autant que sa hauteur en plus.
      let bs = lignes[nTitre - 1].base + ((b.ecart ?? b.sous * 1.3) + jambage) * k + (ks - k) * ASC * b.sous;
      for (const p of t.sous.split("\n")) {
        if (!p.trim()) { bs += pasS * 0.25; continue; }
        const puce = b.puce !== undefined && p.startsWith("○");
        // Une ligne qui commence par deux espaces continue la puce d'au-dessus (sa coupure à elle).
        const suite = b.puce !== undefined && p.startsWith("  ");
        const para = puce ? p.replace(/^○\s*/, "") : p.trim();
        const ls = couler(ctx, s, para, ts, APPROCHE.sous, puce || suite ? b.puce! : (b.xSous ?? b.x), bs, pasS, true);
        if (!ls) { ok = false; break; }
        if (puce && ls[0]) ls[0].puce = true;
        if (b.sousGras) for (const l of ls) l.gras = true;
        // Justifié : toutes les lignes du paragraphe sauf la dernière.
        for (const [j, l] of ls.entries()) if (!b.justifie || j === ls.length - 1) l.justif = undefined;
        lignes.push(...ls);
        bs = (ls.at(-1)?.base ?? bs) + pasS;
      }
      if (!ok) continue;
    }
    const fin = lignes.at(-1)!;
    if (fin.base + DESC * fin.taille > b.bas) continue;
    if (b.centre)
      for (const l of lignes) {
        police(ctx, l.taille, l.approche, l.gras);
        l.x = (L - ctx.measureText(l.texte).width) / 2;
      }
    if (b.sur) {
      if (!t.sur?.trim()) throw new Error(`${ou} : son surtitre manque`);
      police(ctx, b.sur.taille, APPROCHE.titre);
      const w = ctx.measureText(t.sur).width;
      if (b.sur.x + w > largeurLibre(s, b.sur.x, b.sur.base - ASC * b.sur.taille, b.sur.base + DESC * b.sur.taille) + b.sur.x)
        throw new Error(`${ou} : son surtitre « ${t.sur} » ne tient pas`);
      lignes.unshift({ texte: t.sur, taille: b.sur.taille, base: b.sur.base, x: b.sur.x, approche: APPROCHE.titre, famille });
      return { lignes, k, nTitre: nTitre + 1 };
    }
    return { lignes, k, nTitre };
  }
  throw new Error(`${ou} : « ${t.titre.replace(/\n/g, " ")}${t.sous ? ` / ${t.sous.replace(/\n/g, " ")}` : ""} » ne tient pas entre ses images, même réduit à ${Math.round(min * 100)} %`);
}

// --- La case de l'appli : son logo et son nom ----------------------------

async function caseAppli(ctx: Ctx, [x, y, l, h]: Box, app: App) {
  const a = APPLICATIONS[app];
  const nomT = 50;
  const lg = Math.min(l, h - nomT * 1.9);
  const lx = x + (l - lg) / 2;
  const ly = y;
  const icone = await image(a.icone);
  // Son icône d'appli posée comme ses photos découpées : légèrement penchée, ombre douce.
  ctx.save();
  ctx.translate(lx + lg / 2, ly + lg / 2);
  ctx.rotate((-3 * Math.PI) / 180);
  ctx.translate(-lg / 2, -lg / 2);
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.22)";
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 12;
  rectArrondi(ctx, 0, 0, lg, lg, lg * 0.225);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.restore();
  rectArrondi(ctx, 0, 0, lg, lg, lg * 0.225);
  ctx.clip();
  // L'icône d'Artura a ses coins transparents et un liseré : on la prend un peu en dedans.
  const inset = app === "artura" ? Math.round(icone.width * 0.045) : 0;
  ctx.drawImage(icone, inset, inset, icone.width - 2 * inset, icone.height - 2 * inset, 0, 0, lg, lg);
  ctx.restore();
  police(ctx, nomT);
  ctx.fillStyle = NOIR;
  const nw = ctx.measureText(a.nom).width;
  ctx.fillText(a.nom, x + l / 2 - nw / 2, ly + lg + nomT * 1.55);
}

/** Un tableau posé comme ses photos découpées : recadré au centre pour remplir sa case, un peu penché, ombre douce. */
async function poserOeuvre(ctx: Ctx, o: Oeuvre) {
  const im = await image(o.de);
  const [x, y, l, h] = o.a;
  const k = Math.max(l / im.width, h / im.height);
  const sl = l / k;
  const sh = h / k;
  ctx.save();
  ctx.translate(x + l / 2, y + h / 2);
  ctx.rotate(((o.angle ?? 2) * Math.PI) / 180);
  ctx.shadowColor = "rgba(0,0,0,0.25)";
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(-l / 2, -h / 2, l, h);
  ctx.shadowColor = "transparent";
  ctx.drawImage(im, (im.width - sl) / 2, (im.height - sh) / 2, sl, sh, -l / 2, -h / 2, l, h);
  ctx.restore();
}

// ---------------------------------------------------------------------------

export async function rendreSlide(post: Post, s: Slide, langue: string, app: App = "sophia", qualite = 92): Promise<Buffer> {
  const n = post.slides.indexOf(s) + 1;
  const ou = `${post.id} ${langue}${estSlideApp(s) ? ` ${app}` : ""} #${n}`;
  const c = createCanvas(L, H);
  const ctx = c.getContext("2d");
  chiffresSerif = !!post.chiffresSerif;
  const couleurs = { ...post.couleurs, ...s.couleurs };
  const fond = couleurs.fond ?? FOND;
  if (s.image === "fond") {
    if (!estSlideApp(s)) throw new Error(`${ou} : « fond » est réservé à la slide d'appli`);
    ctx.fillStyle = fond;
    ctx.fillRect(0, 0, L, H);
  } else {
    const src = await image(s.image);
    if (src.width !== L || src.height !== H) throw new Error(`${ou} : ${s.image} fait ${src.width} × ${src.height}, ses slides font ${L} × ${H} (npm run source les y ramène)`);
    ctx.drawImage(src, 0, 0);
  }
  // Son gribouillis, pris avant d'effacer ses textes.
  let decor: Canvas | null = null;
  if (s.decor) {
    const [dx, dy, dl, dh] = s.decor.de;
    dansLaSlide(s.decor.de, `${ou} decor`);
    decor = createCanvas(dl, dh);
    decor.getContext("2d").drawImage(c, dx, dy, dl, dh, 0, 0, dl, dh);
  }
  for (const r of s.retouches ?? []) {
    dansLaSlide(r.box, `${ou} ${r.type}`);
    if (r.type === "flou") flouter(c, ctx, r.box, r.rayon, r.pas);
    else if (r.type === "encre") effacerEncre(ctx, r.box, r.seuil, r.rose, r.vert);
    else {
      ctx.fillStyle = !r.couleur || r.couleur === "auto" ? couleurPourtour(ctx, r.box) : r.couleur === "fond" ? fond : r.couleur;
      ctx.fillRect(...r.box);
    }
  }
  for (const e of s.efface ?? []) {
    dansLaSlide(e, `${ou} efface`);
    ctx.fillStyle = fond;
    ctx.fillRect(...e);
  }
  const oeuvre = s.oeuvre?.[app];
  if (oeuvre) {
    dansLaSlide(oeuvre.a, `${ou} oeuvre`);
    await poserOeuvre(ctx, oeuvre);
  }
  for (const k of oeuvre ? [] : (s.colle ?? [])) {
    dansLaSlide(k.box, `${ou} colle`);
    const im = await image(k.de);
    const e = k.echelle ?? 1;
    const [bx, by, bl, bh] = k.box;
    ctx.drawImage(im, bx, by, bl, bh, k.a[0], k.a[1], bl * e, bh * e);
  }
  if (s.appli) {
    dansLaSlide(s.appli.box, `${ou} appli`);
    await caseAppli(ctx, s.appli.box, app);
  }
  const t = textes(s, langue, app);
  if (!t || !t.titre?.trim()) throw new Error(`${ou} : textes manquants`);
  const { lignes, k, nTitre } = mettreEnPage(ctx, s, t, ou, post.police);
  const dessiner = (lignes: Ligne[], nTitre: number, bloc: Bloc) => {
  for (const [i, ln] of lignes.entries()) {
    ctx.fillStyle = i === 0 && bloc.sur && couleurs.sur ? couleurs.sur : i < nTitre ? (couleurs.titre ?? NOIR) : (couleurs.sous ?? NOIR);
    famille = ln.famille ?? null;
    police(ctx, ln.taille, ln.approche, ln.gras);
    if (ln.justif && ln.texte.includes(" ")) {
      // Justifié : l'espace en trop réparti entre les mots, jusqu'au bord libre de la ligne.
      const mots = ln.texte.split(" ");
      const larg = mots.reduce((a, m) => a + ctx.measureText(m).width, 0);
      const pasMot = (ln.justif - larg) / (mots.length - 1);
      let x = ln.x;
      for (const m of mots) { ctx.fillText(m, x, ln.base); x += ctx.measureText(m).width + pasMot; }
    } else ctx.fillText(ln.texte, ln.x, ln.base);
    if (ln.puce && bloc.formePuce === "etoile") {
      // Son étoile : 5 branches, centrée 0,33 em au-dessus de la ligne de base, 0,49 em avant le texte, rayon 0,1 em.
      const cx = ln.x - ETOILE.avant * ln.taille, cy = ln.base - ETOILE.haut * ln.taille;
      const R = ETOILE.rayon * ln.taille, r = R * 0.45;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const d = i % 2 ? r : R;
        ctx.lineTo(cx + d * Math.cos(a), cy + d * Math.sin(a));
      }
      ctx.closePath();
      ctx.fill();
    } else if (ln.puce) {
      ctx.strokeStyle = ctx.fillStyle as string;
      ctx.lineWidth = PUCE.trait * ln.taille;
      ctx.beginPath();
      ctx.arc(ln.x - PUCE.avant * ln.taille, ln.base - PUCE.haut * ln.taille, (PUCE.diametre * ln.taille - ctx.lineWidth) / 2, 0, 2 * Math.PI);
      ctx.stroke();
    }
  }
  };
  dessiner(lignes, nTitre, s.bloc);
  for (const [n2, b2] of (s.blocs ?? []).entries()) {
    const t2 = t.blocs?.[n2];
    if (!t2?.titre?.trim()) throw new Error(`${ou} : textes du bloc ${n2 + 2} manquants`);
    const r2 = mettreEnPage(ctx, { ...s, bloc: b2, decor: undefined }, t2, `${ou} bloc ${n2 + 2}`, post.police);
    dessiner(r2.lignes, r2.nTitre, b2);
  }
  famille = lignes[0]?.famille ?? null;
  if (decor && s.decor) {
    const der = lignes[nTitre - 1];
    police(ctx, der.taille, der.approche, der.gras);
    const fin = der.x + ctx.measureText(der.texte).width;
    const gx = Math.round(fin + s.decor.ecart * k);
    const gy = Math.round(der.base + s.decor.dy * k);
    const [, , dl, dh] = s.decor.de;
    if (gx + dl > largeurLibre(s, s.bloc.x, gy, gy + dh) + s.bloc.x) throw new Error(`${ou} : son gribouillis ne tient plus après « ${der.texte} »`);
    ctx.drawImage(decor, gx, gy);
  }
  famille = null;
  return retirerMetadonnees(c.toBuffer("image/jpeg", qualite));
}
