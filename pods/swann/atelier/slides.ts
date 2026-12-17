// Le rendu des remakes de @swannapp (Bovary).
//
// Sans IA (podz 100 % podz). Ses slides (en 4:5, 1080 × 1350) sont des
// gravures et des tableaux du DOMAINE PUBLIC (Boilly, Daumier, Hogarth,
// Rowlandson… ; elle cite le musée en légende), assombris en sépia, avec ses
// textes posés dessus. On ne peut pas effacer un texte posé sur une gravure
// sans rien inventer : le rendu RECOMPOSE donc ses slides à partir de la même
// sorte d'œuvre, prise au Metropolitan Museum of Art (Open Access, CC0 :
// `npm run fond`, images/fonds/), avec SON traitement (sépia assombri, mesuré
// sur ses slides) et SA mise en page, mesurée au pixel (17/12) :
//
// - `couverture` : son titre en Montserrat ExtraBold blanc, centré, aligné en
//   bas (« Seuls / les gens / [cultivés] / connaissent / ces 5 mots »), le mot
//   entre crochets sur SON bandeau bleu (#002B6B) ;
// - `mot` : le mot sur son bandeau bleu, sa nature espacée (« NOM FÉMININ »),
//   la définition en Montserrat Bold blanc avec ses passages entre crochets
//   surlignés en bleu, et sa citation d'exemple entre guillemets, le tout
//   centré en hauteur comme chez elle ;
// - `app` : SA slide de pub (Swann), devenue LA slide Bovary (une seule, sa
//   DERNIÈRE) : son dégradé bleu, son logo (celui de Bovary), son titre en
//   Cormorant Garamond, son bouton crème (« Télécharge Swann » devenu
//   « Télécharge Bovary »), son texte en Nunito, son badge App Store (Bovary
//   n'est que sur l'App Store : son badge Google Play n'est pas repris).
//
// Sur chaque slide sauf la pub, en haut à droite, SA marque (son cygne et
// « Swann ») devient celle de Bovary : son icône et « Bovary ».
//
// Dans un texte : `\n` force un retour à la ligne, `[mots]` passe les mots
// sur le bandeau bleu. Un texte qui sort de ses bornes est réduit, jusqu'à
// 80 % ; au-delà, le rendu s'arrête : raccourcis-le.

import { createCanvas, loadImage, Path2D, type SKRSContext2D } from "@napi-rs/canvas";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { METRIQUES, POLICE, type Police } from "./polices.ts";

export const RACINE = join(import.meta.dirname, "..");
export const L = 1080;
/** Ses slides en 4:5 (1080 × 1350). */
export const H = 1350;
/** Son bleu (bandeaux, texte du bouton). */
export const BLEU = "#002B6B";
const BLANC = "#FCFCFA";
const LOGO_BOVARY = "assets/bovary/logo.png";
const POMME = "assets/icones/apple.svg";

export type TexteCouverture = { titre: string };
export type TexteMot = { mot: string; nature: string; def: string; cit: string };
export type TexteApp = { titre: string; bouton: string; corps: string };
export type Slide = {
  type: "couverture" | "mot" | "app";
  /** Le fond (images/fonds/met-<objet>.jpg, `npm run fond`) ; pas pour `app`. */
  fond?: string;
  /** Les textes, par langue. */
  [langue: string]: unknown;
};
/** D'où vient chaque fond : l'œuvre du Met (domaine public, CC0). */
export type Provenance = { source: "met"; objet: number; titre: string; artiste: string; date: string; url: string };
export type Post = {
  id: string;
  format: "remake";
  source: { url: string; vues: number; publie_le?: string; accroche: string };
  titre: Record<string, string>;
  legendes: Record<string, string>;
  musique: { titre: string; url: string };
  notes?: string;
  /** D'où vient chaque fond. */
  images: Record<string, Provenance>;
  slides: Slide[];
  type_bleo?: "full_test" | "declinaison";
  parent_contenu_id?: string;
  /** Un remake d'un post prouvé (pods/ROUTINE.md §4.4) : son lien. */
  remake_de?: string;
};

