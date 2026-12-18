# fg-020 : son « Why doesn't my glute get rounder even though I train hard? » (@fitgirlglowup, 7694357465353178399, 29 k vues) :
# sa couverture photo, la carte du haut du fessier et quatre fiches d'exercice (exercice, séries, muscle, clé, astuce, pourquoi).
# Écrit posts/fg-020.json (python3 outils/fg020.py, depuis pods/fitgirl), puis `npm run rendu -- fg-020`.
# Ses slides en 4:5 mises en 9:16 sans IA (`npm run reprendre -- 7694357465353178399 --etendre`, puis `--remplir 1` pour sa
# couverture photo : à la hauteur, ses côtés rognés, ce qui sort du cadre l'élastique et presque toute la gourde à marque ;
# le reste de la marque sur la gourde flouté doucement). Sa couverture : son tapis rayé effacé rangée par rangée
# (`lisse: "rangees"`, ses rayures gardées), sa phrase réécrite en Source Serif 4 italique 400 (OFL) ; ses fiches relevées par
# couleur (son noir, son rose, son vert), une couleur d'accent dans la ligne en `*…*`, ses pastilles KEY / TIP réécrites en blanc.
# Sa slide Gymeo (7, sa dernière) devient la slide Calyra au milieu (4e sur 7) : voir outils/fg020-calyra.py.
import json, sys
import numpy as np
_src = open("outils/fg016.py").read().split("MUSCLES = {")[0].replace('SRC = "7688807533926026527"', 'SRC = "7694357465353178399"')
exec(_src)
F.update({"oswald": "polices/Oswald-600.ttf", "oswaldGras": "polices/Oswald-700.ttf", "italiqueFin": "polices/SourceSerif4-Italic-Display-450.ttf", "sans": "polices/Inter-500.ttf"})
NOIRQ = lambda r: (r.sum(-1) < 330) & (np.abs(r[..., 0] - r[..., 1]) < 45)
ROSEQ = lambda r: (r[..., 0] > 170) & (r[..., 0] - r[..., 1] > 80)
VERTQ = lambda r: (r[..., 1] - r[..., 0] > 15) & (r[..., 1] > 100) & (r[..., 1] < 200)
BLANCQ = lambda r: r.sum(-1) > 700
TOUT = lambda r: NOIRQ(r) | ROSEQ(r) | VERTQ(r)
COUL = {"noir": "#1E1B1C", "rose": "#D6336B", "vert": "#4E9B79"}
def coul(n, rect, pred):
    a = arr(n)[rect[1]:rect[3], rect[0]:rect[2]]; m = pred(a)
    return hexa(np.median(a[m], 0)) if m.sum() > 20 else None

def B(zs, t, n, id_, pol, hers, rect, textes, pred=TOUT, accent=None, **k):
    """Un bloc : ses lignes `hers` (k lignes) dans `rect`, son accent `*…*` dans la couleur `accent` (noir, rose, vert)."""
    if isinstance(hers, str): hers = [hers]
    kw = dict(k=len(hers), pred=pred)
    if accent:
        # sa couleur d'accent : son encre la plus pleine (les 3 % des pixels les plus éloignés de son fond), pas la médiane de l'antialias
        a_ = arr(n)[rect[1]:rect[3], rect[0]:rect[2]].reshape(-1, 3); m_ = {"rose": ROSEQ, "vert": VERTQ, "noir": NOIRQ}[accent](a_[None])[0]
        bg_ = np.median(a_, 0); k_ = a_[m_]; d_ = np.abs(k_ - bg_).sum(-1)
        ac = {"rose": "#E0346E", "vert": "#7DBB98", "noir": "#1E1B1C"}[accent]   # ses teintes vives (son antialias les pâlit)
        kw.update(pa=pol, accent=ac, accent_her=ac)
    kw.update(k)
    ajoute(zs, t, n, id_, pol, hers, rect, textes, **kw)
    if pol == "sans": next(z for z in zs if z["id"] == id_)["trait"] = 0.008
def pastille(zs, t, n, id_, rect, textes):
    """Ses mots blancs dans sa pastille rose ou verte."""
    x0, y0, x1, y1 = rect
    ajoute(zs, t, n, id_, "oswald", "KEY" if "KEY" in textes["en"] or textes["en"] == "KEY" else textes["en"], rect, textes, pred=BLANCQ, align="centre", cx=(x0 + x1) / 2, demi=(x1 - x0) / 2 - 6)
    z = next(z for z in zs if z["id"] == id_); z["couleur"] = "#FFFFFF"

KEY = M("KEY", "KULCS", "KLJUČ", "CHIAVE", "CHEIE", "CHAVE", "ÖNEMLİ")
TIP = M("TIP", "TIPP", "SAVET", "DRITTA", "SFAT", "DICA", "İPUCU")
EXO = M("EXERCISE", "GYAKORLAT", "VEŽBA", "ESERCIZIO", "EXERCIȚIU", "EXERCÍCIO", "EGZERSİZ")
SERIES = M("SETS & REPS", "SOROZATOK", "SERIJE", "SERIE", "SERII", "SÉRIES", "SET VE TEKRAR")
CIBLE = M("TARGET MUSCLE", "CÉLIZOM", "CILJNI MIŠIĆ", "MUSCOLO TARGET", "MUȘCHI ȚINTĂ", "MÚSCULO-ALVO", "HEDEF KAS")
deux_pts = lambda d: {l: v + ":" for l, v in d.items()}
HAUT = M("Upper glute", "Felső farizom", "Gornji gluteus", "Gluteo superiore", "Fesierul superior", "Glúteo superior", "Üst kalça")
S = {}

# ---------------- 1. couverture ----------------
z1, t1 = [], {}
z1 += [{"id": "rangees_a", "type": "efface", "lisse": "rangees", "box": [60, 515, 976, 635]},
       {"id": "rangees_b", "type": "efface", "lisse": "rangees", "box": [130, 1150, 870, 90]},
       {"id": "rangees_c", "type": "efface", "lisse": "rangees", "box": [130, 1240, 820, 78]},
       {"id": "marque", "type": "flou", "doux": 9, "box": [0, 1540, 74, 210]}]
