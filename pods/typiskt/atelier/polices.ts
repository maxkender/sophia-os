// Les polices des remakes de @typisktadhd. Ses slides sont faites dans Canva :
// ses textes sont en Bree Serif (TypeTogether, SIL OFL 1.1,
// polices/OFL-BreeSerif.txt), mesurée le 15/12 en superposant nos lignes aux
// siennes (même chasse au pixel près). Elle couvre le latin étendu des 7 langues
// (sv, en, hu, tr, sr latin, it, pt-BR : å ä ö ő ű ğ ş ı İ č ć đ š ž ã õ ç).
// Son « ADHD » manuscrit de couverture n'a pas d'équivalent libre : quand la
// langue écrit « ADHD », on GARDE ses pixels ; sinon (« TDAH », « DEHB »,
// « ADHD-val »), on l'écrit en Fredoka Bold (SIL OFL 1.1,
// polices/OFL-Fredoka.txt), penchée comme la sienne. Enregistrées sous des noms à nous.

import { GlobalFonts } from "@napi-rs/canvas";
import { join } from "node:path";

const DOSSIER = join(import.meta.dirname, "..", "polices");

export const POLICE = {
  texte: "TY Bree",
  main: "TY Fredoka",
} as const;

/** La pente de son « ADHD » manuscrit (tan de l'angle, vers la droite). */
export const PENTE_MAIN = 0.13;

GlobalFonts.registerFromPath(join(DOSSIER, "BreeSerif-Regular.ttf"), POLICE.texte);
GlobalFonts.registerFromPath(join(DOSSIER, "Fredoka-Bold.ttf"), POLICE.main);
