# fl-008 : « The hardest lines spoken in history, ranked » (@fluencytok, 10/12, 146 k).
from gabarit import T, C, blocs, couverture, carte, capture, ecrire

SON = "https://www.tiktok.com/@fluencytok/photo/7717773331189091606"
TITRES = {
    "en": "The hardest lines spoken in\nhistory, ranked",
    "tr": "Tarihin en sert sözleri, sıralı",
    "hu": "A történelem legkeményebb mondatai, rangsorolva",
    "pt-BR": "As frases mais duras da história, ranqueadas",
    "sr": "Najoštrije rečenice u istoriji, rangirane",
    "it": "Le frasi più dure della storia, in classifica",
    "pl": "Najostrzejsze zdania w historii – ranking",
}

s1 = dict(blocs=[couverture(336, 226, 851, 516)], evite=[[229, 516, 622, 676]], textes={l: [t] for l, t in TITRES.items()})

ev2 = [[540, 678, 432, 564]]
s2 = dict(blocs=blocs([T(284), C(387, 4, 735, 640), C(622, 2, 652, 640, gras=True, zh=55)], ev2), evite=ev2, effacer=[[98, 660, 315, 46]], textes={
    "en": ["5 - Julius Caesar", "Whilst passing through an insignificant mountain village, Caesar's companions joked about whether people competed for power even there. Caesar replied:", "“I would rather be first here than second at Rome.”"],
    "tr": ["5 - Jül Sezar", "Önemsiz bir dağ köyünden geçerken Sezar’ın arkadaşları, orada bile iktidar kavgası olup olmadığıyla şakalaştı. Sezar şöyle dedi:", "“Roma’da ikinci olmaktansa burada birinci olurum.”"],
    "hu": ["5 - Julius Caesar", "Egy jelentéktelen hegyi falun átkelve Caesar társai azon tréfálkoztak, hogy itt is harcolnak-e a hatalomért. Caesar így felelt:", "„Inkább lennék itt az első, mint Rómában a második.”"],
    "pt-BR": ["5 - Júlio César", "Ao passar por uma aldeia insignificante, os companheiros de César brincaram se até ali disputavam o poder. César respondeu:", "“Prefiro ser o primeiro aqui a ser o segundo em Roma.”"],
    "sr": ["5 - Julije Cezar", "Prolazeći kroz beznačajno planinsko selo, Cezarovi pratioci su se šalili da li se i tu bore za vlast. Cezar je odgovorio:", "„Radije bih bio prvi ovde nego drugi u Rimu.“"],
    "it": ["5 - Giulio Cesare", "Attraversando un piccolo villaggio di montagna, i compagni di Cesare scherzavano: anche lì si lotta per il potere? Cesare rispose:", "“Preferirei essere il primo qui che il secondo a Roma.”"],
    "pl": ["5 - Juliusz Cezar", "Przejeżdżając przez małą górską wioskę, towarzysze Cezara żartowali, czy i tam walczy się o władzę. Cezar odpowiedział:", "„Wolałbym być tu pierwszym niż w Rzymie drugim.”"],
})

ev3 = [[297, 758, 675, 484]]
s3 = dict(blocs=blocs([T(300), C(388, 4, 680, 600), C(623, 2, 660, 600, gras=True)], ev3), evite=ev3, textes={
    "en": ["4 - Pyrrhus of Epirus", "When his sons asked which of them would inherit his kingdom, the legendary Greek commander reportedly responded:", "“To that one of you who keeps his sword sharper.”"],
    "tr": ["4 - Epirli Pirus", "Oğulları krallığını hangisinin miras alacağını sorduğunda, efsanevi Yunan komutanın şöyle cevap verdiği anlatılır:", "“Kılıcını en keskin tutanınıza.”"],
    "hu": ["4 - Pürrhosz, Épeirosz királya", "Amikor fiai megkérdezték, melyikük örökli a királyságát, a legendás görög hadvezér állítólag így felelt:", "„Annak közületek, aki élesebben tartja a kardját.”"],
    "pt-BR": ["4 - Pirro de Épiro", "Quando seus filhos perguntaram qual deles herdaria o reino, o lendário comandante grego teria respondido:", "“Àquele de vocês que mantiver a espada mais afiada.”"],
    "sr": ["4 - Pir Epirski", "Kada su ga sinovi pitali koji će od njih naslediti kraljevstvo, legendarni grčki vojskovođa je navodno odgovorio:", "„Onome od vas koji drži oštriji mač.“"],
    "it": ["4 - Pirro dell’Epiro", "Quando i figli gli chiesero chi di loro avrebbe ereditato il regno, il leggendario condottiero greco avrebbe risposto:", "“A quello di voi che terrà la spada più affilata.”"],
    "pl": ["4 - Pyrrus z Epiru", "Gdy synowie zapytali, który z nich odziedziczy królestwo, legendarny grecki wódz miał odpowiedzieć:", "„Temu z was, który będzie miał ostrzejszy miecz.”"],
})

