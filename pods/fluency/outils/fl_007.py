# fl-007 : « How to debate against an idiot » (@fluencytok, 13/12, 82 k).
from gabarit import T, C, blocs, couverture, carte, capture, ecrire

SON = "https://www.tiktok.com/@fluencytok/photo/7718830158404144406"
TITRES = {
    "en": "How to debate against an idiot",
    "tr": "Bir aptalla nasıl tartışılır",
    "hu": "Hogyan vitázz egy idiótával",
    "pt-BR": "Como debater com um idiota",
    "sr": "Kako da debatuješ sa idiotom",
    "it": "Come discutere con un idiota",
    "pl": "Jak dyskutować z idiotą",
}

s1 = dict(blocs=[couverture(349, 197, 887, 457, n=1)], evite=[[143, 457, 794, 556]], textes={l: [t] for l, t in TITRES.items()})

ev2 = [[249, 704, 725, 408]]
s2 = dict(blocs=blocs([T(262), C(363, 6, 680, 585)], ev2), evite=ev2, textes={
    "en": ["5 - Make them define their position", "Most people are far more confident in their opinions than they are capable of explaining them. Simply ask: “What exactly do you mean by that?” Let them discover the holes in their own argument."],
    "tr": ["5 - Pozisyonlarını tanımlamalarını iste", "Çoğu insan fikirlerinden, onları açıklayabildiğinden çok daha emindir. Sadece şunu sor: “Bununla tam olarak ne demek istiyorsun?” Argümanlarındaki boşlukları kendileri keşfetsin."],
    "hu": ["5 - Mondasd ki velük az álláspontjukat", "A legtöbben sokkal biztosabbak a véleményükben, mint amennyire meg tudják magyarázni. Csak kérdezd meg: „Pontosan mire gondolsz?” Hadd fedezzék fel maguk az érvelésük hézagait."],
    "pt-BR": ["5 - Faça-os definir sua posição", "A maioria das pessoas tem muito mais certeza das próprias opiniões do que capacidade de explicá-las. Basta perguntar: “O que exatamente você quer dizer com isso?” Deixe que descubram os furos do próprio argumento."],
    "sr": ["5 - Neka definišu svoj stav", "Većina ljudi je mnogo sigurnija u svoje mišljenje nego što ume da ga objasni. Samo pitaj: „Šta tačno time misliš?“ Neka sami otkriju rupe u svom argumentu."],
    "it": ["5 - Falli definire la loro posizione", "La maggior parte delle persone è molto più sicura delle proprie opinioni di quanto sia capace di spiegarle. Chiedi soltanto: “Che cosa intendi esattamente?” Lascia che scoprano da soli i buchi del loro ragionamento."],
    "pl": ["5 - Niech określą swoje stanowisko", "Większość ludzi jest dużo bardziej pewna swoich opinii, niż potrafi je wyjaśnić. Po prostu zapytaj: „Co dokładnie masz na myśli?” Niech sami odkryją dziury we własnym argumencie."],
})

ev3 = [[317, 776, 655, 419]]
s3 = dict(blocs=blocs([T(233, 2), C(394, 4, 865, 770)], ev3), evite=ev3, textes={
    "en": ["4 - Never defend a position you\ndidn't take", "“You think university is overrated? So you want everyone to be uneducated?” This is called a straw man fallacy. Respond with: “Would you like to argue against what I actually said?"],
    "tr": ["4 - Almadığın bir pozisyonu asla savunma", "“Üniversitenin abartıldığını mı düşünüyorsun? Yani herkesin eğitimsiz olmasını mı istiyorsun?” Buna saman adam safsatası denir. Şöyle cevap ver: “Gerçekten söylediğim şeye karşı mı tartışmak istersin?”"],
    "hu": ["4 - Soha ne védj olyan álláspontot, amit nem foglaltál el", "„Szerinted túlértékelik az egyetemet? Szóval azt akarod, hogy mindenki tanulatlan legyen?” Ezt szalmabáb-érvelésnek hívják. Így felelj: „Nem azzal vitatkoznál, amit valóban mondtam?”"],
    "pt-BR": ["4 - Nunca defenda uma posição que você não assumiu", "“Você acha que a faculdade é superestimada? Então quer que todo mundo seja ignorante?” Isso se chama falácia do espantalho. Responda: “Que tal discutir o que eu realmente disse?”"],
    "sr": ["4 - Nikad ne brani stav koji nisi zauzeo", "„Misliš da je fakultet precenjen? Znači hoćeš da svi budu neobrazovani?“ To se zove argument slamnatog čoveka. Odgovori: „Da li bi raspravljao o onome što sam zaista rekao?“"],
    "it": ["4 - Non difendere mai una posizione che non hai preso", "“Pensi che l’università sia sopravvalutata? Quindi vuoi che tutti siano ignoranti?” Si chiama fallacia dell’uomo di paglia. Rispondi: “Vuoi discutere di quello che ho detto davvero?”"],
    "pl": ["4 - Nie broń stanowiska, którego nie zająłeś", "„Uważasz, że studia są przereklamowane? Czyli chcesz, żeby wszyscy byli niewykształceni?” To argument chochoła. Odpowiedz: „Może podyskutujesz z tym, co naprawdę powiedziałem?”"],
})

