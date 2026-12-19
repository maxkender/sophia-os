# fl-012 : « The 5 greatest speeches ever delivered, ranked. » (@fluencytok, 08/12, 122 k ; l'autre version : Roosevelt, Elizabeth I, Jobs, Douglass).
from gabarit import T, C, blocs, couverture, carte, capture, ecrire

SON = "https://www.tiktok.com/@fluencytok/photo/7716945298139958550"
TITRES = {
    "en": "The 5 greatest speeches\never delivered, ranked.",
    "tr": "Tarihin en büyük 5 konuşması, sıralı.",
    "hu": "Az 5 legnagyobb beszéd, amely valaha elhangzott, rangsorolva.",
    "pt-BR": "Os 5 maiores discursos já feitos, ranqueados.",
    "sr": "Pet najvećih govora ikada održanih, rangirani.",
    "it": "I 5 discorsi più grandi mai pronunciati, in classifica.",
    "pl": "5 najwspanialszych przemówień w historii – ranking.",
}

s1 = dict(blocs=[couverture(286, 261, 818, 444)], evite=[[220, 444, 640, 749]], textes={l: [t] for l, t in TITRES.items()})

ev2 = [[207, 675, 765, 432]]
s2 = dict(blocs=blocs([T(228, 2), C(387, 4, 836, 760)], ev2), evite=ev2, textes={
    "en": ["5 - Franklin D. Roosevelt - First Inaugural\nAddress, 1933", "With America in economic despair, Roosevelt\nreframed fear itself as the enemy.\nA masterclass in reassuring an audience\nwithout dismissing its problems."],
    "tr": ["5 - Franklin D. Roosevelt - İlk Göreve Başlama Konuşması, 1933", "Amerika ekonomik bir çöküşün içindeyken Roosevelt asıl düşmanın korkunun kendisi olduğunu söyledi.\nSorunları küçümsemeden dinleyiciye güven vermenin ustalık dersi."],
    "hu": ["5 - Franklin D. Roosevelt - Első beiktatási beszéd, 1933", "Amikor Amerika gazdasági válságban vergődött, Roosevelt magát a félelmet nevezte meg ellenségként.\nMesterkurzus abból, hogyan nyugtass meg egy hallgatóságot a gondjai elbagatellizálása nélkül."],
    "pt-BR": ["5 - Franklin D. Roosevelt - Primeiro discurso de posse, 1933", "Com os Estados Unidos em desespero econômico, Roosevelt transformou o próprio medo no inimigo.\nUma aula de como tranquilizar o público sem ignorar seus problemas."],
    "sr": ["5 - Frenklin D. Ruzvelt - Prvi inauguracioni govor, 1933", "Dok je Amerika bila u ekonomskom očaju, Ruzvelt je sam strah proglasio neprijateljem.\nMajstorska lekcija o tome kako umiriti publiku, a ne umanjiti njene probleme."],
    "it": ["5 - Franklin D. Roosevelt - Primo discorso inaugurale, 1933", "Con l’America nella disperazione economica, Roosevelt indicò come nemico la paura stessa.\nUna lezione magistrale su come rassicurare il pubblico senza ignorarne i problemi."],
    "pl": ["5 - Franklin D. Roosevelt - Pierwsze przemówienie inauguracyjne, 1933", "Gdy Ameryka pogrążała się w kryzysie, Roosevelt uznał za wroga sam strach.\nMistrzowska lekcja, jak uspokoić słuchaczy, nie bagatelizując ich problemów."],
})

