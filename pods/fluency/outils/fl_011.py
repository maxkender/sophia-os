# fl-011 : « The hardest lines ever spoken in history, ranked. » (@fluencytok, 09/12, 137 k).
# Son autre gabarit : titres en DM Sans 500, paragraphes en Canva Sans (police non libre), refaits en Open Sans.
from gabarit import T, C, blocs, carte, capture, ecrire, ENCRE

SON = "https://www.tiktok.com/@fluencytok/photo/7717281513879915798"
TD = dict(taille=56.8, pas=69, espacement=0, police="dm", decal=43)
CN = dict(taille=38.1, pas=50, espacement=0, police="os", decal=29)
BN = dict(taille=36.7, pas=50, espacement=0, police="os", decal=29)

TITRES = {
    "en": "The hardest lines ever spoken\nin history, ranked.",
    "tr": "Tarihte söylenmiş en sert sözler, sıralı.",
    "hu": "A történelem legkeményebb mondatai, rangsorolva.",
    "pt-BR": "As frases mais duras já ditas na história, ranqueadas.",
    "sr": "Najoštrije rečenice ikada izgovorene u istoriji, rangirane.",
    "it": "Le frasi più dure della storia, in classifica.",
    "pl": "Najostrzejsze słowa w historii – ranking.",
}

# Sa couverture : deux lignes alignées à gauche (x 174), en DM Sans.
couv = dict(id="titre", taille=57.5, pas=69, espacement=0, couleur=ENCRE, police="dm", x=174, largeur=820,
            base=365, min=262, max=484, zone=[164, 311, 820, 140])
s1 = dict(blocs=[couv], evite=[[172, 492, 656, 656]], textes={l: [t] for l, t in TITRES.items()})

ev2 = [[304, 758, 668, 484]]
s2 = dict(blocs=blocs([T(273, st=TD), C(398, 3, 759, 665, st=CN), C(598, 3, 764, 665, gras=True, st=BN)], ev2), evite=ev2, textes={
    "en": ["5 - Cato the Elder", "When asked why other Romans had\nstatues erected in their honour but\nhe didn't, Cato reportedly replied:", "“I would much rather have men ask\nwhy I have no statue, than why I\nhave one.”"],
    "tr": ["5 - Yaşlı Cato", "Neden heykeli olmadığı sorulduğunda Cato’nun şöyle dediği anlatılır:", "“Heykelim neden yok diye sorulmasını, neden var diye sorulmasına yeğlerim.”"],
    "hu": ["5 - Idősebb Cato", "Amikor megkérdezték, miért állítottak más rómaiaknak szobrot, neki pedig nem, Cato állítólag így felelt:", "„Inkább kérdezzék, miért nincs szobrom, mint azt, miért van.”"],
    "pt-BR": ["5 - Catão, o Velho", "Quando perguntaram por que outros romanos tinham estátuas e ele não, Catão teria respondido:", "“Prefiro que perguntem por que não tenho estátua do que por que tenho.”"],
    "sr": ["5 - Katon Stariji", "Kada su ga pitali zašto drugi Rimljani imaju statue u svoju čast, a on nema, Katon je navodno odgovorio:", "„Više volim da ljudi pitaju zašto nemam statuu nego zašto je imam.“"],
    "it": ["5 - Catone il Censore", "Quando gli chiesero perché altri romani avevano statue e lui no, Catone avrebbe risposto:", "“Preferisco che mi si chieda perché non ho una statua, piuttosto che perché ne ho una.”"],
    "pl": ["5 - Katon Starszy", "Zapytany, dlaczego inni Rzymianie mają posągi na swoją cześć, a on nie, Katon miał odpowiedzieć:", "„Wolę, by pytano, czemu nie mam posągu, niż czemu go mam.”"],
})

ev3 = [[297, 770, 674, 472]]
s3 = dict(blocs=blocs([T(273, st=TD), C(379, 4, 594, 492, st=CN), C(629, 2, 579, 492, gras=True, st=BN)], ev3), evite=ev3, textes={
    "en": ["4 - Emperor Vespasian", "As the Roman emperor lay\ndying in 79\u00a0AD, he\nreportedly attempted to\nrise to his feet, declaring:", "“An emperor ought to die\nstanding.”"],
    "tr": ["4 - İmparator Vespasianus", "Roma imparatorunun MS\u00a079’da ölürken ayağa kalkmaya çalışıp şöyle dediği anlatılır:", "“Bir imparator ayakta ölmeli.”"],
    "hu": ["4 - Vespasianus császár", "A római császár i.\u00a0sz.\u00a079-ben a halálos ágyán állítólag megpróbált felállni, és így szólt:", "„Egy császárnak állva kell meghalnia.”"],
    "pt-BR": ["4 - Imperador Vespasiano", "Em seu leito de morte, em 79\u00a0d.C., o imperador romano teria tentado se levantar, dizendo:", "“Um imperador deve morrer de pé.”"],
    "sr": ["4 - Car Vespazijan", "Dok je umirao 79.\u00a0godine nove ere, rimski car je navodno pokušao da ustane, rekavši:", "„Car treba da umre stojeći.“"],
    "it": ["4 - L’imperatore Vespasiano", "Sul letto di morte, nel 79\u00a0d.C., l’imperatore romano avrebbe tentato di alzarsi, dicendo:", "“Un imperatore deve morire in piedi.”"],
    "pl": ["4 - Cesarz Wespazjan", "Umierając w 79\u00a0r.\u00a0n.e., rzymski cesarz miał spróbować wstać, mówiąc:", "„Cesarz powinien umierać na stojąco.”"],
})