ev4 = [[432, 688, 540, 535]]
s4 = dict(blocs=blocs([T(269, 2), C(417, 4, 801, 720)], ev4), evite=ev4, textes={
    "en": ["3 - Make them establish a condition\nfor defeat", "Before presenting your evidence, ask:\n“What would it take to change your mind?”\nIf their answer is nothing, you've just saved yourself 30 minutes."],
    "tr": ["3 - Yenilgi koşulunu belirlemelerini iste", "Kanıtlarını sunmadan önce sor:\n“Fikrini değiştirmek için ne gerekir?”\nCevap “hiçbir şey” ise, kendine 30 dakika kazandırdın."],
    "hu": ["3 - Mondasd ki velük, mi győzné meg őket", "Mielőtt előhozod a bizonyítékaidat, kérdezd meg:\n„Mi kellene ahhoz, hogy meggondold magad?”\nHa a válasz: semmi, megspóroltál 30 percet."],
    "pt-BR": ["3 - Faça-os definir o que os faria mudar de ideia", "Antes de apresentar suas provas, pergunte:\n“O que faria você mudar de ideia?”\nSe a resposta for nada, você acabou de economizar 30 minutos."],
    "sr": ["3 - Neka odrede uslov za poraz", "Pre nego što izneseš dokaze, pitaj:\n„Šta bi moralo da se desi da promeniš mišljenje?“\nAko je odgovor ništa, upravo si uštedeo 30 minuta."],
    "it": ["3 - Fagli stabilire una condizione di sconfitta", "Prima di presentare le tue prove, chiedi:\n“Cosa servirebbe per farti cambiare idea?”\nSe la risposta è niente, ti sei appena risparmiato 30 minuti."],
    "pl": ["3 - Niech określą warunek porażki", "Zanim przedstawisz dowody, zapytaj:\n„Co musiałoby się stać, żebyś zmienił zdanie?”\nJeśli odpowiedź brzmi „nic”, właśnie oszczędziłeś sobie 30 minut."],
})

# Sa pub (Rhetoric) devient LA slide Bovary : son texte exact, une capture de Bovary, sa carte App Store refaite.
ecran5 = [108, 426, 385, 777]
mag5, eff5 = carte(510, 621)
ev5 = [ecran5, [510, 621, 462, 169]]
s5 = dict(app=True, blocs=blocs([T(324), C(417, 3, 943, 440, x=510)], ev5, chaine=False, max_bas=611), evite=ev5,
          effacer=[[100, 418, 401, 793]] + eff5, capture=capture("07_topics.jpg", ecran5), magasin=mag5, textes={
    "en": ["Learn to debate like a pro", "learn how to debate, think on your feet, and persuade people"],
    "tr": ["Bir profesyonel gibi tartışmayı öğren", "tartışmayı, anında düşünmeyi ve insanları ikna etmeyi öğren"],
    "hu": ["Tanulj meg profi módon vitázni", "tanulj meg vitázni, gyorsan gondolkodni és meggyőzni az embereket"],
    "pt-BR": ["Aprenda a debater como um pro", "aprenda a debater, a pensar rápido e a persuadir as pessoas"],
    "sr": ["Nauči da debatuješ kao profesionalac", "nauči da debatuješ, brzo razmišljaš i ubeđuješ ljude"],
    "it": ["Impara a dibattere come un pro", "impara a dibattere, a pensare in fretta e a persuadere le persone"],
    "pl": ["Naucz się debatować jak zawodowiec", "naucz się debatować, myśleć na bieżąco i przekonywać ludzi"],
})

