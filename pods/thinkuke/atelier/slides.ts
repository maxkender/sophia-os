// Le rendu des slides du podz 37, au style exact de @thinkuke (mesuré le
// 29/11 sur ses slides 1668 × 2084, ramenées à 1080 × 1350) :
// - fond blanc cassé, texte noir en Google Sans Flex (SIL OFL), tout en
//   minuscules, aligné à gauche ;
// - la couverture : le titre sur deux lignes (« 7 niche habits of /
//   superintelligent people »), une grande œuvre en dessous, et une petite
//   légende centrée sous l'œuvre (« (copy them) ») ;
// - une habitude : son titre (64 px), un court paragraphe (31 px), et une
//   œuvre posée soit à droite d'un paragraphe en colonne (`mise: "colonne"`),
//   soit en bas à droite sous un paragraphe pleine largeur (`mise: "large"`) ;
// - la slide Artura (la dernière, comme sa slide d'appli) : une habitude
//   « large » dont l'œuvre porte, en bas à gauche, la carte App Store
//   d'Artura (« Artura - Art Learning », « Discover art differently »,
//   Education, le bouton Open) : son icône et sa fiche réelles, jamais une
//   capture de l'appli.
// Les œuvres sont de vrais tableaux du domaine public (Met Open Access,
// `npm run oeuvre`), jamais générées, jamais une célébrité.

import { createCanvas, loadImage, type Image } from "@napi-rs/canvas";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { POLICE } from "./polices.ts";

export const RACINE = join(import.meta.dirname, "..");
export const L = 1080;
export const H = 1350;

const FOND = "#FDFDFD";
const NOIR = "#111111";
const X = 78;
const COUV = { taille: 64, pas: 92, base: 332, image: { x: 103, y: 500, l: 862, h: 486 }, legende: 22, ecartLegende: 44 } as const;
const TITRE = { taille: 64, base: 283, largeur: 924 } as const;
const TEXTE = { taille: 31, pas: 45.5 } as const;
const MISES = {
  // Paragraphe en colonne à gauche, l'œuvre à droite (« unusually sharp memory »).
  colonne: { texte: { y: 489, largeur: 440 }, image: { x: 545, y: 545, l: 458, h: 520, ancre: "haut-droite" } },
  // Paragraphe pleine largeur, l'œuvre en bas à droite (« delayed reactions »).
  large: { texte: { y: 425, largeur: 800 }, image: { x: 389, y: 790, l: 582, h: 480, ancre: "haut-droite" } },
  // La slide Artura : l'œuvre plus à droite, la carte App Store en bas à gauche (« talking it out loud »).
  artura: { texte: { y: 425, largeur: 800 }, image: { x: 470, y: 790, l: 508, h: 470, ancre: "haut-droite" } },
} as const;
const CARTE = { x: 43, y: 1120, l: 478, h: 132, r: 20 } as const;
const ICONE_ARTURA = "assets/artura/icone.png";
/** La fiche App Store d'Artura (relevée le 29/11 sur apps.apple.com, id 6767235995). */
export const FICHE_ARTURA = { nom: "Artura - Art Learning", sousTitre: "Discover art differently" } as const;
/** Les mots de l'App Store, dans la langue du compte (le nom et le sous-titre de la fiche restent en anglais). */
const APP_STORE: Record<string, { chercher: string; ouvrir: string; categorie: string }> = {
  en: { chercher: "Search", ouvrir: "Open", categorie: "Education" },
  sr: { chercher: "Pretraga", ouvrir: "Otvori", categorie: "Obrazovanje" },
  hu: { chercher: "Keresés", ouvrir: "Megnyitás", categorie: "Oktatás" },
  it: { chercher: "Cerca", ouvrir: "Apri", categorie: "Istruzione" },
  ro: { chercher: "Căutare", ouvrir: "Deschide", categorie: "Educație" },
  de: { chercher: "Suchen", ouvrir: "Öffnen", categorie: "Bildung" },
  tr: { chercher: "Ara", ouvrir: "Aç", categorie: "Eğitim" },
  lv: { chercher: "Meklēt", ouvrir: "Atvērt", categorie: "Izglītība" },
  "pt-BR": { chercher: "Buscar", ouvrir: "Abrir", categorie: "Educação" },
  sk: { chercher: "Hľadať", ouvrir: "Otvoriť", categorie: "Vzdelávanie" },
  cs: { chercher: "Hledat", ouvrir: "Otevřít", categorie: "Vzdělávání" },
  hr: { chercher: "Pretraži", ouvrir: "Otvori", categorie: "Obrazovanje" },
  lt: { chercher: "Ieškoti", ouvrir: "Atidaryti", categorie: "Švietimas" },
  pl: { chercher: "Szukaj", ouvrir: "Otwórz", categorie: "Edukacja" },
  fr: { chercher: "Rechercher", ouvrir: "Ouvrir", categorie: "Éducation" },
  es: { chercher: "Buscar", ouvrir: "Abrir", categorie: "Educación" },
  "es-419": { chercher: "Buscar", ouvrir: "Abrir", categorie: "Educación" },
  fi: { chercher: "Haku", ouvrir: "Avaa", categorie: "Opetus" },
  sv: { chercher: "Sök", ouvrir: "Öppna", categorie: "Utbildning" },
};

