// Le rendu des remakes de @growthwithjohn2 (Bovary).
//
// Sans IA (podz 100 % podz) : on part de SES slides (images/source/<son
// post>/<n>.jpg, relevées par `npm run veille` puis `npm run source`, en 4:5,
// 1080 × 1350). Ses listes de « self-improvement » : sur un blanc pur, un
// titre (« 1.smile before you say hello ») puis un paragraphe en minuscules,
// dans une Arial Narrow, qui HABILLE une photo (les lignes à côté de la photo
// sont plus courtes, celles du dessous vont jusqu'à la marge) ; des mots
// soulignés.
//
// Le rendu repart d'un blanc, y recopie SES photos (`garder`, au pixel près),
// puis écrit le texte de la langue à SA taille, SON pas, SA marge gauche
// (`x`), coupé à SA largeur, en contournant ses photos (`autour`) comme elle.
// Rien d'autre de sa slide n'est repris : son texte disparaît avec le blanc.
//
// LA slide Bovary (`app: true`, une seule, ni la couverture ni la dernière)
// est SA slide de pub d'appli (son app blocker « brainmaxx », sa 5e slide) :
// sa capture de Brainmaxx remplacée par une vraie capture de Bovary dans la
// langue (sa fiche App Store : assets/bovary/captures/), recadrée dans le
// cadre de la sienne, coins arrondis comme elle ; son texte dit Bovary à la
// place de son appli, dans SA voix (Adrien, 17/12 : « à la place du placement
// de leur appli »).
//
// Un bloc garde sa première ligne de base (`base`) ; `suit` + `ecart` : il
// suit le bloc précédent comme chez elle. Un texte qui sort de ses bornes
// (`max`) est réduit, jusqu'à 80 % ; au-delà, le rendu s'arrête :
// raccourcis-le. Dans un texte : `\n` force un retour à la ligne (`\n\n` : sa
// ligne vide), `_mots_` est souligné (ses mots soulignés).

import { createCanvas, loadImage, type SKRSContext2D } from "@napi-rs/canvas";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { POLICE } from "./polices.ts";

export const RACINE = join(import.meta.dirname, "..");
export const L = 1080;
/** Ses slides en 4:5 (1080 × 1350). */
export const H = 1350;
/** Hauteurs de sa police (en em) : haut d'une capitale accentuée ou d'un « l », bas d'un « ą » ou d'un « p ». */
const ASC = 0.76;
const DESC = 0.22;
/** Son blanc et son encre. */
export const BLANC = "#FFFFFF";

export type Box = [number, number, number, number];
export type Bloc = {
  /** L'id du texte dans la langue. */
  id: string;
  /** Taille (px), pas des lignes (px), mesurés sur sa slide. */
  taille: number;
  pas: number;
  /** Son encre (#rrggbb). */
  couleur: string;
  /** Sa marge gauche et la largeur de ses lignes pleines (jusqu'au bord droit de ses photos). */
  x: number;
  largeur: number;
  /** La ligne de base de SA première ligne. */
  base: number;
  /** Le bloc suit le bloc `suit` (son id) : sa première ligne de base tombe `ecart` px sous la dernière de celui-ci. */
  suit?: string;
  ecart?: number;
  /** Ses lignes contournent ses photos (et la capture) : `marge` px entre le texte et la photo. */
  autour?: boolean;
  marge?: number;
  /** Le bas permis de la dernière ligne. */
  max: number;
  /** `bas` : `base` est la ligne de base de la DERNIÈRE ligne ; un titre plus long monte (comme son titre de deux lignes) au lieu de descendre sur ses photos. */
  ancre?: "bas";
  /** Le nombre de lignes permis (avec `ancre: "bas"`). */
  lignesMax?: number;
};
/** Une vraie capture de Bovary (sa fiche App Store, dans la langue) : le fichier, son cadre [x, y, l, h] sur la slide, le recadrage de la capture, le rayon de ses coins. */
export type Capture = { ecran: string; cadre: Box; recadrage?: Box; rayon?: number; bord?: string };
export type Slide = {
  /** Sa slide (images/source/<son post>/<n>.jpg) : ses photos en sont recopiées au pixel près. */
  image: string;
  /** Ses photos, [x, y, l, h], recopiées de sa slide (sans sa capture de Brainmaxx). */
  garder: Box[];
  /** LA slide Bovary (sa slide de pub d'appli, devenue la slide Bovary). */
  app?: boolean;
  /** La slide Bovary : une vraie capture de l'appli dans la langue, à la place de la sienne. */
  capture?: Capture;
  blocs: Bloc[];
  [langue: string]: unknown;
};
/** D'où vient chaque image : sa slide (son post, sa slide). */
export type Provenance = { source: string; url?: string; slide?: number };
export type Post = {
  id: string;
  format: "remake";
  source: { url: string; vues: number; publie_le?: string; accroche: string };
  titre: Record<string, string>;
  legendes: Record<string, string>;
  musique: { titre: string; url: string };
  notes?: string;
  images: Record<string, Provenance>;
  slides: Slide[];
  type_bleo?: "full_test" | "declinaison";
  parent_contenu_id?: string;
  remake_de?: string;
};

