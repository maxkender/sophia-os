// Le rendu des remakes de @fluencytok (Bovary).
//
// Sans IA (podz 100 % podz) : on part de SES slides (images/source/<son
// post>/<n>.jpg, relevées par `npm run veille` puis `npm run source`, en 4:5,
// 1080 × 1350). Ses classements d'histoire et d'éloquence : sur un blanc
// (#FDFDFD), un titre (« 5 - Julius Caesar »), un paragraphe et souvent une
// citation en gras, au-dessus d'un tableau ou d'une photo d'archive.
//
// Le rendu garde SA slide entière (ses tableaux, ses photos, au pixel près) et
// ne touche qu'à ses textes : chaque `bloc` efface sa `zone` (repeinte de la
// couleur de son fond, mesurée sur le pourtour de la zone : son blanc est uni,
// rien n'est inventé), puis écrit le texte de la langue à SA taille, SON pas,
// SON espacement et SA couleur, aligné sur SA marge gauche (`x`) ou centré sur
// SON axe (`cx`, sa couverture). `effacer` retire d'autres choses à lui de la
// même façon.
//
// LA slide Bovary (`app: true`, une seule, ni la couverture ni la dernière)
// est SA slide de pub d'appli (Rhetoric: Speak Better) : son texte EXACT
// (Adrien, 16/12 : « en gardant exactement le même wording »), « Rhetoric »
// devenu « Bovary » ; sa capture de Rhetoric remplacée par une vraie capture
// de Bovary (sa fiche App Store, dans la langue : assets/bovary/captures/) ;
// sa carte noire de l'App Store refaite : le logo de Bovary sur son icône, le
// nom et le sous-titre de la fiche dans la langue sur ses lignes, son nuage
// de téléchargement gardé.
//
// Un bloc garde sa première ligne de base (`ancre: "haut"`) ou sa dernière
// (`ancre: "bas"`). Un texte qui sort de ses bornes (`min`, `max`) est réduit,
// jusqu'à 80 % ; au-delà, le rendu s'arrête : raccourcis-le.
// Dans un texte : `\n` force un retour à la ligne, `*mots*` passe en gras
// (ses citations), `_mots_` est souligné (son « That's why I use Rhetoric »).

import { createCanvas, loadImage, type SKRSContext2D } from "@napi-rs/canvas";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { POLICE } from "./polices.ts";

export const RACINE = join(import.meta.dirname, "..");
export const L = 1080;
/** Ses slides en 4:5 (1080 × 1350). */
export const H = 1350;
/** Hauteurs de Hanken Grotesk (en em) : haut d'une capitale accentuée ou d'un « l », bas d'un « ą » ou d'un « p ». */
const ASC = 0.74;
const DESC = 0.25;
/** Son blanc. */
export const BLANC = "#FDFDFD";
const LOGO_BOVARY = "assets/bovary/logo.png";

