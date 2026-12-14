# fg-014 : son « IDENTIFY YOUR BODY TYPE » (@fitgirlglowup, 7697425397029309726, 41 k vues).
# Écrit posts/fg-014.json (python3 outils/fg014.py, depuis pods/fitgirl), puis `npm run rendu -- fg-014`.
# Ses slides en 4:5 mises en 9:16 sans IA (`npm run reprendre -- 7697425397029309726 --etendre`).
# Toutes ses lignes sont sur son papier crème uni : chacune est relevée ici sur SA slide (le cadre de son encre dans
# un rectangle donné), effacée sur son fond lissé (ou au masque de sa couleur quand un dessin la touche), et réécrite
# dans sa police (Playfair Display 900 serré, son italique orange, Montserrat espacé, DM Sans) à sa taille, sur sa
# ligne de base. Ses séries en chiffres seuls (« 4 × 8–10 ») et ses numéros restent les siens.
# Sa slide Gymeo (9, sa dernière) devient la slide Calyra au milieu (5e sur 9) : voir outils/fg014-calyra.py.
import json, sys
import numpy as np
from PIL import Image, ImageFont

SRC = "7697425397029309726"; URL = f"https://www.tiktok.com/@fitgirlglowup/photo/{SRC}"
L = ['en', 'hu', 'sr', 'it', 'ro', 'pt-BR', 'tr']
def M(*v): return dict(zip(L, v))
img = lambda n: f"images/siennes/{SRC}/{n}.jpg"
F = {"playfair": "polices/PlayfairDisplay-900.ttf", "playfairI": "polices/PlayfairDisplay-Italic-700.ttf", "montDemi": "polices/Montserrat-SemiBold.ttf",
     "montGras": "polices/Montserrat-Bold.ttf", "notes": "polices/DMSans-400.ttf", "sans": "polices/Inter-500.ttf", "barlowDemi": "polices/BarlowCondensed-Bold.ttf",
     "sansGras": "polices/Inter-700.ttf"}
_f = {}
def font(p):
    if p not in _f: _f[p] = ImageFont.truetype(F[p], 100)
    return _f[p]
def cap(p): return -font(p).getbbox("H", anchor="ls")[1] / 100
def cale(p, texte, top, bottom):
    t, b = font(p).getbbox(texte, anchor="ls")[1::2]
    s = 100 * (bottom - top) / (b - t)
    return s, top - t * s / 100
def largeur(p, texte, esp=0.0, pa=None, etire=1.0):
    """Sa largeur à la taille 100 : les segments `*…*` dans `pa` (son italique)."""
    w, acc = 0.0, False
    for k, seg in enumerate(texte.split("*")):
        if seg: w += font(pa if (acc and pa) else p).getlength(seg)
        acc = not acc
    n = len(texte.replace("*", ""))
    return (w + esp * 100 * max(0, n - 1)) * etire

_a = {}
def arr(n):
    if n not in _a: _a[n] = np.asarray(Image.open(img(n)).convert("RGB")).astype(int)
    return _a[n]
def hexa(c): return "#%02X%02X%02X" % tuple(int(round(v)) for v in c)

def fond(n, rect):
    a = arr(n); x0, y0, x1, y1 = rect
    r = a[y0:y1, x0:x1]
    bord = np.concatenate([r[0], r[-1], r[:, 0], r[:, -1]])
    return np.median(bord, 0)

def bandes(n, rect, k, seuil=90):
    """Les k lignes d'encre du rectangle : [(haut, bas, x0, x1, couleur)]."""
    a = arr(n); x0, y0, x1, y1 = rect
    bg = fond(n, rect)
    r = a[y0:y1, x0:x1]; d = np.abs(r - bg).sum(-1); Mk = d > seuil
    prof = Mk.sum(1)
    runs, y = [], 0
    while y < len(prof):
        if prof[y]:
            s = y
            while y < len(prof) and prof[y]: y += 1
            if y - s >= 3: runs.append([s, y])
        else: y += 1
    while len(runs) < k:   # une ligne collée à la suivante : coupée à sa rangée la plus vide, au milieu de la plus haute
        i = max(range(len(runs)), key=lambda j: runs[j][1] - runs[j][0])
        s, e = runs[i]; h = e - s
        m = s + h // 4 + int(np.argmin(prof[s + h // 4: e - h // 4]))
        runs[i:i + 1] = [[s, m], [m + 1, e]]
    if len(runs) != k: raise SystemExit(f"slide {n} {rect} : {len(runs)} lignes au lieu de {k} : {[(s + y0, e + y0) for s, e in runs]}")
    out = []
    for s, e in runs:
        m = Mk[s:e]; ys, xs = np.nonzero(m)
        dd = d[s:e][m]
        fort = dd >= np.percentile(dd, 70)
        col = np.median(r[s:e][m][fort], 0)
        out.append((y0 + s + ys.min(), y0 + s + ys.max() + 1, x0 + xs.min(), x0 + xs.max() + 1, hexa(col)))
    return out

def bord_droit(n, y0, y1, x, limite=1035, seuil=60):
    """Le premier dessin à droite de x sur ces rangées (un écart d'au moins 8 px), moins 14 px."""
    a = arr(n); bg = fond(n, (x - 10, y0 - 4, min(1078, limite + 10), y1 + 4))
    col = (np.abs(a[y0:y1, x:limite] - bg).sum(-1) > seuil).any(0)
    vide = 0
    for i, c in enumerate(col):
        if c and vide >= 8: return x + i - 14
        vide = 0 if c else vide + 1
    return limite

