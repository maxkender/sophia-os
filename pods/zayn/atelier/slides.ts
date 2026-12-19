// Le rendu des remakes de @zayn.calisthenics (Calyra), podz 53.
//
// Sans IA, comme les podz 40 à 52 : on part de SES slides (`npm run source`,
// ramenées à 1080 px de large en gardant leur format) ; ses dessins (son
// personnage noir aux yeux blancs, ses muscles en rouge, ses flèches) restent
// au pixel près. Seuls ses TEXTES sont effacés et réécrits dans la langue du
// compte, dans des polices proches des siennes :
// - `gras` : ses titres et ses noms d'exercices sur le fond blanc (« Cheeks »,
//   « Sit Ups »), Inter Bold noir (`couleur: "bleu"` : le bleu de sa slide
//   d'appli) ; `serie` : ses séries (« 3 × 30s »), Inter SemiBold noir ;
// - `pilule` : ses pastilles noires (« Air Hold », « 4-Pack ») : l'intérieur de
//   la pastille repeint en noir sous le texte (ses bords au pinceau restent),
//   le texte en Inter Bold blanc ;
// - `grand` : le grand titre de sa slide d'appli, Oswald en capitales, noir ou
//   `couleur: "bleu"` ;
// - `calyra` : la vraie capture de Calyra (l'accueil, sa carte calories et
//   macros), libellés réécrits dans la langue ; `logo` : le logo de Calyra ;
// - `image` : une photo de la banque de l'OS ; `masque` : un texte effacé sans
//   rien réécrire ; `efface` : une zone rendue à son fond (par défaut
//   « rangs ») ; `flou` : une marque lisible pixellisée.
// Sa slide d'appli (Maxed AI, Abmaxx…) devient la page Calyra, dans son style :
// son titre, son icône d'appli, son « LINK IN BIO » et son téléphone effacés,
// ses trois icônes gardées et relégendées, la capture de Calyra à la place du
// téléphone.
// Effacer un texte (`efface` de la zone) :
// - "masque" (défaut des textes) : seuls les pixels du texte (plus sombres que
//   le fond, `couleur` « sombre » par défaut), leur halo compris, refaits de
//   leurs voisins ;
// - "rangs" (défaut d'`efface`) : chaque rangée reprend la couleur des bords ;
// - [dx, dy] : la slide décalée de (dx, dy), bords fondus ;
// - "miroir" : chaque colonne reprend en miroir le fond au-dessus et en dessous ;
// - "aucun" : rien.
// Coordonnées dans la slide ramenée à 1080 px de large, la sortie aussi.

import { type Canvas, createCanvas, loadImage, type Image } from "@napi-rs/canvas";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { POLICE, SECOURS } from "./polices.ts";

export const RACINE = join(import.meta.dirname, "..");
export const L = 1080;
/** La hauteur de la slide en cours de rendu (leurs slides n'ont pas toutes le même format). */
export let H = 1920;
export const CAPTURE_CALYRA = "assets/calyra/capture-accueil.png";
export const LOGO_CALYRA = "assets/calyra/logo.png";

type Style = { police: string; taille: number; espace: number; pas: number; min: number; lignes: number; casse?: "majuscules" };
/** Leurs réglages, mesurés sur leurs slides (01/12). */
const STYLE: Record<"gras" | "titre" | "fin" | "serie" | "pilule" | "grand" | "capitales" | "penche" | "barlow" | "anton" | "corps" | "serif" | "montserrat", Style> = {
  gras: { police: POLICE.inter, taille: 100, espace: -0.02, pas: 1.08, min: 0.45, lignes: 3 },
  titre: { police: POLICE.noir, taille: 160, espace: -0.03, pas: 1.05, min: 0.4, lignes: 2 },
  fin: { police: POLICE.texte, taille: 38, espace: 0, pas: 1.15, min: 0.55, lignes: 1 },
  serie: { police: POLICE.inter, taille: 40, espace: 0, pas: 1.15, min: 0.6, lignes: 2 },
  pilule: { police: POLICE.inter, taille: 46, espace: -0.01, pas: 1.1, min: 0.55, lignes: 1 },
  grand: { police: POLICE.grand, taille: 160, espace: 0, pas: 1.0, min: 0.4, lignes: 2, casse: "majuscules" },
  // Ses mots en capitales étroites sur une ligne (« RUNNERS », « BAD », « GOOD », 11/12) ;
  capitales: { police: POLICE.grand, taille: 120, espace: 0, pas: 1.0, min: 0.4, lignes: 1, casse: "majuscules" },
  // ses titres d'exercice en italique étroit (« Couch Stretch ») : Oswald penché au rendu (`penche`).
  penche: { police: POLICE.grand, taille: 76, espace: 0, pas: 1.0, min: 0.45, lignes: 1 },
  // les légendes en capitales de @guiafitness69 (« TIENE FUERZA / DE SOBRA », « ENDOMORFO ») : Barlow Bold.
  // @guiafitness69, ses planches « MESOMORFO » (15/12) : ses titres et noms d'exercices en Anton, ses petits textes en TikTok Sans.
  anton: { police: POLICE.anton, taille: 120, espace: 0, pas: 0.95, min: 0.4, lignes: 2, casse: "majuscules" },
  serif: { police: POLICE.serif, taille: 50, espace: -0.02, pas: 1.0, min: 0.45, lignes: 1, casse: "majuscules" },
  corps: { police: POLICE.texte, taille: 30, espace: 0, pas: 1.22, min: 0.5, lignes: 4 },
  montserrat: { police: POLICE.montserrat, taille: 120, espace: 0, pas: 1.05, min: 0.4, lignes: 1, casse: "majuscules" },
  barlow: { police: POLICE.barlow, taille: 72, espace: 0, pas: 1.26, min: 0.45, lignes: 2, casse: "majuscules" },
};
/** Ses couleurs (relevées le 02/12). */
const NOIR = "#0B0B0B";
const BLEU = "#1C3FAE";
/** Ses « Wrong » (rouge) et « Right » (vert), relevés sur ses slides du 26/10. */
const ROUGE = "#D3080A";
const VERT = "#137F21";

