// Générateur du post (zones et textes des 7 langues) : depuis pods/fitgirl/outils/, `node fg007.mjs`, puis `npm run rendu`.
// Ses slides sont en 4:5 : `npm run reprendre -- 7696354087448612127 --etendre`.
import { createCanvas, GlobalFonts, loadImage } from "../node_modules/@napi-rs/canvas/index.js";
import { readFileSync, writeFileSync } from "node:fs";
const R = "../";
for (const [k, f] of Object.entries({ archivo: "Archivo-900-66.ttf", nunito9: "Nunito-900.ttf", noir: "Nunito-800.ttf", condDemi: "RobotoCondensed-600.ttf", sans: "Inter-500.ttf", sansGras: "Inter-700.ttf" })) GlobalFonts.registerFromPath(R + "polices/" + f, "g" + k);
const g = createCanvas(10, 10).getContext("2d");
const cap = (pol) => { g.font = `100px "g${pol}"`; return g.measureText("H").actualBoundingBoxAscent / 100; };
const T = (pol, texte, largeur, esp = 0) => { g.font = `100px "g${pol}"`; g.letterSpacing = `${esp * 100}px`; const w = g.measureText(texte).width; g.letterSpacing = "0px"; return Math.round((100 * largeur) / w * 10) / 10; };
const LG = ["en", "hu", "sr", "it", "ro", "pt-BR", "tr"];
const POST = "7696354087448612127";
const URL = `https://www.tiktok.com/@fitgirlglowup/photo/${POST}`;
const img = (n) => `images/siennes/${POST}/${n}.jpg`;
const fg1 = JSON.parse(readFileSync(R + "posts/fg-001.json", "utf8"));
const CARTE = Object.fromEntries(LG.map((l) => [l, fg1.slides[5][l].carte]));
const VERT = "#033520", NOIR = "#111111";
const tr = (o) => o;

