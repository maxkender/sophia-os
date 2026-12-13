# fg-015 : son « BIGGER, STRONGER GLUTES » (@fitgirlglowup, 7703601638405066014, 12 k vues) : quatre jours d'entraînement
# et quatre jours de repas, sur son papier crème et ses cartes lilas.
# Écrit posts/fg-015.json (python3 outils/fg015.py, depuis pods/fitgirl), puis `npm run rendu -- fg-015`.
# Ses slides en 4:5 mises en 9:16 sans IA (`npm run reprendre -- 7703601638405066014 --etendre` ; son bas coupé sur une lisière
# lilas repart de son papier). Mêmes outils de relevé que fg-014 (outils/fg014.py, repris ici) : chaque ligne relevée sur sa
# slide, effacée sur son papier lissé ou au masque de sa couleur, réécrite dans sa police (Noto Serif étroit rouge, Nunito)
# à sa taille et sur sa ligne de base ; ses séries en chiffres seuls restent les siennes, ses pastilles avec des mots sont
# réécrites en blanc dans leur corail. Sa slide Gymeo (10, sa dernière) devient la slide Calyra au milieu (6e sur 10).
import json, sys
import numpy as np
_src = open("outils/fg014.py").read().split("S = {}")[0].replace('SRC = "7697425397029309726"', 'SRC = "7703601638405066014"')
_src = _src.replace("def bandes(n, rect, k, seuil=90):", "def bandes(n, rect, k, seuil=90, pred=None):")
_src = _src.replace("r = a[y0:y1, x0:x1]; d = np.abs(r - bg).sum(-1); Mk = d > seuil", "r = a[y0:y1, x0:x1]; d = np.abs(r - bg).sum(-1); Mk = pred(r) if pred else d > seuil")
_src = _src.replace("pas=None, fixe=False, accent_her=None):", "pas=None, fixe=False, accent_her=None, pred=None):")
_src = _src.replace("    b = bandes(n, rect, k, seuil)\n", "    b = bandes(n, rect, k, seuil, pred)\n")
_src = _src.replace('        else: ze["masque"] = e["masque"]', '        elif "fond" in e: ze["fond"] = e["fond"]\n        else: ze["masque"] = e["masque"]')
exec(_src)
assert "pred(r) if pred" in _src and "bandes(n, rect, k, seuil, pred)" in _src
_eff0 = effacement
def effacement(n, box, couleur, accent=None):
    """fg-015 : quand son lissage toucherait un voisin, son papier uni (la médiane de son pourtour, s'il est uniforme) avant le masque."""
    e = _eff0(n, box, couleur, accent)
    if "lisse" in e[0]: return e
    x0, y0, x1, y1 = box
    a = arr(n)
    for pad in (5, 4, 3, 2):
        q = [int(x0 - pad), int(y0 - pad), int(x1 - x0 + 2 * pad), int(y1 - y0 + 2 * pad)]
        ring = np.concatenate([a[q[1] - 2:q[1], q[0]:q[0] + q[2]].reshape(-1, 3), a[q[1] + q[3]:q[1] + q[3] + 2, q[0]:q[0] + q[2]].reshape(-1, 3),
                               a[q[1]:q[1] + q[3], q[0] - 2:q[0]].reshape(-1, 3), a[q[1]:q[1] + q[3], q[0] + q[2]:q[0] + q[2] + 2].reshape(-1, 3)])
        med = np.median(ring, 0)
        if (np.abs(ring - med).sum(-1) > 24).mean() < 0.01: return [{"fond": hexa(med), "efface": q}]
    return e
ROUGE = lambda r: (r[..., 0] > 180) & (r[..., 0] - r[..., 1] > 60) & (r[..., 1] < 175) & (r[..., 2] < 165)
SOMBRE = lambda r: r.sum(-1) < 400
F.update({"playfair": "polices/PlayfairDisplay-900.ttf", "playfairI": "polices/PlayfairDisplay-Italic-700.ttf", "serifEtroit": "polices/NotoSerif-Condensed-800.ttf", "nunito6": "polices/Nunito-600.ttf", "nunito7": "polices/Nunito-700.ttf"})
S = {}
def ajoute(zs, t, n, id, p, hers, rect, textes, **k):
    zs += zone(n, id, p, hers, rect, textes, **k); t[id] = textes
BLANC = "#FFFFFF"

