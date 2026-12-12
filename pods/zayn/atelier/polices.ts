// Les polices du compte modèle (@zayn.calisthenics), reprises de ses slides
// (relevé du 02/12), toutes en SIL OFL (polices/OFL.txt, OFL-TikTokSans.txt,
// Inter-LICENSE.txt), avec le latin étendu (en, hu, sr latin, it, ro, pt-BR, tr :
// ő ű ș ț ã ç ğ ş ı İ). Enregistrées sous des noms à nous.
// - ses titres (« Cheeks », « How to fix Face puffiness ») et ses pastilles
//   (« Air Hold ») : Inter Bold ; ses séries (« 3 × 30s ») : Inter SemiBold ;
// - ses grands titres de muscle (« Sixpack », « Arms ») : Inter Black ;
// - le grand titre de sa slide d'appli (« USE MAXED AI ») : Oswald SemiBold ;
// - les libellés de la capture de Calyra : TikTok Sans.

import { GlobalFonts } from "@napi-rs/canvas";
import { join } from "node:path";

const DOSSIER = join(import.meta.dirname, "..", "polices");

export const POLICE = {
  inter: "ZY Inter Bold",
  noir: "ZY Inter Black",
  interMoyen: "ZY Inter SemiBold",
  grand: "ZY Oswald SemiBold",
  texte: "ZY TikTok Sans",
  gras: "ZY TikTok Sans SemiBold",
  tiktok: "ZY TikTok Sans Medium",
  // les légendes de son 2e compte modèle (@guiafitness69, 12/12) : Barlow Bold (OFL-Barlow.txt)
  barlow: "ZY Barlow Bold",
} as const;

GlobalFonts.registerFromPath(join(DOSSIER, "Inter-Bold.otf"), POLICE.inter);
GlobalFonts.registerFromPath(join(DOSSIER, "Inter-Black.ttf"), POLICE.noir);
GlobalFonts.registerFromPath(join(DOSSIER, "Inter-SemiBold.ttf"), POLICE.interMoyen);
GlobalFonts.registerFromPath(join(DOSSIER, "Oswald-600.ttf"), POLICE.grand);
GlobalFonts.registerFromPath(join(DOSSIER, "TikTokSans-Regular.ttf"), POLICE.texte);
GlobalFonts.registerFromPath(join(DOSSIER, "TikTokSans-SemiBold.ttf"), POLICE.gras);
GlobalFonts.registerFromPath(join(DOSSIER, "TikTokSans-Medium.ttf"), POLICE.tiktok);
GlobalFonts.registerFromPath(join(DOSSIER, "Barlow-Bold.ttf"), POLICE.barlow);
