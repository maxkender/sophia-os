# fg-013 : « GYM / HOME » (@fitgirlglowup, 7696276082135239967, 13/10, 73 k vues).
# Écrit posts/fg-013.json (python3 outils/fg013.py, depuis pods/fitgirl), puis `npm run rendu -- fg-013`.
# Ses slides en 4:5 mises en 9:16 sans IA (`npm run reprendre -- 7696276082135239967 --etendre`).
# Ses cartes (un exercice dessiné, son nom en serif étroit, ses séries en magenta) : ses textes relevés ici, colonne par
# colonne, effacés au masque de leur couleur et réécrits dans les 7 langues ; ses titres blancs effacés dans leur pastille.
# Sa slide Gymeo (6, sa dernière) devient la slide Calyra au milieu (4e) : voir plus bas.
import json
import numpy as np
from PIL import Image, ImageFont

SRC = "7696276082135239967"; URL = f"https://www.tiktok.com/@fitgirlglowup/photo/{SRC}"
L = ['en', 'hu', 'sr', 'it', 'ro', 'pt-BR', 'tr']
img = lambda n: f"images/siennes/{SRC}/{n}.jpg"
F = {"serifEtroit": "polices/NotoSerif-Condensed-800.ttf", "oswaldFin": "polices/Oswald-400.ttf", "playfair": "polices/PlayfairDisplay-900.ttf",
     "playfairI": "polices/PlayfairDisplay-Italic-700.ttf"}
RIEN = [0, 0, 2, 2]
NOM, SER, BLANC, PRUNE, ENCRE = "#2B1A2B", "#B0306F", "#FFFFFF", "#7A3E7A", "#241A24"
_f = {}
def font(p):
    if p not in _f: _f[p] = ImageFont.truetype(F[p], 100)
    return _f[p]
def cap(p): return -font(p).getbbox("H", anchor="ls")[1] / 100
def cale(p, texte, top, bottom):
    t, b = font(p).getbbox(texte, anchor="ls")[1::2]
    s = 100 * (bottom - top) / (b - t)
    return s, top - t * s / 100
def largeur(p, texte, esp=0.0): return font(p).getlength(texte) + esp * 100 * max(0, len(texte) - 1)
def tailles1(p, textes, base, l, esp=0.0):
    return {k: round(min(base, 100 * l / largeur(p, v, esp)), 1) for k, v in textes.items()}

# ---------- ses cartes ----------
ROWS = {2: [(533, 720), (730, 907), (916, 1094), (1103, 1294), (1305, 1480)], 3: [(497, 688), (696, 890), (898, 1095), (1104, 1288), (1299, 1496)],
        4: [(531, 734), (743, 929), (939, 1132), (1139, 1327), (1336, 1510)], 5: [(534, 716), (726, 903), (913, 1089), (1101, 1281), (1291, 1470)]}