def effacement(n, box, couleur, accent=None):
    """Lisse si son cadre (élargi de 8 à 2 px) est sur le papier seul, sinon au masque de sa couleur (et de son accent)."""
    x0, y0, x1, y1 = box
    a = arr(n)
    for pad in (8, 7, 6):
        e = [int(x0 - pad), int(y0 - pad), int(x1 - x0 + 2 * pad), int(y1 - y0 + 2 * pad)]
        bg = fond(n, (e[0] - 6, e[1] - 6, e[0] + e[2] + 6, e[1] + e[3] + 6))
        ring = np.concatenate([a[e[1] - 2:e[1], e[0]:e[0] + e[2]].reshape(-1, 3), a[e[1] + e[3]:e[1] + e[3] + 2, e[0]:e[0] + e[2]].reshape(-1, 3),
                               a[e[1]:e[1] + e[3], e[0] - 2:e[0]].reshape(-1, 3), a[e[1]:e[1] + e[3], e[0] + e[2]:e[0] + e[2] + 2].reshape(-1, 3)])
        if (np.abs(ring - bg).sum(-1) > 45).mean() < 0.002: return [{"lisse": True, "efface": e}]
    e = [int(x0 - 6), int(y0 - 6), int(x1 - x0 + 12), int(y1 - y0 + 12)]
    out = [{"masque": couleur, "efface": e}]
    if accent: out.append({"masque": accent, "efface": e})
    return out

AVERT = []; INFO = []
def zone(n, id, p, hers, rect, textes, k=None, esp=0.0, pa=None, etire=1.0, align="gauche", couleur=None, accent=None, xmax=None, cx=None, demi=None,
         seuil=90, trait=None, efface_en_plus=None, pas=None, fixe=False, accent_her=None):
    """Ses lignes `hers` (une par ligne) relevées dans `rect`, réécrites à sa taille et sur sa base ; `cx`/`demi` : centrées."""
    if isinstance(hers, str): hers = [hers]
    k = k or len(hers)
    b = bandes(n, rect, k, seuil)
    s0 = []
    for (t, bo, x0, x1, c), her in zip(b, hers):
        s0.append(cale(p, her.replace("*", ""), t, bo))
    s = float(np.median([v[0] for v in s0]))
    bases = [v[1] for v in s0]
    # sa chasse : ses lettres plus étroites que la police (son Playfair comprimé) → `etire` ; ses capitales espacées → `espacement`
    rap = []
    for (t, bo, x0, x1, c), her in zip(b, hers):
        if len(her.replace("*", "")) >= 5: rap.append(((x1 - x0), her))
    if rap and etire == 1.0 and not fixe:
        if esp > 0:
            vals = []
            for w0, her in rap:
                n_ = len(her.replace("*", "")) - 1
                g = largeur(p, her, 0, pa) * s / 100
                vals.append((w0 - g) / (s * n_))
            esp = round(float(np.median(vals)), 3)
        else:
            etire = round(float(np.clip(np.median([w0 / (largeur(p, her, esp, pa) * s / 100) for w0, her in rap]), 0.7, 1.1)), 3)
            if abs(etire - 1) < 0.02: etire = 1.0
    for (t, bo, x0, x1, c), her in zip(b, hers):
        w = largeur(p, her, esp, pa, etire) * s / 100
        if abs(w - (x1 - x0)) > 0.05 * (x1 - x0): AVERT.append(f"{n}/{id} « {her} » : police {w:.0f} px, la sienne {x1 - x0} px")
    gx0 = min(v[2] for v in b); gx1 = max(v[3] for v in b)
    if cx is None:
        if xmax is None: xmax = min(bord_droit(n, v[0], v[1], v[3]) for v in b)
        bx0, bx1 = gx0, max(xmax, gx1)
    else:
        bx0, bx1 = cx - demi, cx + demi
    W = bx1 - bx0
    if pas is None: pas = (bases[-1] - bases[0]) / max(1, k - 1) / s if k > 1 else 1.15
    tl = {}
    for l, tx in textes.items():
        w = max(largeur(p, x, esp, pa, etire) for x in tx.split("\n"))
        t = round(min(s, 100 * W / w * 0.995), 1)
        if t < 0.72 * s: AVERT.append(f"{n}/{id} {l} : réduit à {t / s:.0%} « {tx} »")
        tl[l] = t
        if tx.count("\n") + 1 > k: AVERT.append(f"{n}/{id} {l} : {tx.count(chr(10)) + 1} lignes pour {k}")
    coul = couleur or b[0][4]
    z = {"id": id, "type": "texte", "police": p, "couleur": coul, "lignes": k, "taille": round(s, 1), "tailles": tl, "align": align}
    if k == 1:
        z["vertical"] = "bas"; base = bases[0]
        z["box"] = [int(bx0), int(round(base - s * 0.99)) - 1, int(W), int(round(s * 0.99)) + 1]
        z["_base"] = base
    else:
        z["vertical"] = "haut"; z["pas"] = round(pas, 3)
        z["box"] = [int(bx0), int(round(bases[0] - s * cap(p))), int(W), int(round(s * (0.99 + (k - 1) * pas))) + 2]
    if esp: z["espacement"] = esp
    INFO.append(f"{n}/{id} taille {s:.1f} etire {etire} esp {esp}")
    if pa: z["policeAccent"] = pa
    if accent: z["accent"] = accent
    if etire != 1.0: z["etire"] = etire
    if trait: z["trait"] = trait
    eff = []
    bloc = effacement(n, (gx0, b[0][0], gx1, b[-1][1]), b[0][4], accent_her or (accent if pa else None)) if k > 1 else None
    if bloc and "lisse" in bloc[0]: eff = bloc
    else:
        for (t, bo, x0, x1, c) in b:
            eff += effacement(n, (x0, t, x1, bo), c, accent_her or (accent if pa else None))
    zs = []
    # un effacement par ligne (le premier porté par la zone, les autres en zones `efface`)
    z.update(eff[0])
    for i, e in enumerate(eff[1:]):
        ze = {"id": f"{id}_e{i + 1}", "type": "efface", "box": e["efface"]}
        if "lisse" in e: ze["lisse"] = True
        else: ze["masque"] = e["masque"]
        zs.append(ze)
    z.pop("_base", None)
    return zs + [z]

S = {}
NB = " "
ORANGE = "#C4643F"

# ---------------- 1. couverture ----------------
CORPS = [M("ECTOMORPH", "EKTOMORF", "EKTOMORF", "ECTOMORFO", "ECTOMORF", "ECTOMORFO", "EKTOMORF"),
         M("MESOMORPH", "MEZOMORF", "MEZOMORF", "MESOMORFO", "MEZOMORF", "MESOMORFO", "MEZOMORF"),
         M("ENDOMORPH", "ENDOMORF", "ENDOMORF", "ENDOMORFO", "ENDOMORF", "ENDOMORFO", "ENDOMORF")]
