# fl-013 : « The hardest lines spoken in history, ranked » (@fluencytok, 10/12, 80 k ; l'autre version : Xiang Yu, Diogène, Khalid, Taizong).
from gabarit import T, C, blocs, couverture, carte, capture, ecrire

SON = "https://www.tiktok.com/@fluencytok/photo/7717763997109439766"
TITRES = {
    "en": "The hardest lines spoken in\nhistory, ranked",
    "tr": "Tarihin en sert sözleri, sıralı",
    "hu": "A történelem legkeményebb mondatai, rangsorolva",
    "pt-BR": "As frases mais duras da história, ranqueadas",
    "sr": "Najoštrije rečenice u istoriji, rangirane",
    "it": "Le frasi più dure della storia, in classifica",
    "pl": "Najostrzejsze zdania w historii – ranking",
}

s1 = dict(blocs=[couverture(286, 226, 851, 450)], evite=[[229, 450, 622, 676]], textes={l: [t] for l, t in TITRES.items()})

# Sa ligne « collapsed around him in 202 » passe à 11 px de son image : la marge d'évitement part de son bord + 13.
ev2 = [[588, 544, 403, 698]]
s2 = dict(blocs=blocs([T(284), C(387, 5, 560, 465), C(669, 3, 531, 455, gras=True)], ev2), evite=ev2, textes={
    "en": ["5 - Xiang Yu", "The Chinese warlord\nreportedly composed these\nwords as his empire\ncollapsed around him in 202\nBC.", "“My strength uprooted\nmountains, my spirit\novermastered the world.”"],
    "tr": ["5 - Xiang Yu", "Çinli savaş lordunun, imparatorluğu MÖ\u00a0202’de etrafında çökerken bu sözleri yazdığı anlatılır:", "“Gücüm dağları yerinden söktü, ruhum dünyaya hükmetti.”"],
    "hu": ["5 - Xiang Yu", "A kínai hadúr állítólag akkor írta e sorokat, amikor i.\u00a0e.\u00a0202-ben összeomlott a birodalma:", "„Erőm hegyeket tépett ki, szellemem a világ fölé emelkedett.”"],
    "pt-BR": ["5 - Xiang Yu", "O senhor da guerra chinês teria escrito estas palavras enquanto seu império desabava, em 202\u00a0a.C.:", "“Minha força arrancava montanhas, meu espírito dominava o mundo.”"],
    "sr": ["5 - Sjang Ju", "Kineski vojskovođa je navodno napisao ove reči dok mu se carstvo rušilo 202.\u00a0godine pre nove ere:", "„Snaga mi je čupala planine, duh mi je nadvisivao svet.“"],
    "it": ["5 - Xiang Yu", "Il signore della guerra cinese avrebbe composto queste parole mentre il suo impero crollava, nel 202\u00a0a.C.:", "“La mia forza sradicava montagne, il mio spirito dominava il mondo.”"],
    "pl": ["5 - Xiang Yu", "Chiński wódz miał ułożyć te słowa, gdy w 202\u00a0r.\u00a0p.n.e. jego imperium rozpadało się wokół niego:", "„Moja siła wyrywała góry, mój duch przewyższał świat.”"],
})

ev3 = [[345, 736, 627, 506]]
s3 = dict(blocs=blocs([T(300), C(388, 5, 743, 645), C(670, 1, 631, 645, gras=True)], ev3), evite=ev3, textes={
    "en": ["4 - Diogenes", "Alexander the Great once asked\nDiogenes whether he feared him.\nDiogenes asked whether Alexander\nconsidered himself a good or bad thing.\nAlexander answered good.", "“Who then fears what is good?”"],
    "tr": ["4 - Diyojen", "Büyük İskender bir gün Diyojen’e ondan korkup korkmadığını sordu. Diyojen, İskender’in kendini iyi mi kötü mü saydığını sordu. İskender “iyi” dedi.", "“O hâlde iyi olandan kim korkar?”"],
    "hu": ["4 - Diogenész", "Nagy Sándor egyszer megkérdezte Diogenészt, fél-e tőle. Diogenész visszakérdezett: jónak vagy rossznak tartja-e magát. Sándor azt felelte: jónak.", "„Akkor ki félne attól, ami jó?”"],
    "pt-BR": ["4 - Diógenes", "Alexandre, o Grande, certa vez perguntou a Diógenes se ele o temia. Diógenes quis saber se Alexandre se considerava algo bom ou ruim. Alexandre respondeu: bom.", "“Então quem teme o que é bom?”"],
    "sr": ["4 - Diogen", "Aleksandar Veliki je jednom pitao Diogena da li ga se boji. Diogen je pitao da li sebe smatra nečim dobrim ili lošim. Aleksandar je odgovorio: dobrim.", "„Ko se onda boji onoga što je dobro?“"],
    "it": ["4 - Diogene", "Alessandro Magno chiese una volta a Diogene se avesse paura di lui. Diogene gli chiese se si considerasse un bene o un male. Alessandro rispose: un bene.", "“E chi teme ciò che è buono?”"],
    "pl": ["4 - Diogenes", "Aleksander Wielki zapytał kiedyś Diogenesa, czy się go boi. Diogenes zapytał, czy Aleksander uważa się za coś dobrego, czy złego. Ten odparł: dobrego.", "„Któż więc boi się tego, co dobre?”"],
})

