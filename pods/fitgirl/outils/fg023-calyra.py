# fg-023, sa slide 7 (Gymeo, sa dernière) devenue la slide Calyra, 4e sur 7 : exécutée par outils/fg023.py (mêmes fonctions).
# Son titre en quatre lignes, ses deux paragraphes (le second devient le témoignage, « Calyra » dans son rouge gras à la place
# de « Gymeo »), sa citation en Playfair italique, ses six rubriques réécrits sur les repas ; son téléphone penché effacé sur son
# papier et la vraie capture posée à son angle ; sa bulle « Your progress in one app » réécrite à son inclinaison.
DK = lambda r: r.sum(-1) < 300
DKR = lambda r: (r.sum(-1) < 300) | RG(r)
z7, t7 = [], {}
Z(z7, t7, 7, "titre", "anton", ["WHY, EVEN THOUGH", "I TRAINED GLUTES", "ALL WEEK, DID I SEE", "NO RESULTS?"], (36, 350, 655, 742),
  M("WHY, EVEN THOUGH\nI TRAINED GLUTES\nALL WEEK, WEREN’T\nTHEY GROWING?", "MIÉRT NEM NŐTT\nA FENEKEM, PEDIG\nMINDEN NAP\nEDZETTEM?", "ZAŠTO GLUTEUSI\nNISU RASLI IAKO\nSAM IH TRENIRALA\nSVAKI DAN?",
    "PERCHÉ I GLUTEI\nNON CRESCEVANO\nANCHE SE LI ALLENAVO\nOGNI GIORNO?", "DE CE NU AU\nCRESCUT FESIERII\nCU ANTRENAMENT\nZILNIC?", "POR QUE O BUMBUM\nSEGUIA IGUAL SE\nEU TREINAVA\nTODO DIA?",
    "HER GÜN\nANTRENMAN YAPTIM,\nAMA POPOM NEDEN\nAYNI KALDI?"), xmax=650)
ROUGE7 = next(z["couleur"] for z in z7 if z["id"] == "titre")
Z(z7, t7, 7, "p1", "sans", ["I went to the gym every day and always spent", "part of the session on glutes, but I felt I had no", "clear plan: I did exercises without knowing if I was",
                            "working the right muscle, and I saw no change in", "my shape."], (42, 786, 640, 942),
  M("I trained glutes almost every day, but I ate\nwithout paying attention: I never knew if I\nwas getting enough protein, and my shape\ndidn’t change.",
    "Szinte minden nap edzettem a farizmom,\nde figyelmetlenül ettem: sosem tudtam,\nmegvan-e a napi fehérjém, és a formám\nnem változott.",
    "Trenirala sam gluteuse skoro svaki dan,\nali sam jela bez razmišljanja: nisam znala\nda li unosim dovoljno proteina, a oblik\nmi se nije menjao.",
    "Allenavo i glutei quasi ogni giorno, ma\nmangiavo senza fare attenzione: non sapevo\nmai se prendevo abbastanza proteine, e la\nmia forma non cambiava.",
    "Îmi antrenam fesierii aproape zilnic, dar\nmâncam fără atenție: nu știam niciodată\ndacă iau destule proteine, iar forma mea\nnu se schimba.",
    "Eu treinava glúteo quase todo dia, mas\ncomia sem prestar atenção: nunca sabia se\nestava comendo proteína suficiente, e meu\ncorpo não mudava.",
    "Neredeyse her gün kalça çalışıyordum ama\nne yediğime dikkat etmiyordum: yeterince\nprotein alıp almadığımı hiç bilmiyordum ve\nvücudum değişmiyordu."), pred=DK, xmax=640)
