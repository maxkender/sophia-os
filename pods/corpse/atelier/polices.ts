// La police des remakes de @corpseprize. Ses slides sont en grotesque neutre
// (une Helvetica d'appli de montage, en minuscules, noire, sans graisse) :
// on prend Arimo, la grotesque libre aux mêmes métriques (SIL OFL 1.1,
// polices/OFL-Arimo.txt), qui couvre le latin étendu des 7 langues (en, hu,
// sr latin, it, pt-BR, ro, tr : ő ű ș ț ğ ş ı İ ã õ ç č ć đ ž). Enregistrée
// sous un nom à nous.

import { GlobalFonts } from "@napi-rs/canvas";
import { join } from "node:path";

const DOSSIER = join(import.meta.dirname, "..", "polices");

export const POLICE = {
  texte: "CP Arimo",
  gras: "CP Arimo Gras",
} as const;

GlobalFonts.registerFromPath(join(DOSSIER, "Arimo-Regular.ttf"), POLICE.texte);
GlobalFonts.registerFromPath(join(DOSSIER, "Arimo-Bold.ttf"), POLICE.gras);

// Ses chiffres sont en serif (« 2026 recap », « 30 minutes ») : un sous-ensemble
// 0-9 de Liberation Serif (SIL OFL 1.1, métriques de Times), placé devant Arimo
// dans la pile de polices des posts qui ont `chiffresSerif` : seuls les chiffres
// le prennent, le reste retombe sur Arimo.
export const CHIFFRES = "CP Chiffres";
GlobalFonts.registerFromPath(join(DOSSIER, "LiberationSerif-Chiffres.ttf"), CHIFFRES);
