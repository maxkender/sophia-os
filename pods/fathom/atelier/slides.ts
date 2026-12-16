// Un remake (posts/<id>.json) et le rendu de ses slides :
// - la couverture : le titre en affiche (chiffre et mots en bronze) et notre
//   statue libre de droits à la place de leur figurine ;
// - les étapes : un titre géant, puis une VRAIE vidéo YouTube, ou la carte
//   d'UnSwipe quand l'étape s'y prête ;
// - la slide de l'appli Sophia, à la place de leur slide Fathomly.

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { COULEUR, type Ctx, ecartAccents, H, icone, L, type LigneTitre, lignesCentrees, mesurerTitre, titreAffiche, titreGeant } from "./dessin.ts";
import { retirerMetadonnees } from "./metadonnees.ts";
import { POLICE } from "./polices.ts";
import { carteYoutube, hauteurCarte, type Video } from "./youtube.ts";

export const RACINE = join(import.meta.dirname, "..");

/** Nos deux applis : leur icône (App Store, 1 024 px) et la couleur de leur nom sur une carte. */
export const APPLIS = {
  sophia: { icone: "assets/applis/sophia.jpg", couleur: "#e07aa6" },
  unswipe: { icone: "assets/applis/unswipe.jpg", couleur: "#5b6cf0" },
} as const;
export type Appli = keyof typeof APPLIS;

export type ContenuCouverture = { lignes: LigneTitre[] };
/** La carte d'une appli dans une étape (comme les cartes de ses posts « 5 apps »). */
export type CarteAppli = { nom: string; texte: string[] };
export type ContenuEtape = {
  /** Le titre géant, une entrée par ligne. */
  titre: LigneTitre[];
  /**
   * Titre « en affiche », comme ses « 10/10 Skills » : chaque ligne remplit
   * seule la largeur, sous sa hauteur de capitale maximale (une entrée par
   * ligne ; une petite valeur fait la ligne d'appoint, « HOW TO »).
   */
  tailles?: number[];
  /**
   * Titre en bandeau, comme ses « 10/10 Skills To Learn Before You Are 25 » :
   * une seule ligne en haut (Inter Black, capitale de 59 px), la carte dessous
   * à hauteur fixe.
   */
  bandeau?: boolean;
  /** La vraie vidéo YouTube (`npm run youtube`)… */
  video?: Video;
  /** … ou la carte de l'appli de l'étape (`app` de la slide). */
  carte?: CarteAppli;
  /**
   * La ligne sous la carte, comme les siennes (« 2–3 hours to learn. », « reason clearly, argue well… »).
   * Une ligne peut mêler des couleurs (`[{ t, couleur }]`), comme ses légendes à mots jaunes.
   */
  sous?: LigneTitre[];
  /** `sous` dans la police des titres (Anton), casse gardée, comme ses « it changes your face, energy and mood » (15/12). */
  sousTitre?: boolean;
  /**
   * Le chiffre géant sous la carte, comme ses « 60 HOURS » rouges ou « 7 HOURS. » (16/12) :
   * une entrée par ligne, `grandTailles` la hauteur de capitale maximale de chacune (300 par défaut).
   */
  grand?: LigneTitre[];
  grandTailles?: number[];
  /**
   * Étape sans vidéo (02/12, décision d'Adrien) : quand ni vidéo native ni
   * vidéo anglaise sous-titrée ne convient. Le titre, `texte` (une ou deux
   * phrases) et `sous` (le temps qu'il faut), sans carte. Au plus 2 par post.
   */
  sansVideo?: boolean;
  texte?: string[];
};
/** La slide de l'appli (Sophia) : son nom, la ligne en dessous, l'icône et sa phrase. */
export type ContenuApp = { nom: string; sous: string; texte: string[] };

