# fl-009 : « 5 things that make you seem less intelligent than you actually are. » (@fluencytok, 14/12, 39 k).
from gabarit import T, C, blocs, couverture, carte, capture, ecrire

SON = "https://www.tiktok.com/@fluencytok/photo/7719196475523222806"
TITRES = {
    "en": "5 things that make you seem less\nintelligent than you actually are.",
    "tr": "Seni olduğundan daha az zeki gösteren 5 şey.",
    "hu": "5 dolog, amitől butábbnak tűnsz, mint amilyen vagy.",
    "pt-BR": "5 coisas que fazem você parecer menos inteligente do que é.",
    "sr": "5 stvari zbog kojih deluješ manje pametno nego što jesi.",
    "it": "5 cose che ti fanno sembrare meno intelligente di quanto sei.",
    "pl": "5 rzeczy, przez które wydajesz się mniej inteligentny, niż jesteś.",
}

s1 = dict(blocs=[couverture(368, 163, 918, 597)], evite=[[163, 597, 752, 495]], textes={l: [t] for l, t in TITRES.items()})

ev2 = [[464, 831, 508, 411]]
s2 = dict(blocs=blocs([T(262), C(363, 6, 800, 700)], ev2), evite=ev2, textes={
    "en": ["5 - Overexplaining yourself", "You make a perfectly good point. Then you\nrepeat it three different ways because\nyou're worried they didn't understand.\nEventually, you start weakening your own\nargument. Have the confidence to let a\ngood point stand on its own."],
    "tr": ["5 - Kendini fazla açıklamak", "Gayet iyi bir noktaya değiniyorsun. Sonra anlamadılar diye endişelenip aynı şeyi üç farklı şekilde tekrarlıyorsun. Sonunda kendi argümanını zayıflatmaya başlıyorsun. İyi bir fikri kendi başına bırakacak özgüvene sahip ol."],
    "hu": ["5 - Túlmagyarázod magad", "Mondasz egy teljesen jó gondolatot. Aztán háromféleképpen megismétled, mert attól tartasz, hogy nem értették. Végül a saját érvedet gyengíted. Legyen önbizalmad hagyni, hogy egy jó gondolat megálljon a saját lábán."],
    "pt-BR": ["5 - Explicar demais", "Você faz uma observação ótima. Depois repete de três jeitos diferentes porque tem medo de que não tenham entendido. No fim, você começa a enfraquecer o próprio argumento. Tenha confiança para deixar um bom ponto se sustentar sozinho."],
    "sr": ["5 - Preterano objašnjavanje", "Izneseš sasvim dobru poentu. Onda je ponoviš na tri različita načina jer se brineš da nisu razumeli. Na kraju počneš da slabiš sopstveni argument. Imaj samopouzdanja da pustiš dobru poentu da stoji sama."],
    "it": ["5 - Spiegarti troppo", "Fai un’osservazione perfettamente valida. Poi la ripeti in tre modi diversi perché temi che non abbiano capito. Alla fine inizi a indebolire il tuo stesso argomento. Abbi la sicurezza di lasciare che un buon punto stia in piedi da solo."],
    "pl": ["5 - Nadmierne tłumaczenie się", "Mówisz coś naprawdę trafnego. Potem powtarzasz to na trzy różne sposoby, bo boisz się, że nie zrozumieli. W końcu zaczynasz osłabiać własny argument. Miej odwagę pozwolić, by dobra myśl obroniła się sama."],
})

