// Le rendu des remakes de @ilona.pdt (Calyra), podz 60.
//
// Demande d'Adrien du 08/12 : « label 100%podz pour calyra sur ce compte :
// remplacer leur dernière slide qui parle de leur app par une slide qui dit
// genre 'eat your skincare, track your macros with the Calyra app', avec
// l'asset de l'app et un plat healthy ». Sans IA : on part de SES slides
// (9:16, 1206 × 2144, ramenées à 1080 × 1920 par `npm run source`) ; ses
// photos restent au pixel près. Seuls ses TEXTES sont effacés et réécrits
// dans la langue du compte ; sa dernière slide (son appli de skincare) est
// remplacée par la slide Calyra : une photo de plat sain de la banque de
// l'OS (`image: "images/banque/<nom>.jpg"`, recadrée en 9:16), sa phrase à
// elle et la vraie capture de Calyra (carte calories et macros, libellés
// traduits), sans logo.
// Ses zones :
// - `tiktok` : sa phrase blanche au contour noir, centrée (TikTok Sans
//   SemiBold, la police « Classic » de TikTok avec contour) ; effacée par
//   défaut en « masque » élargi (le contour noir part avec les lettres) ;
// - `sous` : sa petite phrase sous la grande (« ayuda a la simetría facial »),
//   même style, plus petite ;
// - `calyra`, `image`, `masque`, `efface`, `flou` : comme au podz 51 (radiant),
//   dont cet atelier est repris ; les types `couverture`, `titre`, `phrase`,
//   `etiquette`, `logo` restent pour mémoire.
// Effacer (`efface` de la zone) : voir plus bas, « Effacer un texte, sans IA ».
// Vérifier : `npm run rendu -- <id> --efface` rend ses slides effacées sans
// rien réécrire : aucune trace de son texte ne doit rester.
// Écrire : `box` est la zone effacée ; `ecrire` [x, y, l, h] la zone d'écriture
// (par défaut `box`) : le haut des lettres de la 1re ligne à y, le texte centré
// dans l, sur h au plus. Coordonnées en 1080 × 1920. Un texte qui ne tient pas
// dans sa zone (même réduit) arrête le rendu.

import { type Canvas, createCanvas, loadImage, type Image } from "@napi-rs/canvas";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { POLICE } from "./polices.ts";

export const RACINE = join(import.meta.dirname, "..");
export const L = 1080;
export const H = 1920;
export const CAPTURE_CALYRA = "assets/calyra/capture-accueil.png";
export const LOGO_CALYRA = "assets/calyra/logo.png";
/** L'image de la page Calyra ajoutée à la fin : un fond blanc comme les siens. */
export const PAGE = "page";

type Style = { police: string; taille: number; espace: number; pas: number; min: number; lignes: number; couleur: string };
/** Ses réglages, mesurés sur ses slides (01/12) ; la taille se règle par zone (`taille`), ses slides n'ont pas toutes la même. */
const STYLE: Record<"couverture" | "titre" | "phrase" | "etiquette" | "tiktok" | "sous", Style> = {
  tiktok: { police: POLICE.appli, taille: 40, espace: 0, pas: 1.2, min: 0.7, lignes: 4, couleur: "#FFFFFF" },
  sous: { police: POLICE.appli, taille: 26, espace: 0, pas: 1.2, min: 0.7, lignes: 3, couleur: "#FFFFFF" },
  couverture: { police: POLICE.couverture, taille: 62, espace: 0, pas: 1.24, min: 0.7, lignes: 4, couleur: "#FFFFFF" },
  titre: { police: POLICE.gras, taille: 112, espace: -0.01, pas: 1.04, min: 0.6, lignes: 2, couleur: "#050505" },
  phrase: { police: POLICE.texte, taille: 44, espace: 0, pas: 1.12, min: 0.72, lignes: 5, couleur: "#141414" },
  etiquette: { police: POLICE.gras, taille: 34, espace: 0, pas: 1.06, min: 0.72, lignes: 2, couleur: "#0A0A0A" },
};

