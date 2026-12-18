// Le rendu des remakes de @biendicho.app (Bovary).
//
// Sans IA (podz 100 % podz). Ses slides sont en 9:16 (1080 × 1920) et suivent
// deux formats, mesurés au pixel sur les siens (17/12) :
//
// LE « CABALLERO » (son meilleur, 458 k) : un portrait peint de gentilhomme à
// perruque, LE MÊME sur chaque slide, et dessus son texte en TikTok Sans 600
// blanc, liseré de noir (le texte « classique » de TikTok), centré :
// - `retrato` : en haut « en vez de «aguas» » (première ligne de base en 423),
//   en bas « di » puis la phrase pompeuse entre guillemets (dernière ligne de
//   base en 1446, « di » 100 px au-dessus de la première ligne de la phrase) ;
//   l'argot du quotidien, puis sa version la plus solennelle ;
// - `retrato_app` : LA slide Bovary, AJOUTÉE à la fin (ses posts de ce format
//   n'ont pas de slide de marque) : le même gabarit, la phrase qui nomme
//   Bovary, et le badge App Store sous le texte.
// Ses portraits ont l'air peints par une IA : on les refait avec de vrais
// portraits du domaine public du Met (Open Access, CC0 : `npm run fond`,
// images/fonds/), légèrement assombris. Son filigrane « @biendicho.app » n'est
// pas repris.
//
// LA « CARTE » (208 k, 120 k, 63 k…) : un aplat vert sapin (#103A2E), DM Serif
// Display et Inter, crème (#F7EFE2) et saumon (#E08F6A), aligné à gauche à
// 97 px, sa marque « bien dicho » en haut à gauche devenue « Bovary » :
// - `portada` : la ligne saumon en italique (« Habla más elegante: »), le
//   titre (« deja de decir\n«muy» »), un trait saumon, le sous-titre, et
//   « Desliza → » en bas ;
// - `palabra` : le numéro saumon, la pastille « EN VEZ DE », l'expression
//   barrée en italique, la pastille « DI », LE mot, ses syllabes et sa nature,
//   la définition, l'exemple en italique (ses `[mots]` en saumon) et la
//   source, le tout centré en hauteur sur 950 comme chez elle ;
// - `app` : SA slide de marque (son logo « b », « Envíaselo a… », son bouton,
//   « Sígueme para hablar cada día mejor · @biendicho.app ») devenue LA slide
//   Bovary : le logo de Bovary, son titre, sa ligne saumon, son bouton, son
//   « Sígueme… » devenu « Descarga Bovary para hablar cada día mejor », et le
//   badge App Store dans la langue.
//
// Dans un texte : `\n` force un retour à la ligne ; `[mots]` passe les mots en
// saumon (exemples des cartes). Un texte qui sort de ses bornes est réduit,
// jusqu'à 80 % ; au-delà, le rendu s'arrête : raccourcis-le.

import { createCanvas, loadImage, Path2D, type SKRSContext2D } from "@napi-rs/canvas";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { POLICE, type Police } from "./polices.ts";

export const RACINE = join(import.meta.dirname, "..");
export const L = 1080;
/** Ses slides en 9:16 (1080 × 1920), les deux formats. */
export const H = 1920;
/** Ses couleurs (mesurées sur ses cartes). */
export const VERT = "#103A2E";
const CREME = "#F7EFE2";
const SAUMON = "#E08F6A";
/** Le mot barré et l'exemple : sa crème à 70 % sur le vert. */
const GRIS = "#B3BDB1";
/** Les syllabes et la source : vert grisé. */
const SOURDINE = "#A6C1B7";
const LOGO_BOVARY = "assets/bovary/logo.png";
const POMME = "assets/icones/apple.svg";

