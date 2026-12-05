// Générateur du post (zones et textes des 7 langues) : depuis pods/fitgirl/outils/, `node fg002.mjs`, puis `npm run rendu`.
import { createCanvas, GlobalFonts } from "../node_modules/@napi-rs/canvas/index.js";
import { readFileSync, writeFileSync } from "node:fs";
const R = "../";
GlobalFonts.registerFromPath(R + "polices/PaytoneOne-400.ttf", "P");
GlobalFonts.registerFromPath(R + "polices/Nunito-800.ttf", "N8");
GlobalFonts.registerFromPath(R + "polices/Nunito-600.ttf", "N6");
const g = createCanvas(10, 10).getContext("2d");
// la taille qui donne à son texte anglais sa largeur mesurée chez elle
const taillePour = (police, texte, largeur) => { g.font = `100px "${police}"`; return Math.round((100 * largeur) / g.measureText(texte.replace(/\*/g, "")).width * 10) / 10; };
const LG = ["en", "hu", "sr", "it", "ro", "pt-BR", "tr"];
const POST = "7703267930292702494";
const URL = `https://www.tiktok.com/@fitgirlglowup/photo/${POST}`;
const img = (n) => `images/siennes/${POST}/${n}.jpg`;
const fg1 = JSON.parse(readFileSync(R + "posts/fg-001.json", "utf8"));
const CARTE = Object.fromEntries(LG.map((l) => [l, fg1.slides[5][l].carte]));
const TT = taillePour("P", "FULL BODY + CORE", 896);
const SOMBRE = "#962804", TITRE = "#9C2603", ROSE = "#F0459A";

