// Les polices du compte modèle (@radiantnova7), reprises de ses slides
// (relevé du 01/12), toutes en SIL OFL (polices/OFL-Figtree.txt et
// OFL-TikTokSans.txt), avec le latin étendu (en, hu, sr latin, it, ro, pt-BR,
// tr : ő ű ș ț č ć ž đ ã ç ğ ı ş). Enregistrées sous des noms à nous.
// - le nom du repas (« Breakfast ») et les noms des ingrédients sous leurs
//   vignettes : Figtree ExtraBold (800), la plus proche de ses lettres ;
// - Figtree Bold (700, zone `graisse: 700`) : ses plats sous « Breakfast: » et
//   ses étiquettes plus fines de certains posts (02/12) ;
// - Arrondie (Quicksand modifiée, OFL, polices/OFL-Arrondie.txt ; zone
//   `police: "arrondie"`) : la police arrondie de ses posts de décembre ;
// - la phrase du plat (« Rye bread with greens and a fried egg… ») : Figtree Medium (500) ;
// - le titre blanc de la couverture (« healthy meals ideas ») : TikTok Sans,
//   la police « Classic » de TikTok qu'elle y pose ;
// - les libellés de la capture de Calyra : TikTok Sans (SemiBold et Regular), proche
//   de la police de l'appli (comme aux podz 42 et 43).

import { GlobalFonts } from "@napi-rs/canvas";
import { join } from "node:path";

const DOSSIER = join(import.meta.dirname, "..", "polices");

export const POLICE = {
  gras: "RN Figtree ExtraBold",
  bold: "RN Figtree Bold",
  arrondie: "RN Arrondie Bold",
  texte: "RN Figtree Medium",
  couverture: "RN TikTok Sans",
  appli: "RN TikTok Sans SemiBold",
  appliTexte: "RN TikTok Sans",
  opensans: "RN Open Sans Bold",
  archivo: "RN Archivo Black",
} as const;

GlobalFonts.registerFromPath(join(DOSSIER, "Figtree-800.ttf"), POLICE.gras);
GlobalFonts.registerFromPath(join(DOSSIER, "Figtree-500.ttf"), POLICE.texte);
GlobalFonts.registerFromPath(join(DOSSIER, "Figtree-700.ttf"), POLICE.bold);
GlobalFonts.registerFromPath(join(DOSSIER, "Arrondie-700.ttf"), POLICE.arrondie);
GlobalFonts.registerFromPath(join(DOSSIER, "TikTokSans-Regular.ttf"), POLICE.couverture);
GlobalFonts.registerFromPath(join(DOSSIER, "TikTokSans-SemiBold.ttf"), POLICE.appli);
// @primal_eur (15/12) : ses classements en Open Sans Bold, sa couverture en Archivo Black
// (OFL, polices/OFL-OpenSans-ArchivoBlack.txt).
GlobalFonts.registerFromPath(join(DOSSIER, "OpenSans-700.ttf"), POLICE.opensans);
GlobalFonts.registerFromPath(join(DOSSIER, "ArchivoBlack-400.ttf"), POLICE.archivo);
