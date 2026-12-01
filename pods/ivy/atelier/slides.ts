// Le rendu des slides du podz 38, au style de @ivy...quel (relevé du 30/11 sur
// ses slides 1744 × 2180, ramenées à 1080 × 1350) : des collages Canva sur fond
// blanc, en trois thèmes, ceux de ses trois derniers posts :
// - « amarillo » (« 3 Hobbies que te harán más interesante », 927,6 k vues) :
//   le grand chiffre en DM Serif, le titre en Archivo Black, des mots
//   surlignés en jaune ; une idée par slide : « Aprende » + le titre surligné,
//   un court texte aux mots en gras, « Empieza aprendiendo » surligné et une
//   liste à puces ; des étoiles noires, une spirale, une flèche en pointillés ;
// - « elegante » (« 5 Habilidades que pueden cambiar tus conversaciones ») :
//   les titres en Playfair italique bordeaux, un chapeau et un texte en
//   Poppins italique, parfois un « Ejemplo » avec ✗ / ✓ ; des perles ;
// - « cuaderno » (« ¿Olvidas todo lo que estudias? ») : papier quadrillé, les
//   titres en DM Serif centrés, le texte en League Spartan, un encadré bleu
//   pâle avec un trombone et trois points bleus.
// La dernière slide : une phrase qui pousse à apprendre (« No dejes que el
// doomscrolling… »). Les images : de VRAIS objets et tableaux du domaine
// public (Met), détourés sans IA (`npm run objet`) ou entiers (`npm run
// oeuvre`), placés à la main dans `images` (x, y, largeur, rotation) ; jamais
// une photo de célébrité (lui en met, pas nous). Artura : un point du milieu,
// cité dans son texte, avec son LOGO (`"logo": true`), jamais une capture.
// Un texte qui touche une image ou sort de la slide arrête le rendu.

import { createCanvas, loadImage, type Image } from "@napi-rs/canvas";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { POLICE } from "./polices.ts";

export const RACINE = join(import.meta.dirname, "..");
export const L = 1080;
export const H = 1350;

const NOIR = "#111111";
const JAUNE = "#FDDF63";
const BORDEAUX = "#6E1418";
const BLEU_ENCADRE = "#DCE3EF";
const BLEU_POINTS = "#1C3F94";
const ROUGE = "#E0393E";
export const LOGO_ARTURA = "assets/artura/icone.png";

export type Theme = "amarillo" | "elegante" | "cuaderno";

/** Une image du collage : un objet détouré (images/objets/) ou une œuvre (images/oeuvres/), ou le logo d'Artura. */
export type Placement = { image: string; x: number; y: number; l: number; rot?: number; gris?: boolean; logo?: boolean; derriere?: boolean };
export type Deco = { type: "etoiles" | "spirale" | "fleche" | "perles" | "coeur" | "traits" | "etincelles" | "trombone"; x: number; y: number; taille?: number; x2?: number; y2?: number; couleur?: string };

/** Les textes, par langue. `{mot}` : accent (surligné en jaune, ou en bordeaux) ; `**mot**` : gras. */
export type TexteCouverture = { numero?: string; lignes: string[] };
export type TexteIdee = {
  surtitre?: string;
  titre: string;
  chapo?: string;
  texte?: string;
  liste_titre?: string;
  liste?: string[];
  exemple?: { titre: string; lignes: { t: string; marque?: "oui" | "non" }[] };
  encadre?: string;
};
export type TexteFin = { lignes: string[] };

export type Slide = {
  type: "couverture" | "idee" | "artura" | "fin";
  /** La largeur des textes (texte, liste) quand une image les serre ou les laisse respirer. */
  largeur?: { texte?: number; liste?: number };
  images?: Placement[];
  deco?: Deco[];
  [langue: string]: unknown;
};
export type Source = { musee: string; id: string; titre: string; artiste: string; date: string; url: string };
export type Post = {
  id: string;
  theme: Theme;
  /** Le post du compte modèle qui sert de preuve (format et famille d'accroche qui ont marché). */
  source?: { url: string; vues: number; publie_le?: string; accroche: string };
  titre: Record<string, string>;
  legendes: Record<string, string>;
  musique: { titre: string; url: string };
  notes?: string;
  /** Les objets et œuvres utilisés : chemin local → fiche du musée. */
  oeuvres?: Record<string, Source>;
  slides: Slide[];
  type_bleo?: "full_test" | "declinaison";
  parent_contenu_id?: string;
};