// ---- les jours : leurs mesures (nom : x, haut de capitale, bas, x du dessin ; pastille : x, y, l, h)
const JOURS = [
  { n: 2, carte: 538, bas: [[44, 500, 446, 30], [585, 500, 451, 30]], titre: ["DAY 1:", "FULL BODY + *CORE*"], items: [
    { nom: [68, 572, 615, 508], p: [68, 632, 225, 56], en: ["SQUAT", "3 × 15"] },
    { nom: [69, 789, 825, 594], p: [68, 845, 247, 57], en: ["KNEE PUSH-UP", "3 × 8-12"] },
    { nom: [69, 1003, 1039, 552], p: [68, 1064, 380, 60], en: ["ALTERNATING LUNGE", "3 × 10 each leg"] },
    { nom: [69, 1258, 1294, 605], p: [68, 1318, 232, 58], en: ["GLUTE BRIDGE", "3 × 15"] },
    { nom: [70, 1463, 1499, 678], p: [68, 1522, 255, 60], en: ["PLANK", "3 × 30 s"] } ] },
  { n: 3, carte: 527, bas: [[44, 500, 992, 10]], titre: ["DAY 2:", "LEGS + *GLUTES*"], items: [
    { nom: [68, 561, 597, 520], p: [68, 614, 236, 58], en: ["SUMO SQUAT", "4 × 12"] },
    { nom: [68, 771, 850, 547], p: [69, 865, 235, 58], en: ["BACKPACK ROMANIAN\nDEADLIFT", "3 × 12"], deux: true },
    { nom: [69, 1020, 1056, 545], p: [68, 1079, 364, 60], en: ["REVERSE LUNGE", "3 × 10 each leg"] },
    { nom: [68, 1245, 1281, 643], p: [69, 1302, 365, 60], en: ["SINGLE-LEG BRIDGE", "3 × 10 each leg"] },
    { nom: [68, 1457, 1492, 592], p: [68, 1515, 246, 60], en: ["CALF RAISE", "3 × 20"] } ] },
  { n: 4, carte: 526, bas: [[44, 500, 992, 16]], titre: ["DAY 3:", "UPPER BODY + *CORE*"], items: [
    { nom: [65, 549, 583, 546], p: [62, 602, 220, 59], en: ["INCLINE PUSH-UP", "3 × 10"] },
    { nom: [65, 779, 815, 510], p: [62, 834, 220, 59], en: ["BACKPACK ROW", "4 × 12"] },
    { nom: [65, 1003, 1037, 543], p: [62, 1057, 220, 60], en: ["BOTTLE SHOULDER PRESS", "3 × 12"] },
    { nom: [65, 1240, 1276, 518], p: [62, 1295, 222, 60], en: ["CHAIR DIPS", "3 × 10"] },
    { nom: [65, 1473, 1509, 498], p: [62, 1527, 319, 57], en: ["DEAD BUG", "3 × 10 each side"] } ] },
  { n: 6, carte: 543, bas: [[44, 500, 486, 35], [610, 500, 190, 35], [900, 500, 136, 35]], titre: ["DAY 4:", "CARDIO + *MOBILITY*"], items: [
    { nom: [76, 570, 605, 518], p: [74, 627, 238, 60], en: ["MARCH IN PLACE", "4 × 1 min"] },
    { nom: [75, 797, 832, 541], p: [74, 852, 234, 60], en: ["JUMPING JACKS", "4 × 30 s"] },
    { nom: [76, 1033, 1069, 541], p: [74, 1090, 238, 60], en: ["MOUNTAIN CLIMBERS", "3 × 30 s"] },
    { nom: [76, 1253, 1288, 509], p: [74, 1308, 323, 58], en: ["BIRD DOG", "3 × 10 each side"] },
    { nom: [77, 1457, 1492, 551], p: [74, 1513, 216, 60], en: ["HIP MOBILITY", "5 min"] } ] },
  { n: 7, src: 6, carte: 531, bas: [[44, 500, 992, 22]], titre: ["DAY 5:", "GLUTES + *CORE*"], items: [
    { nom: [62, 562, 600, 534], p: [61, 622, 230, 60], en: ["PAUSE SQUAT", "3 × 12"] },
    { nom: [63, 790, 828, 582], p: [61, 849, 235, 61], en: ["FROG PUMPS", "3 × 20"] },
    { nom: [63, 998, 1036, 579], p: [61, 1059, 351, 60], en: ["DONKEY KICK", "3 × 15 each leg"] },
    { nom: [61, 1235, 1272, 438], p: [61, 1295, 370, 60], en: ["SIDE PLANK", "3 × 25 s each side"] },
    { nom: [63, 1457, 1494, 580], p: [62, 1518, 232, 61], en: ["REVERSE CRUNCH", "3 × 12"] } ] },
];
// slide 5 (Day 4) de son post est notre 6, son 6 (Day 5) notre 7 ; nos slides 2, 3, 4 sont ses 2, 3, 4.
JOURS[3].src = 5;

