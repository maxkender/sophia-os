// Les polices du compte modèle (@inkform.fit), reprises de ses slides (relevé
// du 01/12), toutes en SIL OFL (polices/OFL.txt et OFL-TikTokSans.txt), avec
// le latin étendu (fr, en, hu, sr latin, it, ro, pt-BR, de, tr : ő ű ș ț ğ ş ı ã ç).
// Enregistrées sous des noms à nous.
// - ses titres et ses noms d'exercices (« EAT TO MAINTAIN », « GOBLET SQUAT ») :
//   Barlow Condensed 900 ;
// - ses pastilles roses (« MESOMORPH · KEY 2 ») : Nunito Sans 800, espacé ;
// - ses textes (« enough to fuel your lifts ») : Nunito Sans 400, en gras 700 ;
// - la couverture (« IDENTIFY YOUR BODY TYPE ») : Abril Fatface ; ses étiquettes
//   (« ECTOMORPH ») : Montserrat 800 ;
// - les libellés de la capture de Calyra : TikTok Sans, proche de la police de l'appli.

import { GlobalFonts } from "@napi-rs/canvas";
import { join } from "node:path";

const DOSSIER = join(import.meta.dirname, "..", "polices");

export const POLICE = {
  titre: "IK Barlow Condensed Black",
  pastille: "IK Nunito Sans ExtraBold",
  texte: "IK Nunito Sans",
  gras: "IK Nunito Sans Bold",
  appli: "IK TikTok Sans",
  serif: "IK Abril Fatface",
  etiquette: "IK Montserrat ExtraBold",
  /** Ses semaines d'entraînement et de repas (« MONDAY », 4,4 M) : son serif condensé (Playfair Display resserré), sa ligne en italique, ses petites notes manuscrites. */
  playfair: "IK Playfair Display Black",
  playfairGras: "IK Playfair Display Bold",
  playfairNormal: "IK Playfair Display",
  italique: "IK Playfair Display Italic",
  script: "IK Dancing Script",
  /** Ses semaines au gabarit simple (« WHICH DO YOU PREFER? », 496 k) : Barlow Condensed, Roboto Condensed pour ses puces. */
  barlow500: "IK Barlow Condensed Medium",
  barlow700: "IK Barlow Condensed Bold",
  barlow800: "IK Barlow Condensed ExtraBold",
  roboto: "IK Roboto Condensed",
  /** Sa semaine « every meal » (114 k) : Barlow Semi Condensed, Source Sans 3. */
  semi800: "IK Barlow Semi Condensed ExtraBold",
  semi900: "IK Barlow Semi Condensed Black",
  source: "IK Source Sans 3 Medium",
  sourceGras: "IK Source Sans 3 Bold",
  poppins: "IK Poppins ExtraBold",
  /** Ses carnets en 9:16 (19/09) : titres au pinceau, notes manuscrites. */
  pinceau: "IK Caveat Brush",
  main: "IK Patrick Hand",
  carnet: "IK Architects Daughter",
  /** Ses fiches sur papier quadrillé (24/09) : Carlito (le dessin de Lato, avec tous les accents). */
  carlito: "IK Carlito",
  carlitoGras: "IK Carlito Bold",
  /** Sa semaine « salle / maison » (10/10) : Oswald pour ses titres, Nunito Sans pour ses listes, ses accroches en Nunito Sans italique. */
  oswald600: "IK Oswald SemiBold",
  oswald700: "IK Oswald Bold",
  nunito600: "IK Nunito Sans SemiBold",
  nunitoItal: "IK Nunito Sans SemiBold Italic",
  nunitoItalGras: "IK Nunito Sans ExtraBold Italic",
  source600: "IK Source Sans 3 SemiBold",
  /** @tipsconlorena : son italique noir (« EN CASA », « BÍCEPS »). */
  dmItal: "IK DM Serif Display Italic",
  andikaGras: "IK Andika Bold",
  andika: "IK Andika",
  noto: "IK Noto Sans",
  notoGras: "IK Noto Sans Bold",
  notoItalNoir: "IK Noto Sans Black Italic",
  gelasio: "IK Gelasio Bold",
  tinos: "IK Tinos",
  tinosGras: "IK Tinos Bold",
  // Le grec (palier 2, 17/12) : aucune de ses polices latines ne l'a ; ces polices le prennent en relais, glyphe par glyphe.
  grecSans: "IK Grec Sans",
  // Le grec de ses polices condensées (Barlow Condensed, Oswald…) : Noto Sans à 62,5 % de largeur (18/12).
  grecCond: "IK Grec Sans Condensed Bold",
  grecCond800: "IK Grec Sans Condensed ExtraBold",
  grecCondNoir: "IK Grec Sans Condensed Black",
  grecSans600: "IK Grec Sans SemiBold",
  grecSansGras: "IK Grec Sans Bold",
  grecSans800: "IK Grec Sans ExtraBold",
  grecSansNoirItal: "IK Grec Sans Black Italic",
  grecSerif: "IK Grec Serif",
  grecSerifGras: "IK Grec Serif Bold",
  grecSerifNoir: "IK Grec Serif Black",
  grecSerifItal: "IK Grec Serif Bold Italic",
  grecTexteGras: "IK Grec Serif Text Bold",
} as const;

