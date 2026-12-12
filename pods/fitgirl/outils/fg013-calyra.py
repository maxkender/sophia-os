# fg-013, sa slide 6 (Gymeo) devenue la slide Calyra : exécuté par outils/fg013.py (mêmes fonctions).
# Ses deux téléphones effacés sur son blanc et remplacés par la vraie capture de l'appli ; son logo, son bouton
# « Free to download » et sa phrase d'appli effacés ; ses titres, ses six cases et ses légendes réécrits sur les repas.
F["serifTexte"] = "polices/NotoSerif-SemiCondensed-400.ttf"
F["italique"] = "polices/SourceSerif4-Italic-600.ttf"
NB = " "
TITRE6, CASE_T, CASE_D, TETE6, LEG6, BAS6 = "#631E56", "#631E56", "#413A46", "#621353", "#46444C", "#660C56"

def bloc(id, police, couleur, textes, box, taille, lignes=1, align="centre", vertical="centre", pas=1.15, etire=None, masque=None, efface=RIEN, dans=None, lisse=False):
    z = {"id": id, "type": "texte", "police": police, "couleur": couleur, "box": box, "lignes": lignes, "taille": taille, "pas": pas,
         "align": align, "vertical": vertical}
    if etire: z["etire"] = etire
    if lisse: z["lisse"] = True; z["efface"] = efface
    else: z["masque"] = masque or couleur; z["efface"] = efface
    if dans: z["dans"] = dans
    return z

