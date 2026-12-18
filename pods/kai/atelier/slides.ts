// Le rendu des remakes de @kai.maxed (Calyra).
//
// Demande d'Adrien du 30/11 : « reprends le même personnage, l'idée est de
// scrape ». On part de SES slides (1440 × 1800, images/source/<post>/<n>.jpg,
// relevées par `npm run veille` puis `npm run source`) : ses illustrations et
// son personnage restent tels quels, au pixel près ; seuls ses TEXTES sont
// effacés et réécrits dans la langue du compte, dans ses polices :
// - le fond : son quadrillage gris très clair, détecté sur chaque slide
//   (période et phase des lignes) et redessiné sous chaque zone effacée, pour
//   qu'aucune pièce ne se voie ;
// - `couverture` : « HOW TO / GET AN INSANE / {GLOW UP} » en Anton, ombré ;
// - `entete` : « {JAWLINE} UPGRADE HABITS » en Bebas Neue, souligné (rouge sous
//   les mots en rouge, noir sous les autres) ;
// - `pastille` : la pastille rouge (#A52934) et son texte blanc en Barlow 600 ;
// - `legende` : la légende noire centrée en Poppins 500 ;
// - `texte` : un texte libre (Poppins), aligné à gauche ou centré ;
// - `titre` : le titre d'une astuce numérotée (« 2 . Vaseline for Eyes »), en
//   Roboto, ombré, sur une ligne (son gabarit « astuces numérotées ✗ / ✓ ») ;
// - `gras` : ses légendes en capitales grasses (« HAIR ANALYSIS »), Montserrat 800,
//   centrées, 2 lignes au plus ;
// - `conseil` : son explication (« Helps lock in moisture… ») ou son texte à
//   côté de la case d'appli, en Open Sans 600 espacé, centré ;
// - `calyra` : SA case d'appli (LooksLab, Skinmaxx…), effacée, devient la case
//   Calyra : la vraie carte calories et macros de l'appli (libellés dans la
//   langue) et son logo, avec son nom dessous, comme il pose le leur ;
// - `efface` : une zone rendue au fond (un « LINK IN MY BIO », un badge) ;
// - `flou` : une zone pixellisée (une marque lisible sur un produit).
// `{mot}` met en rouge. Les coordonnées sont celles de sa slide (1440 × 1800) ;
// la sortie fait 1080 × 1350. Un texte qui ne tient pas dans sa zone (même
// réduit à 70 %) arrête le rendu.

import { createCanvas, loadImage, type Image } from "@napi-rs/canvas";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { POLICE } from "./polices.ts";

export const RACINE = join(import.meta.dirname, "..");
export const SW = 1440;
export const SH = 1800;
export const L = 1080;
export const H = 1350;
export const ROUGE = "#A52934";
const NOIR = "#111111";
export const CAPTURE_CALYRA = "assets/calyra/capture-accueil.png";
export const LOGO_CALYRA = "assets/calyra/logo.png";

export type Zone = {
  id: string;
  type: "couverture" | "entete" | "pastille" | "legende" | "texte" | "titre" | "conseil" | "gras" | "calyra" | "efface" | "flou";
  /** x, y, largeur, hauteur, dans sa slide (1440 × 1800). */
  box: [number, number, number, number];
  /** Taille de police de départ (repère 1440) ; sinon celle du type. */
  taille?: number;
  align?: "centre" | "gauche";
  /** Largeur mini de la pastille (la sienne fait 460). */
  largeur?: number;
  /** `conseil` : nombre de lignes maximal (2 par défaut). */
  lignes?: number;
  /** `entete` : écart entre la ligne de base et le soulignement (10 par défaut ; 39 sur ses « HOW TO BECOME FINE »). */
  ecart?: number;
  /** `pastille` : « bebas » (capitales condensées) ; `titre` : « oswald » (« Healthy hair ») ; `texte` / `legende` : « fin » (Poppins 400). */
  police?: "bebas" | "oswald" | "fin" | "gelasio" | "questrial" | "gothique" | "dm" | "archivo" | "arimo";
  /** `texte` : couleur du texte (noir par défaut), espacement des lettres (px, repère 1440), épaissi (contour), interligne (× taille, 1,12 par défaut). */
  couleur?: string;
  espace?: number;
  gras?: number;
  interligne?: number;
  /** `texte` : « haut » pour caler la première ligne en haut de la boîte (ses puces gardées) ; centré sinon. */
  ancre?: "haut";
  /** Toute zone : au lieu de rendre la boîte au fond (qui effacerait ses dessins), ne retouche que ses lettres
   * (noir, rouge, blanc) : bouchées à partir des pixels voisins, le quadrillage redessiné là où c'est le fond.
   * Pour ses en-têtes posés sur ses dessins (« USE SHAVING MAP » sur un t-shirt). Sans IA. */
  retouche?: boolean;
  /** `retouche` : au-dessus de cette ligne (y de sa slide), ses lettres sont bouchées par le pixel gardé juste
   * au-dessus (ses personnages descendent d'en haut jusqu'à son trait gris : le t-shirt reste noir, le fond clair). */
  retoucheHaut?: number;
  /** `entete` : contour blanc autour des lettres et du soulignement (px, repère 1440), comme ses en-têtes posés sur ses dessins. */
  contour?: number;
  /** `texte` / `legende` : texte incliné (degrés, négatif = monte vers la droite), comme ses annotations « patchy & messy » ; la boîte est effacée droite, le texte tourne autour de son centre. */
  angle?: number;
  /** Toute zone : la boîte rendue à cette couleur unie au lieu de son quadrillage (ses cartons gris « SQUARE / OVAL »). */
  fond?: string;
  /** Toute zone : la boîte rendue, rangée par rangée, à la couleur de sa slide dans cette colonne (x) : un fond en dégradé vertical. */
  fondColonne?: number;
  /** `texte` : jusqu'à `lignes` lignes à sa taille avant de réduire (2 d'abord sinon). */
  pleine?: boolean;
  /** `titre` : sans ombre. */
  ombre?: boolean;
  /** `entete` : ligne de base imposée (repère 1440), sur une ligne. */
  base?: number;
  /** `entete` : épaisseur du soulignement (10 par défaut) ; `souligne: false` pour aucun. */
  epais?: number;
  souligne?: boolean;
  /** `entete` : son trait de séparation gris qui passe sous l'en-tête (y, épaisseur, gris), redessiné autour du texte. */
  trait?: { y: number; h: number; gris: number };
  /** `pastille` : hauteur (76 par défaut), rayon (fraction de la hauteur, 0,4) et marge du texte de chaque côté (40) ; `texte` / `legende` : marge de chaque côté (25 par défaut). */
  haut?: number;
  rayon?: number;
  marge?: number;
  /** Ses traits noirs de séparation qui passent sous la zone : redessinés (x, y, l, h) juste après l'effacement. */
  traits?: [number, number, number, number][];
};
export type TexteCalyra = { calories: string; proteines: string; lipides: string; glucides: string };
export type Slide = { image: string; zones: Zone[]; grille?: [number, number, number, number]; uni?: number; [langue: string]: unknown };
export type Source = { source: string; url?: string; slide?: number };
export type Post = {
  id: string;
  format: "remake";
  source: { url: string; vues: number; publie_le?: string; accroche: string };
  titre: Record<string, string>;
  legendes: Record<string, string>;
  musique: { titre: string; url: string };
  notes?: string;
  /** D'où vient chaque image (sa slide, son post). */
  images?: Record<string, Source>;
  slides: Slide[];
  type_bleo?: "full_test" | "declinaison";
  parent_contenu_id?: string;
};

