// Les polices des remakes de @fluencytok (Bovary). Ses titres (« 5 - Julius
// Caesar ») et ses paragraphes sont en Hanken Grotesk (Alfredo Marco Pradil,
// SIL OFL 1.1, polices/OFL-HankenGrotesk.txt), reconnue le 16/12 en superposant
// nos lignes aux siennes : graisse 350 (titres serrés, paragraphes presque à
// plat), 700 pour ses citations en gras. Instances statiques de la police
// variable (fontTools). Elle couvre le latin étendu des 7 langues (en, tr, hu,
// pt-BR, sr latin, it, pl : İ Ğ Ş Ő Ű Ą Ę Ł Ś Ź Ż Č Ć Đ Ã Õ Ç).
// La carte App Store de Bovary garde l'Inter (SIL OFL 1.1, polices/OFL-Inter.txt).
// Enregistrées sous des noms à nous.

import { GlobalFonts } from "@napi-rs/canvas";
import { join } from "node:path";

const DOSSIER = join(import.meta.dirname, "..", "polices");

export const POLICE = {
  texte: "FL Hanken",
  gras: "FL Hanken Gras",
  carte: "Carte",
  carteGras: "CarteGras",
} as const;

GlobalFonts.registerFromPath(join(DOSSIER, "HankenGrotesk-350.ttf"), POLICE.texte);
GlobalFonts.registerFromPath(join(DOSSIER, "HankenGrotesk-700.ttf"), POLICE.gras);
GlobalFonts.registerFromPath(join(DOSSIER, "Inter-500.ttf"), POLICE.carte);
GlobalFonts.registerFromPath(join(DOSSIER, "Inter-700.ttf"), POLICE.carteGras);
