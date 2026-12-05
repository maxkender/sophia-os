// Générateur du post (zones et textes des 7 langues) : depuis pods/fitgirl/outils/, `node fg003.mjs`, puis `npm run rendu`.
import { createCanvas, GlobalFonts } from "../node_modules/@napi-rs/canvas/index.js";
import { readFileSync, writeFileSync } from "node:fs";
const R = "../";
const FONTS = { serif: "SourceSerif4-900.ttf", italique: "SourceSerif4-Italic-600.ttf", sans: "Inter-500.ttf", sansDemi: "Inter-600.ttf", sansGras: "Inter-700.ttf" };
for (const [k, f] of Object.entries(FONTS)) GlobalFonts.registerFromPath(R + "polices/" + f, "g" + k);
const g = createCanvas(10, 10).getContext("2d");
/** la taille qui donne à son texte anglais sa largeur mesurée chez elle */
const T = (pol, texte, largeur, esp = 0) => { g.font = `100px "g${pol}"`; g.letterSpacing = `${esp * 100}px`; const w = g.measureText(texte.replace(/\*/g, "")).width; g.letterSpacing = "0px"; return Math.round((100 * largeur) / w * 10) / 10; };
const LG = ["en", "hu", "sr", "it", "ro", "pt-BR", "tr"];
const POST = "7700664665277304095";
const URL = `https://www.tiktok.com/@fitgirlglowup/photo/${POST}`;
const img = (n) => `images/siennes/${POST}/${n}.jpg`;
const fg1 = JSON.parse(readFileSync(R + "posts/fg-001.json", "utf8"));
const CARTE = Object.fromEntries(LG.map((l) => [l, fg1.slides[5][l].carte]));
const NOIR = "#1A0B07", ENCRE = "#14100C", ETIQ = "#2A1A10", ORANGE = "#E86A22";
const tx = (o) => LG.map((l) => { if (!o[l]) throw new Error("manque " + l + " : " + o.en); return o[l]; });

// --- briques
const ES = -0.05, EI = -0.02;
const titre = (id, box, efface, en, largeurSienne, extra = {}) => ({ id, type: "texte", police: "serif", espacement: ES, couleur: NOIR, box, lignes: 1, taille: T("serif", en, largeurSienne, ES), pas: 1.0, masque: NOIR, efface, ...extra });
const italique = (id, box, efface, en, largeurSienne, extra = {}) => ({ id, type: "texte", police: "italique", espacement: EI, couleur: NOIR, box, lignes: 1, taille: T("italique", en, largeurSienne, EI), pas: 1.15, masque: NOIR, efface, ...extra });
// ses étiquettes : la taille de sa capitale (Inter : 0,727)
const etiquette = (id, [px, py, pl, ph], en, cap, couleur = ETIQ) => ({ id, type: "texte", police: "sansGras", espacement: 0.12, couleur, box: [px + 14, py, pl - 28, ph], lignes: 1, taille: Math.round((cap / 0.727) * 10) / 10, masque: couleur, efface: [px + 20, py + 7, pl - 40, ph - 14] });