ev4 = [[344, 780, 628, 462]]
s4 = dict(blocs=blocs([T(327), C(425, 4, 581, 500), C(660, 2, 555, 500, gras=True)], ev4), evite=ev4, textes={
    "en": ["3 - Diogenes", "When his friends offered to purchase his freedom from captivity, Diogenes compared himself to a lion.", "“Lions are not the slaves of those who feed them.”"],
    "tr": ["3 - Diyojen", "Dostları onu esaretten satın alıp özgürlüğüne kavuşturmayı teklif ettiğinde Diyojen kendini bir aslana benzetti.", "“Aslanlar, onları besleyenlerin kölesi değildir.”"],
    "hu": ["3 - Diogenész", "Amikor barátai felajánlották, hogy kiváltják a fogságból, Diogenész egy oroszlánhoz hasonlította magát.", "„Az oroszlánok nem rabszolgái azoknak, akik etetik őket.”"],
    "pt-BR": ["3 - Diógenes", "Quando os amigos se ofereceram para comprar sua liberdade, Diógenes se comparou a um leão.", "“Leões não são escravos de quem os alimenta.”"],
    "sr": ["3 - Diogen", "Kada su prijatelji ponudili da ga otkupe iz ropstva, Diogen se uporedio sa lavom.", "„Lavovi nisu robovi onih koji ih hrane.“"],
    "it": ["3 - Diogene", "Quando gli amici si offrirono di riscattarlo dalla prigionia, Diogene si paragonò a un leone.", "“I leoni non sono schiavi di chi li nutre.”"],
    "pl": ["3 - Diogenes", "Gdy przyjaciele zaproponowali, że wykupią go z niewoli, Diogenes porównał się do lwa.", "„Lwy nie są niewolnikami tych, którzy je karmią.”"],
})

# Sa pub (Rhetoric) devient LA slide Bovary : son texte exact (« with Bovary »), une capture de Bovary, sa carte App Store refaite.
ecran5 = [108, 399, 385, 774]
mag5, eff5 = carte(540, 599)
ev5 = [ecran5, [540, 599, 462, 169]]
s5 = dict(app=True, blocs=blocs([T(280), C(408, 3, 945, 420, x=542)], ev5, chaine=False, max_bas=589), evite=ev5,
          effacer=[[100, 391, 401, 790]] + eff5, capture=capture("04_games.jpg", ecran5), magasin=mag5, textes={
    "en": ["Get better at speaking in 30 days", "Practise speaking, improvisation and persuasion with Bovary."],
    "tr": ["30 günde daha iyi konuş", "Konuşmayı, doğaçlamayı ve ikna etmeyi Bovary ile çalış."],
    "hu": ["Beszélj jobban 30 nap alatt", "Gyakorold a beszédet, az improvizációt és a meggyőzést a Bovaryval."],
    "pt-BR": ["Fale melhor em 30 dias", "Pratique fala, improvisação e persuasão com o Bovary."],
    "sr": ["Govori bolje za 30 dana", "Vežbaj govor, improvizaciju i ubeđivanje uz Bovary."],
    "it": ["Parla meglio in 30 giorni", "Esercitati a parlare, improvvisare e persuadere con Bovary."],
    "pl": ["Mów lepiej w 30 dni", "Ćwicz mówienie, improwizację i perswazję z Bovary."],
})