const titre = (y0, y1, x0, x1, en) => ({ id: "titre", type: "texte", police: "archivo", espacement: -0.01, couleur: VERT, box: [40, y0 - 6, 1000, y1 - y0 + 12], lignes: 1, taille: Math.round(Math.min((y1 - y0) / cap("archivo") * 1.12, T("archivo", en, x1 - x0, -0.01))), masque: VERT, efface: [x0 - 14, y0 - 10, x1 - x0 + 28, y1 - y0 + 22] });
const sous = (box, couleur) => ({ id: "sous", type: "texte", police: "noir", couleur, box: [140, box[1] - 4, 800, box[3] + 8], lignes: 1, taille: Math.round(box[3] * 0.78 / cap("noir") * 10) / 10 * 1.0, masque: couleur, efface: [box[0] - 8, box[1] - 4, box[2] + 16, box[3] + 8] });
const pills = (y, h, fonds, couleur, lisse) => [0, 1].map((i) => {
  const x = i ? 560 : 40, l = 480;
  const z = { id: `p${i + 1}`, type: "texte", police: "nunito9", couleur, box: [x + 20, y - 4, l - 40, h + 8], lignes: 1, taille: Math.round(h / cap("nunito9")), masque: couleur, efface: [x + 14, y - 8, l - 28, h + 16] };
  if (fonds) z.dans = fonds[i];
  return z;
});
const legende = (id, [a, y, w, h], bord, taille) => {
  const cy = y + h / 2, H = 150;
  return { id, type: "texte", police: "condDemi", couleur: NOIR, box: [a, Math.round(cy - H / 2), bord - a, H], lignes: 4, align: "gauche", pas: 1.12, taille, masque: NOIR, efface: [a - 6, y - 8, w + 14, h + 16] };
};
const C = {
  1: { l: [[354, 736, 168, 55], [356, 914, 170, 118], [357, 1159, 143, 86], [370, 1380, 129, 93]], r: [[882, 745, 92, 21], [883, 937, 154, 86], [895, 1177, 123, 55], [892, 1380, 142, 60]] },
  2: { l: [[356, 691, 163, 117], [355, 926, 168, 54], [356, 1137, 167, 85], [356, 1361, 131, 86]], r: [[866, 716, 102, 54], [866, 919, 145, 84], [867, 1137, 174, 91], [866, 1361, 169, 90]] },
  3: { l: [[359, 704, 144, 98], [359, 928, 95, 90], [362, 1147, 160, 90], [362, 1368, 108, 92]], r: [[887, 705, 98, 91], [887, 942, 137, 64], [885, 1154, 157, 94], [888, 1386, 119, 57]] },
  4: { l: [[340, 682, 166, 85], [343, 922, 152, 59], [351, 1145, 148, 85], [348, 1391, 146, 58]], r: [[858, 682, 173, 85], [875, 913, 119, 90], [887, 1159, 110, 53], [868, 1385, 155, 52]] },
};
// Le dîner : ses légendes sur des cartes pâles, effacées dans la couleur de la carte prise juste à côté (son bord touche l'assiette).
const dinerImg = await loadImage(R + img(4));
const dc = createCanvas(1080, 1920).getContext("2d");
dc.drawImage(dinerImg, 0, 0);
const couleur = (x, y) => { const d = dc.getImageData(x, y, 1, 1).data; return "#" + [d[0], d[1], d[2]].map((v) => v.toString(16).padStart(2, "0")).join(""); };
const legendes = (n, taille) => [...C[n].l.map((b, i) => legende(`g${i + 1}`, b, 528, taille)), ...C[n].r.map((b, i) => legende(`d${i + 1}`, b, n === 4 ? 1040 : 1044, taille))];
const BM = { en: "BUILD MUSCLE", hu: "IZOMÉPÍTÉS", sr: "VIŠE MIŠIĆA", it: "PIÙ MUSCOLI", ro: "MUȘCHI", "pt-BR": "HIPERTROFIA", tr: "KAS YAPMAK" };
const LF = { en: "LOSE FAT", hu: "ZSÍRÉGETÉS", sr: "MANJE MASTI", it: "MENO GRASSO", ro: "SLĂBIT", "pt-BR": "SECAR", tr: "YAĞ YAKMAK" };
const BYG = { en: "by your goal", hu: "a célod szerint", sr: "prema tvom cilju", it: "in base al tuo obiettivo", ro: "după obiectivul tău", "pt-BR": "de acordo com seu objetivo", tr: "hedefine göre" };
// les légendes : [g1..g4, d1..d4] par langue
const L = (o) => o;
const S = {};
const diner = (zs) => zs.map((z) => {
  if (!/^[gd]\d$/.test(z.id)) return z;
  const [x, y, l, h] = z.efface;
  const bord = z.id[0] === "g" ? 516 : 1040;
  // Rangée par rangée (la couleur de ses bords) : la carte a un léger dégradé ; le bord gauche sur la carte, juste avant la légende.
  void couleur;
  return { ...z, masque: undefined, efface: [x + 2, y, bord - (x + 2), h] };
});
S[1] = { zones: [titre(362, 487, 109, 997, "PRE-WORKOUT"), ...pills(580, 46, ["#093D27", "#BE581A"], "#FFFFFF"), ...legendes(1, 29)], t: {
  titre: { en: "PRE-WORKOUT", hu: "EDZÉS ELŐTT", sr: "PRE TRENINGA", it: "PRE-ALLENAMENTO", ro: "ÎNAINTE DE SALĂ", "pt-BR": "PRÉ-TREINO", tr: "ANTRENMAN ÖNCESİ" },
  p1: BM, p2: LF,
  items: {
    en: ["Oatmeal with\nbanana", "Whole-grain\nbread with\npeanut butter\nand banana", "Yogurt with\ngranola and\nfruit", "Toast with\njam and\nyogurt", "Banana", "Plain yogurt\nwith\nstrawberries", "Apple and\ncoffee", "Rice cakes\nwith turkey"],
    hu: ["Zabkása\nbanánnal", "Teljes kiőrlésű\nkenyér\nmogyoróvajjal\nés banánnal", "Joghurt\ngranolával és\ngyümölccsel", "Pirítós\nlekvárral és\njoghurttal", "Banán", "Natúr joghurt\neperrel", "Alma és\nkávé", "Puffasztott\nrizs pulykával"],
    sr: ["Ovsena kaša\nsa bananom", "Integralni hleb\nsa kikiriki\nputerom i\nbananom", "Jogurt sa\ngranolom i\nvoćem", "Tost sa\ndžemom i\njogurtom", "Banana", "Običan jogurt\nsa jagodama", "Jabuka i\nkafa", "Pirinčani\nkrekeri sa\nćuretinom"],
    it: ["Porridge\ncon banana", "Pane integrale\ncon burro di\narachidi e\nbanana", "Yogurt con\ngranola e\nfrutta", "Pane tostato\ncon marmellata\ne yogurt", "Banana", "Yogurt bianco\ncon fragole", "Mela e\ncaffè", "Gallette di\nriso con\ntacchino"],
    ro: ["Terci de ovăz\ncu banană", "Pâine integrală\ncu unt de\narahide și\nbanană", "Iaurt cu\ngranola și\nfructe", "Pâine prăjită\ncu gem și\niaurt", "Banană", "Iaurt simplu\ncu căpșuni", "Măr și\ncafea", "Rondele de\norez cu\ncurcan"],
    "pt-BR": ["Mingau de\naveia com\nbanana", "Pão integral\ncom pasta de\namendoim e\nbanana", "Iogurte com\ngranola e\nfruta", "Torrada com\ngeleia e\niogurte", "Banana", "Iogurte natural\ncom morangos", "Maçã e\ncafé", "Biscoito de\narroz com\nperu"],
    tr: ["Muzlu\nyulaf lapası", "Fıstık ezmeli\nve muzlu tam\ntahıllı ekmek", "Granola ve\nmeyveli\nyoğurt", "Reçel ve\nyoğurtlu\ntost", "Muz", "Çilekli sade\nyoğurt", "Elma ve\nkahve", "Hindili\npirinç patlağı"],
  } } };
