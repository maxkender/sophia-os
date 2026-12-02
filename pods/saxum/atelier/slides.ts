// Le rendu des remakes de @project.saxum (Calyra).
//
// Demande d'Adrien du 01/12 : « un label 100 % podz sur Calyra sur ce compte,
// en y ajoutant une page "eat healthy and track carbs" avec mention de Calyra
// (sans le logo) ». Sans IA : on part de SES slides (`npm run source`,
// ramenées à 1080 × 1440, sa grille coupée pile au milieu : 540 / 720).
// Chaque slide est une grille de quatre photos : DEUX photos, chacune posée
// deux fois en diagonale (en haut à gauche = en bas à droite, en haut à
// droite = en bas à gauche), et sa légende au centre, en blanc cerclé de noir
// (le texte de TikTok, TikTok Sans Medium). Seuls ses TEXTES sont réécrits
// dans la langue du compte :
// - `legende` : sa légende (« Debloat with lemon balm »), sur la ligne qui
//   sépare les photos du haut et celles du bas ;
// - `petit` : sa petite ligne entre parenthèses, sous la légende
//   (« (best tips of all time) ») ; sur la page Calyra, la phrase qui cite
//   l'appli ;
// - `copie` : efface un texte en recopiant la même photo, propre, de l'autre
//   case de la diagonale (`de` : le coin haut-gauche de la source ;
//   `echelle` si sa copie est recadrée ; `depuis: "rendu"` pour recopier la
//   case déjà retouchée, floutée comprise) ;
// - `flou` : une marque lisible (un flou doux, en ellipse) ;
// - `efface` : un petit texte blanc retouché à partir de ses voisins (un
//   filigrane) ;
// - `image` : une photo remplacée par une photo de la banque de l'OS.
// Sur sa couverture (quatre photos différentes, pas de copie) : `ancien` sur
// la zone de texte décrit son texte (`npm run zones` le mesure) ; ses lettres
// et leur contour noir sont refaits à partir de leurs voisins, puis le nôtre
// est posé par-dessus.
// La PAGE CALYRA (`page: "calyra"`) n'existe pas chez lui : c'est une autre de
// SES grilles (ses photos de repas, son post « 24H debloating guide »), sa
// légende réécrite en « Eat healthy and track your carbs » et une petite ligne
// qui cite l'appli Calyra ; SANS logo ni capture (demande d'Adrien), au milieu
// du post (ni la couverture ni la dernière, pods/CALYRA.md). C'était l'ANCIEN
// mode (sx-001) ; le mode texte est plus bas (`rendrePropre`).
// Coordonnées en 1080 × 1440, la sortie aussi.

import { type Canvas, createCanvas, loadImage, type Image } from "@napi-rs/canvas";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { POLICE } from "./polices.ts";

export const RACINE = join(import.meta.dirname, "..");
export const L = 1080;
export const H = 1440;

type Style = { police: string; taille: number; espace: number; pas: number; min: number; lignes: number; contour: number };
/** Ses réglages, mesurés sur ses slides (01/12, `npm run zones`) : le texte de TikTok, blanc cerclé de noir. */
export const STYLE: Record<"legende" | "petit", Style> = {
  legende: { police: POLICE.moyen, taille: 55, espace: -0.0125, pas: 1.15, min: 0.6, lignes: 3, contour: 0.1 },
  petit: { police: POLICE.moyen, taille: 45, espace: -0.03, pas: 1.12, min: 0.65, lignes: 4, contour: 0.1 },
};

/** Son texte d'origine, pour l'effacer là où aucune copie propre n'existe (sa couverture). */
export type Ancien = { texte: string; taille: number; x: number; base: number; espace?: number };
export type Zone = {
  id: string;
  type: "legende" | "petit" | "copie" | "flou" | "efface" | "image" | "raccord";
  /** x, y, largeur, hauteur, dans sa slide (1080 × 1440). */
  box: [number, number, number, number];
  /** Taille de départ ; sinon celle du type. */
  taille?: number;
  /** `legende` / `petit` : son texte d'origine à effacer d'abord (sans copie propre). */
  ancien?: Ancien;
  /** `copie` : le coin haut-gauche de la source (dans la slide). */
  de?: [number, number];
  /** `copie` : l'échelle de la source (0,9 : sa copie est 10 % plus petite). */
  echelle?: number;
  /** `copie` : "source" (sa slide d'origine, par défaut) ou "rendu" (la slide en cours, retouches comprises). */
  depuis?: "source" | "rendu";
  /** `image` : la photo qui remplace la sienne (images/banque/…, id dans `images` du post). */
  src?: string;
  /** `efface` : quels pixels refaire ("clair" par défaut, "lettres", "sombres", "tout" : voir `retoucher`). */
  masque?: "clair" | "lettres" | "sombres" | "tout";
  /** `flou` : la largeur du bord fondu (12 px par défaut) et le rayon du flou (le cinquième du petit côté). */
  fondu?: number;
  rayon?: number;
  /** `raccord` : le polygone à refaire (une étiquette de marque collée sur un bandeau), dans la slide. */
  poly?: [number, number][];
  /** `raccord` : le bandeau (haut et bas) mesuré sur une colonne propre de chaque côté du polygone. */
  gauche?: Bandeau;
  droite?: Bandeau;
};
/** Une colonne propre (x) et le haut / le bas d'un bandeau qui la traverse (le cerclage d'un pot). */
export type Bandeau = { x: number; haut: number; bas: number };
/** Une de SES slides (`image`) ; `page: "calyra"` sur la page ajoutée (une autre de ses grilles). */
export type Slide = { image: string; page?: "calyra"; zones: Zone[]; [langue: string]: unknown };
export type Source = { source: string; url?: string; slide?: number; banque?: string };
export type Post = {
  id: string;
  format: "remake";
  source: { url: string; vues: number; publie_le?: string; accroche: string };
  titre: Record<string, string>;
  legendes: Record<string, string>;
  musique: { titre: string; url: string };
  notes?: string;
  /** D'où vient chaque image : ses slides (son post, sa slide), la banque de l'OS (id). */
  images?: Record<string, Source>;
  slides: Slide[];
  type_bleo?: "full_test" | "declinaison";
  parent_contenu_id?: string;
};