export function lirePost(id: string): Post {
  return JSON.parse(readFileSync(join(RACINE, "posts", `${id}.json`), "utf8")) as Post;
}
export function contenu<T>(s: Slide, langue: string): T {
  return s[langue] as T;
}
export function languesCompletes(post: Post): string[] {
  return Object.keys(post.titre).filter((l) => post.legendes[l] && post.slides.every((s) => s[l]));
}
/** La slide de l'appli, que l'OS marque `position_app: "artura"`. */
export const estSlideApp = (s: Slide) => s.type === "artura";
/** Les images de la slide (sans le logo d'Artura). */
export const photosSlide = (s: Slide): string[] => (s.images ?? []).filter((p) => !p.logo).map((p) => p.image);
export function textesSlide(s: Slide, langue: string): string {
  const c = contenu<Record<string, unknown>>(s, langue);
  if (!c) return "";
  const morceaux: string[] = [];
  const pousser = (v: unknown) => {
    if (typeof v === "string") morceaux.push(v);
    else if (Array.isArray(v)) v.forEach(pousser);
    else if (v && typeof v === "object") Object.values(v).forEach(pousser);
  };
  pousser(c);
  return morceaux.join(" — ").replace(/[{}*]/g, "").replace(/\n/g, " ");
}

// ---------------------------------------------------------------------------

type Ctx = ReturnType<ReturnType<typeof createCanvas>["getContext"]>;
type Boite = { x: number; y: number; l: number; h: number; quoi: string };

const cache = new Map<string, Image>();
async function image(chemin: string): Promise<Image> {
  const f = join(RACINE, chemin);
  if (!existsSync(f)) throw new Error(`image introuvable : ${chemin}`);
  if (!cache.has(f)) cache.set(f, await loadImage(f));
  return cache.get(f)!;
}

function police(ctx: Ctx, nom: string, taille: number, serrage = 0) {
  ctx.font = `${taille}px "${nom}"`;
  (ctx as unknown as { letterSpacing: string }).letterSpacing = `${(taille * serrage).toFixed(2)}px`;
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

// --- Le texte riche : des mots, chacun gras ou non, accentué ou non. --------

type Mot = { t: string; gras: boolean; accent: boolean };
type Style = { normal: string; gras?: string; taille: number; serrage?: number; couleur: string; couleurAccent?: string };

function mots(t: string): Mot[] {
  // Le style d'un mot est celui de sa première lettre (« **Kazajistán?** » est gras).
  const out: Mot[] = [];
  let gras = false;
  let accent = false;
  let cur = "";
  let curG = false;
  let curA = false;
  const fin = () => {
    if (cur) out.push({ t: cur, gras: curG, accent: curA });
    cur = "";
  };
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (t.startsWith("**", i)) {
      gras = !gras;
      i++;
      continue;
    }
    if (ch === "{") {
      accent = true;
      continue;
    }
    if (ch === "}") {
      accent = false;
      continue;
    }
    if (/\s/.test(ch)) {
      fin();
      continue;
    }
    if (!cur) (curG = gras), (curA = accent);
    cur += ch;
  }
  fin();
  return out;
}

function largeurMot(ctx: Ctx, st: Style, m: Mot): number {
  police(ctx, m.gras && st.gras ? st.gras : st.normal, st.taille, st.serrage ?? 0);
  return ctx.measureText(m.t).width;
}

/** Coupe un texte riche en lignes de `largeur` au plus (« \n » force une ligne). */
function couper(ctx: Ctx, st: Style, t: string, largeur: number): Mot[][] {
  police(ctx, st.normal, st.taille, st.serrage ?? 0);
  const espace = ctx.measureText(" ").width;
  const out: Mot[][] = [];
  for (const para of t.split("\n")) {
    let ligne: Mot[] = [];
    let l = 0;
    for (const m of mots(para)) {
      const w = largeurMot(ctx, st, m);
      if (ligne.length && l + espace + w > largeur) (out.push(ligne), (ligne = []), (l = 0));
      l += (ligne.length ? espace : 0) + w;
      ligne.push(m);
    }
    out.push(ligne);
  }
  return out;
}

function largeurLigne(ctx: Ctx, st: Style, ligne: Mot[]): number {
  police(ctx, st.normal, st.taille, st.serrage ?? 0);
  const espace = ctx.measureText(" ").width;
  return ligne.reduce((s, m, i) => s + largeurMot(ctx, st, m) + (i ? espace : 0), 0);
}

/**
 * Une langue aux mots plus longs : la taille baisse (jusqu'à `min` × la taille
 * mesurée sur ses slides) pour que la plus longue ligne (`lignes`) ou le plus
 * long mot (`mot`) tienne dans `largeur`. Au-delà, le rendu s'arrête.
 */