S[2] = { zones: [titre(311, 438, 198, 898, "BREAKFAST"), sous([320, 446, 440, 62], "#B45019"), ...pills(560, 48, ["#033520", "#BE5214"], "#FFFFFF"), ...legendes(2, 29)], t: {
  titre: { en: "BREAKFAST", hu: "REGGELI", sr: "DORUČAK", it: "COLAZIONE", ro: "MIC DEJUN", "pt-BR": "CAFÉ DA MANHÃ", tr: "KAHVALTI" }, sous: BYG, p1: BM, p2: LF,
  items: {
    en: ["Whole-grain\ntoast + turkey\n+ cottage\ncheese", "Greek yogurt +\noats + banana", "Scrambled eggs\n+ whole-grain\nbread", "Oatmeal\npancakes +\nfruit", "Omelet +\ntomato", "Skyr or plain\nyogurt +\nberries", "Whole-grain\ntoast + avocado\n+ egg", "Cottage cheese\n+ cinnamon +\napple"],
    hu: ["Teljes kiőrlésű\npirítós + pulyka\n+ túró", "Görög joghurt\n+ zab + banán", "Rántotta +\nteljes kiőrlésű\nkenyér", "Zabpalacsinta\n+ gyümölcs", "Omlett +\nparadicsom", "Skyr vagy natúr\njoghurt +\nbogyós gyümölcs", "Teljes kiőrlésű\npirítós + avokádó\n+ tojás", "Túró + fahéj\n+ alma"],
    sr: ["Integralni tost\n+ ćuretina +\nposni sir", "Grčki jogurt\n+ ovas +\nbanana", "Kajgana +\nintegralni hleb", "Ovsene\npalačinke +\nvoće", "Omlet +\nparadajz", "Skyr ili običan\njogurt +\nbobičasto voće", "Integralni tost\n+ avokado +\njaje", "Posni sir +\ncimet +\njabuka"],
    it: ["Pane integrale\n+ tacchino +\nfiocchi di latte", "Yogurt greco\n+ avena +\nbanana", "Uova strapazzate\n+ pane\nintegrale", "Pancake d'avena\n+ frutta", "Omelette +\npomodoro", "Skyr o yogurt\nbianco +\nfrutti di bosco", "Pane integrale\n+ avocado +\nuovo", "Fiocchi di latte\n+ cannella +\nmela"],
    ro: ["Pâine integrală\n+ curcan +\nbrânză cottage", "Iaurt grecesc\n+ ovăz +\nbanană", "Omletă scrob\n+ pâine\nintegrală", "Clătite din\novăz + fructe", "Omletă +\nroșie", "Skyr sau iaurt\nsimplu +\nfructe de pădure", "Pâine integrală\n+ avocado +\nou", "Brânză cottage\n+ scorțișoară\n+ măr"],
    "pt-BR": ["Torrada integral\n+ peito de peru\n+ cottage", "Iogurte grego\n+ aveia +\nbanana", "Ovos mexidos\n+ pão integral", "Panqueca de\naveia + fruta", "Omelete +\ntomate", "Skyr ou iogurte\nnatural +\nfrutas vermelhas", "Torrada integral\n+ abacate +\novo", "Cottage +\ncanela +\nmaçã"],
    tr: ["Tam tahıllı\ntost + hindi +\nlor peyniri", "Yunan yoğurdu\n+ yulaf + muz", "Çırpılmış yumurta\n+ tam tahıllı\nekmek", "Yulaflı\npankek +\nmeyve", "Omlet +\ndomates", "Skyr ya da\nsade yoğurt +\norman meyvesi", "Tam tahıllı tost\n+ avokado +\nyumurta", "Lor peyniri +\ntarçın +\nelma"],
  } } };
