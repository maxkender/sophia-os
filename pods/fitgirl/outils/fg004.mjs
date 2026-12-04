// Générateur du post (zones et textes des 7 langues) : depuis pods/fitgirl/outils/, `node fg004.mjs`, puis `npm run rendu`.
import { createCanvas, GlobalFonts } from "../node_modules/@napi-rs/canvas/index.js";
import { readFileSync, writeFileSync } from "node:fs";
const R = "../";
const FONTS = { notes: "DMSans-400.ttf", notesGras: "DMSans-700.ttf", tiktok: "TikTokSans-600.ttf" };
for (const [k, f] of Object.entries(FONTS)) GlobalFonts.registerFromPath(R + "polices/" + f, "g" + k);
const g = createCanvas(10, 10).getContext("2d");
const T = (pol, texte, largeur) => { g.font = `100px "g${pol}"`; return Math.round((100 * largeur) / g.measureText(texte).width * 10) / 10; };
const LG = ["en", "hu", "sr", "it", "ro", "pt-BR", "tr"];
const POST = "7704863006647176479";
const URL = `https://www.tiktok.com/@fitgirlglowup/photo/${POST}`;
const img = (n) => `images/siennes/${POST}/${n}.jpg`;
const fg1 = JSON.parse(readFileSync(R + "posts/fg-001.json", "utf8"));
const CARTE = Object.fromEntries(LG.map((l) => [l, fg1.slides[5][l].carte]));
const NOIR = "#0E0E0E";
const CORPS = T("notes", "1- Choose one exercise per movement.", 749);
const TITRE = T("notesGras", "Also, nobody tells you these 3 things that", 844);
const S = [];
// 1. sa couverture photo
S.push({ image: img(1), zones: [
  { id: "titre_l2", type: "efface", box: [30, 736, 1040, 120], masque: "#FFFFFF", recopie: [0, 110] },
  { id: "titre", type: "texte", police: "tiktok", couleur: "#FFFFFF", ombre: true, box: [40, 640, 1000, 190], lignes: 2, pas: 1.72, taille: T("tiktok", "You will NOT get abs until", 947), masque: "#FFFFFF", recopie: [0, 202], efface: [30, 610, 1040, 145] },
], t: { titre: { en: "You will NOT get abs until\nyou understand this", hu: "NEM lesz kockás hasad,\namíg ezt meg nem érted", sr: "NEĆEŠ imati trbušnjake\ndok ne shvatiš ovo", it: "NON avrai gli addominali\nfinché non capisci questo", ro: "NU vei avea abdomen definit\npână nu înțelegi asta", "pt-BR": "Você NÃO vai ter abdômen\naté entender isso", tr: "Bunu anlayana kadar\nkarın kasların ÇIKMAYACAK" } } });
// 2. ses planches d'anatomie
const titreA = (id, y, en) => ({ id, type: "texte", police: "notesGras", couleur: NOIR, box: [20, y - 4, 644, 60], lignes: 1, taille: T("notesGras", en, { "SPINE FLEXION": 478, ROTATION: 343, "ANTI-EXTENSION": 552 }[en]), masque: NOIR, efface: [50, y - 6, 600, 60] });
const label = (id, y, en, w) => ({ id, type: "texte", police: "notesGras", couleur: NOIR, box: [620, y - 6, 440, 52], lignes: 1, align: "gauche", taille: T("notesGras", en, w), masque: NOIR, efface: [615, y - 6, 440, 54] });
S.push({ image: img(2), zones: [titreA("t1", 88, "SPINE FLEXION"), titreA("t2", 696, "ROTATION"), titreA("t3", 1290, "ANTI-EXTENSION"), label("l1", 336, "Abs", 87), label("l2", 929, "Obliques", 197), label("l3", 1545, "Lower abs", 226)],
  t: {
    t1: { en: "SPINE FLEXION", hu: "GERINCHAJLÍTÁS", sr: "FLEKSIJA KIČME", it: "FLESSIONE DEL BUSTO", ro: "FLEXIA COLOANEI", "pt-BR": "FLEXÃO DA COLUNA", tr: "OMURGA FLEKSİYONU" },
    t2: { en: "ROTATION", hu: "ROTÁCIÓ", sr: "ROTACIJA", it: "ROTAZIONE", ro: "ROTAȚIE", "pt-BR": "ROTAÇÃO", tr: "ROTASYON" },
    t3: { en: "ANTI-EXTENSION", hu: "ANTI-EXTENZIÓ", sr: "ANTI-EKSTENZIJA", it: "ANTI-ESTENSIONE", ro: "ANTI-EXTENSIE", "pt-BR": "ANTIEXTENSÃO", tr: "ANTİ-EKSTANSİYON" },
    l1: { en: "Abs", hu: "Hasizom", sr: "Trbušnjaci", it: "Addominali", ro: "Abdomen", "pt-BR": "Abdômen", tr: "Karın" },
    l2: { en: "Obliques", hu: "Ferde hasizmok", sr: "Kosi mišići", it: "Obliqui", ro: "Oblici", "pt-BR": "Oblíquos", tr: "Yan karın" },
    l3: { en: "Lower abs", hu: "Alsó has", sr: "Donji trbuh", it: "Basso addome", ro: "Abdomen inferior", "pt-BR": "Abdômen inferior", tr: "Alt karın" },
  } });