ev3 = [[394, 809, 578, 433]]
s3 = dict(blocs=blocs([T(233, 2), C(394, 5, 874, 790)], ev3), evite=ev3, textes={
    "en": ["4 - Using unnecessarily complicated\nvocabulary", "“I endeavour to utilise my available resources in\nan efficient manner.” “I make the most of what\nI have.” The second person sounds\nconsiderably more comfortable with their own\nintelligence. Make complex ideas sound simple."],
    "tr": ["4 - Gereksiz yere karmaşık kelimeler kullanmak", "“Mevcut kaynaklarımı verimli bir biçimde kullanmaya gayret ediyorum.” “Elimdekini en iyi şekilde değerlendiriyorum.” İkinci kişi kendi zekâsıyla çok daha barışık görünür. Karmaşık fikirleri basit anlat."],
    "hu": ["4 - Feleslegesen bonyolult szókincs", "„Törekszem a rendelkezésemre álló erőforrások hatékony hasznosítására.” „Kihozom a maximumot abból, amim van.” A második ember sokkal magabiztosabbnak tűnik a saját intelligenciájában. Mondd egyszerűen a bonyolultat."],
    "pt-BR": ["4 - Usar um vocabulário complicado sem necessidade", "“Empenho-me em utilizar os recursos disponíveis de maneira eficiente.” “Aproveito ao máximo o que tenho.” A segunda pessoa parece muito mais à vontade com a própria inteligência. Faça ideias complexas parecerem simples."],
    "sr": ["4 - Nepotrebno komplikovan rečnik", "„Nastojim da svoje raspoložive resurse iskoristim na efikasan način.“ „Izvlačim najviše iz onoga što imam.“ Druga osoba deluje mnogo opuštenije sa sopstvenom inteligencijom. Neka složene ideje zvuče jednostavno."],
    "it": ["4 - Usare un vocabolario inutilmente complicato", "“Mi adopero per impiegare le risorse a mia disposizione in modo efficiente.” “Sfrutto al meglio quello che ho.” La seconda persona sembra molto più a suo agio con la propria intelligenza. Rendi semplici le idee complesse."],
    "pl": ["4 - Niepotrzebnie skomplikowane słownictwo", "„Dokładam starań, by efektywnie spożytkować dostępne mi zasoby.” „Robię, co mogę, z tym, co mam.” Druga osoba brzmi na kogoś, kto czuje się swobodnie z własną inteligencją. Mów o złożonych rzeczach prosto."],
})

ev4 = [[373, 904, 599, 338]]
s4 = dict(blocs=blocs([T(212, 2), C(354, 6, 832, 740)], ev4), evite=ev4, textes={
    "en": ["3 - Knowing you're right but being\nunable to explain why", "You understand the subject. You have the\nevidence. Yet somehow, the less informed\nperson is winning the argument because\nthey're more articulate. Your intelligence is\nonly as visible as your ability to communicate\nit."],
    "tr": ["3 - Haklı olduğunu bilip nedenini açıklayamamak", "Konuyu anlıyorsun. Kanıtın var. Yine de daha az bilgili kişi, kendini daha iyi ifade ettiği için tartışmayı kazanıyor. Zekân, onu aktarabildiğin kadar görünür."],
    "hu": ["3 - Tudod, hogy igazad van, de nem tudod megmagyarázni", "Érted a témát. Megvannak a bizonyítékaid. Mégis a kevésbé tájékozott ember nyeri a vitát, mert ügyesebben fogalmaz. Az intelligenciád csak annyira látszik, amennyire át tudod adni."],
    "pt-BR": ["3 - Saber que tem razão, mas não saber explicar", "Você entende o assunto. Tem as provas. Mesmo assim, a pessoa menos informada está ganhando a discussão porque se expressa melhor. Sua inteligência só é visível na medida em que você consegue comunicá-la."],
    "sr": ["3 - Znaš da si u pravu, ali ne umeš da objasniš", "Razumeš temu. Imaš dokaze. Ipak, manje obaveštena osoba pobeđuje u raspravi jer se bolje izražava. Tvoja inteligencija se vidi samo onoliko koliko umeš da je preneseš."],
    "it": ["3 - Sapere di avere ragione ma non saper spiegare perché", "Conosci l’argomento. Hai le prove. Eppure chi è meno informato sta vincendo la discussione perché si esprime meglio. La tua intelligenza è visibile solo quanto la tua capacità di comunicarla."],
    "pl": ["3 - Masz rację, ale nie umiesz wyjaśnić dlaczego", "Rozumiesz temat. Masz dowody. A jednak gorzej poinformowana osoba wygrywa dyskusję, bo lepiej się wysławia. Twoja inteligencja jest widoczna tylko w takim stopniu, w jakim potrafisz ją przekazać."],
})