const fichiers: Record<string, string> = {
  [POLICE.titre]: "BarlowCondensed-900.ttf",
  [POLICE.pastille]: "NunitoSans-800.ttf",
  [POLICE.texte]: "NunitoSans-400.ttf",
  [POLICE.gras]: "NunitoSans-700.ttf",
  [POLICE.appli]: "TikTokSans-Regular.ttf",
  [POLICE.serif]: "AbrilFatface-400.ttf",
  [POLICE.etiquette]: "Montserrat-800.ttf",
  [POLICE.playfair]: "PlayfairDisplay-900.ttf",
  [POLICE.playfairGras]: "PlayfairDisplay-700.ttf",
  [POLICE.playfairNormal]: "PlayfairDisplay-400.ttf",
  [POLICE.italique]: "PlayfairDisplay-500i.ttf",
  [POLICE.script]: "DancingScript-500.ttf",
  [POLICE.barlow500]: "BarlowCondensed-500.ttf",
  [POLICE.barlow700]: "BarlowCondensed-700.ttf",
  [POLICE.barlow800]: "BarlowCondensed-800.ttf",
  [POLICE.roboto]: "RobotoCondensed-400.ttf",
  [POLICE.semi800]: "BarlowSemiCondensed-800.ttf",
  [POLICE.semi900]: "BarlowSemiCondensed-900.ttf",
  [POLICE.source]: "SourceSans3-500.ttf",
  [POLICE.sourceGras]: "SourceSans3-700.ttf",
  [POLICE.poppins]: "Poppins-800.ttf",
  [POLICE.pinceau]: "CaveatBrush-400.ttf",
  [POLICE.main]: "PatrickHand-400.ttf",
  [POLICE.carnet]: "ArchitectsDaughter-400.ttf",
  [POLICE.carlito]: "Carlito-400.ttf",
  [POLICE.carlitoGras]: "Carlito-700.ttf",
  [POLICE.oswald600]: "Oswald-600.ttf",
  [POLICE.oswald700]: "Oswald-700.ttf",
  [POLICE.nunito600]: "NunitoSans-600.ttf",
  [POLICE.nunitoItal]: "NunitoSans-600i.ttf",
  [POLICE.nunitoItalGras]: "NunitoSans-800i.ttf",
  [POLICE.source600]: "SourceSans3-600.ttf",
  [POLICE.dmItal]: "DMSerifDisplay-400i.ttf",
  [POLICE.andikaGras]: "Andika-700.ttf",
  [POLICE.andika]: "Andika-400.ttf",
  [POLICE.noto]: "NotoSans-400.ttf",
  [POLICE.notoGras]: "NotoSans-700.ttf",
  [POLICE.notoItalNoir]: "NotoSans-900i.ttf",
  [POLICE.gelasio]: "Gelasio-700.ttf",
  [POLICE.tinos]: "Tinos-400.ttf",
  [POLICE.tinosGras]: "Tinos-700.ttf",
  [POLICE.grecSans]: "Grec-noto-sans-greek-400-normal.ttf",
  [POLICE.grecCond]: "Grec-noto-sans-greek-cond-700.ttf",
  [POLICE.grecCond800]: "Grec-noto-sans-greek-cond-800.ttf",
  [POLICE.grecCondNoir]: "Grec-noto-sans-greek-cond-900.ttf",
  [POLICE.grecSans600]: "Grec-noto-sans-greek-600-normal.ttf",
  [POLICE.grecSansGras]: "Grec-noto-sans-greek-700-normal.ttf",
  [POLICE.grecSans800]: "Grec-noto-sans-greek-800-normal.ttf",
  [POLICE.grecSansNoirItal]: "Grec-noto-sans-greek-900-italic.ttf",
  [POLICE.grecSerif]: "Grec-noto-serif-display-greek-400-normal.ttf",
  [POLICE.grecSerifGras]: "Grec-noto-serif-display-greek-700-normal.ttf",
  [POLICE.grecSerifNoir]: "Grec-noto-serif-display-greek-900-normal.ttf",
  [POLICE.grecSerifItal]: "Grec-noto-serif-display-greek-700-italic.ttf",
  [POLICE.grecTexteGras]: "Grec-noto-serif-greek-700-normal.ttf",
};
for (const [nom, f] of Object.entries(fichiers)) GlobalFonts.registerFromPath(join(DOSSIER, f), nom);
