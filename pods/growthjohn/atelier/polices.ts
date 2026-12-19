// La police des remakes de @growthwithjohn2 (Bovary). Ses titres et ses
// paragraphes sont dans une Arial Narrow (reconnue le 17/12 en posant nos
// lignes sur les siennes). Nous en faisons une libre : Liberation Sans
// Regular (Red Hat / Ascender, SIL OFL 1.1, polices/OFL-Liberation.txt),
// resserrée à 82 % en largeur (la proportion d'Arial Narrow) avec fontTools,
// et renommée « GJ Etroite » (Liberation et Arimo sont des noms réservés par
// sa licence). Elle couvre le latin étendu des 7 langues (en, tr, hu, pt-BR,
// sr latin, it, pl : İ Ğ Ş Ő Ű Ą Ę Ł Ś Ź Ż Č Ć Đ Ã Õ Ç).

import { GlobalFonts } from "@napi-rs/canvas";
import { join } from "node:path";

const DOSSIER = join(import.meta.dirname, "..", "polices");

export const POLICE = {
  texte: "GJ Etroite",
} as const;

GlobalFonts.registerFromPath(join(DOSSIER, "GJEtroite-400.ttf"), POLICE.texte);
