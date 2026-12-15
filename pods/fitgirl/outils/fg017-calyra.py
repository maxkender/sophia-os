# fg-017, sa slide 6 (Gymeo, sa dernière) devenue la slide Calyra, 4e sur 6 : exécuté par outils/fg017.py (mêmes fonctions).
# Son conseil (« PICK 2 or 3 EXERCISES FOR GLUTEUS MAXIMUS and 2 or 3… ») réécrit dans la langue, ses noms latins gardés ;
# ses deux téléphones effacés sur son papier, la vraie capture de l'appli à leur place (ses éclats roses gardés) ; son
# paragraphe devient le témoignage, ses trois coches réécrites sur les repas ; son bandeau rose (logo, cœur, « FREE TO
# DOWNLOAD ») effacé dans son rose et réécrit.
z6, t6 = [], {}
ajoute(z6, t6, 6, "pick", "oswaldGras", "PICK", (470, 288, 612, 358), M("PICK", "VÁLASSZ", "IZABERI", "SCEGLI", "ALEGE", "ESCOLHA", "SEÇ"), align="centre", cx=540, demi=95, pred=ROSE2)
OU = M("or", "–", "ili", "o", "sau", "ou", "–")
for id_, r in (("ou1", (500, 368, 580, 442)), ("ou2", (500, 692, 580, 766))):
    ajoute(z6, t6, 6, id_, "sacramento", "or", r, OU, align="centre", cx=540, demi=44, pred=ROSE2, etire=1.0, fixe=True)
ajoute(z6, t6, 6, "et", "sacramento", "and", (498, 634, 584, 688), M("and", "és", "i", "e", "și", "e", "ve"), align="centre", cx=540, demi=60, seuil=60, etire=1.0, fixe=True)
EXF = M("EXERCISES FOR", "GYAKORLATOT ERRE:", "VEŽBE ZA", "ESERCIZI PER", "EXERCIȚII PENTRU", "EXERCÍCIOS PARA", "EGZERSİZ:")
for id_, r in (("ex1", (380, 458, 700, 502)), ("ex2", (380, 783, 700, 827))):
    ajoute(z6, t6, 6, id_, "oswaldFin", "EXERCISES FOR", r, EXF, esp=0.08, align="centre", cx=540, demi=300, pred=SOMBRE3)
ajoute(z6, t6, 6, "rout", "oswaldFin", "TO BUILD YOUR PERFECT ROUTINE.", (240, 924, 840, 964),
       M("TO BUILD YOUR PERFECT ROUTINE.", "ÉS KÉSZ A TÖKÉLETES RUTINOD.", "ZA TVOJU SAVRŠENU RUTINU.", "PER LA TUA ROUTINE PERFETTA.", "PENTRU RUTINA TA PERFECTĂ.", "PARA MONTAR SUA ROTINA PERFEITA.", "MÜKEMMEL RUTİNİN İÇİN."),
       esp=0.2, align="centre", cx=540, demi=440, pred=SOMBRE3)
BG6 = hexa(np.median(arr(6)[1000:1450, 120:140].reshape(-1, 3), 0))
_a6 = arr(6); _ring = np.concatenate([_a6[970:974, 140:500].reshape(-1, 3), _a6[1470:1474, 140:500].reshape(-1, 3), _a6[990:1460, 126:130].reshape(-1, 3)])
z6.append({"id": "telephones", "type": "efface", "fond": hexa(np.median(_ring, 0)), "box": [132, 987, 382, 481]})
z6.append({"id": "app", "type": "calyra", "box": [196, 988, 250, 488]})
TEM6 = M("That’s just why I use the\n*CALYRA* app: I snap my plate,\nsee my protein and calories,\nand next week I already\nknow what I ate.",
         "Pont ezért használom a\n*CALYRA* alkalmazást: lefotózom\na tányérom, látom a fehérjét\nés a kalóriát, és jövő héten\nis tudom, mit ettem.",
         "Baš zato koristim aplikaciju\n*CALYRA*: slikam tanjir,\nvidim proteine i kalorije,\na sledeće nedelje već\nznam šta sam jela.",
         "Proprio per questo uso l’app\n*CALYRA*: fotografo il piatto,\nvedo proteine e calorie,\ne la settimana dopo so\ngià cosa ho mangiato.",
         "Tocmai de asta folosesc aplicația\n*CALYRA*: fac poză farfuriei,\nvăd proteinele și caloriile,\niar săptămâna viitoare\nștiu deja ce am mâncat.",
         "É justamente por isso que uso o\napp *CALYRA*: fotografo o prato,\nvejo proteína e calorias,\ne na semana seguinte já\nsei o que comi.",
         "Tam da bu yüzden *CALYRA*\nuygulamasını kullanıyorum:\ntabağımı çekiyorum, protein ve\nkaloriyi görüyorum, sonraki hafta\nne yediğimi biliyorum.")