export function lirePost(id: string): Post {
  return JSON.parse(readFileSync(join(RACINE, "posts", `${id}.json`), "utf8")) as Post;
}
const AVEC_TEXTE = new Set(["legende", "petit"]);
type Textes = Record<string, string>;
export const textes = (s: Slide, langue: string) => s[langue] as Textes | undefined;
/** Une langue est complète quand le titre, la légende et chaque zone de texte ont le leur. */
export function languesCompletes(post: Post): string[] {
  return Object.keys(post.titre).filter(
    (l) =>
      post.legendes[l] &&
      post.slides.every((s) => {
        const besoin = s.zones.filter((z) => AVEC_TEXTE.has(z.type));
        if (!besoin.length) return true;
        const t = textes(s, l);
        return !!t && besoin.every((z) => typeof t[z.id] === "string" && t[z.id].trim() !== "");
      }),
  );
}
/** La page de l'appli, que l'OS marque `position_app: "calyra"`. */
export const estSlideApp = (s: Slide) => s.page === "calyra";
export function textesSlide(s: Slide, langue: string): string {
  const t = textes(s, langue);
  if (!t) return "";
  return s.zones
    .filter((z) => AVEC_TEXTE.has(z.type))
    .map((z) => t[z.id] ?? "")
    .join(" — ")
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
export function police(ctx: Ctx, nom: string, taille: number, espace = 0) {
  ctx.font = `${taille}px "${nom}"`;
  ctx.letterSpacing = `${espace * taille}px`;
}

// --- Effacer un texte, sans IA ------------------------------------------------

/** Pelure d'oignon : chaque pixel du masque prend la moyenne de ses voisins connus, puis un léger lissage. */
function remplir(ctx: Ctx, X: number, Y: number, W: number, Hh: number, masque: Uint8Array) {
  const img = ctx.getImageData(X, Y, W, Hh);
  const d = img.data;
  const rempli = masque.slice();
  let reste = masque.reduce((a, v) => a + v, 0);
  for (let tour = 0; reste > 0 && tour < 600; tour++) {
    const maj: [number, number, number, number][] = [];
    for (let j = 0; j < Hh; j++)
      for (let i = 0; i < W; i++) {
        if (!masque[j * W + i]) continue;
        let r = 0, g = 0, b = 0, n = 0;
        for (let dj = -2; dj <= 2; dj++)
          for (let di = -2; di <= 2; di++) {
            const ii = i + di, jj = j + dj;
            if (ii < 0 || jj < 0 || ii >= W || jj >= Hh || masque[jj * W + ii]) continue;
            const k = (jj * W + ii) * 4;
            const p = 1 / (1 + Math.abs(di) + Math.abs(dj));
            r += d[k] * p; g += d[k + 1] * p; b += d[k + 2] * p; n += p;
          }
        if (n > 0) maj.push([j * W + i, r / n, g / n, b / n]);
      }
    for (const [q, r, g, b] of maj) {
      d[q * 4] = r; d[q * 4 + 1] = g; d[q * 4 + 2] = b;
      masque[q] = 0;
    }
    reste -= maj.length;
    if (!maj.length) break;
  }
  for (let pass = 0; pass < 2; pass++) {
    const src = new Uint8ClampedArray(d);
    for (let j = 1; j < Hh - 1; j++)
      for (let i = 1; i < W - 1; i++) {
        if (!rempli[j * W + i]) continue;
        for (let c = 0; c < 3; c++) {
          let s = 0;
          for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) s += src[((j + dj) * W + i + di) * 4 + c];
          d[(j * W + i) * 4 + c] = s / 9;
        }
      }
  }
  ctx.putImageData(img, X, Y);
}
/** Son texte d'origine (`ancien`), redessiné en masque (ses lettres, leur contour noir et 2 px de plus), refait de ses voisins. */
export function masqueAncien(a: Ancien, contour: number, marge = 2): { X: number; Y: number; W: number; H: number; masque: Uint8Array } {
  const c = createCanvas(L, H);
  const g = c.getContext("2d");
  police(g, POLICE.moyen, a.taille, a.espace ?? STYLE.legende.espace);
  const w = g.measureText(a.texte).width;
  g.lineJoin = "round";
  g.lineWidth = 2 * (contour * a.taille + marge);
  g.strokeStyle = "#000";
  g.fillStyle = "#000";
  g.strokeText(a.texte, a.x - w / 2, a.base);
  g.fillText(a.texte, a.x - w / 2, a.base);
  const X = Math.max(0, Math.floor(a.x - w / 2 - 20)), Y = Math.max(0, Math.floor(a.base - a.taille * 1.15));
  const W = Math.min(L, Math.ceil(a.x + w / 2 + 20)) - X, Hh = Math.min(H, Math.ceil(a.base + a.taille * 0.45)) - Y;
  const d = g.getImageData(X, Y, W, Hh).data;
  const masque = new Uint8Array(W * Hh);
  for (let i = 0; i < W * Hh; i++) if (d[i * 4 + 3] > 10) masque[i] = 1;
  return { X, Y, W, H: Hh, masque };
}
function effacerAncien(ctx: Ctx, a: Ancien, contour: number) {
  const m = masqueAncien(a, contour);
  remplir(ctx, m.X, m.Y, m.W, m.H, m.masque);
}
/** Un texte retouché à partir de ses voisins, selon `masque` :
 * - "clair" (défaut) : ses pixels plus clairs que le fond de la zone, élargis de 2 px ;
 * - "lettres" : seulement les taches claires qui ne touchent pas le bord de la zone (les lettres d'une
 *   marque, sans le blanc d'un couvercle qui déborde dans la zone), élargies de 5 px ;
 * - "sombres" : pareil pour des lettres sombres sur une étiquette claire (un logo, son cadre compris) ;
 * - "tout" : toute la zone, refaite de son bord (un filigrane presque invisible sur un mur uni). */
