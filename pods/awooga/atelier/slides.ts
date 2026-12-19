// Le rendu des remakes de @awoogaworld (Calyra).
//
// Sans IA (podz 100 % podz) : on part de SES slides (images/source/<son
// post>/<n>.jpg, relevées par `npm run veille` puis `npm run source`, ramenées
// à 1080 de large dans leur format : 3:4 en général, 1170 × 1560 chez lui,
// 1080 × 1440 ici). Ses glow-up pour hommes : des grilles « TITRE, sa carte de
// filtre TikTok = un visage » sur un fond crème, des « 99 % / 1 % », des
// schémas, des aliments fléchés.
//
// Le rendu garde SA slide entière (ses visages, ses cartes de filtres, ses
// photos, au pixel près) et ne touche qu'à ses textes : chaque `bloc` efface sa
// `zone` (repeinte de la couleur de son fond, mesurée sur le pourtour de la
// zone : son crème est uni, rien n'est inventé), puis écrit le texte de la
// langue à SA taille, SON pas et SA couleur, centré sur SON axe. `effacer`
// retire d'autres choses à lui (sa pub d'appli, son « (LINK IN BIO) ») de la
// même façon.
//
// LA slide Calyra (`app: true`, une seule, ni la couverture ni la dernière)
// est SA slide de pub d'appli (Depuff AI, LooksLab…) : sa case de pub effacée
// devient la case Calyra dans son style, ses blocs (« CALYRA APP », « TO TRACK
// YOUR PROTEIN ») et `carteNoire`, une carte noire comme ses cartes de filtres
// (le logo de Calyra, « Calyra », une ligne grise), son « = » et son visage
// gardés. Quand sa pub prend toute la slide, `image: "blanc"` (son crème, `fond`)
// avec une vraie photo de la banque (`photos`) et la vraie carte de l'appli
// (`calyra`). Règles : pods/CALYRA.md.
//
// Un bloc garde sa première ligne de base (`ancre: "haut"`) ou sa dernière
// (`ancre: "bas"`). Un texte qui sort de ses bornes (`min`, `max`) est réduit,
// jusqu'à 80 % ; au-delà, le rendu s'arrête : raccourcis-le.
// Dans un texte : `\n` force un retour à la ligne, `*mots*` prend sa couleur
// d'accent (`accent` du bloc).

import { createCanvas, loadImage, type SKRSContext2D } from "@napi-rs/canvas";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { POLICE } from "./polices.ts";

