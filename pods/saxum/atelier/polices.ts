// Les polices du compte modèle (@project.saxum) : le texte de TikTok, posé
// dans l'appli sur ses grilles de photos (relevé du 01/12), TikTok Sans en
// SIL OFL (polices/OFL-TikTokSans.txt), avec le latin étendu (en, hu, sr
// latin, it, ro, pt-BR, tr : ő ű č ć đ ș ț ã ç ğ ş ı İ). Enregistrées sous
// des noms à nous.
// - ses légendes (blanc cerclé de noir, « Glow up tips for white guys ») et
//   sa petite ligne entre parenthèses : TikTok Sans Medium.

import { GlobalFonts } from "@napi-rs/canvas";
import { join } from "node:path";

const DOSSIER = join(import.meta.dirname, "..", "polices");

export const POLICE = {
  moyen: "SX TikTok Sans Medium",
  texte: "SX TikTok Sans",
  gras: "SX TikTok Sans SemiBold",
} as const;

GlobalFonts.registerFromPath(join(DOSSIER, "TikTokSans-Medium.ttf"), POLICE.moyen);
GlobalFonts.registerFromPath(join(DOSSIER, "TikTokSans-Regular.ttf"), POLICE.texte);
GlobalFonts.registerFromPath(join(DOSSIER, "TikTokSans-SemiBold.ttf"), POLICE.gras);