function retoucher(ctx: Ctx, [x, y, l, h]: Zone["box"], mode: "clair" | "lettres" | "sombres" | "tout" = "clair") {
  const d = ctx.getImageData(x, y, l, h).data;
  const lum = (k: number) => 0.299 * d[k] + 0.587 * d[k + 1] + 0.114 * d[k + 2];
  const ls: number[] = [];
  for (let i = 0; i < l * h; i++) ls.push(lum(i * 4));
  ls.sort((a, b) => a - b);
  const med = ls[Math.floor(ls.length / 2)];
  let masque = new Uint8Array(l * h);
  if (mode === "tout") masque.fill(1);
  else if (mode === "sombres") for (let i = 0; i < l * h; i++) masque[i] = lum(i * 4) < med - 20 ? 1 : 0;
  else for (let i = 0; i < l * h; i++) if (lum(i * 4) > med + (mode === "lettres" ? 30 : 10)) masque[i] = 1;
  if (mode === "lettres" || mode === "sombres") {
    // Les taches claires qui touchent le bord de la zone restent (un fond clair qui déborde).
    const garde = new Uint8Array(l * h);
    const pile: number[] = [];
    const pousse = (q: number) => { if (masque[q] && !garde[q]) { garde[q] = 1; pile.push(q); } };
    for (let i = 0; i < l; i++) { pousse(i); pousse((h - 1) * l + i); }
    for (let j = 0; j < h; j++) { pousse(j * l); pousse(j * l + l - 1); }
    while (pile.length) {
      const q = pile.pop()!;
      const i = q % l, j = (q - i) / l;
      if (i > 0) pousse(q - 1);
      if (i < l - 1) pousse(q + 1);
      if (j > 0) pousse(q - l);
      if (j < h - 1) pousse(q + l);
    }
    masque = masque.map((v, i) => (v && !garde[i] ? 1 : 0));
  }
  const elargir = (m: Uint8Array, fois: number) => {
    for (let pass = 0; pass < fois; pass++) {
      const avant = m.slice();
      for (let j = 1; j < h - 1; j++)
        for (let i = 1; i < l - 1; i++)
          if (!avant[j * l + i] && (avant[j * l + i - 1] || avant[j * l + i + 1] || avant[(j - 1) * l + i] || avant[(j + 1) * l + i])) m[j * l + i] = 1;
    }
  };
  // Élargi : 2 px pour un texte clair ; 5 px pour des lettres imprimées (leur liseré flou).
  if (mode !== "tout") elargir(masque, mode === "clair" ? 2 : 5);
  // Le bord de la zone reste connu : la retouche part de là.
  for (let i = 0; i < l; i++) masque[i] = masque[(h - 1) * l + i] = 0;
  for (let j = 0; j < h; j++) masque[j * l] = masque[j * l + l - 1] = 0;
  remplir(ctx, x, y, l, h, masque);
}
/**
 * Un raccord, sans IA : le polygone (une étiquette de marque collée à cheval
 * sur le bandeau d'un pot, ses lettres effacées laissaient une étiquette vide)
 * est refait à partir de deux colonnes propres, à gauche et à droite. Chaque
 * pixel garde sa place par rapport au bandeau (au-dessus : le verre ; dedans :
 * le bandeau ; dessous : l'étiquette du pot), le bandeau suivant une ligne
 * droite entre les deux colonnes ; sa couleur mêle les deux colonnes selon la
 * distance. Un anneau de 4 px autour du polygone fond le raccord dans la photo.
 */
