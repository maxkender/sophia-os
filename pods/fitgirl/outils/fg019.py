# fg-019 : son « HOW TO GROW YOUR QUADS the right way » (@fitgirlglowup, 7691792591557266718, 19 k vues) : sa carte des quadriceps
# et ses quatre planches au crayon (rectus femoris, vastus lateralis, medialis, intermedius), cinq exercices chacune.
# Écrit posts/fg-019.json (python3 outils/fg019.py, depuis pods/fitgirl), puis `npm run rendu -- fg-019`.
# Ses slides en 4:5 mises en 9:16 sans IA (`npm run reprendre -- 7691792591557266718 --etendre`). Mêmes outils de relevé que
# fg-016 et fg-017 (repris ici) : Oswald (ses titres et ses étiquettes, sur son noir seul), son italique rose ; les noms latins
# des muscles restent les siens.
# Sa slide Gymeo (7, sa dernière) devient la slide Calyra au milieu (4e sur 7) : voir outils/fg019-calyra.py.
import json, sys
import numpy as np
_src = open("outils/fg016.py").read().split("MUSCLES = {")[0].replace('SRC = "7688807533926026527"', 'SRC = "7691792591557266718"')
exec(_src)
F.update({"oswald": "polices/Oswald-600.ttf", "oswaldGras": "polices/Oswald-700.ttf", "oswaldFin": "polices/Oswald-400.ttf", "playfairI": "polices/PlayfairDisplay-Italic-700.ttf"})
ROSEQ = lambda r: (r[..., 0] > 180) & (r[..., 0] - r[..., 1] > 70)

# ---------------- 1. couverture ----------------
z1, t1 = [], {}
ajoute(z1, t1, 1, "l1", "oswaldGras", "HOW TO", (330, 335, 750, 458), M("HOW TO", "ÍGY NÖVELD", "KAKO DA", "COME FAR", "CUM SĂ-ȚI", "COMO FAZER", "ÖN BACAK"), align="centre", cx=540, demi=460, pred=NOIR)
ajoute(z1, t1, 1, "l2", "oswaldGras", "GROW YOUR QUADS", (30, 462, 1050, 640), M("GROW YOUR QUADS", "A COMBIZMODAT", "RAZVIJEŠ KVADRICEPSE", "CRESCERE I QUADRICIPITI", "CREȘTI CVADRICEPȘII", "CRESCER AS COXAS", "ANTRENMANI"), align="centre", cx=540, demi=505, pred=ROSEQ)
ajoute(z1, t1, 1, "l3", "italique", "the right way", (220, 640, 870, 756), M("the right way", "helyesen", "na pravi način", "nel modo giusto", "corect", "do jeito certo", "doğru şekilde"), align="centre", cx=540, demi=360, pred=ROSEQ)
# son titre entier est sur son papier uni (y 330-762, son cœur et son trait plus bas) : un seul effacement lisse, sans frange rose
for z in z1:
    for k_ in ("masque", "lisse", "fond"): z.pop(k_, None)
    z["efface"] = [0, 0, 2, 2]; z["masque"] = z["couleur"]
z1.insert(0, {"id": "fond_titre", "type": "efface", "fond": hexa(np.median(arr(1)[322:330, 40:1040].reshape(-1, 3), 0)), "box": [20, 330, 1040, 427]})
S[1] = {"zones": z1, "t": t1}

# ---------------- 2. sa carte ----------------
z2, t2 = [], {}
ajoute(z2, t2, 2, "titre", "oswaldGras", "KNOW YOUR QUADS", (120, 325, 960, 490), M("KNOW YOUR QUADS", "ISMERD A COMBIZMOD", "UPOZNAJ KVADRICEPSE", "CONOSCI I QUADRICIPITI", "CUNOAȘTE-ȚI CVADRICEPȘII", "CONHEÇA SEU QUADRÍCEPS", "ÖN BACAĞINI TANI"),
       align="centre", cx=540, demi=470, pred=ROSEQ)
S[2] = {"zones": z2, "t": t2}