ev6 = [[406, 630, 566, 557]]
s6 = dict(blocs=blocs([T(247), C(340, 4, 814, 715)], ev6), evite=ev6, textes={
    "en": ["2 - Recognise their logical fallacies", "The moment someone starts attacking your character instead of your argument, they've changed the subject. Learn to recognise these tactics before responding."],
    "tr": ["2 - Mantık hatalarını fark et", "Biri argümanın yerine karakterine saldırmaya başladığı anda konuyu değiştirmiş olur. Cevap vermeden önce bu taktikleri tanımayı öğren."],
    "hu": ["2 - Ismerd fel a logikai hibáikat", "Amint valaki az érvelésed helyett a személyedet kezdi támadni, témát váltott. Tanuld meg felismerni ezeket a trükköket, mielőtt válaszolsz."],
    "pt-BR": ["2 - Reconheça as falácias lógicas", "No momento em que alguém começa a atacar seu caráter em vez do seu argumento, mudou de assunto. Aprenda a reconhecer essas táticas antes de responder."],
    "sr": ["2 - Prepoznaj njihove logičke greške", "Čim neko počne da napada tvoj karakter umesto tvog argumenta, promenio je temu. Nauči da prepoznaš te taktike pre nego što odgovoriš."],
    "it": ["2 - Riconosci le loro fallacie logiche", "Nel momento in cui qualcuno inizia ad attaccare la tua persona invece del tuo argomento, ha cambiato argomento. Impara a riconoscere queste tattiche prima di rispondere."],
    "pl": ["2 - Rozpoznawaj ich błędy logiczne", "Gdy ktoś zaczyna atakować twój charakter zamiast twojego argumentu, zmienił temat. Naucz się rozpoznawać te taktyki, zanim odpowiesz."],
})

ev7 = [[367, 675, 605, 485]]
s7 = dict(blocs=blocs([T(294), C(387, 6, 832, 750)], ev7), evite=ev7, textes={
    "en": ["1 - Know when to walk away", "The biggest mistake intelligent people make\nis assuming everyone argues in pursuit of the\ntruth. Some people simply cannot tolerate\nbeing wrong. Never let someone's inability to\nunderstand you become your obligation to\nkeep explaining."],
    "tr": ["1 - Ne zaman çekileceğini bil", "Zeki insanların en büyük hatası, herkesin gerçeği aramak için tartıştığını sanmaktır. Bazı insanlar haksız olmaya katlanamaz. Birinin seni anlayamaması, açıklamaya devam etme zorunluluğun olmasın."],
    "hu": ["1 - Tudd, mikor kell kiszállni", "Az okos emberek legnagyobb hibája, hogy azt hiszik, mindenki az igazságot keresve vitázik. Vannak, akik egyszerűen nem bírják elviselni, ha tévednek. Ne hagyd, hogy valaki értetlensége a te kötelességeddé váljon."],
    "pt-BR": ["1 - Saiba quando ir embora", "O maior erro das pessoas inteligentes é achar que todo mundo discute em busca da verdade. Algumas pessoas não suportam estar erradas. Não deixe que a incapacidade de alguém de entender você vire sua obrigação de seguir explicando."],
    "sr": ["1 - Znaj kada da odeš", "Najveća greška pametnih ljudi je da misle da svi raspravljaju zbog istine. Neki ljudi jednostavno ne podnose da nisu u pravu. Nikad ne dozvoli da tuđa nesposobnost da te razume postane tvoja obaveza da nastaviš da objašnjavaš."],
    "it": ["1 - Sappi quando andartene", "L’errore più grande delle persone intelligenti è pensare che tutti discutano per cercare la verità. Alcune persone semplicemente non sopportano di avere torto. Non lasciare che l’incapacità di qualcuno di capirti diventi il tuo obbligo di continuare a spiegare."],
    "pl": ["1 - Wiedz, kiedy odpuścić", "Największy błąd inteligentnych ludzi to zakładać, że każdy spiera się w poszukiwaniu prawdy. Niektórzy po prostu nie znoszą się mylić. Nie pozwól, by czyjeś niezrozumienie stało się twoim obowiązkiem dalszego tłumaczenia."],
})

ecrire("fl-007", SON, 81700, "2026-12-13", "How to debate against an idiot",
       {"titre": "no the moon", "url": "https://www.tiktok.com/music/no-the-moon-7370901577218951942"},
       "Remake de son post du 13/12 (82 k). Ses 7 slides gardées, ses textes réécrits ; sa slide 5 (pub Rhetoric) devient LA slide Bovary : son texte exact, une capture de Bovary (« topics », l'écran seul, dans la langue), sa carte App Store refaite.",
       [s1, s2, s3, s4, s5, s6, s7], TITRES)
