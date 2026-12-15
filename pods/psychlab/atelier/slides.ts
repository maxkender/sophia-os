// Le rendu des remakes de @psychlab0 (Sophia).
//
// Sans IA (comme les podz 40 à 42 : « l'idée est de scrape ») : on part de
// SES slides (9:16, ramenées à 1080 × 1920 par `npm run source`), au pixel
// près. Seuls ses TEXTES sont réécrits dans la langue du compte, sur un fond
// PROPRE : sous chaque texte, on reprend SON fond sans texte (`npm run fond` :
// sa même photo prise sur ses autres slides, où le texte est ailleurs), jamais
// un reste de ses lettres, jamais un aplat.
// - `couverture` : le titre de sa couverture (« psychology topics to explore
//   when you're bored »), en Playfair Display italique, blanc chaud, centré ;
// - `titre` : le nom de son point (« The Pygmalion Effect: »), en Cormorant
//   Garamond, centré ;
// - `texte` : sa définition, en Cormorant Garamond, centrée, sur ses lignes ;
// - `sophia` : le LOGO de Sophia (son icône arrondie, ombre douce), jamais une
//   capture de l'appli (Adrien, 20/11) ;
// - `efface` : une zone rendue à son fond propre, sans rien écrire ;
// - `flou` : une zone floutée, fondue sur ses bords (une marque lisible).
// Effacer (la zone d'un texte, ou `efface`) : `fond` sur la slide (le fond
// propre de `npm run fond`, images/fond/<nom>.jpg), recopié tel quel dans la
// zone. Sans `fond`, une zone de texte arrête le rendu (aucun reste de son texte).
// Coordonnées en 1080 × 1920, la sortie aussi. Un texte qui ne tient pas dans
// sa zone (même réduit) arrête le rendu.

import { createCanvas, loadImage, type Image } from "@napi-rs/canvas";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { POLICE } from "./polices.ts";

export const RACINE = join(import.meta.dirname, "..");
export const L = 1080;
export const H = 1920;
export const ICONE_SOPHIA = "assets/sophia/icone.jpg";

type Style = { police: string; taille: number; pas: number; min: number; lignes: number; couleur: string };
/** Ses réglages, mesurés sur ses slides (01/12) : ses lignes, leurs largeurs et leur pas. */
const STYLE: Record<"couverture" | "titre" | "texte", Style> = {
  couverture: { police: POLICE.couverture, taille: 60, pas: 1.17, min: 0.72, lignes: 3, couleur: "rgb(233,228,224)" },
  titre: { police: POLICE.texte, taille: 58, pas: 1.19, min: 0.75, lignes: 2, couleur: "rgb(242,235,229)" },
  texte: { police: POLICE.texte, taille: 58.5, pas: 1.19, min: 0.78, lignes: 8, couleur: "rgb(242,235,229)" },
};

export type Zone = {
  id: string;
  type: "couverture" | "titre" | "texte" | "sophia" | "efface" | "flou";
  /** x, y, largeur, hauteur, dans sa slide (1080 × 1920). */
  box: [number, number, number, number];
  /** Taille de départ ; sinon celle du type. */
  taille?: number;
  /** `texte` : « haut » pose la première ligne en haut de la zone ; sinon le bloc est centré (comme chez lui). */
  ancre?: "haut" | "centre";
  /** Couleur du texte (ex. un texte sombre sur une carte claire) ; sinon celle du type. */
  couleur?: string;
};
export type Slide = {
  image: string;
  /** Son fond propre (images/fond/<nom>.jpg, `npm run fond`), recopié sous chaque zone. */
  fond?: string;
  zones: Zone[];
  [langue: string]: unknown;
};
export type Source = { source: string; url?: string; slide?: number; banque?: string };
export type Post = {
  id: string;
  format: "remake";
  source: { url: string; vues: number; publie_le?: string; accroche: string };
  titre: Record<string, string>;
  legendes: Record<string, string>;
  musique: { titre: string; url: string };
  notes?: string;
  /** D'où vient chaque image : ses slides (son post, sa slide). */
  images?: Record<string, Source>;
  slides: Slide[];
  type_bleo?: "full_test" | "declinaison";
  parent_contenu_id?: string;
  /** Qualité JPEG du rendu (84 par défaut) : un deck de 7 slides × 7 langues à 84 dépasse ce que la fonction `pods` accepte (HTTP 546). */
  qualite_jpeg?: number;
};