ev3 = [[502, 593, 470, 649]]
s3 = dict(blocs=blocs([T(300, 2), C(441, 8, 484, 420)], ev3), evite=ev3, textes={
    "en": ["4 - Elizabeth I - Speech to the Troops at\nTilbury, 1588", "Facing the threat of a\nSpanish invasion,\nElizabeth turned doubts\nabout her leadership\ninto a declaration of\nstrength.\nShe made her soldiers'\nstruggle her own."],
    "tr": ["4 - I. Elizabeth - Tilbury’de Askerlere Konuşma, 1588", "İspanyol işgali\ntehdidi karşısında\nElizabeth, liderliği\nkonusundaki şüpheleri\nbir güç bildirisine\ndönüştürdü.\nAskerlerinin derdini\nkendi derdi yaptı."],
    "hu": ["4 - I. Erzsébet - Beszéd a csapatokhoz Tilburyben, 1588", "A spanyol invázió\nárnyékában Erzsébet\na kételyeket erővé\nformálta.\nKatonái harcát\na sajátjává tette."],
    "pt-BR": ["4 - Elizabeth I - Discurso às tropas em Tilbury, 1588", "Diante da ameaça\nespanhola, Elizabeth\ntransformou as\ndúvidas sobre sua\nliderança em uma\ndeclaração de força.\nFez da luta\ndos soldados\na sua própria."],
    "sr": ["4 - Elizabeta I - Govor trupama u Tilberiju, 1588", "Suočena s pretnjom\nšpanske invazije,\nElizabeta je sumnje\nu svoje vođstvo\npretvorila u izjavu\nsnage.\nBorbu svojih vojnika\nučinila je svojom."],
    "it": ["4 - Elisabetta I - Discorso alle truppe a Tilbury, 1588", "Davanti alla minaccia\ndi un’invasione\nspagnola, Elisabetta\ntrasformò i dubbi\nsulla sua guida\nin una dichiarazione\ndi forza.\nFece sua la lotta\ndei suoi soldati."],
    "pl": ["4 - Elżbieta I - Mowa do wojsk w Tilbury, 1588", "W obliczu groźby\nhiszpańskiej inwazji\nElżbieta zamieniła\nwątpliwości co do\nswoich rządów\nw deklarację siły.\nWalkę żołnierzy\nuczyniła swoją."],
})

ev4 = [[241, 766, 732, 477]]
s4 = dict(blocs=blocs([T(297, 2), C(463, 5, 707, 620)], ev4), evite=ev4, textes={
    "en": ["3 - Steve Jobs - Stanford\nCommencement Address, 2005", "No complicated vocabulary. No\nelaborate presentation.\nJust three personal stories about life,\nfailure and death.\nSimplicity is a form of sophistication."],
    "tr": ["3 - Steve Jobs - Stanford Mezuniyet Konuşması, 2005", "Karmaşık kelimeler yok. Gösterişli bir sunum yok.\nHayat, başarısızlık ve ölüm üzerine sadece üç kişisel hikâye.\nSadelik, inceliğin bir biçimidir."],
    "hu": ["3 - Steve Jobs - Stanfordi diplomaosztó beszéd, 2005", "Semmi bonyolult szókincs. Semmi kidolgozott prezentáció.\nCsak három személyes történet életről, kudarcról és halálról.\nAz egyszerűség a kifinomultság egyik formája."],
    "pt-BR": ["3 - Steve Jobs - Discurso de formatura em Stanford, 2005", "Nada de vocabulário complicado. Nada de apresentação elaborada.\nSó três histórias pessoais sobre vida, fracasso e morte.\nA simplicidade é uma forma de sofisticação."],
    "sr": ["3 - Stiv Džobs - Govor na Stenfordu, 2005", "Bez komplikovanih reči. Bez razrađene prezentacije.\nSamo tri lične priče o životu, neuspehu i smrti.\nJednostavnost je oblik prefinjenosti."],
    "it": ["3 - Steve Jobs - Discorso ai laureati di Stanford, 2005", "Niente vocabolario complicato. Niente presentazioni elaborate.\nSolo tre storie personali su vita, fallimento e morte.\nLa semplicità è una forma di raffinatezza."],
    "pl": ["3 - Steve Jobs - Przemówienie na Stanfordzie, 2005", "Żadnych skomplikowanych słów. Żadnej wymyślnej prezentacji.\nTylko trzy osobiste historie o życiu, porażce i śmierci.\nProstota to forma wyrafinowania."],
})