export type TypeSlide = "couverture" | "habitude" | "artura";
export type Mise = "colonne" | "large";
export type Slide = {
  type: TypeSlide;
  /** L'œuvre (images/oeuvres/<nom>.jpg, `npm run oeuvre`), sa fiche dans `oeuvres` du post. */
  image: string;
  /** Habitude : paragraphe en colonne (œuvre à droite) ou pleine largeur (œuvre en bas). */
  mise?: Mise;
  [langue: string]: unknown;
};
export type TexteCouverture = { titre: string; legende: string };
export type TexteHabitude = { titre: string; texte: string };
export type Source = { musee: string; id: string; titre: string; artiste: string; date: string; url: string };

export type Post = {
  id: string;
  /** Le post du compte modèle qui sert de preuve (format et famille d'accroche qui ont marché). */
  source?: { url: string; vues: number; publie_le?: string; accroche: string };
  titre: Record<string, string>;
  legendes: Record<string, string>;
  musique: { titre: string; url: string };
  notes?: string;
  /** Les œuvres utilisées : chemin local → fiche du musée. */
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
export const photosSlide = (s: Slide): string[] => (s.image ? [s.image] : []);
export function textesSlide(s: Slide, langue: string): string {
  const c = contenu<Record<string, string>>(s, langue);
  return [c?.titre, c?.texte, c?.legende].filter(Boolean).join(" — ").replace(/\n/g, " ");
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

function rectArrondi(ctx: Ctx, x: number, y: number, l: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + l, y, x + l, y + h, r);
  ctx.arcTo(x + l, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + l, y, r);
  ctx.closePath();
}

function police(ctx: Ctx, nom: string, taille: number, serrage = -0.02) {
  ctx.font = `${taille}px "${nom}"`;
  // Son texte est serré (Google Sans à -2 % environ).
  (ctx as unknown as { letterSpacing: string }).letterSpacing = `${(taille * serrage).toFixed(2)}px`;
}

/** Des lignes alignées à gauche (« \n » force une ligne) ; rend la ligne de base de la dernière. */
function lignes(ctx: Ctx, t: string, largeur: number): string[] {
  const out: string[] = [];
  for (const para of t.split("\n")) {
    let cur = "";
    for (const m of para.split(/\s+/).filter(Boolean)) {
      const essai = cur ? `${cur} ${m}` : m;
      if (cur && ctx.measureText(essai).width > largeur) (out.push(cur), (cur = m));
      else cur = essai;
    }
    out.push(cur);
  }
  return out;
}

/** L'œuvre dans sa boîte, sans la rogner, calée sur l'ancre. */
function poser(img: Image, b: { x: number; y: number; l: number; h: number; ancre: string }) {
  const k = Math.min(b.l / img.width, b.h / img.height);
  const l = img.width * k;
  const h = img.height * k;
  const x = b.ancre.endsWith("droite") ? b.x + b.l - l : b.x;
  const y = b.ancre.startsWith("bas") ? b.y + b.h - h : b.y;
  return { x, y, l, h };
}

export async function carteArtura(ctx: Ctx, langue: string, imageBas: number) {
  const mots = APP_STORE[langue] ?? APP_STORE.en;
  // La carte chevauche le bas de l'œuvre, comme la sienne.
  const y = Math.min(CARTE.y, imageBas - 92);
  const { x, l, h, r } = CARTE;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.16)";
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 8;
  rectArrondi(ctx, x, y, l, h, r);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.restore();
  const bleu = "#0A7AFF";
  // « < Search »
  police(ctx, POLICE.texte, 15, 0);
  ctx.fillStyle = bleu;
  ctx.fillText(`‹ ${mots.chercher}`, x + 20, y + 27);
  // L'icône.
  const ic = 62;
  const ix = x + 20;
  const iy = y + 44;
  ctx.save();
  rectArrondi(ctx, ix, iy, ic, ic, ic * 0.2237);
  ctx.clip();
  ctx.drawImage(await image(ICONE_ARTURA), ix, iy, ic, ic);
  ctx.restore();
  // Le bouton « Open » et le partage, à droite.
  police(ctx, POLICE.titre, 16, 0);
  const lb = Math.max(78, ctx.measureText(mots.ouvrir).width + 34);
  const bx = x + l - 52 - lb;
  const by = iy + ic / 2 - 17;
  rectArrondi(ctx, bx, by, lb, 34, 17);
  ctx.fillStyle = bleu;
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.fillText(mots.ouvrir, bx + (lb - ctx.measureText(mots.ouvrir).width) / 2, by + 23);
  // Le partage : une flèche dans une boîte ouverte.
  ctx.strokeStyle = bleu;
  ctx.lineWidth = 2.2;
  const sx = x + l - 30;
  const sy = iy + ic / 2;
  ctx.beginPath();
  ctx.moveTo(sx, sy + 2);
  ctx.lineTo(sx, sy - 12);
  ctx.moveTo(sx - 5, sy - 7);
  ctx.lineTo(sx, sy - 12);
  ctx.lineTo(sx + 5, sy - 7);
  ctx.moveTo(sx - 5, sy - 3);
  ctx.lineTo(sx - 8, sy - 3);
  ctx.lineTo(sx - 8, sy + 10);
  ctx.lineTo(sx + 8, sy + 10);
  ctx.lineTo(sx + 8, sy - 3);
  ctx.lineTo(sx + 5, sy - 3);
  ctx.stroke();
  // Le nom, le sous-titre, la catégorie.
  const tx = ix + ic + 16;
  const max = bx - tx - 10;
  const couper = (t: string) => {
    let s = t;
    while (ctx.measureText(s).width > max && s.length > 4) s = `${s.slice(0, -2)}…`;
    return s;
  };
  police(ctx, POLICE.titre, 19, 0);
  ctx.fillStyle = "#111111";
  ctx.fillText(couper(FICHE_ARTURA.nom), tx, iy + 20);
  police(ctx, POLICE.texte, 15, 0);
  ctx.fillStyle = "#6E6E73";
  ctx.fillText(couper(FICHE_ARTURA.sousTitre), tx, iy + 42);
  police(ctx, POLICE.texte, 12.5, 0);
  ctx.fillStyle = "#8E8E93";
  ctx.fillText(mots.categorie, tx, iy + 60);
}

