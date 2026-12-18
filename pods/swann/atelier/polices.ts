// Les polices des remakes de @swannapp (Bovary), reconnues le 17/12 en
// superposant nos lignes aux siennes (largeur ET hauteur d'encre) :
// - Montserrat (Julieta Ulanovsky, SIL OFL 1.1, polices/OFL-Montserrat.txt) :
//   ses mots sur leur bandeau bleu et sa couverture en ExtraBold (800) ; sa
//   nature (« NOM FÉMININ », espacée), ses définitions et ses citations en
//   Bold (700) ; le bouton de sa slide de pub (« Télécharge Swann ») en
//   ExtraBold ;
// - Nunito (SIL OFL 1.1, polices/OFL-Nunito.txt) : le texte de sa slide de pub
//   (« Swann, c'est l'app qui t'apprend… », 800) et son badge App Store (700 et
//   800) ;
// - Cormorant Garamond (Christian Thalmann, SIL OFL 1.1,
//   polices/OFL-CormorantGaramond.txt) : le titre de sa slide de pub (« Tu
//   veux connaître plus de mots comme ceux-là ? », 500) et le nom sous son
//   logo, en haut à droite de chaque slide (550).
// Elles couvrent le latin étendu des 7 langues (en, tr, hu, pt-BR, sr latin,
// it, pl). Enregistrées sous des noms à nous.
// Son format « carte » (ajouté le 17/12) : Montserrat SemiBold (600) pour le
// label « MOT », Nunito Regular (400) pour la définition, Nunito Italic (400)
// pour la nature et la citation, Nunito SemiBold Italic (600) pour le mot dans
// la citation (polices Google Fonts, SIL OFL 1.1).

import { GlobalFonts } from "@napi-rs/canvas";
import { join } from "node:path";

const DOSSIER = join(import.meta.dirname, "..", "polices");

export const POLICE = {
  extra: "SW Montserrat 800",
  gras: "SW Montserrat 700",
  nunito: "SW Nunito 800",
  nunitoFin: "SW Nunito 700",
  titre: "SW Cormorant 500",
  marque: "SW Cormorant 550",
  // Son format « carte » (17/12) : le label « MOT », la définition, la nature et la citation.
  semi: "SW Montserrat 600",
  texte: "SW Nunito 400",
  italique: "SW Nunito 400 italique",
  italiqueGras: "SW Nunito 600 italique",
} as const;
export type Police = keyof typeof POLICE;

/** Hauteurs (en em) : haut d'une capitale accentuée, bas d'un « ą » ou d'un « p » (les bornes). */
export const METRIQUES: Record<Police, { asc: number; desc: number }> = {
  extra: { asc: 0.93, desc: 0.24 },
  gras: { asc: 0.93, desc: 0.24 },
  nunito: { asc: 0.95, desc: 0.27 },
  nunitoFin: { asc: 0.95, desc: 0.27 },
  titre: { asc: 0.86, desc: 0.3 },
  marque: { asc: 0.86, desc: 0.3 },
  semi: { asc: 0.93, desc: 0.24 },
  texte: { asc: 0.95, desc: 0.27 },
  italique: { asc: 0.95, desc: 0.27 },
  italiqueGras: { asc: 0.95, desc: 0.27 },
};

GlobalFonts.registerFromPath(join(DOSSIER, "Montserrat-ExtraBold.ttf"), POLICE.extra);
GlobalFonts.registerFromPath(join(DOSSIER, "Montserrat-Bold.ttf"), POLICE.gras);
GlobalFonts.registerFromPath(join(DOSSIER, "Nunito-800.ttf"), POLICE.nunito);
GlobalFonts.registerFromPath(join(DOSSIER, "Nunito-700.ttf"), POLICE.nunitoFin);
GlobalFonts.registerFromPath(join(DOSSIER, "CormorantGaramond-500.ttf"), POLICE.titre);
GlobalFonts.registerFromPath(join(DOSSIER, "CormorantGaramond-550.ttf"), POLICE.marque);
GlobalFonts.registerFromPath(join(DOSSIER, "Montserrat-SemiBold.ttf"), POLICE.semi);
GlobalFonts.registerFromPath(join(DOSSIER, "Nunito-400.ttf"), POLICE.texte);
GlobalFonts.registerFromPath(join(DOSSIER, "Nunito-400-Italic.ttf"), POLICE.italique);
GlobalFonts.registerFromPath(join(DOSSIER, "Nunito-600-Italic.ttf"), POLICE.italiqueGras);
