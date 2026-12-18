// Le rendu des slides du podz 62 (@arkutstudios) : SES moodboards, au pixel près.
//
// Chacune de ses slides est un fond blanc 9:16 (2160 × 3840) avec UNE photo en 4:3
// au milieu (2160 × 1620, de y = 1110 à 2730). On les reprend à moitié taille :
// 1080 × 1920, la photo dans BANDE (y = 555 à 1365).
// Une slide du post :
//   - `image` : SA slide (images/source/<son post>/<n>.jpg, `npm run source`) ;
//   - `fond` : la même, son texte retiré sans IA (`npm run fond`, la retouche FSR
//     d'OpenCV), quand on réécrit son texte dans chaque langue ;
//   - `tableau` : un tableau du domaine public du Met (images/tableaux/<nom>.jpg,
//     `npm run tableau`) posé dans la bande, à la place de sa photo : la slide
//     Artura (`artura: true`), une seule, au milieu ;
//   - `flous` : une marque lisible floutée en douceur ([x, y, l, h] sur 1080 × 1920) ;
//   - `texte` : son texte réécrit dans chaque langue, à son style :
//       « carte »      : sa carte de citation (« THE ONLY LIMIT IS YOUR MIND ») :
//                        manuscrite (Mynerve), blanche, en capitales, centrée ;
//       « sous-titre » : un sous-titre de film (« Please keep your dreams alive. ») :
//                        Arimo blanc, centré en bas de la photo ;
//       « libre »      : ses autres cartes, réglées à la main (police, couleur,
//                        alignement, position, `etroit` pour sa sans-serif étroite
//                        blanche sur bleu, « Forget all the reasons… ») ;
//   - `aplat` : un rectangle d'une seule couleur (sa couleur de fond) posé sur sa
//     slide : un tweet devient une carte de citation sans nom, @ ni avatar
//     (« worst case scenario I'll make it… » sur blanc), la phrase réécrite en « libre ».
// Aucune image générée : ses photos, la banque de l'OS ou un tableau du Met.

import { createCanvas, GlobalFonts, loadImage, type SKRSContext2D } from "@napi-rs/canvas";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";

export const RACINE = join(import.meta.dirname, "..");
export const L = 1080;
export const H = 1920;
/** Sa photo en 4:3, au milieu du fond blanc. */
export const BANDE = { x: 0, y: 555, l: 1080, h: 810 } as const;
/** Ses slides en paysage (@futureunreleased, 16:9) : 1920 × 1080, sa photo plein cadre. */
export const PAYSAGE = { L: 1920, H: 1080, BANDE: { x: 0, y: 0, l: 1920, h: 1080 } } as const;
/** Les dimensions d'un post : 9:16 avec sa bande 4:3 (par défaut), ou paysage 16:9. */
export const dims = (post: { cadre?: "9:16" | "16:9" }) =>
  post.cadre === "16:9" ? PAYSAGE : ({ L, H, BANDE } as const);

GlobalFonts.registerFromPath(join(RACINE, "polices", "Mynerve-Regular.ttf"), "Mynerve");
GlobalFonts.registerFromPath(join(RACINE, "polices", "Arimo-Regular.ttf"), "Arimo");
// Ses sous-titres gras (« Life is this. ») et sa carte grasse en dégradé (« INSPIRED BY THE FEAR… ») : Inter (SIL OFL 1.1).
GlobalFonts.registerFromPath(join(RACINE, "polices", "Inter-Bold.otf"), "InterGras");
GlobalFonts.registerFromPath(join(RACINE, "polices", "Inter-ExtraBold.otf"), "InterTresGras");
// Sa carte tamponnée en grotesque très étroite (« CAN'T RUSH GREATNESS ») : Fira Sans Extra Condensed Black (SIL OFL 1.1).
GlobalFonts.registerFromPath(join(RACINE, "polices", "FiraSansExtraCondensed-Black.ttf"), "FiraEtroite");
// Sa carte sur mur bleu en capitales à empattements (« EVERYTHING YOU WANT… ») : Liberation Serif Bold (SIL OFL 1.1).
GlobalFonts.registerFromPath(join(RACINE, "polices", "LiberationSerif-Bold.ttf"), "SerifGras");

