# fg-012 : son planning de la semaine (@fitgirlglowup, 7699290860466310431, 22/10, 159 k vues).
# Écrit posts/fg-012.json (python3 outils/fg012.py, depuis pods/fitgirl), puis `npm run rendu -- fg-012`.
# Ses slides en 4:5 mises en 9:16 sans IA (`npm run reprendre -- 7699290860466310431 --etendre`).
# Ses légendes (le nom de l'exercice, puis ses séries en couleur) sont relevées ici sur SES slides (fond uni),
# effacées au masque de leur couleur et réécrites en Oswald, à sa taille, sur sa ligne de base.
# Sa slide Gymeo (6) devient la slide Calyra au milieu : la vraie capture à la place de son téléphone, son logo,
# son bouton et « FREE TO DOWNLOAD » effacés, ses quatre rubriques réécrites, le témoignage au milieu.
import json
import numpy as np
from PIL import Image, ImageFont
from scipy import ndimage

SRC = "7699290860466310431"; URL = f"https://www.tiktok.com/@fitgirlglowup/photo/{SRC}"
L = ['en', 'hu', 'sr', 'it', 'ro', 'pt-BR', 'tr']
img = lambda n: f"images/siennes/{SRC}/{n}.jpg"
F = {"oswald": "polices/Oswald-600.ttf", "oswaldGras": "polices/Oswald-700.ttf", "cond": "polices/RobotoCondensed-700.ttf", "barlow": "polices/BarlowCondensed-Black.ttf", "barlowGras": "polices/BarlowCondensed-ExtraBold.ttf",
     "notes": "polices/DMSans-400.ttf", "montMoyen": "polices/Montserrat-Medium.ttf", "notesGras": "polices/DMSans-700.ttf"}
RIEN = [0, 0, 2, 2]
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
def tailles(p, textes, base, l, esp=0.0):
    return {k: round(min(base, 100 * l / max(largeur(p, x, esp) for x in v.replace("*", "").split("\n"))), 1) for k, v in textes.items()}

def ligne(id, p, couleur, textes, her, top, bottom, x0, x1, efface=None, masque=None, esp=0.0, lignes=1, pas=1.15, **k):
    s, base = cale(p, her, top, bottom)
    z = {"id": id, "type": "texte", "police": p, "couleur": couleur, "lignes": lignes, "taille": round(s, 1),
         "tailles": tailles(p, textes, s, x1 - x0, esp), "vertical": "haut",
         "box": [int(x0), int(round(base - s * cap(p))), int(x1 - x0), int(round(s * (1.35 + (lignes - 1) * pas)))]}
    if lignes > 1: z["pas"] = pas
    if esp: z["espacement"] = esp
    z.update(k)
    z["masque"] = masque or couleur
    z["efface"] = efface or RIEN
    return z

