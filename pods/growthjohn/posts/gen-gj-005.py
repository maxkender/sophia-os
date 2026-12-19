# Génère posts/gj-005.json : le remake de « 5 niche things that make you
# scarily good at talking to strangers » (@growthwithjohn2, 75,4 k,
# 7717270521494244621) ; sa slide de pub (la 5e, « 4.look up on your commute »
# et son app blocker) devient la slide Bovary « 4.have a first line ready »,
# avec l'écran d'un mot de Bovary dans le cadre de sa capture.
#   python3 posts/gen-gj-005.py
from gj_commun import ecrire_post

POST = "7717270521494244621"

COUV = {
    "en": ("5 niche things that make you scarily good at talking to strangers", "(as someone who used to wear headphones with nothing playing)"),
    "tr": ("seni yabancılarla konuşmakta korkutucu derecede iyi yapan 5 niş şey", "(hiçbir şey çalmayan kulaklıklar takan biri olarak)"),
    "hu": ("5 apróság, amitől ijesztően jó leszel az idegenekkel való beszélgetésben", "(valakiként, aki régen fejhallgatót hordott, amin nem szólt semmi)"),
    "pt-BR": ("5 coisas de nicho que te deixam assustadoramente bom em falar com estranhos", "(de alguém que usava fone sem nada tocando)"),
    "sr": ("5 sitnica zbog kojih si zastrašujuće dobar u razgovoru sa strancima", "(kao neko ko je nosio slušalice iz kojih ništa nije sviralo)"),
    "it": ("5 cose di nicchia che ti rendono bravissimo a parlare con gli sconosciuti", "(da uno che portava le cuffie senza niente in riproduzione)"),
    "pl": ("5 drobiazgów, dzięki którym jesteś przerażająco dobry w rozmowach z obcymi", "(jako ktoś, kto nosił słuchawki, w których nic nie grało)"),
}
S = {}
S[2] = {
    "en": ("1.notice what they carry", "a book, a dog, a band t shirt. people carry their conversation starters around with them. i used to panic about what to say when the answer was _right in front of me_. \"is that any good?\" is all it takes."),
    "tr": ("1.ne taşıdıklarına bak", "bir kitap, bir köpek, bir grup tişörtü. insanlar sohbet başlatıcılarını yanlarında taşır. eskiden ne diyeceğim diye panik yapardım, oysa cevap _tam önümdeydi_. \"güzel mi?\" demek yeter."),
    "hu": ("1.figyeld, mi van náluk", "egy könyv, egy kutya, egy zenekaros póló. az emberek magukkal hordják a beszélgetésindítóikat. régen pánikoltam, hogy mit mondjak, pedig a válasz _ott volt az orrom előtt_. egy „jó?” elég."),
    "pt-BR": ("1.repare no que elas carregam", "um livro, um cachorro, uma camiseta de banda. as pessoas carregam seus assuntos com elas. eu entrava em pânico sem saber o que dizer quando a resposta estava _bem na minha frente_. \"é bom?\" já basta."),
    "sr": ("1.primeti šta nose", "knjiga, pas, majica benda. ljudi sa sobom nose teme za razgovor. paničio sam oko toga šta da kažem, a odgovor mi je bio _pred nosom_. „je l' dobro?” je sve što treba."),
    "it": ("1.nota cosa si portano dietro", "un libro, un cane, una maglietta di una band. le persone si portano dietro i loro spunti di conversazione. andavo in panico su cosa dire quando la risposta era _proprio davanti a me_. \"è bello?\" basta e avanza."),
    "pl": ("1.zauważ, co mają przy sobie", "książka, pies, koszulka zespołu. ludzie noszą ze sobą tematy do rozmowy. panikowałem, co powiedzieć, a odpowiedź była _tuż przede mną_. „dobre to?” wystarczy."),
}
S[3] = {
    "en": ("2.chat to the barista", "ask how their morning's going and actually wait for the answer. i used to treat everyone behind a counter like a machine. they're the easiest strangers to practise on, and most are _glad_ someone asked."),
    "tr": ("2.baristayla sohbet et", "sabahının nasıl geçtiğini sor ve cevabı gerçekten bekle. eskiden tezgâhın arkasındaki herkese makine gibi davranırdım. üzerinde pratik yapabileceğin en kolay yabancılar onlar ve çoğu birinin sormasına _seviniyor_."),
    "hu": ("2.beszélgess a baristával", "kérdezd meg, hogy telik a reggele, és tényleg várd meg a választ. régen mindenkit a pult mögött gépnek tekintettem. velük a legkönnyebb gyakorolni, és a legtöbbjük _örül_, hogy valaki megkérdezte."),
    "pt-BR": ("2.converse com o barista", "pergunte como está a manhã dele e espere mesmo a resposta. eu tratava todo mundo atrás de um balcão como uma máquina. são os estranhos mais fáceis pra treinar, e a maioria fica _feliz_ que alguém perguntou."),
    "sr": ("2.popričaj sa baristom", "pitaj kako mu prolazi jutro i stvarno sačekaj odgovor. svakoga iza pulta sam tretirao kao mašinu. na njima je najlakše vežbati, a većina se _obraduje_ što je neko pitao."),
    "it": ("2.chiacchiera col barista", "chiedigli come va la mattinata e aspetta davvero la risposta. trattavo chiunque dietro un bancone come una macchina. sono gli sconosciuti più facili con cui esercitarsi, e quasi tutti sono _contenti_ che qualcuno l'abbia chiesto."),
    "pl": ("2.pogadaj z baristą", "zapytaj, jak mija mu poranek, i naprawdę poczekaj na odpowiedź. każdego za ladą traktowałem jak maszynę. to najłatwiejsi obcy do ćwiczeń, a większość _cieszy się_, że ktoś zapytał."),
}
S[4] = {
    "en": ("3.assume they'll like you", "most strangers are just waiting for someone else to go first. i used to assume i'd be bothering people. walking up like they'll be _pleased_ to talk to you changes your whole face, and usually they are."),
    "tr": ("3.seni seveceklerini varsay", "çoğu yabancı sadece başkasının ilk adımı atmasını bekliyor. eskiden insanları rahatsız edeceğimi varsayardım. seninle konuşmaktan _memnun_ olacaklarmış gibi yaklaşmak bütün yüz ifadeni değiştirir ve genelde gerçekten memnun olurlar."),
    "hu": ("3.feltételezd, hogy kedvelni fognak", "a legtöbb idegen csak arra vár, hogy valaki más kezdjen. régen azt hittem, zavarom az embereket. ha úgy lépsz oda, mintha _örülnének_ neked, az egész arcod megváltozik, és általában tényleg örülnek."),
    "pt-BR": ("3.ache que vão gostar de você", "a maioria dos estranhos só está esperando alguém dar o primeiro passo. eu achava que ia incomodar as pessoas. chegar como se elas fossem ficar _felizes_ em falar com você muda seu rosto inteiro, e geralmente elas ficam."),
    "sr": ("3.pretpostavi da će im se svideti", "većina stranaca samo čeka da neko drugi krene prvi. mislio sam da ću ljudima smetati. kad priđeš kao da će im biti _drago_ da pričaju s tobom, menja ti se celo lice, a obično im i jeste."),
    "it": ("3.dai per scontato che gli piacerai", "quasi tutti gli sconosciuti aspettano solo che qualcun altro faccia il primo passo. davo per scontato di disturbare. avvicinarti come se fossero _felici_ di parlarti ti cambia tutta la faccia, e di solito lo sono."),
    "pl": ("3.zakładaj, że cię polubią", "większość obcych tylko czeka, aż ktoś zacznie pierwszy. zakładałem, że będę przeszkadzał. kiedy podchodzisz, jakby mieli się _ucieszyć_ z rozmowy, zmienia ci się cała twarz, i zwykle się cieszą."),
}
# LA slide Bovary : sa slide de pub (son app blocker), dans sa voix.
S[5] = {
    "en": ("4.have a first line ready", "a train full of people and everyone's staring at a screen. i used to sit through every journey and never spoke to _a single person_, because i never had a first line.\n\ni started learning one new word a day with bovary and now i always have something easy to say. i finally know the name of the guy who sits opposite me."),
    "tr": ("4.hazır bir ilk cümlen olsun", "insanlarla dolu bir tren ve herkes bir ekrana bakıyor. eskiden her yolculukta oturur, _tek bir kişiyle_ bile konuşmazdım, çünkü hiç ilk cümlem yoktu.\n\nbovary ile her gün yeni bir kelime öğrenmeye başladım ve artık hep söyleyecek kolay bir şeyim var. sonunda karşımda oturan adamın adını biliyorum."),
    "hu": ("4.legyen kész egy első mondatod", "egy vonat tele emberekkel, és mindenki egy képernyőt bámul. régen végigültem minden utat, és _egyetlen emberrel_ sem beszéltem, mert sosem volt első mondatom.\n\nelkezdtem minden nap egy új szót tanulni a bovaryval, és most mindig van valami könnyű mondanivalóm. végre tudom a velem szemben ülő srác nevét."),
    "pt-BR": ("4.tenha uma primeira frase pronta", "um trem cheio de gente e todo mundo olhando pra uma tela. eu passava todas as viagens sem falar com _uma única pessoa_, porque nunca tinha uma primeira frase.\n\ncomecei a aprender uma palavra nova por dia com o bovary e agora sempre tenho algo fácil pra dizer. finalmente sei o nome do cara que senta na minha frente."),
    "sr": ("4.imaj spremnu prvu rečenicu", "voz pun ljudi i svi gledaju u ekran. presedeo sam svaku vožnju i nisam progovorio ni sa _jednom osobom_, jer nikad nisam imao prvu rečenicu.\n\npočeo sam da učim jednu novu reč dnevno uz bovary i sad uvek imam nešto lako da kažem. konačno znam ime lika koji sedi preko puta mene."),
    "it": ("4.tieni pronta una prima frase", "un treno pieno di gente e tutti fissano uno schermo. passavo ogni viaggio senza parlare con _una sola persona_, perché non avevo mai una prima frase.\n\nho iniziato a imparare una parola nuova al giorno con bovary e ora ho sempre qualcosa di facile da dire. finalmente so il nome del tizio che si siede di fronte a me."),
    "pl": ("4.miej gotowe pierwsze zdanie", "pociąg pełen ludzi i każdy gapi się w ekran. przesiadywałem każdą podróż i nie odezwałem się do _ani jednej osoby_, bo nigdy nie miałem pierwszego zdania.\n\nzacząłem uczyć się jednego nowego słowa dziennie z bovary i teraz zawsze mam coś łatwego do powiedzenia. wreszcie znam imię gościa, który siedzi naprzeciwko."),
}
S[6] = {
    "en": ("5.plan your exit first", "the scary part of talking to strangers is getting stuck. i used to never start anything because i didn't know how to end it. one nice comment, a laugh, \"have a good one\". knowing you can leave makes starting _so much easier_."),
    "tr": ("5.önce çıkışını planla", "yabancılarla konuşmanın korkutucu kısmı takılıp kalmaktır. eskiden nasıl bitireceğimi bilmediğim için hiçbir şeye başlamazdım. güzel bir yorum, bir gülüş, \"iyi günler\". gidebileceğini bilmek başlamayı _çok daha kolay_ yapar."),
    "hu": ("5.előbb tervezd meg, hogyan lépsz le", "az idegenekkel való beszélgetésben az a félelmetes, hogy beleragadsz. régen bele sem kezdtem, mert nem tudtam, hogyan fejezzem be. egy kedves megjegyzés, egy nevetés, egy „szép napot”. ha tudod, hogy elmehetsz, _sokkal könnyebb_ elkezdeni."),
    "pt-BR": ("5.planeje sua saída primeiro", "a parte assustadora de falar com estranhos é ficar preso na conversa. eu nunca começava nada porque não sabia como terminar. um comentário legal, uma risada, \"tenha um bom dia\". saber que pode sair deixa começar _muito mais fácil_."),
    "sr": ("5.prvo isplaniraj izlaz", "najstrašniji deo razgovora sa strancima je da se zaglaviš. nikad ništa nisam započinjao jer nisam znao kako da završim. jedan lep komentar, osmeh, „prijatno”. kad znaš da možeš da odeš, mnogo je _lakše da počneš_."),
    "it": ("5.pianifica prima l'uscita", "la parte che fa paura del parlare con gli sconosciuti è restare incastrati. non iniziavo mai niente perché non sapevo come finire. un commento carino, una risata, \"buona giornata\". sapere che puoi andartene rende iniziare _molto più facile_."),
    "pl": ("5.najpierw zaplanuj wyjście", "najstraszniejsze w rozmowie z obcymi jest to, że utkniesz. nigdy niczego nie zaczynałem, bo nie wiedziałem, jak skończyć. miły komentarz, śmiech, „miłego dnia”. świadomość, że możesz odejść, sprawia, że zacząć jest _o wiele łatwiej_."),
}
LEGENDES = {
    "en": "#socialskills #socialanxiety #confidence",
    "tr": "#sosyalbeceriler #sosyalkaygı #özgüven",
    "hu": "#szociáliskészségek #szociálisszorongás #magabiztosság",
    "pt-BR": "#habilidadessociais #ansiedadesocial #confiança",
    "sr": "#socijalneveštine #socijalnaanksioznost #samopouzdanje",
    "it": "#abilitàsociali #ansiasociale #autostima",
    "pl": "#umiejętnościspołeczne #lękspołeczny #pewnośćsiebie",
}
MISE = {
    1: ([108, 633, 480, 358], 614, 4, 65),
    2: ([108, 485, 440, 331], 465, 2, 66),
    3: ([532, 485, 440, 331], 465, 2, 66),
    4: ([532, 480, 441, 336], 465, 2, 66),
    5: ([537, 325, 435, 581], 306, 2, 66, "03_word-detail.jpg"),
    6: ([528, 485, 445, 331], 465, 2, 66),
}
ecrire_post(
    "gj-005", POST, 75400, "2026-12-09", COUV, S, LEGENDES,
    {"titre": "original sound", "url": "https://www.tiktok.com/music/original-sound-7677187939658418952"},
    MISE,
    "Son 75,4 k. Ses 6 slides et ses photos gardées, ses textes dans les 7 langues ; sa slide de pub (« 4.look up on your commute », son app blocker et sa capture) devient la slide Bovary « 4.have a first line ready », dans sa voix, avec l'écran d'un mot de Bovary dans la langue dans le cadre de sa capture.",
)
