// Les polices du compte modèle (@ivy...quel), reprises de ses collages Canva
// (relevé du 30/11), toutes en SIL OFL (polices/OFL.txt), avec le latin étendu
// (es, en, sr latin, hu, it, ro, de…). Enregistrées sous des noms à nous.
// - « amarillo » (ses listes surlignées en jaune) : Archivo Black pour les
//   titres, DM Serif Display pour le grand chiffre, Poppins pour le texte,
//   Open Sans pour « Empieza aprendiendo » et la liste ;
// - « elegante » (ses listes bordeaux) : Playfair Display ExtraBold Italic pour
//   les titres, Poppins Italic pour le texte, League Spartan pour le reste ;
// - « cuaderno » (ses fiches sur papier quadrillé) : DM Serif Display pour les
//   titres, League Spartan Bold pour le texte, Poppins dans l'encadré.

import { GlobalFonts } from "@napi-rs/canvas";
import { join } from "node:path";

const DOSSIER = join(import.meta.dirname, "..", "polices");

export const POLICE = {
  archivo: "IV Archivo Black",
  dmserif: "IV DM Serif",
  poppins: "IV Poppins",
  poppinsGras: "IV Poppins Bold",
  poppinsItalique: "IV Poppins Italic",
  poppinsItaliqueGras: "IV Poppins SemiBold Italic",
  opensans: "IV Open Sans",
  opensansGras: "IV Open Sans Bold",
  playfair: "IV Playfair ExtraBold Italic",
  spartan: "IV League Spartan Bold",
  spartanMoyen: "IV League Spartan Medium",
} as const;

const fichiers: Record<string, string> = {
  [POLICE.archivo]: "ArchivoBlack-400.ttf",
  [POLICE.dmserif]: "DMSerifDisplay-400.ttf",
  [POLICE.poppins]: "Poppins-400.ttf",
  [POLICE.poppinsGras]: "Poppins-700.ttf",
  [POLICE.poppinsItalique]: "Poppins-400i.ttf",
  [POLICE.poppinsItaliqueGras]: "Poppins-600i.ttf",
  [POLICE.opensans]: "OpenSans-400.ttf",
  [POLICE.opensansGras]: "OpenSans-700.ttf",
  [POLICE.playfair]: "PlayfairDisplay-800i.ttf",
  [POLICE.spartan]: "LeagueSpartan-700.ttf",
  [POLICE.spartanMoyen]: "LeagueSpartan-500.ttf",
};
for (const [nom, f] of Object.entries(fichiers)) GlobalFonts.registerFromPath(join(DOSSIER, f), nom);