export type Box = [number, number, number, number];
export type Bloc = {
  /** L'id du texte dans la langue. */
  id: string;
  /** Taille (px), pas des lignes (px) et espacement des lettres (em, négatif = serré), mesurés sur sa slide. */
  taille: number;
  pas: number;
  espacement?: number;
  /** Son encre (#rrggbb) ; `couleurGras` : celle de ses morceaux en gras (ses citations sont plus noires). */
  couleur: string;
  couleurGras?: string;
  /** Sa marge gauche (texte aligné à gauche) ; ou `cx` : son axe (texte centré, sa couverture). */
  x?: number;
  cx?: number;
  /** La largeur où ses lignes se coupent. */
  largeur: number;
  /** Tout le bloc en gras (sa citation seule sur sa ligne). */
  gras?: boolean;
  /** La ligne de base de SA première ligne (`ancre: "haut"`, défaut) ou de SA dernière (`ancre: "bas"`). */
  base: number;
  ancre?: "haut" | "bas";
  /** Le bloc suit le bloc `suit` (son id) : sa première ligne de base tombe `ecart` px sous la dernière de celui-ci, comme chez lui (un paragraphe qui prend une ligne de plus pousse la citation). */
  suit?: string;
  ecart?: number;
  /** Bornes du texte écrit : le haut de la première ligne ≥ `min`, le bas de la dernière ≤ `max`. */
  min: number;
  max: number;
  /** La zone de SON texte, effacée (repeinte de son fond) avant d'écrire le nôtre. */
  zone: Box;
  /** Sa police quand ce n'est pas la Hanken Grotesk : « os » (ses paragraphes en Canva Sans, refaits en Open Sans), « dm » (ses titres en DM Sans). */
  police?: "os" | "dm";
};
/** Sa carte noire de l'App Store, refaite pour Bovary : l'icône (cadre), le nom et le sous-titre de la fiche (marge, lignes de base, tailles, largeur, bas permis au-dessus de son nuage). */
export type Magasin = { icone: Box; x: number; baseNom: number; baseSous: number; tailleNom: number; tailleSous: number; largeur: number; basMax: number };
/** Une vraie capture de Bovary (sa fiche App Store, dans la langue) : le fichier, son cadre [x, y, l, h] sur la slide, le recadrage de la capture, le rayon de ses coins. */
export type Capture = { ecran: string; cadre: Box; recadrage?: Box; rayon?: number };
export type Slide = {
  /** Sa slide (images/source/<son post>/<n>.jpg) : gardée entière, seuls ses textes changent. */
  image: string;
  /** LA slide Bovary (sa slide de pub d'appli, devenue la slide Bovary). */
  app?: boolean;
  blocs: Bloc[];
  /** Ses images (tableaux, photos, capture), [x, y, l, h] : aucune de nos lignes n'y entre (un texte plus long est réduit, sinon le rendu s'arrête). */
  evite?: Box[];
  /** D'autres zones à lui, effacées de la même façon (sa capture de Rhetoric, son icône, son nom d'appli). */
  effacer?: Box[];
  /** La slide Bovary : une vraie capture de l'appli dans la langue, à la place de la sienne. */
  capture?: Capture;
  /** La slide Bovary : sa carte de l'App Store, refaite pour Bovary. */
  magasin?: Magasin;
  [langue: string]: unknown;
};
/** D'où vient chaque image : sa slide (son post, sa slide), ou une capture de Bovary (sa fiche App Store). */
export type Provenance = { source: string; url?: string; slide?: number; capture?: string };
export type Post = {
  id: string;
  format: "remake";
  source: { url: string; vues: number; publie_le?: string; accroche: string };
  titre: Record<string, string>;
  legendes: Record<string, string>;
  musique: { titre: string; url: string };
  notes?: string;
  /** D'où vient chaque image : ses slides (son post, sa slide), les captures de Bovary. */
  images: Record<string, Provenance>;
  slides: Slide[];
  type_bleo?: "full_test" | "declinaison";
  parent_contenu_id?: string;
  /** Un remake d'un post prouvé (pods/ROUTINE.md §4.4) : son lien. */
  remake_de?: string;
};

/**
 * La fiche App Store de Bovary : son nom, « Bovary: Learn New Words », le même
 * dans toutes les langues (Adrien, 16/12), et le sous-titre de la fiche du pays
 * (App Store Connect, version 1.0.1, relevé le 16/12). Le serbe n'a pas de
 * fiche (pas de serbe sur l'App Store) : sous-titre traduit à la main, en
 * latin ; ses captures sont celles de la fiche croate.
 */
const NOM_BOVARY = "Bovary: Learn New Words";
export const FICHE: Record<string, { nom: string; sous: string; captures: string }> = {
  en: { nom: NOM_BOVARY, sous: "Daily vocabulary in 1 minute", captures: "en-US" },
  tr: { nom: NOM_BOVARY, sous: "Günde 1 dakikada yeni kelime", captures: "tr" },
  hu: { nom: NOM_BOVARY, sous: "Szókincs napi 1 percben", captures: "hu" },
  "pt-BR": { nom: NOM_BOVARY, sous: "Vocabulário diário em 1 minuto", captures: "pt-BR" },
  sr: { nom: NOM_BOVARY, sous: "Rečnik za minut dnevno", captures: "hr" },
  it: { nom: NOM_BOVARY, sous: "Lessico quotidiano in 1 minuto", captures: "it" },
  pl: { nom: NOM_BOVARY, sous: "Słownictwo w minutę dziennie", captures: "pl" },
};

