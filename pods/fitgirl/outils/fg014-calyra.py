# fg-014, sa slide 9 (Gymeo, sa dernière) devenue la slide Calyra, 5e sur 9 : exécuté par outils/fg014.py (mêmes fonctions).
# Ses deux téléphones effacés sur son papier lissé et remplacés par la vraie capture de l'appli ; son logo et son bouton
# réécrits (« Your plan · starts on the next slide » : ses quatre jours suivent) ; son paragraphe devient le témoignage
# (« logging my meals in the Calyra app ») ; ses six cases réécrites sur les repas ; son « Made for your body » effacé.
z9, t9 = [], {}
ajoute(z9, t9, 9, "script", "playfairI", "mesomorph? this one's for you", (50, 296, 530, 354),
       M("mesomorph? here’s what I use", "mezomorf? ezt használom", "mezomorf? evo šta koristim", "mesomorfa? ecco cosa uso", "mezomorfă? iată ce folosesc", "mesomorfa? olha o que eu uso", "mezomorf? bunu kullanıyorum"),
       etire=1.0, fixe=True, xmax=560, couleur="#A5452C")
ajoute(z9, t9, 9, "titre", "playfair", ["The gym app for", "*your mesomorph body.*"], (40, 380, 1000, 605),
       M("The app I use\n*for my mesomorph body.*", "Az app, amit használok\n*a mezomorf testemhez.*", "Aplikacija koju koristim\n*za svoje mezomorfno telo.*", "L’app che uso\n*per il mio corpo mesomorfo.*",
         "Aplicația pe care o folosesc\n*pentru corpul meu mezomorf.*", "O app que eu uso\n*pro meu corpo mesomorfo.*", "Mezomorf vücudum için\n*kullandığım uygulama.*"),
       esp=-0.035, pa="playfairI", accent="#B5532F", xmax=1020, couleur="#2A1210", etire=1.0, fixe=True, accent_her="#B5532F")
# son paragraphe → le témoignage
b = bandes(9, (400, 618, 690, 652), 1)[0]
s9, base9 = cale("sans", "You build muscle easily,", b[0], b[1])
b9 = bandes(9, (400, 880, 690, 915), 1)[0]
_, base9b = cale("sans", "and macros.", b9[0], b9[1])
pas9 = (base9b - base9) / 8 / s9
TEM = M("I build muscle easily, and fat too. What actually helped me: logging my meals in the *Calyra* app. I see calories, protein and macros for every meal, so my portions stay in check.",
        "Könnyen építek izmot, de zsírt is. Ami tényleg segített: minden étkezésemet rögzítem a *Calyra* alkalmazásban. Látom a kalóriát, a fehérjét és a makrókat, így az adagjaim kordában maradnak.",
        "Lako gradim mišiće, ali i salo. Ono što mi je zaista pomoglo: beležim obroke u aplikaciji *Calyra*. Vidim kalorije, proteine i makroe za svaki obrok, pa mi porcije ostaju pod kontrolom.",
        "Metto su muscoli facilmente, ma anche grasso. Quello che mi ha aiutato davvero: registrare i pasti nell’app *Calyra*. Vedo calorie, proteine e macro di ogni pasto, così le porzioni restano sotto controllo.",
        "Pun ușor mușchi, dar și grăsime. Ce m-a ajutat cu adevărat: îmi notez mesele în aplicația *Calyra*. Văd caloriile, proteinele și macro-urile fiecărei mese, așa că porțiile rămân sub control.",
        "Ganho músculo fácil, e gordura também. O que me ajudou de verdade: registrar minhas refeições no app *Calyra*. Vejo calorias, proteína e macros de cada refeição, e as porções ficam sob controle.",
        "Kolayca kas yapıyorum, yağ da. Bana gerçekten yardımcı olan: öğünlerimi *Calyra* uygulamasına kaydetmek. Her öğünün kalorisini, proteinini ve makrolarını görüyorum, porsiyonlarım kontrol altında.")
z9.append({"id": "tem", "type": "texte", "police": "sans", "policeAccent": "sansGras", "accent": "#C4562C", "couleur": "#2E2220", "etire": 0.9, "lignes": 9, "pas": round(pas9, 3),
           "taille": round(s9, 1), "align": "gauche", "vertical": "haut", "box": [403, int(round(base9 - s9 * cap("sans"))), 280, int(round(s9 * (0.99 + 8 * pas9))) + 3],
           "lisse": True, "efface": [398, 612, 291, 306]})
