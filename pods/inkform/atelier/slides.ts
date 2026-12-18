// Le rendu des remakes de @inkform.fit (Calyra).
//
// Comme les podz 40 à 42 (« l'idée est de scrape », Adrien, 30/11), sans IA :
// on part de SES slides (3:4, ramenées à 1080 × 1440 par `npm run source`) :
// son personnage dessiné, ses illustrations d'aliments et d'exercices restent
// au pixel près. Son fond est crème uni (#FCF7F1) : ses TEXTES sont effacés
// (chaque rangée de la zone reprend la couleur de ses bords) et réécrits dans
// la langue du compte, dans ses polices :
// - `pastille` : la pastille rose (« MESOMORPH · KEY 2 ») et son texte espacé
//   en Nunito Sans 800, redessinée à la largeur du texte, calée à gauche ;
// - `titre` : le grand titre en Barlow Condensed 900, en capitales, `{mot}` en rose ;
// - `item` : un nom d'exercice ou de conseil (« GOBLET SQUAT »), même police, bordeaux ;
// - `texte` : un texte en Nunito Sans (`gras` : 700 ; `couleur` : "gris" ou
//   "bordeaux"), calé à gauche (ou `align: "centre"`), `**mot**` en gras bordeaux ;
// - `calyra` : la vraie capture de Calyra (son téléphone et sa carte calories
//   et macros, libellés réécrits dans la langue), posée sur la case de son
//   téléphone d'appli (sa slide de pub) ;
// - `efface` : une zone rendue au fond ; `flou` : une zone pixellisée.
// Les coordonnées sont celles de sa slide ramenée à 1080 × 1440, la sortie
// aussi. Un texte qui ne tient pas dans sa zone (même réduit) arrête le rendu.

import { type Canvas, createCanvas, loadImage, type Image } from "@napi-rs/canvas";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { POLICE } from "./polices.ts";

export const RACINE = join(import.meta.dirname, "..");
export const L = 1080;
export const H = 1440;
/** Ses posts en 9:16 (942 × 1672, 19/09) : ramenés à 1080 × 1920. */
export const H_916 = 1920;
export const CAPTURE_CALYRA = "assets/calyra/capture-accueil.png";

/** Sa palette, mesurée sur ses slides (01/12). */
const C = { fond: "#FCF7F1", pastille: "#F6B9C8", bordeaux: "#7B2741", rose: "#CA7180", gris: "#5A4D4B", noir: "#141010" } as const;

type Style = { police: string; taille: number; espace: number; pas: number; min: number; lignes: number; majuscules?: boolean };
const STYLE: Record<"titre" | "item" | "texte" | "pastille", Style> = {
  titre: { police: POLICE.titre, taille: 130, espace: -0.005, pas: 0.9, min: 0.55, lignes: 3, majuscules: true },
  item: { police: POLICE.titre, taille: 48, espace: 0, pas: 0.95, min: 0.6, lignes: 3, majuscules: true },
  texte: { police: POLICE.texte, taille: 34, espace: 0, pas: 1.18, min: 0.7, lignes: 12 },
  pastille: { police: POLICE.pastille, taille: 30, espace: 0.12, pas: 1, min: 0.6, lignes: 1, majuscules: true },
};

