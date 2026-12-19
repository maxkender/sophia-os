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
// Son format « carte » (ajouté le 17/12, ses posts « Les 5 plus beaux mots »
// et la série depuis le 03/12) :
// - `carte` : l'œuvre en couleur, adoucie (son traitement clair), et dessus SA
//   carte crème liserée de bleu : le label « MOT », sa pastille bleue au livre
//   ouvert, le mot en Cormorant Garamond aux lettres de couleurs, la nature en
//   italique doré, la définition en Nunito alignée à gauche, la citation en
//   italique centrée, le mot de la citation (entre crochets) plus foncé ;
// - `traitement: "clair"` sur une couverture : son fond en couleur adoucie
//   (ses couvertures de ce format) au lieu du sépia assombri ;
// - `mise: "serree"` sur la slide `app` : SA pub de ce format (le titre, le
//   bouton juste dessous, le texte, puis les badges), resserrée vers le haut.
//
// Son format « pique » (ajouté le 18/12, ses « 5 façons de dire … sans être
// vulgaire ») :
// - `pique` : le tableau EN COULEUR, plein cadre (sans sépia), et sa pique en
//   Montserrat ExtraBold blanc (76 px, pas de 81, 760 px au plus), centrée,
//   avec une ombre ; `y` = la ligne de base de sa dernière ligne (1035 par
//   défaut, mesuré sur ses slides ; elle la remonte selon le tableau) ;
// - `traitement: "couleur"` et `bandeau: "corail"` sur la couverture : le
//   tableau en couleur et le mot sur SON bandeau corail (#F76540) ;
// - sa variante « manager » (« 5 façons de dire à ton manager… ») : dans la
//   pique, le mot rare entre crochets sur SON bandeau bleu, et `avecNote: true`
//   ajoute sa note dessous (« Mot : définition. Traduction : … », Montserrat
//   Bold 35 px, pas de 41) ; `traitement: "sombre"` assombrit le tableau comme
//   chez elle ; sa couverture a son titre EN HAUT (`haut: true`, 82 px) et ses
//   étiquettes de mème sur bandeau bleu (`etiquettes: [{ x, y }]` sur la
//   slide, leurs textes dans la langue : `etiquettes: ["MOI", …]`) ;
// - `consigne: true` sur une slide `mot` (son « Arrête de dire « du coup » ») :
//   la `nature` devient SA consigne au-dessus du mot (« Au lieu de « … »,
//   dis : », Montserrat Bold 38 px, 130 px au-dessus de la ligne du mot), la
//   définition (son exemple, passages sur bandeau) 115 px sous le mot ;
// - `traduction` (son « Le langage TikTok traduit en français de Molière »,
//   ajouté le 19/12) : SON étiquette rouge (#FB2C58, `haut`), la phrase
//   TikTok en Montserrat ExtraBold avec son effet TikTok (`tiktok`), une
//   flèche, SON étiquette bleue (#2462E6, `bas`), la phrase classique en
//   Cormorant Garamond sur son bloc bleu foncé (`moliere`), sa note (`note`) ;
//   le tout centré sur 673, sur le tableau assombri ; `etiquettes` (comme la
//   couverture) pour ses légendes de mème (« ICARE ») ;
// - sa carte « collage » (son 39 k, ajoutée le 19/12) : `grande: true`
//   agrandit la carte (850 px de large, presque toute la slide) et `collage:
//   true` compose le mot en lettres découpées, chaque tuile prise dans le
//   tableau du fond lui-même (désaturé, éclairci ou assombri), police,
//   inclinaison et hauteur variées ; sa couverture `boites: true` : le titre
//   en capitales noires sur des boîtes blanches, une par ligne ;
// - `mise: "dispo"` sur la slide `app` : SA pub de ce format (« Swann est
//   disponible / Télécharge l'app pour apprendre un nouveau mot chaque
//   jour », ses badges), sans bouton : `bouton` n'est pas demandé.
//
// Sur chaque slide sauf la pub, en haut à droite, SA marque (son cygne et
// « Swann ») devient celle de Bovary : son icône et « Bovary ».
//
// Dans un texte : `\n` force un retour à la ligne, `[mots]` passe les mots
// sur le bandeau bleu. Un texte qui sort de ses bornes est réduit, jusqu'à
// 80 % ; au-delà, le rendu s'arrête : raccourcis-le.

import { createCanvas, loadImage, Path2D, type Image, type SKRSContext2D } from "@napi-rs/canvas";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { METRIQUES, POLICE, type Police } from "./polices.ts";

export const RACINE = join(import.meta.dirname, "..");
export const L = 1080;
/** Ses slides en 4:5 (1080 × 1350). */
export let H = 1350;
/** Ses posts en 3:4 (1080 × 1440 : ses cartes inclinées « MOT N° x ») : `hauteur: 1440` dans le post. */
export function regleHauteur(h: number) {
  if (h !== 1350 && h !== 1440) throw new Error(`hauteur ${h} : 1350 (4:5) ou 1440 (3:4)`);
  H = h;
}
/** Son bleu (bandeaux, texte du bouton). */
export const BLEU = "#002B6B";
const BLANC = "#FCFCFA";
const LOGO_BOVARY = "assets/bovary/logo.png";
const POMME = "assets/icones/apple.svg";

