// Le rendu des remakes de @kittyglows.skin (Calyra).
//
// Sans IA, comme les podz 40 à 43 : on part de SES slides (9:16, ramenées à
// 1080 × 1920 par `npm run source`). Son fond est blanc (254) : ses photos,
// ses étoiles dessinées, ses « No.1 » soulignés et son chaton restent au
// pixel près ; seuls ses TEXTES sont effacés (rendus à son blanc) et réécrits
// dans la langue du compte, dans des polices proches des siennes :
// - `couverture` : son titre de couverture (« top 4 ways you're quietly
//   making your face ugly: »), en Ribeye, centré ;
// - `petit` : sa petite ligne de couverture (« (backed by actual research &
//   studies) »), en TikTok Sans SemiBold, centrée ;
// - `titre` : le conseil (« you're too lazy to wipe your phone »), en
//   Gelasio (proche de Georgia), justifié comme chez elle ;
// - `texte` : ses paragraphes, en Gelasio justifié ; `**mot**` en gras ; une
//   ligne vide sépare deux paragraphes ; un paragraphe `[[…]]` est sa
//   source (petite, grise, non justifiée) ;
// - `italique` : ses lignes de fin (« thanks for reading. »), en Gelasio italique ;
// - `image` : une de ses photos remplacée (une célébrité, un personnage de
//   dessin animé, une marque) par une photo de la banque de l'OS (`src`),
//   recadrée dans la même case (`cadre` : la partie de la photo à montrer) ;
//   `garder` : la région où ses étoiles jaunes dessinées sont remises par-dessus ;
// - `calyra` : la carte calories et macros de l'appli (libellés traduits,
//   `carte`) et son logo avec son nom, centrés dans la case (sa carte App
//   Store d'Acnera y était) ;
// - `efface` : une zone rendue au blanc (son @) ; `flou` : une zone pixellisée.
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
const NOIR = "#111111";
const GRIS = "#6E6E6E";
export const CAPTURE_CALYRA = "assets/calyra/capture-accueil.png";
export const LOGO_CALYRA = "assets/calyra/logo.png";

type Style = { taille: number; pas: number; min: number; police: string; gras?: string; align: "gauche" | "centre"; justifie: boolean; couleur: string };
/** Ses réglages, mesurés sur ses slides (01/12). */
const STYLE: Record<"couverture" | "petit" | "titre" | "texte" | "italique", Style> = {
  couverture: { taille: 59, pas: 1.45, min: 0.72, police: POLICE.couverture, align: "centre", justifie: false, couleur: NOIR },
  petit: { taille: 40, pas: 1.2, min: 0.7, police: POLICE.petit, align: "centre", justifie: false, couleur: NOIR },
  titre: { taille: 57, pas: 1.3, min: 0.72, police: POLICE.texte, align: "gauche", justifie: true, couleur: NOIR },
  texte: { taille: 36, pas: 1.39, min: 0.78, police: POLICE.texte, gras: POLICE.gras, align: "gauche", justifie: true, couleur: NOIR },
  italique: { taille: 64, pas: 1.2, min: 0.7, police: POLICE.italique, align: "gauche", justifie: false, couleur: NOIR },
};
const SOURCE = { taille: 26, pas: 1.3 };
/** L'écart entre deux paragraphes (en fois la taille du texte), mesuré sur ses slides : 91 px de ligne de base à ligne de base, 71 avant sa source. */
const ECART = 1.53;
const ECART_SOURCE = 1.2;