// ---- les traductions
const T = {
  "DAY 1:": { hu: "1. NAP:", sr: "DAN 1:", it: "GIORNO 1:", ro: "ZIUA 1:", "pt-BR": "DIA 1:", tr: "1. GÜN:" },
  "DAY 2:": { hu: "2. NAP:", sr: "DAN 2:", it: "GIORNO 2:", ro: "ZIUA 2:", "pt-BR": "DIA 2:", tr: "2. GÜN:" },
  "DAY 3:": { hu: "3. NAP:", sr: "DAN 3:", it: "GIORNO 3:", ro: "ZIUA 3:", "pt-BR": "DIA 3:", tr: "3. GÜN:" },
  "DAY 4:": { hu: "4. NAP:", sr: "DAN 4:", it: "GIORNO 4:", ro: "ZIUA 4:", "pt-BR": "DIA 4:", tr: "4. GÜN:" },
  "DAY 5:": { hu: "5. NAP:", sr: "DAN 5:", it: "GIORNO 5:", ro: "ZIUA 5:", "pt-BR": "DIA 5:", tr: "5. GÜN:" },
  "FULL BODY + *CORE*": { hu: "TELJES TEST + *TÖRZS*", sr: "CELO TELO + *CORE*", it: "TOTAL BODY + *CORE*", ro: "TOT CORPUL + *CORE*", "pt-BR": "CORPO TODO + *CORE*", tr: "TÜM VÜCUT + *CORE*" },
  "LEGS + *GLUTES*": { hu: "LÁB + *FARIZOM*", sr: "NOGE + *GLUTEUS*", it: "GAMBE + *GLUTEI*", ro: "PICIOARE + *FESIERI*", "pt-BR": "PERNAS + *GLÚTEOS*", tr: "BACAK + *KALÇA*" },
  "UPPER BODY + *CORE*": { hu: "FELSŐTEST + *TÖRZS*", sr: "GORNJI DEO + *CORE*", it: "PARTE ALTA + *CORE*", ro: "PARTEA DE SUS + *CORE*", "pt-BR": "SUPERIORES + *CORE*", tr: "ÜST VÜCUT + *CORE*" },
  "CARDIO + *MOBILITY*": { hu: "KARDIÓ + *MOBILITÁS*", sr: "KARDIO + *MOBILNOST*", it: "CARDIO + *MOBILITÀ*", ro: "CARDIO + *MOBILITATE*", "pt-BR": "CARDIO + *MOBILIDADE*", tr: "KARDİYO + *MOBİLİTE*" },
  "GLUTES + *CORE*": { hu: "FARIZOM + *TÖRZS*", sr: "GLUTEUS + *CORE*", it: "GLUTEI + *CORE*", ro: "FESIERI + *CORE*", "pt-BR": "GLÚTEOS + *CORE*", tr: "KALÇA + *CORE*" },
  SQUAT: { hu: "GUGGOLÁS", sr: "ČUČANJ", it: "SQUAT", ro: "GENUFLEXIUNI", "pt-BR": "AGACHAMENTO", tr: "SQUAT" },
  "KNEE PUSH-UP": { hu: "TÉRDELŐ FEKVŐTÁMASZ", sr: "SKLEK NA KOLENIMA", it: "PIEGAMENTI SULLE GINOCCHIA", ro: "FLOTĂRI PE GENUNCHI", "pt-BR": "FLEXÃO COM JOELHOS", tr: "DİZ ÜSTÜ ŞINAV" },
  "ALTERNATING LUNGE": { hu: "VÁLTOTT KITÖRÉS", sr: "NAIZMENIČNI ISKORACI", it: "AFFONDI ALTERNATI", ro: "FANDĂRI ALTERNATIVE", "pt-BR": "AFUNDO ALTERNADO", tr: "DÖNÜŞÜMLÜ LUNGE" },
  "GLUTE BRIDGE": { hu: "FARIZOMHÍD", sr: "GLUTEUS MOST", it: "PONTE GLUTEI", ro: "POD PENTRU FESIERI", "pt-BR": "PONTE DE GLÚTEO", tr: "KALÇA KÖPRÜSÜ" },
  PLANK: { hu: "PLANK", sr: "PLANK", it: "PLANK", ro: "PLANK", "pt-BR": "PRANCHA", tr: "PLANK" },
  "SUMO SQUAT": { hu: "SZUMÓ GUGGOLÁS", sr: "SUMO ČUČANJ", it: "SUMO SQUAT", ro: "GENUFLEXIUNI SUMO", "pt-BR": "AGACHAMENTO SUMÔ", tr: "SUMO SQUAT" },
  "BACKPACK ROMANIAN\nDEADLIFT": { hu: "ROMÁN FELHÚZÁS\nHÁTIZSÁKKAL", sr: "RUMUNSKO MRTVO\nDIZANJE S RANCEM", it: "STACCO RUMENO\nCON LO ZAINO", ro: "ÎNDREPTĂRI ROMÂNEȘTI\nCU RUCSACUL", "pt-BR": "STIFF\nCOM MOCHILA", tr: "ÇANTAYLA ROMANIAN\nDEADLIFT" },
  "REVERSE LUNGE": { hu: "HÁTRAFELÉ KITÖRÉS", sr: "ISKORAK UNAZAD", it: "AFFONDI INDIETRO", ro: "FANDĂRI ÎNAPOI", "pt-BR": "AFUNDO REVERSO", tr: "GERİYE LUNGE" },
  "SINGLE-LEG BRIDGE": { hu: "EGYLÁBAS HÍD", sr: "MOST NA JEDNOJ NOZI", it: "PONTE SU UNA GAMBA", ro: "POD PE UN PICIOR", "pt-BR": "PONTE UNILATERAL", tr: "TEK BACAK KÖPRÜ" },
  "CALF RAISE": { hu: "VÁDLIEMELÉS", sr: "PODIZANJE NA PRSTE", it: "CALF RAISE", ro: "RIDICĂRI PE VÂRFURI", "pt-BR": "PANTURRILHA EM PÉ", tr: "BALDIR KALDIRMA" },
  "INCLINE PUSH-UP": { hu: "EMELT KEZES FEKVŐTÁMASZ", sr: "SKLEK NA POVIŠENJU", it: "PIEGAMENTI INCLINATI", ro: "FLOTĂRI ÎNCLINATE", "pt-BR": "FLEXÃO INCLINADA", tr: "EĞİMLİ ŞINAV" },
  "BACKPACK ROW": { hu: "EVEZÉS HÁTIZSÁKKAL", sr: "VESLANJE S RANCEM", it: "REMATORE CON ZAINO", ro: "RAMEZARE CU RUCSACUL", "pt-BR": "REMADA COM MOCHILA", tr: "ÇANTAYLA ROW" },
  "BOTTLE SHOULDER PRESS": { hu: "VÁLLNYOMÁS PALACKKAL", sr: "POTISAK S FLAŠAMA", it: "LENTO AVANTI CON BOTTIGLIE", ro: "PRESĂ UMERI CU STICLE", "pt-BR": "OMBRO COM GARRAFAS", tr: "ŞİŞEYLE OMUZ PRES" },
  "CHAIR DIPS": { hu: "TOLÓDZKODÁS SZÉKEN", sr: "PROPADANJA NA STOLICI", it: "DIP SULLA SEDIA", ro: "DIPS PE SCAUN", "pt-BR": "TRÍCEPS NA CADEIRA", tr: "SANDALYEDE DİPS" },
  "DEAD BUG": { hu: "DEAD BUG", sr: "DEAD BUG", it: "DEAD BUG", ro: "DEAD BUG", "pt-BR": "DEAD BUG", tr: "DEAD BUG" },
  "MARCH IN PLACE": { hu: "HELYBEN JÁRÁS", sr: "MARŠ U MESTU", it: "MARCIA SUL POSTO", ro: "MERS PE LOC", "pt-BR": "MARCHA NO LUGAR", tr: "YERİNDE YÜRÜYÜŞ" },
  "JUMPING JACKS": { hu: "TERPESZUGRÁS", sr: "JUMPING JACKS", it: "JUMPING JACKS", ro: "JUMPING JACKS", "pt-BR": "POLICHINELO", tr: "JUMPING JACK" },
  "MOUNTAIN CLIMBERS": { hu: "HEGYMÁSZÓ", sr: "PLANINAR", it: "MOUNTAIN CLIMBER", ro: "MOUNTAIN CLIMBERS", "pt-BR": "ESCALADOR", tr: "MOUNTAIN CLIMBER" },
  "BIRD DOG": { hu: "BIRD DOG", sr: "BIRD DOG", it: "BIRD DOG", ro: "BIRD DOG", "pt-BR": "PERDIGUEIRO", tr: "BIRD DOG" },
  "HIP MOBILITY": { hu: "CSÍPŐMOBILIZÁLÁS", sr: "MOBILNOST KUKOVA", it: "MOBILITÀ DELL'ANCA", ro: "MOBILITATE ȘOLDURI", "pt-BR": "MOBILIDADE DE QUADRIL", tr: "KALÇA MOBİLİTESİ" },
  "PAUSE SQUAT": { hu: "GUGGOLÁS MEGÁLLÁSSAL", sr: "ČUČANJ SA PAUZOM", it: "SQUAT CON PAUSA", ro: "GENUFLEXIUNI CU PAUZĂ", "pt-BR": "AGACHAMENTO COM PAUSA", tr: "DURAKLAMALI SQUAT" },
  "FROG PUMPS": { hu: "FROG PUMP", sr: "FROG PUMPS", it: "FROG PUMP", ro: "FROG PUMPS", "pt-BR": "FROG PUMP", tr: "FROG PUMP" },
  "DONKEY KICK": { hu: "HÁTRARÚGÁS", sr: "DONKEY KICK", it: "DONKEY KICK", ro: "DONKEY KICKS", "pt-BR": "COICE", tr: "DONKEY KICK" },
  "SIDE PLANK": { hu: "OLDALSÓ PLANK", sr: "BOČNI PLANK", it: "PLANK LATERALE", ro: "PLANK LATERAL", "pt-BR": "PRANCHA LATERAL", tr: "YAN PLANK" },
  "REVERSE CRUNCH": { hu: "FORDÍTOTT HASPRÉS", sr: "OBRNUTI TRBUŠNJACI", it: "CRUNCH INVERSO", ro: "ABDOMENE INVERSE", "pt-BR": "ABDOMINAL INVERTIDO", tr: "TERS MEKİK" },
};
const MOTS = { // ses pastilles
  "each leg": { hu: "lábanként", sr: "po nozi", it: "per gamba", ro: "pe picior", "pt-BR": "cada perna", tr: "her bacak" },
  "each side": { hu: "oldalanként", sr: "po strani", it: "per lato", ro: "pe parte", "pt-BR": "cada lado", tr: "her taraf" },
};
const pastille = (en, l) => {
  if (l === "en") return en;
  let s = en;
  for (const [k, v] of Object.entries(MOTS)) s = s.replace(k, v[l]);
  if (l === "hu") s = s.replace(/(\d) s\b/, "$1 mp").replace("min", "perc");
  if (l === "tr") s = s.replace(/(\d) s\b/, "$1 sn").replace("min", "dk");
  return s;
};
const tr = (en, l) => (l === "en" ? en : T[en]?.[l] ?? (() => { throw new Error(`pas de ${l} pour ${en}`); })());

