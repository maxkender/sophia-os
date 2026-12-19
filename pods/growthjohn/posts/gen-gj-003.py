# Génère posts/gj-003.json : le remake de « 5 niche things that make everyone
# at work like you » (@growthwithjohn2, 86,4 k, 7717705047827565838) ; sa
# slide de pub (la 5e, « 4.no scrolling in meetings » et son app blocker)
# devient la slide Bovary « 4.speak up in meetings », avec le widget
# de Bovary (le mot du jour) dans le cadre de sa capture.
#   python3 posts/gen-gj-003.py
from gj_commun import ecrire_post

POST = "7717705047827565838"

COUV = {
    "en": ("5 niche things that make everyone at work like you", "(as someone who used to eat lunch at my desk so nobody would talk to me)"),
    "tr": ("işteki herkesin seni sevmesini sağlayan 5 niş\u00a0şey", "(kimse benimle konuşmasın diye öğle yemeğini masasında yiyen biri olarak)"),
    "hu": ("5 apróság, amitől a munkahelyen mindenki kedvelni fog", "(valakiként, aki régen az asztalánál ebédelt, hogy senki ne szóljon hozzá)"),
    "pt-BR": ("5 coisas de nicho que fazem todo mundo no trabalho gostar de você", "(de alguém que almoçava na própria mesa pra ninguém puxar papo)"),
    "sr": ("5 sitnica zbog kojih te svi na poslu vole", "(kao neko ko je ručao za svojim stolom da mu se niko ne bi obraćao)"),
    "it": ("5 cose di nicchia che ti fanno piacere a tutti al lavoro", "(da uno che pranzava alla scrivania così nessuno gli parlava)"),
    "pl": ("5 drobiazgów, dzięki którym wszyscy w pracy cię lubią", "(jako ktoś, kto jadł lunch przy biurku, żeby nikt do niego nie zagadał)"),
}
S = {}
S[2] = {
    "en": ("1.learn everyone's name", "the cleaner, the security guard, the new intern. i used to only learn the names of people who mattered to my job. knowing everyone's name gets noticed _more than you think_, and it costs you nothing."),
    "tr": ("1.herkesin adını öğren", "temizlikçi, güvenlik görevlisi, yeni stajyer. eskiden sadece işim için önemli olan insanların adını öğrenirdim. herkesin adını bilmek _sandığından çok_ fark edilir ve sana hiçbir şeye mal olmaz."),
    "hu": ("1.tanuld meg mindenki nevét", "a takarító, a biztonsági őr, az új gyakornok. régen csak azoknak a nevét tanultam meg, akik számítottak a munkámban. ha mindenkit a nevén szólítasz, az _jobban feltűnik, mint gondolnád_, és semmibe sem kerül."),
    "pt-BR": ("1.aprenda o nome de todo mundo", "a pessoa da limpeza, o segurança, o estagiário novo. eu só aprendia o nome de quem importava pro meu trabalho. saber o nome de todo mundo é notado _mais do que você imagina_, e não custa nada."),
    "sr": ("1.nauči svačije ime", "spremačica, obezbeđenje, novi praktikant. pamtio sam samo imena ljudi koji su bili važni za moj posao. kad znaš svačije ime, to se primeti _više nego što misliš_, a ništa te ne košta."),
    "it": ("1.impara il nome di tutti", "chi fa le pulizie, la guardia, il nuovo stagista. imparavo solo i nomi delle persone che contavano per il mio lavoro. sapere il nome di tutti si nota _più di quanto pensi_, e non ti costa niente."),
    "pl": ("1.poznaj imię każdego", "sprzątaczka, ochroniarz, nowy stażysta. uczyłem się tylko imion ludzi, którzy liczyli się w mojej pracy. znajomość imion wszystkich zauważa się _bardziej, niż myślisz_, a nic cię nie kosztuje."),
}
S[3] = {
    "en": ("2.do the tea round", "when you get up, ask who wants one. i used to sneak to the kitchen and make just mine. a tea round is the smallest thing in the world and it makes you _everyone's favourite_."),
    "tr": ("2.herkese çay sor", "kalktığında, isteyen var mı diye sor. eskiden mutfağa gizlice gidip sadece kendiminkini yapardım. herkese çay sormak dünyanın en küçük şeyi ama seni _herkesin favorisi_ yapar."),
    "hu": ("2.főzz teát mindenkinek", "ha felállsz, kérdezd meg, ki kér egyet. régen kiosontam a konyhába, és csak magamnak csináltam. egy kör tea a világ legkisebb dolga, mégis _mindenki kedvence_ leszel tőle."),
    "pt-BR": ("2.faça a rodada do café", "quando levantar, pergunte quem quer um. eu ia escondido pra copa e fazia só o meu. a rodada do café é a menor coisa do mundo e te deixa _o favorito de todo mundo_."),
    "sr": ("2.skuvaj čaj za sve", "kad ustaneš, pitaj ko još želi. šunjao sam se do kuhinje i pravio samo svoj. tura čaja je najmanja stvar na svetu, a od tebe pravi _svačijeg miljenika_."),
    "it": ("2.offri il giro di caffè", "quando ti alzi, chiedi chi ne vuole uno. sgattaiolavo in cucina e facevo solo il mio. un giro di caffè è la cosa più piccola del mondo e ti rende _il preferito di tutti_."),
    "pl": ("2.zrób herbatę dla wszystkich", "kiedy wstajesz, zapytaj, kto chce. wymykałem się do kuchni i robiłem tylko swoją. herbata dla wszystkich to najmniejsza rzecz na świecie, a robi z ciebie _ulubieńca wszystkich_."),
}
S[4] = {
    "en": ("3.say it was you, fast", "if you messed something up, say \"that was me\" before anyone has to find out. i used to go quiet and hope nobody noticed. owning it quickly makes people _trust_ you, and they like you more for it."),
    "tr": ("3.senin hatan olduğunu hemen söyle", "bir şeyi berbat ettiysen, kimse öğrenmek zorunda kalmadan \"o bendim\" de. eskiden susar, kimse fark etmesin diye umardım. hemen sahiplenmek insanların sana _güvenmesini_ sağlar ve seni daha çok severler."),
    "hu": ("3.mondd ki gyorsan, hogy te voltál", "ha elrontottál valamit, mondd, hogy „én voltam”, mielőtt bárkinek ki kellene derítenie. régen hallgattam, és reméltem, hogy senki sem veszi észre. ha gyorsan vállalod, az emberek _megbíznak_ benned, és jobban is kedvelnek."),
    "pt-BR": ("3.assuma o erro, rápido", "se você fez besteira, diga \"fui eu\" antes que alguém precise descobrir. eu ficava quieto torcendo pra ninguém perceber. assumir rápido faz as pessoas _confiarem_ em você, e elas gostam mais de você por isso."),
    "sr": ("3.priznaj brzo da si to bio ti", "ako si nešto zabrljao, reci „to sam bio ja” pre nego što neko mora da otkrije. ćutao sam i nadao se da niko neće primetiti. kad brzo priznaš, ljudi ti _veruju_ i više te vole zbog toga."),
    "it": ("3.di' subito che sei stato tu", "se hai combinato un guaio, di' \"sono stato io\" prima che qualcuno debba scoprirlo. stavo zitto sperando che nessuno se ne accorgesse. ammetterlo subito fa sì che la gente si _fidi_ di te, e ti apprezzi di più."),
    "pl": ("3.przyznaj się szybko", "jeśli coś zawaliłeś, powiedz „to ja”, zanim ktokolwiek musi się dowiedzieć. milczałem i liczyłem, że nikt nie zauważy. szybkie przyznanie się sprawia, że ludzie ci _ufają_ i bardziej cię lubią."),
}
# LA slide Bovary : sa slide de pub (son app blocker), dans sa voix.
S[5] = {
    "en": ("4.speak up in meetings", "people notice who stays silent. i used to sit through every meeting saying nothing and wondered why nobody _asked what i thought_.\n\npro tip: learn one new word a day with bovary. i finally have the words to say what i think, and people actually _listen_."),
    "tr": ("4.toplantılarda söz al", "insanlar kimin sustuğunu fark eder. eskiden her toplantıda tek kelime etmeden oturur, neden kimsenin _ne düşündüğümü sormadığını_ merak ederdim.\n\nküçük bir tavsiye: bovary ile her gün yeni bir kelime öğren. sonunda ne düşündüğümü söyleyecek kelimelerim var ve insanlar gerçekten _dinliyor_."),
    "hu": ("4.szólalj meg a meetingeken", "az emberek észreveszik, ki hallgat. régen végigültem minden meetinget szó nélkül, és nem értettem, miért nem _kérdezi meg senki a véleményem_.\n\ntipp: tanulj minden nap egy új szót a bovaryval. végre megvannak a szavaim, hogy elmondjam, mit gondolok, és tényleg _odafigyelnek_."),
    "pt-BR": ("4.fale nas reuniões", "as pessoas percebem quem fica calado. eu passava as reuniões inteiras sem falar nada e não entendia por que ninguém _perguntava minha opinião_.\n\ndica: aprenda uma palavra nova por dia com o bovary. finalmente tenho as palavras pra dizer o que penso, e as pessoas _escutam_ de verdade."),
    "sr": ("4.javi se na sastancima", "ljudi primećuju ko ćuti. sedeo sam na svakom sastanku bez reči i pitao se zašto me niko _ne pita šta mislim_.\n\nsavet: uči jednu novu reč dnevno uz bovary. konačno imam reči da kažem šta mislim, i ljudi me stvarno _slušaju_."),
    "it": ("4.parla nelle riunioni", "la gente nota chi resta in silenzio. passavo ogni riunione senza dire niente e mi chiedevo perché nessuno mi _chiedesse cosa ne pensavo_.\n\nconsiglio: impara una parola nuova al giorno con bovary. finalmente ho le parole per dire cosa penso, e la gente _ascolta_ davvero."),
    "pl": ("4.odzywaj się na spotkaniach", "ludzie zauważają, kto milczy. przesiadywałem każde spotkanie bez słowa i dziwiłem się, czemu nikt _nie pyta mnie o zdanie_.\n\nrada: ucz się jednego nowego słowa dziennie z bovary. wreszcie mam słowa, żeby powiedzieć, co myślę, i ludzie naprawdę _słuchają_."),
}
S[6] = {
    "en": ("5.look after the new person", "show them where the good mugs are, ask them to lunch. i used to keep my head down whenever someone started. remembering how scary your first week was makes you the person they _never forget_."),
    "tr": ("5.yeni gelene göz kulak ol", "güzel kupaların yerini göster, onu öğle yemeğine çağır. eskiden biri işe başladığında başımı önüme eğerdim. ilk haftanın ne kadar korkutucu olduğunu hatırlamak, seni _asla unutmayacakları_ kişi yapar."),
    "hu": ("5.figyelj oda az újoncra", "mutasd meg, hol vannak a jó bögrék, hívd el ebédelni. régen lesütöttem a szemem, ha valaki új jött. ha emlékszel, milyen ijesztő volt az első heted, te leszel az, akit _sosem felejtenek el_."),
    "pt-BR": ("5.cuide de quem acabou de chegar", "mostre onde ficam as canecas boas, chame pra almoçar. eu ficava de cabeça baixa sempre que alguém entrava. lembrar como sua primeira semana foi assustadora te torna a pessoa que _ninguém esquece_."),
    "sr": ("5.pobrini se za novajliju", "pokaži gde su dobre šolje, pozovi ga na ručak. gledao sam u pod kad god bi neko novi počeo. kad se setiš koliko ti je prva nedelja bila strašna, postaješ osoba koju _nikad ne zaborave_."),
    "it": ("5.prenditi cura del nuovo arrivato", "mostragli dove sono le tazze buone, invitalo a pranzo. tenevo la testa bassa ogni volta che arrivava qualcuno. ricordare quanto faceva paura la tua prima settimana ti rende la persona che _non dimenticano mai_."),
    "pl": ("5.zaopiekuj się nową osobą", "pokaż, gdzie są dobre kubki, zaproś na lunch. spuszczałem głowę, kiedy ktoś nowy zaczynał. pamiętając, jak straszny był twój pierwszy tydzień, stajesz się osobą, której _nigdy nie zapomną_."),
}
LEGENDES = {
    "en": "#worklife #socialskills #selfimprovement",
    "tr": "#işhayatı #sosyalbeceriler #kişiselgelişim",
    "hu": "#munkahely #szociáliskészségek #önfejlesztés",
    "pt-BR": "#trabalho #habilidadessociais #autodesenvolvimento",
    "sr": "#posao #socijalneveštine #samorazvoj",
    "it": "#lavoro #abilitàsociali #crescitapersonale",
    "pl": "#praca #umiejętnościspołeczne #samorozwój",
}
MISE = {
    1: ([492, 589, 480, 358], 570, 3, 65),
    2: ([108, 485, 440, 331], 465, 2, 66),
    3: ([528, 511, 444, 330], 491, 2, 66),
    4: ([528, 485, 445, 331], 465, 2, 66),
    5: ([107, 378, 437, 582], 359, 2, 66, "05_widget.jpg"),
    6: ([108, 485, 444, 331], 465, 2, 66),
}
ecrire_post(
    "gj-003", POST, 86400, "2026-12-10", COUV, S, LEGENDES,
    {"titre": "original sound", "url": "https://www.tiktok.com/music/original-sound-7677187939658418952"},
    MISE,
    "Son 86,4 k. Ses 6 slides et ses photos gardées, ses textes dans les 7 langues ; sa slide de pub (« 4.no scrolling in meetings », son app blocker et sa capture) devient la slide Bovary « 4.speak up in meetings », dans sa voix, avec le widget de Bovary (le mot du jour) dans la langue dans le cadre de sa capture.",
)