export type TexteRetrato = { haut: string; di?: string; frase: string };
export type TextePortada = { ante: string; titulo: string; sub: string };
export type TextePalabra = { num: string; envez: string; palabra: string; silabas: string; def: string; ejemplo: string; fuente: string };
export type TexteApp = { titulo: string; linea: string; boton: string; pie: string };
export type TypeSlide = "retrato" | "retrato_app" | "portada" | "palabra" | "app";
export type Slide = {
  type: TypeSlide;
  /** Le fond d'un portrait (images/fonds/met-<objet>.jpg, `npm run fond`). */
  fond?: string;
  /** Les textes, par langue. */
  [langue: string]: unknown;
};
/** D'où vient chaque fond : l'œuvre du Met (domaine public, CC0). */
export type Provenance = { source: "met"; objet: number; titre: string; artiste: string; date: string; url: string };
export type Post = {
  id: string;
  format: "remake";
  /** Son format : le portrait (« caballero ») ou la carte verte. */
  gabarit: "caballero" | "carte";
  source: { url: string; vues: number; publie_le?: string; accroche: string };
  titre: Record<string, string>;
  legendes: Record<string, string>;
  musique: { titre: string; url: string };
  notes?: string;
  /** D'où vient chaque fond (le « caballero »). */
  images: Record<string, Provenance>;
  slides: Slide[];
  type_bleo?: "full_test" | "declinaison";
  parent_contenu_id?: string;
  /** Un remake d'un post prouvé (pods/ROUTINE.md §4.4) : son lien. */
  remake_de?: string;
};

/** Le badge App Store, dans la langue (les deux lignes du badge officiel d'Apple). */
export const BADGE: Record<string, { haut: string; bas: string }> = {
  es: { haut: "Descárgalo en el", bas: "App Store" },
  en: { haut: "Download on the", bas: "App Store" },
  tr: { haut: "App Store'dan", bas: "İndirin" },
  hu: { haut: "Letöltés az", bas: "App Store-ból" },
  "pt-BR": { haut: "Baixar na", bas: "App Store" },
  sr: { haut: "Preuzmite sa", bas: "App Store-a" },
  it: { haut: "Scarica su", bas: "App Store" },
  pl: { haut: "Pobierz z", bas: "App Store" },
};
/** Ses pastilles et son « Desliza → », dans la langue. */
export const PASTILLES: Record<string, { envez: string; di: string; desliza: string }> = {
  es: { envez: "EN VEZ DE", di: "DI", desliza: "Desliza" },
  en: { envez: "INSTEAD OF", di: "SAY", desliza: "Swipe" },
  tr: { envez: "BUNUN YERİNE", di: "ŞUNU DE", desliza: "Kaydır" },
  hu: { envez: "EHELYETT", di: "MONDD", desliza: "Lapozz" },
  "pt-BR": { envez: "EM VEZ DE", di: "DIGA", desliza: "Deslize" },
  sr: { envez: "UMESTO", di: "RECI", desliza: "Prevuci" },
  it: { envez: "INVECE DI", di: "DI'", desliza: "Scorri" },
  pl: { envez: "ZAMIAST", di: "POWIEDZ", desliza: "Przesuń" },
};

const CHAMPS: Record<TypeSlide, readonly string[]> = {
  retrato: ["haut", "frase"],
  retrato_app: ["haut", "frase"],
  portada: ["ante", "titulo", "sub"],
  palabra: ["num", "envez", "palabra", "silabas", "def", "ejemplo", "fuente"],
  app: ["titulo", "linea", "boton", "pie"],
};
const FACULTATIFS: Partial<Record<TypeSlide, readonly string[]>> = { retrato: ["di"], retrato_app: ["di"] };

export function lirePost(id: string): Post {
  return JSON.parse(readFileSync(join(RACINE, "posts", `${id}.json`), "utf8")) as Post;
}
export const estSlideApp = (s: Slide) => s.type === "app" || s.type === "retrato_app";
const textes = (s: Slide, langue: string) => (s[langue] ?? {}) as Record<string, string>;
/** Les textes d'une slide dans une langue, sans les crochets. */
export function textesSlide(s: Slide, langue: string): string {
  const t = textes(s, langue);
  return [...CHAMPS[s.type], ...(FACULTATIFS[s.type] ?? [])]
    .map((c) => (t[c] ?? "").replace(/[[\]]/g, ""))
    .join("\n");
}
/** Une langue est complète quand le titre, la légende, chaque texte de chaque slide (et le badge, les pastilles) sont écrits. */
export function languesCompletes(post: Post): string[] {
  return Object.keys(post.titre).filter(
    (l) =>
      (post.titre[l] ?? "").trim() !== "" &&
      (post.legendes[l] ?? "").trim() !== "" &&
      !!BADGE[l] &&
      (post.gabarit !== "carte" || !!PASTILLES[l]) &&
      post.slides.every((s) => CHAMPS[s.type].every((c) => typeof textes(s, l)[c] === "string" && textes(s, l)[c].trim() !== "")),
  );
}