function ajuster(ctx: Ctx, st: Style, textes: string[], largeur: number, mode: "lignes" | "mot", ou: string, min = 0.72): Style {
  let max = 0;
  for (const t of textes)
    for (const para of t.split("\n")) {
      const ms = mots(para);
      if (mode === "lignes") max = Math.max(max, largeurLigne(ctx, st, ms));
      else for (const m of ms) max = Math.max(max, largeurMot(ctx, st, m));
    }
  if (max <= largeur) return st;
  const k = largeur / max;
  if (k < min) throw new Error(`${ou} : « ${textes.join(" / ").slice(0, 60)} » est trop long pour la slide, même plus petit : raccourcis ou coupe la ligne`);
  return { ...st, taille: Math.floor(st.taille * k) };
}

type Surligne = { haut: number; bas: number; avant: number; apres: number };

/**
 * Écrit les lignes à partir de la ligne de base `y0`, `pas` entre deux lignes,
 * alignées à gauche (x) ou centrées (x = centre). Les mots `{accent}` sont
 * surlignés (amarillo) ou mis dans `couleurAccent`. Rend les boîtes des lignes.
 */
function ecrire(
  ctx: Ctx,
  st: Style,
  lignes: Mot[][],
  x: number,
  y0: number,
  pas: number,
  opts: { centre?: boolean; surligne?: Surligne; quoi: string },
): Boite[] {
  const boites: Boite[] = [];
  police(ctx, st.normal, st.taille, st.serrage ?? 0);
  const espace = ctx.measureText(" ").width;
  for (const [i, ligne] of lignes.entries()) {
    const y = y0 + i * pas;
    const w = largeurLigne(ctx, st, ligne);
    let cx = opts.centre ? x - w / 2 : x;
    // Le surlignage d'abord, sous les mots, par suite de mots accentués.
    if (opts.surligne) {
      let debut = -1;
      let px = cx;
      const fins: [number, number][] = [];
      for (const [k, m] of ligne.entries()) {
        const lw = largeurMot(ctx, st, m);
        if (m.accent && debut < 0) debut = px;
        const suivantAccent = ligne[k + 1]?.accent;
        if (m.accent && !suivantAccent) (fins.push([debut, px + lw]), (debut = -1));
        px += lw + espace;
      }
      const s = opts.surligne;
      ctx.fillStyle = JAUNE;
      for (const [a, b] of fins) {
        ctx.save();
        ctx.translate((a + b) / 2, y);
        ctx.rotate(-0.012);
        ctx.fillRect(-(b - a) / 2 - s.avant * st.taille, -s.haut * st.taille, b - a + (s.avant + s.apres) * st.taille, (s.haut + s.bas) * st.taille);
        ctx.restore();
      }
    }
    for (const m of ligne) {
      police(ctx, m.gras && st.gras ? st.gras : st.normal, st.taille, st.serrage ?? 0);
      ctx.fillStyle = m.accent && st.couleurAccent && !opts.surligne ? st.couleurAccent : st.couleur;
      ctx.fillText(m.t, cx, y);
      cx += ctx.measureText(m.t).width + espace;
    }
    boites.push({ x: opts.centre ? x - w / 2 : x, y: y - st.taille * 0.78, l: w, h: st.taille * 1.0, quoi: `${opts.quoi} « ${ligne.map((m) => m.t).join(" ").slice(0, 30)} »` });
  }
  return boites;
}

// --- Les images et les décors. ----------------------------------------------

async function poserImages(ctx: Ctx, s: Slide, derriere: boolean): Promise<Boite[]> {
  const boites: Boite[] = [];
  for (const p of s.images ?? []) {
    if (!!p.derriere !== derriere) continue;
    const img = await image(p.logo ? LOGO_ARTURA : p.image);
    const l = p.l;
    const h = (img.height * l) / img.width;
    ctx.save();
    ctx.translate(p.x + l / 2, p.y + h / 2);
    if (p.rot) ctx.rotate((p.rot * Math.PI) / 180);
    if (p.gris) ctx.filter = "grayscale(1)";
    if (p.logo) {
      rectArrondi(ctx, -l / 2, -h / 2, l, h, l * 0.2237);
      ctx.clip();
    }
    ctx.drawImage(img, -l / 2, -h / 2, l, h);
    ctx.restore();
    if (!p.derriere) boites.push({ x: p.x, y: p.y, l, h, quoi: `l'image ${p.logo ? "logo Artura" : p.image}` });
  }
  return boites;
}

function hasard(graine: number) {
  let g = graine;
  return () => ((g = (g * 16807) % 2147483647) - 1) / 2147483646;
}

