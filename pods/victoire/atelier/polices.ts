// La police du compte modèle (@victoire.km24) : un Times noir, son titre
// en gras (relevé du 02/12). Liberation Serif, aux mêmes mesures que le Times,
// en SIL OFL (polices/OFL-LiberationSerif.txt), avec le latin étendu des 7
// langues (it, en, hu, sr et hr latin, pt-BR, ro, tr, de, sk, es : ő ű č ć đ ș ț ã ç ğ ı ş ä ö ü ß ľ ĺ ŕ ô ñ ¿ ¡).
// Enregistrée sous des noms à nous.

import { GlobalFonts } from "@napi-rs/canvas";
import { join } from "node:path";

const DOSSIER = join(import.meta.dirname, "..", "polices");

export const POLICE = {
  texte: "PG Serif",
  gras: "PG Serif Gras",
} as const;

GlobalFonts.registerFromPath(join(DOSSIER, "LiberationSerif-Regular.ttf"), POLICE.texte);
GlobalFonts.registerFromPath(join(DOSSIER, "LiberationSerif-Bold.ttf"), POLICE.gras);
