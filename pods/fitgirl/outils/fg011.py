# fg-011 : « 75 exercises so you never get lost » (@fitgirlglowup, 7711797940137757983, 24/11, 95 k vues).
# Écrit posts/fg-011.json (python3 outils/fg011.py, depuis pods/fitgirl), puis `npm run rendu -- fg-011`.
# Ses slides en 4:5 mises en 9:16 sans IA (`npm run reprendre -- 7711797940137757983 --etendre`).
# Ses légendes sous chaque dessin sont relevées ici sur SES slides (texte prune sur ses cartes blanches) ; chaque
# légende est effacée (masque) et réécrite en Montserrat à sa taille et sur sa ligne de base, mesurées sur ses lettres.
# Sa slide Gymeo (8) devient la slide Calyra : la vraie capture à la place de ses deux téléphones, son logo et son
# bouton « GET GYMEO ON THE APP STORE » effacés, ses cartes réécrites, le témoignage « tracking my plates with the Calyra app ».
import json
import numpy as np
from PIL import Image, ImageFont
from scipy import ndimage

SRC = "7711797940137757983"; URL = f"https://www.tiktok.com/@fitgirlglowup/photo/{SRC}"
L = ['en', 'hu', 'sr', 'it', 'ro', 'pt-BR', 'tr']
img = lambda n: f"images/siennes/{SRC}/{n}.jpg"
PRUNE, PRUNE2, NOTE, VIOLET = "#421E46", "#4A2D4C", "#584658", "#9A5CC9"
F = {"montNoir": "polices/Montserrat-ExtraBold.ttf", "mont": "polices/Montserrat-Regular.ttf", "montDemi": "polices/Montserrat-SemiBold.ttf", "montMoyen": "polices/Montserrat-Medium.ttf"}
RIEN = [0, 0, 2, 2]

def font(p): return ImageFont.truetype(F[p], 100)
def cap(p): return -font(p).getbbox("H", anchor="ls")[1] / 100

def cale(p, texte, top, bottom):
    """Sa taille et sa ligne de base, depuis le haut et le bas de ses lettres."""
    t, b = font(p).getbbox(texte, anchor="ls")[1::2]
    s = 100 * (bottom - top) / (b - t)
    return s, top - t * s / 100

def largeur(p, texte, esp=0.0):
    f = font(p); return f.getlength(texte) + esp * 100 * max(0, len(texte) - 1)

def tailles(p, textes, base, l, esp=0.0, marge=0):
    out = {}
    for k, v in textes.items():
        lignes = v.replace("*", "").split("\n")
        w = max(largeur(p, x, esp) for x in lignes)
        out[k] = round(min(base, 100 * (l - marge) / w), 1)
    return out

def ligne(id, p, couleur, textes, her, top, bottom, x0, x1, efface=None, masque=None, esp=0.0, **k):
    """Une ligne écrite à sa taille, sa base posée sur la sienne ; la taille réduite dans une langue plus longue."""
    s, base = cale(p, her, top, bottom)
    c = cap(p)
    ts = tailles(p, textes, s, x1 - x0, esp)
    z = {"id": id, "type": "texte", "police": p, "couleur": couleur, "box": [int(x0), 0, int(x1 - x0), 0], "lignes": 1,
         "taille": round(s, 1), "tailles": ts, "vertical": "haut"}
    if esp: z["espacement"] = esp
    # « haut » : la base est à y + taille × capitale ; une langue réduite garde sa base.
    z["_base"] = base
    z.update(k)
    z["masque"] = masque or couleur
    z["efface"] = efface or RIEN
    return z

def finir(zs):
    """Les boîtes « haut » de chaque langue partagent une base : la boîte est placée pour la taille de base, et
    les langues réduites gardent la même base (un petit décalage vers le bas, sous sa ligne)."""
    out = []
    for z in zs:
        if "_base" in z:
            b = z.pop("_base")
            c = cap(z["police"])
            h = z["taille"] * (1.35 if z.get("lignes", 1) == 1 else 1.3 * z["lignes"])
            z["box"][1] = int(round(b - z["taille"] * c))
            z["box"][3] = int(round(h))
            z.pop("vertical", None) if False else None
        out.append(z)
    return out

# ---------- ses légendes, relevées ----------
def releve(n, cols, rows):
    a = np.asarray(Image.open(img(n)).convert("RGB")).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    M = (r + g + b < 420) & (r - g > 10) & (b - g > 15)
    res = []
    for (ry, rh) in rows:
        for (cx, cw) in cols:
            sub = M[ry + rh - 175: ry + rh, cx + 4: cx + cw - 4]
            rowsum = sub.sum(1)
            lignes, run = [], None
            for i, v in enumerate(rowsum):
                if v > 0:
                    run = [i, i] if run is None else [run[0], i]
                elif run is not None:
                    if i - run[1] > 2:
                        lignes.append(run); run = None
            if run is not None: lignes.append(run)
            lignes = [l for l in lignes if l[1] - l[0] >= 12 and sub[l[0]:l[1] + 1].sum() > 150]
            out = []
            for l0, l1 in lignes:
                cs = np.nonzero(sub[l0:l1 + 1].sum(0))[0]
                out.append([cx + 4 + int(cs.min()), ry + rh - 175 + l0, cx + 4 + int(cs.max()), ry + rh - 175 + l1])
            res.append({"tuile": [cx, ry, cw, rh], "lignes": out})
    return res

def legendes(n, cols, rows, her, trad):
    """her : ses légendes [(nom, sous-titre ou None)] ; trad[langue] : [(nom, sous-titre ou None)]."""
    zs = []
    for i, t in enumerate(releve(n, cols, rows)):
        cx, ry, cw, rh = t["tuile"]
        ls = t["lignes"]
        nom, sous = her[i]
        attendu = 1 + (sous is not None)
        assert len(ls) == attendu, (n, i, nom, ls)
        y0 = min(l[1] for l in ls); y1 = max(l[3] for l in ls)
        band = [cx + 6, y0 - 8, cw - 12, y1 - y0 + 17]
        x0, x1 = cx + 12, cx + cw - 12
        tn = {l: trad[l][i][0] for l in L}
        zs.append(ligne(f"n{i}", "montNoir", PRUNE, tn, nom, ls[0][1], ls[0][3] + 1, x0, x1, efface=band))
        if sous:
            ts = {l: trad[l][i][1] for l in L}
            zs.append(ligne(f"s{i}", "montMoyen", PRUNE2, ts, sous, ls[1][1], ls[1][3] + 1, x0, x1))
    return zs

def T(d):  # {langue: [(nom, sous)...]} depuis des lignes par langue
    return d

def en_tete(titre, her_t, t_box, sous=None, her_s=None, s_box=None, x=(40, 1040), t_lignes=1, pas=None):
    zs = []
    x0, x1 = x
    if t_lignes == 1:
        zs.append(ligne("titre", "montNoir", VIOLET, titre, her_t, t_box[1], t_box[3] + 1, x0, x1, esp=-0.015,
                        efface=[t_box[0] - 12, t_box[1] - 10, t_box[2] - t_box[0] + 24, t_box[3] - t_box[1] + 20]))
    else:
        # deux lignes : sa seconde ligne donne la taille, sa première la base de départ
        (l1, l2) = her_t
        s, base2 = cale("montNoir", l2, t_box[4], t_box[3] + 1)
        _, base1 = cale("montNoir", l1, t_box[1], t_box[5] + 1)
        c = cap("montNoir")
        ts = tailles("montNoir", titre, s, x1 - x0, -0.015)
        zs.append({"id": "titre", "type": "texte", "police": "montNoir", "couleur": VIOLET, "espacement": -0.015,
                   "box": [x0, int(round(base1 - s * c)), x1 - x0, int(round(base2 - base1 + s * 1.3))], "lignes": 2,
                   "pas": round((base2 - base1) / s, 3), "taille": round(s, 1), "tailles": ts, "vertical": "haut",
                   "masque": VIOLET, "efface": [t_box[0] - 12, t_box[1] - 10, t_box[2] - t_box[0] + 24, t_box[3] - t_box[1] + 20]})
    if sous:
        zs.append(ligne("sous", "montDemi", PRUNE, sous, her_s, s_box[1], s_box[3] + 1, 50, 1030))
    # Son titre et son sous-titre effacés ensemble sur son fond lavande lissé (sans dessin à cet endroit) :
    # aucun halo clair de ses lettres ne reste.
    bas = (s_box[3] if sous else t_box[3]) + 12
    zs.insert(0, {"id": "entete_fond", "type": "efface", "lisse": True, "box": [30, t_box[1] - 16, 1020, bas - t_box[1] + 16]})
    for z in zs:
        if z["id"] in ("titre", "sous"): z["efface"] = RIEN
    return zs

