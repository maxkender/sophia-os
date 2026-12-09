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
} as const;

GlobalFonts.registerFromPath(join(DOSSIER, "Arimo-Regular.ttf"), POLICE.texte);
GlobalFonts.registerFromPath(join(DOSSIER, "Arimo-Bold.ttf"), POLICE.gras);