def classes(n, xa, xb, y0, y1):
    """Ses rangées dans la colonne : P (sa pastille corail), R (son rouge), D (son texte sombre)."""
    a = arr(n)[:, xa:xb]
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    red = (r > 180) & (r - g > 60) & (g < 175) & (b < 165)
    dark = (r + g + b < 380)
    def run(m):
        best = cur = 0
        for v in m:
            cur = cur + 1 if v else 0; best = max(best, cur)
        return best
    out, prev, st = [], None, 0
    for y in range(y0, y1 + 1):
        k = "." if y == y1 else ("P" if run(red[y]) > 60 else ("R" if red[y].sum() > 2 else ("D" if dark[y].sum() > 2 else ".")))
        if k != prev:
            if prev and prev != ".": out.append([prev, st, y])
            prev, st = k, y
    # sa pastille : P R P (son texte blanc coupe le corail) → une seule P
    m = []
    for c in out:
        if m and c[0] in "PR" and m[-1][0] == "P" and c[1] - m[-1][2] <= 2 and (c[0] == "P" or c[2] - c[1] < 45):
            m[-1][2] = c[2]
        else: m.append(list(c))
    # ses lignes rouges coupées par un trou d'un pixel (ses accents) → recollées
    m2 = []
    for c in m:
        if m2 and c[0] == m2[-1][0] and c[0] != "P" and c[1] - m2[-1][2] <= 3: m2[-1][2] = c[2]
        else: m2.append(c)
    return [c for c in m2 if c[2] - c[1] >= 6]

PILL_MOTS = {
 "3 × 10 each leg": M("3 × 10 each leg", "3 × 10 lábanként", "3 × 10 po nozi", "3 × 10 per gamba", "3 × 10 pe picior", "3 × 10 cada perna", "her bacak 3 × 10"),
 "3 × 12 each leg": M("3 × 12 each leg", "3 × 12 lábanként", "3 × 12 po nozi", "3 × 12 per gamba", "3 × 12 pe picior", "3 × 12 cada perna", "her bacak 3 × 12"),
 "3 × 10 each side": M("3 × 10 each side", "3 × 10 oldalanként", "3 × 10 po strani", "3 × 10 per lato", "3 × 10 pe parte", "3 × 10 cada lado", "her taraf 3 × 10"),
}
MUSC = {
 "glutes": M("glutes", "farizom", "gluteus", "glutei", "fesieri", "glúteos", "kalça"),
 "hamstrings": M("hamstrings", "combhajlító", "zadnja loža", "femorali", "ischiogambieri", "posteriores", "arka bacak"),
 "quads": M("quads", "combfeszítő", "kvadricepsi", "quadricipiti", "cvadricepși", "quadríceps", "ön bacak"),
 "back": M("back", "hát", "leđa", "schiena", "spate", "costas", "sırt"),
 "mid-back": M("mid-back", "középső hát", "sredina leđa", "schiena centrale", "mijlocul spatelui", "meio das costas", "sırt ortası"),
 "biceps": M("biceps", "bicepsz", "biceps", "bicipiti", "biceps", "bíceps", "biseps"),
 "legs": M("legs", "lábak", "noge", "gambe", "picioare", "pernas", "bacaklar"),
 "calves": M("calves", "vádli", "listovi", "polpacci", "gambe", "panturrilhas", "baldır"),
 "chest": M("chest", "mell", "grudi", "petto", "piept", "peito", "göğüs"),
 "shoulders": M("shoulders", "váll", "ramena", "spalle", "umeri", "ombros", "omuz"),
 "triceps": M("triceps", "tricepsz", "triceps", "tricipiti", "triceps", "tríceps", "triseps"),
}
def musc(s):
    parts = s.split(" + ")
    return {l: " + ".join(MUSC[p][l] for p in parts) for l in L}
