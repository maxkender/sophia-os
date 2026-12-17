# fl-003 : « Ways to open a speech ranked by how powerful they are » (@fluencytok, 12/12, 326 k).
from gabarit import T, C, blocs, couverture, carte, capture, ecrire

SON = "https://www.tiktok.com/@fluencytok/photo/7718462178097106199"
TITRES = {
    "en": "Ways to open a speech ranked\nby how powerful they are",
    "tr": "Konuşmaya başlamanın yolları, güçlerine göre sıralı",
    "hu": "Beszédnyitási módok, erejük szerint rangsorolva",
    "pt-BR": "Formas de abrir um discurso, ranqueadas pelo poder",
    "sr": "Načini da otvoriš govor, rangirani po tome koliko su moćni",
    "it": "Modi per aprire un discorso, in classifica per quanto sono potenti",
    "pl": "Sposoby na rozpoczęcie przemówienia – ranking według siły",
}

s1 = dict(blocs=[couverture(339, 187, 890, 510)], evite=[[224, 510, 632, 632]], textes={l: [t] for l, t in TITRES.items()})

ev2 = [[375, 645, 597, 597]]
s2 = dict(blocs=blocs([T(248), C(347, 5, 706, 620)], ev2), evite=ev2, textes={
    "en": ["5 - The rhetorical question", "“When was the last time you did something for the first time?” Forces your audience to participate mentally before you've even made your first point. Effective, but predictable."],
    "tr": ["5 - Retorik soru", "“En son ne zaman bir şeyi ilk kez yaptın?” Daha ilk fikrini söylemeden dinleyicilerini zihnen katılmaya zorlar. Etkili ama tahmin edilebilir."],
    "hu": ["5 - A szónoki kérdés", "„Mikor csináltál utoljára valamit először?” Arra kényszeríti a hallgatóságot, hogy gondolatban részt vegyen, még mielőtt kifejtenéd az első gondolatodat. Hatásos, de kiszámítható."],
    "pt-BR": ["5 - A pergunta retórica", "“Quando foi a última vez que você fez algo pela primeira vez?” Obriga a plateia a participar mentalmente antes mesmo de você apresentar seu primeiro argumento. Eficaz, mas previsível."],
    "sr": ["5 - Retoričko pitanje", "„Kada si poslednji put uradio nešto prvi put?“ Tera publiku da mentalno učestvuje pre nego što izneseš i prvu poentu. Delotvorno, ali predvidivo."],
    "it": ["5 - La domanda retorica", "“Quand’è stata l’ultima volta che hai fatto qualcosa per la prima volta?” Costringe il pubblico a partecipare mentalmente prima ancora che tu abbia esposto il primo punto. Efficace, ma prevedibile."],
    "pl": ["5 - Pytanie retoryczne", "„Kiedy ostatnio zrobiłeś coś po raz pierwszy?” Zmusza słuchaczy do udziału w myślach, zanim jeszcze przedstawisz pierwszy argument. Skuteczne, ale przewidywalne."],
})

ev3 = [[352, 621, 620, 621]]
s3 = dict(blocs=blocs([T(251), C(351, 4, 745, 650)], ev3), evite=ev3, textes={
    "en": ["4 - The confession", "“Three years ago, I was exactly the type of person I'm about to criticise.” Vulnerability disarms an audience. Especially when they expect arrogance."],
    "tr": ["4 - İtiraf", "“Üç yıl önce, tam da eleştirmek üzere olduğum türden biriydim.” Kırılganlık dinleyiciyi silahsızlandırır. Hele de kibir bekliyorlarsa."],
    "hu": ["4 - A vallomás", "„Három éve pontosan olyan ember voltam, akit most bírálni fogok.” A sebezhetőség lefegyverzi a hallgatóságot. Főleg, ha arroganciára számítanak."],
    "pt-BR": ["4 - A confissão", "“Três anos atrás, eu era exatamente o tipo de pessoa que estou prestes a criticar.” A vulnerabilidade desarma a plateia. Principalmente quando ela espera arrogância."],
    "sr": ["4 - Priznanje", "„Pre tri godine bio sam baš onakva osoba kakvu ću sada kritikovati.“ Ranjivost razoružava publiku. Pogotovo kada očekuje aroganciju."],
    "it": ["4 - La confessione", "“Tre anni fa ero esattamente il tipo di persona che sto per criticare.” La vulnerabilità disarma il pubblico. Soprattutto quando si aspetta arroganza."],
    "pl": ["4 - Wyznanie", "„Trzy lata temu byłem dokładnie takim człowiekiem, jakiego zaraz skrytykuję.” Przyznanie się do słabości rozbraja słuchaczy. Zwłaszcza gdy spodziewają się arogancji."],
})