S[3] = { zones: [titre(315, 444, 287, 799, "LUNCH"), sous([320, 449, 440, 62], "#AB3F10"), ...pills(561, 44, ["#033520", "#BE5214"], "#FFFFFF"), ...legendes(3, 29)], t: {
  titre: { en: "LUNCH", hu: "EBÉD", sr: "RUČAK", it: "PRANZO", ro: "PRÂNZ", "pt-BR": "ALMOÇO", tr: "ÖĞLE YEMEĞİ" }, sous: BYG, p1: BM, p2: LF,
  items: {
    en: ["Rice +\nchicken +\nvegetables", "Pasta +\ntuna +\ntomato", "Baked potato +\nsteak +\nsalad", "Lentils +\negg +\nrice", "Salad +\ngrilled\nchicken", "Cod +\nvegetables", "Turkey +\nzucchini +\nboiled potato", "Salmon +\nsalad"],
    hu: ["Rizs +\ncsirke +\nzöldség", "Tészta +\ntonhal +\nparadicsom", "Sült krumpli +\nsteak +\nsaláta", "Lencse +\ntojás +\nrizs", "Saláta +\ngrillcsirke", "Tőkehal +\nzöldség", "Pulyka +\ncukkini +\nfőtt krumpli", "Lazac +\nsaláta"],
    sr: ["Pirinač +\npiletina +\npovrće", "Pasta +\ntunjevina +\nparadajz", "Pečeni krompir\n+ biftek +\nsalata", "Sočivo +\njaje +\npirinač", "Salata +\npiletina\nsa roštilja", "Bakalar +\npovrće", "Ćuretina +\ntikvica +\nkuvani krompir", "Losos +\nsalata"],
    it: ["Riso +\npollo +\nverdure", "Pasta +\ntonno +\npomodoro", "Patata al forno\n+ bistecca +\ninsalata", "Lenticchie +\nuovo +\nriso", "Insalata +\npollo alla\ngriglia", "Merluzzo +\nverdure", "Tacchino +\nzucchine +\npatate lesse", "Salmone +\ninsalata"],
    ro: ["Orez +\npui +\nlegume", "Paste +\nton +\nroșii", "Cartof copt +\nfriptură +\nsalată", "Linte +\nou +\norez", "Salată +\npui la grătar", "Cod +\nlegume", "Curcan +\ndovlecel +\ncartof fiert", "Somon +\nsalată"],
    "pt-BR": ["Arroz +\nfrango +\nlegumes", "Macarrão +\natum +\ntomate", "Batata assada\n+ bife +\nsalada", "Lentilha +\novo +\narroz", "Salada +\nfrango\ngrelhado", "Bacalhau +\nlegumes", "Peru +\nabobrinha +\nbatata cozida", "Salmão +\nsalada"],
    tr: ["Pilav +\ntavuk +\nsebze", "Makarna +\nton balığı +\ndomates", "Fırın patates\n+ biftek +\nsalata", "Mercimek +\nyumurta +\npilav", "Salata +\nızgara tavuk", "Morina +\nsebze", "Hindi +\nkabak +\nhaşlanmış patates", "Somon +\nsalata"],
  } } };