export function lirePost(id: string): Post {
  return JSON.parse(readFileSync(join(RACINE, "posts", `${id}.json`), "utf8")) as Post;
}
const AVEC_TEXTE = new Set(["couverture", "entete", "pastille", "legende", "texte", "titre", "conseil", "gras"]);
type Textes = Record<string, string> & { carte?: TexteCalyra };
export const textes = (s: Slide, langue: string) => s[langue] as Textes | undefined;
/** Une langue est complète quand chaque zone a son texte (et la carte Calyra ses 4 libellés). */
export function languesCompletes(post: Post): string[] {
  return Object.keys(post.titre).filter(
    (l) =>
      post.legendes[l] &&
      post.slides.every((s) => {
        const t = textes(s, l);
        if (!t) return false;
        return s.zones.every((z) => (AVEC_TEXTE.has(z.type) ? typeof t[z.id] === "string" && t[z.id].trim() !== "" : z.type !== "calyra" || (t.carte && Object.values(t.carte).every(Boolean))));
      }),
  );
}
/** La slide de l'appli, que l'OS marque `position_app: "calyra"`. */
export const estSlideApp = (s: Slide) => s.zones.some((z) => z.type === "calyra");
export function textesSlide(s: Slide, langue: string): string {
  const t = textes(s, langue);
  if (!t) return "";
  return s.zones
    .filter((z) => AVEC_TEXTE.has(z.type))
    .map((z) => t[z.id] ?? "")
    .concat(t.carte ? Object.values(t.carte) : [])
    .join(" — ")
    .replace(/[{}]/g, "")
    .replace(/\n/g, " ");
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
function police(ctx: Ctx, nom: string, taille: number) {
  ctx.font = `${taille}px "${nom}"`;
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

// --- Son fond : le quadrillage, détecté puis redessiné -----------------------

type Grille = { xs: number[]; ys: number[]; fond: number };
/** Les lignes du quadrillage : minima réguliers d'un profil pris dans une marge vide. */
function lignes(profil: number[], taille: number): number[] {
  const tri = [...profil].sort((a, b) => a - b);
  const med = tri[Math.floor(tri.length / 2)];
  const cand: number[] = [];
  for (let i = 1; i < profil.length - 1; i++) if (profil[i] < med - 3 && profil[i] <= profil[i - 1] && profil[i] <= profil[i + 1]) cand.push(i);
  // Regroupe les minima voisins.
  const centres: number[] = [];
  for (const c of cand) if (!centres.length || c - centres.at(-1)! > 6) centres.push(c);
  const ecarts = centres.slice(1).map((c, i) => c - centres[i]).filter((e) => e > 90 && e < 230);
  if (ecarts.length < 2) return [];
  const p = [...ecarts].sort((a, b) => a - b)[Math.floor(ecarts.length / 2)];
  // Affine la période sur toute la plage, puis la phase.
  const k = Math.round((centres.at(-1)! - centres[0]) / p);
  const per = k > 0 ? (centres.at(-1)! - centres[0]) / k : p;
  const phases = centres.map((c) => ((c % per) + per) % per).sort((a, b) => a - b);
  const ph = phases[Math.floor(phases.length / 2)];
  const out: number[] = [];
  for (let v = ph; v < taille; v += per) out.push(v);
  return out;
}
/** `grille` (sur la slide) : la case blanche [x0, y0, x1, y1] où mesurer son quadrillage, quand ses marges
 * du haut et de droite sont des photos (ses coupes de cheveux : la case en haut à droite). */
function grilleDe(img: Image, zone?: [number, number, number, number]): Grille {
  const c = createCanvas(img.width, img.height);
  const x = c.getContext("2d");
  x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, img.width, img.height).data;
  const W = img.width;
  const px = (X: number, Y: number) => {
    const i = (Y * W + X) * 4;
    return (d[i] + d[i + 1] + d[i + 2]) / 3;
  };
  const [gx0, gy0, gx1, gy1] = zone ?? [0, 0, W, img.height];
  const ya = zone ? gy0 + 5 : 20, yb = zone ? gy0 + 55 : 100;
  const cols: number[] = [];
  for (let X = 0; X < W; X++) {
    let s = 0;
    for (let Y = ya; Y < yb; Y++) s += px(X, Y);
    cols.push(s / (yb - ya));
  }
  const rows: number[] = [];
  for (let Y = 0; Y < img.height; Y++) {
    let s = 0;
    for (let X = gx1 - 45; X < gx1 - 5; X++) s += px(X, Y);
    rows.push(s / 40);
  }
  if (zone) {
    // Hors de sa case, le profil prend la valeur médiane de la case : pas de ligne inventée sur ses photos.
    const med = (v: number[]) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)];
    const mc = med(cols.slice(gx0, gx1)), mr = med(rows.slice(gy0, gy1));
    for (let X = 0; X < W; X++) if (X < gx0 || X >= gx1) cols[X] = mc;
    for (let Y = 0; Y < img.height; Y++) if (Y < gy0 || Y >= gy1) rows[Y] = mr;
  }
  const tri = zone ? cols.slice(gx0, gx1).sort((a, b) => a - b) : [...cols].sort((a, b) => a - b);
  return { xs: lignes(cols, W), ys: lignes(rows, img.height), fond: Math.round(tri[Math.floor(tri.length * 0.7)]) };
}
/** Rend une zone au fond : son blanc, ses lignes grises (3 px, plus sombres au centre). */
function effacer(ctx: Ctx, g: Grille, [x, y, l, h]: Zone["box"]) {
  ctx.fillStyle = `rgb(${g.fond},${g.fond},${g.fond})`;
  ctx.fillRect(x, y, l, h);
  const ton = (v: number) => `rgb(${v},${v},${v})`;
  for (const lx of g.xs) {
    if (lx < x - 2 || lx > x + l + 2) continue;
    const c = Math.round(lx);
    ctx.fillStyle = ton(g.fond - 5);
    ctx.fillRect(Math.max(x, c - 1), y, 1, h);
    ctx.fillRect(Math.min(x + l - 1, c + 1), y, 1, h);
    ctx.fillStyle = ton(g.fond - 9);
    ctx.fillRect(c, y, 1, h);
  }
  for (const ly of g.ys) {
    if (ly < y - 2 || ly > y + h + 2) continue;
    const c = Math.round(ly);
    ctx.fillStyle = ton(g.fond - 5);
    ctx.fillRect(x, Math.max(y, c - 1), l, 1);
    ctx.fillRect(x, Math.min(y + h - 1, c + 1), l, 1);
    ctx.fillStyle = ton(g.fond - 9);
    ctx.fillRect(x, c, l, 1);
  }
}

