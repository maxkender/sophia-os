// Les polices du compte modèle (@theyesmethod), reprises de ses slides
// (relevé du 01/12), en SIL OFL (polices/OFL.txt et OFL-TikTokSans.txt), avec
// le latin étendu (en, hu, sr latin, it, ro, pt-BR, tr : ő ű ș ț ğ ş ı İ ã ç).
// Enregistrées sous des noms à nous.
// - ses pastilles (« Chicken pie, roasted potatoes + veggies », « 500 kcal ») : League Spartan Bold ;
// - les libellés de la carte de Calyra : TikTok Sans, proche de la police de l'appli.

import { GlobalFonts } from "@napi-rs/canvas";
import { join } from "node:path";

const DOSSIER = join(import.meta.dirname, "..", "polices");

export const POLICE = {
  gras: "YM League Spartan Bold",
  texte: "YM TikTok Sans",
} as const;

GlobalFonts.registerFromPath(join(DOSSIER, "LeagueSpartan-700.ttf"), POLICE.gras);
GlobalFonts.registerFromPath(join(DOSSIER, "TikTokSans-Regular.ttf"), POLICE.texte);