TX = {2: (334, 862), 3: (340, 863), 4: (325, 846), 5: (363, 886)}
COLS = [(28, 521), (559, 1053)]
def releve(n):
    """Pour chaque carte : le bloc de son texte (bord gauche, lignes du nom, ligne des séries), mesuré sur ses lettres."""
    a = np.asarray(Image.open(img(n)).convert('RGB')).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    dark = (r + g + b < 300)
    mag = (r > 140) & (g < 120) & (b > 80) & (r - g > 60)
    out = []
    for ci, (x0, x1) in enumerate(COLS):
        xa = x0 + int((x1 - x0) * 0.42)
        for (y0, y1) in ROWS[n]:
            # ses séries : la dernière bande magenta de la carte
            mr = np.nonzero(mag[y0 + 6:y1 - 6, xa:x1 - 8].sum(1) > 2)[0] + y0 + 6
            bands = []
            for y in mr:
                if bands and y - bands[-1][1] <= 2: bands[-1][1] = y
                else: bands.append([y, y])
            bands = [[max(bb[0], bb[1] - 34), bb[1]] for bb in bands if 14 <= bb[1] - bb[0] <= 80]  # une bande collée au dessin : ses 34 px du bas
            assert bands, (n, ci, y0, [list(map(int, x)) for x in bands], mr[:5].tolist(), mr[-5:].tolist())
            m0, m1 = bands[-1]
            mc = np.nonzero(mag[m0:m1 + 1, xa:x1 - 8].sum(0))[0] + xa
            # son nom : les lignes sombres juste au-dessus
            D = dark[max(y0 + 6, m0 - 110):m0 - 4, xa:x1 - 8]
            dr = np.nonzero(D.sum(1) > 1)[0] + max(y0 + 6, m0 - 110)
            lines = []
            for y in dr[::-1]:
                if lines and lines[-1][0] - y <= 4: lines[-1][0] = y
                elif not lines or lines[-1][0] - y < 22: lines.append([y, y])
                else: break
            lines = [l for l in lines[::-1] if l[1] - l[0] >= 10]
            top = lines[0][0]; bot = lines[-1][1]
            colsd = np.nonzero(dark[top:bot + 1, xa:x1 - 8].sum(0) >= 1)[0] + xa
            # son texte : depuis sa droite, jusqu'au premier vide de plus de 14 px (le dessin est au-delà)
            g0 = colsd.max()
            for c in colsd[::-1]:
                if g0 - c > 14: break
                g0 = c
            # puis ses lignes, cherchées seulement dans sa colonne de texte
            D = dark[max(y0 + 6, m0 - 110):m0 - 4, g0 - 3:x1 - 8]
            dr = np.nonzero(D.sum(1) > 1)[0] + max(y0 + 6, m0 - 110)
            lines = []
            for y in dr[::-1]:
                if lines and lines[-1][0] - y <= 4: lines[-1][0] = y
                elif not lines or lines[-1][0] - y < 22: lines.append([y, y])
                else: break
            lines = [l for l in lines[::-1] if l[1] - l[0] >= 10]
            colsd = np.nonzero(dark[lines[0][0]:lines[-1][1] + 1, g0 - 3:x1 - 8].sum(0) >= 1)[0] + g0 - 3
            out.append(((x0, y0, x1, y1), int(g0), int(colsd.max()), [(int(l0), int(l1)) for l0, l1 in lines], (int(m0), int(m1), int(mc.min()), int(mc.max()))))
    return out

