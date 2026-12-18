# Génère posts/gj-004.json : le remake de « 5 niche things that make you
# instantly likeable » (@growthwithjohn2, 142,7 k, 7714797593963810062) ; sa
# slide de pub (la 5e, « 4.don't scroll while you wait for friends » et son app
# blocker) devient la slide Bovary « 4.say a real hello », avec
# l'écran d'un mot de Bovary dans le cadre (haut et étroit) de sa capture.
#   python3 posts/gen-gj-004.py
from gj_commun import ecrire_post

POST = "7714797593963810062"

COUV = {
    "en": ("5 niche things that make you instantly likeable", "(as someone who used to overthink every hello)"),
    "tr": ("seni anında sevilen biri yapan 5 niş şey", "(her merhabayı fazla düşünen biri olarak)"),
    "hu": ("5 apróság, amitől azonnal szerethető leszel", "(valakiként, aki régen minden köszönést túlgondolt)"),
    "pt-BR": ("5 coisas de nicho que te deixam simpático na hora", "(de alguém que pensava demais em cada oi)"),
    "sr": ("5 sitnica zbog kojih si odmah simpatičan", "(kao neko ko je previše razmišljao o svakom zdravo)"),
    "it": ("5 cose di nicchia che ti rendono subito simpatico", "(da uno che ci pensava troppo prima di ogni ciao)"),
    "pl": ("5 drobiazgów, dzięki którym od razu cię lubią", "(jako ktoś, kto za bardzo analizował każde cześć)"),
}
S = {}
S[2] = {
    "en": ("1.notice who's gone quiet", "the friend who hasn't said much tonight, the new person at the edge of the group. i used to be so busy worrying about myself i never saw them. a quiet \"you alright?\" makes people feel _looked after_."),
    "tr": ("1.kimin sessizleştiğini fark et", "bu akşam pek konuşmayan arkadaş, grubun kenarındaki yeni kişi. eskiden kendimi dert etmekten onları hiç görmezdim. sessizce sorulan bir \"iyi misin?\" insanlara _önemsendiklerini_ hissettirir."),
    "hu": ("1.vedd észre, ki csendesedett el", "a barát, aki ma este alig szólt, az új ember a társaság szélén. régen annyira magammal voltam elfoglalva, hogy észre sem vettem őket. egy halk „minden oké?” után az emberek úgy érzik, _törődnek velük_."),
    "pt-BR": ("1.repare em quem ficou quieto", "o amigo que quase não falou hoje, a pessoa nova no canto do grupo. eu vivia tão preocupado comigo que nunca via essas pessoas. um \"tá tudo bem?\" baixinho faz a pessoa se sentir _cuidada_."),
    "sr": ("1.primeti ko je utihnuo", "drug koji večeras skoro ništa nije rekao, nova osoba na ivici društva. toliko sam bio zauzet brigom o sebi da ih nikad nisam video. tiho „jesi li dobro?” učini da se ljudi osećaju _zbrinuto_."),
    "it": ("1.nota chi è diventato silenzioso", "l'amico che stasera ha parlato poco, la persona nuova ai margini del gruppo. ero così preso da me stesso che non li vedevo mai. un \"tutto bene?\" detto piano fa sentire le persone _considerate_."),
    "pl": ("1.zauważ, kto ucichł", "znajomy, który dziś prawie nic nie mówi, nowa osoba na skraju grupy. tak bardzo martwiłem się o siebie, że w ogóle ich nie widziałem. ciche „wszystko okej?” sprawia, że ludzie czują się _zaopiekowani_."),
}
S[3] = {
    "en": ("2.share the credit", "say \"we\" when it went well and \"i\" when it didn't. i used to take every compliment for the group project as mine. people like the ones who make them _look good_."),
    "tr": ("2.başarıyı paylaş", "iyi gittiğinde \"biz\", gitmediğinde \"ben\" de. eskiden grup projesine gelen her iltifatı kendime mal ederdim. insanlar onları _iyi gösterenleri_ sever."),
    "hu": ("2.oszd meg az elismerést", "mondd, hogy „mi”, ha jól sikerült, és „én”, ha nem. régen a csoportmunkáért kapott minden dicséretet magamnak tartottam meg. az emberek azokat kedvelik, akik mellett _jól néznek ki_."),
    "pt-BR": ("2.divida o mérito", "diga \"nós\" quando deu certo e \"eu\" quando não deu. eu pegava todo elogio do trabalho em grupo pra mim. as pessoas gostam de quem faz elas _ficarem bem na fita_."),
    "sr": ("2.podeli zasluge", "reci „mi” kad je dobro prošlo i „ja” kad nije. svaki kompliment za grupni projekat uzimao sam kao svoj. ljudi vole one zbog kojih _izgledaju dobro_."),
    "it": ("2.condividi il merito", "di' \"noi\" quando è andata bene e \"io\" quando no. mi prendevo ogni complimento per il progetto di gruppo. la gente ama chi la fa _fare bella figura_."),
    "pl": ("2.dziel się zasługami", "mów „my”, kiedy poszło dobrze, i „ja”, kiedy nie. każdy komplement za projekt grupowy brałem do siebie. ludzie lubią tych, przy których _dobrze wypadają_."),
}
S[4] = {
    "en": ("3.be curious, not impressive", "you don't need the best story at the table. i used to top everyone's story with a bigger one and wondered why it felt like a competition. asking about theirs is what makes people _leave liking you_."),
    "tr": ("3.etkileyici değil, meraklı ol", "masadaki en iyi hikâyeye ihtiyacın yok. eskiden herkesin hikâyesini daha büyüğüyle ezer, neden yarışma gibi hissettirdiğini merak ederdim. onlarınkini sormak, insanların _senden hoşlanarak ayrılmasını_ sağlar."),
    "hu": ("3.légy kíváncsi, ne lenyűgöző", "nem kell, hogy nálad legyen a legjobb sztori az asztalnál. régen mindenki történetét túllicitáltam egy nagyobbal, és nem értettem, miért érződik versenynek. ha az övékről kérdezel, úgy _mennek el, hogy kedvelnek_."),
    "pt-BR": ("3.seja curioso, não impressionante", "você não precisa da melhor história da mesa. eu sempre superava a história dos outros com uma maior e não entendia por que parecia uma competição. perguntar sobre a deles é o que faz as pessoas _saírem gostando de você_."),
    "sr": ("3.budi radoznao, ne impresivan", "ne treba ti najbolja priča za stolom. svačiju priču sam nadmašivao većom i pitao se zašto sve liči na takmičenje. kad pitaš za njihovu, ljudi _odu i vole te_."),
    "it": ("3.sii curioso, non impressionante", "non ti serve la storia migliore del tavolo. superavo la storia di tutti con una più grande e mi chiedevo perché sembrasse una gara. chiedere della loro è ciò che fa sì che la gente _ti trovi simpatico_."),
    "pl": ("3.bądź ciekawy, nie imponujący", "nie potrzebujesz najlepszej historii przy stole. przebijałem każdą historię większą i dziwiłem się, czemu to przypomina zawody. pytanie o ich historie sprawia, że ludzie _wychodzą, lubiąc cię_."),
}
# LA slide Bovary : sa slide de pub (son app blocker), dans sa voix.
S[5] = {
    "en": ("4.say a real hello", "the first ten seconds when a friend walks in set the whole mood. i used to mumble \"hey\" without looking up, and they'd have to _tap my shoulder_.\n\npro tip: learn one new word a day with bovary. now i always have something warm to say the second they walk in."),
    "tr": ("4.gerçek bir merhaba de", "bir arkadaş içeri girdiğinde ilk on saniye tüm havayı belirler. eskiden başımı kaldırmadan \"selam\" diye mırıldanırdım ve _omzuma dokunmak_ zorunda kalırlardı.\n\nküçük bir tavsiye: bovary ile her gün yeni bir kelime öğren. artık içeri girdikleri an söyleyecek sıcak bir şeyim hep var."),
    "hu": ("4.köszönj rendesen", "amikor egy barátod belép, az első tíz másodperc adja meg az egész hangulatot. régen fel sem nézve motyogtam egy „szia”-t, és _meg kellett böknie a vállam_.\n\ntipp: tanulj minden nap egy új szót a bovaryval. most mindig van valami kedves mondanivalóm, amint belépnek."),
    "pt-BR": ("4.dê um oi de verdade", "os primeiros dez segundos quando um amigo chega definem o clima todo. eu murmurava um \"oi\" sem levantar o olhar, e eles tinham que _cutucar meu ombro_.\n\ndica: aprenda uma palavra nova por dia com o bovary. agora sempre tenho algo caloroso pra dizer assim que eles chegam."),
    "sr": ("4.reci pravo zdravo", "prvih deset sekundi kad prijatelj uđe određuje celu atmosferu. mrmljao sam „ćao” ne podižući pogled, i morali su da me _tapšu po ramenu_.\n\nsavet: uči jednu novu reč dnevno uz bovary. sad uvek imam nešto toplo da kažem čim uđu."),
    "it": ("4.saluta davvero", "i primi dieci secondi in cui arriva un amico decidono l'atmosfera. borbottavo \"ciao\" senza alzare lo sguardo, e dovevano _toccarmi la spalla_.\n\nconsiglio: impara una parola nuova al giorno con bovary. ora ho sempre qualcosa di caloroso da dire appena entrano."),
    "pl": ("4.przywitaj się naprawdę", "pierwsze dziesięć sekund, kiedy wchodzi przyjaciel, ustawia cały nastrój. mruczałem „hej”, nie podnosząc wzroku, i musieli _stukać mnie w ramię_.\n\nrada: ucz się jednego nowego słowa dziennie z bovary. teraz zawsze mam coś ciepłego do powiedzenia, gdy tylko wchodzą."),
}
S[6] = {
    "en": ("5.keep the small promises", "if you said you'd send the link, send it. i used to say \"i'll let you know\" and never did. people like you for the little things you _actually do_."),
    "tr": ("5.küçük sözlerini tut", "linki göndereceğini söylediysen gönder. eskiden \"sana haber veririm\" der, hiç vermezdim. insanlar seni _gerçekten yaptığın_ küçük şeyler için sever."),
    "hu": ("5.tartsd be a kis ígéreteket", "ha mondtad, hogy elküldöd a linket, küldd el. régen azt mondtam, „majd szólok”, és sosem szóltam. az emberek azokért az apróságokért kedvelnek, amiket _tényleg megteszel_."),
    "pt-BR": ("5.cumpra as pequenas promessas", "se disse que ia mandar o link, mande. eu dizia \"depois te falo\" e nunca falava. as pessoas gostam de você pelas coisinhas que você _realmente faz_."),
    "sr": ("5.drži mala obećanja", "ako si rekao da ćeš poslati link, pošalji ga. govorio sam „javiću ti” i nikad nisam. ljudi te vole zbog sitnica koje _stvarno uradiš_."),
    "it": ("5.mantieni le piccole promesse", "se hai detto che mandavi il link, mandalo. dicevo \"ti faccio sapere\" e non lo facevo mai. la gente ti apprezza per le piccole cose che _fai davvero_."),
    "pl": ("5.dotrzymuj małych obietnic", "jeśli mówiłeś, że wyślesz link, wyślij. mówiłem „dam znać” i nigdy nie dawałem. ludzie lubią cię za drobiazgi, które _naprawdę robisz_."),
}
LEGENDES = {
    "en": "#socialskills #selfimprovement #confidence",
    "tr": "#sosyalbeceriler #kişiselgelişim #özgüven",
    "hu": "#szociáliskészségek #önfejlesztés #magabiztosság",
    "pt-BR": "#habilidadessociais #autodesenvolvimento #confiança",
    "sr": "#socijalneveštine #samorazvoj #samopouzdanje",
    "it": "#abilitàsociali #crescitapersonale #autostima",
    "pl": "#umiejętnościspołeczne #samorozwój #pewnośćsiebie",
}
MISE = {
    1: ([492, 588, 480, 359], 570, 3, 65),
    2: ([108, 484, 444, 332], 465, 2, 66),
    3: ([108, 511, 444, 329], 491, 2, 66),
    4: ([107, 484, 445, 332], 465, 2, 66),
    5: ([617, 397, 355, 700], 377, 3, 66, "03_word-detail.jpg"),
    6: ([528, 538, 444, 329], 519, 2, 65),
}
ecrire_post(
    "gj-004", POST, 142700, "2026-12-02", COUV, S, LEGENDES,
    {"titre": "original sound", "url": "https://www.tiktok.com/music/original-sound-7669527290321767181"},
    MISE,
    "Son 142,7 k. Ses 6 slides et ses photos gardées, ses textes dans les 7 langues ; sa slide de pub (« 4.don't scroll while you wait for friends », son app blocker et sa capture) devient la slide Bovary « 4.say a real hello », dans sa voix, avec l'écran d'un mot de Bovary dans la langue dans le cadre de sa capture.",
)