S[4] = { zones: [titre(325, 415, 365, 731, "DINNER"), sous([399, 426, 286, 50], "#ED6D1E"), ...pills(522, 46, null, "#0B221A"), ...diner(legendes(4, 27))], t: {
  titre: { en: "DINNER", hu: "VACSORA", sr: "VEČERA", it: "CENA", ro: "CINĂ", "pt-BR": "JANTAR", tr: "AKŞAM YEMEĞİ" }, sous: BYG, p1: BM, p2: LF,
  items: {
    en: ["Spanish omelet\n+ bread +\ncheese", "Rice + salmon\n+ vegetables", "Whole-grain\nchicken wrap\n+ hummus", "Potato + tuna\n+ egg", "Creamy\nvegetable soup\n+ chicken", "Mushroom\nscramble\n+ turkey", "White fish\n+ salad", "Tomato + feta\n+ tuna"],
    hu: ["Spanyol omlett\n+ kenyér +\nsajt", "Rizs + lazac\n+ zöldség", "Teljes kiőrlésű\ncsirkés tortilla\n+ humusz", "Krumpli +\ntonhal + tojás", "Krémes\nzöldségleves\n+ csirke", "Gombás\ntojásrántotta\n+ pulyka", "Fehér hal\n+ saláta", "Paradicsom +\nfeta + tonhal"],
    sr: ["Španski omlet\n+ hleb +\nsir", "Pirinač + losos\n+ povrće", "Integralna\ntortilja sa\npiletinom\n+ humus", "Krompir +\ntunjevina +\njaje", "Krem čorba\nod povrća\n+ piletina", "Kajgana sa\npečurkama\n+ ćuretina", "Bela riba\n+ salata", "Paradajz +\nfeta + tunjevina"],
    it: ["Tortilla di\npatate + pane\n+ formaggio", "Riso + salmone\n+ verdure", "Piadina integrale\ncon pollo\n+ hummus", "Patate +\ntonno + uovo", "Vellutata di\nverdure\n+ pollo", "Uova strapazzate\nai funghi\n+ tacchino", "Pesce bianco\n+ insalata", "Pomodoro +\nfeta + tonno"],
    ro: ["Omletă\nspaniolă +\npâine + brânză", "Orez + somon\n+ legume", "Wrap integral\ncu pui\n+ humus", "Cartof + ton\n+ ou", "Supă cremă\nde legume\n+ pui", "Ouă cu\nciuperci\n+ curcan", "Pește alb\n+ salată", "Roșii + feta\n+ ton"],
    "pt-BR": ["Tortilha\nespanhola +\npão + queijo", "Arroz + salmão\n+ legumes", "Wrap integral\nde frango\n+ homus", "Batata + atum\n+ ovo", "Sopa cremosa\nde legumes\n+ frango", "Ovos mexidos\ncom cogumelos\n+ peru", "Peixe branco\n+ salada", "Tomate + feta\n+ atum"],
    tr: ["İspanyol omleti\n+ ekmek +\npeynir", "Pilav + somon\n+ sebze", "Tam tahıllı\ntavuk dürüm\n+ humus", "Patates + ton\n+ yumurta", "Kremalı\nsebze çorbası\n+ tavuk", "Mantarlı\nyumurta\n+ hindi", "Beyaz balık\n+ salata", "Domates + beyaz\npeynir + ton"],
  } } };
