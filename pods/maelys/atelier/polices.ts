// La police des remakes de @maelys.nrr. Ses slides sont en Arial Narrow noir
// (une appli de montage) : mesurée sur ses 20 lignes du 07/12, sa largeur est
// 0,81 fois celle d'Arial, pour toutes ses tailles. On prend donc Arimo, la
// grotesque libre aux métriques d'Arial (SIL OFL 1.1, polices/OFL-Arimo.txt),
// compressée à l'horizontale de `ETROIT` au rendu : c'est ce qu'est Arial
// Narrow. Elle couvre le latin étendu des 7 langues (fr, en, hu, sr latin, it,
// pt-BR, ro : é è ê ç œ ő ű č ć đ š ž ã õ ș ț ă î â). Enregistrée sous un nom à nous.

import { GlobalFonts } from "@napi-rs/canvas";
import { join } from "node:path";

const DOSSIER = join(import.meta.dirname, "..", "polices");

export const POLICE = {
  texte: "MA Arimo",
  /** Ses textes incrustés sur photo (l'éditeur de TikTok) : TikTok Sans demi-gras (SIL OFL 1.1, polices/OFL-TikTokSans.txt). */
  tiktok: "MA TikTok Sans",
  /** Ses captures de notes (le texte d'un téléphone) : Inter (SIL OFL 1.1, polices/OFL-Inter.txt), au plus près de la police système. */
  notes: "MA Inter",
  "notes-italique": "MA Inter Italique",
  "notes-gras": "MA Inter Gras",
} as const;
export type NomPolice = keyof typeof POLICE;

/**
 * Sa compression horizontale (Arial Narrow ≈ 0,81 × Arial), mesurée en
 * superposant nos slides françaises aux siennes (07/12) : 0,8195 pour ses
 * titres (82 px), 0,808 pour ses textes (48,6 px).
 */
export const ETROIT = { titre: 0.8195, texte: 0.808 } as const;

GlobalFonts.registerFromPath(join(DOSSIER, "Arimo-Regular.ttf"), POLICE.texte);
GlobalFonts.registerFromPath(join(DOSSIER, "TikTokSans-600.ttf"), POLICE.tiktok);
GlobalFonts.registerFromPath(join(DOSSIER, "Inter-Regular.ttf"), POLICE.notes);
GlobalFonts.registerFromPath(join(DOSSIER, "Inter-Italic.ttf"), POLICE["notes-italique"]);
GlobalFonts.registerFromPath(join(DOSSIER, "Inter-SemiBold.ttf"), POLICE["notes-gras"]);
