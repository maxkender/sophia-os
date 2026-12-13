# fg-016, sa slide 6 (Gymeo, sa dernière) devenue la slide Calyra, 4e sur 6 : exécuté par outils/fg016.py (mêmes fonctions).
# Son téléphone effacé sur son papier, la vraie capture de l'appli à sa place (ses éclats roses gardés) ; son titre, son
# paragraphe (le témoignage) et ses six cases réécrits sur les repas ; sa ligne « AND SO MUCH MORE... » et ses quatre
# pictos devenus une phrase ; son bandeau (logo, « FREE TO DOWNLOAD ») effacé dans son rose et réécrit au milieu.
z6, t6 = [], {}
P6 = fond(6, (60, 1452, 1020, 1466))
ajoute(z6, t6, 6, "etiq", "montDemi", "AND NOW THAT YOU KNOW YOUR BACK...", (80, 332, 680, 370),
       M("AND NOW THAT YOU KNOW YOUR BACK...", "ÉS MOST, HOGY ISMERED A HÁTAD...", "A SADA KADA ZNAŠ SVOJA LEĐA...", "E ORA CHE CONOSCI LA TUA SCHIENA...", "ACUM CĂ ÎȚI CUNOȘTI SPATELE...", "E AGORA QUE VOCÊ CONHECE SUAS COSTAS...", "ARTIK SIRTINI TANIDIĞINA GÖRE..."),
       esp=0.2, align="centre", cx=376, demi=320, pred=NOIR)
TIT6 = M("TRAINING THE RIGHT MUSCLE\nMEANS NOTHING IF YOU\nDON'T EAT ENOUGH\nTO BUILD IT",
         "A JÓ IZMOT EDZENI\nSEMMIT SEM ÉR, HA\nNEM ESZEL ELEGET\nAHHOZ, HOGY NŐJÖN",
         "TRENIRATI PRAVI MIŠIĆ\nNE ZNAČI NIŠTA AKO\nNE JEDEŠ DOVOLJNO\nDA GA IZGRADIŠ",
         "ALLENARE IL MUSCOLO GIUSTO\nNON SERVE A NULLA SE\nNON MANGI ABBASTANZA\nPER COSTRUIRLO",
         "SĂ ANTRENEZI MUȘCHIUL BUN\nNU ÎNSEAMNĂ NIMIC DACĂ\nNU MĂNÂNCI DESTUL\nCA SĂ-L CONSTRUIEȘTI",
         "TREINAR O MÚSCULO CERTO\nNÃO ADIANTA NADA SE\nVOCÊ NÃO COME O SUFICIENTE\nPARA CONSTRUÍ-LO",
         "DOĞRU KASI ÇALIŞTIRMAK\nHİÇBİR ŞEY İFADE ETMEZ,\nONU İNŞA EDECEK KADAR\nYEMİYORSAN")
ajoute(z6, t6, 6, "titre", "serifEtroit", ["KNOWING WHICH MUSCLE", "TO TRAIN MEANS NOTHING", "IF YOU FORGET WHAT YOU", "LIFTED LAST WEEK"], (50, 410, 725, 696), TIT6, xmax=716, k=4, pred=NOIR)
TEM6 = M("That’s why I use the *CALYRA* app. I take a photo\nof my plate and see calories, protein and macros,\nso I know I ate enough to grow, without\ncounting everything in my head.",
         "Ezért használom a *CALYRA* alkalmazást. Lefotózom\na tányérom, és látom a kalóriát, a fehérjét és a makrókat,\nígy tudom, hogy eleget ettem a fejlődéshez,\nanélkül, hogy fejben számolnék.",
         "Zato koristim aplikaciju *CALYRA*. Slikam tanjir\ni vidim kalorije, proteine i makroe, pa znam\nda sam pojela dovoljno za napredak, a da\nne računam sve u glavi.",
         "Per questo uso l’app *CALYRA*. Fotografo\nil piatto e vedo calorie, proteine e macro, così so\nse ho mangiato abbastanza per crescere, senza\ncontare tutto a mente.",
         "De aceea folosesc aplicația *CALYRA*. Fac o poză\nfarfuriei și văd caloriile, proteinele și macro-urile,\nașa că știu că am mâncat destul ca să cresc,\nfără să număr totul în minte.",
         "Por isso eu uso o app *CALYRA*. Tiro uma foto\ndo prato e vejo calorias, proteína e macros, então sei\nque comi o suficiente para crescer, sem\nficar contando tudo de cabeça.",
         "Bu yüzden *CALYRA* uygulamasını kullanıyorum.\nTabağımın fotoğrafını çekip kaloriyi, proteini ve\nmakroları görüyorum; her şeyi kafamda saymadan\nbüyümek için yeterince yedim mi, biliyorum.")