Q = M("“Why doesn’t my\nglute\nget rounder\neven though\nI train hard?”",
      "„Miért nem lesz\na fenekem\nkerekebb,\npedig keményen\nedzek?”",
      "„Zašto mi se\nzadnjica ne\nzaobljava\niako jako\ntreniram?”",
      "“Perché il mio\ngluteo non\ndiventa rotondo\nanche se mi\nalleno duro?”",
      "„De ce fesierii\nmei nu se\nrotunjesc\ndeși mă antrenez\ndin greu?”",
      "“Por que meu\nglúteo não\nfica redondo\nmesmo eu\ntreinando duro?”",
      "“Kalçam neden\nbir türlü\nyuvarlaklaşmıyor,\nbu kadar sıkı\nçalışsam da?”")
BASES = [664, 830, 980, 1142, 1310]
ROSE1 = coul(1, (230, 900, 900, 1000), ROSEQ) or "#C7306A"
for i, b in enumerate(BASES):
    pass
s_q = 128 / cap("italiqueFin")
w_her = 1012 - 89
k_et = round(w_her / (largeur("italiqueFin", "“Why doesn’t my") * s_q / 100), 3)
def ligne_q(l, i):
    ls = Q[l].split("\n"); x = ls[i]
    if i == 0: x = "*" + x[0] + "*" + x[1:]
    if i == 4: x = x[:-1] + "*" + x[-1] + "*"
    if i == 2: x = "*" + x + "*"
    return x
taille_q = {l: round(min(s_q, min(100 * 900 / largeur("italiqueFin", ligne_q(l, i), pa="italiqueFin", etire=k_et) for i in range(5))), 1) for l in L}
for i, b in enumerate(BASES):
    tx = {l: ligne_q(l, i) for l in L}
    z1.append({"id": f"q{i}", "type": "texte", "police": "italiqueFin", "policeAccent": "italiqueFin", "accent": ROSE1, "couleur": "#141213", "etire": k_et,
               "lignes": 1, "taille": round(s_q, 1), "tailles": taille_q, "align": "centre", "vertical": "bas",
               "box": [70, b - int(s_q * 0.99) - 1, 960, int(s_q * 0.99) + 1], "masque": "#141213", "efface": [0, 0, 2, 2]})
    t1[f"q{i}"] = tx
S[1] = {"zones": z1, "t": t1}

# ---------------- 2. le haut du fessier ----------------
z2, t2 = [], {}
B(z2, t2, 2, "t1", "oswaldGras", "THE UPPER GLUTE", (150, 318, 930, 408), M("THE UPPER GLUTE", "A FELSŐ FARIZOM", "GORNJI GLUTEUS", "IL GLUTEO SUPERIORE", "FESIERUL SUPERIOR", "O GLÚTEO SUPERIOR", "ÜST KALÇA"), pred=ROSEQ, align="centre", cx=540, demi=440)
B(z2, t2, 2, "t2", "oswaldGras", ["IS WHAT GIVES IT ITS", "ROUNDED SHAPE"], (150, 410, 930, 580),
  M("IS WHAT GIVES IT ITS\nROUNDED SHAPE", "ADJA NEKI A\nKEREK ALAKOT", "JE ONO ŠTO DAJE\nOKRUGAO OBLIK", "È QUELLO CHE DÀ\nLA FORMA ROTONDA", "ESTE CEL CARE DĂ\nFORMA ROTUNDĂ", "DEIXA O BUMBUM\nREDONDO", "YUVARLAK\nFORMU O KATAR"), pred=NOIRQ, align="centre", cx=540, demi=440)
B(z2, t2, 2, "av", "oswaldGras", "BEFORE:", (545, 755, 760, 815), M("BEFORE:", "ELŐTTE:", "PRE:", "PRIMA:", "ÎNAINTE:", "ANTES:", "ÖNCE:"), pred=ROSEQ, xmax=1020)
B(z2, t2, 2, "av2", "oswald", ["WITHOUT TRAINING", "THE UPPER GLUTE"], (545, 812, 1010, 910),
  M("WITHOUT TRAINING\nTHE UPPER GLUTE", "A FELSŐ FARIZOM\nEDZÉSE NÉLKÜL", "BEZ TRENINGA\nGORNJEG GLUTEUSA", "SENZA ALLENARE\nIL GLUTEO ALTO", "FĂRĂ SĂ LUCREZI\nFESIERUL DE SUS", "SEM TREINAR\nO GLÚTEO SUPERIOR", "ÜST KALÇAYI\nÇALIŞTIRMADAN"), pred=NOIRQ, xmax=1020)
B(z2, t2, 2, "av3", "sans", ["The top looks flat and", "with no projection."], (545, 912, 1010, 992),
  M("The top looks flat and\nwith no projection.", "A felső rész lapos,\nnem emelkedik ki.", "Gornji deo je ravan\ni bez ispupčenja.", "La parte alta è piatta\ne senza proiezione.", "Partea de sus pare plată\nși fără proiecție.", "A parte de cima fica reta\ne sem projeção.", "Üst kısım düz görünür\nve çıkıntısı yoktur."), pred=NOIRQ, xmax=1020)
B(z2, t2, 2, "ap", "oswaldGras", "AFTER:", (545, 1185, 760, 1245), M("AFTER:", "UTÁNA:", "POSLE:", "DOPO:", "DUPĂ:", "DEPOIS:", "SONRA:"), pred=VERTQ, xmax=1020)
B(z2, t2, 2, "ap2", "oswald", ["TRAINING", "THE UPPER GLUTE"], (545, 1240, 1010, 1338),
  M("TRAINING\nTHE UPPER GLUTE", "A FELSŐ FARIZOM\nEDZÉSÉVEL", "UZ TRENING\nGORNJEG GLUTEUSA", "ALLENANDO\nIL GLUTEO ALTO", "LUCRÂND\nFESIERUL DE SUS", "TREINANDO\nO GLÚTEO SUPERIOR", "ÜST KALÇAYI\nÇALIŞTIRARAK"), pred=NOIRQ, xmax=1020)