Z(z7, t7, 7, "p2", "sans", ["Everything changed when I started following a", "structured plan, with specific glute exercises,", "correct technique and a load progression. With",
                            "*Gymeo* I could organize my workouts, log my", "progress and finally see real results."], (42, 953, 640, 1110),
  M("Everything changed when I started looking at\nmy plate. I use the *Calyra* app: one photo\nof each meal, and I see my calories and\nprotein for the day. Now my meals keep\nup with my training.",
    "Minden megváltozott, amikor figyelni\nkezdtem a tányéromra. A *Calyra* alkalmazást\nhasználom: egy fotó minden étkezésről, és\nlátom a napi kalóriát és fehérjét. Az\nétkezésem lépést tart az edzéssel.",
    "Sve se promenilo kad sam počela da gledam\nšta mi je na tanjiru. Koristim aplikaciju\n*Calyra*: jedna slika svakog obroka i vidim\nkalorije i proteine za taj dan. Sada ishrana\nprati moj trening.",
    "Tutto è cambiato quando ho iniziato a\nguardare il piatto. Uso l’app *Calyra*: una\nfoto di ogni pasto e vedo calorie e proteine\ndella giornata. Adesso quello che mangio va\nal passo con l’allenamento.",
    "Totul s-a schimbat când am început să mă\nuit în farfurie. Folosesc aplicația *Calyra*:\no poză la fiecare masă și văd caloriile și\nproteinele zilei. Acum mesele țin pasul\ncu antrenamentul.",
    "Tudo mudou quando comecei a olhar\npro meu prato. Uso o app *Calyra*: uma foto\nde cada refeição e vejo as calorias e a\nproteína do dia. Agora minha alimentação\nacompanha meu treino.",
    "Tabağıma bakmaya başlayınca her şey\ndeğişti. *Calyra* uygulamasını kullanıyorum:\nher öğünün bir fotoğrafı ve günün kalori\nve proteinini görüyorum. Artık beslenmem\nantrenmanıma ayak uyduruyor."),
  pred=DKR, pa="sansGras", accent=ROUGE7, accent_her=ROUGE7, xmax=640)
Z(z7, t7, 7, "cit", "playfairI", ["Results don't come from training more,", "they come from training with a plan."], (156, 1126, 905, 1226),
  M("Muscle is built in the gym,\nand it grows at the table.", "Az izom az edzőteremben épül,\nés az asztalnál nő.", "Mišić se gradi u teretani,\na raste za stolom.", "Il muscolo si costruisce in palestra\ne cresce a tavola.",
    "Mușchiul se construiește la sală\nși crește la masă.", "O músculo se constrói na academia\ne cresce à mesa.", "Kas salonda yapılır,\nsofrada büyür."), xmax=905)