# Sa pub (Rhetoric) devient LA slide Bovary : son texte exact, une capture de Bovary, sa carte App Store refaite.
ecran5 = [612, 435, 401, 830]
mag5, eff5 = carte(108, 653)
ev5 = [ecran5, [108, 653, 462, 169]]
s5 = dict(app=True, blocs=blocs([T(324), C(467, 3, 542, 440)], ev5, chaine=False, max_bas=643), evite=ev5,
          effacer=[[604, 427, 417, 846]] + eff5, capture=capture("03_word-detail.jpg", ecran5), magasin=mag5, textes={
    "en": ["Train your speaking skills like a muscle", "learn how to debate, think on your feet, and persuade people"],
    "tr": ["Konuşma becerini bir kas gibi çalıştır", "tartışmayı, anında düşünmeyi ve insanları ikna etmeyi öğren"],
    "hu": ["Eddzd a beszéded, mint egy izmot", "tanulj meg vitázni, gyorsan gondolkodni és meggyőzni az embereket"],
    "pt-BR": ["Treine sua fala como um músculo", "aprenda a debater, a pensar rápido e a persuadir as pessoas"],
    "sr": ["Treniraj govorne veštine kao mišić", "nauči da debatuješ, brzo razmišljaš i ubeđuješ ljude"],
    "it": ["Allena la parola come un muscolo", "impara a dibattere, a pensare in fretta e a persuadere le persone"],
    "pl": ["Trenuj mówienie jak mięsień", "naucz się debatować, myśleć na bieżąco i przekonywać ludzi"],
})

ev6 = [[348, 821, 624, 421]]
s6 = dict(blocs=blocs([T(269, 2), C(417, 6, 862, 765)], ev6), evite=ev6, textes={
    "en": ["2 - Having an opinion on absolutely everything", "Some people are so afraid of appearing\nuninformed that they'll confidently discuss\nsubjects they discovered yesterday. Try saying:\n“I haven't looked into that enough to have an\ninformed opinion.” Intellectual humility is\nsurprisingly impressive."],
    "tr": ["2 - Her konuda bir fikrinin olması", "Bazı insanlar bilgisiz görünmekten o kadar korkar ki dün öğrendikleri konuları kendinden emin şekilde tartışır. Şunu söylemeyi dene: “Fikir sahibi olacak kadar araştırmadım.” Entelektüel alçakgönüllülük şaşırtıcı derecede etkileyicidir."],
    "hu": ["2 - Mindenről van véleményed", "Vannak, akik annyira félnek attól, hogy tájékozatlannak tűnnek, hogy magabiztosan beszélnek olyan témákról, amelyeket tegnap fedeztek fel. Próbáld ezt: „Ehhez még nem néztem utána eléggé.” Az intellektuális alázat meglepően lenyűgöző."],
    "pt-BR": ["2 - Ter opinião sobre absolutamente tudo", "Algumas pessoas têm tanto medo de parecer desinformadas que discutem com confiança assuntos que descobriram ontem. Experimente dizer: “Não me aprofundei o bastante para ter uma opinião.” A humildade intelectual impressiona."],
    "sr": ["2 - Imati mišljenje o apsolutno svemu", "Neki ljudi se toliko plaše da ne deluju neobavešteno da samouvereno raspravljaju o temama koje su otkrili juče. Probaj da kažeš: „Nisam se dovoljno upoznao s tim da bih imao mišljenje.“ Intelektualna skromnost iznenađujuće impresionira."],
    "it": ["2 - Avere un’opinione su assolutamente tutto", "Alcune persone hanno così paura di sembrare disinformate che discutono con sicurezza di argomenti scoperti ieri. Prova a dire: “Non ho approfondito abbastanza per avere un’opinione.” L’umiltà intellettuale colpisce più di quanto pensi."],
    "pl": ["2 - Zdanie na absolutnie każdy temat", "Niektórzy tak bardzo boją się wyjść na niedoinformowanych, że pewnie rozprawiają o tematach, które odkryli wczoraj. Spróbuj powiedzieć: „Nie zgłębiłem tego na tyle, by mieć zdanie.” Intelektualna pokora robi zaskakująco dobre wrażenie."],
})