# ---------------- 3 à 6. ses planches ----------------
SOUS = {
 3: (["It crosses the hip and the knee, which is why", "it responds so well to long, controlled movements."], (100, 462, 990, 573),
     M("It crosses the hip and the knee, which is why\nit responds so well to long, controlled movements.", "Átível a csípőn és a térden, ezért reagál\nolyan jól a hosszú, kontrollált mozdulatokra.", "Prelazi preko kuka i kolena, zato tako dobro\nreaguje na duge, kontrolisane pokrete.",
       "Attraversa anca e ginocchio, per questo risponde\ncosì bene a movimenti lunghi e controllati.", "Trece peste șold și genunchi, de aceea răspunde\natât de bine la mișcări lungi și controlate.", "Cruza o quadril e o joelho, por isso responde\ntão bem a movimentos longos e controlados.", "Kalçadan ve dizden geçer, bu yüzden uzun ve\nkontrollü hareketlere çok iyi tepki verir.")),
 4: (["The outer part of the quad adds", "width and structure to the thigh."], (200, 484, 900, 592),
     M("The outer part of the quad adds\nwidth and structure to the thigh.", "A combizom külső része szélességet\nés formát ad a combnak.", "Spoljni deo kvadricepsa daje\nširinu i strukturu butini.", "La parte esterna del quadricipite dà\nlarghezza e struttura alla coscia.",
       "Partea exterioară a cvadricepsului dă\nlățime și structură coapsei.", "A parte externa do quadríceps dá\nlargura e estrutura à coxa.", "Ön bacağın dış kısmı uyluğa\ngenişlik ve yapı kazandırır.")),
 5: (["The inner ‘teardrop’ works best when you", "control the knee and finish the full range."], (160, 484, 930, 592),
     M("The inner ‘teardrop’ works best when you\ncontrol the knee and finish the full range.", "A belső „könnycsepp” akkor dolgozik a legjobban,\nha kontrollálod a térded és végigviszed a mozgást.", "Unutrašnja „suza” najbolje radi kad\nkontrolišeš koleno i završiš ceo pokret.",
       "La ‘goccia’ interna lavora meglio quando\ncontrolli il ginocchio e completi il movimento.", "„Lacrima” interioară lucrează cel mai bine când\ncontrolezi genunchiul și termini mișcarea.", "A ‘gota’ interna trabalha melhor quando você\ncontrola o joelho e completa o movimento.", "İçteki ‘damla’ en iyi, dizini kontrol edip\nhareketi tam bitirdiğinde çalışır.")),
 6: (["It sits under the rectus femoris and gets stronger", "with well-executed knee extension patterns."], (110, 484, 980, 592),
     M("It sits under the rectus femoris and gets stronger\nwith well-executed knee extension patterns.", "A rectus femoris alatt fekszik, és a jól kivitelezett\ntérdnyújtó mozdulatoktól erősödik.", "Nalazi se ispod rectus femorisa i jača uz\ndobro izvedene ekstenzije kolena.",
       "Sta sotto il rectus femoris e si rafforza con\nestensioni del ginocchio ben eseguite.", "Stă sub rectus femoris și se întărește prin\nextensii de genunchi bine executate.", "Fica sob o rectus femoris e se fortalece com\nextensões de joelho bem executadas.", "Rectus femoris'in altında yer alır ve iyi yapılmış\ndiz ekstansiyonlarıyla güçlenir.")),
}
# (ses lignes, rectangle de relevé, écrire jusqu'à x, traductions)
EX = {
 3: [(["HIGH STEP-UP"], (146, 628, 340, 686), 360, M("HIGH STEP-UP", "MAGAS FELLÉPÉS", "VISOKI STEP-UP", "STEP-UP ALTO", "STEP-UP ÎNALT", "STEP-UP ALTO", "YÜKSEK STEP-UP")),
     (["ASSISTED", "SISSY SQUAT"], (814, 618, 1000, 716), 1040, M("ASSISTED\nSISSY SQUAT", "SEGÍTETT\nSISSY SQUAT", "SISSY ČUČANJ\nSA OSLONCEM", "SISSY SQUAT\nASSISTITO", "SISSY SQUAT\nASISTAT", "SISSY SQUAT\nASSISTIDO", "DESTEKLİ\nSISSY SQUAT")),
     (["REVERSE NORDIC"], (794, 1054, 1000, 1112), 1040, M("REVERSE NORDIC", "FORDÍTOTT NORDIC", "OBRNUTI NORDIC", "NORDIC INVERSO", "NORDIC INVERS", "NORDIC REVERSO", "TERS NORDIC")),
     (["WALKING LUNGE"], (146, 1212, 350, 1274), 370, M("WALKING LUNGE", "SÉTÁLÓ KITÖRÉS", "ISKORACI U HODU", "AFFONDI CAMMINATI", "FANDĂRI MERSE", "AVANÇO ANDANDO", "YÜRÜYEREK LUNGE")),
     (["LEG EXTENSION"], (618, 1334, 820, 1394), 840, M("LEG EXTENSION", "LÁBNYÚJTÁS", "EKSTENZIJA NOGU", "LEG EXTENSION", "EXTENSII PICIOARE", "CADEIRA EXTENSORA", "LEG EXTENSION"))],
 4: [(["HACK SQUAT"], (132, 636, 300, 688), 370, M("HACK SQUAT", "HACK GUGGOLÁS", "HACK ČUČANJ", "HACK SQUAT", "HACK SQUAT", "HACK SQUAT", "HACK SQUAT")),
     (["LEG PRESS,", "FEET LOW AND CLOSE"], (806, 632, 1034, 722), 1040, M("LEG PRESS,\nFEET LOW AND CLOSE", "LÁBTOLÁS,\nALACSONY, SZŰK TALP", "LEG PRES,\nSTOPALA NISKO I BLIZU", "LEG PRESS,\nPIEDI BASSI E STRETTI", "PRESĂ,\nTĂLPI JOS ȘI APROAPE", "LEG PRESS,\nPÉS BAIXOS E JUNTOS", "LEG PRESS,\nAYAKLAR ALÇAK VE YAKIN")),
     (["CYCLIST SQUAT"], (132, 1042, 320, 1094), 380, M("CYCLIST SQUAT", "KERÉKPÁROS GUGGOLÁS", "BICIKLISTIČKI ČUČANJ", "CYCLIST SQUAT", "CYCLIST SQUAT", "AGACHAMENTO CICLISTA", "CYCLIST SQUAT")),
     (["STEP-DOWN"], (816, 1042, 970, 1094), 1040, M("STEP-DOWN", "LELÉPÉS", "STEP-DOWN", "STEP-DOWN", "STEP-DOWN", "STEP-DOWN", "STEP-DOWN")),
     (["BILATERAL LEG EXTENSION"], (466, 1252, 740, 1304), 750, M("BILATERAL LEG EXTENSION", "KÉTLÁBAS LÁBNYÚJTÁS", "EKSTENZIJA OBE NOGE", "LEG EXTENSION BILATERALE", "EXTENSII CU AMBELE PICIOARE", "EXTENSORA BILATERAL", "ÇİFT BACAK LEG EXTENSION"))],
 5: [(["SPANISH SQUAT"], (122, 648, 320, 702), 380, M("SPANISH SQUAT", "SPANYOL GUGGOLÁS", "ŠPANSKI ČUČANJ", "SPANISH SQUAT", "GENUFLEXIUNE SPANIOLĂ", "AGACHAMENTO ESPANHOL", "İSPANYOL SQUAT")),
     (["HEEL-ELEVATED", "SPLIT SQUAT"], (828, 642, 1020, 732), 1040, M("HEEL-ELEVATED\nSPLIT SQUAT", "SARKAT EMELT\nSPLIT SQUAT", "SPLIT ČUČANJ SA\nPODIGNUTOM PETOM", "SPLIT SQUAT CON\nTALLONI RIALZATI", "SPLIT SQUAT CU\nCĂLCÂIUL RIDICAT", "SPLIT SQUAT COM\nCALCANHAR ELEVADO", "TOPUK YÜKSELTİLMİŞ\nSPLIT SQUAT")),
     (["CONTROLLED", "LOW STEP-UP"], (136, 1066, 310, 1158), 330, M("CONTROLLED\nLOW STEP-UP", "KONTROLLÁLT\nALACSONY FELLÉPÉS", "KONTROLISAN\nNIZAK STEP-UP", "STEP-UP BASSO\nCONTROLLATO", "STEP-UP JOS\nCONTROLAT", "STEP-UP BAIXO\nCONTROLADO", "KONTROLLÜ\nALÇAK STEP-UP")),
     (["PAUSED LEG", "EXTENSION"], (820, 1066, 980, 1158), 1040, M("PAUSED LEG\nEXTENSION", "LÁBNYÚJTÁS\nSZÜNETTEL", "EKSTENZIJA NOGU\nSA PAUZOM", "LEG EXTENSION\nCON PAUSA", "EXTENSII CU\nPAUZĂ", "EXTENSORA\nCOM PAUSA", "DURAKLAMALI\nLEG EXTENSION")),
     (["WALL SIT"], (482, 1256, 600, 1308), 700, M("WALL SIT", "FALNÁL ÜLÉS", "SEDENJE UZ ZID", "WALL SIT", "SCAUNUL LA PERETE", "CADEIRINHA", "DUVARDA OTURMA"))],
 6: [(["FRONT SQUAT"], (132, 642, 318, 698), 370, M("FRONT SQUAT", "ELÖLGUGGOLÁS", "PREDNJI ČUČANJ", "FRONT SQUAT", "FRONT SQUAT", "AGACHAMENTO FRONTAL", "FRONT SQUAT")),
     (["HEEL-ELEVATED", "GOBLET SQUAT"], (820, 638, 1012, 730), 1040, M("HEEL-ELEVATED\nGOBLET SQUAT", "SARKAT EMELT\nGOBLET GUGGOLÁS", "GOBLET ČUČANJ SA\nPODIGNUTOM PETOM", "GOBLET SQUAT CON\nTALLONI RIALZATI", "GOBLET SQUAT CU\nCĂLCÂIELE RIDICATE", "GOBLET COM\nCALCANHAR ELEVADO", "TOPUK YÜKSELTİLMİŞ\nGOBLET SQUAT")),
     (["FULL-RANGE", "LEG PRESS"], (134, 1066, 300, 1162), 330, M("FULL-RANGE\nLEG PRESS", "TELJES ÚTON\nLÁBTOLÁS", "LEG PRES U\nPUNOM OPSEGU", "LEG PRESS\nCOMPLETA", "PRESĂ CU\nAMPLITUDINE MARE", "LEG PRESS\nCOMPLETO", "TAM AÇILI\nLEG PRESS")),
     (["UNILATERAL", "LEG EXTENSION"], (820, 1066, 1012, 1162), 1040, M("UNILATERAL\nLEG EXTENSION", "EGYLÁBAS\nLÁBNYÚJTÁS", "JEDNONOŽNA\nEKSTENZIJA", "LEG EXTENSION\nUNILATERALE", "EXTENSII CU\nUN PICIOR", "EXTENSORA\nUNILATERAL", "TEK BACAK\nLEG EXTENSION")),
     (["FORWARD LUNGE"], (476, 1292, 680, 1344), 720, M("FORWARD LUNGE", "KITÖRÉS ELŐRE", "ISKORAK NAPRED", "AFFONDO IN AVANTI", "FANDARE ÎNAINTE", "AVANÇO À FRENTE", "ÖNE LUNGE"))],
}
def planche(n):
    zs, t = [], {}
    hers, r, tr = SOUS[n]
    ajoute(zs, t, n, "sous", "italique", hers, r, tr, align="centre", cx=540, demi=470, k=2, pred=ROSEQ)
    for i, (hers, r, xm, tr) in enumerate(EX[n]):
        if all(v == tr["en"] for v in tr.values()): continue
        ajoute(zs, t, n, f"e{i}", "oswald", hers, r, tr, xmax=xm, k=len(hers), pred=NOIR)
    S[n] = {"zones": zs, "t": t}
