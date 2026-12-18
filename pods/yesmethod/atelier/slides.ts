// Le rendu des remakes de @theyesmethod (Calyra).
//
// Sans IA, comme les podz 40 à 42 : on part de SES slides (1080 × 1350,
// `npm run source`) ; ses photos de plats restent au pixel près. Seules ses
// PASTILLES roses (le nom du plat, ses calories, ses titres) sont réécrites
// dans la langue du compte, comme Canva les pose : une pastille rose par
// ligne, le texte noir en League Spartan. Sa slide de méthode (« The Yes
// Method / 300 Breakfast. 400 Lunch. 500 Dinner. ») devient la slide Calyra,
// au MILIEU du post (pods/CALYRA.md : ni la couverture ni la dernière).
// - `pastille` : ses pastilles d'un bloc de texte. Le texte d'origine est
//   effacé en repeignant en rose tout ce qui est entre le premier et le
//   dernier pixel rose de chaque rangée (ses lettres sont dans ses
//   pastilles) ; puis le nouveau texte est écrit au centre de sa forme, avec
//   une pastille par ligne AJUSTÉE à son texte quand elles recouvrent toute
//   sa forme (le style Canva), sinon dans un seul bloc arrondi qui contient
//   sa forme et tout le texte (jamais une pastille trop large pour son texte
//   ni un reste de la sienne : « le surlignage est mal maîtrisé », Adrien) ;
// - `calyra` : un panneau blanc avec la vraie carte calories et macros de
//   l'appli (libellés traduits, `carte`) et son logo avec son nom ;
// - `efface` : une zone rendue à son fond : chaque rangée en dégradé de la
//   couleur juste à gauche à celle juste à droite (sa petite pastille « The
//   Yes Method » sur le blanc de l'assiette), ou la photo décalée de
//   `decalage` [dx, dy], bords fondus ;
// - `image` : une photo remplacée par une photo de la banque de l'OS ;
// - `flou` : une zone pixellisée (une marque lisible).
// Coordonnées en 1080 × 1350, la sortie aussi.

import { createCanvas, loadImage, type Image } from "@napi-rs/canvas";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { POLICE } from "./polices.ts";

export const RACINE = join(import.meta.dirname, "..");
export const L = 1080;
export const H = 1350;
export const CAPTURE_CALYRA = "assets/calyra/capture-accueil.png";
export const LOGO_CALYRA = "assets/calyra/logo.png";
const NOIR = "#111111";