function raccorder(ctx: Ctx, poly: [number, number][], g: Bandeau, dr: Bandeau, ou: string) {
  if (poly.length < 3) throw new Error(`${ou} : raccord sans polygone`);
  if (!(g.x < dr.x)) throw new Error(`${ou} : raccord, la colonne gauche doit être à gauche`);
  const FONDU = 4;
  const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]);
  const X0 = Math.max(0, Math.floor(Math.min(...xs)) - FONDU), X1 = Math.min(L - 1, Math.ceil(Math.max(...xs)) + FONDU);
  const Y0 = Math.max(0, Math.floor(Math.min(...ys)) - FONDU), Y1 = Math.min(H - 1, Math.ceil(Math.max(...ys)) + FONDU);
  if (g.x >= X0 || dr.x <= X1) throw new Error(`${ou} : raccord, les colonnes propres doivent être hors du polygone (${X0}–${X1})`);
  const dedans = (px: number, py: number) => {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) c = !c;
    }
    return c;
  };
  const distanceBord = (px: number, py: number) => {
    let m = Infinity;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [ax, ay] = poly[j], [bx, by] = poly[i];
      const vx = bx - ax, vy = by - ay;
      const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy)));
      m = Math.min(m, Math.hypot(px - ax - t * vx, py - ay - t * vy));
    }
    return m;
  };
  const colG = ctx.getImageData(g.x, 0, 1, H).data;
  const colD = ctx.getImageData(dr.x, 0, 1, H).data;
  const lire = (col: Uint8ClampedArray, y: number, c: number) => {
    const yy = Math.max(0, Math.min(H - 1.001, y));
    const j = Math.floor(yy), f = yy - j;
    return col[j * 4 + c] * (1 - f) + col[Math.min(H - 1, j + 1) * 4 + c] * f;
  };
  const W = X1 - X0 + 1, Hh = Y1 - Y0 + 1;
  const img = ctx.getImageData(X0, Y0, W, Hh);
  const d = img.data;
  for (let j = 0; j < Hh; j++)
    for (let i = 0; i < W; i++) {
      const px = X0 + i + 0.5, py = Y0 + j + 0.5;
      const interieur = dedans(px, py);
      const a = interieur ? 1 : Math.max(0, 1 - distanceBord(px, py) / FONDU);
      if (a <= 0) continue;
      const w = (px - g.x) / (dr.x - g.x);
      const haut = g.haut + w * (dr.haut - g.haut), bas = g.bas + w * (dr.bas - g.bas);
      let yg: number, yd: number;
      if (py < haut) {
        yg = g.haut - (haut - py);
        yd = dr.haut - (haut - py);
      } else if (py <= bas) {
        const v = (py - haut) / Math.max(1e-6, bas - haut);
        yg = g.haut + v * (g.bas - g.haut);
        yd = dr.haut + v * (dr.bas - dr.haut);
      } else {
        yg = g.bas + (py - bas);
        yd = dr.bas + (py - bas);
      }
      const k = (j * W + i) * 4;
      for (let c = 0; c < 3; c++) {
        const v = (1 - w) * lire(colG, yg, c) + w * lire(colD, yd, c);
        d[k + c] = d[k + c] * (1 - a) + v * a;
      }
    }
  ctx.putImageData(img, X0, Y0);
}

/** Recopie la même photo, propre, d'une autre case de sa grille (au pixel près ; `echelle` si sa copie est recadrée). */
function copier(ctx: Ctx, source: Image | Canvas, [x, y, l, h]: Zone["box"], [sx, sy]: [number, number], echelle = 1) {
  ctx.drawImage(source, sx, sy, l * echelle, h * echelle, x, y, l, h);
}

/** Une zone floutée : une marque lisible. Un flou gaussien (trois flous en boîte de rayon `rayon`, par
 * défaut le cinquième du petit côté de la zone : ses lettres ne se lisent plus), posé plein dans la zone et
 * fondu sur ses `fondu` px de bord (pas de rectangle net). */