T1 = M("IDENTIFY YOUR\nBODY TYPE", "ISMERD FEL A\nTESTTÍPUSOD", "PREPOZNAJ SVOJ\nTIP TELA", "SCOPRI IL TUO\nTIPO DI CORPO", "AFLĂ-ȚI\nTIPUL DE CORP", "DESCUBRA SEU\nTIPO DE CORPO", "VÜCUT TİPİNİ\nBUL")
z1 = zone(1, "titre", "playfair", ["IDENTIFY YOUR", "BODY TYPE"], (30, 345, 1050, 597), T1, esp=-0.04, align="centre", cx=540, demi=505)
t1 = {"titre": T1}
for i, (x0, x1) in enumerate([(30, 350), (350, 700), (700, 1050)]):
    b = bandes(1, (x0, 1522, x1, 1568), 1)[0]
    z1 += zone(1, f"c{i}", "montGras", CORPS[i]["en"], (x0, 1522, x1, 1568), CORPS[i], align="centre", cx=(b[2] + b[3]) / 2, demi=168)
    t1[f"c{i}"] = CORPS[i]
S[1] = {"zones": z1, "t": t1}

# ---------------- 2. le test du poignet ----------------
z2, t2 = [], {}
def ajoute(zs, t, n, id, p, hers, rect, textes, **k):
    zs += zone(n, id, p, hers, rect, textes, **k); t[id] = textes
ajoute(z2, t2, 2, "etiq", "montDemi", "START WITH A 5-SECOND TEST", (55, 342, 720, 376), M("START WITH A 5-SECOND TEST", "KEZDD EGY 5 MÁSODPERCES TESZTTEL", "POČNI TESTOM OD 5 SEKUNDI", "INIZIA CON UN TEST DI 5 SECONDI", "ÎNCEPE CU UN TEST DE 5 SECUNDE", "COMECE COM UM TESTE DE 5 SEGUNDOS", "5 SANİYELİK BİR TESTLE BAŞLA"), esp=0.15, xmax=1000)
ajoute(z2, t2, 2, "titre", "playfair", "Grab your *wrist*", (50, 405, 1065, 572), M("Grab your *wrist*", "Fogd meg a *csuklód*", "Uhvati svoj *zglob*", "Afferra il tuo *polso*", "Prinde-ți *încheietura*", "Segure o seu *pulso*", "*Bileğini* kavra"),
       esp=-0.035, pa="playfairI", accent=ORANGE, xmax=1030)
ajoute(z2, t2, 2, "sous", "notes", ["thumb and middle finger around it,", "right where a watch would sit"], (55, 572, 1000, 668),
       M("thumb and middle finger around it,\nright where a watch would sit", "hüvelyk- és középső ujjal fogd körbe,\nott, ahol az órád lenne", "palcem i srednjim prstom oko njega,\ntačno gde bi stajao sat",
         "pollice e medio intorno al polso,\nproprio dove metteresti l’orologio", "cu degetul mare și cel mijlociu,\nchiar unde ai purta ceasul", "polegar e dedo médio em volta dele,\nbem onde ficaria um relógio", "başparmak ve orta parmağınla sar,\ntam saatin durduğu yerden"), xmax=1000)
TEST = [M("they overlap", "átfedik egymást", "preklapaju se", "si sovrappongono", "se suprapun", "se sobrepõem", "üst üste biner"),
        M("they barely touch", "épp összeérnek", "jedva se dodiruju", "si toccano appena", "abia se ating", "mal se tocam", "zar zor değer"),
        M("they don't reach", "nem érnek össze", "ne dodiruju se", "non si toccano", "nu se ating", "não se tocam", "birbirine değmez")]
for i, (x0, x1) in enumerate([(55, 345), (345, 700), (700, 1060)]):
    cxs = [None, None, None]
    b = bandes(2, (x0, 1460, x1, 1495), 1)[0]; c = (b[2] + b[3]) / 2
    ajoute(z2, t2, 2, f"c{i}", "montDemi", CORPS[i]["en"], (x0, 1460, x1, 1495), CORPS[i], esp=0.15, align="centre", cx=c, demi=165)
    b = bandes(2, (x0, 1502, x1, 1548), 1)[0]; c = (b[2] + b[3]) / 2
    ajoute(z2, t2, 2, f"o{i}", "notes", TEST[i]["en"], (x0, 1502, x1, 1548), TEST[i], align="centre", cx=c, demi=165)
S[2] = {"zones": z2, "t": t2}