ev7 = [[316, 873, 656, 369]]
s7 = dict(blocs=blocs([T(294, 2), C(436, 5, 952, 855)], ev7), evite=ev7, textes={
    "en": ["1 - Treating every disagreement as a\ntest of intelligence", "You interrupt. You become defensive.\nYou start looking for mistakes in their argument\nbefore they've even finished speaking. Sometimes,\nthe most intellectually impressive thing you can say\nis: “That's a good point. I hadn't considered that.”"],
    "tr": ["1 - Her anlaşmazlığı bir zekâ sınavı gibi görmek", "Lafı kesiyorsun. Savunmaya geçiyorsun.\nKarşındaki daha sözünü bitirmeden argümanında hata aramaya başlıyorsun. Bazen söyleyebileceğin en etkileyici şey şudur: “Güzel bir nokta. Bunu düşünmemiştim.”"],
    "hu": ["1 - Minden nézeteltérést az intelligencia próbájának tekintesz", "Közbevágsz. Védekezni kezdesz.\nMár azelőtt hibát keresel az érvelésükben, hogy befejeznék. Néha a legokosabb dolog, amit mondhatsz: „Jó meglátás. Erre nem gondoltam.”"],
    "pt-BR": ["1 - Tratar toda discordância como um teste de inteligência", "Você interrompe. Fica na defensiva.\nComeça a procurar erros no argumento do outro antes mesmo de ele terminar de falar. Às vezes, a coisa mais inteligente que você pode dizer é: “Bom ponto. Eu não tinha pensado nisso.”"],
    "sr": ["1 - Svako neslaganje doživljavaš kao test inteligencije", "Prekidaš. Postaješ defanzivan.\nPočinješ da tražiš greške u njihovom argumentu pre nego što su uopšte završili. Ponekad je najimpresivnije što možeš da kažeš: „Dobra poenta. Nisam o tome razmišljao.“"],
    "it": ["1 - Trattare ogni disaccordo come un test d’intelligenza", "Interrompi. Diventi difensivo.\nInizi a cercare errori nel loro ragionamento prima ancora che abbiano finito di parlare. A volte, la cosa più intelligente che puoi dire è: “Buon punto. Non ci avevo pensato.”"],
    "pl": ["1 - Traktowanie każdej różnicy zdań jak testu inteligencji", "Przerywasz. Zaczynasz się bronić.\nSzukasz błędów w ich argumencie, zanim jeszcze skończą mówić. Czasem najbardziej imponujące, co możesz powiedzieć, to: „Dobra uwaga. Nie pomyślałem o tym.”"],
})

ecrire("fl-009", SON, 38500, "2026-12-14", "5 things that make you seem less intelligent than you actually are.",
       {"titre": "оригинальный звук", "url": "https://www.tiktok.com/music/-7685742401856178952"},
       "Remake de son post du 14/12 (39 k). Ses 7 slides gardées, ses textes réécrits (sa coquille « mSometimes » corrigée) ; sa slide 5 (pub Rhetoric) devient LA slide Bovary : son texte exact, une capture de Bovary (« word detail », l'écran seul, dans la langue), sa carte App Store refaite.",
       [s1, s2, s3, s4, s5, s6, s7], TITRES)