export type Effacement = "masque" | "miroir" | "rangs" | "aucun" | [number, number] | "grain" | "gauche" | "gauchegrain";
export type Zone = {
  id: string;
  type: "gras" | "titre" | "fin" | "serie" | "pilule" | "grand" | "capitales" | "penche" | "barlow" | "anton" | "corps" | "serif" | "montserrat" | "calyra" | "logo" | "image" | "masque" | "efface" | "flou";
  /** x, y, largeur, hauteur, dans sa slide ramenée à 1080 px de large. */
  box: [number, number, number, number];
  /** Taille de départ ; sinon celle du type. */
  taille?: number;
  /** Nombre de lignes au plus (sinon celui du style) : ses légendes sur trois lignes. */
  lignes?: number;
  /** Interligne propre à la zone (sinon celui du style) : de l'air pour les accents d'une 2e ligne en capitales. */
  pas?: number;
  /** Comment effacer son texte (voir plus haut). */
  efface?: Effacement;
  /** Le texte : noir (« sombre », défaut), « bleu » (sa slide d'appli) ; « clair » ou « cerne » ne servent qu'à la retouche d'un texte clair. */
  couleur?: "sombre" | "clair" | "cerne" | "gris" | "bleu" | "rouge" | "vert" | "seulrouge" | "fond";
  /** La couleur de ses mots entre accolades (sinon son rouge). */
  accent?: string;
  /** La couleur exacte de son texte (« #F10B0C »), mesurée sur sa slide ; prime sur `couleur` pour le tracé. */
  hex?: string;
  /** Une boîte par langue (sinon `box`) pour un texte dont la place dépend de la longueur de la traduction. */
  boites?: Record<string, [number, number, number, number]>;
  /** Sa police plus étroite que la nôtre : le texte resserré en largeur (0,78 = 78 %), mesuré sur ses lettres. */
  etroit?: number;
  /** Un halo blanc autour des lettres (flou en px) : son titre lumineux sur fond noir. */
  lueur?: number;
  /** Une ombre sombre et douce sous les lettres (flou en px) : ses légendes noires sur blanc. */
  ombre?: number;
  /** Sa police plus grasse que la nôtre : les lettres épaissies d'un contour de cette largeur (px). */
  epais?: number;
  /** « telle » : le texte gardé tel qu'écrit (ses légendes en minuscules), même pour un style en majuscules. */
  casse?: "telle" | "majuscules";
  /** Un premier plan de sa slide (x1, y1, x2, y2, …) redessiné par-dessus le texte : son titre passe derrière la tête. */
  devant?: number[];
  /** L'inclinaison de l'italique (cisaillement, 0,2 ≈ 11°) ; par défaut 0,2 pour `penche`. */
  penche?: number;
  /** `pilule` : la boîte repeinte en noir sous le texte (l'intérieur de sa pastille), si elle diffère de `box`. */
  fond?: [number, number, number, number];
  /** Alignement (centré par défaut). */
  align?: "centre" | "gauche";
  /** `calyra` : inclinaison en degrés (ses téléphones penchent de 4 à 6°). */
  rotation?: number;
  /** `image` : la photo qui remplace la sienne (images/banque/…, id dans `images` du post). */
  src?: string;
  /** Une grille : x et y de ses coupures ; la retouche ne mêle pas deux photos. */
  coupes?: [number, number];
  /** Une pièce ([dx, dy]) posée seulement dans ce polygone (x1, y1, x2, y2, …) : le bord de leur assiette sous leur titre. */
  contour?: number[];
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
/** Une de leurs slides (`image`), ou la slide Calyra ajoutée (`taille` [l, h], sans image source). */
export type Slide = { image?: string; taille?: [number, number]; ajoutee?: boolean; zones: Zone[]; [langue: string]: unknown };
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
const AVEC_TEXTE = new Set(["gras", "titre", "fin", "serie", "pilule", "grand", "capitales", "penche", "barlow", "anton", "corps", "serif", "montserrat"]);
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
/** La slide de l'appli, que l'OS marque `position_app: "calyra"`. */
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
  // (Une lettre que sa police n'a pas, le grec, vient de sa police de secours.)
  ctx.font = SECOURS[nom] ? `${taille}px "${nom}", "${SECOURS[nom]}"` : `${taille}px "${nom}"`;
  ctx.letterSpacing = `${espace * taille}px`;
}
// --- Effacer un texte, sans IA ------------------------------------------------