// --- Le texte : {rouge}, coupure en lignes, taille qui tient ---------------

type Morceau = { t: string; rouge: boolean; gras: boolean };
// `{mot}` en rouge ; `*mot*` en gras (la graisse de la police de la zone, voir GRAS) :
// les mots en gras de @toji.gym1 (« You lose nearly *a liter* of… »).
function morceaux(s: string): Morceau[] {
  const out: Morceau[] = [];
  let rouge = false;
  let gras = false;
  let cur = "";
  for (const ch of s) {
    if (ch === "{" || ch === "}" || ch === "*") {
      if (cur) out.push({ t: cur, rouge, gras });
      cur = "";
      if (ch === "*") gras = !gras;
      else rouge = ch === "{";
      continue;
    }
    cur += ch;
  }
  if (cur) out.push({ t: cur, rouge, gras });
  return out;
}
/** Les polices qui ont une graisse pour `*mot*`. */
const GRAS: Record<string, string> = { [POLICE.dm]: POLICE.dmGras };
/** Mesure (ou prépare l'écriture d') un morceau : passe à la graisse le temps du morceau. */
function avecGraisse<T>(ctx: Ctx, p: Morceau, f: () => T): T {
  if (!p.gras) return f();
  const avant = ctx.font;
  for (const [reg, gr] of Object.entries(GRAS)) if (avant.includes(`"${reg}"`)) ctx.font = avant.replace(`"${reg}"`, `"${gr}"`);
  const r = f();
  ctx.font = avant;
  return r;
}
const largeurMorceau = (ctx: Ctx, p: Morceau) => avecGraisse(ctx, p, () => ctx.measureText(p.t).width);
const largeurLigne = (ctx: Ctx, m: Morceau[]) => m.reduce((a, p) => a + largeurMorceau(ctx, p), 0);
const largeurTexte = (ctx: Ctx, l: string) => largeurLigne(ctx, morceaux(l));
function coupe(ctx: Ctx, texte: string, max: number): string[] {
  const out: string[] = [];
  for (const para of texte.split("\n")) {
    let cur = "";
    // Seulement les espaces ordinaires : l'espace insécable garde la ponctuation avec son mot.
    for (const mot of para.split(" ").filter(Boolean)) {
      const essai = cur ? `${cur} ${mot}` : mot;
      if (largeurTexte(ctx, essai) > max && cur) {
        out.push(cur);
        cur = mot;
      } else cur = essai;
    }
    out.push(cur);
  }
  // Le rouge (et le gras) ouvert sur une ligne continue sur la suivante.
  let ouvert = false;
  let grasOuvert = false;
  return out.map((l) => {
    let r = (ouvert ? "{" : "") + (grasOuvert ? "*" : "") + l;
    for (const ch of l) if (ch === "{") ouvert = true; else if (ch === "}") ouvert = false; else if (ch === "*") grasOuvert = !grasOuvert;
    if (grasOuvert) r += "*";
    return ouvert ? `${r}}` : r;
  });
}
function ecrireLigne(ctx: Ctx, l: string, cx: number, y: number, couleur: string, align: "centre" | "gauche", x0: number) {
  const m = morceaux(l);
  let x = align === "centre" ? cx - largeurLigne(ctx, m) / 2 : x0;
  for (const p of m) {
    ctx.fillStyle = p.rouge ? ROUGE : couleur;
    avecGraisse(ctx, p, () => ctx.fillText(p.t, x, y));
    x += largeurMorceau(ctx, p);
  }
}
/** La plus grande taille (de `depart` à 70 %) où le texte tient dans la boîte en `maxLignes` lignes. */
function ajuste(ctx: Ctx, nom: string, texte: string, depart: number, l: number, h: number, pas: number, maxLignes: number, ou: string, min = 0.7): { taille: number; lignes: string[] } {
  for (let t = depart; t >= depart * min; t -= Math.max(1, depart * 0.02)) {
    police(ctx, nom, t);
    const ls = coupe(ctx, texte, l);
    const trop = ls.some((x) => largeurTexte(ctx, x) > l);
    if (!trop && ls.length <= maxLignes && ls.length * t * pas <= h + t * (pas - 0.75)) return { taille: t, lignes: ls };
  }
  throw new Error(`${ou} : « ${texte} » ne tient pas dans sa zone (${l} × ${h}), même réduit à 70 %`);
}

