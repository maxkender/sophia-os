// Le rendu des remakes de @petalsofemily (Artura seule, sans logo).
//
// Sans IA (podz 100 % podz) : on part de SES slides (3:4, ramenées à
// 1080 × 1440 : images/source/<son post>/<n>.jpg, relevées par `npm run
// veille` puis `npm run source`). Son fond est un blanc pur ; ses collages
// (photos d'objets, d'œuvres, dessins découpés) restent tels quels, au pixel
// près. Seuls ses TEXTES sont effacés (rendus au fond, `efface`) et réécrits
// dans la langue du compte, dans SA mise en page : des blocs (`blocs`) posés à
// SA place (bord gauche, ligne de base, taille, pas, largeur où ses lignes se
// coupent), en Arimo (métrique d'Arial, sa police), gras pour ses titres. Un
// bloc peut suivre le précédent (`apres` + `ecart`) : un titre plus long dans
// une langue pousse son texte d'autant. Un texte qui touche une de ses images
// (`obstacles`) ou sort de la slide se réduit (jusqu'à `min`), sinon le rendu
// s'arrête.
// - `_mots_` : soulignés, comme les siens (ses posts récents) ;
// - `retouches` : une marque, un nom lisible sur ses photos, effacés à la
//   couleur de leur pourtour (`efface`, couleur « auto ») ou floutés (`flou`) ;
// - la slide d'appli (`app: true`) : SON point Purpose Journal devenu le point
//   Artura, à la même position. Sa photo de ce point (ou sa capture de l'app,
//   effacée) laisse la place à un VRAI tableau du domaine public (`oeuvre`,
//   le Met, `npm run oeuvre`), posé droit comme ses photos. Jamais de logo ni
//   de capture de l'appli (Adrien, 08/12 : « sans logo artura »).
// Ses posts sur photo pleine page (15/12 : « the power of being unbothered »,
// « rules of emotional sobriety », « the art of not needing them back ») : son
// texte blanc en TikTok Sans (le texte « Classique » de TikTok) est effacé sur
// sa photo (`effaceBlanc` : ses lettres, plus claires que la photo, élargies,
// refaites par retouche par exemples, `retouche.ts`, aucun modèle), puis
// réécrit en blanc (`couleur`) dans sa police (`police: "tiktok"`).
// Les coordonnées sont celles de sa slide (1080 × 1440), la sortie aussi.

import { createCanvas, loadImage, type Canvas, type Image } from "@napi-rs/canvas";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { POLICE } from "./polices.ts";
import { inpainter } from "./retouche.ts";

export const RACINE = join(import.meta.dirname, "..");
export const L = 1080;
export const H = 1440;
/** Son fond : blanc pur (mesuré dans ses coins et entre ses images, 08/12). */
export const FOND = "#FFFFFF";
const NOIR = "#000000";
/** Hauteurs d'Arimo (en em) : jambage haut d'un « l », jambage bas d'un « p ». */
const ASC = 0.716;
const DESC = 0.21;
/** Écart minimal entre un texte et une de ses images (px). */
const MARGE_IMAGE = 14;

export type Box = [number, number, number, number];
export type Retouche =
  | { type: "efface"; box: Box; couleur?: "auto" | "fond" | string }
  | { type: "flou"; box: Box; rayon?: number; pas?: number };