B(z2, t2, 2, "ap3", "sans", ["The top looks full, rounded", "and with projection."], (545, 1340, 1010, 1420),
  M("The top looks full, rounded\nand with projection.", "A felső rész telt, kerek,\nés kiemelkedik.", "Gornji deo je pun, okrugao\ni ispupčen.", "La parte alta è piena, rotonda\ne con proiezione.", "Partea de sus pare plină, rotundă\nși cu proiecție.", "A parte de cima fica cheia,\nredonda e com projeção.", "Üst kısım dolgun, yuvarlak\nve çıkıntılı görünür."), pred=NOIRQ, xmax=1020)
B(z2, t2, 2, "cle", "oswaldGras", "KEY", (300, 1505, 410, 1565), KEY, pred=ROSEQ, align="centre", cx=378, demi=76)
B(z2, t2, 2, "cle2", "sans", ["If you only train hip thrusts", "and squats, you're working", "*the lower part more.*"], (500, 1478, 905, 1600),
  M("If you only train hip thrusts\nand squats, you're working\n*the lower part more.*", "Ha csak csípőemelést\nés guggolást edzel,\n*az alsó rész dolgozik.*", "Ako radiš samo hip thrust\ni čučnjeve, više radiš\n*donji deo.*",
    "Se alleni solo hip thrust\ne squat, lavori di più\n*la parte bassa.*", "Dacă faci doar hip thrust\nși genuflexiuni, lucrezi mai mult\n*partea de jos.*", "Se você só treina hip thrust\ne agachamento, trabalha mais\n*a parte de baixo.*", "Sadece hip thrust ve squat\nyapıyorsan daha çok\n*alt kısmı çalıştırırsın.*"),
  accent="rose", xmax=990)
S[2] = {"zones": z2, "t": t2}

# ---------------- 3. diagonal kickback ----------------
z3, t3 = [], {}
B(z3, t3, 3, "titre", "oswaldGras", "DIAGONAL KICKBACK", (40, 318, 1040, 462), M("DIAGONAL KICKBACK", "ÁTLÓS KICKBACK", "DIJAGONALNI KICKBACK", "KICKBACK DIAGONALE", "KICKBACK DIAGONAL", "COICE DIAGONAL", "ÇAPRAZ KICKBACK"), pred=ROSEQ, align="centre", cx=540, demi=480)
B(z3, t3, 3, "c1", "oswald", "EXERCISE:", (172, 518, 440, 564), deux_pts(EXO), pred=ROSEQ, xmax=436)
B(z3, t3, 3, "c1v", "sans", ["Diagonal cable", "kickback"], (172, 566, 440, 634), M("Diagonal cable\nkickback", "Átlós kábeles\nhátrarúgás", "Dijagonalni kickback\nna sajli", "Kickback diagonale\nal cavo", "Kickback diagonal\nla cablu", "Coice diagonal\nno cabo", "Çapraz kablo\nkickback"), pred=NOIRQ, xmax=436)
B(z3, t3, 3, "c2", "oswald", "SETS & REPS:", (172, 688, 440, 734), deux_pts(SERIES), pred=ROSEQ, xmax=436)
B(z3, t3, 3, "c2v", "sans", "3×15 per leg", (172, 738, 440, 780), M("3×15 per leg", "3×15 lábanként", "3×15 po nozi", "3×15 per gamba", "3×15 pe picior", "3×15 por perna", "Bacak başı 3×15"), pred=NOIRQ, xmax=436)
B(z3, t3, 3, "c3", "oswald", "TARGET MUSCLE:", (172, 838, 440, 884), deux_pts(CIBLE), pred=ROSEQ, xmax=436)
B(z3, t3, 3, "c3v", "sans", "Upper glute", (172, 886, 440, 926), HAUT, pred=NOIRQ, xmax=436)
pastille(z3, t3, 3, "pk", (162, 970, 316, 1010), KEY)
B(z3, t3, 3, "cle", "sans", ["Take your leg back and out,", "not just straight back —", "*that diagonal is what fires*", "*the upper part of the glute.*"], (125, 1024, 440, 1148),
  M("Take your leg back and out,\nnot just straight back —\n*that diagonal is what fires*\n*the upper part of the glute.*",
    "Vidd a lábad hátra és oldalra,\nne csak egyenesen hátra —\n*ez az átló dolgoztatja*\n*a farizom felső részét.*",
    "Vodi nogu nazad i u stranu,\nne samo pravo nazad —\n*ta dijagonala aktivira*\n*gornji deo gluteusa.*",
    "Porta la gamba indietro e fuori,\nnon solo dritta indietro —\n*è la diagonale ad attivare*\n*la parte alta del gluteo.*",
    "Du piciorul înapoi și lateral,\nnu doar drept înapoi —\n*diagonala asta activează*\n*partea de sus a fesierului.*",
    "Leve a perna para trás e para fora,\nnão só reto para trás —\n*é essa diagonal que ativa*\n*a parte de cima do glúteo.*",
    "Bacağını sadece geriye değil,\ngeriye ve yana götür —\n*bu çapraz açı kalçanın*\n*üst kısmını çalıştırır.*"), accent="rose", xmax=438)
