# fg-020, sa slide 7 (Gymeo, sa dernière) devenue la slide Calyra, 4e sur 7 : exécuté par outils/fg020.py (mêmes fonctions).
# Son titre (sa question) traduit ; ses deux paragraphes réécrits sur ce que l'on mange (le témoignage « I use the Calyra app ») ;
# ses deux téléphones effacés sur son papier, la vraie capture de l'appli à leur place ; ses six cases réécrites sur les repas ;
# son logo, son trait et « Free to download » effacés, une phrase à la place.
F.update({"serifTexte": "polices/NotoSerif-SemiCondensed-400.ttf"})
z7, t7 = [], {}
T7 = [("t1", "oswaldGras", "WHY DOESN'T MY", (60, 340, 640, 436), ROSEQ, M("WHY DOESN'T MY", "MIÉRT NEM LESZ", "ZAŠTO SE MOJ", "PERCHÉ IL MIO", "DE CE NU MI SE", "POR QUE MEU", "NEDEN")),
      ("t2", "italiqueFin", "GLUTE", (60, 440, 640, 548), ROSEQ, M("GLUTE", "KEREKEBB", "GLUTEUS", "GLUTEO", "ROTUNJESC", "BUMBUM", "POPOM")),
      ("t3", "oswaldGras", "GET ROUNDER", (60, 552, 640, 646), ROSEQ, M("GET ROUNDER", "A FENEKEM,", "NE ZAOBLJUJE", "NON SI ARROTONDA", "FESIERII", "NUNCA ARREDONDA", "YUVARLAK OLMUYOR,")),
      ("t4", "oswaldGras", "EVEN THOUGH I TRAIN HARD?", (60, 650, 640, 716), ROSEQ, M("EVEN THOUGH I TRAIN HARD?", "PEDIG SOKAT EDZEK?", "IAKO NAPORNO TRENIRAM?", "ANCHE SE MI ALLENO DURO?", "DEȘI TRAG DIN GREU?", "MESMO TREINANDO PESADO?", "SIKI ANTRENMANA RAĞMEN?"))]
for id_, pol, her, r, pr, tx in T7:
    B(z7, t7, 7, id_, pol, her, r, tx, pred=pr, xmax=640)
SOMB7 = lambda r: (r.sum(-1) < 380) & (np.abs(r[..., 0] - r[..., 1]) < 50)
P1 = M("I know how frustrating it is to train hard, stay consistent,\nand *still not see your glute getting rounder and lifted.*\nI spent years there too. Until I realized I was training\nwell, but *not eating enough protein for the muscle*\n*to actually grow.*",
       "Tudom, milyen frusztráló keményen edzeni, kitartani,\nés *mégsem látni, hogy kerekebb és feszesebb a fenekem.*\nÉn is évekig ott tartottam. Amíg rá nem jöttem, hogy jól\nedzek, csak *nem eszem elég fehérjét ahhoz, hogy*\n*az izom tényleg nőjön.*",
       "Znam koliko je frustrirajuće trenirati jako, biti dosledna\ni *i dalje ne videti da je zadnjica oblija i podignutija.*\nI ja sam godinama bila tu. Dok nisam shvatila da treniram\ndobro, ali *ne jedem dovoljno proteina da bi mišić*\n*zaista rastao.*",
       "So quanto è frustrante allenarsi duro, essere costanti\ne *non vedere il gluteo più rotondo e sollevato.*\nCi sono passata anch’io per anni. Finché ho capito che mi\nallenavo bene, ma *non mangiavo abbastanza proteine*\n*perché il muscolo crescesse davvero.*",
       "Știu cât de frustrant e să te antrenezi din greu, constant,\nși *tot să nu vezi fesierii mai rotunzi și mai ridicați.*\nȘi eu am fost acolo ani de zile. Până am înțeles că mă\nantrenam bine, dar *nu mâncam destule proteine*\n*ca mușchiul să crească cu adevărat.*",
       "Sei como é frustrante treinar pesado, ser constante\ne *mesmo assim não ver o glúteo mais redondo e empinado.*\nEu também passei anos assim. Até perceber que treinava\nbem, mas *não comia proteína suficiente para o*\n*músculo crescer de verdade.*",
       "Sıkı çalışıp istikrarlı olup yine de *kalçanın daha*\n*yuvarlak ve kalkık olmadığını görmek* ne kadar sinir bozucu.\nBen de yıllarca oradaydım. Ta ki iyi çalıştığımı ama\n*kasın gerçekten büyümesi için yeterince protein*\n*yemediğimi* fark edene kadar.")
B(z7, t7, 7, "p1", "serifTexte", ["I know how frustrating it is to train hard, stay consistent,", "and *still not see your glute getting rounder and lifted.*", "I spent years there too. Until I realized it wasn't about", "training more, but about traini*ng in the right order*", "*and truly progressing on every exercise.*"],
  (60, 760, 640, 906), P1, pred=lambda r: SOMB7(r) | ROSEQ(r), accent="rose", xmax=640)