/**
 * Les captures de la fiche App Store de Bovary, par langue (relevées le 16/12
 * pour le podz fluency) : le serbe n'a pas de fiche, il prend la croate.
 */
export const FICHE: Record<string, { captures: string }> = {
  en: { captures: "en-US" },
  tr: { captures: "tr" },
  hu: { captures: "hu" },
  "pt-BR": { captures: "pt-BR" },
  sr: { captures: "hr" },
  it: { captures: "it" },
  pl: { captures: "pl" },
};

export function lirePost(id: string): Post {
  return JSON.parse(readFileSync(join(RACINE, "posts", `${id}.json`), "utf8")) as Post;
}
export const estSlideApp = (s: Slide) => s.app === true;
const ids = (s: Slide) => s.blocs.map((b) => b.id);
/** Les textes d'une slide dans une langue, sans les marques de soulignement. */
export function textesSlide(s: Slide, langue: string): string {
  const t = (s[langue] ?? {}) as Record<string, string>;
  return ids(s)
    .map((i) => (t[i] ?? "").replace(/_/g, ""))
    .join("\n");
}
/** Une langue est complète quand le titre, la légende, chaque texte de chaque slide et ses captures sont là. */
export function languesCompletes(post: Post): string[] {
  return Object.keys(post.titre).filter(
    (l) =>
      (post.titre[l] ?? "").trim() !== "" &&
      (post.legendes[l] ?? "").trim() !== "" &&
      post.slides.every((s) => !s.capture || !!FICHE[l]) &&
      post.slides.every((s) => ids(s).every((i) => typeof (s[l] as Record<string, string> | undefined)?.[i] === "string" && (s[l] as Record<string, string>)[i].trim() !== "")),
  );
}
/** Le fichier d'une capture de Bovary dans une langue. */
export const fichierCapture = (langue: string, ecran: string) => join("assets", "bovary", "captures", FICHE[langue]?.captures ?? "?", ecran);

// ——— Le texte : lignes, coupures, soulignés ———

type Car = { c: string; s: boolean };
type Ligne = Car[];
const chaine = (l: Ligne) => l.map((k) => k.c).join("");

function lireMarques(t: string): Car[] {
  const out: Car[] = [];
  let s = false;
  for (const c of t) {
    if (c === "_") s = !s;
    else out.push({ c, s });
  }
  if (s) throw new Error(`soulignement non fermé : « ${t} »`);
  return out;
}
const regler = (ctx: SKRSContext2D, taille: number) => {
  ctx.font = `${taille}px "${POLICE.texte}"`;
};
function morceaux(l: Ligne): { t: string; s: boolean }[] {
  const out: { t: string; s: boolean }[] = [];
  for (const k of l) {
    const d = out[out.length - 1];
    if (d && d.s === k.s) d.t += k.c;
    else out.push({ t: k.c, s: k.s });
  }
  return out;
}
const mesure = (ctx: SKRSContext2D, l: Ligne) => ctx.measureText(chaine(l)).width;
const sansFin = (l: Ligne) => {
  const r = [...l];
  while (r.length && r[r.length - 1].c === " ") r.pop();
  return r;
};

/** La place d'une ligne de base `bl` : sa marge et sa largeur, moins ses photos qu'elle croise (le plus grand des deux côtés). */
function place(b: Bloc, bl: number, taille: number, boites: Box[]): { x: number; l: number } {
  let segs: [number, number][] = [[b.x, b.x + b.largeur]];
  if (b.autour) {
    const h0 = bl - ASC * taille, h1 = bl + DESC * taille, m = b.marge ?? 26;
    for (const [bx, by, bw, bh] of boites) {
      if (h1 <= by || h0 >= by + bh) continue;
      segs = segs.flatMap(([a, z]): [number, number][] => {
        const out: [number, number][] = [];
        if (bx - m > a) out.push([a, Math.min(z, bx - m)]);
        if (bx + bw + m < z) out.push([Math.max(a, bx + bw + m), z]);
        return out;
      });
    }
  }
  const [a, z] = segs.sort((p, q) => q[1] - q[0] - (p[1] - p[0]))[0] ?? [b.x, b.x];
  return { x: a, l: z - a };
}

/** Coupe le texte mot à mot, chaque ligne à la largeur de sa place. */
function couper(ctx: SKRSContext2D, texte: string, base0: number, pas: number, taille: number, b: Bloc, boites: Box[]) {
  const lignes: { l: Ligne; x: number }[] = [];
  const placeDe = (i: number) => place(b, base0 + i * pas, taille, boites);
  for (const para of texte.split("\n")) {
    const mots: Ligne[] = [];
    let mot: Ligne = [];
    for (const k of lireMarques(para)) {
      mot.push(k);
      if (k.c === " ") {
        mots.push(mot);
        mot = [];
      }
    }
    if (mot.length) mots.push(mot);
    let ligne: Ligne = [];
    let p = placeDe(lignes.length);
    for (const m of mots) {
      const essai = [...ligne, ...m];
      if (ligne.length && mesure(ctx, sansFin(essai)) > p.l) {
        lignes.push({ l: sansFin(ligne), x: p.x });
        p = placeDe(lignes.length);
        ligne = [...m];
      } else ligne = essai;
      if (mesure(ctx, sansFin(ligne)) > p.l) throw new Error(`le mot « ${chaine(m).trim()} » ne tient pas en ${Math.round(p.l)} px`);
    }
    lignes.push({ l: sansFin(ligne), x: p.x });
  }
  return lignes;
}