// --- La case Calyra -------------------------------------------------------

async function caseCalyra(ctx: Ctx, [x, y, l, h]: Zone["box"], t: TexteCalyra) {
  const cap = await image(CAPTURE_CALYRA);
  // La carte flottante de la capture (648 × 1400) : x 86-546, y 652-966.
  const cx = 86, cy = 652, cl = 460, ch = 314;
  const k = Math.min((l * 0.7) / cl, (h * 0.86) / ch);
  const cw = cl * k, chh = ch * k;
  const x0 = x + 8, y0 = y + (h - chh) / 2;
  ctx.save();
  ctx.translate(x0, y0);
  ctx.shadowColor = "rgba(0,0,0,0.16)";
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 8;
  rectArrondi(ctx, 0, 0, cw, chh, 24 * k);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.save();
  rectArrondi(ctx, 0, 0, cw, chh, 24 * k);
  ctx.clip();
  ctx.drawImage(cap, cx, cy, cl, ch, 0, 0, cw, chh);
  ctx.restore();
  // Un liseré gris : la carte blanche se détache de son fond clair.
  rectArrondi(ctx, 0, 0, cw, chh, 24 * k);
  ctx.strokeStyle = "#D9D9D9";
  ctx.lineWidth = 3;
  ctx.stroke();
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
  // Son logo et son nom dessous, comme il pose le logo de son appli.
  const reste = x + l - (x0 + cw);
  const lg = Math.min(118, reste * 0.78);
  const lx = x0 + cw + (reste - lg) / 2;
  const ly = y + h / 2 - lg * 0.72;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.18)";
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  rectArrondi(ctx, lx, ly, lg, lg, lg * 0.24);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.restore();
  ctx.save();
  rectArrondi(ctx, lx, ly, lg, lg, lg * 0.24);
  ctx.clip();
  ctx.drawImage(await image(LOGO_CALYRA), lx, ly, lg, lg);
  ctx.restore();
  police(ctx, POLICE.legende, lg * 0.36);
  ctx.fillStyle = NOIR;
  const nw = ctx.measureText("Calyra").width;
  ctx.fillText("Calyra", lx + lg / 2 - nw / 2, ly + lg + lg * 0.42);
}

/** Une zone pixellisée : une marque lisible sur un produit. */
/** Retouche sans IA : ses lettres (noir, rouge, blanc presque pur) et 2 px autour sont bouchées par
 * propagation des pixels voisins gardés (pelage couche par couche), puis le quadrillage est redessiné
 * là où le résultat est clair (le fond). Ses dessins (peau, cheveux, objets) restent tels quels. */
