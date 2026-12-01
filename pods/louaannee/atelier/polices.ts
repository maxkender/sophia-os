// Les polices du compte modèle (@louaannee_healthy), reprises de ses slides
// (relevé du 01/12), toutes en SIL OFL (polices/OFL.txt et OFL-TikTokSans.txt),
// avec le latin étendu (fr, en, hu, sr latin, it, ro, pt-BR : ő ű ș ț ã ç).
// Enregistrées sous des noms à nous.
// - ses légendes sur les photos (« carottes & houmous ») : EB Garamond, espacé ;
// - le titre de la couverture et le texte de sa slide d'appli : TikTok Sans ;
// - les libellés de la capture de Calyra : TikTok Sans, proche de la police de l'appli.

import { GlobalFonts } from "@napi-rs/canvas";
import { join } from "node:path";

const DOSSIER = join(import.meta.dirname, "..", "polices");

export const POLICE = {
  legende: "LO EB Garamond",
  texte: "LO TikTok Sans",
  gras: "LO TikTok Sans SemiBold",
} as const;

GlobalFonts.registerFromPath(join(DOSSIER, "EBGaramond-400.ttf"), POLICE.legende);
GlobalFonts.registerFromPath(join(DOSSIER, "TikTokSans-Regular.ttf"), POLICE.texte);
GlobalFonts.registerFromPath(join(DOSSIER, "TikTokSans-SemiBold.ttf"), POLICE.gras);
