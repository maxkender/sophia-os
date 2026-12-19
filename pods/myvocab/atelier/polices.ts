// Les polices des remakes de @myvocab (Bovary), reconnues le 16/12 en
// superposant nos lignes aux siennes :
// - Cormorant Garamond (Christian Thalmann, SIL OFL 1.1,
//   polices/OFL-CormorantGaramond.txt) : ses mots (« Apathetic ») et sa
//   couverture en noir, graisse 550 ; ses définitions, 400 ; le titre de sa
//   slide de pub (« expand your vocabulary with… »), 500 ; ses citations et
//   ses lignes brunes en italique, 500 ;
// - Inter (Rasmus Andersson, SIL OFL 1.1, polices/OFL-Inter.txt) : sa
//   prononciation (« ap-uh-THET-ik », 400, taille optique 14) et la carte App
//   Store (nom 600, sous-titre 400) ;
// - Fraunces (Undercase Type, SIL OFL 1.1, polices/OFL-Fraunces.txt), taille
//   optique 72, graisse 450, sans SOFT ni WONK : son autre format (« Words that
//   make you sound INTELLIGENT », « Instead of saying… », « Search “…” on the
//   App Store for more! »). Calée le 17/12 sur ses slides « Instead of
//   saying… » (superposées) : son titre « Instead of saying… » et sa pub
//   « Search… » en taille optique 72, graisse 450 ; sa phrase banale (carte
//   blanche) et sa définition en taille optique 9, graisse 400 (−0,02 em) ; sa
//   phrase soutenue (carte de couleur) en 9, graisse 600 (−0,02 em) ; son
//   « TRY THIS » en 9, graisse 700 (+0,06 em) ; le mot en couleur de sa
//   couverture (« INTELLIGENT ») en 72, graisse 600 ;
// - Young Serif (Bastien Sozeau, SIL OFL 1.1, polices/OFL-YoungSerif.txt) : les
//   lignes noires de sa couverture « Words that make / you sound » (son « a »
//   à une panse, son « k » bouclé) ;
// - DM Sans (Colophon Foundry, SIL OFL 1.1, polices/OFL-DMSans.txt), taille
//   optique 14 : sa troisième variante « Instead of saying… » (18/12) : son
//   titre en 700 (−0,03 em), ses phrases banales et ses définitions en 400,
//   ses « INSTEAD » / « TRY THIS » en 600 (+0,08 em), sa pub en 500 ; la phrase
//   soutenue y est en Cormorant Garamond 500, en vert ;
// - Newsreader (Production Type, SIL OFL 1.1, polices/OFL-Newsreader.txt),
//   taille optique 24 : ses listes de mots sur vieux papier (19/12) : le mot en
//   600, sa définition, sa couverture et le titre de sa pub en 400 ; ses
//   exemples en italique (taille optique 16), la suite de sa pub en italique
//   (24) ; leur prononciation en Arimo gras (Steve Matteson, SIL OFL 1.1,
//   polices/OFL-Arimo.txt), le dessin d'Arial.
// Instances statiques des polices variables (fontTools). Elles couvrent le
// latin étendu des 7 langues (en, tr, hu, pt-BR, sr latin, it, pl).
// Enregistrées sous des noms à nous.

import { GlobalFonts } from "@napi-rs/canvas";
import { join } from "node:path";

const DOSSIER = join(import.meta.dirname, "..", "polices");

export const POLICE = {
  mot: "MV Cormorant 550",
  titre: "MV Cormorant 500",
  texte: "MV Cormorant 400",
  italique: "MV Cormorant Italique",
  prononciation: "MV Inter",
  fraunces: "MV Fraunces",
  /** Son format « Instead of saying… » (Fraunces, taille optique 9). */
  banale: "MV Fraunces 9 400",
  soutenue: "MV Fraunces 9 600",
  essai: "MV Fraunces 9 700",
  /** Sa couverture : ses lignes noires (Young Serif), son mot en couleur (Fraunces 72, 600). */
  couverture: "MV Young Serif",
  couvertureMot: "MV Fraunces 72 600",
  /** Sa troisième variante (DM Sans). */
  sansTitre: "MV DM Sans 700",
  sans: "MV DM Sans 400",
  sansEtiquette: "MV DM Sans 600",
  sansPub: "MV DM Sans 500",
  soutenueSans: "MV Cormorant 500 vert",
  /** Ses listes sur vieux papier (Newsreader, Arimo). */
  papierMot: "MV Newsreader 600",
  papier: "MV Newsreader 400",
  papierExemple: "MV Newsreader Italique 16",
  papierItalique: "MV Newsreader Italique 24",
  papierProno: "MV Arimo 700",
  carte: "Carte",
  carteGras: "CarteGras",
} as const;
export type Police = keyof typeof POLICE;