function retoucher(ctx: Ctx, g: Grille, [x, y, l, h]: Zone["box"], haut?: number) {
  const o = ctx.getImageData(x, y, l, h);
  const d = o.data;
  const N = l * h;
  // Ses lettres : noir pur (son t-shirt est plus clair, ~30) ou son rouge.
  const lettre = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    const r = d[i * 4], v = d[i * 4 + 1], b = d[i * 4 + 2];
    if (Math.max(r, v, b) < 24 || (r > 110 && v < 90 && b < 100 && r - v > 60)) lettre[i] = 1;
  }
  // Leur contour blanc et l'anticrénelage : 9 px autour.
  const R = 9;
  const masque = new Uint8Array(N);
  for (let yy = 0; yy < h; yy++)
    for (let xx = 0; xx < l; xx++) {
      if (!lettre[yy * l + xx]) continue;
      for (let dy = -R; dy <= R; dy++) {
        const Y = yy + dy;
        if (Y < 0 || Y >= h) continue;
        for (let dx = -R; dx <= R; dx++) {
          const X = xx + dx;
          if (X >= 0 && X < l && dx * dx + dy * dy <= R * R) masque[Y * l + X] = 1;
        }
      }
    }
  // Autour, seuls les gris neutres (contour blanc, bords adoucis, fond, t-shirt) et les rouges se retouchent :
  // ils sont rebouchés depuis plus loin. Ce qui a de la couleur (peau, cheveux, objets) reste tel quel.
  for (let i = 0; i < N; i++) {
    if (!masque[i] || lettre[i]) continue;
    const r = d[i * 4], v = d[i * 4 + 1], b = d[i * 4 + 2];
    const neutre = Math.max(r, v, b) - Math.min(r, v, b) < 22;
    const rougeatre = r - v > 25 && v <= b + 12; // son rouge et ses bords roses (bleu ≥ vert), pas la peau (vert > bleu)
    if (!neutre && !rougeatre) masque[i] = 0;
  }
  for (let xx = 0; xx < l; xx++) { masque[xx] = 0; masque[(h - 1) * l + xx] = 0; }
  for (let yy = 0; yy < h; yy++) { masque[yy * l] = 0; masque[yy * l + l - 1] = 0; }
  const rempli = masque.slice();
  // Au-dessus de `haut` : le pixel gardé juste au-dessus, colonne par colonne.
  if (haut) {
    const lim = Math.min(h, haut - y);
    for (let xx = 0; xx < l; xx++) {
      let r = d[xx * 4], v = d[xx * 4 + 1], b = d[xx * 4 + 2];
      for (let yy = 0; yy < lim; yy++) {
        const i = yy * l + xx;
        if (masque[i]) { d[i * 4] = r; d[i * 4 + 1] = v; d[i * 4 + 2] = b; masque[i] = 0; }
        else { r = d[i * 4]; v = d[i * 4 + 1]; b = d[i * 4 + 2]; }
      }
    }
    // Vote en largeur (25 px) : chaque pixel bouché devient t-shirt (sombre) ou fond (clair) selon la majorité
    // autour, pour que le bord penché de son t-shirt ne laisse pas de rayures.
    const W2 = 12;
    const sombre = new Uint8Array(lim * l);
    for (let k = 0; k < lim * l; k++) sombre[k] = d[k * 4] + d[k * 4 + 1] + d[k * 4 + 2] < 330 ? 1 : 0;
    for (let yy = 0; yy < lim; yy++)
      for (let xx = 0; xx < l; xx++) {
        const i = yy * l + xx;
        if (!rempli[i]) continue;
        let n = 0, ns = 0, r = 0, v = 0, b = 0;
        for (let k = Math.max(0, xx - W2); k <= Math.min(l - 1, xx + W2); k++) {
          const j = yy * l + k;
          n++;
          if (sombre[j]) { ns++; r += d[j * 4]; v += d[j * 4 + 1]; b += d[j * 4 + 2]; }
        }
        if (ns * 2 > n) { d[i * 4] = r / ns; d[i * 4 + 1] = v / ns; d[i * 4 + 2] = b / ns; }
        else { d[i * 4] = 250; d[i * 4 + 1] = 250; d[i * 4 + 2] = 250; }
      }
  }
  // Bouché couche par couche depuis les pixels gardés.
  for (;;) {
    const a_faire: number[] = [];
    for (let i = 0; i < N; i++) {
      if (!masque[i]) continue;
      const xx = i % l, yy = (i - xx) / l;
      let r = 0, v = 0, b = 0, n = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
        const X = xx + dx, Y = yy + dy;
        if (X < 0 || Y < 0 || X >= l || Y >= h) continue;
        const j = Y * l + X;
        if (masque[j]) continue;
        r += d[j * 4]; v += d[j * 4 + 1]; b += d[j * 4 + 2]; n++;
      }
      if (n) a_faire.push(i, r / n, v / n, b / n);
    }
    if (!a_faire.length) break;
    for (let k = 0; k < a_faire.length; k += 4) {
      const i = a_faire[k];
      d[i * 4] = a_faire[k + 1]; d[i * 4 + 1] = a_faire[k + 2]; d[i * 4 + 2] = a_faire[k + 3];
      masque[i] = 0;
    }
  }
  // Là où le bouchage donne du clair, c'est son fond : son quadrillage redessiné.
  const c = createCanvas(l, h);
  const cx = c.getContext("2d");
  cx.translate(-x, -y);
  effacer(cx as unknown as Ctx, g, [x, y, l, h]);
  const f = cx.getImageData(0, 0, l, h).data;
  for (let i = 0; i < N; i++) {
    if (rempli[i] && d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2] > 640) { d[i * 4] = f[i * 4]; d[i * 4 + 1] = f[i * 4 + 1]; d[i * 4 + 2] = f[i * 4 + 2]; }
  }
  ctx.putImageData(o, x, y);
}
function flouter(ctx: Ctx, [x, y, l, h]: Zone["box"]) {
  const pas = 14;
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
}

