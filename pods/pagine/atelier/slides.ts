// Le rendu des remakes de @pagine.disciplina (Sophia).
//
// Sans IA (comme les podz 40 à 53 : « l'idée est de scrape ») : on part de
// SES slides (sa page de papier gris ou froissé, en taille réelle, `npm run
// source`), au pixel près. Seul son TEXTE (un Times noir, titres en gras) est
// effacé puis réécrit dans la langue du compte, à sa place, à sa taille.
//
// Effacer (`efface` de la slide : le cadre de son texte, élargi) : on rend la
// zone à SON papier, sans aucun modèle :
//   1. l'éclairage de son papier (ses ombres douces) est estimé autour de la
//      zone, sur ses pixels sans texte (moyennes par cases de 8 px, puis
//      diffusé à l'intérieur de la zone) ;
//   2. son grain est recopié de ses zones sans texte de la MÊME slide, par
//      carreaux de 96 px pris au hasard (graine fixe : le même fond dans
//      chaque langue), raccordés par des fondus qui gardent la force du grain ;
//   3. un fondu de 14 px au bord de la zone la raccorde à sa page.
// Aucun reste de ses lettres : toute la zone est refaite, pas seulement ses
// lettres.
//
// Le texte (`bloc` de la slide, ses mesures relevées par `npm run zones`) :
//   - des paragraphes séparés par une ligne vide (« \n\n ») ; « \n » force un
//     retour à la ligne ;
//   - « **…** » : en gras (ses titres, ses mots appuyés) ;
//   - « ## » au début d'un paragraphe : à la taille de ses titres ;
//   - « == » au début d'un paragraphe : surligné à son marqueur jaune ;
//   - aligné à gauche à son `x`, coupé à sa `largeur`, sa première ligne en
//     haut à son `y` (`ancre: "haut"`) ou le bloc centré sur le sien
//     (`ancre: "centre"`, autour de `y` à `bas`) ; trop long, il se réduit
//     jusqu'à 85 %, sinon le rendu s'arrête.
// La slide Sophia (`sophia`) : seulement son texte, la phrase vraie qui cite
// l'appli Sophia ; ni logo (Adrien, 02/12) ni capture de l'appli (Adrien, 20/11).

import { createCanvas, loadImage, type Image } from "@napi-rs/canvas";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { POLICE } from "./polices.ts";

export const RACINE = join(import.meta.dirname, "..");
export const ICONE_SOPHIA = "assets/sophia/icone.jpg";
/** La largeur de ses slides (sa hauteur varie d'une slide à l'autre : 1020 à 1350). */
export const L = 1080;
/** Repère des planches (une slide en 4:5). */
export const H = 1350;

type Box = [number, number, number, number];

export type Bloc = {
  /** Le bord gauche de son texte. */
  x: number;
  /** Le haut de sa première ligne (le haut des capitales et des « l »). */
  y: number;
  /** Sa dernière ligne (bas), pour centrer le nôtre sur le sien (`ancre: "centre"`). */
  bas?: number;
  largeur: number;
  /** Taille de son texte courant (px). */
  taille: number;
  /** Taille de ses titres (« ## »). */
  tailleTitre?: number;
  /** La couleur de son marqueur (« == », multipliée sur le papier). */
  surligne?: string;
  /** Interligne (multiple de la taille). */
  pas: number;
  /** Interligne de ses titres (« ## » sur deux lignes : un peu plus aéré). */
  pasTitre?: number;
  /** Espace ajouté entre deux paragraphes (px). */
  para: number;
  ancre?: "haut" | "centre" | "bas";
  /** Lignes centrées sur la largeur du bloc (sa couverture centrée, 09/12) ; à gauche par défaut. */
  align?: "gauche" | "centre";
  /** Rien ne s'écrit sous cette ligne (le logo de Sophia, le bas de la page). */
  limite?: number;
  /** Puces (« • » en début de ligne) : leur décalage et le retrait de leur texte, en multiples de la taille. */
  decalagePuce?: number;
  retraitPuce?: number;
  /** Espace ajouté entre deux puces d'un même paragraphe (px). */
  ecartPuce?: number;
  couleur?: string;
};
export type Sophia = {
  /** L'icône : x, y (haut gauche), côté. */
  logo: [number, number, number];
  /** Son nom, à droite de l'icône : taille (px). */
  nom: number;
};
export type Slide = {
  image: string;
  /** Les zones rendues à son papier (le cadre de son texte élargi, son icône d'appli). */
  efface: Box[];
  /** Une autre de SES pages du même papier, où prendre le grain quand la sienne est presque toute écrite (10/12). */
  papier?: string;
  bloc: Bloc;
  sophia?: Sophia;
  [langue: string]: unknown;
};
export type Source = { source: string; url?: string; slide?: number };
export type Post = {
  id: string;
  format: "remake";
  source: { url: string; vues: number; publie_le?: string; accroche: string };
  titre: Record<string, string>;
  legendes: Record<string, string>;
  musique: { titre: string; url: string };
  notes?: string;
  images?: Record<string, Source>;
  slides: Slide[];
  type_bleo?: "full_test" | "declinaison";
  parent_contenu_id?: string;
};

