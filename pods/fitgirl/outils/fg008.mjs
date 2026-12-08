// Générateur du post (zones et textes des 7 langues) : depuis pods/fitgirl/outils/, `node fg008.mjs`, puis `npm run rendu`.
// Ses slides sont en 4:5 : `npm run reprendre -- 7705493577878539551 --etendre`.
import { createCanvas, GlobalFonts } from "../node_modules/@napi-rs/canvas/index.js";
import { readFileSync, writeFileSync } from "node:fs";
const R = "../";
for (const [k, f] of Object.entries({ barlow: "BarlowCondensed-Black.ttf", barlowGras: "BarlowCondensed-ExtraBold.ttf", barlowDemi: "BarlowCondensed-Bold.ttf", barlowI: "BarlowCondensed-BlackItalic.ttf", barlowGrasI: "BarlowCondensed-ExtraBoldItalic.ttf", outfit: "Outfit-900.ttf", notes: "DMSans-400.ttf", notesGras: "DMSans-700.ttf", notesI: "DMSans-Italic-500.ttf" })) GlobalFonts.registerFromPath(R + "polices/" + f, "g" + k);
const g = createCanvas(10, 10).getContext("2d");
const cap = (pol) => { g.font = `100px "g${pol}"`; return g.measureText("H").actualBoundingBoxAscent / 100; };
/** La taille où `texte` fait `largeur` px. */
const T = (pol, texte, largeur, esp = 0) => { g.font = `100px "g${pol}"`; g.letterSpacing = `${esp * 100}px`; const w = g.measureText(texte).width; g.letterSpacing = "0px"; return (100 * largeur) / w; };
const LG = ["en", "hu", "sr", "it", "ro", "pt-BR", "tr"];
const POST = "7705493577878539551";
const URL = `https://www.tiktok.com/@fitgirlglowup/photo/${POST}`;
const img = (n) => `images/siennes/${POST}/${n}.jpg`;
const fg1 = JSON.parse(readFileSync(R + "posts/fg-001.json", "utf8"));
const CARTE = Object.fromEntries(LG.map((l) => [l, fg1.slides[5][l].carte]));
const BRUN = "#331C16", CORAIL = "#ED6755", BLANC = "#FFFFFF";

// Son titre : Barlow Condensed Black, serré, à la hauteur de ses capitales, sur une ligne.
// Une langue plus longue : sa taille réduite pour tenir sur la largeur de la slide (comme ses titres longs).
const titre = ([x0, y0, x1, y1], textes) => {
  const c = y1 - y0, t = c / cap("barlow");
  const tailles = Object.fromEntries(Object.entries(textes).map(([l, v]) => [l, Math.floor(Math.min(t, T("barlow", v, 990, -0.015)))]));
  return { id: "titre", type: "texte", police: "barlow", espacement: -0.015, couleur: BRUN, box: [40, y0 - 30, 1000, c + 60], lignes: 1, taille: Math.round(t), tailles, masque: BRUN, efface: [x0 - 14, y0 - 12, x1 - x0 + 28, c + 17] };
};
// Une étiquette (ses mots au pinceau, en italique) : écrite dans `box`, ses lettres effacées dans `efface`.
const etiquette = (id, box, efface, c, couleur = BRUN, police = "barlowI", dans) => ({ id, type: "texte", police, couleur, box, lignes: 1, taille: Math.round(c / cap(police)), masque: couleur, efface, ...(dans ? { dans } : {}) });
// Ses pastilles « 3 SETS | 10-12 REPS | 60 SEC REST » : ses séparateurs restent ; chaque case réécrite, la même taille dans les trois cases d'une langue.
const pastille = (cases, [y0, y1], textes, police = "barlowDemi") => {
  const c = y1 - y0, base = c / cap(police);
  const tailles = Object.fromEntries(LG.map((l) => [l, Math.floor(Math.min(base, ...cases.map(([a, b], i) => T(police, textes[i][l], b - a - 48))))]));
  return cases.map(([a, b], i) => ({ id: `c${i + 1}`, type: "texte", police, couleur: BRUN, box: [a, y0 - 20, b - a, c + 40], lignes: 1, taille: Math.round(base), tailles, masque: BRUN, efface: [a + 4, y0 - 10, b - a - 8, c + 20] }));
};
// Ses mots à côté de ses chiffres corail (slides 5 et 6) : les chiffres restent, ses mots réécrits à gauche, contre eux.
const mot = (id, [x, y, l, h], c, efface, police) => ({ id, type: "texte", police, couleur: BRUN, box: [x, y, l, h], lignes: 1, align: "gauche", taille: Math.round(c / cap(police)), masque: BRUN, efface });