/** Une de SES images reprise d'une de ses slides (`de`, provenance dans `images` du post), posée en `a`. */
export type Colle = { de: string; box: Box; a: [number, number]; echelle?: number };
/** Un tableau du domaine public (images/oeuvres/<nom>.jpg, fiche dans `oeuvres` du post), recadré pour remplir `a`. `cadrage` : 0 à 1, où garder le tableau quand on le recadre (0,5 : le centre). */
export type Oeuvre = { de: string; a: Box; cadrage?: [number, number]; rogne?: number; voile?: number };
export type Bloc = {
  /** L'id du texte dans les langues de la slide (`t`, `c`…). */
  id: string;
  /** Bord gauche (ou centre si `align: "centre"`) et ligne de base de sa première ligne (px). */
  x: number;
  base?: number;
  /** Ou : suit le bloc `apres`, sa première ligne de base `ecart` px sous la dernière de celui-ci. */
  apres?: string;
  ecart?: number;
  /** Taille (px), pas des lignes (px), largeur où ses lignes se coupent (px). */
  taille: number;
  pas: number;
  largeur: number;
  gras?: boolean;
  align?: "gauche" | "centre";
  /** Son approche (en em), mesurée sur ses lignes : son texte est plus serré qu'Arimo. */
  approche?: number;
  /** Réduction permise (défaut 0,82). */
  min?: number;
  /** Ses lignes à elle : on ne coupe qu'aux \n, et le bloc rétrécit jusqu'à ce que chaque ligne tienne. */
  lignesFixes?: boolean;
  /** Une de SES légendes, posée à sa place exacte sous sa photo (souvent à moins de 14 px d'elle) : pas de contrôle contre ses images, seulement contre les autres textes et les bords. Sa largeur borne la traduction. */
  libre?: boolean;
  /** Sa police étroite (Arial Narrow chez certains modèles) : Arimo resserré à l'horizontale par ce facteur (0,82 : celui d'Arial Narrow). */
  etroit?: number;
  /** Son soulignement, en em : écart sous la ligne de base et épaisseur (défaut [0,11 ; 0,055]). */
  souligne?: [number, number];
  /** Sa police : Arimo (défaut), Arimo Medium (`medium`, ses titres en Helvetica Medium) ou Archivo Narrow (`archivo`, ses posts en grotesque étroite ; le grec en Fira Sans Condensed). */
  police?: "arimo" | "archivo" | "medium" | "tiktok" | "tiktokDemi";
  /** Sa couleur (défaut noir ; blanc sur ses photos pleine page). */
  couleur?: string;
};
export type Slide = {
  /** Une de ses slides (images/source/<son post>/<n>.jpg). */
  image: string;
  efface?: Box[];
  /** Ses textes blancs sur sa photo : seules leurs lettres (plus claires que `seuilBlanc`, défaut 200), élargies, sont refaites à partir de la photo autour. */
  effaceBlanc?: Box[];
  seuilBlanc?: number;
  /** Ses textes noirs sur sa photo (un ciel clair) : les pixels plus sombres que `seuilNoir` (défaut 80), même retouche. */
  effaceNoir?: Box[];
  seuilNoir?: number;
  retouches?: Retouche[];
  colle?: Colle[];
  oeuvre?: Oeuvre;
  /** Ses images que nos textes ne touchent jamais. */
  obstacles: Box[];
  blocs: Bloc[];
  /** La slide Artura (SON point Purpose Journal). */
  app?: boolean;
  /** Rien sous cette ligne (défaut : la slide moins 60 px). */
  bas?: number;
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
  /** Les tableaux de la slide Artura : leur fiche au musée (`npm run oeuvre` la donne). */
  oeuvres?: Record<string, { musee: string; id: string; titre: string; artiste: string; date: string; url: string }>;
  slides: Slide[];
  type_bleo?: "full_test" | "declinaison";
  parent_contenu_id?: string;
};

export function lirePost(id: string): Post {
  return JSON.parse(readFileSync(join(RACINE, "posts", `${id}.json`), "utf8")) as Post;
}
export const estSlideApp = (s: Slide) => !!s.app;
export function textes(s: Slide, langue: string): Record<string, string> | undefined {
  return s[langue] as Record<string, string> | undefined;
}
/** Une langue est complète quand le titre, la légende et chaque bloc de chaque slide ont leur texte. */
export function languesCompletes(post: Post): string[] {
  return Object.keys(post.titre).filter(
    (l) => post.legendes[l] && post.slides.every((s) => s.blocs.every((b) => typeof textes(s, l)?.[b.id] === "string" && textes(s, l)![b.id].trim() !== "")),
  );
}
export function textesSlide(s: Slide, langue: string): string {
  const t = textes(s, langue);
  if (!t) return "";
  return s.blocs.map((b) => t[b.id] ?? "").join(" — ").replace(/\n/g, " ").replace(/_/g, "");
}
export const imagesPost = (post: Post) => post.slides.flatMap((s) => [s.image, ...(s.colle ?? []).map((c) => c.de)]);

// ---------------------------------------------------------------------------

type Ctx = ReturnType<Canvas["getContext"]>;

