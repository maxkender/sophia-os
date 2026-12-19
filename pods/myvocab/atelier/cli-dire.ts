// Usage : node atelier/cli-dire.ts <id>   (lit posts/<id>.textes.json, écrit posts/<id>.json)
//
// Son format « Instead of saying… » (« Words that make you sound
// INTELLIGENT », 376 k, 296 k, 205 k…), mesuré le 17/12 en superposant nos
// lignes aux siennes (ses slides 2 à 4 ont la même mise en page d'un post à
// l'autre) :
// - sa couverture : sur papier quadrillé (son quadrillage, pas de 85,6 px,
//   recopié de SES pixels 5 pas plus haut) ou sur crème uni ; ses lignes
//   noires en Young Serif 77 px, pas 116, centrées sur 540, la dernière à la
//   base 660 ; son mot en couleur en Fraunces 72/600, 99 px, base 854 ;
// - ses slides 2 à 4 : « Instead of saying… » (Fraunces 72/450, 80,5 px,
//   base 275, marge 87) ; sa carte blanche (86–993, 396–593, rayon 22) et sa
//   phrase banale (Fraunces 9/400, 49,6 px, −0,02 em, base 515, marge 125) ;
//   sa carte de couleur (87–992, 47 px sous la blanche) : « TRY THIS »
//   (Fraunces 9/700, 20 px, +0,06 em, 190 px sous la phrase banale), la phrase
//   soutenue (Fraunces 9/600, 56,6 px, −0,02 em, pas 82, 108 px plus bas,
//   coupée à 810 px ; sur deux lignes, elle commence 18 px plus haut), la prononciation (Inter, 27,2 px, +0,03 em, 73 px sous
//   la phrase), la carte finit 36 px sous elle ; la définition (Fraunces
//   9/400, 34,5 px, pas 40, marge 90, coupée à 880 px) 150 px sous la
//   prononciation. Une phrase traduite d'une ligne de plus pousse sa carte
//   et tout ce qui suit, comme chez elle ;
// - sa slide de pub (« Search “MyVocab – Learn new words” on the App Store
//   for more! », Fraunces 72/450, 55,3 px, pas 65, centrée, base 184) : son
//   téléphone (une vraie capture de Bovary dans la langue) et sa carte App
//   Store refaite, mesurés sur sa slide (`telephone`, `carte` du fichier de
//   textes).
// En anglais, ses slides 1 à 4 partent telles quelles (`garder`) : ce sont SES
// textes ; seule sa slide de pub devient la slide Bovary.

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { LANGUES } from "./api.ts";
import { RACINE, type Bloc, type Box, type Slide } from "./slides.ts";

type Paire = { banale: string; soutenue: string; prononciation: string; definition: string };
type Textes = {
  couverture: string;
  mot: string;
  titre: string;
  essai: string;
  paires: Paire[];
  pub: string;
  /** Gabarit « sans » : l'étiquette de sa carte blanche (« INSTEAD ») et la phrase de la carte de sa couverture (« Say it better. »). */
  etiquette?: string;
  sous?: string;
};
type Spec = {
  id: string;
  /** Son post (l'id TikTok), ses vues, sa date, son accroche (sa légende). */
  source: { tid: string; vues: number; publie_le: string; accroche: string };
  titre: Record<string, string>;
  legendes: Record<string, string>;
  musique: { titre: string; url: string };
  notes: string;
  /** Sa couverture : quadrillée ou non ; la couleur de son mot ; ses lignes noires et son mot (leurs bandes, pour l'effacement). */
  couverture: { quadrillage: boolean; couleurMot: string };
  /** Sa carte de couleur (vert #93cb95, lavande…), ses encres. */
  couleurs: { carte: string; essai: string; prononciation: string };
  /** Sa slide de pub : l'écran de son téléphone [x, y, l, h] et sa carte App Store [x, y, l, h]. */
  telephone: Box;
  carte: Box;
  /** L'écran de Bovary posé dans son téléphone. */
  ecran: string;
  /** Ses mises en page mesurées : « vert » (ses posts du 15 au 17/11) ou « lavande » (fin novembre, début décembre). */
  gabarit: keyof typeof GABARITS | "sans";
  /** Sa pub : ses lignes (taille, base de la première, pas, encre) ; `centrer` : une ligne de moins que chez elle descend d'un demi-pas. */
  pub: { taille: number; base: number; pas: number; couleur: string; lignesSiennes?: number; x?: number; largeur?: number };
  /** Ses posts verts sans prononciation (44 k, 19/12) : la définition 223 px sous la phrase soutenue, la carte finit 109 px sous elle. */
  sansPrononciation?: boolean;
  /** Ses pubs à deux téléphones : l'écran du second [x, y, l, h] (son bas peut sortir de la slide), le rayon de ses coins, l'écran de Bovary qu'il reçoit. */
  telephone2?: { cadre: Box; rayon: number; ecran: string };
  textes: Record<string, Textes>;
};

