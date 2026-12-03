// La police du compte modèle (@pagine.disciplina) : un Times noir, son titre
// en gras (relevé du 02/12). Liberation Serif, aux mêmes mesures que le Times,
// en SIL OFL (polices/OFL-LiberationSerif.txt), avec le latin étendu des 7
// langues (it, en, hu, sr latin, pt-BR, ro, tr : ő ű č ć đ ș ț ã ç ğ ı ş).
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