export function lirePost(id: string): Post {
  return JSON.parse(readFileSync(join(RACINE, "posts", `${id}.json`), "utf8")) as Post;
}
export const estSlideApp = (s: Slide) => s.app === true;
const ids = (s: Slide) => s.blocs.map((b) => b.id);
/** Les textes d'une slide dans une langue, sans les marques de gras et de soulignement. */
export function textesSlide(s: Slide, langue: string): string {
  const t = (s[langue] ?? {}) as Record<string, string>;
  return ids(s)
    .map((i) => (t[i] ?? "").replace(/[*_]/g, ""))
    .join("\n");
}
/** Une langue est complète quand le titre, la légende, chaque texte de chaque slide et la fiche de Bovary sont écrits. */
export function languesCompletes(post: Post): string[] {
  return Object.keys(post.titre).filter(
    (l) =>
      (post.titre[l] ?? "").trim() !== "" &&
      (post.legendes[l] ?? "").trim() !== "" &&
      post.slides.every((s) => (!s.magasin && !s.capture) || !!FICHE[l]) &&
      post.slides.every((s) => ids(s).every((i) => typeof (s[l] as Record<string, string> | undefined)?.[i] === "string" && (s[l] as Record<string, string>)[i].trim() !== "")),
  );
}
/** Le fichier d'une capture de Bovary dans une langue. */
export const fichierCapture = (langue: string, ecran: string) => join("assets", "bovary", "captures", FICHE[langue]?.captures ?? "?", ecran);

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

// ——— Le texte : lignes, coupures, gras et soulignés ———

type Car = { c: string; g: boolean; s: boolean };
type Ligne = Car[];
const chaine = (l: Ligne) => l.map((k) => k.c).join("");

function lireMarques(t: string, gras: boolean): Car[] {
  const out: Car[] = [];
  let g = gras, s = false;
  for (const c of t) {
    if (c === "*") g = !g;
    else if (c === "_") s = !s;
    else out.push({ c, g, s });
  }
  if (g !== gras || s) throw new Error(`gras ou soulignement non fermé : « ${t} »`);
  return out;
}

function regler(ctx: SKRSContext2D, b: Bloc, taille: number, gras: boolean) {
  const os = b.police === "os";
  const nom = b.police === "dm" ? POLICE.dm : gras ? (os ? POLICE.osGras : POLICE.gras) : os ? POLICE.os : POLICE.texte;
  ctx.font = `${taille}px "${nom}"`;
  // Le gras de ses citations n'est pas serré.
  ctx.letterSpacing = `${(gras ? Math.max(0, b.espacement ?? 0) : (b.espacement ?? 0)) * taille}px`;
}
/** Les morceaux d'une ligne de même graisse et même soulignement. */
function morceaux(l: Ligne): { t: string; g: boolean; s: boolean }[] {
  const out: { t: string; g: boolean; s: boolean }[] = [];
  for (const k of l) {
    const d = out[out.length - 1];
    if (d && d.g === k.g && d.s === k.s) d.t += k.c;
    else out.push({ t: k.c, g: k.g, s: k.s });
  }
  return out;
}
function mesure(ctx: SKRSContext2D, l: Ligne, b: Bloc, taille: number): number {
  let w = 0;
  for (const m of morceaux(l)) {
    regler(ctx, b, taille, m.g);
    w += ctx.measureText(m.t).width;
  }
  return w;
}
const sansFin = (l: Ligne) => {
  const r = [...l];
  while (r.length && r[r.length - 1].c === " ") r.pop();
  return r;
};

/** Coupe le texte en lignes de `largeur` px au plus, mot à mot, comme Canva. */
function couper(ctx: SKRSContext2D, texte: string, b: Bloc, taille: number): Ligne[] {
  const lignes: Ligne[] = [];
  for (const para of texte.split("\n")) {
    const mots: Ligne[] = [];
    let mot: Ligne = [];
    for (const k of lireMarques(para, !!b.gras)) {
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
      if (ligne.length && mesure(ctx, sansFin(essai), b, taille) > b.largeur) {
        lignes.push(ligne);
        ligne = [...m];
      } else ligne = essai;
      if (mesure(ctx, sansFin(ligne), b, taille) > b.largeur) throw new Error(`le mot « ${chaine(m).trim()} » ne tient pas en ${b.largeur} px`);
    }
    lignes.push(ligne);
  }
  return lignes.map(sansFin);
}

