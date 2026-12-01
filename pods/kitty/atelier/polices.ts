// Les polices du compte modèle (@kittyglows.skin), reprises de ses slides
// (relevé du 01/12), en SIL OFL (polices/OFL.txt et OFL-TikTokSans.txt), avec
// le latin étendu (en, hu, sr latin, it, ro, pt-BR, tr : ő ű ș ț ğ ş ı İ ã ç).
// Enregistrées sous des noms à nous.
// - ses conseils et ses paragraphes (une Georgia) : Gelasio, régulier, gras, italique ;
// - son titre de couverture (une serif fantaisie à boules) : Ribeye ;
// - sa petite ligne de couverture et les libellés de la carte de Calyra : TikTok Sans.

import { GlobalFonts } from "@napi-rs/canvas";
import { join } from "node:path";

const DOSSIER = join(import.meta.dirname, "..", "polices");

export const POLICE = {
  texte: "KG Gelasio",
  gras: "KG Gelasio Bold",
  italique: "KG Gelasio Italic",
  couverture: "KG Ribeye",
  petit: "KG TikTok Sans SemiBold",
  sans: "KG TikTok Sans",
  sansGras: "KG TikTok Sans SemiBold",
} as const;

GlobalFonts.registerFromPath(join(DOSSIER, "Gelasio-400.ttf"), POLICE.texte);
GlobalFonts.registerFromPath(join(DOSSIER, "Gelasio-700.ttf"), POLICE.gras);
GlobalFonts.registerFromPath(join(DOSSIER, "Gelasio-400i.ttf"), POLICE.italique);
GlobalFonts.registerFromPath(join(DOSSIER, "Ribeye-400.ttf"), POLICE.couverture);
GlobalFonts.registerFromPath(join(DOSSIER, "TikTokSans-SemiBold.ttf"), POLICE.petit);
GlobalFonts.registerFromPath(join(DOSSIER, "TikTokSans-Regular.ttf"), POLICE.sans);
