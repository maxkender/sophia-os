// Les polices du compte modèle (@theyesmethod), reprises de ses slides
// (relevé du 01/12), en SIL OFL (polices/OFL.txt et OFL-TikTokSans.txt), avec
// le latin étendu (en, hu, sr latin, it, ro, pt-BR, tr : ő ű ș ț ğ ş ı İ ã ç).
// Enregistrées sous des noms à nous.
// - ses pastilles (« Chicken pie, roasted potatoes + veggies », « 500 kcal ») : League Spartan Bold ;
// - les libellés de la carte de Calyra : TikTok Sans, proche de la police de l'appli ;
// - ses slides de texte « New Year's Realisation », « So what if it takes you a year » : Glacial Indifference (SIL OFL, polices/OFL-GlacialIndifference.txt) ;
//   elle n'a pas ő ű š ž ć č đ ș ț ă î ğ ş ı : en hu, sr, ro et tr, League Spartan (gras, ou 500 pour son normal).

import { GlobalFonts } from "@napi-rs/canvas";
import { join } from "node:path";

const DOSSIER = join(import.meta.dirname, "..", "polices");

export const POLICE = {
  gras: "YM League Spartan Bold",
  texte: "YM TikTok Sans",
  glacial: "YM Glacial Bold",
  glacialFin: "YM Glacial",
  moyen: "YM League Spartan Medium",
  oswald: "YM Oswald SemiBold",
} as const;

GlobalFonts.registerFromPath(join(DOSSIER, "LeagueSpartan-700.ttf"), POLICE.gras);
GlobalFonts.registerFromPath(join(DOSSIER, "TikTokSans-Regular.ttf"), POLICE.texte);
GlobalFonts.registerFromPath(join(DOSSIER, "GlacialIndifference-Bold.otf"), POLICE.glacial);
GlobalFonts.registerFromPath(join(DOSSIER, "GlacialIndifference-Regular.otf"), POLICE.glacialFin);
GlobalFonts.registerFromPath(join(DOSSIER, "LeagueSpartan-500.ttf"), POLICE.moyen);
// Oswald SemiBold (SIL OFL, OFL-Oswald.txt) : ses légendes condensées des posts en 3:4.
GlobalFonts.registerFromPath(join(DOSSIER, "Oswald-600.ttf"), POLICE.oswald);
