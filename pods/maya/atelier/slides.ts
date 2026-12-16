// Le rendu des slides du podz 39, au style de @maya.muscu (relevé du 30/11 sur
// ses slides 1080 × 1920) : fond rose poudré (#F1E5E5), texte brun (#39261F),
// titres en Playfair Display 800 serré avec une étincelle ✦ et un trait de
// plume dessous, le reste en Cormorant Garamond. Deux formats, ses deux
// familles qui marchent :
// - « programme » (« Tes fessiers ne grossiront pas tant que… », 548,9 k vues) :
//   la couverture (une photo de salle, le texte natif de TikTok), « 01 » les
//   trois muscles (une planche anatomique dans une carte blanche), puis une
//   grille de 4 exercices par muscle (cartes blanches bordées de brun, nom en
//   Playfair, détail en italique), et la slide « calories & protéines » ;
// - « liste » (« Ta taille ne s'affinera pas tant que… », 59,3 k) : la
//   couverture, « #1 » une liste de 4 exercices (un grand « #1 » rose en
//   filigrane, le numéro, une illustration dans une bulle rose, le nom, un
//   badge brun « 4 × 10-12 reps », un conseil en italique), alternée à gauche
//   et à droite, puis « #2 calories & protéines », puis « #3 ».
// La slide « calories & protéines » est sa slide d'appli (elle y met Micron) :
// chez nous, Calyra : la carte « calories et macros » de l'appli (sa vraie
// capture, détourée et agrandie), ses libellés réécrits dans la langue du
// compte, la pastille « Calyra » avec son logo, et un bol de yaourt.
// Les images : des rendus d'exercices et des illustrations générés (Higgsfield),
// une photo de couverture générée (visage caché par le téléphone, aucune
// marque lisible), jamais une célébrité.
// Un texte qui sort de la slide ou touche une image arrête le rendu.

import { createCanvas, loadImage, type Image } from "@napi-rs/canvas";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { POLICE } from "./polices.ts";

export const RACINE = join(import.meta.dirname, "..");
export const L = 1080;
export const H = 1920;

const FOND = "#F1E5E5";
const BRUN = "#39261F";
const GRIS = "#6A5852";
const ROSE_FILIGRANE = "#EBCBCF";
export const CAPTURE_CALYRA = "assets/calyra/capture-accueil.png";
export const LOGO_CALYRA = "assets/calyra/logo.png";

export type Slide = {
  type: "couverture" | "muscles" | "grille" | "calyra" | "liste" | "collage" | "noir" | "exercice" | "plan" | "carte" | "photo";
  /** Format « cartes » (infographies de @kenziefit7) : la disposition de la carte. */
  mode?: "lignes" | "tuiles" | "colonnes";
  /** Format « jour » (leg day, back day) : la couverture en puces sur une salle sombre. */
  jour?: boolean;
  /** Format « jour » : la photo de salle sombre en fond (exercice, slide Calyra sombre). */
  fond?: string;
  /** Format « jour » : le rendu de l'exercice dans sa carte blanche. */
  exo?: string;
  /** Format collage : 4 photos en 2 × 2 (couverture, collage, ou slide Calyra dont une tuile porte la carte). */
  photos?: string[];
  /** Slide Calyra en collage : la tuile (0 à 3) qui porte le repas et la carte de l'appli. */
  tuile_calyra?: number;
  /** La photo de couverture, ou la planche anatomique (muscles). */
  image?: string;
  /** La hauteur du texte de couverture (centre du bloc), pour ne pas cacher le téléphone de la photo. */
  texte_y?: number;
  /** « 01 » au-dessus du titre (programme), ou le grand « #1 » rose en filigrane (liste). */
  numero?: string;
  marque?: string;
  /** Les 4 cartes de la grille. */
  cartes?: { image: string }[];
  /** Les items de la liste : une illustration, ou « à éviter » (une croix). */
  items?: ({ image: string } | { eviter: true })[];
  [langue: string]: unknown;
};
export type TexteCouverture = { texte: string; sous?: string };
export type TextePlan = { focus: string; titre: string[]; chips: string; lignes: { nom: string; badge: string }[]; bonus: { titre: string; texte: string }; pied: string };
export type TexteCarte = { focus: string; titre: string[]; sous: string; lignes?: { titre: string; texte: string }[]; tuiles?: { titre: string; texte: string }[]; colonnes?: { titre: string; puces: string[] }[]; verdict?: string };
export type TexteExercice = { nom: string; muscle: string; series: string };
export type TexteMuscles = { titre: string[]; sous_titre: string; muscles: { nom: string; role: string }[]; pied: string };
export type TexteGrille = { titre: string; sous_titre: string; cartes: { nom: string; detail: string }[]; pied: string };
export type TexteCalyra = { titre: string[]; texte: string; carte: { calories: string; proteines: string; lipides: string; glucides: string } };
export type TexteListe = { sous_titre: string; titre: string[]; items: { nom: string; badge: string; note: string }[] };
export type Source = { source: string; modele?: string; prompt?: string; id?: string };

export type Post = {
  id: string;
  format: "programme" | "liste" | "collage" | "jour" | "plan" | "cartes" | "photos";
  source?: { url: string; vues: number; publie_le?: string; accroche: string };
  titre: Record<string, string>;
  legendes: Record<string, string>;
  musique: { titre: string; url: string };
  notes?: string;
  /** D'où vient chaque image (générée : modèle et prompt). */
  images?: Record<string, Source>;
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
/** La slide de l'appli, que l'OS marque `position_app: "calyra"`. */
export const estSlideApp = (s: Slide) => s.type === "calyra";
export const photosSlide = (s: Slide): string[] => [
  ...(s.image ? [s.image] : []),
  ...(s.fond ? [s.fond] : []),
  ...(s.exo ? [s.exo] : []),
  ...(s.photos ?? []),
  ...(s.cartes ?? []).map((c) => c.image),
  ...(s.items ?? []).flatMap((i) => ("image" in i ? [i.image] : [])),
];
export function textesSlide(s: Slide, langue: string): string {
  const c = contenu<Record<string, unknown>>(s, langue);
  if (!c) return "";
  const morceaux: string[] = [];
  const pousser = (v: unknown) => {
    if (typeof v === "string") morceaux.push(v);
    else if (Array.isArray(v)) v.forEach(pousser);
    else if (v && typeof v === "object") Object.values(v).forEach(pousser);
  };
  pousser(c);
  return morceaux.join(" — ").replace(/\*\*/g, "").replace(/\n/g, " ");
}

// ---------------------------------------------------------------------------

type Ctx = ReturnType<ReturnType<typeof createCanvas>["getContext"]>;
type Boite = { x: number; y: number; l: number; h: number; quoi: string };

const cache = new Map<string, Image>();
async function image(chemin: string): Promise<Image> {
  const f = join(RACINE, chemin);
  if (!existsSync(f)) throw new Error(`image introuvable : ${chemin}`);
  if (!cache.has(f)) cache.set(f, await loadImage(f));
  return cache.get(f)!;
}

function police(ctx: Ctx, nom: string, taille: number, serrage = 0) {
  ctx.font = `${taille}px "${nom}"`;
  (ctx as unknown as { letterSpacing: string }).letterSpacing = `${(taille * serrage).toFixed(2)}px`;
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

/** L'étincelle à quatre branches de ses titres (✦). */
function etincelle(ctx: Ctx, x: number, y: number, r: number, couleur = BRUN) {
  ctx.save();
  ctx.fillStyle = couleur;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x + r * 0.12, y - r * 0.12, x + r, y);
  ctx.quadraticCurveTo(x + r * 0.12, y + r * 0.12, x, y + r);
  ctx.quadraticCurveTo(x - r * 0.12, y + r * 0.12, x - r, y);
  ctx.quadraticCurveTo(x - r * 0.12, y - r * 0.12, x, y - r);
  ctx.fill();
  ctx.restore();
}

/** Le trait de plume sous ses titres : une longue boucle couchée. */
function plume(ctx: Ctx, x1: number, x2: number, y: number) {
  ctx.save();
  ctx.strokeStyle = BRUN;
  ctx.lineWidth = 2.4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x1 + 40, y - 14);
  ctx.bezierCurveTo(x1 - 10, y - 12, x1 - 6, y + 14, x1 + 60, y + 12);
  ctx.bezierCurveTo(x1 + (x2 - x1) * 0.45, y + 6, x1 + (x2 - x1) * 0.8, y - 10, x2 - 30, y - 16);
  ctx.bezierCurveTo(x2 + 10, y - 20, x2 + 14, y - 2, x2 - 20, y + 4);
  ctx.stroke();
  ctx.restore();
}

