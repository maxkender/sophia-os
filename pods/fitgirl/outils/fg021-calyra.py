# fg-021, sa slide 9 (Gymeo, sa dernière) devenue la slide Calyra, 5e sur 9 : exécuté par outils/fg021.py (mêmes fonctions).
# « IMPORTANT » et son titre réécrits ; son paragraphe devient le témoignage ; ses deux téléphones effacés sur son papier, la vraie
# capture de l'appli à leur place ; sa carte rose (trois lignes) et ses trois rubriques du bas réécrites sur les repas ; son logo,
# son trait et « Gymeo · Free to download » effacés, une phrase à la place.
G = lambda r: (r.sum(-1) < 470) & (r[..., 0] - r[..., 1] < 60)
z9, t9 = [], {}
C(z9, t9, 9, "imp", "serifEtroit", "IMPORTANT", (380, 266, 712, 322), IMP)
Z(z9, t9, 9, "titre", "playfair", ["YOUR ROUTINE,", "ADAPTED TO YOU"], (286, 340, 1062, 560),
  M("YOUR MEALS,\nADAPTED TO YOU", "ÉTKEZÉSEK\nNEKED SZABVA", "TVOJI OBROCI,\nPO TVOJOJ MERI", "I TUOI PASTI,\nSU MISURA", "MESE\nPENTRU TINE", "REFEIÇÕES\nDO SEU JEITO", "SANA GÖRE\nBESLENME"), xmax=1050)
TEM = M("I use the *Calyra* app to see\nwhat’s on my plate: one photo,\nand I know if I ate enough\nprotein for my training.",
        "A *Calyra* alkalmazással látom,\nmi van a tányéromon: egy fotó,\nés tudom, ettem-e elég\nfehérjét az edzéseimhez.",
        "U aplikaciji *Calyra* vidim\nšta mi je na tanjiru: jedna slika\ni znam da li sam unela dovoljno\nproteina za trening.",
        "Con l’app *Calyra* vedo\ncosa c’è nel piatto: una foto,\ne so se ho mangiato abbastanza\nproteine per allenarmi.",
        "Cu aplicația *Calyra* văd\nce am în farfurie: o poză,\nși știu dacă am mâncat destule\nproteine pentru antrenament.",
        "Com o app *Calyra* eu vejo\no que tem no meu prato: uma foto,\ne sei se comi proteína\nsuficiente para treinar.",
        "*Calyra* uygulamasıyla tabağımda\nne olduğunu görüyorum: bir fotoğraf,\nve antrenmanım için yeterince\nprotein yedim mi, biliyorum.")
Z(z9, t9, 9, "tem", "serifTexte", ["Gymeo helps you adapt your", "routine to your goal and your", "level, so you progress steadily", "instead of improvising."], (350, 596, 752, 790), TEM,
  pa="serifEtroit", accent="#141414", xmax=730)
# son titre : la 2e ligne frôle son épaule (x < 330) : effacée au masque de son noir seulement (pas de lisse)
for z in z9:
    if z["id"].startswith("titre_e"): z["box"][0] = max(z["box"][0], 284); z["box"][2] = 1062 - z["box"][0]
zT_ = next(z for z in z9 if z["id"] == "titre"); zT_["box"][0] = 330; zT_["box"][2] = 730; zT_["align"] = "gauche"
zT_["tailles"] = {l: round(min(zT_["taille"], min(100 * 726 / largeur("playfair", x, etire=zT_.get("etire", 1.0)) for x in v.split("\n"))), 1) for l, v in t9["titre"].items()}
# son épaule (son contour noir, que le masque noir du titre prenait pour une lettre) : reprise de sa slide
# son épaule (son contour noir, que le masque noir du titre prenait pour une lettre) : reprise de sa slide, rangée par rangée,
# jusqu'au bord droit de son contour (+2 px), son « A » fondu dedans laissé effacé
_a9 = arr(9); _l = []
for _y in range(500, 570):
    _xs = [x for x in range(270, 322) if _a9[_y, x].sum() < 300]
    _l.append((max(_xs) - 270 + 3) if _xs else 0)
# entre y 540 et 552 son contour et son « A » se touchent : le bord de l'épaule y suit la diagonale du contour au-dessus
for _i, _y in enumerate(range(500, 570)):
    if 538 <= _y <= 556: _l[_i] = 316 - 270 + int((_y - 538) * 0.25) + 3