t9["tem"] = TEM
z9.append({"id": "fait", "type": "efface", "masque": "#B5735F", "box": [271, 826, 124, 104]})
z9.append({"id": "telephones", "type": "efface", "lisse": True, "box": [690, 636, 372, 676]})
z9.append({"id": "app", "type": "calyra", "box": [706, 652, 334, 654]})
CASES9 = [
 ((160, 945, 345, 1095), 2, 3, M("PHOTO OF\nMY PLATE", "FOTÓ A\nTÁNYÉROMRÓL", "SLIKA\nTANJIRA", "FOTO DEL\nPIATTO", "POZA\nFARFURIEI", "FOTO DO\nPRATO", "TABAK\nFOTOĞRAFI"),
  M("Calories estimated\nfrom one photo.", "Kalória egyetlen\nfotóból becsülve.", "Kalorije procenjene\nsa jedne slike.", "Calorie stimate\nda una foto.", "Calorii estimate\ndintr-o poză.", "Calorias estimadas\npor uma foto.", "Kaloriler tek bir\nfotoğraftan tahmin.")),
 ((485, 945, 672, 1095), 1, 2, M("MY DAY", "A NAPOM", "MOJ DAN", "LA MIA GIORNATA", "ZIUA MEA", "MEU DIA", "GÜNÜM"),
  M("All my meals\nin one place.", "Minden étkezésem\negy helyen.", "Svi moji obroci\nna jednom mestu.", "Tutti i miei pasti\nin un posto.", "Toate mesele mele\nîntr-un loc.", "Todas as refeições\nnum lugar só.", "Tüm öğünlerim\ntek bir yerde.")),
 ((160, 1115, 345, 1255), 1, 3, M("PROTEIN", "FEHÉRJE", "PROTEINI", "PROTEINE", "PROTEINE", "PROTEÍNA", "PROTEİN"),
  M("So I know if\nI ate enough\ntoday.", "Látom, ettem-e\nelegendőt\nma.", "Znam da li sam\nunela dovoljno\ndanas.", "So se ne ho\nmangiate abbastanza\noggi.", "Știu dacă am\nmâncat destule\nazi.", "Sei se comi\no suficiente\nhoje.", "Bugün yeterince\nyedim mi,\nbiliyorum.")),
 ((485, 1115, 672, 1255), 2, 3, M("MACROS AT\nA GLANCE", "MAKRÓK\nEGY PILLANTÁSRA", "MAKROI\nNA PRVI POGLED", "MACRO\nA COLPO D’OCCHIO", "MACRO\nDINTR-O PRIVIRE", "MACROS\nNUM OLHAR", "MAKROLAR\nBİR BAKIŞTA"),
  M("Protein, carbs\nand fat for\nevery meal.", "Fehérje, szénhidrát\nés zsír minden\nétkezésnél.", "Proteini, ugljeni\nhidrati i masti\nza svaki obrok.", "Proteine, carboidrati\ne grassi di\nogni pasto.",
    "Proteine, carbohidrați\nși grăsimi la\nfiecare masă.", "Proteína, carboidrato\ne gordura de\ncada refeição.", "Her öğünün\nprotein, karbonhidrat\nve yağı.")),
 ((160, 1280, 345, 1415), 1, 3, M("CALORIES", "KALÓRIA", "KALORIJE", "CALORIE", "CALORII", "CALORIAS", "KALORİ"),
  M("My daily total,\nmeal by\nmeal.", "A napi összeg,\nétkezésről\nétkezésre.", "Moj dnevni zbir,\nobrok po\nobrok.", "Il totale del giorno,\npasto dopo\npasto.", "Totalul zilei,\nmasă cu\nmasă.", "Meu total do dia,\nrefeição por\nrefeição.", "Günlük toplamım,\nöğün\nöğün.")),
 ((485, 1280, 672, 1415), 2, 2, M("MEAL\nHISTORY", "ÉTKEZÉSI\nELŐZMÉNYEK", "ISTORIJA\nOBROKA", "STORICO\nDEI PASTI", "ISTORICUL\nMESELOR", "HISTÓRICO\nDE REFEIÇÕES", "ÖĞÜN\nGEÇMİŞİ"),
  M("What I ate,\nday by day.", "Mit ettem,\nnapról napra.", "Šta sam jela,\ndan po dan.", "Cosa ho mangiato,\ngiorno per giorno.", "Ce am mâncat,\nzi de zi.", "O que comi,\ndia a dia.", "Gün gün\nne yediğim.")),
]
HERS9 = [(["YOUR OWN", "PLAN"], ["Built around your", "goal and your", "training days."]), (["GYM OR HOME"], ["Train wherever", "you are."]),
         (["EXERCISE INFO"], ["Technique, common", "mistakes and safety", "for each move."]), (["SWAP", "EXERCISES"], ["Machine taken?", "Swap it for", "another move."]),
         (["WHAT TO LIFT"], ["Gymeo Coach", "suggests when to", "add weight or reps."]), (["CALORIE", "TRACKING"], ["Scan a meal and log", "its calories and macros."])]