ev4 = [[521, 791, 452, 451]]
s4 = dict(blocs=blocs([T(327), C(425, 5, 606, 525), C(707, 2, 625, 560, gras=True, zh=91)], ev4), evite=ev4, textes={
    "en": ["3 - Khalid ibn al-Walid", "After surviving countless\nbattles, the commander known\nas the Sword of Allah found\nhimself dying of illness. His\nreported words:", "“Yet, here I am, I die on my bed\njust as the camel dies!”"],
    "tr": ["3 - Halid bin Velid", "Sayısız savaştan sağ çıkan “Allah’ın Kılıcı” lakaplı komutan, hastalıktan ölüyordu. Son sözleri:", "“İşte yatağımda ölüyorum, tıpkı bir deve gibi!”"],
    "hu": ["3 - Hálid ibn al-Valíd", "Számtalan csata után az „Allah kardjaként” ismert hadvezér betegségben haldoklott. Szavai:", "„És íme, ágyamban halok meg, ahogy a teve!”"],
    "pt-BR": ["3 - Khalid ibn al-Walid", "Depois de incontáveis batalhas, o comandante chamado Espada de Alá morria de doença. Suas palavras:", "“E aqui estou, morrendo na cama como um camelo!”"],
    "sr": ["3 - Halid ibn el-Velid", "Posle bezbroj bitaka, vojskovođa zvan Alahov mač umirao je od bolesti. Njegove reči:", "„Evo me, umirem u krevetu kao kamila!“"],
    "it": ["3 - Khalid ibn al-Walid", "Dopo innumerevoli battaglie, il comandante detto Spada di Allah stava morendo di malattia. Le sue parole:", "“Eccomi qui, muoio nel mio letto come un cammello!”"],
    "pl": ["3 - Chalid ibn al-Walid", "Po niezliczonych bitwach dowódca zwany Mieczem Allaha umierał na chorobę. Jego słowa:", "„A jednak umieram w łóżku, jak wielbłąd!”"],
})

# Sa pub (Rhetoric) devient LA slide Bovary : son texte exact (« with Bovary »), une capture de Bovary, sa carte App Store refaite.
ecran5 = [569, 469, 385, 773]
mag5, eff5 = carte(78, 528, h=168)
ev5 = [ecran5, [78, 528, 462, 168]]
s5 = dict(app=True, blocs=blocs([T(280), C(372, 3, 513, 430)], ev5, chaine=False, max_bas=518), evite=ev5,
          effacer=[[561, 461, 401, 789]] + eff5, capture=capture("07_topics.jpg", ecran5), magasin=mag5, textes={
    "en": ["Learn to speak like you mean it", "Practise speaking, improvisation and persuasion with Bovary."],
    "tr": ["İnanarak konuşmayı öğren", "Konuşmayı, doğaçlamayı ve ikna etmeyi Bovary ile çalış."],
    "hu": ["Tanulj meg meggyőződéssel beszélni", "Gyakorold a beszédet, az improvizációt és a meggyőzést a Bovaryval."],
    "pt-BR": ["Aprenda a falar com convicção", "Pratique fala, improvisação e persuasão com o Bovary."],
    "sr": ["Nauči da govoriš s uverenjem", "Vežbaj govor, improvizaciju i ubeđivanje uz Bovary."],
    "it": ["Impara a parlare con convinzione", "Esercitati a parlare, improvvisare e persuadere con Bovary."],
    "pl": ["Naucz się mówić z przekonaniem", "Ćwicz mówienie, improwizację i perswazję z Bovary."],
})