/**
 * Ses deux mises en page, mesurées le 17/12 (bases en px, écarts entre
 * dernières lignes de base) : la verte (376 k, 296 k, 205 k) et la lavande
 * (106 k, 66 k), dont la phrase banale, la phrase soutenue et la définition
 * sont plus grandes, la définition en noir.
 */
const GABARITS = {
  vert: {
    mot: { taille: 99, base: 854 },
    banale: { taille: 49.6, pas: 60, base: 515, couleur: "#232723" },
    blancheBas: 79,
    carteHaut: 125,
    essai: 190,
    soutenue: { taille: 56.6, pas: 82, ecart: 108, largeur: 810 },
    prononciation: { taille: 27.2, ecart: 73 },
    carteBas: 36,
    definition: { taille: 34.5, pas: 40, ecart: 150, largeur: 880, couleur: "#282823" },
  },
  lavande: {
    mot: { taille: 111, base: 859 },
    banale: { taille: 54, pas: 65, base: 513, couleur: "#232723" },
    blancheBas: 81,
    carteHaut: 123,
    essai: 188,
    soutenue: { taille: 58.2, pas: 84, ecart: 99, largeur: 830 },
    prononciation: { taille: 27.4, ecart: 86 },
    carteBas: 34,
    definition: { taille: 37, pas: 45, ecart: 159, largeur: 790, couleur: "#030100" },
  },
} as const;