def note(id, textes, her, box, x=(60, 1020)):
    z = ligne(id, "montMoyen", NOTE, textes, her, box[1], box[3] + 1, x[0], x[1])
    z.pop("masque"); z["lisse"] = True; z["efface"] = [box[0] - 12, box[1] - 8, box[2] - box[0] + 24, box[3] - box[1] + 16]
    return z

# ---------- textes communs ----------
SWITCH = {'en': "6 exercises to switch up your training", 'hu': "6 gyakorlat, hogy változatos legyen az edzésed", 'sr': "6 vežbi da promeniš trening", 'it': "6 esercizi per variare il tuo allenamento", 'ro': "6 exerciții ca să-ți variezi antrenamentul", 'pt-BR': "6 exercícios para variar seu treino", 'tr': "Antrenmanını çeşitlendirmek için 6 hareket"}
OPTIONS = {'en': "These are exercise options, not a routine to do all on the same day.", 'hu': "Ezek választható gyakorlatok, nem egy napra szóló edzésterv.", 'sr': "Ovo su opcije vežbi, a ne rutina koju radiš sve istog dana.", 'it': "Sono opzioni di esercizi, non una routine da fare tutta nello stesso giorno.", 'ro': "Sunt opțiuni de exerciții, nu o rutină de făcut toată în aceeași zi.", 'pt-BR': "São opções de exercícios, não uma rotina para fazer tudo no mesmo dia.", 'tr': "Bunlar egzersiz seçenekleri, hepsini aynı gün yapacağın bir rutin değil."}
STIM = lambda n: {'en': f"{n} options to change up the stimulus", 'hu': f"{n} lehetőség, hogy új ingert adj", 'sr': f"{n} opcij{'a' if n > 4 else 'e'} da promeniš stimulus", 'it': f"{n} opzioni per cambiare lo stimolo", 'ro': f"{n} opțiuni ca să schimbi stimulul", 'pt-BR': f"{n} opções para mudar o estímulo", 'tr': f"Uyaranı değiştirmek için {n} seçenek"}

def par_langue(rows):
    """rows : liste de dicts {langue: (nom, sous)} → {langue: [(nom, sous)...]}"""
    return {l: [r[l] for r in rows] for l in L}

S = {}
# ---------- slide 1 : couverture ----------
PILLS = [  # (id, boîte de sa pastille, boîte de son texte, son texte, traductions)
 ("p_epaules", [29, 691, 190, 52], [46, 703, 219, 743], "Shoulders", {'en': "Shoulders", 'hu': "Váll", 'sr': "Ramena", 'it': "Spalle", 'ro': "Umeri", 'pt-BR': "Ombros", 'tr': "Omuz"}),
 ("p_poitrine", [29, 799, 158, 52], [63, 811, 160, 836], "Chest", {'en': "Chest", 'hu': "Mell", 'sr': "Grudi", 'it': "Petto", 'ro': "Piept", 'pt-BR': "Peito", 'tr': "Göğüs"}),
 ("p_biceps", [29, 900, 154, 52], [56, 911, 159, 943], "Biceps", {'en': "Biceps", 'hu': "Bicepsz", 'sr': "Biceps", 'it': "Bicipiti", 'ro': "Biceps", 'pt-BR': "Bíceps", 'tr': "Pazı"}),
 ("p_avantbras", [29, 1004, 164, 51], [42, 1017, 182, 1039], "Forearms", {'en': "Forearms", 'hu': "Alkar", 'sr': "Podlaktice", 'it': "Avambracci", 'ro': "Antebrațe", 'pt-BR': "Antebraços", 'tr': "Ön Kol"}),
 ("p_quads", [37, 1192, 166, 51], [68, 1203, 177, 1232], "Quads", {'en': "Quads", 'hu': "Négyfejű", 'sr': "Kvadricepsi", 'it': "Quadricipiti", 'ro': "Cvadricepși", 'pt-BR': "Quadríceps", 'tr': "Ön Bacak"}),
 ("p_abdos", [474, 913, 98, 51], [495, 924, 553, 949], "Abs", {'en': "Abs", 'hu': "Has", 'sr': "Trbuh", 'it': "Core", 'ro': "Core", 'pt-BR': "Core", 'tr': "Karın"}),
 ("p_trapezes", [871, 687, 178, 52], [915, 700, 1008, 731], "Traps", {'en': "Traps", 'hu': "Csuklya", 'sr': "Trapez", 'it': "Trapezio", 'ro': "Trapez", 'pt-BR': "Trapézio", 'tr': "Trapez"}),
 ("p_triceps", [896, 824, 158, 52], [918, 834, 1036, 867], "Triceps", {'en': "Triceps", 'hu': "Tricepsz", 'sr': "Triceps", 'it': "Tricipiti", 'ro': "Triceps", 'pt-BR': "Tríceps", 'tr': "Arka Kol"}),
 ("p_dos", [896, 927, 158, 52], [937, 938, 1015, 964], "Back", {'en': "Back", 'hu': "Hát", 'sr': "Leđa", 'it': "Schiena", 'ro': "Spate", 'pt-BR': "Costas", 'tr': "Sırt"}),
 ("p_fessiers", [894, 1072, 160, 52], [925, 1084, 1028, 1109], "Glutes", {'en': "Glutes", 'hu': "Farizom", 'sr': "Gluteusi", 'it': "Glutei", 'ro': "Fesieri", 'pt-BR': "Glúteos", 'tr': "Kalça"}),
 ("p_ischios", [873, 1212, 188, 53], [886, 1224, 1053, 1255], "Hamstrings", {'en': "Hamstrings", 'hu': "Combhajlító", 'sr': "Zadnja loža", 'it': "Femorali", 'ro': "Femurali", 'pt-BR': "Posteriores", 'tr': "Arka Bacak"}),
 ("p_mollets", [890, 1371, 164, 52], [920, 1382, 1030, 1407], "Calves", {'en': "Calves", 'hu': "Vádli", 'sr': "Listovi", 'it': "Polpacci", 'ro': "Gambe", 'pt-BR': "Panturrilha", 'tr': "Baldır"}),
]
z1 = []
for pid, (px, py, pw, ph), tb, her, tr in PILLS:
    # le centre de sa pastille ; son texte a parfois une bordure collée : sa taille prise sur « Chest »
    s, base = cale("montDemi", "Chest", 811, 837)
    c = cap("montDemi")
    yb = py + ph / 2 + s * c / 2
    z1.append({"id": pid, "type": "texte", "police": "montDemi", "couleur": PRUNE, "box": [px + 8, int(round(yb - s * c)), pw - 16, int(round(s * 1.3))],
               "lignes": 1, "taille": round(s, 1), "tailles": tailles("montDemi", tr, s, pw - 22), "vertical": "haut",
               "masque": PRUNE, "efface": [px + 6, py + 6, pw - 12, ph - 12]})
TITRE1 = {'en': "*75* exercises", 'hu': "*75* gyakorlat", 'sr': "*75* vežbi", 'it': "*75* esercizi", 'ro': "*75* de exerciții", 'pt-BR': "*75* exercícios", 'tr': "*75* egzersiz"}
SOUS1 = {'en': "so you never get lost", 'hu': "hogy soha ne tévedj el", 'sr': "da se nikad ne izgubiš", 'it': "per non perderti mai", 'ro': "ca să nu te pierzi niciodată", 'pt-BR': "para você nunca se perder", 'tr': "bir daha asla kaybolmaman için"}
s1t = ligne("titre", "montNoir", PRUNE, TITRE1, "75 exercises", 305, 419, 40, 1040, esp=-0.03, accent=VIOLET, policeAccent="montNoir", efface=[140, 296, 802, 132])
s1t["masque"] = PRUNE
s1v = {"id": "titre_violet", "type": "efface", "box": [140, 296, 200, 132], "masque": VIOLET}
s1s = ligne("sous", "montNoir", "#46214B", SOUS1, "so you never get lost", 452, 525, 40, 1040, esp=-0.02, efface=[155, 444, 770, 90])
s1t["_base"] -= 6; s1s["_base"] += 10  # la virgule de « ț » (exerciții) ne touche pas sa seconde ligne
S[1] = {"zones": [s1v, s1t, s1s] + z1, "t": {"titre": TITRE1, "sous": SOUS1, **{p[0]: p[4] for p in PILLS}}}

