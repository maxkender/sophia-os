// Le rendu des remakes de @ascentialism (Sophia + Artura).
//
// Sans IA : on part de SES slides (`npm run source`), au pixel près. Seul son
// TEXTE est effacé puis réécrit dans la langue du compte, à sa place, à sa
// taille : ses titres en Instrument Serif (son italique corail : `*mot*`),
// son texte en Fira Sans Condensed (Light ; `**…**` en Regular), en grec la
// Noto Serif Display Condensed pour ses titres (Instrument Serif n'a pas de
// grec).
//
// Effacer :
//   - sur ses fonds unis (noir ou papier crème), `efface` : la zone refaite de
//     SON fond (son éclairage, puis son grain recopié de ses zones sans texte de
//     la même slide), sans aucun modèle ; ses fonds noirs sont reconnus seuls
//     (son texte y est clair) ;
//   - sur une photo (sa couverture), `npm run fond` (OpenCV FSR, du traitement
//     du signal, aucun modèle appris) écrit la slide sans son titre et pose
//     `fond` : le rendu part de ce fond (la provenance reste `image`).
//     Une affiche ou une couverture lisible sur sa photo : `flouter` (npm run fond).
//
// Le texte (`bloc`) : des paragraphes séparés par une ligne vide ; « \n »
// force un retour à la ligne ; « ## » au début d'un paragraphe : sa police et
// sa taille de titre ; « • » en début de ligne : une puce (`puce` : son
// caractère, « · » par défaut) ; aligné à gauche à son `x`, coupé à sa
// `largeur`, en haut à son `y` (`ancre: "haut"`) ou centré sur le sien.
//
// La slide d'appli (`app: true`) : une seule, au milieu, en deux variantes à
// la même position : Sophia (son texte dans la langue, `en`, `hu`…) et Artura
// (`artura: { en, hu, … }`). SANS LOGO ni capture (Adrien, 10/12) : la phrase
// vraie seule nomme l'appli.

import { createCanvas, loadImage, type Image } from "@napi-rs/canvas";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { POLICE } from "./polices.ts";