const id = process.argv[2];
if (!id) throw new Error("usage : node atelier/cli-dire.ts <id>  (posts/<id>.textes.json)");
const spec = JSON.parse(readFileSync(join(RACINE, "posts", `${id}.textes.json`), "utf8")) as Spec;
const manque = LANGUES.filter((l) => !spec.textes[l] || !spec.titre[l] || !spec.legendes[l]);
if (manque.length) throw new Error(`${id} : textes manquants en ${manque.join(", ")}`);
const SANS = spec.gabarit === "sans";
const G = GABARITS[spec.gabarit === "sans" ? "vert" : spec.gabarit];
if (!G) throw new Error(`${id} : gabarit « ${spec.gabarit} » inconnu (${Object.keys(GABARITS).join(", ")})`);
const dossier = `images/source/${spec.source.tid}`;
const url = `https://www.tiktok.com/@myvocab/photo/${spec.source.tid}`;
// Polonais : jamais une lettre seule en fin de ligne (une espace insécable après w, z, i, a, o, u).
const insecables = (l: string, t: string) => (l === "pl" ? t.replace(/(^|[\s\n„(])([wWzZiIaAoOuU]) /g, "$1$2\u00A0").replace(/(^|[\s\n„(])([wWzZiIaAoOuU]) /g, "$1$2\u00A0") : t);
const parLangue = (f: (t: Textes) => Record<string, string>) =>
  Object.fromEntries(LANGUES.map((l) => [l, Object.fromEntries(Object.entries(f(spec.textes[l])).map(([k, v]) => [k, insecables(l, v)]))]));

// ——— Sa couverture ———
const QUADRILLAGE_5_PAS = 428; // 5 × 85,6 px : ses lignes tombent au même endroit
const couverture: Slide = {
  image: `${dossier}/1.jpg`,
  garder: ["en"],
  blocs: [
    { id: "lignes", police: "couverture", taille: 77, pas: 116, couleur: "#050505", cx: 540, largeur: 900, base: 660, ancre: "bas", min: 300, max: 700, ...(spec.couverture.quadrillage ? {} : { zone: [100, 470, 880, 225] as Box }) },
    { id: "mot", police: "couvertureMot", taille: G.mot.taille, pas: 110, couleur: spec.couverture.couleurMot, cx: 541, largeur: 960, base: G.mot.base, min: 720, max: 900, ...(spec.couverture.quadrillage ? {} : { zone: [150, 768, 780, 104] as Box }) },
  ],
  ...(spec.couverture.quadrillage ? { recopier: [{ zone: [0, 470, 1080, 410] as Box, dy: -QUADRILLAGE_5_PAS }] } : {}),
  ...parLangue((t) => ({ lignes: t.couverture, mot: t.mot })),
};

// ——— Sa troisième variante, en DM Sans (« Instead of / saying… » et sa carte
// vert pâle « Say it better. » ; ses cartes « INSTEAD » / « TRY THIS », sans
// prononciation), mesurée le 18/12 sur son 90 k : titre DM Sans 700, 76,8 px,
// −0,03 em, base 279 ; « INSTEAD » 600, 22,3 px, +0,08 em, base 450 ; phrase
// banale 400, 43,3 px, −0,025 em, 85 px plus bas ; la carte blanche finit
// 91 px sous elle, la vert pâle (#dceadb) commence 131 px sous elle ; « TRY
// THIS » 196 px sous elle ; phrase soutenue Cormorant 500, 60,4 px, vert
// #174937, 101 px plus bas, pas 70 ; la carte finit 114 px sous elle ; la
// définition (400, 34 px, −0,02 em, marge 90) 206 px sous elle. ———
const couvertureSans: Slide = {
  image: `${dossier}/1.jpg`,
  garder: ["en"],
  blocs: [
    { id: "lignes", police: "sansTitre", taille: 117, pas: 130, espacement: -0.04, couleur: "#212622", x: 85, largeur: 900, base: 640, ancre: "bas", min: 150, max: 700, zone: [70, 400, 940, 290] },
    { id: "sous", police: "soutenueSans", taille: 95.8, pas: 105, couleur: "#134a39", x: 135, largeur: 820, base: 858, min: 750, max: 935, zone: [120, 760, 860, 165] },
  ],
  ...parLangue((t) => ({ lignes: t.couverture, sous: t.sous ?? "" })),
};
const blocsSans: Bloc[] = [
  { id: "titre", police: "sansTitre", taille: 76.8, pas: 88, espacement: -0.03, couleur: "#212621", x: 87, largeur: 900, base: 279, min: 160, max: 345 },
  { id: "etiquette", police: "sansEtiquette", taille: 22.3, pas: 26, espacement: 0.08, couleur: "#6b706b", x: 125, largeur: 830, base: 450, min: 410, max: 470 },
  { id: "banale", police: "sans", taille: 43.3, pas: 54, espacement: -0.025, couleur: "#232723", x: 125, largeur: 830, suit: "etiquette", ecart: 85, base: 0, min: 470, max: 680 },
  { id: "essai", police: "sansEtiquette", taille: 22.3, pas: 26, espacement: 0.08, couleur: "#1d4634", x: 125, largeur: 830, suit: "banale", ecart: 196, base: 0, min: 600, max: 1300 },
  { id: "soutenue", police: "soutenueSans", taille: 60.4, pas: 70, couleur: "#174937", x: 126, largeur: 830, suit: "essai", ecart: 101, base: 0, min: 600, max: 1300 },
  { id: "definition", police: "sans", taille: 34, pas: 44, espacement: -0.02, couleur: "#2a2923", x: 90, largeur: 880, suit: "soutenue", ecart: 206, base: 0, min: 900, max: 1290 },
];
const direSans = (n: number): Slide => ({
  image: `${dossier}/${n}.jpg`,
  garder: ["en"],
  effacer: [[40, 170, 1000, 1000]],
  cartes: [
    { x: 86, l: 908, rayon: 22, couleur: "#fffef9", haut: 394, bas: { bloc: "banale", ecart: 91 } },
    { x: 86, l: 908, rayon: 22, couleur: "#dceadb", haut: { bloc: "banale", ecart: 131 }, bas: { bloc: "soutenue", ecart: 114 } },
  ],
  blocs: blocsSans,
  ...parLangue((t) => {
    const p = t.paires[n - 2];
    return { titre: t.titre, etiquette: t.etiquette ?? "", banale: p.banale, essai: t.essai, soutenue: p.soutenue, definition: p.definition };
  }),
});

// ——— Ses slides « Instead of saying… » ———
const blocsDire: Bloc[] = [
  { id: "titre", police: "fraunces", taille: 80.5, pas: 92, couleur: "#060504", x: 87, largeur: 900, base: 275, min: 160, max: 345 },
  { id: "banale", police: "banale", taille: G.banale.taille, pas: G.banale.pas, espacement: -0.02, couleur: G.banale.couleur, x: 125, largeur: 830, base: G.banale.base, min: 420, max: 650 },
  { id: "essai", police: "essai", taille: 20, pas: 24, espacement: 0.06, couleur: spec.couleurs.essai, x: 127, largeur: 830, suit: "banale", ecart: G.essai, base: 0, min: 600, max: 1300 },
  { id: "soutenue", police: "soutenue", taille: G.soutenue.taille, pas: G.soutenue.pas, espacement: -0.02, couleur: "#030403", x: 126, largeur: G.soutenue.largeur, suit: "essai", ecart: G.soutenue.ecart, remonte: 18, base: 0, min: 600, max: 1300 },
  { id: "prononciation", police: "prononciation", taille: G.prononciation.taille, pas: 34, espacement: 0.03, couleur: spec.couleurs.prononciation, x: 127, largeur: 830, suit: "soutenue", ecart: G.prononciation.ecart, base: 0, min: 600, max: 1300 },
  { id: "definition", police: "banale", taille: G.definition.taille, pas: G.definition.pas, espacement: -0.02, couleur: G.definition.couleur, x: 90, largeur: G.definition.largeur, suit: "prononciation", ecart: G.definition.ecart, base: 0, min: 900, max: 1290 },
];
const blocsDireSansProno: Bloc[] = blocsDire
  .filter((b) => b.id !== "prononciation")
  .map((b) => (b.id === "definition" ? { ...b, suit: "soutenue", ecart: G.prononciation.ecart + G.definition.ecart } : b));
const dire = (n: number): Slide => ({
  image: `${dossier}/${n}.jpg`,
  garder: ["en"],
  effacer: [[40, 170, 1000, 1000]],
  cartes: [
    { x: 86, l: 908, rayon: 22, couleur: "#fffefa", haut: 396, bas: { bloc: "banale", ecart: G.blancheBas } },
    spec.sansPrononciation
      ? { x: 87, l: 906, rayon: 22, couleur: spec.couleurs.carte, haut: { bloc: "banale", ecart: G.carteHaut }, bas: { bloc: "soutenue", ecart: G.prononciation.ecart + G.carteBas } }
      : { x: 87, l: 906, rayon: 22, couleur: spec.couleurs.carte, haut: { bloc: "banale", ecart: G.carteHaut }, bas: { bloc: "prononciation", ecart: G.carteBas } },
  ],
  blocs: spec.sansPrononciation ? blocsDireSansProno : blocsDire,
  ...parLangue((t): Record<string, string> => {
    const p = t.paires[n - 2];
    return spec.sansPrononciation
      ? { titre: t.titre, banale: p.banale, essai: t.essai, soutenue: p.soutenue, definition: p.definition }
      : { titre: t.titre, banale: p.banale, essai: t.essai, soutenue: p.soutenue, prononciation: p.prononciation, definition: p.definition };
  }),
});

// ——— Sa slide de pub, devenue LA slide Bovary ———
const nPub = spec.textes.en.paires.length + 2;
const [tx, ty, tl, th] = spec.telephone;
const [kx, ky] = spec.carte;
const pub: Slide = {
  image: `${dossier}/${nPub}.jpg`,
  app: true,
  blocs: [
    SANS
      ? { id: "pub", police: "sansPub", taille: spec.pub.taille, pas: spec.pub.pas, couleur: spec.pub.couleur, x: 78, largeur: 930, base: spec.pub.base, min: 80, max: ty - 12, zone: [60, 100, 960, ty - 110] }
      : spec.pub.x !== undefined
      ? { id: "pub", police: "fraunces", taille: spec.pub.taille, pas: spec.pub.pas, couleur: spec.pub.couleur, x: spec.pub.x, largeur: spec.pub.largeur ?? 940, base: spec.pub.base, min: 80, max: ty - 12, zone: [60, 100, 990, 175] }
      : { id: "pub", police: "fraunces", taille: spec.pub.taille, pas: spec.pub.pas, couleur: spec.pub.couleur, cx: 540, largeur: 940, base: spec.pub.base, min: 80, max: ty - 12, zone: [60, 100, 960, 175], ...(spec.pub.lignesSiennes ? { lignesSiennes: spec.pub.lignesSiennes } : {}) },
  ],
  ...(spec.pub.lignesSiennes ? { centrer: true } : {}),
  effacer: [
    // Son téléphone entier (ses coins dépassent des nôtres), puis son icône et les lignes de sa carte.
    [tx - 4, ty - 4, tl + 8, th + 8],
    [kx + 11, ky + 6, 128, 130],
    [kx + 145, ky + 14, 236, 76],
  ],
  evite: [spec.telephone, spec.carte],
  capture: [
    { ecran: spec.ecran, cadre: [tx, ty, tl, th], recadrage: [69, 382, 506, 1016], rayon: 50, fond: "#FFF8F5" },
    ...(spec.telephone2 ? [{ ecran: spec.telephone2.ecran, cadre: spec.telephone2.cadre, recadrage: [69, 382, 506, 1016] as Box, rayon: spec.telephone2.rayon, fond: "#FFF8F5" }] : []),
  ],
  magasin: {
    icone: [kx + 17, ky + 12, 117, 117],
    x: kx + 151,
    baseNom: ky + 34.5,
    pasNom: 26,
    tailleNom: 20.5,
    largeurNom: 185,
    couleurNom: "#040404",
    lignesNom: [2, 1],
    baseSous: ky + 56.5,
    tailleSous: 14.2,
    couleurSous: "#767676",
    largeur: 226,
    basMax: ky + 96,
  },
  ...parLangue((t) => ({ pub: t.pub })),
};

const slides = [SANS ? couvertureSans : couverture, ...spec.textes.en.paires.map((_, i) => (SANS ? direSans : dire)(i + 2)), pub];
const post = {
  id: spec.id,
  format: "remake",
  source: { url, vues: spec.source.vues, publie_le: spec.source.publie_le, accroche: spec.source.accroche },
  titre: spec.titre,
  legendes: spec.legendes,
  musique: spec.musique,
  notes: spec.notes,
  images: Object.fromEntries(slides.map((s, i) => [s.image, { source: "@myvocab", url, slide: i + 1 }])),
  slides,
};
writeFileSync(join(RACINE, "posts", `${id}.json`), `${JSON.stringify(post, null, 2)}\n`);
console.log(`posts/${id}.json : ${slides.length} slides, ${LANGUES.join(", ")}`);
