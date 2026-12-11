// Les polices du compte modèle (@coolgirllegacy), reprises de ses slides
// (relevé du 01/12), toutes en SIL OFL (polices/OFL.txt), avec le latin
// étendu (en, hu, sr latin, it, ro, pt-BR, tr : ő ű ș ț ğ ş ı İ ã ç).
// Enregistrées sous des noms à nous.
// - ses cartes blanches (« Culture » et ses puces) : Inter (proche de la police système d'iOS) ;
// - ses titres blancs sur la photo (« topics to research / when you're bored ») : Playfair Display
//   (en gras sur « hobbies that will make you smarter », 14/04 : `gras: true`) ;
// - ses paragraphes blancs sur la photo : Open Sans ;
// - ses légendes d'une ligne posées sur la photo (« if you start playing tennis at 28 ») : Open Sans Bold.

import { GlobalFonts } from "@napi-rs/canvas";
import { join } from "node:path";

const DOSSIER = join(import.meta.dirname, "..", "polices");

export const POLICE = {
  carte: "CG Inter",
  titreCarte: "CG Inter SemiBold",
  titre: "CG Playfair Display",
  titreGras: "CG Playfair Display Bold",
  texte: "CG Open Sans",
  legende: "CG Open Sans Bold",
  legendeItalique: "CG Open Sans Bold Italic",
  spartan: "CG League Spartan Bold",
  nunito: "CG Nunito ExtraBold",
  caslon: "CG Libre Caslon Condensed",
  oran: "CG Oranienbaum",
  quest: "CG Questrial",
  corm: "CG Cormorant Garamond SemiBold",
  cormi: "CG Cormorant Garamond Bold Italic",
} as const;

GlobalFonts.registerFromPath(join(DOSSIER, "Inter-400.ttf"), POLICE.carte);
GlobalFonts.registerFromPath(join(DOSSIER, "Inter-600.ttf"), POLICE.titreCarte);
GlobalFonts.registerFromPath(join(DOSSIER, "PlayfairDisplay-400.ttf"), POLICE.titre);
GlobalFonts.registerFromPath(join(DOSSIER, "PlayfairDisplay-700.ttf"), POLICE.titreGras);
GlobalFonts.registerFromPath(join(DOSSIER, "OpenSans-400.ttf"), POLICE.texte);
GlobalFonts.registerFromPath(join(DOSSIER, "OpenSans-700.ttf"), POLICE.legende);
// Open Sans Bold Italic (Fontsource 5.0.28, latin + latin-ext fusionnés) : ses catégories (« cultural hobbies »).
GlobalFonts.registerFromPath(join(DOSSIER, "OpenSans-700i.ttf"), POLICE.legendeItalique);
// « how to become dangerously overeducated » (cg-014, 10/12) : ses titres en League Spartan Bold, ses paragraphes
// en Nunito ExtraBold, sa couverture en Libre Caslon Condensed (Fontsource 5.3.x, latin + latin-ext fusionnés, OFL).
GlobalFonts.registerFromPath(join(DOSSIER, "LeagueSpartan-700.ttf"), POLICE.spartan);
GlobalFonts.registerFromPath(join(DOSSIER, "Nunito-800.ttf"), POLICE.nunito);
GlobalFonts.registerFromPath(join(DOSSIER, "LibreCaslonCond-400.ttf"), POLICE.caslon);
// « 6 habits of people who quietly get very rich » (cg-015, 10/12) : ses titres en capitales en Oranienbaum, ses
// paragraphes en Questrial, sa couverture et ses chiffres en Cormorant Garamond (Fontsource 5.3.x, OFL).
GlobalFonts.registerFromPath(join(DOSSIER, "Oranienbaum-400.ttf"), POLICE.oran);
GlobalFonts.registerFromPath(join(DOSSIER, "Questrial-400.ttf"), POLICE.quest);
GlobalFonts.registerFromPath(join(DOSSIER, "Cormorant-600-normal.ttf"), POLICE.corm);
GlobalFonts.registerFromPath(join(DOSSIER, "Cormorant-700-italic.ttf"), POLICE.cormi);