/** Son badge App Store, dans la langue (les deux lignes du badge officiel d'Apple). */
export const BADGE: Record<string, { haut: string; bas: string }> = {
  en: { haut: "Download on the", bas: "App Store" },
  tr: { haut: "App Store'dan", bas: "İndirin" },
  hu: { haut: "Letöltés az", bas: "App Store-ból" },
  "pt-BR": { haut: "Baixar na", bas: "App Store" },
  sr: { haut: "Preuzmite sa", bas: "App Store-a" },
  it: { haut: "Scarica su", bas: "App Store" },
  pl: { haut: "Pobierz z", bas: "App Store" },
};

const CHAMPS = { couverture: ["titre"], mot: ["mot", "nature", "def", "cit"], app: ["titre", "bouton", "corps"] } as const;

export function lirePost(id: string): Post {
  return JSON.parse(readFileSync(join(RACINE, "posts", `${id}.json`), "utf8")) as Post;
}
export const estSlideApp = (s: Slide) => s.type === "app";
const textes = (s: Slide, langue: string) => (s[langue] ?? {}) as Record<string, string>;
/** Les textes d'une slide dans une langue, sans les crochets. */
export function textesSlide(s: Slide, langue: string): string {
  const t = textes(s, langue);
  return CHAMPS[s.type]
    .map((c) => (t[c] ?? "").replace(/[[\]]/g, ""))
    .join("\n");
}
/** Une langue est complète quand le titre, la légende, chaque texte de chaque slide (et le badge de la pub) sont écrits. */
export function languesCompletes(post: Post): string[] {
  return Object.keys(post.titre).filter(
    (l) =>
      (post.titre[l] ?? "").trim() !== "" &&
      (post.legendes[l] ?? "").trim() !== "" &&
      post.slides.every((s) => s.type !== "app" || !!BADGE[l]) &&
      post.slides.every((s) => CHAMPS[s.type].every((c) => typeof textes(s, l)[c] === "string" && textes(s, l)[c].trim() !== "")),
  );
}

// ——— Le texte : lignes, coupures, bandeaux ———

type Car = { c: string; b: boolean };
type Ligne = Car[];
type Style = { police: Police; taille: number; espacement?: number };