// ---------------------------------------------------------------------------

export async function rendreSlide(post: Post, s: Slide, langue: string): Promise<Buffer> {
  const n = post.slides.indexOf(s) + 1;
  const ou = `${post.id} slide ${n} (${langue})`;
  const canvas = createCanvas(L, H);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = FOND;
  ctx.fillRect(0, 0, L, H);
  ctx.textBaseline = "alphabetic";
  if (!s.image) throw new Error(`${ou} : son œuvre (images/oeuvres/, npm run oeuvre)`);
  const img = await image(s.image);

  if (s.type === "couverture") {
    const c = contenu<TexteCouverture>(s, langue);
    if (!c?.titre) throw new Error(`${ou} : le titre de la couverture`);
    police(ctx, POLICE.titre, COUV.taille);
    const ls = lignes(ctx, c.titre, L - 2 * 101);
    if (ls.length > 3) throw new Error(`${ou} : titre de couverture sur ${ls.length} lignes (3 au plus) : raccourcis`);
    ctx.fillStyle = NOIR;
    const base = COUV.base - (ls.length - 2) * COUV.pas * 0.5;
    ls.forEach((l, i) => ctx.fillText(l, 101, base + (i - 1) * COUV.pas));
    const p = poser(img, { ...COUV.image, ancre: "haut-gauche" });
    const x = COUV.image.x + (COUV.image.l - p.l) / 2;
    const y = Math.max(COUV.image.y, base + (ls.length - 1) * COUV.pas - COUV.pas + 130);
    ctx.drawImage(img, x, y, p.l, p.h);
    if (c.legende) {
      police(ctx, POLICE.texte, COUV.legende, 0);
      ctx.fillStyle = NOIR;
      const w = ctx.measureText(c.legende).width;
      ctx.fillText(c.legende, (L - w) / 2, y + p.h + COUV.ecartLegende);
    }
  } else if (s.type === "habitude" || s.type === "artura") {
    const c = contenu<TexteHabitude>(s, langue);
    if (!c?.titre || !c?.texte) throw new Error(`${ou} : le titre et le texte`);
    const mise = s.type === "artura" ? MISES.artura : MISES[s.mise ?? "large"];
    if (!mise) throw new Error(`${ou} : mise « ${s.mise} » inconnue (colonne ou large)`);
    police(ctx, POLICE.titre, TITRE.taille);
    const lt = lignes(ctx, c.titre, TITRE.largeur);
    if (lt.length > 2) throw new Error(`${ou} : titre sur ${lt.length} lignes (2 au plus) : raccourcis`);
    ctx.fillStyle = NOIR;
    // Un titre sur deux lignes remonte d'une ligne.
    const baseTitre = TITRE.base - (lt.length - 1) * 74;
    lt.forEach((l, i) => ctx.fillText(l, X, baseTitre + i * 74));
    police(ctx, POLICE.texte, TEXTE.taille);
    const lp = lignes(ctx, c.texte, mise.texte.largeur);
    const finTexte = mise.texte.y + (lp.length - 1) * TEXTE.pas;
    // Le paragraphe ne touche jamais l'œuvre : en colonne il reste à gauche ; en large il s'arrête avant elle.
    if (s.mise !== "colonne" && finTexte > mise.image.y - 50) {
      throw new Error(`${ou} : le paragraphe descend sur l'œuvre (${lp.length} lignes) : raccourcis`);
    }
    if (s.mise === "colonne" && finTexte > H - 120) throw new Error(`${ou} : le paragraphe en colonne est trop long (${lp.length} lignes)`);
    lp.forEach((l, i) => ctx.fillText(l, X, mise.texte.y + i * TEXTE.pas));
    const p = poser(img, mise.image);
    ctx.drawImage(img, p.x, p.y, p.l, p.h);
    if (s.type === "artura") await carteArtura(ctx, langue, p.y + p.h);
  } else throw new Error(`${ou} : type de slide inconnu : ${s.type}`);

  return retirerMetadonnees(canvas.toBuffer("image/jpeg", 92));
}