// --- Le texte : des mots, en gras (**mot**) ou non. -------------------------

type Mot = { t: string; gras: boolean };
type Style = { normal: string; gras?: string; taille: number; serrage?: number; couleur: string };

function mots(t: string): Mot[] {
  const out: Mot[] = [];
  let gras = false;
  let cur = "";
  let curG = false;
  const fin = () => {
    if (cur) out.push({ t: cur, gras: curG });
    cur = "";
  };
  for (let i = 0; i < t.length; i++) {
    if (t.startsWith("**", i)) {
      gras = !gras;
      i++;
      continue;
    }
    const ch = t[i];
    // Seulement les espaces ordinaires : l'espace insécable (« construit : ») garde la ponctuation française avec son mot.
    if (/[ \t\r\n]/.test(ch)) {
      fin();
      continue;
    }
    if (!cur) curG = gras;
    cur += ch;
  }
  fin();
  return out;
}
function largeurMot(ctx: Ctx, st: Style, m: Mot) {
  police(ctx, m.gras && st.gras ? st.gras : st.normal, st.taille, st.serrage ?? 0);
  return ctx.measureText(m.t).width;
}
function espace(ctx: Ctx, st: Style) {
  police(ctx, st.normal, st.taille, st.serrage ?? 0);
  return ctx.measureText(" ").width;
}
function largeurLigne(ctx: Ctx, st: Style, ligne: Mot[]) {
  const e = espace(ctx, st);
  return ligne.reduce((s, m, i) => s + largeurMot(ctx, st, m) + (i ? e : 0), 0);
}
function couper(ctx: Ctx, st: Style, t: string, largeur: number): Mot[][] {
  const e = espace(ctx, st);
  const out: Mot[][] = [];
  for (const para of t.split("\n")) {
    let ligne: Mot[] = [];
    let l = 0;
    for (const m of mots(para)) {
      const w = largeurMot(ctx, st, m);
      if (ligne.length && l + e + w > largeur) (out.push(ligne), (ligne = []), (l = 0));
      l += (ligne.length ? e : 0) + w;
      ligne.push(m);
    }
    out.push(ligne);
  }
  return out;
}
/** Plus petit, jusqu'à `min` de la taille, pour que la plus longue ligne (ou le plus long mot) tienne. */
function ajuster(ctx: Ctx, st: Style, textes: string[], largeur: number, mode: "lignes" | "mot", ou: string, min = 0.62): Style {
  let max = 0;
  for (const t of textes)
    for (const para of t.split("\n")) {
      const ms = mots(para);
      if (mode === "lignes") max = Math.max(max, largeurLigne(ctx, st, ms));
      else for (const m of ms) max = Math.max(max, largeurMot(ctx, st, m));
    }
  if (max <= largeur) return st;
  const k = largeur / max;
  if (k < min) throw new Error(`${ou} : « ${textes.join(" / ").slice(0, 60)} » est trop long, même plus petit : raccourcis`);
  return { ...st, taille: Math.floor(st.taille * k) };
}
type Aligne = "gauche" | "centre" | "droite";
function ecrire(ctx: Ctx, st: Style, lignes: Mot[][], x: number, y0: number, pas: number, aligne: Aligne, quoi: string): Boite[] {
  const boites: Boite[] = [];
  const e = espace(ctx, st);
  for (const [i, ligne] of lignes.entries()) {
    const y = y0 + i * pas;
    const w = largeurLigne(ctx, st, ligne);
    let cx = aligne === "gauche" ? x : aligne === "centre" ? x - w / 2 : x - w;
    const x0 = cx;
    for (const m of ligne) {
      police(ctx, m.gras && st.gras ? st.gras : st.normal, st.taille, st.serrage ?? 0);
      ctx.fillStyle = st.couleur;
      ctx.fillText(m.t, cx, y);
      cx += ctx.measureText(m.t).width + e;
    }
    boites.push({ x: x0, y: y - st.taille * 0.78, l: w, h: st.taille, quoi: `${quoi} « ${ligne.map((m) => m.t).join(" ").slice(0, 30)} »` });
  }
  return boites;
}

/** L'image dans sa boîte, sans la rogner (contain), centrée. */
async function poser(ctx: Ctx, chemin: string, b: { x: number; y: number; l: number; h: number }, multiplier = false) {
  const img = await image(chemin);
  const k = Math.min(b.l / img.width, b.h / img.height);
  const l = img.width * k;
  const h = img.height * k;
  ctx.save();
  if (multiplier) ctx.globalCompositeOperation = "multiply";
  ctx.drawImage(img, b.x + (b.l - l) / 2, b.y + (b.h - h) / 2, l, h);
  ctx.restore();
}

// --- Le format « jour » : salle sombre, puces pêche, carte blanche. -----------

const PECHE = "#F2C9B8";
async function fondSombre(ctx: Ctx, chemin: string, ombre: number) {
  const img = await image(chemin);
  const k = Math.max(L / img.width, H / img.height);
  ctx.drawImage(img, (L - img.width * k) / 2, (H - img.height * k) / 2, img.width * k, img.height * k);
  ctx.fillStyle = `rgba(0,0,0,${ombre})`;
  ctx.fillRect(0, 0, L, H);
}
/** Sa puce pêche (Cormorant) : centrée sur x, ou son bord gauche en x. */
function puce(ctx: Ctx, t: string, x: number, y: number, taille: number, maxL: number, ou: string, quoi: string, centre: boolean): Boite {
  police(ctx, POLICE.texteGras, taille);
  const w = ctx.measureText(t).width;
  const l = w + taille * 1.1;
  if (l > maxL) throw new Error(`${ou} : ${quoi} « ${t} » est trop long pour sa puce : raccourcis`);
  const h = taille * 1.75;
  const x0 = centre ? x - l / 2 : x;
  rectArrondi(ctx, x0, y, l, h, 22);
  ctx.fillStyle = PECHE;
  ctx.fill();
  ctx.fillStyle = BRUN;
  ctx.fillText(t, x0 + taille * 0.55, y + h * 0.68);
  return { x: x0 + taille * 0.55, y: y + h * 0.2, l: w, h: h * 0.6, quoi: `${quoi} « ${t.slice(0, 30)} »` };
}

