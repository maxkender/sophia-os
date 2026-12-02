// Les polices du compte modèle (@coolgirllegacy), reprises de ses slides
// (relevé du 01/12), toutes en SIL OFL (polices/OFL.txt), avec le latin
// étendu (en, hu, sr latin, it, ro, pt-BR, tr : ő ű ș ț ğ ş ı İ ã ç).
// Enregistrées sous des noms à nous.
// - ses cartes blanches (« Culture » et ses puces) : Inter (proche de la police système d'iOS) ;
// - ses titres blancs sur la photo (« topics to research / when you're bored ») : Playfair Display ;
// - ses paragraphes blancs sur la photo : Open Sans.

import { GlobalFonts } from "@napi-rs/canvas";
import { join } from "node:path";

const DOSSIER = join(import.meta.dirname, "..", "polices");

export const POLICE = {
  carte: "CG Inter",
  titreCarte: "CG Inter SemiBold",
  titre: "CG Playfair Display",
  texte: "CG Open Sans",
} as const;

GlobalFonts.registerFromPath(join(DOSSIER, "Inter-400.ttf"), POLICE.carte);
GlobalFonts.registerFromPath(join(DOSSIER, "Inter-600.ttf"), POLICE.titreCarte);
GlobalFonts.registerFromPath(join(DOSSIER, "PlayfairDisplay-400.ttf"), POLICE.titre);
GlobalFonts.registerFromPath(join(DOSSIER, "OpenSans-400.ttf"), POLICE.texte);