P2 = M("That’s why I use the *Calyra* app: a photo of my plate\nand I see calories, protein and macros. So instead of\nguessing, I know I ate enough to *keep progressing*\n*on the upper glute.*",
       "Ezért használom a *Calyra* alkalmazást: egy fotó a\ntányéromról, és látom a kalóriát, a fehérjét és a makrókat.\nÍgy nem találgatok, hanem tudom, hogy eleget ettem,\n*hogy a felső farizmom tovább fejlődjön.*",
       "Zato koristim aplikaciju *Calyra*: slikam tanjir i vidim\nkalorije, proteine i makroe. Umesto da nagađam,\nznam da sam pojela dovoljno da *gornji gluteus*\n*nastavi da napreduje.*",
       "Per questo uso l’app *Calyra*: una foto del piatto e vedo\ncalorie, proteine e macro. Così, invece di indovinare,\nso di aver mangiato abbastanza per *continuare a far*\n*progredire il gluteo alto.*",
       "De aceea folosesc aplicația *Calyra*: o poză cu farfuria\nși văd caloriile, proteinele și macro-urile. Așa că nu mai\nghicesc: știu că am mâncat destul ca *fesierul de sus*\n*să progreseze în continuare.*",
       "Por isso eu uso o app *Calyra*: uma foto do prato e vejo\ncalorias, proteína e macros. Então, em vez de chutar,\nsei que comi o suficiente para *continuar evoluindo*\n*o glúteo superior.*",
       "Bu yüzden *Calyra* uygulamasını kullanıyorum: tabağımın\nfotoğrafıyla kaloriyi, proteini ve makroları görüyorum.\nTahmin etmek yerine, *üst kalçamın gelişmeye devam*\n*etmesi için* yeterince yediğimi biliyorum.")
B(z7, t7, 7, "p2", "serifTexte", ["That's why I use Gymeo — the app that suggests what", "weight to use and when on each exercise. So instead of", "guessing, I just follow the plan and *keep progressing*", "*on the upper glute.*"],
  (60, 920, 640, 1042), P2, pred=lambda r: SOMB7(r) | ROSEQ(r), accent="rose", xmax=640)