# ---------- ses légendes, relevées ----------
def releve(n):
    a = np.asarray(Image.open(img(n)).convert("RGB")).astype(int)
    bg = np.median(np.concatenate([a[300:1700, 5:15].reshape(-1, 3), a[300:1700, -15:-5].reshape(-1, 3)]), 0)
    M = np.abs(a - bg).sum(-1) > 110
    M[:560] = False; M[1750:] = False
    D = ndimage.binary_dilation(M, structure=np.ones((3, 11)))
    lab, _ = ndimage.label(D)
    mots = []
    for i, sl in enumerate(ndimage.find_objects(lab)):
        h = sl[0].stop - sl[0].start; w = sl[1].stop - sl[1].start
        m = M[sl] & (lab[sl] == i + 1)
        if 18 <= h <= 46 and w >= 12 and m.sum() > 60:
            yy, xx = np.nonzero(m)
            col = np.median(a[sl][m], 0)
            mots.append([sl[1].start + xx.min(), sl[0].start + yy.min(), sl[1].start + xx.max(), sl[0].start + yy.max(), col])
    # mots → lignes (même hauteur, écart < 40 px)
    mots.sort(key=lambda o: o[1])
    rangs = []
    for o in mots:
        for r in rangs:
            if abs(r[0][1] - o[1]) < 8: r.append(o); break
        else: rangs.append([o])
    lignes_ = []
    for r in rangs:
        r.sort(key=lambda o: o[0])
        cur = None
        for o in r:
            if cur and o[0] - cur[2] < 40:
                cur[2] = max(cur[2], o[2]); cur[1] = min(cur[1], o[1]); cur[3] = max(cur[3], o[3]); cur[5].append(o[4])
            else:
                cur = [o[0], o[1], o[2], o[3], None, [o[4]]]; lignes_.append(cur)
    for l in lignes_: l[4] = np.median(np.array(l[5]), 0); del l[5]
    # lignes → légendes (l'une sous l'autre, écart < 15 px, centres proches)
    lignes_.sort(key=lambda l: l[1])
    leg = []
    for l in lignes_:
        cx = (l[0] + l[2]) / 2
        for g in leg:
            d = g[-1]
            if 0 <= l[1] - d[3] < 22 and abs((d[0] + d[2]) / 2 - cx) < 60: g.append(l); break
        else: leg.append([l])
    leg = [g for g in leg if len(g) >= 2]
    leg.sort(key=lambda g: (g[0][1] // 60, g[0][0]))
    return leg

hexa = lambda c: "#%02X%02X%02X" % tuple(int(v) for v in c)

def legendes(n, her, trad, cols):
    """her : [(lignes du nom, lignes des séries)] ; trad[langue] : [(nom, séries)] (\\n pour deux lignes)."""
    leg = releve(n)
    assert len(leg) == len(her), (n, len(leg), [[l[:4] for l in g] for g in leg])
    zs = []
    centres = [((min(l[0] for l in g) + max(l[2] for l in g)) / 2, g[0][1]) for g in leg]
    for i, g in enumerate(leg):
        nomL, serL = her[i]
        assert len(g) == len(nomL) + len(serL), (n, i, nomL, [l[:4] for l in g])
        cn = hexa(np.median(np.array([l[4] for l in g[:len(nomL)]]), 0))
        cs = hexa(np.median(np.array([l[4] for l in g[len(nomL):]]), 0))
        cx = (min(l[0] for l in g) + max(l[2] for l in g)) / 2
        voisins = [abs(c - cx) for j, (c, y) in enumerate(centres) if j != i and abs(y - g[0][1]) < 60]
        half = min([cols / 2 - 8] + [v / 2 - 10 for v in voisins])
        x0, x1 = max(14, cx - half), min(1066, cx + half)
        if x1 - x0 < 2 * half: half = min(cx - 14, 1066 - cx); x0, x1 = cx - half, cx + half
        y0 = g[0][1]; y1 = g[-1][3]
        # le nom : sa première ligne donne sa taille et sa base ; une langue sur deux lignes garde son interligne
        l0 = g[0]
        pasN = (g[1][1] - g[0][1]) if len(nomL) > 1 else 37
        s, _ = cale("oswald", nomL[0], l0[1], l0[3] + 1)
        zs.append(ligne(f"n{i}", "oswald", cn, {l: trad[l][i][0] for l in L}, nomL[0], l0[1], l0[3] + 1, x0, x1,
                        lignes=len(nomL), pas=round(pasN / s, 3), efface=[int(min(l[0] for l in g[:len(nomL)])) - 8, int(y0) - 6, int(max(l[2] for l in g[:len(nomL)]) - min(l[0] for l in g[:len(nomL)])) + 16, int(g[len(nomL) - 1][3] - y0) + 12]))
        l1 = g[len(nomL)]
        pasS = (g[len(nomL) + 1][1] - l1[1]) if len(serL) > 1 else 36
        s2, _ = cale("oswald", serL[0], l1[1], l1[3] + 1)
        zs.append(ligne(f"r{i}", "oswald", cs, {l: trad[l][i][1] for l in L}, serL[0], l1[1], l1[3] + 1, x0, x1,
                        lignes=len(serL), pas=round(pasS / s2, 3), efface=[int(min(l[0] for l in g[len(nomL):])) - 8, int(l1[1]) - 6, int(max(l[2] for l in g[len(nomL):]) - min(l[0] for l in g[len(nomL):])) + 16, int(y1 - l1[1]) + 12]))
    return zs

# ---------- ses exercices et ses séries, dans les 7 langues ----------
EX = {
 "SQUAT": ("GUGGOLÁS", "ČUČANJ", "SQUAT", "GENUFLEXIUNI", "AGACHAMENTO", "SQUAT"),
 "PUSH-UP": ("FEKVŐTÁMASZ", "SKLEK", "PIEGAMENTI", "FLOTĂRI", "FLEXÃO", "ŞINAV"),
 "ALTERNATING LUNGE": ("VÁLTOTT KITÖRÉS", "NAIZMENIČNI ISKORAK", "AFFONDI ALTERNATI", "FANDĂRI ALTERNATIVE", "AVANÇO ALTERNADO", "DÖNÜŞÜMLÜ LUNGE"),
 "JUMPING JACKS": ("TERPESZUGRÁS", "SKOKOVI", "JUMPING JACK", "JUMPING JACKS", "POLICHINELO", "JUMPING JACK"),
 "GLUTE BRIDGE": ("CSÍPŐEMELÉS", "MOST ZA GLUTEUS", "PONTE GLUTEI", "PODUL FESIER", "ELEVAÇÃO PÉLVICA", "KALÇA KÖPRÜSÜ"),
 "PLANK": ("PLANK", "PLANK", "PLANK", "PLANK", "PRANCHA", "PLANK"),
 "STANDARD CRUNCH": ("HASPRÉS", "KRANČ", "CRUNCH", "ABDOMENE CLASICE", "ABDOMINAL TRADICIONAL", "MEKİK"),
 "BICYCLE CRUNCH": ("BICIKLIS HASPRÉS", "BICIKL KRANČ", "CRUNCH BICICLETTA", "ABDOMENE BICICLETĂ", "ABDOMINAL BICICLETA", "BİSİKLET MEKİK"),
 "SUMO SQUAT": ("SZUMÓ GUGGOLÁS", "SUMO ČUČANJ", "SQUAT SUMO", "GENUFLEXIUNI SUMO", "AGACHAMENTO SUMÔ", "SUMO SQUAT"),
 "JUMP SQUAT": ("UGRÓ GUGGOLÁS", "ČUČANJ SA SKOKOM", "JUMP SQUAT", "GENUFLEXIUNI SĂRITE", "AGACHAMENTO SALTADO", "SIÇRAMALI SQUAT"),
 "SINGLE-LEG DEADLIFT": ("EGYLÁBAS FELHÚZÁS", "MRTVO DIZANJE NA 1 NOZI", "STACCO SU 1 GAMBA", "ÎNDREPTĂRI PE 1 PICIOR", "STIFF UNILATERAL", "TEK BACAK DEADLIFT"),
 "SIDE LEG RAISE": ("OLDALSÓ LÁBEMELÉS", "BOČNO PODIZANJE NOGE", "SLANCI LATERALI", "RIDICĂRI LATERALE", "ELEVAÇÃO LATERAL", "YANA BACAK KALDIRMA"),
 "SINGLE-LEG\nGLUTE BRIDGE": ("EGYLÁBAS\nCSÍPŐEMELÉS", "MOST ZA GLUTEUS\nNA 1 NOZI", "PONTE GLUTEI\nSU 1 GAMBA", "PODUL FESIER\nPE UN PICIOR", "ELEVAÇÃO PÉLVICA\nUNILATERAL", "TEK BACAK\nKALÇA KÖPRÜSÜ"),
 "CALF RAISE": ("VÁDLIEMELÉS", "PODIZANJE NA PRSTE", "CALF RAISE", "RIDICĂRI PE VÂRFURI", "PANTURRILHA", "BALDIR KALDIRMA"),
 "LEG RAISE": ("LÁBEMELÉS", "PODIZANJE NOGU", "SOLLEVAMENTO GAMBE", "RIDICĂRI PICIOARE", "ELEVAÇÃO DE PERNAS", "BACAK KALDIRMA"),
 "SIDE PLANK": ("OLDALSÓ PLANK", "BOČNI PLANK", "PLANK LATERALE", "PLANK LATERAL", "PRANCHA LATERAL", "YAN PLANK"),
 "BENCH TRICEP DIP": ("TOLÓDZKODÁS PADON", "PROPADANJE NA KLUPI", "DIP SU PANCA", "FLOTĂRI LA BANCĂ", "TRÍCEPS NO BANCO", "BENCH DIP"),
 "SUPERMAN": ("SZUPERMEN", "SUPERMAN", "SUPERMAN", "SUPERMAN", "SUPER-HOMEM", "SÜPERMEN"),
 "PLANK SHOULDER TAP": ("PLANK VÁLLÉRINTÉSSEL", "PLANK SA DODIROM RAMENA", "PLANK CON TOCCO SPALLA", "PLANK CU ATINGERE UMĂR", "PRANCHA COM TOQUE NO OMBRO", "OMUZ DOKUNMALI PLANK"),
 "MOUNTAIN CLIMBER": ("HEGYMÁSZÓ", "PLANINAR", "SCALATORE", "ALPINISTUL", "ESCALADOR", "DAĞCI"),
 "BURPEE": ("BURPEE", "BERPI", "BURPEE", "BURPEE", "BURPEE", "BURPEE"),
 "ROWING CRUNCH": ("EVEZŐS HASPRÉS", "VESLAČKI KRANČ", "CRUNCH VOGATORE", "ABDOMENE VÂSLAȘ", "ABDOMINAL REMADOR", "KÜREK MEKİK"),
 "FRONT PLANK": ("ALKAR PLANK", "PREDNJI PLANK", "PLANK FRONTALE", "PLANK FRONTAL", "PRANCHA FRONTAL", "ÖN PLANK"),
 "RUNNING IN PLACE": ("HELYBEN FUTÁS", "TRČANJE U MESTU", "CORSA SUL POSTO", "ALERGARE PE LOC", "CORRIDA PARADA", "YERİNDE KOŞU"),
 "REVERSE LUNGE": ("HÁTRAFELÉ KITÖRÉS", "ISKORAK UNAZAD", "AFFONDO INDIETRO", "FANDARE ÎNAPOI", "AVANÇO REVERSO", "GERİ LUNGE"),
 "WALL SIT": ("FALNÁL ÜLÉS", "STOLICA UZ ZID", "SEDIA AL MURO", "SCAUNEL LA PERETE", "CADEIRINHA", "DUVAR OTURUŞU"),
 "LOWER AB RAISE": ("ALHASI LÁBEMELÉS", "DONJI TRBUŠNJACI", "ADDOMINALI BASSI", "ABDOMEN INFERIOR", "ABDÔMEN INFERIOR", "ALT KARIN KALDIRMA"),
 "OBLIQUE CRUNCH": ("FERDE HASPRÉS", "KOSI KRANČ", "CRUNCH OBLIQUO", "ABDOMENE OBLICE", "ABDOMINAL OBLÍQUO", "YAN MEKİK"),
 "HIGH KNEES": ("TÉRDEMELÉS", "VISOKA KOLENA", "GINOCCHIA ALTE", "GENUNCHI SUS", "JOELHO ALTO", "DİZ ÇEKME"),
 "NECK STRETCH": ("NYAKNYÚJTÁS", "ISTEZANJE VRATA", "ALLUNGAMENTO COLLO", "ÎNTINDERE GÂT", "ALONGAR O PESCOÇO", "BOYUN ESNETME"),
 "SHOULDER STRETCH": ("VÁLLNYÚJTÁS", "ISTEZANJE RAMENA", "ALLUNGAMENTO SPALLE", "ÎNTINDERE UMERI", "ALONGAR O OMBRO", "OMUZ ESNETME"),
 "BACK STRETCH": ("HÁTNYÚJTÁS", "ISTEZANJE LEĐA", "ALLUNGAMENTO SCHIENA", "ÎNTINDERE SPATE", "ALONGAR AS COSTAS", "SIRT ESNETME"),
 "QUAD STRETCH": ("COMBNYÚJTÁS", "ISTEZANJE KVADRICEPSA", "ALLUNGAMENTO QUADRICIPITI", "ÎNTINDERE CVADRICEPȘI", "ALONGAR O QUADRÍCEPS", "ÖN BACAK ESNETME"),
 "HAMSTRING STRETCH": ("HÁTSÓ COMB NYÚJTÁS", "ISTEZANJE ZADNJE LOŽE", "ALLUNGAMENTO FEMORALI", "ÎNTINDERE FEMURALI", "ALONGAR O POSTERIOR", "ARKA BACAK ESNETME"),
 "GLUTE STRETCH": ("FARIZOM NYÚJTÁS", "ISTEZANJE GLUTEUSA", "ALLUNGAMENTO GLUTEI", "ÎNTINDERE FESIERI", "ALONGAR O GLÚTEO", "KALÇA ESNETME"),
 "GENTLE PLANK": ("KÖNNYŰ PLANK", "LAGANI PLANK", "PLANK LEGGERO", "PLANK UȘOR", "PRANCHA LEVE", "HAFİF PLANK"),
 "DEEP BREATHING": ("MÉLY LÉGZÉS", "DUBOKO DISANJE", "RESPIRAZIONE PROFONDA", "RESPIRAȚIE PROFUNDĂ", "RESPIRAÇÃO PROFUNDA", "DERİN NEFES"),
}
MOTS = {  # ses mots dans les séries
 "PER LEG": ("LÁBANKÉNT", "PO NOZI", "PER GAMBA", "PE PICIOR", "POR PERNA", "BACAK BAŞINA"),
 "PER SIDE": ("OLDALANKÉNT", "PO STRANI", "PER LATO", "PE PARTE", "POR LADO", "TARAF BAŞINA"),
 "SEC": ("MP", "SEK", "SEC", "SEC", "SEG", "SN"),
 "MIN": ("PERC", "MIN", "MIN", "MIN", "MIN", "DK"),
}
def tr_ex(nom, l):
    if l == 'en': return nom
    return EX[nom][L.index(l) - 1]
def tr_ser(s, l):
    if l == 'en': return s
    i = L.index(l) - 1
    out = s
    for k in ("PER LEG", "PER SIDE", "SEC", "MIN"):
        for v, w in ((k, MOTS[k][i]), (k.lower(), MOTS[k][i].lower())):
            out = out.replace(v, w)
    return out

def jour(n, items, cols):
    """items : [(numéro, nom anglais, séries anglaises, lignes de son nom, lignes de ses séries)]"""
    her = [(nl, sl) for (_, _, _, nl, sl) in items]
    trad = {l: [(f"{k}. " + tr_ex(nom, l).replace("\n", "\n"), tr_ser(ser, l)) for (k, nom, ser, _, _) in items] for l in L}
    # son nom sur deux lignes : le numéro reste devant sa première ligne
    return legendes(n, her, trad, cols), trad

def item(k, nom, ser, nl=None, sl=None):
    return (k, nom, ser, nl or [f"{k}. {nom}"], sl or [ser])

JOURS = {
 1: ("MONDAY", "FULL BODY + ABS", 360, [item(1, "SQUAT", "3×15"), item(2, "PUSH-UP", "3×10–15"), item(3, "ALTERNATING LUNGE", "3×12 PER LEG"), item(4, "JUMPING JACKS", "3×40 SEC"), item(5, "GLUTE BRIDGE", "3×20"), item(6, "PLANK", "3×30–45 SEC"), item(7, "STANDARD CRUNCH", "3×20"), item(8, "BICYCLE CRUNCH", "3×20")]),
 2: ("TUESDAY", "LEGS & GLUTES + ABS", 266, [item(1, "SUMO SQUAT", "3×15"), item(2, "JUMP SQUAT", "3×12"), item(3, "SINGLE-LEG DEADLIFT", "3×12 PER LEG"), item(4, "SIDE LEG RAISE", "3×15 PER SIDE"),
     item(5, "SINGLE-LEG\nGLUTE BRIDGE", "3×12 PER LEG", ["5. SINGLE-LEG", "GLUTE BRIDGE"]), item(6, "CALF RAISE", "3×25"), item(7, "LEG RAISE", "3×15"), item(8, "SIDE PLANK", "3×30 SEC\nPER SIDE", None, ["3×30 SEC", "PER SIDE"])]),
 3: ("WEDNESDAY", "ARMS, CHEST & CORE + ABS", 360, [item(1, "PUSH-UP", "3×10–15"), item(2, "BENCH TRICEP DIP", "3×15"), item(3, "SUPERMAN", "3×15"), item(4, "PLANK SHOULDER TAP", "3×20"), item(5, "MOUNTAIN CLIMBER", "3×30 SEC"), item(6, "BURPEE", "3×10"), item(7, "ROWING CRUNCH", "3×15"), item(8, "FRONT PLANK", "3×45 SEC")]),
 4: ("THURSDAY", "CARDIO + FULL BODY", 360, [item(1, "RUNNING IN PLACE", "3×1 MIN"), item(2, "JUMPING JACKS", "3×45 SEC"), item(3, "SQUAT", "3×20"), item(4, "ALTERNATING LUNGE", "3×12 PER LEG"), item(5, "PUSH-UP", "3×10"), item(6, "BURPEE", "3×10"), item(7, "BICYCLE CRUNCH", "3×20"), item(8, "PLANK", "3×30–45 SEC")]),
 5: ("FRIDAY", "LEGS, GLUTES + ABS", 266, [item(1, "SUMO SQUAT", "3×20"), item(2, "REVERSE LUNGE", "3×12 PER LEG"), item(3, "GLUTE BRIDGE", "3×20"), item(4, "CALF RAISE", "3×25"), item(5, "WALL SIT", "3×40 SEC"), item(6, "LOWER AB RAISE", "3×20"), item(7, "OBLIQUE CRUNCH", "3×20"), item(8, "SIDE PLANK", "3×30 SEC PER SIDE")]),
 7: ("SUNDAY", "STRETCHING & RECOVERY", 360, [item(1, "NECK STRETCH", "30 sec"), item(2, "SHOULDER STRETCH", "30 sec"), item(3, "BACK STRETCH", "30 sec"), item(4, "QUAD STRETCH", "30 sec per leg"), item(5, "HAMSTRING STRETCH", "30 sec per leg"), item(6, "GLUTE STRETCH", "30 sec per side"), item(7, "GENTLE PLANK", "3×20 sec"), item(8, "DEEP BREATHING", "5 min")]),
 8: ("SATURDAY", "HIIT FAT BURN", 360, [item(1, "BURPEE", "3×10"), item(2, "JUMPING JACKS", "3×45 SEC"), item(3, "RUNNING IN PLACE", "3×1 MIN"), item(4, "HIGH KNEES", "3×1 MIN"), item(5, "JUMP SQUAT", "3×12"), item(6, "PUSH-UP", "3×10"), item(7, "BICYCLE CRUNCH", "3×20"), item(8, "PLANK", "3×1 MIN")]),
}
JOUR_T = {
 "MONDAY": ("HÉTFŐ", "PONEDELJAK", "LUNEDÌ", "LUNI", "SEGUNDA", "PAZARTESİ"),
 "TUESDAY": ("KEDD", "UTORAK", "MARTEDÌ", "MARȚI", "TERÇA", "SALI"),
 "WEDNESDAY": ("SZERDA", "SREDA", "MERCOLEDÌ", "MIERCURI", "QUARTA", "ÇARŞAMBA"),
 "THURSDAY": ("CSÜTÖRTÖK", "ČETVRTAK", "GIOVEDÌ", "JOI", "QUINTA", "PERŞEMBE"),
 "FRIDAY": ("PÉNTEK", "PETAK", "VENERDÌ", "VINERI", "SEXTA", "CUMA"),
 "SATURDAY": ("SZOMBAT", "SUBOTA", "SABATO", "SÂMBĂTĂ", "SÁBADO", "CUMARTESİ"),
 "SUNDAY": ("VASÁRNAP", "NEDELJA", "DOMENICA", "DUMINICĂ", "DOMINGO", "PAZAR"),
}
SOUS_T = {
 "FULL BODY + ABS": ("TELJES TEST + HAS", "CELO TELO + STOMAK", "TOTAL BODY + ADDOME", "TOT CORPUL + ABDOMEN", "CORPO TODO + ABDÔMEN", "TÜM VÜCUT + KARIN"),
 "LEGS & GLUTES + ABS": ("LÁB ÉS FENÉK + HAS", "NOGE I GLUTEUSI + STOMAK", "GAMBE E GLUTEI + ADDOME", "PICIOARE ȘI FESIERI + ABDOMEN", "PERNAS E GLÚTEOS + ABDÔMEN", "BACAK VE KALÇA + KARIN"),
 "ARMS, CHEST & CORE + ABS": ("KAR, MELL ÉS TÖRZS + HAS", "RUKE, GRUDI I TRUP + STOMAK", "BRACCIA, PETTO E CORE + ADDOME", "BRAȚE, PIEPT ȘI CORE + ABDOMEN", "BRAÇOS, PEITO E CORE + ABDÔMEN", "KOL, GÖĞÜS VE CORE + KARIN"),
 "CARDIO + FULL BODY": ("KARDIÓ + TELJES TEST", "KARDIO + CELO TELO", "CARDIO + TOTAL BODY", "CARDIO + TOT CORPUL", "CARDIO + CORPO TODO", "KARDİYO + TÜM VÜCUT"),
 "LEGS, GLUTES + ABS": ("LÁB, FENÉK + HAS", "NOGE, GLUTEUSI + STOMAK", "GAMBE, GLUTEI + ADDOME", "PICIOARE, FESIERI + ABDOMEN", "PERNAS, GLÚTEOS + ABDÔMEN", "BACAK, KALÇA + KARIN"),
 "STRETCHING & RECOVERY": ("NYÚJTÁS ÉS REGENERÁLÓDÁS", "ISTEZANJE I OPORAVAK", "STRETCHING E RECUPERO", "STRETCHING ȘI RECUPERARE", "ALONGAMENTO E RECUPERAÇÃO", "ESNEME VE TOPARLANMA"),
 "HIIT FAT BURN": ("HIIT ZSÍRÉGETŐ", "HIIT ZA SAGOREVANJE", "HIIT BRUCIA GRASSI", "HIIT PENTRU ARDERE", "HIIT QUEIMA DE GORDURA", "HIIT YAĞ YAKIMI"),
}
def tl(d, k): return {'en': k, **{l: d[k][i] for i, l in enumerate(L[1:])}}

# ---------- leur en-tête : relevé (son titre et son sous-titre, sur son fond uni) ----------
def en_tete(n, titre, sous):
    a = np.asarray(Image.open(img(n)).convert("RGB")).astype(int)
    bg = np.median(a[300:1700, 5:15].reshape(-1, 3), 0)
    M = np.abs(a - bg).sum(-1) > 110
    rows = np.nonzero(M[220:545, 60:1020].sum(1) > 3)[0] + 220
    # deux blocs : son titre (grand), son sous-titre, puis son trait
    blocs = []
    for y in rows:
        if blocs and y - blocs[-1][1] <= 3: blocs[-1][1] = y
        else: blocs.append([y, y])
    blocs = [b for b in blocs if b[1] - b[0] >= 12]
    BAS = {1: 514, 2: 535, 3: 517, 4: 519, 5: 528, 7: 492, 8: 526}  # le haut de son trait souligné, relevé
    t, s = blocs[0], blocs[1]
    s = [s[0], min(s[1], s[0] + 60, BAS[n] - 4)]
    def bornes(b):
        cs = np.nonzero(M[b[0]:min(b[1], b[0] + 12) + 1, :].sum(0))[0]
        sub = M[b[0]:b[1] + 1]; col = np.median(a[b[0]:b[1] + 1][sub], 0)
        return int(cs.min()), int(cs.max()), hexa(col)
    tx0, tx1, tc = bornes(t); sx0, sx1, sc = bornes(s)
    zt = ligne("titre", "oswaldGras", tc, tl(JOUR_T, titre), titre, t[0], t[1] + 1, 40, 1040, esp=-0.05, trait=0.012)
    # une cédille ou une virgule sous son titre (ÇARŞAMBA, MARȚI) : le titre un peu plus petit, sa base remonte au-dessus du sous-titre
    for l, v in tl(JOUR_T, titre).items():
        if any(c in v for c in "ȚȘ"): zt["tailles"][l] = round(zt["tailles"][l] * 0.7, 1)
        elif any(c in v for c in "ÇŞ"): zt["tailles"][l] = round(zt["tailles"][l] * 0.8, 1)
    zs = ligne("sous", "oswald", sc, tl(SOUS_T, sous), sous, s[0], s[1] + 1, 40, 1040)
    # son titre et son sous-titre effacés ensemble sur son fond lissé, jusqu'au-dessus de son trait (les têtes restent dessous)
    x0 = max(20, min(tx0, sx0) - 24); x1 = min(1060, max(tx1, sx1) + 24)
    fond = {"id": "entete_fond", "type": "efface", "lisse": True, "box": [int(x0), int(t[0] - 14), int(x1 - x0), int(BAS[n] - 2 - (t[0] - 14))]}
    return [fond, zt, zs], {"titre": tl(JOUR_T, titre), "sous": tl(SOUS_T, sous)}

S = {}
for n, (titre, sous, cols, items) in JOURS.items():
    ze, te = en_tete(n, titre, sous)
    zl, trad = jour(n, items, cols)
    t = dict(te)
    for i in range(len(items)):
        t[f"n{i}"] = {l: trad[l][i][0] for l in L}
        t[f"r{i}"] = {l: trad[l][i][1] for l in L}
    S[n] = {"zones": ze + zl, "t": t}

# ---------- slide 6 : la slide Calyra (sa slide Gymeo) ----------
NB = " "
T1 = {'en': "TRAINING IS ONE HALF", 'hu': "AZ EDZÉS AZ EGYIK FELE", 'sr': "TRENING JE JEDNA POLOVINA", 'it': "L’ALLENAMENTO È METÀ", 'ro': "ANTRENAMENTUL E JUMĂTATE", 'pt-BR': "O TREINO É METADE", 'tr': "ANTRENMAN İŞİN YARISI"}
T2 = {'en': "FOOD IS THE OTHER", 'hu': "A MÁSIK FELE AZ ÉTEL", 'sr': "HRANA JE DRUGA", 'it': "L’ALTRA METÀ È IL CIBO", 'ro': "MÂNCAREA E RESTUL", 'pt-BR': "A OUTRA METADE É A COMIDA", 'tr': "DİĞER YARISI YEMEK"}
BANDE = {'en': "CALORIES · PROTEIN · CARBS · FAT", 'hu': "KALÓRIA · FEHÉRJE · SZÉNHIDRÁT · ZSÍR", 'sr': "KALORIJE · PROTEINI · UGLJENI HIDRATI · MASTI", 'it': "CALORIE · PROTEINE · CARBOIDRATI · GRASSI", 'ro': "CALORII · PROTEINE · CARBOHIDRAȚI · GRĂSIMI", 'pt-BR': "CALORIAS · PROTEÍNA · CARBOIDRATOS · GORDURA", 'tr': "KALORİ · PROTEİN · KARBONHİDRAT · YAĞ"}
LARG = [(48, 302), (798, 1030), (43, 305), (796, 1054)]  # ses rubriques, titre et phrases
RUB = [  # (son titre, sa boîte de titre, ses deux lignes, nos titres, nos phrases)
 ("EXERCISE GUIDES", (50, 300, 750, 785), (790, 846), {'en': "MEAL LOG", 'hu': "ÉTKEZÉSI NAPLÓ", 'sr': "DNEVNIK OBROKA", 'it': "DIARIO PASTI", 'ro': "JURNAL DE MESE", 'pt-BR': "DIÁRIO DE REFEIÇÕES", 'tr': "ÖĞÜN GÜNLÜĞÜ"},
  {'en': "What I ate,\nday by day.", 'hu': "Mit ettem,\nnapról napra.", 'sr': "Šta sam jela,\ndan po dan.", 'it': "Cosa ho mangiato,\ngiorno per giorno.", 'ro': "Ce am mâncat,\nzi de zi.", 'pt-BR': "O que comi,\ndia a dia.", 'tr': "Gün gün\nne yediğim."}),
 ("LOG YOUR SETS", (800, 1028, 750, 785), (795, 850), {'en': "MACROS", 'hu': "MAKRÓK", 'sr': "MAKROI", 'it': "MACRO", 'ro': "MACRO", 'pt-BR': "MACROS", 'tr': "MAKROLAR"},
  {'en': "Protein, carbs\nand fat.", 'hu': "Fehérje, zsír\nés szénhidrát.", 'sr': "Proteini, masti\ni ugljeni hidrati.", 'it': "Proteine, grassi\ne carboidrati.", 'ro': "Proteine, grăsimi\nși carbohidrați.", 'pt-BR': "Proteína, gordura\ne carboidrato.", 'tr': "Protein, yağ\nve karbonhidrat."}),
 ("MUSCLES WORKED", (45, 303, 1470, 1505), (1515, 1570), {'en': "PROTEIN", 'hu': "FEHÉRJE", 'sr': "PROTEINI", 'it': "PROTEINE", 'ro': "PROTEINE", 'pt-BR': "PROTEÍNA", 'tr': "PROTEİN"},
  {'en': "To see if I ate\nenough today.", 'hu': "Látom, ettem-e\nma eleget.", 'sr': "Da vidim da li sam\ndanas unela dovoljno.", 'it': "Vedo se ne ho\nmangiate abbastanza.", 'ro': "Să văd dacă azi\nam mâncat destul.", 'pt-BR': "Pra ver se comi\no suficiente hoje.", 'tr': "Bugün yeterince\nyedim mi, görüyorum."}),
 ("AI COACH", (850, 997, 1470, 1505), (1515, 1572), {'en': "ONE PHOTO", 'hu': "EGY FOTÓ", 'sr': "JEDNA SLIKA", 'it': "UNA FOTO", 'ro': "O POZĂ", 'pt-BR': "UMA FOTO", 'tr': "TEK FOTOĞRAF"},
  {'en': "Calories estimated\nfrom my plate.", 'hu': "A kalóriát a tányérom\nfotójából becsüli.", 'sr': "Kalorije procenjene\nsa mog tanjira.", 'it': "Calorie stimate\ndal mio piatto.", 'ro': "Calorii estimate\ndin farfuria mea.", 'pt-BR': "Calorias estimadas\npelo meu prato.", 'tr': "Kaloriler tabağımdan\ntahmin ediliyor."}),
]
TEM = {'en': f"What actually changed things for me: tracking my plates with the Calyra{NB}app.",
       'hu': f"Ami nálam tényleg mindent megváltoztatott: a Calyra{NB}alkalmazással követem a tányéromat.",
       'sr': f"Ono što je meni zaista sve promenilo: pratim svoje obroke u aplikaciji{NB}Calyra.",
       'it': f"Quello che ha davvero cambiato tutto per me: tracciare i miei piatti con l’app{NB}Calyra.",
       'ro': f"Ce a schimbat cu adevărat totul pentru mine: îmi urmăresc farfuriile în aplicația{NB}Calyra.",
       'pt-BR': f"O que realmente mudou tudo pra mim: registrar meus pratos no app{NB}Calyra.",
       'tr': f"Benim için her şeyi gerçekten değiştiren şey: tabaklarımı Calyra{NB}uygulamasıyla takip etmek."}
BLANC, ORANGE = "#FFFFFF", "#FF8A1F"
z6 = [
 {"id": "logo", "type": "efface", "lisse": True, "box": [420, 288, 240, 66]},
 {"id": "titres_fond", "type": "efface", "lisse": True, "box": [100, 356, 880, 266]},
 {"id": "bouton", "type": "efface", "lisse": True, "box": [325, 1460, 430, 150]},
]
z6.append(ligne("t1", "barlow", BLANC, T1, "KNOW EVERY MOVE", 375, 458, 60, 1020, esp=-0.01, efface=RIEN))
z6.append(ligne("t2", "barlow", ORANGE, T2, "BEFORE YOU DO IT", 485, 565, 60, 1020, esp=-0.01, efface=RIEN))
z6.append(ligne("bande", "notesGras", "#E9E2DA", BANDE, "FORM · MUSCLES WORKED · TECHNIQUE", 586, 610, 90, 990, esp=0.12, efface=RIEN))
for i, (her, (x0, x1, y0, y1), (d0, d1), tt, dd) in enumerate(RUB):
    cx = (x0 + x1) / 2
    lo, hi = max(14, cx - 160), min(1066, cx + 160)
    z6.append(ligne(f"k{i}t", "barlowGras", BLANC, tt, her, y0, y1, lo, hi,
                    efface=[LARG[i][0] - 12, y0 - 8, LARG[i][1] - LARG[i][0] + 24, d1 - y0 + 18], masque=None))
    z6[-1].pop("masque"); z6[-1]["lisse"] = True
    s, base = cale("notes", "Technique, common", d0, d0 + 24)
    z6.append({"id": f"k{i}s", "type": "texte", "police": "notes", "couleur": "#E4DDD6", "box": [int(lo), int(round(d0 + 4 - s * 0.0)), int(hi - lo), 66],
               "lignes": 2, "taille": 30, "tailles": tailles("notes", dd, 30, hi - lo), "pas": 1.08, "vertical": "haut", "masque": "#E4DDD6", "efface": RIEN})
z6.append({"id": "app", "type": "calyra", "box": [330, 631, 415, 812]})
z6.append({"id": "tem", "type": "texte", "police": "notesGras", "couleur": BLANC, "box": [326, 1458, 428, 140], "lignes": 4, "taille": 29, "pas": 1.16,
           "tailles": {l: 29 for l in L}, "masque": BLANC, "efface": RIEN})
S[6] = {"zones": z6, "t": {"t1": T1, "t2": T2, "bande": BANDE, "tem": TEM, **{f"k{i}t": r[3] for i, r in enumerate(RUB)}, **{f"k{i}s": r[4] for i, r in enumerate(RUB)}}}

# ---------- assemblage ----------
fg1 = json.load(open("posts/fg-001.json"))
CARTE = {l: fg1["slides"][5][l]["carte"] for l in L}
ordre = [1, 2, 3, 4, 6, 5, 8, 7]
slides = []
for n in ordre:
    s = S[n]
    o = {"image": img(n), "zones": s["zones"]}
    for l in L:
        o[l] = {k: v[l] for k, v in s["t"].items()}
        if n == 6: o[l]["carte"] = CARTE[l]
    slides.append(o)
man = json.load(open("sources/manifeste.json"))
m = next((p for p in man["posts"] if SRC in p["url"]), {})
mus = m.get("musique") or {}
post = {
 "id": "fg-012", "format": "remake",
 "source": {"url": URL, "vues": m.get("vues", 159000), "publie_le": m.get("publie_le", "2026-10-22"), "accroche": "MONDAY FULL BODY + ABS · a week of home workouts"},
 "titre": {'en': "your full week of workouts, day by day", 'hu': "a teljes edzéshét, napról napra", 'sr': "cela nedelja treninga, dan po dan", 'it': "la tua settimana di allenamenti, giorno per giorno", 'ro': "o săptămână întreagă de antrenamente, zi de zi", 'pt-BR': "sua semana inteira de treinos, dia a dia", 'tr': "gün gün tam bir antrenman haftası"},
 "legendes": {
  'en': "save it and start on monday 💪\n\n#workoutplan #homeworkout #fitgirl #gymtok #weeklyworkout",
  'hu': "mentsd el, és kezdd hétfőn 💪\n\n#edzésterv #otthoniedzés #fitness #fitlány #edzés",
  'sr': "sačuvaj i počni u ponedeljak 💪\n\n#trening #vezbekodkuce #fitness #fitgirl #planTreninga",
  'it': "salvalo e inizia lunedì 💪\n\n#schedaallenamento #allenamentoacasa #fitness #gymgirl #workout",
  'ro': "salvează și începe de luni 💪\n\n#antrenament #antrenamentacasa #fitness #gymgirl #workout",
  'pt-BR': "salva e começa na segunda 💪\n\n#treinoemcasa #treinofeminino #fitness #academia #treino",
  'tr': "kaydet ve pazartesi başla 💪\n\n#antrenmanplanı #evdeantrenman #fitness #gymgirl #spor"},
 "musique": {"titre": mus.get("titre", ""), "url": f"https://www.tiktok.com/music/son-{mus['id']}" if mus.get("id") else ""},
 "notes": "Son planning de la semaine (159 k vues, 22/10) : un jour par slide, huit exercices dessinés et leurs séries, sur sept fonds unis. Ses slides en 4:5 mises en 9:16 sans IA (`npm run reprendre -- 7699290860466310431 --etendre`) ; ses légendes relevées sur ses lettres, effacées au masque de leur couleur et réécrites en Oswald dans les 7 langues, ses titres de jour en Oswald Bold ; samedi remis avant dimanche. Sa slide Gymeo (une appli d’entraînement) devient la slide Calyra en 5e sur 8 : la vraie capture de l’appli à la place de son téléphone, son logo, son bouton et « FREE TO DOWNLOAD » effacés, ses quatre rubriques réécrites (journal des repas, macros, protéines, une photo), le témoignage « tracking my plates with the Calyra app » à la place du bouton.",
 "images": {img(n): {"source": "@fitgirlglowup", "url": URL, "slide": n} for n in ordre},
 "slides": slides,
}
json.dump(post, open("posts/fg-012.json", "w"), ensure_ascii=False, indent=1, default=lambda o: o.item())
print("fg-012 écrit :", len(slides), "slides")
