// Les polices du compte modèle (@noah.growth), reprises de ses slides (relevé
// du 01/12) : TikTok Sans partout (titres, paragraphes, couverture), en SIL OFL
// (polices/OFL-TikTokSans.txt), avec le latin étendu (en, hu, sr latin, it, ro,
// pt-BR, tr : ő ű ș ț ğ ş ı İ ã õ ç). Enregistrée sous un nom à nous.

import { GlobalFonts } from "@napi-rs/canvas";
import { join } from "node:path";

const DOSSIER = join(import.meta.dirname, "..", "polices");

export const POLICE = {
  texte: "NH TikTok Sans",
  gras: "NH TikTok Sans SemiBold",
} as const;

GlobalFonts.registerFromPath(join(DOSSIER, "TikTokSans-Regular.ttf"), POLICE.texte);
GlobalFonts.registerFromPath(join(DOSSIER, "TikTokSans-SemiBold.ttf"), POLICE.gras);