function flouter(ctx: Ctx, [x, y, l, h]: Zone["box"], fondu = 12, rayon = Math.max(6, Math.round(Math.min(l, h) / 5))) {
  const m = 3 * rayon;
  const X = Math.max(0, x - m), Y = Math.max(0, y - m);
  const W = Math.min(L, x + l + m) - X, Hh = Math.min(H, y + h + m) - Y;
  const img = ctx.getImageData(X, Y, W, Hh);
  const d = img.data;
  const flou = new Float32Array(W * Hh * 3);
  for (let i = 0; i < W * Hh; i++) for (let c = 0; c < 3; c++) flou[i * 3 + c] = d[i * 4 + c];
  const tmp = new Float32Array(flou.length);
  const boite = (src: Float32Array, dst: Float32Array, horizontal: boolean) => {
    const n = horizontal ? W : Hh, lignes = horizontal ? Hh : W;
    for (let a = 0; a < lignes; a++)
      for (let c = 0; c < 3; c++) {
        const at = (k: number) => { const kk = Math.max(0, Math.min(n - 1, k)); return (horizontal ? a * W + kk : kk * W + a) * 3 + c; };
        let somme = 0;
        for (let k = -rayon; k <= rayon; k++) somme += src[at(k)];
        for (let k = 0; k < n; k++) {
          dst[(horizontal ? a * W + k : k * W + a) * 3 + c] = somme / (2 * rayon + 1);
          somme += src[at(k + rayon + 1)] - src[at(k - rayon)];
        }
      }
  };
  for (let pass = 0; pass < 3; pass++) {
    boite(flou, tmp, true);
    boite(tmp, flou, false);
  }
  const lisse = (v: number) => v * v * (3 - 2 * v);
  for (let j = y - Y; j < y - Y + h; j++)
    for (let i = x - X; i < x - X + l; i++) {
      const bord = Math.min(i - (x - X) + 0.5, x - X + l - i - 0.5, j - (y - Y) + 0.5, y - Y + h - j - 0.5);
      const a = lisse(Math.max(0, Math.min(1, bord / fondu)));
      const q = j * W + i;
      for (let c = 0; c < 3; c++) d[q * 4 + c] = d[q * 4 + c] * (1 - a) + flou[q * 3 + c] * a;
    }
  ctx.putImageData(img, X, Y);
}
async function remplacer(ctx: Ctx, [x, y, l, h]: Zone["box"], src: string) {
  const im = await image(src);
  const k = Math.max(l / im.width, h / im.height);
  const sw = l / k, sh = h / k;
  ctx.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, x, y, l, h);
}

// --- Le texte ---------------------------------------------------------------

function coupe(ctx: Ctx, texte: string, max: number): string[] {
  const out: string[] = [];
  for (const para of texte.split("\n")) {
    let cur = "";
    // Seulement les espaces ordinaires : l'espace insécable garde la ponctuation avec son mot.
    for (const mot of para.split(" ").filter(Boolean)) {
      const essai = cur ? `${cur} ${mot}` : mot;
      if (ctx.measureText(essai).width > max && cur) {
        out.push(cur);
        cur = mot;
      } else cur = essai;
    }
    out.push(cur);
  }
  return out;
}
/** La plus grande taille qui tient : d'abord sur aussi peu de lignes que chez lui (une, réduite jusqu'à 80 %), puis sur plus. */
function ajuste(ctx: Ctx, st: Style, texte: string, depart: number, l: number, h: number, ou: string): { taille: number; lignes: string[] } {
  const naturelles = texte.split("\n").length;
  for (const [maxL, min] of [[naturelles, 0.8], [st.lignes, st.min]] as const) {
    for (let t = depart; t >= depart * min; t -= Math.max(0.5, depart * 0.015)) {
      police(ctx, st.police, t, st.espace);
      const ls = coupe(ctx, texte, l);
      if (!ls.some((x) => ctx.measureText(x).width > l) && ls.length <= maxL && (ls.length - 1) * t * st.pas + t * 0.95 <= h) return { taille: t, lignes: ls };
    }
  }
  throw new Error(`${ou} : « ${texte.slice(0, 80)} » ne tient pas dans sa zone (${l} × ${h}), même réduit à ${Math.round(st.min * 100)} %`);
}
/** Son texte : blanc, cerclé de noir (le contour du texte de TikTok), centré. */
export function ecrire(ctx: Ctx, st: Style, lignes: string[], taille: number, [x, y, l, h]: Zone["box"]) {
  police(ctx, st.police, taille, st.espace);
  const pasL = taille * st.pas;
  const bloc = (lignes.length - 1) * pasL + taille * 0.74;
  const base0 = y + (h - bloc) / 2 + taille * 0.74;
  ctx.lineJoin = "round";
  ctx.miterLimit = 2;
  for (const [i, ln] of lignes.entries()) {
    const w = ctx.measureText(ln).width;
    const lx = x + (l - w) / 2;
    const ly = base0 + i * pasL;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.35)";
    ctx.shadowBlur = 3;
    ctx.lineWidth = 2 * st.contour * taille;
    ctx.strokeStyle = "#000000";
    ctx.strokeText(ln, lx, ly);
    ctx.restore();
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(ln, lx, ly);
  }
  ctx.letterSpacing = "0px";
}