pastille(z3, t3, 3, "pt", (162, 1176, 316, 1216), TIP)
B(z3, t3, 3, "astuce", "sans", ["Keep constant tension", "through the whole range,", "without letting the weight drop", "or using momentum.", "*The range doesn't need to be big;*", "*what matters is feeling the*", "*muscle work the entire time.*"], (125, 1226, 440, 1420),
  M("Keep constant tension\nthrough the whole range,\nwithout letting the weight drop\nor using momentum.\n*The range doesn't need to be big;*\n*what matters is feeling the*\n*muscle work the entire time.*",
    "Tartsd folyamatosan a\nfeszülést az egész úton,\nne hagyd leesni a súlyt,\nés ne lendíts.\n*Nem kell nagy mozgás:*\n*az számít, hogy végig*\n*érezd az izmot.*",
    "Drži stalnu napetost\nkroz ceo pokret,\nne puštaj da teg padne\ni ne koristi zamah.\n*Pokret ne mora biti velik;*\n*važno je da osećaš*\n*mišić sve vreme.*",
    "Mantieni la tensione\nper tutto il movimento,\nsenza far cadere il peso\nné usare lo slancio.\n*Non serve un movimento ampio;*\n*conta sentire il muscolo*\n*lavorare tutto il tempo.*",
    "Păstrează tensiunea\npe toată mișcarea,\nfără să lași greutatea să cadă\nsau să iei avânt.\n*Mișcarea nu trebuie să fie mare;*\n*contează să simți mușchiul*\n*lucrând tot timpul.*",
    "Mantenha a tensão\nem todo o movimento,\nsem deixar o peso cair\nnem usar impulso.\n*Não precisa de amplitude grande;*\n*o que importa é sentir o*\n*músculo trabalhar o tempo todo.*",
    "Hareket boyunca\ngerginliği koru,\nağırlığı düşürme\nve hız kullanma.\n*Hareketin büyük olması gerekmez;*\n*önemli olan kası*\n*sürekli hissetmek.*"), accent="vert", xmax=438)
B(z3, t3, 3, "pq", "oswaldGras", "WHY DIAGONAL?", (255, 1452, 850, 1498), M("WHY DIAGONAL?", "MIÉRT ÁTLÓSAN?", "ZAŠTO DIJAGONALNO?", "PERCHÉ IN DIAGONALE?", "DE CE ÎN DIAGONALĂ?", "POR QUE NA DIAGONAL?", "NEDEN ÇAPRAZ?"), pred=ROSEQ, xmax=840)
B(z3, t3, 3, "pq2", "sans", ["The diagonal direction (back and out) lines the hip up better", "with the upper glute fibers.", "*This recruits the upper glute more than a straight*", "*backward extension.*"], (255, 1500, 850, 1608),
  M("The diagonal direction (back and out) lines the hip up better\nwith the upper glute fibers.\n*This recruits the upper glute more than a straight*\n*backward extension.*",
    "Az átlós irány (hátra és oldalra) jobban egy vonalba\nhozza a csípőt a felső farizomrostokkal.\n*Így jobban dolgozik a felső farizom, mint egy*\n*egyenes hátranyújtásnál.*",
    "Dijagonalni pravac (nazad i u stranu) bolje poravnava\nkuk sa vlaknima gornjeg gluteusa.\n*Tako gornji gluteus radi više nego pri*\n*pravoj ekstenziji unazad.*",
    "La direzione diagonale (indietro e fuori) allinea meglio\nl’anca con le fibre del gluteo superiore.\n*Così il gluteo superiore lavora più che in una*\n*estensione dritta all’indietro.*",
    "Direcția diagonală (înapoi și lateral) aliniază mai bine\nșoldul cu fibrele fesierului superior.\n*Așa lucrează fesierul superior mai mult decât la o*\n*extensie dreaptă înapoi.*",
    "A direção diagonal (para trás e para fora) alinha melhor\no quadril com as fibras do glúteo superior.\n*Isso recruta mais o glúteo superior do que uma*\n*extensão reta para trás.*",
    "Çapraz yön (geriye ve yana) kalçayı üst kalça\nlifleriyle daha iyi hizalar.\n*Bu, üst kalçayı düz bir geriye uzatmadan*\n*daha fazla çalıştırır.*"), accent="rose", xmax=845)
S[3] = {"zones": z3, "t": t3}

# ---------------- 4. leaning hip abduction ----------------
z4, t4 = [], {}
B(z4, t4, 4, "titre", "oswaldGras", "LEANING HIP ABDUCTION", (40, 318, 1040, 440), M("LEANING HIP ABDUCTION", "DÖNTÖTT CSÍPŐTÁVOLÍTÁS", "ABDUKCIJA KUKA U NAGIBU", "ABDUZIONE INCLINATA", "ABDUCȚIE ÎNCLINATĂ", "ABDUÇÃO INCLINADA", "EĞİLEREK ABDÜKSİYON"), pred=ROSEQ, align="centre", cx=540, demi=480)
for i, (x0, x1, h, v, hv, k) in enumerate([(84, 376, EXO, M("Leaning abductor", "Döntött abduktorgép", "Abduktor u nagibu", "Abductor inclinato", "Abductor înclinat", "Abdutora inclinada", "Eğilerek abduktör"), "Leaning abductor", 1),
                                           (398, 682, SERIES, None, None, 0),
                                           (702, 998, CIBLE, M("Upper glute and\ngluteus medius", "Felső farizom és\ngluteus medius", "Gornji gluteus i\ngluteus medius", "Gluteo superiore e\ngluteus medius", "Fesier superior și\ngluteus medius", "Glúteo superior e\ngluteus medius", "Üst kalça ve\ngluteus medius"), ["Upper glute and", "gluteus medius"], 2)]):
    cx = (x0 + x1) / 2
    B(z4, t4, 4, f"c{i}", "oswald", h["en"], (x0, 1044, x1, 1086), h, pred=ROSEQ, align="centre", cx=cx, demi=(x1 - x0) / 2 - 6)
    if v: B(z4, t4, 4, f"c{i}v", "sans", hv, (x0, 1090, x1, 1156), v, pred=NOIRQ, align="centre", cx=cx, demi=(x1 - x0) / 2 - 6)