# ---------------- 3. mésomorphe ----------------
z3, t3 = [], {}
ajoute(z3, t3, 3, "etiq", "montDemi", "YOUR FINGERS BARELY TOUCH?", (55, 342, 640, 376), M("YOUR FINGERS BARELY TOUCH?", "ÉPPHOGY ÖSSZEÉRNEK AZ UJJAID?", "PRSTI SE JEDVA DODIRUJU?", "LE DITA SI TOCCANO APPENA?", "DEGETELE ABIA SE ATING?", "OS DEDOS MAL SE TOCAM?", "PARMAKLARIN ZOR MU DEĞİYOR?"), esp=0.15, xmax=700)
ajoute(z3, t3, 3, "titre", "playfair", "Mesomorph", (50, 400, 718, 566), M("Mesomorph", "Mezomorf", "Mezomorf", "Mesomorfo", "Mezomorf", "Mesomorfo", "Mezomorf"), esp=-0.035, xmax=715)
ajoute(z3, t3, 3, "sous", "notes", "gains muscle easily, and fat too", (55, 566, 700, 622), M("gains muscle easily, and fat too", "könnyen épít izmot, és zsírt is", "lako gradi mišiće, ali i salo", "mette su muscoli facilmente, e anche grasso", "pune ușor mușchi, dar și grăsime", "ganha músculo fácil, e gordura também", "kolayca kas da yağ da alır"), xmax=700)
TIPS = [
 (["Lift *4 days,*", "add weight"], (298, 685, 616, 820), M("Lift *4 days,*\nadd weight", "Emelj *heti 4 nap*,\nnöveld a súlyt", "Diži *4 dana*,\ndodaj težinu", "Pesi *4 giorni*,\naumenta il carico", "Ridică *4 zile*,\nadaugă greutate", "Treine *4 dias*,\naumente a carga", "*Haftada 4 gün*,\nağırlığı artır"),
  ["when every set reaches", "the top number, add 5 lb,", "so you keep building"], (298, 822, 616, 928),
  M("when every set reaches\nthe top number, add 5 lb,\nso you keep building", "ha minden sorozat eléri\na felső számot, +2,5 kg,\nhogy tovább fejlődj", "kad svaka serija stigne\ndo gornjeg broja, +2,5 kg,\nda nastaviš da napreduješ",
    "quando ogni serie arriva\nal numero più alto, +2,5 kg,\ncosì continui a crescere", "când fiecare serie atinge\nnumărul maxim, +2,5 kg,\nca să progresezi mereu", "quando toda série chegar\nao número máximo, +2,5 kg,\npra continuar evoluindo", "her set üst sayıya\nulaştığında 2,5 kg ekle,\nböylece gelişmeye devam et")),
 (["Eat to", "maintain"], (298, 990, 625, 1112), M("Eat to\nmaintain", "Egyél\nszinten tartásra", "Jedi za\nodržavanje", "Mangia per\nmantenere", "Mănâncă\npentru menținere", "Coma para\nmanter", "Korumak\niçin ye"),
  ["no bulk, no crash diet:", "25–30 g of protein", "at every meal"], (298, 1124, 625, 1232),
  M("no bulk, no crash diet:\n25–30 g of protein\nat every meal", "se tömegelés, se villámdiéta:\n25–30 g fehérje\nminden étkezésnél", "bez mase, bez drastične dijete:\n25–30 g proteina\nu svakom obroku",
    "niente massa, niente diete lampo:\n25–30 g di proteine\na ogni pasto", "fără masă, fără diete drastice:\n25–30 g de proteine\nla fiecare masă", "sem bulking, sem dieta radical:\n25–30 g de proteína\nem cada refeição", "ne bulk ne şok diyet:\nher öğünde\n25–30 g protein")),
 (["Add a little", "cardio"], (298, 1288, 625, 1414), M("Add a little\ncardio", "Egy kis\nkardió is", "Dodaj malo\nkardija", "Aggiungi un po’\ndi cardio", "Adaugă puțin\ncardio", "Adicione um\npouco de cardio", "Biraz kardiyo\nekle"),
  ["2 sessions of 20 minutes", "a week, so fat doesn't", "creep up"], (298, 1424, 625, 1534),
  M("2 sessions of 20 minutes\na week, so fat doesn't\ncreep up", "heti 2 alkalom 20 perc,\nhogy a zsír ne kússzon\nvissza", "2 puta nedeljno po 20 minuta,\nda se salo ne bi\nvraćalo",
    "2 sessioni da 20 minuti\na settimana, così il grasso\nnon risale", "2 sesiuni de 20 de minute\npe săptămână, ca grăsimea\nsă nu crească", "2 sessões de 20 minutos\npor semana, pra gordura\nnão voltar", "haftada 2 kez 20 dakika,\nyağ sinsice\nartmasın diye")),
]
for i, (hh, rh, th, hs, rs, ts) in enumerate(TIPS):
    ajoute(z3, t3, 3, f"h{i}", "playfair", hh, rh, th, esp=-0.03, pa="playfair", accent=ORANGE, etire=0.88, fixe=True, xmax=600 if i == 0 else None)
    ajoute(z3, t3, 3, f"p{i}", "notes", hs, rs, ts, xmax=612 if i == 0 else None)
# la fin de son « add 5 lb, » passe sous son bras (x 612-640) : effacée à part, au masque de sa couleur
z3.append({"id": "p0_lb", "type": "efface", "masque": next(z["couleur"] for z in z3 if z["id"] == "p0"), "box": [606, 855, 42, 40]})
S[3] = {"zones": z3, "t": t3}


# ---------------- 4. manger pour maintenir ----------------
z4, t4 = [], {}
ajoute(z4, t4, 4, "etiq", "montDemi", "MESOMORPH · KEY 02", (55, 342, 620, 378), M("MESOMORPH · KEY 02", "MEZOMORF · KULCS 02", "MEZOMORF · KLJUČ 02", "MESOMORFO · CHIAVE 02", "MEZOMORF · CHEIA 02", "MESOMORFO · CHAVE 02", "MEZOMORF · ANAHTAR 02"), esp=0.15, xmax=900)
ajoute(z4, t4, 4, "titre", "playfair", "Eat to *maintain*", (48, 410, 1064, 566), M("Eat to *maintain*", "Tartsd *szinten*", "Jedi za *održavanje*", "Mangia e *mantieni*", "Mănâncă *cât arzi*", "Coma para *manter*", "*Korumak* için ye"),
       esp=-0.035, pa="playfairI", accent=ORANGE, xmax=1032)
ajoute(z4, t4, 4, "sous", "notes", "no bulk, no crash diet: just fuel your training", (55, 568, 1010, 634), M("no bulk, no crash diet: just fuel your training", "se tömegelés, se villámdiéta: csak tápláld az edzéseid", "bez mase, bez drastične dijete: samo gorivo za trening",
       "niente massa, niente diete lampo: solo energia per allenarti", "fără masă, fără diete drastice: doar energie pentru antrenament", "sem bulking, sem dieta radical: só combustível pro treino", "ne bulk ne şok diyet: sadece antrenmanına yakıt"), xmax=1010)
