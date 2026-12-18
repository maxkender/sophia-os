// Le rendu des remakes de @youngsmertoo (Bovary).
//
// Sans IA (podz 100 % podz) : on part de SES slides (images/source/<son
// post>/<n>.jpg, relevées par `npm run veille` puis `npm run source`, en
// carré, 1440 × 1440). Son « hopecore » de boxe : en haut un bandeau clair
// (blanc cassé #F1F4ED, crème ou gris) avec son texte centré, un titre
// (« 1. Realization: », Archivo condensé noir) puis un paragraphe (Archivo
// Black, ou le condensé) ; en bas une photo d'un champion de boxe.
//
// Le rendu garde SA slide entière (sa photo au pixel près) et ne touche qu'à
// son bandeau : chaque `bloc` efface sa `zone` (repeinte de la couleur du
// bandeau, mesurée sur le pourtour de la zone : son bandeau est uni, rien
// n'est inventé), puis écrit le texte de la langue à SA taille, SON pas, SON
// espacement et SA couleur, centré sur SON axe (`cx`). `effacer` retire
// d'autres choses à lui de la même façon.
//
// Elle n'a pas de pub : LA slide Bovary (`app: true`, une seule, ni la
// couverture ni la dernière) est une étape AJOUTÉE à sa liste, dans son style
// (Adrien, 17/12 : « en mode "learn how to speak so you can learn how to
// think" ») : `bande` repeint SON bandeau (sa couleur, la hauteur qu'il faut)
// au-dessus d'une autre photo du même boxeur, prise dans un de ses posts (la
// partie photo de cette slide, sous son bandeau à elle, recadrée au centre).
//
// Un bloc garde sa première ligne de base (`ancre: "haut"`) ou sa dernière
// (`ancre: "bas"`). Un texte qui sort de ses bornes (`min`, `max`) est réduit,
// jusqu'à 75 % (ses tailles changent d'une slide à l'autre) ; au-delà, le
// rendu s'arrête : raccourcis-le. Dans un texte : `\n` force un retour à la
// ligne, `*mots*` passe en Archivo Black, `_mots_` est souligné.

import { createCanvas, loadImage, type SKRSContext2D } from "@napi-rs/canvas";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { POLICE } from "./polices.ts";

export const RACINE = join(import.meta.dirname, "..");
/** Ses slides en carré (1440 × 1440). */
export const L = 1440;
export const H = 1440;
/** Hauteurs d'Archivo (en em) : haut d'une capitale accentuée ou d'un « l », bas d'un « ą » ou d'un « p ». */
const ASC = 0.76;
const DESC = 0.24;
/** Son bandeau le plus courant (blanc cassé). */
export const BLANC = "#F1F4ED";