export const RACINE = join(import.meta.dirname, "..");
export const L = 1080;
/** Ses slides en 3:4 (1170 × 1560 chez lui, 1080 × 1440 ici) ; une slide « blanc » aussi. */
export const H = 1440;
/** Hauteurs de Poppins Bold (en em) : haut d'une capitale, bas d'un « Ą » ou d'un « p ». */
const ASC = 0.71;
const DESC = 0.2;
/** Son fond crème (une slide « blanc »). */
export const CREME = "#FDF9EC";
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
  ancre?: "haut" | "bas" | "milieu";
  /** Bornes du texte écrit : le haut de la première ligne ≥ `min`, le bas de la dernière ≤ `max`. */
  min: number;
  max: number;
  /** Ses lignes soulignées (le titre de sa slide bleue) : `[écart sous la ligne de base, épaisseur]`. */
  souligne?: [number, number];
  /** La zone de SON texte, effacée (repeinte de son fond) avant d'écrire le nôtre. */
  zone: Box;
  /** Son texte cerclé (ses légendes TikTok blanches cerclées de noir) : `[couleur, épaisseur du trait en px à sa taille]`. */
  contour?: [string, number];
  /** Ses lignes alignées à gauche sur `cx` (ses légendes d'étapes), centrées par défaut. */
  aligne?: "gauche" | "droite";
  /** Sa police : Poppins Bold (défaut) ou « tiktok », la police des légendes TikTok. */
  police?: "tiktok" | "oswald" | "archivo";
  /** Son titre penché (« eye workout »). */
  italique?: boolean;
  /** Ses légendes TikTok sur fond de couleur : chaque ligne posée sur un rectangle arrondi `[couleur, marge horizontale, marge verticale, rayon]` (à sa taille). */
  surligne?: [string, number, number, number];
};
export type Slide = {
  /** Sa slide (images/source/<son post>/<n>.jpg) : gardée entière, seuls ses textes changent ; « blanc » : une slide Calyra entière, sur son crème (`fond`). */
  image: string;
  /** Ses images de tailles diverses (une photo, un schéma) : posées au milieu d'une toile noire `[largeur, hauteur]` (1080 × 1920, le cadre de TikTok), réduites si elles dépassent. */
  toile?: [number, number];
  /** La hauteur d'une slide « blanc » (1440 par défaut ; 1920 dans une toile 9:16). */
  hauteur?: number;
  /** La couleur d'une slide « blanc » (son crème par défaut). */
  fond?: string;
  /** Son fond en dégradé (ses podiums gris) : chaque zone est repeinte du dégradé de son pourtour (interpolé), pas d'une couleur unie. */
  degrade?: boolean;
  /** LA slide Calyra (sa slide de pub d'appli, devenue la slide Calyra). */
  app?: boolean;
  /** La case Calyra : une carte noire comme ses cartes de filtres (coin, largeur, hauteur), le logo de Calyra, « Calyra », une ligne grise par langue. */
  carteNoire?: { x: number; y: number; largeur: number; hauteur: number; ligne: Record<string, string> };
  blocs: Bloc[];
  /** Une marque lisible sur une de ses images (un flacon, un tube) : floutée sur place, `[x, y, l, h, rayon du flou]`. */
  flou?: [number, number, number, number, number][];
  /** D'autres zones à lui, effacées de la même façon (sa pub d'appli, son « (LINK IN BIO) »). */
  effacer?: Box[];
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
export const estSlideApp = (s: Slide) => s.app === true;
const ids = (s: Slide) => s.blocs.map((b) => b.id);
/** Les textes d'une slide dans une langue, sans les marques d'accent. */
export function textesSlide(s: Slide, langue: string): string {
  const t = (s[langue] ?? {}) as Record<string, string>;
  return ids(s)
    .map((i) => (t[i] ?? "").replace(/\*/g, "").replace(/\u00a0/g, " "))
    .join("\n");
}
/** Une langue est complète quand le titre, la légende et chaque texte de chaque slide sont écrits. */
export function languesCompletes(post: Post): string[] {
  return Object.keys(post.titre).filter(
    (l) =>
      (post.titre[l] ?? "").trim() !== "" &&
      (post.legendes[l] ?? "").trim() !== "" &&
      post.slides.every((s) => (!s.calyra || !!s.calyra.carte[l]) && (!s.carteNoire || !!s.carteNoire.ligne[l]?.trim()) && ids(s).every((i) => typeof (s[l] as Record<string, string> | undefined)?.[i] === "string" && (s[l] as Record<string, string>)[i].trim() !== "")),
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

/** Son fond en dégradé : la zone repeinte d'un dégradé interpolé de son pourtour (bords lissés, patch de Coons), sans rien inventer. */
function degradeAutour(ctx: SKRSContext2D, [x, y, w, h]: Box) {
  fondAutour(ctx, [x, y, w, h]); // même contrôle : un pourtour sans dessin
  const W = ctx.canvas.width, Hc = ctx.canvas.height;
  const bande = (x0: number, y0: number, l: number, hh: number) => ctx.getImageData(Math.max(0, x0), Math.max(0, y0), l, hh).data;
  const moyLigne = (yy: number) => {
    const d = bande(x, yy, w, 3);
    return Array.from({ length: w }, (_, i) => [0, 1, 2].map((c) => (d[i * 4 + c] + d[(w + i) * 4 + c] + d[(2 * w + i) * 4 + c]) / 3));
  };
  const moyColonne = (xx: number) => {
    const d = bande(xx, y, 3, h);
    return Array.from({ length: h }, (_, j) => [0, 1, 2].map((c) => (d[(j * 3) * 4 + c] + d[(j * 3 + 1) * 4 + c] + d[(j * 3 + 2) * 4 + c]) / 3));
  };
  const lisser = (v: number[][], r = 6) => v.map((_, i) => [0, 1, 2].map((c) => {
    let s = 0, n = 0;
    for (let k = Math.max(0, i - r); k <= Math.min(v.length - 1, i + r); k++) { s += v[k][c]; n++; }
    return s / n;
  }));
  const T = lisser(moyLigne(Math.max(0, y - 4))), B = lisser(moyLigne(Math.min(Hc - 3, y + h + 1)));
  const G = lisser(moyColonne(Math.max(0, x - 4))), D = lisser(moyColonne(Math.min(W - 3, x + w + 1)));
  const c00 = T[0], c10 = T[w - 1], c01 = B[0], c11 = B[w - 1];
  const img = ctx.createImageData(w, h);
  for (let j = 0; j < h; j++) {
    const v = (j + 0.5) / h;
    for (let i = 0; i < w; i++) {
      const u = (i + 0.5) / w;
      for (let c = 0; c < 3; c++) {
        const val = (1 - v) * T[i][c] + v * B[i][c] + (1 - u) * G[j][c] + u * D[j][c]
          - ((1 - u) * (1 - v) * c00[c] + u * (1 - v) * c10[c] + (1 - u) * v * c01[c] + u * v * c11[c]);
        img.data[(j * w + i) * 4 + c] = Math.max(0, Math.min(255, Math.round(val)));
      }
      img.data[(j * w + i) * 4 + 3] = 255;
    }
  }
  return img;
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

const fonte = (b: Bloc, taille: number) => `${b.italique ? "italic " : ""}${taille}px "${b.police ? POLICE[b.police] : POLICE.texte}", "${POLICE.secours}"`;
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
  const x0 = b.aligne === "gauche" ? b.cx : b.aligne === "droite" ? b.cx - largeur : b.cx - largeur / 2;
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
    if (b.contour) {
      ctx.strokeStyle = b.contour[0];
      ctx.lineWidth = b.contour[1] * (taille / b.taille) * 2;
      ctx.lineJoin = "round";
      ctx.strokeText(s.slice(i, j + 1), x, base);
    }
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
    let lignes: Ligne[];
    try {
      lignes = couper(ctx, texte, b, taille);
    } catch {
      continue; // un mot plus large que la ligne : on essaie plus petit
    }
    const n = lignes.length;
    // « milieu » : `base` est la ligne de base du milieu du bloc (ses étiquettes centrées dans leur case, sur une ou deux lignes).
    const base0 = (b.ancre ?? "haut") === "haut" ? b.base : b.ancre === "milieu" ? b.base - ((n - 1) * pas) / 2 : b.base - (n - 1) * pas;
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

/** La case Calyra : une carte noire comme ses cartes de filtres TikTok (coins arrondis), le logo de Calyra à gauche, « Calyra » en blanc gras, une ligne grise dans la langue. */
async function carteNoire(ctx: SKRSContext2D, c: NonNullable<Slide["carteNoire"]>, langue: string) {
  const ligne = c.ligne[langue];
  if (!ligne) throw new Error(`${langue} : la ligne de la carte Calyra manque`);
  const { x, y, largeur: l, hauteur: h } = c;
  ctx.save();
  rectArrondi(ctx, x, y, l, h, h * 0.13);
  ctx.fillStyle = "#000000";
  ctx.fill();
  const m = h * 0.12, cote = h - 2 * m;
  ctx.save();
  rectArrondi(ctx, x + m, y + m, cote, cote, cote * 0.22);
  ctx.clip();
  ctx.drawImage(await loadImage(readFileSync(join(RACINE, LOGO_CALYRA))), x + m, y + m, cote, cote);
  ctx.restore();
  const tx = x + m + cote + h * 0.13, max = x + l - tx - h * 0.1;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  let t = h * 0.3;
  ctx.font = `${t}px ${POLICE.carteGras}`;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillText("Calyra", tx, y + h * 0.43);
  // La ligne grise, sur deux lignes au plus, rapetissée s'il le faut.
  t = h * 0.165;
  const mots = ligne.split(" ");
  let lignes: string[] = [];
  for (;;) {
    ctx.font = `${t}px ${POLICE.carte}`;
    lignes = [];
    let cur = "";
    for (const w of mots) {
      const e = cur ? `${cur} ${w}` : w;
      if (cur && ctx.measureText(e).width > max) { lignes.push(cur); cur = w; } else cur = e;
    }
    lignes.push(cur);
    if ((lignes.length <= 2 && lignes.every((s) => ctx.measureText(s).width <= max)) || t < h * 0.1) break;
    t -= 0.5;
  }
  ctx.fillStyle = "#A8A8A8";
  lignes.forEach((s, i) => ctx.fillText(s, tx, y + h * 0.64 + i * t * 1.22));
  ctx.restore();
}

/** Rend une slide dans une langue : JPEG 1080 de large à SON format (1080 × 1440 en général), sans métadonnées. */
export async function rendreSlide(post: Post, s: Slide, langue: string, qualite = 92): Promise<Buffer> {
  const blanc = s.image === "blanc";
  const sienne = blanc ? null : await loadImage(join(RACINE, s.image));
  if (sienne && sienne.width !== L) throw new Error(`${s.image} : ${sienne.width} de large, pas ${L} (npm run source)`);
  const hauteur = sienne ? sienne.height : (s.hauteur ?? H);
  const c = createCanvas(L, hauteur);
  const ctx = c.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = s.fond ?? CREME;
  ctx.fillRect(0, 0, L, hauteur);
  if (sienne) ctx.drawImage(sienne, 0, 0);
  // D'abord tout effacer (sur SA slide intacte), puis poser et écrire.
  // Une zone vide ([0, 0, 0, 0]) : son texte est déjà retiré de sa slide (une légende posée sur une photo, nettoyée par atelier/nettoyer.py).
  const zones = [...(s.effacer ?? []), ...s.blocs.map((b) => b.zone)].filter((z) => z[2] > 0 && z[3] > 0);
  if (s.degrade) {
    // Une à une : une zone posée sur une autre (sa pub, puis un texte) prend le pourtour déjà effacé.
    for (const z of zones) ctx.putImageData(degradeAutour(ctx, z), z[0], z[1]);
  } else {
    const couleurs = zones.map((z) => fondAutour(ctx, z));
    zones.forEach((z, i) => {
      ctx.fillStyle = couleurs[i];
      ctx.fillRect(z[0], z[1], z[2], z[3]);
    });
  }
  for (const [fx, fy, fl, fh, r] of s.flou ?? []) {
    if (!sienne) break;
    ctx.save();
    ctx.beginPath();
    ctx.rect(fx, fy, fl, fh);
    ctx.clip();
    ctx.filter = `blur(${r}px)`;
    ctx.drawImage(sienne, 0, 0);
    ctx.restore();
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
    if (b.surligne) {
      const [coul, mx, my, r] = b.surligne;
      const k = p.taille / b.taille;
      ctx.fillStyle = coul;
      p.lignes.forEach((l, i) => {
        const w = mesure(ctx, chaine(l), b, p.taille);
        const base = p.base0 + i * p.pas;
        rectArrondi(ctx, (b.aligne === "gauche" ? b.cx : b.aligne === "droite" ? b.cx - w : b.cx - w / 2) - mx * k, base - ASC * p.taille - my * k, w + 2 * mx * k, (ASC + DESC) * p.taille + 2 * my * k, r * k);
        ctx.fill();
      });
    }
    p.lignes.forEach((l, i) => ecrire(ctx, l, b, p.base0 + i * p.pas, p.taille));
  }
  if (s.carteNoire) await carteNoire(ctx, s.carteNoire, langue);
  if (s.calyra) await carteCalyra(ctx, s.calyra, langue);
  if (s.toile) {
    const [tl, th] = s.toile;
    const t = createCanvas(tl, th);
    const tx = t.getContext("2d");
    tx.imageSmoothingQuality = "high";
    tx.fillStyle = "#000000";
    tx.fillRect(0, 0, tl, th);
    const k = Math.min(1, tl / c.width, th / c.height);
    const l = c.width * k, h = c.height * k;
    tx.drawImage(c, (tl - l) / 2, (th - h) / 2, l, h);
    return retirerMetadonnees(t.toBuffer("image/jpeg", qualite));
  }
  return retirerMetadonnees(c.toBuffer("image/jpeg", qualite));
}