z9.append({"id": "epaule", "type": "original", "box": [270, 500, 60, 70], "largeurs": _l})
# son témoignage : à droite de son trait rose (x 350-372), ses lignes centrées comme les siennes
zt_ = next(z for z in z9 if z["id"] == "tem")
zt_["box"][0] = 384; zt_["box"][2] = 360; zt_["align"] = "centre"
zt_["tailles"] = {l: round(min(zt_["taille"], min(100 * 356 / largeur("serifTexte", x, pa="serifEtroit") for x in v.split("\n"))), 1) for l, v in t9["tem"].items()}
z9.append({"id": "telephones", "type": "efface", "fond": hexa(np.median(arr(9)[600:620, 760:1060].reshape(-1, 3), 0)), "box": [725, 626, 345, 636]})
z9.append({"id": "app", "type": "calyra", "box": [756, 636, 290, 610]})
CARTE = [(["A routine made", "for you"], (530, 866, 725, 930), M("A photo of\nmy plate", "Egy fotó a\ntányéromról", "Slika mog\ntanjira", "Una foto del\npiatto", "O poză cu\nfarfuria", "Uma foto\ndo prato", "Tabağımın\nfotoğrafı"),
          ["Based on your goal", "and level."], (530, 930, 725, 984), M("Calories estimated\nin seconds.", "Kalória\npár másodperc alatt.", "Kalorije za\npar sekundi.", "Calorie stimate\nin pochi secondi.", "Calorii estimate\nîn câteva secunde.", "Calorias estimadas\nem segundos.", "Saniyeler içinde\nkalori tahmini.")),
         (["Follow your progress"], (530, 1016, 725, 1056), M("Protein every day", "Fehérje minden nap", "Proteini svaki dan", "Proteine ogni giorno", "Proteine zilnic", "Proteína todo dia", "Her gün protein"),
          ["See how you're", "advancing over time."], (530, 1056, 725, 1104), M("So I know if I\nate enough.", "Tudom, ettem-e\neleget.", "Znam da li sam\npojela dovoljno.", "So se ho mangiato\nabbastanza.", "Știu dacă am\nmâncat destul.", "Sei se comi\no suficiente.", "Yeterince yedim mi,\nbiliyorum.")),
         (["Stay consistent"], (530, 1144, 725, 1182), M("All my meals", "Minden étkezésem", "Svi moji obroci", "Tutti i miei pasti", "Toate mesele mele", "Todas as refeições", "Tüm öğünlerim"),
          ["With streaks, personal", "records and your", "training-day count."], (530, 1182, 725, 1262), M("My whole day\nin one place,\nmeal by meal.", "Az egész napom\negy helyen,\nétkezésenként.", "Ceo dan na\njednom mestu,\nobrok po obrok.", "Tutta la giornata\nin un posto,\npasto per pasto.", "Toată ziua\nîntr-un loc,\nmasă cu masă.", "O dia inteiro\nnum só lugar,\nrefeição a refeição.", "Bütün günüm\ntek bir yerde,\nöğün öğün."))]
for i, (hh, rh, th, hb, rb, tb) in enumerate(CARTE):
    Z(z9, t9, 9, f"k{i}t", "serifEtroit", hh, rh, th, xmax=722)
    Z(z9, t9, 9, f"k{i}d", "serifTexte", hb, rb, tb, xmax=722, pred=G)
    zd = next(z for z in z9 if z["id"] == f"k{i}d")
    nmax = max(v.count("\n") + 1 for v in tb.values())
    if nmax > zd["lignes"]: zd["box"][3] += int(zd["taille"] * zd.get("pas", 1.15) * (nmax - zd["lignes"])); zd["lignes"] = nmax
    zt = next(z for z in z9 if z["id"] == f"k{i}t")
    nmax = max(v.count("\n") + 1 for v in th.values())
    if nmax > zt["lignes"]: zt["box"][1] -= 0; zt["lignes"] = nmax