function etoile(ctx: Ctx, x: number, y: number, r: number, rot: number) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = rot + (i * Math.PI) / 5 - Math.PI / 2;
    const rr = i % 2 ? r * 0.32 : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
}

function decorer(ctx: Ctx, d: Deco) {
  const k = d.taille ?? 1;
  ctx.save();
  ctx.fillStyle = d.couleur ?? NOIR;
  ctx.strokeStyle = d.couleur ?? NOIR;
  ctx.lineCap = "round";
  const r = hasard(Math.round(d.x * 31 + d.y * 17) || 7);
  if (d.type === "etoiles") {
    // Quatre étoiles noires découpées, comme les siennes.
    const pos = [[0, 0, 62], [120, -10, 52], [95, 95, 58], [10, 140, 44]];
    for (const [dx, dy, t] of pos) etoile(ctx, d.x + dx * k, d.y + dy * k, t * k, r() * 1.2);
  } else if (d.type === "etincelles") {
    // Des étincelles à quatre branches (dorées pour « elegante »).
    const pos = [[0, 0, 34], [70, 60, 22], [-20, 110, 26]];
    for (const [dx, dy, t] of pos) {
      const cx = d.x + dx * k, cy = d.y + dy * k, tt = t * k;
      ctx.beginPath();
      ctx.moveTo(cx, cy - tt);
      ctx.quadraticCurveTo(cx, cy, cx + tt * 0.6, cy);
      ctx.quadraticCurveTo(cx, cy, cx, cy + tt);
      ctx.quadraticCurveTo(cx, cy, cx - tt * 0.6, cy);
      ctx.quadraticCurveTo(cx, cy, cx, cy - tt);
      ctx.fill();
    }
  } else if (d.type === "spirale") {
    ctx.lineWidth = 9 * k;
    ctx.beginPath();
    for (let a = 0; a < Math.PI * 9; a += 0.05) {
      const rr = (a / (Math.PI * 9)) * 95 * k;
      ctx.lineTo(d.x + Math.cos(a) * rr, d.y + Math.sin(a) * rr * 0.95);
    }
    ctx.stroke();
  } else if (d.type === "fleche") {
    // Une flèche en pointillés, courbée, qui finit en triangle plein.
    const x2 = d.x2 ?? d.x - 250, y2 = d.y2 ?? d.y - 60;
    const cx = (d.x + x2) / 2 + 40, cy = Math.min(d.y, y2) - 110 * k;
    ctx.lineWidth = 4.5;
    ctx.setLineDash([14, 11]);
    ctx.beginPath();
    ctx.moveTo(d.x, d.y);
    ctx.quadraticCurveTo(cx, cy, x2, y2);
    ctx.stroke();
    ctx.setLineDash([]);
    const a = Math.atan2(y2 - cy, x2 - cx);
    ctx.beginPath();
    ctx.moveTo(x2 + Math.cos(a) * 20, y2 + Math.sin(a) * 20);
    ctx.lineTo(x2 + Math.cos(a + 2.5) * 22, y2 + Math.sin(a + 2.5) * 22);
    ctx.lineTo(x2 + Math.cos(a - 2.5) * 22, y2 + Math.sin(a - 2.5) * 22);
    ctx.closePath();
    ctx.fill();
  } else if (d.type === "perles") {
    // Des perles nacrées, comme les siennes.
    const pos = [[0, 0, 26], [-10, 120, 72], [60, 80, 38], [55, 200, 30], [-5, 270, 44]];
    for (const [dx, dy, t] of pos) {
      const cx = d.x + dx * k, cy = d.y + dy * k, rr = t * k;
      const g = ctx.createRadialGradient(cx - rr * 0.35, cy - rr * 0.4, rr * 0.1, cx, cy, rr);
      g.addColorStop(0, "#FFFFFF");
      g.addColorStop(0.55, "#F1EEE8");
      g.addColorStop(0.85, "#D9D3CA");
      g.addColorStop(1, "#BDB5AA");
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.18)";
      ctx.shadowBlur = rr * 0.4;
      ctx.shadowOffsetY = rr * 0.12;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, rr, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (d.type === "coeur") {
    ctx.lineWidth = 6 * k;
    ctx.beginPath();
    const t = 70 * k;
    ctx.moveTo(d.x, d.y + t * 0.35);
    ctx.bezierCurveTo(d.x - t * 0.1, d.y - t * 0.6, d.x - t * 1.3, d.y - t * 0.1, d.x + t * 0.05, d.y + t * 1.25);
    ctx.bezierCurveTo(d.x + t * 1.1, d.y + t * 0.1, d.x + t * 0.9, d.y - t * 0.8, d.x, d.y + t * 0.35);
    ctx.stroke();
  } else if (d.type === "traits") {
    ctx.lineWidth = 4;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(d.x + i * 70 * k, d.y + (r() - 0.5) * 4);
      ctx.lineTo(d.x + i * 70 * k + 44 * k, d.y + (r() - 0.5) * 4);
      ctx.stroke();
    }
  } else if (d.type === "trombone") {
    // Un trombone noir, au trait.
    ctx.lineWidth = 4;
    const w = 26 * k, h = 110 * k;
    ctx.beginPath();
    ctx.moveTo(d.x + w * 0.75, d.y + h * 0.35);
    ctx.lineTo(d.x + w * 0.75, d.y + h * 0.88);
    ctx.arc(d.x + w * 0.5, d.y + h * 0.88, w * 0.25, 0, Math.PI);
    ctx.lineTo(d.x + w * 0.25, d.y + h * 0.15);
    ctx.arc(d.x + w * 0.62, d.y + h * 0.15, w * 0.37, Math.PI, 0);
    ctx.lineTo(d.x + w, d.y + h * 0.95);
    ctx.arc(d.x + w * 0.5, d.y + h * 0.95, w * 0.5, 0, Math.PI);
    ctx.lineTo(d.x, d.y + h * 0.3);
    ctx.stroke();
  }
  ctx.restore();
}