export type TexteCouverture = { titre: string };
export type TexteMot = { mot: string; nature: string; def: string; cit: string };
export type TexteApp = { titre: string; bouton: string; corps: string };
export type TextePique = { texte: string; note?: string };
export type TexteTraduction = { haut: string; tiktok: string; bas: string; moliere: string; note: string };
export type Slide = {
  type: "couverture" | "mot" | "carte" | "pique" | "traduction" | "app";
  /** Couverture : le fond en couleur adoucie (format « carte ») ou en couleur pleine (format « pique »). */
  traitement?: "clair" | "couleur" | "sombre";
  /** Couverture : le titre en haut (sa variante « manager »). */
  haut?: boolean;
  /** Couverture : ses étiquettes de mème (le centre de chacune ; leurs textes dans la langue). */
  etiquettes?: { x: number; y: number }[];
  /** Slide `carte` de ses posts en 3:4 : l'inclinaison de la carte (degrés, + = sens horaire) et son numéro (« MOT N° 5 »). */
  inclinaison?: number;
  numero?: number;
  /** Slide `carte` : agrandie (sa carte « collage ») et son mot en lettres découpées. */
  grande?: boolean;
  collage?: boolean;
  /** Couverture : le titre en capitales noires sur boîtes blanches (dernière ligne sur `y`). */
  boites?: boolean;
  /** Slide `mot` : sa consigne (« Au lieu de …, dis : ») au-dessus du mot, à la place de la nature. */
  consigne?: boolean;
  /** Slide `pique` : avec sa note dessous (champ `note`). */
  avecNote?: boolean;
  /** Couverture du format « pique » : son bandeau corail. */
  bandeau?: "corail";
  /** Slide `pique` (ou couverture) : la ligne de base de la dernière ligne. */
  y?: number;
  /** Slide `app` : sa mise en page du format « carte » (serree) ou « pique » (dispo, sans bouton). */
  mise?: "serree" | "dispo";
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
  /** 1440 pour ses posts en 3:4 (sinon 1350, son 4:5). */
  hauteur?: number;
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

const CHAMPS = { couverture: ["titre"], mot: ["mot", "nature", "def", "cit"], carte: ["mot", "nature", "def", "cit"], pique: ["texte"], traduction: ["haut", "tiktok", "bas", "moliere", "note"], app: ["titre", "bouton", "corps"] } as const;

export function lirePost(id: string): Post {
  const post = JSON.parse(readFileSync(join(RACINE, "posts", `${id}.json`), "utf8")) as Post;
  regleHauteur(post.hauteur ?? 1350);
  return post;
}
export const estSlideApp = (s: Slide) => s.type === "app";
/** Les champs d'une slide (la pub « dispo » n'a pas de bouton). */
const champs = (s: Slide): readonly string[] =>
  s.type === "app" && s.mise === "dispo" ? ["titre", "corps"] : s.type === "pique" && s.avecNote ? ["texte", "note"] : CHAMPS[s.type];
const textes = (s: Slide, langue: string) => (s[langue] ?? {}) as Record<string, string>;
/** Les textes d'une slide dans une langue, sans les crochets. */
export function textesSlide(s: Slide, langue: string): string {
  const t = textes(s, langue);
  return champs(s)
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
      post.slides.every((s) => champs(s).every((c) => typeof textes(s, l)[c] === "string" && textes(s, l)[c].trim() !== "")),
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
function ecrireLigne(ctx: SKRSContext2D, l: Ligne, s: Style, cx: number, base: number, couleur: string, bandeau?: Bandeau, fondBandeau = BLEU) {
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
        ctx.fillStyle = fondBandeau;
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
/** Son traitement du format « carte » : l'œuvre en couleur, désaturée d'un tiers et adoucie vers son papier (≈ #BAA896, mesuré sur ses slides). */
function clair(ctx: SKRSContext2D) {
  const d = ctx.getImageData(0, 0, L, H);
  const p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    const g = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2];
    p[i] = 4 + 0.8 * (g + 0.68 * (p[i] - g));
    p[i + 1] = 2 + 0.76 * (g + 0.68 * (p[i + 1] - g));
    p[i + 2] = 0.72 * (g + 0.68 * (p[i + 2] - g));
  }
  ctx.putImageData(d, 0, 0);
}
/** Sa variante « manager » : le tableau en couleur, assombri (≈ 75 %, mesuré sur ses slides). */
function sombre(ctx: SKRSContext2D) {
  const d = ctx.getImageData(0, 0, L, H);
  const p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    p[i] *= 0.74;
    p[i + 1] *= 0.74;
    p[i + 2] *= 0.74;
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
function couverture(ctx: SKRSContext2D, t: TexteCouverture, quoi: string, fondBandeau = BLEU, haut = false, derniere = 1188) {
  if (haut) return couvertureHaut(ctx, t, quoi);
  const s: Style = { police: "extra", taille: 101 };
  const { lignes, k } = ajuster(ctx, t.titre, s, 900, 6, quoi);
  const st = { ...s, taille: s.taille * k };
  const bandeau = (l: Ligne) => l.some((c) => c.b);
  const bases: number[] = [];
  let y = derniere;
  for (let i = lignes.length - 1; i >= 0; i--) {
    bases[i] = y;
    const pas = 106 * k + (bandeau(lignes[i]) ? 14 * k : 0) + (i > 0 && bandeau(lignes[i - 1]) ? 20 * k : 0);
    y -= pas;
  }
  if (bases[0] - METRIQUES.extra.asc * st.taille < 200) throw new Error(`${quoi} : le titre monte trop haut : raccourcis-le`);
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.25)";
  ctx.shadowBlur = 10;
  lignes.forEach((l, i) => ecrireLigne(ctx, l, st, 540, bases[i], BLANC, BANDEAU_TITRE, fondBandeau));
  ctx.restore();
}

/** Sa couverture « manager » : le titre en haut (82 px, pas de 92, première ligne de base sur 290), le mot entre crochets sur son bandeau bleu. */
function couvertureHaut(ctx: SKRSContext2D, t: TexteCouverture, quoi: string) {
  const s: Style = { police: "extra", taille: 82 };
  const { lignes, k } = ajuster(ctx, t.titre, s, 940, 5, quoi);
  const st = { ...s, taille: s.taille * k };
  const bandeau = (l: Ligne) => l.some((c) => c.b);
  let y = 290 + (bandeau(lignes[0]) ? 11 * k : 0);
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = 12;
  lignes.forEach((l, i) => {
    if (i > 0) y += 92 * k + (bandeau(l) ? 11 * k : 0) + (bandeau(lignes[i - 1]) ? 16 * k : 0);
    ecrireLigne(ctx, l, st, 540, y, BLANC, BANDEAU_TITRE);
  });
  ctx.restore();
  if (y > 760) throw new Error(`${quoi} : le titre du haut descend trop bas : raccourcis-le`);
}
/** Ses étiquettes de mème (« MOI », « MES COLLÈGUES ») : Montserrat ExtraBold 34 px blanc sur bandeau bleu, centrées sur (x, y). */
function etiquettes(ctx: SKRSContext2D, textes: string[], places: { x: number; y: number }[], quoi: string) {
  if (textes.length !== places.length) throw new Error(`${quoi} : ${places.length} étiquette(s) sur la slide, ${textes.length} texte(s)`);
  const s: Style = { police: "extra", taille: 34 };
  textes.forEach((t, i) => {
    const w = mesure(ctx, t, s);
    const { x, y } = places[i];
    const x0 = Math.min(Math.max(x - w / 2, 24), L - 24 - w);
    ctx.fillStyle = BLEU;
    ctx.fillRect(Math.round(x0 - 12), Math.round(y - 30), Math.round(w + 24), 44);
    regler(ctx, s);
    ctx.fillStyle = BLANC;
    ctx.textAlign = "left";
    ctx.fillText(t, x0, y + 4);
    ctx.letterSpacing = "0px";
  });
}

/**
 * Ses slides de mot : le mot (83 px), sa nature 78 px plus bas (35 px,
 * espacée de 0,15 em), la définition 87 px plus bas (58,7 px, pas de 65,
 * coupée à 840 px), la citation 74 px sous sa dernière ligne (38,7 px, pas de
 * 46,5, coupée à 760 px) ; le groupe (du haut du bandeau du mot à la dernière
 * ligne de base de la citation) centré sur 670.
 */
function mot(ctx: SKRSContext2D, t: TexteMot, langue: string, quoi: string, consigne = false) {
  const sMot: Style = { police: "extra", taille: 83 };
  const sNat: Style = { police: "gras", taille: 35, espacement: 0.15 };
  const sDef: Style = { police: "gras", taille: 58.7 };
  const sCit: Style = { police: "gras", taille: 38.7 };
  const m = ajuster(ctx, `[${t.mot}]`, sMot, 880, 1, `${quoi} (mot)`);
  const sCons: Style = { police: "gras", taille: 38 };
  const n = consigne ? ajuster(ctx, t.nature, sCons, 900, 1, `${quoi} (consigne)`) : ajuster(ctx, t.nature.toLocaleUpperCase(langue), sNat, 900, 1, `${quoi} (nature)`);
  const d = ajuster(ctx, t.def, sDef, 840, 5, `${quoi} (définition)`);
  const c = ajuster(ctx, t.cit, sCit, 760, 3, `${quoi} (citation)`);
  const kd = d.k, kc = c.k;
  // Les lignes de base, depuis celle du mot (0).
  const bNat = consigne ? -130 : 78;
  const bDef = consigne ? 115 : bNat + 87;
  const bCit = bDef + (d.lignes.length - 1) * 65 * kd + 74;
  const fin = bCit + (c.lignes.length - 1) * 46.5 * kc;
  const haut = consigne ? bNat - METRIQUES.gras.asc * sCons.taille * n.k : -BANDEAU_MOT.haut * sMot.taille * m.k;
  const base = Math.round(670 - (haut + fin) / 2);
  if (base + haut < 190 || base + fin > H - 80) throw new Error(`${quoi} : trop de texte pour sa slide : raccourcis la définition ou la citation`);
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.3)";
  ctx.shadowBlur = 8;
  ecrireLigne(ctx, m.lignes[0], { ...sMot, taille: sMot.taille * m.k }, 540, base, BLANC, BANDEAU_MOT);
  if (consigne) ecrireLigne(ctx, n.lignes[0], { ...sCons, taille: sCons.taille * n.k }, 540, base + bNat, BLANC);
  else ecrireLigne(ctx, n.lignes[0], { ...sNat, taille: sNat.taille * n.k }, 540, base + bNat, "#F2EFEA");
  d.lignes.forEach((l, i) => ecrireLigne(ctx, l, { ...sDef, taille: sDef.taille * kd }, 540, base + bDef + i * 65 * kd, BLANC, BANDEAU_DEF));
  c.lignes.forEach((l, i) => ecrireLigne(ctx, l, { ...sCit, taille: sCit.taille * kc }, 540, base + bCit + i * 46.5 * kc, "#F4F2EE"));
  ctx.restore();
}

