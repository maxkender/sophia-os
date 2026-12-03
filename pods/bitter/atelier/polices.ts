// Les polices du compte modèle (@bittersheeps), reprises de ses slides (relevé
// du 02/12) : une grotesque étroite et légère, en minuscules, avec son
// italique pour ses exemples et ses notes. Archivo Narrow (SIL OFL,
// polices/OFL-ArchivoNarrow.txt) est la plus proche, avec le latin étendu
// (en, hu, sr latin, it, ro, pt-BR, tr : ő ű ș ț ğ ş ı İ ã õ ç). Enregistrées
// sous un nom à nous.

import { GlobalFonts } from "@napi-rs/canvas";
import { join } from "node:path";

const DOSSIER = join(import.meta.dirname, "..", "polices");

export const POLICE = {
  texte: "BS Archivo Narrow",
  italique: "BS Archivo Narrow Italic",
  moyen: "BS Archivo Narrow Medium",
} as const;

GlobalFonts.registerFromPath(join(DOSSIER, "ArchivoNarrow-Regular.ttf"), POLICE.texte);
GlobalFonts.registerFromPath(join(DOSSIER, "ArchivoNarrow-Italic.ttf"), POLICE.italique);
GlobalFonts.registerFromPath(join(DOSSIER, "ArchivoNarrow-Medium.ttf"), POLICE.moyen);