// ---------------------------------------------------------------------------

/** Ses retouches, dans l'ordre du post, sur sa slide (1080 × 1440) : la toile retouchée, SANS aucun texte écrit. */
async function retouches(zones: Zone[], chemin: string, ou: string): Promise<Canvas> {
  const c = createCanvas(L, H);
  const ctx = c.getContext("2d");
  const src = await image(chemin);
  if (src.width !== L || src.height !== H) throw new Error(`${ou} : ${chemin} fait ${src.width} × ${src.height}, attendu ${L} × ${H} (npm run source les y ramène)`);
  ctx.drawImage(src, 0, 0);
  for (const z of zones) {
    const [x, y, l, h] = z.box;
    if (x < 0 || y < 0 || x + l > L || y + h > H) throw new Error(`${ou} : la zone ${z.id} sort de la slide`);
    if (z.type === "copie") {
      if (!z.de) throw new Error(`${ou} : la copie ${z.id} sans \`de\``);
      const e = z.echelle ?? 1;
      if (z.de[0] < 0 || z.de[1] < 0 || z.de[0] + l * e > L + 0.5 || z.de[1] + h * e > H + 0.5) throw new Error(`${ou} : la source de la copie ${z.id} sort de la slide`);
      let source: Image | Canvas = src;
      if (z.depuis === "rendu") {
        const cliche = createCanvas(L, H);
        cliche.getContext("2d").drawImage(c, 0, 0);
        source = cliche;
      }
      copier(ctx, source, z.box, z.de, e);
    } else if (z.type === "flou") flouter(ctx, z.box, z.fondu, z.rayon);
    else if (z.type === "efface") retoucher(ctx, z.box, z.masque);
    else if (z.type === "raccord") {
      if (!z.poly || !z.gauche || !z.droite) throw new Error(`${ou} : le raccord ${z.id} sans \`poly\`, \`gauche\` ou \`droite\``);
      raccorder(ctx, z.poly, z.gauche, z.droite, `${ou} ${z.id}`);
    }
    else if (z.type === "image") {
      if (!z.src) throw new Error(`${ou} : la zone image ${z.id} sans \`src\``);
      await remplacer(ctx, z.box, z.src);
    } else if (z.ancien) effacerAncien(ctx, z.ancien, STYLE[z.type].contour);
  }
  return c;
}

/**
 * ANCIEN MODE (sx-001, rejeté le 01/12) : sa slide retouchée et le texte
 * ÉCRIT dans une langue. Depuis le 01/12 (Adrien : « je veux pas de texte
 * burnt in »), le podz ne grave plus de texte : `rendrePropre`. Gardé pour
 * relire sx-001 (`npm run rendu -- sx-001`) et pour `npm run zones`.
 */
export async function rendreSlide(post: Post, s: Slide, langue: string): Promise<Buffer> {
  const n = post.slides.indexOf(s) + 1;
  const ou = `${post.id} ${langue} #${n}`;
  const c = await retouches(s.zones, s.image, ou);
  const ctx = c.getContext("2d");
  const t = textes(s, langue) ?? {};
  for (const z of s.zones) {
    if (z.type !== "legende" && z.type !== "petit") continue;
    const texte = t[z.id];
    if (typeof texte !== "string" || !texte.trim()) throw new Error(`${ou} : texte manquant pour la zone ${z.id}`);
    const st = STYLE[z.type];
    const r = ajuste(ctx, st, texte, z.taille ?? st.taille, z.box[2], z.box[3], `${ou} ${z.id}`);
    ecrire(ctx, st, r.lignes, r.taille, z.box);
  }
  // Qualité 85 : 7 langues de photos doivent tenir dans un dépôt (la fonction `pods` refuse un corps trop lourd : HTTP 546).
  return retirerMetadonnees(c.toBuffer("image/jpeg", 85));
}

// ---------------------------------------------------------------------------
// MODE TEXTE (depuis le 01/12) : des originaux, des images PROPRES.
//
// Adrien, 01/12 : « je veux pas de texte burnt in. juste du texte écrit en
// anglais et après écrivable sur les slides de manière normale, distribuée et
// traduite pas au niveau des podz. juste avoir les images créées par les
// podz. » Le podz rend chaque slide SANS aucun texte (ses légendes et ses
// marques effacées), en 9:16 pour la banque du label, et écrit le texte de
// chaque slide en anglais, à part (`texte`). L'OS le traduit pour chaque
// compte, le créateur le pose en TikTok en suivant la slide d'origine
// (`reference`, « Original photo »). Une slide au milieu est celle de l'appli
// (`app`, `slide_app` au dépôt) : son image porte le téléphone de Calyra, son
// texte reste sans appli et l'OS y écrit la pub : aucun texte du podz ne cite
// une appli.

/** Hauteur des images de la banque : 9:16 (la banque refuse un autre format), sa grille 3:4 au centre. */
export const H_BANQUE = 1920;