// ——— Le texte : lignes, coupures ———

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
/** La largeur d'un texte, sans l'espacement après la dernière lettre. */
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
/** Le plus grand style (100 % à 80 %) dont toutes les lignes tiennent en `largeur`, les lignes équilibrées. */
function ajuster(ctx: SKRSContext2D, texte: string, s: Style, largeur: number, maxLignes: number, quoi: string, equilibrer = true): { lignes: Ligne[]; st: Style } {
  for (let k = 1; k >= 0.795; k -= 0.025) {
    try {
      const st = { ...s, taille: s.taille * k };
      const lignes = couper(ctx, texte, st, largeur);
      if (lignes.length > maxLignes) continue;
      if (!equilibrer || lignes.length < 2) return { lignes, st };
      // Équilibrées (ses titres de pub) : la plus petite largeur qui garde le même nombre de lignes ; ses autres textes sont coupés au fil (`equilibrer` faux).
      let bas = largeur * 0.5, haut = largeur;
      for (let i = 0; i < 14; i++) {
        const m = (bas + haut) / 2;
        let n = Infinity;
        try { n = couper(ctx, texte, st, m).length; } catch { /* trop étroit */ }
        if (n <= lignes.length) haut = m;
        else bas = m;
      }
      return { lignes: couper(ctx, texte, st, haut), st };
    } catch {
      /* un mot trop large : plus petit */
    }
  }
  throw new Error(`${quoi} : « ${texte.replace(/\n/g, " / ")} » ne tient pas en ${maxLignes} lignes de ${largeur} px, même réduit à 80 % : raccourcis-le`);
}
/** Écrit une ligne (ses `[mots]` en `fort`), à gauche en `x` ou centrée sur `x`. */
function ecrire(ctx: SKRSContext2D, l: Ligne, s: Style, x: number, base: number, couleur: string, centre: boolean, fort = SAUMON) {
  if (!l.length) return;
  const total = mesure(ctx, chaine(l), s);
  let xx = centre ? x - total / 2 : x;
  regler(ctx, s);
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  const parts: { t: string; b: boolean }[] = [];
  for (const k of l) {
    const d = parts[parts.length - 1];
    if (d && d.b === k.b) d.t += k.c;
    else parts.push({ t: k.c, b: k.b });
  }
  for (const p of parts) {
    ctx.fillStyle = p.b ? fort : couleur;
    ctx.fillText(p.t, xx, base);
    xx += ctx.measureText(p.t).width;
  }
  ctx.letterSpacing = "0px";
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
  const img = await loadImage(readFileSync(join(RACINE, LOGO_BOVARY)));
  ctx.save();
  rectArrondi(ctx, x, y, c, c, c * 0.225);
  ctx.clip();
  ctx.drawImage(img, x, y, c, c);
  ctx.restore();
}
/** Le badge App Store (519 × 143 à l'échelle 1), centré : la pomme (Simple Icons, CC0) et ses deux lignes. */
async function badge(ctx: SKRSContext2D, y: number, langue: string, e = 1) {
  const b = BADGE[langue];
  if (!b) throw new Error(`${langue} : pas de badge App Store (BADGE de slides.ts)`);
  const l = 519 * e, h = 143 * e, x = (L - l) / 2;
  ctx.save();
  rectArrondi(ctx, x + 1.25, y + 1.25, l - 2.5, h - 2.5, 21 * e);
  ctx.fillStyle = "#000000";
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = "#A6A6AB";
  ctx.stroke();
  const svg = readFileSync(join(RACINE, POMME), "utf8");
  const d = svg.match(/ d="([^"]+)"/)?.[1];
  if (!d) throw new Error("pomme : tracé introuvable");
  ctx.translate(x + 56 * e, y + 44 * e);
  ctx.scale((46 / 20.2) * e, (46 / 20.2) * e);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill(new Path2D(d));
  ctx.restore();
  ctx.save();
  ctx.fillStyle = "#FFFFFF";
  ctx.textAlign = "left";
  const place = (519 - 135 - 24) * e;
  for (const [t, s, dy] of [[b.haut, { police: "interMoyen", taille: 27 * e }, 50], [b.bas, { police: "interSemi", taille: 48 * e, espacement: -0.02 }, 104]] as const) {
    let k = 1;
    while (mesure(ctx, t, { ...s, taille: s.taille * k }) > place && k > 0.6) k -= 0.025;
    regler(ctx, { ...s, taille: s.taille * k });
    ctx.fillText(t, x + 135 * e, y + dy * e);
  }
  ctx.restore();
}