// ——— Son format « pique » ———

/** Son corail (bandeau de la couverture), mesuré sur sa slide. */
const CORAIL = "#F76540";
/** Sa pique : Montserrat ExtraBold blanc 76 px, pas de 81, coupée à 760 px, centrée, dernière ligne sur `y` (1035). */
function pique(ctx: SKRSContext2D, t: TextePique, y: number, quoi: string, avecNote = false) {
  const s: Style = { police: "extra", taille: 76 };
  const { lignes, k } = ajuster(ctx, t.texte, s, 760, 5, quoi);
  const st = { ...s, taille: s.taille * k };
  const pas = 81 * k;
  const b0 = y - (lignes.length - 1) * pas;
  if (b0 - METRIQUES.extra.asc * st.taille < 200) throw new Error(`${quoi} : la pique monte trop haut : baisse \`y\` ou raccourcis-la`);
  if (y + METRIQUES.extra.desc * st.taille > H - 40) throw new Error(`${quoi} : la pique descend trop bas`);
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.55)";
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 2;
  lignes.forEach((l, i) => ecrireLigne(ctx, l, st, 540, b0 + i * pas, BLANC, BANDEAU_PIQUE));
  if (avecNote) {
    if (!t.note) throw new Error(`${quoi} : pas de note`);
    const sN: Style = { police: "gras", taille: 35 };
    const n = ajuster(ctx, t.note, sN, 880, 4, `${quoi} (note)`);
    const pn = 41 * n.k;
    const n0 = y + 62;
    if (n0 + (n.lignes.length - 1) * pn > H - 50) throw new Error(`${quoi} : la note descend trop bas : remonte \`y\``);
    n.lignes.forEach((l, i) => ecrireLigne(ctx, l, { ...sN, taille: sN.taille * n.k }, 540, n0 + i * pn, BLANC));
  }
  ctx.restore();
}
/** Le bandeau bleu du mot rare dans sa pique (mesuré sur sa variante « manager »). */
const BANDEAU_PIQUE: Bandeau = { haut: 0.95, bas: 0.29, cote: 0.12 };