NOMS = {
 "HIP THRUST": M("HIP THRUST", "CSÍPŐEMELÉS", "HIP THRUST", "HIP THRUST", "HIP THRUST", "HIP THRUST", "HIP THRUST"),
 "ROMANIAN\nDEADLIFT": M("ROMANIAN\nDEADLIFT", "ROMÁN\nFELHÚZÁS", "RUMUNSKO\nMRTVO DIZANJE", "STACCO\nRUMENO", "ÎNDREPTĂRI\nROMÂNEȘTI", "TERRA\nROMENO", "ROMANIAN\nDEADLIFT"),
 "BULGARIAN\nSPLIT SQUAT": M("BULGARIAN\nSPLIT SQUAT", "BOLGÁR\nGUGGOLÁS", "BUGARSKI\nČUČANJ", "AFFONDO\nBULGARO", "FANDARE\nBULGĂREASCĂ", "AGACHAMENTO\nBÚLGARO", "BULGAR\nSPLIT SQUAT"),
 "CABLE GLUTE\nKICKBACK": M("CABLE GLUTE\nKICKBACK", "KÁBELES\nHÁTRARÚGÁS", "ZABACIVANJE\nNA SAJLI", "KICKBACK\nAL CAVO", "KICKBACK\nLA CABLU", "COICE\nNO CABO", "KABLO\nKICKBACK"),
 "LYING LEG\nCURL": M("LYING LEG\nCURL", "FEKVŐ\nLÁBHAJLÍTÁS", "LEŽEĆI\nPREGIB NOGU", "LEG CURL\nSDRAIATO", "FLEXII\nDIN CULCAT", "MESA\nFLEXORA", "YATARAK\nLEG CURL"),
 "LAT PULLDOWN": M("LAT PULLDOWN", "MELLHEZ HÚZÁS", "LAT POVLAČENJE", "LAT MACHINE", "HELCOMETRU", "PUXADA ALTA", "LAT PULLDOWN"),
 "DUMBBELL ROW": M("DUMBBELL ROW", "EGYKEZES EVEZÉS", "VESLANJE BUČICOM", "REMATORE MANUBRIO", "RAMEZARE GANTERĂ", "REMADA HALTER", "DAMBIL ROW"),
 "HAMMER CURL": M("HAMMER CURL", "KALAPÁCSBICEPSZ", "ČEKIĆ PREGIB", "HAMMER CURL", "FLEXII CIOCAN", "ROSCA MARTELO", "HAMMER CURL"),
 "SEATED CABLE ROW": M("SEATED CABLE ROW", "ÜLŐ KÁBELES EVEZÉS", "VESLANJE NA SAJLI", "REMATORE AL CAVO", "RAMEZARE LA CABLU", "REMADA NO CABO", "KABLO ROW"),
 "LEG PRESS": M("LEG PRESS", "LÁBTOLÓ GÉP", "LEG PRES", "LEG PRESS", "PRESA", "LEG PRESS", "LEG PRESS"),
 "GOBLET SQUAT": M("GOBLET SQUAT", "GOBLET GUGGOLÁS", "GOBLET ČUČANJ", "GOBLET SQUAT", "GOBLET SQUAT", "GOBLET", "GOBLET SQUAT"),
 "LUNGES": M("LUNGES", "KITÖRÉS", "ISKORACI", "AFFONDI", "FANDĂRI", "AVANÇO", "LUNGE"),
 "LEG EXTENSION": M("LEG EXTENSION", "LÁBNYÚJTÁS", "EKSTENZIJA", "LEG EXTENSION", "EXTENSII", "EXTENSORA", "LEG EXTENSION"),
 "CALF RAISE": M("CALF RAISE", "VÁDLIEMELÉS", "USPON NA PRSTE", "CALF RAISE", "RIDICĂRI GAMBE", "PANTURRILHA", "BALDIR KALDIRMA"),
 "DUMBBELL CHEST PRESS": M("DUMBBELL CHEST PRESS", "NYOMÁS KÉZISÚLYZÓVAL", "POTISAK BUČICAMA", "PANCA CON MANUBRI", "ÎMPINS CU GANTERE", "SUPINO COM HALTERES", "DAMBIL GÖĞÜS PRESS"),
 "OVERHEAD PRESS": M("OVERHEAD PRESS", "VÁLLNYOMÁS", "POTISAK IZNAD GLAVE", "LENTO AVANTI", "PRESĂ DEASUPRA CAPULUI", "DESENVOLVIMENTO", "OMUZ PRESS"),
 "LATERAL RAISES": M("LATERAL RAISES", "OLDALEMELÉS", "ODRUČENJE", "ALZATE LATERALI", "RIDICĂRI LATERALE", "ELEVAÇÃO LATERAL", "YANA KALDIRMA"),
 "MACHINE CHEST FLY": M("MACHINE CHEST FLY", "GÉPES MELLTÁRÓZÁS", "RAZVLAČENJE NA MAŠINI", "CHEST FLY ALLA MACCHINA", "FLUTURĂRI LA APARAT", "VOADOR NA MÁQUINA", "MAKİNE CHEST FLY"),
 "ROPE TRICEP PUSHDOWN": M("ROPE TRICEP PUSHDOWN", "KÖTELES TRICEPSZLETOLÁS", "TRICEPS SA KONOPCEM", "PUSHDOWN CON CORDA", "TRICEPS LA FRÂNGHIE", "TRÍCEPS NA CORDA", "HALAT TRİSEPS PUSHDOWN"),
}
JOURS = {
 2: ((136, 414), M("MONDAY:", "HÉTFŐ:", "PONEDELJAK:", "LUNEDÌ:", "LUNI:", "SEGUNDA:", "PAZARTESİ:"),
     M("GLUTES & HAMSTRINGS", "FARIZOM ÉS COMBHAJLÍTÓ", "GLUTEUS I ZADNJA LOŽA", "GLUTEI E FEMORALI", "FESIERI ȘI ISCHIOGAMBIERI", "GLÚTEOS E POSTERIORES", "KALÇA VE ARKA BACAK"),
     [("HIP THRUST", "glutes", "4 × 8"), ("ROMANIAN\nDEADLIFT", "glutes + hamstrings", "3 × 10"), ("BULGARIAN\nSPLIT SQUAT", "glutes + quads", "3 × 10 each leg"),
      ("CABLE GLUTE\nKICKBACK", "glutes", "3 × 12 each leg"), ("LYING LEG\nCURL", "hamstrings", "3 × 12")]),
 4: ((50, 434), M("TUESDAY:", "KEDD:", "UTORAK:", "MARTEDÌ:", "MARȚI:", "TERÇA:", "SALI:"),
     M("BACK & BICEPS", "HÁT ÉS BICEPSZ", "LEĐA I BICEPS", "SCHIENA E BICIPITI", "SPATE ȘI BICEPS", "COSTAS E BÍCEPS", "SIRT VE BİSEPS"),
     [("LAT PULLDOWN", "back", "3 × 10"), ("DUMBBELL ROW", "mid-back", "3 × 10 each side"), ("HAMMER CURL", "biceps", "3 × 10"), ("SEATED CABLE ROW", "mid-back", "3 × 12")]),
 6: ((150, 444), M("WEDNESDAY:", "SZERDA:", "SREDA:", "MERCOLEDÌ:", "MIERCURI:", "QUARTA:", "ÇARŞAMBA:"),
     M("QUADS & CALVES", "COMBOK ÉS VÁDLI", "KVADRICEPSI I LISTOVI", "COSCE E POLPACCI", "CVADRICEPȘI ȘI GAMBE", "COXA E PANTURRILHA", "ÖN BACAK VE BALDIR"),
     [("LEG PRESS", "quads", "4 × 10"), ("GOBLET SQUAT", "quads + glutes", "3 × 12"), ("LUNGES", "legs", "3 × 10 each leg"), ("LEG EXTENSION", "quads", "3 × 12"), ("CALF RAISE", "calves", "4 × 15")]),
 8: ((60, 498), M("THURSDAY:", "CSÜTÖRTÖK:", "ČETVRTAK:", "GIOVEDÌ:", "JOI:", "QUINTA:", "PERŞEMBE:"),
     M("CHEST, SHOULDERS & TRICEPS", "MELL, VÁLL ÉS TRICEPSZ", "GRUDI, RAMENA I TRICEPS", "PETTO, SPALLE E TRICIPITI", "PIEPT, UMERI ȘI TRICEPS", "PEITO, OMBROS E TRÍCEPS", "GÖĞÜS, OMUZ VE TRİSEPS"),
     [("DUMBBELL CHEST PRESS", "chest", "3 × 10"), ("OVERHEAD PRESS", "shoulders", "3 × 10"), ("LATERAL RAISES", "shoulders", "3 × 12"), ("MACHINE CHEST FLY", "chest", "3 × 12"), ("ROPE TRICEP PUSHDOWN", "triceps", "3 × 12")]),
}