// ---------------------------------------------------------------------------

export async function rendreSlide(post: Post, s: Slide, langue: string): Promise<Buffer> {
  const n = post.slides.indexOf(s) + 1;
  const ou = `${post.id} ${langue} #${n}`;
  const src = await image(s.image);
  // Ses slides en 4:5 (1440 × 1800) ; celles de @toji.gym1 en 3:4 (1440 × 1920 après `npm run source`).
  const HS = src.height;
  if (src.width !== SW || (HS !== SH && HS !== (SW * 4) / 3)) throw new Error(`${ou} : ${s.image} fait ${src.width} × ${src.height}, ses slides font ${SW} × ${SH} (ou ${SW} × ${(SW * 4) / 3} en 3:4)`);
  const c = createCanvas(SW, HS);
  const ctx = c.getContext("2d");
  ctx.drawImage(src, 0, 0);
  // `uni` : un fond gris uni (sa valeur, 0-255), sans quadrillage (@toji.gym1).
  const g: Grille = s.uni !== undefined ? { xs: [], ys: [], fond: s.uni } : grilleDe(src, s.grille);
  if (s.uni === undefined && (g.xs.length < 5 || g.ys.length < 5)) throw new Error(`${ou} : quadrillage introuvable (marges du haut et de droite)`);
  const t = textes(s, langue) ?? {};
  for (const z of s.zones) {
    const [x, y, l, h] = z.box;
    if (x < 0 || y < 0 || x + l > SW || y + h > HS) throw new Error(`${ou} : la zone ${z.id} sort de la slide`);
    if (z.type === "flou") {
      flouter(ctx, z.box);
      continue;
    }
    if (z.retouche) retoucher(ctx, g, z.box, z.retoucheHaut);
    else if (z.fondColonne !== undefined) {
      // Un fond en dégradé (ses étiquettes « Great / Mid / Trash » de tier list) : chaque rangée de la
      // boîte reprend la couleur de sa slide dans la colonne `fondColonne`, prise hors du texte.
      const col = ctx.getImageData(z.fondColonne, y, 1, h).data;
      for (let r = 0; r < h; r++) {
        ctx.fillStyle = `rgb(${col[r * 4]},${col[r * 4 + 1]},${col[r * 4 + 2]})`;
        ctx.fillRect(x, y + r, l, 1);
      }
    } else if (z.fond) {
      // Un fond uni (ses petits cartons gris des formes de visage), pas son quadrillage.
      ctx.fillStyle = z.fond;
      ctx.fillRect(x, y, l, h);
    } else effacer(ctx, g, z.box);
    for (const [tx, ty, tl, th] of z.traits ?? []) {
      ctx.fillStyle = NOIR;
      ctx.fillRect(tx, ty, tl, th);
    }
    if (z.type === "efface") continue;
    if (z.type === "calyra") {
      if (!t.carte) throw new Error(`${ou} : la case Calyra sans ses libellés (carte)`);
      await caseCalyra(ctx, z.box, t.carte);
      continue;
    }
    const texte = t[z.id];
    if (typeof texte !== "string" || !texte.trim()) throw new Error(`${ou} : texte manquant pour la zone ${z.id}`);
    const cx = x + l / 2;
    if (z.type === "couverture") {
      // Son interligne serré (0,97) ; plus large quand une capitale porte un accent
      // (Ă, Š, İ, Ç…), sinon l'accent touche la ligne d'au-dessus.
      const pas = /[^\x00-\x7F]/.test(texte.replace(/[{}]/g, "")) ? 1.2 : 0.97;
      const r = ajuste(ctx, POLICE.couverture, texte.toUpperCase(), z.taille ?? 200, l, h, pas, 4, `${ou} ${z.id}`);
      police(ctx, POLICE.couverture, r.taille);
      const pasL = r.taille * pas;
      const y0 = y + (h - r.lignes.length * pasL) / 2 + r.taille * 0.83;
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.28)";
      ctx.shadowBlur = 8;
      ctx.shadowOffsetX = 4;
      ctx.shadowOffsetY = 6;
      r.lignes.forEach((ln, i) => ecrireLigne(ctx, ln, cx, y0 + i * pasL, NOIR, "centre", x));
      ctx.restore();
    } else if (z.type === "entete") {
      // `base` : la ligne de base imposée (une ligne) ; sinon 30 px au-dessus du bas de la boîte.
      const r = z.base
        ? ajuste(ctx, POLICE.entete, texte.toUpperCase(), z.taille ?? 138, l - 40, 10_000, 0.95, 1, `${ou} ${z.id}`)
        : ajuste(ctx, POLICE.entete, texte.toUpperCase(), z.taille ?? 138, l - 40, h - 30, 0.95, 2, `${ou} ${z.id}`);
      police(ctx, POLICE.entete, r.taille);
      const pasL = r.taille * 0.95;
      const base = z.base ?? y + h - 30 - (r.lignes.length - 1) * pasL;
      const der = morceaux(r.lignes.at(-1)!);
      const lw = largeurLigne(ctx, der);
      if (z.contour) {
        // Son contour blanc : sous les lettres et sous le soulignement.
        ctx.save();
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = z.contour * 2;
        ctx.lineJoin = "round";
        r.lignes.forEach((ln, i) => {
          const m = morceaux(ln);
          let xx = cx - largeurLigne(ctx, m) / 2;
          for (const p of m) { ctx.strokeText(p.t, xx, base + i * pasL); xx += ctx.measureText(p.t).width; }
        });
        if (z.souligne !== false) {
          const uy = base + (r.lignes.length - 1) * pasL + (z.ecart ?? 10);
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(cx - lw / 2 - z.contour, uy - z.contour, lw + 2 * z.contour, (z.epais ?? 10) + 2 * z.contour);
        }
        ctx.restore();
      }
      r.lignes.forEach((ln, i) => ecrireLigne(ctx, ln, cx, base + i * pasL, NOIR, "centre", x));
      if (z.souligne !== false) {
        // Le soulignement de la dernière ligne : rouge sous ses mots en rouge, noir sous les autres.
        let ux = cx - lw / 2;
        const uy = base + (r.lignes.length - 1) * pasL + (z.ecart ?? 10);
        for (const p of der) {
          const w = ctx.measureText(p.t).width;
          ctx.fillStyle = p.rouge ? ROUGE : NOIR;
          ctx.fillRect(ux, uy, w, z.epais ?? 10);
          ux += w;
        }
      }
      // Son trait de séparation gris, que l'en-tête interrompt : redessiné de part et d'autre.
      if (z.trait) {
        const v = z.trait.gris;
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        const g0 = cx - lw / 2 - 6, d0 = cx + lw / 2 + 6;
        if (g0 > x) ctx.fillRect(x, z.trait.y, g0 - x, z.trait.h);
        if (d0 < x + l) ctx.fillRect(d0, z.trait.y, x + l - d0, z.trait.h);
      }
    } else if (z.type === "pastille") {
      const ph = Math.min(z.haut ?? 76, h - 6);
      const marge = z.marge ?? 40;
      const nomP = z.police === "bebas" ? POLICE.entete : POLICE.pastille;
      const r = ajuste(ctx, nomP, z.police === "bebas" ? texte.toUpperCase() : texte, z.taille ?? 57, l - 2 * marge, ph, 1, 1, `${ou} ${z.id}`);
      police(ctx, nomP, r.taille);
      const tw = ctx.measureText(r.lignes[0]).width;
      const pw = Math.min(l - 20, Math.max(z.largeur ?? 460, tw + 2 * marge));
      const py = y + (h - ph) / 2;
      rectArrondi(ctx, cx - pw / 2, py, pw, ph, ph * (z.rayon ?? 0.4));
      ctx.fillStyle = ROUGE;
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText(r.lignes[0], cx - tw / 2, py + ph / 2 + r.taille * 0.35);
    } else if (z.type === "titre") {
      // Une ligne, le haut des capitales à 12 px du haut de la boîte, comme les siennes.
      // `police: "gothique"` (League Gothic) : ses titres soulignés et ses « 01 / {Mewing} » ;
      // `align: "gauche"` les cale à gauche, `espace` les espace, `souligne: true` redessine
      // son trait noir sous le titre (`ecart` sous la ligne de base, `epais`).
      const nomT = z.police === "oswald" ? POLICE.manchette : z.police === "gelasio" ? POLICE.serif : z.police === "gothique" ? POLICE.gothique : POLICE.titre;
      ctx.letterSpacing = `${z.espace ?? 0}px`;
      const r = ajuste(ctx, nomT, texte, z.taille ?? 130, l, h, 1, 1, `${ou} ${z.id}`);
      police(ctx, nomT, r.taille);
      const capH = ctx.measureText("H").actualBoundingBoxAscent;
      if (z.souligne === true) {
        const lw = largeurLigne(ctx, morceaux(r.lignes[0])) - (z.espace ?? 0);
        const ux = z.align === "gauche" ? x : cx - lw / 2;
        ctx.fillStyle = NOIR;
        ctx.fillRect(ux - 3, y + 12 + capH + (z.ecart ?? 41), lw + 6, z.epais ?? 11);
      }
      ctx.save();
      if (z.ombre !== false) {
        ctx.shadowColor = "rgba(0,0,0,0.30)";
        ctx.shadowBlur = 5;
        ctx.shadowOffsetX = 3;
        ctx.shadowOffsetY = 4;
      }
      ecrireLigne(ctx, r.lignes[0], cx, y + 12 + capH, NOIR, z.align === "gauche" ? "gauche" : "centre", x);
      ctx.restore();
      ctx.letterSpacing = "0px";
    } else if (z.type === "gras") {
      // Une ligne d'abord (jusqu'à 75 %), comme ses légendes ; deux sinon.
      let r: { taille: number; lignes: string[] };
      try {
        r = ajuste(ctx, POLICE.gras, texte, z.taille ?? 64, l - 20, h, 0.94, 1, `${ou} ${z.id}`, 0.75);
      } catch {
        r = ajuste(ctx, POLICE.gras, texte, z.taille ?? 64, l - 20, h, 0.94, z.lignes ?? 2, `${ou} ${z.id}`);
      }
      police(ctx, POLICE.gras, r.taille);
      const pasL = r.taille * 0.94;
      const y0 = y + (h - r.lignes.length * pasL) / 2 + r.taille * 0.82;
      r.lignes.forEach((ln, i) => ecrireLigne(ctx, ln, cx, y0 + i * pasL, NOIR, "centre", x));
    } else if (z.type === "conseil") {
      const esp = (t: number) => `${(t * 0.06).toFixed(1)}px`;
      const max = z.lignes ?? 2;
      const depart = z.taille ?? 55;
      let r: { taille: number; lignes: string[] } | undefined;
      for (let t = depart; t >= depart * 0.75 && !r; t -= 1) {
        police(ctx, POLICE.conseil, t);
        ctx.letterSpacing = esp(t);
        const ls = coupe(ctx, texte, l);
        if (ls.length <= max && ls.every((x) => ctx.measureText(x.replace(/[{}]/g, "")).width <= l) && ls.length * t * 1.36 <= h + t * 0.36) r = { taille: t, lignes: ls };
      }
      if (!r) throw new Error(`${ou} ${z.id} : « ${texte} » ne tient pas dans sa zone (${l} × ${h}) en ${max} lignes`);
      police(ctx, POLICE.conseil, r.taille);
      ctx.letterSpacing = esp(r.taille);
      const pasL = r.taille * 1.36;
      const y0 = y + (h - r.lignes.length * pasL) / 2 + r.taille * 1.0;
      r.lignes.forEach((ln, i) => ecrireLigne(ctx, ln, cx, y0 + i * pasL, NOIR, "centre", x));
      ctx.letterSpacing = "0px";
    } else {
      // legende, texte
      const align = z.align ?? "centre";
      const nomL = z.police === "fin" ? POLICE.fin : z.police === "questrial" ? POLICE.geo : z.police === "bebas" ? POLICE.entete : z.police === "gelasio" ? POLICE.serif : z.police === "dm" ? POLICE.dm : z.police === "archivo" ? POLICE.archivo : z.police === "arimo" ? POLICE.arimo : POLICE.legende;
      const pas = z.interligne ?? 1.12;
      // `marge` : retrait du texte de chaque côté (25 par défaut) ; 0 pour ses petites annotations.
      const mg = z.marge ?? 25;
      ctx.letterSpacing = `${z.espace ?? 0}px`;
      // Deux lignes d'abord (jusqu'à 78 %), comme les siennes ; trois seulement si le texte est long.
      let r: { taille: number; lignes: string[] };
      try {
        // `lignes: 1` : une seule ligne, réduite jusqu'à 70 % (ses points numérotés).
        // `pleine: true` : jusqu'à `lignes` lignes à sa taille avant de réduire (ses légendes de trois lignes).
        r = z.lignes === 1 ? ajuste(ctx, nomL, texte, z.taille ?? 36, l - 2 * mg, h, pas, 1, `${ou} ${z.id}`, 0.7) : z.pleine ? ajuste(ctx, nomL, texte, z.taille ?? 36, l - 2 * mg, h, pas, z.lignes ?? 3, `${ou} ${z.id}`, 0.8) : ajuste(ctx, nomL, texte, z.taille ?? 36, l - 2 * mg, h, pas, 2, `${ou} ${z.id}`, 0.78);
      } catch {
        r = ajuste(ctx, nomL, texte, z.taille ?? 36, l - 2 * mg, h, pas, Math.max(4, z.lignes ?? 4), `${ou} ${z.id}`);
      }
      police(ctx, nomL, r.taille);
      const pasL = r.taille * pas;
      const y0 = z.ancre === "haut" ? y + r.taille * 0.8 : y + (h - r.lignes.length * pasL) / 2 + r.taille * 0.8;
      const coul = z.couleur ?? NOIR;
      ctx.save();
      if (z.angle) {
        ctx.translate(cx, y + h / 2);
        ctx.rotate((z.angle * Math.PI) / 180);
        ctx.translate(-cx, -(y + h / 2));
      }
      r.lignes.forEach((ln, i) => {
        ecrireLigne(ctx, ln, cx, y0 + i * pasL, coul, align, x + mg);
        if (z.gras) {
          // Épaissi : le même texte, tracé au contour.
          ctx.save();
          ctx.lineWidth = z.gras;
          ctx.strokeStyle = coul;
          const m = morceaux(ln);
          let xx = align === "centre" ? cx - largeurLigne(ctx, m) / 2 : x + mg;
          for (const p of m) {
            ctx.strokeText(p.t, xx, y0 + i * pasL);
            xx += ctx.measureText(p.t).width;
          }
          ctx.restore();
        }
      });
      ctx.restore();
      ctx.letterSpacing = "0px";
    }
  }
  const HO = Math.round((L * HS) / SW);
  const out = createCanvas(L, HO);
  const o = out.getContext("2d");
  o.imageSmoothingQuality = "high";
  o.drawImage(c, 0, 0, L, HO);
  return retirerMetadonnees(out.toBuffer("image/jpeg", 92));
}