ajoute(z6, t6, 6, "tem", "serifTexte", ["That's why I use an app called GYMEO. It tells me", "exactly what I lifted last time on every machine and", "when to go heavier, so I walk in, check my phone,", "and I don't have to think in front of anyone."],
       (55, 704, 712, 866), TEM6, pa="serifEtroit", xmax=712, k=4, pred=SOMBRE2)
z6[-1]["accent"] = z6[-1]["couleur"]
z6.append({"id": "telephone", "type": "efface", "fond": hexa(np.median(arr(6)[400:880, 1018:1036].reshape(-1, 3), 0)), "box": [734, 316, 280, 578]})
z6.append({"id": "app", "type": "calyra", "box": [730, 324, 284, 556]})
CASES6 = [
 (M("PHOTO OF\nMY PLATE", "FOTÓ A\nTÁNYÉROMRÓL", "SLIKA\nTANJIRA", "FOTO DEL\nPIATTO", "POZA\nFARFURIEI", "FOTO DO\nPRATO", "TABAK\nFOTOĞRAFI"),
  M("Calories estimated\nfrom one photo.", "Kalória egyetlen\nfotóból becsülve.", "Kalorije procenjene\nsa jedne slike.", "Calorie stimate\nda una foto.", "Calorii estimate\ndintr-o poză.", "Calorias estimadas\npor uma foto.", "Tek fotoğraftan\nkalori tahmini.")),
 (M("PROTEIN\nEVERY DAY", "FEHÉRJE\nMINDEN NAP", "PROTEINI\nSVAKI DAN", "PROTEINE\nOGNI GIORNO", "PROTEINE\nÎN FIECARE ZI", "PROTEÍNA\nTODO DIA", "HER GÜN\nPROTEİN"),
  M("So I know if I ate\nenough to build muscle.", "Tudom, ettem-e eleget\naz izomépítéshez.", "Znam da li sam pojela\ndovoljno za mišiće.", "So se ho mangiato\nabbastanza per i muscoli.", "Știu dacă am mâncat\ndestul pentru mușchi.", "Sei se comi o suficiente\npara ganhar músculo.", "Kas için yeterince\nyedim mi, biliyorum.")),
 (M("MACROS AT\nA GLANCE", "MAKRÓK EGY\nPILLANTÁSRA", "MAKROI NA\nPRVI POGLED", "MACRO A\nCOLPO D’OCCHIO", "MACRO DINTR-O\nPRIVIRE", "MACROS NUM\nOLHAR", "BİR BAKIŞTA\nMAKROLAR"),
  M("Protein, carbs and\nfat for every meal.", "Fehérje, szénhidrát és\nzsír minden étkezésnél.", "Proteini, ugljeni hidrati\ni masti za svaki obrok.", "Proteine, carboidrati e\ngrassi di ogni pasto.", "Proteine, carbohidrați și\ngrăsimi la fiecare masă.", "Proteína, carboidrato e\ngordura de cada refeição.", "Her öğünün protein,\nkarbonhidrat ve yağı.")),
 (M("ALL MY\nMEALS", "MINDEN\nÉTKEZÉSEM", "SVI MOJI\nOBROCI", "TUTTI I\nMIEI PASTI", "TOATE\nMESELE MELE", "TODAS AS\nREFEIÇÕES", "TÜM\nÖĞÜNLERİM"),
  M("My whole day\nin one place.", "Az egész napom\negy helyen.", "Ceo moj dan\nna jednom mestu.", "Tutta la giornata\nin un posto.", "Toată ziua mea\nîntr-un loc.", "O dia todo\nnum lugar só.", "Bütün günüm\ntek bir yerde.")),
 (M("DAILY\nCALORIES", "NAPI\nKALÓRIA", "DNEVNE\nKALORIJE", "CALORIE\nDEL GIORNO", "CALORIILE\nZILEI", "CALORIAS\nDO DIA", "GÜNLÜK\nKALORİ"),
  M("My total, meal\nby meal.", "A napi összeg,\nétkezésenként.", "Moj zbir,\nobrok po obrok.", "Il totale,\npasto dopo pasto.", "Totalul meu,\nmasă cu masă.", "Meu total,\nrefeição a refeição.", "Öğün öğün\ngünlük toplamım.")),
 (M("MEAL\nHISTORY", "ÉTKEZÉSI\nELŐZMÉNYEK", "ISTORIJA\nOBROKA", "STORICO\nDEI PASTI", "ISTORICUL\nMESELOR", "HISTÓRICO\nDE REFEIÇÕES", "ÖĞÜN\nGEÇMİŞİ"),
  M("What I ate,\nday by day.", "Mit ettem,\nnapról napra.", "Šta sam jela,\ndan po dan.", "Cosa ho mangiato,\ngiorno per giorno.", "Ce am mâncat,\nzi de zi.", "O que comi,\ndia a dia.", "Gün gün\nne yediğim.")),
]
HERS6 = [(["LOG", "EVERY SET"], ["Save your sets, reps", "and weights in seconds."]), (["KNOW WHEN", "TO GO UP"], ["See what you did last week", "and exactly when to add", "weight."]),
         (["ROUTINES", "THAT FIT YOU"], ["Plans built around your", "goal and your level."]), (["VISUAL", "PROGRESS"], ["Follow your evolution", "in clear, motivating", "charts."]),
         (["KEEP THE", "STREAK"], ["Consistency gets trained", "and tracked too."]), (["EVERY MUSCLE", "COVERED"], ["A full exercise library", "sorted by the muscle", "you want to work."])]