def cartes(n, her, trad):
    """her : [(nom (\\n), séries)] dans l'ordre colonne gauche (haut → bas) puis droite ; trad[l] : idem."""
    zs = []
    rel = releve(n)
    assert len(rel) == len(her)
    tailles_s = sorted(cale("oswaldFin", her[i][1], r[4][0], r[4][1] + 1)[0] for i, r in enumerate(rel))
    s_med = tailles_s[len(tailles_s) // 2]
    for i, ((x0, y0, x1, y1), gx, dx, lines, (m0, m1, mx0, mx1)) in enumerate(rel):
        nom, ser = her[i]
        s_s, base_s = cale("oswaldFin", ser, m0, m1 + 1)
        if s_s > s_med * 1.08: s_s = s_med   # une bande collée au dessin : sa taille de planche, sur sa ligne de base
        dern = nom.split("\n")[-1]
        s_n, _ = cale("serifEtroit", "Barbell", 571, 599)
        t, b = font("serifEtroit").getbbox(dern, anchor="ls")[1::2]
        base_n = lines[-1][1] + 1 - b * s_n / 100
        centre = n == 5 and x0 == 28   # ses séries centrées sous son nom (sa planche 5, colonne de gauche)
        largeur_ = x1 - 12 - gx
        cx = (gx + dx) / 2
        if centre:
            demi = min(cx - gx + 40, x1 - 12 - cx, cx - (x0 + int((x1 - x0) * 0.42)))
            bx, bw = cx - demi, 2 * demi
        else:
            bx, bw = gx, largeur_
        al = "centre" if centre else "gauche"
        zs.append({"id": f"n{i}", "type": "texte", "police": "serifEtroit", "etire": 0.75, "couleur": NOM, "align": "gauche", "vertical": "bas",
                   "box": [int(gx), int(y0 + 10), int(largeur_), int(round(base_n - (y0 + 10)))], "lignes": 3, "pas": 1.06,
                   "taille": round(s_n, 1), "tailles": {l: round(s_n, 1) for l in L},
                   "masque": NOM, "efface": [int(gx - 7), int(lines[0][0] - 7), int(dx - gx + 16), int(lines[-1][1] - lines[0][0] + 14)]})
        zs.append({"id": f"sf{i}", "type": "efface", "lisse": True, "box": [int(max(mx0 - 10, gx - 8)), int(m0 - 8), int(mx1 + 10 - max(mx0 - 10, gx - 8)), int(m1 - m0 + 16)]})
        zs.append({"id": f"s{i}", "type": "texte", "police": "oswaldFin", "etire": 1.25, "couleur": SER, "align": al, "vertical": "haut",
                   "box": [int(bx), int(round(base_s - s_s * cap("oswaldFin"))), int(bw), int(round(s_s * 1.35))], "lignes": 1,
                   "taille": round(s_s, 1), "tailles": tailles1("oswaldFin", {l: trad[l][i][1] for l in L}, s_s, bw / 1.25),
                   "masque": SER, "efface": RIEN})
    return zs

def pilule(id, box, c, textes, police="playfair", couleur=BLANC, dans=PRUNE):
    x, y, w, h = box
    s = c / cap(police)
    return {"id": id, "type": "texte", "police": police, "couleur": couleur, "box": [x + 18, y, w - 36, h], "lignes": 1, "taille": round(s, 1),
            "tailles": tailles1(police, textes, s, w - 44), "masque": BLANC, "dans": dans, "efface": [x + 6, y + 4, w - 12, h - 8]}

def bas(id, box, textes, her):
    x0, y0, x1, y1 = box
    s, base = cale("playfairI", her, y0, y1 + 1)
    bx0, bx1 = max(150, x0 - 60), min(930, x1 + 60)   # ses feuilles de chaque côté
    return {"id": id, "type": "texte", "police": "playfairI", "couleur": ENCRE, "vertical": "haut",
            "box": [bx0, int(round(base - s * cap("playfairI"))), bx1 - bx0, int(round(s * 1.35))], "lignes": 1, "taille": round(s, 1),
            "tailles": tailles1("playfairI", textes, s, bx1 - bx0 - 6), "masque": ENCRE, "efface": [x0 - 10, y0 - 8, x1 - x0 + 20, y1 - y0 + 16]}

def M(*v): return dict(zip(L, v))
PIL_GYM = M("AT THE GYM", "EDZŐTEREMBEN", "U TERETANI", "IN PALESTRA", "LA SALĂ", "NA ACADEMIA", "SALONDA")
PIL_HOME = M("AT HOME", "OTTHON", "KOD KUĆE", "A CASA", "ACASĂ", "EM CASA", "EVDE")
def entetes(n, titre_box, titre_c, titre, rangee):
    zs = [pilule("titre", titre_box, titre_c, titre)]
    zs.append(pilule("gym", [32, rangee[0], 488, rangee[1] - rangee[0]], 36, PIL_GYM))
    zs.append(pilule("home", [561, rangee[0], 488, rangee[1] - rangee[0]], 36, PIL_HOME))
    return zs

PER = {"per leg": M("per leg", "lábanként", "po nozi", "per gamba", "pe picior", "por perna", "bacak başına"),
       "per side": M("per side", "oldalanként", "po strani", "per lato", "pe parte", "por lado", "taraf başına")}
def ser_tr(s, l):
    out = s
    for k, v in PER.items(): out = out.replace(k, v[l])
    if out.endswith(" s"): out = out[:-2] + {"hu": " mp", "tr": " sn"}.get(l, " s")
    return out

def jour(n, items):
    her = [(a, b) for (a, b, _) in items]
    trad = {l: [(t[l] if l != 'en' else a.replace("\n", " "), ser_tr(b, l)) for (a, b, t) in items] for l in L}
    zs = cartes(n, her, trad)
    t = {}
    for i in range(len(items)):
        t[f"n{i}"] = {l: (items[i][0] if l == 'en' else trad[l][i][0]) for l in L}
        t[f"s{i}"] = {l: trad[l][i][1] for l in L}
    return zs, t

def ex(nom, ser, *tr): return (nom, ser, M(nom, *tr))

S = {}
# ---------- slide 1 : sa couverture ----------
S[1] = {"zones": [pilule("gym", [170, 363, 370, 122], 70, M("GYM", "EDZŐTEREM", "TERETANA", "PALESTRA", "SALĂ", "ACADEMIA", "SALON")),
                  pilule("home", [553, 363, 400, 122], 70, M("HOME", "OTTHON", "KUĆA", "CASA", "ACASĂ", "CASA", "EV")),
                  bas("bas", (209, 1515, 884, 1551), M("YOUR GOAL, TWO WAYS TO TRAIN.", "EGY CÉL, KÉTFÉLE EDZÉS.", "JEDAN CILJ, DVA NAČINA TRENINGA.", "UN OBIETTIVO, DUE MODI DI ALLENARSI.", "UN OBIECTIV, DOUĂ MODURI DE ANTRENAMENT.", "UM OBJETIVO, DOIS JEITOS DE TREINAR.", "TEK HEDEF, İKİ ANTRENMAN YOLU."), "YOUR GOAL, TWO WAYS TO TRAIN.")],
        "t": {}}
S[1]["t"] = {z["id"]: z.pop("_t", None) for z in []}

T2 = [ex("Barbell\nsumo squat", "4 x 8–10", "Szumó guggolás rúddal", "Sumo čučanj sa šipkom", "Squat sumo con bilanciere", "Genuflexiuni sumo cu bara", "Agachamento sumô com barra", "Halterle sumo squat"),
      ex("Barbell\nhip thrust", "4 x 10–12", "Csípőtolás rúddal", "Hip thrust sa šipkom", "Hip thrust con bilanciere", "Hip thrust cu bara", "Elevação pélvica com barra", "Halterle hip thrust"),
      ex("Hip abduction\nmachine", "3 x 15–20", "Csípőtávolító gép", "Mašina za abdukciju kuka", "Macchina abductor", "Aparat de abducție", "Cadeira abdutora", "Kalça abdüksiyon makinesi"),
      ex("Bulgarian\nsplit squat", "3 x 10 per leg", "Bolgár guggolás", "Bugarski čučanj", "Squat bulgaro", "Genuflexiuni bulgărești", "Agachamento búlgaro", "Bulgar split squat"),
      ex("Cable\nhip extension", "3 x 12–15", "Kábeles csípőnyújtás", "Ekstenzija kuka na sajli", "Estensione anca ai cavi", "Extensie de șold la cablu", "Extensão de quadril no cabo", "Kablo kalça ekstansiyonu"),
      ex("Sumo squat", "4 x 18", "Szumó guggolás", "Sumo čučanj", "Squat sumo", "Genuflexiuni sumo", "Agachamento sumô", "Sumo squat"),
      ex("Paused\nglute bridge", "4 x 15", "Csípőemelés kitartással", "Glute most sa pauzom", "Ponte glutei con pausa", "Pod fesier cu pauză", "Elevação pélvica com pausa", "Duraklamalı kalça köprüsü"),
      ex("Diagonal\nglute kickback", "3 x 15 per leg", "Átlós hátrarúgás", "Dijagonalni kikbek", "Slancio diagonale", "Kickback diagonal", "Coice diagonal", "Çapraz kalça kickback"),
      ex("Reverse lunge", "3 x 12 per leg", "Hátrafelé kitörés", "Iskorak unazad", "Affondo indietro", "Fandare înapoi", "Avanço reverso", "Geri lunge"),
      ex("Held glute bridge", "3 x 40 s", "Megtartott csípőemelés", "Glute most sa zadržavanjem", "Ponte glutei isometrico", "Pod fesier static", "Elevação pélvica isométrica", "Sabit kalça köprüsü")]
T3 = [ex("Incline leg press", "4 x 10", "Döntött lábtoló", "Kosa leg presa", "Leg press inclinata", "Presă înclinată", "Leg press inclinado", "Eğimli leg press"),
      ex("Hack squat\nmachine", "3 x 12", "Hack guggológép", "Hak čučanj na mašini", "Hack squat alla macchina", "Hack squat la aparat", "Agachamento hack", "Hack squat makinesi"),
      ex("Leg extension\nmachine", "3 x 15", "Lábnyújtó gép", "Mašina za ekstenziju nogu", "Leg extension", "Aparat extensii picioare", "Cadeira extensora", "Bacak uzatma makinesi"),
      ex("Walking lunge", "3 x 12 per leg", "Sétáló kitörés", "Iskoraci u hodu", "Affondi camminati", "Fandări din mers", "Avanço caminhando", "Yürüyen lunge"),
      ex("Calf raise", "4 x 20", "Vádliemelés", "Podizanje na prste", "Calf raise", "Ridicări pe vârfuri", "Panturrilha em pé", "Baldır kaldırma"),
      ex("Bodyweight\nsquat", "4 x 20", "Testsúlyos guggolás", "Čučanj bez opterećenja", "Squat a corpo libero", "Genuflexiuni fără greutăți", "Agachamento livre", "Vücut ağırlığıyla squat"),
      ex("Bulgarian split\nsquat with chair", "3 x 12 per leg", "Bolgár guggolás széken", "Bugarski čučanj sa stolicom", "Squat bulgaro con sedia", "Genuflexiuni bulgărești cu scaun", "Agachamento búlgaro na cadeira", "Sandalyeyle Bulgar split squat"),
      ex("Step-up", "3 x 12 per leg", "Fellépés", "Penjanje na stepenik", "Step-up", "Urcări pe treaptă", "Subida no step", "Step-up"),
      ex("Wall sit", "3 x 35–45 s", "Falnál ülés", "Stolica uz zid", "Sedia al muro", "Scăunel la perete", "Cadeirinha na parede", "Duvar oturuşu"),
      ex("Calf raise\non step", "4 x 20", "Vádliemelés lépcsőn", "Podizanje na prste na stepeniku", "Calf raise sul gradino", "Ridicări pe vârfuri pe treaptă", "Panturrilha no degrau", "Basamakta baldır kaldırma")]
T4 = [ex("Neutral-grip\nlat pulldown", "4 x 10", "Lehúzás semleges fogással", "Lat povlačenje neutralnim hvatom", "Lat machine presa neutra", "Helcometru priză neutră", "Puxada pegada neutra", "Nötr tutuş lat pulldown"),
      ex("Seated\ncable row", "4 x 12", "Ülő kábeles evezés", "Veslanje na sajli u sedu", "Pulley basso", "Ramat la cablu din șezut", "Remada sentada no cabo", "Oturarak kablo row"),
      ex("One-arm\ndumbbell row", "3 x 12 per side", "Egykezes evezés", "Veslanje jednom rukom", "Rematore con manubrio", "Ramat cu o mână", "Remada unilateral", "Tek kol dambıl row"),
      ex("Alternating\nbiceps curl", "3 x 12", "Váltott bicepszhajlítás", "Naizmenični pregib za biceps", "Curl alternato", "Flexii alternative biceps", "Rosca alternada", "Dönüşümlü biceps curl"),
      ex("Face pull", "3 x 15", "Face pull", "Face pull", "Face pull", "Face pull", "Face pull", "Face pull"),
      ex("Band row", "4 x 15", "Gumiszalagos evezés", "Veslanje sa trakom", "Rematore con elastico", "Ramat cu banda", "Remada com elástico", "Bantla row"),
      ex("Prone arm &\nleg raise", "3 x 15", "Hason kar- és lábemelés", "Podizanje ruku i nogu na stomaku", "Braccia e gambe su da proni", "Ridicări brațe și picioare pe burtă", "Elevação de braços e pernas deitada", "Yüzüstü kol ve bacak kaldırma"),
      ex("One-arm\nbackpack row", "3 x 12 per side", "Egykezes evezés hátizsákkal", "Veslanje rancem jednom rukom", "Rematore con lo zaino", "Ramat cu rucsacul", "Remada unilateral com mochila", "Sırt çantasıyla tek kol row"),
      ex("Band biceps curl", "3 x 15", "Gumiszalagos bicepszhajlítás", "Pregib za biceps sa trakom", "Curl con elastico", "Flexii biceps cu banda", "Rosca com elástico", "Bantla biceps curl"),
      ex("Band reverse fly", "3 x 15", "Gumiszalagos hátsó tárogatás", "Obrnuto razvlačenje sa trakom", "Croci inverse con elastico", "Fluturări inverse cu banda", "Crucifixo inverso com elástico", "Bantla ters fly")]
T5 = [ex("Incline\ndumbbell press", "4 x 10", "Ferde nyomás kézisúlyzóval", "Kosi potisak bučicama", "Panca inclinata con manubri", "Împins înclinat cu gantere", "Supino inclinado com halteres", "İncline dambıl press"),
      ex("Flat\ndumbbell press", "3 x 12", "Fekvenyomás kézisúlyzóval", "Potisak bučicama na ravnoj klupi", "Panca piana con manubri", "Împins cu gantere", "Supino reto com halteres", "Düz dambıl press"),
      ex("Cable\ncrossover", "3 x 15", "Kábeles keresztbehúzás", "Ukrštanje sajli", "Croci ai cavi", "Fluturări la cablu", "Crossover", "Kablo crossover"),
      ex("Rope triceps\nextension", "3 x 12", "Kötélletolás", "Ekstenzija za triceps konopcem", "Pushdown con corda", "Extensii triceps cu frânghia", "Tríceps na corda", "Halat triceps extension"),
      ex("Overhead triceps\nextension", "3 x 12", "Fej feletti tricepsznyújtás", "Ekstenzija za triceps iznad glave", "Estensioni sopra la testa", "Extensii triceps peste cap", "Tríceps francês", "Baş üstü triceps extension"),
      ex("Standard\npush-up", "4 x 12", "Klasszikus fekvőtámasz", "Klasičan sklek", "Piegamenti classici", "Flotări clasice", "Flexão tradicional", "Klasik şınav"),
      ex("Knee push-up", "3 x 15", "Térdelő fekvőtámasz", "Sklek na kolenima", "Piegamenti sulle ginocchia", "Flotări pe genunchi", "Flexão com joelhos", "Dizüstü şınav"),
      ex("Band chest press", "3 x 15", "Gumiszalagos mellnyomás", "Potisak za grudi sa trakom", "Chest press con elastico", "Împins la piept cu banda", "Supino com elástico", "Bantla göğüs press"),
      ex("Chair dips", "3 x 12", "Tolódzkodás széken", "Propadanje na stolici", "Dip sulla sedia", "Flotări la scaun", "Mergulho na cadeira", "Sandalyede dips"),
      ex("Band triceps\nextension", "3 x 15", "Gumiszalagos tricepsznyújtás", "Ekstenzija za triceps sa trakom", "Estensioni tricipiti con elastico", "Extensii triceps cu banda", "Tríceps com elástico", "Bantla triceps extension")]
TIT = {2: ([156, 324, 768, 124], 76, M("GLUTES", "FENÉK", "GLUTEUSI", "GLUTEI", "FESIERI", "GLÚTEOS", "KALÇA"), (461, 523)),
       3: ([227, 307, 625, 112], 70, M("LEGS", "LÁB", "NOGE", "GAMBE", "PICIOARE", "PERNAS", "BACAK"), (428, 490)),
       4: ([134, 324, 812, 123], 64, M("BACK & BICEPS", "HÁT ÉS BICEPSZ", "LEĐA I BICEPS", "SCHIENA E BICIPITI", "SPATE ȘI BICEPS", "COSTAS E BÍCEPS", "SIRT VE PAZI"), (458, 520)),
       5: ([142, 324, 783, 123], 64, M("CHEST & TRICEPS", "MELL ÉS TRICEPSZ", "GRUDI I TRICEPS", "PETTO E TRICIPITI", "PIEPT ȘI TRICEPS", "PEITO E TRÍCEPS", "GÖĞÜS VE ARKA KOL"), (461, 523))}
BAS = {2: ((273, 1544, 814, 1573), M("TRAIN YOUR GLUTES ANYWHERE.", "EDZD A FENEKED BÁRHOL.", "TRENIRAJ GLUTEUSE BILO GDE.", "ALLENA I GLUTEI OVUNQUE.", "ANTRENEAZĂ-ȚI FESIERII ORIUNDE.", "TREINE SEUS GLÚTEOS EM QUALQUER LUGAR.", "KALÇANI HER YERDE ÇALIŞTIR."), "TRAIN YOUR GLUTES ANYWHERE."),
       3: ((218, 1556, 867, 1594), M("SAME GOAL, DIFFERENT EQUIPMENT.", "UGYANAZ A CÉL, MÁS ESZKÖZÖK.", "ISTI CILJ, DRUGAČIJA OPREMA.", "STESSO OBIETTIVO, ATTREZZI DIVERSI.", "ACELAȘI OBIECTIV, ALT ECHIPAMENT.", "MESMO OBJETIVO, EQUIPAMENTO DIFERENTE.", "AYNI HEDEF, FARKLI EKİPMAN."), "SAME GOAL, DIFFERENT EQUIPMENT."),
       5: ((192, 1545, 888, 1578), M("ADAPT THE EQUIPMENT, KEEP YOUR ROUTINE.", "IGAZÍTSD AZ ESZKÖZT, TARTSD A RUTINT.", "PRILAGODI OPREMU, ZADRŽI RUTINU.", "ADATTA GLI ATTREZZI, MANTIENI LA ROUTINE.", "ADAPTEAZĂ ECHIPAMENTUL, PĂSTREAZĂ RUTINA.", "ADAPTE O EQUIPAMENTO, MANTENHA A ROTINA.", "EKİPMANI UYARLA, RUTİNİNİ KORU."), "ADAPT THE EQUIPMENT, KEEP YOUR ROUTINE.")}
for n, items in {2: T2, 3: T3, 4: T4, 5: T5}.items():
    tb, tc, tt, rg = TIT[n]
    ze = entetes(n, tb, tc, tt, rg)
    zc, t = jour(n, items)
    t.update({"titre": tt, "gym": PIL_GYM, "home": PIL_HOME})
    zb = []
    if n in BAS:
        box, tx, her = BAS[n]
        zb = [bas("bas", box, tx, her)]; t["bas"] = tx
    S[n] = {"zones": ze + zc + zb, "t": t}
S[1]["t"] = {"gym": M("GYM", "EDZŐTEREM", "TERETANA", "PALESTRA", "SALĂ", "ACADEMIA", "SALON"), "home": M("HOME", "OTTHON", "KUĆA", "CASA", "ACASĂ", "CASA", "EV"),
             "bas": M("YOUR GOAL, TWO WAYS TO TRAIN.", "EGY CÉL, KÉTFÉLE EDZÉS.", "JEDAN CILJ, DVA NAČINA TRENINGA.", "UN OBIETTIVO, DUE MODI DI ALLENARSI.", "UN OBIECTIV, DOUĂ MODURI DE ANTRENAMENT.", "UM OBJETIVO, DOIS JEITOS DE TREINAR.", "TEK HEDEF, İKİ ANTRENMAN YOLU.")}

if __name__ == "__main__" and "--essai" in __import__("sys").argv:
    ordre = [1, 2, 3, 4, 5]
else:
    exec(open("outils/fg013-calyra.py").read())
    ordre = [1, 2, 3, 6, 4, 5]

fg1 = json.load(open("posts/fg-001.json"))
CARTE = {l: fg1["slides"][5][l]["carte"] for l in L}
slides = []
for n in ordre:
    s = S[n]
    o = {"image": img(n), "zones": s["zones"]}
    for l in L:
        o[l] = {k: v[l] for k, v in s["t"].items()}
        if any(z["type"] == "calyra" for z in s["zones"]): o[l]["carte"] = CARTE[l]
    slides.append(o)
man = json.load(open("sources/manifeste.json"))
m = next((p for p in man["posts"] if SRC in p["url"]), {})
mus = m.get("musique") or {}
post = {
 "id": "fg-013", "format": "remake",
 "source": {"url": URL, "vues": m.get("vues", 73000), "publie_le": m.get("publie_le", "2026-10-13"), "accroche": "GYM / HOME · your goal, two ways to train"},
 "titre": M("gym or home: the same workout, two ways", "edzőterem vagy otthon: ugyanaz az edzés, kétféleképpen", "teretana ili kuća: isti trening, na dva načina", "palestra o casa: lo stesso allenamento, in due modi", "sală sau acasă: același antrenament, în două feluri", "academia ou casa: o mesmo treino, de dois jeitos", "salon ya da ev: aynı antrenman, iki şekilde"),
 "legendes": M("save it for your next session, wherever you train 💜\n\n#homeworkout #gymworkout #fitgirl #gymtok #workoutplan",
               "mentsd el a következő edzésedhez, bárhol is edzel 💜\n\n#otthoniedzés #edzőterem #fitness #fitlány #edzésterv",
               "sačuvaj za sledeći trening, gde god da treniraš 💜\n\n#treningkodkuce #teretana #fitness #fitgirl #trening",
               "salvalo per il prossimo allenamento, ovunque ti alleni 💜\n\n#allenamentoacasa #palestra #fitness #gymgirl #schedaallenamento",
               "salvează pentru următorul antrenament, oriunde te antrenezi 💜\n\n#antrenamentacasa #sala #fitness #gymgirl #antrenament",
               "salva pro próximo treino, onde quer que você treine 💜\n\n#treinoemcasa #academia #fitness #treinofeminino #treino",
               "nerede antrenman yaparsan yap, bir sonraki seansın için kaydet 💜\n\n#evdeantrenman #spor #fitness #gymgirl #antrenmanplanı"),
 "musique": {"titre": mus.get("titre", ""), "url": f"https://www.tiktok.com/music/son-{mus['id']}" if mus.get("id") else ""},
 "notes": "Son post « GYM / HOME » (73 k vues, 13/10) : sa couverture et quatre planches (fessiers, jambes, dos et biceps, pectoraux et triceps), chaque fois cinq exercices en salle et cinq à la maison sur ses cartes lavande. Ses slides en 4:5 mises en 9:16 sans IA (`npm run reprendre -- 7696276082135239967 --etendre`) ; ses noms d’exercices (Noto Serif étroit) et ses séries (Oswald) relevés sur ses cartes, effacés au masque de leur couleur et réécrits dans les 7 langues ; ses titres blancs (Playfair Display) effacés dans leurs pastilles prune. Sa slide Gymeo (sa dernière) devient la slide Calyra en 4e sur 6 : la vraie capture de l’appli à la place de ses deux téléphones, son logo, son bouton et sa phrase d’appli effacés, ses six cases réécrites sur les repas, le témoignage « tracking my plates with the Calyra app ».",
 "images": {img(n): {"source": "@fitgirlglowup", "url": URL, "slide": n} for n in ordre},
 "slides": slides,
}
json.dump(post, open("posts/fg-013.json", "w"), ensure_ascii=False, indent=1, default=lambda o: o.item())
print("fg-013 écrit :", len(slides), "slides")