# ---------- slide 2 : Quads ----------
COL3 = lambda a, b, c: [a, b, c]
q2 = par_langue([
 {'en': ("Barbell", "Back Squat"), 'hu': ("Guggolás", "rúddal"), 'sr': ("Čučanj", "sa šipkom"), 'it': ("Squat", "con bilanciere"), 'ro': ("Genuflexiuni", "cu bara"), 'pt-BR': ("Agachamento", "com barra"), 'tr': ("Halter", "Squat")},
 {'en': ("Leg Press", "at 45°"), 'hu': ("Lábtoló", "45°-ban"), 'sr': ("Leg press", "pod 45°"), 'it': ("Leg press", "a 45°"), 'ro': ("Presă", "la 45°"), 'pt-BR': ("Leg press", "45°"), 'tr': ("Leg Press", "45°")},
 {'en': ("Hack", "Squat"), 'hu': ("Hack", "guggolás"), 'sr': ("Hak", "čučanj"), 'it': ("Hack", "squat"), 'ro': ("Hack", "squat"), 'pt-BR': ("Agachamento", "hack"), 'tr': ("Hack", "Squat")},
 {'en': ("Leg", "Extension"), 'hu': ("Lábnyújtás", "gépen"), 'sr': ("Ekstenzija", "nogu"), 'it': ("Leg", "extension"), 'ro': ("Extensii", "pentru picioare"), 'pt-BR': ("Cadeira", "extensora"), 'tr': ("Bacak", "Uzatma")},
 {'en': ("Dumbbell", "Lunges"), 'hu': ("Kitörés", "kézisúlyzóval"), 'sr': ("Iskoraci", "sa bučicama"), 'it': ("Affondi", "con manubri"), 'ro': ("Fandări", "cu gantere"), 'pt-BR': ("Avanço", "com halteres"), 'tr': ("Dambıllı", "Lunge")},
 {'en': ("Reverse", "Nordic Curl"), 'hu': ("Fordított", "nordic curl"), 'sr': ("Obrnuti", "nordijski pregib"), 'it': ("Nordic curl", "inverso"), 'ro': ("Nordic curl", "inversat"), 'pt-BR': ("Nordic", "reverso"), 'tr': ("Ters", "Nordic Curl")},
])
HER2 = [("Barbell", "Back Squat"), ("Leg Press", "at 45°"), ("Hack", "Squat"), ("Leg", "Extension"), ("Dumbbell", "Lunges"), ("Reverse", "Nordic Curl")]
T2 = {'en': "Quads", 'hu': "Combfeszítő", 'sr': "Kvadricepsi", 'it': "Quadricipiti", 'ro': "Cvadricepși", 'pt-BR': "Quadríceps", 'tr': "Ön Bacak"}
F2 = {'en': "These are alternatives. Your choice and volume depend on your routine.", 'hu': "Ezek alternatívák. A választás és a mennyiség az edzéstervedtől függ.", 'sr': "Ovo su alternative. Izbor i obim zavise od tvoje rutine.", 'it': "Sono alternative. Scelta e volume dipendono dalla tua routine.", 'ro': "Sunt alternative. Alegerea și volumul depind de rutina ta.", 'pt-BR': "São alternativas. A escolha e o volume dependem da sua rotina.", 'tr': "Bunlar alternatif. Seçim ve hacim rutinine bağlı."}
S[2] = {"zones": en_tete(T2, "Quads", [302, 309, 779, 431], STIM(6), "6 options to change up the stimulus", [178, 443, 901, 482])
        + legendes(2, [(34, 325), (376, 327), (719, 326)], [(532, 522), (1073, 519)], HER2, q2)
        + [note("note", F2, "These are alternatives. Your choice and volume depend on your routine.", [101, 1627, 977, 1648])],
        "t": {"titre": T2, "sous": STIM(6), "note": F2}, "leg": q2}

# ---------- slide 3 : Side Glutes ----------
HER3 = [("Reclined Hip", "Abduction Machine"), ("Hip Abduction", "Machine"), ("Cable Hip", "Abduction"), ("Side-Lying", "Hip Abduction"), ("Diagonal Cable", "Abduction"), ("Clamshell", None)]
q3 = par_langue([
 {'en': ("Reclined Hip", "Abduction Machine"), 'hu': ("Csípőtávolító gép", "döntött háttámlával"), 'sr': ("Abdukcija kuka", "na mašini, zavaljeno"), 'it': ("Abductor", "schienale reclinato"), 'ro': ("Abducție șold", "la aparat, înclinat"), 'pt-BR': ("Abdução de quadril", "máquina reclinada"), 'tr': ("Yatık Abduktor", "Makinesi")},
 {'en': ("Hip Abduction", "Machine"), 'hu': ("Csípőtávolítás", "gépen"), 'sr': ("Abdukcija kuka", "na mašini"), 'it': ("Abduzione anca", "alla macchina"), 'ro': ("Abducție șold", "la aparat"), 'pt-BR': ("Abdução de quadril", "na máquina"), 'tr': ("Kalça Abdüksiyon", "Makinesi")},
 {'en': ("Cable Hip", "Abduction"), 'hu': ("Kábeles", "csípőtávolítás"), 'sr': ("Abdukcija kuka", "na sajli"), 'it': ("Abduzione anca", "ai cavi"), 'ro': ("Abducție șold", "la cablu"), 'pt-BR': ("Abdução de quadril", "no cabo"), 'tr': ("Kablolu Kalça", "Abdüksiyonu")},
 {'en': ("Side-Lying", "Hip Abduction"), 'hu': ("Oldalfekvő", "csípőtávolítás"), 'sr': ("Abdukcija kuka", "ležeći na boku"), 'it': ("Abduzione anca", "sul fianco"), 'ro': ("Abducție șold", "culcat pe o parte"), 'pt-BR': ("Abdução de quadril", "deitada de lado"), 'tr': ("Yan Yatarak", "Kalça Abdüksiyonu")},
 {'en': ("Diagonal Cable", "Abduction"), 'hu': ("Átlós kábeles", "távolítás"), 'sr': ("Dijagonalna", "abdukcija na sajli"), 'it': ("Abduzione", "diagonale ai cavi"), 'ro': ("Abducție", "diagonală la cablu"), 'pt-BR': ("Abdução", "diagonal no cabo"), 'tr': ("Çapraz Kablo", "Abdüksiyon")},
 {'en': ("Clamshell", None), 'hu': ("Kagyló", None), 'sr': ("Školjka", None), 'it': ("Clamshell", None), 'ro': ("Clamshell", None), 'pt-BR': ("Ostra", None), 'tr': ("İstiridye", None)},
])
T3 = {'en': "Side Glutes", 'hu': "Oldalsó farizom", 'sr': "Bočni gluteusi", 'it': "Glutei laterali", 'ro': "Fesieri laterali", 'pt-BR': "Glúteo lateral", 'tr': "Yan Kalça"}
SS3 = {'en': "6 hip abduction and rotation options", 'hu': "6 csípőtávolító és -forgató gyakorlat", 'sr': "6 opcija za abdukciju i rotaciju kuka", 'it': "6 opzioni di abduzione e rotazione dell’anca", 'ro': "6 opțiuni de abducție și rotație a șoldului", 'pt-BR': "6 opções de abdução e rotação de quadril", 'tr': "6 kalça abdüksiyon ve rotasyon seçeneği"}
F3 = {'en': "Other muscles help too. There’s no such thing as full isolation.", 'hu': "Más izmok is besegítenek. Teljes izoláció nem létezik.", 'sr': "I drugi mišići pomažu. Potpuna izolacija ne postoji.", 'it': "Anche altri muscoli aiutano. L’isolamento totale non esiste.", 'ro': "Ajută și alți mușchi. Izolarea totală nu există.", 'pt-BR': "Outros músculos também ajudam. Isolamento total não existe.", 'tr': "Başka kaslar da yardım eder. Tam izolasyon diye bir şey yok."}
S[3] = {"zones": en_tete(T3, "Side Glutes", [225, 274, 858, 366], SS3, "6 hip abduction and rotation options", [177, 395, 904, 432])
        + legendes(3, [(36, 321), (376, 326), (719, 323)], [(483, 539), (1042, 506)], HER3, q3)
        + [note("note", F3, "Other muscles help too. There’s no such thing as full isolation.", [132, 1597, 948, 1622])],
        "t": {"titre": T3, "sous": SS3, "note": F3}, "leg": q3}