export type SlideOriginale = {
  /** Sa slide (images/source/<post>/<n>.jpg, 1080 × 1440). */
  image: string;
  /** Les retouches seules : `copie`, `efface`, `flou`, `image`, et `legende` / `petit` avec `ancien` (son texte à effacer, rien n'est écrit). */
  zones: Zone[];
  /** Le texte de la slide, en ANGLAIS, à sa façon (`\n` : ses retours à la ligne) : l'OS le traduit, le créateur le pose. */
  texte: string;
  /** Sa slide d'origine, avec son texte (le modèle de mise en page du créateur), gardée dans images/source/ ; `"propre"` : l'image propre elle-même (la slide Calyra, qui n'existe pas chez lui). */
  reference: string;
  /** La banque du label : la légende anglaise qui décrit l'image propre, puis son id une fois ajoutée (`npm run banque`). */
  banque: { legende: string; media_id?: string };
  /** L'URL publique de la slide d'origine (medias/pods/remakes_saxum/references/…, `npm run references`) : l'OS l'exige au dépôt. */
  reference_url?: string;
  /** La slide de l'appli (`slide_app` au dépôt) : une seule, jamais la couverture, pas forcément la dernière (sx-002 : sa grille de repas en 5e) ; son texte reste SANS appli, l'OS y écrit la pub de Calyra dans chaque langue. */
  app?: boolean;
  /** La slide de l'appli : le téléphone de Calyra (la vraie capture, libellés en anglais) posé sur sa grille de repas, dans l'image 9:16. */
  calyra?: TelephoneCalyra;
};
/** Les libellés de la capture de Calyra (elle est en français) : en anglais, la langue du texte déposé. */
export type TexteCalyra = {
  mois: string;
  jours: [string, string, string, string, string, string, string];
  calories: string;
  proteines: string;
  lipides: string;
  glucides: string;
  micronutriments: string;
  voir_tout: string;
  calcium: string;
};
/** Le téléphone de Calyra sur l'image propre (coordonnées dans le 1080 × 1920) : sa boîte, son inclinaison en degrés, ses libellés. */
export type TelephoneCalyra = { box: [number, number, number, number]; rotation?: number; carte: TexteCalyra };
export type Original = {
  id: string;
  format: "original";
  source: { url: string; vues: number; publie_le?: string; accroche: string };
  /** Sa légende TikTok en anglais, avec des hashtags, sans appli ni @. */
  titre: string;
  musique: { titre: string; url: string };
  notes?: string;
  images?: Record<string, Source>;
  type_bleo: "full_test" | "declinaison";
  parent_contenu_id?: string;
  slides: SlideOriginale[];
};

export function lireOriginal(id: string): Original {
  const o = JSON.parse(readFileSync(join(RACINE, "posts", `${id}.json`), "utf8")) as Original;
  if (o.format !== "original") throw new Error(`${id} : pas un original (format ${String(o.format)}) : le mode texte seulement`);
  return o;
}

/** L'image propre d'une slide : ses retouches, AUCUN texte, sa grille 3:4 au centre d'un 9:16 noir (comme TikTok l'affiche). */
export async function rendrePropre(o: Original, s: SlideOriginale): Promise<Buffer> {
  const n = o.slides.indexOf(s) + 1;
  const ecrit = s.zones.filter((z) => (z.type === "legende" || z.type === "petit") && !z.ancien);
  if (ecrit.length) throw new Error(`${o.id} #${n} : zone de texte sans \`ancien\` (${ecrit.map((z) => z.id).join(", ")}) : rien ne s'écrit en mode texte`);
  if (s.app && !s.calyra) throw new Error(`${o.id} #${n} : la slide de l'appli sans son téléphone de Calyra (\`calyra\`)`);
  if (!s.app && s.calyra) throw new Error(`${o.id} #${n} : le téléphone de Calyra hors de la slide de l'appli (\`app: true\`)`);
  const c = await retouches(s.zones, s.image, `${o.id} #${n}`);
  const sortie = createCanvas(L, H_BANQUE);
  const ctx = sortie.getContext("2d");
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, L, H_BANQUE);
  ctx.drawImage(c, 0, Math.round((H_BANQUE - H) / 2));
  if (s.calyra) await telephoneCalyra(ctx, s.calyra, `${o.id} #${n}`);
  return retirerMetadonnees(sortie.toBuffer("image/jpeg", 90));
}

// --- La slide de l'appli : le téléphone de Calyra -------------------------------
//
// Adrien (01/12) : « il faut rajouter la slide sur calyra du coup […] avec
// texte promo calyra », puis « c'est pas forcément la dernière slide […] juste
// ajouter une slide avec division en 4 avec de la bouffe et ajout de
// calyra ». L'image est faite ici : SA grille de repas et, posé sur une case
// en double (aucun plat perdu), le téléphone avec la VRAIE capture de Calyra
// (pods/CALYRA.md : jamais une fausse interface), ses libellés en anglais ;
// aucun texte par-dessus, aucun logo à part (la page des glucides « sans le
// logo »). Le texte de la slide reste sans appli : l'OS y écrit la pub.