const SETS = { en: "SETS", hu: "SZETT", sr: "SERIJE", it: "SERIE", ro: "SERII", "pt-BR": "SÉRIES", tr: "SET" };
const REPS = { en: "REPS", hu: "ISMÉTLÉS", sr: "PUTA", it: "RIP.", ro: "REPETĂRI", "pt-BR": "REPS", tr: "TEKRAR" };
const SEC = { en: "SEC", hu: "MP", sr: "SEK", it: "SEC", ro: "SEC", "pt-BR": "SEG", tr: "SN" };
const REST = { en: "REST", hu: "PIHENŐ", sr: "PAUZA", it: "PAUSA", ro: "PAUZĂ", "pt-BR": "PAUSA", tr: "MOLA" };
const HOLD = { en: "HOLD", hu: "TARTÁS", sr: "DRŽANJA", it: "TENUTA", ro: "MENȚINERE", "pt-BR": "ISOMETRIA", tr: "SABİT" };
const SIDE = { en: "EACH SIDE", hu: "OLDALANKÉNT", sr: "PO STRANI", it: "PER LATO", ro: "PE PARTE", "pt-BR": "CADA LADO", tr: "HER TARAF" };
const PULL = { en: "PULL", hu: "HÚZD", sr: "POVUCI", it: "TIRA", ro: "TRAGE", "pt-BR": "PUXE", tr: "ÇEK" };
const EXTEND = { en: "EXTEND", hu: "NYÚJTSD", sr: "ISPRUŽI", it: "ESTENDI", ro: "ÎNTINDE", "pt-BR": "ESTENDA", tr: "UZAT" };
const map = (f) => Object.fromEntries(LG.map((l) => [l, f(l)]));
const p3 = (n1, n2, n3, mot3 = REST) => [map((l) => `${n1} ${SETS[l]}`), map((l) => `${n2} ${REPS[l]}`), map((l) => `${n3} ${SEC[l]} ${mot3[l]}`)];