function lireMarques(t: string): Car[] {
  const out: Car[] = [];
  let b = false;
  for (const c of t) {
    if (c === "[") {
      if (b) throw new Error(`crochet ouvert deux fois : « ${t} »`);
      b = true;
    } else if (c === "]") {
      if (!b) throw new Error(`crochet fermé sans être ouvert : « ${t} »`);
      b = false;
    } else out.push({ c, b });
  }
  if (b) throw new Error(`crochet non fermé : « ${t} »`);
  return out;
}
function regler(ctx: SKRSContext2D, s: Style) {
  ctx.font = `${s.taille}px "${POLICE[s.police]}"`;
  ctx.letterSpacing = `${(s.espacement ?? 0) * s.taille}px`;
}
const chaine = (l: Ligne) => l.map((k) => k.c).join("");
const sansFin = (l: Ligne) => {
  const r = [...l];
  while (r.length && r[r.length - 1].c === " ") r.pop();
  return r;
};
/** La largeur d'une ligne, sans l'espacement après la dernière lettre. */
function mesure(ctx: SKRSContext2D, t: string, s: Style): number {
  regler(ctx, s);
  return ctx.measureText(t).width - (t ? (s.espacement ?? 0) * s.taille : 0);
}
/** Coupe le texte en lignes de `largeur` px au plus, mot à mot. */
function couper(ctx: SKRSContext2D, texte: string, s: Style, largeur: number): Ligne[] {
  const lignes: Ligne[] = [];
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
    for (const m of mots) {
      const essai = [...ligne, ...m];
      if (ligne.length && mesure(ctx, chaine(sansFin(essai)), s) > largeur) {
        lignes.push(sansFin(ligne));
        ligne = [...m];
      } else ligne = essai;
      if (mesure(ctx, chaine(sansFin(ligne)), s) > largeur) throw new Error(`« ${chaine(m).trim()} » ne tient pas en ${largeur} px`);
    }
    lignes.push(sansFin(ligne));
  }
  return lignes;
}
/** Les morceaux d'une ligne, sur bandeau ou non. */
function morceaux(l: Ligne): { t: string; b: boolean }[] {
  const out: { t: string; b: boolean }[] = [];
  for (const k of l) {
    const d = out[out.length - 1];
    if (d && d.b === k.b) d.t += k.c;
    else out.push({ t: k.c, b: k.b });
  }
  return out;
}
/** Le bandeau bleu : au-dessus et au-dessous de la ligne de base, et de chaque côté, en em (mesuré sur ses slides). */
type Bandeau = { haut: number; bas: number; cote: number };
/** Écrit une ligne centrée sur `cx`, ses bandeaux d'abord. */
function ecrireLigne(ctx: SKRSContext2D, l: Ligne, s: Style, cx: number, base: number, couleur: string, bandeau?: Bandeau) {
  if (!l.length) return;
  const total = mesure(ctx, chaine(l), s);
  const x0 = cx - total / 2;
  regler(ctx, s);
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  if (bandeau) {
    let x = x0;
    for (const m of morceaux(l)) {
      const w = ctx.measureText(m.t).width;
      if (m.b) {
        // Le bandeau couvre les lettres, pas les espaces autour.
        const debut = m.t.length - m.t.trimStart().length;
        const avant = ctx.measureText(m.t.slice(0, debut)).width;
        const plein = mesure(ctx, m.t.trim(), s);
        ctx.fillStyle = BLEU;
        ctx.fillRect(Math.round(x + avant - bandeau.cote * s.taille), Math.round(base - bandeau.haut * s.taille), Math.round(plein + 2 * bandeau.cote * s.taille), Math.round((bandeau.haut + bandeau.bas) * s.taille));
      }
      x += w;
    }
  }
  ctx.fillStyle = couleur;
  ctx.fillText(chaine(l), x0, base);
  ctx.letterSpacing = "0px";
}
/** Le plus grand style (100 % à 80 %) dont toutes les lignes tiennent en `largeur`. */
function ajuster(ctx: SKRSContext2D, texte: string, s: Style, largeur: number, maxLignes: number, quoi: string): { lignes: Ligne[]; k: number } {
  for (let k = 1; k >= 0.795; k -= 0.025) {
    try {
      const st = { ...s, taille: s.taille * k };
      const lignes = couper(ctx, texte, st, largeur);
      if (lignes.length > maxLignes) continue;
      // Ses lignes sont équilibrées : la plus petite largeur qui garde le même nombre de lignes (pas de mot seul en dernière ligne).
      let bas = largeur * 0.55, haut = largeur;
      for (let i = 0; i < 14; i++) {
        const m = (bas + haut) / 2;
        let n = Infinity;
        try { n = couper(ctx, texte, st, m).length; } catch { /* trop étroit */ }
        if (n <= lignes.length) haut = m;
        else bas = m;
      }
      return { lignes: couper(ctx, texte, st, haut), k };
    } catch {
      /* un mot trop large : plus petit */
    }
  }
  throw new Error(`${quoi} : « ${texte.replace(/\n/g, " / ")} » ne tient pas en ${maxLignes} lignes de ${largeur} px, même réduit à 80 % : raccourcis-le`);
}

// ——— Le fond, la marque ———