ev5 = [[426, 707, 565, 535]]
s5 = dict(blocs=blocs([T(280, 2, largeur=935), C(439, 6, 774, 720, zh=276)], ev5), evite=ev5, textes={
    "en": ["2 - Frederick Douglass - What to the Slave\nIs the Fourth of July?, 1852", "Invited to speak about American\nindependence, Douglass instead exposed\nthe contradictions of celebrating freedom\nwhile slavery still existed.\nHe challenged the very premise of the\noccasion."],
    "tr": ["2 - Frederick Douglass - Köle İçin Dört Temmuz Nedir?, 1852", "Amerikan bağımsızlığı üzerine konuşmaya davet edilen Douglass, kölelik sürerken özgürlüğü kutlamanın çelişkisini gözler önüne serdi.\nKutlamanın kendisini sorguladı."],
    "hu": ["2 - Frederick Douglass - Mit jelent a rabszolgának július negyedike?, 1852", "A függetlenségről kérték fel beszélni, Douglass ehelyett megmutatta, mennyire ellentmondásos a szabadságot ünnepelni, amíg létezik rabszolgaság.\nMagát az ünnepet kérdőjelezte meg."],
    "pt-BR": ["2 - Frederick Douglass - O que é o 4 de Julho para o escravo?, 1852", "Convidado a falar sobre a independência americana, Douglass expôs a contradição de celebrar a liberdade enquanto a escravidão existia.\nQuestionou a razão da própria celebração."],
    "sr": ["2 - Frederik Daglas - Šta je robu Četvrti jul?, 1852", "Pozvan da govori o američkoj nezavisnosti, Daglas je razotkrio protivrečnost slavljenja slobode dok ropstvo i dalje postoji.\nDoveo je u pitanje sam smisao proslave."],
    "it": ["2 - Frederick Douglass - Che cos’è per lo schiavo il 4 luglio?, 1852", "Invitato a parlare dell’indipendenza americana, Douglass mise a nudo la contraddizione di celebrare la libertà mentre esisteva la schiavitù.\nMise in discussione il senso stesso della festa."],
    "pl": ["2 - Frederick Douglass - Czym dla niewolnika jest Czwarty Lipca?, 1852", "Zaproszony, by mówić o niepodległości, Douglass obnażył sprzeczność świętowania wolności, gdy wciąż istniało niewolnictwo.\nPodważył sam sens tego święta."],
})

# Sa pub (Rhetoric) devient LA slide Bovary : son texte exact (« Bovary turns speaking… »), une capture de Bovary, sa carte App Store refaite.
ecran6 = [597, 420, 375, 762]
mag6, eff6 = carte(108, 854, l=447, h=164)
ev6 = [ecran6, [108, 854, 447, 164]]
s6 = dict(app=True, blocs=blocs([T(280, 2), C(429, 7, 520, 415)], ev6, max_bas=844), evite=ev6,
          effacer=[[589, 412, 391, 778]] + eff6, capture=capture("04_games.jpg", ecran6), magasin=mag6, textes={
    "en": ["Learn to become the best speaker in the\nroom", "Nobody is born knowing how to command a room. It's a skill you can practise.\nBovary turns speaking and persuasion into daily challenges"],
    "tr": ["Ortamdaki en iyi konuşmacı olmayı öğren", "Kimse bir salonu etkilemeyi bilerek doğmaz. Bu, çalışılabilen bir beceri.\nBovary konuşmayı ve ikna etmeyi günlük görevlere dönüştürür"],
    "hu": ["Tanuld meg, hogyan légy a legjobb szónok a teremben", "Senki sem születik úgy, hogy uralja a termet. Ez gyakorolható.\nA Bovary napi kihívássá teszi a beszédet és a meggyőzést"],
    "pt-BR": ["Aprenda a ser o melhor orador da sala", "Ninguém nasce sabendo dominar uma sala. Dá para praticar.\nO Bovary transforma a fala e a persuasão em desafios diários"],
    "sr": ["Nauči da budeš najbolji govornik u prostoriji", "Niko se ne rađa znajući kako da osvoji prostoriju. To se vežba.\nBovary pretvara govor i ubeđivanje u svakodnevne izazove"],
    "it": ["Impara a diventare il miglior oratore della stanza", "Nessuno nasce sapendo conquistare una sala. Si può allenare.\nBovary trasforma il parlare e il persuadere in sfide quotidiane"],
    "pl": ["Naucz się być najlepszym mówcą w sali", "Nikt nie rodzi się, umiejąc zawładnąć salą. To da się ćwiczyć.\nBovary zamienia mówienie i perswazję w codzienne wyzwania"],
})