def titre(zs, t, n, l1, l2=None, ybas=None):
    """Son titre rouge, ligne par ligne entre ses chevrons (gardés) quand elle en a."""
    a = arr(n)
    reds = []
    for c in classes(n, 40, 1040, 280, ybas or 560):
        if c[0] not in "RP": continue
        if reds and c[1] - reds[-1][2] <= 3: reds[-1][2] = c[2]
        else: reds.append(["R", c[1], c[2]])
    reds = [c for c in reds if c[2] - c[1] > 40]
    for j, (lt, (_, y0, y1)) in enumerate(zip([l1, l2], reds)):
        if lt is None: continue
        Rm = ROUGE(a[y0:y1])
        col = Rm.any(0)
        segs = []
        for x in np.nonzero(col)[0]:
            if segs and x - segs[-1][1] < 6: segs[-1][1] = x
            else: segs.append([x, x])
        H_ = y1 - y0
        haut = lambda sg: np.nonzero(Rm[:, sg[0]:sg[1] + 1].any(1))[0]
        # ses chevrons : trois traits fins, peu d'encre dans leur cadre (≤ 0,24) ; ses lettres ≥ 0,3
        lettres = [sg for sg in segs if Rm[:, sg[0]:sg[1] + 1].mean() > 0.27]
        mid = [min(sg[0] for sg in lettres), max(sg[1] for sg in lettres)]
        left = max([sg[1] for sg in segs if sg[1] < mid[0]] or [20]); right = min([sg[0] for sg in segs if sg[0] > mid[1]] or [1060])
        c = (mid[0] + mid[1]) / 2
        ajoute(zs, t, n, f"t{j + 1}", "serifEtroit", lt["en"], (mid[0] - 8, y0 - 6, mid[1] + 8, y1 + 6), lt, pred=ROUGE, align="centre", cx=c, demi=min(c - left, right - c) - 22)

