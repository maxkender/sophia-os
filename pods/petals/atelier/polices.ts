// La police des remakes de @petalsofemily. Ses slides sont en Arial (titres en
// gras, textes en normal, en minuscules, noirs) : on prend Arimo, la grotesque
// libre aux métriques d'Arial (SIL OFL 1.1, polices/OFL-Arimo.txt), qui couvre
// les 7 langues du palier 1 (en, hu, sr latin, it, pt-BR, ro, et le grec :
// ő ű ș ț ã õ ç č ć đ ž, α–ω avec leurs accents). Enregistrée sous un nom à nous.

import { GlobalFonts } from "@napi-rs/canvas";
import { join } from "node:path";

const DOSSIER = join(import.meta.dirname, "..", "polices");

export const POLICE = {
  texte: "PE Arimo",
  gras: "PE Arimo Gras",
  // Sa police étroite de certains posts (« rules for people who get attached
  // too fast ») : Archivo Narrow (SIL OFL 1.1, polices/OFL-ArchivoNarrow.txt),
  // qui n'a pas le grec ; le grec retombe sur Fira Sans Condensed (SIL OFL 1.1,
  // polices/OFL-FiraSansCondensed.txt), grotesque étroite de même allure.
  // Ses titres en Helvetica Medium (certains posts de @quiet_claire) : Arimo
  // à la graisse 550, une instance de la police variable d'Arimo (même licence,
  // polices/OFL-Arimo.txt), polices/Arimo-Medium.ttf.
  medium: "PE Arimo Medium",
  archivo: "PE Archivo Narrow",
  archivoGrec: "PE Fira Cond",
  // Le texte « Classique » de TikTok, posé par elle sur ses photos pleine page
  // (15/12) : TikTok Sans (SIL OFL 1.1, polices/OFL-TikTokSans.txt).
  tiktok: "PE TikTok Sans Medium",
  tiktokDemi: "PE TikTok Sans SemiBold",
} as const;

GlobalFonts.registerFromPath(join(DOSSIER, "Arimo-Regular.ttf"), POLICE.texte);
GlobalFonts.registerFromPath(join(DOSSIER, "Arimo-Bold.ttf"), POLICE.gras);
GlobalFonts.registerFromPath(join(DOSSIER, "ArchivoNarrow-Regular.ttf"), POLICE.archivo);
GlobalFonts.registerFromPath(join(DOSSIER, "FiraSansCondensed-Regular.ttf"), POLICE.archivoGrec);
GlobalFonts.registerFromPath(join(DOSSIER, "Arimo-Medium.ttf"), POLICE.medium);
GlobalFonts.registerFromPath(join(DOSSIER, "TikTokSans-Medium.ttf"), POLICE.tiktok);
GlobalFonts.registerFromPath(join(DOSSIER, "TikTokSans-SemiBold.ttf"), POLICE.tiktokDemi);
