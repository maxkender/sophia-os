// Les polices du compte modèle (@inkform.fit), reprises de ses slides (relevé
// du 01/12), toutes en SIL OFL (polices/OFL.txt et OFL-TikTokSans.txt), avec
// le latin étendu (fr, en, hu, sr latin, it, ro, pt-BR, de, tr : ő ű ș ț ğ ş ı ã ç).
// Enregistrées sous des noms à nous.
// - ses titres et ses noms d'exercices (« EAT TO MAINTAIN », « GOBLET SQUAT ») :
//   Barlow Condensed 900 ;
// - ses pastilles roses (« MESOMORPH · KEY 2 ») : Nunito Sans 800, espacé ;
// - ses textes (« enough to fuel your lifts ») : Nunito Sans 400, en gras 700 ;
// - la couverture (« IDENTIFY YOUR BODY TYPE ») : Abril Fatface ; ses étiquettes
//   (« ECTOMORPH ») : Montserrat 800 ;
// - les libellés de la capture de Calyra : TikTok Sans, proche de la police de l'appli.

import { GlobalFonts } from "@napi-rs/canvas";
import { join } from "node:path";

const DOSSIER = join(import.meta.dirname, "..", "polices");

export const POLICE = {
  titre: "IK Barlow Condensed Black",
  pastille: "IK Nunito Sans ExtraBold",
  texte: "IK Nunito Sans",
  gras: "IK Nunito Sans Bold",
  appli: "IK TikTok Sans",
  serif: "IK Abril Fatface",
  etiquette: "IK Montserrat ExtraBold",
} as const;

const fichiers: Record<string, string> = {
  [POLICE.titre]: "BarlowCondensed-900.ttf",
  [POLICE.pastille]: "NunitoSans-800.ttf",
  [POLICE.texte]: "NunitoSans-400.ttf",
  [POLICE.gras]: "NunitoSans-700.ttf",
  [POLICE.appli]: "TikTokSans-Regular.ttf",
  [POLICE.serif]: "AbrilFatface-400.ttf",
  [POLICE.etiquette]: "Montserrat-800.ttf",
};
for (const [nom, f] of Object.entries(fichiers)) GlobalFonts.registerFromPath(join(DOSSIER, f), nom);
