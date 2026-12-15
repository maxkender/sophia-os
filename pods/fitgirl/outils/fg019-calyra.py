# fg-019, sa slide 7 (Gymeo, sa dernière) devenue la slide Calyra, 4e sur 7 : exécuté par outils/fg019.py (mêmes fonctions).
# Son titre traduit ; son premier paragraphe réécrit (ses 2–3 exercices gardés, puis ce que l'on mange) ; son second devient
# le témoignage ; ses deux téléphones effacés sur son papier, la vraie capture de l'appli à leur place ; ses six cases, ses
# quatre libellés et son bandeau rose réécrits sur les repas.
F.update({"sans": "polices/Inter-500.ttf", "sansGras": "polices/Inter-700.ttf"})
z7, t7 = [], {}
ajoute(z7, t7, 7, "t1", "oswaldGras", "WHAT MATTERS MOST", (40, 362, 660, 464),
       M("WHAT MATTERS MOST", "AMI A LEGTÖBBET SZÁMÍT", "ŠTA JE NAJVAŽNIJE", "COSA CONTA DI PIÙ", "CE CONTEAZĂ CEL MAI MULT", "O QUE MAIS IMPORTA", "EN ÖNEMLİSİ"), xmax=652, pred=NOIR)
ajoute(z7, t7, 7, "t2", "oswaldGras", "TO DEVELOP YOUR QUADS", (40, 466, 660, 586),
       M("TO DEVELOP YOUR QUADS", "A COMBIZOMHOZ", "ZA KVADRICEPSE", "PER I QUADRICIPITI", "PENTRU CVADRICEPȘI", "PARA AS COXAS", "BACAKLARDA"), xmax=652, pred=ROSEQ)
P1 = M("Picking 2–3 compound exercises and 2–3 accessories\nfor each area of the quad gives you complete work.\nBut a muscle only grows if you eat enough to rebuild it,\nand most of us have no idea what we actually eat.",
       "2–3 összetett és 2–3 kiegészítő gyakorlat a combizom\nminden részére teljes munkát ad. De az izom csak akkor nő,\nha eleget eszel az újjáépítéséhez, és a legtöbbünknek\nfogalma sincs, mit eszik valójában.",
       "2–3 složene i 2–3 pomoćne vežbe za svaki deo\nkvadricepsa daju ti kompletan rad. Ali mišić raste samo\nako jedeš dovoljno da ga obnoviš, a većina nas nema\npojma šta zapravo jede.",
       "Scegliere 2–3 esercizi multiarticolari e 2–3 complementari\nper ogni zona del quadricipite ti dà un lavoro completo.\nMa il muscolo cresce solo se mangi abbastanza per\nricostruirlo, e quasi nessuno sa cosa mangia davvero.",
       "2–3 exerciții compuse și 2–3 accesorii pentru fiecare\nzonă a cvadricepsului îți dau un antrenament complet.\nDar mușchiul crește doar dacă mănânci destul ca să se\nrefacă, iar cei mai mulți nu știm ce mâncăm de fapt.",
       "Escolher 2–3 exercícios compostos e 2–3 acessórios\npara cada área do quadríceps dá um trabalho completo.\nMas o músculo só cresce se você come o suficiente para\nreconstruí-lo, e quase ninguém sabe o que come de verdade.",
       "Ön bacağın her bölgesi için 2–3 temel ve 2–3 yardımcı\negzersiz seçmek eksiksiz bir çalışma sağlar.\nAma kas ancak onu onaracak kadar yersen büyür\nve çoğumuz gerçekte ne yediğimizi bilmiyoruz.")
SOMB = lambda r: r.sum(-1) < 420
ajoute(z7, t7, 7, "p1", "sans", ["Picking 2–3 compound exercises and 2–3 accessories", "for the different areas of the quad gives you far more", "complete work. But without tracking and progression,", "the muscle stalls and the work stops adding up."],
       (42, 596, 660, 734), P1, xmax=652, k=4, pred=SOMB)
