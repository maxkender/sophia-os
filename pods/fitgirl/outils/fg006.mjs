// Générateur du post (zones et textes des 7 langues) : depuis pods/fitgirl/outils/, `node fg006.mjs`, puis `npm run rendu`.
import { createCanvas, GlobalFonts } from "../node_modules/@napi-rs/canvas/index.js";
import { readFileSync, writeFileSync } from "node:fs";
const R = "../";
for (const [k, f] of Object.entries({ anton: "Anton-400.ttf", cond: "RobotoCondensed-700.ttf", condDemi: "RobotoCondensed-600.ttf" })) GlobalFonts.registerFromPath(R + "polices/" + f, "g" + k);
const g = createCanvas(10, 10).getContext("2d");
const T = (pol, texte, largeur, esp = 0) => { g.font = `100px "g${pol}"`; g.letterSpacing = `${esp * 100}px`; const w = g.measureText(texte).width; g.letterSpacing = "0px"; return Math.round((100 * largeur) / w * 10) / 10; };
const LG = ["en", "hu", "sr", "it", "ro", "pt-BR", "tr"];
const POST = "7701561280930352414";
const URL = `https://www.tiktok.com/@fitgirlglowup/photo/${POST}`;
const img = (n) => `images/siennes/${POST}/${n}.jpg`;
const fg1 = JSON.parse(readFileSync(R + "posts/fg-001.json", "utf8"));
const CARTE = Object.fromEntries(LG.map((l) => [l, fg1.slides[5][l].carte]));
const NOIR = "#0A0A0C", ORANGE = "#F7780A", ESP = -0.02;
const capA = 0.86, capR = 0.72;
// sa pastille « n/9 » (orange, texte blanc), par slide
const BADGE = { 1: [901, 63, 143, 76], 2: [880, 94, 163, 86], 3: [898, 96, 150, 82], 4: [871, 115, 169, 78], 5: [882, 71, 166, 88], 6: [886, 64, 156, 82], 7: [872, 73, 173, 88], 8: [894, 53, 150, 78], 9: [903, 34, 143, 73] };
const badge = (n) => { const [x, y, l, h] = BADGE[n]; return { id: "badge", type: "texte", police: "anton", couleur: "#FFFFFF", box: [x + 14, y + 8, l - 28, h - 16], lignes: 1, taille: Math.round(h * 0.56 / capA), lisse: true, efface: [x + Math.round(h * 0.4), y + 8, l - Math.round(h * 0.8), h - 16] }; };
// le haut de son titre et le haut de son trait orange, par slide : le titre s'efface au blanc jusqu'au trait, puis la bande qui touche le trait au masque
const TRAIT = { 1: [188, 485], 2: [242, 423], 3: [227, 575], 4: [250, 618], 5: [211, 549], 6: [209, 579], 7: [218, 513], 8: [166, 485], 9: [126, 361] };
const effaceTitre = (n, bas) => { const [h, t] = TRAIT[n]; const z = [{ id: "titre_fond", type: "efface", box: [30, h - 14, 1020, t - 4 - (h - 14)], fond: "#FEFEFE" }]; if (bas + 6 > t - 4) z.push({ id: "titre_bande", type: "efface", box: [30, t - 4, 1020, bas + 8 - (t - 4)], masque: NOIR }); return z; };
// son titre (Anton), son bloc de séries en bas (Anton), ses annotations (Roboto Condensed)
const titre = (y0, y1, lignes, capH) => ({ id: "titre", type: "texte", police: "anton", espacement: ESP, couleur: NOIR, box: [40, y0 - 4, 1000, y1 - y0 + 8], lignes, pas: (y1 - y0 - capH * (lignes)) / Math.max(1, lignes - 1) / (capH / capA) + 1, taille: Math.round(capH / capA) });
const series = (y0, y1, capH) => ({ id: "series", type: "texte", police: "anton", espacement: ESP, couleur: NOIR, box: [40, y0 - 4, 1000, y1 - y0 + 8], lignes: 2, pas: ((y1 - y0 - 2 * capH) / (capH / capA)) + 1, taille: Math.round(capH / capA), masque: NOIR, efface: [30, y0 - 10, 1020, y1 - y0 + 22] });
const note = (id, [x, y, l, h], lignes, align = "centre", efface) => ({ id, type: "texte", police: "cond", couleur: NOIR, box: [x - 4, y - 2, l + 8, h + 4], lignes, align, vertical: "centre", pas: 1.12, taille: Math.round((h / lignes) / 1.25 / capR * 1.0), masque: NOIR, efface: efface ?? [x - 6, y - 6, l + 12, h + 12] });

