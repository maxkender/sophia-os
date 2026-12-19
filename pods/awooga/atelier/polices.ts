// Les polices des remakes de @awoogaworld. Ses titres (« EYEBROW SLIT »,
// « JUNK FOOD ») sont des capitales géométriques très grasses : on les écrit en
// Poppins Bold (Indian Type Foundry, SIL OFL 1.1, polices/OFL-Poppins.txt),
// choisie le 16/12 en superposant nos lignes aux siennes. Elle couvre le latin
// étendu des 7 langues (en, tr, hu, pt-BR, sr latin, it, pl : İ Ğ Ş Ő Ű Ą Ę Ł Ś Ź Ż Č Ć Đ Ã Õ Ç).
// Les cartes de filtres TikTok de ses slides restent les siennes, au pixel près.
// La carte Calyra garde l'Inter de l'appli (SIL OFL 1.1, polices/OFL-Inter.txt).
// Enregistrées sous des noms à nous.

import { GlobalFonts } from "@napi-rs/canvas";
import { join } from "node:path";

const DOSSIER = join(import.meta.dirname, "..", "polices");

export const POLICE = {
  texte: "AW Poppins",
  carte: "Carte",
  carteGras: "CarteGras",
  /** Ses légendes TikTok (« glow up tips », « go from this ») : TikTok Sans SemiBold (SIL OFL 1.1, polices/OFL-TikTokSans.txt). */
  tiktok: "AW TikTok",
  /** Le secours des signes absents de nos polices (le « ∞ » de sa couverture) : DejaVu Sans Bold (licence libre, polices/LICENCE-DejaVu.txt). */
  secours: "AW DejaVu",
} as const;

GlobalFonts.registerFromPath(join(DOSSIER, "Poppins-Bold.ttf"), POLICE.texte);
GlobalFonts.registerFromPath(join(DOSSIER, "Inter-500.ttf"), POLICE.carte);
GlobalFonts.registerFromPath(join(DOSSIER, "Inter-700.ttf"), POLICE.carteGras);
GlobalFonts.registerFromPath(join(DOSSIER, "TikTokSans-SemiBold.ttf"), POLICE.tiktok);
GlobalFonts.registerFromPath(join(DOSSIER, "DejaVuSans-Bold.ttf"), POLICE.secours);