ev4 = [[383, 692, 589, 589]]
s4 = dict(blocs=blocs([T(294), C(398, 5, 745, 650)], ev4), evite=ev4, textes={
    "en": ["3 - The uncomfortable truth", "“Most of you will leave this room, agree with everything I've said, and change absolutely nothing.” Challenge your audience's perception of themselves. Give them something to prove."],
    "tr": ["3 - Rahatsız edici gerçek", "“Çoğunuz bu salondan söylediğim her şeye katılarak çıkacak ve kesinlikle hiçbir şeyi değiştirmeyeceksiniz.” Dinleyicilerinin kendilerine bakışını sına. Onlara kanıtlayacak bir şey ver."],
    "hu": ["3 - A kellemetlen igazság", "„A legtöbben úgy mentek ki ebből a teremből, hogy mindennel egyetértetek, amit mondtam, és semmin sem változtattok.” Kérdőjelezd meg, hogyan látja magát a hallgatóságod. Adj nekik valamit, amit bizonyíthatnak."],
    "pt-BR": ["3 - A verdade incômoda", "“A maioria de vocês vai sair desta sala, concordar com tudo o que eu disse e não mudar absolutamente nada.” Desafie a forma como a plateia se vê. Dê a ela algo a provar."],
    "sr": ["3 - Neprijatna istina", "„Većina vas će izaći iz ove sale, složiti se sa svim što sam rekao i ne promeniti apsolutno ništa.“ Uzdrmaj sliku koju publika ima o sebi. Daj joj nešto što treba da dokaže."],
    "it": ["3 - La verità scomoda", "“La maggior parte di voi uscirà da questa sala d’accordo con tutto ciò che ho detto e non cambierà assolutamente nulla.” Sfida l’immagine che il pubblico ha di sé. Dagli qualcosa da dimostrare."],
    "pl": ["3 - Niewygodna prawda", "„Większość z was wyjdzie z tej sali, zgodzi się ze wszystkim, co powiedziałem, i nie zmieni absolutnie niczego.” Podważ to, jak słuchacze postrzegają samych siebie. Daj im coś do udowodnienia."],
})

ecran5 = [570, 441, 365, 747]
mag5, eff5 = carte(78, 713, h=168)
ev5 = [ecran5, [78, 713, 462, 168]]
s5 = dict(app=True, blocs=blocs([T(290), C(415, 4, 515, 430)], ev5, chaine=False, max_bas=703), evite=ev5,
          effacer=[[562, 433, 381, 763]] + eff5, capture=capture("04_games.jpg", ecran5), magasin=mag5, textes={
    "en": ["Train your fluency like a muscle", "Practise speaking, improvisation, presenting and persuasion with Bovary."],
    "tr": ["Akıcılığını bir kas gibi çalıştır", "Konuşmayı, doğaçlamayı, sunum yapmayı ve ikna etmeyi Bovary ile çalış."],
    "hu": ["Eddzd a beszédedet, mint egy izmot", "Gyakorold a beszédet, az improvizációt, a prezentálást és a meggyőzést a Bovaryval."],
    "pt-BR": ["Treine sua fluência como um músculo", "Pratique fala, improvisação, apresentações e persuasão com o Bovary."],
    "sr": ["Treniraj tečnost govora kao mišić", "Vežbaj govor, improvizaciju, prezentovanje i ubeđivanje uz Bovary."],
    "it": ["Allena la tua fluidità come un muscolo", "Esercitati a parlare, improvvisare, presentare e persuadere con Bovary."],
    "pl": ["Trenuj swoją płynność jak mięsień", "Ćwicz mówienie, improwizację, prezentowanie i perswazję z Bovary."],
})