// --- Les pièces de ses slides. ----------------------------------------------

const TITRE: Style = { normal: POLICE.titre, taille: 125, serrage: -0.045, couleur: BRUN };

/** Son en-tête « 02 / grand fessier ✦ / volume · rondeur ». Rend le décalage (une 2e ligne de titre) et les boîtes. */
function entete(ctx: Ctx, numero: string | undefined, titre: string[], sousTitre: string | undefined, ou: string, base = 425, tailleTitre = 125): { dy: number; boites: Boite[] } {
  const boites: Boite[] = [];
  const st = ajuster(ctx, { ...TITRE, taille: tailleTitre }, titre, 820, "lignes", ou);
  if (numero) {
    // Au-dessus des hampes du titre (« k », « l », « f ») : plus haut quand le titre est grand.
    const yn = base - Math.round(st.taille * 0.8) - 48;
    police(ctx, POLICE.texte, 52);
    ctx.fillStyle = BRUN;
    ctx.fillText(numero, 105, yn);
    ctx.fillRect(105, yn + 28, 108, 2);
  }
  const pas = st.taille * 0.95;
  const ls = titre.map((t) => mots(t));
  boites.push(...ecrire(ctx, st, ls, 105, base, pas, "gauche", "le titre"));
  const der = boites.at(-1)!;
  const dy = (titre.length - 1) * pas;
  etincelle(ctx, der.x + der.l + st.taille * 0.2, base + dy - st.taille * 0.32, st.taille * 0.16);
  plume(ctx, 155, Math.min(1000, Math.max(560, der.x + der.l + 40)), base + dy + 42);
  if (sousTitre) {
    const s: Style = { normal: POLICE.texteItalique, taille: 44, couleur: BRUN };
    const ss = ajuster(ctx, s, [sousTitre], 860, "lignes", ou);
    boites.push(...ecrire(ctx, ss, [mots(sousTitre)], 105, base + dy + 118, 0, "gauche", "le sous-titre"));
  }
  return { dy, boites };
}

/** La carte Calyra : la vraie carte « calories et macros » de l'appli, ses libellés réécrits dans la langue. */
async function carteCalyra(ctx: Ctx, t: TexteCalyra["carte"], x: number, y: number, k: number, rot: number): Promise<Boite> {
  const cap = await image(CAPTURE_CALYRA);
  // La carte flottante de la capture (648 × 1400) : x 86-546, y 652-966 (sans le bord du téléphone).
  const cx = 86, cy = 652, cl = 460, ch = 314;
  const l = cl * k, h = ch * k;
  ctx.save();
  ctx.translate(x + l / 2, y + h / 2);
  ctx.rotate((rot * Math.PI) / 180);
  ctx.translate(-l / 2, -h / 2);
  ctx.shadowColor = "rgba(57,38,31,0.18)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 14;
  rectArrondi(ctx, 0, 0, l, h, 26 * k);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.save();
  rectArrondi(ctx, 0, 0, l, h, 26 * k);
  ctx.clip();
  ctx.drawImage(cap, cx, cy, cl, ch, 0, 0, l, h);
  ctx.restore();
  // Les libellés : effacés (blanc) puis réécrits, dans la langue du compte.
  const efface = (ax: number, ay: number, al: number, ah: number) => {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(ax * k, ay * k, al * k, ah * k);
  };
  const ecrit = (s: string, ax: number, ay: number, max: number, taille: number, centre = false) => {
    let tt = taille;
    police(ctx, POLICE.tiktokRegulier, tt * k);
    while (ctx.measureText(s).width > max * k && tt > 9) police(ctx, POLICE.tiktokRegulier, (tt -= 0.5) * k);
    ctx.fillStyle = "#5B5B5B";
    const w = ctx.measureText(s).width;
    ctx.fillText(s, centre ? ax * k - w / 2 : ax * k, ay * k);
  };
  efface(182, 86, 104, 30);
  ecrit(t.calories, 232, 107, 100, 18, true);
  efface(85, 220, 108, 26);
  efface(216, 220, 96, 26);
  efface(335, 220, 122, 26);
  ecrit(t.proteines, 88, 239, 104, 16.5);
  ecrit(t.lipides, 219, 239, 92, 16.5);
  ecrit(t.glucides, 338, 239, 118, 16.5);
  ctx.restore();
  // La pastille « Calyra » (logo et nom) posée sur le haut de la carte, comme la sienne.
  const pl = 250 * (k / 1.15), ph = 74 * (k / 1.15);
  const px = x + l * 0.32, py = y - ph * 0.45;
  ctx.save();
  ctx.translate(px + pl / 2, py + ph / 2);
  ctx.rotate((rot * Math.PI) / 180);
  ctx.translate(-pl / 2, -ph / 2);
  ctx.shadowColor = "rgba(57,38,31,0.16)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  rectArrondi(ctx, 0, 0, pl, ph, ph / 2);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.shadowColor = "transparent";
  const lg = ph * 0.7;
  ctx.save();
  rectArrondi(ctx, ph * 0.18, (ph - lg) / 2, lg, lg, lg * 0.24);
  ctx.clip();
  ctx.drawImage(await image(LOGO_CALYRA), ph * 0.18, (ph - lg) / 2, lg, lg);
  ctx.restore();
  police(ctx, POLICE.tiktokGras, ph * 0.46);
  ctx.fillStyle = "#1F4A3B";
  ctx.fillText("Calyra", ph * 0.18 + lg + ph * 0.2, ph * 0.66);
  ctx.restore();
  return { x, y: py, l, h: h + (y - py), quoi: "la carte Calyra" };
}


/** Ses collages (format « Eux cet hiver… / OU / Nous cet hiver… ») : 4 photos en 2 × 2, rognées pour remplir. */
async function collage(ctx: Ctx, photos: string[], ou: string): Promise<void> {
  if (photos.length !== 4) throw new Error(`${ou} : un collage a 4 photos`);
  const tl = L / 2, th = H / 2;
  for (const [i, ph] of photos.entries()) {
    const img = await image(ph);
    const x = (i % 2) * tl, y = Math.floor(i / 2) * th;
    const k = Math.max(tl / img.width, th / img.height);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, tl, th);
    ctx.clip();
    ctx.drawImage(img, x + (tl - img.width * k) / 2, y + (th - img.height * k) / 2, img.width * k, img.height * k);
    ctx.restore();
  }
}
/** Son texte natif de TikTok au centre de la slide : blanc, ombre légère. */
function texteTiktok(ctx: Ctx, t: string, y: number, ou: string, quoi: string, taille = 52): Boite[] {
  const st: Style = { normal: POLICE.tiktok, taille, couleur: "#FFFFFF" };
  const ls = couper(ctx, st, t, 880);
  if (ls.length > 4) throw new Error(`${ou} : ${quoi} fait ${ls.length} lignes (4 au plus) : raccourcis`);
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.6)";
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 2;
  const pas = taille * 1.24;
  const b = ecrire(ctx, st, ls, L / 2, y - ((ls.length - 1) * pas) / 2 + taille * 0.35, pas, "centre", quoi);
  ctx.restore();
  return b;
}