for i, ((x0, y0, x1, y1), kt, kd, tt, td) in enumerate(CASES9):
    ht, hd = HERS9[i]
    b = bandes(9, (x0, y0, x1, y1), kt + kd)
    mid = (b[kt - 1][1] + b[kt][0]) // 2
    ajoute(z9, t9, 9, f"k{i}t", "barlowDemi", ht, (x0, y0, x1, mid), tt, xmax=x1 - 4)
    ajoute(z9, t9, 9, f"k{i}d", "sans", hd, (x0, mid, x1, y1), td, xmax=x1 - 4)
ajoute(z9, t9, 9, "logo", "playfair", "Gymeo", (80, 1425, 450, 1560), M("Your plan", "A terved", "Tvoj plan", "Il tuo piano", "Planul tău", "Seu plano", "Planın"), esp=-0.035, cx=262, demi=180)
ajoute(z9, t9, 9, "bouton", "barlowDemi", "Free to download", (520, 1455, 900, 1518),
       M("starts on the next slide", "a következő diától", "počinje na sledećem slajdu", "inizia alla prossima slide", "începe pe slide-ul următor", "começa no próximo slide", "sonraki slaytta başlıyor"), cx=750, demi=225, fixe=True)
z9[-1].pop("lisse", None); z9[-1]["masque"] = z9[-1]["couleur"]; z9[-1]["dans"] = "#FCDACE"; z9[-1]["efface"] = [556, 1456, 390, 58]
S[9] = {"zones": z9, "t": t9}
# son écriture manuscrite : Playfair italique à la largeur de sa phrase (429 px), posé sur sa ligne
zs_ = next(z for z in z9 if z["id"] == "script")
k_ = 429 / (largeur("playfairI", t9["script"]["en"]) / 100)
zs_["taille"] = round(k_, 1)
zs_["tailles"] = {l: round(min(k_, 100 * 470 / largeur("playfairI", v)), 1) for l, v in t9["script"].items()}
zs_["box"] = [58, 344 - int(k_ * 0.99) - 1, 470, int(k_ * 0.99) + 1]
# son titre : relevé à la main (ses deux lignes se touchent) : capitale 388 → base 452, deuxième base 542 ; effacé en trois cadres lisses
# qui laissent ses cheveux (x 95-262 sous y 548).
zt_ = next(z for z in z9 if z["id"] == "titre")
for k_ in ("lisse", "masque"): zt_.pop(k_, None)
z9[:] = [z for z in z9 if not z["id"].startswith("titre_e")]
s_ = 64 / cap("playfair")
zt_.update({"taille": round(s_, 1), "pas": round(90 / s_, 3), "vertical": "haut", "box": [55, 388, 975, int(s_ * (0.99 + 90 / s_)) + 4], "etire": 1.0,
            "fond": hexa(fond(9, (38, 376, 1000, 560))), "efface": [40, 378, 955, 178]})
zt_["tailles"] = {l: round(min(s_, 100 * 970 / max(largeur("playfair", x, -0.035, "playfairI") for x in v.split("\n"))), 1) for l, v in t9["titre"].items()}
i_ = z9.index(zt_)
z9[i_:i_] = [{"id": "titre_b1", "type": "efface", "fond": zt_["fond"], "box": [40, 556, 58, 20]}, {"id": "titre_b2", "type": "efface", "fond": zt_["fond"], "box": [262, 556, 733, 20]}]
# son écriture : effacée sur son papier lissé, au-dessus de son trait
zs_.pop("masque", None); zs_["lisse"] = True; zs_["efface"] = [50, 294, 500, 60]
z9[:] = [z for z in z9 if not z["id"].startswith("script_e")]
# son bouton : effacé dans sa pastille (fond lissé dans le rose)
zb_ = next(z for z in z9 if z["id"] == "bouton")
for k_ in ("masque", "dans"): zb_.pop(k_, None)
zb_["lisse"] = True; zb_["efface"] = [545, 1453, 430, 66]
z9[:] = [z for z in z9 if not z["id"].startswith("bouton_e")]
next(z for z in z9 if z["id"] == "telephones")["box"] = [684, 634, 380, 680]
# la boucle de son « y » qui touche son trait (x 395-405, y 354-359) : son papier uni au-dessus du trait
z9.insert(z9.index(zs_) + 1, {"id": "boucle", "type": "efface", "fond": hexa(fond(9, (380, 340, 430, 358))), "box": [393, 354, 15, 6]})