/** Retouche par diffusion : les pixels du texte (plus clairs, ou plus sombres, que le fond de la zone), élargis, refaits de leurs voisins. */
function retoucher(ctx: Ctx, [x, y, l, h]: Zone["box"], teinte: "clair" | "sombre" | "cerne" | "gris" | "rouge" | "fond" = "clair", coupes?: [number, number], remplissage: "diffusion" | "miroir" = "diffusion") {
  // (En miroir, on refait le texte de la photo au-dessus et en dessous : on lit plus haut et plus bas.)
  const m = 8, mv = remplissage === "miroir" ? 130 : 8;
  const X = Math.max(0, x - m), Y = Math.max(0, y - mv);
  const W = Math.min(L, x + l + m) - X, Hh = Math.min(H, y + h + mv) - Y;
  const img = ctx.getImageData(X, Y, W, Hh);
  const d = img.data;
  const lum = (i: number) => 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
  // Le fond : la luminance médiane de la zone ; le texte : nettement plus clair, et presque blanc.
  const ls: number[] = [];
  for (let j = y - Y; j < y - Y + h; j++) for (let i = x - X; i < x - X + l; i++) ls.push(lum((j * W + i) * 4));
  ls.sort((a, b) => a - b);
  const med = ls[Math.floor(ls.length / 2)];
  const seuil = Math.min(238, Math.max(med + 22, 175));
  // Leurs lettres sombres (#2A1D19) : nettement plus sombres que la photo autour.
  const seuilSombre = Math.max(18, Math.min(med - 28, 125));
  const masque = new Uint8Array(W * Hh);
  for (let j = y - Y; j < y - Y + h; j++)
    for (let i = x - X; i < x - X + l; i++) {
      const k = (j * W + i) * 4;
      if (teinte === "fond") {
        // « fond » : tout sauf ses cheveux noirs et sa peau (la bande sous son titre, entre les têtes : ses lettres, leur ombre).
        const peau = d[k] > 120 && d[k + 1] > 70 && d[k] - d[k + 2] > 30 && d[k + 1] - d[k + 2] > 10 && d[k] - d[k + 1] < 75;
        const cheveu = lum(k) < 45 && Math.abs(d[k] - d[k + 1]) < 40;
        if (!(cheveu || peau)) masque[j * W + i] = 1;
      } else if (teinte === "rouge") {
        // « rouge » : ses lettres rouges seulement (son titre passe derrière des cheveux noirs, gardés).
        if (d[k] > 140 && d[k + 1] < 120 && d[k + 2] < 120 && d[k] - d[k + 1] > 70) masque[j * W + i] = 1;
      } else if (teinte === "gris") {
        // « gris » : un logo gris moyen (la virgule de ses baskets, l'emblème gris de son short, 11/12) :
        // sur une surface claire, ses gris seulement, entre les traits noirs du dessin (gardés) et la
        // surface ; sur un tissu noir, ce qui s'en détache.
        if (med >= 100 ? lum(k) > 100 && lum(k) < 185 : lum(k) > med + 22) masque[j * W + i] = 1;
      } else if (teinte !== "sombre" ? lum(k) > seuil && Math.min(d[k], d[k + 1], d[k + 2]) > 160 : lum(k) < seuilSombre) masque[j * W + i] = 1;
    }
  // Élargi de 3 px (le liseré clair et l'ombre douce autour des lettres) ; de 6 px pour le
  // texte TikTok (« cerne » : ses lettres blanches cernées de noir, le cerne compris).
  for (let pass = 0; pass < (teinte === "cerne" ? 6 : teinte === "gris" ? 2 : teinte === "rouge" ? 8 : teinte === "fond" ? 0 : 3); pass++) {
    const avant = masque.slice();
    for (let j = 1; j < Hh - 1; j++)
      for (let i = 1; i < W - 1; i++)
        if (!avant[j * W + i] && (avant[j * W + i - 1] || avant[j * W + i + 1] || avant[(j - 1) * W + i] || avant[(j + 1) * W + i])) {
          // (« gris » : le liseré du logo est pris, pas les traits noirs du dessin.)
          if (teinte === "gris" && med >= 100 && lum((j * W + i) * 4) < 55) continue;
          if (teinte === "rouge" && lum((j * W + i) * 4) < 60 && d[(j * W + i) * 4] < 120) continue;
          masque[j * W + i] = 1;
        }
  }
  // Son ombre et ses franges : les pixels qui s'écartent du fond, à 4 px au plus des lettres.
  const proche = masque.slice();
  for (let pass = 0; pass < (teinte === "gris" ? 0 : teinte === "rouge" ? 10 : teinte === "fond" ? 0 : 4); pass++) {
    const avant = proche.slice();
    for (let j = 1; j < Hh - 1; j++)
      for (let i = 1; i < W - 1; i++)
        if (!avant[j * W + i] && (avant[j * W + i - 1] || avant[j * W + i + 1] || avant[(j - 1) * W + i] || avant[(j + 1) * W + i])) proche[j * W + i] = 1;
  }
  // (Le texte TikTok : seulement ce qui reste de son cerne noir, à 3 px au plus.)
  for (let j = 0; j < Hh; j++)
    for (let i = 0; i < W; i++) {
      if (!proche[j * W + i] || masque[j * W + i]) continue;
      const v = lum((j * W + i) * 4);
      if (teinte === "rouge" && v < 60 && d[(j * W + i) * 4] < 120) continue;
      if (teinte === "cerne" ? v < Math.max(60, med - 40) : Math.abs(v - med) > 12) masque[j * W + i] = 1;
    }
  if (teinte === "fond") {
    // (Son fond est un blanc uni : la bande est repeinte de son blanc. Gardés : ses têtes, c.-à-d. les
    // grandes taches noires de la bande — reflets des cheveux compris, à 5 px au plus —, pas les points isolés de l'ombre.)
    const noir = new Uint8Array(W * Hh);
    for (let q = 0; q < W * Hh; q++) {
      const i = q % W, j = (q - i) / W, k = q * 4;
      if (i < x - X || i >= x - X + l || j < y - Y || j >= y - Y + h) continue;
      const peau = d[k] > 120 && d[k + 1] > 70 && d[k] - d[k + 2] > 30 && d[k + 1] - d[k + 2] > 10 && d[k] - d[k + 1] < 75;
      noir[q] = (lum(k) < 60 && Math.abs(d[k] - d[k + 1]) < 40) || peau ? 1 : 0;
    }
    const garde = new Uint8Array(W * Hh), vu = new Uint8Array(W * Hh);
    for (let q0 = 0; q0 < W * Hh; q0++) {
      if (!noir[q0] || vu[q0]) continue;
      const pile = [q0], comp: number[] = [];
      vu[q0] = 1;
      while (pile.length) {
        const q = pile.pop()!; comp.push(q);
        const i = q % W, j = (q - i) / W;
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const ii = i + di, jj = j + dj;
          if (ii < 0 || jj < 0 || ii >= W || jj >= Hh) continue;
          const r = jj * W + ii;
          if (noir[r] && !vu[r]) { vu[r] = 1; pile.push(r); }
        }
      }
      if (comp.length >= 300) for (const q of comp) garde[q] = 1;
    }
    for (let pass = 0; pass < 5; pass++) {
      const avant = garde.slice();
      for (let j = 1; j < Hh - 1; j++)
        for (let i = 1; i < W - 1; i++)
          if (!avant[j * W + i] && (avant[j * W + i - 1] || avant[j * W + i + 1] || avant[(j - 1) * W + i] || avant[(j + 1) * W + i])) garde[j * W + i] = 1;
    }
    for (let q = 0; q < W * Hh; q++) {
      const i = q % W, j = (q - i) / W;
      if (i < x - X || i >= x - X + l || j < y - Y || j >= y - Y + h) continue;
      if (garde[q] && !(d[q * 4] - d[q * 4 + 1] > 60 && d[q * 4] > 120)) continue;
      d[q * 4] = 253; d[q * 4 + 1] = 253; d[q * 4 + 2] = 253;
    }
    ctx.putImageData(img, X, Y);
    return;
  }
  // Un collage : chaque pixel n'est refait que de pixels de sa photo.
  const cellule = (i: number, j: number) => (coupes ? (X + i >= coupes[0] ? 1 : 0) + (Y + j >= coupes[1] ? 2 : 0) : 0);
  const rempli = masque.slice();
  if (remplissage === "miroir") {
    // "miroir" : sur une photo à grain (granit, table, clavier) qu'une diffusion lisse en taches,
    // chaque colonne du masque reprend EN MIROIR la photo juste au-dessus et juste en dessous
    // (de la même photo du collage), fondues sur 8 px au milieu. Le grain reste.
    const orig = new Uint8ClampedArray(d);
    const libre = (i: number, j: number, c: number) => j >= 0 && j < Hh && !rempli[j * W + i] && cellule(i, j) === c;
    for (let i = 0; i < W; i++) {
      for (let a = 0; a < Hh; a++) {
        if (!rempli[a * W + i]) continue;
        const c = cellule(i, a);
        let b = a;
        while (b + 1 < Hh && rempli[(b + 1) * W + i] && cellule(i, b + 1) === c) b++;
        let ka = 0, kb = 0;
        while (ka < 120 && libre(i, a - 1 - ka, c)) ka++;
        while (kb < 120 && libre(i, b + 1 + kb, c)) kb++;
        const ligne = (haut: boolean, t: number) => {
          const k = haut ? ka : kb;
          const p = t % (2 * k), u = p < k ? p : 2 * k - 1 - p;
          return haut ? a - 1 - u : b + 1 + u;
        };
        const mil = (b - a) / 2;
        for (let q = a; q <= b; q++) {
          let wh = ka ? 1 : 0, wb = kb ? 1 : 0;
          if (wh && wb) {
            const f = Math.min(1, Math.max(0, (q - a - mil) / 8 + 0.5));
            wh = 1 - f;
            wb = f;
          }
          if (!wh && !wb) continue;
          let r = 0, g = 0, bl = 0;
          if (wh) {
            const k = (ligne(true, q - a) * W + i) * 4;
            r += orig[k] * wh; g += orig[k + 1] * wh; bl += orig[k + 2] * wh;
          }
          if (wb) {
            const k = (ligne(false, b - q) * W + i) * 4;
            r += orig[k] * wb; g += orig[k + 1] * wb; bl += orig[k + 2] * wb;
          }
          const k = (q * W + i) * 4;
          d[k] = r / (wh + wb); d[k + 1] = g / (wh + wb); d[k + 2] = bl / (wh + wb);
        }
        a = b;
      }
    }
    ctx.putImageData(img, X, Y);
    return;
  }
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
            if (ii < 0 || jj < 0 || ii >= W || jj >= Hh || masque[jj * W + ii] || cellule(ii, jj) !== cellule(i, j)) continue;
            const k = (jj * W + ii) * 4;
            // (« gris » sur une surface claire : les traits noirs du dessin ne déteignent pas sur la surface refaite.)
            if (teinte === "gris" && med >= 100 && lum(k) < 110) continue;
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
  // « gris » sur une surface claire : un point sombre isolé (resté du liseré du logo, 2 voisins sombres
  // au plus) au bord de la zone refaite prend la teinte claire de ses voisins ; les traits du dessin restent.
  if (teinte === "gris" && med >= 100)
    for (let j = 1; j < Hh - 1; j++)
      for (let i = 1; i < W - 1; i++) {
        const k = (j * W + i) * 4;
        if (lum(k) >= 110) continue;
        let sombres = 0, r = 0, g = 0, b = 0, n = 0, pres = false;
        for (let dj = -1; dj <= 1; dj++)
          for (let di = -1; di <= 1; di++) {
            if (!di && !dj) continue;
            const q = (j + dj) * W + i + di, kk = q * 4;
            if (rempli[q]) pres = true;
            if (lum(kk) < 110) sombres++;
            else { r += d[kk]; g += d[kk + 1]; b += d[kk + 2]; n++; }
          }
        if (pres && sombres <= 2 && n) { d[k] = r / n; d[k + 1] = g / n; d[k + 2] = b / n; }
      }
  // Le texte TikTok cerné (de grands trous, des lignes serrées) : puis une relaxation (chaque
  // pixel refait, la moyenne de ses 4 voisins, 250 fois), la pelure y laisse des facettes.
  // (Pas ailleurs : elle lisserait le grain du bois sous leurs petits textes.)
  const refaits: number[] = [];
  for (let q = 0; q < W * Hh; q++) if (rempli[q]) refaits.push(q);
  for (let tour = 0; teinte === "cerne" && tour < 250; tour++)
    for (const q of refaits) {
      const i = q % W, j = (q - i) / W;
      if (i < 1 || j < 1 || i >= W - 1 || j >= Hh - 1) continue;
      const c0 = cellule(i, j);
      for (let c = 0; c < 3; c++) {
        let s = 0, n = 0;
        for (const v of [q - 1, q + 1, q - W, q + W]) {
          const vi = v % W, vj = (v - vi) / W;
          if (cellule(vi, vj) !== c0) continue;
          s += d[v * 4 + c];
          n++;
        }
        if (n) d[q * 4 + c] = s / n;
      }
    }
  // Un léger lissage des seuls pixels refaits.
  for (let pass = 0; pass < 2; pass++) {
    const src = new Uint8ClampedArray(d);
    for (let j = 1; j < Hh - 1; j++)
      for (let i = 1; i < W - 1; i++) {
        if (!rempli[j * W + i]) continue;
        for (let c = 0; c < 3; c++) {
          let s = 0;
          let n = 0;
          for (let dj = -1; dj <= 1; dj++)
            for (let di = -1; di <= 1; di++) {
              if (cellule(i + di, j + dj) !== cellule(i, j)) continue;
              s += src[((j + dj) * W + i + di) * 4 + c];
              n++;
            }
          d[(j * W + i) * 4 + c] = s / n;
        }
      }
  }
  ctx.putImageData(img, X, Y);
}
/**
 * « grain » : les rangs, puis le grain de son papier (le blanc n'est pas uni) : chaque rangée
 * reçoit l'écart à la moyenne d'une rangée de la bande de 8 px juste au-dessus de la zone
 * (tirée au hasard, décalée au hasard), sans les pixels qui s'écartent de plus de 25 (un trait).
 */