def jour(n):
    (xa, xb), l1, l2, exs = JOURS[n]
    zs, t = [], {}
    titre(zs, t, n, l1, l2)
    cs = [c for c in classes(n, xa, xb, 515, 1650) if c[0] in "RDP"]
    items, cur = [], []
    for c in cs:
        cur.append(c)
        if c[0] == "P": items.append(cur); cur = []
    assert len(items) == len(exs), (n, len(items), cs)
    for i, (it, (nom, mu, reps)) in enumerate(zip(items, exs)):
        rs = [c for c in it if c[0] == "R"]; ds = [c for c in it if c[0] == "D"]; p = it[-1]
        assert len(rs) == nom.count("\n") + 1 and len(ds) == 1, (n, i, it)
        hers = nom.split("\n")
        if any(v != nom for v in NOMS[nom].values()):
            ajoute(zs, t, n, f"n{i}", "serifEtroit", hers, (xa, rs[0][1] - 5, xb, rs[-1][2] + 5), {l: v for l, v in NOMS[nom].items()}, xmax=xb - 8, k=len(hers), pred=ROUGE)
        ajoute(zs, t, n, f"m{i}", "nunito6", mu, (xa, ds[0][1] - 5, xb, ds[0][2] + 5), musc(mu), xmax=xb - 8, pred=SOMBRE)
        if reps in PILL_MOTS:
            a = arr(n)[p[1]:p[2], xa:xb]
            co = (a[..., 0] > 180) & (a[..., 1] < 150) & (a[..., 2] < 140)
            xs = np.nonzero(co.any(0))[0] + xa
            px0, px1 = int(xs.min()), int(xs.max())
            corail = hexa(np.median(a[co], 0))
            wh = (a[6:-6, px0 - xa + 28:px1 - xa - 28].sum(-1) > 690)
            ys, xw = np.nonzero(wh)
            ty0, ty1 = p[1] + 6 + ys.min(), p[1] + 6 + ys.max() + 1
            s, base = cale("nunito7", reps, ty0, ty1)
            zt = {"id": f"p{i}", "type": "texte", "police": "nunito7", "couleur": BLANC, "lignes": 1, "taille": round(s, 1), "align": "centre", "vertical": "bas",
                  "box": [px0 + 10, int(round(base - s * 0.99)) - 1, px1 - px0 - 20, int(round(s * 0.99)) + 1], "fond": hexa(np.median(a[co & (a.sum(-1) < 600)], 0)),
                  "efface": [px0 + 13, ty0 - 4, px1 - px0 - 26, ty1 - ty0 + 8]}
            W = px1 - px0 - 22
            zt["tailles"] = {l: round(min(s, 100 * W / largeur("nunito7", v)), 1) for l, v in PILL_MOTS[reps].items()}
            for l, v in zt["tailles"].items():
                if v < 0.72 * s: AVERT.append(f"{n}/p{i} {l} réduit à {v / s:.0%}")
            zs.append(zt); t[f"p{i}"] = PILL_MOTS[reps]
    S[n] = {"zones": zs, "t": t}
for n in JOURS: jour(n)