for n in (3, 4, 5, 6): planche(n)

def papier_uni(n, id_):
    """Son titre ou sa phrase au masque laisse une frange : si le cadre réuni de ses lignes est sur son papier uni,
    on l'efface d'un bloc dans sa couleur."""
    zs = S[n]["zones"]; grp = [z for z in zs if z["id"] == id_ or z["id"].startswith(id_ + "_e")]
    bx = [z.get("efface") or z["box"] for z in grp]
    x0 = min(b[0] for b in bx); y0 = min(b[1] for b in bx); x1 = max(b[0] + b[2] for b in bx); y1 = max(b[1] + b[3] for b in bx)
    a = arr(n)
    med0 = np.median(a[y0 - 3:y0, x0:x1].reshape(-1, 3), 0)
    k_ = 0
    while k_ < 5 and (np.abs(a[y1:y1 + 3, x0:x1].reshape(-1, 3) - med0).sum(-1) > 24).mean() > 0.01: y1 -= 1; k_ += 1
    ring = np.concatenate([a[y0 - 3:y0, x0:x1].reshape(-1, 3), a[y1:y1 + 3, x0:x1].reshape(-1, 3), a[y0:y1, x0 - 3:x0].reshape(-1, 3), a[y0:y1, x1:x1 + 3].reshape(-1, 3)])
    med = np.median(ring, 0)
    if (np.abs(ring - med).sum(-1) > 24).mean() > 0.01: AVERT.append(f"{n}/{id_} : pourtour pas uni, masque gardé"); return
    zs[:] = [z for z in zs if not z["id"].startswith(id_ + "_e")]
    z = next(z for z in zs if z["id"] == id_)
    for k_ in ("masque", "lisse", "fond"): z.pop(k_, None)
    z["masque"] = z["couleur"]; z["efface"] = [0, 0, 2, 2]
    zs.insert(0, {"id": id_ + "_fond", "type": "efface", "fond": hexa(med), "box": [x0, y0, x1 - x0, y1 - y0]})