T6 = {
 "p1": M("THE OTHER HALF\nOF YOUR ROUTINE", "A RUTINOD\nMÁSIK FELE", "DRUGA POLOVINA\nTVOJE RUTINE", "L’ALTRA METÀ\nDELLA TUA ROUTINE", "CEALALTĂ JUMĂTATE\nA RUTINEI TALE", "A OUTRA METADE\nDA SUA ROTINA", "RUTİNİNİN\nDİĞER YARISI"),
 "p2": M("WHAT YOU EAT", "AMIT ESZEL", "ONO ŠTO JEDEŠ", "QUELLO CHE MANGI", "CE MĂNÂNCI", "O QUE VOCÊ COME", "NE YEDİĞİN"),
 "tem": M(f"What actually changed things for me: tracking my plates with the Calyra{NB}app.",
          f"Ami nálam tényleg mindent megváltoztatott: a Calyra{NB}alkalmazással követem a tányéromat.",
          f"Ono što je meni zaista sve promenilo: pratim svoje obroke u aplikaciji{NB}Calyra.",
          f"Quello che ha davvero cambiato tutto per me: tracciare i miei piatti con l’app{NB}Calyra.",
          f"Ce a schimbat cu adevărat totul pentru mine: îmi urmăresc farfuriile în aplicația{NB}Calyra.",
          f"O que realmente mudou tudo pra mim: registrar meus pratos no app{NB}Calyra.",
          f"Benim için her şeyi gerçekten değiştiren şey: tabaklarımı Calyra{NB}uygulamasıyla takip etmek."),
 "h1": M("WHAT I SEE FOR EVERY MEAL", "AMIT MINDEN ÉTKEZÉSNÉL LÁTOK", "ŠTA VIDIM ZA SVAKI OBROK", "COSA VEDO PER OGNI PASTO", "CE VĂD LA FIECARE MASĂ", "O QUE EU VEJO EM CADA REFEIÇÃO", "HER ÖĞÜNDE GÖRDÜKLERİM"),
 "h2": M("TRAINING + FOOD, EVERY WEEK", "EDZÉS + ÉTEL, MINDEN HÉTEN", "TRENING + HRANA, SVAKE NEDELJE", "ALLENAMENTO + CIBO, SEMPRE", "SALĂ + MÂNCARE, MEREU", "TREINO + COMIDA, TODA SEMANA", "ANTRENMAN + BESLENME, HER HAFTA"),
 "b1": M("TRAIN. EAT. TRACK.", "EDZÉS. ÉTEL. KÖVETÉS.", "TRENING. HRANA. PRAĆENJE.", "ALLENATI. MANGIA. TRACCIA.", "SALĂ. MESE. URMĂRIRE.", "TREINE. COMA. REGISTRE.", "ANTRENMAN. YEMEK. TAKİP."),
 "b2": M("Save this guide for your next session.", "Mentsd el ezt az útmutatót a következő edzésedhez.", "Sačuvaj ovaj vodič za sledeći trening.", "Salva questa guida per il prossimo allenamento.", "Salvează acest ghid pentru următorul antrenament.", "Salve este guia para o próximo treino.", "Bu rehberi bir sonraki antrenmanın için kaydet."),
}
CASES = [
 (M("AT HOME OR OUT", "OTTHON VAGY ÚTON", "KOD KUĆE ILI NAPOLJU", "A CASA O FUORI", "ACASĂ SAU ÎN ORAȘ", "EM CASA OU FORA", "EVDE YA DA DIŞARIDA"),
  M("I log every meal, wherever I eat.", "Minden étkezést rögzítek, bárhol eszem.", "Beležim svaki obrok, gde god da jedem.", "Registro ogni pasto, ovunque mangio.", "Notez fiecare masă, oriunde mănânc.", "Registro cada refeição, onde eu comer.", "Nerede yersem yiyeyim, her öğünü kaydediyorum.")),
 (M("MY DAY", "A NAPOM", "MOJ DAN", "LA MIA GIORNATA", "ZIUA MEA", "MEU DIA", "GÜNÜM"),
  M("All my meals in one place.", "Minden étkezésem egy helyen.", "Svi moji obroci na jednom mestu.", "Tutti i miei pasti in un posto.", "Toate mesele mele într-un loc.", "Todas as minhas refeições num lugar só.", "Tüm öğünlerim tek bir yerde.")),
 (M("CALORIES", "KALÓRIA", "KALORIJE", "CALORIE", "CALORII", "CALORIAS", "KALORİ"),
  M("Estimated from a photo of my plate.", "A tányérom fotójából becsülve.", "Procenjene sa slike mog tanjira.", "Stimate da una foto del piatto.", "Estimate dintr-o poză cu farfuria.", "Estimadas pela foto do meu prato.", "Tabağımın fotoğrafından tahmin.")),
 (M("PROTEIN", "FEHÉRJE", "PROTEINI", "PROTEINE", "PROTEINE", "PROTEÍNA", "PROTEİN"),
  M("So I know if I ate enough.", "Tudom, eleget ettem-e.", "Znam da li sam unela dovoljno.", "So se ne ho mangiate abbastanza.", "Știu dacă am mâncat destul.", "Sei se comi o suficiente.", "Yeterince yedim mi, biliyorum.")),
 (M("MACROS", "MAKRÓK", "MAKROI", "MACRO", "MACRO", "MACROS", "MAKROLAR"),
  M("Protein, carbs and fat.", "Fehérje, szénhidrát és zsír.", "Proteini, ugljeni hidrati i masti.", "Proteine, carboidrati e grassi.", "Proteine, carbohidrați și grăsimi.", "Proteína, carboidrato e gordura.", "Protein, karbonhidrat ve yağ.")),
 (M("HISTORY", "ELŐZMÉNYEK", "ISTORIJA", "CRONOLOGIA", "ISTORIC", "HISTÓRICO", "GEÇMİŞ"),
  M("What I ate, day by day.", "Mit ettem, napról napra.", "Šta sam jela, dan po dan.", "Cosa ho mangiato, giorno per giorno.", "Ce am mâncat, zi de zi.", "O que comi, dia a dia.", "Gün gün ne yediğim.")),
]
LABELS = [((65, 175), M("Gym or home", "Terem vagy otthon", "Teretana ili kuća", "Palestra o casa", "Sală sau acasă", "Academia ou casa", "Salon ya da ev")),
          ((240, 335), M("Sets & reps", "Sorozatok", "Serije", "Serie", "Serii", "Séries", "Setler")),
          ((405, 512), M("Weights", "Súlyok", "Težine", "Carichi", "Greutăți", "Cargas", "Ağırlıklar")),
          ((595, 655), M("History", "Előzmények", "Istorija", "Storico", "Istoric", "Histórico", "Geçmiş")),
          ((740, 842), M("Your routine", "A rutinod", "Tvoja rutina", "La tua routine", "Rutina ta", "Sua rotina", "Rutinin")),
          ((918, 1020), M("Consistency", "Kitartás", "Doslednost", "Costanza", "Constanță", "Constância", "İstikrar"))]