// ——— Son format « traduction » ———

/** Une étiquette : bandeau aux coins de 10, 70 px de haut dès `haut`, Montserrat ExtraBold 44 px blanc, 31 px de part et d'autre. */
function etiquetteCouleur(ctx: SKRSContext2D, texte: string, haut: number, fond: string, quoi: string) {
  let k = 1;
  const s = (): Style => ({ police: "extra", taille: 44 * k, espacement: 0.02 });
  while (mesure(ctx, texte, s()) > 940 && k > 0.7) k -= 0.02;
  if (mesure(ctx, texte, s()) > 940) throw new Error(`${quoi} : étiquette « ${texte} » trop longue`);
  const w = mesure(ctx, texte, s()) + 62;
  rectArrondi(ctx, 540 - w / 2, haut, w, 70, 10);
  ctx.fillStyle = fond;
  ctx.fill();
  regler(ctx, s());
  ctx.fillStyle = BLANC;
  ctx.textAlign = "center";
  ctx.fillText(texte, 540, haut + 50);
  ctx.letterSpacing = "0px";
  ctx.textAlign = "left";
}
/**
 * Sa slide de traduction (mesurée sur ses slides, 1080 × 1350) : étiquette
 * rouge (70 px) ; la phrase TikTok 81 px sous son haut (Montserrat ExtraBold
 * 56 px, pas de 58, avec son ombre cyan et rouge) ; la flèche ; l'étiquette
 * bleue 115 px sous la phrase ; le bloc bleu foncé 28 px dessous (Cormorant
 * Garamond 500, 82 px, pas de 80, 62 px de part et d'autre) ; la note 62 px
 * sous le bloc (Montserrat Bold 35 px, pas de 46). Le groupe est centré sur 673.
 */
function traduction(ctx: SKRSContext2D, t: TexteTraduction, quoi: string) {
  const sT: Style = { police: "extra", taille: 56 };
  const sM: Style = { police: "titre", taille: 82 };
  const sN: Style = { police: "gras", taille: 35 };
  const ti = ajuster(ctx, t.tiktok, sT, 900, 2, `${quoi} (TikTok)`);
  const mo = ajuster(ctx, t.moliere, sM, 820, 2, `${quoi} (classique)`);
  const no = ajuster(ctx, t.note, sN, 900, 4, `${quoi} (note)`);
  const pT = 58 * ti.k, pM = 80 * mo.k, pN = 46 * no.k;
  // Les hauteurs, depuis le haut de l'étiquette rouge (0).
  const bT = 151 - 70 + 70;
  const finT = bT + (ti.lignes.length - 1) * pT;
  const fleche = finT + 52;
  const hautBleu = finT + 115;
  const hautBloc = hautBleu + 98;
  const hBloc = 117 + (mo.lignes.length - 1) * pM;
  const bN = hautBloc + hBloc + 62;
  const fin = bN + (no.lignes.length - 1) * pN + METRIQUES.gras.desc * sN.taille;
  const y0 = Math.round(673 - fin / 2);
  if (y0 < 170 || y0 + fin > H - 60) throw new Error(`${quoi} : trop de texte pour sa slide`);
  etiquetteCouleur(ctx, t.haut, y0, "#FB2C58", `${quoi} (étiquette rouge)`);
  ti.lignes.forEach((l, i) => {
    const st = { ...sT, taille: sT.taille * ti.k };
    const b = y0 + bT + i * pT;
    ecrireLigne(ctx, l, st, 537, b - 2, "#25F4EE");
    ecrireLigne(ctx, l, st, 543, b + 2, "#FE2C55");
    ecrireLigne(ctx, l, st, 540, b, BLANC);
  });
  // La flèche.
  ctx.save();
  ctx.strokeStyle = BLANC;
  ctx.fillStyle = BLANC;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(540, y0 + fleche - 12);
  ctx.lineTo(540, y0 + fleche + 6);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(530, y0 + fleche + 2);
  ctx.lineTo(550, y0 + fleche + 2);
  ctx.lineTo(540, y0 + fleche + 13);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  etiquetteCouleur(ctx, t.bas, y0 + hautBleu, "#2462E6", `${quoi} (étiquette bleue)`);
  const stM = { ...sM, taille: sM.taille * mo.k };
  const wM = Math.max(...mo.lignes.map((l) => mesure(ctx, chaine(l), stM))) + 124;
  ctx.fillStyle = BLEU;
  ctx.fillRect(Math.round(540 - wM / 2), y0 + hautBloc, Math.round(wM), Math.round(hBloc));
  mo.lignes.forEach((l, i) => ecrireLigne(ctx, l, stM, 540, y0 + hautBloc + 80 + i * pM, "#FBF8F3"));
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.5)";
  ctx.shadowBlur = 10;
  no.lignes.forEach((l, i) => ecrireLigne(ctx, l, { ...sN, taille: sN.taille * no.k }, 540, y0 + bN + i * pN, BLANC));
  ctx.restore();
}