export type Texte = {
  style: "carte" | "sous-titre" | "libre";
  /** « libre » : police, couleur (#fff par défaut), alignement, x (gauche, ou centre si « centre »), largeur, interligne (× taille), etroit (échelle horizontale), capitales ; y = ligne de base de la 1re ligne, ou le bloc centré dans la bande sans y. */
  police?: "Arimo" | "Mynerve" | "InterGras" | "InterTresGras" | "FiraEtroite" | "SerifGras";
  /** « libre », justifié : la dernière ligne aussi (sa carte en bloc, « OF          FEAR »). */
  justifierTout?: boolean;
  /** « libre » : l'encre usée d'un tampon (0 à 1) : bords granuleux et trous, sur un bruit fixe (sans IA). */
  usure?: number;
  /** « libre » : étire les lettres en hauteur (1 = normal). */
  hauteur?: number;
  /** Sous-titre : sa boîte sombre de sous-titre (zone [x, y, l, h] de la sienne, gardée) ; une ligne plus large la prolonge de la même couleur. */
  boite?: { couleur: string; zone: [number, number, number, number] };
  /** Une police en italique (son sous-titre « start over. »). */
  italique?: boolean;
  /** « libre » : l'épaisseur d'un contour de la même couleur (px), pour son feutre épais (« Everything I want… »). */
  epais?: number;
  /** « libre » : un dégradé vertical du haut au bas du bloc de texte, à la place de `couleur`. */
  degrade?: [string, string];
  couleur?: string;
  alignement?: "gauche" | "centre" | "justifie";
  x?: number;
  interligne?: number;
  etroit?: number;
  capitales?: boolean;
  /** Taille de la police (px sur 1080 × 1920) ; par défaut 92 (carte) ou 36 (sous-titre). */
  taille?: number;
  /** Largeur maximale d'une ligne (carte) ; par défaut 520. */
  largeur?: number;
  /** Ligne de base du sous-titre (px) ; par défaut 1322, comme le sien. */
  y?: number;
  /** Le texte dans chaque langue (« \n » force une ligne). */
  textes: Record<string, string>;
};
export type Slide = {
  image: string;
  fond?: string;
  /** Pour `npm run fond` : le rectangle où retirer ses lettres claires ([x, y, l, h] sur 1080 × 1920) et le seuil de clarté. */
  effacer?: Effacer | Effacer[];
  tableau?: { src: string; /** centre (x, y) et largeur l du cadrage 4:3, de 0 à 1 ; tout le tableau par défaut */ cadre?: [number, number, number] };
  flous?: [number, number, number, number][];
  /** Un aplat de sa couleur de fond ([x, y, l, h], la bande par défaut) : ce qu'il couvre disparaît (le nom, le @ et l'avatar d'un tweet). */
  aplat?: Aplat | Aplat[];
  texte?: Texte | Texte[];
  artura?: boolean;
};
export type Effacer = { zone: [number, number, number, number]; seuil?: number; dilate?: number; sombre?: boolean };
export type Aplat = { couleur: string; zone?: [number, number, number, number] };
export type Source = { source: string; url?: string; slide?: number; met?: string; banque?: string };
export type Post = {
  id: string;
  format: "remake";
  /** « 16:9 » : ses slides sont en paysage (@futureunreleased) ; 9:16 par défaut. */
  cadre?: "9:16" | "16:9";
  source: { url: string; vues: number; publie_le?: string; accroche: string };
  type_bleo?: "full_test" | "declinaison";
  parent_contenu_id?: string;
  remake_de?: string;
  titre: Record<string, string>;
  legendes: Record<string, string>;
  musique: { titre: string; url: string | null };
  images?: Record<string, Source>;
  notes?: string;
  slides: Slide[];
};

export function lirePost(id: string): Post {
  return JSON.parse(readFileSync(join(RACINE, "posts", `${id}.json`), "utf8")) as Post;
}
export const estSlideApp = (s: Slide) => s.artura === true;
const textesDe = (s: Slide): Texte[] => (s.texte ? [s.texte].flat() : []);
export const textesSlide = (s: Slide, langue: string) => textesDe(s).map((t) => t.textes[langue] ?? "").join("\n");
/** Les langues où le titre, la légende et chaque texte sont écrits. */
export function languesCompletes(post: Post): string[] {
  return Object.keys(post.titre).filter(
    (l) => post.titre[l]?.trim() && post.legendes[l]?.trim() && post.slides.every((s) => textesDe(s).every((t) => t.textes[l]?.trim())),
  );
}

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