ev6 = [[588, 634, 384, 608]]
s6 = dict(blocs=blocs([T(280), C(387, 6, 542, 445), C(716, 4, 568, 466, gras=True)], ev6), evite=ev6, textes={
    "en": ["2 - Harold Godwinson", "According to a medieval Norse saga, Harold was asked how much English land he would give the invading Viking king Harald Hardrada. His response?", "“Seven feet of English ground, or as much more as he may be taller than other men.”"],
    "tr": ["2 - Harold Godwinson", "Ortaçağ İskandinav destanına göre Harold’a, istilacı Viking kralı Harald Hardrada’ya ne kadar İngiliz toprağı vereceği soruldu. Cevabı?", "“Yedi ayak İngiliz toprağı ya da diğer insanlardan ne kadar uzunsa o kadar fazlası.”"],
    "hu": ["2 - Harold Godwinson", "Egy középkori skandináv saga szerint megkérdezték Haroldot, mennyi angol földet adna a betörő viking királynak, Harald Hardrádénak. A válasza?", "„Hét lábnyi angol földet, vagy annyival többet, amennyivel magasabb más embereknél.”"],
    "pt-BR": ["2 - Haroldo Godwinson", "Segundo uma saga nórdica medieval, perguntaram a Haroldo quanta terra inglesa ele daria ao rei viking invasor Haroldo Hardrada. A resposta?", "“Sete pés de terra inglesa, ou tanto mais quanto ele for mais alto que os outros homens.”"],
    "sr": ["2 - Harold Godvinson", "Prema srednjovekovnoj nordijskoj sagi, Harolda su pitali koliko engleske zemlje bi dao vikinškom kralju osvajaču Haraldu Hardradi. Njegov odgovor?", "„Sedam stopa engleske zemlje, ili onoliko više koliko je viši od drugih ljudi.“"],
    "it": ["2 - Aroldo Godwinson", "Secondo una saga norrena medievale, ad Aroldo fu chiesto quanta terra inglese avrebbe dato all’invasore vichingo, il re Harald Hardrada. La risposta?", "“Sette piedi di terra inglese, o tanto di più quanto è più alto degli altri uomini.”"],
    "pl": ["2 - Harold Godwinson", "Według średniowiecznej sagi nordyckiej Harolda zapytano, ile angielskiej ziemi odda najeźdźcy, królowi wikingów Haraldowi\u00a0Hardradzie. Jego odpowiedź?", "„Siedem stóp angielskiej ziemi, albo tyle więcej, o ile jest wyższy od innych ludzi.”"],
})

ev7 = [[191, 793, 781, 449]]
s7 = dict(blocs=blocs([T(252), C(360, 3, 869, 790), C(548, 1, 552, 790, gras=True)], ev7), evite=ev7, textes={
    "en": ["1 - Alexander the Great", "Before facing the Persian army at Gaugamela, Alexander was advised to take advantage of the darkness. He reportedly refused.", "“I do not steal my victory.”"],
    "tr": ["1 - Büyük İskender", "Gaugamela’da Pers ordusuyla karşılaşmadan önce İskender’e karanlıktan yararlanması tavsiye edildi. Bunu reddettiği anlatılır.", "“Ben zaferimi çalmam.”"],
    "hu": ["1 - Nagy Sándor", "Mielőtt Gaugamelánál szembeszállt a perzsa sereggel, azt tanácsolták Sándornak, hogy használja ki a sötétséget. Állítólag visszautasította.", "„Én nem lopom el a győzelmemet.”"],
    "pt-BR": ["1 - Alexandre, o Grande", "Antes de enfrentar o exército persa em Gaugamela, Alexandre foi aconselhado a aproveitar a escuridão. Ele teria recusado.", "“Eu não roubo a minha vitória.”"],
    "sr": ["1 - Aleksandar Veliki", "Pre nego što se suočio sa persijskom vojskom kod Gaugamele, Aleksandru su savetovali da iskoristi mrak. Navodno je odbio.", "„Ja ne kradem svoju pobedu.“"],
    "it": ["1 - Alessandro Magno", "Prima di affrontare l’esercito persiano a Gaugamela, ad Alessandro fu consigliato di approfittare dell’oscurità. Si dice che rifiutò.", "“Io non rubo la mia vittoria.”"],
    "pl": ["1 - Aleksander Wielki", "Przed starciem z armią perską pod Gaugamelą doradzano Aleksandrowi, by wykorzystał ciemność. Podobno odmówił.", "„Nie kradnę swojego zwycięstwa.”"],
})

ecrire("fl-008", SON, 146000, "2026-12-10", "The hardest lines spoken in history, ranked",
       {"titre": "son original", "url": "https://www.tiktok.com/music/son-original-7203432977001368326"},
       "Remake de son post du 10/12 (146 k). Ses 7 slides gardées, ses textes réécrits ; sa slide 5 (pub Rhetoric) devient LA slide Bovary : son texte exact (« with Bovary »), une capture de Bovary (« games », l'écran seul, dans la langue), sa carte App Store refaite.",
       [s1, s2, s3, s4, s5, s6, s7], TITRES)
