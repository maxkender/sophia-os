# fg-022, sa slide 6 (Gymeo, sa dernière) devenue la slide Calyra, 4e sur 6 : exécuté par outils/fg022.py (mêmes fonctions).
# Son titre et sa ligne réécrits sur les repas ; sa phrase manuscrite devient le témoignage ; son téléphone effacé dans sa carte
# lilas, la vraie capture de l'appli à sa place ; « WHY USE GYMEO? », ses six cases, sa phrase et ses libellés d'icônes réécrits
# sur les repas ; son bandeau du bas vidé (son logo, ses traits et son bouton de magasin effacés), deux lignes à la place.
z6, t6 = [], {}
Z(z6, t6, 6, "titre", "archivo", "USE GYMEO", (70, 316, 700, 446),
  M("EAT WELL", "EGYÉL JÓL", "JEDI DOBRO", "MANGIA BENE", "MĂNÂNCĂ BINE", "COMA BEM", "İYİ BESLEN"), xmax=690)
Z(z6, t6, 6, "sous", "oswald", "TO TRAIN YOUR CORE THE RIGHT WAY", (70, 450, 700, 502),
  M("TO FUEL THE MUSCLES YOU TRAIN", "HOGY TÁPLÁLD AZ EDZETT IZMAID", "DA HRANIŠ MIŠIĆE KOJE TRENIRAŠ", "PER NUTRIRE I MUSCOLI CHE ALLENI",
    "PENTRU MUȘCHII PE CARE ÎI ANTRENEZI", "PARA NUTRIR OS MÚSCULOS QUE TREINA", "ÇALIŞTIRDIĞIN KASLARI BESLEMEK İÇİN"), xmax=690)
TEM = M("I really use the Calyra app:\none photo, and my meal is logged.", "A Calyra alkalmazást használom:\negy fotó, és rögzül az étkezés.",
        "Stvarno koristim aplikaciju Calyra:\njedna slika i obrok je upisan.", "Uso davvero l’app Calyra:\nuna foto e il pasto è registrato.",
        "Folosesc chiar aplicația Calyra:\no poză și masa e notată.", "Eu uso mesmo o app Calyra:\numa foto e a refeição fica salva.",
        "Calyra uygulamasını kullanıyorum:\nbir fotoğraf, öğünüm kayıtlı.")
Z(z6, t6, 6, "tem", "cookie", ["Every exercise, every set and", "every rep, tracked in one place."], (70, 528, 690, 684), TEM, xmax=690)
z6.append({"id": "telephone", "type": "efface", "lisse": True, "box": [694, 200, 282, 552]})
z6.append({"id": "app", "type": "calyra", "box": [714, 212, 250, 528]})
C(z6, t6, 6, "pourquoi", "archivo", "WHY USE GYMEO?", (300, 776, 780, 852),
  M("WHAT IT SHOWS ME", "AMIT MEGMUTAT", "ŠTA MI POKAZUJE", "COSA MI MOSTRA", "CE ÎMI ARATĂ", "O QUE ELE ME MOSTRA", "BANA NE GÖSTERİYOR"))