// la slide Calyra (sa slide 5, Gymeo)
const FOND = "#FEFAF1", ORANGE = "#F5791F";
const carte = (n, y, plein) => [
  { id: `k${n}_fond`, type: "efface", box: [158, y + 2, 380, 76] },
  { id: `k${n}t`, type: "texte", police: "sansGras", espacement: 0.08, couleur: plein ? "#FFFFFF" : "#1B1B1B", box: [176, y + 2, 360, 36], lignes: 1, align: "gauche", taille: 26 },
  { id: `k${n}s`, type: "texte", police: "sans", couleur: plein ? "#FFF3E6" : "#2A2A2A", box: [176, y + 40, 360, 36], lignes: 1, align: "gauche", taille: 25 },
];
S[5] = { zones: [
  { id: "pastille_fond", type: "efface", box: [70, 346, 410, 40], lisse: true },
  { id: "pastille", type: "texte", police: "sansGras", espacement: 0.12, couleur: "#1B1B1B", box: [70, 346, 410, 40], lignes: 1, taille: 26 },
  { id: "titre_fond", type: "efface", box: [30, 420, 560, 300], fond: FOND },
  { id: "titre", type: "texte", police: "sansGras", espacement: -0.06, couleur: "#111111", accent: ORANGE, box: [44, 436, 546, 266], lignes: 3, align: "gauche", vertical: "haut", pas: 1.0, taille: 92 },
  { id: "p_fond", type: "efface", box: [30, 720, 560, 250], fond: FOND },
  { id: "p", type: "texte", police: "sans", couleur: "#1B1B1B", box: [48, 728, 530, 236], lignes: 6, align: "gauche", vertical: "haut", pas: 1.3, taille: 29 },
  ...carte(1, 1006, true), ...carte(2, 1126, false), ...carte(3, 1250, true), ...carte(4, 1372, false),
  { id: "telephone", type: "efface", box: [586, 400, 474, 990], fond: FOND },
  { id: "app", type: "calyra", box: [610, 420, 430, 950] },
  { id: "bas_fond", type: "efface", box: [30, 1505, 1040, 130], lisse: true },
  { id: "bas", type: "texte", police: "archivo", couleur: "#FFFFFF", box: [60, 1520, 960, 100], lignes: 1, taille: 64 },
], t: {
  pastille: { en: "HOW I TRACK IT", hu: "ÍGY KÖVETEM", sr: "OVAKO PRATIM", it: "COME LO TRACCIO", ro: "CUM URMĂRESC", "pt-BR": "COMO EU REGISTRO", tr: "NASIL TAKİP EDİYORUM" },
  titre: { en: "Your goal starts\non your *plate*", hu: "A célod a\n*tányérodon*\nkezdődik", sr: "Tvoj cilj\npočinje na\n*tanjiru*", it: "Il tuo obiettivo\ninizia nel\n*piatto*", ro: "Obiectivul tău\nîncepe în\n*farfurie*", "pt-BR": "Seu objetivo\ncomeça no\n*prato*", tr: "Hedefin\n*tabağında*\nbaşlar" },
  p: {
    en: "Muscle or fat loss, the meals above only work if you eat the right amount. What actually changed things for me: tracking my plates with the Calyra app. One photo, and I see the calories and protein.",
    hu: "Izomépítés vagy fogyás: a fenti ételek csak akkor működnek, ha a megfelelő mennyiséget eszed. Ami nálam tényleg mindent megváltoztatott: a Calyra alkalmazással követem a tányéromat. Egy fotó, és látom a kalóriát és a fehérjét.",
    sr: "Mišići ili mršavljenje: obroci iznad rade samo ako jedeš pravu količinu. Ono što je meni zaista sve promenilo: pratim svoje obroke u aplikaciji Calyra. Jedna fotografija i vidim kalorije i proteine.",
    it: "Massa o dimagrimento, i pasti qui sopra funzionano solo se mangi la quantità giusta. Quello che ha davvero cambiato tutto per me: tracciare i miei piatti con l’app Calyra. Una foto, e vedo calorie e proteine.",
    ro: "Masă musculară sau slăbit, mesele de mai sus merg doar dacă mănânci cantitatea potrivită. Ce a schimbat cu adevărat totul pentru mine: îmi urmăresc farfuriile în aplicația Calyra. O poză și văd caloriile și proteinele.",
    "pt-BR": "Ganhar músculo ou perder gordura: as refeições acima só funcionam se você come a quantidade certa. O que realmente mudou tudo pra mim: registrar meus pratos no app Calyra. Uma foto e eu vejo as calorias e a proteína.",
    tr: "Kas ya da yağ kaybı: yukarıdaki öğünler ancak doğru miktarda yersen işe yarar. Benim için her şeyi gerçekten değiştiren şey: tabaklarımı Calyra uygulamasıyla takip etmek. Bir fotoğraf ve kaloriyi ve proteini görüyorum.",
  },
  k1t: { en: "SNAP YOUR PLATE", hu: "FOTÓZD LE", sr: "SLIKAJ TANJIR", it: "FOTOGRAFA IL PIATTO", ro: "FĂ O POZĂ", "pt-BR": "FOTOGRAFE O PRATO", tr: "TABAĞINI ÇEK" },
  k1s: { en: "one photo, no weighing", hu: "egy fotó, mérlegelés nélkül", sr: "jedna slika, bez merenja", it: "una foto, senza pesare", ro: "o poză, fără cântărit", "pt-BR": "uma foto, sem pesar", tr: "tek fotoğraf, tartmadan" },
  k2t: { en: "CALORIES · MACROS", hu: "KALÓRIA · MAKRÓK", sr: "KALORIJE · MAKROI", it: "CALORIE · MACRO", ro: "CALORII · MACRO", "pt-BR": "CALORIAS · MACROS", tr: "KALORİ · MAKRO" },
  k2s: { en: "estimated for every meal", hu: "minden étkezésre becsülve", sr: "procena za svaki obrok", it: "stimate per ogni pasto", ro: "estimate la fiecare masă", "pt-BR": "estimados em cada refeição", tr: "her öğün için tahmini" },
  k3t: { en: "PROTEIN", hu: "FEHÉRJE", sr: "PROTEINI", it: "PROTEINE", ro: "PROTEINE", "pt-BR": "PROTEÍNA", tr: "PROTEİN" },
  k3s: { en: "so I know if I ate enough", hu: "hogy tudjam, eleget ettem-e", sr: "da znam da li sam unela dovoljno", it: "per sapere se ne mangio abbastanza", ro: "ca să știu dacă am mâncat destul", "pt-BR": "pra saber se comi o suficiente", tr: "yeterince yedim mi, bileyim diye" },
  k4t: { en: "HISTORY", hu: "ELŐZMÉNYEK", sr: "ISTORIJA", it: "CRONOLOGIA", ro: "ISTORIC", "pt-BR": "HISTÓRICO", tr: "GEÇMİŞ" },
  k4s: { en: "what I ate, day by day", hu: "mit ettem, napról napra", sr: "šta sam jela, dan po dan", it: "cosa ho mangiato, giorno per giorno", ro: "ce am mâncat, zi de zi", "pt-BR": "o que comi, dia a dia", tr: "gün gün ne yediğim" },
  bas: { en: "FOOD IS PART OF THE PLAN.", hu: "AZ ÉTEL A TERV RÉSZE.", sr: "HRANA JE DEO PLANA.", it: "IL CIBO FA PARTE DEL PIANO.", ro: "MÂNCAREA FACE PARTE DIN PLAN.", "pt-BR": "A COMIDA FAZ PARTE DO PLANO.", tr: "YEMEK PLANIN BİR PARÇASI." },
} };
const ordre = [1, 2, 3, 5, 4];
const slides = ordre.map((n) => {
  const s = S[n];
  const o = { image: img(n), zones: s.zones };
  for (const l of LG) {
    o[l] = {};
    for (const [k, v] of Object.entries(s.t)) {
      if (k === "items") { v[l].forEach((t, i) => (o[l][i < 4 ? `g${i + 1}` : `d${i - 3}`] = t)); continue; }
      if (!v[l]) throw new Error(`slide ${n} ${k} : pas de ${l}`);
      o[l][k] = v[l];
    }
    if (n === 5) o[l].carte = CARTE[l];
  }
  return o;
});
const m = JSON.parse(readFileSync(R + "sources/manifeste.json", "utf8")).posts.find((p) => p.url.includes(POST)) ?? { vues: 303000, publie_le: "2026-10-14", musique: { titre: "", id: "" } };
const post = {
  id: "fg-007", format: "remake",
  source: { url: URL, vues: m.vues, publie_le: m.publie_le, accroche: "PRE-WORKOUT · BREAKFAST · LUNCH · DINNER by your goal" },
  titre: { en: "what to eat by your goal: build muscle or lose fat", hu: "mit egyél a célod szerint: izomépítés vagy zsírégetés", sr: "šta da jedeš prema cilju: više mišića ili manje masti", it: "cosa mangiare in base al tuo obiettivo: massa o perdere grasso", ro: "ce să mănânci după obiectiv: masă musculară sau slăbit", "pt-BR": "o que comer de acordo com seu objetivo: ganhar músculo ou perder gordura", tr: "hedefine göre ne yemeli: kas yapmak ya da yağ yakmak" },
  legendes: {
    en: "save it for your next grocery run 🥗\n\n#mealideas #fitgirl #healthyeating #gymtok #womenwholift",
    hu: "mentsd el a következő bevásárláshoz 🥗\n\n#egészségesétkezés #fitness #edzés #receptek #fitlány",
    sr: "sačuvaj za sledeću kupovinu 🥗\n\n#zdravaishrana #fitness #trening #obroci #fitgirl",
    it: "salvalo per la prossima spesa 🥗\n\n#mangiaresano #fitness #allenamento #ricettesane #gymgirl",
    ro: "salvează pentru următoarele cumpărături 🥗\n\n#mancaresanatoasa #fitness #antrenament #retete #gymgirl",
    "pt-BR": "salva pra próxima ida ao mercado 🥗\n\n#alimentacaosaudavel #fitness #treino #receitasfit #academia",
    tr: "bir sonraki market alışverişin için kaydet 🥗\n\n#sağlıklıbeslenme #fitness #antrenman #tarifler #gymgirl",
  },
  musique: { titre: m.musique?.titre ?? "", url: m.musique?.id ? `https://www.tiktok.com/music/${(m.musique.titre || "son").toLowerCase().replace(/[^\w]+/g, "-").replace(/^-|-$/g, "")}-${m.musique.id}` : "" },
  notes: "Son post le plus vu après fg-001 (303 k vues, 14/10) : ses repas « by your goal » (avant l'entraînement, petit-déjeuner, déjeuner, dîner ; prendre du muscle ou perdre du gras). Ses slides en 4:5 sont mises en 9:16 sans IA (`npm run reprendre -- 7696354087448612127 --etendre` : son fond uni prolongé en haut et en bas). Ses photos de plats au pixel près, ses textes effacés et réécrits dans les 7 langues (Archivo étroit, Nunito 900, Roboto Condensed). Sa slide Gymeo (une appli de calories et d'entraînement) devient la slide Calyra et passe en 4, avant le dîner : la vraie capture de l'appli à la place de son téléphone, ses quatre cases réécrites (photo, calories et macros, protéines, historique), son logo et « Free to download » effacés, le témoignage « tracking my plates with the Calyra app ».",
  images: Object.fromEntries(ordre.map((n) => [img(n), { source: "@fitgirlglowup", url: URL, slide: n }])),
  slides,
};
writeFileSync(R + "posts/fg-007.json", JSON.stringify(post, null, 1) + "\n");
console.log("fg-007 écrit :", slides.length, "slides ·", post.musique.titre || "(sans musique)");