ALIM = [
 ("PROTEIN", (55, 700, 330, 742), M("PROTEIN", "FEHÉRJE", "PROTEINI", "PROTEINE", "PROTEINE", "PROTEÍNA", "PROTEİN"),
  "0.7–1 g per lb of body weight", (55, 750, 468, 800), M("0.7–1 g per lb of body weight", "1,6–2,2 g testsúlykilónként", "1,6–2,2 g po kg telesne mase", "1,6–2,2 g per kg di peso", "1,6–2,2 g pe kg corp", "1,6–2,2 g por kg de peso", "kilo başına 1,6–2,2 g"),
  "meat, Greek yogurt, salmon", (55, 800, 445, 852), M("meat, Greek yogurt, salmon", "hús, görög joghurt, lazac", "meso, grčki jogurt, losos", "carne, yogurt greco, salmone", "carne, iaurt grecesc, somon", "carne, iogurte grego, salmão", "et, süzme yoğurt, somon")),
 ("CARBS", (55, 960, 330, 1004), M("CARBS", "SZÉNHIDRÁT", "UGLJENI HIDRATI", "CARBOIDRATI", "CARBOHIDRAȚI", "CARBOIDRATOS", "KARBONHİDRAT"),
  "a fist-size portion per meal", (55, 1008, 440, 1058), M("a fist-size portion per meal", "ökölnyi adag étkezésenként", "porcija kao pesnica po obroku", "una porzione da un pugno a pasto", "o porție cât un pumn pe masă", "uma porção do tamanho do punho", "öğün başına yumruk kadar"),
  "potatoes, rice, fruit", (55, 1060, 440, 1110), M("potatoes, rice, fruit", "burgonya, rizs, gyümölcs", "krompir, pirinač, voće", "patate, riso, frutta", "cartofi, orez, fructe", "batata, arroz, fruta", "patates, pirinç, meyve")),
]
for i, (h1, r1, t1_, h2, r2, t2_, h3, r3, t3_) in enumerate(ALIM):
    ajoute(z4, t4, 4, f"a{i}", "montDemi", h1, r1, t1_, esp=0.15, xmax=440)
    ajoute(z4, t4, 4, f"b{i}", "notes", h2, r2, t2_, xmax=[460, 432][i])
    ajoute(z4, t4, 4, f"d{i}", "notes", h3, r3, t3_, xmax=[440, 432][i])
ajoute(z4, t4, 4, "a2", "montDemi", "HEALTHY FATS", (55, 1214, 430, 1262), M("HEALTHY FATS", "EGÉSZSÉGES ZSÍROK", "ZDRAVE MASTI", "GRASSI BUONI", "GRĂSIMI BUNE", "GORDURAS BOAS", "SAĞLIKLI YAĞLAR"), esp=0.15, xmax=440)
ajoute(z4, t4, 4, "b2", "notes", ["measure the oil: one spoonful", "is about 120 kcal"], (55, 1268, 445, 1352), xmax=430, textes=
       M("measure the oil: one spoonful\nis about 120 kcal", "mérd ki az olajat: egy kanál\nkb. 120 kcal", "meri ulje: jedna kašika\nima oko 120 kcal", "misura l’olio: un cucchiaio\nfa circa 120 kcal", "măsoară uleiul: o lingură\nare cam 120 kcal", "meça o azeite: uma colher\ntem cerca de 120 kcal", "yağı ölç: bir kaşık\nyaklaşık 120 kcal"))
ajoute(z4, t4, 4, "d2", "notes", "olive oil, avocado, eggs", (55, 1356, 445, 1415), xmax=428, textes=M("olive oil, avocado, eggs", "olívaolaj, avokádó, tojás", "maslinovo ulje, avokado, jaja", "olio d’oliva, avocado, uova", "ulei de măsline, avocado, ouă", "azeite, abacate, ovos", "zeytinyağı, avokado, yumurta"))
ajoute(z4, t4, 4, "bas", "notes", ["if the scale climbs for 2 weeks, make your carb portions", "a little smaller and keep your protein the same"], (55, 1480, 1060, 1566),
       M("if the scale climbs for 2 weeks, make your carb portions\na little smaller and keep your protein the same", "ha a mérleg 2 hétig felfelé megy, vegyél kicsit kisebb\nszénhidrát-adagot, a fehérje maradjon ugyanannyi",
         "ako vaga raste 2 nedelje, malo smanji porcije\nugljenih hidrata, a proteine zadrži iste", "se la bilancia sale per 2 settimane, riduci un po’ i carboidrati\ne lascia uguali le proteine",
         "dacă cântarul urcă 2 săptămâni, micșorează puțin porțiile\nde carbohidrați și păstrează proteinele la fel", "se a balança subir por 2 semanas, diminua um pouco o carboidrato\ne mantenha a proteína igual",
         "tartı 2 hafta boyunca artarsa, karbonhidrat porsiyonlarını\nbiraz küçült, proteini aynı tut"), xmax=1040)
S[4] = {"zones": z4, "t": t4}

# ---------------- 5 à 8. ses quatre jours ----------------
def ex(nom, reps, *tr):
    """nom puis ses séries en anglais (None : ses chiffres restent), puis (nom, séries) dans les 6 autres langues."""
    noms = dict(zip(L, [nom] + [t[0] for t in tr])); rs = dict(zip(L, [reps] + [t[1] for t in tr])) if reps else None
    return noms, rs