// ——— Sa carte « collage » ———

/** Un tirage pseudo-aléatoire fixe (le même mot donne toujours le même collage). */
function hasard(graine: string) {
  let h = 2166136261;
  for (const c of graine) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}
/** Son mot en lettres découpées : une tuile par lettre (un morceau du tableau du fond), sa lettre dans une police au hasard, noire sur clair, blanche sur sombre. Centré, ligne 557, 560 px au plus. */
function motCollage(ctx: SKRSContext2D, mot: string, img: Image, quoi: string) {
  const r = hasard(mot);
  const polices: Police[] = ["titre", "extra", "texte", "italiqueGras", "marque", "gras"];
  const lettres = [...mot].map((c) => ({ c, police: polices[Math.floor(r() * polices.length)], dy: (r() - 0.5) * 14, rot: (r() - 0.5) * 0.12, sx: r(), sy: r(), clair: r() < 0.6, k: 0.92 + r() * 0.16 }));
  const largeur = (t: number) => lettres.reduce((a, l) => a + (l.c === " " ? t * 0.3 : mesure(ctx, l.c, { police: l.police, taille: t * l.k }) + t * 0.16), 0);
  let t = 112;
  while (largeur(t) > 560 && t > 50) t -= 2;
  if (largeur(t) > 560) throw new Error(`${quoi} (mot) : « ${mot} » trop long pour son collage`);
  let x = 540 - largeur(t) / 2;
  for (const l of lettres) {
    if (l.c === " ") { x += t * 0.3; continue; }
    const st: Style = { police: l.police, taille: t * l.k };
    const w = mesure(ctx, l.c, st) + t * 0.16;
    const h = t * 1.08;
    ctx.save();
    ctx.translate(x + w / 2, 557 - t * 0.36 + l.dy);
    ctx.rotate(l.rot);
    // La tuile : un morceau du tableau, désaturé.
    const tw = img.width * 0.12, th = (tw * h) / w;
    const c = createCanvas(Math.ceil(w), Math.ceil(h));
    const cx = c.getContext("2d");
    cx.drawImage(img, l.sx * (img.width - tw), l.sy * (img.height - th), tw, th, 0, 0, w, h);
    const d = cx.getImageData(0, 0, c.width, c.height);
    for (let i = 0; i < d.data.length; i += 4) {
      const g = 0.299 * d.data[i] + 0.587 * d.data[i + 1] + 0.114 * d.data[i + 2];
      for (let j = 0; j < 3; j++) {
        const v = g + 0.35 * (d.data[i + j] - g);
        d.data[i + j] = l.clair ? 150 + v * 0.42 : 20 + v * 0.35;
      }
    }
    cx.putImageData(d, 0, 0);
    ctx.shadowColor = "rgba(0,0,0,0.25)";
    ctx.shadowBlur = 4;
    ctx.drawImage(c, -w / 2, -h / 2);
    ctx.shadowColor = "transparent";
    regler(ctx, st);
    ctx.fillStyle = l.clair ? "#1A1714" : "#F6F1E8";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(l.c, 0, 2);
    ctx.letterSpacing = "0px";
    ctx.restore();
    x += w;
  }
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
}
/** Sa couverture « boîtes » : capitales en Montserrat ExtraBold 62 px noires, chaque ligne sur sa boîte blanche (pas de 72), la dernière sur `y`. */
function couvertureBoites(ctx: SKRSContext2D, t: TexteCouverture, derniere: number, quoi: string) {
  const s: Style = { police: "extra", taille: 62 };
  const lignes = t.titre.split("\n");
  let k = 1;
  while (Math.max(...lignes.map((l) => mesure(ctx, l, { ...s, taille: s.taille * k }))) > 940 && k > 0.7) k -= 0.02;
  const st = { ...s, taille: s.taille * k };
  if (Math.max(...lignes.map((l) => mesure(ctx, l, st))) > 940) throw new Error(`${quoi} : titre trop long`);
  lignes.forEach((l, i) => {
    const b = derniere - (lignes.length - 1 - i) * 72 * k;
    const w = mesure(ctx, l, st);
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(Math.round(540 - w / 2 - 12), Math.round(b - 54 * k), Math.round(w + 24), Math.round(70 * k));
    regler(ctx, st);
    ctx.fillStyle = "#111111";
    ctx.textAlign = "center";
    ctx.fillText(l, 540, b);
    ctx.letterSpacing = "0px";
  });
  ctx.textAlign = "left";
}