/** Son traitement : l'œuvre en sépia, assombrie (papier ≈ #7E7567, noirs ≈ #201E1A, mesurés sur ses slides). */
function sepia(ctx: SKRSContext2D) {
  const d = ctx.getImageData(0, 0, L, H);
  const p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    const g = 18 + 0.46 * (0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2]);
    p[i] = g;
    p[i + 1] = g * 0.93;
    p[i + 2] = g * 0.82;
  }
  ctx.putImageData(d, 0, 0);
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
async function icone(ctx: SKRSContext2D, x: number, y: number, c: number) {
  ctx.save();
  rectArrondi(ctx, x, y, c, c, c * 0.225);
  ctx.clip();
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(await loadImage(readFileSync(join(RACINE, LOGO_BOVARY))), x, y, c, c);
  ctx.restore();
}
/** Sa marque en haut à droite (son cygne, « Swann » : x 919 à 1032, nom sur la ligne 150), devenue celle de Bovary. */
async function marque(ctx: SKRSContext2D) {
  await icone(ctx, 941, 40, 68);
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.35)";
  ctx.shadowBlur = 6;
  regler(ctx, { police: "marque", taille: 36 });
  ctx.fillStyle = "#F3EDE2";
  ctx.textAlign = "center";
  ctx.fillText("Bovary", 975, 150);
  ctx.restore();
}

// ——— Les slides ———

const BANDEAU_TITRE: Bandeau = { haut: 0.95, bas: 0.29, cote: 0.33 };
const BANDEAU_MOT: Bandeau = { haut: 0.99, bas: 0.35, cote: 0.34 };
const BANDEAU_DEF: Bandeau = { haut: 0.94, bas: 0.27, cote: 0.19 };

/** Sa couverture : 101 px, pas de 106 ; la ligne sur bandeau prend 14 px de plus au-dessus et 20 au-dessous ; la dernière ligne de base sur 1188. */
function couverture(ctx: SKRSContext2D, t: TexteCouverture, quoi: string) {
  const s: Style = { police: "extra", taille: 101 };
  const { lignes, k } = ajuster(ctx, t.titre, s, 900, 6, quoi);
  const st = { ...s, taille: s.taille * k };
  const bandeau = (l: Ligne) => l.some((c) => c.b);
  const bases: number[] = [];
  let y = 1188;
  for (let i = lignes.length - 1; i >= 0; i--) {
    bases[i] = y;
    const pas = 106 * k + (bandeau(lignes[i]) ? 14 * k : 0) + (i > 0 && bandeau(lignes[i - 1]) ? 20 * k : 0);
    y -= pas;
  }
  if (bases[0] - METRIQUES.extra.asc * st.taille < 200) throw new Error(`${quoi} : le titre monte trop haut : raccourcis-le`);
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.25)";
  ctx.shadowBlur = 10;
  lignes.forEach((l, i) => ecrireLigne(ctx, l, st, 540, bases[i], BLANC, BANDEAU_TITRE));
  ctx.restore();
}

/**
 * Ses slides de mot : le mot (83 px), sa nature 78 px plus bas (35 px,
 * espacée de 0,15 em), la définition 87 px plus bas (58,7 px, pas de 65,
 * coupée à 840 px), la citation 74 px sous sa dernière ligne (38,7 px, pas de
 * 46,5, coupée à 760 px) ; le groupe (du haut du bandeau du mot à la dernière
 * ligne de base de la citation) centré sur 670.
 */
