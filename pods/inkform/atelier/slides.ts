// Le rendu des remakes de @inkform.fit (Calyra).
//
// Comme les podz 40 à 42 (« l'idée est de scrape », Adrien, 30/11), sans IA :
// on part de SES slides (3:4, ramenées à 1080 × 1440 par `npm run source`) :
// son personnage dessiné, ses illustrations d'aliments et d'exercices restent
// au pixel près. Son fond est crème uni (#FCF7F1) : ses TEXTES sont effacés
// (chaque rangée de la zone reprend la couleur de ses bords) et réécrits dans
// la langue du compte, dans ses polices :
// - `pastille` : la pastille rose (« MESOMORPH · KEY 2 ») et son texte espacé
//   en Nunito Sans 800, redessinée à la largeur du texte, calée à gauche ;
// - `titre` : le grand titre en Barlow Condensed 900, en capitales, `{mot}` en rose ;
// - `item` : un nom d'exercice ou de conseil (« GOBLET SQUAT »), même police, bordeaux ;
// - `texte` : un texte en Nunito Sans (`gras` : 700 ; `couleur` : "gris" ou
//   "bordeaux"), calé à gauche (ou `align: "centre"`), `**mot**` en gras bordeaux ;
// - `calyra` : la vraie capture de Calyra (son téléphone et sa carte calories
//   et macros, libellés réécrits dans la langue), posée sur la case de son
//   téléphone d'appli (sa slide de pub) ;
// - `efface` : une zone rendue au fond ; `flou` : une zone pixellisée.
// Les coordonnées sont celles de sa slide ramenée à 1080 × 1440, la sortie
// aussi. Un texte qui ne tient pas dans sa zone (même réduit) arrête le rendu.

import { type Canvas, createCanvas, loadImage, type Image } from "@napi-rs/canvas";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { POLICE } from "./polices.ts";

export const RACINE = join(import.meta.dirname, "..");
export const L = 1080;
export const H = 1440;
export const CAPTURE_CALYRA = "assets/calyra/capture-accueil.png";

/** Sa palette, mesurée sur ses slides (01/12). */
const C = { fond: "#FCF7F1", pastille: "#F6B9C8", bordeaux: "#7B2741", rose: "#CA7180", gris: "#5A4D4B", noir: "#141010" } as const;

type Style = { police: string; taille: number; espace: number; pas: number; min: number; lignes: number; majuscules?: boolean };
const STYLE: Record<"titre" | "item" | "texte" | "pastille", Style> = {
  titre: { police: POLICE.titre, taille: 130, espace: -0.005, pas: 0.9, min: 0.55, lignes: 3, majuscules: true },
  item: { police: POLICE.titre, taille: 48, espace: 0, pas: 0.95, min: 0.6, lignes: 3, majuscules: true },
  texte: { police: POLICE.texte, taille: 34, espace: 0, pas: 1.18, min: 0.7, lignes: 12 },
  pastille: { police: POLICE.pastille, taille: 30, espace: 0.12, pas: 1, min: 0.6, lignes: 1, majuscules: true },
};