const cache = new Map<string, Image>();
async function image(chemin: string): Promise<Image> {
  const f = join(RACINE, chemin);
  if (!existsSync(f)) throw new Error(`image introuvable : ${chemin}`);
  if (!cache.has(f)) cache.set(f, await loadImage(f));
  return cache.get(f)!;
}
/** Le resserrement horizontal de la police en cours (1 : Arimo tel quel). */
let etroit = 1;
function police(ctx: Ctx, taille: number, approche = 0, gras = false, et = 1, famille: Bloc["police"] = "arimo") {
  ctx.font =
    famille === "archivo" ? `${taille}px "${POLICE.archivo}", "${POLICE.archivoGrec}"`
    : famille === "medium" ? `${taille}px "${POLICE.medium}"`
    : famille === "tiktok" ? `${taille}px "${POLICE.tiktok}"`
    : famille === "tiktokDemi" ? `${taille}px "${POLICE.tiktokDemi}"`
    : `${taille}px "${gras ? POLICE.gras : POLICE.texte}"`;
  ctx.letterSpacing = `${approche * taille}px`;
  etroit = et;
}
/** Largeur d'un texte dans la police en cours, resserrement compris. */
const largeur = (ctx: Ctx, t: string) => ctx.measureText(t).width * etroit;
function dansLaSlide([x, y, l, h]: Box, ou: string) {
  if (x < 0 || y < 0 || l <= 0 || h <= 0 || x + l > L || y + h > H) throw new Error(`${ou} : la zone [${x}, ${y}, ${l}, ${h}] sort de la slide`);
}

// --- Retouches : une marque ou un nom effacés, une photo floutée -----------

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
  const avant = createCanvas(L, H);
  avant.getContext("2d").drawImage(c, 0, 0);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, l, h);
  ctx.clip();
  ctx.filter = `blur(${rayon ?? 8}px)`;
  ctx.drawImage(avant, 0, 0);
  ctx.restore();
  ctx.filter = "none";
}

const RETOUCHEES = new Map<string, ReturnType<Ctx["getImageData"]>>();
/** Ses lettres blanches sur sa photo : masque des pixels clairs de la zone, élargi de 4 px (leur liseré), refait par exemples pris autour (marge de 90 px). */
function effacerBlanc(ctx: Ctx, [x, y, l, h]: Box, seuil: number, sombre = false) {
  const M = 90;
  const X = Math.max(0, x - M), Y = Math.max(0, y - M);
  const W = Math.min(L, x + l + M) - X, Hh = Math.min(H, y + h + M) - Y;
  const img = ctx.getImageData(X, Y, W, Hh);
  const d = img.data;
  const masque = new Uint8Array(W * Hh);
  for (let j = y - Y; j < y - Y + h; j++)
    for (let i = x - X; i < x - X + l; i++) {
      const k = (j * W + i) * 4;
      const lu = 0.299 * d[k] + 0.587 * d[k + 1] + 0.114 * d[k + 2];
      if (sombre ? lu < seuil : lu > seuil && Math.min(d[k], d[k + 1], d[k + 2]) > seuil - 40) masque[j * W + i] = 1;
    }
  for (let pass = 0; pass < 4; pass++) {
    const avant = masque.slice();
    for (let j = 1; j < Hh - 1; j++)
      for (let i = 1; i < W - 1; i++)
        if (!avant[j * W + i] && (avant[j * W + i - 1] || avant[j * W + i + 1] || avant[(j - 1) * W + i] || avant[(j + 1) * W + i])) masque[j * W + i] = 1;
  }
  inpainter(d, masque, W, Hh);
  ctx.putImageData(img, X, Y);
}

// --- Les blocs de texte ------------------------------------------------------

/** Un mot et s'il est souligné (`_mots_` chez elle). */
type Mot = { m: string; sl: boolean };
type Ligne = { mots: Mot[]; base: number };
type Pose = { bloc: Bloc; k: number; lignes: Ligne[]; x: number };

function mots(para: string): Mot[] {
  const out: Mot[] = [];
  let sl = false;
  for (const brut of para.split(" ").filter(Boolean)) {
    let m = brut;
    const ouvre = m.startsWith("_");
    if (ouvre) { sl = true; m = m.slice(1); }
    const ferme = /_[^\p{L}\p{N}]*$/u.test(m);
    if (ferme) m = m.replace(/_([^\p{L}\p{N}]*)$/u, "$1");
    out.push({ m, sl });
    if (ferme) sl = false;
  }
  return out;
}
const texteLigne = (ms: Mot[]) => ms.map((x) => x.m).join(" ");

/** Coupe un bloc ligne à ligne à sa largeur ; `null` si un mot seul ne tient pas. */
function couper(ctx: Ctx, texte: string, lg: number, base0: number, pas: number, fixes = false): Ligne[] | null {
  const out: Ligne[] = [];
  let base = base0;
  for (const para of texte.split("\n")) {
    if (!para.trim()) { base += pas; continue; }
    if (fixes) {
      const ms = mots(para);
      if (largeur(ctx, texteLigne(ms)) > lg) return null;
      out.push({ mots: ms, base });
      base += pas;
      continue;
    }
    let cur: Mot[] = [];
    for (const mot of mots(para)) {
      const essai = [...cur, mot];
      if (largeur(ctx, texteLigne(essai)) <= lg) { cur = essai; continue; }
      if (!cur.length) return null;
      out.push({ mots: cur, base });
      base += pas;
      cur = [mot];
      if (largeur(ctx, mot.m) > lg) return null;
    }
    if (cur.length) { out.push({ mots: cur, base }); base += pas; }
  }
  return out;
}