function ecrire(ctx: SKRSContext2D, ligne: Ligne, x0: number, base: number, taille: number, couleur: string) {
  if (!ligne.length) return;
  regler(ctx, taille);
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.fillStyle = couleur;
  let x = x0;
  for (const m of morceaux(ligne)) {
    const w = ctx.measureText(m.t).width;
    ctx.fillText(m.t, x, base);
    if (m.s) {
      // Son soulignement : fin, sous la ligne de base, sans l'espace qui suit.
      const wp = ctx.measureText(m.t.trimEnd()).width;
      ctx.fillRect(Math.round(x), Math.round(base + taille * 0.1), Math.round(wp), Math.max(2, Math.round(taille * 0.05)));
    }
    x += w;
  }
}

/** Place un bloc : ses lignes, à la plus grande taille (100 % à 80 %) qui tient au-dessus de `max`. */
function placer(ctx: SKRSContext2D, s: Slide, b: Bloc, langue: string, idPost: string, boites: Box[], apres?: number) {
  const texte = ((s[langue] ?? {}) as Record<string, string>)[b.id];
  if (!texte) throw new Error(`${langue} : texte « ${b.id} » manquant`);
  for (let k = 1; k >= 0.795; k -= 0.025) {
    const taille = b.taille * k, pas = b.pas * k;
    regler(ctx, taille);
    let base0 = apres !== undefined ? apres + (b.ecart ?? 0) * k : b.base;
    let lignes;
    try {
      lignes = couper(ctx, texte, base0, pas, taille, b, boites);
      if (b.ancre === "bas") {
        if (b.autour) throw new Error("ancre bas : pas de contournement");
        if (lignes.length > (b.lignesMax ?? 2)) continue;
        base0 = b.base - (lignes.length - 1) * pas;
      }
    } catch (e) {
      if (String(e).includes("ancre bas")) throw e;
      continue;
    }
    const bas = base0 + (lignes.length - 1) * pas + DESC * taille;
    if (bas <= b.max) {
      if (k < 0.99) console.warn(`RÉDUIT ${idPost} ${langue} slide ${s.image.split("/").pop()} « ${b.id} » à ${Math.round(k * 100)} %`);
      return { lignes, base0, pas, taille };
    }
  }
  throw new Error(`${idPost} ${langue} : le texte « ${b.id} » de la slide ${s.image} ne tient pas au-dessus de ${b.max} px, même réduit à 80 % : raccourcis-le`);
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
  if (c.bord) {
    // Un filet autour du cadre : sa capture se détachait du blanc, la nôtre (crème) aussi.
    rectArrondi(ctx, c.cadre[0] + 1, c.cadre[1] + 1, c.cadre[2] - 2, c.cadre[3] - 2, Math.max(0, (c.rayon ?? 0) - 1));
    ctx.strokeStyle = c.bord;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

/** Rend une slide dans une langue : JPEG 1080 × 1350, sans métadonnées. */
export async function rendreSlide(post: Post, s: Slide, langue: string, qualite = 92): Promise<Buffer> {
  const sienne = await loadImage(join(RACINE, s.image));
  if (sienne.width !== L || sienne.height !== H) throw new Error(`${s.image} : ${sienne.width} × ${sienne.height}, pas ${L} × ${H} (npm run source)`);
  const c = createCanvas(L, H);
  const ctx = c.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = BLANC;
  ctx.fillRect(0, 0, L, H);
  // Ses photos, au pixel près.
  for (const [x, y, l, h] of s.garder) ctx.drawImage(sienne, x, y, l, h, x, y, l, h);
  if (s.capture) await poserCapture(ctx, s.capture, langue);
  const boites = [...s.garder, ...(s.capture ? [s.capture.cadre] : [])];
  const derniere = new Map<string, number>();
  for (const b of s.blocs) {
    if (b.suit && !derniere.has(b.suit)) throw new Error(`${post.id} : le bloc « ${b.id} » suit « ${b.suit} », qui doit venir avant lui`);
    const p = placer(ctx, s, b, langue, post.id, boites, b.suit ? derniere.get(b.suit) : undefined);
    p.lignes.forEach((l, i) => ecrire(ctx, l.l, l.x, p.base0 + i * p.pas, p.taille, b.couleur));
    derniere.set(b.id, p.base0 + (p.lignes.length - 1) * p.pas);
  }
  return retirerMetadonnees(c.toBuffer("image/jpeg", qualite));
}