BAS = [((440, 650), ["SMART WEIGHT", "GUIDANCE"], (440, 1376, 650, 1448), M("PHOTO\nOF MY PLATE", "FOTÓ A\nTÁNYÉRRÓL", "SLIKA\nTANJIRA", "FOTO\nDEL PIATTO", "POZA\nFARFURIEI", "FOTO\nDO PRATO", "TABAK\nFOTOĞRAFI"),
        ["Gymeo Coach suggests", "weight and rep changes", "from what you log."], (440, 1452, 650, 1534), M("One photo and my\nmeal is logged\nwith its calories.", "Egy fotó, és az\nétkezés rögzítve\na kalóriával.", "Jedna slika i obrok\nje zapisan sa\nkalorijama.", "Una foto e il pasto\nè registrato con\nle calorie.", "O poză și masa\ne notată cu\ncaloriile.", "Uma foto e a refeição\nfica registrada com\nas calorias.", "Bir fotoğrafla öğünüm\nkalorisiyle birlikte\nkaydedilir.")),
       ((655, 840), ["EXERCISE INFO"], (655, 1394, 840, 1434), M("MACROS", "MAKRÓK", "MAKROI", "MACRO", "MACRO", "MACROS", "MAKROLAR"),
        ["Technique, common", "mistakes and safety", "for every move."], (655, 1444, 840, 1528), M("Protein, carbs\nand fat for\nevery meal.", "Fehérje, szénhidrát\nés zsír minden\nétkezésnél.", "Proteini, ugljeni\nhidrati i masti\nza svaki obrok.", "Proteine, carboidrati\ne grassi di\nogni pasto.", "Proteine, carbohidrați\nși grăsimi la\nfiecare masă.", "Proteína, carboidrato\ne gordura de\ncada refeição.", "Her öğünün\nprotein, karbonhidrat\nve yağı.")),
       ((845, 1050), ["CALORIE", "TRACKING"], (845, 1386, 1050, 1460), M("MEAL\nHISTORY", "ÉTKEZÉSI\nELŐZMÉNYEK", "ISTORIJA\nOBROKA", "STORICO\nDEI PASTI", "ISTORICUL\nMESELOR", "HISTÓRICO\nDE REFEIÇÕES", "ÖĞÜN\nGEÇMİŞİ"),
        ["Log your calories with", "AI alongside your", "training."], (845, 1460, 1050, 1546), M("What I ate,\nday by day,\nall in one place.", "Mit ettem,\nnapról napra,\negy helyen.", "Šta sam jela,\ndan po dan,\nna jednom mestu.", "Cosa ho mangiato,\ngiorno per giorno,\nin un posto.", "Ce am mâncat,\nzi de zi,\nîntr-un loc.", "O que comi,\ndia a dia,\nnum lugar só.", "Gün gün\nne yediğim,\ntek bir yerde."))]
for i, ((x0, x1), hh, rh, th, hb, rb, tb) in enumerate(BAS):
    C(z9, t9, 9, f"b{i}t", "serifEtroit", hh, rh, th)
    C(z9, t9, 9, f"b{i}d", "serifTexte", hb, rb, tb, pred=G)
    zt = next(z for z in z9 if z["id"] == f"b{i}t")
    nmax = max(v.count("\n") + 1 for v in th.values())
    if nmax > zt["lignes"]:
        dy = int(zt["taille"] * zt.get("pas", 1.1) * (nmax - zt["lignes"]) / 2)
        zt["box"][1] -= dy; zt["box"][3] += 2 * dy; zt["lignes"] = nmax; zt["pas"] = 1.0; zt["vertical"] = "centre"
z9.append({"id": "pied", "type": "efface", "lisse": True, "box": [40, 1590, 800, 100]})
P9 = M("Train well. Eat enough.", "Eddz jól. Egyél eleget.", "Treniraj dobro. Jedi dovoljno.", "Allenati bene. Mangia abbastanza.", "Antrenează-te bine. Mănâncă destul.", "Treine bem. Coma o suficiente.", "İyi çalış. Yeterince ye.")
s9 = 46 / cap("serifEtroit")
z9.append({"id": "pied_t", "type": "texte", "police": "serifEtroit", "couleur": "#141414", "lignes": 1, "taille": round(s9, 1), "align": "centre", "vertical": "bas", "etire": 0.85,
           "box": [60, 1664 - int(s9 * 0.99) - 1, 960, int(s9 * 0.99) + 1], "masque": "#141414", "efface": [0, 0, 2, 2],
           "tailles": {l: round(min(s9, 100 * 950 / largeur("serifEtroit", v, etire=0.85)), 1) for l, v in P9.items()}})
t9["pied_t"] = P9
S[9] = {"zones": z9, "t": t9}