export type Zone = {
  id: string;
  type: "pastille" | "calyra" | "efface" | "image" | "flou";
  /** x, y, largeur, hauteur, dans sa slide (1080 × 1350). */
  box: [number, number, number, number];
  /** `pastille` : la taille du texte (mesurée sur la sienne) ; `pas` : l'écart entre deux lignes (sa pastille fait ~1,4 fois le texte). */
  taille?: number;
  pas?: number;
  /** `pastille` : largeur maximale d'une ligne (sinon 1000). */
  largeur?: number;
  /** `pastille` : ses textes posés sans pastille sur un fond rose uni et alignés à gauche (« gauche ») : nos lignes partent du bord gauche de la zone. */
  aligne?: "gauche" | "droite";
  /** `aligne: "gauche"` : le retrait du texte depuis le bord gauche de la zone (la zone déborde un peu de ses lettres pour toutes les effacer). */
  retrait?: number;
  /** `pastille` : sa police quand ce n'est pas League Spartan (« glacial », « glacialFin ») : ses slides de texte en Glacial Indifference. */
  police?: "glacial" | "glacialFin" | "oswald";
  /** `pastille` : la couleur de son texte quand il n'est pas noir (sa ligne crème, « #FFF3B0 ») ; `efface` : un aplat de cette couleur (son rose Canva uni). */
  couleur?: string;
  /** `pastille` : notre texte seul, sans pastille dessous (sur un fond déjà effacé par une zone `efface`). */
  sansFond?: boolean;
  /** `pastille` : notre bloc centré dans la zone, sans suivre ses rangées (avec sansFond ou rose). */
  bloc?: boolean;
  /** `pastille` : sa couleur, quand sa pastille est sous un flou (on peint un bloc de ce rose, centré dans la zone). */
  rose?: [number, number, number];
  /** `pastille` : la couleur de ses mots surlignés, écrits `*mot*` dans le texte. */
  accent?: string;
  /** `efface` : seulement son encre noire, repeinte au rose du coin haut gauche de la zone ; la photo voisine (son donut) reste intacte. */
  encre?: boolean;
  /** `efface` : le décalage de la photo recopiée ; sans décalage, chaque rangée passe en dégradé de la couleur à gauche de la zone à celle à droite (un fond d'assiette, du marbre). */
  decalage?: [number, number];
  /** `image` : la photo qui remplace la sienne (images/banque/…, id dans `images` du post). */
  src?: string;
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
type Textes = Record<string, string> & { carte?: TexteCalyra };
export const textes = (s: Slide, langue: string) => s[langue] as Textes | undefined;
const carteComplete = (c?: TexteCalyra) => !!c && [c.calories, c.proteines, c.lipides, c.glucides].every((v) => typeof v === "string" && v.trim() !== "");
export function languesCompletes(post: Post): string[] {
  return Object.keys(post.titre).filter(
    (l) =>
      post.legendes[l] &&
      post.slides.every((s) => {
        const besoin = s.zones.filter((z) => z.type === "pastille" || z.type === "calyra");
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
    .filter((z) => z.type === "pastille")
    .map((z) => t[z.id] ?? "")
    .concat(t.carte ? Object.values(t.carte) : [])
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

// --- Ses pastilles -------------------------------------------------------------

const estRose = (r: number, g: number, b: number) => r > 215 && b > 160 && g < 215 && r - g > 25 && b - g > 0;
type Forme = { rose: [number, number, number]; rangs: ([number, number] | null)[] };
/** Repeint en rose ses lettres : dans chaque rangée de la zone, tout ce qui est entre le premier et le dernier pixel rose. Rend la couleur de sa pastille et sa forme (l'étendue rose de chaque rangée, en x absolus). */
function viderPastille(ctx: Ctx, [x, y, l, h]: Zone["box"]): Forme {
  const img = ctx.getImageData(x, y, l, h);
  const d = img.data;
  const roses: number[][] = [];
  for (let i = 0; i < d.length; i += 4) if (estRose(d[i], d[i + 1], d[i + 2])) roses.push([d[i], d[i + 1], d[i + 2]]);
  if (roses.length < 200) throw new Error(`zone ${x},${y} : aucune pastille rose dedans`);
  const med = (c: number) => roses.map((p) => p[c]).sort((a, b) => a - b)[Math.floor(roses.length / 2)];
  const rose: [number, number, number] = [med(0), med(1), med(2)];
  const etendues: ([number, number] | null)[] = [];
  for (let j = 0; j < h; j++) {
    let a = -1, b = -1, n = 0;
    for (let i = 0; i < l; i++) {
      const k = (j * l + i) * 4;
      if (estRose(d[k], d[k + 1], d[k + 2])) {
        if (a < 0) a = i;
        b = i;
        n++;
      }
    }
    etendues.push(a < 0 || n < (b - a + 1) * 0.15 ? null : [a, b]);
  }
  // Une rangée isolée qui dépasse de ses voisines de plus de 12 px (un pixel rose de la photo) : ramenée à ses voisines.
  const net = etendues.map((e, j) => {
    if (!e) return e;
    const v = [-3, -2, -1, 1, 2, 3].map((k) => etendues[j + k]).filter((q): q is [number, number] => !!q);
    if (v.length < 4) return e;
    const g = Math.min(...v.map((q) => q[0])), dr = Math.max(...v.map((q) => q[1]));
    return [e[0] < g - 12 ? g : e[0], e[1] > dr + 12 ? dr : e[1]] as [number, number];
  });
  for (let j = 0; j < h; j++) {
    const e = net[j];
    if (!e) continue;
    for (let i = e[0]; i <= e[1]; i++) {
      const k = (j * l + i) * 4;
      d[k] = rose[0]; d[k + 1] = rose[1]; d[k + 2] = rose[2];
    }
  }
  ctx.putImageData(img, x, y);
  return { rose, rangs: net.map((e) => (e ? [x + e[0], x + e[1]] as [number, number] : null)) };
}
function coupe(ctx: Ctx, texte: string, max: number): string[] {
  const out: string[] = [];
  for (const para of texte.split("\n")) {
    let cur = "";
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
// Glacial Indifference n'a pas les lettres de hu, sr, ro et tr : League Spartan pour ces langues.
const SANS_GLACIAL = new Set(["hu", "sr", "ro", "tr"]);
function policeDe(z: Zone, langue: string): string {
  if (!z.police) return POLICE.gras;
  if (z.police === "oswald") return POLICE.oswald;
  if (SANS_GLACIAL.has(langue)) return z.police === "glacialFin" ? POLICE.moyen : POLICE.gras;
  return POLICE[z.police];
}
/** `*mot*` dans un texte : ce mot dans la couleur `accent` de la zone (ses mots surlignés en crème). */
function ecrirePastilles(ctx: Ctx, z: Zone, texte: string, forme: Forme, ou: string, langue = "en") {
  if (!texte.includes("*")) return ecrirePastilles0(ctx, z, texte, forme, ou, langue);
  const c = ctx as unknown as { measureText: (s: string) => TextMetrics; fillText: (s: string, x: number, y: number) => void; fillStyle: unknown };
  const mesure = c.measureText.bind(ctx), ecrire = c.fillText.bind(ctx);
  let accent = false;
  c.measureText = (s: string) => mesure(s.replaceAll("*", ""));
  c.fillText = (s: string, x0: number, y0: number) => {
    const base = c.fillStyle;
    if (base !== z.accent) {
      let xx = x0;
      for (const [k, morceau] of s.split("*").entries()) {
        if (k > 0) accent = !accent;
        if (!morceau) continue;
        c.fillStyle = accent ? (z.accent ?? "#FFF6A8") : base;
        ecrire(morceau, xx, y0);
        xx += mesure(morceau).width;
      }
      c.fillStyle = base;
    } else ecrire(s, x0, y0);
  };
  try {
    ecrirePastilles0(ctx, z, texte, forme, ou, langue);
  } finally {
    c.measureText = mesure as never;
    c.fillText = ecrire as never;
  }
}
function ecrirePastilles0(ctx: Ctx, z: Zone, texte: string, forme: Forme, ou: string, langue = "en") {
  const [x, y, l, h] = z.box;
  const depart = z.taille ?? 60;
  const pasK = z.pas ?? 1.4;
  const max = z.largeur ?? 1000;
  let t = depart;
  let lignes: string[] = [];
  for (; t >= depart * 0.7; t -= 1) {
    police(ctx, policeDe(z, langue), t);
    lignes = coupe(ctx, texte, max - t * 0.8);
    if (lignes.every((s) => ctx.measureText(s).width <= max - t * 0.8) && lignes.length * t * pasK <= Math.max(h, depart * pasK * 2) + depart * pasK) break;
  }
  if (t < depart * 0.7) throw new Error(`${ou} : « ${texte} » ne tient pas (${max} px de large)`);
  police(ctx, policeDe(z, langue), t);
  // Sa forme rose : ses rangées pleines, du haut au bas.
  const pleines = forme.rangs.flatMap((r, j) => (r ? [j] : []));
  const haut = y + (pleines[0] ?? 0), bas = y + (pleines.at(-1) ?? h - 1) + 1;
  const xs = forme.rangs.filter((r): r is [number, number] => !!r);
  const cx = xs.length ? (Math.min(...xs.map((r) => r[0])) + Math.max(...xs.map((r) => r[1]))) / 2 : x + l / 2;
  const padX = t * 0.42;
  const rose = `rgb(${forme.rose[0]},${forme.rose[1]},${forme.rose[2]})`;
  // 1. Ses pastilles, une par ligne, ajustées à leur texte (le style Canva), centrées sur sa forme,
  //    posées sur SES lignes : on découpe sa forme en autant de bandes que nous avons de lignes, chaque
  //    bande assez étroite pour tenir dans la pastille de sa ligne (ses rangées roses doivent toutes
  //    tomber dans une des nôtres, de bord à bord), les hauteurs les plus égales possible.
  type Boite = { x0: number; x1: number; y0: number; y1: number };
  const largeurs = lignes.map((s) => ctx.measureText(s).width + 2 * padX);
  const n = lignes.length;
  // « droite » : ses pastilles calées sur le bord droit de la zone (moins le retrait).
  const bd = x + l - (z.retrait ?? 0);
  const bx = largeurs.map((w) => (z.aligne === "droite" ? [Math.max(4, bd - w), Math.min(L - 4, bd)] : [Math.max(4, cx - w / 2), Math.min(L - 4, cx + w / 2)]) as readonly [number, number]);
  const pasDefaut = t * pasK;
  const j0 = haut - y, j1 = bas - y; // ses rangées : [j0, j1)
  // horsDe[i][j] : nombre de ses rangées de j0 à j (exclu) qui débordent de la pastille de la ligne i.
  const horsDe = bx.map(([x0, x1]) => {
    const c = [0];
    for (let j = j0; j < j1; j++) {
      const e = forme.rangs[j];
      c.push(c.at(-1)! + (e && (e[0] < x0 - 1 || e[1] > x1 + 1) ? 1 : 0));
    }
    return c;
  });
  const cible = (j1 - j0) / n, mini = Math.max(8, t * 0.9);
  // cout[i][k] : le meilleur découpage des k premières rangées en i bandes ; dernier[i][k] : sa dernière coupe.
  const cout = Array.from({ length: n + 1 }, () => new Array(j1 - j0 + 1).fill(Infinity));
  const dernier = Array.from({ length: n + 1 }, () => new Array(j1 - j0 + 1).fill(-1));
  cout[0][0] = 0;
  for (let i = 1; i <= n; i++)
    for (let k = 1; k <= j1 - j0; k++)
      for (let a = 0; a + mini <= k; a++) {
        if (cout[i - 1][a] === Infinity || horsDe[i - 1][k] - horsDe[i - 1][a] > 0) continue;
        const c = cout[i - 1][a] + (k - a - cible) ** 2;
        if (c < cout[i][k]) { cout[i][k] = c; dernier[i][k] = a; }
      }
  let boites: Boite[] = [];
  // bloc : on centre nos lignes en bloc dans la zone, sans suivre ses rangées (utile avec sansFond).
  let couvre = !z.bloc && cout[n][j1 - j0] < Infinity;
  if (couvre) {
    const coupes = [j1 - j0];
    for (let i = n; i > 0; i--) coupes.unshift(dernier[i][coupes[0]]);
    boites = lignes.map((_, i) => {
      // La bande, resserrée sur ses rangées roses (ses pastilles séparées gardent leur écart), assez haute pour le texte.
      let a = j0 + coupes[i], b = j0 + coupes[i + 1];
      while (a < b && !forme.rangs[a]) a++;
      while (b > a && !forme.rangs[b - 1]) b--;
      let y0 = y + a, y1 = y + b;
      if (y1 - y0 < t * 1.1) { const m = (y0 + y1) / 2; y0 = m - t * 0.55; y1 = m + t * 0.55; }
      return { x0: bx[i][0], x1: bx[i][1], y0, y1 };
    });
    // Une bande bien plus haute que le texte (une de nos lignes posée sur deux des siennes) : pas le style Canva, on passe au bloc.
    if (boites.some((q) => q.y1 - q.y0 > Math.max(t * 1.55, pasDefaut * 1.2))) couvre = false;
  }
  if (!couvre) {
    const y0 = (haut + bas) / 2 - (n * pasDefaut) / 2;
    boites = lignes.map((_, i) => ({ x0: bx[i][0], x1: bx[i][1], y0: y0 + i * pasDefaut, y1: y0 + (i + 1) * pasDefaut }));
  }
  if (process.env.YM_DEBUG) console.error(ou, couvre ? "lignes" : "bloc", lignes);
  ctx.fillStyle = rose;
  if (couvre) {
    const r = Math.min(t * 0.32, (boites[0].y1 - boites[0].y0) * 0.3);
    for (const q of boites) {
      rectArrondi(ctx, q.x0, q.y0, q.x1 - q.x0, q.y1 - q.y0 + 1, r);
      if (!z.sansFond) ctx.fill();
    }
    ctx.fillStyle = z.couleur ?? NOIR;
    for (const [i, s] of lignes.entries()) ctx.fillText(s, z.aligne === "gauche" ? x + (z.retrait ?? 0) : z.aligne === "droite" ? (boites[i].x1 + boites[i].x0) / 2 - ctx.measureText(s).width / 2 : cx - ctx.measureText(s).width / 2, (boites[i].y0 + boites[i].y1) / 2 + t * 0.36);
    return;
  }
  // 3. Sinon, un seul bloc arrondi qui contient sa forme et tout notre texte : propre, sans reste de la sienne.
  const pas = pasDefaut;
  let bx0 = Math.max(4, Math.min(...boites.map((q) => q.x0), ...xs.map((e) => e[0] - 1)));
  let bx1 = Math.min(L - 4, Math.max(...boites.map((q) => q.x1), ...xs.map((e) => e[1] + 1)));
  let by0 = Math.max(4, Math.min(boites[0].y0 - t * 0.18, haut - 1)), by1 = Math.min(H - 4, Math.max(boites.at(-1)!.y1 + t * 0.18, bas + 1));
  // rose (sa pastille sous un flou) : notre bloc couvre au moins toute la zone, son halo flouté dessous.
  if (z.rose) { bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x + l); by0 = Math.min(by0, y); by1 = Math.max(by1, y + h); }
  rectArrondi(ctx, bx0, by0, bx1 - bx0, by1 - by0, Math.min(t * 0.45, 34));
  if (!z.sansFond) ctx.fill();
  ctx.fillStyle = z.couleur ?? NOIR;
  const yc = (by0 + by1) / 2 - (lignes.length * pas) / 2;
  const mx = (bx0 + bx1) / 2;
  for (const [i, s] of lignes.entries()) ctx.fillText(s, z.aligne === "gauche" ? x + (z.retrait ?? 0) : z.aligne === "droite" ? bx1 - t * 0.35 - ctx.measureText(s).width : mx - ctx.measureText(s).width / 2, yc + i * pas + pas / 2 + t * 0.36);
}

// --- La case Calyra ---------------------------------------------------------------

async function caseCalyra(ctx: Ctx, [x, y, l, h]: Zone["box"], t: TexteCalyra) {
  // Le panneau blanc arrondi.
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.22)";
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 10;
  rectArrondi(ctx, x, y, l, h, 34);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.restore();
  const cap = await image(CAPTURE_CALYRA);
  // La carte flottante de la capture (648 × 1400) : x 86-546, y 652-966.
  const cx = 86, cy = 652, cl = 460, ch = 314;
  const k = Math.min((l * 0.66) / cl, (h * 0.86) / ch);
  const cw = cl * k, chh = ch * k;
  const x0 = x + l * 0.04, y0 = y + (h - chh) / 2;
  ctx.save();
  ctx.translate(x0, y0);
  rectArrondi(ctx, 0, 0, cw, chh, 24 * k);
  ctx.clip();
  ctx.drawImage(cap, cx, cy, cl, ch, 0, 0, cw, chh);
  // Les libellés, effacés puis réécrits dans la langue.
  const efface = (ax: number, ay: number, al: number, ah: number) => {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(ax * k, ay * k, al * k, ah * k);
  };
  const ecrit = (s: string, ax: number, ay: number, max: number, taille: number, centre = false) => {
    let tt = taille;
    police(ctx, POLICE.texte, tt * k);
    while (ctx.measureText(s).width > max * k && tt > 9) police(ctx, POLICE.texte, (tt -= 0.5) * k);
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
  const reste = x + l - (x0 + cw);
  const lg = Math.min(150, reste * 0.66);
  const lx = x0 + cw + (reste - lg) / 2;
  const ly = y + h / 2 - lg * 0.7;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.18)";
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  rectArrondi(ctx, lx, ly, lg, lg, lg * 0.24);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.restore();
  ctx.save();
  rectArrondi(ctx, lx, ly, lg, lg, lg * 0.24);
  ctx.clip();
  ctx.drawImage(await image(LOGO_CALYRA), lx, ly, lg, lg);
  ctx.restore();
  police(ctx, POLICE.gras, lg * 0.3);
  ctx.fillStyle = NOIR;
  const nw = ctx.measureText("Calyra").width;
  ctx.fillText("Calyra", lx + lg / 2 - nw / 2, ly + lg + lg * 0.36);
}

/** Chaque rangée de la zone en dégradé de la couleur juste à gauche (6 px) à celle juste à droite. */
function rangs(ctx: Ctx, [x, y, l, h]: Zone["box"]) {
  const x0 = Math.max(0, x - 6), x1 = Math.min(L - 6, x + l);
  const g = ctx.getImageData(x0, y, 6, h).data;
  const dr = ctx.getImageData(x1, y, 6, h).data;
  const img = ctx.getImageData(x, y, l, h);
  const d = img.data;
  for (let j = 0; j < h; j++) {
    const moy = (t: Uint8ClampedArray, c: number) => { let s = 0; for (let i = 0; i < 6; i++) s += t[(j * 6 + i) * 4 + c]; return s / 6; };
    const a = [moy(g, 0), moy(g, 1), moy(g, 2)], b = [moy(dr, 0), moy(dr, 1), moy(dr, 2)];
    for (let i = 0; i < l; i++) {
      const u = l > 1 ? i / (l - 1) : 0;
      const k = (j * l + i) * 4;
      for (let c = 0; c < 3; c++) d[k + c] = a[c] * (1 - u) + b[c] * u;
    }
  }
  ctx.putImageData(img, x, y);
}
/** Repeint au rose du fond ses pixels d'encre (noir, et le noir fondu dans le rose), pas le reste. */
function encre(ctx: Ctx, [x, y, l, h]: Zone["box"]) {
  const img = ctx.getImageData(x, y, l, h);
  const d = img.data;
  const P = [d[0], d[1], d[2]];
  const n2 = P[0] ** 2 + P[1] ** 2 + P[2] ** 2;
  const n = l * h, m = new Uint8Array(n);
  for (let q = 0; q < n; q++) {
    const k = q * 4;
    const t = (d[k] * P[0] + d[k + 1] * P[1] + d[k + 2] * P[2]) / n2;
    const r = Math.hypot(d[k] - t * P[0], d[k + 1] - t * P[1], d[k + 2] - t * P[2]);
    if (r < 22 && t < 0.97) m[q] = 1;
  }
  // Son halo (le JPEG éclaircit le bord des lettres) : à 3 px de l'encre, ce qui reste proche du rose.
  for (let q = 0; q < n; q++) {
    const k = q * 4, i = q % l, j = (q - i) / l;
    let pres = m[q] === 1;
    for (let dj = -3; dj <= 3 && !pres; dj++) for (let di = -3; di <= 3 && !pres; di++) {
      const ii = i + di, jj = j + dj;
      if (ii >= 0 && jj >= 0 && ii < l && jj < h && m[jj * l + ii] === 1) pres = true;
    }
    const t = (d[k] * P[0] + d[k + 1] * P[1] + d[k + 2] * P[2]) / n2;
    const r = Math.hypot(d[k] - t * P[0], d[k + 1] - t * P[1], d[k + 2] - t * P[2]);
    if (pres && (m[q] === 1 || (r < 60 && t < 0.99) || Math.hypot(d[k] - P[0], d[k + 1] - P[1], d[k + 2] - P[2]) < 60)) for (let c = 0; c < 3; c++) d[k + c] = P[c];
  }
  ctx.putImageData(img, x, y);
}
/** Recopie la photo décalée de (dx, dy) sur la zone, bords fondus sur 14 px. */
function rapiecer(ctx: Ctx, src: Image, [x, y, l, h]: Zone["box"], [dx, dy]: [number, number]) {
  const f = 14;
  const piece = createCanvas(l + 2 * f, h + 2 * f);
  const p = piece.getContext("2d");
  p.drawImage(src, x - f + dx, y - f + dy, l + 2 * f, h + 2 * f, 0, 0, l + 2 * f, h + 2 * f);
  p.globalCompositeOperation = "destination-in";
  for (const vertical of [false, true]) {
    const n = vertical ? h + 2 * f : l + 2 * f;
    const g = vertical ? p.createLinearGradient(0, 0, 0, n) : p.createLinearGradient(0, 0, n, 0);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(f / n, "rgba(0,0,0,1)");
    g.addColorStop(1 - f / n, "rgba(0,0,0,1)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    p.fillStyle = g;
    p.fillRect(0, 0, l + 2 * f, h + 2 * f);
  }
  ctx.drawImage(piece, x - f, y - f);
}
/** Un flou doux (flou en boîte séparable, rayon 22, trois passes ≈ gaussien) : ses marques illisibles, la photo reste une photo. */
function flouter(ctx: Ctx, [x, y, l, h]: Zone["box"]) {
  const img = ctx.getImageData(x, y, l, h);
  const d = img.data;
  const r = 22;
  const tmp = new Float32Array(l * h * 3);
  const src = new Float32Array(l * h * 3);
  for (let q = 0; q < l * h; q++) for (let c = 0; c < 3; c++) src[q * 3 + c] = d[q * 4 + c];
  const passe = (a: Float32Array, b: Float32Array, horiz: boolean) => {
    const n = horiz ? l : h, m = horiz ? h : l;
    for (let u = 0; u < m; u++)
      for (let c = 0; c < 3; c++) {
        const at = (v: number) => { const vv = Math.min(n - 1, Math.max(0, v)); return (horiz ? u * l + vv : vv * l + u) * 3 + c; };
        let s = 0;
        for (let v = -r; v <= r; v++) s += a[at(v)];
        for (let v = 0; v < n; v++) {
          b[(horiz ? u * l + v : v * l + u) * 3 + c] = s / (2 * r + 1);
          s += a[at(v + r + 1)] - a[at(v - r)];
        }
      }
  };
  for (let k = 0; k < 3; k++) { passe(src, tmp, true); passe(tmp, src, false); }
  // Bords fondus sur 26 px : pas de rectangle net sur le fond.
  const f = 26;
  for (let q = 0; q < l * h; q++) {
    const i = q % l, j = (q - i) / l;
    // Pas de fondu du côté où la zone touche le bord de la slide.
    const g = x <= 0 ? Infinity : i, dr = x + l >= L ? Infinity : l - 1 - i, hh = y <= 0 ? Infinity : j, b = y + h >= H ? Infinity : h - 1 - j;
    const w = Math.min(1, (Math.min(g, dr, hh, b) + 1) / f);
    for (let c = 0; c < 3; c++) d[q * 4 + c] = src[q * 3 + c] * w + d[q * 4 + c] * (1 - w);
  }
  ctx.putImageData(img, x, y);
}
async function remplacer(ctx: Ctx, [x, y, l, h]: Zone["box"], src: string) {
  const im = await image(src);
  const k = Math.max(l / im.width, h / im.height);
  const sw = l / k, sh = h / k;
  ctx.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, x, y, l, h);
}

// ---------------------------------------------------------------------------

export async function rendreSlide(post: Post, s: Slide, langue: string): Promise<Buffer> {
  const n = post.slides.indexOf(s) + 1;
  const ou = `${post.id} ${langue} #${n}`;
  const src = await image(s.image);
  if (src.width !== L || src.height !== H) throw new Error(`${ou} : ${s.image} fait ${src.width} × ${src.height}, attendu ${L} × ${H}`);
  const c = createCanvas(L, H);
  const ctx = c.getContext("2d");
  ctx.drawImage(src, 0, 0);
  const t = textes(s, langue) ?? {};
  for (const z of s.zones) {
    const [x, y, l, h] = z.box;
    if (x < 0 || y < 0 || x + l > L || y + h > H) throw new Error(`${ou} : la zone ${z.id} sort de la slide`);
    if (z.type === "flou") flouter(ctx, z.box);
    else if (z.type === "image") {
      if (!z.src) throw new Error(`${ou} : la zone image ${z.id} sans \`src\``);
      await remplacer(ctx, z.box, z.src);
    } else if (z.type === "efface") {
      if (z.decalage) rapiecer(ctx, src, z.box, z.decalage);
      else if (z.encre) encre(ctx, z.box);
      else if (z.couleur) { ctx.fillStyle = z.couleur; ctx.fillRect(...z.box); }
      else rangs(ctx, z.box);
    }
    else if (z.type === "calyra") {
      if (!carteComplete(t.carte)) throw new Error(`${ou} : la carte Calyra sans ses libellés (carte)`);
      await caseCalyra(ctx, z.box, t.carte!);
    } else {
      const texte = t[z.id];
      if (typeof texte !== "string" || !texte.trim()) throw new Error(`${ou} : texte manquant pour la zone ${z.id}`);
      // sansFond : le fond est déjà propre (zone efface avant) ; on ne repeint rien, on écrit seulement.
      const forme: Forme = z.sansFond ? { rose: [0, 0, 0], rangs: [] } : z.rose ? { rose: z.rose, rangs: [] } : viderPastille(ctx, z.box);
      ecrirePastilles(ctx, z, texte, forme, `${ou} ${z.id}`, langue);
    }
  }
  // Qualité 86 : 7 langues × 7 photos doivent tenir dans un dépôt (la fonction `pods` refuse un corps trop lourd : HTTP 546).
  return retirerMetadonnees(c.toBuffer("image/jpeg", 86));
}