export const CAPTURE_CALYRA = "assets/calyra/capture-accueil.png";
/** La capture (648 × 1400, fond transparent) : le téléphone et sa carte flottante, x 77-553, y 336-1268. */
const CAP = { x: 77, y: 336, l: 477, h: 933 };
const carteComplete = (c?: TexteCalyra) =>
  !!c && c.jours?.length === 7 && [c.mois, c.calories, c.proteines, c.lipides, c.glucides, c.micronutriments, c.voir_tout, c.calcium, ...c.jours].every((v) => typeof v === "string" && v.trim() !== "");

/** La capture (en français) avec ses libellés réécrits dans la langue (podz 42, 45, 51 : mêmes coordonnées). */
async function captureCalyra(t: TexteCalyra): Promise<Canvas> {
  const cap = await image(CAPTURE_CALYRA);
  const c = createCanvas(cap.width, cap.height);
  const g = c.getContext("2d");
  g.drawImage(cap, 0, 0);
  const efface = (x: number, y: number, l: number, h: number) => {
    // La couleur du fond : la médiane des rangées juste au-dessus et juste en dessous de la zone.
    const px: number[][] = [];
    for (const yy of [y - 2, y + h + 1]) {
      const d = g.getImageData(x, yy, l, 1).data;
      for (let i = 0; i < l; i++) px.push([d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]);
    }
    const med = (k: number) => px.map((p) => p[k]).sort((a, b) => a - b)[Math.floor(px.length / 2)];
    g.fillStyle = `rgb(${med(0)},${med(1)},${med(2)})`;
    g.fillRect(x, y, l, h);
  };
  const ecrit = (s: string, x: number, base: number, taille: number, nom: string, couleur: string, centre: boolean, max: number) => {
    let tt = taille;
    police(g, nom, tt);
    while (g.measureText(s).width > max && tt > 8) police(g, nom, (tt -= 0.5));
    g.fillStyle = couleur;
    const w = g.measureText(s).width;
    g.fillText(s, centre ? x - w / 2 : x, base);
    g.letterSpacing = "0px";
  };
  // Le mois et les jours.
  efface(262, 500, 116, 24);
  ecrit(t.mois, 320, 518, 17, POLICE.gras, "#2A2A2A", true, 150);
  efface(150, 539, 340, 22);
  const xs = [172, 221, 271, 320, 370, 420, 469];
  t.jours.forEach((j, i) => ecrit(j, xs[i], 555, 16.5, POLICE.gras, "#2A2A2A", true, 46));
  // La carte calories et macros.
  efface(280, 742, 76, 20);
  ecrit(t.calories, 317, 757, 15, POLICE.texte, "#5B5B5B", true, 110);
  efface(173, 872, 72, 22);
  ecrit(t.proteines, 174, 889, 14.5, POLICE.texte, "#5B5B5B", false, 92);
  efface(305, 872, 52, 22);
  ecrit(t.lipides, 306, 889, 14.5, POLICE.texte, "#5B5B5B", false, 80);
  efface(423, 872, 62, 22);
  ecrit(t.glucides, 424, 889, 14.5, POLICE.texte, "#5B5B5B", false, 80);
  // Le reste de l'accueil.
  efface(134, 1005, 160, 22);
  ecrit(t.micronutriments, 136, 1022, 17.5, POLICE.gras, "#1E1E1E", false, 250);
  efface(418, 1006, 58, 18);
  ecrit(t.voir_tout, 446, 1020, 12.5, POLICE.texte, "#6A6A6A", true, 54);
  efface(210, 1079, 68, 20);
  ecrit(t.calcium, 212, 1094, 15.5, POLICE.gras, "#1E1E1E", false, 110);
  // Les libellés de la barre du bas (illisibles sur la capture) : effacés, les icônes restent.
  efface(130, 1181, 375, 13);
  return c;
}

/** Le téléphone de Calyra posé sur sa grille de repas : dans sa boîte, incliné, avec une ombre douce. */
async function telephoneCalyra(ctx: Ctx, tel: TelephoneCalyra, ou: string) {
  if (!carteComplete(tel.carte)) throw new Error(`${ou} : la capture de Calyra sans ses libellés (carte)`);
  const [x, y, l, h] = tel.box;
  if (x < 0 || y < 0 || x + l > L || y + h > H_BANQUE) throw new Error(`${ou} : le téléphone de Calyra sort de l'image`);
  const cap = await captureCalyra(tel.carte);
  const k = Math.min(l / CAP.l, h / CAP.h);
  const w = CAP.l * k, hh = CAP.h * k;
  ctx.save();
  ctx.translate(x + l / 2, y + h / 2);
  ctx.rotate(((tel.rotation ?? 0) * Math.PI) / 180);
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = 50;
  ctx.shadowOffsetY = 24;
  ctx.drawImage(cap, CAP.x, CAP.y, CAP.l, CAP.h, -w / 2, -hh / 2, w, hh);
  ctx.restore();
}