function boiteLignes(ctx: Ctx, p: Pose): Box {
  police(ctx, p.bloc.taille * p.k, p.bloc.approche ?? 0, p.bloc.gras, p.bloc.etroit, p.bloc.police);
  const ls = p.lignes;
  const largeurs = ls.map((l) => largeur(ctx, texteLigne(l.mots)));
  const lmax = Math.max(...largeurs);
  const x0 = p.bloc.align === "centre" ? p.x - lmax / 2 : p.x;
  const t = p.bloc.taille * p.k;
  return [x0, ls[0].base - ASC * t, lmax, ls.at(-1)!.base + DESC * t - (ls[0].base - ASC * t)];
}
const touche = (a: Box, b: Box, m = 0) => a[0] < b[0] + b[2] + m && b[0] < a[0] + a[2] + m && a[1] < b[1] + b[3] + m && b[1] < a[1] + a[3] + m;

function poser(ctx: Ctx, s: Slide, t: Record<string, string>, ou: string): Pose[] {
  const poses: Pose[] = [];
  const bas = s.bas ?? H - 60;
  for (const b of s.blocs) {
    const texte = t[b.id];
    if (typeof texte !== "string" || !texte.trim()) throw new Error(`${ou} : texte « ${b.id} » manquant`);
    let ok: Pose | null = null;
    for (let k = 1; k >= (b.min ?? 0.82) - 1e-9; k -= 0.01) {
      const taille = b.taille * k;
      police(ctx, taille, b.approche ?? 0, b.gras, b.etroit, b.police);
      let base: number;
      if (b.apres) {
        const prec = poses.find((p) => p.bloc.id === b.apres);
        if (!prec) throw new Error(`${ou} : le bloc ${b.id} suit ${b.apres}, introuvable avant lui`);
        base = prec.lignes.at(-1)!.base + (b.ecart ?? b.taille * 1.6) * Math.min(1, (prec.k + k) / 2);
      } else if (b.base !== undefined) base = b.base - ASC * b.taille * (1 - k);
      else throw new Error(`${ou} : le bloc ${b.id} n'a ni base ni apres`);
      const lignes = couper(ctx, texte, b.largeur, base, b.pas * k, b.lignesFixes);
      if (!lignes) continue;
      const p: Pose = { bloc: b, k, lignes, x: b.x };
      const bx = boiteLignes(ctx, p);
      if (process.env.PE_DEBUG) console.error(ou, b.id, k.toFixed(2), bx.map(Math.round).join(","));
      if (bx[1] + bx[3] > bas || bx[0] < 0 || bx[0] + bx[2] > L) continue;
      if (!b.libre && s.obstacles.some((o) => touche(bx, o, MARGE_IMAGE))) continue;
      if (poses.some((q) => touche(bx, boiteLignes(ctx, q), 4))) continue;
      ok = p;
      break;
    }
    if (!ok) throw new Error(`${ou} : « ${texte.replace(/\n/g, " ").slice(0, 70)} » ne tient pas (touche une de ses images, un autre texte, ou sort de la slide), même réduit à ${Math.round((b.min ?? 0.82) * 100)} %`);
    poses.push(ok);
  }
  return poses;
}

/** Un tableau posé comme ses photos : droit, recadré pour remplir sa case. */
async function poserOeuvre(ctx: Ctx, o: Oeuvre) {
  const im = await image(o.de);
  const [x, y, l, h] = o.a;
  // `rogne` : la part du tableau ôtée sur chaque bord avant de recadrer (le liseré de son cadre sur la photo du musée).
  const r = o.rogne ?? 0;
  const iw = im.width * (1 - 2 * r), ih = im.height * (1 - 2 * r);
  const k = Math.max(l / iw, h / ih);
  const sl = l / k;
  const sh = h / k;
  const [cx, cy] = o.cadrage ?? [0.5, 0.5];
  ctx.drawImage(im, im.width * r + (iw - sl) * cx, im.height * r + (ih - sh) * cy, sl, sh, x, y, l, h);
  // `voile` : le voile noir de ses photos pleine page sous son texte blanc (0 à 1), posé sur le tableau comme sur ses photos.
  if (o.voile) {
    ctx.fillStyle = `rgba(0,0,0,${o.voile})`;
    ctx.fillRect(x, y, l, h);
  }
}

