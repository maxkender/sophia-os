// Générateur du post (zones et textes des 7 langues) : depuis pods/fitgirl/outils/, `node fg005.mjs`, puis `npm run rendu`.
import { createCanvas, GlobalFonts } from "../node_modules/@napi-rs/canvas/index.js";
import { readFileSync, writeFileSync } from "node:fs";
const R = "../";
const FONTS = { sans: "Inter-500.ttf", sansDemi: "Inter-600.ttf", sansGras: "Inter-700.ttf", tiktok: "TikTokSans-600.ttf" };
for (const [k, f] of Object.entries(FONTS)) GlobalFonts.registerFromPath(R + "polices/" + f, "g" + k);
const g = createCanvas(10, 10).getContext("2d");
const T = (pol, texte, largeur) => { g.font = `100px "g${pol}"`; return Math.round((100 * largeur) / g.measureText(texte).width * 10) / 10; };
const LG = ["en", "hu", "sr", "it", "ro", "pt-BR", "tr"];
const POST = "7704147321847647519";
const URL = `https://www.tiktok.com/@fitgirlglowup/photo/${POST}`;
const img = (n) => `images/siennes/${POST}/${n}.jpg`;
const fg1 = JSON.parse(readFileSync(R + "posts/fg-001.json", "utf8"));
const CARTE = Object.fromEntries(LG.map((l) => [l, fg1.slides[5][l].carte]));
const NOIR = "#0E0E0E";
const S = [];
// 1. sa couverture photo (2:3 recadrée), son texte blanc sur le sol, la virgule de sa basket floutée
S.push({ image: img(1), zones: [
  { id: "titre_l2", type: "efface", box: [150, 672, 800, 70], masque: "#FFFFFF", recopie: [0, -150] },
  { id: "titre", type: "texte", police: "tiktok", couleur: "#FFFFFF", ombre: true, box: [60, 598, 960, 140], lignes: 2, pas: 1.24, taille: T("tiktok", "your back will NOT get defined", 720), masque: "#FFFFFF", recopie: [0, -170], efface: [80, 590, 920, 82] },
  { id: "marque", type: "flou", doux: 9, box: [806, 1030, 106, 184] },
], t: { titre: { en: "your back will NOT get defined\nuntil you understand this", hu: "NEM lesz formás a hátad,\namíg ezt meg nem érted", sr: "leđa ti NEĆE biti definisana\ndok ne shvatiš ovo", it: "la schiena NON si definirà\nfinché non capisci questo", ro: "spatele NU se va defini\npână nu înțelegi asta", "pt-BR": "suas costas NÃO vão definir\naté você entender isso", tr: "bunu anlayana kadar sırtın\nASLA belirginleşmeyecek" } } });
// 2. ses planches d'anatomie
const titreA = (id, box, en, w) => ({ id, type: "texte", police: "sansGras", couleur: NOIR, box, lignes: 1, align: "gauche", taille: T("sansGras", en, w), masque: NOIR, efface: [box[0] - 6, box[1] - 4, 560, box[3] + 8] });
const label = (id, box, en, w) => ({ id, type: "texte", police: "sansGras", couleur: NOIR, box, lignes: 1, align: "gauche", taille: T("sansGras", en, w), masque: NOIR, efface: [box[0] - 6, box[1] - 4, 1074 - box[0], box[3] + 8] });
S.push({ image: img(2), zones: [titreA("t1", [128, 112, 900, 66], "UPPER BACK", 459), titreA("t2", [128, 1026, 900, 66], "LOWER BACK", 474), label("l1", [582, 486, 494, 52], "Rhomboids + Mid-Traps", 445), label("l2", [619, 1500, 457, 54], "Spinal erectors", 304)],
  t: {
    t1: { en: "UPPER BACK", hu: "FELSŐ HÁT", sr: "GORNJI DEO LEĐA", it: "PARTE ALTA", ro: "SPATELE SUPERIOR", "pt-BR": "COSTAS ALTAS", tr: "ÜST SIRT" },
    t2: { en: "LOWER BACK", hu: "ALSÓ HÁT", sr: "DONJI DEO LEĐA", it: "PARTE BASSA", ro: "SPATELE INFERIOR", "pt-BR": "LOMBAR", tr: "BEL BÖLGESİ" },
    l1: { en: "Rhomboids + Mid-Traps", hu: "Rombusz + középső csuklyás", sr: "Romboidni + srednji trapez", it: "Romboidi + trapezio medio", ro: "Romboizi + trapez mijlociu", "pt-BR": "Romboides + trapézio médio", tr: "Romboidler + orta trapez" },
    l2: { en: "Spinal erectors", hu: "Gerincfeszítők", sr: "Ispravljači kičme", it: "Erettori spinali", ro: "Erectori spinali", "pt-BR": "Eretores da espinha", tr: "Omurga dikleştiricileri" },
  } });
