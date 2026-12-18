# fl-002 : « The hardest one-sentence responses in history, ranked » (@fluencytok, 15/12, 170 k).
from gabarit import T, C, blocs, couverture, carte, capture, ecrire

SON = "https://www.tiktok.com/@fluencytok/photo/7719627357908110614"
TITRES = {
    "en": "The hardest one-sentence\nresponses in history, ranked",
    "tr": "Tarihteki en sert tek cümlelik cevaplar, sıralı",
    "hu": "A történelem legkeményebb egymondatos válaszai, rangsorolva",
    "pt-BR": "As respostas de uma frase mais duras da história, ranqueadas",
    "sr": "Najoštriji odgovori od jedne rečenice u istoriji, rangirani",
    "it": "Le risposte di una sola frase più dure della storia, in classifica",
    "pl": "Najostrzejsze jednozdaniowe odpowiedzi w historii – ranking",
}

s1 = dict(blocs=[couverture(326, 220, 859, 476)], evite=[[212, 476, 656, 656]], textes={l: [t] for l, t in TITRES.items()})

ev2 = [[436, 834, 536, 408]]
s2 = dict(blocs=blocs([T(262), C(363, 2, 960, 880), C(504, 2, 972, 880, gras=True)], ev2), evite=ev2, textes={
    "en": ["5 - Joan of Arc", "Asked at her trial whether she knew she was in God’s grace, she answered:", "“If I am not, may God put me there; and if I am, may God so keep me.”"],
    "tr": ["5 - Jeanne d’Arc", "Mahkemede Tanrı’nın lütfu içinde olup olmadığını bilip bilmediği sorulunca şöyle cevap verdi:", "“Değilsem, Tanrı beni oraya koysun; eğer öyleysem, Tanrı beni orada tutsun.”"],
    "hu": ["5 - Jeanne d’Arc", "A perében megkérdezték, tudja-e, hogy Isten kegyelmében van. Így felelt:", "„Ha nem vagyok, helyezzen oda Isten; ha pedig benne vagyok, tartson is meg benne.”"],
    "pt-BR": ["5 - Joana d’Arc", "Questionada em seu julgamento se sabia estar na graça de Deus, ela respondeu:", "“Se não estou, que Deus me coloque nela; e, se estou, que Deus nela me guarde.”"],
    "sr": ["5 - Jovanka Orleanka", "Kada su je na suđenju pitali da li zna da je u Božjoj milosti, odgovorila je:", "„Ako nisam, neka me Bog u nju stavi; a ako jesam, neka me Bog u njoj sačuva.“"],
    "it": ["5 - Giovanna d’Arco", "Quando al processo le chiesero se sapesse di essere nella grazia di Dio, rispose:", "“Se non lo sono, Dio mi ci metta; e se lo sono, Dio mi ci mantenga.”"],
    "pl": ["5 - Joanna d’Arc", "Zapytana podczas procesu, czy wie, że jest w łasce Bożej, odpowiedziała:", "„Jeśli nie jestem, niech Bóg mnie w niej umieści; a jeśli jestem, niech mnie w niej zachowa.”"],
})

ev3 = [[518, 675, 454, 567]]
s3 = dict(blocs=blocs([T(262), C(363, 2, 764, 680), C(504, 1, 675, 680, gras=True)], ev3), evite=ev3, textes={
    "en": ["4 - Dienekes", "Told that Persian arrows would block out the sun, the Spartan reportedly replied:", "“Then we shall fight in the shade.”"],
    "tr": ["4 - Dienekes", "Pers oklarının güneşi kapatacağı söylenince Spartalının şöyle cevap verdiği anlatılır:", "“O zaman gölgede savaşırız.”"],
    "hu": ["4 - Diénekész", "Amikor azt mondták neki, hogy a perzsa nyilak eltakarják a napot, a spártai állítólag így felelt:", "„Akkor majd árnyékban harcolunk.”"],
    "pt-BR": ["4 - Dienekes", "Avisado de que as flechas persas cobririam o sol, o espartano teria respondido:", "“Então lutaremos à sombra.”"],
    "sr": ["4 - Dijenek", "Kada su mu rekli da će persijske strele zakloniti sunce, Spartanac je navodno odgovorio:", "„Onda ćemo se boriti u hladu.“"],
    "it": ["4 - Dienece", "Quando gli dissero che le frecce persiane avrebbero oscurato il sole, lo spartano avrebbe risposto:", "“Allora combatteremo all’ombra.”"],
    "pl": ["4 - Dienekes", "Gdy usłyszał, że perskie strzały przesłonią słońce, Spartanin miał odpowiedzieć:", "„W takim razie będziemy walczyć w cieniu.”"],
})

ev4 = [[462, 875, 510, 367]]
s4 = dict(blocs=blocs([T(262), C(363, 3, 818, 730), C(551, 1, 500, 730, gras=True)], ev4), evite=ev4, textes={
    "en": ["3 - Leonidas", "According to a later ancient account, Xerxes demanded that the Spartans surrender their weapons. The reply:", "“Come and take them.”"],
    "tr": ["3 - Leonidas", "Daha sonraki bir antik anlatıya göre Kserkses, Spartalılardan silahlarını teslim etmelerini istedi. Cevap:", "“Gel de al.”"],
    "hu": ["3 - Leónidasz", "Egy későbbi ókori beszámoló szerint Xerxész azt követelte, hogy a spártaiak adják át a fegyvereiket. A válasz:", "„Gyere és vedd el őket.”"],
    "pt-BR": ["3 - Leônidas", "Segundo um relato antigo posterior, Xerxes exigiu que os espartanos entregassem suas armas. A resposta:", "“Venha pegá-las.”"],
    "sr": ["3 - Leonida", "Prema jednom kasnijem antičkom izvoru, Kserks je zahtevao da Spartanci predaju oružje. Odgovor:", "„Dođi i uzmi ga.“"],
    "it": ["3 - Leonida", "Secondo un racconto antico posteriore, Serse pretese che gli spartani consegnassero le armi. La risposta:", "“Vieni a prenderle.”"],
    "pl": ["3 - Leonidas", "Według późniejszego antycznego przekazu Kserkses zażądał, by Spartanie oddali broń. Odpowiedź:", "„Przyjdź i weź.”"],
})

