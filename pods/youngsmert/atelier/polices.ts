// Les polices des remakes de @youngsmertoo (Bovary). Ses titres (« 1.
// Realization: ») et ses paragraphes serrés sont en Archivo condensé, ses
// paragraphes larges en Archivo Black (Omnibus-Type, SIL OFL 1.1,
// polices/OFL-Archivo.txt), reconnues le 17/12 en posant nos lignes sur les
// siennes : instance statique de la police variable (fontTools, largeur 62,
// graisse 800) et Archivo Black. Elles couvrent le latin étendu des 7 langues
// (en, tr, hu, pt-BR, sr latin, it, pl : İ Ğ Ş Ő Ű Ą Ę Ł Ś Ź Ż Č Ć Đ Ã Õ Ç).
// Ses autres posts (« How to Get Ahead of 99% of People », « Why You
// Shouldn't Chase Love… ») sont dans une géométrique fine : ajoute-la ici
// (une police OFL, reconnue de la même façon) le jour où tu en refais un.
// Enregistrées sous des noms à nous.

import { GlobalFonts } from "@napi-rs/canvas";
import { join } from "node:path";

const DOSSIER = join(import.meta.dirname, "..", "polices");

export const POLICE = {
  titre: "YS Archivo Condense",
  etroit: "YS Archivo Condense",
  corps: "YS Archivo Black",
} as const;

GlobalFonts.registerFromPath(join(DOSSIER, "Archivo-Condense-800.ttf"), POLICE.titre);
GlobalFonts.registerFromPath(join(DOSSIER, "ArchivoBlack-400.ttf"), POLICE.corps);