RUB = [((150, 1256, 358, 1296), ["CUSTOM PLANS"], M("ONE PHOTO", "EGY FOTÓ", "JEDNA SLIKA", "UNA FOTO", "O POZĂ", "UMA FOTO", "BİR FOTOĞRAF"),
        (150, 1300, 358, 1354), ["Routines tailored", "to your goal."], M("I snap my plate,\nthe meal is logged.", "Lefotózom a tányérom,\nés rögzül az étel.", "Slikam tanjir\ni obrok je upisan.", "Fotografo il piatto\ne il pasto è salvato.",
                                                                     "Fac o poză farfuriei\nși masa e notată.", "Fotografo o prato\ne a refeição fica salva.", "Tabağımı çekerim,\nöğün kaydedilir.")),
       ((505, 1247, 706, 1312), ["EXPLAINED", "EXERCISES"], M("CALORIES\nESTIMATED", "KALÓRIA", "KALORIJE\nOBROKA", "CALORIE\nSTIMATE", "CALORII\nESTIMATE", "CALORIAS\nESTIMADAS", "KALORİ"),
        (505, 1312, 706, 1362), ["Technique, muscles", "worked and tips."], M("For every meal,\nin a few seconds.", "Minden étkezésnél,\npár másodperc alatt.", "Za svaki obrok,\nza par sekundi.", "Per ogni pasto,\nin pochi secondi.",
                                                                        "Pentru fiecare masă,\nîn câteva secunde.", "Em cada refeição,\nem poucos segundos.", "Her öğün için,\nbirkaç saniyede.")),
       ((844, 1246, 1066, 1310), ["PROGRESSIVE", "OVERLOAD"], M("DAILY\nPROTEIN", "FEHÉRJE\nMINDEN NAP", "PROTEINI\nZA DAN", "PROTEINE\nDEL GIORNO", "PROTEINE\nZILNICE", "PROTEÍNA\nDO DIA", "PROTEİN"),
        (844, 1311, 1066, 1361), ["It tells you when and", "how much weight to add."], M("I see if I ate\nenough to train.", "Látom, ettem-e\neleget az edzéshez.", "Vidim da li sam\njela dovoljno.", "Vedo se ho mangiato\nabbastanza.",
                                                                               "Văd dacă am mâncat\ndestul.", "Vejo se comi\no suficiente.", "Yeterince yedim mi,\ngörürüm.")),
       ((155, 1391, 358, 1458), ["LOG YOUR", "PROGRESS"], M("MEAL\nHISTORY", "ELŐZMÉNYEK", "ISTORIJA\nOBROKA", "STORICO\nDEI PASTI", "ISTORICUL\nMESELOR", "REFEIÇÕES\nPASSADAS", "ÖĞÜN GEÇMİŞİ"),
        (155, 1458, 358, 1510), ["Keep a history of", "your workouts."], M("Every meal I logged,\nday by day.", "Minden rögzített étel,\nnapról napra.", "Svaki upisan obrok,\ndan po dan.", "Ogni pasto salvato,\ngiorno per giorno.",
                                                                     "Fiecare masă notată,\nzi de zi.", "Cada refeição salva,\ndia a dia.", "Kaydettiğim her öğün,\ngün gün.")),
       ((509, 1390, 706, 1457), ["ORGANIZE", "YOUR WEEK"], M("CARBS\nAND FAT", "MAKRÓK", "UGLJENI HIDRATI\nI MASTI", "CARBOIDRATI\nE GRASSI", "GRĂSIMI ȘI\nCARBOHIDRAȚI", "CARBOIDRATO\nE GORDURA", "MAKROLAR"),
        (509, 1457, 706, 1509), ["Everything in one", "place, easy to follow."], M("Next to my protein,\nmeal by meal.", "A fehérje mellett,\nétkezésenként.", "Pored proteina,\nobrok po obrok.", "Accanto alle proteine,\npasto per pasto.",
                                                                             "Lângă proteine,\nmasă cu masă.", "Junto da proteína,\nrefeição a refeição.", "Proteinin yanında,\nöğün öğün.")),
       ((851, 1390, 1066, 1457), ["REAL", "RESULTS"], M("MY WHOLE\nDAY", "AZ EGÉSZ\nNAPOM", "CEO MOJ\nDAN", "TUTTA LA\nGIORNATA", "TOATĂ\nZIUA", "MEU DIA\nINTEIRO", "BÜTÜN GÜNÜM"),
        (851, 1457, 1066, 1509), ["Train with intention", "and notice the change."], M("All my meals\nin one place.", "Minden étkezésem\negy helyen.", "Svi moji obroci\nna jednom mestu.", "Tutti i miei pasti\nin un posto.",
                                                                              "Toate mesele mele\nîntr-un loc.", "Todas as refeições\nnum só lugar.", "Tüm öğünlerim\ntek bir yerde."))]
for i, (rt, ht, tt, rb, hb, tb) in enumerate(RUB):
    Z(z7, t7, 7, f"r{i}t", "anton", ht, rt, tt, xmax=rt[2] - 4)
    Z(z7, t7, 7, f"r{i}d", "sans", hb, rb, tb, pred=DK, xmax=rb[2] - 4)
# son téléphone penché (et son ombre) effacé sur son papier, la vraie capture posée à son angle
_pap = hexa(np.median(arr(7)[1140:1160, 950:1070].reshape(-1, 3), 0))
# (au-dessus de y 446 : seulement à droite et à gauche de la pointe de sa bulle, gardée)
for _i, _b in enumerate(([644, 446, 434, 684], [644, 428, 94, 18])):
    z7.insert(0, {"id": f"telephone{_i}", "type": "efface", "fond": _pap, "box": _b})
z7.append({"id": "app", "type": "calyra", "box": [689, 440, 340, 670], "rotation": 7.6})
# sa bulle : ses deux lignes effacées au masque de son rouge (le contour de la bulle hors des cadres), réécrites inclinées
for i, b in enumerate(([740, 310, 238, 52], [762, 359, 200, 39])):
    z7.append({"id": f"bulle_e{i}", "type": "efface", "masque": ROUGE7, "box": b})
BUL = M("My meals\nin one app", "Étkezéseim\negy appban", "Svi obroci\nu jednoj aplikaciji", "I miei pasti\nin un’app", "Mesele mele\nîntr-o aplicație", "Minhas refeições\nnum só app", "Öğünlerim\ntek uygulamada")
z7.append({"id": "bulle", "type": "texte", "police": "barlowGras", "couleur": ROUGE7, "lignes": 2, "taille": 50, "align": "centre", "vertical": "centre", "pas": 0.86,
           "box": [742, 300, 236, 106], "rotation": -5,
           "tailles": {l: round(min(50, 100 * 232 / max(largeur("barlowGras", x) for x in v.split("\n"))), 1) for l, v in BUL.items()}})