pastille(z4, t4, 4, "pk", (206, 1216, 312, 1254), KEY)
B(z4, t4, 4, "cle", "sans", ["Lean your torso forward and keep your pelvis stable", "through the whole movement — *that lean shifts*", "*the emphasis to the upper part of the glute.*"], (342, 1195, 1000, 1292),
  M("Lean your torso forward and keep your pelvis stable\nthrough the whole movement — *that lean shifts*\n*the emphasis to the upper part of the glute.*",
    "Döntsd előre a törzsed, és tartsd stabilan a medencéd\naz egész mozgás alatt — *a dőlés a hangsúlyt*\n*a farizom felső részére viszi.*",
    "Nagni trup napred i drži karlicu stabilnom\ntokom celog pokreta — *taj nagib prebacuje*\n*naglasak na gornji deo gluteusa.*",
    "Inclina il busto in avanti e tieni il bacino stabile\nper tutto il movimento — *l’inclinazione sposta*\n*l’enfasi sulla parte alta del gluteo.*",
    "Înclină trunchiul înainte și ține bazinul stabil\npe toată mișcarea — *înclinarea mută*\n*accentul pe partea de sus a fesierului.*",
    "Incline o tronco para frente e mantenha a pelve estável\ndurante todo o movimento — *essa inclinação leva*\n*a ênfase para a parte de cima do glúteo.*",
    "Gövdeni öne eğ ve leğenini hareket boyunca\nsabit tut — *bu eğim yükü kalçanın*\n*üst kısmına kaydırır.*"), accent="rose", xmax=990)
pastille(z4, t4, 4, "pt", (206, 1342, 312, 1384), TIP)
B(z4, t4, 4, "astuce", "sans", ["Open with control, no momentum. *Pause for one second*", "at the top, at the point of greatest opening."], (342, 1333, 1000, 1400),
  M("Open with control, no momentum. *Pause for one second*\nat the top, at the point of greatest opening.",
    "Kontrolláltan nyiss, lendület nélkül. *Tarts egy*\n*másodperc szünetet* a legnagyobb nyitásnál.",
    "Otvaraj kontrolisano, bez zamaha. *Zadrži jednu sekundu*\nna vrhu, u tački najvećeg otvaranja.",
    "Apri con controllo, senza slancio. *Fermati un secondo*\nin alto, nel punto di massima apertura.",
    "Deschide controlat, fără avânt. *Ține o secundă*\nsus, în punctul de deschidere maximă.",
    "Abra com controle, sem impulso. *Pause um segundo*\nno alto, no ponto de maior abertura.",
    "Kontrollü aç, hız kullanma. *En geniş açıldığın*\n*noktada bir saniye bekle.*"), accent="vert", xmax=990)
B(z4, t4, 4, "pq", "oswaldGras", "WHY LEANING AND NOT UPRIGHT?", (262, 1450, 830, 1500),
  M("WHY LEANING AND NOT UPRIGHT?", "MIÉRT DÖNTVE, ÉS NEM EGYENESEN?", "ZAŠTO U NAGIBU, A NE USPRAVNO?", "PERCHÉ INCLINATA E NON DRITTA?", "DE CE ÎNCLINAT ȘI NU DREPT?", "POR QUE INCLINADA E NÃO RETA?", "NEDEN DİK DEĞİL DE EĞİK?"), pred=VERTQ, xmax=830)
B(z4, t4, 4, "pq2", "sans", ["Leaning forward changes the hip's working angle,", "*adding stimulus to the upper glute* that the upright", "version can't reach."], (262, 1502, 830, 1600),
  M("Leaning forward changes the hip's working angle,\n*adding stimulus to the upper glute* that the upright\nversion can't reach.",
    "Az előredőlés megváltoztatja a csípő munkaszögét,\n*így a felső farizom is ingert kap,* amit az egyenes\nváltozat nem ér el.",
    "Nagib napred menja radni ugao kuka\n*i dodaje stimulus gornjem gluteusu,* koji uspravna\nverzija ne dostiže.",
    "Inclinarsi in avanti cambia l’angolo di lavoro dell’anca,\n*dando stimolo al gluteo superiore,* che la versione\ndritta non raggiunge.",
    "Înclinarea înainte schimbă unghiul de lucru al șoldului,\n*stimulând fesierul superior,* lucru pe care varianta\ndreaptă nu îl atinge.",
    "Inclinar para frente muda o ângulo de trabalho do quadril,\n*estimulando o glúteo superior,* algo que a versão\nreta não alcança.",
    "Öne eğilmek kalçanın çalışma açısını değiştirir\n*ve üst kalçaya ek uyarı verir;* dik versiyon\nbuna ulaşamaz."), accent="vert", xmax=835)
S[4] = {"zones": z4, "t": t4}

# ---------------- 5. leaning bulgarian split squats ----------------
z5, t5 = [], {}
B(z5, t5, 5, "titre", "oswaldGras", "LEANING BULGARIAN SPLIT SQUATS", (40, 318, 1050, 448), M("LEANING BULGARIAN SPLIT SQUATS", "DÖNTÖTT BOLGÁR GUGGOLÁS", "BUGARSKI ČUČANJ U NAGIBU", "AFFONDI BULGARI INCLINATI", "FANDĂRI BULGĂREȘTI ÎNCLINATE", "BÚLGARO INCLINADO", "EĞİK BULGAR SPLIT SQUAT"), pred=ROSEQ, align="centre", cx=540, demi=490)
B(z5, t5, 5, "c1", "oswald", "EXERCISE:", (172, 505, 436, 550), deux_pts(EXO), pred=ROSEQ, xmax=432)
B(z5, t5, 5, "c1v", "sans", ["Leaning Bulgarian", "split squats on the", "Smith machine"], (172, 550, 436, 650),
  M("Leaning Bulgarian\nsplit squats on the\nSmith machine", "Döntött bolgár\nguggolás a Smith-\ngépen", "Bugarski čučanj\nu nagibu na\nSmit mašini", "Affondi bulgari\ninclinati al\nmultipower", "Fandări bulgărești\nînclinate la\naparatul Smith", "Búlgaro inclinado\nno aparelho\nSmith", "Smith makinede\neğik bulgar\nsplit squat"), pred=NOIRQ, xmax=432)