P2 = M("That’s why I use the *CALYRA* app: a photo of my plate\nand I see calories, protein and macros, so I know\nI ate enough to build what I train.",
       "Ezért használom a *CALYRA* alkalmazást: egy fotó a\ntányéromról, és látom a kalóriát, a fehérjét és a makrókat,\nígy tudom, hogy eleget ettem ahhoz, amit edzek.",
       "Zato koristim aplikaciju *CALYRA*: slikam tanjir i vidim\nkalorije, proteine i makroe, pa znam da sam pojela\ndovoljno za ono što treniram.",
       "Per questo uso l’app *CALYRA*: una foto del piatto e vedo\ncalorie, proteine e macro, così so di aver mangiato\nabbastanza per costruire ciò che alleno.",
       "De aceea folosesc aplicația *CALYRA*: o poză cu farfuria\nși văd caloriile, proteinele și macro-urile, așa că știu\ncă am mâncat destul pentru ce antrenez.",
       "Por isso eu uso o app *CALYRA*: uma foto do prato e vejo\ncalorias, proteína e macros, então sei que comi\no suficiente para construir o que treino.",
       "Bu yüzden *CALYRA* uygulamasını kullanıyorum: tabağımın\nfotoğrafıyla kaloriyi, proteini ve makroları görüyorum,\nçalıştığımı inşa edecek kadar yediğimi biliyorum.")
ajoute(z7, t7, 7, "p2", "sans", ["That's why I use GYMEO, the app that saves the real", "weight of every exercise, tells you when to go up and", "keeps you training with a clear guide week after week."],
       (42, 754, 660, 862), P2, pa="sansGras", accent="#E8457A", xmax=652, k=3, pred=lambda r: SOMB(r) | ROSEQ(r), accent_her="#E8457A")
