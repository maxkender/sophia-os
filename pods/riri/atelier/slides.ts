// Le rendu des remakes de @ririlvrx (Calyra).
//
// Sans IA (podz 100 % podz) : on part de SES slides (images/source/<son
// post>/<n>.jpg, relevées par `npm run veille` puis `npm run source`, ramenées
// de 1170 × 2080 à 1080 × 1920). Ses diaporamas glow-up sont en 9:16 sur un
// blanc uni : son pseudo « ♡ ririlvrx ♡ » en haut (style Typewriter de TikTok),
// ses titres et ses listes dans le style Serif de TikTok (noir, très gras,
// centrés), ses cliparts, ses collages de produits.
//
// Le rendu garde SA slide entière (ses cliparts, ses photos, au pixel près) et
// ne touche qu'à ses textes : chaque `bloc` efface sa `zone` (repeinte de la
// couleur de son fond, mesurée sur le pourtour de la zone : son blanc est uni,
// rien n'est inventé), puis écrit le texte de la langue à SA taille, SON pas et
// SA couleur, centré sur SON axe. `effacer` retire d'autres choses à lui (son
// pseudo, toujours) de la même façon.
//
// LA slide Calyra (une seule, au milieu : `image: "blanc"`, son blanc uni en
// 1080 × 1920) porte ses blocs (titre et phrase dans SON style), une vraie photo
// de la banque de l'OS (`photos`) et la vraie carte « calories et macros » de
// l'appli (`calyra` : sa capture, libellés réécrits dans la langue, une colonne
// entourée, la pastille Calyra). Règles : pods/CALYRA.md.
//
// Un bloc garde sa première ligne de base (`ancre: "haut"`, ses listes) ou sa
// dernière (`ancre: "bas"`). Un texte qui sort de ses bornes (`min`, `max`) est
// réduit, jusqu'à 80 % ; au-delà, le rendu s'arrête : raccourcis-le.
// Dans un texte : `\n` force un retour à la ligne, `*mots*` prend sa couleur
// d'accent (`accent` du bloc).

import { createCanvas, loadImage, type SKRSContext2D } from "@napi-rs/canvas";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { POLICE } from "./polices.ts";

export const RACINE = join(import.meta.dirname, "..");
export const L = 1080;
/** Ses slides en 9:16 (1170 × 2080 chez elle, 1080 × 1920 ici) ; la slide Calyra aussi. */
export const H = 1920;
/** Hauteurs de Source Serif 4 Black (en em) : haut d'un « l », bas d'un « p ». */
const ASC = 0.73;
const DESC = 0.23;
const CORAIL = "#F06C5E";
const CAPTURE_CALYRA = "assets/calyra/capture-accueil.png";
const LOGO_CALYRA = "assets/calyra/logo.png";

export type Box = [number, number, number, number];
export type Bloc = {
  /** L'id du texte dans la langue. */
  id: string;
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
  /** La zone de SON texte, effacée (repeinte de son fond) avant d'écrire le nôtre ; absente quand la slide la repeint avec `peindre` (son texte sur deux fonds). */
  zone?: Box;
  /** Sa police : « serif » (défaut, son Serif TikTok en Source Serif 4 Black) ou « inter » (ses captures iOS : Inter Regular). */
  police?: "serif" | "inter";
  /** « centre » (défaut, centré sur `cx`) ou « gauche » (ses listes iOS : chaque ligne commence à `cx`). */
  aligne?: "centre" | "gauche";
};
export type Slide = {
  /** Sa slide (images/source/<son post>/<n>.jpg) : gardée entière, seuls ses textes changent ; « blanc » : la slide Calyra, sur son blanc uni. */
  image: string;
  blocs: Bloc[];
  /** D'autres zones à elle, effacées de la même façon (son pseudo « ♡ ririlvrx ♡ », toujours). */
  effacer?: Box[];
  /** Des aplats de SES couleurs posés après l'effacement, là où son texte chevauche deux fonds (le bas gris d'une de ses photos et son blanc) : [x, y, l, h, "#rrggbb"]. */
  peindre?: [number, number, number, number, string][];
  /** Un dessin à elle (la flèche rose de sa checklist) recollé au bout de la première ligne d'un bloc, sa traduction pouvant être plus longue : `src` [x, y, l, h] pris sur SA slide intacte (puis effacé), `apres` l'id du bloc, `ecart` px. */
  coller?: { src: Box; apres: string; ecart: number };
  /** Sa capture de checklist iOS (noire, posée au centre) : elle ne porte pas son pseudo. */
  sans_pseudo?: boolean;
  /** La slide Calyra : de vraies photos de la banque de l'OS (cadre [x, y, l, h], recadrage, coins arrondis). */
  photos?: Photo[];
  /** La slide Calyra : la carte (x, y de son coin, largeur), la colonne entourée, ses libellés par langue. */
  calyra?: { x: number; y: number; largeur: number; colonne?: "proteines" | "glucides" | "lipides"; carte: Record<string, Carte> };
  [langue: string]: unknown;
};
/** Une photo de la banque de l'OS posée sur son blanc : le cadre [x, y, l, h], le recadrage de la photo, le rayon de ses coins. */
export type Photo = { src: string; cadre: Box; recadrage?: Box; rayon?: number };
/** Les libellés de la carte Calyra, dans la langue du compte. */
export type Carte = { calories: string; proteines: string; lipides: string; glucides: string };
/** D'où vient chaque image : sa slide (son post, sa slide), ou une photo de la banque de l'OS (son id). */
export type Provenance = { source: string; url?: string; slide?: number; banque?: string };
export type Post = {
  id: string;
  format: "remake";
  source: { url: string; vues: number; publie_le?: string; accroche: string };
  titre: Record<string, string>;
  legendes: Record<string, string>;
  musique: { titre: string; url: string };
  notes?: string;
  /** D'où vient chaque image : ses slides (son post, sa slide), les photos de la banque (leur id). */
  images: Record<string, Provenance>;
  slides: Slide[];
  type_bleo?: "full_test" | "declinaison";
  parent_contenu_id?: string;
  /** Un remake d'un post prouvé (pods/ROUTINE.md §4.4) : son lien. */
  remake_de?: string;
};