// ---------------------------------------------------------------------------

export async function rendreSlide(post: Post, s: Slide, langue: string, qualite = 92): Promise<Buffer> {
  const n = post.slides.indexOf(s) + 1;
  const ou = `${post.id} ${langue} #${n}`;
  const c = createCanvas(L, H);
  const ctx = c.getContext("2d");
  const src = await image(s.image);
  if (src.width !== L || src.height !== H) throw new Error(`${ou} : ${s.image} fait ${src.width} × ${src.height}, ses slides font ${L} × ${H} (npm run source les y ramène)`);
  ctx.drawImage(src, 0, 0);
  for (const r of s.retouches ?? []) {
    dansLaSlide(r.box, `${ou} ${r.type}`);
    if (r.type === "flou") flouter(c, ctx, r.box, r.rayon, r.pas);
    else {
      ctx.fillStyle = !r.couleur || r.couleur === "auto" ? couleurPourtour(ctx, r.box) : r.couleur === "fond" ? FOND : r.couleur;
      ctx.fillRect(...r.box);
    }
  }
  for (const e of s.efface ?? []) {
    dansLaSlide(e, `${ou} efface`);
    ctx.fillStyle = FOND;
    ctx.fillRect(...e);
  }
  if (s.effaceBlanc?.length || s.effaceNoir?.length) {
    // La retouche est longue (quelques secondes par zone) et la même dans chaque langue : gardée par slide.
    const cle = JSON.stringify([s.image, s.retouches, s.efface, s.effaceBlanc, s.seuilBlanc, s.effaceNoir, s.seuilNoir]);
    const deja = RETOUCHEES.get(cle);
    if (deja) ctx.putImageData(deja, 0, 0);
    else {
      for (const e of s.effaceBlanc ?? []) {
        dansLaSlide(e, `${ou} effaceBlanc`);
        effacerBlanc(ctx, e, s.seuilBlanc ?? 200);
      }
      for (const e of s.effaceNoir ?? []) {
        dansLaSlide(e, `${ou} effaceNoir`);
        effacerBlanc(ctx, e, s.seuilNoir ?? 80, true);
      }
      RETOUCHEES.set(cle, ctx.getImageData(0, 0, L, H));
    }
  }
  if (s.oeuvre) {
    dansLaSlide(s.oeuvre.a, `${ou} oeuvre`);
    await poserOeuvre(ctx, s.oeuvre);
  }
  for (const k of s.colle ?? []) {
    dansLaSlide(k.box, `${ou} colle`);
    const im = await image(k.de);
    const e = k.echelle ?? 1;
    const [bx, by, bl, bh] = k.box;
    ctx.drawImage(im, bx, by, bl, bh, k.a[0], k.a[1], bl * e, bh * e);
  }
  const t = textes(s, langue);
  if (!t) throw new Error(`${ou} : textes manquants`);
  for (const p of poser(ctx, s, t, ou)) {
    ctx.fillStyle = p.bloc.couleur ?? NOIR;
    const taille = p.bloc.taille * p.k;
    police(ctx, taille, p.bloc.approche ?? 0, p.bloc.gras, p.bloc.etroit, p.bloc.police);
    for (const ln of p.lignes) {
      const w = largeur(ctx, texteLigne(ln.mots));
      let x = p.bloc.align === "centre" ? p.x - w / 2 : p.x;
      ctx.save();
      ctx.translate(x, ln.base);
      ctx.scale(etroit, 1);
      ctx.fillText(texteLigne(ln.mots), 0, 0);
      ctx.restore();
      // Ses soulignés : un trait fin sous les mots marqués, espaces compris entre deux mots soulignés.
      const esp = largeur(ctx, " ");
      for (const [i, m] of ln.mots.entries()) {
        const lm = largeur(ctx, m.m);
        if (m.sl) {
          const suite = ln.mots[i + 1]?.sl ? esp : 0;
          const [dec, ep] = p.bloc.souligne ?? [0.11, 0.055];
          ctx.fillRect(x, ln.base + taille * dec, lm + suite, Math.max(1.5, taille * ep));
        }
        x += lm + esp;
      }
    }
  }
  return retirerMetadonnees(c.toBuffer("image/jpeg", qualite));
}