export type Effacement = "rien" | "teinte" | "sombre" | "plein" | "fond" | "masque" | "rangs" | "dessus" | [number, number];
type Boite = [number, number, number, number];
export type Zone = {
  id: string;
  type: "tiktok" | "sous" | "couverture" | "titre" | "phrase" | "etiquette" | "calyra" | "logo" | "image" | "masque" | "efface" | "flou";
  /** La zone effacée : x, y, largeur, hauteur, dans sa slide (1080 × 1920). */
  box: Boite;
  /** La zone d'écriture (voir plus haut) ; sinon `box`. */
  ecrire?: Boite;
  /** Graisse : 700 = Figtree Bold (ses plats sous « Breakfast: », ses étiquettes plus fines), TikTok Sans SemiBold sur une couverture ; 500 = Figtree Medium (avec `trait`, son demi-gras) ; sinon celle du type. */
  graisse?: 700 | 500;
  /** Espacement des lettres propre à la zone (en em), quand sa police est plus serrée que le style. */
  espace?: number;
  /** Contour de la couleur du texte (en em) pour l'épaissir : sa graisse tombe entre deux fichiers de police. */
  trait?: number;
  /** `tiktok` : son style « bulle » (texte noir sur une bulle blanche arrondie par ligne, le fond « Texte » de TikTok ; 14/12). */
  bulle?: boolean;
  /** "arrondie" : sa police arrondie (posts de décembre), à la place de Figtree. */
  police?: "arrondie" | "montserrat";
  /** Taille de départ ; sinon celle du type. */
  taille?: number;
  /** Pas entre deux lignes (× la taille) ; sinon celui du type. */
  pas?: number;
  /** Comment effacer son texte (voir plus haut). */
  efface?: Effacement;
  /** Alignement (centré par défaut ; à gauche sur sa couverture). */
  align?: "centre" | "gauche";
  /** Retouche (« masque », « sombre ») : les rangées [y0, y1] refaites de gauche à droite (un bord horizontal que ses lettres coupent). */
  horizontal?: [number, number];
  /** `calyra` : inclinaison en degrés. */
  rotation?: number;
  /** `image` : la photo qui remplace la sienne (images/banque/…, id dans `images` du post). */
  src?: string;
  /** `image` : le cadrage horizontal de la photo (0 = son bord gauche, 1 = son bord droit ; 0,5 par défaut). */
  cadrage?: number;
};
/** Les libellés de la capture de Calyra, dans la langue du compte. */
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
export type Slide = { image: string; zones: Zone[]; [langue: string]: unknown };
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
const AVEC_TEXTE = new Set(["tiktok", "sous", "couverture", "titre", "phrase", "etiquette"]);
/** Le contour noir de ses textes (en em de la taille). */
const CONTOUR = 0.085;
/** Une photo de la banque de l'OS en fond (la slide Calyra) : n'importe quelle taille, recadrée en 9:16. */
export const estBanque = (image: string) => image.startsWith("images/banque/");
type Textes = Record<string, string> & { carte?: TexteCalyra };
export const textes = (s: Slide, langue: string) => s[langue] as Textes | undefined;
const carteComplete = (c?: TexteCalyra) => !!c && c.jours?.length === 7 && [c.mois, c.calories, c.proteines, c.lipides, c.glucides, c.micronutriments, c.voir_tout, c.calcium, ...c.jours].every((v) => typeof v === "string" && v.trim() !== "");
/** Une langue est complète quand le titre, la légende et chaque zone ont le leur (et la capture de Calyra ses libellés). */
export function languesCompletes(post: Post): string[] {
  return Object.keys(post.titre).filter(
    (l) =>
      post.legendes[l] &&
      post.slides.every((s) => {
        const t = textes(s, l);
        const besoin = s.zones.filter((z) => AVEC_TEXTE.has(z.type) || z.type === "calyra");
        if (!besoin.length) return true;
        if (!t) return false;
        return besoin.every((z) => (z.type === "calyra" ? carteComplete(t.carte) : typeof t[z.id] === "string" && t[z.id].trim() !== ""));
      }),
  );
}
/** La page de l'appli, que l'OS marque `position_app: "calyra"`. */
export const estSlideApp = (s: Slide) => s.zones.some((z) => z.type === "calyra");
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
function police(ctx: Ctx, nom: string, taille: number, espace = 0) {
  ctx.font = `${taille}px "${nom}"`;
  ctx.letterSpacing = `${espace * taille}px`;
}