export function lirePost(id: string): Post {
  return JSON.parse(readFileSync(join(RACINE, "posts", `${id}.json`), "utf8")) as Post;
}
export const texte = (s: Slide, langue: string) => (typeof s[langue] === "string" ? (s[langue] as string) : undefined);
/** Une langue est complète quand le titre, la légende et chaque slide ont le leur. */
export function languesCompletes(post: Post): string[] {
  return Object.keys(post.titre).filter((l) => post.legendes[l] && post.slides.every((s) => (texte(s, l) ?? "").trim() !== ""));
}
/** La slide Sophia, que l'OS marque `position_sophia`. */
export const estSlideApp = (s: Slide) => !!s.sophia;
/** Le texte brut d'une slide (sans « ** » ni « ## »), pour les contrôles et la note de pertinence. */
export function textesSlide(s: Slide, langue: string): string {
  return (texte(s, langue) ?? "").replace(/\*\*/g, "").replace(/^## /gm, "").replace(/\s*\n+\s*/g, " ").trim();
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

// --- Effacer : son papier, sans aucun modèle ----------------------------------

function alea(graine: number) {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function graineDe(s: string) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

const fonds = new Map<string, Uint8ClampedArray>();

/** Sa slide, chaque zone `efface` rendue à son papier (même résultat dans chaque langue). */
async function fondPropre(s: Slide): Promise<{ data: Uint8ClampedArray; l: number; h: number }> {
  const src = await image(s.image);
  const W = src.width;
  const H = src.height;
  const cle = `${s.image}|${JSON.stringify(s.efface)}|${s.papier ?? ""}`;
  if (fonds.has(cle)) return { data: fonds.get(cle)!, l: W, h: H };
  const c = createCanvas(W, H);
  const ctx = c.getContext("2d");
  ctx.drawImage(src, 0, 0);
  const img = ctx.getImageData(0, 0, W, H);
  const d = img.data;
  const N = W * H;
  // Le trou (toutes les zones) et ses pixels sombres hors zones (à ne pas prendre comme papier).
  const trou = new Uint8Array(N);
  for (const [x, y, l, h] of s.efface) {
    if (x < 0 || y < 0 || x + l > W || y + h > H) throw new Error(`${s.image} : la zone efface [${x}, ${y}, ${l}, ${h}] sort de la slide (${W} × ${H})`);
    for (let yy = y; yy < y + h; yy++) trou.fill(1, yy * W + x, yy * W + x + l);
  }
  const valide = new Uint8Array(N);
  const lum = new Float32Array(N);
  for (let i = 0; i < N; i++) lum[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
  for (let i = 0; i < N; i++) valide[i] = trou[i] ? 0 : 1;
  // Ses pixels très sombres hors zones (un reste de texte, un trait) : exclus, élargis de 3 px.
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (lum[y * W + x] < 80)
        for (let dy = -3; dy <= 3; dy++)
          for (let dx = -3; dx <= 3; dx++) {
            const X = x + dx;
            const Y = y + dy;
            if (X >= 0 && Y >= 0 && X < W && Y < H) valide[Y * W + X] = 0;
          }

  // 1. L'éclairage : moyennes par cases de K px sur le papier valide, diffusées dans le trou.
  const K = 8;
  const gw = Math.ceil(W / K);
  const gh = Math.ceil(H / K);
  const g = [new Float32Array(gw * gh), new Float32Array(gw * gh), new Float32Array(gw * gh)];
  const n = new Float32Array(gw * gh);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (!valide[i]) continue;
      const k = Math.floor(y / K) * gw + Math.floor(x / K);
      g[0][k] += d[i * 4];
      g[1][k] += d[i * 4 + 1];
      g[2][k] += d[i * 4 + 2];
      n[k]++;
    }
  const connu = new Uint8Array(gw * gh);
  for (let k = 0; k < gw * gh; k++)
    if (n[k] >= K * K * 0.4) {
      connu[k] = 1;
      for (const c of g) c[k] /= n[k];
    }
  // Diffusion (Laplace) dans les cases inconnues, les connues fixes.
  for (const c of g) {
    let moy = 0;
    let m = 0;
    for (let k = 0; k < gw * gh; k++)
      if (connu[k]) {
        moy += c[k];
        m++;
      }
    moy /= Math.max(1, m);
    for (let k = 0; k < gw * gh; k++) if (!connu[k]) c[k] = moy;
    for (let it = 0; it < 1500; it++) {
      let delta = 0;
      for (let y = 0; y < gh; y++)
        for (let x = 0; x < gw; x++) {
          const k = y * gw + x;
          if (connu[k]) continue;
          let s = 0;
          let q = 0;
          if (x > 0) (s += c[k - 1]), q++;
          if (x < gw - 1) (s += c[k + 1]), q++;
          if (y > 0) (s += c[k - gw]), q++;
          if (y < gh - 1) (s += c[k + gw]), q++;
          const v = s / q;
          delta = Math.max(delta, Math.abs(v - c[k]));
          c[k] = v;
        }
      if (delta < 0.02) break;
    }
    // Lissage léger (deux passes 3 × 3) : l'éclairage, pas son grain.
    for (let p = 0; p < 2; p++) {
      const t = Float32Array.from(c);
      for (let y = 0; y < gh; y++)
        for (let x = 0; x < gw; x++) {
          let s = 0;
          let q = 0;
          for (let dy = -1; dy <= 1; dy++)
            for (let dx = -1; dx <= 1; dx++) {
              const X = x + dx;
              const Y = y + dy;
              if (X < 0 || Y < 0 || X >= gw || Y >= gh) continue;
              s += t[Y * gw + X];
              q++;
            }
          c[y * gw + x] = s / q;
        }
    }
  }
  const eclairage = (canal: number, x: number, y: number) => {
    const fx = Math.min(gw - 1.001, Math.max(0, (x + 0.5) / K - 0.5));
    const fy = Math.min(gh - 1.001, Math.max(0, (y + 0.5) / K - 0.5));
    const x0 = Math.floor(fx);
    const y0 = Math.floor(fy);
    const ax = fx - x0;
    const ay = fy - y0;
    const c = g[canal];
    return (
      c[y0 * gw + x0] * (1 - ax) * (1 - ay) + c[y0 * gw + x0 + 1] * ax * (1 - ay) + c[(y0 + 1) * gw + x0] * (1 - ax) * ay + c[(y0 + 1) * gw + x0 + 1] * ax * ay
    );
  };

  // 2. Son grain : des carreaux de P px pris sur son papier valide (le plus près possible de la zone).
  // 96 px d'abord ; une page presque toute écrite (sa fin de 628 px de haut, 10/12) : des carreaux plus petits.
  const TAILLES = [96, 64, 48, 32];
  // Image intégrale du papier valide, pour trouver vite un carreau tout valide.
  const integ = new Uint32Array((W + 1) * (H + 1));
  for (let y = 0; y < H; y++) {
    let ligne = 0;
    for (let x = 0; x < W; x++) {
      ligne += valide[y * W + x];
      integ[(y + 1) * (W + 1) + x + 1] = integ[y * (W + 1) + x + 1] + ligne;
    }
  }
  const plein = (x: number, y: number, P: number) =>
    integ[(y + P) * (W + 1) + x + P] - integ[y * (W + 1) + x + P] - integ[(y + P) * (W + 1) + x] + integ[y * (W + 1) + x] === P * P;
  const rnd = alea(graineDe(cle));
  // Le grain vient de sa page, ou d'une autre de ses pages du même papier (`papier`).
  let gD: Uint8ClampedArray = d;
  let gW = W;
  let gH = H;
  let gEcl = eclairage;
  let gPlein = plein;
  if (s.papier) {
    const pim = await image(s.papier);
    gW = pim.width;
    gH = pim.height;
    const pc = createCanvas(gW, gH).getContext("2d");
    pc.drawImage(pim, 0, 0);
    gD = pc.getImageData(0, 0, gW, gH).data;
    const pv = new Uint8Array(gW * gH).fill(1);
    for (let y = 0; y < gH; y++)
      for (let x = 0; x < gW; x++) {
        const i = y * gW + x;
        if (0.299 * gD[i * 4] + 0.587 * gD[i * 4 + 1] + 0.114 * gD[i * 4 + 2] < 80)
          for (let dy = -6; dy <= 6; dy++)
            for (let dx = -6; dx <= 6; dx++) {
              const X = x + dx;
              const Y = y + dy;
              if (X >= 0 && Y >= 0 && X < gW && Y < gH) pv[Y * gW + X] = 0;
            }
      }
    const pgw = Math.ceil(gW / K);
    const pgh = Math.ceil(gH / K);
    const pg = [new Float32Array(pgw * pgh), new Float32Array(pgw * pgh), new Float32Array(pgw * pgh)];
    const pn = new Float32Array(pgw * pgh);
    for (let y = 0; y < gH; y++)
      for (let x = 0; x < gW; x++) {
        const i = y * gW + x;
        if (!pv[i]) continue;
        const kk = Math.floor(y / K) * pgw + Math.floor(x / K);
        for (let cc = 0; cc < 3; cc++) pg[cc][kk] += gD[i * 4 + cc];
        pn[kk]++;
      }
    for (let cc = 0; cc < 3; cc++) for (let kk = 0; kk < pgw * pgh; kk++) pg[cc][kk] = pn[kk] ? pg[cc][kk] / pn[kk] : 0;
    gEcl = (canal: number, x: number, y: number) => {
      // Moyenne locale 5 × 5 cases (le grain seul, sans l'éclairage de cette page-là).
      const cx = Math.floor(x / K);
      const cy = Math.floor(y / K);
      let t = 0;
      let q = 0;
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          const X = cx + dx;
          const Y = cy + dy;
          if (X < 0 || Y < 0 || X >= pgw || Y >= pgh || !pn[Y * pgw + X]) continue;
          t += pg[canal][Y * pgw + X];
          q++;
        }
      return q ? t / q : 0;
    };
    const pinteg = new Uint32Array((gW + 1) * (gH + 1));
    for (let y = 0; y < gH; y++) {
      let ligne = 0;
      for (let x = 0; x < gW; x++) {
        ligne += pv[y * gW + x];
        pinteg[(y + 1) * (gW + 1) + x + 1] = pinteg[y * (gW + 1) + x + 1] + ligne;
      }
    }
    gPlein = (x: number, y: number, P: number) =>
      pinteg[(y + P) * (gW + 1) + x + P] - pinteg[y * (gW + 1) + x + P] - pinteg[(y + P) * (gW + 1) + x] + pinteg[y * (gW + 1) + x] === P * P;
  }
  const sortie = new Uint8ClampedArray(d);
  for (const [bx, by, bl, bh] of s.efface) {
    // Les carreaux candidats : tout valides, triés par distance à la zone.
    const cx = bx + bl / 2;
    const cy = by + bh / 2;
    let cands: [number, number, number][] = [];
    let P = TAILLES[0];
    for (const t of TAILLES) {
      P = t;
      cands = [];
      for (let essai = 0; essai < 6000 && cands.length < 400; essai++) {
        const x = Math.floor(rnd() * (gW - P));
        const y = Math.floor(rnd() * (gH - P));
        if (gPlein(x, y, P)) cands.push([x, y, s.papier ? rnd() : Math.hypot(x + P / 2 - cx, y + P / 2 - cy)]);
      }
      if (cands.length >= 8) break;
    }
    const O = P / 3;
    const S = P - O;
    const rampe = (u: number) => (u < O ? Math.sin((Math.PI / 2) * ((u + 0.5) / O)) : u >= P - O ? Math.cos((Math.PI / 2) * ((u - (P - O) + 0.5) / O)) : 1);
    if (cands.length < 8) throw new Error(`${s.image} : trop peu de papier sans texte pour refaire la zone [${bx}, ${by}, ${bl}, ${bh}]`);
    cands.sort((a, b) => a[2] - b[2]);
    const proches = cands.slice(0, Math.max(24, Math.round(cands.length / 3)));
    const grain = [new Float32Array(bl * bh), new Float32Array(bl * bh), new Float32Array(bl * bh)];
    for (let ty = by - O; ty < by + bh; ty += S)
      for (let tx = bx - O; tx < bx + bl; tx += S) {
        const [sx, sy] = proches[Math.floor(rnd() * proches.length)];
        for (let v = 0; v < P; v++) {
          const y = ty + v;
          if (y < by || y >= by + bh) continue;
          const wy = rampe(v);
          for (let u = 0; u < P; u++) {
            const x = tx + u;
            if (x < bx || x >= bx + bl) continue;
            const w = wy * rampe(u);
            const si = (sy + v) * gW + sx + u;
            const k = (y - by) * bl + (x - bx);
            for (let c = 0; c < 3; c++) grain[c][k] += w * (gD[si * 4 + c] - gEcl(c, sx + u, sy + v));
          }
        }
      }
    // 3. Le fond de la zone : éclairage + grain, fondu sur F px avec sa page.
    const F = 14;
    for (let y = by; y < by + bh; y++)
      for (let x = bx; x < bx + bl; x++) {
        const bord = Math.min(x - bx, bx + bl - 1 - x, y - by, by + bh - 1 - y);
        const a = bord >= F ? 1 : Math.sin((Math.PI / 2) * ((bord + 0.5) / F));
        const b = Math.sqrt(Math.max(0, 1 - a * a));
        const i = y * W + x;
        const k = (y - by) * bl + (x - bx);
        for (let c = 0; c < 3; c++) {
          const e = eclairage(c, x, y);
          const neuf = e + grain[c][k];
          const ancien = d[i * 4 + c];
          // Au bord : le grain de sa page et le nôtre, fondus sans perdre leur force.
          sortie[i * 4 + c] = a >= 1 ? neuf : e + a * grain[c][k] + b * (ancien - e);
        }
      }
  }
  fonds.set(cle, sortie);
  return { data: sortie, l: W, h: H };
}

// --- Le texte ---------------------------------------------------------------

type Mot = { mot: string; gras: boolean; colle?: boolean };
type Ligne = { mots: Mot[]; taille: number; titre: boolean; finPara: boolean; retrait?: number; puce?: boolean; surligne?: boolean };

const fonte = (gras: boolean, taille: number) => `${taille}px "${gras ? POLICE.gras : POLICE.texte}"`;

function mots(paragraphe: string): Mot[][] {
  // Chaque ligne forcée (« \n ») ; « ** » bascule le gras.
  let gras = false;
  return paragraphe.split("\n").map((ligne) => {
    const out: Mot[] = [];
    const morceaux = ligne.split("**");
    for (const [i, m] of morceaux.entries()) {
      if (i > 0) gras = !gras;
      for (const w of m.split(" ").filter(Boolean)) out.push({ mot: w, gras });
      // Un mot collé au changement de gras (« **parola**, » ) : la ponctuation suit sans espace.
      const suite = morceaux[i + 1];
      if (suite !== undefined && m.length && suite.length && !m.endsWith(" ") && !suite.startsWith(" ") && out.length) out[out.length - 1].colle = true;
    }
    return out;
  });
}
function largeurMots(ctx: Ctx, ms: Mot[], taille: number): number {
  let w = 0;
  for (const [i, m] of ms.entries()) {
    ctx.font = fonte(m.gras, taille);
    if (i > 0 && !ms[i - 1].colle) w += ctx.measureText(" ").width;
    w += ctx.measureText(m.mot).width;
  }
  return w;
}
function mettreEnPage(ctx: Ctx, t: string, bloc: Bloc, k: number, ou: string): Ligne[] {
  const lignes: Ligne[] = [];
  const paras = t.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  for (let p of paras) {
    // « == » au début d'un paragraphe : sa ligne surlignée au marqueur (« Ci vediamo a febbraio. », 11/12).
    const surligne = p.startsWith("==");
    if (surligne) p = p.slice(2).trim();
    const titre = p.startsWith("## ");
    const taille = (titre ? (bloc.tailleTitre ?? bloc.taille) : bloc.taille) * k;
    const forcees = mots(titre ? p.slice(3) : p);
    for (const [fi, ms0] of forcees.entries()) {
      // Une ligne qui commence par « • » : une puce, ses lignes suivantes en retrait (comme les siennes).
      const puce = ms0[0]?.mot === "•";
      const ms = puce ? ms0.slice(1) : ms0;
      const retrait = puce ? (bloc.retraitPuce ?? 1.75) * taille : 0;
      const largeur = bloc.largeur - retrait;
      const coupees: Mot[][] = [];
      let cur: Mot[] = [];
      for (const m of ms) {
        const essai = [...cur, m];
        if (cur.length && largeurMots(ctx, essai, taille) > largeur) {
          coupees.push(cur);
          cur = [m];
        } else cur = essai;
      }
      coupees.push(cur);
      // Jamais un mot seul en dernière ligne (« one. », « top. ») : il emmène le mot d'avant.
      const n = coupees.length;
      if (n > 1 && coupees[n - 1].length === 1 && coupees[n - 2].length >= 3) {
        const essai = [coupees[n - 2][coupees[n - 2].length - 1], ...coupees[n - 1]];
        if (largeurMots(ctx, essai, taille) <= largeur) {
          coupees[n - 1] = essai;
          coupees[n - 2] = coupees[n - 2].slice(0, -1);
        }
      }
      for (const [ci, c] of coupees.entries()) {
        if (largeurMots(ctx, c, taille) > largeur) throw new Error(`${ou} : « ${c.map((m) => m.mot).join(" ")} » est plus large que sa largeur (${largeur} px)`);
        lignes.push({ mots: c, taille, titre, finPara: ci === coupees.length - 1 && fi === forcees.length - 1, retrait, puce: puce && ci === 0, surligne });
      }
    }
  }
  return lignes;
}

// --- Le logo de Sophia --------------------------------------------------------

function rectArrondi(ctx: Ctx, x: number, y: number, l: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + l, y, x + l, y + h, r);
  ctx.arcTo(x + l, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + l, y, r);
  ctx.closePath();
}
async function caseSophia(ctx: Ctx, so: Sophia, couleur: string) {
  const [x, y, c] = so.logo;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.18)";
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3;
  rectArrondi(ctx, x, y, c, c, c * 0.225);
  ctx.fillStyle = "#FCF4E8";
  ctx.fill();
  ctx.restore();
  ctx.save();
  rectArrondi(ctx, x, y, c, c, c * 0.225);
  ctx.clip();
  ctx.drawImage(await image(ICONE_SOPHIA), x, y, c, c);
  ctx.restore();
  ctx.font = fonte(true, so.nom);
  ctx.fillStyle = couleur;
  const asc = ctx.measureText("S").actualBoundingBoxAscent;
  ctx.fillText("Sophia", x + c + c * 0.24, y + c / 2 + asc / 2);
}

