// Les polices des remakes de @biendicho.app (Bovary), reconnues le 17/12 en
// superposant nos lignes aux siennes :
// - TikTok Sans (SIL OFL 1.1, polices/OFL-TikTokSans.txt), en SemiBold (600) :
//   le texte de ses portraits « caballero » (« en vez de «aguas» », « di »,
//   « «Le ruego extreme precauciones…» »), blanc liseré de noir comme le texte
//   « classique » de TikTok ;
// - DM Serif Display (Colophon Foundry, SIL OFL 1.1,
//   polices/OFL-DMSerifDisplay.txt), droit et italique : ses cartes vertes
//   (« bien dicho », le numéro, le mot, les titres ; le mot barré, l'exemple et
//   ses lignes saumon en italique) ;
// - Inter (Rasmus Andersson, SIL OFL 1.1, polices/OFL-Inter.txt) : les petits
//   textes de ses cartes (syllabes, définitions, « Desliza → », ses pastilles
//   « EN VEZ DE » et « DI », son bouton crème) et le badge App Store.
// Elles couvrent le latin étendu des 7 langues (es, en, tr, hu, pt-BR, sr
// latin, it). Enregistrées sous des noms à nous.

import { GlobalFonts } from "@napi-rs/canvas";
import { join } from "node:path";

const DOSSIER = join(import.meta.dirname, "..", "polices");

export const POLICE = {
  tiktok: "BD TikTok Sans 600",
  serif: "BD DM Serif Display",
  serifIt: "BD DM Serif Display italique",
  inter: "BD Inter 400",
  interMoyen: "BD Inter 500",
  interSemi: "BD Inter 600",
} as const;
export type Police = keyof typeof POLICE;

GlobalFonts.registerFromPath(join(DOSSIER, "TikTokSans-600.ttf"), POLICE.tiktok);
GlobalFonts.registerFromPath(join(DOSSIER, "DMSerifDisplay-400.ttf"), POLICE.serif);
GlobalFonts.registerFromPath(join(DOSSIER, "DMSerifDisplay-400i.ttf"), POLICE.serifIt);
GlobalFonts.registerFromPath(join(DOSSIER, "Inter-400.ttf"), POLICE.inter);
GlobalFonts.registerFromPath(join(DOSSIER, "Inter-500.ttf"), POLICE.interMoyen);
GlobalFonts.registerFromPath(join(DOSSIER, "Inter-600.ttf"), POLICE.interSemi);
