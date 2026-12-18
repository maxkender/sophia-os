# Génère posts/gj-002.json : le remake de « 5 niche things that make people
# open up to you without asking » (@growthwithjohn2, 187,6 k,
# 7715540453822713118) ; sa slide de pub (la 5e, « 4.look up when they go
# quiet » et son app blocker) devient la slide Bovary « 4.ask when they go
# quiet », avec l'écran d'un mot de Bovary dans le cadre de sa capture.
#   python3 posts/gen-gj-002.py
from gj_commun import ecrire_post

POST = "7715540453822713118"

COUV = {
    "en": ("5 niche things that make people open up to you without asking", "(as someone who used to wonder why nobody ever told me anything)"),
    "tr": ("insanların sen sormadan sana açılmasını sağlayan 5 niş şey", "(kimsenin neden bana hiçbir şey anlatmadığını merak eden biri olarak)"),
    "hu": ("5 apróság, amitől az emberek kérdezés nélkül is megnyílnak neked", "(valakiként, aki régen azon tűnődött, miért nem mond neki senki semmit)"),
    "pt-BR": ("5 coisas de nicho que fazem as pessoas se abrirem com você sem você pedir", "(de alguém que vivia se perguntando por que ninguém me contava nada)"),
    "sr": ("5 sitnica zbog kojih ti se ljudi otvaraju i kad ih ne pitaš", "(kao neko ko se pitao zašto mu niko nikad ništa ne priča)"),
    "it": ("5 cose di nicchia che fanno aprire le persone con te senza che tu chieda", "(da uno che si chiedeva perché nessuno gli raccontasse mai niente)"),
    "pl": ("5 drobiazgów, dzięki którym ludzie otwierają się przed tobą bez pytania", "(jako ktoś, kto zastanawiał się, czemu nikt mu nic nie mówi)"),
}
S = {}
S[2] = {
    "en": ("1.talk while you walk", "people say more when they don't have to look at you. i used to ask big questions across a table and get short answers back. on a walk, the hard stuff _comes out_ on its own."),
    "tr": ("1.yürürken konuş", "insanlar sana bakmak zorunda olmadıklarında daha çok şey anlatır. eskiden masanın karşısından büyük sorular sorar, kısa cevaplar alırdım. yürürken zor konular kendiliğinden _ortaya çıkar_."),
    "hu": ("1.séta közben beszélgess", "az emberek többet mondanak, ha nem kell rád nézniük. régen az asztal túloldaláról tettem fel nagy kérdéseket, és rövid válaszokat kaptam. séta közben a nehéz dolgok maguktól _előjönnek_."),
    "pt-BR": ("1.converse enquanto caminha", "as pessoas falam mais quando não precisam olhar pra você. eu fazia perguntas grandes do outro lado da mesa e recebia respostas curtas. numa caminhada, os assuntos difíceis _aparecem_ sozinhos."),
    "sr": ("1.pričaj dok šetaš", "ljudi kažu više kad ne moraju da te gledaju. postavljao sam velika pitanja preko stola i dobijao kratke odgovore. u šetnji teške stvari same _izađu na videlo_."),
    "it": ("1.parla mentre cammini", "le persone dicono di più quando non devono guardarti. facevo domande importanti dall'altra parte del tavolo e ricevevo risposte brevi. durante una passeggiata, le cose difficili _vengono fuori_ da sole."),
    "pl": ("1.rozmawiaj podczas spaceru", "ludzie mówią więcej, kiedy nie muszą na ciebie patrzeć. zadawałem wielkie pytania przez stół i dostawałem krótkie odpowiedzi. na spacerze trudne sprawy same _wychodzą na wierzch_."),
}
S[3] = {
    "en": ("2.ask twice", "the first \"how are you\" gets \"fine\". the second one, softer, gets the truth. i used to accept \"fine\" and move straight on. asking again shows you _actually want to know_."),
    "tr": ("2.iki kez sor", "ilk \"nasılsın\" sorusu \"iyiyim\" cevabını alır. ikincisi, daha yumuşak olanı, gerçeği. eskiden \"iyiyim\"i kabul edip hemen geçerdim. tekrar sormak, _gerçekten bilmek istediğini_ gösterir."),
    "hu": ("2.kérdezz rá kétszer", "az első „hogy vagy” után jön a „jól”. a második, halkabb kérdés után jön az igazság. régen elfogadtam a „jól”-t, és rögtön továbbléptem. ha újra kérdezel, látják, hogy _tényleg tudni akarod_."),
    "pt-BR": ("2.pergunte duas vezes", "o primeiro \"tudo bem?\" recebe um \"tudo\". o segundo, mais suave, recebe a verdade. eu aceitava o \"tudo\" e seguia em frente. perguntar de novo mostra que você _quer mesmo saber_."),
    "sr": ("2.pitaj dvaput", "na prvo „kako si” dobiješ „dobro”. na drugo, tiše, dobiješ istinu. prihvatao sam to „dobro” i odmah išao dalje. kad pitaš ponovo, pokazuješ da _stvarno želiš da znaš_."),
    "it": ("2.chiedi due volte", "il primo \"come stai\" riceve un \"bene\". il secondo, più dolce, riceve la verità. accettavo il \"bene\" e passavo oltre. chiedere di nuovo mostra che _vuoi davvero saperlo_."),
    "pl": ("2.zapytaj dwa razy", "na pierwsze „jak się masz” słyszysz „dobrze”. na drugie, łagodniejsze, słyszysz prawdę. przyjmowałem to „dobrze” i od razu szedłem dalej. pytając znowu, pokazujesz, że _naprawdę chcesz wiedzieć_."),
}
S[4] = {
    "en": ("3.stay for the last half hour", "people open up at the end of the night, when it's just two of you doing the washing up. i used to leave the second things wound down. the last half hour is where people _get honest_."),
    "tr": ("3.son yarım saate kal", "insanlar gecenin sonunda, bulaşığı yıkayan sadece ikiniz kaldığında açılır. eskiden ortam sakinleşir sakinleşmez giderdim. son yarım saat, insanların _dürüstleştiği_ andır."),
    "hu": ("3.maradj az utolsó fél órára", "az emberek az este végén nyílnak meg, amikor már csak ketten mosogattok. régen leléptem, amint lecsendesedett a buli. az utolsó fél órában lesznek az emberek _őszinték_."),
    "pt-BR": ("3.fique pra última meia hora", "as pessoas se abrem no fim da noite, quando sobram só vocês dois lavando a louça. eu ia embora assim que as coisas acalmavam. a última meia hora é quando as pessoas _ficam sinceras_."),
    "sr": ("3.ostani poslednjih pola sata", "ljudi se otvaraju na kraju večeri, kad ostanete samo vas dvoje i perete sudove. odlazio sam čim bi se sve smirilo. u poslednjih pola sata ljudi postanu _iskreni_."),
    "it": ("3.resta per l'ultima mezz'ora", "le persone si aprono a fine serata, quando restate solo voi due a lavare i piatti. me ne andavo appena le cose si calmavano. l'ultima mezz'ora è quando la gente _diventa sincera_."),
    "pl": ("3.zostań na ostatnie pół godziny", "ludzie otwierają się pod koniec wieczoru, kiedy zostajecie we dwoje przy zmywaniu. wychodziłem, gdy tylko wszystko się uspokajało. w ostatnie pół godziny ludzie _stają się szczerzy_."),
}
# LA slide Bovary : sa slide de pub (son app blocker), dans sa voix.
S[5] = {
    "en": ("4.ask when they go quiet", "a friend going quiet is easy to miss, and easier to ignore when you don't know what to say. i used to stay silent and only found out my best friend was struggling _weeks later_.\n\npro tip: learn one new word a day with bovary. now i actually have the words to ask someone if they're _okay_."),
    "tr": ("4.sessizleştiklerinde sor", "bir arkadaşın sessizleşmesini kaçırmak kolaydır, ne diyeceğini bilmiyorsan görmezden gelmek daha da kolay. eskiden susardım ve en yakın arkadaşımın zor zamanlar geçirdiğini _haftalar sonra_ öğrendim.\n\nküçük bir tavsiye: bovary ile her gün yeni bir kelime öğren. artık birine _iyi olup olmadığını_ soracak kelimelerim var."),
    "hu": ("4.kérdezz rá, ha elcsendesednek", "könnyű nem észrevenni, ha egy barátod elcsendesedik, és még könnyebb elsiklani felette, ha nem tudod, mit mondj. régen hallgattam, és csak _hetekkel később_ tudtam meg, hogy a legjobb barátom nehéz időszakon megy át.\n\ntipp: tanulj minden nap egy új szót a bovaryval. most már megvannak a szavaim, hogy megkérdezzem, _jól van-e_ valaki."),
    "pt-BR": ("4.pergunte quando eles ficam quietos", "é fácil não perceber um amigo ficando quieto, e mais fácil ainda ignorar quando você não sabe o que dizer. eu ficava calado e só descobri que meu melhor amigo estava mal _semanas depois_.\n\ndica: aprenda uma palavra nova por dia com o bovary. agora eu tenho as palavras pra perguntar se alguém _está bem_."),
    "sr": ("4.pitaj kad utihnu", "lako je ne primetiti kad prijatelj utihne, a još lakše prećutati kad ne znaš šta da kažeš. ćutao sam i tek _nedeljama kasnije_ saznao da je moj najbolji drug prolazio kroz težak period.\n\nsavet: uči jednu novu reč dnevno uz bovary. sad stvarno imam reči da pitam nekoga da li je _dobro_."),
    "it": ("4.chiedi quando si fanno silenziosi", "è facile non accorgersi di un amico che si fa silenzioso, e ancora più facile ignorarlo quando non sai cosa dire. stavo zitto e ho scoperto che il mio migliore amico stava male solo _settimane dopo_.\n\nconsiglio: impara una parola nuova al giorno con bovary. ora ho davvero le parole per chiedere a qualcuno se _sta bene_."),
    "pl": ("4.zapytaj, gdy ktoś cichnie", "łatwo przeoczyć, że przyjaciel cichnie, a jeszcze łatwiej to zignorować, kiedy nie wiesz, co powiedzieć. milczałem i dopiero _po tygodniach_ dowiedziałem się, że mój najlepszy przyjaciel miał ciężki czas.\n\nrada: ucz się jednego nowego słowa dziennie z bovary. teraz naprawdę mam słowa, żeby zapytać kogoś, czy _wszystko w porządku_."),
}
S[6] = {
    "en": ("5.tell them it's normal", "when someone admits something, say \"that's so normal\". i used to say \"oh\" and change the subject. hearing they're _not the only one_ is what makes people tell you the rest."),
    "tr": ("5.bunun normal olduğunu söyle", "biri bir şey itiraf ettiğinde \"bu çok normal\" de. eskiden \"hı\" deyip konuyu değiştirirdim. _yalnız olmadıklarını_ duymak, insanların gerisini de anlatmasını sağlar."),
    "hu": ("5.mondd, hogy ez normális", "ha valaki bevall valamit, mondd, hogy „ez teljesen normális”. régen annyit mondtam, „ó”, és témát váltottam. ha hallják, hogy _nem ők az egyetlenek_, a többit is elmondják."),
    "pt-BR": ("5.diga que é normal", "quando alguém confessa algo, diga \"isso é super normal\". eu dizia \"ah\" e mudava de assunto. ouvir que _não é o único_ é o que faz a pessoa te contar o resto."),
    "sr": ("5.reci im da je to normalno", "kad ti neko nešto prizna, reci „to je sasvim normalno”. govorio sam „aha” i menjao temu. kad čuju da _nisu jedini_, ljudi ti ispričaju i ostalo."),
    "it": ("5.digli che è normale", "quando qualcuno ti confessa qualcosa, di' \"è normalissimo\". io dicevo \"ah\" e cambiavo argomento. sentirsi dire che _non sono gli unici_ è ciò che fa raccontare alle persone il resto."),
    "pl": ("5.powiedz, że to normalne", "kiedy ktoś się do czegoś przyznaje, powiedz „to zupełnie normalne”. mówiłem „aha” i zmieniałem temat. kiedy ludzie słyszą, że _nie są jedyni_, opowiadają ci resztę."),
}
LEGENDES = {
    "en": "#friendship #mentalhealth #socialskills",
    "tr": "#arkadaşlık #ruhsağlığı #sosyalbeceriler",
    "hu": "#barátság #mentálisegészség #szociáliskészségek",
    "pt-BR": "#amizade #saúdemental #habilidadessociais",
    "sr": "#prijateljstvo #mentalnozdravlje #socijalneveštine",
    "it": "#amicizia #salutementale #abilitàsociali",
    "pl": "#przyjaźń #zdrowiepsychiczne #umiejętnościspołeczne",
}
# Ses boîtes (outils/gabarit.py) [x, y, l, h], la ligne de base de la dernière
# ligne de son titre (haut + 60), les lignes permises, l'écart du texte.
MISE = {
    1: ([492, 633, 481, 358], 614, 4, 65),
    2: ([108, 511, 444, 329], 491, 2, 66),
    3: ([107, 511, 445, 329], 491, 2, 66),
    4: ([108, 511, 444, 329], 491, 2, 66),
    5: ([537, 352, 435, 584], 333, 2, 66, "03_word-detail.jpg"),
    6: ([528, 511, 444, 330], 492, 2, 65),
}
ecrire_post(
    "gj-002", POST, 187600, "2026-12-04", COUV, S, LEGENDES,
    {"titre": "original sound - carnage", "url": "https://www.tiktok.com/music/original-sound-carnage-7586150115530918676"},
    MISE,
    "Son 187,6 k. Ses 6 slides et ses photos gardées, ses textes dans les 7 langues ; sa slide de pub (« 4.look up when they go quiet », son app blocker et sa capture) devient la slide Bovary « 4.ask when they go quiet », dans sa voix, avec l'écran d'un mot de Bovary dans la langue dans le cadre de sa capture.",
)
