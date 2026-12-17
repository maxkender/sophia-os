// Le rendu des slides du podz 63 (@dailyfitfoodies) : SES listes santé, au pixel près.
//
// Ses slides sont en 3:4 (960 × 1280), reprises en 1080 × 1440 par `npm run source`.
// Toutes ont son fond menthe à nuages et étoiles, un texte noir en haut et une
// illustration en bas :
//   - la couverture : le titre en serif noir très gras (« Signs of Bloating ») et
//     un sous-titre en italique bleu canard (« (not belly fat) ») ;
//   - un point : le numéro espacé (« 01 »), le titre en capitales grasses
//     (« STOMACH FEELS TIGHT »), puis une ou deux phrases en serif espacé.
// Une slide du post :
//   - `image` : SA slide (images/source/<son post>/<n>.jpg) ;
//   - `effacer` / `fond` : son texte noir retiré sans IA (`npm run fond`, la
//     retouche FSR d'OpenCV), le rendu part du fond ;
//   - `texte` : son texte réécrit dans chaque langue, à son style, à partir de
//     `haut` (le haut de son texte) et sans descendre sous `bas` (le haut de son
//     illustration) : la taille baisse d'elle-même si une langue est plus longue ;
//   - `calyra` : LA slide Calyra (une seule, au milieu) : un point ajouté à sa
//     liste, la vraie carte « calories et macros » de l'appli (sa capture,
//     libellés traduits) à la place de son illustration, la colonne glucides
//     entourée.
// Aucune image générée : ses slides et la vraie capture de Calyra.

import { createCanvas, GlobalFonts, loadImage, type SKRSContext2D } from "@napi-rs/canvas";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";

export const RACINE = join(import.meta.dirname, "..");
export const L = 1080;
export const H = 1440;

const P = (f: string) => join(RACINE, "polices", f);
GlobalFonts.registerFromPath(P("NotoSerifDisplay-ExtraBold.ttf"), "Titre");
GlobalFonts.registerFromPath(P("NotoSerifDisplay-ExtraBoldItalic.ttf"), "TitreItalique");
GlobalFonts.registerFromPath(P("Commissioner-Bold.ttf"), "Point");
GlobalFonts.registerFromPath(P("Vollkorn-Regular.ttf"), "Phrase");
GlobalFonts.registerFromPath(P("OpenSans-400.ttf"), "PhraseSans");
// @fit.zone86 (2e compte modèle, 11/12) : Jost (sa Futura), PT Sans Narrow, Caveat Brush ; le grec en Didact Gothic et Roboto Condensed (repli glyphe par glyphe).
GlobalFonts.registerFromPath(P("Jost-500.ttf"), "Jost");
GlobalFonts.registerFromPath(P("Jost-400.ttf"), "JostFin");
GlobalFonts.registerFromPath(P("Jost-600.ttf"), "JostGras");
GlobalFonts.registerFromPath(P("DidactGothic-Regular.ttf"), "Didact");
GlobalFonts.registerFromPath(P("PTSansNarrow-Bold.ttf"), "EtroitGras");
GlobalFonts.registerFromPath(P("PTSansNarrow-Regular.ttf"), "Etroit");
GlobalFonts.registerFromPath(P("RobotoCondensed-700.ttf"), "RobotoEtroitGras");
GlobalFonts.registerFromPath(P("RobotoCondensed-400.ttf"), "RobotoEtroit");
GlobalFonts.registerFromPath(P("CaveatBrush-400.ttf"), "Pinceau");
GlobalFonts.registerFromPath(P("Itim-Regular.ttf"), "Itim");
GlobalFonts.registerFromPath(P("Andika-Regular.ttf"), "Andika");
GlobalFonts.registerFromPath(P("OpenSans-700.ttf"), "OpenGras");
GlobalFonts.registerFromPath(P("SourceSans3-700.ttf"), "SourceGras");
GlobalFonts.registerFromPath(P("PatrickHand-Regular.ttf"), "Main");
GlobalFonts.registerFromPath(P("AllertaStencil-Regular.ttf"), "Pochoir");
GlobalFonts.registerFromPath(P("SairaStencilOne-Regular.ttf"), "PochoirCarre");
GlobalFonts.registerFromPath(P("JollyLodger-Regular.ttf"), "Encre");
GlobalFonts.registerFromPath(P("AmaticSC-Bold.ttf"), "Amatic");
GlobalFonts.registerFromPath(P("Oswald-600.ttf"), "Oswald");
GlobalFonts.registerFromPath(P("ZillaSlab-Bold.ttf"), "Zilla");
GlobalFonts.registerFromPath(P("Questrial-Regular.ttf"), "Questrial");
GlobalFonts.registerFromPath(P("Bangers-Regular.ttf"), "BD");
GlobalFonts.registerFromPath(P("MountainsofChristmas-Bold.ttf"), "Plume");
GlobalFonts.registerFromPath(P("Inter-500.ttf"), "Carte");
GlobalFonts.registerFromPath(P("Inter-700.ttf"), "CarteGras");

