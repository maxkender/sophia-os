// La police du compte modèle (@thinkuke), calée sur ses slides (relevé du
// 29/11) : Google Sans Flex (SIL OFL, polices/OFL-GoogleSansFlex.txt), les
// titres en 500, le paragraphe en 400. Elle couvre le latin étendu (hu, ro,
// cs, sk, pl, tr, lv, lt, hr, sr latin…) mais PAS le grec ni le cyrillique : pas de deck `el` ni `bg`.
// Enregistrée sous des noms à nous.

import { GlobalFonts } from "@napi-rs/canvas";
import { join } from "node:path";

const DOSSIER = join(import.meta.dirname, "..", "polices");

export const POLICE = {
  /** La couverture, les titres d'habitude, le nom et le bouton de la carte App Store. */
  titre: "TK Titre",
  /** Le paragraphe, la légende de couverture, le reste de la carte. */
  texte: "TK Texte",
} as const;

GlobalFonts.registerFromPath(join(DOSSIER, "GoogleSansFlex-500.ttf"), POLICE.titre);
GlobalFonts.registerFromPath(join(DOSSIER, "GoogleSansFlex-400.ttf"), POLICE.texte);
