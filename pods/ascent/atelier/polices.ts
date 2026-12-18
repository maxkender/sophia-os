// Les polices du compte modèle (@ascentialism, relevé du 10/12) : ses titres
// en Instrument Serif (un mot en italique corail), son texte en sans condensé
// léger (Fira Sans Condensed Light, le gras en Regular). En grec, ses titres en
// Noto Serif Display Condensed Light (Instrument Serif n'a pas de grec ; Fira
// Sans Condensed l'a). Toutes en SIL OFL (polices/OFL-*.txt), avec le latin
// étendu des 7 langues. Son gabarit « serif de livre » (« The Modern Polymath's Free
// Yale Curriculum ») : Crimson Text, en grec EB Garamond (11/12) (hu ő ű, sr č ć đ, pt-BR ã ç, ro ș ț). Enregistrées sous
// des noms à nous.

import { GlobalFonts } from "@napi-rs/canvas";
import { join } from "node:path";

const DOSSIER = join(import.meta.dirname, "..", "polices");

export const POLICE = {
  titre: "AS Titre",
  titreItalique: "AS Titre Italique",
  titreGrec: "AS Titre Grec",
  titreGrecItalique: "AS Titre Grec Italique",
  texte: "AS Texte",
  gras: "AS Texte Gras",
  italique: "AS Texte Italique",
  /** Son gabarit « serif de livre » (Yale curriculum, 11/12) : Crimson Text, titres et texte. */
  livre: "AS Livre",
  /** En grec, EB Garamond (Crimson Text n'a pas de grec). */
  livreGrec: "AS Livre Grec",
  /** Son gabarit « papier crème » (Rabbit Holes Worth Falling Down, 11/12) : son texte en Inter Display (opsz 32, grec compris). */
  papier: "AS Papier",
  /** Son gras du gabarit papier (« **Books like:** », 12/12) : Inter Display SemiBold. */
  papierGras: "AS Papier Gras",
  /** Ses définitions en capitales sur photo (« Words for Intellectual Longing », 14/12) : Inter Display Medium (opsz 32, wght 500). */
  papierMoyen: "AS Papier Moyen",
  /** Sa boîte de titre TikTok en serif gras (« 5 YouTube videos for beginner polymaths », 15/12) : Gelasio Bold, chiffres alignés. */
  classique: "AS Classique",
  /** En grec (Gelasio n'en a pas) : Noto Serif Display ExtraBold. */
  classiqueGrec: "AS Classique Grec",
  /** Ses intertitres en boîte grise (roadmap, 15/12) : Gelasio Medium, chiffres alignés (épaissi au rendu par `contour`). */
  classiqueMoyen: "AS Classique Moyen",
  /** Le texte TikTok de ses slides (roadmap, 15/12) : TikTok Sans Regular, Medium pour « **…** ». */
  tiktok: "AS TikTok",
  /** Son attribution en gras géométrique (« Marcus Aurelius, Meditations, 5.1 », 15/12) : League Spartan Bold. */
  spartan: "AS Spartan",
  tiktokMoyen: "AS TikTok Moyen",
  /** Ses mots et leurs définitions sur photo (« words for the feelings », 13/12) : Cormorant Garamond Medium (en grec EB Garamond). */
  cormorant: "AS Cormorant",
  /** Son italique en Cormorant (« 4 habits to become a polymath », 17/12). */
  cormorantItalique: "AS Cormorant Italique",
} as const;

GlobalFonts.registerFromPath(join(DOSSIER, "InstrumentSerif-Regular.ttf"), POLICE.titre);
GlobalFonts.registerFromPath(join(DOSSIER, "InstrumentSerif-Italic.ttf"), POLICE.titreItalique);
GlobalFonts.registerFromPath(join(DOSSIER, "NotoSerifDisplay-CondensedLight.ttf"), POLICE.titreGrec);
GlobalFonts.registerFromPath(join(DOSSIER, "NotoSerifDisplay-CondensedLightItalic.ttf"), POLICE.titreGrecItalique);
GlobalFonts.registerFromPath(join(DOSSIER, "FiraSansCondensed-Light.ttf"), POLICE.texte);
GlobalFonts.registerFromPath(join(DOSSIER, "FiraSansCondensed-Regular.ttf"), POLICE.gras);
GlobalFonts.registerFromPath(join(DOSSIER, "FiraSansCondensed-LightItalic.ttf"), POLICE.italique);
GlobalFonts.registerFromPath(join(DOSSIER, "CrimsonText-Regular.ttf"), POLICE.livre);
GlobalFonts.registerFromPath(join(DOSSIER, "EBGaramond-Regular.ttf"), POLICE.livreGrec);
GlobalFonts.registerFromPath(join(DOSSIER, "InterDisplay-Regular.ttf"), POLICE.papier);
GlobalFonts.registerFromPath(join(DOSSIER, "InterDisplay-SemiBold.ttf"), POLICE.papierGras);
GlobalFonts.registerFromPath(join(DOSSIER, "InterDisplay-Medium.ttf"), POLICE.papierMoyen);
GlobalFonts.registerFromPath(join(DOSSIER, "GelasioLF-Bold.ttf"), POLICE.classique);
GlobalFonts.registerFromPath(join(DOSSIER, "NotoSerifDisplay-ExtraBold.ttf"), POLICE.classiqueGrec);
GlobalFonts.registerFromPath(join(DOSSIER, "GelasioLF-Medium.ttf"), POLICE.classiqueMoyen);
GlobalFonts.registerFromPath(join(DOSSIER, "TikTokSans-Regular.ttf"), POLICE.tiktok);
GlobalFonts.registerFromPath(join(DOSSIER, "LeagueSpartan-Bold.ttf"), POLICE.spartan);
GlobalFonts.registerFromPath(join(DOSSIER, "TikTokSans-Medium.ttf"), POLICE.tiktokMoyen);
GlobalFonts.registerFromPath(join(DOSSIER, "CormorantGaramond-Medium.ttf"), POLICE.cormorant);
GlobalFonts.registerFromPath(join(DOSSIER, "CormorantGaramond-400i.ttf"), POLICE.cormorantItalique);