const slides = [];
// ---- 1. la couverture
{
  const titreEn = "“I WANT TO START\nTRAINING AT HOME”";
  const z = [
    { id: "titre", type: "titre", police: "rond", couleur: "#821F02", box: [104, 350, 852, 254], rotation: -2.5, lignes: 2, taille: taillePour("P", "TRAINING AT HOME”", 945), pas: 1.1, masque: "#821F02", efface: [90, 356, 872, 122] },
    { id: "titre_l2", type: "efface", box: [90, 478, 956, 118], masque: "#821F02" },
    { id: "titre_bas", type: "efface", box: [90, 596, 380, 22], masque: "#821F02" },
    { id: "titre_bas2", type: "efface", box: [470, 596, 70, 15], masque: "#821F02" },
    { id: "guillemet", type: "efface", box: [962, 462, 84, 18], masque: "#821F02" },
    { id: "sous", type: "pastille", box: [206, 622, 700, 72], rotation: -1.9, taille: taillePour("N8", "but I don’t know what to do", 705), masque: "#FFF5E6", dans: "#F78A3A", efface: [192, 604, 740, 122] },
  ];
  const TXT = {
    en: [titreEn, "but I don’t know what to do"],
    hu: ["„SZERETNÉK OTTHON\nEDZENI KEZDENI”", "csak nem tudom, mit csináljak"],
    sr: ["„ŽELIM DA POČNEM\nDA TRENIRAM KOD KUĆE”", "ali ne znam šta da radim"],
    it: ["“VOGLIO INIZIARE AD\nALLENARMI A CASA”", "ma non so cosa fare"],
    ro: ["„VREAU SĂ ÎNCEP SĂ\nMĂ ANTRENEZ ACASĂ”", "dar nu știu ce să fac"],
    "pt-BR": ["“QUERO COMEÇAR A\nTREINAR EM CASA”", "mas não sei o que fazer"],
    tr: ["“EVDE ANTRENMANA\nBAŞLAMAK İSTİYORUM”", "ama ne yapacağımı bilmiyorum"],
  };
  const s = { image: img(1), zones: z };
  for (const l of LG) s[l] = { titre: TXT[l][0], sous: TXT[l][1] };
  slides.push(s);
}
// ---- les jours
const jour = (J) => {
  const zones = [];
  const textes = Object.fromEntries(LG.map((l) => [l, {}]));
  // son titre : effacé en entier (ses éclats roses, son mot rose et son trait de pinceau compris), puis réécrit
  const tl2 = J.titre[1];
  zones.push({ id: "titre", type: "titre", police: "rond", couleur: TITRE, accent: ROSE, pinceau: true, eclats: ROSE,
    box: [60, 279, 960, 240], lignes: 2, vertical: "haut", taille: TT, pas: 1.1,
    lisse: "sans-bas", efface: [44, 250, 992, 250] });
  // le bas de ses lettres et de son trait de pinceau, sans toucher les têtes de ses dessins qui dépassent des cartes
  J.bas.forEach(([bx, by, bl, bh], i) => zones.push({ id: `titre_bas${i + 1}`, type: "efface", box: [bx, by - 5, bl, bh + 5], lisse: true }));
  for (const l of LG) textes[l].titre = `${tr(J.titre[0], l)}\n${tr(tl2, l)}`;
  J.items.forEach((it, i) => {
    const [x, haut, bas, dessin] = it.nom;
    const cap = it.deux ? 34 : bas - haut;
    const t = Math.round((cap / 0.7) * 10) / 10;
    const id = `e${i + 1}`;
    zones.push({ id, type: "titre", police: "rond", couleur: SOMBRE, align: "gauche", vertical: "haut", taille: t, lignes: it.deux ? 2 : 1, pas: it.deux ? 1.3 : 1,
      box: [x, haut, dessin - 16 - x, it.deux ? bas - haut + 6 : Math.round(t * 0.95)], masque: SOMBRE, efface: [x - 6, haut - 8, Math.min(dessin - 4, 560) - x + 6, bas - haut + 18] });
    const [px, py, pl, ph] = it.p;
    zones.push({ id: `${id}p`, type: "pastille", box: [px + 20, py, pl - 40, ph], taille: 38, masque: "#FFF8EA", efface: [px + 26, py + 4, pl - 52, ph - 8] });
    for (const l of LG) { textes[l][id] = tr(it.en[0], l); textes[l][`${id}p`] = pastille(it.en[1], l); }
  });
  const s = { image: img(J.src ?? J.n), zones };
  for (const l of LG) s[l] = textes[l];
  return s;
};
slides.push(jour(JOURS[0]), jour(JOURS[1]), jour(JOURS[2]));
// ---- 5. la slide Calyra (sa slide 7)
{
  const z = [
    { id: "pastille", type: "titre", police: "rond", couleur: "#FFFFFF", box: [318, 292, 444, 56], lignes: 1, taille: taillePour("P", "BEFORE YOU START", 398), efface: [326, 298, 430, 44] },
    { id: "titre", type: "titre", police: "rond", couleur: "#8F2103", accent: "#EA4A0A", box: [58, 378, 964, 206], lignes: 2, vertical: "haut", taille: taillePour("P", "WITH A CLEAR PLAN.", 900), pas: 1.24 },
    { id: "titre_fond", type: "efface", box: [40, 370, 1000, 214], lisse: true },
    { id: "p1", type: "texte", leger: true, couleur: "#3C192A", box: [92, 616, 896, 104], lignes: 3, taille: taillePour("N6", "routine and make it a little harder week by week.", 834), pas: 1.3, lisse: true, efface: [80, 606, 920, 116] },
    { id: "telephone", type: "efface", box: [566, 770, 272, 52], lisse: "gauche" },
    { id: "telephone_bas", type: "efface", box: [566, 820, 284, 500], lisse: "gauche" },
    { id: "app", type: "calyra", box: [588, 778, 236, 520], rotation: 0 },
    { id: "p2", type: "texte", leger: true, couleur: "#3C192A", accent: "#E54F14", box: [90, 1380, 900, 228], lignes: 4, taille: taillePour("N6", "set in seconds, follow a clear routine, and", 818), pas: 1.15, lisse: true, efface: [80, 1372, 920, 236] },
  ];
  const TXT = {
    en: ["DON’T SKIP THIS", "*TRAIN AT HOME*\nGROW IN THE KITCHEN.", "Your muscles change while you recover, and they need enough food and protein to do it.", "What actually changed things for me: tracking my plates with the *Calyra app.* One photo, and I know if I ate enough protein that day."],
    hu: ["EZT NE HAGYD KI", "*OTTHON EDZEL*\nA KONYHÁBAN FEJLŐDSZ.", "Az izmaid pihenés közben változnak, és ehhez elég ételre és fehérjére van szükségük.", "Ami nálam tényleg mindent megváltoztatott: a *Calyra alkalmazással* követem a tányéromat. Egy fotó, és tudom, ettem-e elég fehérjét aznap."],
    sr: ["NE PRESKAČI OVO", "*TRENIRAŠ KOD KUĆE*\nNAPREDUJEŠ U KUHINJI.", "Mišići se menjaju dok se odmaraš, a za to im treba dovoljno hrane i proteina.", "Ono što je meni zaista sve promenilo: pratim svoje obroke u *aplikaciji Calyra.* Jedna fotografija i znam da li sam tog dana unela dovoljno proteina."],
    it: ["NON SALTARLO", "*TI ALLENI A CASA*\nCRESCI IN CUCINA.", "I muscoli cambiano mentre recuperi, e per farlo hanno bisogno di abbastanza cibo e proteine.", "Quello che ha davvero cambiato tutto per me: tracciare i miei piatti con *l’app Calyra.* Una foto, e so se quel giorno ho mangiato abbastanza proteine."],
    ro: ["NU SĂRI PESTE ASTA", "*TE ANTRENEZI ACASĂ*\nCREȘTI DIN BUCĂTĂRIE.", "Mușchii se schimbă cât timp te refaci și au nevoie de destulă mâncare și proteine pentru asta.", "Ce a schimbat cu adevărat totul pentru mine: îmi urmăresc farfuriile în *aplicația Calyra.* O poză și știu dacă am mâncat destule proteine în ziua aceea."],
    "pt-BR": ["NÃO PULE ISSO", "*TREINA EM CASA*\nEVOLUI NA COZINHA.", "Seus músculos mudam enquanto você descansa, e pra isso precisam de comida e proteína suficientes.", "O que realmente mudou tudo pra mim: registrar meus pratos no *app Calyra.* Uma foto e eu sei se comi proteína suficiente naquele dia."],
    tr: ["BUNU ATLAMA", "*EVDE ANTRENMAN*\nMUTFAKTA GELİŞİM.", "Kasların dinlenirken değişir ve bunun için yeterince yemeğe ve proteine ihtiyaç duyar.", "Benim için her şeyi gerçekten değiştiren şey: tabaklarımı *Calyra uygulamasıyla* takip etmek. Bir fotoğraf ve o gün yeterince protein yiyip yemediğimi biliyorum."],
  };
  const s = { image: img(7), zones: z };
  for (const l of LG) s[l] = { pastille: TXT[l][0], titre: TXT[l][1], p1: TXT[l][2], p2: TXT[l][3], carte: CARTE[l] };
  slides.push(s);
}
slides.push(jour(JOURS[3]), jour(JOURS[4]));