# ---------------- ses repas (3, 5, 7, 9) ----------------
REPAS = {
 "BREAKFAST": M("BREAKFAST", "REGGELI", "DORUČAK", "COLAZIONE", "MIC DEJUN", "CAFÉ DA MANHÃ", "KAHVALTI"),
 "MORNING SNACK": M("MORNING SNACK", "DÉLELŐTTI NASI", "JUTARNJA UŽINA", "SPUNTINO", "GUSTARE", "LANCHE DA MANHÃ", "ARA ÖĞÜN"),
 "LUNCH": M("LUNCH", "EBÉD", "RUČAK", "PRANZO", "PRÂNZ", "ALMOÇO", "ÖĞLE YEMEĞİ"),
 "AFTERNOON SNACK": M("AFTERNOON SNACK", "UZSONNA", "POPODNEVNA UŽINA", "MERENDA", "A DOUA GUSTARE", "LANCHE DA TARDE", "İKİNDİ ARA ÖĞÜNÜ"),
 "DINNER": M("DINNER", "VACSORA", "VEČERA", "CENA", "CINĂ", "JANTAR", "AKŞAM YEMEĞİ"),
}
POMME = M("Apple and almonds.", "Alma és mandula.", "Jabuka i bademi.", "Mela e mandorle.", "Măr și migdale.", "Maçã e amêndoas.", "Elma ve badem.")
JOURS_R = {
 3: (615, M("MONDAY", "HÉTFŐ", "PONEDELJAK", "LUNEDÌ", "LUNI", "SEGUNDA", "PAZARTESİ"), [
   ("BREAKFAST", "Oatmeal with milk, banana\nand cinnamon.", M("Oatmeal with milk, banana\nand cinnamon.", "Zabkása tejjel, banánnal\nés fahéjjal.", "Ovsena kaša sa mlekom,\nbananom i cimetom.", "Porridge con latte,\nbanana e cannella.", "Ovăz cu lapte, banană\nși scorțișoară.", "Aveia com leite, banana\ne canela.", "Sütlü yulaf, muz\nve tarçın.")),
   ("MORNING SNACK", "Greek yogurt with\nmixed berries.", M("Greek yogurt with\nmixed berries.", "Görög joghurt\nbogyós gyümölccsel.", "Grčki jogurt sa\nšumskim voćem.", "Yogurt greco con\nfrutti di bosco.", "Iaurt grecesc cu\nfructe de pădure.", "Iogurte grego com\nfrutas vermelhas.", "Orman meyveli\nsüzme yoğurt.")),
   ("LUNCH", "Chicken with rice\nand veggies.", M("Chicken with rice\nand veggies.", "Csirke rizzsel\nés zöldségekkel.", "Piletina sa pirinčem\ni povrćem.", "Pollo con riso\ne verdure.", "Pui cu orez\nși legume.", "Frango com arroz\ne legumes.", "Pirinç ve sebzeli\ntavuk.")),
   ("AFTERNOON SNACK", "Apple and almonds.", POMME),
   ("DINNER", "Spinach omelet with\na side salad.", M("Spinach omelet with\na side salad.", "Spenótos omlett\nsalátával.", "Omlet sa spanaćem\ni salata.", "Frittata agli spinaci\ncon insalata.", "Omletă cu spanac\nși salată.", "Omelete de espinafre\ncom salada.", "Ispanaklı omlet\nve salata."))]),
 5: (520, M("TUESDAY", "KEDD", "UTORAK", "MARTEDÌ", "MARȚI", "TERÇA", "SALI"), [
   ("BREAKFAST", "Whole-grain toast with\navocado and 2 eggs.", M("Whole-grain toast with\navocado and 2 eggs.", "Teljes kiőrlésű pirítós\navokádóval és 2 tojással.", "Integralni tost sa\navokadom i 2 jaja.", "Toast integrale con\navocado e 2 uova.", "Pâine integrală prăjită\ncu avocado și 2 ouă.", "Torrada integral com\nabacate e 2 ovos.", "Avokadolu tam buğday\ntost ve 2 yumurta.")),
   ("MORNING SNACK", "Pear and plain yogurt.", M("Pear and plain yogurt.", "Körte és natúr joghurt.", "Kruška i običan jogurt.", "Pera e yogurt bianco.", "Pară și iaurt simplu.", "Pera e iogurte natural.", "Armut ve sade yoğurt.")),
   ("LUNCH", "Lentils with veggies and rice.", M("Lentils with veggies and rice.", "Lencse zöldséggel és rizzsel.", "Sočivo sa povrćem i pirinčem.", "Lenticchie con verdure e riso.", "Linte cu legume și orez.", "Lentilha com legumes e arroz.", "Sebzeli mercimek ve pirinç.")),
   ("AFTERNOON SNACK", "Toast with cottage cheese\nand tomato.", M("Toast with cottage cheese\nand tomato.", "Pirítós túróval\nés paradicsommal.", "Tost sa mladim sirom\ni paradajzom.", "Toast con fiocchi di latte\ne pomodoro.", "Pâine prăjită cu brânză\nde vaci și roșii.", "Torrada com cottage\ne tomate.", "Lor peynirli tost\nve domates.")),
   ("DINNER", "Baked cod with potato\nand zucchini.", M("Baked cod with potato\nand zucchini.", "Sült tőkehal burgonyával\nés cukkinivel.", "Pečeni bakalar sa\nkrompirom i tikvicama.", "Merluzzo al forno con\npatate e zucchine.", "Cod la cuptor cu\ncartofi și dovlecei.", "Bacalhau assado com\nbatata e abobrinha.", "Fırında morina,\npatates ve kabak."))]),
 7: (525, M("WEDNESDAY", "SZERDA", "SREDA", "MERCOLEDÌ", "MIERCURI", "QUARTA", "ÇARŞAMBA"), [
   ("BREAKFAST", "Yogurt with oats,\nstrawberries and walnuts.", M("Yogurt with oats,\nstrawberries and walnuts.", "Joghurt zabbal,\neperrel és dióval.", "Jogurt sa ovsom,\njagodama i orasima.", "Yogurt con avena,\nfragole e noci.", "Iaurt cu ovăz,\ncăpșuni și nuci.", "Iogurte com aveia,\nmorango e nozes.", "Yulaflı yoğurt,\nçilek ve ceviz.")),
   ("MORNING SNACK", "1 boiled egg and a\npiece of fruit.", M("1 boiled egg and a\npiece of fruit.", "1 főtt tojás és\negy gyümölcs.", "1 kuvano jaje i\njedno voće.", "1 uovo sodo e\nun frutto.", "1 ou fiert și\nun fruct.", "1 ovo cozido e\numa fruta.", "1 haşlanmış yumurta\nve bir meyve.")),
   ("LUNCH", "Turkey with quinoa\nand broccoli.", M("Turkey with quinoa\nand broccoli.", "Pulyka quinoával\nés brokkolival.", "Ćuretina sa kinoom\ni brokolijem.", "Tacchino con quinoa\ne broccoli.", "Curcan cu quinoa\nși broccoli.", "Peru com quinoa\ne brócolis.", "Kinoalı hindi\nve brokoli.")),
   ("AFTERNOON SNACK", "Hummus with carrots\nand cucumber.", M("Hummus with carrots\nand cucumber.", "Humusz répával\nés uborkával.", "Humus sa šargarepom\ni krastavcem.", "Hummus con carote\ne cetriolo.", "Humus cu morcovi\nși castraveți.", "Homus com cenoura\ne pepino.", "Havuç ve salatalıklı\nhumus.")),
   ("DINNER", "Tuna salad with tomato\nand corn.", M("Tuna salad with tomato\nand corn.", "Tonhalsaláta paradicsommal\nés kukoricával.", "Salata od tunjevine sa\nparadajzom i kukuruzom.", "Insalata di tonno con\npomodoro e mais.", "Salată de ton cu\nroșii și porumb.", "Salada de atum com\ntomate e milho.", "Domatesli, mısırlı\nton salatası."))]),
 9: (620, M("THURSDAY", "CSÜTÖRTÖK", "ČETVRTAK", "GIOVEDÌ", "JOI", "QUINTA", "PERŞEMBE"), [
   ("BREAKFAST", "Yogurt with granola\nand mixed berries.", M("Yogurt with granola\nand mixed berries.", "Joghurt granolával\nés bogyós gyümölccsel.", "Jogurt sa granolom\ni šumskim voćem.", "Yogurt con granola\ne frutti di bosco.", "Iaurt cu granola\nși fructe de pădure.", "Iogurte com granola\ne frutas vermelhas.", "Granolalı yoğurt\nve orman meyveleri.")),
   ("MORNING SNACK", "Apple and almonds.", POMME),
   ("LUNCH", "Salmon with rice\nand spinach.", M("Salmon with rice\nand spinach.", "Lazac rizzsel\nés spenóttal.", "Losos sa pirinčem\ni spanaćem.", "Salmone con riso\ne spinaci.", "Somon cu orez\nși spanac.", "Salmão com arroz\ne espinafre.", "Pirinçli somon\nve ıspanak.")),
   ("AFTERNOON SNACK", "Banana and milk\nsmoothie.", M("Banana and milk\nsmoothie.", "Banános-tejes\nturmix.", "Smuti od banane\ni mleka.", "Frullato di banana\ne latte.", "Smoothie cu banană\nși lapte.", "Vitamina de banana\ncom leite.", "Muzlu sütlü\nsmoothie.")),
   ("DINNER", "Butternut squash soup\nwith whole-grain bread.", M("Butternut squash soup\nwith whole-grain bread.", "Sütőtökleves teljes\nkiőrlésű kenyérrel.", "Čorba od bundeve sa\nintegralnim hlebom.", "Vellutata di zucca con\npane integrale.", "Supă de dovleac cu\npâine integrală.", "Sopa de abóbora com\npão integral.", "Balkabağı çorbası ve\ntam buğday ekmeği."))]),
}
def repas(n):
    xa, tj, items = JOURS_R[n]
    zs, t = [], {}
    titre(zs, t, n, tj)
    cs = [c for c in classes(n, xa, 1066, 470, 1650) if c[0] in "RD"]
    groupes = []
    for c in cs:
        if c[0] == "R": groupes.append([c, []])
        elif groupes: groupes[-1][1].append(c)
    assert len(groupes) == 5, (n, cs)
    for i, ((r, ds), (cle, her, tr)) in enumerate(zip(groupes, items)):
        ajoute(zs, t, n, f"r{i}", "serifEtroit", cle, (xa, r[1] - 5, 1068, r[2] + 5), REPAS[cle], xmax=1060, pred=ROUGE)
        hers = her.split("\n")
        ajoute(zs, t, n, f"d{i}", "nunito6", hers, (xa, ds[0][1] - 4, 1068, ds[-1][2] + 4), tr, xmax=1060, k=len(hers), pred=SOMBRE)
    S[n] = {"zones": zs, "t": t}