function grain(ctx: Ctx, box: Zone["box"], base: "rangs" | "gauche" = "rangs") {
  const [x, y, l, h] = box;
  const m = Math.min(8, y);
  if (m < 2) return rangs(ctx, box);
  const bande = ctx.getImageData(x, y - m, l, m).data;
  const ecarts: number[][] = [];
  for (let j = 0; j < m; j++) {
    let s = 0;
    for (let i = 0; i < l; i++) { const k = (j * l + i) * 4; s += (bande[k] + bande[k + 1] + bande[k + 2]) / 3; }
    const moy = s / l;
    ecarts.push(Array.from({ length: l }, (_, i) => { const k = (j * l + i) * 4; const e = (bande[k] + bande[k + 1] + bande[k + 2]) / 3 - moy; return Math.abs(e) > 25 ? 0 : e; }));
  }
  if (base === "gauche") gauche(ctx, box);
  else rangs(ctx, box);
  const img = ctx.getImageData(x, y, l, h);
  const d = img.data;
  let graine = (x * 7919 + y * 104729) >>> 0;
  const hasard = () => ((graine = (graine * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let j = 0; j < h; j++) {
    const e = ecarts[Math.floor(hasard() * m)];
    const dec = Math.floor(hasard() * l);
    for (let i = 0; i < l; i++) {
      const k = (j * l + i) * 4, v = e[(i + dec) % l];
      d[k] += v; d[k + 1] += v; d[k + 2] += v;
    }
  }
  ctx.putImageData(img, x, y);
}
/** « gauche » : chaque rangée reprend la couleur de son bord gauche seul (le bord droit touche un dessin : la touffe de son personnage sous un jambage). */
function gauche(ctx: Ctx, [x, y, l, h]: Zone["box"]) {
  const img = ctx.getImageData(x, y, l, h);
  const d = img.data;
  for (let j = 0; j < h; j++) {
    let r = 0, g = 0, b = 0;
    for (let i = 0; i < 4; i++) { const k = (j * l + i) * 4; r += d[k]; g += d[k + 1]; b += d[k + 2]; }
    for (let i = 4; i < l; i++) { const k = (j * l + i) * 4; d[k] = r / 4; d[k + 1] = g / 4; d[k + 2] = b / 4; }
  }
  ctx.putImageData(img, x, y);
}
/** Chaque rangée de la zone reprend la couleur de ses bords (un fond uni ou un dégradé). */
function rangs(ctx: Ctx, [x, y, l, h]: Zone["box"]) {
  const img = ctx.getImageData(x, y, l, h);
  const d = img.data;
  for (let j = 0; j < h; j++) {
    let r = 0, g = 0, b = 0, n = 0;
    for (const i of [0, 1, 2, 3, 4, 5, l - 6, l - 5, l - 4, l - 3, l - 2, l - 1]) {
      const k = (j * l + i) * 4;
      r += d[k]; g += d[k + 1]; b += d[k + 2]; n++;
    }
    for (let i = 0; i < l; i++) {
      const k = (j * l + i) * 4;
      d[k] = r / n; d[k + 1] = g / n; d[k + 2] = b / n;
    }
  }
  ctx.putImageData(img, x, y);
}
/**
 * La lumière d'une pièce : la photo prise ailleurs n'a pas la même (le haut de leur table est
 * plus clair que sous leur titre, l'ombre de l'assiette assombrit sa gauche). Chaque colonne de
 * la pièce reçoit l'écart (photo − pièce) mesuré sur 6 px juste au-dessus de son bord haut et juste
 * en dessous de son bord bas, sans les pixels d'un texte (écart de plus de 35), lissé sur 161 px
 * (des écarts colonne par colonne feraient des bandes), les colonnes sans mesure interpolées
 * entre leurs voisines, puis du haut vers le bas de la colonne. Un bord coupé par le `contour`
 * (le bord d'une assiette) ne compte pas.
 */
function raccorder(ctx: Ctx, p: Ctx, src: Image, [X0, Y0, W, Hp]: Zone["box"], [dx, dy]: [number, number], contour?: number[]) {
  const m = 6;
  const cw = ctx.canvas.width, ch = ctx.canvas.height;
  const xa = Math.max(0, X0), xb = Math.min(cw, X0 + W);
  const ya = Math.max(0, Y0 - m), yb = Math.min(ch, Y0 + Hp + m);
  const w = xb - xa, hh = yb - ya;
  if (w <= 0 || hh <= 0) return;
  const D = ctx.getImageData(xa, ya, w, hh).data;
  const tc = createCanvas(w, hh).getContext("2d");
  tc.drawImage(src, xa + dx, ya + dy, w, hh, 0, 0, w, hh);
  const S = tc.getImageData(0, 0, w, hh).data;
  let dedans: Uint8ClampedArray | null = null;
  if (contour) {
    const mx = createCanvas(w, hh).getContext("2d");
    mx.beginPath();
    for (let k = 0; k < contour.length; k += 2) mx.lineTo(contour[k] - xa, contour[k + 1] - ya);
    mx.closePath();
    mx.fillStyle = "#fff";
    mx.fill();
    dedans = mx.getImageData(0, 0, w, hh).data;
  }
  const pa = Y0 - ya, pb = Y0 + Hp - 1 - ya;
  const A = new Int32Array(w).fill(-1), Z = new Int32Array(w).fill(-1);
  const bord = (n: number) => ({ v: new Float32Array(n * 3), ok: new Uint8Array(n) });
  const haut = bord(w), bas = bord(w);
  const ecart = (i: number, j0: number, j1: number, o: { v: Float32Array; ok: Uint8Array }) => {
    const sm = [0, 0, 0];
    let n = 0;
    for (let j = Math.max(0, j0); j <= Math.min(hh - 1, j1); j++) {
      const k = (j * w + i) * 4;
      const e = [D[k] - S[k], D[k + 1] - S[k + 1], D[k + 2] - S[k + 2]];
      if (Math.abs(0.299 * e[0] + 0.587 * e[1] + 0.114 * e[2]) > 35) continue;
      for (let c = 0; c < 3; c++) sm[c] += e[c];
      n++;
    }
    if (!n) return;
    for (let c = 0; c < 3; c++) o.v[i * 3 + c] = sm[c] / n;
    o.ok[i] = 1;
  };
  for (let i = 0; i < w; i++) {
    for (let j = Math.max(0, pa); j <= Math.min(hh - 1, pb); j++)
      if (!dedans || dedans[(j * w + i) * 4 + 3] > 127) {
        if (A[i] < 0) A[i] = j;
        Z[i] = j;
      }
    if (A[i] < 0) continue;
    if (A[i] === pa) ecart(i, A[i] - m, A[i] - 1, haut);
    if (Z[i] === pb) ecart(i, Z[i] + 1, Z[i] + m, bas);
  }
  const lisse = (o: { v: Float32Array; ok: Uint8Array }) => {
    const v = new Float32Array(w * 3), ok = new Uint8Array(w);
    for (let i = 0; i < w; i++) {
      if (!o.ok[i]) continue;
      const sm = [0, 0, 0];
      let n = 0;
      for (let q = Math.max(0, i - 80); q <= Math.min(w - 1, i + 80); q++) {
        if (!o.ok[q]) continue;
        for (let c = 0; c < 3; c++) sm[c] += o.v[q * 3 + c];
        n++;
      }
      for (let c = 0; c < 3; c++) v[i * 3 + c] = sm[c] / n;
      ok[i] = 1;
    }
    const mesures = [...ok.keys()].filter((i) => ok[i]);
    if (!mesures.length) return null;
    // Les colonnes sans mesure : interpolées entre les deux mesures voisines (ou la plus proche).
    for (let i = 0; i < w; i++) {
      if (ok[i]) continue;
      const g = mesures.filter((q) => q < i).pop(), d = mesures.find((q) => q > i);
      for (let c = 0; c < 3; c++)
        v[i * 3 + c] = g === undefined ? v[d! * 3 + c] : d === undefined ? v[g * 3 + c] : v[g * 3 + c] + ((v[d * 3 + c] - v[g * 3 + c]) * (i - g)) / (d - g);
    }
    return v;
  };
  const H1 = lisse(haut), B1 = lisse(bas);
  if (!H1 && !B1) return;
  const P = p.getImageData(0, 0, W, Hp);
  const pd = P.data;
  for (let pj = 0; pj < Hp; pj++)
    for (let pi = 0; pi < W; pi++) {
      const i = X0 + pi - xa, j = Y0 + pj - ya;
      if (i < 0 || i >= w || A[i] < 0) continue;
      const t = Z[i] > A[i] ? Math.min(1, Math.max(0, (j - A[i]) / (Z[i] - A[i]))) : 0;
      const k = (pj * W + pi) * 4;
      for (let c = 0; c < 3; c++) pd[k + c] += H1 && B1 ? H1[i * 3 + c] * (1 - t) + B1[i * 3 + c] * t : (H1 ?? B1)![i * 3 + c];
    }
  p.putImageData(P, 0, 0);
}
/** Recopie la photo décalée de (dx, dy) sur la zone, bords fondus sur 14 px, sa lumière raccordée. */
function rapiecer(ctx: Ctx, src: Image, [x, y, l, h]: Zone["box"], [dx, dy]: [number, number], contour?: number[]) {
  const f = 14;
  const piece = createCanvas(l + 2 * f, h + 2 * f);
  const p = piece.getContext("2d");
  p.drawImage(src, x - f + dx, y - f + dy, l + 2 * f, h + 2 * f, 0, 0, l + 2 * f, h + 2 * f);
  raccorder(ctx, p, src, [x - f, y - f, l + 2 * f, h + 2 * f], [dx, dy], contour);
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
  ctx.save();
  if (contour) {
    ctx.beginPath();
    for (let k = 0; k < contour.length; k += 2) ctx.lineTo(contour[k], contour[k + 1]);
    ctx.closePath();
    ctx.clip();
  }
  ctx.drawImage(piece, x - f, y - f);
  ctx.restore();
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
/** Coupé au même nombre de lignes, mais les plus égales possible (jamais un mot seul en dernière ligne). */
function coupeEgale(ctx: Ctx, texte: string, max: number): string[] {
  const ls = coupe(ctx, texte, max);
  if (ls.length < 2) return ls;
  let bas = 0, haut = max;
  while (haut - bas > 2) {
    const m = (bas + haut) / 2;
    if (coupe(ctx, texte, m).length <= ls.length && !coupe(ctx, texte, m).some((x) => ctx.measureText(x).width > m)) haut = m;
    else bas = m;
  }
  return coupe(ctx, texte, haut);
}
function ajuste(ctx: Ctx, st: Style, texte: string, depart: number, l: number, h: number, ou: string): { taille: number; lignes: string[] } {
  for (let t = depart; t >= depart * st.min; t -= Math.max(0.5, depart * 0.015)) {
    police(ctx, st.police, t, st.espace);
    const ls = coupeEgale(ctx, texte, l);
    if (!ls.some((x) => ctx.measureText(x).width > l) && ls.length <= st.lignes && (ls.length - 1) * t * st.pas + t * 0.95 <= h) return { taille: t, lignes: ls };
  }
  throw new Error(`${ou} : « ${texte.slice(0, 80)} » ne tient pas dans sa zone (${l} × ${h}), même réduit à ${Math.round(st.min * 100)} %`);
}

// --- La capture de Calyra -----------------------------------------------------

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
async function caseCalyra(ctx: Ctx, [x, y, l, h]: Zone["box"], t: TexteCalyra, rotation: number) {
  const cap = await captureCalyra(t);
  const k = Math.min(l / CAP.l, h / CAP.h);
  const w = CAP.l * k, hh = CAP.h * k;
  ctx.save();
  ctx.translate(x + l / 2, y + h / 2);
  ctx.rotate((rotation * Math.PI) / 180);
  ctx.shadowColor = "rgba(40,50,70,0.22)";
  ctx.shadowBlur = 50;
  ctx.shadowOffsetY = 26;
  ctx.drawImage(cap, CAP.x, CAP.y, CAP.l, CAP.h, -w / 2, -hh / 2, w, hh);
  ctx.restore();
}

/** Une zone pixellisée : une marque lisible. */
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
async function remplacer(ctx: Ctx, [x, y, l, h]: Zone["box"], src: string) {
  const im = await image(src);
  const k = Math.max(l / im.width, h / im.height);
  const sw = l / k, sh = h / k;
  ctx.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, x, y, l, h);
}

// ---------------------------------------------------------------------------

export async function rendreSlide(post: Post, s: Slide, langue: string): Promise<Buffer> {
  const n = post.slides.indexOf(s) + 1;
  const ou = `${post.id} ${langue} #${n}`;
  let src: Image | null = null;
  let c;
  if (s.image) {
    src = await image(s.image);
    if (src.width !== L) throw new Error(`${ou} : ${s.image} fait ${src.width} px de large, attendu ${L} (npm run source les y ramène)`);
    c = createCanvas(L, src.height);
  } else {
    if (!s.ajoutee || !s.taille) throw new Error(`${ou} : une slide sans image est la slide Calyra ajoutée (\`ajoutee\`, \`taille\`)`);
    c = createCanvas(s.taille[0], s.taille[1]);
  }
  H = c.height;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, c.width, c.height);
  if (src) ctx.drawImage(src, 0, 0);
  const t = textes(s, langue) ?? {};
  for (const z of s.zones) {
    // Une boîte propre à la langue (`boites`) : son titre et sa série centrés ensemble, selon la longueur du titre traduit.
    const [x, y, l, h] = z.boites?.[langue] ?? z.box;
    if (x < 0 || y < 0 || x + l > c.width || y + h > c.height) throw new Error(`${ou} : la zone ${z.id} sort de la slide`);
    if (z.type === "flou") {
      flouter(ctx, z.box);
      continue;
    }
    if (z.type === "image") {
      if (!z.src) throw new Error(`${ou} : la zone image ${z.id} sans \`src\``);
      await remplacer(ctx, z.box, z.src);
      continue;
    }
    if (z.type === "logo") {
      // Le logo de Calyra, à la place de son icône d'appli (carré arrondi, comme la sienne).
      // (Le fichier a des coins noirs opaques : on le découpe en carré arrondi, comme une icône d'appli.)
      const lg = await image(LOGO_CALYRA);
      const k = Math.min(l / lg.width, h / lg.height);
      const w = lg.width * k, hh = lg.height * k, lx = x + (l - w) / 2, ly = y + (h - hh) / 2;
      const r = w * 0.225, e = w * 0.02;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(lx + e + r, ly + e);
      ctx.arcTo(lx + w - e, ly + e, lx + w - e, ly + hh - e, r);
      ctx.arcTo(lx + w - e, ly + hh - e, lx + e, ly + hh - e, r);
      ctx.arcTo(lx + e, ly + hh - e, lx + e, ly + e, r);
      ctx.arcTo(lx + e, ly + e, lx + w - e, ly + e, r);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(lg, lx, ly, w, hh);
      ctx.restore();
      continue;
    }
    const couleur = z.couleur ?? "sombre";
    if (z.type === "pilule") {
      // Sa pastille : l'intérieur repeint en noir (ses bords au pinceau restent), puis le texte blanc.
      const [fx, fy, fl, fh] = z.fond ?? z.box;
      ctx.fillStyle = NOIR;
      ctx.fillRect(fx, fy, fl, fh);
    } else if (z.type !== "calyra" && src && z.efface !== "aucun") {
      const methode: Effacement = z.efface ?? (z.type === "efface" ? "rangs" : "masque");
      const teinte = couleur === "bleu" || couleur === "rouge" || couleur === "vert" ? "sombre" : couleur === "seulrouge" ? "rouge" : couleur === "fond" ? "fond" : couleur;
      if (methode === "masque" || methode === "miroir") retoucher(ctx, z.box, teinte, z.coupes, methode === "miroir" ? "miroir" : "diffusion");
      else if (methode === "rangs") rangs(ctx, z.box);
      else if (methode === "grain") grain(ctx, z.box);
      else if (methode === "gauche") gauche(ctx, z.box);
      // Sa couleur prise à gauche, puis le grain de son fond (les 8 rangées au-dessus) : sans rectangle visible sur un blanc texturé.
      else if (methode === "gauchegrain") grain(ctx, z.box, "gauche");
      else rapiecer(ctx, src, z.box, methode, z.contour);
    }
    if (z.type === "masque" || z.type === "efface") continue;
    if (z.type === "calyra") {
      if (!carteComplete(t.carte)) throw new Error(`${ou} : la capture de Calyra sans ses libellés (carte)`);
      await caseCalyra(ctx, [x, y, l, h], t.carte!, z.rotation ?? 0);
      continue;
    }
    let texte = t[z.id];
    if (typeof texte !== "string" || !texte.trim()) throw new Error(`${ou} : texte manquant pour la zone ${z.id}`);
    const st = { ...STYLE[z.type], ...(z.pas ? { pas: z.pas } : {}), ...(z.lignes ? { lignes: z.lignes } : {}) };
    if (z.casse) st.casse = z.casse === "telle" ? undefined : z.casse;
    if (st.casse === "majuscules") texte = texte.toLocaleUpperCase(langue);
    // Ses mots en rouge dans une ligne noire (« FUERZA {4 DÍAS} », « {10–12} repeticiones ») : entre accolades.
    const rouge: boolean[] = [];
    {
      let plat = "", dedans = false;
      for (const ch of texte) {
        if (ch === "{") dedans = true;
        else if (ch === "}") dedans = false;
        else { plat += ch; rouge.push(dedans); }
      }
      texte = plat;
    }
    // (Dans une pastille, le texte garde une marge de 5 % de chaque côté : il ne touche jamais le pinceau.)
    const marge = z.type === "pilule" ? l * 0.05 : 0;
    const ex = z.etroit ?? 1;
    const r = ajuste(ctx, st, texte, z.taille ?? st.taille, (l - 2 * marge) / ex, h, `${ou} ${z.id}`);
    police(ctx, st.police, r.taille, st.espace);
    const pasL = r.taille * st.pas;
    const bloc = (r.lignes.length - 1) * pasL + r.taille * 0.95;
    const base0 = y + (h - bloc) / 2 + r.taille * 0.74;
    const align = z.align ?? "centre";
    ctx.fillStyle = z.hex ?? (z.type === "pilule" ? "#FFFFFF" : couleur === "bleu" ? BLEU : couleur === "rouge" ? ROUGE : couleur === "vert" ? VERT : NOIR);
    const k = z.penche ?? (z.type === "penche" ? 0.2 : 0);
    const encre = ctx.fillStyle;
    let curseur = 0;
    const trace = (ln: string, lx: number, by: number) => {
      const debut = texte.indexOf(ln, curseur);
      curseur = debut + ln.length;
      if (z.epais && (debut < 0 || !rouge.some(Boolean))) {
        // Sa police plus grasse que la nôtre : un contour de la couleur du texte épaissit les lettres.
        ctx.save();
        ctx.strokeStyle = encre;
        ctx.lineWidth = z.epais;
        ctx.lineJoin = "round";
        ctx.strokeText(ln, lx, by);
        ctx.restore();
      }
      if (debut < 0 || !rouge.some(Boolean)) return ctx.fillText(ln, lx, by);
      let a = 0;
      while (a < ln.length) {
        const r0 = rouge[debut + a];
        let b = a;
        while (b < ln.length && rouge[debut + b] === r0) b++;
        ctx.fillStyle = r0 ? (z.accent ?? ROUGE) : encre;
        ctx.fillText(ln.slice(a, b), lx + ctx.measureText(ln.slice(0, a)).width, by);
        a = b;
      }
      ctx.fillStyle = encre;
    };
    for (const [i, ln] of r.lignes.entries()) {
      const w = ctx.measureText(ln).width * ex;
      const lx = align === "centre" ? x + (l - w) / 2 : x;
      const by = base0 + i * pasL;
      if (k || ex !== 1) {
        // Penché autour de sa ligne de base (le pied des lettres reste en place), resserré depuis son bord gauche.
        ctx.save();
        ctx.transform(ex, 0, -k, 1, lx * (1 - ex) + k * by, 0);
        trace(ln, lx, by);
        ctx.restore();
      } else if (z.ombre) {
        ctx.save();
        ctx.shadowColor = "rgba(0,0,0,0.6)";
        ctx.shadowBlur = z.ombre;
        ctx.shadowOffsetX = Math.round(z.ombre / 3);
        ctx.shadowOffsetY = Math.round(z.ombre / 3);
        trace(ln, lx, by);
        ctx.restore();
      } else if (z.lueur) {
        ctx.save();
        ctx.shadowColor = "rgba(255,255,255,0.95)";
        ctx.shadowBlur = z.lueur;
        for (let p = 0; p < 3; p++) { curseur = p ? curseur - ln.length : curseur; trace(ln, lx, by); }
        ctx.restore();
      } else trace(ln, lx, by);
    }
    if (z.devant && src) {
      ctx.save();
      ctx.beginPath();
      for (let p = 0; p < z.devant.length; p += 2) (p ? ctx.lineTo : ctx.moveTo).call(ctx, z.devant[p], z.devant[p + 1]);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(src, 0, 0);
      ctx.restore();
    }
    ctx.letterSpacing = "0px";
  }
  // Qualité 82 : 7 langues × 7 à 8 photos doivent tenir dans un dépôt (la fonction `pods`
  // refuse un corps de 30 Mo : HTTP 546).
  return retirerMetadonnees(c.toBuffer("image/jpeg", 82));
}