COLS = [(196, 362, 100, 362), (528, 698, 428, 698), (876, 1040, 778, 1040)]
ROWS = [((936, 1010), (1020, 1104)), ((1152, 1226), (1238, 1326))]
for i, ((tt, td), (ht, hd)) in enumerate(zip(CASES6, HERS6)):
    tx0, tx1, dx0, dx1 = COLS[i % 3]; (ty0, ty1), (dy0, dy1) = ROWS[i // 3]
    ajoute(z6, t6, 6, f"k{i}t", "serifEtroit", ht, (tx0, ty0, tx1, ty1), tt, xmax=tx1 - 2, k=2, pred=NOIR)
    ajoute(z6, t6, 6, f"k{i}d", "serifTexte", hd, (dx0, dy0, dx1, dy1), td, xmax=dx1 - 4, k=len(hd), pred=SOMBRE2)
# sa ligne « AND SO MUCH MORE... » et ses quatre pictos → une phrase, sur son papier
z6.append({"id": "plus", "type": "efface", "fond": hexa(P6), "box": [44, 1346, 992, 112]})
PHR6 = M("One photo, and my meal is logged. No counting in my head.", "Egy fotó, és az étkezés rögzítve. Nincs fejben számolás.", "Jedna slika i obrok je zapisan. Bez računanja u glavi.",
         "Una foto e il pasto è registrato. Niente conti a mente.", "O poză și masa e notată. Fără calcule în minte.", "Uma foto e a refeição está registrada. Sem contas de cabeça.", "Bir fotoğraf ve öğünüm kaydedildi. Kafamda hesap yok.")
z6.append({"id": "phrase", "type": "texte", "police": "italique", "couleur": "#1A1414", "lignes": 1, "taille": 34, "align": "centre", "vertical": "centre", "box": [70, 1372, 940, 60], "masque": "#1A1414", "efface": [0, 0, 2, 2],
           "tailles": {l: round(min(34, 100 * 930 / largeur("italique", v)), 1) for l, v in PHR6.items()}})
t6["phrase"] = PHR6
# son bandeau rose : logo, séparateurs, phrase et « FREE TO DOWNLOAD » effacés dans son rose, deux lignes au milieu
ROSEB = hexa(np.median(arr(6)[1478:1486, 360:760].reshape(-1, 3), 0))
z6.append({"id": "bandeau", "type": "efface", "fond": ROSEB, "box": [40, 1482, 1004, 110]})
B1 = M("TRAIN YOUR BACK.", "EDZD A HÁTAD.", "TRENIRAJ LEĐA.", "ALLENA LA SCHIENA.", "ANTRENEAZĂ-ȚI SPATELE.", "TREINE AS COSTAS.", "SIRTINI ÇALIŞTIR.")
B2 = M("EAT TO BUILD IT.", "EGYÉL, HOGY NŐJÖN.", "JEDI DA GA IZGRADIŠ.", "MANGIA PER COSTRUIRLA.", "MĂNÂNCĂ SĂ-L CONSTRUIEȘTI.", "COMA PARA CONSTRUÍ-LAS.", "ONU BÜYÜTECEK KADAR YE.")
for id_, tx, her, rect, col in (("b1", B1, "WALK IN WITH THE PLAN READY.", (360, 1490, 770, 1530), None), ("b2", B2, "LOG IT. GO HEAVIER.", (360, 1530, 770, 1580), None)):
    ajoute(z6, t6, 6, id_, "serifEtroit", her, rect, tx, align="centre", cx=540, demi=440, pred=NOIR if id_ == "b1" else ROSE)
    z6[-1].pop("lisse", None); z6[-1].pop("masque", None); z6[-1]["efface"] = [0, 0, 2, 2]; z6[-1]["masque"] = z6[-1]["couleur"]
z6[:] = [z for z in z6 if not z["id"].startswith(("b1_e", "b2_e"))]
S[6] = {"zones": z6, "t": t6}