export type Box = [number, number, number, number];
export type Bloc = {
  /** L'id du texte dans la langue. */
  id: string;
  /** Sa police : « titre » (Archivo condensé, ses titres), « corps » (Archivo Black, ses paragraphes larges) ou « etroit » (Archivo condensé, ses paragraphes serrés). */
  police: "titre" | "corps" | "etroit";
  /** Taille (px), pas des lignes (px) et espacement des lettres (em), mesurés sur sa slide. */
  taille: number;
  pas: number;
  espacement?: number;
  /** Son encre (#rrggbb). */
  couleur: string;
  /** Sa marge gauche (texte aligné à gauche) ; ou `cx` : son axe (texte centré, le cas chez elle). */
  x?: number;
  cx?: number;
  /** La largeur où ses lignes se coupent. */
  largeur: number;
  /** La ligne de base de SA première ligne (`ancre: "haut"`, défaut) ou de SA dernière (`ancre: "bas"`). */
  base: number;
  ancre?: "haut" | "bas";
  /** Le bloc suit le bloc `suit` (son id) : sa première ligne de base tombe `ecart` px sous la dernière de celui-ci. */
  suit?: string;
  ecart?: number;
  /** Bornes du texte écrit : le haut de la première ligne ≥ `min`, le bas de la dernière ≤ `max`. */
  min: number;
  max: number;
  /** La zone de SON texte, effacée (repeinte du bandeau) avant d'écrire le nôtre. */
  zone: Box;
};
/** La slide Bovary : SON bandeau repeint (sa couleur, `hauteur` px), au-dessus de la photo de `image` prise sous `photo` (le bas du bandeau de cette slide-là) et recadrée au centre (`decalage` : de −1 haut à 1 bas). */
export type Bande = { hauteur: number; couleur: string; photo: number; decalage?: number };
export type Slide = {
  /** Sa slide (images/source/<son post>/<n>.jpg) : gardée entière, seul son bandeau change. */
  image: string;
  /** LA slide Bovary (l'étape ajoutée). */
  app?: boolean;
  /** La slide Bovary : son bandeau sur une autre de ses photos du même boxeur. */
  bande?: Bande;
  blocs: Bloc[];
  /** Ses images, [x, y, l, h] : aucune de nos lignes n'y entre. */
  evite?: Box[];
  /** D'autres zones à lui, effacées de la même façon. */
  effacer?: Box[];
  /** La couleur de son bandeau, mesurée sur sa slide : les zones en sont repeintes telles quelles (son texte touche parfois le bas du bandeau, contre la photo : le pourtour de la zone n'y est pas uni). */
  fond?: string;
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
  /** D'où vient chaque image : ses slides (son post, sa slide). */
  images: Record<string, Provenance>;
  slides: Slide[];
  type_bleo?: "full_test" | "declinaison";
  parent_contenu_id?: string;
  /** Un remake d'un post prouvé (pods/ROUTINE.md §4.4) : son lien. */
  remake_de?: string;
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
/** Une langue est complète quand le titre, la légende et chaque texte de chaque slide sont écrits. */
export function languesCompletes(post: Post): string[] {
  return Object.keys(post.titre).filter(
    (l) =>
      (post.titre[l] ?? "").trim() !== "" &&
      (post.legendes[l] ?? "").trim() !== "" &&
      post.slides.every((s) => ids(s).every((i) => typeof (s[l] as Record<string, string> | undefined)?.[i] === "string" && (s[l] as Record<string, string>)[i].trim() !== "")),
  );
}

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
  ctx.font = `${taille}px "${gras ? POLICE.corps : POLICE[b.police]}"`;
  ctx.letterSpacing = `${(b.espacement ?? 0) * taille}px`;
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
    for (const k of lireMarques(para, false)) {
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
    ctx.fillStyle = b.couleur;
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
  for (let k = 1; k >= 0.745; k -= 0.025) {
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
  throw new Error(`${idPost} ${langue} : le texte « ${b.id} » de la slide ${s.image} ne tient pas entre ${b.min} et ${b.max} px (ou touche une de ses images), même réduit à 75 % : raccourcis-le`);
}

/** La slide Bovary : SON bandeau repeint au-dessus d'une autre de ses photos du même boxeur (la partie sous son bandeau à elle, recadrée au centre pour remplir le bas). */
async function poserBande(ctx: SKRSContext2D, s: Slide) {
  const b = s.bande!;
  const img = await loadImage(join(RACINE, s.image));
  const k = img.width / L;
  const sy = b.photo * k, sh = img.height - sy;
  const dl = L, dh = H - b.hauteur;
  // Recadrer la photo (img.width × sh) pour couvrir dl × dh sans la déformer.
  let cx = 0, cy = sy, cl = img.width, ch = sh;
  if (cl / ch > dl / dh) { cl = ch * (dl / dh); cx = (img.width - cl) / 2; }
  else { ch = cl * (dh / dl); cy = sy + (sh - ch) * (((b.decalage ?? 0) + 1) / 2); }
  ctx.fillStyle = b.couleur;
  ctx.fillRect(0, 0, L, H);
  ctx.drawImage(img, cx, cy, cl, ch, 0, b.hauteur, dl, dh);
}

/** Rend une slide dans une langue : JPEG 1440 × 1440, sans métadonnées. */
export async function rendreSlide(post: Post, s: Slide, langue: string, qualite = 92): Promise<Buffer> {
  const c = createCanvas(L, H);
  const ctx = c.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  if (s.bande) await poserBande(ctx, s);
  else {
    const sienne = await loadImage(join(RACINE, s.image));
    if (sienne.width !== L || sienne.height !== H) throw new Error(`${s.image} : ${sienne.width} × ${sienne.height}, pas ${L} × ${H} (npm run source)`);
    ctx.drawImage(sienne, 0, 0);
  }
  // D'abord tout effacer (sur SA slide intacte), puis écrire.
  const zones = [...(s.effacer ?? []), ...s.blocs.map((b) => b.zone)];
  const couleurs = zones.map((z) => s.fond ?? fondAutour(ctx, z));
  zones.forEach((z, i) => {
    ctx.fillStyle = couleurs[i];
    ctx.fillRect(z[0], z[1], z[2], z[3]);
  });
  const derniere = new Map<string, number>();
  for (const b of s.blocs) {
    if (b.suit && !derniere.has(b.suit)) throw new Error(`${post.id} : le bloc « ${b.id} » suit « ${b.suit} », qui doit venir avant lui`);
    const p = placer(ctx, s, b, langue, post.id, b.suit ? derniere.get(b.suit) : undefined);
    p.lignes.forEach((l, i) => ecrire(ctx, l, b, p.base0 + i * p.pas, p.taille));
    derniere.set(b.id, p.base0 + (p.lignes.length - 1) * p.pas);
  }
  return retirerMetadonnees(c.toBuffer("image/jpeg", qualite));
}
