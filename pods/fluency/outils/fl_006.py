# fl-006 : « The hardest speeches ever delivered in history, ranked. » (@fluencytok, 11/12, 178 k).
from gabarit import T, C, blocs, couverture, carte, capture, ecrire

SON = "https://www.tiktok.com/@fluencytok/photo/7717967517460942102"
TITRES = {
    "en": "The hardest speeches ever\ndelivered in history, ranked.",
    "tr": "Tarihte yapılmış en sert konuşmalar, sıralı.",
    "hu": "A történelem legkeményebb beszédei, rangsorolva.",
    "pt-BR": "Os discursos mais duros já feitos na história, ranqueados.",
    "sr": "Najoštriji govori ikada održani u istoriji, rangirani.",
    "it": "I discorsi più duri mai pronunciati nella storia, in classifica.",
    "pl": "Najostrzejsze przemówienia w historii – ranking.",
}

s1 = dict(blocs=[couverture(340, 221, 856, 520)], evite=[[168, 520, 747, 444]], textes={l: [t] for l, t in TITRES.items()})

ev2 = [[354, 761, 622, 452]]
s2 = dict(blocs=blocs([T(248, 2), C(395, 3, 697, 600), C(583, 2, 679, 600, gras=True)], ev2), evite=ev2, textes={
    "en": ["5 - Boudica Speech before her final battle, 60–61\u00a0AD", "Before confronting the Roman army, the warrior queen reportedly addressed her followers:", "“This is a woman's resolve; as for men, they may live and be slaves.”"],
    "tr": ["5 - Boudika, son savaşından önceki konuşması, MS\u00a060–61", "Roma ordusuyla karşılaşmadan önce savaşçı kraliçenin taraftarlarına şöyle seslendiği anlatılır:", "“Bu bir kadının kararlılığıdır; erkeklere gelince, yaşasınlar ve köle olsunlar.”"],
    "hu": ["5 - Boudica beszéde az utolsó csatája előtt, i.\u00a0sz.\u00a060–61", "Mielőtt szembeszállt a római sereggel, a harcos királynő állítólag így szólt követőihez:", "„Ez egy asszony elszántsága; a férfiak pedig éljenek csak, és legyenek rabszolgák.”"],
    "pt-BR": ["5 - Boudica, discurso antes de sua última batalha, 60–61\u00a0d.C.", "Antes de enfrentar o exército romano, a rainha guerreira teria se dirigido a seus seguidores:", "“Esta é a resolução de uma mulher; quanto aos homens, que vivam e sejam escravos.”"],
    "sr": ["5 - Budika, govor pred poslednju bitku, 60–61.\u00a0n.\u00a0e.", "Pre nego što se suočila s rimskom vojskom, kraljica ratnica se navodno ovako obratila svojim sledbenicima:", "„Ovo je odlučnost jedne žene; a muškarci, neka žive i budu robovi.“"],
    "it": ["5 - Boudicca, discorso prima della sua ultima battaglia, 60–61\u00a0d.C.", "Prima di affrontare l’esercito romano, la regina guerriera si sarebbe rivolta ai suoi seguaci:", "“Questa è la risolutezza di una donna; quanto agli uomini, vivano pure e siano schiavi.”"],
    "pl": ["5 - Boudika, mowa przed ostatnią bitwą, 60–61\u00a0n.e.", "Przed starciem z rzymską armią królowa wojowniczka miała zwrócić się do swoich zwolenników:", "„Takie jest postanowienie kobiety; mężczyźni niech sobie żyją i będą niewolnikami.”"],
})