const TIT = {
  1: { en: "LOWER-BELLY POOCH", hu: "ALHASI POCAK", sr: "DONJI STOMAK", it: "PANCIA BASSA", ro: "BURTICA DE JOS", "pt-BR": "BARRIGUINHA", tr: "ALT KARIN" },
  2: { en: "LEG RAISE", hu: "LÁBEMELÉS", sr: "PODIZANJE NOGU", it: "SOLLEVAMENTO GAMBE", ro: "RIDICĂRI DE PICIOARE", "pt-BR": "ELEVAÇÃO DE PERNAS", tr: "BACAK KALDIRMA" },
  3: { en: "FOREARM PLANK", hu: "ALKAR PLANK", sr: "PLANK NA LAKTOVIMA", it: "PLANK SUI GOMITI", ro: "PLANK PE ANTEBRAȚE", "pt-BR": "PRANCHA NO ANTEBRAÇO", tr: "DİRSEK PLANK" },
  4: { en: "MOUNTAIN CLIMBER", hu: "HEGYMÁSZÓ", sr: "PLANINAR", it: "SCALATORE", ro: "ALPINISTUL", "pt-BR": "ESCALADOR", tr: "DAĞCI" },
  5: { en: "RUSSIAN TWIST", hu: "OROSZ CSAVARÁS", sr: "RUSKI TVIST", it: "TORSIONE RUSSA", ro: "RĂSUCIRI RUSEȘTI", "pt-BR": "GIRO RUSSO", tr: "RUS TWIST" },
  6: { en: "PLANK ROW", hu: "PLANK EVEZÉS", sr: "VESLANJE U PLANKU", it: "REMATORE IN PLANK", ro: "RAMAT DIN PLANK", "pt-BR": "REMADA NA PRANCHA", tr: "PLANK'TA KÜREK" },
};
const S = {};
S[1] = { zones: [
  titre([52, 393, 1031, 523], TIT[1]),
  etiquette("avant", [103, 612, 240, 98], [112, 614, 222, 94], 64, BLANC, "barlowI", "#EC7965"),
  etiquette("apres", [107, 1022, 240, 94], [128, 1022, 198, 93], 64, BLANC, "barlowI", "#EC7965"),
  etiquette("meilleurs", [100, 1448, 880, 120], [125, 1455, 842, 107], 87),
], t: {
  titre: TIT[1],
  avant: { en: "BEFORE", hu: "ELŐTTE", sr: "PRE", it: "PRIMA", ro: "ÎNAINTE", "pt-BR": "ANTES", tr: "ÖNCE" },
  apres: { en: "AFTER", hu: "UTÁNA", sr: "POSLE", it: "DOPO", ro: "DUPĂ", "pt-BR": "DEPOIS", tr: "SONRA" },
  meilleurs: { en: "5 BEST EXERCISES", hu: "5 LEGJOBB GYAKORLAT", sr: "5 NAJBOLJIH VEŽBI", it: "I 5 MIGLIORI ESERCIZI", ro: "TOP 5 EXERCIȚII", "pt-BR": "5 MELHORES EXERCÍCIOS", tr: "EN İYİ 5 HAREKET" },
} };
const P2 = p3(3, "10-12", 60);
S[2] = { zones: [
  titre([207, 318, 878, 482], TIT[2]),
  etiquette("monte", [88, 990, 200, 100], [108, 992, 160, 95], 66),
  etiquette("descend", [762, 990, 256, 100], [777, 989, 226, 102], 70),
  ...pastille([[34, 313], [322, 672], [681, 1044]], [1517, 1583], P2),
], t: {
  titre: TIT[2],
  monte: { en: "LIFT", hu: "EMELD", sr: "PODIGNI", it: "SOLLEVA", ro: "RIDICĂ", "pt-BR": "SUBA", tr: "KALDIR" },
  descend: { en: "LOWER", hu: "ENGEDD LE", sr: "SPUSTI", it: "ABBASSA", ro: "COBOARĂ", "pt-BR": "DESÇA", tr: "İNDİR" },
  c1: P2[0], c2: P2[1], c3: P2[2],
} };
const P3 = p3(3, "30-45", 60);
P3[1] = map((l) => `30-45 ${SEC[l]} ${HOLD[l]}`);
P3[2] = map((l) => `60 ${SEC[l]} ${REST[l]}`);
S[3] = { zones: [
  titre([102, 392, 982, 526], TIT[3]),
  etiquette("gainage", [520, 978, 250, 62], [561, 980, 169, 58], 42),
  // sa première case a son propre trait de pinceau rose foncé : effacée dedans, sur son fond.
  ...pastille([[36, 316], [320, 731], [735, 1050]], [1443, 1501], [map((l) => `3 ${SETS[l]}`), P3[1], P3[2]]).map((z) => (z.id === "c1" ? { ...z, efface: [80, 1436, 202, 72] } : z)),
], t: {
  titre: TIT[3],
  gainage: { en: "BRACE", hu: "FESZÍTSD", sr: "ZATEGNI", it: "CONTRAI", ro: "CONTRACTĂ", "pt-BR": "CONTRAIA", tr: "SIK" },
  c1: map((l) => `3 ${SETS[l]}`), c2: P3[1], c3: P3[2],
} };
const P4 = p3(3, "10-12", 60);
S[4] = { zones: [
  { ...titre([85, 340, 1016, 473], TIT[4]), efface: [71, 328, 959, 152] },
  etiquette("tire1", [458, 936, 132, 58], [473, 940, 101, 51], 35),
  etiquette("pousse1", [790, 936, 192, 58], [808, 943, 154, 48], 32),
  etiquette("tire2", [458, 1418, 132, 56], [474, 1423, 101, 45], 29),
  etiquette("pousse2", [790, 1418, 192, 56], [810, 1426, 154, 42], 26),
  ...pastille([[36, 330], [333, 685], [688, 1046]], [1536, 1594], P4),
], t: {
  titre: TIT[4],
  tire1: PULL, pousse1: EXTEND, tire2: PULL, pousse2: EXTEND,
  c1: P4[0], c2: P4[1], c3: P4[2],
} };
S[5] = { zones: [
  titre([133, 336, 960, 477], TIT[5]),
  etiquette("torse", [200, 956, 620, 56], [317, 960, 379, 47], 35),
  mot("series", [170, 1468, 155, 84], 52, [168, 1476, 129, 68], "barlowGras"),
  mot("reps", [500, 1458, 145, 56], 39, [498, 1460, 113, 62], "barlowGras"),
  mot("cote", [424, 1516, 221, 50], 34, [418, 1522, 193, 42], "barlowGras"),
  mot("repos", [808, 1470, 212, 70], 48, [804, 1473, 194, 64], "barlowGras"),
], t: {
  titre: TIT[5],
  torse: { en: "ROTATE YOUR TORSO", hu: "FORDÍTSD EL A TÖRZSED", sr: "ROTIRAJ TRUP", it: "RUOTA IL BUSTO", ro: "ROTEȘTE TRUNCHIUL", "pt-BR": "GIRE O TRONCO", tr: "GÖVDENİ DÖNDÜR" },
  series: SETS, reps: REPS, cote: SIDE, repos: map((l) => `${SEC[l]} ${REST[l]}`),
} };
S[6] = { zones: [
  titre([174, 296, 915, 417], TIT[6]),
  etiquette("tire", [700, 1004, 176, 74], [722, 1010, 133, 63], 47),
  mot("series", [160, 1500, 150, 88], 52, [159, 1510, 140, 68], "barlowGrasI"),
  mot("reps", [500, 1488, 180, 54], 36, [498, 1489, 99, 52], "barlowGrasI"),
  mot("cote", [500, 1536, 180, 54], 36, [494, 1536, 179, 52], "barlowGrasI"),
  mot("sec", [882, 1488, 140, 54], 36, [880, 1489, 85, 52], "barlowGrasI"),
  mot("repos", [882, 1536, 140, 54], 36, [878, 1536, 110, 52], "barlowGrasI"),
], t: {
  titre: TIT[6],
  tire: PULL, series: SETS, reps: REPS, cote: SIDE, sec: SEC, repos: REST,
} };