B(z5, t5, 5, "c2", "oswald", "SETS & REPS:", (172, 690, 436, 736), deux_pts(SERIES), pred=ROSEQ, xmax=432)
B(z5, t5, 5, "c2v", "sans", "3 × 10 per leg", (172, 738, 436, 776), M("3 × 10 per leg", "3 × 10 lábanként", "3 × 10 po nozi", "3 × 10 per gamba", "3 × 10 pe picior", "3 × 10 por perna", "Bacak başı 3 × 10"), pred=NOIRQ, xmax=432)
B(z5, t5, 5, "c3", "oswald", "TARGET MUSCLE:", (172, 838, 436, 884), deux_pts(CIBLE), pred=ROSEQ, xmax=432)
B(z5, t5, 5, "c3v", "sans", ["Upper glute and", "quads"], (172, 884, 436, 954), M("Upper glute and\nquads", "Felső farizom és\ncombfeszítő", "Gornji gluteus i\nkvadricepsi", "Gluteo superiore e\nquadricipiti", "Fesier superior și\ncvadricepși", "Glúteo superior e\nquadríceps", "Üst kalça ve\nön bacak"), pred=NOIRQ, xmax=432)
pastille(z5, t5, 5, "pk", (156, 982, 306, 1018), KEY)
B(z5, t5, 5, "cle", "sans", ["Keep the bar steady behind", "your head while you lean your", "torso forward and take a longer", "stride than usual — *that shifts*", "*the emphasis from the quads*", "*to the glute, especially the*", "*upper part.*"], (118, 1024, 436, 1220),
  M("Keep the bar steady behind\nyour head while you lean your\ntorso forward and take a longer\nstride than usual — *that shifts*\n*the emphasis from the quads*\n*to the glute, especially the*\n*upper part.*",
    "Tartsd stabilan a rudat\na fejed mögött, dőlj előre\na törzseddel, és lépj a\nszokásosnál nagyobbat — *így*\n*a hangsúly a combról a*\n*farizomra kerül, főleg a*\n*felső részére.*",
    "Drži šipku mirno iza\nglave dok naginješ trup\nnapred i praviš duži\nkorak nego inače — *tako*\n*se naglasak sa kvadricepsa*\n*prebacuje na gluteus, naročito*\n*na gornji deo.*",
    "Tieni il bilanciere fermo\ndietro la testa mentre inclini\nil busto e fai un passo\npiù lungo del solito — *così*\n*l’enfasi passa dai quadricipiti*\n*al gluteo, soprattutto alla*\n*parte alta.*",
    "Ține bara stabilă în\nspatele capului, înclină\ntrunchiul și fă un pas\nmai lung ca de obicei — *așa*\n*accentul trece de pe cvadricepși*\n*pe fesieri, mai ales pe*\n*partea de sus.*",
    "Mantenha a barra firme\natrás da cabeça enquanto\ninclina o tronco e dá um\npasso maior que o normal — *isso*\n*tira a ênfase do quadríceps*\n*e leva para o glúteo, sobretudo*\n*a parte de cima.*",
    "Gövdeni öne eğerken barı\nbaşının arkasında sabit tut\nve normalden daha uzun\nbir adım at — *böylece yük*\n*ön bacaktan kalçaya,*\n*özellikle üst kısmına*\n*kayar.*"), accent="rose", xmax=434)
pastille(z5, t5, 5, "pt", (156, 1240, 306, 1276), TIP)
B(z5, t5, 5, "astuce", "sans", ["Drive through your heel on the", "way up, not the ball of your foot.", "*If you feel the front leg working*", "*more, bring your back foot a*", "*little closer to your body.*"], (118, 1282, 436, 1420),
  M("Drive through your heel on the\nway up, not the ball of your foot.\n*If you feel the front leg working*\n*more, bring your back foot a*\n*little closer to your body.*",
    "Felfelé a sarkadon át\nnyomj, ne a talpad elején.\n*Ha az első lábad dolgozik*\n*jobban, hozd a hátsó lábad*\n*kicsit közelebb.*",
    "Guraj kroz petu na putu\ngore, ne kroz prednji deo stopala.\n*Ako više radi prednja noga,*\n*primakni zadnje stopalo*\n*malo bliže telu.*",
    "Spingi col tallone in salita,\nnon con l’avampiede.\n*Se senti lavorare di più la*\n*gamba avanti, avvicina un po’*\n*il piede dietro.*",
    "Împinge prin călcâi la urcare,\nnu prin vârful piciorului.\n*Dacă simți că lucrează mai*\n*mult piciorul din față, adu*\n*piciorul din spate mai aproape.*",
    "Empurre pelo calcanhar na subida,\nnão pela ponta do pé.\n*Se sentir a perna da frente*\n*trabalhando mais, traga o pé*\n*de trás um pouco mais perto.*",
    "Yukarı çıkarken ayağının\nönünden değil, topuğundan it.\n*Ön bacağın daha çok*\n*çalışıyorsa arka ayağını*\n*biraz daha yaklaştır.*"), accent="rose", xmax=434)
B(z5, t5, 5, "pq", "oswaldGras", "WHY DOES THIS VARIATION MAKE THE DIFFERENCE?", (252, 1466, 856, 1508),
  M("WHY DOES THIS VARIATION MAKE THE DIFFERENCE?", "MIÉRT SZÁMÍT EZ A VÁLTOZAT?", "ZAŠTO OVA VARIJANTA PRAVI RAZLIKU?", "PERCHÉ QUESTA VARIANTE FA LA DIFFERENZA?", "DE CE CONTEAZĂ ACEASTĂ VARIANTĂ?", "POR QUE ESSA VARIAÇÃO FAZ DIFERENÇA?", "BU VARYASYON NEDEN FARK YARATIR?"), pred=VERTQ, xmax=856)
B(z5, t5, 5, "pq2", "sans", ["Combining the torso lean with a long stride increases hip", "extension and glute stretch, firing the upper part far more", "than a traditional Bulgarian split squat."], (252, 1510, 856, 1602),
  M("Combining the torso lean with a long stride increases hip\nextension and glute stretch, firing the upper part far more\nthan a traditional Bulgarian split squat.",
    "A törzsdöntés és a hosszú lépés együtt növeli a csípőnyújtást\nés a farizom nyúlását, így a felső rész sokkal jobban\ndolgozik, mint egy hagyományos bolgár guggolásnál.",
    "Nagib trupa i dug korak zajedno povećavaju ekstenziju kuka\ni istezanje gluteusa, pa gornji deo radi mnogo više\nnego kod klasičnog bugarskog čučnja.",
    "Busto inclinato e passo lungo aumentano l’estensione dell’anca\ne l’allungamento del gluteo: la parte alta lavora molto più\nche in un affondo bulgaro tradizionale.",
    "Înclinarea trunchiului și pasul lung cresc extensia șoldului\nși întinderea fesierului: partea de sus lucrează mult mai mult\ndecât la o fandare bulgărească clasică.",
    "A inclinação do tronco com a passada longa aumenta a extensão\ndo quadril e o alongamento do glúteo: a parte de cima trabalha\nmuito mais do que num búlgaro tradicional.",
    "Gövde eğimi ve uzun adım birlikte kalça ekstansiyonunu\nve kalça gerilmesini artırır; üst kısım klasik bulgar\nsplit squat'a göre çok daha fazla çalışır."), pred=NOIRQ, xmax=852)