ev3 = [[569, 716, 403, 556]]
s3 = dict(blocs=blocs([T(250), C(352, 2, 738, 640), C(493, 2, 675, 640, gras=True), C(634, 2, 626, 640, zh=91)], ev3), evite=ev3, textes={
    "en": ["4 - Elizabeth I Speech at Tilbury, 1588", "Facing the threat of a Spanish invasion, Elizabeth declared:", "“I have the heart and stomach of a king.”", "She refused to let her gender be perceived as a weakness."],
    "tr": ["4 - I. Elizabeth, Tilbury Konuşması, 1588", "İspanyol işgali tehdidi karşısında Elizabeth şöyle dedi:", "“Bende bir kralın yüreği ve cesareti var.”", "Kadın olmasının bir zayıflık sayılmasına izin vermedi."],
    "hu": ["4 - I. Erzsébet tilburyi beszéde, 1588", "A spanyol invázió fenyegetésével szemben Erzsébet kijelentette:", "„Nekem egy király szíve és bátorsága van.”", "Nem engedte, hogy a nemét gyengeségnek lássák."],
    "pt-BR": ["4 - Elizabeth I, discurso em Tilbury, 1588", "Diante da ameaça de uma invasão espanhola, Elizabeth declarou:", "“Tenho o coração e a coragem de um rei.”", "Ela não deixou que ser mulher fosse visto como fraqueza."],
    "sr": ["4 - Elizabeta I, govor u Tilberiju, 1588", "Suočena s pretnjom španske invazije, Elizabeta je izjavila:", "„Imam srce i hrabrost kralja.“", "Nije dozvolila da se njen pol vidi kao slabost."],
    "it": ["4 - Elisabetta I, discorso di Tilbury, 1588", "Di fronte alla minaccia di un’invasione spagnola, Elisabetta dichiarò:", "“Ho il cuore e il coraggio di un re.”", "Non permise che l’essere donna fosse visto come una debolezza."],
    "pl": ["4 - Elżbieta I, mowa w Tilbury, 1588", "W obliczu groźby hiszpańskiej inwazji Elżbieta oświadczyła:", "„Mam serce i odwagę króla.”", "Nie pozwoliła, by jej płeć uznano za słabość."],
})

ev4 = [[264, 842, 712, 400]]
s4 = dict(blocs=blocs([T(294, 2), C(439, 4, 626, 525), C(674, 2, 647, 560, gras=True)], ev4), evite=ev4, textes={
    "en": ["3 - Nelson Mandela\nSpeech from the Dock, 1964", "Facing a potential death sentence, Mandela defended his vision of a free and democratic society.", "“But if needs be, it is an ideal for which I am prepared to die.”"],
    "tr": ["3 - Nelson Mandela\nSanık Sandalyesinden Konuşma, 1964", "Olası bir idam cezasıyla karşı karşıyayken Mandela, özgür ve demokratik bir toplum vizyonunu savundu.", "“Ama gerekirse, uğruna ölmeye hazır olduğum bir idealdir.”"],
    "hu": ["3 - Nelson Mandela\nBeszéd a vádlottak padjáról, 1964", "Mandela a halálbüntetés lehetőségével szembenézve a szabad és demokratikus társadalom eszméje mellett állt ki.", "„De ha kell, ez olyan eszmény, amelyért kész vagyok meghalni.”"],
    "pt-BR": ["3 - Nelson Mandela\nDiscurso do banco dos réus, 1964", "Diante de uma possível pena de morte, Mandela defendeu sua visão de uma sociedade livre e democrática.", "“Mas, se for preciso, é um ideal pelo qual estou preparado para morrer.”"],
    "sr": ["3 - Nelson Mandela\nGovor sa optuženičke klupe, 1964", "Suočen sa mogućom smrtnom kaznom, Mandela je branio svoju viziju slobodnog i demokratskog društva.", "„Ali ako bude potrebno, to je ideal za koji sam spreman da umrem.“"],
    "it": ["3 - Nelson Mandela\nDiscorso dal banco degli imputati, 1964", "Di fronte a una possibile condanna a morte, Mandela difese la sua visione di una società libera e democratica.", "“Ma, se necessario, è un ideale per il quale sono pronto a morire.”"],
    "pl": ["3 - Nelson Mandela\nMowa z ławy oskarżonych, 1964", "W obliczu możliwego wyroku śmierci Mandela bronił wizji wolnego i demokratycznego społeczeństwa.", "„Ale jeśli trzeba, jest to ideał, za który jestem gotów umrzeć.”"],
})