// ——— Le « caballero » ———

/** Son texte : TikTok Sans 600, 68 px, blanc, liseré noir de 6 px, pas de 76. */
const S_CAB: Style = { police: "tiktok", taille: 68, espacement: 0.02 };
const PAS_CAB = 76;
/** Ses lignes sont coupées au fil (pas équilibrées), à 770 px au plus (« en vez de «qué hueva» » tient sur une ligne, « «Me invade una desidia de » non). */
const LARGEUR_CAB = 770;
function ecrireCab(ctx: SKRSContext2D, l: Ligne, s: Style, base: number) {
  const t = chaine(l);
  const total = mesure(ctx, t, s);
  regler(ctx, s);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.lineJoin = "round";
  ctx.lineWidth = 12 * (s.taille / S_CAB.taille);
  ctx.strokeStyle = "#000000";
  ctx.strokeText(t, L / 2 - total / 2, base);
  ctx.fillStyle = "#FFFFFF";
  ctx.fillText(t, L / 2 - total / 2, base);
  ctx.letterSpacing = "0px";
}
/** En haut : première ligne de base en 423 ; en bas : dernière ligne de base en `bas` (1446), « di » 100 px au-dessus de la phrase. */
function retrato(ctx: SKRSContext2D, t: TexteRetrato, quoi: string, bas = 1446) {
  const h = ajuster(ctx, t.haut, S_CAB, LARGEUR_CAB, 3, `${quoi} (haut)`, false);
  h.lignes.forEach((l, i) => ecrireCab(ctx, l, h.st, 423 + i * PAS_CAB * (h.st.taille / S_CAB.taille)));
  const f = ajuster(ctx, t.frase, S_CAB, LARGEUR_CAB, 5, `${quoi} (phrase)`, false);
  const pas = PAS_CAB * (f.st.taille / S_CAB.taille);
  const premiere = bas - (f.lignes.length - 1) * pas;
  f.lignes.forEach((l, i) => ecrireCab(ctx, l, f.st, premiere + i * pas));
  if (t.di?.trim()) ecrireCab(ctx, couper(ctx, t.di, S_CAB, LARGEUR_CAB)[0], S_CAB, premiere - 100);
}
/** Ses portraits sont sombres et contrastés : le nôtre est contrasté (×1,15), assombri d'un quart, un peu plus en haut et en bas, sous le texte. */
function assombrir(ctx: SKRSContext2D) {
  const d = ctx.getImageData(0, 0, L, H);
  const px = d.data;
  for (let i = 0; i < px.length; i += 4) {
    for (let k = 0; k < 3; k++) px[i + k] = Math.max(0, Math.min(255, (px[i + k] - 110) * 1.15 + 100));
  }
  ctx.putImageData(d, 0, 0);
  ctx.fillStyle = "rgba(0,0,0,0.12)";
  ctx.fillRect(0, 0, L, H);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "rgba(0,0,0,0.25)");
  g.addColorStop(0.3, "rgba(0,0,0,0)");
  g.addColorStop(0.55, "rgba(0,0,0,0)");
  g.addColorStop(0.85, "rgba(0,0,0,0.3)");
  g.addColorStop(1, "rgba(0,0,0,0.35)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, L, H);
}

