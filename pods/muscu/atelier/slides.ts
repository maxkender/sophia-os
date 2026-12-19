// Le rendu des slides du podz 64 (@muscusansmatos) : SES séances, au pixel près.
//
// Ses posts sont des séances de musculation au poids du corps : un athlète dessiné
// sans visage, un exercice par slide, en carré (1080 × 1080, fond crème) ou en 9:16
// (1080 × 1920, une chambre ou un fond crème) ; `npm run source` les ramène à 1080
// de large dans leur format. Son texte : des capitales condensées (Anton) noires à
// ombre douce (« POMPES »), corail (« 3 x 10 », ses titres) ou vertes (« ABONNE-TOI »).
// Une slide du post :
//   - `image` : SA slide (images/source/<son post>/<n>.jpg) ;
//   - `effacer` / `fond` : son texte retiré sans IA (`npm run fond`, la retouche FSR
//     d'OpenCV), le rendu part du fond ;
//   - `blocs` : son texte réécrit dans chaque langue, bloc par bloc, à sa place
//     (x centre, y ligne de base de la 1re ligne), à sa taille et sa couleur ; `*mot*`
//     écrit un mot dans la couleur `accent` (« *ABONNE-TOI* POUR PLUS DE ») ; un bloc
//     trop long passe à la ligne (au plus `lignes` lignes) ou rapetisse, et décale les
//     blocs suivants d'autant ;
//   - `calyra` : LA slide Calyra (une seule, au milieu) : la vraie carte « calories et
//     macros » de l'appli (sa capture, libellés traduits), une colonne entourée (les
//     protéines par défaut), sur son fond vidé de son illustration.
// Aucune image générée : ses slides et la vraie capture de Calyra.

import { createCanvas, GlobalFonts, loadImage, type SKRSContext2D } from "@napi-rs/canvas";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";

export const RACINE = join(import.meta.dirname, "..");
export const L = 1080;

const P = (f: string) => join(RACINE, "polices", f);
GlobalFonts.registerFromPath(P("Anton-Regular.ttf"), "Anton");
// Anton n'a pas le grec : en grec, la Fira Sans Extra Condensed Black, mise à la hauteur de capitales d'Anton (0,859 em contre 0,696).
GlobalFonts.registerFromPath(P("FiraSansExtraCondensed-Black.ttf"), "FiraXC");
const police = (langue: string, taille: number) => (langue === "el" ? `${taille * 1.234}px FiraXC` : `${taille}px Anton`);
GlobalFonts.registerFromPath(P("Inter-500.ttf"), "Carte");
GlobalFonts.registerFromPath(P("Inter-700.ttf"), "CarteGras");
// Sa deuxième police, celle des valeurs de ses tableaux (« 10 POMPES ») : Poppins (OFL), latin et latin étendu ; le grec en Inter.
GlobalFonts.registerFromPath(P("Poppins-400-latin.ttf"), "PoppinsL");
// Montserrat gras (OFL) : les titres et les séries de @trainmystyle ; Open Sans gras (OFL) pour
// le grec, que Montserrat n'a pas.
GlobalFonts.registerFromPath(P("Montserrat-Bold.ttf"), "MontserratB");
GlobalFonts.registerFromPath(P("OpenSans-700.ttf"), "OpenSansB");
GlobalFonts.registerFromPath(P("Montserrat-Regular.ttf"), "MontserratR");
GlobalFonts.registerFromPath(P("OpenSans-400.ttf"), "OpenSansR");
// Open Sans italique (OFL, @fontsource) : les notes de @morvucut sous ses cartes.
GlobalFonts.registerFromPath(P("OpenSans-400i-latin.ttf"), "OpenSansIL");
GlobalFonts.registerFromPath(P("OpenSans-400i-latin-ext.ttf"), "OpenSansIX");
GlobalFonts.registerFromPath(P("OpenSans-400i-greek.ttf"), "OpenSansIG");
// Oswald (OFL) : les capitales de certaines couvertures de @morvucut ; FiraXC pour le grec.
GlobalFonts.registerFromPath(P("Oswald-600.ttf"), "Oswald");
GlobalFonts.registerFromPath(P("Poppins-400-latin-ext.ttf"), "PoppinsX");
const policeValeur = (langue: string, taille: number) => (langue === "el" ? `${taille}px Carte` : `${taille}px PoppinsL, PoppinsX`);