function quadrillage(ctx: Ctx) {
  ctx.save();
  ctx.strokeStyle = "#E3E3E3";
  ctx.lineWidth = 2;
  ctx.translate(L / 2, H / 2);
  ctx.rotate(-0.42);
  for (let i = -1400; i <= 1400; i += 74) {
    ctx.beginPath();
    ctx.moveTo(i, -1400);
    ctx.lineTo(i, 1400);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-1400, i);
    ctx.lineTo(1400, i);
    ctx.stroke();
  }
  ctx.restore();
}

// --- Les mesures de chaque thème (relevées sur ses slides). ------------------

const AMARILLO = {
  numero: { police: POLICE.dmserif, taille: 315, x: 506, base: 378 },
  couv: { st: { normal: POLICE.archivo, taille: 108, couleur: NOIR } as Style, x: 200, base: 540, pas: 124, largeur: 840, surligne: { haut: 0.64, bas: 0.27, avant: 0.1, apres: 0.12 } },
  surtitre: { st: { normal: POLICE.poppins, taille: 67, couleur: NOIR } as Style, x: 68, base: 149 },
  titre: { st: { normal: POLICE.archivo, taille: 110, couleur: NOIR } as Style, x: 40, base: 327, pas: 122, largeur: 980, surligne: { haut: 1.0, bas: 0.23, avant: -0.05, apres: 0.35 } },
  texte: { st: { normal: POLICE.poppins, gras: POLICE.poppinsGras, taille: 43, couleur: NOIR, couleurAccent: ROUGE } as Style, x: 40, ecart: 176, pas: 51, largeur: 690 },
  listeTitre: { st: { normal: POLICE.opensansGras, taille: 54, couleur: NOIR } as Style, x: 32, min: 783, ecart: 150, surligne: { haut: 1.5, bas: 0.8, avant: 0.05, apres: 0.12 } },
  liste: { st: { normal: POLICE.opensans, gras: POLICE.opensansGras, taille: 54, couleur: NOIR } as Style, xPuce: 101, x: 138, ecart: 118, pas: 81, largeur: 480 },
  fin: { st: { normal: POLICE.archivo, taille: 88, couleur: NOIR } as Style, x: 60, base: 400, pas: 135, largeur: 900, surligne: { haut: 0.85, bas: 0.3, avant: 0.06, apres: 0.12 } },
};

const ELEGANTE = {
  numero: { police: POLICE.playfair, taille: 250, x: 540, base: 330 },
  couv: {
    // Ses lignes : « # » grande en bordeaux, « ~ » italique bordeaux, sinon noire et grasse.
    grande: { normal: POLICE.spartan, taille: 96, couleur: BORDEAUX } as Style,
    italique: { normal: POLICE.playfair, taille: 124, couleur: BORDEAUX } as Style,
    petite: { normal: POLICE.spartan, taille: 66, couleur: NOIR, couleurAccent: BORDEAUX } as Style,
    base: 480,
    largeur: 900,
  },
  titre: { st: { normal: POLICE.playfair, taille: 104, couleur: BORDEAUX } as Style, x: 79, base: 288, pas: 108, largeur: 900 },
  chapo: { st: { normal: POLICE.poppinsItaliqueGras, taille: 42, couleur: NOIR } as Style, ecart: 112, pas: 54, largeur: 640 },
  texte: { st: { normal: POLICE.poppinsItalique, gras: POLICE.poppinsItaliqueGras, taille: 46, couleur: NOIR, couleurAccent: ROUGE } as Style, ecartTitre: 150, ecartChapo: 92, pas: 60, largeur: 620 },
  exemple: { titre: { normal: POLICE.spartan, taille: 56, couleur: NOIR } as Style, ligne: { normal: POLICE.poppinsItalique, taille: 40, couleur: NOIR } as Style, ecart: 120, pas: 86 },
  fin: { st: { normal: POLICE.spartan, taille: 78, couleur: NOIR, couleurAccent: BORDEAUX } as Style, x: 100, base: 420, pas: 88, largeur: 760 },
};