// --- les textes
const X = (o) => o;
const S = {};
S[1] = { zones: [badge(1),
  ...effaceTitre(1, 476),
  { id: "titre", type: "texte", police: "anton", espacement: ESP, couleur: NOIR, box: [40, 184, 1000, 296], lignes: 2, pas: 1.12, taille: Math.round(134 / capA) },
  { id: "sous", type: "texte", police: "condDemi", couleur: "#1B1B22", box: [60, 530, 960, 58], lignes: 1, taille: Math.round(43 / capR), masque: NOIR, efface: [130, 528, 830, 62] },
  { id: "p1", type: "texte", police: "cond", couleur: NOIR, box: [120, 640, 400, 60], lignes: 1, taille: Math.round(37 / capR), masque: NOIR, efface: [160, 636, 300, 66] },
  { id: "p2", type: "texte", police: "cond", couleur: NOIR, box: [578, 640, 436, 60], lignes: 1, taille: Math.round(37 / capR), masque: NOIR, efface: [596, 636, 404, 66] },
  note("n1", [45, 1043, 175, 68], 2, "gauche", [36, 1034, 200, 86]), note("n2", [43, 1304, 163, 67], 2, "gauche", [34, 1296, 186, 82]),
  note("n3", [953, 1091, 86, 71], 2, "gauche", [944, 1083, 110, 86]), note("n4", [951, 1313, 111, 103], 3, "gauche", [942, 1305, 126, 118]), note("n5", [954, 1523, 94, 94], 3, "gauche", [945, 1515, 118, 110])],
  t: X({
    titre: { en: "MAKE LEGS & GLUTES\nYOUR NEXT FOCUS", hu: "LÁB ÉS FARIZOM:\nEZ LEGYEN A KÖVETKEZŐ", sr: "NOGE I GLUTEUS\nNEKA BUDU SLEDEĆI CILJ", it: "GAMBE E GLUTEI:\nIL TUO PROSSIMO FOCUS", ro: "PICIOARE ȘI FESIERI:\nURMĂTORUL TĂU FOCUS", "pt-BR": "PERNAS E GLÚTEOS:\nSEU PRÓXIMO FOCO", tr: "BACAK VE KALÇA:\nSIRADAKİ HEDEFİN" },
    sous: { en: "Seven exercises to build your training plan", hu: "Hét gyakorlat az edzéstervedhez", sr: "Sedam vežbi za tvoj plan treninga", it: "Sette esercizi per il tuo piano di allenamento", ro: "Șapte exerciții pentru planul tău de antrenament", "pt-BR": "Sete exercícios para montar seu treino", tr: "Antrenman planın için yedi egzersiz" },
    p1: { en: "STARTING POINT", hu: "KIINDULÓPONT", sr: "POČETAK", it: "PUNTO DI PARTENZA", ro: "PUNCT DE PORNIRE", "pt-BR": "PONTO DE PARTIDA", tr: "BAŞLANGIÇ" },
    p2: { en: "MUSCLE-BUILDING GOAL", hu: "IZOMÉPÍTÉSI CÉL", sr: "CILJ: VIŠE MIŠIĆA", it: "OBIETTIVO MUSCOLI", ro: "OBIECTIV: MASĂ MUSCULARĂ", "pt-BR": "META: GANHAR MÚSCULO", tr: "HEDEF: KAS YAPMAK" },
    n1: { en: "Less\nmuscle size", hu: "Kisebb\nizomtömeg", sr: "Manje\nmišića", it: "Meno\nmassa", ro: "Mai puțin\nmușchi", "pt-BR": "Menos\nmúsculo", tr: "Daha az\nkas" },
    n2: { en: "Less visible\ndefinition", hu: "Kevésbé\nkidolgozott", sr: "Manje\ndefinisano", it: "Meno\ndefinizione", ro: "Mai puțin\ndefinit", "pt-BR": "Menos\ndefinição", tr: "Daha az\nbelirgin" },
    n3: { en: "Fuller\nglutes", hu: "Teltebb\nfarizom", sr: "Puniji\ngluteus", it: "Glutei\npiù pieni", ro: "Fesieri\nmai plini", "pt-BR": "Glúteo\nmaior", tr: "Dolgun\nkalça" },
    n4: { en: "More\ndeveloped\nthighs", hu: "Erősebb\ncombok", sr: "Razvijenije\nbutine", it: "Cosce più\nsviluppate", ro: "Coapse\nmai\ndezvoltate", "pt-BR": "Coxas\nmais\nfortes", tr: "Daha\ngelişmiş\nbacaklar" },
    n5: { en: "More\ndefined\ncalves", hu: "Formásabb\nvádli", sr: "Jači\nlistovi", it: "Polpacci\npiù definiti", ro: "Gambe\nmai\ndefinite", "pt-BR": "Perna\nmais\ndefinida", tr: "Daha\nbelirgin\nbaldırlar" },
  }) };