CASES = [
 ("AI COACH", ["Tells you exactly", "when to add", "weight."], M("ONE PHOTO", "EGY FOTÓ", "JEDNA SLIKA", "UNA FOTO", "O POZĂ", "UMA FOTO", "BİR FOTOĞRAF"),
  M("Of my plate, and\nthe meal is\nlogged.", "A tányéromról,\nés az étkezés\nrögzítve.", "Mog tanjira, i\nobrok je\nupisan.", "Del mio piatto,\ne il pasto è\nregistrato.", "Cu farfuria, și\nmasa e\nnotată.", "Do meu prato,\ne a refeição\nfica salva.", "Tabağımın, ve\nöğün\nkaydedilir.")),
 ("LOG YOUR LIFTS", ["Sets, reps and", "weight for every", "exercise."], M("CALORIES", "KALÓRIA", "KALORIJE", "CALORIE", "CALORII", "CALORIAS", "KALORİ"),
  M("Estimated for\nevery meal\nI eat.", "Minden étkezésem\nkalóriája\nmegbecsülve.", "Procenjene za\nsvaki moj\nobrok.", "Stimate per\nogni pasto\nche mangio.", "Estimate pentru\nfiecare masă\npe care o mănânc.", "Estimadas em\ncada refeição\nque faço.", "Yediğim her\növün için\ntahmin edilir.")),
 ("SEE HOW IT'S DONE", ["Every exercise", "with a clear", "guide."], M("PROTEIN", "FEHÉRJE", "PROTEINI", "PROTEINE", "PROTEINE", "PROTEÍNA", "PROTEİN"),
  M("So I know if I\nate enough to\ntrain.", "Tudom, ettem-e\neleget az\nedzéshez.", "Znam da li sam\npojela dovoljno\nza trening.", "So se ho\nmangiato abbastanza\nper allenarmi.", "Știu dacă am\nmâncat destul\npentru antrenament.", "Sei se comi\no suficiente\npara treinar.", "Antrenman için\nyeterince yedim mi,\nbilirim.")),
 ("PROGRESSION", ["See how you're", "improving", "over time."], M("MACROS", "MAKRÓK", "MAKROI", "MACRO", "MACRO", "MACROS", "MAKROLAR"),
  M("Carbs and fat\nnext to my\nprotein.", "Szénhidrát és\nzsír a fehérje\nmellett.", "Ugljeni hidrati\ni masti pored\nproteina.", "Carboidrati e\ngrassi accanto\nalle proteine.", "Carbohidrați și\ngrăsimi lângă\nproteine.", "Carboidrato e\ngordura junto\nda proteína.", "Proteinin\nyanında karbonhidrat\nve yağ.")),
 ("HISTORY", ["Look back at", "every", "workout."], M("HISTORY", "ELŐZMÉNYEK", "ISTORIJA", "STORICO", "ISTORIC", "HISTÓRICO", "GEÇMİŞ"),
  M("Look back at\nevery meal\nI logged.", "Visszanézem\nminden rögzített\nétkezésem.", "Vidim svaki\nobrok koji sam\nupisala.", "Rivedo ogni\npasto che ho\nregistrato.", "Revăd fiecare\nmasă pe care\nam notat-o.", "Revejo cada\nrefeição que\nregistrei.", "Kaydettiğim\nher öğüne geri\ndönüp bakarım.")),
 ("CALORIE TRACKING", ["Track what you eat,", "not just what", "you lift."], M("MY WHOLE DAY", "AZ EGÉSZ NAPOM", "CEO MOJ DAN", "TUTTA LA GIORNATA", "TOATĂ ZIUA", "MEU DIA TODO", "BÜTÜN GÜNÜM"),
  M("All my meals\nin one place,\nday by day.", "Minden étkezésem\negy helyen,\nnapról napra.", "Svi moji obroci\nna jednom mestu,\ndan po dan.", "Tutti i miei pasti\nin un posto,\ngiorno per giorno.", "Toate mesele\nîntr-un loc,\nzi de zi.", "Todas as refeições\nnum só lugar,\ndia a dia.", "Tüm öğünlerim\ntek bir yerde,\ngün gün.")),
]
COLS = [(252, 500), (526, 772), (797, 1048)]
for i, (hl, hd, tl_, td) in enumerate(CASES):
    (x0, x1), (yl, yd) = COLS[i % 3], ((962, 1008), (1206, 1254))[i // 3]
    C(z6, t6, 6, f"c{i}t", "oswald", hl, (x0 + 4, yl, x1 - 4, yl + 46), tl_)
    C(z6, t6, 6, f"c{i}d", "montMoyen", hd, (x0 + 4, yd, x1 - 4, yd + 92), td)
C(z6, t6, 6, "phrase", "cookie", "A strong core follows you, wherever you train.", (320, 1374, 1040, 1446),
  M("Train your core, and feed it too.", "Eddz a törzsedért, és tápláld is.", "Treniraj trup, ali ga i hrani.", "Allena il core, e nutrilo anche.",
    "Antrenează-ți abdomenul și hrănește-l.", "Treine o core e alimente seu corpo.", "Karnını çalıştır, onu besle de."))
ICONES = [("GUIDES", (60, 225), M("DIARY", "NAPLÓ", "DNEVNIK", "DIARIO", "JURNAL", "DIÁRIO", "GÜNLÜK")),
          ("LOGS", (260, 415), M("MEALS", "ÉTKEZÉS", "OBROCI", "PASTI", "MESE", "REFEIÇÕES", "ÖĞÜNLER")),
          ("PROGRESS", (440, 640), M("PROGRESS", "FEJLŐDÉS", "NAPREDAK", "PROGRESSI", "PROGRES", "PROGRESSO", "İLERLEME")),
          ("HISTORY", (660, 842), M("HISTORY", "ELŐZMÉNY", "ISTORIJA", "STORICO", "ISTORIC", "HISTÓRICO", "GEÇMİŞ")),
          ("CALORIES", (862, 1042), M("CALORIES", "KALÓRIA", "KALORIJE", "CALORIE", "CALORII", "CALORIAS", "KALORİ"))]
for i, (h, (x0, x1), tr) in enumerate(ICONES):
    C(z6, t6, 6, f"i{i}", "oswald", h, (x0, 1536, x1, 1576), tr)
# son bandeau du bas : son logo, ses deux traits, ses lignes et son bouton de magasin effacés dans son lilas, deux lignes centrées
_bar = np.median(arr(6)[1612:1622, 300:700].reshape(-1, 3), 0)
z6.insert(0, {"id": "bandeau", "type": "efface", "fond": hexa(_bar), "box": [44, 1614, 994, 118]})
C(z6, t6, 6, "b1", "montDemi", "TRAIN. TRACK. PROGRESS.", (280, 1624, 610, 1654),
  M("TRAIN. EAT. TRACK.", "EDZÉS. ÉTEL. NAPLÓ.", "TRENING. HRANA. BELEŠKE.", "ALLENATI. MANGIA. SEGNA.", "ANTRENEAZĂ. MĂNÂNCĂ. NOTEAZĂ.", "TREINE. COMA. ANOTE.", "ÇALIŞ. YE. KAYDET."), esp=0.3)
C(z6, t6, 6, "b2", "archivo", "GYMEO IS YOUR GYM APP", (210, 1658, 750, 1720),
  M("ENOUGH FOOD, STRONG CORE", "ELÉG ÉTEL, ERŐS TÖRZS", "DOVOLJNO HRANE, JAK TRUP", "CIBO GIUSTO, CORE FORTE", "HRANĂ DESTULĂ, ABDOMEN TARE", "COMIDA SUFICIENTE, CORE FORTE", "YETERLİ YEMEK, GÜÇLÜ KARIN"))
for id_, (y0, h) in (("b1", (1620, 40)), ("b2", (1656, 70))):
    z = next(z for z in z6 if z["id"] == id_)
    z["box"][0] = 70; z["box"][2] = 940
    z["tailles"] = {l: round(min(z["taille"], 100 * 930 / largeur(z["police"], v, z.get("espacement", 0), etire=z.get("etire", 1.0))), 1) for l, v in t6[id_].items()}
    for k_ in ("masque", "lisse", "fond"): z.pop(k_, None)
    z["masque"] = z["couleur"]; z["efface"] = [0, 0, 2, 2]
z6[:] = [z for z in z6 if not (z["id"].startswith("b1_e") or z["id"].startswith("b2_e"))]
S[6] = {"zones": z6, "t": t6}
# sa phrase dans sa pastille lilas : effacée dans son lilas, à l'intérieur de sa pastille (son bord arrondi gardé)
zp = next(z for z in z6 if z["id"] == "phrase")
for k_ in ("masque", "lisse", "fond"): zp.pop(k_, None)
zp["fond"] = hexa(np.median(arr(6)[1424:1440, 340:1010].reshape(-1, 3), 0)); zp["efface"] = [326, 1382, 702, 64]
z6[:] = [z for z in z6 if not z["id"].startswith("phrase_e")]