const CUADERNO = {
  couv: { st: { normal: POLICE.dmserif, taille: 98, couleur: NOIR } as Style, base: 560, pas: 112, largeur: 900 },
  titre: { st: { normal: POLICE.dmserif, taille: 112, couleur: NOIR } as Style, base: 327, pas: 124, largeur: 860 },
  texte: { st: { normal: POLICE.spartan, taille: 46, serrage: -0.02, couleur: NOIR, couleurAccent: ROUGE } as Style, ecart: 150, pas: 56, largeur: 780 },
  encadre: { st: { normal: POLICE.poppins, gras: POLICE.poppinsGras, taille: 40, couleur: NOIR } as Style, x: 465, l: 555, haut: 834, marge: 38, pas: 52 },
  fin: { st: { normal: POLICE.dmserif, taille: 80, couleur: NOIR } as Style, x: 70, base: 470, pas: 92, largeur: 600 },
};

// ---------------------------------------------------------------------------

export async function rendreSlide(post: Post, s: Slide, langue: string): Promise<Buffer> {
  const n = post.slides.indexOf(s) + 1;
  const ou = `${post.id} slide ${n} (${langue})`;
  const canvas = createCanvas(L, H);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, L, H);
  ctx.textBaseline = "alphabetic";
  if (post.theme === "cuaderno") quadrillage(ctx);

  await poserImages(ctx, s, true);
  for (const d of s.deco ?? []) decorer(ctx, d);
  const textes: Boite[] = [];
  const t = post.theme;

  if (s.type === "couverture") {
    const c = contenu<TexteCouverture>(s, langue);
    if (!c?.lignes?.length) throw new Error(`${ou} : les lignes de la couverture`);
    if (t === "amarillo") {
      if (c.numero) {
        const g = AMARILLO.numero;
        police(ctx, g.police, g.taille);
        ctx.fillStyle = NOIR;
        ctx.fillText(c.numero, g.x - ctx.measureText(c.numero).width / 2, g.base);
      }
      const g = AMARILLO.couv;
      const st = ajuster(ctx, g.st, c.lignes, g.largeur, "lignes", ou);
      const ls = c.lignes.map((x) => mots(x));
      textes.push(...ecrire(ctx, st, ls, g.x, g.base, g.pas * (st.taille / g.st.taille), { surligne: g.surligne, quoi: "couverture" }));
    } else if (t === "elegante") {
      if (c.numero) {
        const g = ELEGANTE.numero;
        police(ctx, g.police, g.taille);
        ctx.fillStyle = BORDEAUX;
        ctx.fillText(c.numero, g.x - ctx.measureText(c.numero).width / 2, g.base);
      }
      const g = ELEGANTE.couv;
      // Chaque ligne a sa taille : la ligne de base suivante tient compte de la descente de la précédente et de la hauteur de la suivante.
      let y = g.base;
      let avant = 0;
      for (const [i, brut] of c.lignes.entries()) {
        const st0 = brut.startsWith("# ") ? g.grande : brut.startsWith("~ ") ? g.italique : g.petite;
        const st = ajuster(ctx, st0, [brut.replace(/^[#~] /, "")], g.largeur, "lignes", ou);
        const ligne = mots(brut.replace(/^[#~] /, ""));
        if (i) y += avant * 0.3 + st.taille * 0.8;
        textes.push(...ecrire(ctx, st, [ligne], L / 2, y, 0, { centre: true, quoi: "couverture" }));
        avant = st.taille;
      }
    } else {
      const g = CUADERNO.couv;
      const st = ajuster(ctx, g.st, c.lignes, g.largeur, "lignes", ou);
      const ls = c.lignes.map((x) => mots(x));
      textes.push(...ecrire(ctx, st, ls, L / 2, g.base, g.pas * (st.taille / g.st.taille), { centre: true, quoi: "couverture" }));
    }
  } else if (s.type === "idee" || s.type === "artura") {
    const c = contenu<TexteIdee>(s, langue);
    if (!c?.titre) throw new Error(`${ou} : le titre`);
    if (s.type === "artura" && !(s.images ?? []).some((p) => p.logo)) throw new Error(`${ou} : la slide Artura porte le logo d'Artura (« logo »: true)`);
    if (t === "amarillo") {
      const g = AMARILLO;
      if (c.surtitre) textes.push(...ecrire(ctx, g.surtitre.st, [mots(c.surtitre)], g.surtitre.x, g.surtitre.base, 0, { quoi: "le surtitre" }));
      const stT = ajuster(ctx, g.titre.st, [c.titre], g.titre.largeur, "mot", ou);
      const lt = couper(ctx, stT, `{${c.titre.replace(/\n/g, "} \n{")}}`.replace(/\{\s*\}/g, ""), g.titre.largeur);
      if (lt.length > 2) throw new Error(`${ou} : titre sur ${lt.length} lignes (2 au plus) : raccourcis`);
      textes.push(...ecrire(ctx, stT, lt, g.titre.x, g.titre.base, g.titre.pas, { surligne: g.titre.surligne, quoi: "le titre" }));
      let y = g.titre.base + (lt.length - 1) * g.titre.pas;
      if (c.texte) {
        const lx = couper(ctx, g.texte.st, c.texte, s.largeur?.texte ?? g.texte.largeur);
        y += g.texte.ecart;
        textes.push(...ecrire(ctx, g.texte.st, lx, g.texte.x, y, g.texte.pas, { quoi: "le texte" }));
        y += (lx.length - 1) * g.texte.pas;
      }
      if (c.liste_titre) {
        y = Math.max(g.listeTitre.min, y + g.listeTitre.ecart);
        textes.push(...ecrire(ctx, g.listeTitre.st, [mots(`{${c.liste_titre}}`)], g.listeTitre.x + 14, y, 0, { surligne: g.listeTitre.surligne, quoi: "le titre de la liste" }));
      }
      if (c.liste?.length) {
        y += g.liste.ecart;
        for (const item of c.liste) {
          const li = couper(ctx, g.liste.st, item, s.largeur?.liste ?? g.liste.largeur);
          ctx.fillStyle = NOIR;
          ctx.beginPath();
          ctx.arc(g.liste.xPuce, y - g.liste.st.taille * 0.3, 8, 0, Math.PI * 2);
          ctx.fill();
          textes.push(...ecrire(ctx, g.liste.st, li, g.liste.x, y, g.liste.pas, { quoi: "la liste" }));
          y += li.length * g.liste.pas;
        }
      }
    } else if (t === "elegante") {
      const g = ELEGANTE;
      const stT = ajuster(ctx, g.titre.st, [c.titre], g.titre.largeur, "mot", ou);
      const lt = couper(ctx, stT, c.titre, g.titre.largeur);
      if (lt.length > 2) throw new Error(`${ou} : titre sur ${lt.length} lignes (2 au plus) : raccourcis`);
      textes.push(...ecrire(ctx, stT, lt, g.titre.x, g.titre.base, g.titre.pas, { quoi: "le titre" }));
      let y = g.titre.base + (lt.length - 1) * g.titre.pas;
      if (c.chapo) {
        const lc = couper(ctx, g.chapo.st, c.chapo, g.chapo.largeur);
        y += g.chapo.ecart;
        textes.push(...ecrire(ctx, g.chapo.st, lc, g.titre.x, y, g.chapo.pas, { quoi: "le chapeau" }));
        y += (lc.length - 1) * g.chapo.pas;
      }
      if (c.texte) {
        const lx = couper(ctx, g.texte.st, c.texte, s.largeur?.texte ?? g.texte.largeur);
        y += c.chapo ? g.texte.ecartChapo : g.texte.ecartTitre;
        textes.push(...ecrire(ctx, g.texte.st, lx, g.titre.x, y, g.texte.pas, { quoi: "le texte" }));
        y += (lx.length - 1) * g.texte.pas;
      }
      if (c.exemple) {
        y += g.exemple.ecart;
        textes.push(...ecrire(ctx, g.exemple.titre, [mots(c.exemple.titre)], 148, y, 0, { quoi: "l'exemple" }));
        for (const li of c.exemple.lignes) {
          y += g.exemple.pas;
          const b = ecrire(ctx, g.exemple.ligne, [mots(li.t)], 40, y, 0, { quoi: "l'exemple" });
          textes.push(...b);
          if (li.marque) {
            const cx = b[0].x + b[0].l + 52;
            const cy = y - 13;
            ctx.fillStyle = li.marque === "oui" ? "#7CB342" : "#E5534B";
            ctx.beginPath();
            ctx.arc(cx, cy, 28, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "#FFFFFF";
            ctx.lineWidth = 7;
            ctx.lineCap = "round";
            ctx.beginPath();
            if (li.marque === "oui") (ctx.moveTo(cx - 13, cy + 1), ctx.lineTo(cx - 3, cy + 11), ctx.lineTo(cx + 14, cy - 10));
            else (ctx.moveTo(cx - 11, cy - 11), ctx.lineTo(cx + 11, cy + 11), ctx.moveTo(cx + 11, cy - 11), ctx.lineTo(cx - 11, cy + 11));
            ctx.stroke();
            textes.push({ x: cx - 28, y: cy - 28, l: 56, h: 56, quoi: "la marque ✓/✗" });
          }
        }
      }
    } else {
      const g = CUADERNO;
      const stT = ajuster(ctx, g.titre.st, [c.titre], g.titre.largeur, "mot", ou);
      const lt = couper(ctx, stT, c.titre, g.titre.largeur);
      if (lt.length > 2) throw new Error(`${ou} : titre sur ${lt.length} lignes (2 au plus) : raccourcis`);
      textes.push(...ecrire(ctx, stT, lt, L / 2, g.titre.base, g.titre.pas, { centre: true, quoi: "le titre" }));
      let y = g.titre.base + (lt.length - 1) * g.titre.pas;
      if (c.texte) {
        const lx = couper(ctx, g.texte.st, c.texte, s.largeur?.texte ?? g.texte.largeur);
        y += g.texte.ecart;
        textes.push(...ecrire(ctx, g.texte.st, lx, L / 2, y, g.texte.pas, { centre: true, quoi: "le texte" }));
        y += (lx.length - 1) * g.texte.pas;
      }
      if (c.encadre) {
        const e = g.encadre;
        const le = couper(ctx, e.st, c.encadre, e.l - 2 * e.marge);
        const haut = Math.max(e.haut, y + 90);
        const h = le.length * e.pas + 2 * e.marge;
        ctx.fillStyle = BLEU_ENCADRE;
        ctx.fillRect(e.x, haut, e.l, h);
        decorer(ctx, { type: "trombone", x: e.x - 22, y: haut - 60 });
        textes.push(...ecrire(ctx, e.st, le, e.x + e.l / 2, haut + e.marge + e.st.taille * 0.85, e.pas, { centre: true, quoi: "l'encadré" }));
        // Les trois points bleus, sous l'encadré à droite.
        ctx.fillStyle = BLEU_POINTS;
        for (const k of [0, 1, 2]) {
          ctx.beginPath();
          ctx.arc(e.x + e.l - 120 + k * 48, haut + h + 70, 14, 0, Math.PI * 2);
          ctx.fill();
        }
        textes.push({ x: e.x, y: haut, l: e.l, h: h + 90, quoi: "l'encadré" });
      }
    }
  } else if (s.type === "fin") {
    const c = contenu<TexteFin>(s, langue);
    if (!c?.lignes?.length) throw new Error(`${ou} : les lignes de la fin`);
    const g = t === "amarillo" ? AMARILLO.fin : t === "elegante" ? ELEGANTE.fin : CUADERNO.fin;
    const stF = ajuster(ctx, g.st, c.lignes, g.largeur, "mot", ou);
    const ls = c.lignes.flatMap((x) => couper(ctx, stF, x, g.largeur));
    textes.push(...ecrire(ctx, stF, ls, g.x, g.base, g.pas, { surligne: t === "amarillo" ? AMARILLO.fin.surligne : undefined, quoi: "la fin" }));
  } else {
    throw new Error(`${ou} : type de slide inconnu (${s.type})`);
  }

  const images = await poserImages(ctx, s, false);

  // Contrôles : un texte dans la slide, et jamais sous une image.
  for (const b of textes) {
    if (b.x < 18 || b.x + b.l > L - 18 || b.y < 12 || b.y + b.h > H - 18) throw new Error(`${ou} : ${b.quoi} sort de la slide : raccourcis`);
    for (const i of images) {
      const marge = -10;
      if (b.x < i.x + i.l - marge && b.x + b.l > i.x + marge && b.y < i.y + i.h - marge && b.y + b.h > i.y + marge) {
        throw new Error(`${ou} : ${b.quoi} touche ${i.quoi} : raccourcis le texte ou déplace l'image`);
      }
    }
  }
  return retirerMetadonnees(canvas.toBuffer("image/jpeg", 92));
}