# ---------- slide 4 : Back ----------
HER4 = [("Seated", "Cable Row"), ("Lat Pulldown", "underhand grip"), ("Bent-Over Row", "underhand grip"), ("Lat Pulldown", "overhand grip"), ("Straight-Arm", "Pulldown"), ("Machine", "Pulldown")]
q4 = par_langue([
 {'en': ("Seated", "Cable Row"), 'hu': ("Ülő", "kábeles evezés"), 'sr': ("Veslanje", "na sajli, sedeći"), 'it': ("Pulley", "basso"), 'ro': ("Ramat", "la cablu, șezând"), 'pt-BR': ("Remada", "sentada no cabo"), 'tr': ("Oturarak", "Kablo Row")},
 {'en': ("Lat Pulldown", "underhand grip"), 'hu': ("Lehúzás", "fordított fogással"), 'sr': ("Lat povlačenje", "podhvatom"), 'it': ("Lat machine", "presa supina"), 'ro': ("Helcometru", "priză supinată"), 'pt-BR': ("Puxada", "pegada supinada"), 'tr': ("Lat Pulldown", "ters tutuş")},
 {'en': ("Bent-Over Row", "underhand grip"), 'hu': ("Döntött evezés", "fordított fogással"), 'sr': ("Veslanje u pretklonu", "podhvatom"), 'it': ("Rematore", "presa supina"), 'ro': ("Ramat aplecat", "priză supinată"), 'pt-BR': ("Remada curvada", "pegada supinada"), 'tr': ("Eğilerek Row", "ters tutuş")},
 {'en': ("Lat Pulldown", "overhand grip"), 'hu': ("Lehúzás", "felső fogással"), 'sr': ("Lat povlačenje", "nathvatom"), 'it': ("Lat machine", "presa prona"), 'ro': ("Helcometru", "priză pronată"), 'pt-BR': ("Puxada", "pegada pronada"), 'tr': ("Lat Pulldown", "düz tutuş")},
 {'en': ("Straight-Arm", "Pulldown"), 'hu': ("Nyújtott karos", "lehúzás"), 'sr': ("Povlačenje", "opruženim rukama"), 'it': ("Pulldown", "a braccia tese"), 'ro': ("Pulldown", "cu brațele întinse"), 'pt-BR': ("Pulldown", "braços estendidos"), 'tr': ("Düz Kol", "Pulldown")},
 {'en': ("Machine", "Pulldown"), 'hu': ("Gépi", "lehúzás"), 'sr': ("Povlačenje", "na mašini"), 'it': ("Pulldown", "alla macchina"), 'ro': ("Pulldown", "la aparat"), 'pt-BR': ("Puxada", "na máquina"), 'tr': ("Makine", "Pulldown")},
])
T4 = {'en': "Back", 'hu': "Hát", 'sr': "Leđa", 'it': "Schiena", 'ro': "Spate", 'pt-BR': "Costas", 'tr': "Sırt"}
S[4] = {"zones": en_tete(T4, "Back", [335, 291, 747, 414], SWITCH, "6 exercises to switch up your training", [178, 431, 902, 469])
        + legendes(4, [(34, 326), (377, 331), (717, 329)], [(502, 534), (1050, 533)], HER4, q4)
        + [note("note", OPTIONS, "These are exercise options, not a routine to do all on the same day.", [120, 1618, 960, 1643])],
        "t": {"titre": T4, "sous": SWITCH, "note": OPTIONS}, "leg": q4}

# ---------- slide 5 : Stretching + Mobility / Lower Body ----------
HER5 = [("Hamstring", "Stretch"), ("90/90 Hip", "Mobility"), ("Adductor", "Stretch"), ("Lateral Hip", "Mobility"), ("Hip Flexor", "Stretch"), ("Ankle", "Mobility")]
q5 = par_langue([
 {'en': ("Hamstring", "Stretch"), 'hu': ("Combhajlító", "nyújtás"), 'sr': ("Istezanje", "zadnje lože"), 'it': ("Allungamento", "femorali"), 'ro': ("Întindere", "femurali"), 'pt-BR': ("Alongamento", "de posteriores"), 'tr': ("Arka Bacak", "Esnetme")},
 {'en': ("90/90 Hip", "Mobility"), 'hu': ("90/90 csípő", "mobilitás"), 'sr': ("90/90 kuk", "mobilnost"), 'it': ("Anca 90/90", "mobilità"), 'ro': ("Șold 90/90", "mobilitate"), 'pt-BR': ("Quadril 90/90", "mobilidade"), 'tr': ("90/90 Kalça", "Mobilite")},
 {'en': ("Adductor", "Stretch"), 'hu': ("Combközelítő", "nyújtás"), 'sr': ("Istezanje", "aduktora"), 'it': ("Allungamento", "adduttori"), 'ro': ("Întindere", "adductori"), 'pt-BR': ("Alongamento", "de adutores"), 'tr': ("İç Bacak", "Esnetme")},
 {'en': ("Lateral Hip", "Mobility"), 'hu': ("Oldalsó csípő", "mobilitás"), 'sr': ("Bočni kuk", "mobilnost"), 'it': ("Anca laterale", "mobilità"), 'ro': ("Șold lateral", "mobilitate"), 'pt-BR': ("Quadril lateral", "mobilidade"), 'tr': ("Yan Kalça", "Mobilite")},
 {'en': ("Hip Flexor", "Stretch"), 'hu': ("Csípőhajlító", "nyújtás"), 'sr': ("Istezanje", "pregibača kuka"), 'it': ("Allungamento", "flessori dell’anca"), 'ro': ("Întindere", "flexori de șold"), 'pt-BR': ("Alongamento", "flexor do quadril"), 'tr': ("Kalça Fleksör", "Esnetme")},
 {'en': ("Ankle", "Mobility"), 'hu': ("Boka", "mobilitás"), 'sr': ("Skočni zglob", "mobilnost"), 'it': ("Caviglia", "mobilità"), 'ro': ("Gleznă", "mobilitate"), 'pt-BR': ("Tornozelo", "mobilidade"), 'tr': ("Ayak Bileği", "Mobilite")},
])
T5 = {'en': "Stretching + Mobility\nLower Body", 'hu': "Nyújtás + mobilitás\nAlsótest", 'sr': "Istezanje + mobilnost\nDonji deo tela", 'it': "Stretching + mobilità\nParte inferiore", 'ro': "Stretching + mobilitate\nPartea inferioară", 'pt-BR': "Alongamento + mobilidade\nParte inferior", 'tr': "Esneme + Mobilite\nAlt Vücut"}
SS5 = {'en': "6 moves to explore your range of motion", 'hu': "6 mozdulat a mozgástartományod felfedezéséhez", 'sr': "6 pokreta da istražiš svoj obim pokreta", 'it': "6 movimenti per esplorare la tua mobilità", 'ro': "6 mișcări ca să-ți explorezi amplitudinea", 'pt-BR': "6 movimentos para explorar sua amplitude", 'tr': "Hareket açıklığını keşfetmek için 6 hareket"}
F5 = {'en': "Comfortable, painless range. Don’t force it or make sudden moves.", 'hu': "Kényelmes, fájdalommentes tartomány. Ne erőltesd, és ne rántsd.", 'sr': "Udoban opseg, bez bola. Ne forsiraj i bez naglih pokreta.", 'it': "Ampiezza comoda e senza dolore. Non forzare, niente movimenti bruschi.", 'ro': "Amplitudine confortabilă, fără durere. Nu forța, fără mișcări bruște.", 'pt-BR': "Amplitude confortável e sem dor. Não force nem faça movimentos bruscos.", 'tr': "Rahat, ağrısız bir açıklık. Zorlama, ani hareket yapma."}
S[5] = {"zones": en_tete(T5, ("Stretching + Mobility", "Lower Body"), [116, 246, 967, 412, 336, 330], SS5, "6 moves to explore your range of motion", [145, 421, 934, 459], t_lignes=2)
        + legendes(5, [(49, 314), (382, 316), (717, 313)], [(489, 545), (1049, 550)], HER5, q5)
        + [note("note", F5, "Comfortable, pain-free range. Don’t force it or make sudden moves.", [115, 1630, 964, 1655])],
        "t": {"titre": T5, "sous": SS5, "note": F5}, "leg": q5}