export type Zone = {
  id: string;
  type: "pastille" | "titre" | "item" | "texte" | "calyra" | "efface" | "flou";
  /** x, y, largeur, hauteur, dans sa slide (1080 × 1440). */
  box: [number, number, number, number];
  /** Taille de départ ; sinon celle du type. */
  taille?: number;
  align?: "gauche" | "centre";
  /** `texte` : "haut" (défaut) ou "centre" dans la zone ; `titre` et `item` : "centre" (défaut) ou "haut". */
  vertical?: "haut" | "centre" | "bas";
  /** `texte` : en gras (Nunito Sans 700). */
  gras?: boolean;
  /** `texte` : "gris" (défaut) ou "bordeaux" ; `titre` : la couleur des mots hors `{…}` ("bordeaux" par défaut, ou "rose", "noir"). */
  couleur?: "gris" | "bordeaux" | "rose" | "noir";
  /** `titre` / `item` : resserre la police à l'horizontale (0,8 : 80 % de sa largeur), pour son titre de couverture plus étroit qu'Abril Fatface. */
  etroit?: number;
  /** `titre` / `item` : garder la casse du texte (un nom d'appli : « Calyra »). */
  casse?: "libre";
  /** Une autre de ses polices : "serif" (le titre de sa couverture), "etiquette" (ses étiquettes noires), "titre" (une pastille en capitales condensées). */
  police?: "serif" | "etiquette" | "titre";
  /** `pastille` : la hauteur de la pastille (la sienne fait 54 px). */
  hauteur?: number;
  /** `calyra` : inclinaison en degrés. */
  rotation?: number;
  /** `titre` / `item` : l'interligne, en part de la taille (0,9 par défaut pour un titre) ; à desserrer quand
   *  les accents d'une ligne (Á, Ö) touchent la ligne du dessus ou qu'un Ș, Ț ou Ç touche celle du dessous. */
  pas?: number;
};
/** Les libellés de la capture de Calyra, dans la langue du compte. */
export type TexteCalyra = {
  mois: string;
  jours: [string, string, string, string, string, string, string];
  calories: string;
  proteines: string;
  lipides: string;
  glucides: string;
  micronutriments: string;
  voir_tout: string;
  calcium: string;
};
export type Slide = { image: string; zones: Zone[]; [langue: string]: unknown };
export type Source = { source: string; url?: string; slide?: number };
export type Post = {
  id: string;
  format: "remake";
  source: { url: string; vues: number; publie_le?: string; accroche: string };
  titre: Record<string, string>;
  legendes: Record<string, string>;
  musique: { titre: string; url: string };
  notes?: string;
  /** D'où vient chaque slide : son post, sa slide. */
  images?: Record<string, Source>;
  slides: Slide[];
  type_bleo?: "full_test" | "declinaison";
  parent_contenu_id?: string;
};