ajoute(z6, t6, 6, "tem", "sans", ["That's exactly what I use", "GYMEO for: I put the routine", "together, save every set and", "weight, and next week I already", "know what I lifted."], (560, 1040, 1010, 1242), TEM6,
       pa="oswaldGras", accent="#C25674", xmax=1040, k=5, pred=lambda r: SOMBRE3(r) | ROSE2(r), accent_her="#C25674")
COCHES = [(["Build your routine muscle by muscle"], (628, 1266, 1020, 1304), M("Log every meal with one photo", "Minden étkezés egyetlen fotóval", "Svaki obrok jednom slikom", "Ogni pasto con una sola foto", "Fiecare masă dintr-o poză", "Cada refeição com uma foto", "Her öğün tek fotoğrafla")),
          (["Save every set, rep and weight"], (628, 1325, 1020, 1364), M("See protein, carbs and fat", "Fehérje, szénhidrát és zsír", "Proteini, ugljeni hidrati i masti", "Proteine, carboidrati e grassi", "Proteine, carbohidrați și grăsimi", "Proteína, carboidrato e gordura", "Protein, karbonhidrat ve yağ")),
          (["See what you lifted last week,", "before you lift it"], (628, 1384, 1020, 1452), M("See what I ate last week,\nday by day", "Látom, mit ettem a múlt héten,\nnapról napra", "Vidim šta sam jela prošle\nnedelje, dan po dan", "Vedo cosa ho mangiato la settimana\nscorsa, giorno per giorno", "Văd ce am mâncat săptămâna\ntrecută, zi de zi", "Vejo o que comi na semana\npassada, dia a dia", "Geçen hafta ne yediğimi\ngün gün görüyorum"))]
for i, (hers, r, tr) in enumerate(COCHES):
    ajoute(z6, t6, 6, f"c{i}", "sans", hers, r, tr, xmax=1040, k=len(hers), pred=SOMBRE3)
ROSEB = hexa(np.median(arr(6)[1478:1482, 360:880].reshape(-1, 3), 0))
z6.append({"id": "bandeau", "type": "efface", "lisse": True, "box": [100, 1471, 880, 108]})
B1 = M("PICK YOUR EXERCISES.", "VÁLASZD KI A GYAKORLATAID.", "IZABERI SVOJE VEŽBE.", "SCEGLI I TUOI ESERCIZI.", "ALEGE-ȚI EXERCIȚIILE.", "ESCOLHA SEUS EXERCÍCIOS.", "EGZERSİZLERİNİ SEÇ.")
B2 = M("TRAIN, EAT, REPEAT.", "EDZÉS, ÉTEL, ISMÉTLÉS.", "TRENING, HRANA, PONOVI.", "ALLENATI, MANGIA, RIPETI.", "ANTRENAMENT, MASĂ, REPETĂ.", "TREINE, COMA, REPITA.", "ANTRENMAN, YEMEK, TEKRAR.")
# ses deux lignes : capitales 1488 → base 1523 et 1532 → base 1566 (relevées sur sa slide), son rose
for id_, tx, base, cap_ in (("b1", B1, 1521, 35), ("b2", B2, 1563, 32)):
    s_ = cap_ / cap("oswaldGras")
    z6.append({"id": id_, "type": "texte", "police": "oswaldGras", "couleur": "#B7596A", "lignes": 1, "taille": round(s_, 1), "align": "centre", "vertical": "bas", "etire": 0.86,
               "box": [130, base - int(s_ * 0.99) - 1, 820, int(s_ * 0.99) + 1], "masque": "#B7596A", "efface": [0, 0, 2, 2],
               "tailles": {l: round(min(s_, 100 * 810 / largeur("oswaldGras", v, etire=0.86)), 1) for l, v in tx.items()}})
    t6[id_] = tx
pied(z6, t6, 6, rect=(222, 1590, 858, 1632), demi=320)
S[6] = {"zones": z6, "t": t6}
