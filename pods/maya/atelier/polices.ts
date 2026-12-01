// Les polices du compte modèle (@maya.muscu), reprises de ses slides Canva
// (relevé du 30/11), toutes en SIL OFL (polices/OFL.txt), avec le latin étendu
// (fr, en, sr latin, hu, it, ro, de…). Enregistrées sous des noms à nous.
// - les titres (« grand fessier ✦ », « taille fine ✦ »), les numéros et les
//   noms d'exercices : Playfair Display 800 et 700, serré ;
// - le reste (sous-titres en italique, paragraphe, légendes, badges) :
//   Cormorant Garamond 400, 400 italique et 600 ;
// - le texte de la couverture (le texte natif de TikTok) : TikTok Sans ;
// - la carte de l'appli Calyra : TikTok Sans, proche de la police de l'appli.

import { GlobalFonts } from "@napi-rs/canvas";
import { join } from "node:path";

const DOSSIER = join(import.meta.dirname, "..", "polices");

export const POLICE = {
  titre: "MY Playfair 800",
  titreGras: "MY Playfair 700",
  texte: "MY Cormorant",
  texteItalique: "MY Cormorant Italic",
  texteGras: "MY Cormorant SemiBold",
  tiktok: "MY TikTok Sans Medium",
  tiktokRegulier: "MY TikTok Sans",
  tiktokGras: "MY TikTok Sans SemiBold",
} as const;

const fichiers: Record<string, string> = {
  [POLICE.titre]: "PlayfairDisplay-800.ttf",
  [POLICE.titreGras]: "PlayfairDisplay-700.ttf",
  [POLICE.texte]: "CormorantGaramond-400.ttf",
  [POLICE.texteItalique]: "CormorantGaramond-400i.ttf",
  [POLICE.texteGras]: "CormorantGaramond-600.ttf",
  [POLICE.tiktok]: "TikTokSans-Medium.ttf",
  [POLICE.tiktokRegulier]: "TikTokSans-Regular.ttf",
  [POLICE.tiktokGras]: "TikTokSans-SemiBold.ttf",
};
for (const [nom, f] of Object.entries(fichiers)) GlobalFonts.registerFromPath(join(DOSSIER, f), nom);