const slides = [];
const S = {};
// ===== 1. couverture
S[1] = { image: img(1), zones: [
  { id: "logo", type: "efface", box: [470, 186, 140, 92], lisse: true },
  { id: "titre", type: "texte", police: "serif", espacement: ES, couleur: NOIR, box: [60, 296, 960, 262], lignes: 2, vertical: "haut", taille: T("serif", "Want a rounder", 896, ES), pas: 0.96, masque: NOIR, efface: [56, 286, 968, 282] },
  italique("sous", [80, 556, 920, 72], [120, 548, 840, 84], "5 exercises for home or the gym", 745),
  italique("mention", [120, 1656, 840, 44], [250, 1652, 580, 50], "Illustration only. Results vary and take time.", 490),
], textes: {
  titre: { en: "Want a rounder\nbooty?", hu: "Kerekebb\nfeneket szeretnél?", sr: "Želiš okruglije\ndupe?", it: "Vuoi un lato B\npiù rotondo?", ro: "Vrei un fund\nmai rotund?", "pt-BR": "Quer um bumbum\nmais redondo?", tr: "Daha yuvarlak\nbir kalça mı?" },
  sous: { en: "5 exercises for home or the gym", hu: "5 gyakorlat otthonra vagy edzőterembe", sr: "5 vežbi za kuću ili teretanu", it: "5 esercizi per casa o palestra", ro: "5 exerciții pentru acasă sau sală", "pt-BR": "5 exercícios para casa ou academia", tr: "Ev ya da salon için 5 egzersiz" },
  mention: { en: "Illustration only. Results vary and take time.", hu: "Csak illusztráció. Az eredmény egyéni, és időbe telik.", sr: "Samo ilustracija. Rezultati se razlikuju i traže vreme.", it: "Solo un'illustrazione. I risultati variano e richiedono tempo.", ro: "Doar o ilustrație. Rezultatele variază și cer timp.", "pt-BR": "Apenas ilustração. Os resultados variam e levam tempo.", tr: "Sadece bir çizim. Sonuçlar kişiye göre değişir ve zaman alır." },
} };
const CHEZ = { en: "AT HOME", hu: "OTTHON", sr: "KOD KUĆE", it: "A CASA", ro: "ACASĂ", "pt-BR": "EM CASA", tr: "EVDE" };
const SALLE = { en: "AT THE GYM", hu: "EDZŐTEREMBEN", sr: "U TERETANI", it: "IN PALESTRA", ro: "LA SALĂ", "pt-BR": "NA ACADEMIA", tr: "SALONDA" };
const PARJ = { en: "per leg", hu: "lábanként", sr: "po nozi", it: "per gamba", ro: "pe picior", "pt-BR": "cada perna", tr: "her bacak" };
const parj = (n) => Object.fromEntries(LG.map((l) => [l, `${n} ${PARJ[l]}`]));
// ===== 2. exercices 1 et 2
S[2] = { image: img(2), zones: [
  titre("titre", [186, 200, 708, 96], [186, 192, 712, 106], "Exercises 1 and 2", 672),
  italique("sous", [70, 310, 940, 64], [96, 306, 888, 72], "Pick the version that fits where you train today.", 849),
  titre("e1", [190, 428, 790, 98], [182, 420, 420, 112], "Hip bridge", 371, { align: "gauche" }),
  etiquette("e1a", [162, 535, 280, 55], "AT HOME", 20), etiquette("e1b", [637, 535, 320, 55], "AT THE GYM", 20),
  titre("e2", [193, 1092, 790, 98], [186, 1084, 260, 108], "Squat", 203, { align: "gauche" }),
  etiquette("e2a", [163, 1198, 275, 55], "AT HOME", 20), etiquette("e2b", [642, 1198, 310, 55], "AT THE GYM", 20),
  { id: "astuce_fond", type: "efface", box: [180, 1742, 722, 50], lisse: true },
  { id: "astuce", type: "texte", police: "italique", policeAccent: "sansDemi", espacement: EI, couleur: NOIR, accent: ORANGE, box: [186, 1746, 710, 42], lignes: 1, taille: T("italique", "drive through your heels and squeeze at the top.", 518, EI) },
], textes: {
  titre: { en: "Exercises 1 and 2", hu: "1. és 2. gyakorlat", sr: "Vežbe 1 i 2", it: "Esercizi 1 e 2", ro: "Exercițiile 1 și 2", "pt-BR": "Exercícios 1 e 2", tr: "1. ve 2. egzersiz" },
  sous: { en: "Pick the version that fits where you train today.", hu: "Válaszd azt, ami illik ahhoz, ahol ma edzel.", sr: "Izaberi verziju koja odgovara mestu gde danas treniraš.", it: "Scegli la versione adatta a dove ti alleni oggi.", ro: "Alege varianta potrivită locului unde te antrenezi azi.", "pt-BR": "Escolha a versão que combina com onde você treina hoje.", tr: "Bugün nerede çalışıyorsan ona uygun olanı seç." },
  e1: { en: "Hip bridge", hu: "Csípőemelés", sr: "Podizanje kukova", it: "Ponte glutei", ro: "Pod pentru fesieri", "pt-BR": "Elevação pélvica", tr: "Kalça köprüsü" },
  e1a: CHEZ, e1b: SALLE, e2a: CHEZ, e2b: SALLE,
  e2: { en: "Squat", hu: "Guggolás", sr: "Čučanj", it: "Squat", ro: "Genuflexiuni", "pt-BR": "Agachamento", tr: "Squat" },
  astuce: { en: "*TIP:*  drive through your heels and squeeze at the top.", hu: "*TIPP:*  told a sarkadon át, és fent szorítsd meg.", sr: "*SAVET:*  guraj kroz pete i stegni na vrhu.", it: "*CONSIGLIO:*  spingi sui talloni e stringi in alto.", ro: "*SFAT:*  împinge prin călcâie și strânge sus.", "pt-BR": "*DICA:*  empurre pelos calcanhares e contraia no alto.", tr: "*İPUCU:*  topuklarından it ve en üstte sık." },
} };
// ===== 3. exercices 3 et 4
S[3] = { image: img(3), zones: [
  titre("titre", [110, 194, 860, 96], [112, 188, 858, 104], "Exercises 3 and 4", 825),
  italique("sous", [100, 300, 880, 64], [200, 296, 680, 72], "Same pattern, different tools.", 636),
  { id: "logo1", type: "efface", box: [495, 356, 92, 64], lisse: "sans-bas" },
  { id: "logo1_tige", type: "efface", box: [505, 412, 70, 13], masque: ORANGE },
  { id: "logo2", type: "efface", box: [70, 446, 76, 64], lisse: true },
  { id: "logo3", type: "efface", box: [70, 1082, 76, 64], lisse: true },
  titre("e3", [150, 442, 380, 80], [140, 436, 300, 90], "3. Lunge", 269, { align: "gauche" }),
  titre("e4", [148, 1077, 270, 80], [140, 1072, 290, 90], "4. Hinge", 260, { align: "gauche" }),
  etiquette("e3a", [197, 874, 202, 42], "AT HOME", 17), etiquette("e3b", [681, 874, 213, 42], "AT THE GYM", 17),
  etiquette("e4a", [196, 1467, 206, 42], "AT HOME", 17), etiquette("e4b", [685, 1467, 213, 42], "AT THE GYM", 17),
  { id: "e3n1", type: "texte", police: "sansGras", couleur: ENCRE, box: [60, 928, 470, 44], lignes: 1, taille: T("sansGras", "Reverse lunge", 248), masque: ENCRE, efface: [150, 924, 300, 48] },
  { id: "e3s1", type: "texte", police: "sans", couleur: ENCRE, box: [60, 975, 470, 40], lignes: 1, taille: T("sans", "3x10 per leg", 181), masque: ENCRE, efface: [190, 972, 220, 44] },
  { id: "e3n2", type: "texte", police: "sansGras", couleur: ENCRE, box: [556, 928, 470, 44], lignes: 1, taille: T("sansGras", "Dumbbell walking lunge", 372), masque: ENCRE, efface: [580, 924, 420, 48] },
  { id: "e3s2", type: "texte", police: "sans", couleur: ENCRE, box: [556, 975, 470, 40], lignes: 1, taille: T("sans", "3x10 per leg", 181), masque: ENCRE, efface: [680, 972, 220, 44] },
  { id: "e4n1", type: "texte", police: "sansGras", couleur: ENCRE, box: [60, 1518, 470, 44], lignes: 1, taille: T("sansGras", "Single-leg RDL", 256), masque: ENCRE, efface: [150, 1514, 300, 50] },
  { id: "e4s1", type: "texte", police: "sans", couleur: ENCRE, box: [60, 1563, 470, 40], lignes: 1, taille: T("sans", "3x10 per leg", 179), masque: ENCRE, efface: [190, 1560, 230, 44] },
  { id: "e4n2", type: "texte", police: "sansGras", couleur: ENCRE, box: [556, 1518, 470, 44], lignes: 1, taille: T("sansGras", "Dumbbell RDL", 236), masque: ENCRE, efface: [660, 1514, 270, 44] },
  { id: "astuce_fond", type: "efface", box: [92, 1628, 896, 32], lisse: true },
  { id: "astuce", type: "texte", police: "sansDemi", espacement: 0.16, couleur: "#3A2A20", accent: ORANGE, policeAccent: "sansGras", box: [96, 1630, 888, 28], lignes: 1, taille: T("sansDemi", "GYMEO TIP: KEEP THE SAME TEMPO WHETHER YOU'RE HOME OR AT THE GYM.", 878, 0.16) },
  { id: "bloc", type: "efface", box: [20, 1664, 1040, 169], lisse: "sans-bas" },
  { id: "bloc1", type: "texte", police: "serif", espacement: ES, couleur: NOIR, accent: ORANGE, box: [40, 1690, 1000, 72], lignes: 1, taille: T("serif", "Log your lifts in Gymeo.", 651, ES) },
  { id: "bloc2", type: "texte", police: "italique", espacement: EI, couleur: NOIR, box: [40, 1764, 1000, 46], lignes: 1, taille: T("italique", "I'll show you how at the end ↓", 478, EI) },
], textes: {
  titre: { en: "Exercises 3 and 4", hu: "3. és 4. gyakorlat", sr: "Vežbe 3 i 4", it: "Esercizi 3 e 4", ro: "Exercițiile 3 și 4", "pt-BR": "Exercícios 3 e 4", tr: "3. ve 4. egzersiz" },
  sous: { en: "Same pattern, different tools.", hu: "Ugyanaz a mozgás, más eszközzel.", sr: "Isti pokret, drugi rekviziti.", it: "Stesso movimento, attrezzi diversi.", ro: "Aceeași mișcare, alte unelte.", "pt-BR": "Mesmo movimento, outros equipamentos.", tr: "Aynı hareket, farklı ekipman." },
  e3: { en: "3. Lunge", hu: "3. Kitörés", sr: "3. Iskorak", it: "3. Affondo", ro: "3. Fandare", "pt-BR": "3. Afundo", tr: "3. Lunge" },
  e4: { en: "4. Hinge", hu: "4. Hajlítás", sr: "4. Pregib", it: "4. Hinge", ro: "4. Hinge", "pt-BR": "4. Quadril", tr: "4. Hinge" },
  e3a: CHEZ, e3b: SALLE, e4a: CHEZ, e4b: SALLE,
  e3n1: { en: "Reverse lunge", hu: "Hátrafelé kitörés", sr: "Iskorak unazad", it: "Affondo indietro", ro: "Fandare înapoi", "pt-BR": "Afundo reverso", tr: "Geriye lunge" },
  e3s1: parj("3x10"), e3s2: parj("3x10"), e4s1: parj("3x10"),
  e3n2: { en: "Dumbbell walking lunge", hu: "Sétáló kitörés kézisúlyzóval", sr: "Hodajući iskoraci s bučicama", it: "Affondi camminati con manubri", ro: "Fandări din mers cu gantere", "pt-BR": "Afundo andando com halteres", tr: "Dambılla yürüyen lunge" },
  e4n1: { en: "Single-leg RDL", hu: "Egylábas román felhúzás", sr: "Rumunsko mrtvo na jednoj nozi", it: "Stacco rumeno a una gamba", ro: "Îndreptări românești pe un picior", "pt-BR": "Stiff unilateral", tr: "Tek bacak RDL" },
  e4n2: { en: "Dumbbell RDL", hu: "Román felhúzás kézisúlyzóval", sr: "Rumunsko mrtvo s bučicama", it: "Stacco rumeno con manubri", ro: "Îndreptări românești cu gantere", "pt-BR": "Stiff com halteres", tr: "Dambıl RDL" },
  astuce: { en: "*TIP:* KEEP THE SAME TEMPO AT HOME OR AT THE GYM.", hu: "*TIPP:* UGYANAZ A TEMPÓ OTTHON ÉS AZ EDZŐTEREMBEN.", sr: "*SAVET:* ISTI TEMPO KOD KUĆE I U TERETANI.", it: "*CONSIGLIO:* STESSO RITMO A CASA E IN PALESTRA.", ro: "*SFAT:* ACELAȘI RITM ACASĂ ȘI LA SALĂ.", "pt-BR": "*DICA:* MESMO RITMO EM CASA E NA ACADEMIA.", tr: "*İPUCU:* EVDE DE SALONDA DA AYNI TEMPO." },
  bloc1: { en: "Your glutes also grow *in the kitchen.*", hu: "A farizmod *a konyhában* is épül.", sr: "Gluteus raste i *u kuhinji.*", it: "I glutei crescono anche *in cucina.*", ro: "Fesierii cresc și *în bucătărie.*", "pt-BR": "O glúteo também cresce *na cozinha.*", tr: "Kalçan *mutfakta* da gelişir." },
  bloc2: { en: "Here's what I do ↓", hu: "Megmutatom, én mit csinálok ↓", sr: "Evo šta ja radim ↓", it: "Ecco cosa faccio io ↓", ro: "Uite ce fac eu ↓", "pt-BR": "Olha o que eu faço ↓", tr: "Ben ne yapıyorum, bak ↓" },
} };
// ===== 4. exercice 5 (sa slide 4)
S[4] = { image: img(4), zones: [
  titre("titre", [56, 206, 840, 142], [52, 198, 772, 156], "Exercise 5", 754, { align: "gauche" }),
  italique("sous", [50, 378, 980, 98], [46, 372, 990, 108], "Finish with a kickback.", 940),
  titre("e5", [180, 560, 800, 96], [172, 554, 440, 106], "Kickback", 415, { align: "gauche" }),
  etiquette("e5a", [87, 697, 260, 53], "AT HOME", 26, ORANGE), etiquette("e5b", [583, 697, 302, 53], "AT THE GYM", 26, ORANGE),
  { id: "e5n1", type: "texte", police: "sans", couleur: ENCRE, box: [86, 768, 430, 40], lignes: 1, align: "gauche", vertical: "haut", taille: T("sans", "banded donkey kick", 341), masque: ENCRE, efface: [80, 764, 360, 48] },
  { id: "e5s1", type: "texte", police: "sans", couleur: ENCRE, box: [86, 816, 440, 40], lignes: 1, align: "gauche", vertical: "haut", taille: T("sans", "banded donkey kick", 341), masque: ENCRE, efface: [80, 812, 220, 48] },
  { id: "e5n2", type: "texte", police: "sans", couleur: ENCRE, box: [586, 768, 414, 40], lignes: 1, align: "gauche", vertical: "haut", taille: T("sans", "banded donkey kick", 341), masque: ENCRE, efface: [580, 764, 264, 48] },
  { id: "e5s2", type: "texte", police: "sans", couleur: ENCRE, box: [586, 816, 254, 40], lignes: 1, align: "gauche", vertical: "haut", taille: T("sans", "banded donkey kick", 341), masque: ENCRE, efface: [580, 812, 262, 48] },
  { id: "astuce_fond", type: "efface", box: [104, 1342, 390, 60], lisse: true },
  { id: "astuce", type: "texte", police: "sansDemi", espacement: 0.15, couleur: ORANGE, box: [112, 1346, 420, 52], lignes: 2, align: "gauche", pas: 1.25, taille: T("sansDemi", "GYMEO TIP: PAUSE A BEAT", 360, 0.15) },
  titre("souvent", [312, 1510, 690, 90], [306, 1506, 566, 96], "HOW OFTEN", 542, { align: "gauche" }),
  italique("souvent2", [314, 1618, 700, 70], [306, 1612, 700, 78], "Train glutes 2 to 3 times a week.", 665, { align: "gauche" }),
], textes: {
  titre: { en: "Exercise 5", hu: "5. gyakorlat", sr: "Vežba 5", it: "Esercizio 5", ro: "Exercițiul 5", "pt-BR": "Exercício 5", tr: "5. egzersiz" },
  sous: { en: "Finish with a kickback.", hu: "Zárj egy hátrarúgással.", sr: "Završi zamahom unazad.", it: "Chiudi con un kickback.", ro: "Încheie cu un kickback.", "pt-BR": "Termine com um coice.", tr: "Bir kickback ile bitir." },
  e5: { en: "Kickback", hu: "Hátrarúgás", sr: "Zamah unazad", it: "Kickback", ro: "Kickback", "pt-BR": "Coice", tr: "Kickback" },
  e5a: CHEZ, e5b: SALLE,
  e5n1: { en: "banded donkey kick", hu: "hátrarúgás gumiszalaggal", sr: "zamah unazad s gumom", it: "donkey kick con elastico", ro: "donkey kick cu bandă", "pt-BR": "coice com elástico", tr: "bantlı donkey kick" },
  e5s1: parj("3x15"),
  e5n2: { en: "cable kickback", hu: "kábeles hátrarúgás", sr: "zamah unazad na sajli", it: "kickback al cavo", ro: "kickback la cablu", "pt-BR": "coice na polia", tr: "kablolu kickback" },
  e5s2: parj("3x12-15"),
  astuce: { en: "TIP: PAUSE A BEAT\nAT THE TOP OF EACH KICK.", hu: "TIPP: TARTSD EGY PILLANATIG\nMINDEN RÚGÁS TETEJÉN.", sr: "SAVET: ZASTANI NA TRENUTAK\nNA VRHU SVAKOG ZAMAHA.", it: "CONSIGLIO: FERMATI UN ATTIMO\nIN CIMA A OGNI CALCIO.", ro: "SFAT: OPREȘTE-TE O CLIPĂ\nSUS, LA FIECARE LOVITURĂ.", "pt-BR": "DICA: SEGURE UM INSTANTE\nNO ALTO DE CADA COICE.", tr: "İPUCU: HER TEKMENİN TEPESİNDE\nBİR AN BEKLE." },
  souvent: { en: "HOW OFTEN", hu: "MILYEN GYAKRAN", sr: "KOLIKO ČESTO", it: "QUANTO SPESSO", ro: "CÂT DE DES", "pt-BR": "COM QUE FREQUÊNCIA", tr: "NE SIKLIKLA" },
  souvent2: { en: "Train glutes 2 to 3 times a week.", hu: "Edzd a farizmod hetente 2-3 alkalommal.", sr: "Treniraj gluteus 2 do 3 puta nedeljno.", it: "Allena i glutei 2 o 3 volte a settimana.", ro: "Antrenează fesierii de 2-3 ori pe săptămână.", "pt-BR": "Treine glúteos 2 a 3 vezes por semana.", tr: "Kalçanı haftada 2-3 kez çalıştır." },
} };
// ===== 5. make it work
const ligne5 = (id, y0, en) => ({ id, type: "texte", police: "sans", couleur: ENCRE, box: [358, y0, 640, 96], lignes: 2, align: "gauche", vertical: "haut", pas: 1.28, taille: T("sans", "Then add weight when the", 491), masque: ENCRE, efface: [350, y0 - 6, 520, 102] });
S[5] = { image: img(5), zones: [
  { id: "titre", type: "texte", police: "serif", espacement: ES, couleur: NOIR, box: [58, 232, 560, 296], lignes: 2, align: "gauche", vertical: "haut", taille: T("serif", "Make it", 541, ES), pas: 1.02, masque: NOIR, efface: [52, 222, 560, 312] },
  { id: "sous", type: "texte", police: "italique", espacement: EI, couleur: NOIR, box: [60, 560, 560, 116], lignes: 2, align: "gauche", vertical: "haut", taille: T("italique", "more than the exercise list.", 532, EI), pas: 1.12, masque: NOIR, efface: [54, 552, 546, 122] },
  etiquette("t1", [348, 776, 447, 58], "ADD A REP FIRST", 24), ligne5("p1", 864),
  etiquette("t2", [348, 1072, 527, 58], "REST 60-90 SECONDS", 24), ligne5("p2", 1162),
  etiquette("t3", [348, 1372, 397, 58], "WRITE IT DOWN", 24), ligne5("p3", 1464),
  { id: "astuce_fond", type: "efface", box: [140, 1618, 800, 64], lisse: true },
  { id: "logo", type: "efface", box: [500, 1684, 80, 55], lisse: "sans-bas" },
  { id: "astuce", type: "texte", police: "sansDemi", espacement: 0.15, couleur: ORANGE, box: [120, 1622, 840, 56], lignes: 2, pas: 1.3, taille: T("sansDemi", "GYMEO TIP: GYMEO SAVES EVERY SET SO 'WRITE IT DOWN'", 774, 0.15) },
  italique("fin", [80, 1744, 920, 56], [140, 1740, 800, 60], "Rounder takes time. Consistency does the work.", 780),
], textes: {
  titre: { en: "Make it\nwork", hu: "Hogy\nműködjön", sr: "Neka\nproradi", it: "Fallo\nfunzionare", ro: "Ca să\nmeargă", "pt-BR": "Faça\nfuncionar", tr: "İşe\nyarasın" },
  sous: { en: "Three habits that matter\nmore than the exercise list.", hu: "Három szokás, ami többet számít\na gyakorlatok listájánál.", sr: "Tri navike koje znače više\nod spiska vežbi.", it: "Tre abitudini che contano più\ndella lista di esercizi.", ro: "Trei obiceiuri care contează\nmai mult decât lista de exerciții.", "pt-BR": "Três hábitos que importam mais\nque a lista de exercícios.", tr: "Egzersiz listesinden daha\nönemli üç alışkanlık." },
  t1: { en: "ADD A REP FIRST", hu: "ELŐBB EGY ISMÉTLÉS", sr: "PRVO JEDNO PONAVLJANJE", it: "PRIMA UNA RIPETIZIONE", ro: "ÎNTÂI O REPETARE", "pt-BR": "PRIMEIRO UMA REPETIÇÃO", tr: "ÖNCE BİR TEKRAR" },
  p1: { en: "Then add weight when the\nreps feel clean.", hu: "Súlyt akkor tegyél rá,\nha az ismétlések tiszták.", sr: "Teg dodaj kad ponavljanja\nbudu čista.", it: "Aggiungi peso quando le\nripetizioni sono pulite.", ro: "Adaugă greutate când\nrepetările ies curat.", "pt-BR": "Aumente a carga quando as\nrepetições saírem limpas.", tr: "Tekrarlar temiz olunca\nağırlık ekle." },
  t2: { en: "REST 60-90 SECONDS", hu: "PIHENJ 60-90 MÁSODPERCET", sr: "ODMOR 60-90 SEKUNDI", it: "RECUPERO 60-90 SECONDI", ro: "PAUZĂ 60-90 SECUNDE", "pt-BR": "DESCANSE 60-90 SEGUNDOS", tr: "60-90 SANİYE DİNLEN" },
  p2: { en: "Enough to go again with\ngood form.", hu: "Épp elég, hogy jó\ntechnikával folytasd.", sr: "Dovoljno da nastaviš\ns dobrom tehnikom.", it: "Abbastanza per ripartire\ncon una buona tecnica.", ro: "Destul cât să reiei\ncu tehnică bună.", "pt-BR": "O suficiente para repetir\ncom boa técnica.", tr: "İyi formla yeniden\nbaşlamaya yeter." },
  t3: { en: "WRITE IT DOWN", hu: "ÍRD LE", sr: "ZAPIŠI", it: "SCRIVILO", ro: "NOTEAZĂ", "pt-BR": "ANOTE", tr: "NOT AL" },
  p3: { en: "If you can't see progress,\nyou can't build on it.", hu: "Ha nem látod a fejlődést,\nnem tudsz rá építeni.", sr: "Ako ne vidiš napredak,\nne možeš da gradiš na njemu.", it: "Se non vedi i progressi,\nnon puoi costruirci sopra.", ro: "Dacă nu vezi progresul,\nnu poți construi pe el.", "pt-BR": "Se você não vê o progresso,\nnão consegue evoluir.", tr: "İlerlemeyi göremezsen\nüzerine koyamazsın." },
  astuce: { en: "TIP: A NOTEBOOK WORKS: DATE, WEIGHT AND REPS\nAFTER EVERY SESSION.", hu: "TIPP: EGY FÜZET IS JÓ: DÁTUM, SÚLY, ISMÉTLÉS\nMINDEN EDZÉS UTÁN.", sr: "SAVET: DOVOLJNA JE SVESKA: DATUM, TEG I PONAVLJANJA\nPOSLE SVAKOG TRENINGA.", it: "CONSIGLIO: BASTA UN QUADERNO: DATA, PESO E RIPETIZIONI\nDOPO OGNI ALLENAMENTO.", ro: "SFAT: E DESTUL UN CAIET: DATA, GREUTATEA ȘI REPETĂRILE\nDUPĂ FIECARE ANTRENAMENT.", "pt-BR": "DICA: UM CADERNO RESOLVE: DATA, CARGA E REPETIÇÕES\nDEPOIS DE CADA TREINO.", tr: "İPUCU: BİR DEFTER YETER: TARİH, AĞIRLIK VE TEKRAR\nHER ANTRENMANDAN SONRA." },
  fin: { en: "Rounder takes time. Consistency does the work.", hu: "A kerekebb forma időbe telik. A kitartás dolgozik.", sr: "Za obline treba vremena. Doslednost radi posao.", it: "Ci vuole tempo. È la costanza a fare il lavoro.", ro: "Forma rotundă cere timp. Constanța face treaba.", "pt-BR": "Arredondar leva tempo. A constância faz o trabalho.", tr: "Yuvarlak kalça zaman ister. İşi düzen yapar." },
} };
// ===== 6. la slide Calyra (sa slide 6)
S[6] = { image: img(6), zones: [
  { id: "logo", type: "efface", box: [470, 176, 140, 98], lisse: true },
  { id: "titre", type: "texte", police: "serif", espacement: ES, couleur: NOIR, box: [50, 292, 980, 206], lignes: 2, vertical: "haut", taille: T("serif", "STRONGER GLUTES", 971, ES), pas: 1.0, masque: NOIR, efface: [46, 284, 990, 216] },
  { id: "sous", type: "texte", police: "italique", espacement: EI, couleur: NOIR, box: [70, 530, 940, 172], lignes: 3, taille: T("italique", "your sets and weights, you repeat the same workout", 909, EI), pas: 1.18, masque: NOIR, efface: [70, 526, 940, 180] },
  { id: "telephone", type: "efface", box: [180, 768, 290, 604], fond: "#FAF4E6" },
  { id: "app", type: "calyra", box: [172, 774, 301, 590] },
  { id: "bas_fond", type: "efface", box: [40, 1646, 1000, 120], lisse: "sans-bas" },
  { id: "bas", type: "texte", police: "sans", policeAccent: "sansGras", couleur: ENCRE, accent: ORANGE, box: [60, 1652, 960, 104], lignes: 2, pas: 1.25, taille: T("sans", "All of this, in Gymeo. Free to download.", 626) },
], textes: {
  titre: { en: "ROUNDER GLUTES\nSTART ON YOUR PLATE", hu: "A KEREKEBB FARIZOM\nA TÁNYÉRODON KEZDŐDIK", sr: "OBLIJI GLUTEUS\nPOČINJE NA TANJIRU", it: "GLUTEI PIÙ TONDI\nINIZIANO NEL PIATTO", ro: "FESIERII ROTUNZI\nÎNCEP DIN FARFURIE", "pt-BR": "O GLÚTEO REDONDO\nCOMEÇA NO PRATO", tr: "YUVARLAK KALÇA\nTABAKTA BAŞLAR" },
  sous: { en: "Five exercises are the easy part. If you don't eat enough protein, your glutes have nothing to build with and stop changing.", hu: "Az öt gyakorlat a könnyebb rész. Ha nem eszel elég fehérjét, a farizmodnak nincs miből épülnie, és nem változik.", sr: "Pet vežbi je lakši deo. Ako ne jedeš dovoljno proteina, gluteus nema od čega da raste i prestaje da se menja.", it: "Cinque esercizi sono la parte facile. Se non mangi abbastanza proteine, i glutei non hanno con cosa crescere e smettono di cambiare.", ro: "Cele cinci exerciții sunt partea ușoară. Dacă nu mănânci destule proteine, fesierii n-au din ce să crească și nu se mai schimbă.", "pt-BR": "Cinco exercícios são a parte fácil. Se você não come proteína suficiente, o glúteo não tem com o que crescer e para de mudar.", tr: "Beş egzersiz işin kolay kısmı. Yeterince protein yemezsen kalçanın gelişecek malzemesi olmaz ve değişmeyi bırakır." },
  bas: { en: "What actually changed things for me: tracking my plates with the *Calyra app.*", hu: "Ami nálam tényleg mindent megváltoztatott: a *Calyra alkalmazással* követem a tányéromat.", sr: "Ono što je meni zaista sve promenilo: pratim svoje obroke u *aplikaciji Calyra.*", it: "Quello che ha davvero cambiato tutto per me: tracciare i miei piatti con *l’app Calyra.*", ro: "Ce a schimbat cu adevărat totul pentru mine: îmi urmăresc farfuriile în *aplicația Calyra.*", "pt-BR": "O que realmente mudou tudo pra mim: registrar meus pratos no *app Calyra.*", tr: "Benim için her şeyi gerçekten değiştiren şey: tabaklarımı *Calyra uygulamasıyla* takip etmek." },
} };