export type Slide = {
  type: "couverture" | "etape" | "app";
  /** L'appli montrée : `sophia` sur LA slide de l'appli (une seule), `unswipe` sur une étape. */
  app?: Appli;
  /** La statue de la couverture (chemin depuis le dossier du pod). */
  statue?: string;
  [langue: string]: unknown;
};

export type Post = {
  id: string;
  /** Le post refait : url, vues, date, accroche. */
  source: { url: string; vues: number; publie_le?: string; accroche: string };
  /** L'accroche, lue par l'OS comme le hook. */
  titre: Record<string, string>;
  /** La légende TikTok, 3 ou 4 hashtags. */
  legendes: Record<string, string>;
  musique: { titre: string; url: string };
  notes?: string;
  slides: Slide[];  /**
   * BLEO (pods/ROUTINE.md §5) : « declinaison » d'une famille de la boîte
   * (`npm run boite`, avec `parent_contenu_id`) ou « full_test » (une accroche
   * neuve, déposée sans le post modèle). Absent : le remake d'un post du compte modèle.
   */
  type_bleo?: "full_test" | "declinaison";
  remake_de?: string;
  parent_contenu_id?: string;
};

export function lirePost(id: string): Post {
  return JSON.parse(readFileSync(join(RACINE, "posts", `${id}.json`), "utf8")) as Post;
}

export function contenu<T>(s: Slide, langue: string): T {
  return s[langue] as T;
}

/** Les langues où le titre, la légende et chaque slide sont écrits. */
export function languesCompletes(post: Post): string[] {
  return Object.keys(post.titre).filter((l) => post.legendes[l] && post.slides.every((s) => s[l]));
}

/**
 * La slide Sophia, que l'OS marque `position_sophia` : une étape au milieu du
 * deck avec la carte Sophia, comme la carte UnSwipe (décision du 23/10), ou
 * l'ancienne slide de fin (`type: "app"`).
 */
export const estSlideSophia = (s: Slide) => s.app === "sophia" && (s.type === "etape" || s.type === "app");

/**
 * Les zones que TikTok couvre sur un diaporama : les onglets en haut, la
 * légende en bas. La couverture garde son titre et le corps de la statue
 * entre les deux.
 */
const HAUT_LIBRE = 250;
const BAS_LIBRE = H - 170;