export function lirePost(id: string): Post {
  return JSON.parse(readFileSync(join(RACINE, "posts", `${id}.json`), "utf8")) as Post;
}
export const estSlideApp = (s: Slide) => !!s.calyra;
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
      post.slides.every((s) => (!s.calyra || !!s.calyra.carte[l]) && ids(s).every((i) => typeof (s[l] as Record<string, string> | undefined)?.[i] === "string" && (s[l] as Record<string, string>)[i].trim() !== "")),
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

const fonte = (b: Bloc, taille: number) => `${taille}px "${b.police === "inter" ? POLICE.ios : POLICE.texte}"`;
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
  const x0 = b.aligne === "gauche" ? b.cx : b.cx - largeur / 2;
  ctx.save();
  ctx.font = fonte(b, taille);
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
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

function rectArrondi(ctx: SKRSContext2D, x: number, y: number, l: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + l, y, x + l, y + h, r);
  ctx.arcTo(x + l, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + l, y, r);
  ctx.closePath();
}

/** La carte Calyra : la vraie carte « calories et macros » de l'appli (sa capture), libellés réécrits, une colonne entourée, la pastille logo. */
async function carteCalyra(ctx: SKRSContext2D, c: NonNullable<Slide["calyra"]>, langue: string) {
  const t = c.carte[langue];
  if (!t) throw new Error(`${langue} : libellés de la carte Calyra manquants`);
  const cap = await loadImage(readFileSync(join(RACINE, CAPTURE_CALYRA)));
  // La carte flottante de la capture (648 × 1400) : x 86-546, y 652-966.
  const cx = 86, cy = 652, cl = 460, ch = 314;
  const k = c.largeur / cl;
  const l = cl * k, h = ch * k;
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.shadowColor = "rgba(60,50,40,0.20)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 14;
  rectArrondi(ctx, 0, 0, l, h, 30 * k);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.save();
  rectArrondi(ctx, 0, 0, l, h, 30 * k);
  ctx.clip();
  ctx.drawImage(cap, cx, cy, cl, ch, 0, 0, l, h);
  ctx.restore();
  const efface = (ax: number, ay: number, al: number, ah: number) => {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(ax * k, ay * k, al * k, ah * k);
  };
  const ecrit = (s: string, ax: number, ay: number, max: number, taille: number, centre = false) => {
    let tt = taille;
    ctx.font = `${tt * k}px ${POLICE.carte}`;
    while (ctx.measureText(s).width > max * k && tt > 9) ctx.font = `${(tt -= 0.5) * k}px ${POLICE.carte}`;
    ctx.fillStyle = "#5B5B5B";
    ctx.textAlign = centre ? "center" : "left";
    ctx.fillText(s, ax * k, ay * k);
    return ctx.measureText(s).width / k;
  };
  efface(182, 86, 104, 30);
  ecrit(t.calories, 232, 107, 100, 18, true);
  efface(85, 220, 108, 26);
  efface(216, 220, 96, 26);
  efface(335, 220, 122, 26);
  const fins = {
    proteines: 88 + ecrit(t.proteines, 88, 239, 104, 16.5),
    lipides: 219 + ecrit(t.lipides, 219, 239, 92, 16.5),
    glucides: 338 + ecrit(t.glucides, 338, 239, 108, 16.5),
  };
  // La colonne du conseil : entourée (ses icônes commencent à x 62, 196, 316 ; ses barres finissent à 146, 272, 408).
  const col = c.colonne ?? "proteines";
  const [gauche, droiteMin, droiteMax] = { proteines: [46, 164, 186], lipides: [180, 278, 310], glucides: [294, 412, 454] }[col];
  const droite = Math.min(droiteMax, Math.max(droiteMin, fins[col] + 8));
  ctx.strokeStyle = CORAIL;
  ctx.lineWidth = 3.4 * k;
  rectArrondi(ctx, gauche * k, 212 * k, (droite - gauche) * k, 86 * k, 16 * k);
  ctx.stroke();
  ctx.restore();
  // La pastille « Calyra » (logo et nom) posée sur le haut de la carte.
  const ph = 66 * (k / 1.15), lg = ph * 0.7;
  ctx.font = `${ph * 0.46}px ${POLICE.carteGras}`;
  const pl = ph * 0.18 + lg + ph * 0.2 + ctx.measureText("Calyra").width + ph * 0.42;
  const px = c.x + (l - pl) / 2, py = c.y - ph * 0.5;
  ctx.save();
  ctx.translate(px, py);
  ctx.shadowColor = "rgba(60,50,40,0.18)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  rectArrondi(ctx, 0, 0, pl, ph, ph / 2);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.save();
  rectArrondi(ctx, ph * 0.18, (ph - lg) / 2, lg, lg, lg * 0.24);
  ctx.clip();
  ctx.drawImage(await loadImage(readFileSync(join(RACINE, LOGO_CALYRA))), ph * 0.18, (ph - lg) / 2, lg, lg);
  ctx.restore();
  ctx.fillStyle = "#1F4A3B";
  ctx.textAlign = "left";
  ctx.fillText("Calyra", ph * 0.18 + lg + ph * 0.2, ph * 0.66);
  ctx.restore();
}