/** Ses couleurs, relevées sur ses slides. */
export const COULEURS: Record<string, string> = { noir: "#0B0B0B", corail: "#FA6A4E", vert: "#00BD5E", blanc: "#FFFFFF" };
const CAPTURE_CALYRA = "assets/calyra/capture-accueil.png";
const LOGO_CALYRA = "assets/calyra/logo.png";

type ParLangue = Record<string, string>;
export type Bloc = {
  /** Centre du texte (px) ; 540 par défaut. Avec `aligne: "gauche"`, son bord gauche. */
  x?: number;
  /** « gauche » : ses lignes partent de `x` (sa couverture en drapeau) au lieu d'être centrées. */
  aligne?: "gauche";
  /** Ligne de base de la 1re ligne (px). */
  y: number;
  /** Sa ligne de base dans une langue, quand elle diffère (une étiquette sur une ligne là où il en avait deux). */
  ys?: Record<string, number>;
  /** Taille de la police (px). */
  taille: number;
  /** noir, corail, vert, blanc ou #RRGGBB. */
  couleur: string;
  /** La couleur des mots entre astérisques. */
  accent?: string;
  /** Largeur maximale d'une ligne (px) ; 1000 par défaut. */
  largeur?: number;
  /** Nombre de lignes au plus avant de rapetisser ; 1 par défaut. */
  lignes?: number;
  /** Largeur (px) que le texte doit atteindre en grandissant (jusqu'à +25 %) : recouvrir toute la bande de son texte. */
  ajuste?: number;
  /** Son ombre dure (ses titres sur photo) : le texte redessiné en noir, décalé de [dx, dy] px, sous ses lettres ; un 3e nombre la rend translucide (opacité du noir, ex. 0.38 : son fond assombri). */
  ombreDure?: [number, number] | [number, number, number];
  /** Posé juste après la fin du bloc précédent (sa ligne), à ce nombre de px : ses en-têtes « Lats (largeur du dos) » en deux tailles. */
  apres?: number;
  /** Sa police plus étroite que la nôtre : nos lettres resserrées (ou élargies) d'un facteur fixe, dans toutes les langues. */
  echelleX?: number;
  /** L'espace entre ses mots, en part de celle de la police (ses titres serrés : 0,4). */
  espace?: number;
  /** Ses lignes à sa largeur (sa couverture) : la ligne est étirée ou resserrée horizontalement jusqu'à ce nombre de px (×0,75 à ×1,25), autour de son centre. */
  etireA?: number;
  /** Son contour noir autour des lettres (ses titres blancs sur photo), en px d'épaisseur. */
  contour?: number;
  /** L'ombre douce de ses titres noirs ; par défaut : oui pour le noir, non sinon. */
  ombre?: boolean;
  /** « texte » : sa police de texte (Poppins, ses étiquettes « Blanc de poulet ») au lieu d'Anton ; « inter » : ses listes en sans humaniste (son planning de la semaine). */
  police?: "texte" | "inter" | "interGras" | "opensans" | "opensansI" | "montserrat" | "montserratR" | "oswald";
  /** Interligne, en multiple de la taille ; 1,1 par défaut. */
  interligne?: number;
  /** En capitales (par défaut), comme ses titres ; false pour ses répétitions (« 3 x 10 », « 3 x 30 sec »). */
  capitales?: boolean;
  textes: ParLangue;
};
/**
 * Son tableau (le défi de 30 jours) : des lignes « libellé (Anton) + valeur (sa police de texte) »
 * en colonnes, la 1re ligne de base à `y`, `pas` px entre deux lignes, `parColonne` lignes par
 * colonne, chaque colonne commençant à `colonnes[i]` et large de `largeur`. Dans chaque langue,
 * une seule taille de libellé et une seule taille de valeur pour tout le tableau (rapetissées
 * ensemble si la ligne la plus longue ne tient pas), la valeur alignée après le libellé le plus large.
 */