/** Écrit une ligne à sa marge (ou centrée sur `cx`), ses morceaux en gras ou soulignés. */
function ecrire(ctx: SKRSContext2D, ligne: Ligne, b: Bloc, base: number, taille: number) {
  if (!ligne.length) return;
  const largeur = mesure(ctx, ligne, b, taille);
  let x = b.cx !== undefined ? b.cx - largeur / 2 : (b.x as number);
  ctx.save();
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  for (const m of morceaux(ligne)) {
    regler(ctx, b, taille, m.g);
    ctx.fillStyle = m.g ? (b.couleurGras ?? b.couleur) : b.couleur;
    const w = ctx.measureText(m.t).width;
    ctx.fillText(m.t, x, base);
    if (m.s) {
      // Son soulignement : sous la ligne de base, sans l'espace qui suit.
      const plein = m.t.trimEnd();
      const wp = ctx.measureText(plein).width;
      ctx.fillRect(Math.round(x), Math.round(base + taille * 0.11), Math.round(wp), Math.max(2, Math.round(taille * 0.055)));
    }
    x += w;
  }
  ctx.letterSpacing = "0px";
  ctx.restore();
}

/** Place un bloc dans une langue : ses lignes et leurs lignes de base, à la plus grande taille (100 % à 80 %) qui tient dans ses bornes. */
function placer(ctx: SKRSContext2D, s: Slide, b: Bloc, langue: string, idPost: string, apres?: number) {
  const texte = ((s[langue] ?? {}) as Record<string, string>)[b.id];
  if (!texte) throw new Error(`${langue} : texte « ${b.id} » manquant`);
  if ((b.x === undefined) === (b.cx === undefined)) throw new Error(`${idPost} : le bloc « ${b.id} » prend une marge \`x\` OU un axe \`cx\``);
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
    const base0 = apres !== undefined ? apres + (b.ecart ?? 0) * k : (b.ancre ?? "haut") === "haut" ? b.base : b.base - (n - 1) * pas;
    const haut = base0 - ASC * taille;
    const bas = base0 + (n - 1) * pas + DESC * taille;
    const gauche = (l: Ligne) => (b.cx !== undefined ? b.cx - mesure(ctx, l, b, taille) / 2 : (b.x as number));
    const touche = lignes.some((l, i) => {
      const bl = base0 + i * pas, h0 = bl - ASC * taille, h1 = bl + DESC * taille;
      const x0 = gauche(l), x1 = x0 + mesure(ctx, l, b, taille);
      return (s.evite ?? []).some(([ex, ey, el, eh]) => h1 > ey - 6 && h0 < ey + eh + 6 && x1 > ex - 12 && x0 < ex + el + 12);
    });
    if (haut >= b.min && bas <= b.max && !touche) {
      // Un texte réduit n'est plus à SA taille : à raccourcir (« parfait ou rien »).
      if (k < 0.99) console.warn(`RÉDUIT ${idPost} ${langue} slide ${s.image.split("/").pop()} « ${b.id} » à ${Math.round(k * 100)} %`);
      return { lignes, base0, pas, taille };
    }
  }
  throw new Error(`${idPost} ${langue} : le texte « ${b.id} » de la slide ${s.image} ne tient pas entre ${b.min} et ${b.max} px (ou touche une de ses images), même réduit à 80 % : raccourcis-le`);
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

/** Coupe une ligne de la carte en deux au plus, mot à mot. */
function couperCarte(ctx: SKRSContext2D, t: string, max: number): string[] {
  const out: string[] = [];
  let cur = "";
  for (const w of t.split(" ")) {
    const e = cur ? `${cur} ${w}` : w;
    if (cur && ctx.measureText(e).width > max) { out.push(cur); cur = w; } else cur = e;
  }
  out.push(cur);
  return out;
}