JOURS = {
 5: (M("MESOMORPH PLAN · DAY 01", "MEZOMORF TERV · 01. NAP", "MEZOMORF PLAN · DAN 01", "PIANO MESOMORFO · GIORNO 01", "PLAN MEZOMORF · ZIUA 01", "PLANO MESOMORFO · DIA 01", "MEZOMORF PLANI · 1. GÜN"),
     "*Legs* + glutes", M("*Legs* + glutes", "*Láb* + fenék", "*Noge* + gluteus", "*Gambe* + glutei", "*Picioare* + fesieri", "*Pernas* + glúteos", "*Bacak* + kalça"),
     "focus: strength and size", M("focus: strength and size", "fókusz: erő és méret", "fokus: snaga i volumen", "focus: forza e volume", "focus: forță și volum", "foco: força e volume", "odak: güç ve hacim"),
     [ex("GOBLET SQUAT", None, ("GOBLET GUGGOLÁS",), ("GOBLET ČUČANJ",), ("GOBLET SQUAT",), ("GOBLET SQUAT",), ("AGACHAMENTO GOBLET",), ("GOBLET SQUAT",)),
      ex("ROMANIAN DEADLIFT", None, ("ROMÁN FELHÚZÁS",), ("RUMUNSKO MRTVO DIZANJE",), ("STACCO RUMENO",), ("ÎNDREPTĂRI ROMÂNEȘTI",), ("LEVANTAMENTO TERRA ROMENO",), ("ROMANIAN DEADLIFT",)),
      ex("LEG PRESS", None, ("LÁBTOLÓ GÉP",), ("LEG PRES",), ("LEG PRESS",), ("PRESA PENTRU PICIOARE",), ("LEG PRESS",), ("LEG PRESS",)),
      ex("DUMBBELL STEP-UPS", "3 × 10 each leg", ("FELLÉPÉS KÉZISÚLYZÓVAL", "3 × 10 lábanként"), ("PENJANJE NA KLUPU S BUČICAMA", "3 × 10 po nozi"), ("STEP-UP CON MANUBRI", "3 × 10 per gamba"),
         ("URCĂRI PE BANCĂ CU GANTERE", "3 × 10 pe picior"), ("SUBIDA NO BANCO COM HALTERES", "3 × 10 cada perna"), ("DAMBILLA STEP-UP", "her bacak 3 × 10")),
      ex("CALF RAISES", None, ("VÁDLIEMELÉS",), ("PODIZANJE NA PRSTE",), ("CALF RAISE",), ("RIDICĂRI PE VÂRFURI",), ("PANTURRILHA EM PÉ",), ("BALDIR KALDIRMA",))],
     "all sets at the top number? add weight next time", M("all sets at the top number? add weight next time", "minden sorozat a felső számon? legközelebb növeld a súlyt", "sve serije na gornjem broju? sledeći put dodaj težinu",
       "tutte le serie al numero più alto? la prossima volta aumenta il peso", "toate seriile la numărul maxim? data viitoare adaugă greutate", "todas as séries no número máximo? aumente a carga na próxima", "tüm setler üst sayıda mı? bir dahaki sefere ağırlığı artır")),
 6: (M("MESOMORPH PLAN · DAY 02", "MEZOMORF TERV · 02. NAP", "MEZOMORF PLAN · DAN 02", "PIANO MESOMORFO · GIORNO 02", "PLAN MEZOMORF · ZIUA 02", "PLANO MESOMORFO · DIA 02", "MEZOMORF PLANI · 2. GÜN"),
     "*Upper* body", M("*Upper* body", "*Felső*test", "*Gornji* deo tela", "*Parte* alta", "*Partea* de sus", "*Parte* superior", "*Üst* vücut"),
     "focus: back, chest and shoulders", M("focus: back, chest and shoulders", "fókusz: hát, mell és váll", "fokus: leđa, grudi i ramena", "focus: schiena, petto e spalle", "focus: spate, piept și umeri", "foco: costas, peito e ombros", "odak: sırt, göğüs ve omuz"),
     [ex("LAT PULLDOWN", None, ("MELLHEZ HÚZÁS",), ("LAT POVLAČENJE",), ("LAT MACHINE",), ("TRAGERI LA HELCOMETRU",), ("PUXADA ALTA",), ("LAT PULLDOWN",)),
      ex("INCLINE DUMBBELL PRESS", None, ("FERDE NYOMÁS KÉZISÚLYZÓVAL",), ("KOSI POTISAK BUČICAMA",), ("PANCA INCLINATA CON MANUBRI",), ("ÎMPINS ÎNCLINAT CU GANTERE",), ("SUPINO INCLINADO COM HALTERES",), ("İNCLİNE DAMBIL PRESS",)),
      ex("SEATED CABLE ROW", None, ("ÜLŐ KÁBELES EVEZÉS",), ("VESLANJE NA SAJLI U SEDU",), ("REMATORE AL CAVO",), ("RAMEZARE LA CABLU",), ("REMADA SENTADA NO CABO",), ("OTURARAK KABLO ROW",)),
      ex("DUMBBELL SHOULDER PRESS", None, ("VÁLLNYOMÁS KÉZISÚLYZÓVAL",), ("POTISAK ZA RAMENA BUČICAMA",), ("LENTO AVANTI CON MANUBRI",), ("PRESĂ PENTRU UMERI CU GANTERE",), ("DESENVOLVIMENTO COM HALTERES",), ("DAMBIL OMUZ PRESS",)),
      ex("LATERAL RAISES", None, ("OLDALEMELÉS",), ("ODRUČENJE",), ("ALZATE LATERALI",), ("RIDICĂRI LATERALE",), ("ELEVAÇÃO LATERAL",), ("YANA KALDIRMA",))],
     "rest 90 seconds to 2 minutes, so every set stays heavy", M("rest 90 seconds to 2 minutes, so every set stays heavy", "pihenj 90 mp-től 2 percig, hogy minden sorozat nehéz maradjon", "odmaraj 90 sekundi do 2 minuta, da svaka serija ostane teška",
       "riposa da 90 secondi a 2 minuti, così ogni serie resta pesante", "pauză de 90 de secunde până la 2 minute, ca fiecare serie să rămână grea", "descanse de 90 segundos a 2 minutos, pra cada série continuar pesada", "90 saniye ile 2 dakika dinlen, her set ağır kalsın")),
 7: (M("MESOMORPH PLAN · DAY 03", "MEZOMORF TERV · 03. NAP", "MEZOMORF PLAN · DAN 03", "PIANO MESOMORFO · GIORNO 03", "PLAN MEZOMORF · ZIUA 03", "PLANO MESOMORFO · DIA 03", "MEZOMORF PLANI · 3. GÜN"),
     "Cardio + *core*", M("Cardio + *core*", "Kardió + *törzs*", "Kardio + *trup*", "Cardio + *core*", "Cardio + *abdomen*", "Cardio + *core*", "Kardiyo + *core*"),
     "focus: steady cardio and a strong middle", M("focus: steady cardio and a strong middle", "fókusz: egyenletes kardió és erős törzs", "fokus: ujednačen kardio i jak trup", "focus: cardio costante e un core forte",
       "focus: cardio constant și un abdomen puternic", "foco: cardio constante e um core forte", "odak: düzenli kardiyo ve güçlü bir core"),
     [ex("INCLINE WALK", "20 min, brisk pace", ("DŐLÉSSZÖGES SÉTA", "20 perc, élénk tempó"), ("HODANJE UZBRDO", "20 min, brz tempo"), ("CAMMINATA IN SALITA", "20 min, passo svelto"),
         ("MERS ÎN PANTĂ", "20 min, ritm alert"), ("CAMINHADA INCLINADA", "20 min, ritmo acelerado"), ("EĞİMLİ YÜRÜYÜŞ", "20 dk, tempolu")),
      ex("FOREARM PLANK", "3 × 30–40 s", ("ALKAR PLANK", "3 × 30–40 mp"), ("PLANK NA PODLAKTICAMA", "3 × 30–40 s"), ("PLANK SUGLI AVAMBRACCI", "3 × 30–40 s"),
         ("PLANȘĂ PE ANTEBRAȚE", "3 × 30–40 s"), ("PRANCHA NO ANTEBRAÇO", "3 × 30–40 s"), ("ÖNKOL PLANK", "3 × 30–40 sn")),
      ex("DEAD BUG", "3 × 10 each side", ("DEAD BUG", "3 × 10 oldalanként"), ("DEAD BUG", "3 × 10 po strani"), ("DEAD BUG", "3 × 10 per lato"), ("DEAD BUG", "3 × 10 pe parte"),
         ("DEAD BUG", "3 × 10 de cada lado"), ("DEAD BUG", "her taraf 3 × 10")),
      ex("REVERSE CRUNCH", None, ("FORDÍTOTT HASPRÉS",), ("OBRNUTI TRBUŠNJACI",), ("CRUNCH INVERSO",), ("ABDOMENE INVERSE",), ("ABDOMINAL INVERTIDO",), ("TERS CRUNCH",)),
      ex("SIDE PLANK", "2 × 25 s each side", ("OLDALPLANK", "2 × 25 mp oldalanként"), ("BOČNI PLANK", "2 × 25 s po strani"), ("PLANK LATERALE", "2 × 25 s per lato"),
         ("PLANȘĂ LATERALĂ", "2 × 25 s pe parte"), ("PRANCHA LATERAL", "2 × 25 s de cada lado"), ("YAN PLANK", "her taraf 2 × 25 sn"))],
     "one more 20-minute walk on a rest day covers your cardio for the week", M("one more 20-minute walk on a rest day covers your cardio for the week", "még egy 20 perces séta egy pihenőnapon, és megvan a heti kardió",
       "još jedna šetnja od 20 minuta na dan odmora pokriva kardio za celu nedelju", "un’altra camminata di 20 minuti nel giorno di riposo copre il cardio della settimana",
       "încă o plimbare de 20 de minute într-o zi de pauză acoperă cardio-ul săptămânii", "mais uma caminhada de 20 minutos no dia de descanso fecha o cardio da semana", "dinlenme gününde 20 dakikalık bir yürüyüş daha haftalık kardiyonu tamamlar")),
 8: (M("MESOMORPH PLAN · DAY 04", "MEZOMORF TERV · 04. NAP", "MEZOMORF PLAN · DAN 04", "PIANO MESOMORFO · GIORNO 04", "PLAN MEZOMORF · ZIUA 04", "PLANO MESOMORFO · DIA 04", "MEZOMORF PLANI · 4. GÜN"),
     "*Glutes* + quads", M("*Glutes* + quads", "*Fenék* + comb", "*Gluteus* + butine", "*Glutei* + quadricipiti", "*Fesieri* + cvadricepși", "*Glúteos* + quadríceps", "*Kalça* + ön bacak"),
     "focus: round glutes and strong legs", M("focus: round glutes and strong legs", "fókusz: kerek fenék és erős lábak", "fokus: okrugao gluteus i jake noge", "focus: glutei rotondi e gambe forti",
       "focus: fesieri rotunzi și picioare puternice", "foco: glúteos redondos e pernas fortes", "odak: yuvarlak kalça ve güçlü bacaklar"),
     [ex("HIP THRUST", None, ("CSÍPŐEMELÉS",), ("HIP THRUST",), ("HIP THRUST",), ("HIP THRUST",), ("ELEVAÇÃO PÉLVICA",), ("HIP THRUST",)),
      ex("BULGARIAN SPLIT SQUAT", "3 × 8–10 each leg", ("BOLGÁR GUGGOLÁS", "3 × 8–10 lábanként"), ("BUGARSKI ČUČANJ", "3 × 8–10 po nozi"), ("AFFONDO BULGARO", "3 × 8–10 per gamba"),
         ("FANDARE BULGĂREASCĂ", "3 × 8–10 pe picior"), ("AGACHAMENTO BÚLGARO", "3 × 8–10 cada perna"), ("BULGAR SPLIT SQUAT", "her bacak 3 × 8–10")),
      ex("LEG EXTENSION", None, ("LÁBNYÚJTÁS",), ("EKSTENZIJA NOGU",), ("LEG EXTENSION",), ("EXTENSII PICIOARE",), ("CADEIRA EXTENSORA",), ("LEG EXTENSION",)),
      ex("CABLE KICKBACK", "3 × 12–15 each leg", ("KÁBELES HÁTRARÚGÁS", "3 × 12–15 lábanként"), ("ZABACIVANJE NA SAJLI", "3 × 12–15 po nozi"), ("KICKBACK AL CAVO", "3 × 12–15 per gamba"),
         ("KICKBACK LA CABLU", "3 × 12–15 pe picior"), ("COICE NO CABO", "3 × 12–15 cada perna"), ("KABLO KICKBACK", "her bacak 3 × 12–15")),
      ex("SUMO SQUAT", None, ("SZUMÓ GUGGOLÁS",), ("SUMO ČUČANJ",), ("SUMO SQUAT",), ("GENUFLEXIUNI SUMO",), ("AGACHAMENTO SUMÔ",), ("SUMO SQUAT",))],
     "sleep 7–9 hours: muscle is built while you rest", M("sleep 7–9 hours: muscle is built while you rest", "aludj 7–9 órát: az izom pihenés közben épül", "spavaj 7–9 sati: mišić se gradi dok se odmaraš",
       "dormi 7–9 ore: il muscolo si costruisce mentre riposi", "dormi 7–9 ore: mușchiul se construiește cât te odihnești", "durma de 7 a 9 horas: o músculo se constrói no descanso", "7–9 saat uyu: kas sen dinlenirken yapılır")),
}

