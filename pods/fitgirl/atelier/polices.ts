// Les polices du compte modèle (@fitgirlglowup), reprises de ses slides
// (relevé du 01/12), toutes en SIL OFL (polices/OFL*.txt), avec le latin
// étendu des 7 langues (en, hu, sr latin, it, ro, pt-BR, tr : ő ű ș ț č ć đ ğ ş ı İ ã ç).
// Enregistrées sous des noms à nous.
// - ses titres et ses noms d'exercices (« GLUTE MAXIMUS », « HIP THRUST ») :
//   League Gothic, condensée, épaissie d'un trait au rendu ;
// - ses mots manuscrits (« properly », « 2 or 3 ») : Great Vibes ;
// - ses phrases (sa slide d'appli) : Nunito 700, et 600 dans ses cases ;
// - les libellés de la capture de Calyra : TikTok Sans, proche de la police de l'appli.
// Ses slides crème (« I want to start training at home », 02/12) :
// - ses titres et ses noms d'exercices, ronds et très gras : Paytone One (Lilita
//   One, plus proche encore, n'a ni ő, ű, ș, ț, ğ, ş, č, ć, đ) ;
// - ses pastilles orange et ses mots en gras : Nunito 800.
// Ses slides serif (« Want a rounder booty? », 03/12) : Source Serif 4 Black (ses
// titres), Source Serif 4 Italic 600 (ses sous-titres), Inter 500 à 700 (ses étiquettes
// espacées, ses noms d'exercices, ses phrases).
// Ses posts « notes » (« You will NOT get abs until you understand this », 04/12) :
// DM Sans 400 et 700 (ses notes iPhone, ses planches d'anatomie), TikTok Sans 600
// (le texte de sa couverture photo).
// Ses posts « exercices » sur fond blanc (« MAKE LEGS & GLUTES YOUR NEXT FOCUS », 06/12) :
// Anton (ses titres), Roboto Condensed 600 et 700 (ses annotations, ses pastilles).
// Ses repas « by your goal » (07/12) : Archivo 900 étroit (ses titres), Nunito 900 (ses étiquettes).
// Ses exercices sur fond rose pâle (« LOWER-BELLY POOCH », 08/12) : Barlow Condensed Black (ses titres),
// ExtraBold (ses pastilles), Black Italic et ExtraBold Italic (ses étiquettes au pinceau, ses chiffres) ;
// licence dans polices/OFL-Barlow.txt. Sa slide d'appli : Outfit 900 (son titre ; polices/OFL-Outfit.txt),
// DM Sans Medium Italic (sa phrase du bas).

import { GlobalFonts } from "@napi-rs/canvas";
import { join } from "node:path";

const DOSSIER = join(import.meta.dirname, "..", "polices");

export const POLICE = {
  titre: "FG League Gothic",
  script: "FG Great Vibes",
  texte: "FG Nunito Bold",
  texteLeger: "FG Nunito SemiBold",
  appli: "FG TikTok Sans",
  appliGras: "FG Nunito Bold",
  rond: "FG Paytone One",
  texteNoir: "FG Nunito ExtraBold",
  serif: "FG Source Serif Black",
  italique: "FG Source Serif Italic",
  sans: "FG Inter Medium",
  sansDemi: "FG Inter SemiBold",
  sansGras: "FG Inter Bold",
  notes: "FG DM Sans",
  notesGras: "FG DM Sans Bold",
  tiktok: "FG TikTok Sans SemiBold",
  anton: "FG Anton",
  cond: "FG Roboto Condensed Bold",
  condDemi: "FG Roboto Condensed SemiBold",
  archivo: "FG Archivo Black Condensed",
  nunito9: "FG Nunito Black",
  barlow: "FG Barlow Condensed Black",
  barlowGras: "FG Barlow Condensed ExtraBold",
  barlowDemi: "FG Barlow Condensed Bold",
  barlowI: "FG Barlow Condensed Black Italic",
  barlowGrasI: "FG Barlow Condensed ExtraBold Italic",
  outfit: "FG Outfit Black",
  notesI: "FG DM Sans Medium Italic",
  mont: "FG Montserrat",
  montDemi: "FG Montserrat SemiBold",
  montGras: "FG Montserrat Bold",
  montNoir: "FG Montserrat ExtraBold",
  montMoyen: "FG Montserrat Medium",
  oswald: "FG Oswald SemiBold",
  oswaldGras: "FG Oswald Bold",
  oswaldFin: "FG Oswald Regular",
  playfair: "FG Playfair Display Black",
  playfairI: "FG Playfair Display Bold Italic",
  serifEtroit: "FG Noto Serif Condensed ExtraBold",
  serifTexte: "FG Noto Serif SemiCondensed",
  sacramento: "FG Sacramento",
  italiqueFin: "FG Source Serif 4 Italic Display",
  playfairL: "FG Playfair Display Black Lnum",
  cookie: "FG Cookie",
} as const;