// 3. sa note « One exercise per movement »
const LIGNE = T("notes", "Russian twists → rotation", 477);
const item = (id, y) => ({ id, type: "texte", police: "notes", couleur: NOIR, box: [143, y - 10, 900, 50], lignes: 1, align: "gauche", taille: LIGNE });
S.push({ image: img(3), zones: [
  { id: "corps", type: "efface", box: [136, 300, 904, 520], fond: "#FEFEFE" },
  { id: "corps2", type: "efface", box: [60, 300, 80, 225], fond: "#FEFEFE" },
  { id: "corps3", type: "efface", box: [60, 700, 80, 120], fond: "#FEFEFE" },
  { id: "titre", type: "texte", police: "notesGras", couleur: NOIR, box: [86, 318, 950, 160], lignes: 2, align: "gauche", vertical: "haut", pas: 1.16, taille: T("notesGras", "One exercise per", 574) },
  item("i1", 540), item("i2", 594), item("i3", 647),
  { id: "series", type: "texte", police: "notes", couleur: NOIR, box: [86, 746, 950, 50], lignes: 1, align: "gauche", taille: LIGNE },
], t: {
  titre: { en: "One exercise per\nmovement", hu: "Mozgásonként\negy gyakorlat", sr: "Jedna vežba\npo pokretu", it: "Un esercizio\nper movimento", ro: "Un exercițiu\npe mișcare", "pt-BR": "Um exercício\npor movimento", tr: "Her hareket için\ntek egzersiz" },
  i1: { en: "Cable crunch → flexion", hu: "Kábeles hasprés → hajlítás", sr: "Krančevi na sajli → fleksija", it: "Crunch al cavo → flessione", ro: "Abdomene la cablu → flexie", "pt-BR": "Abdominal na polia → flexão", tr: "Kablo crunch → fleksiyon" },
  i2: { en: "Russian twists → rotation", hu: "Orosz csavarás → rotáció", sr: "Ruski uvrtaji → rotacija", it: "Russian twist → rotazione", ro: "Russian twists → rotație", "pt-BR": "Russian twist → rotação", tr: "Russian twist → rotasyon" },
  i3: { en: "Plank → anti-extension", hu: "Plank → anti-extenzió", sr: "Plank → anti-ekstenzija", it: "Plank → anti-estensione", ro: "Plank → anti-extensie", "pt-BR": "Prancha → antiextensão", tr: "Plank → anti-ekstansiyon" },
  series: { en: "3 x 10–12 reps each", hu: "3 x 10–12 ismétlés mindegyikből", sr: "3 x 10–12 ponavljanja svaka", it: "3 x 10–12 ripetizioni ciascuno", ro: "3 x 10–12 repetări fiecare", "pt-BR": "3 x 10–12 repetições cada", tr: "her biri 3 x 10–12 tekrar" },
} });
// 4. la slide Calyra : sa note (sa slide 4), le corps effacé, la vraie capture de l'appli à la place de ses photos
const corps = { id: "corps", type: "efface", box: [40, 290, 1000, 1370], fond: "#FEFEFE" };
S.push({ image: img(4), zones: [corps,
  { id: "titre", type: "texte", police: "notesGras", couleur: NOIR, box: [86, 322, 930, 116], lignes: 2, align: "gauche", vertical: "haut", pas: 1.2, taille: TITRE },
  { id: "app", type: "calyra", box: [392, 462, 296, 580] },
  { id: "p", type: "texte", police: "notes", policeAccent: "notesGras", couleur: NOIR, accent: NOIR, box: [86, 1090, 930, 470], lignes: 8, align: "gauche", vertical: "haut", pas: 1.38, taille: CORPS },
], t: {
  titre: { en: "The part nobody tells you about abs:", hu: "Amit senki nem mond el a kockás hasról:", sr: "Ono što ti niko ne kaže o trbušnjacima:", it: "Quello che nessuno ti dice sugli addominali:", ro: "Ce nu-ți spune nimeni despre abdomen:", "pt-BR": "O que ninguém te conta sobre abdômen:", tr: "Karın kasları hakkında kimsenin söylemediği:" },
  p: {
    en: "Abs show when there's less fat over them, and that part happens in the kitchen. What actually changed things for me: tracking my plates with the *Calyra app.* One photo, and I see my calories and protein for the day.",
    hu: "A hasizom akkor látszik, ha kevesebb zsír van rajta, és ez a konyhában dől el. Ami nálam tényleg mindent megváltoztatott: a *Calyra alkalmazással* követem a tányéromat. Egy fotó, és látom a napi kalóriát és fehérjét.",
    sr: "Trbušnjaci se vide kad je preko njih manje masti, a to se rešava u kuhinji. Ono što je meni zaista sve promenilo: pratim svoje obroke u *aplikaciji Calyra.* Jedna fotografija i vidim kalorije i proteine za taj dan.",
    it: "Gli addominali si vedono quando sopra c'è meno grasso, e questo si decide in cucina. Quello che ha davvero cambiato tutto per me: tracciare i miei piatti con *l’app Calyra.* Una foto, e vedo calorie e proteine della giornata.",
    ro: "Abdomenul se vede când e mai puțină grăsime peste el, iar asta se decide în bucătărie. Ce a schimbat cu adevărat totul pentru mine: îmi urmăresc farfuriile în *aplicația Calyra.* O poză și văd caloriile și proteinele din ziua aceea.",
    "pt-BR": "O abdômen aparece quando tem menos gordura por cima, e isso se resolve na cozinha. O que realmente mudou tudo pra mim: registrar meus pratos no *app Calyra.* Uma foto e eu vejo as calorias e a proteína do dia.",
    tr: "Karın kasları üzerlerinde daha az yağ olduğunda görünür ve bu mutfakta belirlenir. Benim için her şeyi gerçekten değiştiren şey: tabaklarımı *Calyra uygulamasıyla* takip etmek. Bir fotoğraf ve günün kalorisini ve proteinini görüyorum.",
  },
} });
// 5. ses 3 conseils (sa slide 4, sans ses photos ni sa phrase d'appli)
S.push({ image: img(4), zones: [corps,
  { id: "titre", type: "texte", police: "notesGras", couleur: NOIR, box: [86, 322, 930, 116], lignes: 2, align: "gauche", vertical: "haut", pas: 1.2, taille: TITRE },
  { id: "p", type: "texte", police: "notes", policeAccent: "notesGras", couleur: NOIR, accent: NOIR, box: [86, 500, 930, 1100], lignes: 18, align: "gauche", vertical: "haut", pas: 1.42, taille: CORPS },
], t: {
  titre: { en: "Nobody tells you these 3 things that got me a core I'm proud of", hu: "Ezt a 3 dolgot senki nem mondja el, pedig ezektől lett büszke a hasamra", sr: "Niko ti ne kaže ove 3 stvari zbog kojih sam ponosna na svoj stomak", it: "Nessuno ti dice queste 3 cose che mi hanno dato un core di cui vado fiera", ro: "Nimeni nu-ți spune aceste 3 lucruri datorită cărora sunt mândră de abdomenul meu", "pt-BR": "Ninguém te conta essas 3 coisas que me deram um abdômen do qual me orgulho", tr: "Kimsenin söylemediği, gurur duyduğum karnımı bana kazandıran 3 şey" },
  p: {
    en: "*1-* Choose one exercise per movement.\n\n*2-* Progress slowly: more reps first, then more weight.\n\n*3-* Be consistent. A good plan done every week works better than a perfect one done once.\n\nSave this for your next core day.",
    hu: "*1-* Mozgásonként egy gyakorlatot válassz.\n\n*2-* Lassan haladj: előbb több ismétlés, aztán több súly.\n\n*3-* Légy kitartó. Egy jó terv minden héten többet ér, mint egy tökéletes egyszer.\n\nMentsd el a következő hasizomnapra.",
    sr: "*1-* Izaberi jednu vežbu po pokretu.\n\n*2-* Napreduj polako: prvo više ponavljanja, pa onda veći teg.\n\n*3-* Budi dosledna. Dobar plan svake nedelje vredi više od savršenog plana jednom.\n\nSačuvaj za sledeći trening stomaka.",
    it: "*1-* Scegli un esercizio per movimento.\n\n*2-* Progredisci piano: prima più ripetizioni, poi più peso.\n\n*3-* Sii costante. Un buon piano fatto ogni settimana funziona meglio di uno perfetto fatto una volta.\n\nSalvalo per il prossimo allenamento addominali.",
    ro: "*1-* Alege un exercițiu pe mișcare.\n\n*2-* Progresează încet: întâi mai multe repetări, apoi mai multă greutate.\n\n*3-* Fii constantă. Un plan bun făcut în fiecare săptămână merge mai bine decât unul perfect făcut o dată.\n\nSalvează pentru următorul antrenament de abdomen.",
    "pt-BR": "*1-* Escolha um exercício por movimento.\n\n*2-* Evolua devagar: primeiro mais repetições, depois mais carga.\n\n*3-* Seja constante. Um bom plano feito toda semana funciona melhor que um perfeito feito uma vez.\n\nSalva pro próximo treino de abdômen.",
    tr: "*1-* Her hareket için tek egzersiz seç.\n\n*2-* Yavaş ilerle: önce daha fazla tekrar, sonra daha fazla ağırlık.\n\n*3-* İstikrarlı ol. Her hafta yapılan iyi bir plan, bir kez yapılan mükemmel plandan daha iyi işler.\n\nBir sonraki karın antrenmanın için kaydet.",
  },
} });
const slides = S.map((s, i) => {
  const o = { image: s.image, zones: s.zones };
  for (const l of LG) {
    o[l] = Object.fromEntries(Object.entries(s.t).map(([k, v]) => { if (!v[l]) throw new Error(`slide ${i + 1} ${k} : pas de ${l}`); return [k, v[l]]; }));
    if (s.zones.some((z) => z.type === "calyra")) o[l].carte = CARTE[l];
  }
  return o;
});
const m = JSON.parse(readFileSync(R + "sources/manifeste.json", "utf8")).posts.find((p) => p.url.includes(POST));
const post = {
  id: "fg-004", format: "remake",
  source: { url: URL, vues: m.vues, publie_le: m.publie_le, accroche: "You will NOT get abs until you understand this" },
  titre: { en: "you will NOT get abs until you understand this", hu: "nem lesz kockás hasad, amíg ezt meg nem érted", sr: "nećeš imati trbušnjake dok ne shvatiš ovo", it: "non avrai gli addominali finché non capisci questo", ro: "nu vei avea abdomen definit până nu înțelegi asta", "pt-BR": "você não vai ter abdômen até entender isso", tr: "bunu anlayana kadar karın kasların çıkmayacak" },
  legendes: {
    en: "one exercise per movement and you're set 🤍 save it for core day\n\n#abs #coreworkout #fitgirl #gymtok #womenwholift",
    hu: "mozgásonként egy gyakorlat, és kész 🤍 mentsd el a hasizomnapra\n\n#hasizom #edzés #fitness #edzőterem #fitlány",
    sr: "jedna vežba po pokretu i spremna si 🤍 sačuvaj za trening stomaka\n\n#trbušnjaci #trening #teretana #fitness #fitgirl",
    it: "un esercizio per movimento e sei a posto 🤍 salvalo per il giorno addominali\n\n#addominali #allenamento #palestra #fitness #gymgirl",
    ro: "un exercițiu pe mișcare și gata 🤍 salvează pentru ziua de abdomen\n\n#abdomen #antrenament #sala #fitness #gymgirl",
    "pt-BR": "um exercício por movimento e pronto 🤍 salva pro treino de abdômen\n\n#abdomen #treinofeminino #academia #fitness #treino",
    tr: "her hareket için tek egzersiz, o kadar 🤍 karın günü için kaydet\n\n#karınkası #antrenman #spor #fitness #gymgirl",
  },
  musique: { titre: m.musique.titre, url: `https://www.tiktok.com/music/${m.musique.titre.toLowerCase().replace(/[^\w]+/g, "-").replace(/^-|-$/g, "")}-${m.musique.id}` },
  notes: `Son post « You will NOT get abs until you understand this » (${m.vues} vues, ${m.publie_le}), 4 slides : sa couverture photo (en 2:3, recadrée en 9:16 par \`npm run reprendre -- ${POST} --remplir 1\`, son texte blanc effacé en recopiant le sol de sa photo et réécrit en TikTok Sans), ses planches d'anatomie et ses notes iPhone (DM Sans), au pixel près, ses textes réécrits dans les 7 langues. Ses photos avant/après d'une personne réelle et sa phrase d'appli (Gymeo) sont retirées : sa slide 4 sert deux fois, une fois pour la slide Calyra (en 4 : la vraie capture de l'appli à la place de ses photos et le témoignage « tracking my plates with the Calyra app »), une fois pour ses 3 conseils (en 5, la dernière).`,
  images: { [img(1)]: { source: "@fitgirlglowup", url: URL, slide: 1 }, [img(2)]: { source: "@fitgirlglowup", url: URL, slide: 2 }, [img(3)]: { source: "@fitgirlglowup", url: URL, slide: 3 }, [img(4)]: { source: "@fitgirlglowup", url: URL, slide: 4 } },
  slides,
};
writeFileSync(R + "posts/fg-004.json", JSON.stringify(post, null, 1) + "\n");
console.log("fg-004 écrit :", slides.length, "slides ·", post.musique.titre);