function mot(ctx: SKRSContext2D, t: TexteMot, langue: string, quoi: string) {
  const sMot: Style = { police: "extra", taille: 83 };
  const sNat: Style = { police: "gras", taille: 35, espacement: 0.15 };
  const sDef: Style = { police: "gras", taille: 58.7 };
  const sCit: Style = { police: "gras", taille: 38.7 };
  const m = ajuster(ctx, `[${t.mot}]`, sMot, 880, 1, `${quoi} (mot)`);
  const n = ajuster(ctx, t.nature.toLocaleUpperCase(langue), sNat, 900, 1, `${quoi} (nature)`);
  const d = ajuster(ctx, t.def, sDef, 840, 5, `${quoi} (définition)`);
  const c = ajuster(ctx, t.cit, sCit, 760, 3, `${quoi} (citation)`);
  const kd = d.k, kc = c.k;
  // Les lignes de base, depuis celle du mot (0).
  const bNat = 78;
  const bDef = bNat + 87;
  const bCit = bDef + (d.lignes.length - 1) * 65 * kd + 74;
  const fin = bCit + (c.lignes.length - 1) * 46.5 * kc;
  const haut = -BANDEAU_MOT.haut * sMot.taille * m.k;
  const base = Math.round(670 - (haut + fin) / 2);
  if (base + haut < 190 || base + fin > H - 80) throw new Error(`${quoi} : trop de texte pour sa slide : raccourcis la définition ou la citation`);
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.3)";
  ctx.shadowBlur = 8;
  ecrireLigne(ctx, m.lignes[0], { ...sMot, taille: sMot.taille * m.k }, 540, base, BLANC, BANDEAU_MOT);
  ecrireLigne(ctx, n.lignes[0], { ...sNat, taille: sNat.taille * n.k }, 540, base + bNat, "#F2EFEA");
  d.lignes.forEach((l, i) => ecrireLigne(ctx, l, { ...sDef, taille: sDef.taille * kd }, 540, base + bDef + i * 65 * kd, BLANC, BANDEAU_DEF));
  c.lignes.forEach((l, i) => ecrireLigne(ctx, l, { ...sCit, taille: sCit.taille * kc }, 540, base + bCit + i * 46.5 * kc, "#F4F2EE"));
  ctx.restore();
}

/** Son dégradé bleu : clair vers (330, 280), sombre aux bords (mesuré en 6 points de sa slide). */
function degrade(ctx: SKRSContext2D) {
  const g = ctx.createRadialGradient(330, 280, 0, 330, 280, 1100);
  g.addColorStop(0, "#2A5AB2");
  g.addColorStop(0.45, "#103478");
  g.addColorStop(1, "#061D46");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, L, H);
}
/** Le badge App Store : 519 × 143, coins de 22, liseré gris ; la pomme (Simple Icons, CC0) et ses deux lignes. */
async function badge(ctx: SKRSContext2D, y: number, langue: string) {
  const b = BADGE[langue];
  if (!b) throw new Error(`${langue} : pas de badge App Store (BADGE de slides.ts)`);
  const x = 280, l = 519, h = 143;
  ctx.save();
  rectArrondi(ctx, x + 1.25, y + 1.25, l - 2.5, h - 2.5, 21);
  ctx.fillStyle = "#000000";
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = "#A6A6AB";
  ctx.stroke();
  // La pomme : 46 px de large, en haut à 44 px du badge.
  const svg = readFileSync(join(RACINE, POMME), "utf8");
  const d = svg.match(/ d="([^"]+)"/)?.[1];
  if (!d) throw new Error("pomme : tracé introuvable");
  ctx.translate(x + 56, y + 44);
  ctx.scale(46 / 20.2, 46 / 20.2);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill(new Path2D(d));
  ctx.restore();
  ctx.save();
  ctx.fillStyle = "#FFFFFF";
  ctx.textAlign = "left";
  const placeTexte = 519 - 135 - 24;
  for (const [t, s, dy] of [[b.haut, { police: "nunitoFin", taille: 27.5 }, 50], [b.bas, { police: "nunito", taille: 49.3 }, 104]] as const) {
    let k = 1;
    while (mesure(ctx, t, { ...s, taille: s.taille * k }) > placeTexte && k > 0.6) k -= 0.025;
    regler(ctx, { ...s, taille: s.taille * k });
    ctx.fillText(t, x + 135, y + dy);
  }
  ctx.restore();
}
/**
 * Sa slide de pub devenue la slide Bovary : l'icône (128 px, centrée, en haut
 * à 113) ; son titre en Cormorant Garamond 500 (100,5 px, pas de 104, centré
 * sur la ligne 477) ; son bouton crème (97 px de haut en 642, 31 px de part et
 * d'autre du texte, Montserrat ExtraBold 60,2 px bleu, ligne 708) ; son texte
 * en Nunito 800 (40,2 px, pas de 52, première ligne 811, coupé à 620 px) ; un
 * badge App Store au milieu de la place de ses deux badges.
 */
