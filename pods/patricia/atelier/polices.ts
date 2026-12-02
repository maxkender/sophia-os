// Les polices du compte modèle (@patricia_iz1) : le texte de TikTok, posé
// dans l'appli sur ses images (relevé du 01/12), TikTok Sans en SIL OFL
// (polices/OFL-TikTokSans.txt), avec le latin étendu (fr, en, hu, sr latin,
// it, ro, pt-BR : ő ű ș ț ã ç). Enregistrées sous des noms à nous.
// - sa couverture, ses noms d'exercices et ses répétitions : TikTok Sans Medium ;
// - le texte de la page Calyra et les libellés de la capture : TikTok Sans ;
// - les titres de la capture de Calyra : TikTok Sans SemiBold.

import { GlobalFonts } from "@napi-rs/canvas";
import { join } from "node:path";

const DOSSIER = join(import.meta.dirname, "..", "polices");

export const POLICE = {
  moyen: "PA TikTok Sans Medium",
  texte: "PA TikTok Sans",
  gras: "PA TikTok Sans SemiBold",
} as const;

GlobalFonts.registerFromPath(join(DOSSIER, "TikTokSans-Medium.ttf"), POLICE.moyen);
GlobalFonts.registerFromPath(join(DOSSIER, "TikTokSans-Regular.ttf"), POLICE.texte);
GlobalFonts.registerFromPath(join(DOSSIER, "TikTokSans-SemiBold.ttf"), POLICE.gras);