// ——— Son format « carte » ———

/** Son label « MOT » en haut de la carte, dans la langue. */
export const ETIQUETTE: Record<string, string> = { en: "WORD", tr: "KELİME", hu: "SZÓ", "pt-BR": "PALAVRA", sr: "REČ", it: "PAROLA", pl: "SŁOWO", fr: "MOT" };
/** Son étiquette « MOT N° x » au-dessus de ses cartes en 3:4, dans la langue. */
export const NUMERO: Record<string, (n: number) => string> = {
  en: (n) => `WORD NO. ${n}`, tr: (n) => `KELİME NO. ${n}`, hu: (n) => `${n}. SZÓ`, "pt-BR": (n) => `PALAVRA Nº ${n}`,
  sr: (n) => `REČ BR. ${n}`, it: (n) => `PAROLA N. ${n}`, pl: (n) => `SŁOWO NR ${n}`, fr: (n) => `MOT N° ${n}`,
};
/** Son étiquette : bandeau bleu aux coins de 10, 72 px de haut en 35, Montserrat ExtraBold 46 px blanc, centrée. */
function numeroCarte(ctx: SKRSContext2D, texte: string) {
  const s: Style = { police: "extra", taille: 46, espacement: 0.02 };
  const w = mesure(ctx, texte, s) + 62;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.3)";
  ctx.shadowBlur = 10;
  rectArrondi(ctx, 540 - w / 2, 35, w, 72, 10);
  ctx.fillStyle = BLEU;
  ctx.fill();
  ctx.restore();
  regler(ctx, s);
  ctx.fillStyle = BLANC;
  ctx.textAlign = "center";
  ctx.fillText(texte, 540, 88);
  ctx.letterSpacing = "0px";
}
/** Les couleurs des lettres de son mot (relevées lettre à lettre sur ses cartes), dans l'ordre. */
const LETTRES = ["#1A2E6B", "#6E9BC8", "#D2823E", "#7E5DA6", "#4F8A55", "#D2823E", "#C8606A", "#4F8A55"];
/** Écrit une ligne dont les passages entre crochets prennent un autre style ; `x` = début (gauche) ou centre. */
function ecrireRiche(ctx: SKRSContext2D, l: Ligne, s: Style, sFort: Style, x: number, centre: boolean, base: number, couleur: string, couleurFort: string) {
  const ms = morceaux(l);
  const larg = ms.map((m) => mesure(ctx, m.t, m.b ? sFort : s));
  let cx = centre ? x - larg.reduce((a, b) => a + b, 0) / 2 : x;
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ms.forEach((m, i) => {
    regler(ctx, m.b ? sFort : s);
    ctx.fillStyle = m.b ? couleurFort : couleur;
    ctx.fillText(m.t, cx, base);
    cx += larg[i];
  });
  ctx.letterSpacing = "0px";
}
/**
 * Sa carte (mesurée sur ses slides, 1080 × 1350) : 690 × 1038 en (195, 284),
 * coins de 48, liseré bleu de 13 px, fond #F8F5EE, ombre portée ; « MOT » en
 * Montserrat 600 (23 px, espacé de 0,2 em) en (254, 381) ; sa pastille bleue
 * (rayon 35) au centre (793, 374) ; le mot en Cormorant Garamond 500 (143 px
 * au plus, 580 px de large au plus) centré, ligne 557 ; la nature en Nunito
 * italique doré (30 px) en (257, 793) ; la définition en Nunito 400 (38 px,
 * pas de 52, 566 px) dès 851 ; la citation en Nunito italique (32 px, pas de
 * 47, 520 px) centrée, 97 px sous la définition.
 */