const SETS = (en) => en;
const ex = (n, src, tl, tbox, lignes, cap, sbox, scap, notes, textes) => { const se = series(sbox[0], sbox[1], scap); if (src === 7) { se.efface = [30, 1588, 10, 10]; delete se.masque; se.fond = "#FEFEFE"; } return { src, zones: [badge(src), ...effaceTitre(src, tbox[1]), titre(tbox[0], tbox[1], lignes, cap), se, ...notes], t: textes }; };
S[2] = ex(2, 2, "", [241, 426], 2, 185, [1557, 1826], 130, [note("n1", [794, 895, 261, 86], 2), note("n2", [34, 1229, 169, 126], 3)], {
  titre: { en: "1. SUMO SQUAT", hu: "1. SZUMÓ GUGGOLÁS", sr: "1. SUMO ČUČANJ", it: "1. SUMO SQUAT", ro: "1. GENUFLEXIUNI\nSUMO", "pt-BR": "1. AGACHAMENTO\nSUMÔ", tr: "1. SUMO SQUAT" },
  series: { en: "3 SETS\n12–15 REPS", hu: "3 SOROZAT\n12–15 ISMÉTLÉS", sr: "3 SERIJE\n12–15 PONAVLJANJA", it: "3 SERIE\n12–15 RIPETIZIONI", ro: "3 SERII\n12–15 REPETĂRI", "pt-BR": "3 SÉRIES\n12–15 REPETIÇÕES", tr: "3 SET\n12–15 TEKRAR" },
  n1: { en: "Lower between\nyour hips", hu: "Ereszkedj\na csípőd közé", sr: "Spuštaj se\nizmeđu kukova", it: "Scendi tra\nle anche", ro: "Coboară\nprintre șolduri", "pt-BR": "Desça entre\no quadril", tr: "Kalçalarının\narasına in" },
  n2: { en: "Keep your\nfeet firmly\nplanted", hu: "A talpad\nmaradjon\nstabilan lent", sr: "Stopala\nčvrsto\nna podu", it: "Piedi ben\npiantati\na terra", ro: "Tălpile\nbine fixate\npe sol", "pt-BR": "Pés bem\nfirmes\nno chão", tr: "Ayakların\nyere sağlam\nbassın" },
});
S[3] = ex(3, 3, "", [227, 582], 2, 161, [1560, 1802], 116, [note("n1", [860, 996, 185, 76], 2), note("n2", [885, 1330, 174, 66], 2)], {
  titre: { en: "2. BULGARIAN\nSPLIT SQUAT", hu: "2. BOLGÁR\nGUGGOLÁS", sr: "2. BUGARSKI\nČUČANJ", it: "2. AFFONDI\nBULGARI", ro: "2. FANDĂRI\nBULGĂREȘTI", "pt-BR": "2. AGACHAMENTO\nBÚLGARO", tr: "2. BULGARIAN\nSPLIT SQUAT" },
  series: { en: "3 SETS\n12 REPS PER LEG", hu: "3 SOROZAT\n12 ISMÉTLÉS LÁBANKÉNT", sr: "3 SERIJE\n12 PONAVLJANJA PO NOZI", it: "3 SERIE\n12 RIPETIZIONI PER GAMBA", ro: "3 SERII\n12 REPETĂRI PE PICIOR", "pt-BR": "3 SÉRIES\n12 REPETIÇÕES POR PERNA", tr: "3 SET\nBACAK BAŞINA 12 TEKRAR" },
  n1: { en: "Control\nyour descent", hu: "Lassan\nereszkedj", sr: "Kontroliši\nspuštanje", it: "Controlla\nla discesa", ro: "Controlează\ncoborârea", "pt-BR": "Controle\na descida", tr: "İnişi\nkontrol et" },
  n2: { en: "Keep your\nfront foot flat", hu: "Az első talpad\nlegyen lent", sr: "Prednje stopalo\nravno na podu", it: "Piede davanti\nben appoggiato", ro: "Talpa din față\nbine pe sol", "pt-BR": "Pé da frente\nbem apoiado", tr: "Öndeki ayak\ntam bassın" },
});
S[4] = ex(4, 4, "", [250, 611], 2, 171, [1480, 1775], 140, [note("n1", [455, 735, 222, 81], 2), note("n2", [475, 1344, 314, 79], 2)], {
  titre: { en: "3. BARBELL\nHIP THRUST", hu: "3. CSÍPŐTOLÁS\nRÚDDAL", sr: "3. HIP THRUST\nSA ŠIPKOM", it: "3. HIP THRUST\nCON BILANCIERE", ro: "3. HIP THRUST\nCU HALTERA", "pt-BR": "3. ELEVAÇÃO\nPÉLVICA", tr: "3. BARBELL\nHIP THRUST" },
  series: { en: "3 SETS\n15 REPS", hu: "3 SOROZAT\n15 ISMÉTLÉS", sr: "3 SERIJE\n15 PONAVLJANJA", it: "3 SERIE\n15 RIPETIZIONI", ro: "3 SERII\n15 REPETĂRI", "pt-BR": "3 SÉRIES\n15 REPETIÇÕES", tr: "3 SET\n15 TEKRAR" },
  n1: { en: "Keep your chin\ngently tucked", hu: "Az állad\nkicsit húzd be", sr: "Bradu blago\nuvuci", it: "Mento\nin dentro", ro: "Bărbia ușor\nlipită de piept", "pt-BR": "Queixo\nrecolhido", tr: "Çeneni hafifçe\niçeri al" },
  n2: { en: "Finish with your hips,\nnot your lower back", hu: "A csípőddel zárj,\nne a derekaddal", sr: "Završi kukovima,\na ne donjim leđima", it: "Chiudi con le anche,\nnon con la schiena", ro: "Termină din șolduri,\nnu din zona lombară", "pt-BR": "Termine com o quadril,\nnão com a lombar", tr: "Hareketi kalçayla bitir,\nbelinle değil" },
});
S[5] = ex(5, 5, "", [211, 540], 2, 150, [1597, 1832], 112, [note("n1", [365, 815, 163, 76], 2), note("n2", [41, 1345, 209, 85], 2, "centre", [34, 1336, 240, 104])], {
  titre: { en: "4. CABLE GLUTE\nKICKBACK", hu: "4. KÁBELES\nHÁTRARÚGÁS", sr: "4. ZAMAH UNAZAD\nNA SAJLI", it: "4. KICKBACK\nAL CAVO", ro: "4. KICKBACK\nLA CABLU", "pt-BR": "4. COICE\nNA POLIA", tr: "4. KABLO\nKICKBACK" },
  series: { en: "3 SETS\n15 REPS PER LEG", hu: "3 SOROZAT\n15 ISMÉTLÉS LÁBANKÉNT", sr: "3 SERIJE\n15 PONAVLJANJA PO NOZI", it: "3 SERIE\n15 RIPETIZIONI PER GAMBA", ro: "3 SERII\n15 REPETĂRI PE PICIOR", "pt-BR": "3 SÉRIES\n15 REPETIÇÕES POR PERNA", tr: "3 SET\nBACAK BAŞINA 15 TEKRAR" },
  n1: { en: "Keep your\ntorso still", hu: "A törzsed\nmaradjon stabil", sr: "Trup\nmiruje", it: "Busto\nfermo", ro: "Trunchiul\nnemișcat", "pt-BR": "Tronco\nparado", tr: "Gövden\nsabit kalsın" },
  n2: { en: "Bring your leg\nback slowly", hu: "Lassan hozd\nvissza a lábad", sr: "Polako vrati\nnogu nazad", it: "Riporta la gamba\nlentamente", ro: "Adu piciorul\nînapoi încet", "pt-BR": "Volte a perna\ndevagar", tr: "Bacağını yavaşça\ngeri getir" },
});
S[6] = ex(6, 6, "", [209, 566], 2, 165, [1559, 1825], 128, [note("n1", [365, 1085, 185, 71], 2), note("n2", [833, 1283, 216, 72], 2)], {
  titre: { en: "5. SIDE-LYING\nLEG RAISE", hu: "5. OLDALFEKVŐ\nLÁBEMELÉS", sr: "5. PODIZANJE NOGE\nU BOČNOM LEŽANJU", it: "5. SLANCI LATERALI\nDA SDRAIATA", ro: "5. RIDICĂRI LATERALE\nDIN CULCAT", "pt-BR": "5. ABDUÇÃO\nDEITADA", tr: "5. YAN YATARAK\nBACAK KALDIRMA" },
  series: { en: "3 SETS\n15 REPS PER SIDE", hu: "3 SOROZAT\n15 ISMÉTLÉS OLDALANKÉNT", sr: "3 SERIJE\n15 PONAVLJANJA PO STRANI", it: "3 SERIE\n15 RIPETIZIONI PER LATO", ro: "3 SERII\n15 REPETĂRI PE PARTE", "pt-BR": "3 SÉRIES\n15 REPETIÇÕES POR LADO", tr: "3 SET\nTARAF BAŞINA 15 TEKRAR" },
  n1: { en: "Keep your\npelvis stacked", hu: "Csípő\negy vonalban", sr: "Karlica\nostaje poravnata", it: "Bacino\nallineato", ro: "Bazinul\naliniat", "pt-BR": "Quadril\nalinhado", tr: "Leğenin\nhizalı kalsın" },
  n2: { en: "Lift without\nrolling backward", hu: "Emeld anélkül,\nhogy hátradőlnél", sr: "Podiži bez\nzabacivanja", it: "Solleva senza\nruotare indietro", ro: "Ridică fără\nsă te rostogolești", "pt-BR": "Suba sem\ntombar para trás", tr: "Geriye\ndevrilmeden kaldır" },
});
S[7] = ex(7, 7, "", [217, 497], 2, 135, [1598, 1829], 110, [{ id: "series_fond", type: "efface", box: [30, 1586, 1020, 250], fond: "#FEFEFE" }, note("n1", [459, 790, 152, 84], 2), note("n2", [871, 1355, 186, 116], 3)], {
  titre: { en: "6. DUMBBELL\nROMANIAN DEADLIFT", hu: "6. ROMÁN FELHÚZÁS\nKÉZISÚLYZÓVAL", sr: "6. RUMUNSKO MRTVO\nS BUČICAMA", it: "6. STACCO RUMENO\nCON MANUBRI", ro: "6. ÎNDREPTĂRI ROMÂNEȘTI\nCU GANTERE", "pt-BR": "6. STIFF\nCOM HALTERES", tr: "6. DAMBIL\nROMANIAN DEADLIFT" },
  series: { en: "3 SETS\n12–15 REPS", hu: "3 SOROZAT\n12–15 ISMÉTLÉS", sr: "3 SERIJE\n12–15 PONAVLJANJA", it: "3 SERIE\n12–15 RIPETIZIONI", ro: "3 SERII\n12–15 REPETĂRI", "pt-BR": "3 SÉRIES\n12–15 REPETIÇÕES", tr: "3 SET\n12–15 TEKRAR" },
  n1: { en: "Hinge at\nyour hips", hu: "Csípőből\nhajolj", sr: "Savij se\nu kukovima", it: "Piegati\ndalle anche", ro: "Îndoaie-te\ndin șolduri", "pt-BR": "Dobre\no quadril", tr: "Kalçadan\nkatlan" },
  n2: { en: "Keep the\nweights near\nyour legs", hu: "A súly\nmaradjon\na lábadnál", sr: "Tegovi\nblizu\nnogu", it: "Pesi\nvicini\nalle gambe", ro: "Greutățile\naproape\nde picioare", "pt-BR": "Pesos\nperto das\npernas", tr: "Ağırlıklar\nbacaklarına\nyakın" },
});
S[8] = ex(8, 8, "", [170, 480], 2, 148, [1595, 1824], 110, [note("n1", [952, 1020, 110, 57], 2, "centre", [944, 1012, 126, 72]), note("n2", [945, 1318, 112, 57], 2, "centre", [940, 1310, 130, 72])], {
  titre: { en: "7. STANDING\nCALF RAISE", hu: "7. ÁLLÓ\nVÁDLIEMELÉS", sr: "7. PODIZANJE\nNA PRSTE", it: "7. CALF RAISE\nIN PIEDI", ro: "7. RIDICĂRI\nPE VÂRFURI", "pt-BR": "7. PANTURRILHA\nEM PÉ", tr: "7. AYAKTA\nBALDIR KALDIRMA" },
  series: { en: "3 SETS\n20 REPS", hu: "3 SOROZAT\n20 ISMÉTLÉS", sr: "3 SERIJE\n20 PONAVLJANJA", it: "3 SERIE\n20 RIPETIZIONI", ro: "3 SERII\n20 REPETĂRI", "pt-BR": "3 SÉRIES\n20 REPETIÇÕES", tr: "3 SET\n20 TEKRAR" },
  n1: { en: "Rise with\ncontrol", hu: "Emelkedj\nlassan", sr: "Podiži se\nkontrolisano", it: "Sali\ncon controllo", ro: "Urcă\ncontrolat", "pt-BR": "Suba com\ncontrole", tr: "Kontrollü\nyüksel" },
  n2: { en: "Avoid\nbouncing", hu: "Ne\nruganyozz", sr: "Bez\nodskakanja", it: "Niente\nrimbalzi", ro: "Fără\nsărituri", "pt-BR": "Sem\nquicar", tr: "Zıplama\nyapma" },
});
{ const z = S[2].zones.find((z) => z.id === "titre"); z.pas = 1.0; z.box = [40, 200, 1000, 226]; z.tailles = { ro: 121, "pt-BR": 121 }; }
// la slide Calyra : sa slide 9 (Gymeo), au milieu
S[9] = { zones: [badge(9),
  ...effaceTitre(9, 350),
  { id: "titre", type: "texte", police: "anton", espacement: ESP, couleur: NOIR, box: [40, 126, 1000, 228], lignes: 2, pas: 1.08, taille: Math.round(106 / capA) },
  { id: "sous", type: "texte", police: "condDemi", couleur: "#1B1B22", box: [70, 400, 940, 100], lignes: 2, pas: 1.2, taille: Math.round(37 / capR), masque: NOIR, efface: [100, 398, 880, 102] },
  { id: "telephone", type: "efface", box: [508, 516, 430, 866], fond: "#FEFEFE" },
  { id: "app", type: "calyra", box: [532, 530, 384, 840] },
  { id: "c1", type: "texte", police: "anton", couleur: NOIR, box: [352, 1420, 248, 44], lignes: 1, align: "gauche", taille: Math.round(34 / capA), masque: NOIR, efface: [350, 1416, 250, 52] },
  { id: "c1b", type: "texte", police: "condDemi", couleur: "#2A2A2A", box: [352, 1466, 250, 62], lignes: 2, align: "gauche", vertical: "haut", pas: 1.1, taille: Math.round(22 / capR), masque: NOIR, efface: [350, 1466, 252, 64] },
  { id: "c2", type: "texte", police: "anton", couleur: NOIR, box: [762, 1420, 268, 44], lignes: 1, align: "gauche", taille: Math.round(34 / capA), masque: NOIR, efface: [760, 1416, 272, 52] },
  { id: "c2b", type: "texte", police: "condDemi", couleur: "#2A2A2A", box: [762, 1466, 268, 62], lignes: 2, align: "gauche", vertical: "haut", pas: 1.1, taille: Math.round(22 / capR), masque: NOIR, efface: [760, 1466, 272, 64] },
  { id: "bas_fond", type: "efface", box: [0, 1550, 1080, 370], fond: "#FEFEFE" },
  { id: "bas", type: "texte", police: "condDemi", policeAccent: "cond", couleur: "#1B1B22", accent: ORANGE, box: [70, 1600, 940, 210], lignes: 3, pas: 1.18, taille: Math.round(40 / capR) },
], t: {
  titre: { en: "MUSCLE IS BUILT\nON YOUR PLATE TOO", hu: "AZ IZOM A TÁNYÉRODON\nIS ÉPÜL", sr: "MIŠIĆ SE GRADI\nI NA TANJIRU", it: "IL MUSCOLO SI COSTRUISCE\nANCHE NEL PIATTO", ro: "MUȘCHIUL SE CONSTRUIEȘTE\nȘI DIN FARFURIE", "pt-BR": "O MÚSCULO TAMBÉM\nSE CONSTRÓI NO PRATO", tr: "KAS TABAKTA DA\nYAPILIR" },
  sous: { en: "Seven exercises train your legs and glutes.\nEnough protein is what lets them grow.", hu: "A hét gyakorlat edzi a lábad és a farizmod.\nAz elég fehérje engedi, hogy nőjenek.", sr: "Sedam vežbi trenira noge i gluteus.\nDovoljno proteina im omogućava da rastu.", it: "Sette esercizi allenano gambe e glutei.\nSono le proteine a farli crescere.", ro: "Șapte exerciții îți lucrează picioarele și fesierii.\nDestule proteine îi lasă să crească.", "pt-BR": "Sete exercícios treinam pernas e glúteos.\nProteína suficiente é o que faz crescer.", tr: "Yedi egzersiz bacaklarını ve kalçanı çalıştırır.\nOnları büyüten, yeterli proteindir." },
  c1: { en: "SNAP YOUR PLATE", hu: "FOTÓZD LE", sr: "SLIKAJ TANJIR", it: "FOTOGRAFA IL PIATTO", ro: "FĂ O POZĂ", "pt-BR": "FOTOGRAFE O PRATO", tr: "TABAĞINI ÇEK" },
  c1b: { en: "One photo,\nno weighing", hu: "Egy fotó,\nmérlegelés nélkül", sr: "Jedna fotografija,\nbez merenja", it: "Una foto,\nsenza pesare", ro: "O poză,\nfără cântărit", "pt-BR": "Uma foto,\nsem pesar", tr: "Tek fotoğraf,\ntartmadan" },
  c2: { en: "CALORIES & PROTEIN", hu: "KALÓRIA ÉS FEHÉRJE", sr: "KALORIJE I PROTEINI", it: "CALORIE E PROTEINE", ro: "CALORII ȘI PROTEINE", "pt-BR": "CALORIAS E PROTEÍNA", tr: "KALORİ VE PROTEİN" },
  c2b: { en: "Estimated for\nevery meal", hu: "Minden étkezésre\nbecsülve", sr: "Procena za\nsvaki obrok", it: "Stimate per\nogni pasto", ro: "Estimate pentru\nfiecare masă", "pt-BR": "Estimadas em\ncada refeição", tr: "Her öğün için\ntahmini" },
  bas: { en: "What actually changed things for me: tracking my plates with the *Calyra app.*", hu: "Ami nálam tényleg mindent megváltoztatott: a *Calyra alkalmazással* követem a tányéromat.", sr: "Ono što je meni zaista sve promenilo: pratim svoje obroke u *aplikaciji Calyra.*", it: "Quello che ha davvero cambiato tutto per me: tracciare i miei piatti con *l’app Calyra.*", ro: "Ce a schimbat cu adevărat totul pentru mine: îmi urmăresc farfuriile în *aplicația Calyra.*", "pt-BR": "O que realmente mudou tudo pra mim: registrar meus pratos no *app Calyra.*", tr: "Benim için her şeyi gerçekten değiştiren şey: tabaklarımı *Calyra uygulamasıyla* takip etmek." },
} };
// l'ordre : couverture, exercices 1 à 4, Calyra, exercices 5 à 7 ; ses pastilles renumérotées
const ordre = [1, 2, 3, 4, 5, 9, 6, 7, 8];
const slides = ordre.map((n, i) => {
  const s = S[n];
  const o = { image: img(n), zones: s.zones };
  for (const l of LG) {
    o[l] = Object.fromEntries(Object.entries(s.t).map(([k, v]) => { if (!v[l]) throw new Error(`slide ${n} ${k} : pas de ${l}`); return [k, v[l]]; }));
    o[l].badge = `${i + 1}/9`;
    if (n === 9) o[l].carte = CARTE[l];
  }
  return o;
});
const m = JSON.parse(readFileSync(R + "sources/manifeste.json", "utf8")).posts.find((p) => p.url.includes(POST));
const post = {
  id: "fg-006", format: "remake",
  source: { url: URL, vues: m.vues, publie_le: m.publie_le, accroche: "MAKE LEGS & GLUTES YOUR NEXT FOCUS" },
  titre: { en: "make legs & glutes your next focus", hu: "láb és farizom: ez legyen a következő", sr: "noge i gluteus neka budu sledeći cilj", it: "gambe e glutei: il tuo prossimo focus", ro: "picioare și fesieri: următorul tău focus", "pt-BR": "pernas e glúteos: seu próximo foco", tr: "bacak ve kalça: sıradaki hedefin" },
  legendes: {
    en: "7 moves for your next leg day 🧡 save it\n\n#legday #gluteworkout #fitgirl #gymtok #womenwholift",
    hu: "7 gyakorlat a következő lábnapra 🧡 mentsd el\n\n#lábnap #farizom #edzés #fitness #fitlány",
    sr: "7 vežbi za sledeći dan nogu 🧡 sačuvaj\n\n#dannogu #gluteus #trening #teretana #fitgirl",
    it: "7 esercizi per il prossimo leg day 🧡 salvalo\n\n#legday #glutei #allenamento #palestra #gymgirl",
    ro: "7 exerciții pentru următoarea zi de picioare 🧡 salvează\n\n#picioare #fesieri #antrenament #sala #gymgirl",
    "pt-BR": "7 exercícios pro próximo treino de perna 🧡 salva\n\n#treinodeperna #gluteo #treinofeminino #academia #fitness",
    tr: "bir sonraki bacak günü için 7 hareket 🧡 kaydet\n\n#bacakgünü #kalça #antrenman #spor #gymgirl",
  },
  musique: { titre: m.musique.titre, url: `https://www.tiktok.com/music/${m.musique.titre.toLowerCase().replace(/[^\w]+/g, "-").replace(/^-|-$/g, "")}-${m.musique.id}` },
  notes: `Son post « MAKE LEGS & GLUTES YOUR NEXT FOCUS » (${m.vues} vues, ${m.publie_le}), 9 slides en 9:16 sur fond blanc : ses dessins au pixel près, ses textes effacés et réécrits dans les 7 langues en Anton (ses titres et ses séries) et Roboto Condensed (ses annotations, ses pastilles), ses pastilles « n/9 » renumérotées. Sa dernière slide (Gymeo) devient la slide Calyra et passe en 6, après l'exercice 4 : « MUSCLE IS BUILT ON YOUR PLATE TOO », la vraie capture de l'appli à la place de son téléphone, ses deux cases réécrites, son logo et son bouton de téléchargement effacés, le témoignage « tracking my plates with the Calyra app ». Ses séries et ses exercices sont les siens.`,
  images: Object.fromEntries(ordre.map((n) => [img(n), { source: "@fitgirlglowup", url: URL, slide: n }])),
  slides,
};
writeFileSync(R + "posts/fg-006.json", JSON.stringify(post, null, 1) + "\n");
console.log("fg-006 écrit :", slides.length, "slides ·", post.musique.titre);