// ——— La carte ———

const X0 = 97;
const LARGEUR_CARTE = 880;
/** Sa marque en haut à gauche (« bien dicho », DM Serif Display 46 px, ligne 337) devient « Bovary ». */
function marque(ctx: SKRSContext2D) {
  regler(ctx, { police: "serif", taille: 46 });
  ctx.fillStyle = CREME;
  ctx.textAlign = "left";
  ctx.fillText("Bovary", 88, 337);
}
/** Une pastille : Inter 600 en capitales, 26 px, dans une pilule de 51 px (liseré saumon, ou pleine crème). */
function pastille(ctx: SKRSContext2D, t: string, x: number, haut: number, pleine: boolean): number {
  const s: Style = { police: "interSemi", taille: 26, espacement: 0.02 };
  const w = mesure(ctx, t, s) + 44;
  const h = 51;
  ctx.save();
  rectArrondi(ctx, x + 1.5, haut + 1.5, w - 3, h - 3, (h - 3) / 2);
  if (pleine) {
    ctx.fillStyle = CREME;
    ctx.fill();
  } else {
    ctx.lineWidth = 3;
    ctx.strokeStyle = SAUMON;
    ctx.stroke();
  }
  regler(ctx, s);
  ctx.fillStyle = pleine ? VERT : SAUMON;
  ctx.fillText(t, x + 22, haut + h / 2 + 9.5);
  ctx.restore();
  return w;
}
function portada(ctx: SKRSContext2D, t: TextePortada, langue: string, quoi: string) {
  marque(ctx);
  const sA: Style = { police: "serifIt", taille: 76 };
  const a = ajuster(ctx, t.ante, sA, LARGEUR_CARTE, 2, `${quoi} (ligne saumon)`, false);
  let base = 530;
  a.lignes.forEach((l, i) => ecrire(ctx, l, a.st, X0, base + i * 84, SAUMON, false));
  base += (a.lignes.length - 1) * 84 + 167;
  const sT: Style = { police: "serif", taille: 135 };
  const ti = ajuster(ctx, t.titulo, sT, LARGEUR_CARTE, 4, `${quoi} (titre)`, false);
  const pas = 138 * (ti.st.taille / sT.taille);
  ti.lignes.forEach((l, i) => ecrire(ctx, l, ti.st, X0, base + i * pas, CREME, false));
  base += (ti.lignes.length - 1) * pas;
  ctx.fillStyle = SAUMON;
  ctx.fillRect(X0 - 2, base + 42, 121, 5);
  const sS: Style = { police: "inter", taille: 42 };
  const su = ajuster(ctx, t.sub, sS, 780, 4, `${quoi} (sous-titre)`, false);
  su.lignes.forEach((l, i) => ecrire(ctx, l, su.st, X0, base + 129 + i * 57, CREME, false));
  const fin = base + 129 + (su.lignes.length - 1) * 57;
  if (fin > 1360) throw new Error(`${quoi} : la couverture descend trop bas : raccourcis-la`);
  // « Desliza → »
  const sD: Style = { police: "interMoyen", taille: 30 };
  const d = PASTILLES[langue]?.desliza ?? "";
  ecrire(ctx, couper(ctx, d, sD, 600)[0], sD, X0, 1448, CREME, false);
  const fx = X0 + mesure(ctx, d, sD) + 16;
  ctx.strokeStyle = CREME;
  ctx.lineWidth = 2.6;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(fx, 1437);
  ctx.lineTo(fx + 17, 1437);
  ctx.moveTo(fx + 10, 1430);
  ctx.lineTo(fx + 17, 1437);
  ctx.lineTo(fx + 10, 1444);
  ctx.stroke();
}
/** Un mot : chaque élément sous le précédent, aux écarts mesurés chez elle ; le bloc centré en hauteur sur 950. */
function palabra(ctx: SKRSContext2D, t: TextePalabra, langue: string, quoi: string) {
  marque(ctx);
  const p = PASTILLES[langue];
  if (!p) throw new Error(`${quoi} : pas de pastilles en ${langue} (PASTILLES de slides.ts)`);
  const sE: Style = { police: "serifIt", taille: 82 };
  const e = ajuster(ctx, t.envez, sE, LARGEUR_CARTE, 2, `${quoi} (en vez de)`, false);
  const pasE = 90 * (e.st.taille / sE.taille);
  const sP: Style = { police: "serif", taille: 158 };
  const m = ajuster(ctx, t.palabra, sP, LARGEUR_CARTE, 2, `${quoi} (mot)`, false);
  const pasM = 160 * (m.st.taille / sP.taille);
  const sD: Style = { police: "inter", taille: 45 };
  const d = ajuster(ctx, t.def, sD, 800, 4, `${quoi} (définition)`, false);
  const sX: Style = { police: "serifIt", taille: 47 };
  const x = ajuster(ctx, t.ejemplo, sX, 820, 4, `${quoi} (exemple)`, false);
  // Les lignes de base, depuis le haut du numéro (0).
  const yNum = 71;
  const yPil1 = yNum + 27;
  const yEnv = yPil1 + 51 + 48 + 59;
  const yEnvFin = yEnv + (e.lignes.length - 1) * pasE;
  const yPil2 = yEnvFin + 41;
  const yMot = yPil2 + 52 + 16 + 111;
  const yMotFin = yMot + (m.lignes.length - 1) * pasM;
  const ySil = yMotFin + 96;
  const yDef = ySil + 81;
  const pasD = 58 * (d.st.taille / sD.taille);
  const yDefFin = yDef + (d.lignes.length - 1) * pasD;
  const yEx = yDefFin + 84;
  const pasX = 57 * (x.st.taille / sX.taille);
  const yExFin = yEx + (x.lignes.length - 1) * pasX;
  const ySrc = yExFin + 74;
  const top = Math.round(950 - (ySrc + 4) / 2);
  if (top < 400) throw new Error(`${quoi} : la carte est trop haute : raccourcis la définition ou l'exemple`);
  // Le numéro.
  ecrire(ctx, couper(ctx, t.num, { police: "serif", taille: 109 }, 300)[0], { police: "serif", taille: 109 }, X0, top + yNum, SAUMON, false);
  pastille(ctx, p.envez, X0 - 3, top + yPil1, false);
  // L'expression barrée : sa crème à 70 %, un trait saumon à mi-hauteur des minuscules.
  e.lignes.forEach((l, i) => {
    const b = top + yEnv + i * pasE;
    ecrire(ctx, l, e.st, X0 - 7, b, GRIS, false, GRIS);
    const w = mesure(ctx, chaine(l), e.st);
    ctx.fillStyle = SAUMON;
    ctx.fillRect(X0 - 7, Math.round(b - 0.23 * e.st.taille), Math.round(w + 6), Math.max(4, Math.round(0.055 * e.st.taille)));
  });
  pastille(ctx, p.di, X0 - 3, top + yPil2, true);
  m.lignes.forEach((l, i) => ecrire(ctx, l, m.st, X0, top + yMot + i * pasM, CREME, false));
  const sS: Style = { police: "inter", taille: 28 };
  ecrire(ctx, couper(ctx, t.silabas, sS, LARGEUR_CARTE)[0], sS, X0, top + ySil, SOURDINE, false);
  d.lignes.forEach((l, i) => ecrire(ctx, l, d.st, X0, top + yDef + i * pasD, CREME, false));
  x.lignes.forEach((l, i) => ecrire(ctx, l, x.st, X0, top + yEx + i * pasX, GRIS, false));
  const sF: Style = { police: "inter", taille: 23 };
  ecrire(ctx, couper(ctx, t.fuente, sF, LARGEUR_CARTE)[0], sF, X0, top + ySrc, SOURDINE, false);
}
/** Sa slide de marque devenue la slide Bovary : logo, titre, ligne saumon, bouton crème, « Descarga Bovary… », badge. */
async function app(ctx: SKRSContext2D, t: TexteApp, langue: string, quoi: string) {
  marque(ctx);
  const sT: Style = { police: "serif", taille: 80 };
  const ti = ajuster(ctx, t.titulo, sT, 660, 4, `${quoi} (titre)`, false);
  const pasT = 93.5 * (ti.st.taille / sT.taille);
  const sI: Style = { police: "serifIt", taille: 58 };
  const li = ajuster(ctx, t.linea, sI, 760, 3, `${quoi} (ligne saumon)`, false);
  const pasI = 75 * (li.st.taille / sI.taille);
  const sB: Style = { police: "interSemi", taille: 30 };
  const bo = ajuster(ctx, t.boton, sB, 820, 1, `${quoi} (bouton)`);
  const sP: Style = { police: "inter", taille: 36 };
  const pi = ajuster(ctx, t.pie, sP, 760, 2, `${quoi} (pied)`);
  // Hauteurs relatives depuis le haut du logo (0), mesurées chez elle.
  const yTi = 150 + 121 + 56;
  const yTiFin = yTi + (ti.lignes.length - 1) * pasT;
  const yLi = yTiFin + 89;
  const yLiFin = yLi + (li.lignes.length - 1) * pasI;
  const yBo = yLiFin + 74;
  const yPi = yBo + 68 + 88;
  const yPiFin = yPi + (pi.lignes.length - 1) * 50;
  const yBadge = yPiFin + 48;
  const e = 0.78;
  const fin = yBadge + 143 * e;
  const top = Math.round(972 - fin / 2);
  await icone(ctx, L / 2 - 75, top, 150);
  ti.lignes.forEach((l, i) => ecrire(ctx, l, ti.st, L / 2, top + yTi + i * pasT, CREME, true));
  li.lignes.forEach((l, i) => ecrire(ctx, l, li.st, L / 2, top + yLi + i * pasI, SAUMON, true));
  const wb = mesure(ctx, chaine(bo.lignes[0]), bo.st) + 54;
  rectArrondi(ctx, L / 2 - wb / 2, top + yBo, wb, 68, 34);
  ctx.fillStyle = CREME;
  ctx.fill();
  ecrire(ctx, bo.lignes[0], bo.st, L / 2, top + yBo + 45, VERT, true);
  pi.lignes.forEach((l, i) => ecrire(ctx, l, pi.st, L / 2, top + yPi + i * 50, CREME, true));
  await badge(ctx, top + yBadge, langue, e);
}

