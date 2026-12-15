// Les polices du compte modèle (@patricia_iz1) : le texte de TikTok, posé
// dans l'appli sur ses images (relevé du 01/12), TikTok Sans en SIL OFL
// (polices/OFL-TikTokSans.txt), avec le latin étendu (fr, en, hu, sr latin,
// it, ro, pt-BR : ő ű ș ț ã ç). Enregistrées sous des noms à nous.
// - sa couverture, ses noms d'exercices et ses répétitions : TikTok Sans Medium ;
// - le texte de la page Calyra et les libellés de la capture : TikTok Sans ;
// - les titres de la capture de Calyra : TikTok Sans SemiBold ;
// - les pages de texte de @gymbratzzzz : TikTok Sans Bold (instance 650 de la variable, `police: "fort"`).
// Les pages de texte de @gymbratzzzz (son Gilroy, payant) : Albert Sans en SIL OFL
// (polices/OFL-AlbertSans.txt), instances fixes 700 et 800, choisies par zone (`police`).
// Ses infographies sur fond noir : Roboto Bold (instance 700), Tinos (son Times), Poppins
// Regular et SemiBold, toutes en SIL OFL (polices/OFL-Roboto.txt, OFL-Tinos.txt, OFL-Poppins.txt) ;
// ses pages abdos : Google Sans Flex (instance 600, OFL, polices/OFL-GoogleSansFlex.txt) ;
// ses pages dos : Inter (instances 500, 600, 700, OFL, polices/OFL-Inter.txt).

import { GlobalFonts } from "@napi-rs/canvas";
import { join } from "node:path";

const DOSSIER = join(import.meta.dirname, "..", "polices");

export const POLICE = {
  moyen: "PA TikTok Sans Medium",
  texte: "PA TikTok Sans",
  gras: "PA TikTok Sans SemiBold",
  fort: "PA TikTok Sans Bold",
  albert: "PA Albert Sans Bold",
  albert_lourd: "PA Albert Sans ExtraBold",
  roboto: "PA Roboto Bold",
  tinos: "PA Tinos",
  poppins: "PA Poppins",
  poppins_gras: "PA Poppins SemiBold",
  gsans: "PA Google Sans Flex SemiBold",
  // Ses listes : Google Sans Flex Regular, et la flèche « → » (absente de Google Sans) prise à TikTok Sans.
  gsans_texte: 'PA Google Sans Flex", "PA TikTok Sans',
  gsans_gras: "PA Google Sans Flex Bold",
  poppins_lourd: "PA Poppins Bold",
  inter: "PA Inter Medium",
  inter_demi: "PA Inter SemiBold",
  inter_gras: "PA Inter Bold",
} as const;

GlobalFonts.registerFromPath(join(DOSSIER, "TikTokSans-Medium.ttf"), POLICE.moyen);
GlobalFonts.registerFromPath(join(DOSSIER, "TikTokSans-Regular.ttf"), POLICE.texte);
GlobalFonts.registerFromPath(join(DOSSIER, "TikTokSans-SemiBold.ttf"), POLICE.gras);
GlobalFonts.registerFromPath(join(DOSSIER, "AlbertSans-700.ttf"), POLICE.albert);
GlobalFonts.registerFromPath(join(DOSSIER, "AlbertSans-800.ttf"), POLICE.albert_lourd);
GlobalFonts.registerFromPath(join(DOSSIER, "TikTokSans-Bold.ttf"), POLICE.fort);
GlobalFonts.registerFromPath(join(DOSSIER, "Roboto-Bold.ttf"), POLICE.roboto);
GlobalFonts.registerFromPath(join(DOSSIER, "Tinos-Regular.ttf"), POLICE.tinos);
GlobalFonts.registerFromPath(join(DOSSIER, "Poppins-Regular.ttf"), POLICE.poppins);
GlobalFonts.registerFromPath(join(DOSSIER, "Poppins-SemiBold.ttf"), POLICE.poppins_gras);
GlobalFonts.registerFromPath(join(DOSSIER, "GoogleSansFlex-600.ttf"), POLICE.gsans);
GlobalFonts.registerFromPath(join(DOSSIER, "Inter-500.ttf"), POLICE.inter);
GlobalFonts.registerFromPath(join(DOSSIER, "Inter-600.ttf"), POLICE.inter_demi);
GlobalFonts.registerFromPath(join(DOSSIER, "Inter-700.ttf"), POLICE.inter_gras);
GlobalFonts.registerFromPath(join(DOSSIER, "GoogleSansFlex-400.ttf"), "PA Google Sans Flex");
GlobalFonts.registerFromPath(join(DOSSIER, "GoogleSansFlex-700.ttf"), POLICE.gsans_gras);
GlobalFonts.registerFromPath(join(DOSSIER, "Poppins-Bold.ttf"), POLICE.poppins_lourd);