z7.append({"id": "telephones", "type": "efface", "fond": hexa(np.median(np.concatenate([arr(7)[330:880, 658:662].reshape(-1, 3), arr(7)[320:324, 700:1030].reshape(-1, 3)]), 0)), "box": [662, 318, 380, 568]})
z7.append({"id": "app", "type": "calyra", "box": [712, 334, 280, 548]})
CASES = [
 (M("PHOTO OF MY PLATE", "FOTÓ A TÁNYÉROMRÓL", "SLIKA TANJIRA", "FOTO DEL PIATTO", "POZA FARFURIEI", "FOTO DO PRATO", "TABAK FOTOĞRAFI"),
  M("Calories estimated\nfrom one photo\nof my plate.", "Kalória egyetlen\nfotóból a\ntányéromról.", "Kalorije procenjene\nsa jedne slike\ntanjira.", "Calorie stimate\nda una foto\ndel piatto.", "Calorii estimate\ndintr-o poză\ncu farfuria.", "Calorias estimadas\npor uma foto\ndo prato.", "Tabağımın tek\nfotoğrafından\nkalori tahmini.")),
 (M("PROTEIN EVERY DAY", "FEHÉRJE MINDEN NAP", "PROTEINI SVAKI DAN", "PROTEINE OGNI GIORNO", "PROTEINE ZILNIC", "PROTEÍNA TODO DIA", "HER GÜN PROTEİN"),
  M("So I know if I ate\nenough to build\nmuscle.", "Tudom, ettem-e\neleget az\nizomépítéshez.", "Znam da li sam\npojela dovoljno\nza mišiće.", "So se ho mangiato\nabbastanza per\ni muscoli.", "Știu dacă am\nmâncat destul\npentru mușchi.", "Sei se comi o\nsuficiente para\nganhar músculo.", "Kas için yeterince\nyedim mi,\nbiliyorum.")),
 (M("MEAL HISTORY", "ÉTKEZÉSI ELŐZMÉNYEK", "ISTORIJA OBROKA", "STORICO DEI PASTI", "ISTORICUL MESELOR", "HISTÓRICO DE REFEIÇÕES", "ÖĞÜN GEÇMİŞİ"),
  M("What I ate,\nday by day,\nall in one place.", "Mit ettem,\nnapról napra,\negy helyen.", "Šta sam jela,\ndan po dan,\nna jednom mestu.", "Cosa ho mangiato,\ngiorno per giorno,\ntutto in un posto.", "Ce am mâncat,\nzi de zi,\ntotul într-un loc.", "O que comi,\ndia a dia,\ntudo num lugar.", "Gün gün ne\nyediğim, hepsi\ntek bir yerde.")),
 (M("MACROS AT A GLANCE", "MAKRÓK EGY PILLANTÁSRA", "MAKROI NA PRVI POGLED", "MACRO A COLPO D’OCCHIO", "MACRO DINTR-O PRIVIRE", "MACROS NUM OLHAR", "BİR BAKIŞTA MAKROLAR"),
  M("Protein, carbs and\nfat for every\nmeal.", "Fehérje, szénhidrát\nés zsír minden\nétkezésnél.", "Proteini, ugljeni\nhidrati i masti\nza svaki obrok.", "Proteine, carboidrati\ne grassi di\nogni pasto.", "Proteine, carbohidrați\nși grăsimi la\nfiecare masă.", "Proteína, carboidrato\ne gordura de\ncada refeição.", "Her öğünün protein,\nkarbonhidrat\nve yağı.")),
 (M("FUEL FOR LEG DAY", "ENERGIA A LÁBNAPRA", "GORIVO ZA DAN NOGU", "BENZINA PER LE GAMBE", "ENERGIE PENTRU PICIOARE", "ENERGIA PRO TREINO DE PERNA", "BACAK GÜNÜ YAKITI"),
  M("Enough protein to\nrecover after\nleg days.", "Elég fehérje a\nlábnapok utáni\nregenerációhoz.", "Dovoljno proteina\nza oporavak posle\ndana nogu.", "Abbastanza proteine\nper recuperare dopo\nil giorno gambe.", "Destule proteine\nca să mă refac\ndupă ziua de picioare.", "Proteína suficiente\npara recuperar\napós o treino.", "Bacak gününden\nsonra toparlanmak\niçin yeterli protein.")),
 (M("DAILY CALORIES", "NAPI KALÓRIA", "DNEVNE KALORIJE", "CALORIE DEL GIORNO", "CALORIILE ZILEI", "CALORIAS DO DIA", "GÜNLÜK KALORİ"),
  M("My total,\nmeal by meal.", "A napi összeg,\nétkezésenként.", "Moj zbir,\nobrok po obrok.", "Il totale,\npasto dopo pasto.", "Totalul meu,\nmasă cu masă.", "Meu total,\nrefeição a refeição.", "Öğün öğün\ngünlük toplamım.")),
]
HERS = [(["LOG EVERY SET"], ["Saves exercise, weight", "and reps without", "losing a detail."]), (["KNOW WHEN TO GO UP"], ["It shows you when and", "how much to add to keep", "moving forward."]), (["ROUTINES MADE FOR YOU"], ["Organizes your leg days", "around your level and", "your goal."]),
        (["VISUAL PROGRESS"], ["Compare your weeks and", "see if you're really", "improving."]), (["MUSCLE BY MUSCLE"], ["Specific tracking of your", "quad work (medialis, lateralis,", "rectus femoris)."]), (["KEEP THE STREAK"], ["Consistency gets", "trained and logged too."])]
