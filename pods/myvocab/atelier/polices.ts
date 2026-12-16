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
//   App Store for more! »). Calée sur sa ligne « Search… » seulement : vérifie
//   au pixel avant le premier remake de ce format.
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
  carte: { asc: 0.95, desc: 0.25 },
  carteGras: { asc: 0.95, desc: 0.25 },
};

GlobalFonts.registerFromPath(join(DOSSIER, "CormorantGaramond-550.ttf"), POLICE.mot);
GlobalFonts.registerFromPath(join(DOSSIER, "CormorantGaramond-500.ttf"), POLICE.titre);
GlobalFonts.registerFromPath(join(DOSSIER, "CormorantGaramond-400.ttf"), POLICE.texte);
GlobalFonts.registerFromPath(join(DOSSIER, "CormorantGaramond-Italic-500.ttf"), POLICE.italique);
GlobalFonts.registerFromPath(join(DOSSIER, "Inter-400.ttf"), POLICE.prononciation);
GlobalFonts.registerFromPath(join(DOSSIER, "Fraunces-72-450.ttf"), POLICE.fraunces);
GlobalFonts.registerFromPath(join(DOSSIER, "Inter-400.ttf"), POLICE.carte);
GlobalFonts.registerFromPath(join(DOSSIER, "Inter-600.ttf"), POLICE.carteGras);