async function couverture(ctx: ReturnType<ReturnType<typeof createCanvas>["getContext"]>, s: Slide, c: ContenuCouverture) {
  const bas = titreAffiche(ctx, c.lignes, { y: HAUT_LIBRE, largeur: 960, capMax: 236, interligne: 0.14 });
  if (!s.statue) return;
  const img = await loadImage(join(RACINE, s.statue));
  const hDispo = BAS_LIBRE - bas - 80;
  const k = Math.min(hDispo / img.height, 900 / img.width);
  const l = img.width * k;
  const h = img.height * k;
  const x = (L - l) / 2;
  const y = BAS_LIBRE - h;
  // Une ombre douce sous le socle, pour poser la statue sur le blanc.
  ctx.save();
  const g = ctx.createRadialGradient(L / 2, y + h - 6, 10, L / 2, y + h - 6, l * 0.55);
  g.addColorStop(0, "rgba(0,0,0,0.20)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.scale(1, 0.12);
  ctx.fillRect(0, (y + h - 6) / 0.12 - l * 0.55, L, l * 1.1);
  ctx.restore();
  ctx.drawImage(img, x, y, l, h);
}

/** La ligne sous la carte (« 2–3 hours to learn. ») : Inter SemiBold 54 px, 74 px sous la carte, relevée sur ses slides. */
const SOUS = { taille: 54, pas: 70, ecart: 74 };
/** Le texte d'une étape sans vidéo, un peu plus grand que la ligne du temps. */
const TEXTE_SANS_VIDEO = { taille: 60, pas: 80 };
/** `sous` en Anton (`sousTitre`) : relevé sur ses légendes à mots jaunes. */
const SOUS_TITRE = { taille: 74, pas: 92 };
/** Le chiffre géant (`grand`) : 60 px sous la carte, 30 px entre ses lignes, 920 px de large au plus. */
const GRAND = { ecart: 60, entre: 30, largeur: 920 };

const texteLigne = (l: LigneTitre) => (typeof l === "string" ? l : l.map((m) => (typeof m === "string" ? m : m.t)).join(""));

/** Lignes centrées qui gardent leur casse, chaque morceau dans sa couleur ; renvoie le bas de la dernière. */
function lignesRiches(ctx: Ctx, lignes: LigneTitre[], o: { y: number; police: string; taille: number; pas: number; largeurMax: number }) {
  ctx.save();
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  let base = o.y;
  for (const ligne of lignes) {
    const ms = (typeof ligne === "string" ? [ligne] : ligne).map((m) => (typeof m === "string" ? { t: m } : m));
    ctx.font = `${o.taille}px "${o.police}"`;
    const l = ms.reduce((t, m) => t + ctx.measureText(m.t).width, 0);
    const k = Math.min(1, o.largeurMax / l);
    ctx.font = `${o.taille * k}px "${o.police}"`;
    let x = (L - l * k) / 2;
    for (const m of ms) {
      ctx.fillStyle = (m as { couleur?: string }).couleur ?? COULEUR.texte;
      ctx.fillText(m.t, x, base);
      x += ctx.measureText(m.t).width;
    }
    base += o.pas;
  }
  ctx.restore();
  return base - o.pas;
}

function hauteurGrand(ctx: Ctx, c: ContenuEtape): number {
  if (!c.grand?.length) return 0;
  return c.grand.reduce((t, l, i) => t + mesurerTitre(ctx, [l], { largeur: GRAND.largeur, capMax: c.grandTailles?.[i] ?? 300 }).cap, GRAND.ecart + (c.grand.length - 1) * GRAND.entre);
}

/** Le chiffre géant puis la ligne de dessous, à partir du bas de la carte. */
function sousLaCarte(ctx: Ctx, c: ContenuEtape, bas: number) {
  if (c.grand?.length) {
    let y = bas + GRAND.ecart;
    c.grand.forEach((l, i) => {
      const r = titreGeant(ctx, [l], { y, largeur: GRAND.largeur, capMax: c.grandTailles?.[i] ?? 300 });
      bas = r.bas;
      y = r.bas + GRAND.entre;
    });
  }
  if (!c.sous?.length) return;
  const st = c.sousTitre ? SOUS_TITRE : SOUS;
  const ecart = c.grand?.length ? 50 : SOUS.ecart;
  if (!c.sousTitre && c.sous.every((l) => typeof l === "string")) {
    lignesCentrees(ctx, c.sous as string[], { y: bas + ecart + 44, police: POLICE.sous, taille: SOUS.taille, pas: SOUS.pas, couleur: COULEUR.texte, largeurMax: 980 });
    return;
  }
  lignesRiches(ctx, c.sous, { y: bas + ecart + 44 * (st.taille / SOUS.taille), police: c.sousTitre ? POLICE.titre : POLICE.sous, taille: st.taille, pas: st.pas, largeurMax: 980 });
}

/** Hauteur de la carte d'une appli : icône, nom, puis ses lignes de texte. */
const hauteurCarteAppli = (c: CarteAppli) => 380 + 64 + 118 + 50 + c.texte.length * 72;

/**
 * Le titre « en affiche » d'une étape (relevé sur ses « 10/10 Skills », 23/10) :
 * chaque ligne occupe 920 px au plus sous sa hauteur de capitale, 20 px entre
 * deux lignes. Sans `dessiner`, mesure seulement.
 */
function titreParLignes(ctx: Ctx, c: ContenuEtape, y: number, dessiner: boolean): number {
  let haut = y;
  let tailleAvant = 0;
  c.titre.forEach((ligne, i) => {
    const o = { largeur: 920, capMax: c.tailles![i] ?? 180 };
    const m = mesurerTitre(ctx, [ligne], o);
    if (i > 0) haut += ecartAccents(ctx, c.titre, i, m.taille, tailleAvant);
    if (dessiner) titreGeant(ctx, [ligne], { ...o, y: haut });
    tailleAvant = m.taille;
    haut += m.cap + 20;
  });
  return haut - 20;
}

/**
 * Le bandeau (relevé sur ses slides du 07/09) : capitales de 59 px de y 410 à
 * 469, 961 px de large au plus (resserré au-delà), la carte à y 585.
 */
const BANDEAU = { haut: 410, cap: 59, largeur: 961, carte: 585 };

function titreBandeau(ctx: Ctx, texte: string) {
  ctx.save();
  ctx.font = `100px "${POLICE.bandeau}"`;
  const capRef = ctx.measureText("H").actualBoundingBoxAscent;
  const taille = (100 * BANDEAU.cap) / capRef;
  ctx.font = `${taille}px "${POLICE.bandeau}"`;
  const t = texte.toUpperCase();
  const l = ctx.measureText(t).width;
  // Sa police est plus étroite qu'Inter Black : 88 % en largeur donne ses
  // proportions. Trop long : on resserre jusqu'à 78 %, puis on réduit la taille.
  const serre = Math.max(0.78, Math.min(0.88, BANDEAU.largeur / l));
  const reduit = Math.min(1, BANDEAU.largeur / (l * serre));
  ctx.translate(L / 2, BANDEAU.haut + BANDEAU.cap * reduit);
  ctx.scale(serre * reduit, reduit);
  ctx.fillStyle = COULEUR.noir;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(t, 0, 0);
  ctx.restore();
}

async function etape(ctx: Ctx, s: Slide, c: ContenuEtape) {
  if (c.bandeau) {
    titreBandeau(ctx, c.titre.map((ligne) => (typeof ligne === "string" ? ligne : ligne.map((m) => m.t).join(""))).join(" "));
    if (c.video) {
      await carteYoutube(ctx, c.video, BANDEAU.carte);
      return;
    }
    if (c.sansVideo) {
      const lignes = [...(c.texte ?? []), ...(c.sous ?? []).map(texteLigne)];
      lignesCentrees(ctx, lignes, { y: BANDEAU.carte + 200, police: POLICE.texte, taille: 58, pas: 80, couleur: COULEUR.texte, largeurMax: 960 });
      return;
    }
    if (!c.carte || !s.app) throw new Error("une étape montre une vidéo YouTube ou la carte de son appli (`app`)");
    const appli = APPLIS[s.app];
    icone(ctx, await loadImage(join(RACINE, appli.icone)), (L - 380) / 2, BANDEAU.carte + 40, 380);
    const n = titreGeant(ctx, [[{ t: c.carte.nom, couleur: appli.couleur }]], { y: BANDEAU.carte + 40 + 380 + 64, largeur: 900, capMax: 118 });
    lignesCentrees(ctx, c.carte.texte, { y: n.bas + 50 + 54, police: POLICE.texte, taille: 54, pas: 72, couleur: COULEUR.texte, largeurMax: 980 });
    return;
  }
  const optTitre = { largeur: 1040, capMax: 346 };
  const affiche = !!c.tailles?.length;
  const hTitre = affiche ? titreParLignes(ctx, c, 0, false) : mesurerTitre(ctx, c.titre, optTitre).hauteur;
  // Ses « 10/10 Skills » laissent 82 px entre le titre et la carte.
  const ecart = c.carte ? 70 : c.sansVideo ? 90 : affiche ? 82 : 17;
  const hCarte = c.carte ? hauteurCarteAppli(c.carte) : c.sansVideo ? (c.texte?.length ?? 0) * TEXTE_SANS_VIDEO.pas : hauteurCarte;
  const st = c.sousTitre ? SOUS_TITRE : SOUS;
  const hSous = (c.sous?.length ? (c.grand?.length ? 50 : SOUS.ecart) + c.sous.length * st.pas : 0) + hauteurGrand(ctx, c);
  const y0 = Math.round((H - (hTitre + ecart + hCarte + hSous)) / 2 + 24);
  const bas = affiche ? titreParLignes(ctx, c, y0, true) : titreGeant(ctx, c.titre, { ...optTitre, y: y0 }).bas;
  const yCarte = bas + ecart;
  if (c.video) {
    sousLaCarte(ctx, c, await carteYoutube(ctx, c.video, yCarte));
    return;
  }
  if (c.sansVideo) {
    const t = c.texte ?? [];
    if (t.length) lignesCentrees(ctx, t, { y: yCarte + 44, police: POLICE.texte, taille: TEXTE_SANS_VIDEO.taille, pas: TEXTE_SANS_VIDEO.pas, couleur: COULEUR.texte, largeurMax: 980 });
    if (c.sous?.length) lignesCentrees(ctx, c.sous.map(texteLigne), { y: yCarte + t.length * TEXTE_SANS_VIDEO.pas + SOUS.ecart + 44, police: POLICE.sous, taille: SOUS.taille, pas: SOUS.pas, couleur: COULEUR.texte, largeurMax: 980 });
    return;
  }
  if (!c.carte || !s.app) throw new Error("une étape montre une vidéo YouTube ou la carte de son appli (`app`)");
  const appli = APPLIS[s.app];
  icone(ctx, await loadImage(join(RACINE, appli.icone)), (L - 380) / 2, yCarte, 380);
  const n = titreGeant(ctx, [[{ t: c.carte.nom, couleur: appli.couleur }]], { y: yCarte + 380 + 64, largeur: 900, capMax: 118 });
  lignesCentrees(ctx, c.carte.texte, { y: n.bas + 50 + 54, police: POLICE.texte, taille: 54, pas: 72, couleur: COULEUR.texte, largeurMax: 980 });
}

async function app(ctx: ReturnType<ReturnType<typeof createCanvas>["getContext"]>, s: Slide, c: ContenuApp) {
  if (!s.app) throw new Error("la slide de l'appli dit laquelle (`app`)");
  // Leur slide Fathomly : nom (cap 214), ligne (cap 100), icône 493 px, phrase en 67 px.
  const hBloc = 214 + 34 + 100 + 66 + 493 + 76 + c.texte.length * 80;
  const y0 = Math.round((H - hBloc) / 2 - 20);
  const nom = titreGeant(ctx, [c.nom], { y: y0, largeur: 840, capMax: 214 });
  const sous = titreGeant(ctx, [c.sous], { y: nom.bas + 34, largeur: 840, capMax: 100 });
  const yIcone = sous.bas + 66;
  icone(ctx, await loadImage(join(RACINE, APPLIS[s.app].icone)), (L - 493) / 2, yIcone, 493);
  lignesCentrees(ctx, c.texte, { y: yIcone + 493 + 76 + 52, police: POLICE.texte, taille: 66, pas: 80, couleur: COULEUR.texte, largeurMax: 980 });
}

/** Rend une slide en JPEG 1080 × 1920, sans métadonnées. */
export async function rendreSlide(_post: Post, s: Slide, langue: string): Promise<Buffer> {
  const canvas = createCanvas(L, H);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = s.type === "app" ? COULEUR.fondApp : COULEUR.fond;
  ctx.fillRect(0, 0, L, H);
  const c = contenu<unknown>(s, langue);
  if (!c) throw new Error(`slide ${s.type} : rien en ${langue}`);
  if (s.type === "couverture") await couverture(ctx, s, c as ContenuCouverture);
  else if (s.type === "etape") await etape(ctx, s, c as ContenuEtape);
  else await app(ctx, s, c as ContenuApp);
  return retirerMetadonnees(canvas.toBuffer("image/jpeg", 93));
}