// Un bloc de lignes (ses noms et séries) : dans chaque langue, une seule taille, celle de la ligne la plus longue.
const bloc = (n, ids) => {
  const zs = ids.map((id) => S[n].zones.find((z) => z.id === id));
  const tailles = {};
  for (const l of LG) {
    let t = Math.min(...zs.map((z) => z.taille));
    for (const z of zs) {
      g.font = `${z.taille}px "g${z.police}"`;
      const w = g.measureText(S[n].textes[z.id][l]).width;
      t = Math.min(t, z.taille * Math.min(1, z.box[2] / w));
    }
    tailles[l] = Math.floor(t * 10) / 10;
  }
  for (const z of zs) z.tailles = tailles;
};
bloc(4, ["e5n1", "e5n2"]);
bloc(4, ["e5s1", "e5s2"]);
bloc(3, ["e3n1", "e3n2", "e4n1", "e4n2"]);
bloc(3, ["e3s1", "e3s2", "e4s1"]);
const ordre = [1, 2, 3, 6, 4, 5];
for (const n of ordre) {
  const s = { image: S[n].image, zones: S[n].zones };
  for (const l of LG) {
    s[l] = Object.fromEntries(Object.entries(S[n].textes).map(([k, v]) => { if (!v[l]) throw new Error(`slide ${n} ${k} : pas de ${l}`); return [k, v[l]]; }));
    if (n === 6) s[l].carte = CARTE[l];
  }
  slides.push(s);
}
const post = {
  id: "fg-003",
  format: "remake",
  source: { url: URL, vues: 187400, publie_le: "2026-10-25", accroche: "Want a rounder booty?" },
  titre: { en: "want a rounder booty? 5 exercises for home or the gym", hu: "kerekebb feneket szeretnél? 5 gyakorlat otthonra vagy edzőterembe", sr: "želiš okruglije dupe? 5 vežbi za kuću ili teretanu", it: "vuoi un lato B più rotondo? 5 esercizi per casa o palestra", ro: "vrei un fund mai rotund? 5 exerciții pentru acasă sau sală", "pt-BR": "quer um bumbum mais redondo? 5 exercícios para casa ou academia", tr: "daha yuvarlak bir kalça mı? ev ya da salon için 5 egzersiz" },
  legendes: {
    en: "home or gym, same 5 moves 🍑 save it for your next glute day\n\n#glutes #gluteworkout #fitgirl #gymtok #homeworkout",
    hu: "otthon vagy teremben, ugyanaz az 5 mozdulat 🍑 mentsd el a következő farizomnapra\n\n#farizom #edzés #fitness #otthoniedzés #edzőterem",
    sr: "kod kuće ili u teretani, istih 5 pokreta 🍑 sačuvaj za sledeći trening gluteusa\n\n#gluteus #trening #teretana #fitness #treningkodkuce",
    it: "a casa o in palestra, le stesse 5 mosse 🍑 salvalo per il prossimo giorno glutei\n\n#glutei #allenamento #palestra #fitness #allenamentoacasa",
    ro: "acasă sau la sală, aceleași 5 mișcări 🍑 salvează pentru următoarea zi de fesieri\n\n#fesieri #antrenament #sala #fitness #antrenamentacasa",
    "pt-BR": "em casa ou na academia, os mesmos 5 movimentos 🍑 salva pro próximo treino de glúteo\n\n#gluteo #treinofeminino #academia #treinoemcasa #fitness",
    tr: "evde ya da salonda, aynı 5 hareket 🍑 bir sonraki kalça günü için kaydet\n\n#kalça #antrenman #spor #fitness #evdeantrenman",
  },
  musique: { titre: "", url: "" },
  notes: "Son 3e post (187,4 k vues, 25/10) : « Want a rounder booty? », 6 slides en serif sur papier crème. Ses slides au pixel près (ses dessins au crayon, ses cartes, ses icônes, ses séries), ses textes effacés et réécrits dans les 7 langues en Source Serif 4 (ses titres, ses italiques) et Inter (ses étiquettes, ses noms d'exercices). Sa feuille orange, le logo de son appli (Gymeo), est effacée partout ; ses « GYMEO TIP » deviennent des conseils sans appli ; son bloc « Log your lifts in Gymeo » devient « Your glutes also grow in the kitchen ». Sa dernière slide (Gymeo) devient la slide Calyra et passe en 4 (après les exercices 3 et 4) : « ROUNDER GLUTES START ON YOUR PLATE », la vraie capture de l'appli calée sur son téléphone, et le témoignage « tracking my plates with the Calyra app ». Sa mention « Illustration only. Results vary and take time. » est gardée et traduite.",
  images: {},
  slides,
};
const m = JSON.parse(readFileSync(R + "sources/manifeste.json", "utf8")).posts.find((p) => p.url.includes(POST));
post.musique = { titre: m.musique.titre, url: `https://www.tiktok.com/music/${m.musique.titre.toLowerCase().replace(/[^\w]+/g, "-").replace(/^-|-$/g, "")}-${m.musique.id}` };
for (const s of slides) { const n = Number(s.image.match(/(\d+)\.jpg$/)[1]); post.images[s.image] = { source: "@fitgirlglowup", url: URL, slide: n }; }
writeFileSync(R + "posts/fg-003.json", JSON.stringify(post, null, 1) + "\n");
console.log("fg-003 écrit :", slides.length, "slides ·", post.musique.titre);