export function lirePost(id: string): Post {
  return JSON.parse(readFileSync(join(RACINE, "posts", `${id}.json`), "utf8")) as Post;
}
const AVEC_TEXTE = new Set(["pastille", "titre", "item", "texte"]);
type Textes = Record<string, string> & { carte?: TexteCalyra };
export const textes = (s: Slide, langue: string) => s[langue] as Textes | undefined;
const carteComplete = (c?: TexteCalyra) => !!c && c.jours?.length === 7 && [c.mois, c.calories, c.proteines, c.lipides, c.glucides, c.micronutriments, c.voir_tout, c.calcium, ...c.jours].every((v) => typeof v === "string" && v.trim() !== "");
/** Une langue est complète quand le titre, la légende et chaque zone ont le leur (et la capture de Calyra ses libellés). */
export function languesCompletes(post: Post): string[] {
  return Object.keys(post.titre).filter(
    (l) =>
      post.legendes[l] &&
      post.slides.every((s) => {
        const t = textes(s, l);
        const besoin = s.zones.filter((z) => AVEC_TEXTE.has(z.type) || z.type === "calyra");
        if (!besoin.length) return true;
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
    .join(" — ")
    .replace(/[{}*]/g, "")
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
function police(ctx: Ctx, nom: string, taille: number, espace = 0) {
  ctx.font = `${taille}px "${nom}"`;
  ctx.letterSpacing = `${espace * taille}px`;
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

/** Chaque rangée de la zone reprend la couleur de ses bords (son fond crème). */
function effacer(ctx: Ctx, [x, y, l, h]: Zone["box"]) {
  const img = ctx.getImageData(x, y, l, h);
  const d = img.data;
  for (let j = 0; j < h; j++) {
    const px: number[][] = [];
    for (const i of [0, 1, 2, 3, l - 4, l - 3, l - 2, l - 1]) {
      const k = (j * l + i) * 4;
      px.push([d[k], d[k + 1], d[k + 2]]);
    }
    // La médiane des bords (un bord qui touche une illustration ne compte pas plus que les autres).
    const m = (c: number) => px.map((p) => p[c]).sort((a, b) => a - b)[Math.floor(px.length / 2)];
    const [r, g, b] = [m(0), m(1), m(2)];
    for (let i = 0; i < l; i++) {
      const k = (j * l + i) * 4;
      d[k] = r; d[k + 1] = g; d[k + 2] = b;
    }
  }
  ctx.putImageData(img, x, y);
}

// --- Le texte : {rose}, **gras**, coupure en lignes ---------------------------

type Morceau = { t: string; marque: boolean };
function morceaux(s: string, ouvre: string, ferme: string): Morceau[] {
  const out: Morceau[] = [];
  let m = false;
  let cur = "";
  for (let i = 0; i < s.length; i++) {
    const tok = !m && s.startsWith(ouvre, i) ? ouvre : m && s.startsWith(ferme, i) ? ferme : "";
    if (tok) {
      if (cur) out.push({ t: cur, marque: m });
      cur = "";
      m = !m;
      i += tok.length - 1;
      continue;
    }
    cur += s[i];
  }
  if (cur) out.push({ t: cur, marque: m });
  return out;
}
const nu = (s: string) => s.replace(/[{}]|\*\*/g, "");
function coupe(ctx: Ctx, texte: string, max: number): string[] {
  const out: string[] = [];
  for (const para of texte.split("\n")) {
    if (!para.trim()) {
      out.push("");
      continue;
    }
    let cur = "";
    // Seulement les espaces ordinaires : l'espace insécable garde la ponctuation avec son mot.
    for (const mot of para.split(" ").filter(Boolean)) {
      const essai = cur ? `${cur} ${mot}` : mot;
      if (ctx.measureText(nu(essai)).width > max && cur) {
        out.push(cur);
        cur = mot;
      } else cur = essai;
    }
    out.push(cur);
  }
  // Une marque ouverte sur une ligne continue sur la suivante.
  const reporte = (ls: string[], o: string, f: string) => {
    let ouvert = false;
    return ls.map((l) => {
      const r = (ouvert ? o : "") + l;
      let k = 0;
      while (k < l.length) {
        if (!ouvert && l.startsWith(o, k)) { ouvert = true; k += o.length; }
        else if (ouvert && l.startsWith(f, k)) { ouvert = false; k += f.length; }
        else k++;
      }
      return ouvert ? `${r}${f}` : r;
    });
  };
  return reporte(reporte(out, "{", "}"), "**", "**");
}
function ajuste(ctx: Ctx, st: Style, texte: string, depart: number, l: number, h: number, ou: string, police_ = st.police, etroit = 1): { taille: number; lignes: string[] } {
  // Un texte resserré à l'horizontale (`etroit`) tient dans une ligne 1/etroit fois plus large.
  const lt = l / etroit;
  for (let t = depart; t >= depart * st.min; t -= Math.max(0.5, depart * 0.015)) {
    police(ctx, police_, t, st.espace);
    const ls = coupe(ctx, texte, lt);
    if (!ls.some((x) => ctx.measureText(nu(x)).width > lt) && ls.length <= st.lignes && (ls.length - 1) * t * st.pas + t * 0.95 <= h) return { taille: t, lignes: ls };
  }
  throw new Error(`${ou} : « ${texte.slice(0, 80)} » ne tient pas dans sa zone (${l} × ${h}), même réduit à ${Math.round(st.min * 100)} %`);
}

// --- La capture de Calyra -----------------------------------------------------

/** La capture (648 × 1400, fond transparent) : le téléphone et sa carte flottante, x 77-553, y 336-1268. */
const CAP = { x: 77, y: 336, l: 477, h: 933 };
async function captureCalyra(t: TexteCalyra): Promise<Canvas> {
  const cap = await image(CAPTURE_CALYRA);
  const c = createCanvas(cap.width, cap.height);
  const g = c.getContext("2d");
  g.drawImage(cap, 0, 0);
  const efface = (x: number, y: number, l: number, h: number) => {
    // La couleur du fond : la médiane des rangées juste au-dessus et juste en dessous de la zone.
    const px: number[][] = [];
    for (const yy of [y - 2, y + h + 1]) {
      const d = g.getImageData(x, yy, l, 1).data;
      for (let i = 0; i < l; i++) px.push([d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]);
    }
    const med = (k: number) => px.map((p) => p[k]).sort((a, b) => a - b)[Math.floor(px.length / 2)];
    g.fillStyle = `rgb(${med(0)},${med(1)},${med(2)})`;
    g.fillRect(x, y, l, h);
  };
  const ecrit = (s: string, x: number, base: number, taille: number, nom: string, couleur: string, centre: boolean, max: number) => {
    let tt = taille;
    police(g, nom, tt);
    while (g.measureText(s).width > max && tt > 8) police(g, nom, (tt -= 0.5));
    g.fillStyle = couleur;
    const w = g.measureText(s).width;
    g.fillText(s, centre ? x - w / 2 : x, base);
    g.letterSpacing = "0px";
  };
  efface(262, 500, 116, 24);
  ecrit(t.mois, 320, 518, 17, POLICE.gras, "#2A2A2A", true, 150);
  efface(150, 539, 340, 22);
  const xs = [172, 221, 271, 320, 370, 420, 469];
  t.jours.forEach((j, i) => ecrit(j, xs[i], 555, 16.5, POLICE.gras, "#2A2A2A", true, 46));
  efface(280, 742, 76, 20);
  ecrit(t.calories, 317, 757, 15, POLICE.appli, "#5B5B5B", true, 110);
  efface(173, 872, 72, 22);
  ecrit(t.proteines, 174, 889, 14.5, POLICE.appli, "#5B5B5B", false, 92);
  efface(305, 872, 52, 22);
  ecrit(t.lipides, 306, 889, 14.5, POLICE.appli, "#5B5B5B", false, 80);
  efface(423, 872, 62, 22);
  ecrit(t.glucides, 424, 889, 14.5, POLICE.appli, "#5B5B5B", false, 80);
  efface(134, 1005, 160, 22);
  ecrit(t.micronutriments, 136, 1022, 17.5, POLICE.gras, "#1E1E1E", false, 250);
  efface(418, 1006, 58, 18);
  ecrit(t.voir_tout, 446, 1020, 12.5, POLICE.appli, "#6A6A6A", true, 54);
  efface(210, 1079, 68, 20);
  ecrit(t.calcium, 212, 1094, 15.5, POLICE.gras, "#1E1E1E", false, 110);
  // Les libellés de la barre du bas (illisibles sur la capture) : effacés, les icônes restent.
  efface(130, 1181, 375, 13);
  return c;
}
async function caseCalyra(ctx: Ctx, [x, y, l, h]: Zone["box"], t: TexteCalyra, rotation: number) {
  const cap = await captureCalyra(t);
  const k = Math.min(l / CAP.l, h / CAP.h);
  const w = CAP.l * k, hh = CAP.h * k;
  ctx.save();
  ctx.translate(x + l / 2, y + h / 2);
  ctx.rotate((rotation * Math.PI) / 180);
  ctx.shadowColor = "rgba(60,30,40,0.22)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 18;
  ctx.drawImage(cap, CAP.x, CAP.y, CAP.l, CAP.h, -w / 2, -hh / 2, w, hh);
  ctx.restore();
}

/** Une zone pixellisée : une marque lisible. */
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
  const t = textes(s, langue) ?? {};
  for (const z of s.zones) {
    const [x, y, l, h] = z.box;
    if (x < 0 || y < 0 || x + l > L || y + h > H) throw new Error(`${ou} : la zone ${z.id} sort de la slide`);
    if (z.type === "flou") {
      flouter(ctx, z.box);
      continue;
    }
    if (z.type === "calyra") {
      if (!carteComplete(t.carte)) throw new Error(`${ou} : la capture de Calyra sans ses libellés (carte)`);
      await caseCalyra(ctx, z.box, t.carte!, z.rotation ?? 0);
      continue;
    }
    effacer(ctx, z.box);
    if (z.type === "efface") continue;
    let texte = t[z.id];
    if (typeof texte !== "string" || !texte.trim()) throw new Error(`${ou} : texte manquant pour la zone ${z.id}`);
    const st = z.pas ? { ...STYLE[z.type], pas: z.pas } : STYLE[z.type];
    if (st.majuscules && z.casse !== "libre") texte = texte.toLocaleUpperCase(langue);
    const nomPolice = z.police === "serif" ? POLICE.serif : z.police === "etiquette" ? POLICE.etiquette : z.police === "titre" ? POLICE.titre : z.type === "texte" && z.gras ? POLICE.gras : st.police;
    if (z.type === "pastille") {
      // Sa pastille rose, redessinée à la largeur du texte, calée à gauche.
      const ph = z.hauteur ?? 54;
      const stp = z.police ? { ...st, espace: 0 } : st;
      const r = ajuste(ctx, stp, texte, z.taille ?? st.taille, l - 56, ph, `${ou} ${z.id}`, nomPolice);
      police(ctx, nomPolice, r.taille, stp.espace);
      const tw = ctx.measureText(r.lignes[0]).width - stp.espace * r.taille;
      const pw = tw + 56;
      const py = y + (h - ph) / 2;
      const px = z.align === "centre" ? x + (l - pw) / 2 : x;
      rectArrondi(ctx, px, py, pw, ph, ph / 2);
      ctx.fillStyle = C.pastille;
      ctx.fill();
      ctx.fillStyle = C.bordeaux;
      ctx.fillText(r.lignes[0], px + 28, py + ph / 2 + r.taille * 0.36);
      ctx.letterSpacing = "0px";
      continue;
    }
    const k = z.etroit ?? 1;
    const r = ajuste(ctx, st, texte, z.taille ?? st.taille, l, h, `${ou} ${z.id}`, nomPolice, k);
    police(ctx, nomPolice, r.taille, st.espace);
    const pasL = r.taille * st.pas;
    const hautLettre = z.type === "texte" ? 0.74 : 0.7;
    const bloc = (r.lignes.length - 1) * pasL + r.taille * (z.type === "texte" ? 0.95 : hautLettre);
    const vertical = z.vertical ?? (z.type === "texte" ? "haut" : "centre");
    const haut = vertical === "haut" ? y : vertical === "bas" ? y + h - bloc : y + (h - bloc) / 2;
    const base0 = haut + r.taille * hautLettre;
    const base = z.couleur === "noir" ? C.noir : z.type === "titre" ? (z.couleur === "rose" ? C.rose : C.bordeaux) : z.type === "item" ? C.bordeaux : z.couleur === "bordeaux" ? C.bordeaux : C.gris;
    for (const [i, ln] of r.lignes.entries()) {
      const largeur = ctx.measureText(nu(ln)).width * k;
      let lx = z.align === "centre" ? x + (l - largeur) / 2 : x;
      const ly = base0 + i * pasL;
      // `{…}` : l'autre couleur du titre ; `**…**` : en gras bordeaux dans un texte.
      const parts = z.type === "texte" ? morceaux(ln.replace(/[{}]/g, ""), "**", "**") : morceaux(ln.replace(/\*\*/g, ""), "{", "}");
      for (const p of parts) {
        if (z.type === "texte") police(ctx, p.marque ? POLICE.gras : nomPolice, r.taille, st.espace);
        else police(ctx, nomPolice, r.taille, st.espace);
        ctx.fillStyle = p.marque ? (z.type === "texte" ? C.bordeaux : base === C.rose ? C.bordeaux : C.rose) : base;
        if (k !== 1) {
          ctx.save();
          ctx.translate(lx, ly);
          ctx.scale(k, 1);
          ctx.fillText(p.t, 0, 0);
          ctx.restore();
        } else ctx.fillText(p.t, lx, ly);
        lx += ctx.measureText(p.t).width * k;
      }
    }
    ctx.letterSpacing = "0px";
  }
  return retirerMetadonnees(c.toBuffer("image/jpeg", 88));
}