# Sa pub (Rhetoric) devient LA slide Bovary : son texte exact (« with Bovary », deux fois), une capture de Bovary, sa carte App Store refaite.
ecran5 = [108, 399, 366, 749]
mag5, eff5 = carte(510, 759)
ev5 = [ecran5, [510, 759, 462, 169]]
s5 = dict(app=True, blocs=blocs([T(280), C(464, 4, 933, 430, x=527)], ev5, chaine=False, max_bas=749), evite=ev5,
          effacer=[[100, 391, 382, 765]] + eff5, capture=capture("07_topics.jpg", ecran5), magasin=mag5, textes={
    "en": ["Practice your debating skills with Bovary", "Practise speaking, improvisation, presenting and persuasion with Bovary."],
    "tr": ["Münazara becerilerini Bovary ile çalış", "Konuşmayı, doğaçlamayı, sunum yapmayı ve ikna etmeyi Bovary ile çalış."],
    "hu": ["Fejleszd vitakészséged a Bovaryval", "Gyakorold a beszédet, az improvizációt, a prezentálást és a meggyőzést a Bovaryval."],
    "pt-BR": ["Pratique o debate com o Bovary", "Pratique fala, improvisação, apresentações e persuasão com o Bovary."],
    "sr": ["Vežbaj veštine debatovanja uz Bovary", "Vežbaj govor, improvizaciju, prezentovanje i ubeđivanje uz Bovary."],
    "it": ["Allena le tue doti di dibattito con Bovary", "Esercitati a parlare, improvvisare, presentare e persuadere con Bovary."],
    "pl": ["Ćwicz debatowanie z Bovary", "Ćwicz mówienie, improwizację, prezentowanie i perswazję z Bovary."],
})

ev6 = [[341, 770, 631, 473]]
s6 = dict(blocs=blocs([T(294), C(387, 4, 651, 560), C(622, 3, 654, 560, gras=True)], ev6), evite=ev6, textes={
    "en": ["2 - Socrates The Apology, 399\u00a0BC", "Facing trial in Athens, Socrates explained that even if his freedom depended on abandoning philosophy, he would refuse.", "“Men of Athens, I honor and love you; but I shall obey God rather than you.”"],
    "tr": ["2 - Sokrates, Savunma, MÖ\u00a0399", "Atina’da yargılanan Sokrates, özgürlüğü felsefeyi bırakmasına bağlı olsa bile bunu reddedeceğini söyledi.", "“Atinalılar, sizi sayar ve severim; ama size değil, Tanrı’ya itaat edeceğim.”"],
    "hu": ["2 - Szókratész védőbeszéde, i.\u00a0e.\u00a0399", "Szókratész a perén kijelentette: a szabadságáért sem hagyna fel a filozófiával.", "„Athéniak, tisztellek és szeretlek titeket, de az istennek engedelmeskedem, nem nektek.”"],
    "pt-BR": ["2 - Sócrates, Apologia, 399\u00a0a.C.", "Julgado em Atenas, Sócrates disse que se recusaria a abandonar a filosofia, mesmo que sua liberdade dependesse disso.", "“Atenienses, eu vos honro e vos amo; mas obedecerei antes a Deus que a vós.”"],
    "sr": ["2 - Sokrat, Odbrana, 399.\u00a0p.\u00a0n.\u00a0e.", "Na suđenju u Atini Sokrat je objasnio da ne bi napustio filozofiju čak ni kada bi od toga zavisila njegova sloboda.", "„Atinjani, poštujem vas i volim, ali pre ću slušati boga nego vas.“"],
    "it": ["2 - Socrate, Apologia, 399\u00a0a.C.", "Processato ad Atene, Socrate spiegò che, anche se la sua libertà fosse dipesa dall’abbandonare la filosofia, avrebbe rifiutato.", "“Ateniesi, io vi onoro e vi amo; ma obbedirò al dio piuttosto che a voi.”"],
    "pl": ["2 - Sokrates, Apologia, 399\u00a0r.\u00a0p.n.e.", "Na procesie w Atenach Sokrates oświadczył, że nie porzuci filozofii, nawet za cenę wolności.", "„Ateńczycy, szanuję was i kocham, lecz będę słuchał boga, nie was.”"],
})