const NOIR = "#141414";
const CANARD = "#145F6E";
const CAPTURE_CALYRA = "assets/calyra/capture-accueil.png";
const LOGO_CALYRA = "assets/calyra/logo.png";

type ParLangue = Record<string, string>;
/** Sa mise en page quand un post s'écarte de df-001 (tailles et écarts relevés sur SES slides, en px sur 1080 × 1440). */
export type MiseCouverture = { taille?: number; largeur?: number; taille_sous?: number; largeur_sous?: number; /** Le pas des lignes du titre, en fraction de sa taille (df-001 : 0.86). */ /** Son sous-titre tient sur une ligne (la taille baisse plutôt). */ sous_une_ligne?: boolean; /** Son sous-titre droit, gras, bleu marine (« 5 Common Reasons ») au lieu de l'italique bleu canard. */ sous_droit?: boolean; /** Son approche serrée, en fraction de la taille (« What causes bloating? » : -0.03). */ approche?: number; pas?: number; /** L'écart titre → sous-titre, en fraction de la taille du sous-titre (df-001 : 0.25). */ ecart_sous?: number };
export type MisePoint = {
  /** Du haut du numéro au haut du titre (df-001 : 138). */
  titre_haut?: number;
  taille_titre?: number;
  /** Le pas des lignes du titre, en fraction de sa taille (df-001 : 1.05). */
  pas_titre?: number;
  /** « sans » : sa phrase en sans-serif (Open Sans), sans espacement. */
  police?: "serif" | "sans";
  taille_phrase?: number;
  /** De la dernière ligne du titre à la première de la phrase (lignes de base). */
  ecart_phrase?: number;
  pas_phrase?: number;
  largeur_phrase?: number;
  /** La largeur où son titre passe à la ligne (df-001 : 820). */
  largeur_titre?: number;
};
/** Un bloc de SON texte, là où il était (style « blocs », @fit.zone86) : son rectangle [x, y, l, h] (y = le haut de ses lettres), sa police, sa taille, sa couleur. */
export type Bloc = {
  zone: [number, number, number, number];
  police: "jost" | "etroit" | "etroit_gras" | "pinceau" | "itim" | "andika" | "source_gras" | "jost_fin" | "jost_gras" | "open" | "main" | "pochoir" | "pochoir_carre" | "encre" | "amatic" | "oswald" | "zilla" | "questrial" | "bd" | "plume";
  /** Une autre police pour une langue que la sienne n'écrit pas (ses lettres grecques, ș ț roumains…). */
  police_lg?: Record<string, Bloc["police"]>;
  taille: number;
  couleur: string;
  align?: "center" | "left";
  /** Le pas des lignes, en fraction de la taille (1.2 par défaut). */
  pas?: number;
  /** Son surlignage (un aplat derrière chaque ligne, « Here are some ideas >>> ») : couleur, marge en px. */
  surligne?: [string, number];
  /** Son ombre décalée (la couverture « Gaining weight? ») : dx, dy, couleur. */
  ombre?: [number, number, string];
  /** Jusqu'où le bloc peut s'élargir (centré) dans une langue plus longue, avant que sa taille baisse : pas de mot seul sur une ligne. */
  largeur_max?: number;
  /** Ancrage vertical dans sa zone : en haut (défaut) ou centré. */
  vertical?: "haut" | "centre";
  texte: ParLangue;
};
/** Une ligne de SA liste (@fit.zone86) : sa ligne de base, et son icône (découpée dans SA slide) qui suit la fin du texte traduit. */
export type Ligne = { y: number; texte: ParLangue; icone?: [number, number, number, number]; ecart?: number };
/** Sa liste : le texte à gauche à partir de x, une taille commune qui baisse d'elle-même pour que la ligne la plus longue (icône comprise) tienne avant xmax. */
export type Liste = { style: "liste"; x: number; xmax: number; taille: number; couleur: string; police: Bloc["police"]; lignes: Ligne[]; blocs?: Bloc[] };
export type Texte =
  | Liste
  | { style: "blocs"; blocs: Bloc[] }
  | { style: "couverture"; haut?: number; bas?: number; titre: ParLangue; sous_titre?: ParLangue; mise?: MiseCouverture }
  | { style: "point"; haut: number; bas: number; numero: string; titre: ParLangue; /** Absente quand son point n'a qu'un titre (« Signs your Belly isn't Fat »). */ phrase?: ParLangue; mise?: MisePoint };