// 3. sa note (ses deux listes), puis la slide Calyra dans sa page blanche
const H = T("sansDemi", "UPPER BACK", 270);
const LI = T("sans", "- Chest-supported T-bar row", 522);
const ligne = (id, x, y, gras) => ({ id, type: "texte", police: gras ? "sansDemi" : "sans", couleur: NOIR, box: [x, y - 8, 1000 - x, 50], lignes: 1, align: "gauche", taille: gras ? H : LI });
S.push({ image: img(3), zones: [
  { id: "corps", type: "efface", box: [40, 320, 1000, 1380], fond: "#FEFEFE" },
  ligne("h1", 82, 333, true), ligne("a1", 112, 393), ligne("a2", 112, 449), ligne("a3", 112, 505),
  ligne("h2", 82, 700, true), ligne("b1", 112, 756), ligne("b2", 112, 812), ligne("b3", 112, 868),
  { id: "titre2", type: "texte", police: "sansGras", couleur: NOIR, box: [82, 966, 940, 110], lignes: 2, align: "gauche", vertical: "haut", pas: 1.2, taille: H },
  { id: "app", type: "calyra", box: [82, 1090, 290, 600] },
  { id: "p", type: "texte", police: "sans", policeAccent: "sansGras", couleur: NOIR, accent: NOIR, box: [404, 1100, 620, 590], lignes: 12, align: "gauche", vertical: "haut", pas: 1.36, taille: LI },
], t: {
  h1: { en: "UPPER BACK", hu: "FELSŐ HÁT", sr: "GORNJI DEO LEĐA", it: "PARTE ALTA", ro: "SPATELE SUPERIOR", "pt-BR": "COSTAS ALTAS", tr: "ÜST SIRT" },
  a1: { en: "- Seated cable row", hu: "- Ülő kábeles evezés", sr: "- Veslanje na sajli u sedu", it: "- Pulley basso", ro: "- Ramat la cablu din șezut", "pt-BR": "- Remada sentada na polia", tr: "- Oturarak kablo row" },
  a2: { en: "- Face pulls", hu: "- Face pull", sr: "- Face pull", it: "- Face pull", ro: "- Face pull", "pt-BR": "- Face pull", tr: "- Face pull" },
  a3: { en: "- Chest-supported T-bar row", hu: "- Mellkastámaszos T-rúd evezés", sr: "- T-šipka s osloncem za grudi", it: "- T-bar row con appoggio", ro: "- Ramat T-bar cu sprijin", "pt-BR": "- Remada cavalinho apoiada", tr: "- Göğüs destekli T-bar row" },
  h2: { en: "LOWER BACK", hu: "ALSÓ HÁT", sr: "DONJI DEO LEĐA", it: "PARTE BASSA", ro: "SPATELE INFERIOR", "pt-BR": "LOMBAR", tr: "BEL BÖLGESİ" },
  b1: { en: "- Romanian deadlift", hu: "- Román felhúzás", sr: "- Rumunsko mrtvo dizanje", it: "- Stacco rumeno", ro: "- Îndreptări românești", "pt-BR": "- Stiff", tr: "- Romanian deadlift" },
  b2: { en: "- Back extensions", hu: "- Hátfeszítés", sr: "- Hiperekstenzije", it: "- Iperestensioni", ro: "- Hiperextensii", "pt-BR": "- Extensão lombar", tr: "- Sırt ekstansiyonu" },
  b3: { en: "- Superman hold", hu: "- Szupermen tartás", sr: "- Supermen izdržaj", it: "- Superman", ro: "- Superman static", "pt-BR": "- Super-homem isométrico", tr: "- Superman tutuşu" },
  titre2: { en: "THE PART NOBODY TELLS YOU", hu: "AMIT SENKI NEM MOND EL", sr: "ONO ŠTO TI NIKO NE KAŽE", it: "QUELLO CHE NESSUNO TI DICE", ro: "CE NU-ȚI SPUNE NIMENI", "pt-BR": "O QUE NINGUÉM TE CONTA", tr: "KİMSENİN SÖYLEMEDİĞİ" },
  p: {
    en: "Muscle is built from what you eat: without enough protein, your back won't firm up. What actually changed things for me: tracking my plates with the *Calyra app.* One photo, and I know if I ate enough protein.",
    hu: "Az izom abból épül, amit megeszel: elég fehérje nélkül a hátad nem lesz feszes. Ami nálam tényleg mindent megváltoztatott: a *Calyra alkalmazással* követem a tányéromat. Egy fotó, és tudom, ettem-e elég fehérjét.",
    sr: "Mišić se gradi od onoga što jedeš: bez dovoljno proteina leđa se neće učvrstiti. Ono što je meni zaista sve promenilo: pratim svoje obroke u *aplikaciji Calyra.* Jedna fotografija i znam da li sam unela dovoljno proteina.",
    it: "Il muscolo si costruisce con quello che mangi: senza abbastanza proteine la schiena non si tonifica. Quello che ha davvero cambiato tutto per me: tracciare i miei piatti con *l’app Calyra.* Una foto, e so se ho mangiato abbastanza proteine.",
    ro: "Mușchiul se construiește din ce mănânci: fără destule proteine, spatele nu se tonifică. Ce a schimbat cu adevărat totul pentru mine: îmi urmăresc farfuriile în *aplicația Calyra.* O poză și știu dacă am mâncat destule proteine.",
    "pt-BR": "O músculo é feito do que você come: sem proteína suficiente, as costas não firmam. O que realmente mudou tudo pra mim: registrar meus pratos no *app Calyra.* Uma foto e eu sei se comi proteína suficiente.",
    tr: "Kas, yediklerinden yapılır: yeterli protein olmadan sırtın sıkılaşmaz. Benim için her şeyi gerçekten değiştiren şey: tabaklarımı *Calyra uygulamasıyla* takip etmek. Bir fotoğraf ve yeterince protein yiyip yemediğimi biliyorum.",
  },
} });
// 4. ses 3 conseils (sa slide 4, sans ses photos ni sa phrase d'appli)
S.push({ image: img(4), zones: [
  { id: "corps", type: "efface", box: [40, 190, 1000, 1540], fond: "#FEFEFE" },
  { id: "titre", type: "texte", police: "sansGras", couleur: NOIR, box: [79, 200, 940, 190], lignes: 3, align: "gauche", vertical: "haut", pas: 1.2, taille: T("sansGras", "Also, if you want your whole back", 844) },
  { id: "p", type: "texte", police: "sans", policeAccent: "sansGras", couleur: NOIR, accent: NOIR, box: [80, 450, 940, 1260], lignes: 22, align: "gauche", vertical: "haut", pas: 1.3, taille: T("sans", "back needs direct work too if you want it to", 768) },
], t: {
  titre: { en: "If you want your whole back to look firm, not just one part, take note of these 3 things:", hu: "Ha azt akarod, hogy az egész hátad feszes legyen, ne csak egy része, jegyezd meg ezt a 3 dolgot:", sr: "Ako želiš da ti cela leđa budu čvrsta, a ne samo jedan deo, zapamti ove 3 stvari:", it: "Se vuoi tutta la schiena tonica, non solo una parte, segnati queste 3 cose:", ro: "Dacă vrei tot spatele ferm, nu doar o parte, notează aceste 3 lucruri:", "pt-BR": "Se você quer as costas inteiras firmes, não só uma parte, anota essas 3 coisas:", tr: "Sırtının sadece bir kısmı değil tamamı sıkı görünsün istiyorsan, şu 3 şeyi not al:" },
  p: {
    en: "*1- Don't only train the upper back.* Your lower back needs direct work too if you want it to tone up.\n\n*2- Keep good form* on lower back exercises. A controlled movement protects your lower spine while strengthening it.\n\n*3- Split the work between both areas* every week. You already know which exercises hit each one.\n\nSave this for your next back day.",
    hu: "*1- Ne csak a felső hátat edzd.* Az alsó hátnak is kell célzott munka, ha feszesebbé akarod tenni.\n\n*2- Figyelj a technikára* az alsó hátas gyakorlatoknál. A kontrollált mozgás erősíti és védi is a gerinced alsó részét.\n\n*3- Oszd el a munkát a két terület között* minden héten. Már tudod, melyik gyakorlat melyiket dolgoztatja.\n\nMentsd el a következő hátnapra.",
    sr: "*1- Ne treniraj samo gornji deo leđa.* I donjem delu treba direktan rad ako želiš da ga zategneš.\n\n*2- Pazi na tehniku* kod vežbi za donji deo leđa. Kontrolisan pokret štiti donji deo kičme dok ga jačaš.\n\n*3- Podeli rad između oba dela* svake nedelje. Već znaš koje vežbe gađaju koji deo.\n\nSačuvaj za sledeći trening leđa.",
    it: "*1- Non allenare solo la parte alta.* Anche la parte bassa ha bisogno di lavoro diretto se vuoi tonificarla.\n\n*2- Cura la tecnica* negli esercizi per la parte bassa. Un movimento controllato protegge la zona lombare mentre la rinforzi.\n\n*3- Dividi il lavoro tra le due zone* ogni settimana. Sai già quali esercizi colpiscono ciascuna.\n\nSalvalo per il prossimo allenamento schiena.",
    ro: "*1- Nu antrena doar spatele superior.* Și partea de jos are nevoie de lucru direct dacă vrei s-o tonifici.\n\n*2- Păstrează tehnica bună* la exercițiile pentru spatele inferior. O mișcare controlată îți protejează zona lombară în timp ce o întărești.\n\n*3- Împarte lucrul între cele două zone* în fiecare săptămână. Știi deja ce exerciții lucrează fiecare zonă.\n\nSalvează pentru următoarea zi de spate.",
    "pt-BR": "*1- Não treine só a parte alta.* A lombar também precisa de trabalho direto se você quer firmar.\n\n*2- Mantenha a boa técnica* nos exercícios de lombar. Um movimento controlado protege a coluna enquanto fortalece.\n\n*3- Divida o trabalho entre as duas áreas* toda semana. Você já sabe quais exercícios trabalham cada uma.\n\nSalva pro próximo treino de costas.",
    tr: "*1- Sadece üst sırtı çalıştırma.* Sıkılaşmasını istiyorsan bel bölgen de doğrudan çalışmaya ihtiyaç duyar.\n\n*2- Formunu koru:* bel egzersizlerinde kontrollü bir hareket, omurganın alt kısmını güçlendirirken korur.\n\n*3- İşi iki bölge arasında böl,* her hafta. Hangi egzersizin hangi bölgeyi çalıştırdığını zaten biliyorsun.\n\nBir sonraki sırt günün için kaydet.",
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
  id: "fg-005", format: "remake",
  source: { url: URL, vues: m.vues, publie_le: m.publie_le, accroche: "your back will NOT get defined until you understand this" },
  titre: { en: "your back will NOT get defined until you understand this", hu: "nem lesz formás a hátad, amíg ezt meg nem érted", sr: "leđa ti neće biti definisana dok ne shvatiš ovo", it: "la schiena non si definirà finché non capisci questo", ro: "spatele nu se va defini până nu înțelegi asta", "pt-BR": "suas costas não vão definir até você entender isso", tr: "bunu anlayana kadar sırtın belirginleşmeyecek" },
  legendes: {
    en: "upper AND lower back, every week 🤍 save it for back day\n\n#backworkout #fitgirl #gymtok #womenwholift #backday",
    hu: "felső ÉS alsó hát, minden héten 🤍 mentsd el a hátnapra\n\n#hátedzés #edzés #fitness #edzőterem #fitlány",
    sr: "gornji I donji deo leđa, svake nedelje 🤍 sačuvaj za trening leđa\n\n#leđa #trening #teretana #fitness #fitgirl",
    it: "parte alta E bassa, ogni settimana 🤍 salvalo per il giorno schiena\n\n#schiena #allenamento #palestra #fitness #gymgirl",
    ro: "spatele de sus ȘI de jos, în fiecare săptămână 🤍 salvează pentru ziua de spate\n\n#spate #antrenament #sala #fitness #gymgirl",
    "pt-BR": "costas altas E lombar, toda semana 🤍 salva pro treino de costas\n\n#costas #treinofeminino #academia #fitness #treino",
    tr: "üst VE alt sırt, her hafta 🤍 sırt günü için kaydet\n\n#sırtantrenmanı #antrenman #spor #fitness #gymgirl",
  },
  musique: { titre: m.musique.titre, url: `https://www.tiktok.com/music/${m.musique.titre.toLowerCase().replace(/[^\w]+/g, "-").replace(/^-|-$/g, "")}-${m.musique.id}` },
  notes: `Son post « your back will NOT get defined until you understand this » (${m.vues} vues, ${m.publie_le}), 4 slides, même format que fg-004 : sa couverture photo (2:3 recadrée, \`npm run reprendre -- ${POST} --remplir 1\`), son texte blanc effacé sur le sol et réécrit, la virgule de sa basket floutée ; ses planches d'anatomie et ses notes iPhone (Inter), au pixel près, ses textes réécrits dans les 7 langues. Ses photos avant/après d'une personne réelle et sa phrase d'appli (Gymeo) sont retirées de sa slide 4 (ses 3 conseils, la dernière). La slide Calyra est sa slide 3 (ses listes), complétée dans sa page blanche : la vraie capture de l'appli et le témoignage « tracking my plates with the Calyra app ».`,
  images: Object.fromEntries([1, 2, 3, 4].map((n) => [img(n), { source: "@fitgirlglowup", url: URL, slide: n }])),
  slides,
};
writeFileSync(R + "posts/fg-005.json", JSON.stringify(post, null, 1) + "\n");
console.log("fg-005 écrit :", slides.length, "slides ·", post.musique.titre);
