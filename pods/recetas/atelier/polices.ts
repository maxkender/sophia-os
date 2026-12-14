// Les polices des comptes modèles (@recetassaludables_3, @diyetteyz), reprises
// de leurs slides (relevé du 01/12), toutes en SIL OFL (polices/OFL.txt et
// OFL-TikTokSans.txt), avec le latin étendu (es, en, hu, sr latin, it, ro,
// pt-BR, tr : ñ á ő ű ș ț ã ç ğ ş ı). Enregistrées sous des noms à nous.
// - le titre de couverture de @recetassaludables_3 : Oswald 600 ;
// - ses jours et ses aliments : DM Serif Display ;
// - la phrase des collages de @diyetteyz : TikTok Sans Medium ;
// - les libellés de la capture de Calyra : TikTok Sans.

import { GlobalFonts } from "@napi-rs/canvas";
import { existsSync } from "node:fs";
import { join } from "node:path";

const DOSSIER = join(import.meta.dirname, "..", "polices");

export const POLICE = {
  titre: "RC Oswald SemiBold",
  serif: "RC DM Serif Display",
  tiktok: "RC TikTok Sans Medium",
  texte: "RC TikTok Sans",
  gras: "RC TikTok Sans SemiBold",
} as const;

GlobalFonts.registerFromPath(join(DOSSIER, "Oswald-600.ttf"), POLICE.titre);
GlobalFonts.registerFromPath(join(DOSSIER, "DMSerifDisplay-400.ttf"), POLICE.serif);
GlobalFonts.registerFromPath(join(DOSSIER, "TikTokSans-Medium.ttf"), POLICE.tiktok);
GlobalFonts.registerFromPath(join(DOSSIER, "TikTokSans-Regular.ttf"), POLICE.texte);
GlobalFonts.registerFromPath(join(DOSSIER, "TikTokSans-SemiBold.ttf"), POLICE.gras);

// Leurs emoji (❌ ✅ 💬 🥗 ☕) : la police couleur du système, en secours derrière
// chacune des nôtres (police() l'ajoute), si elle est là.
const EMOJI = "/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf";
export const EMOJI_OK = existsSync(EMOJI) && !!GlobalFonts.registerFromPath(EMOJI, "RC Emoji");