/** Les libellés de la carte Calyra, dans la langue du compte. */
export type Carte = { calories: string; proteines: string; lipides: string; glucides: string };
export type Slide = {
  image: string;
  fond?: string;
  /** Pour `npm run fond` : les rectangles où retirer son texte sombre ([x, y, l, h] sur 1080 × 1440), le seuil de clarté, et `tout` pour retirer TOUT le rectangle (une illustration). */
  effacer?: { zones: [number, number, number, number][]; seuil?: number; dilate?: number; tout?: [number, number, number, number][]; vide?: boolean; /** Des rectangles retouchés EN ENTIER (FSR) : ses icônes sur son fond uni. */ rects?: [number, number, number, number][]; /** Des rectangles remplis de la couleur de SON fond quand il est parfaitement uni. */ aplat?: [number, number, number, number][]; /** Des rectangles retouchés par TELEA (OpenCV, rapide, sans modèle appris) : une illustration sous la carte Calyra. */ telea?: [number, number, number, number][] };
  texte?: Texte;
  /** La slide Calyra : la carte (x, y de son coin, largeur), ses libellés par langue. */
  calyra?: { x: number; y: number; largeur: number; carte: Record<string, Carte> };
};
export type Source = { source: string; url?: string; slide?: number };
export type Post = {
  id: string;
  format: "remake";
  source: { url: string; vues: number; publie_le?: string; accroche: string };
  type_bleo?: "full_test" | "declinaison";
  parent_contenu_id?: string;
  remake_de?: string;
  titre: ParLangue;
  legendes: ParLangue;
  musique: { titre: string; url: string | null };
  images?: Record<string, Source>;
  notes?: string;
  slides: Slide[];
};

export function lirePost(id: string): Post {
  return JSON.parse(readFileSync(join(RACINE, "posts", `${id}.json`), "utf8")) as Post;
}
export const estSlideApp = (s: Slide) => !!s.calyra;
/** Tout le texte d'une slide dans une langue (pour les contrôles de la livraison). */
export function textesSlide(s: Slide, langue: string): string {
  const t = s.texte;
  if (!t) return "";
  if (t.style === "blocs") return t.blocs.map((b) => b.texte[langue] ?? "").filter(Boolean).join("\n");
  if (t.style === "liste") return [...t.lignes.map((l) => l.texte[langue] ?? ""), ...(t.blocs ?? []).map((b) => b.texte[langue] ?? "")].filter(Boolean).join("\n");
  return t.style === "couverture"
    ? [t.titre[langue], t.sous_titre?.[langue]].filter(Boolean).join("\n")
    : [t.titre[langue], t.phrase?.[langue]].filter(Boolean).join("\n");
}
function slideComplete(s: Slide, l: string): boolean {
  const t = s.texte;
  if (t?.style === "blocs") return t.blocs.every((b) => !!b.texte[l]?.trim()) && (!s.calyra || !!s.calyra.carte[l]);
  if (t?.style === "liste") return t.lignes.every((x) => !!x.texte[l]?.trim()) && (t.blocs ?? []).every((b) => !!b.texte[l]?.trim()) && (!s.calyra || !!s.calyra.carte[l]);
  if (t && !t.titre[l]?.trim()) return false;
  if (t?.style === "couverture" && t.sous_titre && !t.sous_titre[l]?.trim()) return false;
  if (t?.style === "point" && t.phrase && !t.phrase[l]?.trim()) return false;
  if (s.calyra && !s.calyra.carte[l]) return false;
  return true;
}
/** Les langues où le titre, la légende et chaque texte sont écrits. */
export function languesCompletes(post: Post): string[] {
  return Object.keys(post.titre).filter((l) => post.titre[l]?.trim() && post.legendes[l]?.trim() && post.slides.every((s) => slideComplete(s, l)));
}