for n in JOURS_R: repas(n)

# ---------------- 1. couverture ----------------
z1, t1 = [], {}
titre(z1, t1, 1, M("BIGGER,", "NAGYOBB,", "VEĆI,", "GLUTEI", "FESIERI", "GLÚTEOS", "KALÇA"),
      M("STRONGER GLUTES", "ERŐSEBB FENÉK", "JAČI GLUTEUS", "PIÙ GRANDI E FORTI", "MAI MARI ȘI PUTERNICI", "MAIORES E MAIS FORTES", "DAHA BÜYÜK VE GÜÇLÜ"))
PIL1 = M("START • PROGRESS • CONSISTENCY", "KEZDÉS • FEJLŐDÉS • KITARTÁS", "POČETAK • NAPREDAK • DOSLEDNOST", "INIZIO • PROGRESSI • COSTANZA", "ÎNCEPUT • PROGRES • CONSTANȚĂ", "INÍCIO • PROGRESSO • CONSTÂNCIA", "BAŞLA • İLERLE • İSTİKRAR")
ajoute(z1, t1, 1, "pil", "montDemi", "START • PROGRESS • CONSISTENCY", (128, 600, 952, 658), PIL1, esp=0.15, align="centre", cx=540, demi=360, pred=SOMBRE)
zp = z1[-1]; lil = hexa(np.median(arr(1)[590:600, 300:800].reshape(-1, 3), 0))
for k_ in ("lisse",): zp.pop(k_, None)
zp["masque"] = zp["couleur"]; zp["dans"] = lil
S[1] = {"zones": z1, "t": t1}

