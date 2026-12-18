// Les polices du compte modèle (@kai.maxed), reprises de ses slides Canva
// (relevé du 30/11), toutes en SIL OFL (polices/OFL.txt), avec le latin étendu
// (en, sr latin, hu, it, ro, de, tr : ğ ş ı İ ő ű ț). Enregistrées sous des noms à nous.
// - la couverture (« HOW TO / GET AN INSANE / GLOW UP ») : Anton ;
// - les en-têtes (« JAWLINE UPGRADE HABITS ») : Bebas Neue ;
// - les pastilles rouges (« Fix Your Posture ») : Barlow 600 ;
// - les légendes sous les images : Poppins 500 ;
// - ses astuces numérotées (« 2 . Vaseline for Eyes ») : Roboto 400, ombré ;
// - leurs explications (« Helps lock in moisture… ») : Open Sans 600, espacé ;
// - les légendes en capitales grasses de ses grilles « GO FROM MID » : Montserrat 800 ;
// - ses titres en minuscules condensées (« Healthy hair ») : Oswald 600 ; ses points numérotés : Poppins 400 ;
// - ses titres serif de « 7 THINGS KILLING YOUR ATTRACTIVENESS » : Gelasio 500, ombré ;
//   leurs puces et leur FIX : Questrial épaissie et espacée, « FIX : » en Bebas vert ;
// - ses titres soulignés et ses points « 01 / Mewing » de « HOW TO BECOME INSTANTLY ATTRACTIVE » : League Gothic ;
// - @toji.gym1 (3:4, fond gris) : texte en DM Sans 400 et ses mots en gras en DM Sans 700 ; sa couverture en Archivo Narrow 700 ;
// - ses tier lists de coupes par forme de visage (« Diamond », « Great / Mid / Trash ») : Arimo 700 ;
// - la carte de l'appli Calyra : TikTok Sans, proche de la police de l'appli.

import { GlobalFonts } from "@napi-rs/canvas";
import { join } from "node:path";

const DOSSIER = join(import.meta.dirname, "..", "polices");

export const POLICE = {
  couverture: "KX Anton",
  entete: "KX Bebas Neue",
  pastille: "KX Barlow SemiBold",
  legende: "KX Poppins Medium",
  tiktokRegulier: "KX TikTok Sans",
  titre: "KX Roboto",
  conseil: "KX Open Sans SemiBold",
  gras: "KX Montserrat ExtraBold",
  manchette: "KX Oswald SemiBold",
  fin: "KX Poppins Regular",
  serif: "KX Gelasio Medium",
  geo: "KX Questrial",
  gothique: "KX League Gothic",
  dm: "KX DM Sans",
  dmGras: "KX DM Sans Bold",
  archivo: "KX Archivo Narrow Bold",
  arimo: "KX Arimo Bold",
} as const;

const fichiers: Record<string, string> = {
  [POLICE.couverture]: "Anton-400.ttf",
  [POLICE.entete]: "BebasNeue-400.ttf",
  [POLICE.pastille]: "Barlow-600.ttf",
  [POLICE.legende]: "Poppins-500.ttf",
  [POLICE.tiktokRegulier]: "TikTokSans-Regular.ttf",
  [POLICE.titre]: "Roboto-400.ttf",
  [POLICE.conseil]: "OpenSans-600.ttf",
  [POLICE.gras]: "Montserrat-800.ttf",
  [POLICE.manchette]: "Oswald-600.ttf",
  [POLICE.fin]: "Poppins-400.ttf",
  [POLICE.serif]: "Gelasio-500.ttf",
  [POLICE.geo]: "Questrial-400.ttf",
  [POLICE.gothique]: "LeagueGothic-400.ttf",
  [POLICE.dm]: "DMSans-400.ttf",
  [POLICE.dmGras]: "DMSans-700.ttf",
  [POLICE.archivo]: "ArchivoNarrow-700.ttf",
  [POLICE.arimo]: "Arimo-700.ttf",
};
for (const [nom, f] of Object.entries(fichiers)) GlobalFonts.registerFromPath(join(DOSSIER, f), nom);