# ---------- slide 6 : Triceps ----------
HER6 = [("Triceps Pushdown", "straight bar"), ("Triceps Pushdown", "rope"), ("Skull Crushers", "with dumbbells"), ("Overhead Extension", "with dumbbell"), ("Cable Triceps", "Kickback"), ("Overhead Cable", "Extension")]
q6 = par_langue([
 {'en': ("Triceps Pushdown", "straight bar"), 'hu': ("Tricepsz letolás", "egyenes rúddal"), 'sr': ("Potisak za triceps", "ravnom šipkom"), 'it': ("Pushdown tricipiti", "barra dritta"), 'ro': ("Extensii triceps", "cu bara dreaptă"), 'pt-BR': ("Tríceps pulley", "barra reta"), 'tr': ("Triceps Pushdown", "düz bar")},
 {'en': ("Triceps Pushdown", "rope"), 'hu': ("Tricepsz letolás", "kötéllel"), 'sr': ("Potisak za triceps", "konopcem"), 'it': ("Pushdown tricipiti", "con corda"), 'ro': ("Extensii triceps", "cu frânghia"), 'pt-BR': ("Tríceps pulley", "na corda"), 'tr': ("Triceps Pushdown", "halat")},
 {'en': ("Skull Crushers", "with dumbbells"), 'hu': ("Homlokra engedés", "kézisúlyzóval"), 'sr': ("Francuski potisak", "bučicama"), 'it': ("French press", "con manubri"), 'ro': ("Skull crushers", "cu gantere"), 'pt-BR': ("Tríceps testa", "com halteres"), 'tr': ("Skull Crusher", "dambılla")},
 {'en': ("Overhead Extension", "with dumbbell"), 'hu': ("Fej feletti nyújtás", "kézisúlyzóval"), 'sr': ("Ekstenzija iznad glave", "bučicom"), 'it': ("Estensione overhead", "con manubrio"), 'ro': ("Extensii peste cap", "cu gantera"), 'pt-BR': ("Tríceps francês", "com halter"), 'tr': ("Baş Üstü Uzatma", "dambılla")},
 {'en': ("Cable Triceps", "Kickback"), 'hu': ("Kábeles tricepsz", "hátranyújtás"), 'sr': ("Kikbek za triceps", "na sajli"), 'it': ("Kickback tricipiti", "ai cavi"), 'ro': ("Kickback triceps", "la cablu"), 'pt-BR': ("Tríceps coice", "no cabo"), 'tr': ("Kablo Triceps", "Kickback")},
 {'en': ("Overhead Cable", "Extension"), 'hu': ("Kábeles nyújtás", "fej felett"), 'sr': ("Ekstenzija na sajli", "iznad glave"), 'it': ("Estensioni ai cavi", "sopra la testa"), 'ro': ("Extensii la cablu", "peste cap"), 'pt-BR': ("Tríceps francês", "no cabo"), 'tr': ("Baş Üstü Kablo", "Uzatma")},
])
T6 = {'en': "Triceps", 'hu': "Tricepsz", 'sr': "Triceps", 'it': "Tricipiti", 'ro': "Triceps", 'pt-BR': "Tríceps", 'tr': "Arka Kol"}
S[6] = {"zones": en_tete(T6, "Triceps", [304, 254, 774, 376], SWITCH, "6 exercises to switch up your training", [213, 384, 865, 420])
        + legendes(6, [(39, 322), (379, 321), (718, 323)], [(475, 569), (1061, 558)], HER6, q6)
        + [note("note", OPTIONS, "These are exercise options, not a routine to do all on the same day.", [135, 1644, 947, 1668])],
        "t": {"titre": T6, "sous": SWITCH, "note": OPTIONS}, "leg": q6}

# ---------- slide 7 : Biceps ----------
HER7 = [("Alternating", "Dumbbell Curl"), ("Incline", "Dumbbell Curl"), ("Cable", "Hammer Curl"), ("Standing", "Dumbbell Curl"), ("Dumbbell", "Hammer Curl"), ("Concentration", "Curl")]
q7 = par_langue([
 {'en': ("Alternating", "Dumbbell Curl"), 'hu': ("Váltott", "bicepszhajlítás"), 'sr': ("Naizmenični", "pregib s bučicama"), 'it': ("Curl alternato", "con manubri"), 'ro': ("Flexii alternative", "cu gantere"), 'pt-BR': ("Rosca alternada", "com halteres"), 'tr': ("Dönüşümlü", "Dambıl Curl")},
 {'en': ("Incline", "Dumbbell Curl"), 'hu': ("Döntött padon", "bicepszhajlítás"), 'sr': ("Pregib s bučicama", "na kosoj klupi"), 'it': ("Curl su panca", "inclinata"), 'ro': ("Flexii cu gantere", "pe banca înclinată"), 'pt-BR': ("Rosca inclinada", "com halteres"), 'tr': ("İncline", "Dambıl Curl")},
 {'en': ("Cable", "Hammer Curl"), 'hu': ("Kábeles", "kalapácshajlítás"), 'sr': ("Čekić pregib", "na sajli"), 'it': ("Curl a martello", "ai cavi"), 'ro': ("Flexii ciocan", "la cablu"), 'pt-BR': ("Rosca martelo", "no cabo"), 'tr': ("Kablo", "Hammer Curl")},
 {'en': ("Standing", "Dumbbell Curl"), 'hu': ("Álló", "bicepszhajlítás"), 'sr': ("Pregib s bučicama", "stojeći"), 'it': ("Curl con manubri", "in piedi"), 'ro': ("Flexii cu gantere", "din picioare"), 'pt-BR': ("Rosca direta", "com halteres"), 'tr': ("Ayakta", "Dambıl Curl")},
 {'en': ("Dumbbell", "Hammer Curl"), 'hu': ("Kézisúlyzós", "kalapácshajlítás"), 'sr': ("Čekić pregib", "s bučicama"), 'it': ("Curl a martello", "con manubri"), 'ro': ("Flexii ciocan", "cu gantere"), 'pt-BR': ("Rosca martelo", "com halteres"), 'tr': ("Dambıl", "Hammer Curl")},
 {'en': ("Concentration", "Curl"), 'hu': ("Koncentrált", "bicepszhajlítás"), 'sr': ("Koncentrisani", "pregib"), 'it': ("Curl", "di concentrazione"), 'ro': ("Flexii", "concentrate"), 'pt-BR': ("Rosca", "concentrada"), 'tr': ("Konsantrasyon", "Curl")},
])
T7 = {'en': "Biceps", 'hu': "Bicepsz", 'sr': "Biceps", 'it': "Bicipiti", 'ro': "Biceps", 'pt-BR': "Bíceps", 'tr': "Pazı"}
S[7] = {"zones": en_tete(T7, "Biceps", [316, 270, 767, 404], SWITCH, "6 exercises to switch up your training", [200, 408, 884, 445])
        + legendes(7, [(34, 327), (376, 323), (716, 329)], [(484, 545), (1046, 544)], HER7, q7)
        + [note("note", OPTIONS, "These are exercise options, not a routine to do all on the same day.", [144, 1626, 938, 1650])],
        "t": {"titre": T7, "sous": SWITCH, "note": OPTIONS}, "leg": q7}