z6 = [
 {"id": "telephones", "type": "efface", "fond": "#FEFEFE", "box": [745, 292, 280, 458]},
 {"id": "telephones2", "type": "efface", "fond": "#FEFEFE", "box": [1025, 362, 17, 388]},  # ses feuilles au-dessus restent
 {"id": "logo", "type": "efface", "lisse": True, "box": [50, 1436, 140, 128]},
 {"id": "bouton", "type": "efface", "lisse": True, "box": [782, 1446, 246, 98]},
 bloc("p1", "serifEtroit", BLANC, T6["p1"], [140, 340, 590, 165], 80, lignes=2, pas=0.98, etire=0.88, masque=BLANC, dans=PRUNE, efface=[121, 332, 623, 182]),
 bloc("p2", "serifEtroit", BLANC, T6["p2"], [200, 534, 540, 64], 47, etire=0.9, masque=BLANC, dans="#B4508E", efface=[186, 537, 558, 58]),
 bloc("tem", "italique", "#2C2A32", T6["tem"], [258, 604, 466, 140], 27, lignes=3, pas=1.2, vertical="haut", efface=[270, 618, 444, 46]),
 {"id": "app", "type": "calyra", "box": [726, 290, 233, 456]},
 bloc("h1", "serifEtroit", TETE6, T6["h1"], [366, 752, 506, 48], 52, etire=0.85, efface=[362, 752, 512, 48]),
 bloc("h2", "serifEtroit", TETE6, T6["h2"], [300, 1262, 720 - 120 + 120, 48], 52, etire=0.85, efface=[405, 1262, 510, 50]),
 bloc("b1", "serifEtroit", BAS6, T6["b1"], [215, 1452, 548, 56], 60, etire=0.85, efface=[210, 1450, 558, 60]),
 bloc("b2", "italique", "#3B3342", T6["b2"], [215, 1510, 548, 40], 27, efface=[210, 1508, 558, 42]),
]
z6[9]["box"] = [405, 1262, 510, 48]
for i, (tt, dd) in enumerate(CASES):
    c, r = i % 2, i // 2
    tx, xr = (446, 650) if c == 0 else (839, 1048)
    ty = [828, 968 if c == 0 else 980, 1110][r]
    dy = [865, 1004 if c == 0 else 1016, 1148][r]
    z6.append(bloc(f"k{i}t", "serifEtroit", CASE_T, tt, [tx, ty - 4, xr - tx, 32], 31, align="gauche", etire=0.82, efface=[tx - 8, ty - 9, xr - tx + 12, 38]))
    z6.append(bloc(f"k{i}d", "serifTexte", CASE_D, dd, [tx, dy - 2, xr - tx, 54], 22, lignes=2, pas=1.12, align="gauche", vertical="haut", efface=[tx - 6, dy - 5, xr - tx + 6, 52]))
for i, ((a, b), tx) in enumerate(LABELS):
    cx = (a + b) / 2
    z6.append(bloc(f"e{i}", "serifTexte", LEG6, tx, [int(cx - 82), 1380, 164, 34], 25, efface=[a - 6, 1384, b - a + 12, 28]))

t6 = dict(T6)
for i, (tt, dd) in enumerate(CASES): t6[f"k{i}t"] = tt; t6[f"k{i}d"] = dd
for i, (_, tx) in enumerate(LABELS): t6[f"e{i}"] = tx
S[6] = {"zones": z6, "t": t6}