export type Tableau = {
  y: number;
  pas: number;
  parColonne: number;
  colonnes: number[];
  largeur: number;
  tailleLibelle: number;
  tailleValeur: number;
  couleurLibelle?: string;
  couleurValeur?: string;
  ecart?: number;
  lignes: Record<string, [string, string][]>;
};
/** Les libellés de la carte Calyra, dans la langue du compte. */
export type Carte = { calories: string; proteines: string; lipides: string; glucides: string };
export type Slide = {
  image: string;
  fond?: string;
  /** Pour `npm run fond` : les rectangles où retirer son texte ([x, y, l, h]), l'écart à son fond qui fait un pixel de texte, et `tout` : une illustration à vider (sous la carte Calyra). */
  effacer?: { zones: [number, number, number, number][]; seuil?: number; dilate?: number; tout?: number[][] };
  blocs?: Bloc[];
  tableau?: Tableau;
  /** La slide Calyra : la carte (x, y de son coin, largeur), la colonne entourée, ses libellés par langue. */
  calyra?: { x: number; y: number; largeur: number; colonne?: "proteines" | "glucides" | "lipides"; carte: Record<string, Carte> };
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
export const textesSlide = (s: Slide, langue: string) =>
  [...(s.blocs ?? []).map((b) => b.textes[langue] ?? ""), ...(s.tableau?.lignes[langue] ?? []).map((l) => l.join(" "))].join("\n").replace(/\*/g, "");
/** Les langues où le titre, la légende et chaque texte sont écrits. */
export function languesCompletes(post: Post): string[] {
  return Object.keys(post.titre).filter(
    (l) =>
      post.titre[l]?.trim() &&
      post.legendes[l]?.trim() &&
      post.slides.every((s) => (s.blocs ?? []).every((b) => b.textes[l]?.trim()) && (!s.calyra || s.calyra.carte[l]) && (!s.tableau || s.tableau.lignes[l]?.length)),
  );
}

const loc = (langue: string) => (langue === "pt-BR" ? "pt" : langue.slice(0, 2));
/** En capitales, comme les siennes ; le grec sans accents (le tréma reste), sauf la conjonction « Ή ». */
export function capitales(s: string, langue: string): string {
  if (langue !== "el") return s.toLocaleUpperCase(loc(langue));
  return s
    .replace(/(^|\s)[ήΉ](?=\s)/g, "$1\u0000")
    .toLocaleUpperCase("el")
    .normalize("NFD")
    .replace(/́/g, "")
    .normalize("NFC")
    .replace(/\u0000/g, "Ή");
}
const couleur = (c: string) => COULEURS[c] ?? c;

type Morceau = { t: string; accent: boolean };
/** « *ABONNE-TOI* POUR PLUS DE » → les mots, chacun avec sa couleur. */
function mots(texte: string): Morceau[] {
  const sortie: Morceau[] = [];
  let accent = false;
  // « \* » : un astérisque écrit (ses notes « *… »), pas la marque de l'accent
  for (const bout of texte.replaceAll("\\*", "\u0000").split("*")) {
    for (const m of bout.split(/\s+/).filter(Boolean)) sortie.push({ t: m.replaceAll("\u0000", "*"), accent });
    accent = !accent;
  }
  return sortie;
}
function couper(ctx: SKRSContext2D, ms: Morceau[], largeur: number): Morceau[][] {
  const lignes: Morceau[][] = [[]];
  for (const m of ms) {
    const l = lignes.at(-1)!;
    const essai = [...l, m].map((x) => x.t).join(" ");
    if (l.length && ctx.measureText(essai).width > largeur) lignes.push([m]);
    else l.push(m);
  }
  return lignes;
}

/** Un bloc écrit ; rend le décalage (px) qu'il impose aux blocs suivants. */
/** La fin (x) de la dernière ligne du dernier bloc dessiné, pour `apres`. */
let FIN_X = 0;

function bloc(ctx: SKRSContext2D, b: Bloc, langue: string, dy: number): number {
  const texte = b.textes[langue];
  if (!texte?.trim()) throw new Error(`texte ${langue} manquant`);
  const ms = mots(b.capitales === false ? texte : capitales(texte, langue));
  // un bloc `apres` tient dans ce qui reste de la ligne, jusqu'à 50 px du bord
  const largeur = (b.apres !== undefined ? Math.min(b.largeur ?? 1000, L - 50 - FIN_X - b.apres) : (b.largeur ?? 1000)) / (b.echelleX ?? 1);
  const max = b.lignes ?? 1;
  let taille = b.taille;
  let ls: Morceau[][] = [];
  for (; taille >= b.taille * 0.55; taille -= 1) {
    ctx.font = b.police === "texte" ? policeValeur(langue, taille) : b.police === "inter" ? `${taille}px Carte` : b.police === "montserrat" ? `${taille}px MontserratB, OpenSansB` : b.police === "montserratR" ? `${taille}px MontserratR, OpenSansR` : b.police === "interGras" ? `${taille}px CarteGras` : b.police === "opensans" ? `${taille}px OpenSansB` : b.police === "opensansI" ? `${taille}px OpenSansIL, OpenSansIX, OpenSansIG` : b.police === "oswald" ? `${taille}px Oswald, FiraXC` : police(langue, taille);
    ls = couper(ctx, ms, largeur);
    if (ls.length <= max && ls.every((l) => ctx.measureText(l.map((m) => m.t).join(" ")).width <= largeur)) break;
  }
  ctx.font = b.police === "texte" ? policeValeur(langue, taille) : b.police === "inter" ? `${taille}px Carte` : b.police === "montserrat" ? `${taille}px MontserratB, OpenSansB` : b.police === "montserratR" ? `${taille}px MontserratR, OpenSansR` : b.police === "interGras" ? `${taille}px CarteGras` : b.police === "opensans" ? `${taille}px OpenSansB` : b.police === "opensansI" ? `${taille}px OpenSansIL, OpenSansIX, OpenSansIG` : b.police === "oswald" ? `${taille}px Oswald, FiraXC` : police(langue, taille);
  if (b.ajuste && ls.length === 1) {
    const larg = () => ctx.measureText(ls[0].map((m) => m.t).join(" ")).width;
    while (larg() < b.ajuste && taille < b.taille * 1.25 && larg() < largeur) {
      taille += 1;
      ctx.font = police(langue, taille);
    }
  }
  const pas = taille * (b.interligne ?? 1.1);
  const cx = b.apres !== undefined ? FIN_X + b.apres : (b.x ?? L / 2);
  const espace = ctx.measureText(" ").width * (b.espace ?? 1);
  const ombre = b.ombre ?? b.couleur === "noir";
  ls.forEach((l, i) => {
    const y = (b.ys ? (b.ys[langue] ?? b.y) : b.y + dy) + i * pas;
    const w = l.reduce((a, m) => a + ctx.measureText(m.t).width, 0) + espace * (l.length - 1);
    let x = b.aligne === "gauche" || b.apres !== undefined ? cx : cx - w / 2;
    const sx = b.etireA ? Math.min(Math.max(b.etireA / w, 0.75), 1.25) : (b.echelleX ?? 1);
    for (const m of l) {
      ctx.save();
      if (sx !== 1) ctx.transform(sx, 0, 0, 1, cx * (1 - sx), 0);
      if (ombre) {
        ctx.shadowColor = "rgba(70,55,35,0.55)";
        ctx.shadowBlur = taille * 0.04;
        ctx.shadowOffsetX = taille * 0.035;
        ctx.shadowOffsetY = taille * 0.035;
      }
      ctx.textAlign = "left";
      if (b.ombreDure) {
        ctx.fillStyle = b.ombreDure.length > 2 ? `rgba(0,0,0,${b.ombreDure[2]})` : "#0B0B0B";
        ctx.fillText(m.t, x + b.ombreDure[0], y + b.ombreDure[1]);
      }
      if (b.contour) {
        ctx.strokeStyle = "#0B0B0B";
        ctx.lineWidth = b.contour * 2;
        ctx.lineJoin = "round";
        ctx.strokeText(m.t, x, y);
      }
      ctx.fillStyle = couleur(m.accent && b.accent ? b.accent : b.couleur);
      ctx.fillText(m.t, x, y);
      ctx.restore();
      x += ctx.measureText(m.t).width + espace;
    }
    FIN_X = x - espace;
  });
  // Les blocs suivants descendent des lignes ajoutées (sauf un bloc posé à sa ligne de base par langue, `ys`).
  return b.ys ? 0 : (ls.length - 1) * pas;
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
async function carteCalyra(ctx: SKRSContext2D, c: NonNullable<Slide["calyra"]>, langue: string, dy: number) {
  const t = c.carte[langue];
  const cap = await loadImage(readFileSync(join(RACINE, CAPTURE_CALYRA)));
  // La carte flottante de la capture (648 × 1400) : x 86-546, y 652-966.
  const cx = 86, cy = 652, cl = 460, ch = 314;
  const k = c.largeur / cl;
  const l = cl * k, h = ch * k;
  const y0 = c.y + dy;
  ctx.save();
  ctx.translate(c.x, y0);
  ctx.shadowColor = "rgba(90,60,30,0.22)";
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
  const fins = {
    proteines: 88 + ecrit(t.proteines, 88, 239, 104, 16.5),
    lipides: 219 + ecrit(t.lipides, 219, 239, 92, 16.5),
    glucides: 338 + ecrit(t.glucides, 338, 239, 108, 16.5),
  };
  // La colonne du conseil : entourée (ses icônes commencent à x 62, 196, 316 ; ses barres finissent à 146, 272, 408).
  const col = c.colonne ?? "proteines";
  const [gauche, droiteMin, droiteMax] = { proteines: [46, 152, 186], lipides: [180, 278, 310], glucides: [294, 412, 454] }[col];
  const droite = Math.min(droiteMax, Math.max(droiteMin, fins[col] + 8));
  ctx.strokeStyle = COULEURS.corail;
  ctx.lineWidth = 3.4 * k;
  rectArrondi(ctx, gauche * k, 212 * k, (droite - gauche) * k, 86 * k, 16 * k);
  ctx.stroke();
  ctx.restore();
  // La pastille « Calyra » (logo et nom) posée sur le haut de la carte.
  const ph = 66 * (k / 1.15), lg = ph * 0.7;
  ctx.font = `${ph * 0.46}px CarteGras`;
  const pl = ph * 0.18 + lg + ph * 0.2 + ctx.measureText("Calyra").width + ph * 0.42;
  const px = c.x + (l - pl) / 2, py = y0 - ph * 0.5;
  ctx.save();
  ctx.translate(px, py);
  ctx.shadowColor = "rgba(90,60,30,0.18)";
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

/** Son tableau, dans une langue : une taille de libellé et une de valeur pour tout le tableau. */
function tableau(ctx: SKRSContext2D, t: Tableau, langue: string) {
  const lignes = t.lignes[langue];
  if (!lignes?.length) throw new Error(`tableau ${langue} manquant`);
  const cap = (x: string) => capitales(x, langue);
  const ecart = t.ecart ?? 27;
  let k = 1;
  let wl = 0;
  for (; k > 0.5; k -= 0.01) {
    ctx.font = police(langue, t.tailleLibelle * k);
    wl = Math.max(...lignes.map(([a]) => ctx.measureText(cap(a)).width));
    ctx.font = policeValeur(langue, t.tailleValeur * k);
    const wv = Math.max(...lignes.map(([, b]) => ctx.measureText(cap(b)).width));
    if (wl + ecart * k + wv <= t.largeur) break;
  }
  lignes.forEach(([a, b], i) => {
    const col = Math.floor(i / t.parColonne);
    const x = t.colonnes[col];
    const y = t.y + (i % t.parColonne) * t.pas;
    ctx.textAlign = "left";
    ctx.font = police(langue, t.tailleLibelle * k);
    ctx.fillStyle = couleur(t.couleurLibelle ?? "noir");
    ctx.fillText(cap(a), x, y);
    ctx.font = policeValeur(langue, t.tailleValeur * k);
    ctx.fillStyle = couleur(t.couleurValeur ?? "#18100A");
    ctx.fillText(cap(b), x + wl + ecart * k, y);
  });
}

/** Une slide rendue dans une langue : JPEG 1080 de large, à la hauteur de la sienne, sans métadonnées. */
export async function rendreSlide(_post: Post, s: Slide, langue: string): Promise<Buffer> {
  const img = await loadImage(readFileSync(join(RACINE, s.fond ?? s.image)));
  const H = Math.round((L * img.height) / img.width);
  const c = createCanvas(L, H);
  const ctx = c.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, L, H);
  ctx.textBaseline = "alphabetic";
  let dy = 0;
  for (const b of s.blocs ?? []) dy += bloc(ctx, b, langue, dy);
  if (s.tableau) tableau(ctx, s.tableau, langue);
  if (s.calyra) await carteCalyra(ctx, s.calyra, langue, Math.max(0, dy));
  return retirerMetadonnees(c.toBuffer("image/jpeg", 92));
}