/** Rend une slide dans une langue : JPEG 1080 × 1920 (son format), sans métadonnées. */
export async function rendreSlide(post: Post, s: Slide, langue: string, qualite = 92): Promise<Buffer> {
  const blanc = s.image === "blanc";
  const sienne = blanc ? null : await loadImage(join(RACINE, s.image));
  if (sienne && (sienne.width !== L || sienne.height !== H)) throw new Error(`${s.image} : ${sienne.width} × ${sienne.height}, pas ${L} × ${H} (npm run source)`);
  const c = createCanvas(L, H);
  const ctx = c.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, L, H);
  if (sienne) ctx.drawImage(sienne, 0, 0);
  // D'abord tout effacer (sur SA slide intacte), puis poser et écrire.
  const colle = s.coller ? ctx.getImageData(...s.coller.src) : null;
  const zones = [...(s.effacer ?? []), ...s.blocs.flatMap((b) => (b.zone ? [b.zone] : []))];
  const couleurs = zones.map((z) => fondAutour(ctx, z));
  zones.forEach((z, i) => {
    ctx.fillStyle = couleurs[i];
    ctx.fillRect(z[0], z[1], z[2], z[3]);
  });
  for (const [x, y, l, h, c] of s.peindre ?? []) {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, l, h);
  }
  for (const p of s.photos ?? []) {
    const img = await loadImage(readFileSync(join(RACINE, p.src)));
    const [sx, sy, sl, sh] = p.recadrage ?? [0, 0, img.width, img.height];
    ctx.save();
    if (p.rayon) {
      rectArrondi(ctx, p.cadre[0], p.cadre[1], p.cadre[2], p.cadre[3], p.rayon);
      ctx.clip();
    }
    ctx.drawImage(img, sx, sy, sl, sh, ...p.cadre);
    ctx.restore();
  }
  for (const b of s.blocs) {
    const p = placer(ctx, s, b, langue, post.id);
    p.lignes.forEach((l, i) => ecrire(ctx, l, b, p.base0 + i * p.pas, p.taille));
    if (colle && s.coller?.apres === b.id) {
      const l0 = mesure(ctx, chaine(p.lignes[0]), b, p.taille);
      const x0 = b.aligne === "gauche" ? b.cx : b.cx - l0 / 2;
      ctx.putImageData(colle, Math.round(x0 + l0 + s.coller.ecart), s.coller.src[1]);
    }
  }
  if (s.calyra) await carteCalyra(ctx, s.calyra, langue);
  return retirerMetadonnees(c.toBuffer("image/jpeg", qualite));
}
