// Les polices du compte modèle (@fitgirlglowup), reprises de ses slides
// (relevé du 01/12), toutes en SIL OFL (polices/OFL*.txt), avec le latin
// étendu des 7 langues (en, hu, sr latin, it, ro, pt-BR, tr : ő ű ș ț č ć đ ğ ş ı İ ã ç).
// Enregistrées sous des noms à nous.
// - ses titres et ses noms d'exercices (« GLUTE MAXIMUS », « HIP THRUST ») :
//   League Gothic, condensée, épaissie d'un trait au rendu ;
// - ses mots manuscrits (« properly », « 2 or 3 ») : Great Vibes ;
// - ses phrases (sa slide d'appli) : Nunito 700, et 600 dans ses cases ;
// - les libellés de la capture de Calyra : TikTok Sans, proche de la police de l'appli.
// Ses slides crème (« I want to start training at home », 02/12) :
// - ses titres et ses noms d'exercices, ronds et très gras : Paytone One (Lilita
//   One, plus proche encore, n'a ni ő, ű, ș, ț, ğ, ş, č, ć, đ) ;
// - ses pastilles orange et ses mots en gras : Nunito 800.

import { GlobalFonts } from "@napi-rs/canvas";
import { join } from "node:path";

const DOSSIER = join(import.meta.dirname, "..", "polices");

export const POLICE = {
  titre: "FG League Gothic",
  script: "FG Great Vibes",
  texte: "FG Nunito Bold",
  texteLeger: "FG Nunito SemiBold",
  appli: "FG TikTok Sans",
  appliGras: "FG Nunito Bold",
  rond: "FG Paytone One",
  texteNoir: "FG Nunito ExtraBold",
} as const;

GlobalFonts.registerFromPath(join(DOSSIER, "LeagueGothic-400.ttf"), POLICE.titre);
GlobalFonts.registerFromPath(join(DOSSIER, "GreatVibes-400.ttf"), POLICE.script);
GlobalFonts.registerFromPath(join(DOSSIER, "Nunito-700.ttf"), POLICE.texte);
GlobalFonts.registerFromPath(join(DOSSIER, "Nunito-600.ttf"), POLICE.texteLeger);
GlobalFonts.registerFromPath(join(DOSSIER, "TikTokSans-Regular.ttf"), POLICE.appli);
GlobalFonts.registerFromPath(join(DOSSIER, "PaytoneOne-400.ttf"), POLICE.rond);
GlobalFonts.registerFromPath(join(DOSSIER, "Nunito-800.ttf"), POLICE.texteNoir);