# Sa pub (Rhetoric) devient LA slide Bovary : son texte exact, une capture de Bovary, sa carte App Store refaite.
ecran5 = [612, 439, 401, 830]
mag5, eff5 = carte(108, 614)
ev5 = [ecran5, [108, 614, 462, 169]]
s5 = dict(app=True, blocs=blocs([T(324), C(448, 3, 542, 440)], ev5, chaine=False, max_bas=604), evite=ev5,
          effacer=[[604, 431, 417, 846]] + eff5, capture=capture("07_topics.jpg", ecran5), magasin=mag5, textes={
    "en": ["Train your verbal intelligence", "learn how to debate, think on your feet, and persuade people"],
    "tr": ["Sözel zekânı çalıştır", "tartışmayı, anında düşünmeyi ve insanları ikna etmeyi öğren"],
    "hu": ["Fejleszd a verbális intelligenciádat", "tanulj meg vitázni, gyorsan gondolkodni és meggyőzni az embereket"],
    "pt-BR": ["Treine sua inteligência verbal", "aprenda a debater, a pensar rápido e a persuadir as pessoas"],
    "sr": ["Treniraj svoju verbalnu inteligenciju", "nauči da debatuješ, brzo razmišljaš i ubeđuješ ljude"],
    "it": ["Allena la tua intelligenza verbale", "impara a dibattere, a pensare in fretta e a persuadere le persone"],
    "pl": ["Trenuj swoją inteligencję werbalną", "naucz się debatować, myśleć na bieżąco i przekonywać ludzi"],
})

ev6 = [[438, 827, 534, 415]]
s6 = dict(blocs=blocs([T(262), C(363, 3, 814, 740), C(551, 1, 176, 740)], ev6), evite=ev6, textes={
    "en": ["2 - The Spartans", "Philip of Macedon warned that if he invaded their land, he would drive them out. Their reported written reply:", "“If.”"],
    "tr": ["2 - Spartalılar", "Makedonyalı Philippos, topraklarını işgal ederse onları sürüp çıkaracağını söyledi. Yazılı verildiği anlatılan cevap:", "“Eğer.”"],
    "hu": ["2 - A spártaiak", "Makedóniai Philipposz figyelmeztette őket: ha betör a földjükre, elűzi őket. Állítólagos írásos válaszuk:", "„Ha.”"],
    "pt-BR": ["2 - Os espartanos", "Filipe da Macedônia avisou que, se invadisse suas terras, os expulsaria. A resposta escrita que teriam dado:", "“Se.”"],
    "sr": ["2 - Spartanci", "Filip Makedonski je upozorio da će ih, ako upadne u njihovu zemlju, proterati. Njihov navodni pisani odgovor:", "„Ako.“"],
    "it": ["2 - Gli spartani", "Filippo di Macedonia avvertì che, se avesse invaso la loro terra, li avrebbe cacciati. La loro presunta risposta scritta:", "“Se.”"],
    "pl": ["2 - Spartanie", "Filip Macedoński ostrzegł, że jeśli najedzie ich ziemię, wypędzi ich. Ich rzekoma pisemna odpowiedź:", "„Jeśli.”"],
})

ev7 = [[345, 728, 627, 514]]
s7 = dict(blocs=blocs([T(262), C(363, 2, 768, 680), C(504, 1, 599, 680, gras=True)], ev7), evite=ev7, textes={
    "en": ["1 - Diogenes", "Alexander the Great asked what he could do for him. Diogenes replied:", "“Stand a little out of my sun.”"],
    "tr": ["1 - Diyojen", "Büyük İskender ona ne yapabileceğini sordu. Diyojen şöyle cevap verdi:", "“Güneşimi kesme, biraz çekil.”"],
    "hu": ["1 - Diogenész", "Nagy Sándor megkérdezte, mit tehetne érte. Diogenész így felelt:", "„Állj egy kicsit odébb a napomból.”"],
    "pt-BR": ["1 - Diógenes", "Alexandre, o Grande, perguntou o que poderia fazer por ele. Diógenes respondeu:", "“Saia um pouco da frente do meu sol.”"],
    "sr": ["1 - Diogen", "Aleksandar Veliki ga je pitao šta može da učini za njega. Diogen je odgovorio:", "„Skloni mi se malo sa sunca.“"],
    "it": ["1 - Diogene", "Alessandro Magno gli chiese che cosa potesse fare per lui. Diogene rispose:", "“Spostati un po’, mi togli il sole.”"],
    "pl": ["1 - Diogenes", "Aleksander Wielki zapytał, co mógłby dla niego zrobić. Diogenes odpowiedział:", "„Odsuń się trochę, zasłaniasz mi słońce.”"],
})

ecrire("fl-002", SON, 169500, "2026-12-15", "The hardest one-sentence responses in history, ranked",
       {"titre": "son original", "url": "https://www.tiktok.com/music/son-original-7203432977001368326"},
       "Remake de son post du 15/12 (170 k). Ses 7 slides gardées, ses textes réécrits ; sa slide 5 (pub Rhetoric) devient LA slide Bovary : son texte exact, une capture de Bovary (« topics », l'écran seul, dans la langue), sa carte App Store refaite.",
       [s1, s2, s3, s4, s5, s6, s7], TITRES)