ev7 = [[549, 675, 423, 567]]
s7 = dict(blocs=blocs([T(294, 2), C(440, 5, 524, 425), C(722, 4, 525, 425, gras=True)], ev7), evite=ev7, textes={
    "en": ["1 - Alexander the Great The Opis Mutiny, 324\u00a0BC", "When his own soldiers turned against him, Alexander reminded them that he had endured the same hardships as them.", "“Whoever of you has wounds, let him strip and show them, and I will show mine in turn.”"],
    "tr": ["1 - Büyük İskender, Opis İsyanı, MÖ\u00a0324", "Kendi askerleri ona karşı ayaklandığında İskender, onlarla aynı zorluklara katlandığını hatırlattı.", "“Aranızda yarası olan soyunup göstersin; ben de sırayla benimkileri göstereyim.”"],
    "hu": ["1 - Nagy Sándor, az opiszi lázadás, i.\u00a0e.\u00a0324", "Amikor saját katonái fellázadtak ellene, Sándor emlékeztette őket, hogy ugyanazokat a megpróbáltatásokat viselte el, mint ők.", "„Akinek közületek sebei vannak, vetkőzzön le és mutassa meg, én pedig megmutatom a magamét.”"],
    "pt-BR": ["1 - Alexandre, o Grande, o motim de Ópis, 324\u00a0a.C.", "Quando seus próprios soldados se voltaram contra ele, Alexandre lembrou que havia sofrido as mesmas privações que eles.", "“Quem de vós tiver feridas, que se dispa e as mostre, e eu mostrarei as minhas.”"],
    "sr": ["1 - Aleksandar Veliki, pobuna u Opisu, 324.\u00a0p.\u00a0n.\u00a0e.", "Kada su se njegovi vojnici okrenuli protiv njega, Aleksandar ih je podsetio da je podneo iste nedaće kao i oni.", "„Ko od vas ima rane, neka se svuče i pokaže ih, a ja ću pokazati svoje.“"],
    "it": ["1 - Alessandro Magno, l’ammutinamento di Opis, 324\u00a0a.C.", "Quando i suoi stessi soldati gli si rivoltarono contro, Alessandro ricordò loro di aver patito le loro stesse fatiche.", "“Chi di voi ha ferite si spogli e le mostri, e io mostrerò a mia volta le mie.”"],
    "pl": ["1 - Aleksander Wielki, bunt w Opis, 324\u00a0r.\u00a0p.n.e.", "Gdy własni żołnierze zwrócili się przeciwko niemu, Aleksander przypomniał im, że znosił te same trudy co oni.", "„Kto z was ma rany, niech się rozbierze i je pokaże, a ja pokażę swoje.”"],
})

ecrire("fl-006", SON, 178400, "2026-12-11", "The hardest speeches ever delivered in history, ranked.",
       {"titre": "son original", "url": "https://www.tiktok.com/music/son-original-7203432977001368326"},
       "Remake de son post du 11/12 (178 k). Ses 7 slides gardées, ses textes réécrits ; sa slide 5 (pub Rhetoric) devient LA slide Bovary : son texte exact (« with Bovary »), une capture de Bovary (« topics », l'écran seul, dans la langue), sa carte App Store refaite.",
       [s1, s2, s3, s4, s5, s6, s7], TITRES)