function carte(ctx: SKRSContext2D, t: TexteMot, langue: string, quoi: string, collage?: Image) {
  const X = 195, Y = 284, W = 690, Hc = 1038;
  ctx.save();
  ctx.shadowColor = "rgba(20,14,8,0.45)";
  ctx.shadowBlur = 48;
  ctx.shadowOffsetY = 12;
  rectArrondi(ctx, X, Y, W, Hc, 48);
  ctx.fillStyle = BLEU;
  ctx.fill();
  ctx.restore();
  rectArrondi(ctx, X + 13, Y + 13, W - 26, Hc - 26, 36);
  ctx.fillStyle = "#F8F5EE";
  ctx.fill();
  // « MOT ».
  ctx.fillStyle = "#1C1914";
  regler(ctx, { police: "semi", taille: 23, espacement: 0.2 });
  ctx.textAlign = "left";
  const etiquette = ETIQUETTE[langue];
  if (!etiquette) throw new Error(`${langue} : pas de label « MOT » (ETIQUETTE de slides.ts)`);
  ctx.fillText(etiquette, 254, 381);
  ctx.letterSpacing = "0px";
  // Sa pastille : un livre ouvert blanc sur un rond bleu.
  ctx.beginPath();
  ctx.arc(793, 374, 35, 0, Math.PI * 2);
  ctx.fillStyle = BLEU;
  ctx.fill();
  ctx.save();
  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = 3.2;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(793, 364); ctx.quadraticCurveTo(785, 359, 777, 361); ctx.lineTo(777, 387); ctx.quadraticCurveTo(785, 385, 793, 390); ctx.closePath();
  ctx.moveTo(793, 364); ctx.quadraticCurveTo(801, 359, 809, 361); ctx.lineTo(809, 387); ctx.quadraticCurveTo(801, 385, 793, 390); ctx.closePath();
  ctx.stroke();
  ctx.restore();
  if (collage) {
    motCollage(ctx, t.mot, collage, quoi);
  } else {
  // Le mot, lettre à lettre, en couleurs, resserré comme le sien (85 % de la chasse).
  const SERRE = 0.85;
  if (t.mot.includes("[") || t.mot.includes("\n")) throw new Error(`${quoi} (mot) : pas de crochets ni de retour dans le mot`);
  let k = 1;
  const sM = (): Style => ({ police: "titre", taille: 143 * k });
  while (mesure(ctx, t.mot, sM()) * SERRE > 580 && k > 0.55) k -= 0.01;
  if (mesure(ctx, t.mot, sM()) * SERRE > 580) throw new Error(`${quoi} (mot) : « ${t.mot} » trop long pour sa carte`);
  regler(ctx, sM());
  ctx.save();
  ctx.translate(540, 557);
  ctx.scale(SERRE, 1);
  let x = -mesure(ctx, t.mot, sM()) / 2;
  let i = 0;
  for (const c of t.mot) {
    ctx.fillStyle = LETTRES[i % LETTRES.length];
    ctx.fillText(c, x, 0);
    x += ctx.measureText(c).width;
    if (c !== " ") i++;
  }
  ctx.restore();
  }
  // La nature.
  const sN: Style = { police: "italique", taille: 30 };
  if (mesure(ctx, t.nature, sN) > 566) throw new Error(`${quoi} (nature) : trop longue`);
  regler(ctx, sN);
  ctx.fillStyle = "#7A6320";
  ctx.fillText(t.nature, 257, 793);
  // La définition, à gauche.
  const sD: Style = { police: "texte", taille: 38 };
  const d = couper(ctx, t.def, sD, 566);
  if (d.length > 5) throw new Error(`${quoi} (définition) : plus de 5 lignes : raccourcis-la`);
  d.forEach((l, j) => ecrireRiche(ctx, l, sD, sD, 257, false, 851 + j * 52, "#1F1C17", "#1F1C17"));
  // La citation, centrée, équilibrée comme la sienne.
  const sC: Style = { police: "italique", taille: 32 };
  const sCf: Style = { police: "italiqueGras", taille: 32 };
  const c = ajuster(ctx, t.cit, { ...sC }, 520, 4, `${quoi} (citation)`);
  if (c.k < 1) throw new Error(`${quoi} (citation) : trop longue pour sa carte : raccourcis-la`);
  const b0 = 851 + (d.length - 1) * 52 + 97;
  if (b0 + (c.lignes.length - 1) * 47 > Y + Hc - 70) throw new Error(`${quoi} : trop de texte pour sa carte`);
  c.lignes.forEach((l, j) => ecrireRiche(ctx, l, sC, sCf, 540, true, b0 + j * 47, "#3D3A35", "#1F1C17"));
  // Son point gris en bas à droite de la carte.
  ctx.beginPath();
  ctx.arc(X + W - 60, Y + Hc - 52, 5, 0, Math.PI * 2);
  ctx.fillStyle = "#B9B4AB";
  ctx.fill();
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
async function app(ctx: SKRSContext2D, t: TexteApp, langue: string, quoi: string, serree = false, dispo = false) {
  if (serree) return appSerree(ctx, t, langue, quoi);
  if (dispo) return appDispo(ctx, t, langue, quoi);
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

/**
 * Sa pub du format « carte » (« Tu veux découvrir plus de cartes ? »,
 * « Alors, combien sur 5 ? ») : l'icône (128 px en 113) ; le titre en
 * Cormorant Garamond 500 (100,5 px, pas de 100, dernière ligne sur 475) ; le
 * bouton crème juste dessous (97 px en 538, texte ligne 604) ; le texte en
 * Nunito 800 (40,2 px, pas de 52) dès 707 ; un badge App Store au milieu de la
 * place de ses deux badges (880 à 1195).
 */
async function appSerree(ctx: SKRSContext2D, t: TexteApp, langue: string, quoi: string) {
  degrade(ctx);
  await icone(ctx, 476, 113, 128);
  ctx.save();
  const sT: Style = { police: "titre", taille: 100.5 };
  const ti = ajuster(ctx, t.titre, sT, 860, 2, `${quoi} (titre)`);
  const pas = 100 * ti.k;
  ti.lignes.forEach((l, i) => ecrireLigne(ctx, l, { ...sT, taille: sT.taille * ti.k }, 540, 475 - (ti.lignes.length - 1 - i) * pas, "#F8F6F2"));
  const sB: Style = { police: "extra", taille: 60.2 };
  const bo = ajuster(ctx, t.bouton, sB, 900, 1, `${quoi} (bouton)`);
  const tb = { ...sB, taille: sB.taille * bo.k };
  const wb = mesure(ctx, chaine(bo.lignes[0]), tb) + 64;
  rectArrondi(ctx, 540 - wb / 2, 538, wb, 97, 6);
  ctx.fillStyle = "#FCF6F1";
  ctx.fill();
  ecrireLigne(ctx, bo.lignes[0], tb, 540, 604, BLEU);
  const sC: Style = { police: "nunito", taille: 40.2 };
  const co = ajuster(ctx, t.corps, sC, 620, 4, `${quoi} (texte)`);
  co.lignes.forEach((l, i) => ecrireLigne(ctx, l, { ...sC, taille: sC.taille * co.k }, 540, 707 + i * 52 * co.k, "#F5F6F4"));
  const finCorps = 707 + (co.lignes.length - 1) * 52 * co.k;
  ctx.restore();
  const yBadge = Math.max(966, Math.round(finCorps + 90));
  if (yBadge + 143 > H - 20) throw new Error(`${quoi} : le texte pousse le badge hors de la slide : raccourcis-le`);
  await badge(ctx, yBadge, langue);
}

/**
 * Sa pub du format « pique » (« Swann est disponible ») : l'icône (128 px en
 * 216) ; le titre en Cormorant Garamond 500 (100,5 px) sur la ligne 505 ; le
 * texte en Nunito 800 (40,2 px, pas de 52) dès 620 ; un badge App Store au
 * milieu de la place de ses deux badges (dès 850).
 */
async function appDispo(ctx: SKRSContext2D, t: TexteApp, langue: string, quoi: string) {
  degrade(ctx);
  await icone(ctx, 476, 216, 128);
  ctx.save();
  const sT: Style = { police: "titre", taille: 100.5 };
  const ti = ajuster(ctx, t.titre, sT, 900, 2, `${quoi} (titre)`);
  const pas = 100 * ti.k;
  ti.lignes.forEach((l, i) => ecrireLigne(ctx, l, { ...sT, taille: sT.taille * ti.k }, 540, 505 - (ti.lignes.length - 1 - i) * pas, "#F8F6F2"));
  const sC: Style = { police: "nunito", taille: 40.2 };
  const co = ajuster(ctx, t.corps, sC, 720, 3, `${quoi} (texte)`);
  co.lignes.forEach((l, i) => ecrireLigne(ctx, l, { ...sC, taille: sC.taille * co.k }, 540, 620 + i * 52 * co.k, "#F5F6F4"));
  const finCorps = 620 + (co.lignes.length - 1) * 52 * co.k;
  ctx.restore();
  await badge(ctx, Math.max(850, Math.round(finCorps + 110)), langue);
}

/** Rend une slide dans une langue : JPEG 1080 × 1350, sans métadonnées. */
export async function rendreSlide(post: Post, s: Slide, langue: string, qualite = 92): Promise<Buffer> {
  const c = createCanvas(L, H);
  const ctx = c.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  const quoi = `${post.id} ${langue} slide ${post.slides.indexOf(s) + 1}`;
  const t = textes(s, langue);
  if (s.type === "app") {
    await app(ctx, t as TexteApp, langue, quoi, s.mise === "serree", s.mise === "dispo");
  } else {
    if (!s.fond) throw new Error(`${quoi} : pas de fond`);
    const f = join(RACINE, s.fond);
    if (!existsSync(f)) throw new Error(`${quoi} : fond ${s.fond} manquant (npm run fond)`);
    const img = await loadImage(readFileSync(f));
    if (img.width !== L || img.height !== H) throw new Error(`${s.fond} : ${img.width} × ${img.height}, pas ${L} × ${H} (npm run fond)`);
    ctx.drawImage(img, 0, 0);
    if (s.traitement === "couleur") {
      /* le tableau tel quel (ses fonds de couleur) */
    } else if (s.type === "carte" || s.traitement === "clair") clair(ctx);
    else if (s.traitement === "sombre") sombre(ctx);
    else if (s.type !== "pique") sepia(ctx);
    // Sa grande carte recouvre sa marque : chez elle, elle n'y est pas.
    if (!s.grande) await marque(ctx);
    if (s.type === "couverture" && s.boites) couvertureBoites(ctx, t as TexteCouverture, s.y ?? 1000, quoi);
    else if (s.type === "couverture") {
      couverture(ctx, t as TexteCouverture, quoi, s.bandeau === "corail" ? CORAIL : BLEU, !!s.haut, s.y ?? 1188);
      if (s.etiquettes) etiquettes(ctx, ((t as { etiquettes?: string[] }).etiquettes ?? []), s.etiquettes, quoi);
    } else if (s.type === "pique") pique(ctx, t as TextePique, s.y ?? 1035, quoi, !!s.avecNote);
    else if (s.type === "traduction") {
      traduction(ctx, t as unknown as TexteTraduction, quoi);
      if (s.etiquettes) etiquettes(ctx, ((t as { etiquettes?: string[] }).etiquettes ?? []), s.etiquettes, quoi);
    }
    else if (s.type === "carte" && H === 1440) {
      // Sa carte en 3:4 : la même carte, agrandie (780 px de large), centrée sur 827, inclinée ; son numéro au-dessus.
      ctx.save();
      ctx.translate(540, 827);
      ctx.rotate(((s.inclinaison ?? 0) * Math.PI) / 180);
      ctx.scale(1.13, 1.13);
      ctx.translate(-540, -803);
      carte(ctx, t as TexteMot, langue, quoi);
      ctx.restore();
      if (s.numero) numeroCarte(ctx, NUMERO[langue](s.numero));
    } else if (s.type === "carte" && s.grande) {
      // Sa carte « collage » : agrandie à 850 px, centrée sur 668.
      ctx.save();
      ctx.translate(540, 668);
      ctx.scale(1.23, 1.23);
      ctx.translate(-540, -803);
      carte(ctx, t as TexteMot, langue, quoi, s.collage ? img : undefined);
      ctx.restore();
    } else if (s.type === "carte") carte(ctx, t as TexteMot, langue, quoi);
    else mot(ctx, t as TexteMot, langue, quoi, !!s.consigne);
  }
  return retirerMetadonnees(c.toBuffer("image/jpeg", qualite));
}
