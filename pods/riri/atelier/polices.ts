// Les polices des remakes de @ririlvrx. Ses textes sont le style « Serif » de
// TikTok (un serif très gras, à la Tiempos) : on l'écrit en Source Serif 4
// Black (Adobe, SIL OFL 1.1, polices/OFL-SourceSerif4.txt), instance statique
// wght 900 / opsz 20 tirée de la police variable, choisie le 16/12 en
// superposant nos lignes aux siennes. Elle couvre le latin étendu des 7 langues
// (en, hu, tr, sr latin, it, pt-BR, pl : ő ű ğ ş ı İ č ć đ š ž ã õ ç ą ę ł ń ś ź ż).
// Son pseudo « ♡ ririlvrx ♡ » (style « Typewriter ») est toujours effacé, jamais
// réécrit. La carte Calyra garde l'Inter de l'appli (SIL OFL 1.1, polices/OFL-Inter.txt).
// Enregistrées sous des noms à nous.

import { GlobalFonts } from "@napi-rs/canvas";
import { join } from "node:path";

const DOSSIER = join(import.meta.dirname, "..", "polices");

export const POLICE = {
  texte: "RI Serif",
  carte: "Carte",
  carteGras: "CarteGras",
} as const;

GlobalFonts.registerFromPath(join(DOSSIER, "SourceSerif4-Black.ttf"), POLICE.texte);
GlobalFonts.registerFromPath(join(DOSSIER, "Inter-500.ttf"), POLICE.carte);
GlobalFonts.registerFromPath(join(DOSSIER, "Inter-700.ttf"), POLICE.carteGras);