/** Son fond blanc (la page Calyra ajoutée) : blanc, avec l'ombre grise douce du bord gauche de ses slides. */
function pageBlanche(ctx: Ctx) {
  ctx.fillStyle = "#FEFEFE";
  ctx.fillRect(0, 0, L, H);
  const g = ctx.createLinearGradient(0, 0, 70, 0);
  g.addColorStop(0, "rgba(0,0,0,0.11)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.save();
  // Comme chez elle : marquée en haut, effacée vers le bas.
  const m = ctx.createLinearGradient(0, 0, 0, 1000);
  m.addColorStop(0, "rgba(0,0,0,0.6)");
  m.addColorStop(0.35, "rgba(0,0,0,1)");
  m.addColorStop(1, "rgba(0,0,0,0)");
  const c = createCanvas(70, 1000);
  const p = c.getContext("2d");
  p.fillStyle = m;
  p.fillRect(0, 0, 70, 1000);
  p.globalCompositeOperation = "source-in";
  p.fillStyle = g;
  p.fillRect(0, 0, 70, 1000);
  ctx.drawImage(c, 0, 0);
  ctx.restore();
}

// --- Effacer un texte, sans IA ------------------------------------------------

/** Carreau de Coons : la zone refaite à partir de ses quatre bords (moyennes de 2 px juste dehors). */
function fond(ctx: Ctx, [x, y, l, h]: Boite) {
  const X = x - 2, Y = y - 2, W = l + 4, Hh = h + 4;
  const img = ctx.getImageData(X, Y, W, Hh);
  const d = img.data;
  const px = (i: number, j: number, c: number) => d[(j * W + i) * 4 + c];
  const haut: number[][] = [], bas: number[][] = [], gauche: number[][] = [], droite: number[][] = [];
  for (let i = 0; i < l; i++) {
    haut.push([0, 1, 2].map((c) => (px(i + 2, 0, c) + px(i + 2, 1, c)) / 2));
    bas.push([0, 1, 2].map((c) => (px(i + 2, Hh - 1, c) + px(i + 2, Hh - 2, c)) / 2));
  }
  for (let j = 0; j < h; j++) {
    gauche.push([0, 1, 2].map((c) => (px(0, j + 2, c) + px(1, j + 2, c)) / 2));
    droite.push([0, 1, 2].map((c) => (px(W - 1, j + 2, c) + px(W - 2, j + 2, c)) / 2));
  }
  // Les bords lissés (moyenne glissante sur 13 px) : ni grain du JPEG ni stries dans la zone refaite.
  const lisse = (b: number[][]) => {
    const a = b.map((v) => [...v]);
    for (let i = 0; i < b.length; i++) {
      const s = [0, 0, 0];
      let n = 0;
      for (let k = Math.max(0, i - 6); k <= Math.min(b.length - 1, i + 6); k++, n++) for (let c = 0; c < 3; c++) s[c] += b[k][c];
      a[i] = s.map((v) => v / n);
    }
    b.splice(0, b.length, ...a);
  };
  for (const b of [haut, bas, gauche, droite]) lisse(b);
  const coin = (a: number[], b: number[]) => a.map((v, c) => (v + b[c]) / 2);
  const hg = coin(haut[0], gauche[0]), hd = coin(haut[l - 1], droite[0]);
  const bg = coin(bas[0], gauche[h - 1]), bd = coin(bas[l - 1], droite[h - 1]);
  for (let j = 0; j < h; j++) {
    const v = h > 1 ? j / (h - 1) : 0;
    for (let i = 0; i < l; i++) {
      const u = l > 1 ? i / (l - 1) : 0;
      const k = ((j + 2) * W + i + 2) * 4;
      for (let c = 0; c < 3; c++) {
        const val =
          (1 - u) * gauche[j][c] + u * droite[j][c] + (1 - v) * haut[i][c] + v * bas[i][c] -
          ((1 - u) * (1 - v) * hg[c] + u * (1 - v) * hd[c] + (1 - u) * v * bg[c] + u * v * bd[c]);
        d[k + c] = val;
      }
    }
  }
  ctx.putImageData(img, X, Y);
}
/**
 * Retouche par diffusion : les pixels du texte, élargis, refaits de leurs voisins.
 * « clair » : un texte blanc sur une photo (plus clair que le fond de la zone, presque blanc) ;
 * « sombre » : son texte noir sur son fond blanc (plus sombre que le fond, gris neutre), qui
 * garde intacte l'ombre douce des vignettes autour.
 */
function retoucher(ctx: Ctx, [x, y, l, h]: Boite, sens: "clair" | "sombre" | "plein" | "teinte" = "clair", horizontal?: [number, number], elargir?: number) {
  const m = 8;
  const X = Math.max(0, x - m), Y = Math.max(0, y - m);
  const W = Math.min(L, x + l + m) - X, Hh = Math.min(H, y + h + m) - Y;
  const img = ctx.getImageData(X, Y, W, Hh);
  const d = img.data;
  const lum = (i: number) => 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
  // Le fond : la luminance médiane de la zone ; le texte : nettement plus clair, et presque blanc.
  const ls: number[] = [];
  for (let j = y - Y; j < y - Y + h; j++) for (let i = x - X; i < x - X + l; i++) ls.push(lum((j * W + i) * 4));
  ls.sort((a, b) => a - b);
  const med = ls[Math.floor(ls.length / 2)];
  const seuil = sens === "clair" ? Math.min(238, Math.max(med + 22, 175)) : med - 45;
  const masque = new Uint8Array(W * Hh);
  for (let j = y - Y; j < y - Y + h; j++)
    for (let i = x - X; i < x - X + l; i++) {
      const k = (j * W + i) * 4;
      const mn = Math.min(d[k], d[k + 1], d[k + 2]), mx = Math.max(d[k], d[k + 1], d[k + 2]);
      if (sens === "plein" || (sens === "teinte" ? mx - mn > 28 : sens === "clair" ? lum(k) > seuil && mn > 160 : lum(k) < seuil && mx - mn < 40)) masque[j * W + i] = 1;
    }
  // Élargi de 3 px (2 pour son texte noir) : le liseré autour des lettres.
  for (let pass = 0; pass < (elargir ?? (sens === "clair" ? 3 : 2)); pass++) {
    const avant = masque.slice();
    for (let j = 1; j < Hh - 1; j++)
      for (let i = 1; i < W - 1; i++)
        if (!avant[j * W + i] && (avant[j * W + i - 1] || avant[j * W + i + 1] || avant[(j - 1) * W + i] || avant[(j + 1) * W + i])) masque[j * W + i] = 1;
  }
  const lettres = masque.slice();
  if (sens === "sombre") {
    // Son texte est flou (une image agrandie) : son halo gris s'étend loin. On le suit, pas à pas,
    // tant qu'il reste plus sombre que le fond (8 px au plus) : rien de gris ne reste pour la diffusion.
    for (let pass = 0; pass < 8; pass++) {
      const avant = masque.slice();
      for (let j = 1; j < Hh - 1; j++)
        for (let i = 1; i < W - 1; i++)
          if (!avant[j * W + i] && (avant[j * W + i - 1] || avant[j * W + i + 1] || avant[(j - 1) * W + i] || avant[(j + 1) * W + i]) && lum((j * W + i) * 4) < med - 5) masque[j * W + i] = 1;
    }
  }
  const proche = masque.slice();
  for (let pass = 0; pass < 4; pass++) {
    const avant = proche.slice();
    for (let j = 1; j < Hh - 1; j++)
      for (let i = 1; i < W - 1; i++)
        if (!avant[j * W + i] && (avant[j * W + i - 1] || avant[j * W + i + 1] || avant[(j - 1) * W + i] || avant[(j + 1) * W + i])) proche[j * W + i] = 1;
  }
  // Tout l'anneau : l'anticrénelage et le halo de ses lettres (ses images sont agrandies et
  // accentuées : un liseré clair autour du noir, sombre autour du blanc).
  for (let q = 0; q < W * Hh; q++) if (proche[q]) masque[q] = 1;
  // Jamais hors de la zone : ce qui la borde (une vignette, le bord d'un objet) reste intact.
  for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) if (i < x - X || i >= x - X + l || j < y - Y || j >= y - Y + h) masque[j * W + i] = 0;
  // Les rangées `horizontal` : seulement ses lettres et leur liseré (sans l'anneau), refaites plus
  // bas de gauche à droite : de courts passages, la ligne qu'elles coupent reste entière.
  if (horizontal)
    for (let j = Math.max(0, horizontal[0] - Y); j <= Math.min(Hh - 1, horizontal[1] - Y); j++)
      for (let i = 0; i < W; i++) masque[j * W + i] = lettres[j * W + i] && i >= x - X && i < x - X + l ? 1 : 0;
  const rempli = masque.slice();
  // Pelure d'oignon : chaque pixel du masque prend la moyenne de ses voisins connus.
  let reste = masque.reduce((a, v) => a + v, 0);
  for (let tour = 0; reste > 0 && tour < 400; tour++) {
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
  {
    // La diffusion menée à son terme (chaque pixel refait = la moyenne de ses 4 voisins, jusqu'à
    // l'équilibre) : un fond lisse qui suit l'ombre douce de ses assiettes, les reliefs de la peau,
    // sans les taches qui dessineraient la silhouette de ses lettres.
    const idx: number[] = [];
    for (let j = 1; j < Hh - 1; j++) for (let i = 1; i < W - 1; i++) if (rempli[j * W + i]) idx.push(j * W + i);
    const v = new Float32Array(W * Hh * 3);
    for (let q = 0; q < W * Hh; q++) for (let c = 0; c < 3; c++) v[q * 3 + c] = d[q * 4 + c];
    for (let pass = 0; pass < 300; pass++)
      for (const q of idx)
        for (let c = 0; c < 3; c++) v[q * 3 + c] = (v[(q - 1) * 3 + c] + v[(q + 1) * 3 + c] + v[(q - W) * 3 + c] + v[(q + W) * 3 + c]) / 4;
    // Les rangées `horizontal` (un bord presque horizontal que ses lettres coupent : l'ourlet de
    // son haut) : refaites rangée par rangée, de gauche à droite, pour que la ligne reste entière.
    if (horizontal)
      for (let j = Math.max(1, horizontal[0] - Y); j <= Math.min(Hh - 2, horizontal[1] - Y); j++)
        for (let i = 1; i < W - 1; i++) {
          if (!rempli[j * W + i] || rempli[j * W + i - 1]) continue;
          let f = i;
          while (f < W - 1 && rempli[j * W + f]) f++;
          const a = (j * W + i - 1) * 3, b = (j * W + f) * 3;
          for (let k = i; k < f; k++) {
            const u = (k - i + 1) / (f - i + 1);
            for (let c = 0; c < 3; c++) v[(j * W + k) * 3 + c] = v[a + c] * (1 - u) + v[b + c] * u;
          }
        }
    // Son grain : l'écart type du fond intact de la zone (écart à la moyenne 3 × 3), redonné aux
    // pixels refaits (un bruit gris, tiré d'une suite fixe : le même rendu à chaque fois).
    let s2 = 0, nb = 0;
    for (let j = 1; j < Hh - 1; j++)
      for (let i = 1; i < W - 1; i++) {
        if (rempli[j * W + i]) continue;
        let m = 0;
        for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) m += lum(((j + dj) * W + i + di) * 4);
        const e = lum((j * W + i) * 4) - m / 9;
        if (Math.abs(e) < 12) { s2 += e * e; nb++; }
      }
    const sigma = nb ? Math.sqrt(s2 / nb) : 0;
    let graine = 12345;
    const alea = () => ((graine = (graine * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    for (const q of idx) {
      const b = sigma * Math.sqrt(-2 * Math.log(alea() + 1e-9)) * Math.cos(2 * Math.PI * alea());
      for (let c = 0; c < 3; c++) d[q * 4 + c] = v[q * 3 + c] + b;
    }
  }
  ctx.putImageData(img, X, Y);
}
/** Chaque rangée de la zone reprend la couleur de ses bords gauche et droit (dégradé de l'un à l'autre). */
function rangs(ctx: Ctx, [x, y, l, h]: Boite) {
  const img = ctx.getImageData(x, y, l, h);
  const d = img.data;
  for (let j = 0; j < h; j++) {
    const g = [0, 0, 0], dr = [0, 0, 0];
    for (let k = 0; k < 6; k++)
      for (let c = 0; c < 3; c++) {
        g[c] += d[(j * l + k) * 4 + c] / 6;
        dr[c] += d[(j * l + l - 1 - k) * 4 + c] / 6;
      }
    for (let i = 0; i < l; i++) {
      const u = i / Math.max(1, l - 1);
      for (let c = 0; c < 3; c++) d[(j * l + i) * 4 + c] = g[c] * (1 - u) + dr[c] * u;
    }
  }
  ctx.putImageData(img, x, y);
}
/** Chaque colonne de la zone reprend la couleur moyenne des 6 rangées juste au-dessus. */
function dessus(ctx: Ctx, [x, y, l, h]: Boite) {
  const au = ctx.getImageData(x, y - 6, l, 6).data;
  const img = ctx.getImageData(x, y, l, h);
  const d = img.data;
  for (let i = 0; i < l; i++) {
    const m = [0, 1, 2].map((c) => { let v = 0; for (let j = 0; j < 6; j++) v += au[(j * l + i) * 4 + c]; return v / 6; });
    for (let j = 0; j < h; j++) for (let c = 0; c < 3; c++) d[(j * l + i) * 4 + c] = m[c];
  }
  ctx.putImageData(img, x, y);
}
/** Recopie la photo décalée de (dx, dy) sur la zone, bords fondus sur 14 px. */
function rapiecer(ctx: Ctx, src: Canvas | Image, [x, y, l, h]: Boite, [dx, dy]: [number, number]) {
  const f = 14;
  const piece = createCanvas(l + 2 * f, h + 2 * f);
  const p = piece.getContext("2d");
  p.drawImage(src, x - f + dx, y - f + dy, l + 2 * f, h + 2 * f, 0, 0, l + 2 * f, h + 2 * f);
  p.globalCompositeOperation = "destination-in";
  const gx = p.createLinearGradient(0, 0, l + 2 * f, 0);
  gx.addColorStop(0, "rgba(0,0,0,0)");
  gx.addColorStop(f / (l + 2 * f), "rgba(0,0,0,1)");
  gx.addColorStop(1 - f / (l + 2 * f), "rgba(0,0,0,1)");
  gx.addColorStop(1, "rgba(0,0,0,0)");
  p.fillStyle = gx;
  p.fillRect(0, 0, l + 2 * f, h + 2 * f);
  const gy = p.createLinearGradient(0, 0, 0, h + 2 * f);
  gy.addColorStop(0, "rgba(0,0,0,0)");
  gy.addColorStop(f / (h + 2 * f), "rgba(0,0,0,1)");
  gy.addColorStop(1 - f / (h + 2 * f), "rgba(0,0,0,1)");
  gy.addColorStop(1, "rgba(0,0,0,0)");
  p.fillStyle = gy;
  p.fillRect(0, 0, l + 2 * f, h + 2 * f);
  ctx.drawImage(piece, x - f, y - f);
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
/** La hauteur des ascendantes (le haut de « H », « d », « l », « k ») à la taille courante. */
const ascendante = (ctx: Ctx) => ctx.measureText("Hdlk").actualBoundingBoxAscent;
function ajuste(ctx: Ctx, st: Style, texte: string, depart: number, pas: number, l: number, h: number, ou: string): { taille: number; lignes: string[] } {
  for (let t = depart; t >= depart * st.min; t -= Math.max(0.5, depart * 0.015)) {
    police(ctx, st.police, t, st.espace);
    const ls = coupe(ctx, texte, l);
    const hauteur = (ls.length - 1) * t * pas + ascendante(ctx) + t * 0.24;
    if (!ls.some((x) => ctx.measureText(x).width > l) && ls.length <= st.lignes && hauteur <= h) {
      // Des lignes équilibrées, comme les siennes (jamais un mot seul sur la dernière) : la plus
      // petite largeur qui garde le même nombre de lignes.
      let a = 0, b = l;
      while (b - a > 2) {
        const m = (a + b) / 2;
        const essai = coupe(ctx, texte, m);
        if (essai.length <= ls.length && !essai.some((x) => ctx.measureText(x).width > m)) b = m;
        else a = m;
      }
      return { taille: t, lignes: coupe(ctx, texte, b) };
    }
  }
  throw new Error(`${ou} : « ${texte.slice(0, 80)} » ne tient pas dans sa zone (${l} × ${h}), même réduit à ${Math.round(st.min * 100)} %`);
}

// --- Calyra -------------------------------------------------------------------

/** La capture (648 × 1400, fond transparent) : le téléphone et sa carte flottante, x 77-553, y 336-1268. */
const CAP = { x: 77, y: 336, l: 477, h: 933 };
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
    const med = (c: number) => px.map((p) => p[c]).sort((a, b) => a - b)[Math.floor(px.length / 2)];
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
  ecrit(t.mois, 320, 518, 17, POLICE.appli, "#2A2A2A", true, 150);
  efface(150, 539, 340, 22);
  const xs = [172, 221, 271, 320, 370, 420, 469];
  t.jours.forEach((j, i) => ecrit(j, xs[i], 555, 16.5, POLICE.appli, "#2A2A2A", true, 46));
  // La carte calories et macros.
  efface(280, 742, 76, 20);
  ecrit(t.calories, 317, 757, 15, POLICE.appliTexte, "#5B5B5B", true, 110);
  efface(173, 872, 72, 22);
  ecrit(t.proteines, 174, 889, 14.5, POLICE.appliTexte, "#5B5B5B", false, 92);
  efface(305, 872, 52, 22);
  ecrit(t.lipides, 306, 889, 14.5, POLICE.appliTexte, "#5B5B5B", false, 80);
  efface(423, 872, 62, 22);
  ecrit(t.glucides, 424, 889, 14.5, POLICE.appliTexte, "#5B5B5B", false, 80);
  // Le reste de l'accueil.
  efface(134, 1005, 160, 22);
  ecrit(t.micronutriments, 136, 1022, 17.5, POLICE.appli, "#1E1E1E", false, 250);
  efface(418, 1006, 58, 18);
  ecrit(t.voir_tout, 446, 1020, 12.5, POLICE.appliTexte, "#6A6A6A", true, 54);
  efface(210, 1079, 68, 20);
  ecrit(t.calcium, 212, 1094, 15.5, POLICE.appli, "#1E1E1E", false, 110);
  // Les libellés de la barre du bas (illisibles sur la capture) : effacés, les icônes restent.
  efface(130, 1181, 375, 13);
  return c;
}
/** Le téléphone de Calyra, à la place de son plat : incliné, avec l'ombre douce de ses assiettes. */
async function caseCalyra(ctx: Ctx, [x, y, l, h]: Boite, t: TexteCalyra, rotation: number) {
  const cap = await captureCalyra(t);
  const k = Math.min(l / CAP.l, h / CAP.h);
  const w = CAP.l * k, hh = CAP.h * k;
  ctx.save();
  ctx.translate(x + l / 2, y + h / 2);
  ctx.rotate((rotation * Math.PI) / 180);
  ctx.shadowColor = "rgba(30,30,30,0.20)";
  ctx.shadowBlur = 46;
  ctx.shadowOffsetY = 24;
  ctx.drawImage(cap, CAP.x, CAP.y, CAP.l, CAP.h, -w / 2, -hh / 2, w, hh);
  ctx.restore();
}
/** Le logo de Calyra en vignette, comme ses ingrédients : carré aux coins arrondis, ombre légère. */
async function logoCalyra(ctx: Ctx, [x, y, l, h]: Boite) {
  const lg = await image(LOGO_CALYRA);
  const s = Math.min(l, h);
  const ox = x + (l - s) / 2, oy = y + (h - s) / 2;
  const r = s * 0.225;
  const chemin = () => {
    ctx.beginPath();
    ctx.roundRect(ox + s * 0.012, oy + s * 0.012, s * 0.976, s * 0.976, r);
  };
  ctx.save();
  ctx.shadowColor = "rgba(30,30,30,0.18)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 8;
  chemin();
  ctx.fillStyle = "#1F4A3C";
  ctx.fill();
  ctx.restore();
  ctx.save();
  chemin();
  ctx.clip();
  ctx.drawImage(lg, ox, oy, s, s);
  ctx.restore();
}

/** Une zone pixellisée : une marque lisible. */
function flouter(ctx: Ctx, [x, y, l, h]: Boite) {
  // Des carreaux à la taille de la marque : ses grandes lettres (« creamy », 70 px) restent lisibles en carreaux de 14.
  const pas = Math.max(14, Math.round(Math.min(l, h) / 12));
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
async function remplacer(ctx: Ctx, [x, y, l, h]: Boite, src: string, cadrage = 0.5) {
  const im = await image(src);
  const k = Math.max(l / im.width, h / im.height);
  const sw = l / k, sh = h / k;
  ctx.drawImage(im, (im.width - sw) * cadrage, (im.height - sh) / 2, sw, sh, x, y, l, h);
}

// ---------------------------------------------------------------------------

/** `effaceSeul` : ses textes effacés, rien de réécrit (pour vérifier qu'aucune trace ne reste : `npm run rendu -- <id> --efface`). */
export async function rendreSlide(post: Post, s: Slide, langue: string, effaceSeul = false): Promise<Buffer> {
  const n = post.slides.indexOf(s) + 1;
  const ou = `${post.id} ${langue} #${n}`;
  const c = createCanvas(L, H);
  const ctx = c.getContext("2d");
  let src: Canvas | Image;
  if (s.image === PAGE) {
    pageBlanche(ctx);
    src = c;
  } else if (estBanque(s.image)) {
    // La slide Calyra : la photo de plat de la banque, recadrée en 9:16 (cadrage horizontal `cadrage` du post, 0,5 par défaut).
    const im = await image(s.image);
    const k = Math.max(L / im.width, H / im.height);
    const sw = L / k, sh = H / k;
    const cx = typeof s.cadrage === "number" ? s.cadrage : 0.5;
    ctx.drawImage(im, (im.width - sw) * cx, (im.height - sh) / 2, sw, sh, 0, 0, L, H);
    src = c;
  } else {
    src = await image(s.image);
    if (src.width !== L || src.height !== H) throw new Error(`${ou} : ${s.image} fait ${src.width} × ${src.height}, attendu ${L} × ${H} (npm run source les y ramène)`);
    ctx.drawImage(src, 0, 0);
  }
  const t = textes(s, langue) ?? {};
  for (const z of s.zones) {
    const [x, y, l, h] = z.box;
    if (x < 0 || y < 0 || x + l > L || y + h > H) throw new Error(`${ou} : la zone ${z.id} sort de la slide`);
    if (z.type === "flou") {
      flouter(ctx, z.box);
      continue;
    }
    if (z.type === "image") {
      if (!z.src) throw new Error(`${ou} : la zone image ${z.id} sans \`src\``);
      await remplacer(ctx, z.box, z.src, z.cadrage);
      continue;
    }
    if (z.type === "calyra") {
      if (!carteComplete(t.carte)) throw new Error(`${ou} : la capture de Calyra sans ses libellés (carte)`);
      await caseCalyra(ctx, z.box, t.carte!, z.rotation ?? 0);
      continue;
    }
    if (z.type === "logo") {
      await logoCalyra(ctx, z.box);
      continue;
    }
    // Effacer son texte (rien à effacer sur la page ajoutée).
    if (s.image !== PAGE && !estBanque(s.image)) {
      const sienne = z.type === "tiktok" || z.type === "sous" || z.type === "masque";
      const methode: Effacement = z.efface ?? (z.type === "couverture" || sienne ? "masque" : "sombre");
      if (methode === "rien") {
        // Rien à effacer : sa photo a été remplacée (zone `image` plus haut), son texte est parti avec.
      } else if (methode === "masque") retoucher(ctx, z.box, "clair", z.horizontal, sienne ? 6 : undefined);
      else if (methode === "sombre") retoucher(ctx, z.box, "sombre", z.horizontal);
      // Une marque en couleur sur un objet blanc (le « creamy » orange de son tube) : les pixels colorés partent, le blanc autour les recouvre.
      else if (methode === "teinte") retoucher(ctx, z.box, "teinte", undefined, 3);
      else if (methode === "plein") retoucher(ctx, z.box, "plein");
      else if (methode === "fond") fond(ctx, z.box);
      else if (methode === "rangs") rangs(ctx, z.box);
      else if (methode === "dessus") dessus(ctx, z.box);
      else rapiecer(ctx, src, z.box, methode);
    }
    if (z.type === "masque" || z.type === "efface" || (effaceSeul && s.image !== PAGE && !estBanque(s.image))) continue;
    const texte = t[z.id];
    if (typeof texte !== "string" || !texte.trim()) throw new Error(`${ou} : texte manquant pour la zone ${z.id}`);
    const st0 = z.police === "montserrat" ? { ...STYLE[z.type], police: POLICE.montserrat, espace: 0 } : z.police === "arrondie" ? { ...STYLE[z.type], police: POLICE.arrondie, espace: 0 } : z.graisse === 700 ? { ...STYLE[z.type], police: z.type === "couverture" ? POLICE.appli : POLICE.bold } : z.graisse === 500 ? { ...STYLE[z.type], police: POLICE.texte } : STYLE[z.type];
    const st = z.espace !== undefined ? { ...st0, espace: z.espace } : st0;
    const [ex, ey, el, eh] = z.ecrire ?? z.box;
    if (ex < 0 || ey < 0 || ex + el > L || ey + eh > H) throw new Error(`${ou} : la zone d'écriture ${z.id} sort de la slide`);
    const pas = z.pas ?? st.pas;
    const r = ajuste(ctx, st, texte, z.taille ?? st.taille, pas, el, eh, `${ou} ${z.id}`);
    police(ctx, st.police, r.taille, st.espace);
    const base0 = ey + ascendante(ctx);
    const align = z.align ?? "centre";
    ctx.fillStyle = st.couleur;
    for (const [i, ln] of r.lignes.entries()) {
      const m = ctx.measureText(ln);
      // Centré sur l'encre, comme ses textes ; à gauche, le bord de l'encre sur x.
      const lx = align === "centre" ? ex + (el - (m.actualBoundingBoxLeft + m.actualBoundingBoxRight)) / 2 + m.actualBoundingBoxLeft : ex + m.actualBoundingBoxLeft;
      // Ses textes : le contour noir d'abord, puis le blanc par-dessus.
      if (z.bulle) {
        // Sa bulle : un rectangle blanc arrondi par ligne, le texte noir dessus, sans contour.
        const lg = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
        const px = r.taille * 0.3, haut = Math.max(r.taille * 1.18, r.taille * pas + 1), y0 = base0 + i * r.taille * pas - r.taille * 0.92 - (haut - r.taille * 1.18) / 2;
        ctx.save();
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.roundRect(lx - m.actualBoundingBoxLeft - px, y0, lg + 2 * px, haut, r.taille * 0.22);
        ctx.fill();
        ctx.fillStyle = "#000000";
        ctx.fillText(ln, lx, base0 + i * r.taille * pas);
        ctx.restore();
        continue;
      }
      if (z.police === "montserrat") {
        // Sa police Montserrat : blanc, sans contour, une ombre douce dessous.
        ctx.save();
        ctx.shadowColor = "rgba(0,0,0,0.55)";
        ctx.shadowBlur = r.taille * 0.18;
        ctx.shadowOffsetY = r.taille * 0.04;
        ctx.fillText(ln, lx, base0 + i * r.taille * pas);
        ctx.restore();
        continue;
      }
      if (z.type === "tiktok" || z.type === "sous") {
        ctx.strokeStyle = "#000000";
        ctx.lineWidth = r.taille * CONTOUR;
        ctx.lineJoin = "round";
        ctx.strokeText(ln, lx, base0 + i * r.taille * pas);
      }
      ctx.fillText(ln, lx, base0 + i * r.taille * pas);
      // Sa police arrondie est épaissie (gras simulé) : un contour de la même couleur ; `trait` fait de même ailleurs.
      if (z.police === "arrondie" || z.trait) {
        ctx.strokeStyle = st.couleur;
        ctx.lineWidth = r.taille * (z.trait ?? 0.045);
        ctx.lineJoin = "round";
        ctx.strokeText(ln, lx, base0 + i * r.taille * pas);
      }
    }
    ctx.letterSpacing = "0px";
  }
  // Qualité 82 : 7 langues × 6 slides plein format doivent tenir dans un dépôt (la fonction `pods`
  // refuse un corps trop lourd : HTTP 546).
  return retirerMetadonnees(c.toBuffer("image/jpeg", 82));
}
