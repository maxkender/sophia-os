// Les polices du compte modèle (@the.modern.man), reprises de ses slides
// (relevé du 02/12), toutes en SIL OFL (polices/OFL*.txt), avec le latin
// étendu (en, hu, sr latin, it, pt-BR, tr, de : ő ű č ć š ž đ ã ç ğ ş ı İ ß) :
// - ses grands titres (« HOW CARDIO CHANGES YOUR FACE », « WRONG | RIGHT »,
//   « CARDIO DONE ») : Bebas Neue ;
// - son en-tête (« IMPROVE ALL ASPECTS ») : Montserrat Regular espacée ;
//   ses sous-titres (« (More isn't better) », « (SEND THIS TO THE FRIEND…) »,
//   « FOLLOW … FOR MORE ») : Montserrat Bold ;
// - ses intertitres et ses paragraphes (« Fasted 60-min runs », « Emptied
//   glycogen… ») : Arial Bold, ici Arimo Bold (mêmes chasses) ; « slide to
//   learn » : Arimo Bold Italic ;
// - ses pieds (« SLIDE FOR WHY → ») : Roboto Bold Italic ;
// - les paragraphes de ses slides « HOW TO FIX IT » (menton, bassin) : Lato Regular ;
// - ses tableaux « Suits / Avoid / Signals » : Arial, ici Arimo Regular, et son
//   « rated for contrast… » : Arimo Italic (polices variables, graisse 400) ;
// - les libellés de la capture de Calyra : TikTok Sans.
// Enregistrées sous des noms à nous.

import { GlobalFonts } from "@napi-rs/canvas";
import { join } from "node:path";

const DOSSIER = join(import.meta.dirname, "..", "polices");

export const POLICE = {
  titre: "MX Bebas Neue",
  entete: "MX Montserrat",
  sous: "MX Montserrat Bold",
  arimo: "MX Arimo Bold",
  italique: "MX Arimo Bold Italic",
  pied: "MX Roboto Bold Italic",
  texte: "MX TikTok Sans",
  gras: "MX TikTok Sans SemiBold",
  lato: "MX Lato",
  arimoR: "MX Arimo",
  arimoI: "MX Arimo Italic",
} as const;

GlobalFonts.registerFromPath(join(DOSSIER, "BebasNeue-Regular.ttf"), POLICE.titre);
GlobalFonts.registerFromPath(join(DOSSIER, "Montserrat-Regular.ttf"), POLICE.entete);
GlobalFonts.registerFromPath(join(DOSSIER, "Montserrat-Bold.ttf"), POLICE.sous);
GlobalFonts.registerFromPath(join(DOSSIER, "Arimo-Bold.ttf"), POLICE.arimo);
GlobalFonts.registerFromPath(join(DOSSIER, "Arimo-Regular.ttf"), POLICE.arimoR);
GlobalFonts.registerFromPath(join(DOSSIER, "Arimo-Italic.ttf"), POLICE.arimoI);
GlobalFonts.registerFromPath(join(DOSSIER, "Arimo-BoldItalic.ttf"), POLICE.italique);
GlobalFonts.registerFromPath(join(DOSSIER, "Roboto-BoldItalic.ttf"), POLICE.pied);
GlobalFonts.registerFromPath(join(DOSSIER, "TikTokSans-Regular.ttf"), POLICE.texte);
GlobalFonts.registerFromPath(join(DOSSIER, "TikTokSans-SemiBold.ttf"), POLICE.gras);
GlobalFonts.registerFromPath(join(DOSSIER, "Lato-Regular.ttf"), POLICE.lato);