/** Hauteurs (en em) : haut d'une capitale accentuée ou d'un « l », bas d'un « ą » ou d'un « p » (les bornes et les images à éviter). */
export const METRIQUES: Record<Police, { asc: number; desc: number }> = {
  mot: { asc: 0.86, desc: 0.3 },
  titre: { asc: 0.86, desc: 0.3 },
  texte: { asc: 0.86, desc: 0.3 },
  italique: { asc: 0.86, desc: 0.3 },
  prononciation: { asc: 0.95, desc: 0.25 },
  fraunces: { asc: 0.92, desc: 0.27 },
  banale: { asc: 0.92, desc: 0.27 },
  soutenue: { asc: 0.92, desc: 0.27 },
  essai: { asc: 0.92, desc: 0.27 },
  couverture: { asc: 0.98, desc: 0.27 },
  couvertureMot: { asc: 0.92, desc: 0.27 },
  sansTitre: { asc: 0.95, desc: 0.27 },
  sans: { asc: 0.95, desc: 0.27 },
  sansEtiquette: { asc: 0.95, desc: 0.27 },
  sansPub: { asc: 0.95, desc: 0.27 },
  soutenueSans: { asc: 0.86, desc: 0.3 },
  papierMot: { asc: 0.9, desc: 0.28 },
  papier: { asc: 0.9, desc: 0.28 },
  papierExemple: { asc: 0.9, desc: 0.28 },
  papierItalique: { asc: 0.9, desc: 0.28 },
  papierProno: { asc: 0.92, desc: 0.22 },
  carte: { asc: 0.95, desc: 0.25 },
  carteGras: { asc: 0.95, desc: 0.25 },
};

GlobalFonts.registerFromPath(join(DOSSIER, "CormorantGaramond-550.ttf"), POLICE.mot);
GlobalFonts.registerFromPath(join(DOSSIER, "CormorantGaramond-500.ttf"), POLICE.titre);
GlobalFonts.registerFromPath(join(DOSSIER, "CormorantGaramond-400.ttf"), POLICE.texte);
GlobalFonts.registerFromPath(join(DOSSIER, "CormorantGaramond-Italic-500.ttf"), POLICE.italique);
GlobalFonts.registerFromPath(join(DOSSIER, "Inter-400.ttf"), POLICE.prononciation);
GlobalFonts.registerFromPath(join(DOSSIER, "Fraunces-72-450.ttf"), POLICE.fraunces);
GlobalFonts.registerFromPath(join(DOSSIER, "Fraunces-9-400.ttf"), POLICE.banale);
GlobalFonts.registerFromPath(join(DOSSIER, "Fraunces-9-600.ttf"), POLICE.soutenue);
GlobalFonts.registerFromPath(join(DOSSIER, "Fraunces-9-700.ttf"), POLICE.essai);
GlobalFonts.registerFromPath(join(DOSSIER, "YoungSerif-Regular.ttf"), POLICE.couverture);
GlobalFonts.registerFromPath(join(DOSSIER, "Fraunces-72-600.ttf"), POLICE.couvertureMot);
GlobalFonts.registerFromPath(join(DOSSIER, "DMSans-14-700.ttf"), POLICE.sansTitre);
GlobalFonts.registerFromPath(join(DOSSIER, "DMSans-14-400.ttf"), POLICE.sans);
GlobalFonts.registerFromPath(join(DOSSIER, "DMSans-14-600.ttf"), POLICE.sansEtiquette);
GlobalFonts.registerFromPath(join(DOSSIER, "DMSans-14-500.ttf"), POLICE.sansPub);
GlobalFonts.registerFromPath(join(DOSSIER, "CormorantGaramond-500.ttf"), POLICE.soutenueSans);
GlobalFonts.registerFromPath(join(DOSSIER, "Newsreader-24-600.ttf"), POLICE.papierMot);
GlobalFonts.registerFromPath(join(DOSSIER, "Newsreader-24-400.ttf"), POLICE.papier);
GlobalFonts.registerFromPath(join(DOSSIER, "Newsreader-Italic-16-400.ttf"), POLICE.papierExemple);
GlobalFonts.registerFromPath(join(DOSSIER, "Newsreader-Italic-24-400.ttf"), POLICE.papierItalique);
GlobalFonts.registerFromPath(join(DOSSIER, "Arimo-700.ttf"), POLICE.papierProno);
GlobalFonts.registerFromPath(join(DOSSIER, "Inter-400.ttf"), POLICE.carte);
GlobalFonts.registerFromPath(join(DOSSIER, "Inter-600.ttf"), POLICE.carteGras);