ev7 = [[286, 785, 686, 458]]
s7 = dict(blocs=blocs([T(280, 2), C(439, 6, 651, 560)], ev7), evite=ev7, textes={
    "en": ["1 - Prophet Muhammad - The Farewell\nSermon, 632\u00a0CE", "A message of justice, equality and\nhuman dignity that continues to\nresonate nearly 1,400 years later.\nThe ultimate measure of a speech\nmay be how long its message\nsurvives."],
    "tr": ["1 - Hz. Muhammed - Veda Hutbesi, 632", "Adalet, eşitlik ve insan onuru üzerine, yaklaşık 1.400 yıl sonra hâlâ yankılanan bir mesaj.\nBir konuşmanın asıl ölçüsü, mesajının ne kadar uzun yaşadığı olabilir."],
    "hu": ["1 - Mohamed próféta - A búcsúbeszéd, 632", "Az igazságosság, az egyenlőség és az emberi méltóság üzenete, amely csaknem 1400 év után is visszhangzik.\nEgy beszéd igazi mércéje talán az, meddig él tovább az üzenete."],
    "pt-BR": ["1 - Profeta Maomé - O Sermão de Despedida, 632\u00a0d.C.", "Uma mensagem de justiça, igualdade e dignidade humana que ainda ressoa quase 1.400 anos depois.\nA verdadeira medida de um discurso talvez seja quanto tempo sua mensagem sobrevive."],
    "sr": ["1 - Prorok Muhamed - Oproštajna propoved, 632.", "Poruka o pravdi, jednakosti i ljudskom dostojanstvu koja i posle skoro 1.400 godina odjekuje.\nPrava mera govora možda je to koliko dugo njegova poruka traje."],
    "it": ["1 - Il profeta Maometto - Il sermone d’addio, 632\u00a0d.C.", "Un messaggio di giustizia, uguaglianza e dignità umana che risuona ancora dopo quasi 1.400 anni.\nLa vera misura di un discorso forse è quanto a lungo sopravvive il suo messaggio."],
    "pl": ["1 - Prorok Mahomet - Kazanie pożegnalne, 632\u00a0r.", "Przesłanie o sprawiedliwości, równości i ludzkiej godności, które wciąż rozbrzmiewa po prawie 1400 latach.\nPrawdziwą miarą przemówienia może być to, jak długo przetrwa jego przesłanie."],
})

ecrire("fl-012", SON, 121800, "2026-12-08", "The 5 greatest speeches ever delivered, ranked.",
       {"titre": "L'amour Toujours (Extended Mix)", "url": "https://www.tiktok.com/music/l-amour-toujours-extended-mix-7608269162209773585"},
       "Remake de son post du 08/12 (122 k), l'autre version de « The 5 greatest speeches » (Roosevelt, Elizabeth I, Jobs, Douglass, le sermon d'adieu). Ses 7 slides gardées, ses textes réécrits (le petit emblème d'agence de presse de sa photo 7, illisible, gardé) ; sa slide 6 (pub Rhetoric) devient LA slide Bovary : son texte exact (« Bovary turns speaking… »), une capture de Bovary (« games »), sa carte App Store refaite.",
       [s1, s2, s3, s4, s5, s6, s7], TITRES)