/** Une slide rendue dans une langue : JPEG 1080 × 1920, sans métadonnées. */
export async function rendreSlide(post: Post, s: Slide, langue: string): Promise<Buffer> {
  // En paysage, L, H et BANDE sont ceux du 16:9 dans tout le rendu.
  const { L, H, BANDE } = dims(post);
  const c = createCanvas(L, H);
  const ctx = c.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, L, H);
  ctx.drawImage(await loadImage(readFileSync(join(RACINE, s.fond ?? s.image))), 0, 0, L, H);

  for (const a of s.aplat ? [s.aplat].flat() : []) {
    const [x, y, l, h] = a.zone ?? [BANDE.x, BANDE.y, BANDE.l, BANDE.h];
    ctx.fillStyle = a.couleur;
    ctx.fillRect(x, y, l, h);
  }

  if (s.tableau) {
    const t = await loadImage(readFileSync(join(RACINE, s.tableau.src)));
    const [cx, cy, cl] = s.tableau.cadre ?? [0.5, 0.5, 1];
    let w = cl * t.width;
    let h = (w * BANDE.h) / BANDE.l;
    if (h > t.height) (h = t.height), (w = (h * BANDE.l) / BANDE.h);
    const sx = Math.min(Math.max(0, cx * t.width - w / 2), t.width - w);
    const sy = Math.min(Math.max(0, cy * t.height - h / 2), t.height - h);
    ctx.drawImage(t, sx, sy, w, h, BANDE.x, BANDE.y, BANDE.l, BANDE.h);
  }

  for (const [x, y, l, h] of s.flous ?? []) {
    // Un flou doux, en ellipse aux bords fondus : la marque disparaît, la photo reste.
    const morceau = createCanvas(l, h);
    const m = morceau.getContext("2d");
    m.filter = "blur(9px)";
    m.drawImage(c, x - 20, y - 20, l + 40, h + 40, -20, -20, l + 40, h + 40);
    m.filter = "none";
    m.globalCompositeOperation = "destination-in";
    const r = Math.max(l, h) / 2;
    const g = m.createRadialGradient(r, r, r * 0.6, r, r, r);
    g.addColorStop(0, "rgba(0,0,0,1)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    m.setTransform(l / (2 * r), 0, 0, h / (2 * r), 0, 0);
    m.fillStyle = g;
    m.fillRect(0, 0, 2 * r, 2 * r);
    m.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(morceau, x, y);
  }

  // Plusieurs textes sur une slide (ses deux sous-titres de Suits) : un tableau de `texte`.
  for (const t of s.texte ? [s.texte].flat() : []) {
    const texte = t.textes[langue];
    if (!texte?.trim()) throw new Error(`texte ${langue} manquant`);
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    if (t.style === "libre") {
      const e = t.etroit ?? 1;
      const v = t.hauteur ?? 1;
      // Avec `usure`, le texte est d'abord posé sur un calque, puis usé, puis collé.
      const calque = t.usure ? createCanvas(L, H) : null;
      const cx = calque ? calque.getContext("2d") : ctx;
      ctx.fillStyle = t.couleur ?? "#ffffff";
      const brut = t.capitales ? texte.toLocaleUpperCase(langue === "el" ? "el" : langue.slice(0, 2)) : texte;
      // Une langue plus longue que la sienne : la taille baisse jusqu'à tenir dans la bande (88 % de sa hauteur).
      let taille = t.taille ?? 60;
      let ls: string[] = [];
      for (;;) {
        ctx.font = `${taille}px ${t.police ?? "Arimo"}`;
        ls = lignes(ctx, brut, (t.largeur ?? 900) / e);
        // Une ligne forcée (« \n ») trop large ne se recoupe pas : la taille baisse.
        const tropLarge = brut.split("\n").some((l) => brut.includes("\n") && ctx.measureText(l).width > (t.largeur ?? 900) / e) ||
          ls.some((l) => ctx.measureText(l).width > (t.largeur ?? 900) / e);
        // La hauteur réelle du bloc compte l'étirement vertical (`hauteur`) et la marge des accents.
        if ((ls.length * taille * (t.interligne ?? 1.25) * v + taille * 0.25 <= BANDE.h * 0.88 && !tropLarge) || taille < 20) break;
        taille *= 0.96;
      }
      const pas = taille * (t.interligne ?? 1.25);
      const haut = t.y ?? BANDE.y + BANDE.h / 2 - ((ls.length - 1) * pas) / 2 + taille * 0.36;
      if (t.degrade) {
        const g = ctx.createLinearGradient(0, haut - taille * 0.75, 0, haut + (ls.length - 1) * pas);
        g.addColorStop(0, t.degrade[0]);
        g.addColorStop(1, t.degrade[1]);
        ctx.fillStyle = g;
      }
      const centre = t.alignement === "centre";
      cx.font = ctx.font;
      cx.fillStyle = ctx.fillStyle;
      cx.textBaseline = "alphabetic";
      cx.textAlign = centre ? "center" : "left";
      cx.save();
      cx.translate(0, haut);
      cx.scale(e, v);
      cx.translate(0, -haut);
      const x0 = (t.x ?? (centre ? L / 2 : 60)) / e;
      const large = (t.largeur ?? 900) / e;
      ls.forEach((ligne, i) => {
        const mots = ligne.split(" ");
        // Justifié comme sa carte : l'espace réparti entre les mots, sauf la dernière ligne.
        if (t.alignement === "justifie" && (i < ls.length - 1 || t.justifierTout) && mots.length > 1) {
          const plein = mots.reduce((s, m) => s + ctx.measureText(m).width, 0);
          const blanc = (large - plein) / (mots.length - 1);
          let x = x0;
          for (const m of mots) (cx.fillText(m, x, haut + (i * pas) / v), (x += ctx.measureText(m).width + blanc));
        } else {
          if (t.epais) {
            cx.lineWidth = t.epais / e;
            cx.lineJoin = "round";
            cx.strokeStyle = cx.fillStyle;
            cx.strokeText(ligne, x0, haut + (i * pas) / v);
          }
          cx.fillText(ligne, x0, haut + (i * pas) / v);
        }
      });
      cx.restore();
      if (calque && t.usure) {
        // L'encre usée : le calque adouci, puis seuillé sur un bruit fixe (grain fin + taches),
        // ce qui ronge les bords et ouvre des trous comme un tampon.
        const doux = createCanvas(L, H);
        const dctx = doux.getContext("2d");
        dctx.filter = "blur(2.5px)";
        dctx.drawImage(calque, 0, 0);
        const img = dctx.getImageData(0, 0, L, H);
        const d = img.data;
        const h = (x: number, y: number) => {
          let n = (x * 374761393 + y * 668265263) ^ 0x5bd1e995;
          n = Math.imul(n ^ (n >>> 13), 1274126177);
          return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
        };
        const tache = (x: number, y: number, p: number) => {
          const gx = Math.floor(x / p), gy = Math.floor(y / p), fx = x / p - gx, fy = y / p - gy;
          const a = h(gx, gy), b = h(gx + 1, gy), c = h(gx, gy + 1), dd = h(gx + 1, gy + 1);
          return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + dd * fx) * fy;
        };
        const u = t.usure;
        for (let y = 0; y < H; y++) {
          for (let x = 0; x < L; x++) {
            const k = (y * L + x) * 4 + 3;
            if (!d[k]) continue;
            const bruit = 0.55 * (h(x, y) - 0.5) + 0.45 * (tache(x, y, 18) - 0.5) + 0.6 * Math.max(0, tache(x, y, 90) - 0.72);
            d[k] = d[k] / 255 - u * bruit > 0.5 ? 255 : 0;
          }
        }
        dctx.putImageData(img, 0, 0);
        ctx.drawImage(doux, 0, 0);
      }
    } else if (t.style === "carte") {
      const taille = t.taille ?? 92;
      ctx.font = `${taille}px Mynerve`;
      const ls = lignes(ctx, texte.toLocaleUpperCase(langue === "el" ? "el" : langue.slice(0, 2)), t.largeur ?? 520);
      const pas = taille * 1.12;
      const haut = BANDE.y + BANDE.h / 2 - ((ls.length - 1) * pas) / 2 + taille * 0.32;
      ls.forEach((ligne, i) => ctx.fillText(ligne, L / 2, haut + i * pas));
    } else {
      const taille = t.taille ?? 36;
      ctx.font = `${t.italique ? "italic " : ""}${taille}px ${t.police ?? "Arimo"}`;
      ctx.fillStyle = t.couleur ?? "#ffffff";
      ctx.shadowColor = "rgba(0,0,0,0.55)";
      ctx.shadowBlur = 6;
      ctx.shadowOffsetY = 1;
      // La largeur d'une ligne de sous-titre : 900 px en 9:16, 1600 px en paysage.
      const ls = lignes(ctx, texte, BANDE.l === 1080 ? 900 : 1600);
      // Par défaut, en bas de sa photo : 1322 en 9:16, à 50 px du bas en paysage.
      const base = t.y ?? BANDE.y + BANDE.h - (BANDE.h === 810 ? 43 : 50);
      if (t.boite) {
        const [bx, by, bl, bh] = t.boite.zone;
        const cxm = t.x ?? L / 2;
        const large = Math.max(...ls.map((l) => ctx.measureText(l).width)) / 2 + 16;
        ctx.save();
        ctx.shadowColor = "transparent";
        ctx.fillStyle = t.boite.couleur;
        if (cxm - large < bx) ctx.fillRect(cxm - large, by, bx - (cxm - large), bh);
        if (cxm + large > bx + bl) ctx.fillRect(bx + bl, by, cxm + large - (bx + bl), bh);
        ctx.restore();
        ctx.fillStyle = t.couleur ?? "#ffffff";
      }
      // `x` : le centre de son sous-titre quand il n'est pas au milieu (« I am more. »).
      ls.forEach((ligne, i) => ctx.fillText(ligne, t.x ?? L / 2, base - (ls.length - 1 - i) * taille * 1.25));
      ctx.shadowColor = "transparent";
    }
  }
  return retirerMetadonnees(c.toBuffer("image/jpeg", 92));
}