const post = {
  id: "fg-002",
  format: "remake",
  source: { url: URL, vues: 250300, publie_le: "2026-11-01", accroche: "I want to start training at home but I don't know what to do" },
  titre: { en: "i want to start training at home but i don't know what to do", hu: "szeretnék otthon edzeni, csak nem tudom, mit csináljak", sr: "želim da počnem da treniram kod kuće, ali ne znam šta da radim", it: "voglio allenarmi a casa ma non so cosa fare", ro: "vreau să mă antrenez acasă, dar nu știu ce să fac", "pt-BR": "quero treinar em casa mas não sei o que fazer", tr: "evde antrenmana başlamak istiyorum ama ne yapacağımı bilmiyorum" },
  legendes: {
    en: "save this and start tomorrow 🎀 5 days, no gym, just a mat\n\n#homeworkout #fitgirl #workoutplan #womenwholift #gymtok",
    hu: "mentsd el, és kezdd holnap 🎀 5 nap, edzőterem nélkül, csak egy matrac\n\n#otthoniedzés #edzés #fitness #edzésterv #fitlány",
    sr: "sačuvaj i počni sutra 🎀 5 dana, bez teretane, samo prostirka\n\n#treningkodkuce #trening #fitness #vezbe #fitgirl",
    it: "salvalo e inizia domani 🎀 5 giorni, niente palestra, solo un tappetino\n\n#allenamentoacasa #allenamento #fitness #schedaallenamento #gymgirl",
    ro: "salvează și începe de mâine 🎀 5 zile, fără sală, doar o saltea\n\n#antrenamentacasa #antrenament #fitness #sport #gymgirl",
    "pt-BR": "salva e começa amanhã 🎀 5 dias, sem academia, só um tapetinho\n\n#treinoemcasa #treinofeminino #fitness #treino #academia",
    tr: "kaydet ve yarın başla 🎀 5 gün, spor salonu yok, sadece bir mat\n\n#evdeantrenman #antrenman #fitness #spor #gymgirl",
  },
  musique: { titre: "Training Season", url: "https://www.tiktok.com/music/training-season-7327973260285544449" },
  notes: "Son 2e post (250,3 k vues, 13,4 k enregistrements, 01/11) : « I want to start training at home but I don't know what to do », 7 slides en fond crème. Ses slides au pixel près (sa fille, ses exercices dessinés, ses cartes et ses pastilles), ses textes effacés et réécrits dans les 7 langues : ses titres et ses noms d'exercices en Paytone One (sa police ronde n'a pas les lettres hu, ro, tr et sr), ses pastilles en Nunito 800, son mot rose et son trait de pinceau, ses éclats. Sa dernière slide (Gymeo, une appli de suivi d'entraînement) devient la slide Calyra et passe au milieu, en 5 (après le jour 3) : « TRAIN AT HOME, GROW IN THE KITCHEN. », la vraie capture de l'appli à la place de son téléphone, et le témoignage « What actually changed things for me: tracking my plates with the Calyra app. » ; ses jours 4 et 5 suivent. Ses séries et répétitions sont les siennes. Les noms d'exercices restent en anglais là où les salles de la langue les disent ainsi (squat, plank, dead bug, bird dog, jumping jacks).",
  images: {},
  slides,
};
for (const s of slides) {
  const n = Number(s.image.match(/(\d+)\.jpg$/)[1]);
  post.images[s.image] = { source: "@fitgirlglowup", url: URL, slide: n };
}
writeFileSync(R + "posts/fg-002.json", JSON.stringify(post, null, 1) + "\n");
console.log("fg-002 écrit :", slides.length, "slides");