ev6 = [[303, 764, 669, 478]]
s6 = dict(blocs=blocs([T(280), C(387, 3, 731, 665), C(575, 4, 743, 660, gras=True)], ev6), evite=ev6, textes={
    "en": ["2 - Alexander the Great", "When the Persian king Darius III wrote\nto Alexander proposing peace between\nthem as equals, Alexander replied:", "“When next you write to me, however,\naddress me not as an equal, but as\nlord of Asia and of all that belongs to\nyou.”"],
    "tr": ["2 - Büyük İskender", "Pers kralı III.\u00a0Darius, İskender’e eşit şartlarda barış önerdiğinde İskender şöyle cevap verdi:", "“Bana bir daha yazdığında eşitin gibi değil, Asya’nın ve sana ait her şeyin efendisi gibi hitap et.”"],
    "hu": ["2 - Nagy Sándor", "Amikor III.\u00a0Dareiosz perzsa király egyenrangú félként békét ajánlott Sándornak, Sándor így felelt:", "„Ha legközelebb írsz, ne egyenrangúként szólíts meg, hanem Ázsia és minden vagyonod uraként.”"],
    "pt-BR": ["2 - Alexandre, o Grande", "Quando o rei persa Dario III escreveu a Alexandre propondo paz entre iguais, Alexandre respondeu:", "“Da próxima vez que me escrever, não me trate como igual, mas como senhor da Ásia e de tudo o que é seu.”"],
    "sr": ["2 - Aleksandar Veliki", "Kada je persijski kralj Darije III predložio Aleksandru mir kao među jednakima, Aleksandar je odgovorio:", "„Kad mi sledeći put pišeš, ne obraćaj mi se kao sebi ravnom, već kao gospodaru Azije i svega što je tvoje.“"],
    "it": ["2 - Alessandro Magno", "Quando il re persiano Dario III scrisse ad Alessandro proponendo una pace tra pari, Alessandro rispose:", "“La prossima volta non scrivermi come a un pari, ma come al signore dell’Asia e di tutto ciò che possiedi.”"],
    "pl": ["2 - Aleksander Wielki", "Gdy perski król Dariusz III zaproponował Aleksandrowi pokój jak równy z równym, Aleksander odpowiedział:", "„Gdy znów napiszesz, nie zwracaj się do mnie jak do równego, lecz jak do pana Azji i wszystkiego, co twoje.”"],
})

ev7 = [[470, 634, 502, 608]]
s7 = dict(blocs=blocs([T(252), C(360, 3, 895, 830), C(548, 2, 891, 830, gras=True, zh=46)], ev7), evite=ev7, effacer=[[98, 585, 345, 48]], textes={
    "en": ["1 - Emperor Taizong", "After losing his most outspoken adviser, the\nemperor of China reflected on the importance of\nhaving someone who challenged him.", "“With a man as a mirror, one can see one's own\nrights and wrongs.”"],
    "tr": ["1 - İmparator Taizong", "En açık sözlü danışmanını kaybettikten sonra Çin imparatoru, kendisine karşı çıkan birinin önemini düşündü.", "“İnsanı ayna yapan, kendi doğrusunu ve yanlışını görür.”"],
    "hu": ["1 - Taj-cung császár", "Legszókimondóbb tanácsadója halála után a kínai császár arról elmélkedett, milyen fontos, hogy valaki ellentmondjon neki.", "„Ha egy ember a tükröd, látod a saját jóidat és hibáidat.”"],
    "pt-BR": ["1 - Imperador Taizong", "Depois de perder seu conselheiro mais franco, o imperador da China refletiu sobre a importância de ter alguém que o contestasse.", "“Com um homem como espelho, vemos nossos acertos e erros.”"],
    "sr": ["1 - Car Taidzung", "Pošto je izgubio najotvorenijeg savetnika, kineski car je razmišljao o tome koliko je važno imati nekoga ko mu se suprotstavlja.", "„Kad ti je čovek ogledalo, vidiš svoja dobra i loša dela.“"],
    "it": ["1 - L’imperatore Taizong", "Perso il consigliere più schietto, l’imperatore cinese rifletté su quanto conti chi ti contraddice.", "“Con un uomo per specchio, vedi i tuoi meriti e i tuoi torti.”"],
    "pl": ["1 - Cesarz Taizong", "Po stracie najszczerszego doradcy cesarz Chin rozmyślał, jak ważny jest ktoś, kto się sprzeciwia.", "„Mając człowieka za zwierciadło, widzi się własne racje i błędy.”"],
})

ecrire("fl-013", SON, 79800, "2026-12-10", "The hardest lines spoken in history, ranked",
       {"titre": "son original", "url": "https://www.tiktok.com/music/son-original-7203432977001368326"},
       "Remake de son post du 10/12 (80 k), l'autre version de « The hardest lines spoken in history » (Xiang Yu, Diogène, Khalid ibn al-Walid, Alexandre, Taizong). Ses 7 slides gardées, ses textes réécrits ; sa slide 5 (pub Rhetoric) devient LA slide Bovary : son texte exact (« with Bovary »), une capture de Bovary (« topics »), sa carte App Store refaite.",
       [s1, s2, s3, s4, s5, s6, s7], TITRES)
