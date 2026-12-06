// Les polices du compte modèle (@psychlab0), reprises de ses slides (relevé du
// 01/12), toutes en SIL OFL (polices/OFL-*.txt), avec le latin étendu des 7
// langues (en, hu, sr latin, it, ro, pt-BR, tr : ő ű č ć đ ș ț ã ç ğ ı ş).
// Enregistrées sous des noms à nous.
// - le titre de sa couverture (« psychology topics to explore when you're
//   bored ») : Playfair Display italique ;
// - ses points (« The Pygmalion Effect: ») et leurs définitions : Cormorant Garamond.

import { GlobalFonts } from "@napi-rs/canvas";
import { join } from "node:path";

const DOSSIER = join(import.meta.dirname, "..", "polices");

export const POLICE = {
  couverture: "PS Playfair Italique",
  texte: "PS Cormorant Garamond",
} as const;

GlobalFonts.registerFromPath(join(DOSSIER, "PlayfairDisplay-Italic-400.ttf"), POLICE.couverture);
GlobalFonts.registerFromPath(join(DOSSIER, "CormorantGaramond-400.ttf"), POLICE.texte);