async function app(ctx: SKRSContext2D, t: TexteApp, langue: string, quoi: string) {
  degrade(ctx);
  await icone(ctx, 476, 113, 128);
  ctx.save();
  const sT: Style = { police: "titre", taille: 100.5 };
  const ti = ajuster(ctx, t.titre, sT, 860, 3, `${quoi} (titre)`);
  const pas = 104 * ti.k;
  const b0 = 477 - ((ti.lignes.length - 1) * pas) / 2;
  ti.lignes.forEach((l, i) => ecrireLigne(ctx, l, { ...sT, taille: sT.taille * ti.k }, 540, b0 + i * pas, "#F8F6F2"));
  // Le bouton.
  const sB: Style = { police: "extra", taille: 60.2 };
  const bo = ajuster(ctx, t.bouton, sB, 900, 1, `${quoi} (bouton)`);
  const tb = { ...sB, taille: sB.taille * bo.k };
  const wb = mesure(ctx, chaine(bo.lignes[0]), tb) + 64;
  rectArrondi(ctx, 540 - wb / 2, 642, wb, 97, 6);
  ctx.fillStyle = "#FCF6F1";
  ctx.fill();
  ecrireLigne(ctx, bo.lignes[0], tb, 540, 708, BLEU);
  const sC: Style = { police: "nunito", taille: 40.2 };
  const co = ajuster(ctx, t.corps, sC, 620, 4, `${quoi} (texte)`);
  co.lignes.forEach((l, i) => ecrireLigne(ctx, l, { ...sC, taille: sC.taille * co.k }, 540, 811 + i * 52 * co.k, "#F5F6F4"));
  const finCorps = 811 + (co.lignes.length - 1) * 52 * co.k;
  ctx.restore();
  const yBadge = Math.max(1070, Math.round(finCorps + 75));
  if (yBadge + 143 > H - 20) throw new Error(`${quoi} : le texte pousse le badge hors de la slide : raccourcis-le`);
  await badge(ctx, yBadge, langue);
}

/** Rend une slide dans une langue : JPEG 1080 × 1350, sans métadonnées. */
export async function rendreSlide(post: Post, s: Slide, langue: string, qualite = 92): Promise<Buffer> {
  const c = createCanvas(L, H);
  const ctx = c.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  const quoi = `${post.id} ${langue} slide ${post.slides.indexOf(s) + 1}`;
  const t = textes(s, langue);
  if (s.type === "app") {
    await app(ctx, t as TexteApp, langue, quoi);
  } else {
    if (!s.fond) throw new Error(`${quoi} : pas de fond`);
    const f = join(RACINE, s.fond);
    if (!existsSync(f)) throw new Error(`${quoi} : fond ${s.fond} manquant (npm run fond)`);
    const img = await loadImage(readFileSync(f));
    if (img.width !== L || img.height !== H) throw new Error(`${s.fond} : ${img.width} × ${img.height}, pas ${L} × ${H} (npm run fond)`);
    ctx.drawImage(img, 0, 0);
    sepia(ctx);
    await marque(ctx);
    if (s.type === "couverture") couverture(ctx, t as TexteCouverture, quoi);
    else mot(ctx, t as TexteMot, langue, quoi);
  }
  return retirerMetadonnees(c.toBuffer("image/jpeg", qualite));
}