z7.append({"id": "telephones", "type": "efface", "lisse": True, "box": [646, 336, 390, 626]})
z7.append({"id": "app", "type": "calyra", "box": [690, 342, 304, 612]})
CASES = [
 ((68, 372), (1162, 1202), (1202, 1284), ["GYMEO COACH"], ROSEQ, ["Suggests what weight, reps", "or adjustments to use next,", "based on what you've logged."],
  M("PHOTO OF MY PLATE", "FOTÓ A TÁNYÉROMRÓL", "SLIKA TANJIRA", "FOTO DEL PIATTO", "POZA FARFURIEI", "FOTO DO PRATO", "TABAK FOTOĞRAFI"),
  M("One photo and I see\nthe calories of\nmy whole plate.", "Egy fotó, és látom\naz egész tányérom\nkalóriáját.", "Jedna slika i vidim\nkalorije celog\ntanjira.", "Una foto e vedo\nle calorie di\ntutto il piatto.", "O poză și văd\ncaloriile întregii\nfarfurii.", "Uma foto e vejo\nas calorias do\nprato inteiro.", "Bir fotoğrafla\ntabağımın tüm\nkalorisini görürüm.")),
 ((390, 690), (1166, 1226), (1226, 1284), ["PERSONALIZED", "ROUTINES"], VERTQ, ["Routines built around", "your goal and your level."],
  M("PROTEIN\nEVERY DAY", "FEHÉRJE\nMINDEN NAP", "PROTEINI\nSVAKI DAN", "PROTEINE\nOGNI GIORNO", "PROTEINE\nÎN FIECARE ZI", "PROTEÍNA\nTODO DIA", "HER GÜN\nPROTEİN"),
  M("So I know if I ate\nenough to build muscle.", "Tudom, ettem-e eleget\naz izomépítéshez.", "Znam da li sam pojela\ndovoljno za mišiće.", "So se ho mangiato\nabbastanza per i muscoli.", "Știu dacă am mâncat\ndestul pentru mușchi.", "Sei se comi o suficiente\npara ganhar músculo.", "Kas için yeterince\nyedim mi, biliyorum.")),
 ((707, 1012), (1162, 1202), (1202, 1284), ["EXERCISE GUIDANCE"], ROSEQ, ["Clear guidance on technique,", "common mistakes and safety", "for each movement."],
  M("MACROS AT A GLANCE", "MAKRÓK EGY PILLANTÁSRA", "MAKROI NA PRVI POGLED", "MACRO A COLPO D’OCCHIO", "MACRO DINTR-O PRIVIRE", "MACROS NUM OLHAR", "BİR BAKIŞTA MAKROLAR"),
  M("Protein, carbs and fat\nfor every meal,\nwithout counting.", "Fehérje, szénhidrát és zsír\nminden étkezésnél,\nszámolás nélkül.", "Proteini, ugljeni hidrati\ni masti za svaki obrok,\nbez računanja.", "Proteine, carboidrati e grassi\ndi ogni pasto,\nsenza contare.", "Proteine, carbohidrați și grăsimi\nla fiecare masă,\nfără calcule.", "Proteína, carboidrato e gordura\nde cada refeição,\nsem contar.", "Her öğünün protein,\nkarbonhidrat ve yağı,\nhesap yapmadan.")),
 ((68, 372), (1412, 1452), (1452, 1534), ["EXERCISE LIBRARY"], VERTQ, ["Save and follow your routines,", "with a full library of exercises", "to choose from."],
  M("ALL MY MEALS", "MINDEN ÉTKEZÉSEM", "SVI MOJI OBROCI", "TUTTI I MIEI PASTI", "TOATE MESELE MELE", "TODAS AS REFEIÇÕES", "TÜM ÖĞÜNLERİM"),
  M("My whole day in\none place, meal\nby meal.", "Az egész napom\negy helyen,\nétkezésenként.", "Ceo moj dan\nna jednom mestu,\nobrok po obrok.", "Tutta la giornata\nin un posto,\npasto per pasto.", "Toată ziua mea\nîntr-un loc,\nmasă cu masă.", "Meu dia inteiro\nnum lugar só,\nrefeição a refeição.", "Bütün günüm\ntek bir yerde,\nöğün öğün.")),
 ((390, 690), (1412, 1452), (1452, 1534), ["HISTORY & PROGRESS"], ROSEQ, ["Log every workout, see your", "last session, and track your", "progression over time."],
  M("MEAL HISTORY", "ÉTKEZÉSI ELŐZMÉNYEK", "ISTORIJA OBROKA", "STORICO DEI PASTI", "ISTORICUL MESELOR", "HISTÓRICO DE REFEIÇÕES", "ÖĞÜN GEÇMİŞİ"),
  M("What I ate, day by day,\nso I see what\nactually works.", "Mit ettem, napról napra,\nígy látom, mi\nműködik igazán.", "Šta sam jela, dan po dan,\npa vidim šta\nzaista deluje.", "Cosa ho mangiato, giorno\nper giorno, per vedere\ncosa funziona davvero.", "Ce am mâncat, zi de zi,\nca să văd ce\nfuncționează cu adevărat.", "O que comi, dia a dia,\npara ver o que\nfunciona de verdade.", "Gün gün ne yediğim;\ngerçekten neyin işe\nyaradığını görürüm.")),
 ((707, 1012), (1412, 1452), (1452, 1534), ["PRs & STREAKS"], ROSEQ, ["Personal records, streaks,", "training-day count,", "ranks and levels."],
  M("DAILY CALORIES", "NAPI KALÓRIA", "DNEVNE KALORIJE", "CALORIE DEL GIORNO", "CALORIILE ZILEI", "CALORIAS DO DIA", "GÜNLÜK KALORİ"),
  M("My total for the day,\nupdated with\nevery meal.", "A napi összeg,\nminden étkezéssel\nfrissül.", "Moj dnevni zbir,\nažuriran sa\nsvakim obrokom.", "Il totale del giorno,\naggiornato a\nogni pasto.", "Totalul zilei,\nactualizat la\nfiecare masă.", "Meu total do dia,\natualizado a\ncada refeição.", "Günlük toplamım,\nher öğünle\ngüncellenir.")),
]
for i, ((x0, x1), (ty0, ty1), (dy0, dy1), ht, pr, hd, tt, td) in enumerate(CASES):
    cx = (x0 + x1) / 2
    B(z7, t7, 7, f"k{i}t", "oswald", ht, (x0 + 8, ty0, x1 - 8, ty1), tt, pred=pr, align="centre", cx=cx, demi=(x1 - x0) / 2 - 10)
    B(z7, t7, 7, f"k{i}d", "serifTexte", hd, (x0 + 8, dy0, x1 - 8, dy1), td, pred=SOMB7, align="centre", cx=cx, demi=(x1 - x0) / 2 - 10)
    zd = next(z for z in z7 if z["id"] == f"k{i}d")
    if len(hd) == 2: zd["lignes"] = 3; zd["box"][3] += int(zd["taille"] * zd["pas"])
z7.append({"id": "bas", "type": "efface", "fond": hexa(fond(7, (360, 1548, 720, 1632))), "box": [364, 1550, 356, 80]})
BAS7 = M("Train hard. Eat enough.", "Eddz keményen. Egyél eleget.", "Treniraj jako. Jedi dovoljno.", "Allenati duro. Mangia abbastanza.", "Antrenează-te din greu. Mănâncă destul.", "Treine pesado. Coma o suficiente.", "Sıkı çalış. Yeterince ye.")
s_b = 26 / cap("serifTexte")
z7.append({"id": "bas_t", "type": "texte", "police": "serifTexte", "couleur": "#D6336B", "lignes": 1, "taille": round(s_b, 1), "align": "centre", "vertical": "bas",
           "box": [140, 1604 - int(s_b * 0.99) - 1, 800, int(s_b * 0.99) + 1], "masque": "#D6336B", "efface": [0, 0, 2, 2],
           "tailles": {l: round(min(s_b, 100 * 790 / largeur("serifTexte", v)), 1) for l, v in BAS7.items()}})
t7["bas_t"] = BAS7
S[7] = {"zones": z7, "t": t7}