S[5] = {"zones": z5, "t": t5}

# ---------------- 6. high-box step-up ----------------
z6, t6 = [], {}
B(z6, t6, 6, "titre", "oswaldGras", "HIGH-BOX STEP-UP", (60, 330, 1020, 480), M("HIGH-BOX STEP-UP", "MAGAS FELLÉPÉS", "STEP-UP NA KUTIJU", "STEP-UP SU BOX ALTO", "URCARE PE CUTIE ÎNALTĂ", "SUBIDA NO CAIXOTE ALTO", "YÜKSEK KUTUYA STEP-UP"), pred=ROSEQ, align="centre", cx=540, demi=470)
for i, (x0, x1, h, v, hv) in enumerate([(56, 218, EXO, M("High-box\nstep-up", "Magas dobozos\nfellépés", "Step-up na\nvisoku kutiju", "Step-up su\nbox alto", "Urcare pe\ncutie înaltă", "Subida no\ncaixote alto", "Yüksek kutuya\nstep-up"), ["High-box", "step-up"]),
                                       (234, 406, SERIES, M("3 × 10\nper leg", "3 × 10\nlábanként", "3 × 10\npo nozi", "3 × 10\nper gamba", "3 × 10\npe picior", "3 × 10\npor perna", "Bacak başı\n3 × 10"), ["3 × 10", "per leg"]),
                                       (424, 590, CIBLE, M("Upper glute\nand quads", "Felső farizom\nés comb", "Gornji gluteus\ni kvadricepsi", "Gluteo alto\ne quadricipiti", "Fesier superior\nși cvadricepși", "Glúteo superior\ne quadríceps", "Üst kalça\nve ön bacak"), ["Upper glute", "and quads"])]):
    cx = (x0 + x1) / 2
    B(z6, t6, 6, f"c{i}", "oswald", h["en"], (x0, 676, x1, 722), h, pred=ROSEQ, align="centre", cx=cx, demi=(x1 - x0) / 2 - 4)
    B(z6, t6, 6, f"c{i}v", "sans", hv, (x0, 734, x1, 808), v, pred=NOIRQ, align="centre", cx=cx, demi=(x1 - x0) / 2 - 4)
pastille(z6, t6, 6, "pk", (180, 900, 316, 942), KEY)
B(z6, t6, 6, "cle", "sans", ["Drive through the heel of the stepping", "leg and focus on squeezing the glute", "at the top of the movement —", "*that fires the upper part of the*", "*glute more.*"], (80, 960, 520, 1122),
  M("Drive through the heel of the stepping\nleg and focus on squeezing the glute\nat the top of the movement —\n*that fires the upper part of the*\n*glute more.*",
    "Nyomj a fellépő láb sarkán át,\nés a mozgás tetején\nszorítsd meg a farizmod —\n*így a farizom felső része*\n*jobban dolgozik.*",
    "Guraj kroz petu noge koja se penje\ni na vrhu pokreta stegni\ngluteus —\n*tako gornji deo gluteusa*\n*radi više.*",
    "Spingi col tallone della gamba che sale\ne stringi il gluteo in cima\nal movimento —\n*così lavora di più la parte*\n*alta del gluteo.*",
    "Împinge prin călcâiul piciorului care urcă\nși strânge fesierul în vârful\nmișcării —\n*așa lucrează mai mult partea*\n*de sus a fesierului.*",
    "Empurre pelo calcanhar da perna que sobe\ne contraia o glúteo no alto\ndo movimento —\n*isso ativa mais a parte*\n*de cima do glúteo.*",
    "Basan bacağın topuğundan it\nve hareketin en üstünde\nkalçanı sık —\n*böylece kalçanın üst kısmı*\n*daha çok çalışır.*"), accent="rose", xmax=512)
pastille(z6, t6, 6, "pt", (180, 1172, 316, 1216), TIP)
B(z6, t6, 6, "astuce", "sans", ["Step up under control, no momentum,", "and lower slowly to keep the tension.", "*Don't push off with the bottom leg.*"], (80, 1232, 520, 1334),
  M("Step up under control, no momentum,\nand lower slowly to keep the tension.\n*Don't push off with the bottom leg.*",
    "Kontrolláltan lépj fel, lendület nélkül,\nés lassan ereszkedj, tartsd a feszülést.\n*Ne az alsó lábaddal rugaszkodj el.*",
    "Penji se kontrolisano, bez zamaha,\ni spuštaj se polako da zadržiš napetost.\n*Ne odguruj se donjom nogom.*",
    "Sali con controllo, senza slancio,\ne scendi piano per mantenere la tensione.\n*Non spingerti con la gamba di sotto.*",
    "Urcă controlat, fără avânt,\nși coboară încet ca să păstrezi tensiunea.\n*Nu te împinge cu piciorul de jos.*",
    "Suba com controle, sem impulso,\ne desça devagar para manter a tensão.\n*Não dê impulso com a perna de baixo.*",
    "Kontrollü çık, hız kullanma,\ngerginliği korumak için yavaş in.\n*Alttaki bacakla itme.*"), accent="rose", xmax=512)