export const RACINE = join(import.meta.dirname, "..");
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
  /** La couleur de ses titres (« ## »), si elle n'est pas celle du texte. */
  couleurTitre?: string;
  /** La couleur de ses mots en italique (`*mot*` : son corail). */
  accent?: string;
  /** Le caractère de ses puces (« · » par défaut). « numéro » : sa liste numérotée (« • 1. Appearance… ») :
   *  le premier mot après « • » (« 1. ») sert de puce, ses lignes suivantes alignées sur son texte (Sherlock, 11/12). */
  puce?: string;
  /** Son titre de couverture : réduit (jusqu'à 60 %) tant qu'un mot dépasse sa largeur. */
  ajuste?: boolean;
  /** Une ombre douce sous le texte (son titre blanc sur sa photo de couverture). */
  ombre?: boolean;
  /** Son gabarit « serif de livre » (Yale curriculum, 11/12) : Crimson Text pour ses titres ET son texte (en grec EB Garamond).
   *  Son gabarit « papier » (Rabbit Holes, papier crème, 11/12) : ses titres en Instrument Serif, son texte en Inter Display. */
  police?: "livre" | "papier" | "cormorant" | "classique" | "tiktok" | "spartan";
  /** Son contour sombre autour des lettres (« words for the feelings », 13/12) : largeur et flou en multiples de la taille. */
  contour?: { couleur: string; largeur: number; flou: number };
  /** Il laisse un mot seul en dernière ligne (« Nature », « politics » : son gabarit Yale) : pas de report du mot d'avant. */
  motSeul?: boolean;
  /** Son texte justifié (Hemingway, 14/12) : chaque ligne pleine étirée à la largeur, la dernière d'un paragraphe à gauche. */
  justifie?: boolean;
  /** Gabarit « livre » : ses titres en Instrument Serif (« ## »), son texte en Crimson Text (Sherlock, 12/12). */
  titrePolice?: "serif";
  /** L'approche de ses lettres, en px (14/12 : sa couverture d'Hemingway, −3). */
  approche?: number;
  /** Justifié : l'étirement maximal d'une espace, en em (0,4 par défaut). */
  justifieMax?: number;
  /** L'approche de ses titres en Instrument Serif, si elle diffère de `approche` (son texte). */
  approcheTitre?: number;
  /** Ses mots droits d'un titre en Inter Display à `capsTitre` × la taille du titre (ses italiques restent en Instrument). */
  capsTitre?: number;
  /** Son texte droit en Inter Display Medium (gabarit « papier »). */
  moyen?: boolean;
  /** Son gras (« **…** ») en Inter Display Medium plutôt que SemiBold (« Load Bearing Subjects », 15/12). */
  grasMoyen?: boolean;
  /** Sa boîte TikTok derrière chaque ligne : `marge` (côtés), `haut` (au-dessus de la ligne de base), `bas`, `rayon`, en em. */
  /** `police: "classique"` en Gelasio Medium (ses intertitres de la roadmap). */
  classiqueMoyen?: boolean;
  /** Son italique (« *frequency illusion* ») en Instrument Serif italique dans un texte « papier ». */
  italiqueSerif?: boolean;
  surligne?: { couleur: string; marge: number; haut: number; bas: number; rayon: number };
  /** Son texte (pas ses titres) en capitales au rendu (14/12 : ses définitions) ; le texte du post garde sa casse. */
  capitales?: boolean;
  /** Ses listes à niveaux : une ligne qui commence par `marque` a sa puce (ou, `numero`, le mot suivant : « 1. »)
   *  à `decalage` em du bord, son texte à `retrait` em. */
  niveaux?: { marque: string; puce?: string; numero?: boolean; gras?: boolean; decalage: number; retrait: number }[];
};
export type Slide = {
  image: string;
  /** Les zones rendues à son papier (le cadre de son texte élargi, son icône d'appli). */
  efface: Box[];
  /** Une autre de SES pages du même papier, où prendre le grain quand la sienne est presque toute écrite (10/12). */
  papier?: string;
  bloc: Bloc;
  /** Son second bloc (sa définition sous son mot, 13/12) : le texte de la langue après « === ». */
  bloc2?: Bloc;
  /** D'autres blocs encore, dans l'ordre : le texte coupé par « === » en autant de morceaux (15/12). */
  blocs?: Bloc[];
  /** Ses cartes pleines (sa boîte blanche de titre, 15/12), dessinées sur la photo avant le texte ; une
   *  carte qui recouvre une de ses captures d'une autre appli la remplace par du texte (sans capture). */
  cartes?: { x: number; y: number; l: number; h: number; couleur: string; rayon?: number }[];
  /** Sa slide sans son texte, écrite par `npm run fond` (sa couverture sur photo). */
  fond?: string;
  /** Son ornement pris d'une autre de SES slides du post (14/12 : « ·—✳—· » d'Hemingway sur la slide d'appli) :
   *  la pièce [x, y, l, h] de `image`, posée en `vers` [x, y] par multiplication (son encre sur ce papier-ci) ;
   *  `mode: "ecart"` sur son fond noir (son ornement clair) : l'écart à son noir ajouté. */
  incruste?: { image: string; zone: Box; vers: [number, number]; mode?: "ecart" | "copie" | "grain"; rayon?: number }[];
  /** `efface` : son grain pris à la même abscisse (ses rayures verticales de scan restent continues). */
  colonnes?: boolean | [number, number];
  /** Sa page recadrée [x, y, l, h] au format des autres slides du post. */
  recadre?: Box;
  /** Son papier ramené à la teinte d'un autre de SES papiers (14/12 : la page rosée de REACHER au crème
   *  d'Hemingway) : chaque canal multiplié par cible / sa médiane. */
  teinte?: [number, number, number];
  teinteBas?: [number, number, number];
  /** Son liseré blanc de scan (REACHER, 1 px) : les `bord` px du tour repris de la rangée juste à l'intérieur. */
  bord?: number;
  /** La slide d'appli : Sophia dans la langue (`en`…), Artura dans `artura`. */
  app?: true;
  artura?: Record<string, string>;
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
export const APPS_SLIDE = ["sophia", "artura"] as const;
export type AppSlide = (typeof APPS_SLIDE)[number];
export const texte = (s: Slide, langue: string, app: AppSlide = "sophia") =>
  app === "artura" && s.app ? s.artura?.[langue] : typeof s[langue] === "string" ? (s[langue] as string) : undefined;
/** Une langue est complète quand le titre, la légende et chaque slide ont le leur. */
export function languesCompletes(post: Post): string[] {
  return Object.keys(post.titre).filter((l) => post.legendes[l] && post.slides.every((s) => (texte(s, l) ?? "").trim() !== "" && (!s.app || (texte(s, l, "artura") ?? "").trim() !== "")));
}
/** La slide d'appli (Sophia dans le deck, Artura dans sa variante). */
export const estSlideApp = (s: Slide) => !!s.app;
/** Le texte brut d'une slide (sans « ** » ni « ## »), pour les contrôles et la note de pertinence. */
export function textesSlide(s: Slide, langue: string, app: AppSlide = "sophia"): string {
  return (texte(s, langue, app) ?? "").replace(/\*\*/g, "").replace(/^## /gm, "").replace(/\s*\n+\s*/g, " ").trim();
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
  const src = await image(s.fond ?? s.image);
  const W = src.width;
  const H = src.height;
  const cle = `${s.fond ?? s.image}|${JSON.stringify(s.efface)}|${s.papier ?? ""}|${JSON.stringify(s.colonnes ?? 0)}`;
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
  // Son fond noir : son texte est CLAIR. Ce qui n'est pas son fond : plus clair que sa médiane + 45 (fond
  // noir) ou plus sombre que sa médiane − 70 (papier crème).
  const tri = Float32Array.from(lum).sort();
  const med = tri[Math.floor(N / 2)];
  const sombre = med < 100;
  const horsFond = (v: number) => (sombre ? v > med + 45 : v < Math.min(80, med - 70));
  for (let i = 0; i < N; i++) valide[i] = trou[i] ? 0 : 1;
  // Ses pixels très sombres hors zones (un reste de texte, un trait) : exclus, élargis de 3 px.
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (horsFond(lum[y * W + x]))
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
        if (horsFond(0.299 * gD[i * 4] + 0.587 * gD[i * 4 + 1] + 0.114 * gD[i * 4 + 2]))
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
        let [sx, sy] = proches[Math.floor(rnd() * proches.length)];
        // `colonnes` (son papier gris scanné rayé de traits verticaux, 16/12) : le carreau pris à la même
        // abscisse, plus haut ou plus bas, pour que ses rayures continuent au lieu de faire des blocs.
        if (s.colonnes) {
          const X = Math.min(gW - P, Math.max(0, tx));
          const ok: number[] = [];
          const [y0, y1] = Array.isArray(s.colonnes) ? s.colonnes : [0, gH];
          for (let yy = Math.max(0, y0); yy <= Math.min(gH, y1) - P; yy += 4) if (gPlein(X, yy, P)) ok.push(yy);
          if (ok.length) [sx, sy] = [X, ok[Math.floor(rnd() * ok.length)]];
        }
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

type Mot = { mot: string; gras: boolean; italique: boolean; colle?: boolean };
type Ligne = { mots: Mot[]; taille: number; titre: boolean; finPara: boolean; retrait?: number; puce?: boolean; etiquette?: string; xPuce?: number; etiquetteGras?: boolean; finLigne?: boolean };

// Le grec : ses titres en Noto Serif Display Condensed (Instrument Serif n'a pas de grec).
let grec = false;
let livre = false;
let titreSerif = false;
let papier = false;
let cormorant = false;
/** Dans un titre `capsTitre` (14/12 : « WORDS FOR *Intellectual* LONGING ») : ses mots droits en Inter Display, plus petits. */
let capsTitre: number | undefined;
let moyen = false;
let grasMoyen = false;
/** Le serif gras de sa boîte de titre TikTok (« 5 YouTube videos… », 15/12) : Gelasio Bold à chiffres alignés. */
let classique = false;
let tiktok = false;
let classiqueMoyen = false;
let spartan = false;
let italiqueSerif = false;
let approcheTitre = 0;
let approcheTexte = 0;
function serifTitre(m: { italique: boolean }, titre: boolean): boolean {
  return titre && !cormorant && !(livre && !titreSerif) && !(capsTitre && !m.italique);
}
/** La police du mot et l'approche de ses lettres (ses titres en Instrument Serif : `approcheTitre`). */
function regler(ctx: Ctx, m: { gras: boolean; italique: boolean }, titre: boolean, taille: number): void {
  ctx.font = fonte(m, titre, taille);
  ctx.letterSpacing = `${serifTitre(m, titre) ? approcheTitre : approcheTexte}px`;
}
function fonte(m: { gras: boolean; italique: boolean }, titre: boolean, taille: number): string {
  if (spartan) return `${taille}px "${grec ? POLICE.papierGras : POLICE.spartan}"`;
  // Sa flèche « → » est fine (roadmap) : celle d'Inter Display, pas celle de TikTok Sans.
  if (tiktok) return `${taille}px "${(m as { mot?: string }).mot === "→" ? POLICE.papier : m.gras ? POLICE.tiktokMoyen : POLICE.tiktok}"`;
  if (classique) return `${taille}px "${grec ? POLICE.classiqueGrec : classiqueMoyen ? POLICE.classiqueMoyen : POLICE.classique}"`;
  const droit = m.gras ? (grasMoyen ? POLICE.papierMoyen : POLICE.papierGras) : moyen ? POLICE.papierMoyen : POLICE.papier;
  if (titre && capsTitre && !m.italique) return `${taille * capsTitre}px "${droit}"`;
  if (cormorant) return `${taille}px "${grec ? POLICE.livreGrec : m.italique ? POLICE.cormorantItalique : POLICE.cormorant}"`;
  if (livre && !(titre && titreSerif)) return `${taille}px "${grec ? POLICE.livreGrec : POLICE.livre}"`;
  if (titre) {
    const nom = grec ? (m.italique ? POLICE.titreGrecItalique : POLICE.titreGrec) : m.italique ? POLICE.titreItalique : POLICE.titre;
    return `${taille}px "${nom}"`;
  }
  // `italiqueSerif` (lexique, 16/12) : son italique au milieu du texte Inter est en Instrument Serif italique, un peu plus grand ; sa flèche reste en Inter.
  if (papier && italiqueSerif && (m as { mot?: string }).mot === "→") return `${taille}px "${POLICE.livre}"`;
  if (papier && italiqueSerif && m.italique && (m as { mot?: string }).mot !== "→") return `${taille * 1.12}px "${grec ? POLICE.titreGrecItalique : POLICE.titreItalique}"`;
  if (papier) return `${taille}px "${droit}"`;
  return `${taille}px "${m.gras ? POLICE.gras : m.italique ? POLICE.italique : POLICE.texte}"`;
}

function mots(paragraphe: string): Mot[][] {
  // Chaque ligne forcée (« \n ») ; « ** » bascule le gras, « * » l'italique (son corail).
  let gras = false;
  let italique = false;
  return paragraphe.split("\n").map((ligne) => {
    const out: Mot[] = [];
    const morceaux = ligne.split(/(\*\*|\*)/);
    let colleAvant = false;
    for (const m of morceaux) {
      if (m === "**") {
        gras = !gras;
        continue;
      }
      if (m === "*") {
        italique = !italique;
        continue;
      }
      if (!m) continue;
      // Un mot collé au changement de style (« *Falling*, ») : la ponctuation suit sans espace.
      if (out.length && !m.startsWith(" ") && colleAvant) out[out.length - 1].colle = true;
      for (const w of m.split(" ").filter(Boolean)) out.push({ mot: w, gras, italique });
      colleAvant = !m.endsWith(" ");
    }
    return out;
  });
}
function largeurMots(ctx: Ctx, ms: Mot[], taille: number, titre: boolean): number {
  let w = 0;
  for (const [i, m] of ms.entries()) {
    regler(ctx, m, titre, taille);
    if (i > 0 && !ms[i - 1].colle) w += ctx.measureText(" ").width;
    w += ctx.measureText(m.mot).width;
  }
  return w;
}
function mettreEnPage(ctx: Ctx, t: string, bloc: Bloc, k: number, ou: string): Ligne[] {
  const lignes: Ligne[] = [];
  const paras = t.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  for (const p of paras) {
    const titre = p.startsWith("## ");
    const taille = (titre ? (bloc.tailleTitre ?? bloc.taille) : bloc.taille) * k;
    const forcees = mots(titre ? p.slice(3) : p);
    for (const [fi, ms0] of forcees.entries()) {
      // Une ligne qui commence par « • » : une puce, ses lignes suivantes en retrait (comme les siennes).
      // Ses listes à niveaux (REACHER, 14/12) : la marque du niveau en tête de ligne (« № 1. », « ◦ »).
      const niv = bloc.niveaux?.find((n) => ms0[0]?.mot === n.marque);
      const puce = !!niv || ms0[0]?.mot === "•";
      const numero = niv ? !!niv.numero : puce && bloc.puce === "numéro";
      const etiquette = numero ? ms0[1]?.mot : niv?.puce;
      const ms = puce ? ms0.slice(numero ? 2 : 1) : ms0;
      const retrait = niv ? niv.retrait * taille : puce ? (bloc.retraitPuce ?? 1.2) * taille : 0;
      const xPuce = niv ? niv.decalage * taille : undefined;
      const etiquetteGras = !!niv?.gras;
      const largeur = bloc.largeur - retrait;
      const coupees: Mot[][] = [];
      let cur: Mot[] = [];
      for (const m of ms) {
        const essai = [...cur, m];
        if (cur.length && largeurMots(ctx, essai, taille, titre) > largeur) {
          coupees.push(cur);
          cur = [m];
        } else cur = essai;
      }
      coupees.push(cur);
      // Jamais un mot seul en dernière ligne : il emmène le mot d'avant.
      const n = coupees.length;
      if (!bloc.motSeul && n > 1 && coupees[n - 1].length === 1 && coupees[n - 2].length >= 3) {
        const essai = [coupees[n - 2][coupees[n - 2].length - 1], ...coupees[n - 1]];
        if (largeurMots(ctx, essai, taille, titre) <= largeur) {
          coupees[n - 1] = essai;
          coupees[n - 2] = coupees[n - 2].slice(0, -1);
        }
      }
      for (const [ci, c] of coupees.entries()) {
        if (largeurMots(ctx, c, taille, titre) > largeur) throw new Error(`${ou} : « ${c.map((m) => m.mot).join(" ")} » est plus large que sa largeur (${largeur} px)`);
        lignes.push({ mots: c, taille, titre, finPara: ci === coupees.length - 1 && fi === forcees.length - 1, retrait, puce: puce && ci === 0, etiquette: ci === 0 ? etiquette : undefined, xPuce, etiquetteGras, finLigne: ci === coupees.length - 1 });
      }
    }
  }
  return lignes;
}

// ---------------------------------------------------------------------------

export async function rendreSlide(post: Post, s: Slide, langue: string, app: AppSlide = "sophia"): Promise<Buffer> {
  const n = post.slides.indexOf(s) + 1;
  const ou = `${post.id} ${langue}${s.app ? ` ${app}` : ""} #${n}`;
  const t = texte(s, langue, app);
  if (!t?.trim()) throw new Error(`${ou} : texte manquant`);
  grec = langue === "el";
  const { data: data0, l: W0, h: H0 } = await fondPropre(s);
  // `recadre` [x, y, l, h] : sa page d'un autre format recadrée au format de ce post (15/12 : Hemingway 1440 → 1350).
  const [rx, ry, W, H] = s.recadre ?? [0, 0, W0, H0];
  let data = data0;
  if (s.recadre) {
    data = new Uint8ClampedArray(W * H * 4);
    for (let y = 0; y < H; y++) data.set(data0.subarray(((y + ry) * W0 + rx) * 4, ((y + ry) * W0 + rx + W) * 4), y * W * 4);
  }
  const c = createCanvas(W, H);
  const ctx = c.getContext("2d");
  const im = ctx.createImageData(W, H);
  im.data.set(data);
  if (s.bord) {
    const d = im.data;
    const e = s.bord;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        if (x >= e && y >= e && x < W - e && y < H - e) continue;
        const X = Math.min(W - 1 - e, Math.max(e, x));
        const Y = Math.min(H - 1 - e, Math.max(e, y));
        for (let c = 0; c < 4; c++) d[(y * W + x) * 4 + c] = d[(Y * W + X) * 4 + c];
      }
  }
  if (s.teinte) {
    const d = im.data;
    const med = [0, 1, 2].map((c) => {
      const v: number[] = [];
      for (let i = c; i < d.length; i += 4 * 97) v.push(d[i]);
      v.sort((a, b) => a - b);
      return v[Math.floor(v.length / 2)];
    });
    const gain = s.teinte.map((t, c) => t / med[c]);
    // `teinteBas` : sa page qui s'assombrit vers le bas (lexique, 16/12), la cible glisse de `teinte` à `teinteBas`.
    const gainBas = (s.teinteBas ?? s.teinte).map((t, c) => t / med[c]);
    for (let i = 0; i < d.length; i += 4) {
      const f = Math.floor(i / 4 / W) / (H - 1);
      for (let c = 0; c < 3; c++) d[i + c] = Math.min(255, Math.round(d[i + c] * (gain[c] * (1 - f) + gainBas[c] * f)));
    }
  }
  ctx.putImageData(im, 0, 0);
  for (const inc of s.incruste ?? []) {
    const [x, y, l, h] = inc.zone;
    const pc = createCanvas(l, h);
    const p = pc.getContext("2d");
    p.drawImage(await image(inc.image), -x, -y);
    const pd = p.getImageData(0, 0, l, h).data;
    // Son papier autour de l'ornement : la médiane du bord de la pièce, canal par canal.
    const papierInc = [0, 1, 2].map((c) => {
      const v: number[] = [];
      for (let i = 0; i < l * h; i++) {
        const X = i % l;
        const Y = Math.floor(i / l);
        if (X < 2 || Y < 2 || X >= l - 2 || Y >= h - 2) v.push(pd[i * 4 + c]);
      }
      v.sort((a, b) => a - b);
      return v[Math.floor(v.length / 2)];
    });
    const bg = ctx.getImageData(inc.vers[0], inc.vers[1], l, h);
    // `mode: "grain"` (Marcus Aurelius, 15/12) : seulement le grain de son papier (ses fibres, ses plis) :
    // sa pièce moins sa moyenne locale (flou en boîte de `rayon` px, deux passes), ajouté à ce papier-ci.
    let moy: Float32Array | undefined;
    if (inc.mode === "grain") {
      const r = inc.rayon ?? 12;
      moy = new Float32Array(l * h * 3);
      for (let c = 0; c < 3; c++) {
        let a = new Float32Array(l * h);
        for (let i = 0; i < l * h; i++) a[i] = pd[i * 4 + c];
        for (let passe = 0; passe < 2; passe++) {
          const t = new Float32Array(l * h);
          for (let y = 0; y < h; y++) {
            let acc = 0;
            for (let x = -r; x <= r; x++) acc += a[y * l + Math.min(l - 1, Math.max(0, x))];
            for (let x = 0; x < l; x++) {
              t[y * l + x] = acc / (2 * r + 1);
              acc += a[y * l + Math.min(l - 1, x + r + 1)] - a[y * l + Math.max(0, x - r)];
            }
          }
          const u = new Float32Array(l * h);
          for (let x = 0; x < l; x++) {
            let acc = 0;
            for (let y = -r; y <= r; y++) acc += t[Math.min(h - 1, Math.max(0, y)) * l + x];
            for (let y = 0; y < h; y++) {
              u[y * l + x] = acc / (2 * r + 1);
              acc += t[Math.min(h - 1, y + r + 1) * l + x] - t[Math.max(0, y - r) * l + x];
            }
          }
          a = u;
        }
        for (let i = 0; i < l * h; i++) moy[i * 3 + c] = a[i];
      }
    }
    for (let i = 0; i < l * h; i++)
      for (let c = 0; c < 3; c++)
        bg.data[i * 4 + c] =
          inc.mode === "copie"
            ? pd[i * 4 + c]
            : inc.mode === "grain"
            ? Math.max(0, Math.min(255, Math.round(bg.data[i * 4 + c] + pd[i * 4 + c] - moy![i * 3 + c])))
            : inc.mode === "ecart"
            ? Math.max(0, Math.min(255, bg.data[i * 4 + c] + pd[i * 4 + c] - papierInc[c]))
            : Math.min(255, Math.round((bg.data[i * 4 + c] * Math.min(pd[i * 4 + c], papierInc[c])) / papierInc[c]));
    ctx.putImageData(bg, inc.vers[0], inc.vers[1]);
  }
  for (const k of s.cartes ?? []) {
    ctx.fillStyle = k.couleur;
    ctx.beginPath();
    ctx.roundRect(k.x, k.y, k.l, k.h, k.rayon ?? 0);
    ctx.fill();
  }
  // Un ou plusieurs blocs (`bloc2` : son mot en haut, sa définition plus bas ; `blocs` ensuite ; le texte coupé par « === »).
  const liste = [s.bloc, ...(s.bloc2 ? [s.bloc2] : []), ...(s.blocs ?? [])];
  const parts = liste.length > 1 ? t.split(/\n\s*===\s*\n/) : [t];
  if (parts.length !== liste.length) throw new Error(`${ou} : ${liste.length} blocs (« === » entre eux), ${parts.length} morceaux`);
  for (const [i, b] of liste.entries()) dessinerBloc(ctx, parts[i].trim(), b, H, ou);
  // SANS LOGO (Adrien, 10/12 : « sans montrer les logos ») : seule la phrase vraie nomme l'appli.
  return retirerMetadonnees(c.toBuffer("image/jpeg", Number(process.env.QUALITE ?? 82)));
}

/** En capitales ; en grec sans accents (la règle des capitales grecques), le tréma gardé. */
function enCapitales(p: string): string {
  return p
    .toUpperCase()
    .normalize("NFD")
    .replace(/([\u0370-\u03ff]\u0308?)\u0301/g, "$1")
    .normalize("NFC");
}
function dessinerBloc(ctx: Ctx, t: string, b: Bloc, H: number, ou: string): void {
  if (b.capitales) t = t.split(/(\n\s*\n)/).map((p) => (p.startsWith("## ") ? p : enCapitales(p))).join("");
  livre = b.police === "livre";
  titreSerif = b.titrePolice === "serif";
  papier = b.police === "papier";
  cormorant = b.police === "cormorant";
  capsTitre = b.capsTitre;
  moyen = b.moyen ?? false;
  grasMoyen = b.grasMoyen ?? false;
  classique = b.police === "classique";
  tiktok = b.police === "tiktok";
  spartan = b.police === "spartan";
  italiqueSerif = b.italiqueSerif ?? false;
  classiqueMoyen = b.classiqueMoyen ?? false;
  approcheTexte = b.approche ?? 0;
  approcheTitre = b.approcheTitre ?? b.approche ?? 0;
  const couleur = b.couleur ?? "rgb(236,232,226)";
  const limite = b.limite ?? H - 16;
  // Le bloc à sa taille, réduit jusqu'à 85 % s'il dépasse sa limite.
  const kMin = b.ajuste ? 0.6 : 0.849;
  for (let k = 1; k >= kMin; k -= 0.01) {
    let lignes: Ligne[];
    try {
      lignes = mettreEnPage(ctx, t, b, k, ou);
    } catch (e) {
      if (b.ajuste && k > 0.61) continue;
      throw e;
    }
    // Les lignes : interligne `pas` (`pasTitre` entre deux lignes d'un titre), un paragraphe ajoute `para`.
    const pos: number[] = [];
    let base = 0;
    for (const [i, li] of lignes.entries()) {
      if (i > 0) base += li.taille * (li.titre && !lignes[i - 1].finPara ? (b.pasTitre ?? b.pas) : b.pas) + (lignes[i - 1].finPara ? b.para * k : li.puce ? (b.ecartPuce ?? 0) * k : 0);
      pos.push(base);
    }
    ctx.font = fonte(lignes[0].mots[0] ?? { gras: false, italique: false }, lignes[0].titre, lignes[0].taille);
    const asc0 = ctx.measureText("lH").actualBoundingBoxAscent;
    const der = lignes[lignes.length - 1];
    const hauteur = asc0 + pos[pos.length - 1] + der.taille * 0.05;
    let haut = b.y;
    if (b.ancre === "centre" && b.bas !== undefined) haut = (b.y + b.bas) / 2 - hauteur / 2;
    if (b.ancre === "bas" && b.bas !== undefined) haut = b.bas - hauteur - der.taille * 0.17;
    const basBloc = haut + hauteur + der.taille * 0.22;
    if (basBloc > limite || haut < 24) {
      if (k > kMin + 0.011) continue;
      throw new Error(`${ou} : le texte ne tient pas (de ${Math.round(haut)} à ${Math.round(basBloc)}, limite ${limite}), même réduit à 85 %`);
    }
    if (k < 0.995 && !b.ajuste) console.warn(`  ${ou} : texte réduit à ${Math.round(k * 100)} %`);
    // Sa boîte de texte TikTok, une par ligne (« The modern polymaths roadmap », 15/12), sous toutes ses lignes.
    if (b.surligne) {
      const S = b.surligne;
      // Un seul tracé pour toutes les lignes : deux boîtes translucides qui se touchent ne s'additionnent pas.
      ctx.fillStyle = S.couleur;
      ctx.beginPath();
      for (const [i, li] of lignes.entries()) {
        const w = largeurMots(ctx, li.mots, li.taille, li.titre);
        const x0 = b.align === "centre" ? b.x + (b.largeur - w) / 2 : b.x + (li.retrait ?? 0);
        const yb = haut + asc0 + pos[i];
        ctx.roundRect(x0 - S.marge * li.taille, yb - S.haut * li.taille, w + 2 * S.marge * li.taille, (S.haut + S.bas) * li.taille, S.rayon * li.taille);
      }
      ctx.fill("nonzero");
    }
    for (const [i, li] of lignes.entries()) {
      let x = b.x + (li.retrait ?? 0);
      if (b.align === "centre") x = b.x + (b.largeur - largeurMots(ctx, li.mots, li.taille, li.titre)) / 2;
      const y = haut + asc0 + pos[i];
      const coul = li.titre ? (b.couleurTitre ?? couleur) : couleur;
      if (li.puce) {
        ctx.font = fonte({ gras: !!li.etiquetteGras, italique: false }, false, li.taille);
        ctx.fillStyle = coul;
        ctx.fillText(li.etiquette ?? b.puce ?? "·", b.x + (li.xPuce ?? (b.decalagePuce ?? 0.25) * li.taille), y);
      }
      // Justifié : l'espace manquant réparti entre les mots (sauf la dernière ligne d'une ligne forcée).
      let extra = 0;
      if (b.justifie && !li.finLigne && li.mots.length > 1) {
        const libre = b.largeur - (li.retrait ?? 0) - largeurMots(ctx, li.mots, li.taille, li.titre);
        const trous = li.mots.slice(0, -1).filter((m) => !m.colle).length;
        // Pas d'étirement plus large que `justifieMax` em par espace (un titre de trois mots) : la ligne reste à gauche.
        if (trous > 0 && libre > 0 && libre / trous <= (b.justifieMax ?? 0.4) * li.taille) extra = libre / trous;
      }
      for (const [j, m] of li.mots.entries()) {
        regler(ctx, m, li.titre, li.taille);
        if (j > 0 && !li.mots[j - 1].colle) x += ctx.measureText(" ").width + extra;
        ctx.fillStyle = m.italique && b.accent ? b.accent : coul;
        if (b.contour) {
          ctx.save();
          ctx.lineJoin = "round";
          ctx.strokeStyle = b.contour.couleur;
          ctx.lineWidth = b.contour.largeur * li.taille;
          ctx.shadowColor = b.contour.couleur;
          ctx.shadowBlur = b.contour.flou * li.taille;
          ctx.strokeText(m.mot, x, y);
          ctx.restore();
          ctx.fillText(m.mot, x, y);
        } else if (b.ombre) {
          ctx.save();
          ctx.shadowColor = "rgba(0,0,0,0.55)";
          ctx.shadowBlur = li.taille * 0.25;
          ctx.fillText(m.mot, x, y);
          ctx.restore();
        } else ctx.fillText(m.mot, x, y);
        x += ctx.measureText(m.mot).width;
      }
    }
    return;
  }
  throw new Error(`${ou} : le texte ne tient pas`);
}