/** Sa bulle rose (illustrations de la liste). */
function bulle(ctx: Ctx, x: number, y: number, l: number, h: number) {
  ctx.save();
  const g = ctx.createRadialGradient(x + l / 2, y + h / 2, 10, x + l / 2, y + h / 2, Math.max(l, h) * 0.62);
  g.addColorStop(0, "#FDF5F6");
  g.addColorStop(0.6, "#F8DFE3");
  g.addColorStop(1, "#F3CCD3");
  ctx.fillStyle = g;
  // Une forme douce, plus ronde en haut à gauche, comme les siennes.
  ctx.beginPath();
  ctx.moveTo(x + l * 0.2, y);
  ctx.bezierCurveTo(x + l * 0.6, y - h * 0.04, x + l, y - h * 0.02, x + l * 0.98, y + h * 0.4);
  ctx.bezierCurveTo(x + l * 1.0, y + h * 0.75, x + l * 0.95, y + h, x + l * 0.7, y + h);
  ctx.lineTo(x + l * 0.22, y + h);
  ctx.bezierCurveTo(x + l * 0.02, y + h, x - l * 0.01, y + h * 0.8, x, y + h * 0.5);
  ctx.bezierCurveTo(x, y + h * 0.12, x + l * 0.02, y + h * 0.01, x + l * 0.2, y);
  ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------------------

export async function rendreSlide(post: Post, s: Slide, langue: string): Promise<Buffer> {
  const n = post.slides.indexOf(s) + 1;
  const ou = `${post.id} slide ${n} (${langue})`;
  // Les posts en photos pleine page pèsent lourd : le dépôt refuse (546) au-delà d'environ 30 Mo en tout.
  const QJ = post.format === "photos" ? 74 : 92;
  const canvas = createCanvas(L, H);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = FOND;
  ctx.fillRect(0, 0, L, H);
  ctx.textBaseline = "alphabetic";
  const textes: Boite[] = [];
  const images: Boite[] = [];

  if (s.type === "couverture") {
    const c = contenu<TexteCouverture>(s, langue);
    if (!c?.texte) throw new Error(`${ou} : le texte de la couverture`);
    if (s.photos) {
      await collage(ctx, s.photos, ou);
      texteTiktok(ctx, c.texte, s.texte_y ?? H / 2, ou, "la couverture");
      return retirerMetadonnees(canvas.toBuffer("image/jpeg", QJ));
    }
    if (!s.image) throw new Error(`${ou} : la photo de couverture`);
    const img = await image(s.image);
    const k = Math.max(L / img.width, H / img.height);
    ctx.drawImage(img, (L - img.width * k) / 2, (H - img.height * k) / 2, img.width * k, img.height * k);
    if (s.jour) {
      // Format « jour » : la salle sombre, une puce pêche pour le titre, une plus petite dessous, une flèche.
      ctx.fillStyle = "rgba(0,0,0,0.30)";
      ctx.fillRect(0, 0, L, H);
      if (!c.sous) throw new Error(`${ou} : la sous-puce de la couverture (jour)`);
      const ty = s.texte_y ?? 900;
      textes.push(puce(ctx, c.texte, 70, ty, 88, 940, ou, "le titre", false));
      textes.push(puce(ctx, c.sous, 70, ty + 190, 54, 940, ou, "la sous-puce", false));
      ctx.save();
      ctx.strokeStyle = PECHE;
      ctx.lineWidth = 7;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(110, ty + 470);
      ctx.bezierCurveTo(190, ty + 590, 380, ty + 590, 500, ty + 470);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(500, ty + 470);
      ctx.lineTo(446, ty + 482);
      ctx.moveTo(500, ty + 470);
      ctx.lineTo(486, ty + 530);
      ctx.stroke();
      ctx.restore();
      for (const b of textes) if (b.x < 16 || b.x + b.l > L - 16) throw new Error(`${ou} : ${b.quoi} sort de la slide : raccourcis`);
      return retirerMetadonnees(canvas.toBuffer("image/jpeg", QJ));
    }
    // Le texte natif de TikTok : blanc, centré, une ombre légère.
    const st: Style = { normal: POLICE.tiktok, taille: 50, couleur: "#FFFFFF" };
    const ls = couper(ctx, st, c.texte, 820);
    if (ls.length > 5) throw new Error(`${ou} : le texte de couverture fait ${ls.length} lignes (5 au plus) : raccourcis`);
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.45)";
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 2;
    ecrire(ctx, st, ls, L / 2, (s.texte_y ?? 230) - ((ls.length - 1) * 62) / 2, 62, "centre", "la couverture");
    ctx.restore();
  } else if (s.type === "muscles") {
    const c = contenu<TexteMuscles>(s, langue);
    if (!c?.titre?.length || c.muscles?.length !== 3) throw new Error(`${ou} : le titre et les 3 muscles`);
    const { dy, boites } = entete(ctx, s.numero, c.titre, c.sous_titre, ou, 440, 76);
    textes.push(...boites);
    // La carte blanche et la planche anatomique, les trois muscles légendés dessous.
    const y = 690 + dy;
    rectArrondi(ctx, 60, y, 960, 640, 22);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    ctx.strokeStyle = BRUN;
    ctx.lineWidth = 2;
    ctx.stroke();
    if (!s.image) throw new Error(`${ou} : la planche anatomique`);
    await poser(ctx, s.image, { x: 80, y: y + 20, l: 920, h: 470 }, true);
    for (const [i, m] of c.muscles.entries()) {
      const cx = 60 + 160 + i * 320;
      const nom: Style = ajuster(ctx, { normal: POLICE.titreGras, taille: 38, serrage: -0.03, couleur: BRUN }, [m.nom], 300, "lignes", ou);
      textes.push(...ecrire(ctx, nom, [mots(m.nom)], cx, y + 545, 0, "centre", "le muscle"));
      const role: Style = { normal: POLICE.texteItalique, taille: 30, couleur: GRIS };
      textes.push(...ecrire(ctx, role, couper(ctx, role, m.role, 290), cx, y + 585, 32, "centre", "son rôle"));
    }
    const pied: Style = { normal: POLICE.texteItalique, taille: 42, couleur: BRUN };
    textes.push(...ecrire(ctx, pied, couper(ctx, pied, c.pied, 820), L / 2, y + 730, 50, "centre", "le pied"));
  } else if (s.type === "grille") {
    const c = contenu<TexteGrille>(s, langue);
    if (!c?.titre || c.cartes?.length !== 4 || s.cartes?.length !== 4) throw new Error(`${ou} : le titre et les 4 cartes`);
    const { dy, boites } = entete(ctx, s.numero, [c.titre], c.sous_titre, ou);
    textes.push(...boites);
    for (const [i, carte] of c.cartes.entries()) {
      const x = i % 2 ? 545 : 65;
      const y = (i < 2 ? 608 : 1069) + dy;
      rectArrondi(ctx, x, y, 442, 318, 18);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
      ctx.strokeStyle = BRUN;
      ctx.lineWidth = 2;
      ctx.stroke();
      await poser(ctx, s.cartes[i].image, { x: x + 14, y: y + 14, l: 414, h: 290 }, true);
      const nom = ajuster(ctx, { normal: POLICE.titreGras, taille: 40, serrage: -0.035, couleur: BRUN }, [carte.nom], 440, "lignes", ou, 0.7);
      textes.push(...ecrire(ctx, nom, [mots(carte.nom)], x, y + 367, 0, "gauche", "le nom de l'exercice"));
      const det = ajuster(ctx, { normal: POLICE.texteItalique, taille: 32, couleur: GRIS }, [carte.detail], 440, "lignes", ou, 0.7);
      textes.push(...ecrire(ctx, det, [mots(carte.detail)], x, y + 407, 0, "gauche", "le détail"));
    }
    const pied = ajuster(ctx, { normal: POLICE.texte, gras: POLICE.titreGras, taille: 46, couleur: BRUN }, [c.pied], 900, "lignes", ou);
    textes.push(...ecrire(ctx, pied, [mots(c.pied)], L / 2, 1578 + dy, 0, "centre", "le pied"));
  } else if (s.type === "calyra") {
    const c = contenu<TexteCalyra>(s, langue);
    if (!c?.titre?.length || !c.texte || !c.carte) throw new Error(`${ou} : le titre, le texte et la carte Calyra`);
    if (s.photos) {
      // Le collage « Nous… » : une tuile montre le repas, la vraie carte de l'appli posée dessus, et sa légende.
      await collage(ctx, s.photos, ou);
      const t = s.tuile_calyra ?? 2;
      const tx = (t % 2) * (L / 2), ty = Math.floor(t / 2) * (H / 2);
      const carte = await carteCalyra(ctx, c.carte, tx + 40, ty + 560, 0.98, -3);
      images.push(carte);
      textes.push(...texteTiktok(ctx, c.titre.join(" "), s.texte_y ?? H / 2, ou, "le texte du collage"));
      const leg: Style = { normal: POLICE.tiktok, gras: POLICE.tiktokGras, taille: 34, couleur: "#FFFFFF" };
      const ls = couper(ctx, leg, c.texte, 470);
      if (ls.length > 3) throw new Error(`${ou} : la légende de la carte fait ${ls.length} lignes (3 au plus) : raccourcis`);
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.7)";
      ctx.shadowBlur = 10;
      textes.push(...ecrire(ctx, leg, ls, tx + L / 4, carte.y - 30 - (ls.length - 1) * 42, 42, "centre", "la légende de la carte"));
      ctx.restore();
    } else if (s.fond) {
      // Format « jour » : la même slide sur la salle sombre, le texte dans une carte pêche.
      await fondSombre(ctx, s.fond, 0.5);
      textes.push(puce(ctx, c.titre.join(" "), L / 2, 300, 72, 940, ou, "le titre", true));
      const st: Style = { normal: POLICE.texte, gras: POLICE.texteGras, taille: 50, couleur: BRUN };
      const ls = couper(ctx, st, c.texte, 800);
      if (ls.length > 7) throw new Error(`${ou} : le paragraphe fait ${ls.length} lignes (7 au plus) : raccourcis`);
      const cy = 520, ch = ls.length * 62 + 100;
      rectArrondi(ctx, 70, cy, 940, ch, 36);
      ctx.fillStyle = PECHE;
      ctx.fill();
      textes.push(...ecrire(ctx, st, ls, 120, cy + 82, 62, "gauche", "le paragraphe"));
      const yCarte = cy + ch + 90;
      images.push(await carteCalyra(ctx, c.carte, 60, yCarte, 1.1, -3));
      await poser(ctx, "images/photos/bol-yaourt.png", { x: 570, y: yCarte - 40, l: 450, h: 450 });
      images.push({ x: 610, y: yCarte, l: 370, h: 370, quoi: "le bol" });
    } else {
    if (s.marque) {
      police(ctx, POLICE.titre, 560, -0.03);
      ctx.fillStyle = ROSE_FILIGRANE;
      const w = ctx.measureText(s.marque).width;
      ctx.fillText(s.marque, L + 40 - w, 520);
    }
    const { dy, boites } = entete(ctx, s.numero, c.titre, undefined, ou, 455, 150);
    textes.push(...boites);
    const st: Style = { normal: POLICE.texte, gras: POLICE.titreGras, taille: 47, couleur: BRUN };
    const ls = couper(ctx, st, c.texte, 760);
    if (ls.length > 7) throw new Error(`${ou} : le paragraphe fait ${ls.length} lignes (7 au plus) : raccourcis`);
    const y0 = 455 + dy + 172;
    textes.push(...ecrire(ctx, st, ls, 98, y0, 58, "gauche", "le paragraphe"));
    const bas = y0 + (ls.length - 1) * 58;
    const yCarte = Math.max(1230, bas + 150);
    images.push(await carteCalyra(ctx, c.carte, 40, yCarte, 1.12, -4));
    await poser(ctx, "images/photos/bol-yaourt.png", { x: 610, y: yCarte + 90, l: 420, h: 420 });
    images.push({ x: 640, y: yCarte + 120, l: 360, h: 360, quoi: "le bol" });
    }
  } else if (s.type === "collage") {
    const c = contenu<TexteCouverture>(s, langue);
    if (!c?.texte) throw new Error(`${ou} : le texte du collage`);
    await collage(ctx, s.photos ?? [], ou);
    textes.push(...texteTiktok(ctx, c.texte, s.texte_y ?? H / 2, ou, "le texte du collage"));
  } else if (s.type === "noir") {
    const c = contenu<TexteCouverture>(s, langue);
    if (!c?.texte) throw new Error(`${ou} : le texte`);
    ctx.fillStyle = "#0B0A10";
    ctx.fillRect(0, 0, L, H);
    textes.push(...texteTiktok(ctx, c.texte, s.texte_y ?? H / 2, ou, "le texte"));
  } else if (s.type === "liste") {
    const c = contenu<TexteListe>(s, langue);
    if (!c?.titre?.length || !c.items?.length || c.items.length !== (s.items?.length ?? 0)) throw new Error(`${ou} : le titre et autant d'items que d'illustrations`);
    if (s.marque) {
      police(ctx, POLICE.titre, 560, -0.03);
      ctx.fillStyle = ROSE_FILIGRANE;
      const w = ctx.measureText(s.marque).width;
      ctx.fillText(s.marque, L + 40 - w, 490);
    }
    // Le sous-titre en italique, souligné, au-dessus du titre.
    const sst = ajuster(ctx, { normal: POLICE.texteItalique, taille: 44, couleur: BRUN }, [c.sous_titre], 860, "lignes", ou);
    textes.push(...ecrire(ctx, sst, [mots(c.sous_titre)], 107, 195, 0, "gauche", "le sous-titre"));
    ctx.fillStyle = BRUN;
    ctx.fillRect(107, 216, 111, 2);
    const { boites } = entete(ctx, undefined, c.titre, undefined, ou, 333, 125);
    textes.push(...boites);
    const n = c.items.length;
    const haut = 620;
    const pasRang = Math.min(310, (1880 - haut) / n);
    for (const [i, it] of c.items.entries()) {
      const y = haut + i * pasRang;
      const gauche = i % 2 === 0;
      const bx = gauche ? 45 : 640;
      bulle(ctx, bx, y + 10, 390, pasRang - 35);
      const ill = s.items![i];
      if ("image" in ill) await poser(ctx, ill.image, { x: bx + 30, y: y + 25, l: 330, h: pasRang - 65 }, true);
      else {
        // « À éviter » : une croix rouge dans la bulle.
        const cx = bx + 195, cy = y + 10 + (pasRang - 35) / 2;
        ctx.save();
        ctx.strokeStyle = "#E5484D";
        ctx.lineWidth = 9;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(cx - 34, cy - 34);
        ctx.lineTo(cx + 34, cy + 34);
        ctx.moveTo(cx + 34, cy - 34);
        ctx.lineTo(cx - 34, cy + 34);
        ctx.stroke();
        ctx.restore();
      }
      images.push({ x: bx, y: y + 10, l: 390, h: pasRang - 35, quoi: `la bulle ${i + 1}` });
      // Le numéro, en haut de la bulle.
      police(ctx, POLICE.titre, 92, -0.04);
      ctx.fillStyle = BRUN;
      const num = String(i + 1).padStart(2, "0");
      const wn = ctx.measureText(num).width;
      ctx.fillText(num, gauche ? 40 : 1032 - wn, y + 70);
      // Le nom, le badge, le conseil.
      const tx = gauche ? 470 : 605;
      const al: Aligne = gauche ? "gauche" : "droite";
      const nomSt = ajuster(ctx, { normal: POLICE.titreGras, taille: 58, serrage: -0.04, couleur: BRUN }, [it.nom], 560, "mot", ou, 0.7);
      const ln = couper(ctx, nomSt, it.nom, gauche ? 560 : 560);
      if (ln.length > 2) throw new Error(`${ou} : le nom « ${it.nom} » fait ${ln.length} lignes (2 au plus) : raccourcis`);
      const yNom = y + 78 + (ln.length === 1 ? 20 : 0);
      textes.push(...ecrire(ctx, nomSt, ln, tx, yNom, nomSt.taille, al, "le nom"));
      const yb = yNom + (ln.length - 1) * nomSt.taille + 24;
      police(ctx, POLICE.texteGras, 32);
      const wb = ctx.measureText(it.badge).width + 46;
      const xb = gauche ? tx : tx - wb;
      rectArrondi(ctx, xb, yb, wb, 54, 27);
      ctx.fillStyle = BRUN;
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText(it.badge, xb + 23, yb + 37);
      textes.push({ x: xb, y: yb, l: wb, h: 54, quoi: "le badge" });
      const noteSt = ajuster(ctx, { normal: POLICE.texteItalique, taille: 38, couleur: BRUN }, [it.note], 520, "lignes", ou, 0.68);
      const bn = ecrire(ctx, noteSt, [mots(it.note)], gauche ? tx + 26 : tx - 26, yb + 102, 0, al, "le conseil");
      textes.push(...bn);
      etincelle(ctx, gauche ? tx + 9 : tx - 9, yb + 102 - noteSt.taille * 0.3, 9);
    }
  } else if (s.type === "plan") {
    // Format « plan » (@kenziefit7) : une carte de séance, titre + italique, une ligne par exercice (vignette, nom, séries), un bonus.
    const c = contenu<TextePlan>(s, langue);
    const its = (s.items ?? []).filter((i): i is { image: string } => "image" in i);
    if (!c?.focus || c.titre?.length !== 2 || !c.chips || !c.bonus || !c.pied) throw new Error(`${ou} : le plan : focus, titre en 2 parties, chips, bonus et pied`);
    if (c.lignes?.length !== its.length || its.length < 4 || its.length > 6) throw new Error(`${ou} : le plan a 4 à 6 exercices, chacun avec son image et son texte`);
    // En-tête : petite ligne, titre en deux temps (gras + italique rose), pastille de mots-clés.
    police(ctx, POLICE.tiktokGras, 26, 0.18);
    ctx.fillStyle = GRIS;
    const wf = ctx.measureText(c.focus.toUpperCase()).width;
    ctx.fillText(c.focus.toUpperCase(), (L - wf) / 2, 140);
    textes.push({ x: (L - wf) / 2, y: 112, l: wf, h: 34, quoi: "la ligne du haut" });
    let tt = 118;
    const mesure = () => {
      police(ctx, POLICE.titre, tt, -0.04);
      const a = ctx.measureText(c.titre[0] + " ").width;
      police(ctx, POLICE.texteItalique, tt * 1.08);
      return [a, ctx.measureText(c.titre[1]).width];
    };
    let [wa, wb] = mesure();
    while (wa + wb > 940 && tt > 60) { tt -= 4; [wa, wb] = mesure(); }
    const x0 = (L - wa - wb) / 2;
    police(ctx, POLICE.titre, tt, -0.04);
    ctx.fillStyle = BRUN;
    ctx.fillText(c.titre[0] + " ", x0, 290);
    police(ctx, POLICE.texteItalique, tt * 1.08);
    ctx.fillStyle = "#C9808F";
    ctx.fillText(c.titre[1], x0 + wa, 290);
    textes.push({ x: x0, y: 290 - tt, l: wa + wb, h: tt * 1.1, quoi: "le titre" });
    police(ctx, POLICE.texteGras, 32, 0.05);
    const wc = ctx.measureText(c.chips).width + 70;
    if (wc > 940) throw new Error(`${ou} : les mots-clés du plan sont trop longs : raccourcis`);
    rectArrondi(ctx, (L - wc) / 2, 330, wc, 62, 31);
    ctx.strokeStyle = "#C9808F";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = BRUN;
    ctx.fillText(c.chips, (L - wc) / 2 + 35, 372);
    textes.push({ x: (L - wc) / 2 + 35, y: 338, l: wc - 70, h: 44, quoi: "les mots-clés" });
    // La carte des exercices.
    const n = its.length, ligneH = n >= 6 ? 168 : n === 5 ? 196 : 224;
    const cy = 440, chh = n * ligneH + 30;
    ctx.save();
    ctx.shadowColor = "rgba(57,38,31,0.14)";
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 10;
    rectArrondi(ctx, 50, cy, 980, chh, 34);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    ctx.restore();
    for (const [i, it] of its.entries()) {
      const y = cy + 15 + i * ligneH;
      if (i) { ctx.fillStyle = "#EFD9DB"; ctx.fillRect(100, y - 1, 880, 2); }
      ctx.fillStyle = "#C9808F";
      ctx.beginPath();
      ctx.arc(112, y + ligneH / 2, 27, 0, Math.PI * 2);
      ctx.fill();
      police(ctx, POLICE.titre, 34, 0);
      ctx.fillStyle = "#FFFFFF";
      const nm = String(i + 1);
      ctx.fillText(nm, 112 - ctx.measureText(nm).width / 2, y + ligneH / 2 + 12);
      const th = ligneH - 24, tw = Math.min(th * 1.333, 230);
      await poser(ctx, it.image, { x: 160, y: y + 12, l: tw, h: th });
      images.push({ x: 160, y: y + 12, l: tw, h: th, quoi: `la vignette ${i + 1}` });
      const ln = c.lignes[i];
      const bx = 160 + tw + 30;
      police(ctx, POLICE.texteGras, 34);
      const wb2 = ctx.measureText(ln.badge).width + 44;
      const nomSt = ajuster(ctx, { normal: POLICE.titreGras, taille: 44, serrage: -0.02, couleur: BRUN }, [ln.nom], 960 - bx - wb2 - 20, "mot", ou, 0.7);
      const ls = couper(ctx, nomSt, ln.nom, 960 - bx - wb2 - 20);
      if (ls.length > 2) throw new Error(`${ou} : le nom « ${ln.nom} » fait ${ls.length} lignes (2 au plus) : raccourcis`);
      textes.push(...ecrire(ctx, nomSt, ls, bx, y + ligneH / 2 + 12 - (ls.length - 1) * 24, 48, "gauche", "le nom"));
      police(ctx, POLICE.texteGras, 34);
      rectArrondi(ctx, 1000 - wb2, y + ligneH / 2 - 29, wb2, 58, 29);
      ctx.fillStyle = BRUN;
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText(ln.badge, 1000 - wb2 + 22, y + ligneH / 2 + 11);
      textes.push({ x: 1000 - wb2 + 22, y: y + ligneH / 2 - 18, l: wb2 - 44, h: 40, quoi: "les séries" });
    }
    // Le bonus et le pied.
    const by = cy + chh + 40;
    rectArrondi(ctx, 50, by, 980, 190, 30);
    ctx.fillStyle = "#F4D9DC";
    ctx.fill();
    police(ctx, POLICE.titreGras, 38, -0.01);
    ctx.fillStyle = BRUN;
    ctx.fillText(c.bonus.titre, 90, by + 62);
    textes.push({ x: 90, y: by + 32, l: ctx.measureText(c.bonus.titre).width, h: 38, quoi: "le titre du bonus" });
    const bst: Style = { normal: POLICE.texte, gras: POLICE.texteGras, taille: 38, couleur: BRUN };
    const bl = couper(ctx, bst, c.bonus.texte, 880);
    if (bl.length > 3) throw new Error(`${ou} : le bonus fait ${bl.length} lignes (3 au plus) : raccourcis`);
    textes.push(...ecrire(ctx, bst, bl, 90, by + 112, 46, "gauche", "le texte du bonus"));
    police(ctx, POLICE.texteItalique, 36);
    ctx.fillStyle = GRIS;
    const wp = ctx.measureText(c.pied).width;
    ctx.fillText(c.pied, (L - wp) / 2, by + 190 + 70);
    textes.push({ x: (L - wp) / 2, y: by + 190 + 40, l: wp, h: 36, quoi: "le pied" });
    if (by + 190 + 80 > H - 40) throw new Error(`${ou} : le plan est trop haut`);
  } else if (s.type === "carte") {
    // Format « cartes » (@kenziefit7) : une infographie par carte, trois dispositions : lignes (avec ou sans image), tuiles 2 × 3, deux colonnes.
    const c = contenu<TexteCarte>(s, langue);
    if (!c?.focus || c.titre?.length !== 2 || !c.sous || !s.mode) throw new Error(`${ou} : la carte : focus, titre en 2 parties, sous-titre et disposition`);
    police(ctx, POLICE.tiktokGras, 26, 0.18);
    ctx.fillStyle = GRIS;
    const wf = ctx.measureText(c.focus.toUpperCase()).width;
    ctx.fillText(c.focus.toUpperCase(), (L - wf) / 2, 140);
    textes.push({ x: (L - wf) / 2, y: 112, l: wf, h: 34, quoi: "la ligne du haut" });
    let tt = 118;
    const mesure = () => {
      police(ctx, POLICE.titre, tt, -0.04);
      const a = ctx.measureText(c.titre[0] + " ").width;
      police(ctx, POLICE.texteItalique, tt * 1.08);
      return [a, ctx.measureText(c.titre[1]).width];
    };
    let [wa, wb] = mesure();
    while (wa + wb > 940 && tt > 56) { tt -= 4; [wa, wb] = mesure(); }
    const x0 = (L - wa - wb) / 2;
    police(ctx, POLICE.titre, tt, -0.04);
    ctx.fillStyle = BRUN;
    ctx.fillText(c.titre[0] + " ", x0, 290);
    police(ctx, POLICE.texteItalique, tt * 1.08);
    ctx.fillStyle = "#C9808F";
    ctx.fillText(c.titre[1], x0 + wa, 290);
    textes.push({ x: x0, y: 290 - tt, l: wa + wb, h: tt * 1.1, quoi: "le titre" });
    police(ctx, POLICE.texteGras, 32, 0.05);
    const wc = ctx.measureText(c.sous).width + 70;
    if (wc > 940) throw new Error(`${ou} : le sous-titre de la carte est trop long : raccourcis`);
    rectArrondi(ctx, (L - wc) / 2, 330, wc, 62, 31);
    ctx.strokeStyle = "#C9808F";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = BRUN;
    ctx.fillText(c.sous, (L - wc) / 2 + 35, 372);
    textes.push({ x: (L - wc) / 2 + 35, y: 338, l: wc - 70, h: 44, quoi: "le sous-titre" });
    const cy = 440, chh = s.mode === "colonnes" ? 1140 : 1280;
    ctx.save();
    ctx.shadowColor = "rgba(57,38,31,0.14)";
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 10;
    rectArrondi(ctx, 50, cy, 980, chh, 34);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    ctx.restore();
    const rond = (x: number, y: number, n: number) => {
      ctx.fillStyle = "#C9808F";
      ctx.beginPath();
      ctx.arc(x, y, 27, 0, Math.PI * 2);
      ctx.fill();
      police(ctx, POLICE.titre, 34, 0);
      ctx.fillStyle = "#FFFFFF";
      const nm = String(n);
      ctx.fillText(nm, x - ctx.measureText(nm).width / 2, y + 12);
    };
    const tst: Style = { normal: POLICE.texte, gras: POLICE.texteGras, taille: 46, couleur: BRUN };
    if (s.mode === "lignes") {
      const ls0 = c.lignes ?? [];
      const its = (s.items ?? []).filter((i): i is { image: string } => "image" in i);
      const avecImg = its.length > 0;
      if (avecImg && its.length !== ls0.length) throw new Error(`${ou} : une image par ligne`);
      if (ls0.length < 3 || ls0.length > 7) throw new Error(`${ou} : 3 à 7 lignes`);
      const ligneH = Math.floor((chh - 50) / ls0.length);
      for (const [i, ln] of ls0.entries()) {
        const y = cy + 25 + i * ligneH;
        if (i) { ctx.fillStyle = "#EFD9DB"; ctx.fillRect(100, y - 1, 880, 2); }
        let tx = 160;
        if (avecImg) {
          const th = Math.min(ligneH - 50, 250), tw = Math.min(th * 1.333, 330);
          await poser(ctx, its[i].image, { x: 90, y: y + (ligneH - th) / 2, l: tw, h: th });
          images.push({ x: 90, y: y + (ligneH - th) / 2, l: tw, h: th, quoi: `l'image ${i + 1}` });
          tx = 90 + tw + 36;
        } else rond(112, y + ligneH / 2, i + 1);
        const largeur = 990 - tx;
        const tiSt = ajuster(ctx, { normal: POLICE.titreGras, taille: avecImg ? 56 : 50, serrage: -0.02, couleur: BRUN }, [ln.titre], largeur, "mot", ou, 0.6);
        const lt = couper(ctx, tiSt, ln.titre, largeur);
        if (lt.length > 2) throw new Error(`${ou} : le titre « ${ln.titre} » fait ${lt.length} lignes (2 au plus) : raccourcis`);
        const lx = couper(ctx, tst, ln.texte, largeur);
        const nbl = lt.length + lx.length;
        if (nbl * 54 + 20 > ligneH) throw new Error(`${ou} : la ligne ${i + 1} est trop longue : raccourcis`);
        const haut = y + (ligneH - (lt.length * (tiSt.taille + 6) + lx.length * 54)) / 2;
        textes.push(...ecrire(ctx, tiSt, lt, tx, haut + tiSt.taille * 0.85, tiSt.taille + 6, "gauche", "le titre de la ligne"));
        textes.push(...ecrire(ctx, tst, lx, tx, haut + lt.length * (tiSt.taille + 6) + 40, 54, "gauche", "le texte de la ligne"));
      }
    } else if (s.mode === "tuiles") {
      const ts = c.tuiles ?? [];
      if (ts.length !== 6) throw new Error(`${ou} : 6 tuiles`);
      const tl = 440, th = 390;
      for (const [i, t] of ts.entries()) {
        const x = 80 + (i % 2) * (tl + 40), y = cy + 40 + Math.floor(i / 2) * (th + 15);
        rectArrondi(ctx, x, y, tl, th - 20, 28);
        ctx.fillStyle = "#FBF1F2";
        ctx.fill();
        rond(x + 50, y + 55, i + 1);
        const tiSt = ajuster(ctx, { normal: POLICE.titreGras, taille: 54, serrage: -0.02, couleur: BRUN }, [t.titre], tl - 40, "mot", ou, 0.6);
        const lt = couper(ctx, tiSt, t.titre, tl - 40);
        if (lt.length > 2) throw new Error(`${ou} : « ${t.titre} » fait ${lt.length} lignes (2 au plus) : raccourcis`);
        textes.push(...ecrire(ctx, tiSt, lt, x + 24, y + 140, tiSt.taille + 6, "gauche", "le titre de la tuile"));
        const lx = couper(ctx, { ...tst, taille: 44 }, t.texte, tl - 48);
        if (lx.length > 3) throw new Error(`${ou} : le texte de « ${t.titre} » fait ${lx.length} lignes (3 au plus) : raccourcis`);
        textes.push(...ecrire(ctx, { ...tst, taille: 44 }, lx, x + 24, y + 140 + (lt.length - 1) * (tiSt.taille + 6) + 58, 50, "gauche", "le texte de la tuile"));
      }
    } else {
      const cols = c.colonnes ?? [];
      if (cols.length !== 2) throw new Error(`${ou} : 2 colonnes`);
      const cl = 430;
      for (const [i, col] of cols.entries()) {
        const x = 80 + i * (cl + 80);
        police(ctx, POLICE.titreGras, 40, -0.01);
        const wt = ctx.measureText(col.titre).width + 50;
        if (wt > cl + 40) throw new Error(`${ou} : le titre de colonne « ${col.titre} » est trop long : raccourcis`);
        rectArrondi(ctx, x, cy + 50, wt, 74, 37);
        ctx.fillStyle = BRUN;
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.fillText(col.titre, x + 25, cy + 100);
        textes.push({ x: x + 25, y: cy + 70, l: wt - 50, h: 44, quoi: "le titre de colonne" });
        let y = cy + 190;
        for (const pu of col.puces) {
          const lx = couper(ctx, tst, pu, cl - 70);
          if (lx.length > 5) throw new Error(`${ou} : « ${pu} » fait ${lx.length} lignes (4 au plus) : raccourcis`);
          ctx.fillStyle = "#C9808F";
          ctx.beginPath();
          ctx.arc(x + 18, y - 12, 14, 0, Math.PI * 2);
          ctx.fill();
          textes.push(...ecrire(ctx, tst, lx, x + 52, y, 54, "gauche", "la puce"));
          y += lx.length * 54 + 90;
        }
        if (y > cy + chh - 190) throw new Error(`${ou} : la colonne est trop haute : raccourcis`);
      }
      ctx.fillStyle = "#EFD9DB";
      ctx.fillRect(L / 2 - 1, cy + 190, 2, 680);
      if (c.verdict) {
        rectArrondi(ctx, 80, cy + chh - 190, 920, 130, 30);
        ctx.fillStyle = "#F4D9DC";
        ctx.fill();
        const vs: Style = { normal: POLICE.titreGras, taille: 40, serrage: -0.01, couleur: BRUN };
        const vl = couper(ctx, vs, c.verdict, 840);
        if (vl.length > 2) throw new Error(`${ou} : le verdict fait ${vl.length} lignes (2 au plus) : raccourcis`);
        textes.push(...ecrire(ctx, vs, vl, L / 2, cy + chh - 190 + 78 - (vl.length - 1) * 24, 52, "centre", "le verdict"));
      }
    }
  } else if (s.type === "photo") {
    // Format « photos » (journal en photos) : une photo plein cadre, son texte natif de TikTok.
    const c = contenu<TexteCouverture>(s, langue);
    if (!c?.texte) throw new Error(`${ou} : le texte de la photo`);
    if (!s.image) throw new Error(`${ou} : l'image de la photo`);
    const img = await image(s.image);
    const k = Math.max(L / img.width, H / img.height);
    ctx.drawImage(img, (L - img.width * k) / 2, (H - img.height * k) / 2, img.width * k, img.height * k);
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.fillRect(0, 0, L, H);
    textes.push(...texteTiktok(ctx, c.texte, s.texte_y ?? 300, ou, "le texte de la photo", 56));
  } else if (s.type === "exercice") {
    const c = contenu<TexteExercice>(s, langue);
    if (!c?.nom || !c.muscle || !c.series) throw new Error(`${ou} : le nom, le muscle et les séries de l'exercice`);
    if (!s.fond || !s.exo) throw new Error(`${ou} : le fond et le rendu de l'exercice`);
    await fondSombre(ctx, s.fond, 0.45);
    textes.push(puce(ctx, c.nom, L / 2, 280, 76, 940, ou, "le nom", true));
    const cx0 = 70, cw = 940, cy = 500, ch = Math.round(cw * 0.75);
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.35)";
    ctx.shadowBlur = 30;
    rectArrondi(ctx, cx0, cy, cw, ch, 36);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    ctx.restore();
    await poser(ctx, s.exo, { x: cx0 + 20, y: cy + 20, l: cw - 40, h: ch - 40 });
    images.push({ x: cx0, y: cy, l: cw, h: ch, quoi: "la carte de l'exercice" });
    textes.push(puce(ctx, c.muscle, L / 2, cy + ch + 70, 54, 940, ou, "le muscle", true));
    textes.push(puce(ctx, c.series, L / 2, cy + ch + 250, 56, 940, ou, "les séries", true));
  } else {
    throw new Error(`${ou} : type de slide inconnu (${s.type})`);
  }

  for (const b of textes) {
    if (b.x < 16 || b.x + b.l > L - 16 || b.y < 12 || b.y + b.h > H - 40) throw new Error(`${ou} : ${b.quoi} sort de la slide : raccourcis`);
    for (const i of images) {
      if (b.x < i.x + i.l - 4 && b.x + b.l > i.x + 4 && b.y < i.y + i.h - 4 && b.y + b.h > i.y + 4) throw new Error(`${ou} : ${b.quoi} touche ${i.quoi} : raccourcis`);
    }
  }
  return retirerMetadonnees(canvas.toBuffer("image/jpeg", QJ));
}
