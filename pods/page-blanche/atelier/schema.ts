// Slides « schéma » : cases, flèches et tableaux dessinés par code sur fond
// blanc (formats @wellnessquitters : échelle inversée, tableaux de
// fear-setting…). La détection ne voit pas le texte dans les cases : ces slides
// ne se réécrivent pas sur leur source, elles se redessinent entièrement depuis
// la description `schema` de leur transcription, dans chaque langue.
//
// Coordonnées en pixels de la slide (1080 × 1350 en général). Texte en Inter,
// soulignés entre [[ ]] comme partout dans l'atelier ; une couleur par élément.

import { createCanvas, loadImage, type SKRSContext2D } from "@napi-rs/canvas";
import { dirname, isAbsolute, join } from "node:path";
import { fileURLToPath } from "node:url";

const ICI = dirname(fileURLToPath(import.meta.url));

type Align = "gauche" | "centre" | "droite";

export type CelluleSchema = string | { texte: string; couleur?: string; align?: Align; taille?: number };

export type ElementSchema =
  /** Texte libre : coupé à la largeur `l`, haut de la 1re ligne en `y`. */
  | { t: "texte"; x: number; y: number; l: number; taille: number; texte: string; couleur?: string; align?: Align; police?: string; interligne?: number }
  /** Case : cadre et texte centré dedans (réduit jusqu'à tenir). */
  | { t: "boite"; x: number; y: number; l: number; h: number; epaisseur?: number; texte?: string; taille?: number; couleur?: string; fond?: string }
  /** Flèche de (x1, y1) vers (x2, y2), pointe au bout ; `pointille` pour les traits tirés. */
  | { t: "fleche"; x1: number; y1: number; x2: number; y2: number; epaisseur?: number; pointille?: boolean; pointe?: number }
  /** Tableau : largeurs de colonnes, hauteurs de lignes, une cellule par case (ligne par ligne). */
  | { t: "tableau"; x: number; y: number; colonnes: number[]; lignes: number[]; cellules: CelluleSchema[][]; taille: number; epaisseur?: number; cadre?: number; marge?: number }
  /** Photo : `boite` [x, y, l, h] découpée dans `source`, recadrée pour couvrir la zone. */
  | { t: "image"; x: number; y: number; l: number; h: number; source: string; boite?: [number, number, number, number] }
  /** Cercle (entourer une case) : centre, rayon, couleur du trait. */
  | { t: "cercle"; x: number; y: number; r: number; epaisseur?: number; couleur?: string };

export type Schema = { fond?: string; elements: ElementSchema[] };

const POLICE = "Inter";
const INTERLIGNE = 1.25;

type Mot = { mot: string; souligne: boolean };