# ---------------- 4. son bas : sa phrase Gymeo réécrite, son téléphone effacé ----------------
z4, t4 = S[4]["zones"], S[4]["t"]
z4.append({"id": "telephone", "type": "efface", "lisse": True, "box": [784, 1496, 236, 146]})
ajoute(z4, t4, 4, "log", "playfairI", "Log your weights in Gymeo.", (40, 1508, 790, 1578),
       M("Log your weights every session.", "Írd fel a súlyokat minden edzésen.", "Zapisuj težine na svakom treningu.", "Annota i carichi a ogni allenamento.", "Notează greutățile la fiecare antrenament.", "Anote as cargas em cada treino.", "Her antrenmanda ağırlıklarını yaz."),
       xmax=1030, seuil=40)
for k_ in ("masque",): z4[-1].pop(k_, None)
z4[:] = [z for z in z4 if not z["id"].startswith("log_e")]
z4[-1]["lisse"] = True; z4[-1]["efface"] = [44, 1509, 742, 70]
ajoute(z4, t4, 4, "log2", "nunito6", "I'll show you how at the end", (40, 1578, 640, 1622),
       M("and add a little more each week.", "és hetente tegyél rá egy kicsit.", "i svake nedelje dodaj malo.", "e aggiungi un po’ ogni settimana.", "și adaugă puțin în fiecare săptămână.", "e aumente um pouco toda semana.", "ve her hafta biraz artır."),
       xmax=1030, pred=SOMBRE)

exec(open("outils/fg015-calyra.py").read())
ordre = [1, 2, 3, 4, 5, 10, 6, 7, 8, 9]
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
 "id": "fg-015", "format": "remake",
 "source": {"url": URL, "vues": m.get("vues", 12400), "publie_le": m.get("publie_le", ""), "accroche": "BIGGER, STRONGER GLUTES · 4 training days + 4 days of meals"},
 "titre": M("bigger, stronger glutes: my 4-day plan with meals", "nagyobb, erősebb fenék: 4 napos tervem étkezésekkel", "veći, jači gluteus: moj četvorodnevni plan sa obrocima", "glutei più grandi e forti: il mio piano di 4 giorni con i pasti",
            "fesieri mai mari și mai puternici: planul meu de 4 zile cu mese", "glúteos maiores e mais fortes: meu plano de 4 dias com refeições", "daha büyük, daha güçlü kalça: öğünleriyle 4 günlük planım"),
 "legendes": M("save it and start on monday 🍑\n\n#glutesworkout #gymgirl #workoutplan #mealplan #gymtok",
               "mentsd el és kezdd hétfőn 🍑\n\n#fenékedzés #edzésterv #fitness #étrend #fitlány",
               "sačuvaj i počni u ponedeljak 🍑\n\n#treningzaguzu #planteninga #fitness #ishrana #fitgirl",
               "salvalo e inizia lunedì 🍑\n\n#allenamentoglutei #schedaallenamento #fitness #pianoalimentare #gymgirl",
               "salvează și începe de luni 🍑\n\n#antrenamentfesieri #planantrenament #fitness #alimentatie #gymgirl",
               "salva e começa na segunda 🍑\n\n#treinodegluteo #treino #fitness #dieta #treinofeminino",
               "kaydet ve pazartesi başla 🍑\n\n#kalçaantrenmanı #antrenmanplanı #fitness #beslenme #gymgirl"),
 "musique": {"titre": mus.get("titre", ""), "url": f"https://www.tiktok.com/music/son-{mus['id']}" if mus.get("id") else ""},
 "notes": "Son post « BIGGER, STRONGER GLUTES » (12 k vues) : sa couverture, quatre jours d’entraînement (exercice, muscle, séries en pastille) et quatre jours de repas, en alternance, sur son papier crème et ses cartes lilas. Ses slides en 4:5 mises en 9:16 sans IA (`npm run reprendre -- 7703601638405066014 --etendre`, son bas coupé sur une lisière lilas repartant de son papier) ; ses lignes relevées par couleur (son rouge, son sombre) dans leurs colonnes (outils/fg015.py), effacées sur son papier lissé ou au masque, réécrites en Noto Serif étroit et Nunito à sa taille et sur sa ligne de base, ses chevrons gardés ; ses pastilles avec des mots réécrites en blanc dans leur corail, ses séries en chiffres seuls gardées. Sa phrase « Log your weights in Gymeo » et son petit téléphone effacés et remplacés par un conseil. Sa slide Gymeo (sa dernière) devient la slide Calyra en 6e sur 10 : la vraie capture à la place de ses deux téléphones, ses textes réécrits sur les repas, le témoignage « I use the Calyra app ».",
 "images": {img(n): {"source": "@fitgirlglowup", "url": URL, "slide": n} for n in ordre},
 "slides": slides,
}
json.dump(post, open("posts/fg-015.json", "w"), ensure_ascii=False, indent=1, default=lambda o: o.item())
print("fg-015 écrit :", len(slides), "slides")