def jour(n):
    et, th, tt, sh, st, exs, bh, bt = JOURS[n]
    a = arr(n); Mk = np.abs(a - [253, 251, 246]).sum(-1) > 90
    prof = Mk[:, 56:700].sum(1)
    g = []
    for y in range(540, 1700):
        if prof[y] > 450:
            if g and y - g[-1][-1] <= 2: g[-1].append(y)
            else: g.append([y])
    dv = [(x[0], x[-1]) for x in g]
    assert len(dv) == 6, (n, dv)
    zs, t = [], {}
    ajoute(zs, t, n, "etiq", "montDemi", et["en"], (55, 318, 760, 354), et, esp=0.15, xmax=1000)
    b2 = bandes(n, (48, 372, 1064, dv[0][0] - 3), 2); mid = (b2[0][1] + b2[1][0]) // 2
    ajoute(zs, t, n, "titre", "playfair", th, (48, 372, 1064, mid), tt, esp=-0.035, pa="playfairI", accent=ORANGE, xmax=1032)
    ajoute(zs, t, n, "sous", "notes", sh, (55, mid, 1000, dv[0][0] - 3), st, xmax=1000)
    for i, (noms, rs) in enumerate(exs):
        y0, y1 = dv[i][1] + 3, dv[i + 1][0] - 2
        colk = Mk[y0:y1, 40:1060].any(0); xs_ = np.nonzero(colk)[0] + 40; segs = []
        for x in xs_:
            if segs and x - segs[-1][1] < 25: segs[-1][1] = x
            else: segs.append([x, x])
        figL = segs[-1][0]
        b = bandes(n, (40, y0, figL - 8, y1), 3)
        nb, rb = b[1], b[2]
        if any(v != noms["en"] for v in noms.values()):
            ajoute(zs, t, n, f"n{i}", "montDemi", noms["en"], (40, nb[0] - 6, nb[3] + 4, nb[1] + 6), noms, esp=0.15, xmax=figL - 16)
        if rs:
            ajoute(zs, t, n, f"r{i}", "notes", rs["en"], (40, rb[0] - 6, rb[3] + 4, rb[1] + 6), rs, xmax=figL - 16)
    ajoute(zs, t, n, "bas", "notes", bh, (40, dv[5][1] + 4, 1060, dv[5][1] + 64), bt, xmax=1040)
    S[n] = {"zones": zs, "t": t}