# ---------- slide 9 : Calves ----------
HER9 = [("Standing Calf Raise", "with dumbbells"), ("Calf Raise", "on horizontal leg press"), ("Calf Raise", "on 45° leg press"), ("Seated Calf Raise", "with dumbbells")]
q9 = par_langue([
 {'en': ("Standing Calf Raise", "with dumbbells"), 'hu': ("Álló vádliemelés", "kézisúlyzóval"), 'sr': ("Podizanje na prste", "stojeći, s bučicama"), 'it': ("Calf raise in piedi", "con manubri"), 'ro': ("Ridicări pe vârfuri", "din picioare, cu gantere"), 'pt-BR': ("Panturrilha em pé", "com halteres"), 'tr': ("Ayakta Baldır", "dambılla")},
 {'en': ("Calf Raise", "on horizontal leg press"), 'hu': ("Vádliemelés", "vízszintes lábtolón"), 'sr': ("Podizanje na prste", "na horizontalnoj leg presi"), 'it': ("Calf raise", "alla leg press orizzontale"), 'ro': ("Ridicări pe vârfuri", "la presa orizontală"), 'pt-BR': ("Panturrilha", "no leg press horizontal"), 'tr': ("Baldır Kaldırma", "yatay leg press’te")},
 {'en': ("Calf Raise", "on 45° leg press"), 'hu': ("Vádliemelés", "45°-os lábtolón"), 'sr': ("Podizanje na prste", "na leg presi od 45°"), 'it': ("Calf raise", "alla leg press a 45°"), 'ro': ("Ridicări pe vârfuri", "la presa la 45°"), 'pt-BR': ("Panturrilha", "no leg press 45°"), 'tr': ("Baldır Kaldırma", "45° leg press’te")},
 {'en': ("Seated Calf Raise", "with dumbbells"), 'hu': ("Ülő vádliemelés", "kézisúlyzóval"), 'sr': ("Podizanje na prste", "sedeći, s bučicama"), 'it': ("Calf raise seduta", "con manubri"), 'ro': ("Ridicări pe vârfuri", "șezând, cu gantere"), 'pt-BR': ("Panturrilha sentada", "com halteres"), 'tr': ("Oturarak Baldır", "dambılla")},
])
T9 = {'en': "Calves", 'hu': "Vádli", 'sr': "Listovi", 'it': "Polpacci", 'ro': "Gambe", 'pt-BR': "Panturrilhas", 'tr': "Baldır"}
F9 = {'en': "Move at the ankle. Keep your knees steady and your feet planted.", 'hu': "A bokából mozogj. A térded maradjon stabil, a talpad a talajon.", 'sr': "Pokret je iz skočnog zgloba. Kolena mirna, stopala čvrsto na podu.", 'it': "Muoviti dalla caviglia. Ginocchia ferme e piedi ben piantati.", 'ro': "Mișcarea vine din gleznă. Genunchii stabili, tălpile bine fixate.", 'pt-BR': "Mova o tornozelo. Joelhos firmes e pés bem apoiados.", 'tr': "Hareket ayak bileğinden. Dizlerin sabit, ayakların yere bassın."}
S[9] = {"zones": en_tete(T9, "Calves", [317, 221, 775, 328], STIM(4), "4 options to change up the stimulus", [193, 354, 892, 393])
        + legendes(9, [(38, 493), (549, 493)], [(434, 572), (1026, 579)], HER9, q9)
        + [note("note", F9, "Move at the ankle. Keep your knees steady to your feet planted.", [115, 1647, 971, 1673])],
        "t": {"titre": T9, "sous": STIM(4), "note": F9}, "leg": q9}

# ---------- slide 10 : Chest ----------
HER10 = [("Flat Barbell", "Bench Press"), ("Incline Barbell", "Bench Press"), ("Flat Dumbbell", "Bench Press"), ("Incline Dumbbell", "Bench Press"), ("Push-Ups", None), ("Machine", "Chest Fly")]
q10 = par_langue([
 {'en': ("Flat Barbell", "Bench Press"), 'hu': ("Fekvenyomás", "rúddal"), 'sr': ("Bench press", "sa šipkom"), 'it': ("Panca piana", "con bilanciere"), 'ro': ("Împins la piept", "cu bara"), 'pt-BR': ("Supino reto", "com barra"), 'tr': ("Düz Bench Press", "halterle")},
 {'en': ("Incline Barbell", "Bench Press"), 'hu': ("Ferde fekvenyomás", "rúddal"), 'sr': ("Kosi bench press", "šipkom"), 'it': ("Panca inclinata", "con bilanciere"), 'ro': ("Împins înclinat", "cu bara"), 'pt-BR': ("Supino inclinado", "com barra"), 'tr': ("İncline Bench Press", "halterle")},
 {'en': ("Flat Dumbbell", "Bench Press"), 'hu': ("Fekvenyomás", "kézisúlyzóval"), 'sr': ("Bench press", "sa bučicama"), 'it': ("Panca piana", "con manubri"), 'ro': ("Împins la piept", "cu gantere"), 'pt-BR': ("Supino reto", "com halteres"), 'tr': ("Düz Bench Press", "dambılla")},
 {'en': ("Incline Dumbbell", "Bench Press"), 'hu': ("Ferde fekvenyomás", "kézisúlyzóval"), 'sr': ("Kosi bench press", "bučicama"), 'it': ("Panca inclinata", "con manubri"), 'ro': ("Împins înclinat", "cu gantere"), 'pt-BR': ("Supino inclinado", "com halteres"), 'tr': ("İncline Bench Press", "dambılla")},
 {'en': ("Push-Ups", None), 'hu': ("Fekvőtámasz", None), 'sr': ("Sklekovi", None), 'it': ("Piegamenti", None), 'ro': ("Flotări", None), 'pt-BR': ("Flexões", None), 'tr': ("Şınav", None)},
 {'en': ("Machine", "Chest Fly"), 'hu': ("Gépi", "mellbehúzás"), 'sr': ("Razvlačenje", "na mašini"), 'it': ("Croci", "alla macchina"), 'ro': ("Fluturări", "la aparat"), 'pt-BR': ("Crucifixo", "na máquina"), 'tr': ("Makine", "Chest Fly")},
])
T10 = {'en': "Chest", 'hu': "Mell", 'sr': "Grudi", 'it': "Petto", 'ro': "Piept", 'pt-BR': "Peito", 'tr': "Göğüs"}
F10 = dict(OPTIONS, en="These are exercise options, not a plan to do all in the same day.")
S[10] = {"zones": en_tete(T10, "Chest", [347, 271, 732, 375], SWITCH, "6 exercises to switch up your training", [176, 398, 903, 438])
         + legendes(10, [(32, 330), (373, 331), (712, 334)], [(485, 542), (1045, 532)], HER10, q10)
         + [note("note", F10, "These are exercise options, not a plan to do all in the same day.", [123, 1615, 957, 1640])],
         "t": {"titre": T10, "sous": SWITCH, "note": F10}, "leg": q10}