export type Zone = {
  id: string;
  type: "pastille" | "titre" | "item" | "texte" | "calyra" | "efface" | "flou";
  /** x, y, largeur, hauteur, dans sa slide (1080 × 1440). */
  box: [number, number, number, number];
  /** Taille de départ ; sinon celle du type. */
  taille?: number;
  align?: "gauche" | "centre" | "droite";
  /** `texte` : "haut" (défaut) ou "centre" dans la zone ; `titre` et `item` : "centre" (défaut) ou "haut". */
  vertical?: "haut" | "centre" | "bas";
  /** `texte` : en gras (Nunito Sans 700). */
  gras?: boolean;
  /** `texte` : "gris" (défaut) ou "bordeaux" ; `titre` : la couleur des mots hors `{…}` ("bordeaux" par défaut, ou "rose", "noir"). */
  couleur?: "gris" | "bordeaux" | "rose" | "noir" | `#${string}`;
  /** `titre` / `item` : resserre la police à l'horizontale (0,8 : 80 % de sa largeur), pour son titre de couverture plus étroit qu'Abril Fatface. */
  etroit?: number;
  /** `titre` / `item` : garder la casse du texte (un nom d'appli : « Calyra »). */
  casse?: "libre";
  /** Une autre de ses polices : "serif" (le titre de sa couverture), "etiquette" (ses étiquettes noires), "titre" (une pastille en capitales condensées). */
  police?: "serif" | "etiquette" | "titre" | "playfair" | "playfair-gras" | "playfair-normal" | "italique" | "script" | "nunito" | "barlow-500" | "barlow-700" | "barlow-800" | "roboto" | "semi-800" | "semi-900" | "source" | "poppins" | "pinceau" | "main" | "carnet" | "carlito" | "oswald-600" | "oswald-700" | "nunito-600" | "nunito-italique" | "nunito-italique-gras" | "source-600" | "dm-italique" | "andika-gras" | "andika" | "noto" | "noto-gras" | "noto-italique-noir" | "gelasio" | "tinos" | "tinos-gras";
  /** L'espacement des lettres, en part de la taille (ses pastilles espacées : 0,12). */
  espace?: number;
  /** Aucun retour à la ligne automatique : seulement les `\n` (ses listes à puces, une ligne par puce). */
  fixe?: boolean;
  /** Où écrire, si ce n'est pas la zone effacée (`box`) : ses petites notes inclinées, une ligne sur une pastille. */
  ecrit?: [number, number, number, number];
  /** La plus petite taille permise, en part de la taille de départ (sinon celle du type). */
  min?: number;
  /** Son papier pointillé : après l'effacement, ses points redessinés (pas en x et en y, un point de la grille, force du gris). */
  pois?: { pas: [number, number]; origine: [number, number]; force?: number };
  /** `texte` : la couleur de ses passages `**…**`, dans la même police (sinon gras bordeaux). */
  marque?: string;
  /** Un trait autour des lettres (en px), de leur couleur : ses titres au gros feutre, plus gras que la police. */
  contour?: number;
  /** Un halo flou sous ses lettres : sa couleur, son flou en px (son titre noir sur un halo brun). */
  halo?: { couleur: string; flou: number };
  /** Son surligneur sous chaque ligne, à la largeur du texte : sa couleur, ses marges gauche / droite (px), sa hauteur au-dessus et au-dessous de la ligne de base (en tailles). */
  surligneur?: { couleur: string; g: number; d: number; haut: number; bas: number };
  /** Le retrait de chaque ligne (px, aligné à gauche) : sa 2e ligne qui repart sous son numéro. */
  decalages?: number[];
  /** Effacer seulement son encre (luminance sous ce seuil, élargie de 3 px) en la bouchant depuis les pixels voisins : sa bande rose et son papier restent. */
  encre?: number;
  /** Comme `encre`, pour un texte CLAIR sur un fond foncé (son texte blanc sur un bandeau) : les pixels au-dessus de ce seuil sont bouchés depuis leurs voisins. */
  encreClaire?: number;
  /** Ses lettres sombres ET leur contour clair, bouchés d'un seul coup : [seuil sombre, seuil clair] (son titre noir détouré de blanc sur un fond texturé). */
  encreDouble?: [number, number];
  /** Une zone `efface` recouverte par son propre papier, pris à ce décalage [dx, dy] (un multiple du pas de son quadrillage). */
  depuis?: [number, number];
  /** L'effacement en fondu d'un bord à l'autre (son fond en léger dégradé). */
  lisse?: boolean;
  /** Sa pastille redessinée sous le texte (la zone effacée la couvre en entier) : sa forme, sa couleur. */
  pilule?: { box: [number, number, number, number]; couleur: string };
  /** `pastille` : la hauteur de la pastille (la sienne fait 54 px). */
  hauteur?: number;
  /** `pastille` : la couleur de la pastille (sinon son rose) ; son texte prend `couleur` si c'est un #hex. */
  fond?: `#${string}`;
  /** `titre` / `item` : la couleur et la police des mots entre `{…}` (ses titres à un mot en italique bordeaux, @tipsconlorena). */
  accent?: `#${string}`;
  police_accent?: Zone["police"];
  /** Un trait autour des seuls mots entre `{…}` (en px) : son italique plus gras que Playfair Display Italic. */
  contour_accent?: number;
  /** `calyra`, et un texte (ses petites notes manuscrites) : inclinaison en degrés. */
  rotation?: number;
  /** `titre` / `item` : l'interligne, en part de la taille (0,9 par défaut pour un titre) ; à desserrer quand
   *  les accents d'une ligne (Á, Ö) touchent la ligne du dessus ou qu'un Ș, Ț ou Ç touche celle du dessous. */
  pas?: number;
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
export type Source = { source: string; url?: string; slide?: number };
export type Post = {
  id: string;
  format: "remake";
  source: { url: string; vues: number; publie_le?: string; accroche: string };
  titre: Record<string, string>;
  legendes: Record<string, string>;
  musique: { titre: string; url: string };
  notes?: string;
  /** D'où vient chaque slide : son post, sa slide. */
  images?: Record<string, Source>;
  slides: Slide[];
  /** La qualité JPEG du rendu (88 par défaut) : à baisser pour un long post, que le dépôt tienne. */
  qualite?: number;
  type_bleo?: "full_test" | "declinaison";
  /** Le lien du post prouvé qu'il refait (pods/ROUTINE.md §4.4) : avec "type_bleo": "full_test". */
  remake_de?: string;
  parent_contenu_id?: string;
};

export function lirePost(id: string): Post {
  return JSON.parse(readFileSync(join(RACINE, "posts", `${id}.json`), "utf8")) as Post;
}
const AVEC_TEXTE = new Set(["pastille", "titre", "item", "texte"]);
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
    .replace(/[{}*]/g, "")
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
/** Le relais grec d'une police latine : serif ou sans, à sa graisse (ses polices n'ont pas le grec). */
export function relaisGrec(nom: string): string {
  const serif = /Playfair|DM Serif|Gelasio|Abril|Caslon|Bodoni/.test(nom);
  const italique = /Ital/.test(nom);
  if (/Gelasio/.test(nom)) return POLICE.grecTexteGras;
  if (serif) return italique ? POLICE.grecSerifItal : /Black|900|Abril/.test(nom) ? POLICE.grecSerifNoir : /Bold|700|DM Serif|Abril/.test(nom) ? POLICE.grecSerifGras : POLICE.grecSerif;
  if (/Condensed|Oswald/.test(nom)) return /Black|900/.test(nom) ? POLICE.grecCondNoir : /ExtraBold|800/.test(nom) ? POLICE.grecCond800 : POLICE.grecCond;
  if (/Black/.test(nom) && italique) return POLICE.grecSansNoirItal;
  if (/ExtraBold|Black|800|900/.test(nom)) return POLICE.grecSans800;
  if (/Bold|700/.test(nom)) return POLICE.grecSansGras;
  if (/SemiBold|600/.test(nom)) return POLICE.grecSans600;
  return POLICE.grecSans;
}
function police(ctx: Ctx, nom: string, taille: number, espace = 0) {
  ctx.font = `${taille}px "${nom}", "${relaisGrec(nom)}"`;
  ctx.letterSpacing = `${espace * taille}px`;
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

/** Chaque rangée de la zone reprend la couleur de ses bords (son fond crème) ; `lisse` : en fondu du bord gauche au bord droit (son fond en léger dégradé). */
function effacer(ctx: Ctx, [x, y, l, h]: Zone["box"], lisse = false) {
  const img = ctx.getImageData(x, y, l, h);
  const d = img.data;
  const lum = (p: number[]) => 0.3 * p[0] + 0.59 * p[1] + 0.11 * p[2];
  // Pour chaque rangée : la couleur de chaque bord (médiane de 4 px), et la médiane des 8.
  const rangs = [];
  for (let j = 0; j < h; j++) {
    const px: number[][] = [];
    for (const i of [0, 1, 2, 3, l - 4, l - 3, l - 2, l - 1]) {
      const k = (j * l + i) * 4;
      px.push([d[k], d[k + 1], d[k + 2]]);
    }
    const m = (ps: number[][], c: number) => ps.map((p) => p[c]).sort((a, b) => a - b)[Math.floor(ps.length / 2)];
    const med8 = [0, 1, 2].map((c) => m(px, c));
    const cg = [0, 1, 2].map((c) => m(px.slice(0, 4), c)), cd = [0, 1, 2].map((c) => m(px.slice(4), c));
    // Un bord qui touche une illustration (bien plus sombre que l'autre) ne compte pas : le fond de l'autre bord.
    const ecart = lum(cg) - lum(cd);
    const [ga, da] = ecart > 12 ? [cg, cg] : ecart < -12 ? [cd, cd] : [cg, cd];
    rangs.push({ med8, ga, da });
  }
  if (lisse) {
    // Une rangée dont les deux bords touchent un dessin (plus sombre que le fond de la zone) prend la rangée valable la plus proche.
    const fond = rangs.map((r) => Math.max(lum(r.ga), lum(r.da))).sort((a, b) => a - b)[Math.floor(h * 0.75)];
    const ok = rangs.map((r) => Math.max(lum(r.ga), lum(r.da)) >= fond - 14);
    for (let j = 0; j < h; j++) {
      if (ok[j]) continue;
      for (let e = 1; e < h; e++) {
        if (j - e >= 0 && ok[j - e]) { rangs[j] = rangs[j - e]; break; }
        if (j + e < h && ok[j + e]) { rangs[j] = rangs[j + e]; break; }
      }
    }
  }
  for (let j = 0; j < h; j++) {
    const { med8, ga, da } = rangs[j];
    for (let i = 0; i < l; i++) {
      const k = (j * l + i) * 4;
      if (lisse) {
        const t = l > 1 ? i / (l - 1) : 0;
        for (let c = 0; c < 3; c++) d[k + c] = Math.round(ga[c] * (1 - t) + da[c] * t);
      } else {
        d[k] = med8[0]; d[k + 1] = med8[1]; d[k + 2] = med8[2];
      }
    }
  }
  ctx.putImageData(img, x, y);
}

// --- Le texte : {rose}, **gras**, coupure en lignes ---------------------------

type Morceau = { t: string; marque: boolean };
function morceaux(s: string, ouvre: string, ferme: string): Morceau[] {
  const out: Morceau[] = [];
  let m = false;
  let cur = "";
  for (let i = 0; i < s.length; i++) {
    const tok = !m && s.startsWith(ouvre, i) ? ouvre : m && s.startsWith(ferme, i) ? ferme : "";
    if (tok) {
      if (cur) out.push({ t: cur, marque: m });
      cur = "";
      m = !m;
      i += tok.length - 1;
      continue;
    }
    cur += s[i];
  }
  if (cur) out.push({ t: cur, marque: m });
  return out;
}
const nu = (s: string) => s.replace(/[{}]|\*\*/g, "");
function coupe(ctx: Ctx, texte: string, max: number): string[] {
  const out: string[] = [];
  for (const para of texte.split("\n")) {
    if (!para.trim()) {
      out.push("");
      continue;
    }
    let cur = "";
    // Seulement les espaces ordinaires : l'espace insécable garde la ponctuation avec son mot.
    for (const mot of para.split(" ").filter(Boolean)) {
      const essai = cur ? `${cur} ${mot}` : mot;
      if (ctx.measureText(nu(essai)).width > max && cur) {
        out.push(cur);
        cur = mot;
      } else cur = essai;
    }
    out.push(cur);
  }
  // Une marque ouverte sur une ligne continue sur la suivante.
  const reporte = (ls: string[], o: string, f: string) => {
    let ouvert = false;
    return ls.map((l) => {
      const r = (ouvert ? o : "") + l;
      let k = 0;
      while (k < l.length) {
        if (!ouvert && l.startsWith(o, k)) { ouvert = true; k += o.length; }
        else if (ouvert && l.startsWith(f, k)) { ouvert = false; k += f.length; }
        else k++;
      }
      return ouvert ? `${r}${f}` : r;
    });
  };
  return reporte(reporte(out, "{", "}"), "**", "**");
}
function ajuste(ctx: Ctx, st: Style, texte: string, depart: number, l: number, h: number, ou: string, police_ = st.police, etroit = 1, fixe = false): { taille: number; lignes: string[] } {
  // Un texte resserré à l'horizontale (`etroit`) tient dans une ligne 1/etroit fois plus large.
  const lt = l / etroit;
  for (let t = depart; t >= depart * st.min; t -= Math.max(0.5, depart * 0.015)) {
    police(ctx, police_, t, st.espace);
    const ls = fixe ? texte.split("\n") : coupe(ctx, texte, lt);
    if (!ls.some((x) => ctx.measureText(nu(x)).width > lt) && ls.length <= st.lignes && (ls.length - 1) * t * st.pas + t * 0.95 <= h) return { taille: t, lignes: ls };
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
  efface(262, 500, 116, 24);
  ecrit(t.mois, 320, 518, 17, POLICE.gras, "#2A2A2A", true, 150);
  efface(150, 539, 340, 22);
  const xs = [172, 221, 271, 320, 370, 420, 469];
  t.jours.forEach((j, i) => ecrit(j, xs[i], 555, 16.5, POLICE.gras, "#2A2A2A", true, 46));
  efface(280, 742, 76, 20);
  ecrit(t.calories, 317, 757, 15, POLICE.appli, "#5B5B5B", true, 110);
  efface(173, 872, 72, 22);
  ecrit(t.proteines, 174, 889, 14.5, POLICE.appli, "#5B5B5B", false, 92);
  efface(305, 872, 52, 22);
  ecrit(t.lipides, 306, 889, 14.5, POLICE.appli, "#5B5B5B", false, 80);
  efface(423, 872, 62, 22);
  ecrit(t.glucides, 424, 889, 14.5, POLICE.appli, "#5B5B5B", false, 80);
  efface(134, 1005, 160, 22);
  ecrit(t.micronutriments, 136, 1022, 17.5, POLICE.gras, "#1E1E1E", false, 250);
  efface(418, 1006, 58, 18);
  ecrit(t.voir_tout, 446, 1020, 12.5, POLICE.appli, "#6A6A6A", true, 54);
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
  ctx.shadowColor = "rgba(60,30,40,0.22)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 18;
  ctx.drawImage(cap, CAP.x, CAP.y, CAP.l, CAP.h, -w / 2, -hh / 2, w, hh);
  ctx.restore();
}

/** Son petit cœur au trait (« ♡ »), posé sur la ligne de base ; rend la place qu'il prend. */
function coeur(ctx: Ctx, x: number, base: number, taille: number, couleur: string): number {
  const w = taille * 0.72;
  const cx = x + w / 2 + taille * 0.04;
  const cy = base - taille * 0.3;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy + 0.42 * w);
  ctx.bezierCurveTo(cx - 0.62 * w, cy, cx - 0.42 * w, cy - 0.58 * w, cx, cy - 0.22 * w);
  ctx.bezierCurveTo(cx + 0.42 * w, cy - 0.58 * w, cx + 0.62 * w, cy, cx, cy + 0.42 * w);
  ctx.closePath();
  ctx.strokeStyle = couleur;
  ctx.lineWidth = Math.max(1.5, taille * 0.065);
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.restore();
  return w + taille * 0.08;
}

/** Son encre bouchée : les pixels sombres (et 3 px autour) remplis par diffusion depuis leurs voisins clairs. */
function boucher(ctx: Ctx, [x, y, l, h]: Zone["box"], seuil: number, claire = false, haut = 0) {
  const img = ctx.getImageData(x, y, l, h);
  const d = img.data;
  const m = new Uint8Array(l * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < l; i++) {
    const k = (j * l + i) * 4;
    const lu = 0.3 * d[k] + 0.59 * d[k + 1] + 0.11 * d[k + 2];
    // Texte clair : son blanc a plus de bleu que le crème du papier (b − v > −6), le crème autour du pinceau reste.
    if (haut ? lu < seuil || lu > haut : claire ? lu > seuil && d[k + 2] - d[k + 1] > -6 : lu < seuil)
      for (let dj = -3; dj <= 3; dj++) for (let di = -3; di <= 3; di++) {
        const ii = i + di, jj = j + dj;
        if (ii >= 0 && jj >= 0 && ii < l && jj < h) m[jj * l + ii] = 1;
      }
  }
  // Les pixels bouchés prennent d'abord la moyenne de leurs voisins connus, de proche en proche, puis on lisse.
  const f = Float32Array.from(d);
  const connu = Uint8Array.from(m, (v) => 1 - v);
  for (let passe = 0; passe < 400; passe++) {
    let reste = 0;
    const nouveaux: number[] = [];
    for (let j = 0; j < h; j++) for (let i = 0; i < l; i++) {
      const p = j * l + i;
      if (connu[p]) continue;
      let r = 0, g = 0, b = 0, c = 0;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
        const ii = i + di, jj = j + dj;
        if (ii < 0 || jj < 0 || ii >= l || jj >= h || !connu[jj * l + ii]) continue;
        const q = (jj * l + ii) * 4; r += f[q]; g += f[q + 1]; b += f[q + 2]; c++;
      }
      if (c >= 2) { const q = p * 4; f[q] = r / c; f[q + 1] = g / c; f[q + 2] = b / c; nouveaux.push(p); } else reste++;
    }
    for (const p of nouveaux) connu[p] = 1;
    if (!reste) break;
  }
  for (let it = 0; it < 30; it++)
    for (let j = 1; j < h - 1; j++) for (let i = 1; i < l - 1; i++) {
      const p = j * l + i;
      if (!m[p]) continue;
      for (let c = 0; c < 3; c++) f[p * 4 + c] = (f[(p - 1) * 4 + c] + f[(p + 1) * 4 + c] + f[(p - l) * 4 + c] + f[(p + l) * 4 + c]) / 4;
    }
  for (let p = 0; p < l * h; p++) if (m[p]) for (let c = 0; c < 3; c++) d[p * 4 + c] = Math.round(f[p * 4 + c]);
  ctx.putImageData(img, x, y);
}

/** Ses points de carnet, redessinés sur la zone effacée : un point gris flou à chaque nœud de sa grille. */
function pointiller(ctx: Ctx, [x, y, l, h]: Zone["box"], p: NonNullable<Zone["pois"]>) {
  const img = ctx.getImageData(x, y, l, h);
  const d = img.data;
  const [px, py] = p.pas;
  const force = p.force ?? 34;
  const s2 = 2 * 1.25 * 1.25;
  const i0 = Math.ceil((x - 3 - p.origine[0]) / px), j0 = Math.ceil((y - 3 - p.origine[1]) / py);
  for (let gj = j0; p.origine[1] + gj * py < y + h + 3; gj++)
    for (let gi = i0; p.origine[0] + gi * px < x + l + 3; gi++) {
      const cx = p.origine[0] + gi * px - x, cy = p.origine[1] + gj * py - y;
      for (let yy = Math.floor(cy - 3); yy <= Math.ceil(cy + 3); yy++)
        for (let xx = Math.floor(cx - 3); xx <= Math.ceil(cx + 3); xx++) {
          if (xx < 0 || yy < 0 || xx >= l || yy >= h) continue;
          const a = force * Math.exp(-((xx - cx) ** 2 + (yy - cy) ** 2) / s2);
          const k = (yy * l + xx) * 4;
          for (let c = 0; c < 3; c++) d[k + c] = Math.max(0, d[k + c] - a);
        }
    }
  ctx.putImageData(img, x, y);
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

// ---------------------------------------------------------------------------

export async function rendreSlide(post: Post, s: Slide, langue: string): Promise<Buffer> {
  const n = post.slides.indexOf(s) + 1;
  const ou = `${post.id} ${langue} #${n}`;
  const src = await image(s.image);
  if (src.width !== L || (src.height !== H && src.height !== H_916)) throw new Error(`${ou} : ${s.image} fait ${src.width} × ${src.height}, attendu ${L} × ${H} ou ${L} × ${H_916} (npm run source les y ramène)`);
  const HS = src.height;
  const c = createCanvas(L, HS);
  const ctx = c.getContext("2d");
  ctx.drawImage(src, 0, 0);
  const t = textes(s, langue) ?? {};
  for (const z of s.zones) {
    let [x, y, l, h] = z.box;
    if (x < 0 || y < 0 || x + l > L || y + h > HS) throw new Error(`${ou} : la zone ${z.id} sort de la slide`);
    if (z.type === "flou") {
      flouter(ctx, z.box);
      continue;
    }
    if (z.type === "calyra") {
      if (!carteComplete(t.carte)) throw new Error(`${ou} : la capture de Calyra sans ses libellés (carte)`);
      await caseCalyra(ctx, z.box, t.carte!, z.rotation ?? 0);
      continue;
    }
    if (z.depuis) {
      const [dx, dy] = z.depuis;
      ctx.putImageData(ctx.getImageData(x + dx, y + dy, l, h), x, y);
      if (z.type === "efface") continue;
    }
    if (z.encreDouble) boucher(ctx, z.box, z.encreDouble[0], false, z.encreDouble[1]);
    else if (z.encreClaire) boucher(ctx, z.box, z.encreClaire, true);
    else if (z.encre) boucher(ctx, z.box, z.encre);
    else effacer(ctx, z.box, z.lisse);
    if (z.pois) pointiller(ctx, z.box, z.pois);
    if (z.type === "efface") continue;
    if (z.pilule) {
      // Ses pastilles aux bords flous : le rose posé deux fois, la seconde adoucie.
      const [px, py, pl, ph] = z.pilule.box;
      ctx.save();
      ctx.fillStyle = z.pilule.couleur;
      ctx.shadowColor = z.pilule.couleur;
      ctx.shadowBlur = 4;
      rectArrondi(ctx, px, py, pl, ph, ph / 2);
      ctx.fill();
      ctx.restore();
    }
    let texte = t[z.id];
    if (typeof texte !== "string" || !texte.trim()) throw new Error(`${ou} : texte manquant pour la zone ${z.id}`);
    const st = { ...STYLE[z.type], ...(z.pas ? { pas: z.pas } : {}), ...(z.espace !== undefined ? { espace: z.espace } : {}), ...(z.fixe ? { lignes: 20 } : {}), ...(z.min ? { min: z.min } : {}) };
    if (st.majuscules && z.casse !== "libre") texte = texte.toLocaleUpperCase(langue);
    const AUTRES: Record<string, string> = { serif: POLICE.serif, etiquette: POLICE.etiquette, titre: POLICE.titre, playfair: POLICE.playfair, "playfair-gras": POLICE.playfairGras, "playfair-normal": POLICE.playfairNormal, italique: POLICE.italique, script: POLICE.script, "barlow-500": POLICE.barlow500, "barlow-700": POLICE.barlow700, "barlow-800": POLICE.barlow800, roboto: POLICE.roboto, "semi-800": POLICE.semi800, "semi-900": POLICE.semi900, source: z.gras ? POLICE.sourceGras : POLICE.source, poppins: POLICE.poppins, pinceau: POLICE.pinceau, main: POLICE.main, carnet: POLICE.carnet, carlito: z.gras ? POLICE.carlitoGras : POLICE.carlito, nunito: z.gras ? POLICE.gras : POLICE.texte, "oswald-600": POLICE.oswald600, "oswald-700": POLICE.oswald700, "nunito-600": z.gras ? POLICE.gras : POLICE.nunito600, "nunito-italique": POLICE.nunitoItal, "nunito-italique-gras": POLICE.nunitoItalGras, "source-600": z.gras ? POLICE.sourceGras : POLICE.source600, "dm-italique": POLICE.dmItal, "andika-gras": POLICE.andikaGras, andika: POLICE.andika, noto: z.gras ? POLICE.notoGras : POLICE.noto, "noto-gras": POLICE.notoGras, "noto-italique-noir": POLICE.notoItalNoir, gelasio: POLICE.gelasio, tinos: z.gras ? POLICE.tinosGras : POLICE.tinos, "tinos-gras": POLICE.tinosGras };
    const nomPolice = z.police ? AUTRES[z.police] : z.type === "texte" && z.gras ? POLICE.gras : st.police;
    if (z.type === "pastille") {
      // Sa pastille rose, redessinée à la largeur du texte, calée à gauche.
      const ph = z.hauteur ?? 54;
      const stp = z.police ? { ...st, espace: 0 } : st;
      const r = ajuste(ctx, stp, texte, z.taille ?? st.taille, l - 56, ph, `${ou} ${z.id}`, nomPolice);
      police(ctx, nomPolice, r.taille, stp.espace);
      const tw = ctx.measureText(r.lignes[0]).width - stp.espace * r.taille;
      const pw = tw + 56;
      const py = y + (h - ph) / 2;
      const px = z.align === "centre" ? x + (l - pw) / 2 : z.align === "droite" ? x + l - pw : x;
      rectArrondi(ctx, px, py, pw, ph, ph / 2);
      ctx.fillStyle = z.fond ?? C.pastille;
      ctx.fill();
      ctx.fillStyle = z.couleur?.startsWith("#") ? z.couleur : C.bordeaux;
      ctx.fillText(r.lignes[0], px + 28, py + ph / 2 + r.taille * 0.36);
      ctx.letterSpacing = "0px";
      continue;
    }
    const k = z.etroit ?? 1;
    [x, y, l, h] = z.ecrit ?? z.box;
    const r = ajuste(ctx, st, texte, z.taille ?? st.taille, l, h, `${ou} ${z.id}`, nomPolice, k, z.fixe);
    if (z.rotation) {
      ctx.save();
      ctx.translate(x + l / 2, y + h / 2);
      ctx.rotate((z.rotation * Math.PI) / 180);
      ctx.translate(-(x + l / 2), -(y + h / 2));
    }
    police(ctx, nomPolice, r.taille, st.espace);
    const pasL = r.taille * st.pas;
    const hautLettre = z.type === "texte" ? 0.74 : 0.7;
    const bloc = (r.lignes.length - 1) * pasL + r.taille * (z.type === "texte" ? 0.95 : hautLettre);
    const vertical = z.vertical ?? (z.type === "texte" ? "haut" : "centre");
    const haut = vertical === "haut" ? y : vertical === "bas" ? y + h - bloc : y + (h - bloc) / 2;
    const base0 = haut + r.taille * hautLettre;
    const base = z.couleur?.startsWith("#") ? z.couleur : z.couleur === "noir" ? C.noir : z.type === "titre" ? (z.couleur === "rose" ? C.rose : C.bordeaux) : z.type === "item" ? C.bordeaux : z.couleur === "bordeaux" ? C.bordeaux : C.gris;
    for (const [i, ln] of r.lignes.entries()) {
      const largeur = ctx.measureText(nu(ln)).width * k;
      let lx = z.align === "centre" ? x + (l - largeur) / 2 : z.align === "droite" ? x + l - largeur : x;
      if (z.decalages && z.align !== "centre" && z.align !== "droite") lx += z.decalages[i] ?? 0;
      const ly = base0 + i * pasL;
      if (z.surligneur) {
        const sl = z.surligneur;
        ctx.save();
        ctx.fillStyle = sl.couleur;
        ctx.fillRect(lx - sl.g, ly - r.taille * sl.haut, largeur + sl.g + sl.d, r.taille * (sl.haut + sl.bas));
        ctx.restore();
      }
      // `{…}` : l'autre couleur du titre ; `**…**` : en gras bordeaux dans un texte.
      const parts = z.type === "texte" ? morceaux(ln.replace(/[{}]/g, ""), "**", "**") : morceaux(ln.replace(/\*\*/g, ""), "{", "}");
      for (const p of parts) {
        if (z.type === "texte") police(ctx, p.marque && !z.marque ? (z.police === "source" ? POLICE.sourceGras : z.police === "playfair-normal" ? POLICE.playfairGras : z.police === "andika" ? POLICE.andikaGras : z.police === "noto" ? POLICE.notoGras : POLICE.gras) : nomPolice, r.taille, st.espace);
        else police(ctx, p.marque && z.police_accent ? AUTRES[z.police_accent] : nomPolice, r.taille, st.espace);
        ctx.fillStyle = p.marque ? (z.type === "texte" ? z.marque ?? C.bordeaux : z.accent ?? (base === C.rose ? C.bordeaux : C.rose)) : base;
        // « ♡ » : son petit cœur au trait, dessiné (aucune de ses polices ne l'a).
        for (const [j, bout] of p.t.split("♡").entries()) {
          if (j > 0) lx += coeur(ctx, lx, ly, r.taille, ctx.fillStyle as string);
          if (!bout) continue;
          ctx.shadowColor = z.halo ? z.halo.couleur : "transparent";
          ctx.shadowBlur = z.halo ? z.halo.flou : 0;
          const trait = p.marque && z.type !== "texte" && z.contour_accent ? z.contour_accent : z.contour;
          if (trait) {
            ctx.lineWidth = trait;
            ctx.lineJoin = "round";
            ctx.strokeStyle = ctx.fillStyle;
          }
          if (k !== 1) {
            ctx.save();
            ctx.translate(lx, ly);
            ctx.scale(k, 1);
            ctx.fillText(bout, 0, 0);
            if (trait) ctx.strokeText(bout, 0, 0);
            ctx.restore();
          } else {
            ctx.fillText(bout, lx, ly);
            if (trait) ctx.strokeText(bout, lx, ly);
          }
          lx += ctx.measureText(bout).width * k;
        }
      }
    }
    if (z.rotation) ctx.restore();
    ctx.shadowColor = "transparent";
    ctx.shadowBlur = 0;
    ctx.letterSpacing = "0px";
  }
  // Qualité 88 ; un long post (14 slides × 7 langues) en demande moins (`qualite`) : la fonction `pods`
  // refuse un corps trop lourd (HTTP 546, vers 30 Mo).
  return retirerMetadonnees(c.toBuffer("image/jpeg", post.qualite ?? 88));
}