/** Rend une slide dans une langue : JPEG 1080 × 1920, sans métadonnées. */
export async function rendreSlide(post: Post, s: Slide, langue: string, qualite = 92): Promise<Buffer> {
  const c = createCanvas(L, H);
  const ctx = c.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  const quoi = `${post.id} ${langue} slide ${post.slides.indexOf(s) + 1}`;
  const t = textes(s, langue);
  if (s.type === "retrato" || s.type === "retrato_app") {
    if (!s.fond) throw new Error(`${quoi} : pas de fond`);
    const f = join(RACINE, s.fond);
    if (!existsSync(f)) throw new Error(`${quoi} : fond ${s.fond} manquant (npm run fond)`);
    const img = await loadImage(readFileSync(f));
    if (img.width !== L || img.height !== H) throw new Error(`${s.fond} : ${img.width} × ${img.height}, pas ${L} × ${H} (npm run fond)`);
    ctx.drawImage(img, 0, 0);
    assombrir(ctx);
    if (s.type === "retrato") retrato(ctx, t as TexteRetrato, quoi);
    else {
      // La slide Bovary : le texte remonte pour laisser le badge dessous.
      retrato(ctx, t as TexteRetrato, quoi, 1400);
      await badge(ctx, 1490, langue, 1);
    }
  } else {
    ctx.fillStyle = VERT;
    ctx.fillRect(0, 0, L, H);
    if (s.type === "portada") portada(ctx, t as TextePortada, langue, quoi);
    else if (s.type === "palabra") palabra(ctx, t as TextePalabra, langue, quoi);
    else await app(ctx, t as TexteApp, langue, quoi);
  }
  return retirerMetadonnees(c.toBuffer("image/jpeg", qualite));
}