/** Sa carte noire de l'App Store, refaite pour Bovary : le logo sur son icône, le nom (sur deux lignes au plus, comme l'App Store) et le sous-titre de la fiche dans la langue. Son nuage de téléchargement reste le sien : rien ne descend sous `basMax`. */
async function carteMagasin(ctx: SKRSContext2D, m: Magasin, langue: string) {
  const f = FICHE[langue];
  if (!f) throw new Error(`${langue} : pas de fiche App Store de Bovary`);
  const [ix, iy, il, ih] = m.icone;
  ctx.save();
  rectArrondi(ctx, ix, iy, il, ih, il * 0.225);
  ctx.clip();
  ctx.drawImage(await loadImage(readFileSync(join(RACINE, LOGO_BOVARY))), ix, iy, il, ih);
  ctx.restore();
  ctx.save();
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  // Sur une ligne d'abord (rapetissé jusqu'à 80 %), sinon sur deux.
  const essais = [1, 2].flatMap((n) => [...Array(9).keys()].map((i) => ({ n, k: 1 - i * 0.025 })));
  for (const { n, k } of essais) {
    const tn = m.tailleNom * k, ts = m.tailleSous * k;
    ctx.font = `${tn}px ${POLICE.carteGras}`;
    const nom = couperCarte(ctx, f.nom, m.largeur);
    if (nom.length !== n || nom.some((l) => ctx.measureText(l).width > m.largeur)) continue;
    ctx.font = `${ts}px ${POLICE.carte}`;
    if (ctx.measureText(f.sous).width > m.largeur) continue;
    const pas = tn * 1.18;
    const baseSous = m.baseSous + (nom.length - 1) * pas;
    if (baseSous + ts * 0.25 > m.basMax) continue;
    ctx.font = `${tn}px ${POLICE.carteGras}`;
    ctx.fillStyle = "#FFFFFF";
    nom.forEach((l, i) => ctx.fillText(l, m.x, m.baseNom + i * pas));
    ctx.font = `${ts}px ${POLICE.carte}`;
    ctx.fillStyle = "#8E8E93";
    ctx.fillText(f.sous, m.x, baseSous);
    ctx.restore();
    return;
  }
  throw new Error(`${langue} : la fiche de Bovary (« ${f.nom} », « ${f.sous} ») ne tient pas dans sa carte App Store`);
}

/** Une vraie capture de Bovary dans la langue, posée dans le cadre de la sienne. */
async function poserCapture(ctx: SKRSContext2D, c: Capture, langue: string) {
  const f = join(RACINE, fichierCapture(langue, c.ecran));
  if (!existsSync(f)) throw new Error(`${langue} : capture de Bovary manquante (${fichierCapture(langue, c.ecran)})`);
  const img = await loadImage(readFileSync(f));
  const [sx, sy, sl, sh] = c.recadrage ?? [0, 0, img.width, img.height];
  ctx.save();
  if (c.rayon) {
    rectArrondi(ctx, c.cadre[0], c.cadre[1], c.cadre[2], c.cadre[3], c.rayon);
    ctx.clip();
  }
  ctx.drawImage(img, sx, sy, sl, sh, ...c.cadre);
  ctx.restore();
}

/** Rend une slide dans une langue : JPEG 1080 × 1350, sans métadonnées. */
export async function rendreSlide(post: Post, s: Slide, langue: string, qualite = 92): Promise<Buffer> {
  const sienne = await loadImage(join(RACINE, s.image));
  if (sienne.width !== L) throw new Error(`${s.image} : ${sienne.width} de large, pas ${L} (npm run source)`);
  const c = createCanvas(L, sienne.height);
  const ctx = c.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = BLANC;
  ctx.fillRect(0, 0, L, sienne.height);
  ctx.drawImage(sienne, 0, 0);
  // D'abord tout effacer (sur SA slide intacte), puis poser et écrire.
  const zones = [...(s.effacer ?? []), ...s.blocs.map((b) => b.zone)];
  const couleurs = zones.map((z) => fondAutour(ctx, z));
  zones.forEach((z, i) => {
    ctx.fillStyle = couleurs[i];
    ctx.fillRect(z[0], z[1], z[2], z[3]);
  });
  if (s.capture) await poserCapture(ctx, s.capture, langue);
  const derniere = new Map<string, number>();
  for (const b of s.blocs) {
    if (b.suit && !derniere.has(b.suit)) throw new Error(`${post.id} : le bloc « ${b.id} » suit « ${b.suit} », qui doit venir avant lui`);
    const p = placer(ctx, s, b, langue, post.id, b.suit ? derniere.get(b.suit) : undefined);
    p.lignes.forEach((l, i) => ecrire(ctx, l, b, p.base0 + i * p.pas, p.taille));
    derniere.set(b.id, p.base0 + (p.lignes.length - 1) * p.pas);
  }
  if (s.magasin) await carteMagasin(ctx, s.magasin, langue);
  return retirerMetadonnees(c.toBuffer("image/jpeg", qualite));
}