papier_uni(2, "titre")
for n in (3, 4, 5, 6): papier_uni(n, "sous")
exec(open("outils/fg019-calyra.py").read())
ordre = [1, 2, 3, 7, 4, 5, 6]
print("\n".join(AVERT))
fg1 = json.load(open("posts/fg-001.json"))
CARTE = {l: fg1["slides"][5][l]["carte"] for l in L}
slides = []
for n in ordre:
    s_ = S[n]
    o = {"image": img(n), "zones": s_["zones"]}
    for l in L:
        o[l] = {k: v[l] for k, v in s_["t"].items()}
        if any(z["type"] == "calyra" for z in s_["zones"]): o[l]["carte"] = CARTE[l]
    slides.append(o)
man = json.load(open("sources/manifeste.json"))
m = next((p for p in man["posts"] if SRC in p["url"]), {})
mus = m.get("musique") or {}
post = {
 "id": "fg-019", "format": "remake",
 "source": {"url": URL, "vues": m.get("vues", 19200), "publie_le": m.get("publie_le", ""), "accroche": "HOW TO GROW YOUR QUADS the right way · the 4 quad muscles and 5 exercises for each"},
 "titre": M("how to grow your quads the right way", "így növeld helyesen a combizmod", "kako da pravilno razviješ kvadricepse", "come far crescere i quadricipiti nel modo giusto",
            "cum să-ți crești corect cvadricepșii", "como fazer o quadríceps crescer do jeito certo", "ön bacaklarını doğru şekilde büyütmenin yolu"),
 "legendes": M("save it for your next leg day 🤍\n\n#legday #quads #gymgirl #legworkout #gymtok",
               "mentsd el a következő lábnapodra 🤍\n\n#lábnap #combizom #fitness #lábedzés #fitlány",
               "sačuvaj za sledeći dan nogu 🤍\n\n#trening #noge #fitness #fitgirl #teretana",
               "salvalo per il prossimo giorno gambe 🤍\n\n#leg day #quadricipiti #fitness #gymgirl #palestra".replace("#leg day", "#legday"),
               "salvează pentru următoarea zi de picioare 🤍\n\n#legday #cvadriceps #fitness #gymgirl #sala",
               "salva pro próximo treino de perna 🤍\n\n#treinodeperna #quadriceps #fitness #treinofeminino #academia",
               "bir sonraki bacak günün için kaydet 🤍\n\n#bacakgünü #önbacak #fitness #gymgirl #spor"),
 "musique": {"titre": mus.get("titre", ""), "url": f"https://www.tiktok.com/music/son-{mus['id']}" if mus.get("id") else ""},
 "notes": "Son post « HOW TO GROW YOUR QUADS the right way » (19 k vues) : sa couverture, sa carte des quadriceps et ses quatre planches au crayon, cinq exercices chacune. Ses slides en 4:5 mises en 9:16 sans IA (`npm run reprendre -- 7691792591557266718 --etendre`) ; ses textes relevés sur son noir seul et sur son rose (outils/fg019.py), effacés sur son papier, réécrits en Oswald et en italique à sa taille ; les noms latins des muscles gardés. Sa slide Gymeo (sa dernière) devient la slide Calyra en 4e sur 7 : son titre traduit, ses deux paragraphes réécrits (le témoignage « I use the CALYRA app »), la vraie capture à la place de ses deux téléphones, ses six cases, ses libellés et son bandeau réécrits sur les repas.",
 "images": {img(n): {"source": "@fitgirlglowup", "url": URL, "slide": n} for n in ordre},
 "slides": slides,
}
json.dump(post, open("posts/fg-019.json", "w"), ensure_ascii=False, indent=1, default=lambda o: o.item())
print("fg-019 écrit :", len(slides), "slides")