ev4 = [[242, 878, 730, 365]]
s4 = dict(blocs=blocs([T(273, st=TD), C(365, 5, 603, 505, st=CN), C(665, 3, 601, 500, gras=True, st=BN)], ev4), evite=ev4, textes={
    "en": ["3 - Epictetus", "Born into slavery, the Stoic\nphilosopher explained that\neven someone who\ncontrolled his body could\nnot control his mind.", "“You will fetter my leg, but\nnot Zeus himself can get\nthe better of my free will.”"],
    "tr": ["3 - Epiktetos", "Köle doğan Stoacı filozofa göre, bedenini yöneten biri bile zihnini yönetemezdi.", "“Bacağımı zincirleyebilirsin ama özgür irademi Zeus bile yenemez.”"],
    "hu": ["3 - Epiktétosz", "A rabszolgának született sztoikus filozófus elmagyarázta: aki a testét uralja, az sem uralhatja az elméjét.", "„Megbilincselheted a lábamat, de a szabad akaratomat maga Zeusz sem győzheti le.”"],
    "pt-BR": ["3 - Epicteto", "Nascido escravo, o filósofo estoico explicou que nem quem controlava seu corpo podia controlar sua mente.", "“Você pode acorrentar minha perna, mas nem Zeus pode vencer meu livre-arbítrio.”"],
    "sr": ["3 - Epiktet", "Rođen kao rob, stoički filozof je objasnio da ni onaj ko vlada njegovim telom ne može da vlada njegovim umom.", "„Možeš da mi okuješ nogu, ali moju slobodnu volju ni sam Zevs ne može da savlada.“"],
    "it": ["3 - Epitteto", "Nato schiavo, il filosofo stoico spiegò che nemmeno chi controllava il suo corpo poteva controllare la sua mente.", "“Puoi incatenarmi la gamba, ma la mia volontà non la vince neppure Zeus.”"],
    "pl": ["3 - Epiktet", "Urodzony jako niewolnik filozof stoicki tłumaczył, że nawet ten, kto panuje nad jego ciałem, nie zapanuje nad jego umysłem.", "„Możesz skuć mi nogę, ale mojej wolnej woli nie pokona nawet sam Zeus.”"],
})

ev5 = [[350, 755, 622, 487]]
s5 = dict(blocs=blocs([T(243, st=TD), C(344, 2, 903, 840, st=CN), C(494, 1, 1014, 940, gras=True, st=BN), C(594, 1, 439, 840, st=CN), C(694, 1, 877, 940, gras=True, st=BN)], ev5), evite=ev5, textes={
    "en": ["2 - Alexander the Great", "When Darius III offered Alexander generous\npeace terms, his general Parmenion said:", "“If I were Alexander, I would accept these terms.”", "Alexander replied:", "“And so indeed would I, were I Parmenio.”"],
    "tr": ["2 - Büyük İskender", "III. Darius cömert bir barış önerince general Parmenion şöyle dedi:", "“İskender olsaydım bu şartları kabul ederdim.”", "İskender şöyle cevap verdi:", "“Ben de Parmenion olsaydım öyle yapardım.”"],
    "hu": ["2 - Nagy Sándor", "Amikor III.\u00a0Dareiosz nagyvonalú békét ajánlott, Parmenión hadvezér így szólt:", "„Ha Sándor lennék, elfogadnám a feltételeket.”", "Sándor így felelt:", "„Én is, ha Parmenión lennék.”"],
    "pt-BR": ["2 - Alexandre, o Grande", "Quando Dario III ofereceu uma paz generosa, o general Parmênio disse:", "“Se eu fosse Alexandre, aceitaria estes termos.”", "Alexandre respondeu:", "“Eu também, se fosse Parmênio.”"],
    "sr": ["2 - Aleksandar Veliki", "Kada je Darije III ponudio velikodušan mir, general Parmenion je rekao:", "„Da sam Aleksandar, prihvatio bih ove uslove.“", "Aleksandar je odgovorio:", "„I ja bih, da sam Parmenion.“"],
    "it": ["2 - Alessandro Magno", "Quando Dario III offrì una pace generosa, il generale Parmenione disse:", "“Se fossi Alessandro, accetterei queste condizioni.”", "Alessandro rispose:", "“Anch’io, se fossi Parmenione.”"],
    "pl": ["2 - Aleksander Wielki", "Gdy Dariusz III zaoferował hojny pokój, wódz Parmenion powiedział:", "„Na miejscu Aleksandra przyjąłbym te warunki.”", "Aleksander odpowiedział:", "„Ja też, gdybym był Parmenionem.”"],
})