B(z6, t6, 6, "pq", "oswaldGras", "WHY A HIGH BOX?", (270, 1372, 800, 1428), M("WHY A HIGH BOX?", "MIÉRT MAGAS DOBOZ?", "ZAŠTO VISOKA KUTIJA?", "PERCHÉ UN BOX ALTO?", "DE CE O CUTIE ÎNALTĂ?", "POR QUE UM CAIXOTE ALTO?", "NEDEN YÜKSEK KUTU?"), pred=VERTQ, xmax=800)
B(z6, t6, 6, "pq2", "sans", ["A high box increases the range of motion,", "which allows more hip extension and *fires*", "*the upper glute far more.* The wider the range,", "the greater the stimulus on the upper part", "of the glute."], (270, 1428, 800, 1580),
  M("A high box increases the range of motion,\nwhich allows more hip extension and *fires*\n*the upper glute far more.* The wider the range,\nthe greater the stimulus on the upper part\nof the glute.",
    "A magas doboz növeli a mozgásterjedelmet,\nígy több a csípőnyújtás, és *sokkal jobban*\n*dolgozik a felső farizom.* Minél nagyobb a mozgás,\nannál erősebb az inger a farizom\nfelső részén.",
    "Visoka kutija povećava opseg pokreta,\npa ima više ekstenzije kuka i *gornji gluteus*\n*radi mnogo više.* Što je veći opseg,\nveći je stimulus na gornjem delu\ngluteusa.",
    "Un box alto aumenta l’ampiezza del movimento,\nconsente più estensione dell’anca e *attiva*\n*molto di più il gluteo alto.* Più ampio il movimento,\nmaggiore lo stimolo sulla parte alta\ndel gluteo.",
    "O cutie înaltă mărește amplitudinea mișcării,\npermite mai multă extensie de șold și *activează*\n*mult mai mult fesierul de sus.* Cu cât mișcarea\ne mai amplă, cu atât stimulul pe partea de sus\na fesierului e mai mare.",
    "Um caixote alto aumenta a amplitude do movimento,\npermite mais extensão de quadril e *ativa*\n*muito mais o glúteo superior.* Quanto maior a amplitude,\nmaior o estímulo na parte de cima\ndo glúteo.",
    "Yüksek kutu hareket açıklığını artırır,\ndaha fazla kalça ekstansiyonu sağlar ve *üst kalçayı*\n*çok daha fazla çalıştırır.* Açıklık ne kadar büyükse,\nkalçanın üst kısmındaki uyarı\no kadar güçlü olur."), accent="vert", xmax=800)
S[6] = {"zones": z6, "t": t6}
F.update({"serifTexte": "polices/NotoSerif-SemiCondensed-400.ttf"})
exec(open("outils/fg020-calyra.py").read())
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
 "id": "fg-020", "format": "remake",
 "source": {"url": URL, "vues": m.get("vues", 29200), "publie_le": m.get("publie_le", ""), "accroche": "Why doesn't my glute get rounder even though I train hard? · the upper glute and 4 exercises"},
 "titre": M("why doesn't my glute get rounder even though i train hard?", "miért nem lesz kerekebb a fenekem, pedig keményen edzek?", "zašto mi se zadnjica ne zaobljava iako jako treniram?",
            "perché il mio gluteo non diventa rotondo anche se mi alleno duro?", "de ce fesierii mei nu se rotunjesc deși mă antrenez din greu?", "por que meu glúteo não fica redondo mesmo treinando pesado?", "kalçam neden yuvarlaklaşmıyor, bu kadar sıkı çalışsam da?"),
 "legendes": M("the upper glute is the missing piece 🤍 save it for your next glute day\n\n#gluteworkout #upperglute #gymgirl #workoutplan #gymtok",
               "a felső farizom a hiányzó darab 🤍 mentsd el a következő fenéknapra\n\n#fenékedzés #farizom #fitness #edzésterv #fitlány",
               "gornji gluteus je deo koji nedostaje 🤍 sačuvaj za sledeći trening\n\n#treningzaguzu #gluteus #fitness #planteninga #fitgirl",
               "il gluteo alto è il pezzo mancante 🤍 salvalo per il prossimo giorno glutei\n\n#allenamentoglutei #glutei #fitness #schedaallenamento #gymgirl",
               "fesierul de sus e piesa care lipsește 🤍 salvează pentru următoarea zi de fesieri\n\n#antrenamentfesieri #fesieri #fitness #planantrenament #gymgirl",
               "o glúteo superior é a peça que falta 🤍 salva pro próximo treino de glúteo\n\n#treinodegluteo #gluteos #fitness #treino #treinofeminino",
               "eksik parça üst kalça 🤍 bir sonraki kalça günün için kaydet\n\n#kalçaantrenmanı #kalça #fitness #antrenmanplanı #gymgirl"),
 "musique": {"titre": mus.get("titre", ""), "url": f"https://www.tiktok.com/music/son-{mus['id']}" if mus.get("id") else ""},
 "notes": "Son post « Why doesn't my glute get rounder even though I train hard? » (29 k vues) : sa couverture photo, la carte du haut du fessier et quatre fiches d'exercice. Ses slides en 4:5 mises en 9:16 sans IA (`npm run reprendre -- 7694357465353178399 --etendre`, sa couverture photo avec `--remplir 1`, qui sort du cadre l'élastique à marque ; le reste de la marque sur la gourde flouté). Sa phrase de couverture effacée rangée par rangée sur son tapis rayé (`lisse: \"rangees\"`, ajouté au moteur) et réécrite en Source Serif 4 italique 400 (OFL) ; ses fiches relevées par couleur (noir, rose, vert, accent dans la ligne), réécrites en Oswald et Inter. Sa slide Gymeo (sa dernière) devient la slide Calyra en 4e sur 7 : sa question traduite, ses paragraphes réécrits sur la protéine (le témoignage « I use the Calyra app »), la vraie capture à la place de ses deux téléphones, ses six cases sur les repas, son logo retiré.",
 "images": {img(n): {"source": "@fitgirlglowup", "url": URL, "slide": n} for n in ordre},
 "slides": slides,
}
json.dump(post, open("posts/fg-020.json", "w"), ensure_ascii=False, indent=1, default=lambda o: o.item())
print("fg-020 écrit :", len(slides), "slides")