const loc = (langue: string) => (langue === "pt-BR" ? "pt" : langue.slice(0, 2));
const capitales = (s: string, langue: string) => {
  if (langue !== "el") return s.toLocaleUpperCase(loc(langue));
  // Le grec en capitales ne porte pas d'accent (le tréma reste), sauf la conjonction « Ή ».
  return s
    .replace(/(^|\s)[ήΉ](?=\s)/g, "$1\u0000")
    .toLocaleUpperCase("el")
    .normalize("NFD")
    .replace(/\u0301/g, "")
    .normalize("NFC")
    .replace(/\u0000/g, "Ή");
};

function lignes(ctx: SKRSContext2D, texte: string, largeur: number): string[] {
  const sortie: string[] = [];
  for (const para of texte.split("\n")) {
    let ligne = "";
    for (const mot of para.split(/\s+/).filter(Boolean)) {
      const essai = ligne ? `${ligne} ${mot}` : mot;
      if (ctx.measureText(essai).width > largeur && ligne) {
        sortie.push(ligne);
        ligne = mot;
      } else ligne = essai;
    }
    sortie.push(ligne);
  }
  return sortie;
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

/** Sa couverture : le titre serif noir, le sous-titre italique bleu canard, centrés. */
function couverture(ctx: SKRSContext2D, t: Extract<Texte, { style: "couverture" }>, langue: string) {
  const haut = t.haut ?? 268;
  const bas = t.bas ?? 600;
  const titre = t.titre[langue];
  const sous = t.sous_titre?.[langue];
  const m = t.mise ?? {};
  for (let k = 1; k > 0.5; k -= 0.03) {
    const tt = (m.taille ?? 118) * k;
    const ts = (m.taille_sous ?? 70) * k;
    const polS = m.sous_droit ? "Titre" : "TitreItalique";
    ctx.letterSpacing = `${tt * (m.approche ?? 0)}px`;
    ctx.font = `${tt}px Titre`;
    const lt = lignes(ctx, titre, m.largeur ?? 640);
    ctx.letterSpacing = "0px";
    ctx.font = `${ts}px ${polS}`;
    const ls = sous ? lignes(ctx, sous, m.largeur_sous ?? 880) : [];
    const pasT = tt * (m.pas ?? 0.86);
    const pasS = ts * 1.08;
    const ecS = ts * (m.ecart_sous ?? 0.25);
    const hauteur = tt * 0.72 + (lt.length - 1) * pasT + (ls.length ? ecS + ls.length * pasS : 0);
    ctx.letterSpacing = `${tt * (m.approche ?? 0)}px`;
    const plusLarge = Math.max(...lt.map((l) => (ctx.font = `${tt}px Titre`, ctx.measureText(l).width)));
    ctx.letterSpacing = "0px";
    if (haut + hauteur > bas || plusLarge > Math.max(760, (m.largeur ?? 640) + 120) || (m.sous_une_ligne && ls.length > 1)) continue;
    ctx.textAlign = "center";
    ctx.fillStyle = NOIR;
    ctx.font = `${tt}px Titre`;
    ctx.letterSpacing = `${tt * (m.approche ?? 0)}px`;
    let y = haut + tt * 0.72;
    for (const l of lt) (ctx.fillText(l, L / 2, y), (y += pasT));
    y += -pasT + ecS + pasS;
    ctx.letterSpacing = "0px";
    ctx.fillStyle = m.sous_droit ? "#1A3759" : CANARD;
    ctx.font = `${ts}px ${polS}`;
    for (const l of ls) (ctx.fillText(l, L / 2, y), (y += pasS));
    return;
  }
  throw new Error(`${langue} : le titre de la couverture ne tient pas`);
}

/** Un point : le numéro espacé, le titre en capitales grasses, la phrase en serif espacé. */
function point(ctx: SKRSContext2D, t: Extract<Texte, { style: "point" }>, langue: string) {
  const titre = capitales(t.titre[langue], langue);
  const phrase = t.phrase?.[langue] ?? "";
  const m = t.mise ?? {};
  const sans = m.police === "sans";
  const policeP = sans ? "PhraseSans, Andika" : "Phrase";
  const espP = sans ? 0 : 0.06;
  for (let k = 1; k > 0.55; k -= 0.03) {
    const tn = 62, tt = (m.taille_titre ?? 92) * k, tp = (m.taille_phrase ?? 44) * Math.max(k, 0.8);
    ctx.font = `${tt}px Point`;
    ctx.letterSpacing = `${tt * 0.03}px`;
    const lt = lignes(ctx, titre, m.largeur_titre ?? 820);
    ctx.font = `${tp}px ${policeP}`;
    ctx.letterSpacing = `${tp * espP}px`;
    // Une puce (« • ») commence une liste : ses lignes alignées à gauche, en bloc centré sous l'intro.
    const paras = phrase.split("\n");
    const intro = paras.filter((p) => !p.startsWith("•")).join("\n");
    const puces = paras.filter((p) => p.startsWith("•"));
    const lp = intro ? lignes(ctx, intro, m.largeur_phrase ?? 800) : [];
    const pasT = tt * (m.pas_titre ?? 1.05);
    const pasP = m.pas_phrase ? m.pas_phrase * Math.max(k, 0.8) : tp * 1.64;
    // Hauteurs relevées sur les siennes : le numéro (54 px de haut), 84 px, le titre (69 px par ligne, 97 px de pas), 61 px, la phrase (72 px de pas).
    const yTitre = t.haut + 54 + ((m.titre_haut ?? 138) - 54) + tt * 0.75;
    const yPhrase = yTitre + (lt.length - 1) * pasT + (m.ecart_phrase !== undefined ? m.ecart_phrase * k : 61 * k + tp * 0.95);
    const nb = lp.length + puces.length;
    const fin = nb ? yPhrase + (nb - 1) * pasP + tp * 0.3 : yTitre + (lt.length - 1) * pasT + tt * 0.05;
    if (fin > t.bas) continue;
    ctx.textAlign = "center";
    ctx.fillStyle = NOIR;
    ctx.font = `${tn}px Point`;
    ctx.letterSpacing = `${tn * 0.12}px`;
    ctx.fillText(t.numero, L / 2 + tn * 0.06, t.haut + 54);
    ctx.font = `${tt}px Point`;
    ctx.letterSpacing = `${tt * 0.03}px`;
    lt.forEach((l, i) => ctx.fillText(l, L / 2, yTitre + i * pasT));
    ctx.font = `${tp}px ${policeP}`;
    ctx.letterSpacing = `${tp * espP}px`;
    ctx.fillStyle = "#1E1E1E";
    lp.forEach((l, i) => ctx.fillText(l, L / 2, yPhrase + i * pasP));
    if (puces.length) {
      // Comme les siennes : la liste part un peu en retrait du début de l'intro (ou centrée en bloc, sans intro).
      const larg = Math.max(...puces.map((p) => ctx.measureText(p).width));
      const debut = lp.length ? L / 2 - Math.max(...lp.map((l) => ctx.measureText(l).width)) / 2 + tp * 0.3 : L / 2 - larg / 2;
      const x0 = Math.min(debut, L / 2 - larg / 2);
      ctx.textAlign = "left";
      puces.forEach((p, i) => ctx.fillText(p, x0, yPhrase + (lp.length + i) * pasP));
    }
    ctx.letterSpacing = "0px";
    return;
  }
  throw new Error(`${langue} : le point « ${t.numero} » ne tient pas au-dessus de l'illustration`);
}

/** Le haut des lettres hautes (k, b, d, H) au-dessus de la ligne de base, en fraction de la taille. */
const ASC: Record<Bloc["police"], number> = { jost: 0.78, etroit: 0.71, etroit_gras: 0.72, pinceau: 0.7, itim: 0.72, andika: 0.79, source_gras: 0.71, jost_fin: 0.78, jost_gras: 0.78, open: 0.76, main: 0.71, pochoir: 0.76, pochoir_carre: 0.74, encre: 0.73, amatic: 0.76, oswald: 0.81, zilla: 0.69, questrial: 0.7, bd: 0.72, plume: 0.8 };
const POLICES: Record<Bloc["police"], string> = {
  jost: "Jost, Didact",
  etroit: "Etroit, RobotoEtroit",
  etroit_gras: "EtroitGras, RobotoEtroitGras",
  pinceau: "Pinceau, TitreItalique",
  itim: "Itim, Didact",
  andika: "Andika, Didact",
  source_gras: "SourceGras, OpenGras",
  jost_fin: "JostFin, Didact",
  jost_gras: "JostGras, Didact",
  open: "PhraseSans",
  main: "Main, Didact",
  pochoir: "Pochoir, OpenGras",
  pochoir_carre: "PochoirCarre, OpenGras",
  encre: "Encre, RobotoEtroitGras",
  amatic: "Amatic, RobotoEtroitGras",
  oswald: "Oswald, RobotoEtroitGras",
  zilla: "Zilla, OpenGras",
  questrial: "Questrial, Didact",
  bd: "BD, RobotoEtroitGras",
  plume: "Plume, RobotoEtroitGras",
};
/** Ses blocs de texte (@fit.zone86) : chacun dans sa zone, à sa taille ; la taille baisse d'elle-même si une langue est plus longue. */
function blocs(ctx: SKRSContext2D, t: Extract<Texte, { style: "blocs" }>, langue: string) {
  for (const b of t.blocs) {
    const [, y, l, h] = b.zone;
    const texte = b.texte[langue];
    const pol = b.police_lg?.[langue] ?? b.police;
    let fait = false;
    const largeurs: number[] = [];
    for (let w = l; w < (b.largeur_max ?? l); w += 40) largeurs.push(w);
    largeurs.push(b.largeur_max ?? l);
    for (let k = 1; k > 0.45 && !fait; k -= 0.03) {
      const tt = b.taille * k;
      ctx.font = `${tt}px ${POLICES[pol]}`;
      const asc = ASC[pol];
      const pas = tt * (b.pas ?? 1.2);
      // La plus petite largeur où le texte tient, sans mot court laissé seul sur une ligne ; sinon la taille baisse.
      for (const lw of largeurs) {
        const ls = lignes(ctx, texte, lw);
        if (ls.length > 1 && !texte.includes("\n") && ls.some((s) => !s.includes(" ") && s.length <= 3)) continue;
        const haut = tt * asc + (ls.length - 1) * pas + tt * 0.24;
        if (haut > h || Math.max(...ls.map((s) => ctx.measureText(s).width)) > lw + 2) continue;
        const x = b.align === "left" ? b.zone[0] : b.zone[0] + l / 2 - lw / 2;
        const y0 = (b.vertical === "centre" ? y + (h - haut) / 2 : y) + tt * asc;
        ctx.textAlign = b.align === "left" ? "left" : "center";
        let xt = b.align === "left" ? x : x + lw / 2;
        // Jamais hors de la slide : le bloc glisse pour garder 24 px de marge.
        const wmax = Math.max(...ls.map((s) => ctx.measureText(s).width));
        const g = b.align === "left" ? xt : xt - wmax / 2, dr = g + wmax, W = ctx.canvas.width;
        if (g < 24) xt += 24 - g;
        else if (dr > W - 24) xt -= dr - (W - 24);
        ls.forEach((s, i) => {
          if (b.surligne) {
            const w = ctx.measureText(s).width;
            const x0 = b.align === "left" ? xt : xt - w / 2;
            ctx.fillStyle = b.surligne[0];
            ctx.fillRect(x0 - b.surligne[1], y0 + i * pas - tt * 0.86, w + 2 * b.surligne[1], tt * 1.1);
          }
          if (b.ombre) {
            ctx.fillStyle = b.ombre[2];
            ctx.fillText(s, xt + b.ombre[0], y0 + i * pas + b.ombre[1]);
          }
          ctx.fillStyle = b.couleur;
          ctx.fillText(s, xt, y0 + i * pas);
        });
        fait = true;
        break;
      }
    }
    if (!fait) throw new Error(`${langue} : le bloc « ${texte.slice(0, 30)} » ne tient pas dans sa zone`);
  }
}

/** Sa liste : chaque ligne à sa place, son icône recollée juste après le texte traduit (ses pixels, découpés dans sa slide). */
async function liste(ctx: SKRSContext2D, t: Liste, langue: string, source: string) {
  const src = await loadImage(readFileSync(join(RACINE, source)));
  const police = POLICES[t.police];
  let k = 1;
  for (; k > 0.5; k -= 0.02) {
    ctx.font = `${t.taille * k}px ${police}`;
    const fin = Math.max(...t.lignes.map((l) => t.x + ctx.measureText(l.texte[langue]).width + (l.icone ? (l.ecart ?? 30) + l.icone[2] : 0)));
    if (fin <= t.xmax) break;
  }
  ctx.font = `${t.taille * k}px ${police}`;
  ctx.textAlign = "left";
  ctx.fillStyle = t.couleur;
  for (const l of t.lignes) {
    const w = ctx.measureText(l.texte[langue]).width;
    ctx.fillText(l.texte[langue], t.x, l.y);
    if (l.icone) {
      const [ix, iy, il, ih] = l.icone;
      ctx.drawImage(src, ix, iy, il, ih, t.x + w + (l.ecart ?? 30), iy, il, ih);
    }
  }
}

/** La carte Calyra : la vraie carte « calories et macros » de l'appli (sa capture), libellés réécrits, la colonne glucides entourée, la pastille logo. */
async function carteCalyra(ctx: SKRSContext2D, c: NonNullable<Slide["calyra"]>, langue: string) {
  const t = c.carte[langue];
  const cap = await loadImage(readFileSync(join(RACINE, CAPTURE_CALYRA)));
  // La carte flottante de la capture (648 × 1400) : x 86-546, y 652-966.
  const cx = 86, cy = 652, cl = 460, ch = 314;
  const k = c.largeur / cl;
  const l = cl * k, h = ch * k;
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.shadowColor = "rgba(20,70,60,0.22)";
  ctx.shadowBlur = 44;
  ctx.shadowOffsetY = 16;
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
    ctx.font = `${tt * k}px Carte`;
    while (ctx.measureText(s).width > max * k && tt > 9) ctx.font = `${(tt -= 0.5) * k}px Carte`;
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
  ecrit(t.proteines, 88, 239, 104, 16.5);
  ecrit(t.lipides, 219, 239, 92, 16.5);
  const fin = 338 + ecrit(t.glucides, 338, 239, 108, 16.5);
  // La colonne glucides : entourée, c'est le conseil (assez large pour son libellé).
  ctx.strokeStyle = CANARD;
  ctx.lineWidth = 3.2 * k;
  const droite = Math.min(454, Math.max(412, fin + 8));
  rectArrondi(ctx, 294 * k, 212 * k, (droite - 294) * k, 86 * k, 16 * k);
  ctx.stroke();
  ctx.restore();
  // La pastille « Calyra » (logo et nom) posée sur le haut de la carte.
  const ph = 66 * (k / 1.15), lg = ph * 0.7;
  ctx.font = `${ph * 0.46}px CarteGras`;
  const pl = ph * 0.18 + lg + ph * 0.2 + ctx.measureText("Calyra").width + ph * 0.42;
  const px = c.x + (l - pl) / 2, py = c.y - ph * 0.5;
  ctx.save();
  ctx.translate(px, py);
  ctx.shadowColor = "rgba(20,70,60,0.18)";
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

/** Une slide rendue dans une langue : JPEG à la taille de sa slide (1080 de large), sans métadonnées. */
export async function rendreSlide(_post: Post, s: Slide, langue: string): Promise<Buffer> {
  // Ses slides gardent leur format (3:4 chez @dailyfitfoodies, carré ou 4:5 chez @fit.zone86), 1080 px de large.
  const img = await loadImage(readFileSync(join(RACINE, s.fond ?? s.image)));
  const c = createCanvas(img.width, img.height);
  const ctx = c.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, img.width, img.height);
  ctx.textBaseline = "alphabetic";
  if (s.texte?.style === "blocs") blocs(ctx, s.texte, langue);
  else if (s.texte?.style === "liste") {
    await liste(ctx, s.texte, langue, s.image);
    if (s.texte.blocs) blocs(ctx, { style: "blocs", blocs: s.texte.blocs }, langue);
  }
  else if (s.texte?.style === "couverture") couverture(ctx, s.texte, langue);
  else if (s.texte?.style === "point") point(ctx, s.texte, langue);
  if (s.calyra) await carteCalyra(ctx, s.calyra, langue);
  return retirerMetadonnees(c.toBuffer("image/jpeg", 92));
}