// La slide Calyra (sa slide 7, Gymeo) : son téléphone devient la vraie capture de l'appli, ses textes réécrits, son logo et « Free to download » effacés.
const FOND = "#FDF3EA";
const PARA = "#48312C";
const ligneTitre = (id, y0, y1, x0, x1) => {
  const c = y1 - y0, base = c / cap("outfit");
  return { id, type: "texte", police: "outfit", espacement: -0.018, couleur: "#2D1D17", box: [40, y0 - 14, 1000, c + 28], lignes: 1, taille: Math.round(base), masque: "#2D1D17", efface: [x0 - 10, y0 - 10, x1 - x0 + 20, c + 18] };
};
const L1 = { en: "DON’T JUST DO AB WORK", hu: "NE CSAK HASAZZ", sr: "NE RADI SAMO TRBUŠNJAKE", it: "NON FARE SOLO ADDOMINALI", ro: "NU FACE DOAR ABDOMENE", "pt-BR": "NÃO FAÇA SÓ ABDOMINAL", tr: "SADECE MEKİK ÇEKME" };
const L2 = { en: "KNOW WHAT’S ON YOUR PLATE", hu: "TUDD, MI VAN A TÁNYÉRODON", sr: "ZNAJ ŠTA TI JE NA TANJIRU", it: "SAPPI COSA C’È NEL PIATTO", ro: "AFLĂ CE AI ÎN FARFURIE", "pt-BR": "SAIBA O QUE TEM NO PRATO", tr: "TABAĞINDA NE OLDUĞUNU BİL" };
// Ses deux lignes remplissent la largeur (≈ 990 px), sans dépasser la hauteur de ses capitales.
const remplit = (z, textes, max) => ({ ...z, tailles: map((l) => Math.floor(Math.min(max, T("outfit", textes[l], 985, -0.018)))) });
const carteT = (n, y) => ({ id: `k${n}t`, type: "texte", police: "barlowGras", couleur: "#D7685C", box: [148, y - 6, 232, 42], lignes: 1, align: "gauche", taille: Math.round(30 / cap("barlowGras")), masque: "#D7685C", efface: [144, y - 6, 232, 40] });
const carteS = (n, y, h) => ({ id: `k${n}s`, type: "texte", police: "notes", couleur: "#332A27", box: [148, y, 234, 100], lignes: 3, align: "gauche", vertical: "haut", pas: 1.16, taille: 27, masque: "#332A27", efface: [144, y - 2, 236, h] });
const NB = " ";
S[7] = { zones: [
  { id: "pastille", type: "texte", police: "notesGras", couleur: BLANC, box: [126, 278, 828, 46], lignes: 1, taille: Math.round(22 / cap("notesGras")), espacement: 0.01, masque: BLANC, efface: [136, 282, 808, 38] },
  remplit(ligneTitre("t1", 375, 439, 50, 1034), L1, 92),
  remplit(ligneTitre("t2", 460, 520, 43, 1040), L2, 86),
  { id: "p", type: "texte", police: "notes", couleur: PARA, box: [48, 568, 870, 86], lignes: 2, align: "gauche", vertical: "haut", pas: 1.36, taille: 31, masque: PARA, efface: [40, 566, 880, 86] },
  { id: "p3", type: "efface", masque: PARA, box: [40, 652, 300, 52] },
  carteT(1, 790), carteS(1, 836, 64), carteT(2, 997), carteS(2, 1046, 86), carteT(3, 1227), carteS(3, 1274, 62),
  { id: "app", type: "calyra", box: [378, 664, 398, 779] },
  { id: "aussi", type: "texte", police: "notesI", couleur: "#3B2824", box: [296, 1456, 488, 54], lignes: 1, taille: Math.round(19 / cap("notesI")), masque: "#3B2824", efface: [298, 1464, 484, 40] },
  { id: "logo", type: "efface", box: [158, 1518, 770, 124] },
], t: {
  pastille: { en: "WHAT I WISH I’D KNOWN SOONER", hu: "AMIT BÁRCSAK KORÁBBAN TUDTAM VOLNA", sr: "ŠTO BIH VOLELA DA SAM ZNALA RANIJE", it: "QUELLO CHE AVREI VOLUTO SAPERE PRIMA", ro: "CE AȘ FI VRUT SĂ ȘTIU MAI DEVREME", "pt-BR": "O QUE EU QUERIA TER SABIDO ANTES", tr: "KEŞKE DAHA ÖNCE BİLSEYDİM" },
  t1: L1, t2: L2,
  p: {
    en: `What actually changed things for me: tracking my plates with the Calyra${NB}app.`,
    hu: `Ami nálam tényleg mindent megváltoztatott: a Calyra${NB}alkalmazással követem a tányéromat.`,
    sr: `Ono što je meni zaista sve promenilo: pratim svoje obroke u aplikaciji${NB}Calyra.`,
    it: `Quello che ha davvero cambiato tutto per me: tracciare i miei piatti con l’app${NB}Calyra.`,
    ro: `Ce a schimbat cu adevărat totul pentru mine: îmi urmăresc farfuriile în aplicația${NB}Calyra.`,
    "pt-BR": `O que realmente mudou tudo pra mim: registrar meus pratos no app${NB}Calyra.`,
    tr: `Benim için her şeyi gerçekten değiştiren şey: tabaklarımı Calyra${NB}uygulamasıyla takip etmek.`,
  },
  k1t: { en: "TRAIN", hu: "EDZÉS", sr: "TRENING", it: "ALLENAMENTO", ro: "ANTRENAMENT", "pt-BR": "TREINO", tr: "ANTRENMAN" },
  k1s: { en: "the 5 moves above, done slowly.", hu: "a fenti 5 gyakorlat, lassan.", sr: "5 vežbi iznad, polako.", it: "i 5 esercizi sopra, con calma.", ro: "cele 5 exerciții de mai sus, încet.", "pt-BR": "os 5 exercícios acima, com calma.", tr: "yukarıdaki 5 hareket, yavaşça." },
  k2t: { en: "PROTEIN", hu: "FEHÉRJE", sr: "PROTEINI", it: "PROTEINE", ro: "PROTEINE", "pt-BR": "PROTEÍNA", tr: "PROTEİN" },
  k2s: { en: "I see if I ate enough.", hu: "látom, eleget ettem-e.", sr: "vidim da li sam unela dovoljno.", it: "vedo se ne mangio abbastanza.", ro: "văd dacă am mâncat destul.", "pt-BR": "vejo se comi o suficiente.", tr: "yeterince yedim mi, görüyorum." },
  k3t: { en: "ONE PHOTO", hu: "EGY FOTÓ", sr: "JEDNA SLIKA", it: "UNA FOTO", ro: "O POZĂ", "pt-BR": "UMA FOTO", tr: "TEK FOTOĞRAF" },
  k3s: { en: "calories and macros, no weighing.", hu: "kalória és makrók, mérlegelés nélkül.", sr: "kalorije i makroi, bez merenja.", it: "calorie e macro, senza pesare.", ro: "calorii și macro, fără cântărit.", "pt-BR": "calorias e macros, sem pesar.", tr: "kalori ve makrolar, tartmadan." },
  aussi: { en: "The plate counts as much as the workout.", hu: "A tányér ugyanannyit számít, mint az edzés.", sr: "Tanjir je važan koliko i trening.", it: "Il piatto conta quanto l’allenamento.", ro: "Farfuria contează cât antrenamentul.", "pt-BR": "O prato conta tanto quanto o treino.", tr: "Tabak da antrenman kadar önemli." },
} };
void FOND;

