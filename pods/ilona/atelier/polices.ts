// Les polices reprises du podz 51 (@radiantnova7, relevé du 01/12) ; au podz 60,
// son texte (@ilona.pdt) est en TikTok Sans SemiBold blanc cerné de noir (`POLICE.appli`), toutes en SIL OFL (polices/OFL-Figtree.txt et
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
  montserrat: "RN Montserrat SemiBold",
} as const;

GlobalFonts.registerFromPath(join(DOSSIER, "Figtree-800.ttf"), POLICE.gras);
GlobalFonts.registerFromPath(join(DOSSIER, "Figtree-500.ttf"), POLICE.texte);
GlobalFonts.registerFromPath(join(DOSSIER, "Figtree-700.ttf"), POLICE.bold);
GlobalFonts.registerFromPath(join(DOSSIER, "Arrondie-700.ttf"), POLICE.arrondie);
GlobalFonts.registerFromPath(join(DOSSIER, "TikTokSans-Regular.ttf"), POLICE.couverture);
GlobalFonts.registerFromPath(join(DOSSIER, "TikTokSans-SemiBold.ttf"), POLICE.appli);
// Montserrat SemiBold (OFL, polices/OFL-Montserrat.txt ; zone `police: "montserrat"`) : la police blanche ombrée de certains de ses posts (« Cómo tuve un glow up en 21 días », 10/12).
GlobalFonts.registerFromPath(join(DOSSIER, "Montserrat-SemiBold.ttf"), POLICE.montserrat);