# Sa pub (Rhetoric) devient LA slide Bovary. Son paragraphe vante une fonction de Rhetoric que Bovary n'a pas
# (« 30 seconds to defend ridiculous opinions against a judge ») : faits vrais d'abord, il prend le texte exact
# d'une autre de ses pubs (fl-008), son titre gardé.
ecran6 = [108, 401, 334, 689]
mag6, eff6 = carte(489, 745, l=460, h=167)
ev6 = [ecran6, [489, 745, 460, 167]]
s6 = dict(app=True, blocs=blocs([T(273, st=TD), C(410, 5, 999, 530, x=491, st=CN)], ev6, chaine=False, max_bas=735), evite=ev6,
          effacer=[[100, 393, 350, 705]] + eff6, capture=capture("04_games.jpg", ecran6), magasin=mag6, textes={
    "en": ["Train your verbal fluency", "Practise speaking, improvisation and persuasion with Bovary."],
    "tr": ["Sözel akıcılığını çalıştır", "Konuşmayı, doğaçlamayı ve ikna etmeyi Bovary ile çalış."],
    "hu": ["Fejleszd a beszédkészséged", "Gyakorold a beszédet, az improvizációt és a meggyőzést a Bovaryval."],
    "pt-BR": ["Treine sua fluência verbal", "Pratique fala, improvisação e persuasão com o Bovary."],
    "sr": ["Treniraj verbalnu tečnost", "Vežbaj govor, improvizaciju i ubeđivanje uz Bovary."],
    "it": ["Allena la tua fluidità verbale", "Esercitati a parlare, improvvisare e persuadere con Bovary."],
    "pl": ["Trenuj swoją płynność słowną", "Ćwicz mówienie, improwizację i perswazję z Bovary."],
})

ev7 = [[513, 630, 459, 612]]
s7 = dict(blocs=blocs([T(252, st=TD), C(336, 3, 744, 650, st=CN), C(536, 2, 755, 660, gras=True, st=BN, zh=94)], ev7), evite=ev7, textes={
    "en": ["1 - Archimedes", "After discovering the power of\nleverage, the Greek mathematician\nreportedly declared:", "“Give me a place to stand and I will\nmove the earth.”"],
    "tr": ["1 - Arşimet", "Kaldıracı keşfeden Yunan matematikçi şöyle demiş:", "“Bana bir dayanak noktası verin, dünyayı yerinden oynatayım.”"],
    "hu": ["1 - Arkhimédész", "Az emelő erejét felfedezve a görög matematikus állítólag így szólt:", "„Adjatok egy szilárd pontot, és kimozdítom a világot!”"],
    "pt-BR": ["1 - Arquimedes", "Depois de descobrir o poder da alavanca, o matemático grego teria declarado:", "“Dê-me um ponto de apoio e moverei o mundo.”"],
    "sr": ["1 - Arhimed", "Pošto je otkrio moć poluge, grčki matematičar je navodno izjavio:", "„Dajte mi oslonac i pomeriću Zemlju.“"],
    "it": ["1 - Archimede", "Dopo aver scoperto la potenza della leva, il matematico greco avrebbe dichiarato:", "“Datemi un punto d’appoggio e vi solleverò il mondo.”"],
    "pl": ["1 - Archimedes", "Po odkryciu siły dźwigni grecki matematyk miał oświadczyć:", "„Dajcie mi punkt podparcia, a poruszę Ziemię.”"],
})

ecrire("fl-011", SON, 136800, "2026-12-09", "The hardest lines ever spoken in history, ranked.",
       {"titre": "Return to Zero Beztebya (Slowed Reverb Instr.)", "url": "https://www.tiktok.com/music/return-to-zero-beztebya-slowed-reverb-instr-7293648114715592706"},
       "Remake de son post du 09/12 (137 k), son autre gabarit : ses titres en DM Sans, ses paragraphes en Canva Sans (non libre) refaits en Open Sans, la plus proche des polices libres. Sa slide 6 (pub Rhetoric) devient LA slide Bovary : son titre, le texte exact d'une autre de ses pubs (la sienne vante une fonction que Bovary n'a pas), une capture de Bovary, sa carte App Store refaite.",
       [s1, s2, s3, s4, s5, s6, s7], TITRES)