GlobalFonts.registerFromPath(join(DOSSIER, "LeagueGothic-400.ttf"), POLICE.titre);
GlobalFonts.registerFromPath(join(DOSSIER, "GreatVibes-400.ttf"), POLICE.script);
GlobalFonts.registerFromPath(join(DOSSIER, "Nunito-700.ttf"), POLICE.texte);
GlobalFonts.registerFromPath(join(DOSSIER, "Nunito-600.ttf"), POLICE.texteLeger);
GlobalFonts.registerFromPath(join(DOSSIER, "TikTokSans-Regular.ttf"), POLICE.appli);
GlobalFonts.registerFromPath(join(DOSSIER, "PaytoneOne-400.ttf"), POLICE.rond);
GlobalFonts.registerFromPath(join(DOSSIER, "Nunito-800.ttf"), POLICE.texteNoir);
GlobalFonts.registerFromPath(join(DOSSIER, "SourceSerif4-900.ttf"), POLICE.serif);
GlobalFonts.registerFromPath(join(DOSSIER, "SourceSerif4-Italic-600.ttf"), POLICE.italique);
GlobalFonts.registerFromPath(join(DOSSIER, "Inter-500.ttf"), POLICE.sans);
GlobalFonts.registerFromPath(join(DOSSIER, "Inter-600.ttf"), POLICE.sansDemi);
GlobalFonts.registerFromPath(join(DOSSIER, "Inter-700.ttf"), POLICE.sansGras);
GlobalFonts.registerFromPath(join(DOSSIER, "DMSans-400.ttf"), POLICE.notes);
GlobalFonts.registerFromPath(join(DOSSIER, "DMSans-700.ttf"), POLICE.notesGras);
GlobalFonts.registerFromPath(join(DOSSIER, "TikTokSans-600.ttf"), POLICE.tiktok);
GlobalFonts.registerFromPath(join(DOSSIER, "Anton-400.ttf"), POLICE.anton);
GlobalFonts.registerFromPath(join(DOSSIER, "RobotoCondensed-700.ttf"), POLICE.cond);
GlobalFonts.registerFromPath(join(DOSSIER, "RobotoCondensed-600.ttf"), POLICE.condDemi);
GlobalFonts.registerFromPath(join(DOSSIER, "Archivo-900-66.ttf"), POLICE.archivo);
GlobalFonts.registerFromPath(join(DOSSIER, "Nunito-900.ttf"), POLICE.nunito9);
GlobalFonts.registerFromPath(join(DOSSIER, "BarlowCondensed-Black.ttf"), POLICE.barlow);
GlobalFonts.registerFromPath(join(DOSSIER, "BarlowCondensed-ExtraBold.ttf"), POLICE.barlowGras);
GlobalFonts.registerFromPath(join(DOSSIER, "BarlowCondensed-Bold.ttf"), POLICE.barlowDemi);
GlobalFonts.registerFromPath(join(DOSSIER, "BarlowCondensed-BlackItalic.ttf"), POLICE.barlowI);
GlobalFonts.registerFromPath(join(DOSSIER, "BarlowCondensed-ExtraBoldItalic.ttf"), POLICE.barlowGrasI);
GlobalFonts.registerFromPath(join(DOSSIER, "Outfit-900.ttf"), POLICE.outfit);
GlobalFonts.registerFromPath(join(DOSSIER, "DMSans-Italic-500.ttf"), POLICE.notesI);
// Ses slides à cartes lavande (fg-010, « Every part of your BACK matters ») : Montserrat (OFL, copiée du podz charl).
// Ses « 75 exercises » (fg-011) : Montserrat ExtraBold (ses titres, ses noms d’exercices), Medium (ses sous-titres, ses notes).
// Son planning de la semaine (fg-012) : Oswald SemiBold (ses légendes), Bold (ses jours) ; polices/OFL-Oswald.txt.
// Ses planches « GYM / HOME » (fg-013) : Playfair Display Black et Bold Italic (ses titres, sa phrase du bas),
// Noto Serif Condensed ExtraBold (ses noms d’exercices), Oswald Regular (ses séries) ; OFL-Playfair.txt, OFL-NotoSerif.txt.
GlobalFonts.registerFromPath(join(DOSSIER, "Montserrat-Regular.ttf"), POLICE.mont);
GlobalFonts.registerFromPath(join(DOSSIER, "Montserrat-SemiBold.ttf"), POLICE.montDemi);
GlobalFonts.registerFromPath(join(DOSSIER, "Montserrat-Bold.ttf"), POLICE.montGras);
GlobalFonts.registerFromPath(join(DOSSIER, "Montserrat-ExtraBold.ttf"), POLICE.montNoir);
GlobalFonts.registerFromPath(join(DOSSIER, "Montserrat-Medium.ttf"), POLICE.montMoyen);
GlobalFonts.registerFromPath(join(DOSSIER, "Oswald-600.ttf"), POLICE.oswald);
GlobalFonts.registerFromPath(join(DOSSIER, "Oswald-700.ttf"), POLICE.oswaldGras);
GlobalFonts.registerFromPath(join(DOSSIER, "Oswald-400.ttf"), POLICE.oswaldFin);
GlobalFonts.registerFromPath(join(DOSSIER, "PlayfairDisplay-900.ttf"), POLICE.playfair);
GlobalFonts.registerFromPath(join(DOSSIER, "PlayfairDisplay-Italic-700.ttf"), POLICE.playfairI);
GlobalFonts.registerFromPath(join(DOSSIER, "NotoSerif-Condensed-800.ttf"), POLICE.serifEtroit);
GlobalFonts.registerFromPath(join(DOSSIER, "NotoSerif-SemiCondensed-400.ttf"), POLICE.serifTexte);
GlobalFonts.registerFromPath(join(DOSSIER, "Sacramento-400.ttf"), POLICE.sacramento);
GlobalFonts.registerFromPath(join(DOSSIER, "SourceSerif4-Italic-Display-450.ttf"), POLICE.italiqueFin);
GlobalFonts.registerFromPath(join(DOSSIER, "PlayfairDisplay-900-lnum.ttf"), POLICE.playfairL);
GlobalFonts.registerFromPath(join(DOSSIER, "BiscuitScript-400.ttf"), POLICE.cookie);