t7["bulle"] = BUL
S[7] = {"zones": z7, "t": t7}
# la pointe de sa bulle mêlée au haut de sa coque : le carré effacé sur son papier, puis sa pointe seule (son rouge) recopiée
# de sa slide rangée par rangée
z7.insert(0, {"id": "pointe_fond", "type": "efface", "fond": _pap, "box": [736, 412, 64, 35]})
_a7 = arr(7)
for _y in range(412, 447):
    _r = _a7[_y, 736:800]
    _m = (_r[:, 0] > 140) & (_r[:, 1] < 115) & (_r[:, 0] - _r[:, 1] > 80)   # son rouge, pas le corail de la coque
    _x = 0
    while _x < len(_m):
        if _m[_x]:
            _x0 = _x
            while _x < len(_m) and _m[_x]: _x += 1
            if 736 + (_x0 + _x) / 2 >= 745 + (_y - 414) * 1.1 - 6:   # pas le bord de sa coque, à gauche de sa pointe
                z7.append({"id": f"pointe{_y}_{_x0}", "type": "original", "box": [736 + _x0 - 1, _y, _x - _x0 + 2, 1]})
        else: _x += 1
# à droite de sa pointe, le haut de sa coque colle au bas de sa bulle : effacé colonne par colonne, sous le bas de sa bulle
for _x in range(800, 1078):
    _c = _a7[380:417, _x]
    _ys = np.nonzero((_c[:, 0] - _c[:, 1] > 85) & (_c[:, 1] < 112))[0]
    if len(_ys):   # la fin de la première course rouge (son trait), pas le corail de la coque en dessous
        _e = int(_ys[0])
        while _e + 1 < len(_c) and (_e + 1) in set(_ys.tolist()): _e += 1
        _y0 = max(380 + _e + 3, 400)
    else: _y0 = 400
    z7.insert(0, {"id": f"coque{_x}", "type": "efface", "fond": _pap, "box": [_x, _y0, 1, 446 - _y0]})
# le bas de sa bulle passe sous les jambages de son « app » : son trait (la dernière rangée rouge de chaque colonne, 5 px)
# recopié de sa slide après l'effacement de ses lettres
for _x in range(860, 985):
    _c = _a7[385:412, _x]
    _ys = np.nonzero((_c[:, 0] - _c[:, 1] > 70) & (_c[:, 1] < 150))[0]
    if len(_ys):
        _yb = 385 + int(_ys.max())
        z7.append({"id": f"bulle_bas{_x}", "type": "original", "box": [_x, _yb - 5, 1, 7]})
# le haut de sa bulle, à gauche, frôle son « Y » : son trait (la première course rouge de chaque colonne) recopié de sa slide
for _x in range(700, 800):
    _c = _a7[295:330, _x]
    _ys = np.nonzero((_c[:, 0] - _c[:, 1] > 70) & (_c[:, 1] < 150))[0]
    if len(_ys) and _ys[0] + 295 < 326:
        _e = int(_ys[0])
        while _e + 1 < len(_c) and (_e + 1) in set(_ys.tolist()): _e += 1
        z7.append({"id": f"bulle_haut{_x}", "type": "original", "box": [_x, 295 + int(_ys[0]) - 1, 1, _e - int(_ys[0]) + 3]})
# entre sa pointe et son « app » : le bas de sa bulle (sa première course rouge foncé) recopié aussi
for _x in range(786, 860):   # (sous ses lettres : la première course qui commence après y 399)
    _c = _a7[399:418, _x]
    _ys = np.nonzero((_c[:, 0] - _c[:, 1] > 85) & (_c[:, 1] < 112))[0]
    if len(_ys):
        _e = int(_ys[0])
        while _e + 1 < len(_c) and (_e + 1) in set(_ys.tolist()): _e += 1
        z7.append({"id": f"bulle_bas{_x}", "type": "original", "box": [_x, 399 + int(_ys[0]) - 1, 1, _e - int(_ys[0]) + 3]})