export type Zone = {
  id: string;
  type: "couverture" | "petit" | "titre" | "texte" | "italique" | "image" | "calyra" | "efface" | "flou" | "autocollant";
  /** x, y, largeur, hauteur, dans sa slide (1080 × 1920). */
  box: [number, number, number, number];
  taille?: number;
  /** `couverture`, `petit`, `italique` : centré verticalement (défaut) ; `titre` et `texte` : en haut (défaut). */
  vertical?: "haut" | "centre";
  /** `autocollant` : un de SES autocollants (son chaton…) repris d'une de ses slides (images/source/…, \`cadre\` dans cette slide), détouré de son blanc depuis les bords et reposé dans \`box\` par-dessus une photo remplacée. */
  /** `image` : la photo qui remplace la sienne (images/banque/…, id dans `images` du post). */
  src?: string;
  /** `image` : la partie de la photo de la banque à montrer (x, y, largeur, hauteur, en pixels de la photo) ; sinon son centre. */
  cadre?: [number, number, number, number];
  /** `image` : la région (dans sa slide) où ses étoiles jaunes dessinées, qui débordent sur sa photo, sont remises par-dessus. */
  garder?: [number, number, number, number];
  /** L'alignement des lignes (sinon celui du type) : une couverture en italique centrée. */
  align?: "gauche" | "centre";
  /** Le pas entre deux lignes, en fois la taille (sinon celui du type). */
  pas?: number;
};
export type TexteCalyra = { calories: string; proteines: string; lipides: string; glucides: string };
export type Slide = { image: string; zones: Zone[]; [langue: string]: unknown };
export type Source = { source: string; url?: string; slide?: number; banque?: string };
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
const AVEC_TEXTE = new Set(["couverture", "petit", "titre", "texte", "italique"]);
type Textes = Record<string, string> & { carte?: TexteCalyra };
export const textes = (s: Slide, langue: string) => s[langue] as Textes | undefined;
const carteComplete = (c?: TexteCalyra) => !!c && [c.calories, c.proteines, c.lipides, c.glucides].every((v) => typeof v === "string" && v.trim() !== "");
export function languesCompletes(post: Post): string[] {
  return Object.keys(post.titre).filter(
    (l) =>
      post.legendes[l] &&
      post.slides.every((s) => {
        const besoin = s.zones.filter((z) => AVEC_TEXTE.has(z.type) || z.type === "calyra");
        if (!besoin.length) return true;
        const t = textes(s, l);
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
    .concat(t.carte ? Object.values(t.carte) : [])
    .join(" — ")
    .replace(/\*\*|\[\[|\]\]/g, "")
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
  ctx.letterSpacing = "0px";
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

// --- Le texte : mots gras, lignes justifiées, paragraphes, sources ------------------

/** Un mot : un ou plusieurs bouts collés (« **bacteria**. » : le mot gras et son point maigre). */
type Bout = { t: string; gras: boolean };
type Mot = Bout[];
type Ligne = { mots: Mot[]; derniere: boolean };
type Para = { source: boolean; lignes: Ligne[] };
/** Découpe en mots, `**…**` en gras (le gras peut couvrir plusieurs mots, ou une partie d'un mot). */
function mots(para: string): Mot[] {
  const out: Mot[] = [];
  let gras = false;
  let cur: Mot = [];
  for (const seg of para.split(/(\*\*)/)) {
    if (seg === "**") {
      gras = !gras;
      continue;
    }
    seg.split(" ").forEach((p, i) => {
      if (i > 0 && cur.length) {
        out.push(cur);
        cur = [];
      }
      if (p) cur.push({ t: p, gras });
    });
  }
  if (cur.length) out.push(cur);
  return out;
}
function largeurMot(ctx: Ctx, st: Style, taille: number, m: Mot): number {
  let w = 0;
  for (const b of m) {
    police(ctx, b.gras && st.gras ? st.gras : st.police, taille);
    w += ctx.measureText(b.t).width;
  }
  return w;
}
function espace(ctx: Ctx, st: Style, taille: number): number {
  police(ctx, st.police, taille);
  return ctx.measureText(" ").width;
}
function couper(ctx: Ctx, st: Style, taille: number, texte: string, max: number): Para[] {
  const paras: Para[] = [];
  for (const brut of texte.split(/\n\s*\n/)) {
    const source = /^\s*\[\[[\s\S]*\]\]\s*$/.test(brut);
    const t = source ? brut.trim().slice(2, -2) : brut;
    const tl = source ? SOURCE.taille * (taille / st.taille) : taille;
    const lignes: Ligne[] = [];
    for (const ligne of t.split("\n")) {
      const ms = mots(ligne);
      let cur: Mot[] = [];
      let w = 0;
      const sp = espace(ctx, st, tl);
      for (const m of ms) {
        const lm = largeurMot(ctx, source ? { ...st, gras: undefined } : st, tl, m);
        if (cur.length && w + sp + lm > max) {
          lignes.push({ mots: cur, derniere: false });
          cur = [m];
          w = lm;
        } else {
          w += (cur.length ? sp : 0) + lm;
          cur.push(m);
        }
      }
      lignes.push({ mots: cur, derniere: true });
    }
    paras.push({ source, lignes });
  }
  return paras;
}
function hauteurParas(paras: Para[], st: Style, taille: number): number {
  let h = 0;
  for (const [i, p] of paras.entries()) {
    const t = p.source ? SOURCE.taille * (taille / st.taille) : taille;
    const pas = t * (p.source ? SOURCE.pas : st.pas);
    if (i > 0) h += taille * (p.source ? ECART_SOURCE : ECART);
    h += (p.lignes.length - 1) * pas + t * 1.0;
  }
  return h;
}
function ecrireParas(ctx: Ctx, st: Style, taille: number, paras: Para[], x: number, l: number, haut: number) {
  let y = haut;
  for (const [i, p] of paras.entries()) {
    const t = p.source ? SOURCE.taille * (taille / st.taille) : taille;
    const pas = t * (p.source ? SOURCE.pas : st.pas);
    if (i > 0) y += taille * (p.source ? ECART_SOURCE : ECART);
    const sp = espace(ctx, st, t);
    const style = p.source ? { ...st, gras: undefined } : st;
    const largeurs = p.lignes.map((ln) => ln.mots.map((m) => largeurMot(ctx, style, t, m)));
    const etire = (j: number) => {
      const n = p.lignes[j].mots.length;
      return n > 1 ? (l - largeurs[j].reduce((a, b) => a + b, 0)) / (n - 1) : Infinity;
    };
    // Justifié comme chez elle (ses espaces vont jusqu'à 3 fois une espace), sauf un paragraphe
    // dont une ligne s'étirerait plus (deux longs mots hongrois ou turcs) : alors tout le
    // paragraphe au fer à gauche, jamais un paragraphe à moitié justifié.
    const justifiePara = st.justifie && !p.source && p.lignes.every((ln, j) => ln.derniere || etire(j) <= sp * 3.6);
    for (const [j, ln] of p.lignes.entries()) {
      const base = y + t * 0.78 + j * pas;
      const lw = largeurs[j];
      const total = lw.reduce((a, b) => a + b, 0) + sp * Math.max(0, ln.mots.length - 1);
      const justifier = justifiePara && !ln.derniere && ln.mots.length > 1;
      const gap = justifier ? etire(j) : sp;
      let cx = st.align === "centre" && !justifier ? x + (l - total) / 2 : x;
      for (const [k, m] of ln.mots.entries()) {
        let bx = cx;
        for (const b of m) {
          police(ctx, !p.source && b.gras && st.gras ? st.gras : st.police, t);
          ctx.fillStyle = p.source ? GRIS : st.couleur;
          ctx.fillText(b.t, bx, base);
          bx += ctx.measureText(b.t).width;
        }
        cx += lw[k] + gap;
      }
    }
    y += (p.lignes.length - 1) * pas + t * 1.0;
  }
}

// --- Les cases ---------------------------------------------------------------------

async function caseCalyra(ctx: Ctx, [x, y, l, h]: Zone["box"], t: TexteCalyra) {
  const cap = await image(CAPTURE_CALYRA);
  // La carte flottante de la capture (648 × 1400) : x 86-546, y 652-966.
  const cx = 86, cy = 652, cl = 460, ch = 314;
  const lg0 = Math.min(150, h * 0.62);
  const k = Math.min((l - lg0 - 60) / cl, (h * 0.92) / ch);
  const cw = cl * k, chh = ch * k;
  const total = cw + 40 + lg0;
  const x0 = x + (l - total) / 2, y0 = y + (h - chh) / 2;
  ctx.save();
  ctx.translate(x0, y0);
  ctx.shadowColor = "rgba(0,0,0,0.14)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 6;
  rectArrondi(ctx, 0, 0, cw, chh, 24 * k);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.save();
  rectArrondi(ctx, 0, 0, cw, chh, 24 * k);
  ctx.clip();
  ctx.drawImage(cap, cx, cy, cl, ch, 0, 0, cw, chh);
  ctx.restore();
  rectArrondi(ctx, 0, 0, cw, chh, 24 * k);
  ctx.strokeStyle = "#E2E2E2";
  ctx.lineWidth = 2;
  ctx.stroke();
  const efface = (ax: number, ay: number, al: number, ah: number) => {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(ax * k, ay * k, al * k, ah * k);
  };
  const ecrit = (s: string, ax: number, ay: number, max: number, taille: number, centre = false) => {
    let tt = taille;
    police(ctx, POLICE.sans, tt * k);
    while (ctx.measureText(s).width > max * k && tt > 9) police(ctx, POLICE.sans, (tt -= 0.5) * k);
    ctx.fillStyle = "#5B5B5B";
    const w = ctx.measureText(s).width;
    ctx.fillText(s, centre ? ax * k - w / 2 : ax * k, ay * k);
  };
  efface(182, 86, 104, 30);
  ecrit(t.calories, 232, 107, 100, 18, true);
  efface(85, 220, 108, 26);
  efface(216, 220, 96, 26);
  efface(335, 220, 122, 26);
  ecrit(t.proteines, 88, 239, 104, 16.5);
  ecrit(t.lipides, 219, 239, 92, 16.5);
  ecrit(t.glucides, 338, 239, 118, 16.5);
  ctx.restore();
  // Le logo et son nom, à droite de la carte.
  const lx = x0 + cw + 40;
  const ly = y + h / 2 - lg0 * 0.66;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.16)";
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  rectArrondi(ctx, lx, ly, lg0, lg0, lg0 * 0.24);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.restore();
  ctx.save();
  rectArrondi(ctx, lx, ly, lg0, lg0, lg0 * 0.24);
  ctx.clip();
  ctx.drawImage(await image(LOGO_CALYRA), lx, ly, lg0, lg0);
  ctx.restore();
  police(ctx, POLICE.sansGras, lg0 * 0.3);
  ctx.fillStyle = NOIR;
  const nw = ctx.measureText("Calyra").width;
  ctx.fillText("Calyra", lx + lg0 / 2 - nw / 2, ly + lg0 + lg0 * 0.36);
}
/** Ses étoiles jaunes dessinées (sur sa photo de couverture). */
const jaune = (r: number, g: number, b: number) => r > 200 && g > 170 && b < 140 && r - b > 90;
async function remplacer(ctx: Ctx, z: Zone, src: string) {
  const [bx, by, bl, bh] = z.box;
  const avant = z.garder ? ctx.getImageData(...z.garder) : null;
  const im = await image(src);
  let [sx, sy, sw, sh] = z.cadre ?? [0, 0, im.width, im.height];
  // Le cadre garde les proportions de la case : rogné au centre du cadre.
  if (sw / sh > bl / bh) {
    const w = (sh * bl) / bh;
    sx += (sw - w) / 2;
    sw = w;
  } else {
    const hh = (sw * bh) / bl;
    sy += (sh - hh) / 2;
    sh = hh;
  }
  if (sx < 0 || sy < 0 || sx + sw > im.width + 0.5 || sy + sh > im.height + 0.5) throw new Error(`${z.id} : le cadre sort de ${src}`);
  ctx.drawImage(im, sx, sy, sw, sh, bx, by, bl, bh);
  if (avant && z.garder) {
    // Ses étoiles jaunes, un peu élargies (leur liseré clair), reposées par-dessus.
    const [x, y, l, h] = z.garder;
    const apres = ctx.getImageData(x, y, l, h);
    const a = avant.data, d = apres.data;
    const garde = new Uint8Array(l * h);
    for (let i = 0; i < l * h; i++) if (jaune(a[i * 4], a[i * 4 + 1], a[i * 4 + 2])) garde[i] = 1;
    for (let pass = 0; pass < 2; pass++) {
      const g0 = garde.slice();
      for (let j = 1; j < h - 1; j++) for (let i = 1; i < l - 1; i++) if (!g0[j * l + i] && (g0[j * l + i - 1] || g0[j * l + i + 1] || g0[(j - 1) * l + i] || g0[(j + 1) * l + i])) garde[j * l + i] = 1;
    }
    for (let i = 0; i < l * h; i++) if (garde[i]) for (let c = 0; c < 4; c++) d[i * 4 + c] = a[i * 4 + c];
    ctx.putImageData(apres, x, y);
  }
}
/** Un de ses autocollants (sur fond blanc dans une de ses slides), détouré du blanc relié aux bords, reposé dans sa case. */
async function autocollant(ctx: Ctx, z: Zone) {
  if (!z.src?.startsWith("images/source/") || !z.cadre) throw new Error(`${z.id} : un autocollant vient d'une de SES slides (images/source/…) avec son \`cadre\``);
  const im = await image(z.src);
  const [sx, sy, sw, sh] = z.cadre;
  const [bx, by, bl, bh] = z.box;
  const c = createCanvas(bl, bh);
  const k = c.getContext("2d");
  k.drawImage(im, sx, sy, sw, sh, 0, 0, bl, bh);
  const d = k.getImageData(0, 0, bl, bh);
  const a = d.data;
  const blanc = (i: number) => a[i * 4] > 232 && a[i * 4 + 1] > 232 && a[i * 4 + 2] > 232;
  const vu = new Uint8Array(bl * bh);
  const pile: number[] = [];
  for (let i = 0; i < bl; i++) pile.push(i, (bh - 1) * bl + i);
  for (let j = 0; j < bh; j++) pile.push(j * bl, j * bl + bl - 1);
  while (pile.length) {
    const p = pile.pop()!;
    if (vu[p] || !blanc(p)) continue;
    vu[p] = 1;
    const x = p % bl, y = (p - x) / bl;
    if (x > 0) pile.push(p - 1);
    if (x < bl - 1) pile.push(p + 1);
    if (y > 0) pile.push(p - bl);
    if (y < bh - 1) pile.push(p + bl);
  }
  // Le fond blanc devient transparent ; son liseré clair (1 px) adouci.
  for (let p = 0; p < bl * bh; p++) if (vu[p]) a[p * 4 + 3] = 0;
  for (let y = 1; y < bh - 1; y++)
    for (let x = 1; x < bl - 1; x++) {
      const p = y * bl + x;
      if (!vu[p] && (vu[p - 1] || vu[p + 1] || vu[p - bl] || vu[p + bl])) a[p * 4 + 3] = 110;
    }
  k.putImageData(d, 0, 0);
  ctx.drawImage(c, bx, by);
}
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
  if (src.width !== L || src.height !== H) throw new Error(`${ou} : ${s.image} fait ${src.width} × ${src.height}, attendu ${L} × ${H} (npm run source les y ramène)`);
  const c = createCanvas(L, H);
  const ctx = c.getContext("2d");
  ctx.drawImage(src, 0, 0);
  const coin = ctx.getImageData(4, 4, 1, 1).data;
  const fond = `rgb(${coin[0]},${coin[1]},${coin[2]})`;
  const t = textes(s, langue) ?? {};
  for (const z of s.zones) {
    const [x, y, l, h] = z.box;
    if (x < 0 || y < 0 || x + l > L || y + h > H) throw new Error(`${ou} : la zone ${z.id} sort de la slide`);
    if (z.type === "flou") {
      flouter(ctx, z.box);
      continue;
    }
    if (z.type === "autocollant") {
      await autocollant(ctx, z);
      continue;
    }
    if (z.type === "image") {
      if (!z.src) throw new Error(`${ou} : la zone image ${z.id} sans \`src\``);
      await remplacer(ctx, z, z.src);
      continue;
    }
    ctx.fillStyle = fond;
    // Un texte en haut de sa zone (titre, paragraphes) : sa zone est calée sur la ligne de base de
    // ses lignes ; on efface 10 px au-dessus (ses jambages hauts) et 4 px de chaque côté.
    if (z.type === "titre" || z.type === "texte") ctx.fillRect(x - 4, y - 10, l + 8, h + 10);
    else ctx.fillRect(x, y, l, h);
    if (z.type === "efface") continue;
    if (z.type === "calyra") {
      if (!carteComplete(t.carte)) throw new Error(`${ou} : la carte Calyra sans ses libellés (carte)`);
      await caseCalyra(ctx, z.box, t.carte!);
      continue;
    }
    let texte = t[z.id];
    if (typeof texte !== "string" || !texte.trim()) throw new Error(`${ou} : texte manquant pour la zone ${z.id}`);
    // Ribeye n'a pas la virgule souscrite roumaine : la cédille, comme l'écrit l'ancienne typographie.
    if (z.type === "couverture") texte = texte.replace(/ș/g, "ş").replace(/ț/g, "ţ").replace(/Ș/g, "Ş").replace(/Ț/g, "Ţ");
    let st = STYLE[z.type];
    if (z.align) st = { ...st, align: z.align };
    if (z.pas) st = { ...st, pas: z.pas };
    let taille = z.taille ?? st.taille;
    let paras: Para[] = [];
    for (; taille >= (z.taille ?? st.taille) * st.min; taille -= 0.5) {
      paras = couper(ctx, st, taille, texte, l);
      if (hauteurParas(paras, st, taille) <= h) break;
    }
    if (taille < (z.taille ?? st.taille) * st.min) throw new Error(`${ou} ${z.id} : « ${texte.slice(0, 70)} » ne tient pas dans sa zone (${l} × ${h})`);
    if (taille < (z.taille ?? st.taille) * 0.97) console.warn(`${ou} ${z.id} : réduit à ${Math.round((100 * taille) / (z.taille ?? st.taille))} % pour tenir dans sa zone`);
    const bloc = hauteurParas(paras, st, taille);
    const vertical = z.vertical ?? (z.type === "titre" || z.type === "texte" ? "haut" : "centre");
    const haut = vertical === "haut" ? y : y + (h - bloc) / 2;
    ecrireParas(ctx, st, taille, paras, x, l, haut);
  }
  // Qualité 86 : 7 langues × 6 slides doivent tenir dans un dépôt (la fonction `pods` refuse un corps trop lourd : HTTP 546).
  return retirerMetadonnees(c.toBuffer("image/jpeg", 86));
}