export function lirePost(id: string): Post {
  return JSON.parse(readFileSync(join(RACINE, "posts", `${id}.json`), "utf8")) as Post;
}
const AVEC_TEXTE = new Set(["couverture", "titre", "texte"]);
export const textes = (s: Slide, langue: string) => s[langue] as Record<string, string> | undefined;
/** Une langue est complète quand le titre, la légende et chaque zone de texte ont le leur. */
export function languesCompletes(post: Post): string[] {
  return Object.keys(post.titre).filter(
    (l) =>
      post.legendes[l] &&
      post.slides.every((s) => {
        const besoin = s.zones.filter((z) => AVEC_TEXTE.has(z.type));
        if (!besoin.length) return true;
        const t = textes(s, l);
        return !!t && besoin.every((z) => typeof t[z.id] === "string" && t[z.id].trim() !== "");
      }),
  );
}
/** La slide Sophia, que l'OS marque `position_sophia`. */
export const estSlideApp = (s: Slide) => s.zones.some((z) => z.type === "sophia");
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
function police(ctx: Ctx, nom: string, taille: number) {
  ctx.font = `${taille}px "${nom}"`;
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
function ajuste(ctx: Ctx, st: Style, texte: string, depart: number, l: number, h: number, ou: string): { taille: number; lignes: string[] } {
  for (let t = depart; t >= depart * st.min; t -= Math.max(0.5, depart * 0.015)) {
    police(ctx, st.police, t);
    const ls = coupe(ctx, texte, l);
    if (!ls.some((x) => ctx.measureText(x).width > l) && ls.length <= st.lignes && (ls.length - 1) * t * st.pas + t <= h) return { taille: t, lignes: ls };
  }
  throw new Error(`${ou} : « ${texte.slice(0, 80)} » ne tient pas dans sa zone (${l} × ${h}), même réduit à ${Math.round(st.min * 100)} %`);
}

// --- Les cases : fond propre, logo de Sophia, flou -----------------------------

/** Rend la zone à son fond propre : le même endroit de son fond sans texte. */
async function effacer(ctx: Ctx, fond: string, [x, y, l, h]: Zone["box"]) {
  const f = await image(fond);
  if (f.width !== L || f.height !== H) throw new Error(`${fond} : ${f.width} × ${f.height}, attendu ${L} × ${H}`);
  ctx.drawImage(f, x, y, l, h, x, y, l, h);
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
/** Le logo de Sophia (son icône arrondie, ombre douce), centré dans la case. */
async function caseSophia(ctx: Ctx, [x, y, l, h]: Zone["box"]) {
  const lg = Math.min(l, h);
  const lx = x + (l - lg) / 2;
  const ly = y + (h - lg) / 2;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = 34;
  ctx.shadowOffsetY = 10;
  rectArrondi(ctx, lx, ly, lg, lg, lg * 0.225);
  ctx.fillStyle = "#FCF4E8";
  ctx.fill();
  ctx.restore();
  ctx.save();
  rectArrondi(ctx, lx, ly, lg, lg, lg * 0.225);
  ctx.clip();
  ctx.drawImage(await image(ICONE_SOPHIA), lx, ly, lg, lg);
  ctx.restore();
}
/** Une zone floutée, fondue sur ses bords : une marque lisible (réduite puis agrandie, deux fois). */
function flouter(ctx: Ctx, [x, y, l, h]: Zone["box"]) {
  const m = 10;
  const X = Math.max(0, x - m), Y = Math.max(0, y - m);
  const W = Math.min(L, x + l + m) - X, Hh = Math.min(H, y + h + m) - Y;
  const k = 10;
  const petit = createCanvas(Math.max(1, Math.round(W / k)), Math.max(1, Math.round(Hh / k)));
  const p = petit.getContext("2d");
  p.imageSmoothingQuality = "high";
  p.drawImage(ctx.canvas, X, Y, W, Hh, 0, 0, petit.width, petit.height);
  const flou = createCanvas(W, Hh);
  const f = flou.getContext("2d");
  f.imageSmoothingQuality = "high";
  f.drawImage(petit, 0, 0, petit.width, petit.height, 0, 0, W, Hh);
  // Fondu sur les bords (m px), pour ne pas laisser de cadre.
  f.globalCompositeOperation = "destination-in";
  const gx = f.createLinearGradient(0, 0, W, 0);
  gx.addColorStop(0, "rgba(0,0,0,0)");
  gx.addColorStop(m / W, "rgba(0,0,0,1)");
  gx.addColorStop(1 - m / W, "rgba(0,0,0,1)");
  gx.addColorStop(1, x + l + m > L ? "rgba(0,0,0,1)" : "rgba(0,0,0,0)");
  f.fillStyle = gx;
  f.fillRect(0, 0, W, Hh);
  const gy = f.createLinearGradient(0, 0, 0, Hh);
  gy.addColorStop(0, "rgba(0,0,0,0)");
  gy.addColorStop(m / Hh, "rgba(0,0,0,1)");
  gy.addColorStop(1 - m / Hh, "rgba(0,0,0,1)");
  gy.addColorStop(1, "rgba(0,0,0,0)");
  f.fillStyle = gy;
  f.fillRect(0, 0, W, Hh);
  ctx.drawImage(flou, X, Y);
}

// ---------------------------------------------------------------------------

export async function rendreSlide(post: Post, s: Slide, langue: string): Promise<Buffer> {
  const n = post.slides.indexOf(s) + 1;
  const ou = `${post.id} ${langue} #${n}`;
  const src = await image(s.image);
  if (src.width !== L || src.height !== H) throw new Error(`${ou} : ${s.image} fait ${src.width} × ${src.height}, attendu ${L} × ${H} (npm run source les y ramène)`);
  const c = createCanvas(L, H);
  const ctx = c.getContext("2d");
  ctx.drawImage(src, 0, 0);
  const t = textes(s, langue) ?? {};
  // D'abord les fonds (chaque zone de texte et chaque `efface`), puis le reste par-dessus.
  for (const z of s.zones) {
    const [x, y, l, h] = z.box;
    if (x < 0 || y < 0 || x + l > L || y + h > H) throw new Error(`${ou} : la zone ${z.id} sort de la slide`);
    if (AVEC_TEXTE.has(z.type) || z.type === "efface") {
      if (!s.fond) throw new Error(`${ou} : la zone ${z.id} sans fond propre (\`fond\` de la slide, npm run fond) : son texte resterait dessous`);
      await effacer(ctx, s.fond, z.box);
    }
  }
  for (const z of s.zones) {
    const [x, y, l, h] = z.box;
    if (z.type === "flou") {
      flouter(ctx, z.box);
      continue;
    }
    if (z.type === "sophia") {
      await caseSophia(ctx, z.box);
      continue;
    }
    if (z.type === "efface") continue;
    const texte = t[z.id];
    if (typeof texte !== "string" || !texte.trim()) throw new Error(`${ou} : texte manquant pour la zone ${z.id}`);
    const st = STYLE[z.type];
    const r = ajuste(ctx, st, texte, z.taille ?? st.taille, l, h, `${ou} ${z.id}`);
    police(ctx, st.police, r.taille);
    const pasL = r.taille * st.pas;
    const bloc = (r.lignes.length - 1) * pasL + r.taille;
    const base0 = (z.ancre === "haut" ? y : y + (h - bloc) / 2) + r.taille * 0.78;
    ctx.fillStyle = z.couleur ?? st.couleur;
    for (const [i, ln] of r.lignes.entries()) {
      const w = ctx.measureText(ln).width;
      ctx.fillText(ln, x + (l - w) / 2, base0 + i * pasL);
    }
  }
  // Qualité 84 : 7 langues × 6 photos plein format doivent tenir dans un dépôt (la fonction `pods`
  // refuse un corps de 30 Mo : HTTP 546).
  return retirerMetadonnees(c.toBuffer("image/jpeg", post.qualite_jpeg ?? 84));
}