COLS = [(54, 368), (378, 702), (712, 1028)]
ROWS = [((1000, 1050), (1046, 1132)), ((1236, 1288), (1284, 1366))]
for i, ((tt, td), (ht, hd)) in enumerate(zip(CASES, HERS)):
    x0, x1 = COLS[i % 3]; (ty0, ty1), (dy0, dy1) = ROWS[i // 3]; cx = (x0 + x1) / 2
    ajoute(z7, t7, 7, f"k{i}t", "oswald", ht, (x0, ty0, x1, ty1), tt, align="centre", cx=cx, demi=(x1 - x0) / 2 - 8, pred=NOIR)
    ajoute(z7, t7, 7, f"k{i}d", "sans", hd, (x0, dy0, x1, dy1), td, align="centre", cx=cx, demi=(x1 - x0) / 2 - 8, k=len(hd), pred=SOMB)
    if len(hd) == 2: next(z for z in z7 if z["id"] == f"k{i}d")["lignes"] = 3; next(z for z in z7 if z["id"] == f"k{i}d")["box"][3] += 28
ETQ = [((70, 1430, 270, 1472), "EXERCISE LIBRARY", M("MEAL LOG", "ÉTKEZÉSNAPLÓ", "DNEVNIK OBROKA", "DIARIO DEI PASTI", "JURNAL DE MESE", "DIÁRIO DE REFEIÇÕES", "ÖĞÜN GÜNLÜĞÜ")),
       ((326, 1430, 520, 1472), "MUSCLE TRACKING", M("PROTEIN", "FEHÉRJE", "PROTEINI", "PROTEINE", "PROTEINE", "PROTEÍNA", "PROTEİN")),
       ((596, 1430, 740, 1472), "WEIGHT LOG", M("MACROS", "MAKRÓK", "MAKROI", "MACRO", "MACRO", "MACROS", "MAKROLAR")),
       ((840, 1430, 1004, 1472), "SIMPLE DESIGN", M("SIMPLE DESIGN", "EGYSZERŰ", "JEDNOSTAVNO", "SEMPLICE", "SIMPLU", "SIMPLES", "SADE TASARIM"))]
for i, (r, her, tr) in enumerate(ETQ):
    ajoute(z7, t7, 7, f"q{i}", "oswald", her, r, tr, align="centre", cx=(r[0] + r[2]) / 2, demi=118, pred=NOIR)
ROSEB = hexa(np.median(arr(7)[1484:1488, 200:900].reshape(-1, 3), 0))
z7.append({"id": "bandeau", "type": "efface", "lisse": True, "box": [56, 1484, 968, 128]})
B1 = M("TRAIN THEM. FEED THEM. REPEAT.", "EDZD. TÁPLÁLD. ISMÉTELD.", "TRENIRAJ. HRANI. PONAVLJAJ.", "ALLENALI. NUTRILI. RIPETI.", "ANTRENEAZĂ. HRĂNEȘTE. REPETĂ.", "TREINE. ALIMENTE. REPITA.", "ÇALIŞTIR. BESLE. TEKRARLA.")
B3 = M("You focus on training. Calyra keeps track of your meals.", "Te az edzésre figyelsz, a Calyra az étkezéseidre.", "Ti se fokusiraj na trening, Calyra prati obroke.", "Tu pensa ad allenarti, Calyra tiene traccia dei pasti.",
       "Tu te concentrezi pe antrenament, Calyra pe mese.", "Você foca no treino, o Calyra acompanha as refeições.", "Sen antrenmana odaklan, Calyra öğünlerini takip etsin.")
for id_, tx, base, cap_, pol, col in (("b1", B1, 1532, 42, "oswaldGras", "#FFFFFF"), ("b3", B3, 1600, 24, "italique", "#FFE4EE")):
    s_ = cap_ / cap(pol)
    z7.append({"id": id_, "type": "texte", "police": pol, "couleur": col, "lignes": 1, "taille": round(s_, 1), "align": "centre", "vertical": "bas", "etire": 0.9 if pol == "oswaldGras" else 1.0,
               "box": [70, base - int(s_ * 0.99) - 1, 940, int(s_ * 0.99) + 1], "masque": col, "efface": [0, 0, 2, 2],
               "tailles": {l: round(min(s_, 100 * 930 / largeur(pol, v, etire=0.9 if pol == "oswaldGras" else 1.0)), 1) for l, v in tx.items()}})
    t7[id_] = tx
S[7] = {"zones": z7, "t": t7}