# ---------- slide 11 : Stretching + Mobility / Upper Body ----------
HER11 = [("Single-Arm", "Chest Stretch"), ("Shoulder Stretch", "with a dowel"), ("Thoracic Rotation", "on all fours"), ("Thoracic Rotation", "lying on your side"), ("Thoracic Rotation", "against the wall")]
q11 = par_langue([
 {'en': ("Single-Arm", "Chest Stretch"), 'hu': ("Egykaros", "mellnyújtás"), 'sr': ("Istezanje grudi", "jednom rukom"), 'it': ("Allungamento petto", "un braccio"), 'ro': ("Întindere piept", "cu un braț"), 'pt-BR': ("Alongar o peito", "um braço"), 'tr': ("Tek Kol", "Göğüs Esnetme")},
 {'en': ("Shoulder Stretch", "with a dowel"), 'hu': ("Vállnyújtás", "bottal"), 'sr': ("Istezanje ramena", "sa štapom"), 'it': ("Allungamento spalle", "con un bastone"), 'ro': ("Întindere umeri", "cu un baston"), 'pt-BR': ("Alongar o ombro", "com bastão"), 'tr': ("Omuz Esnetme", "sopayla")},
 {'en': ("Thoracic Rotation", "on all fours"), 'hu': ("Háti forgatás", "négykézláb"), 'sr': ("Torakalna rotacija", "na sve četiri"), 'it': ("Rotazione toracica", "a quattro zampe"), 'ro': ("Rotație toracică", "în patru labe"), 'pt-BR': ("Rotação torácica", "em quatro apoios"), 'tr': ("Torasik Rotasyon", "dört ayak üstünde")},
 {'en': ("Thoracic Rotation", "lying on your side"), 'hu': ("Háti forgatás", "oldalt fekve"), 'sr': ("Torakalna rotacija", "ležeći na boku"), 'it': ("Rotazione toracica", "sdraiata sul fianco"), 'ro': ("Rotație toracică", "culcat pe o parte"), 'pt-BR': ("Rotação torácica", "deitada de lado"), 'tr': ("Torasik Rotasyon", "yan yatarak")},
 {'en': ("Thoracic Rotation", "against the wall"), 'hu': ("Háti forgatás", "falnak támaszkodva"), 'sr': ("Torakalna rotacija", "uz zid"), 'it': ("Rotazione toracica", "al muro"), 'ro': ("Rotație toracică", "la perete"), 'pt-BR': ("Rotação torácica", "na parede"), 'tr': ("Torasik Rotasyon", "duvara karşı")},
])
T11 = {'en': "Stretching + Mobility\nUpper Body", 'hu': "Nyújtás + mobilitás\nFelsőtest", 'sr': "Istezanje + mobilnost\nGornji deo tela", 'it': "Stretching + mobilità\nParte superiore", 'ro': "Stretching + mobilitate\nPartea superioară", 'pt-BR': "Alongamento + mobilidade\nParte superior", 'tr': "Esneme + Mobilite\nÜst Vücut"}
SS11 = {'en': "5 moves to explore with control", 'hu': "5 mozdulat, kontrolláltan", 'sr': "5 pokreta, uz kontrolu", 'it': "5 movimenti da esplorare con controllo", 'ro': "5 mișcări de explorat cu control", 'pt-BR': "5 movimentos para explorar com controle", 'tr': "Kontrollü keşfetmek için 5 hareket"}
F11a = {'en': "Gentle moves, don’t force your range.", 'hu': "Lágy mozdulatok, ne erőltesd.", 'sr': "Nežni pokreti, ne forsiraj opseg.", 'it': "Movimenti dolci, non forzare.", 'ro': "Mișcări blânde, nu forța amplitudinea.", 'pt-BR': "Movimentos suaves, não force a amplitude.", 'tr': "Yumuşak hareketler, zorlama."}
F11b = {'en': "You don’t need to do them all in one session.", 'hu': "Nem kell mindet egy edzésen megcsinálnod.", 'sr': "Ne moraš da ih radiš sve u jednom treningu.", 'it': "Non devi farli tutti in una sola sessione.", 'ro': "Nu trebuie să le faci pe toate într-o sesiune.", 'pt-BR': "Você não precisa fazer todos numa sessão só.", 'tr': "Hepsini tek seansta yapman gerekmez."}
S[11] = {"zones": en_tete(T11, ("Stretching + Mobility", "Upper Body"), [143, 249, 958, 422, 342, 337], SS11, "5 moves to explore with control", [264, 433, 818, 469], t_lignes=2)
         + legendes(11, [(36, 325), (381, 315), (713, 332)], [(505, 533)], HER11[:3], {l: q11[l][:3] for l in L})
         + [dict(z, id=z["id"].replace("n", "n_b", 1) if z["id"].startswith("n") else z["id"].replace("s", "s_b", 1)) for z in legendes(11, [(36, 499), (553, 491)], [(1059, 491)], HER11[3:], {l: q11[l][3:] for l in L})]
         + [note("note", F11a, "Gentle moves, don’t force your range.", [276, 1583, 806, 1612]),
            note("note2", F11b, "You don’t need to them all in one session.", [231, 1623, 854, 1645])],
         "t": {"titre": T11, "sous": SS11, "note": F11a, "note2": F11b}, "leg": q11, "leg_split": 3}

# ---------- slide 8 : la slide Calyra (sa slide Gymeo) ----------
TETE = {'en': "MY BONUS TIP", 'hu': "BÓNUSZ TIPP", 'sr': "BONUS SAVET", 'it': "BONUS", 'ro': "SFAT BONUS", 'pt-BR': "DICA BÔNUS", 'tr': "BONUS İPUCU"}
C1 = {'en': "*75* exercises.", 'hu': "*75* gyakorlat.", 'sr': "*75* vežbi.", 'it': "*75* esercizi.", 'ro': "*75* de exerciții.", 'pt-BR': "*75* exercícios.", 'tr': "*75* egzersiz."}
C2 = {'en': "*1* app for what I eat.", 'hu': "*1* alkalmazás arra, amit eszem.", 'sr': "*1* aplikacija za ono što jedem.", 'it': "*1* app per quello che mangio.", 'ro': "*1* aplicație pentru ce mănânc.", 'pt-BR': "*1* app para o que eu como.", 'tr': "Yediklerim için *1* uygulama."}
NB = " "
CP = {'en': f"What actually changed things for me: tracking my plates with the Calyra{NB}app.",
      'hu': f"Ami nálam tényleg mindent megváltoztatott: a Calyra{NB}alkalmazással követem a tányéromat.",
      'sr': f"Ono što je meni zaista sve promenilo: pratim svoje obroke u aplikaciji{NB}Calyra.",
      'it': f"Quello che ha davvero cambiato tutto per me: tracciare i miei piatti con l’app{NB}Calyra.",
      'ro': f"Ce a schimbat cu adevărat totul pentru mine: îmi urmăresc farfuriile în aplicația{NB}Calyra.",
      'pt-BR': f"O que realmente mudou tudo pra mim: registrar meus pratos no app{NB}Calyra.",
      'tr': f"Benim için her şeyi gerçekten değiştiren şey: tabaklarımı Calyra{NB}uygulamasıyla takip etmek."}
CARTES = [
 ({'en': "One Photo", 'hu': "Egy fotó", 'sr': "Jedna slika", 'it': "Una foto", 'ro': "O poză", 'pt-BR': "Uma foto", 'tr': "Tek Fotoğraf"},
  {'en': "calories from\nmy plate", 'hu': "kalória a\ntányéromról", 'sr': "kalorije sa\nmog tanjira", 'it': "le calorie\ndel mio piatto", 'ro': "caloriile din\nfarfurie", 'pt-BR': "calorias do\nmeu prato", 'tr': "tabağımdaki\nkaloriler"}),
 ({'en': "Macros", 'hu': "Makrók", 'sr': "Makroi", 'it': "Macro", 'ro': "Macro", 'pt-BR': "Macros", 'tr': "Makrolar"},
  {'en': "protein, carbs\nand fat", 'hu': "fehérje, zsír,\nszénhidrát", 'sr': "proteini, masti,\nugljeni hidrati", 'it': "proteine, grassi,\ncarboidrati", 'ro': "proteine, grăsimi,\ncarbohidrați", 'pt-BR': "proteína, gordura,\ncarboidrato", 'tr': "protein, yağ,\nkarbonhidrat"}),
 ({'en': "Meal History", 'hu': "Étkezési napló", 'sr': "Istorija obroka", 'it': "Storico pasti", 'ro': "Istoric mese", 'pt-BR': "Histórico", 'tr': "Öğün Geçmişi"},
  {'en': "what I ate,\nday by day", 'hu': "mit ettem,\nnapról napra", 'sr': "šta sam jela,\ndan po dan", 'it': "cosa ho mangiato,\ngiorno per giorno", 'ro': "ce am mâncat,\nzi de zi", 'pt-BR': "o que comi,\ndia a dia", 'tr': "gün gün\nne yediğim"}),
 ({'en': "Daily Goal", 'hu': "Napi cél", 'sr': "Dnevni cilj", 'it': "Obiettivo", 'ro': "Obiectiv zilnic", 'pt-BR': "Meta diária", 'tr': "Günlük Hedef"},
  {'en': "where I stand\ntoday", 'hu': "hol tartok\nma", 'sr': "gde sam\ndanas", 'it': "a che punto\nsono oggi", 'ro': "unde sunt\nazi", 'pt-BR': "como estou\nhoje", 'tr': "bugün\nneredeyim"}),
]
BAS = {'en': "Save this guide for your next workout.", 'hu': "Mentsd el ezt az útmutatót a következő edzésedhez.", 'sr': "Sačuvaj ovaj vodič za sledeći trening.", 'it': "Salva questa guida per il prossimo allenamento.", 'ro': "Salvează acest ghid pentru următorul antrenament.", 'pt-BR': "Salve este guia para o próximo treino.", 'tr': "Bu rehberi bir sonraki antrenmanın için kaydet."}
z8 = [
 {"id": "logo", "type": "efface", "lisse": True, "box": [352, 243, 376, 84]},
 {"id": "titres_fond", "type": "efface", "lisse": True, "box": [90, 330, 900, 178]},
 {"id": "p_fond", "type": "efface", "lisse": True, "box": [70, 507, 940, 80]},
 {"id": "telephones", "type": "efface", "lisse": True, "box": [472, 583, 470, 706]},
 {"id": "bouton", "type": "efface", "lisse": True, "box": [70, 1505, 940, 114]},
]
z8.append(ligne("tete", "montNoir", PRUNE, TETE, "GYMEO", 262, 309, 356, 724))
z8.append(ligne("c1", "montNoir", PRUNE, C1, "75 exercises.", 340, 415, 60, 1020, esp=-0.03, accent=VIOLET, policeAccent="montNoir"))
z8[-1]["_base"] -= 16  # ses accents de la seconde ligne (á, İ) ne touchent pas ses jambages (g, ț)
z8.append(ligne("c2", "montNoir", PRUNE, C2, "1 app to track them all.", 420, 501, 60, 1020, esp=-0.03, accent=VIOLET, policeAccent="montNoir"))
s_p, b_p = cale("montDemi", "Pick your moves from this guide. Gymeo logs every set,", 515, 545)
z8.append({"id": "p", "type": "texte", "police": "montDemi", "couleur": PRUNE, "box": [70, int(round(b_p - s_p * cap("montDemi"))), 940, 76], "lignes": 2,
           "taille": round(s_p, 1), "pas": 1.2, "vertical": "haut", "masque": PRUNE, "efface": RIEN})