// ---------------------------------------------------------------------------

export async function rendreSlide(post: Post, s: Slide, langue: string): Promise<Buffer> {
  const n = post.slides.indexOf(s) + 1;
  const ou = `${post.id} ${langue} #${n}`;
  const t = texte(s, langue);
  if (!t?.trim()) throw new Error(`${ou} : texte manquant`);
  const { data, l: W, h: H } = await fondPropre(s);
  const c = createCanvas(W, H);
  const ctx = c.getContext("2d");
  const im = ctx.createImageData(W, H);
  im.data.set(data);
  ctx.putImageData(im, 0, 0);
  const b = s.bloc;
  const couleur = b.couleur ?? "rgb(22,21,20)";
  // Son texte descend jusqu'à 25 px du bas (sa slide 2 : 1038 sur 1063).
  const limite = b.limite ?? H - 16;
  // Le bloc à sa taille, réduit jusqu'à 85 % s'il dépasse sa limite.
  for (let k = 1; k >= 0.849; k -= 0.01) {
    const lignes = mettreEnPage(ctx, t, b, k, ou);
    // Les lignes : interligne `pas`, un paragraphe ajoute `para`.
    const pos: number[] = [];
    let base = 0;
    for (const [i, li] of lignes.entries()) {
      if (i > 0) base += li.taille * (li.titre && !lignes[i - 1].finPara ? (b.pasTitre ?? b.pas) : b.pas) + (lignes[i - 1].finPara ? b.para * k : li.puce ? (b.ecartPuce ?? 0) * k : 0);
      pos.push(base);
    }
    ctx.font = fonte(lignes[0].mots[0]?.gras ?? false, lignes[0].taille);
    const asc0 = ctx.measureText("lH").actualBoundingBoxAscent;
    const der = lignes[lignes.length - 1];
    const hauteur = asc0 + pos[pos.length - 1] + der.taille * 0.05;
    let haut = b.y;
    if (b.ancre === "centre" && b.bas !== undefined) haut = (b.y + b.bas) / 2 - hauteur / 2;
    // Son texte posé en bas de page (09/12) : notre dernière ligne à la place de la sienne, le bloc grandit vers le haut.
    if (b.ancre === "bas" && b.bas !== undefined) haut = b.bas - hauteur - der.taille * 0.17;
    const basBloc = haut + hauteur + der.taille * 0.22;
    if (basBloc > limite || haut < 24) {
      if (k > 0.86) continue;
      throw new Error(`${ou} : le texte ne tient pas (de ${Math.round(haut)} à ${Math.round(basBloc)}, limite ${limite}), même réduit à 85 %`);
    }
    if (k < 0.995) console.warn(`  ${ou} : texte réduit à ${Math.round(k * 100)} %`);
    ctx.fillStyle = couleur;
    for (const [i, li] of lignes.entries()) {
      let x = b.x + (li.retrait ?? 0);
      if (b.align === "centre") {
        let w = 0;
        for (const [j, m] of li.mots.entries()) {
          ctx.font = fonte(m.gras, li.taille);
          if (j > 0 && !li.mots[j - 1].colle) w += ctx.measureText(" ").width;
          w += ctx.measureText(m.mot).width;
        }
        x = b.x + (b.largeur - w) / 2;
      }
      const y = haut + asc0 + pos[i];
      if (li.surligne && li.mots.some((m) => m.mot.trim())) {
        // Son marqueur jaune (jamais sur une ligne vide : un trait jaune sous la bande, 19/12) : une bande multipliée sur le papier (son grain reste dessous).
        let w = 0;
        for (const [j, m] of li.mots.entries()) {
          ctx.font = fonte(m.gras, li.taille);
          if (j > 0 && !li.mots[j - 1].colle) w += ctx.measureText(" ").width;
          w += ctx.measureText(m.mot).width;
        }
        ctx.save();
        ctx.globalCompositeOperation = "multiply";
        ctx.fillStyle = b.surligne ?? "rgb(255,212,128)";
        // Une bande continue d'une ligne à l'autre : au moins l'interligne (sa fin de pg-036, interligne 1,245).
        ctx.fillRect(x - 0.2 * li.taille, y - 0.91 * li.taille, w + 0.4 * li.taille, Math.max(1.21, b.pas ?? 0) * li.taille);
        ctx.restore();
        ctx.fillStyle = couleur;
      }
      if (li.puce) {
        ctx.font = fonte(false, li.taille);
        ctx.fillText("•", b.x + (b.decalagePuce ?? 0.8) * li.taille, y);
      }
      for (const [j, m] of li.mots.entries()) {
        ctx.font = fonte(m.gras, li.taille);
        if (j > 0 && !li.mots[j - 1].colle) x += ctx.measureText(" ").width;
        ctx.fillText(m.mot, x, y);
        x += ctx.measureText(m.mot).width;
      }
    }
    // Plus de logo de Sophia sur la slide Sophia (Adrien, 02/12 : « enlève logo sophia du podz 54 ») :
    // seule la phrase vraie la porte. `caseSophia` reste pour mémoire.
    void caseSophia;
    // Qualité 80 : son papier a beaucoup de grain. 7 langues × 13 slides font 29 Mo : la fonction
    // `pods` répond HTTP 546 (même à 25 Mo en qualité 70) ; on livre en deux fois (AGENT.md).
    return retirerMetadonnees(c.toBuffer("image/jpeg", Number(process.env.QUALITE ?? 80)));
  }
  throw new Error(`${ou} : le texte ne tient pas`);
}