const ordre = [1, 2, 3, 7, 4, 5, 6];
const slides = ordre.map((n) => {
  const s = S[n];
  const o = { image: img(n), zones: s.zones };
  for (const l of LG) {
    o[l] = {};
    for (const [k, v] of Object.entries(s.t)) {
      if (!v[l]) throw new Error(`slide ${n} ${k} : pas de ${l}`);
      o[l][k] = v[l];
    }
    if (n === 7) o[l].carte = CARTE[l];
  }
  return o;
});
const m = JSON.parse(readFileSync(R + "sources/manifeste.json", "utf8")).posts.find((p) => p.url.includes(POST)) ?? { vues: 47000, publie_le: "", musique: { titre: "", id: "" } };
const post = {
  id: "fg-008", format: "remake",
  source: { url: URL, vues: m.vues, publie_le: m.publie_le, accroche: "LOWER-BELLY POOCH · 5 BEST EXERCISES" },
  titre: { en: "5 exercises for the lower-belly pooch", hu: "5 gyakorlat az alhasi pocakra", sr: "5 vežbi za donji stomak", it: "5 esercizi per la pancia bassa", ro: "5 exerciții pentru burtica de jos", "pt-BR": "5 exercícios para a barriguinha", tr: "alt karın için 5 hareket" },
  legendes: {
    en: "save it for your next ab day 🔥\n\n#absworkout #lowerabs #fitgirl #gymtok #corestrength",
    hu: "mentsd el a következő hasizom-edzéshez 🔥\n\n#hasizom #edzés #fitness #fitlány #otthoniedzés",
    sr: "sačuvaj za sledeći trening stomaka 🔥\n\n#trbušnjaci #trening #fitness #fitgirl #vezbe",
    it: "salvalo per il prossimo allenamento addominali 🔥\n\n#addominali #allenamento #fitness #gymgirl #core",
    ro: "salvează pentru următorul antrenament de abdomen 🔥\n\n#abdomen #antrenament #fitness #gymgirl #exercitii",
    "pt-BR": "salva pro próximo treino de abdômen 🔥\n\n#abdomen #treino #fitness #academia #treinoemcasa",
    tr: "bir sonraki karın antrenmanın için kaydet 🔥\n\n#karınkası #antrenman #fitness #gymgirl #egzersiz",
  },
  musique: { titre: m.musique?.titre ?? "", url: m.musique?.id ? `https://www.tiktok.com/music/${(m.musique.titre || "son").toLowerCase().replace(/[^\w]+/g, "-").replace(/^-|-$/g, "")}-${m.musique.id}` : "" },
  notes: "Son post « LOWER-BELLY POOCH » (5 exercices pour le bas du ventre) : couverture avant/après en planche, puis une slide par exercice (relevé de jambes, planche, mountain climber, russian twist, plank row) avec sa pastille séries/répétitions/repos. Ses slides en 4:5 sont mises en 9:16 sans IA (`npm run reprendre -- 7705493577878539551 --etendre`). Ses dessins au pixel près, ses textes effacés et réécrits dans les 7 langues (Barlow Condensed pour ses titres, ses étiquettes au pinceau et ses pastilles ; ses chiffres corail gardés). Sa slide Gymeo (une appli d'entraînement) devient la slide Calyra au milieu (4e) : la vraie capture de l'appli à la place de son téléphone, son titre « DON'T JUST DO AB WORK / KNOW WHAT'S ON YOUR PLATE » (Outfit 900), ses trois cases réécrites (entraînement, protéines, une photo), son logo et « Free to download » effacés, le témoignage « tracking my plates with the Calyra app ».",
  images: Object.fromEntries(ordre.map((n) => [img(n), { source: "@fitgirlglowup", url: URL, slide: n }])),
  slides,
};
writeFileSync(R + "posts/fg-008.json", JSON.stringify(post, null, 1) + "\n");
console.log("fg-008 écrit :", slides.length, "slides ·", post.musique.titre || "(sans musique)", "·", m.vues, "vues");