z8.append({"id": "app", "type": "calyra", "box": [532, 618, 350, 662]})
COLS8 = [(35, 238), (291, 240), (548, 240), (806, 239)]
s_ct, b_ct = cale("montNoir", "Workout History", 1386, 1414)
s_cd, b_cd = cale("montMoyen", "every set", 1419, 1442)
for i, (cx, cw) in enumerate(COLS8):
    z8.append({"id": f"k{i}t", "type": "texte", "police": "montNoir", "couleur": PRUNE, "box": [cx + 8, int(round(b_ct - s_ct * cap("montNoir"))), cw - 16, 40], "lignes": 1,
               "taille": round(s_ct, 1), "tailles": tailles("montNoir", CARTES[i][0], s_ct, cw - 20), "vertical": "haut", "lisse": True, "efface": [cx + 6, 1378, cw - 12, 98]})
    z8.append({"id": f"k{i}s", "type": "texte", "police": "montMoyen", "couleur": PRUNE2, "box": [cx + 8, int(round(b_cd - s_cd * cap("montMoyen"))), cw - 16, 64], "lignes": 2,
               "taille": round(s_cd, 1), "tailles": tailles("montMoyen", CARTES[i][1], s_cd, cw - 20), "pas": 1.17, "vertical": "haut", "masque": PRUNE2, "efface": RIEN})
z8.append(ligne("bas", "montMoyen", "#6D506F", BAS, "Save this guide and log your first workout today.", 1624, 1653, 60, 1020,
                efface=[185, 1617, 710, 42]))
S[8] = {"zones": z8, "t": {"tete": TETE, "c1": C1, "c2": C2, "p": CP, "bas": BAS,
                           **{f"k{i}t": CARTES[i][0] for i in range(4)}, **{f"k{i}s": CARTES[i][1] for i in range(4)}}}

# ---------- assemblage ----------
fg1 = json.load(open("posts/fg-001.json"))
CARTE = {l: fg1["slides"][5][l]["carte"] for l in L}
ordre = [1, 2, 3, 4, 5, 8, 6, 7, 9, 10, 11]
slides = []
for n in ordre:
    s = S[n]
    o = {"image": img(n), "zones": finir(s["zones"])}
    for l in L:
        d = {}
        for k, v in s["t"].items():
            assert v.get(l), (n, k, l)
            d[k] = v[l]
        if "leg" in s:
            split = s.get("leg_split")
            for i, (nom, sous) in enumerate(s["leg"][l]):
                pre = "" if split is None or i < split else "_b"
                j = i if split is None or i < split else i - split
                d[f"n{pre}{j}"] = nom
                if sous: d[f"s{pre}{j}"] = sous
        if n == 8: d["carte"] = CARTE[l]
        o[l] = d
    slides.append(o)
man = json.load(open("sources/manifeste.json"))
m = next((p for p in man["posts"] if SRC in p["url"]), {"vues": 95300, "publie_le": "2026-11-24", "musique": {"titre": "", "id": ""}})
mus = m.get("musique") or {}
post = {
 "id": "fg-011", "format": "remake",
 "source": {"url": URL, "vues": m.get("vues", 95300), "publie_le": m.get("publie_le", "2026-11-24"), "accroche": "75 exercises so you never get lost"},
 "titre": {'en': "75 exercises so you never get lost at the gym", 'hu': "75 gyakorlat, hogy soha ne tévedj el az edzőteremben", 'sr': "75 vežbi da se nikad ne izgubiš u teretani", 'it': "75 esercizi per non perderti mai in palestra", 'ro': "75 de exerciții ca să nu te pierzi niciodată la sală", 'pt-BR': "75 exercícios para você nunca se perder na academia", 'tr': "spor salonunda asla kaybolmaman için 75 egzersiz"},
 "legendes": {
  'en': "save this for your next gym day 💜\n\n#gymtok #fitgirl #workoutplan #womenwholift #gymtips",
  'hu': "mentsd el a következő edzésnapodra 💜\n\n#edzés #fitness #konditerem #fitlány #edzésterv",
  'sr': "sačuvaj za sledeći dan u teretani 💜\n\n#trening #fitness #teretana #fitgirl #vezbe",
  'it': "salvalo per il prossimo giorno in palestra 💜\n\n#palestra #allenamento #fitness #gymgirl #schedapalestra",
  'ro': "salvează pentru următoarea zi la sală 💜\n\n#sala #antrenament #fitness #gymgirl #exercitii",
  'pt-BR': "salva pro seu próximo dia de academia 💜\n\n#academia #treino #fitness #treinofeminino #dicasdetreino",
  'tr': "bir sonraki spor günün için kaydet 💜\n\n#spor #antrenman #fitness #gymgirl #egzersiz"},
 "musique": {"titre": mus.get("titre", ""), "url": f"https://www.tiktok.com/music/son-{mus['id']}" if mus.get("id") else ""},
 "notes": "Son guide « 75 exercises so you never get lost » (95 k vues, 24/11) : sa couverture anatomique et ses neuf planches d’exercices dessinés (quadriceps, fessiers latéraux, dos, mobilité du bas, triceps, biceps, mollets, pectoraux, mobilité du haut). Ses slides en 4:5 mises en 9:16 sans IA (`npm run reprendre -- 7711797940137757983 --etendre`) ; ses légendes relevées sur ses lettres, effacées et réécrites en Montserrat dans les 7 langues, à sa taille et sur sa ligne. Sa slide Gymeo (une appli d’entraînement) devient la slide Calyra en 6e sur 11 : la vraie capture de l’appli à la place de ses deux téléphones, son logo et son bouton d’App Store effacés, ses quatre cases réécrites (photo, macros, historique, objectif du jour), le témoignage « tracking my plates with the Calyra app ».",
 "images": {img(n): {"source": "@fitgirlglowup", "url": URL, "slide": n} for n in ordre},
 "slides": slides,
}
json.dump(post, open("posts/fg-011.json", "w"), ensure_ascii=False, indent=1)
print("fg-011 écrit :", len(slides), "slides")