for n in JOURS: jour(n)

exec(open("outils/fg014-calyra.py").read())
ordre = [1, 2, 3, 4, 9, 5, 6, 7, 8]
print("\n".join((INFO if "-v" in sys.argv else []) + AVERT))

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
 "id": "fg-014", "format": "remake",
 "source": {"url": URL, "vues": m.get("vues", 41100), "publie_le": m.get("publie_le", ""), "accroche": "IDENTIFY YOUR BODY TYPE · the 5-second wrist test, then the mesomorph plan"},
 "titre": M("identify your body type with a 5-second test", "ismerd fel a testtípusod egy 5 másodperces teszttel", "prepoznaj svoj tip tela testom od 5 sekundi", "scopri il tuo tipo di corpo con un test di 5 secondi",
            "află-ți tipul de corp cu un test de 5 secunde", "descubra seu tipo de corpo com um teste de 5 segundos", "5 saniyelik bir testle vücut tipini keşfet"),
 "legendes": M("grab your wrist: which one are you? the mesomorph plan is inside 🤍\n\n#bodytype #mesomorph #workoutplan #fitgirl #gymtok",
               "fogd meg a csuklód: te melyik vagy? benne a mezomorf terv 🤍\n\n#testtípus #mezomorf #edzésterv #fitness #fitlány",
               "uhvati se za zglob: koji si ti tip? unutra je mezomorf plan 🤍\n\n#tiptela #mezomorf #planteninga #fitness #fitgirl",
               "afferra il polso: tu quale sei? dentro c’è il piano mesomorfo 🤍\n\n#tipodicorpo #mesomorfo #schedaallenamento #fitness #gymgirl",
               "prinde-ți încheietura: tu care ești? planul mezomorf e înăuntru 🤍\n\n#tipdecorp #mezomorf #planantrenament #fitness #gymgirl",
               "segura o pulso: qual é o seu? o plano mesomorfo tá aqui dentro 🤍\n\n#tipodecorpo #mesomorfo #treino #fitness #treinofeminino",
               "bileğini kavra: sen hangisisin? mezomorf planı içeride 🤍\n\n#vücuttipi #mezomorf #antrenmanplanı #fitness #gymgirl"),
 "musique": {"titre": mus.get("titre", ""), "url": f"https://www.tiktok.com/music/son-{mus['id']}" if mus.get("id") else ""},
 "notes": "Son post « IDENTIFY YOUR BODY TYPE » (41 k vues) : sa couverture, son test du poignet, la fiche mésomorphe, son assiette et ses quatre jours d’entraînement, sur son papier crème. Ses slides en 4:5 mises en 9:16 sans IA (`npm run reprendre -- 7697425397029309726 --etendre`) ; chacune de ses lignes relevée sur sa slide (outils/fg014.py), effacée sur son papier lissé (au masque de sa couleur quand un aliment la touche) et réécrite dans sa police (Playfair Display 900 serré et comprimé, son italique orange, Montserrat espacé, DM Sans) à sa taille et sur sa ligne de base ; ses séries en chiffres et ses numéros restent les siens. Sa slide Gymeo (sa dernière) devient la slide Calyra en 5e sur 9 : la vraie capture à la place de ses deux téléphones, son paragraphe devenu le témoignage « logging my meals in the Calyra app », ses six cases réécrites sur les repas, son logo et son bouton réécrits « Your plan · starts on the next slide ».",
 "images": {img(n): {"source": "@fitgirlglowup", "url": URL, "slide": n} for n in ordre},
 "slides": slides,
}
json.dump(post, open("posts/fg-014.json", "w"), ensure_ascii=False, indent=1, default=lambda o: o.item())
print("fg-014 écrit :", len(slides), "slides")