ev6 = [[377, 548, 595, 694]]
s6 = dict(blocs=blocs([T(237), C(323, 4, 734, 640)], ev6), evite=ev6, textes={
    "en": ["2 - The controversial statement", "“Intelligence is overrated. The world belongs to those who can articulate it.” Make a claim so bold that even those who disagree feel compelled to listen."],
    "tr": ["2 - Tartışmalı ifade", "“Zekâ abartılıyor. Dünya, kendini ifade edebilenlerindir.” Öyle cesur bir iddiada bulun ki, katılmayanlar bile dinlemek zorunda hissetsin."],
    "hu": ["2 - A megosztó kijelentés", "„Az intelligencia túlértékelt. A világ azoké, akik ki tudják fejezni magukat.” Állíts olyan merészet, hogy még az is figyeljen, aki nem ért egyet."],
    "pt-BR": ["2 - A afirmação polêmica", "“A inteligência é superestimada. O mundo é de quem sabe se expressar.” Faça uma afirmação tão ousada que até quem discorda se sinta obrigado a ouvir."],
    "sr": ["2 - Kontroverzna izjava", "„Inteligencija je precenjena. Svet pripada onima koji umeju da se izraze.“ Iznesi tvrdnju toliko smelu da čak i oni koji se ne slažu osete da moraju da slušaju."],
    "it": ["2 - L’affermazione controversa", "“L’intelligenza è sopravvalutata. Il mondo è di chi sa esprimersi.” Fai un’affermazione così audace che anche chi dissente si senta costretto ad ascoltare."],
    "pl": ["2 - Kontrowersyjne stwierdzenie", "„Inteligencja jest przereklamowana. Świat należy do tych, którzy umieją się wysłowić.” Postaw tezę tak śmiałą, by nawet przeciwnicy poczuli, że muszą słuchać."],
})

ev7 = [[251, 761, 721, 481]]
s7 = dict(blocs=blocs([T(295), C(388, 5, 771, 690)], ev7), evite=ev7, textes={
    "en": ["1 - In medias res", "“By the time I realised what I'd done, the entire company had already received the email.” Start in the middle of the most interesting part of your story. Make them desperate for context."],
    "tr": ["1 - In medias res", "“Ne yaptığımı fark ettiğimde e-posta çoktan bütün şirkete ulaşmıştı.” Hikâyenin en ilginç yerinin tam ortasından başla. Onları bağlamı öğrenmeye can atar hâle getir."],
    "hu": ["1 - In medias res", "„Mire rájöttem, mit tettem, az egész cég megkapta az e-mailt.” Kezdd a történeted legérdekesebb részének közepén. Hadd égjenek a vágytól, hogy megtudják az előzményeket."],
    "pt-BR": ["1 - In medias res", "“Quando percebi o que tinha feito, a empresa inteira já tinha recebido o e-mail.” Comece no meio da parte mais interessante da sua história. Deixe a plateia louca por contexto."],
    "sr": ["1 - In medias res", "„Dok sam shvatio šta sam uradio, cela firma je već dobila mejl.“ Počni od sredine najzanimljivijeg dela svoje priče. Neka umiru od želje da saznaju kontekst."],
    "it": ["1 - In medias res", "“Quando mi sono reso conto di cosa avevo fatto, l’intera azienda aveva già ricevuto l’e-mail.” Inizia nel mezzo della parte più interessante della tua storia. Falli morire dalla voglia di conoscere il contesto."],
    "pl": ["1 - In medias res", "„Zanim zorientowałem się, co zrobiłem, cała firma dostała już tego maila.” Zacznij w samym środku najciekawszej części swojej historii. Niech umierają z ciekawości, co było wcześniej."],
})

ecrire("fl-003", SON, 326400, "2026-12-12", "Ways to open a speech ranked by how powerful they are",
       {"titre": "original sound", "url": "https://www.tiktok.com/music/original-sound-7711560391372868365"},
       "Remake de son post du 12/12 (326 k). Ses 7 slides gardées, ses textes réécrits ; sa slide 5 (pub Rhetoric) devient LA slide Bovary : son texte exact (« with Bovary »), une capture de Bovary (« games », l'écran seul, dans la langue), sa carte App Store refaite.",
       [s1, s2, s3, s4, s5, s6, s7], TITRES)