function decouper(texte: string): Mot[] {
  const mots: Mot[] = [];
  for (const m of texte.matchAll(/\[\[([\s\S]*?)\]\]|([^[]+|\[)/g)) {
    const souligne = m[1] !== undefined;
    for (const mot of (souligne ? m[1] : m[2]).split(/([ \t]+)/)) if (mot) mots.push({ mot, souligne });
  }
  return mots;
}

/** Coupe en lignes de largeur ≤ l ; les espaces restent pour mesurer. */
function lignes(ctx: SKRSContext2D, texte: string, l: number): Mot[][] {
  const res: Mot[][] = [];
  for (const para of texte.split("\n")) {
    let ligne: Mot[] = [];
    let largeur = 0;
    for (const m of decouper(para)) {
      const w = ctx.measureText(m.mot).width;
      if (/^[ \t]+$/.test(m.mot)) {
        if (ligne.length) { ligne.push(m); largeur += w; }
        continue;
      }
      if (ligne.length && largeur + w > l) {
        while (ligne.length && /^[ \t]+$/.test(ligne[ligne.length - 1].mot)) ligne.pop();
        res.push(ligne);
        ligne = [];
        largeur = 0;
      }
      ligne.push(m);
      largeur += w;
    }
    while (ligne.length && /^[ \t]+$/.test(ligne[ligne.length - 1].mot)) ligne.pop();
    res.push(ligne);
  }
  return res;
}

function largeurLigne(ctx: SKRSContext2D, l: Mot[]) {
  return l.reduce((a, m) => a + ctx.measureText(m.mot).width, 0);
}

/** Écrit un texte dans [x, x+l], haut de la 1re ligne en y ; rend la hauteur occupée. */
function ecrire(
  ctx: SKRSContext2D,
  texte: string,
  x: number,
  y: number,
  l: number,
  taille: number,
  o: { couleur?: string; align?: Align; police?: string; interligne?: number } = {},
): number {
  ctx.font = `${taille}px "${o.police ?? POLICE}"`;
  ctx.textBaseline = "alphabetic";
  const pas = taille * (o.interligne ?? INTERLIGNE);
  const ls = lignes(ctx, texte, l);
  ls.forEach((ligne, i) => {
    const w = largeurLigne(ctx, ligne);
    let cx = o.align === "centre" ? x + (l - w) / 2 : o.align === "droite" ? x + l - w : x;
    const base = y + taille * 0.93 + i * pas;
    for (let j = 0; j < ligne.length; j++) {
      const m = ligne[j];
      const wm = ctx.measureText(m.mot).width;
      ctx.fillStyle = o.couleur ?? "#000000";
      ctx.fillText(m.mot, cx, base);
      // Souligné continu, espaces compris, entre deux mots soulignés.
      const suivant = ligne[j + 1];
      const espaceSouligne = /^[ \t]+$/.test(m.mot) && m.souligne && suivant?.souligne;
      if (m.souligne && (!/^[ \t]+$/.test(m.mot) || espaceSouligne)) {
        ctx.fillRect(cx, base + taille * 0.12, wm, Math.max(1.5, taille * 0.06));
      }
      cx += wm;
    }
  });
  return ls.length * pas;
}

/** Plus grande taille ≤ `taille` (et ≥ 60 %) pour que le texte tienne dans l × h. */
function tailleQuiTient(ctx: SKRSContext2D, texte: string, l: number, h: number, taille: number, police = POLICE) {
  for (let t = taille; t >= taille * 0.6; t -= 0.5) {
    ctx.font = `${t}px "${police}"`;
    const ls = lignes(ctx, texte, l);
    const trop = ls.some((li) => largeurLigne(ctx, li) > l + 0.5);
    if (!trop && ls.length * t * INTERLIGNE <= h) return { taille: t, n: ls.length };
  }
  ctx.font = `${taille * 0.6}px "${police}"`;
  return { taille: taille * 0.6, n: lignes(ctx, texte, l).length };
}

function texteCentre(ctx: SKRSContext2D, texte: string, x: number, y: number, l: number, h: number, taille: number, couleur?: string, align: Align = "centre", marge = 12) {
  const li = l - 2 * marge;
  const hi = h - 2 * marge;
  const { taille: t, n } = tailleQuiTient(ctx, texte, li, hi, taille);
  const haut = n * t * INTERLIGNE - t * (INTERLIGNE - 1);
  ecrire(ctx, texte, x + marge, y + (h - haut) / 2 - t * 0.04, li, t, { couleur, align });
}

function fleche(ctx: SKRSContext2D, e: Extract<ElementSchema, { t: "fleche" }>) {
  const ep = e.epaisseur ?? 2;
  const p = e.pointe ?? 14;
  const ang = Math.atan2(e.y2 - e.y1, e.x2 - e.x1);
  ctx.strokeStyle = "#000000";
  ctx.lineWidth = ep;
  ctx.setLineDash(e.pointille ? [4, 6] : []);
  ctx.beginPath();
  ctx.moveTo(e.x1, e.y1);
  ctx.lineTo(e.x2, e.y2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(e.x2 - p * Math.cos(ang - Math.PI / 4.5), e.y2 - p * Math.sin(ang - Math.PI / 4.5));
  ctx.lineTo(e.x2, e.y2);
  ctx.lineTo(e.x2 - p * Math.cos(ang + Math.PI / 4.5), e.y2 - p * Math.sin(ang + Math.PI / 4.5));
  ctx.stroke();
}

export async function rendreSchema(s: Schema, largeur: number, hauteur: number): Promise<{ jpeg: Buffer; avertissements: string[] }> {
  const canvas = createCanvas(largeur, hauteur);
  const ctx = canvas.getContext("2d");
  const avertissements: string[] = [];
  ctx.fillStyle = s.fond ?? "#fafafa";
  ctx.fillRect(0, 0, largeur, hauteur);

  for (const e of s.elements) {
    if (e.t === "image") {
      const img = await loadImage(isAbsolute(e.source) ? e.source : join(ICI, "..", e.source));
      const [sx, sy, sl, sh] = e.boite ?? [0, 0, img.width, img.height];
      const r = Math.max(e.l / sl, e.h / sh);
      const cl = e.l / r, ch = e.h / r;
      ctx.drawImage(img, sx + (sl - cl) / 2, sy + (sh - ch) / 2, cl, ch, e.x, e.y, e.l, e.h);
    } else if (e.t === "cercle") {
      ctx.strokeStyle = e.couleur ?? "#e03a3a";
      ctx.lineWidth = e.epaisseur ?? 5;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
      ctx.stroke();
    } else if (e.t === "texte") {
      ctx.font = `${e.taille}px "${e.police ?? POLICE}"`;
      if (lignes(ctx, e.texte, e.l).some((li) => largeurLigne(ctx, li) > e.l + 0.5)) avertissements.push(`texte trop long pour sa largeur : « ${e.texte.slice(0, 30)}… »`);
      ecrire(ctx, e.texte, e.x, e.y, e.l, e.taille, e);
    } else if (e.t === "boite") {
      if (e.fond) { ctx.fillStyle = e.fond; ctx.fillRect(e.x, e.y, e.l, e.h); }
      if ((e.epaisseur ?? 2) > 0) {
        ctx.strokeStyle = "#000000";
        ctx.lineWidth = e.epaisseur ?? 2;
        ctx.strokeRect(e.x, e.y, e.l, e.h);
      }
      if (e.texte) texteCentre(ctx, e.texte, e.x, e.y, e.l, e.h, e.taille ?? 22, e.couleur);
    } else if (e.t === "fleche") {
      fleche(ctx, e);
    } else if (e.t === "tableau") {
      const ep = e.epaisseur ?? 1.5;
      const L = e.colonnes.reduce((a, b) => a + b, 0);
      const H = e.lignes.reduce((a, b) => a + b, 0);
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = ep;
      let yy = e.y;
      e.lignes.forEach((h, i) => {
        let xx = e.x;
        const rang = e.cellules[i] ?? [];
        // Une seule cellule sur une ligne de plusieurs colonnes : elle les couvre toutes.
        const fusion = rang.length === 1 && e.colonnes.length > 1;
        e.colonnes.forEach((w, j) => {
          if (fusion && j > 0) return;
          const lw = fusion ? L : w;
          ctx.strokeRect(xx, yy, lw, h);
          const c = rang[j];
          if (c !== undefined && c !== "") {
            const cc = typeof c === "string" ? { texte: c } : c;
            if (cc.texte) texteCentre(ctx, cc.texte, xx, yy, lw, h, cc.taille ?? e.taille, cc.couleur, cc.align ?? "gauche", e.marge ?? 12);
          }
          xx += w;
        });
        yy += h;
      });
      if (e.cadre) { ctx.lineWidth = e.cadre; ctx.strokeRect(e.x, e.y, L, H); }
    }
  }
  return { jpeg: await canvas.encode("jpeg", 95), avertissements };
}

/** Le texte d'une slide schéma, pour l'OS (accroche, recherche). */
export function texteSchema(s: Schema): string {
  const t: string[] = [];
  for (const e of s.elements) {
    if (e.t === "texte" || (e.t === "boite" && e.texte)) t.push(e.texte!);
    if (e.t === "tableau") for (const r of e.cellules) for (const c of r) t.push(typeof c === "string" ? c : c.texte);
  }
  return t.map((x) => x.replace(/\[\[|\]\]/g, "").trim()).filter(Boolean).join(" ");
}
