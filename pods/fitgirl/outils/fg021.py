# fg-021 : son « IDENTIFY YOUR BODY TYPE », version endomorphe (@fitgirlglowup, 7695128874316746015, 12 k vues) : le test du poignet,
# la fiche endomorphe, ses aliments et ses quatre jours d'entraînement, sur son papier crème et ses pastilles roses.
# Écrit posts/fg-021.json (python3 outils/fg021.py, depuis pods/fitgirl), puis `npm run rendu -- fg-021`.
# Ses slides en 4:5 mises en 9:16 sans IA (`npm run reprendre -- 7695128874316746015 --etendre`). Mêmes outils de relevé que
# fg-016 à fg-020 (repris ici) : ses titres en Playfair Display 900 (comprimé à sa chasse), ses libellés en Noto Serif étroit 800,
# ses petits textes en Noto Serif 400, relevés sur son encre sombre ; ses séries « 3 x 10 » gardées, « reps » traduit.
# Sa slide Gymeo (9, sa dernière) devient la slide Calyra au milieu (5e sur 9) : voir outils/fg021-calyra.py.
import json, sys
import numpy as np
_src = open("outils/fg016.py").read().split("MUSCLES = {")[0].replace('SRC = "7688807533926026527"', 'SRC = "7695128874316746015"')
exec(_src)
F.update({"playfairL": "polices/PlayfairDisplay-900-lnum.ttf", "playfair": "polices/PlayfairDisplay-900.ttf", "serifEtroit": "polices/NotoSerif-Condensed-800.ttf", "serifTexte": "polices/NotoSerif-SemiCondensed-400.ttf"})
D = lambda r: r.sum(-1) < 300
def Z(zs, t, n, id_, pol, hers, rect, textes, **k):
    if isinstance(hers, str): hers = [hers]
    kw = dict(k=len(hers), pred=D); kw.update(k)
    ajoute(zs, t, n, id_, pol, hers, rect, textes, **kw)
def C(zs, t, n, id_, pol, hers, rect, textes, **k):
    x0, x1 = rect[0], rect[2]
    Z(zs, t, n, id_, pol, hers, rect, textes, align="centre", cx=(x0 + x1) / 2, demi=(x1 - x0) / 2, **k)
S = {}
IMP = M("IMPORTANT", "FONTOS", "VAŽNO", "IMPORTANTE", "IMPORTANT", "IMPORTANTE", "DİKKAT")
CORPS = [M("ECTOMORPH", "EKTOMORF", "EKTOMORF", "ECTOMORFO", "ECTOMORF", "ECTOMORFO", "EKTOMORF"),
         M("MESOMORPH", "MEZOMORF", "MEZOMORF", "MESOMORFO", "MEZOMORF", "MESOMORFO", "MEZOMORF"),
         M("ENDOMORPH", "ENDOMORF", "ENDOMORF", "ENDOMORFO", "ENDOMORF", "ENDOMORFO", "ENDOMORF")]
FOCUS = M("FOCUS", "FÓKUSZ", "FOKUS", "FOCUS", "FOCUS", "FOCO", "ODAK")
def reps(v, l):
    """« 3 x 10 reps » dans la langue."""
    w = {"en": "reps", "hu": "ism.", "sr": "pon.", "it": "rip.", "ro": "rep.", "pt-BR": "rep.", "tr": "tekrar"}[l]
    return v.replace("reps", w).replace("per leg", {"en": "per leg", "hu": "lábanként", "sr": "po nozi", "it": "per gamba", "ro": "pe picior", "pt-BR": "por perna", "tr": "bacak başı"}[l]).replace("min", {"en": "min", "hu": "perc", "sr": "min", "it": "min", "ro": "min", "pt-BR": "min", "tr": "dk"}[l]).replace(" s", {"en": " s", "hu": " mp", "sr": " s", "it": " s", "ro": " s", "pt-BR": " s", "tr": " sn"}[l]) if not v.endswith(" s") or True else v
R = lambda v: {l: reps(v, l) for l in L}

# ---------------- 1. couverture ----------------
z1, t1 = [], {}
C(z1, t1, 1, "imp", "serifEtroit", "IMPORTANT", (400, 364, 680, 412), IMP)
C(z1, t1, 1, "titre", "playfair", ["IDENTIFY YOUR", "BODY TYPE"], (60, 430, 1020, 645),
  M("IDENTIFY YOUR\nBODY TYPE", "ISMERD FEL A\nTESTALKATOD", "PREPOZNAJ SVOJ\nTIP TELA", "SCOPRI IL TUO\nTIPO DI CORPO", "TU CE TIP\nDE CORP AI?", "DESCUBRA SEU\nTIPO DE CORPO", "VÜCUT TİPİNİ\nTANI"))
for i, cx in enumerate((203, 540, 883)):
    C(z1, t1, 1, f"c{i}", "serifEtroit", CORPS[i]["en"], (cx - 170, 1558, cx + 170, 1612), CORPS[i])
S[1] = {"zones": z1, "t": t1}

# ---------------- 2. le test du poignet ----------------
z2, t2 = [], {}
C(z2, t2, 2, "titre", "playfair", ["IDENTIFY YOUR", "FRAME"], (60, 370, 1020, 596),
  M("IDENTIFY YOUR\nFRAME", "ISMERD FEL A\nCSONTOZATOD", "PREPOZNAJ SVOJU\nGRAĐU", "SCOPRI LA TUA\nSTRUTTURA", "CUM E\nSTRUCTURA TA?", "DESCUBRA SUA\nESTRUTURA", "KEMİK\nYAPINI TANI"))
C(z2, t2, 2, "sous", "serifEtroit", "Wrap your wrist with your thumb and middle finger", (40, 608, 1040, 672),
  M("Wrap your wrist with your thumb and middle finger", "Fogd körbe a csuklód hüvelyk- és középső ujjaddal", "Obuhvati zglob palcem i srednjim prstom", "Avvolgi il polso con pollice e medio",
    "Cuprinde-ți încheietura cu degetul mare și cel mijlociu", "Envolva o pulso com o polegar e o dedo médio", "Bileğini başparmak ve orta parmağınla sar"))
OBS = [M("Your fingers\noverlap", "Az ujjaid\nátfedik egymást", "Prsti ti se\npreklapaju", "Le dita si\nsovrappongono", "Degetele se\nsuprapun", "Os dedos se\nsobrepõem", "Parmakların\nüst üste biner"),
       M("Your fingers\ntouch", "Az ujjaid\nösszeérnek", "Prsti ti se\ndodiruju", "Le dita si\ntoccano", "Degetele se\nating", "Os dedos se\ntocam", "Parmakların\ndeğer"),
       M("Your fingers don't\nreach each other", "Az ujjaid nem\nérnek össze", "Prsti ti se\nne dodiruju", "Le dita non\nsi toccano", "Degetele nu\nse ating", "Os dedos não\nse encostam", "Parmakların\nbirbirine değmez")]
HERS2 = [["Your fingers", "overlap"], ["Your fingers", "touch"], ["Your fingers don't", "reach each other"]]
for i, (x0, x1) in enumerate(((50, 370), (390, 700), (720, 1040))):
    C(z2, t2, 2, f"c{i}", "serifEtroit", CORPS[i]["en"], (x0, 1392, x1, 1446), CORPS[i])
    C(z2, t2, 2, f"o{i}", "serifTexte", HERS2[i], (x0, 1470, x1, 1566), OBS[i])
S[2] = {"zones": z2, "t": t2}

# ---------------- 3. endomorphe ----------------
z3, t3 = [], {}
C(z3, t3, 3, "titre", "playfair", "ENDOMORPH", (60, 370, 1030, 506), M("ENDOMORPH", "ENDOMORF", "ENDOMORF", "ENDOMORFO", "ENDOMORF", "ENDOMORFO", "ENDOMORF"))
B3 = [(["SATIETY &", "PROTEIN"], (686, 652, 1060, 772), M("SATIETY &\nPROTEIN", "JÓLLAKOTTSÁG\nÉS FEHÉRJE", "SITOST I\nPROTEINI", "SAZIETÀ E\nPROTEINE", "SAȚIETATE ȘI\nPROTEINE", "SACIEDADE E\nPROTEÍNA", "TOKLUK VE\nPROTEİN"),
       ["Choose foods that fill you", "up and help you stick to", "the plan."], (686, 784, 1060, 902),
       M("Choose foods that fill you\nup and help you stick to\nthe plan.", "Válassz laktató ételeket,\namelyekkel könnyebb\nkitartani a terv mellett.", "Biraj hranu koja te zasiti\ni pomaže ti da se držiš\nplana.",
         "Scegli cibi che ti saziano\ne ti aiutano a seguire\nil piano.", "Alege alimente care te sațiază\nși te ajută să ții\nplanul.", "Escolha alimentos que saciam\ne ajudam você a seguir\no plano.", "Seni doyuran ve plana\nbağlı kalmanı kolaylaştıran\nyiyecekler seç.")),
      (["STRENGTH 4 DAYS"], (686, 1010, 1062, 1070), M("STRENGTH 4 DAYS", "HETI 4 ERŐS NAP", "SNAGA 4 DANA", "FORZA 4 GIORNI", "FORȚĂ 4 ZILE", "FORÇA 4 DIAS", "4 GÜN KUVVET"),
       ["Muscle mass helps you", "progress better."], (686, 1084, 1062, 1166),
       M("Muscle mass helps you\nprogress better.", "Az izomtömeg segít\njobban fejlődni.", "Mišićna masa ti pomaže\nda bolje napreduješ.", "La massa muscolare ti\naiuta a progredire.", "Masa musculară te ajută\nsă progresezi mai bine.", "A massa muscular ajuda\nvocê a evoluir melhor.", "Kas kütlesi daha iyi\nilerlemene yardım eder.")),
      (["STEPS + LIGHT", "CARDIO"], (686, 1282, 1060, 1400), M("STEPS + LIGHT\nCARDIO", "LÉPÉSEK +\nKÖNNYŰ KARDIÓ", "KORACI + LAGAN\nKARDIO", "PASSI + CARDIO\nLEGGERO", "PAȘI + CARDIO\nUȘOR", "PASSOS + CARDIO\nLEVE", "ADIM + HAFİF\nKARDİYO"),
       ["Add daily movement", "without overdoing it."], (686, 1412, 1060, 1496),
       M("Add daily movement\nwithout overdoing it.", "Mozogj minden nap,\nde ne vidd túlzásba.", "Dodaj svakodnevno\nkretanje bez preterivanja.", "Muoviti ogni giorno\nsenza esagerare.", "Mișcă-te zilnic\nfără să exagerezi.", "Movimente-se todo dia\nsem exagerar.", "Abartmadan her gün\nhareket et."))]
for i, (hh, rh, th, hb, rb, tb) in enumerate(B3):
    Z(z3, t3, 3, f"h{i}", "serifEtroit", hh, rh, th, xmax=1058)
    Z(z3, t3, 3, f"b{i}", "serifTexte", hb, rb, tb, xmax=1058)
S[3] = {"zones": z3, "t": t3}

# ---------------- 4. ses aliments ----------------
z4, t4 = [], {}
C(z4, t4, 4, "titre", "playfair", ["FOODS THAT", "HELP YOU"], (60, 364, 1020, 612),
  M("FOODS THAT\nHELP YOU", "JÓ ÉTELEK\nA CÉLODHOZ", "HRANA KOJA\nTI POMAŽE", "CIBI CHE\nTI AIUTANO", "ALIMENTE\nCARE TE AJUTĂ", "ALIMENTOS\nA SEU FAVOR", "SANA YARDIM\nEDEN BESİNLER"))
C(z4, t4, 4, "sous", "serifEtroit", "Choose simple, filling options", (60, 616, 1020, 680),
  M("Choose simple, filling options", "Válassz egyszerű, laktató ételeket", "Biraj jednostavne, zasitne opcije", "Scegli opzioni semplici e sazianti", "Alege variante simple și sățioase", "Escolha opções simples e que saciam", "Basit ve doyurucu seçenekler seç"))
AL = [("CARBS", (60, 766, 370, 826), M("CARBS", "SZÉNHIDRÁT", "UGLJ. HIDRATI", "CARBOIDRATI", "CARBOHIDRAȚI", "CARBOIDRATOS", "KARBONHİDRAT"),
       ["Oats, rice, potato"], (40, 840, 380, 888), M("Oats, rice, potato", "Zab, rizs, burgonya", "Ovas, pirinač, krompir", "Avena, riso, patate", "Ovăz, orez, cartofi", "Aveia, arroz, batata", "Yulaf, pirinç, patates")),
      ("PROTEIN", (60, 1054, 370, 1114), M("PROTEIN", "FEHÉRJE", "PROTEINI", "PROTEINE", "PROTEINE", "PROTEÍNA", "PROTEİN"),
       ["Salmon, Greek yogurt,", "eggs"], (40, 1126, 380, 1212), M("Salmon, Greek yogurt,\neggs", "Lazac, görög joghurt,\ntojás", "Losos, grčki jogurt,\njaja", "Salmone, yogurt greco,\nuova", "Somon, iaurt grecesc,\nouă", "Salmão, iogurte grego,\novos", "Somon, süzme yoğurt,\nyumurta")),
      ("HEALTHY FATS", (40, 1362, 380, 1420), M("HEALTHY FATS", "JÓ ZSÍROK", "ZDRAVE MASTI", "GRASSI BUONI", "GRĂSIMI BUNE", "GORDURAS BOAS", "SAĞLIKLI YAĞ"),
       ["Avocado, nuts, olive oil"], (40, 1436, 380, 1482), M("Avocado, nuts, olive oil", "Avokádó, dió, olívaolaj", "Avokado, orasi, maslinovo ulje", "Avocado, frutta secca, olio", "Avocado, nuci, ulei de măsline", "Abacate, castanhas, azeite", "Avokado, kuruyemiş, zeytinyağı"))]
for i, (hp, rp, tp, hb, rb, tb) in enumerate(AL):
    C(z4, t4, 4, f"p{i}", "serifEtroit", hp, rp, tp)
    C(z4, t4, 4, f"a{i}", "serifTexte", hb, rb, tb)
S[4] = {"zones": z4, "t": t4}

# ---------------- 5 à 8. ses quatre jours ----------------
JOURS = {
 5: (("DAY 1", (100, 352, 980, 462), M("DAY 1", "1. NAP", "DAN 1", "GIORNO 1", "ZIUA 1", "DIA 1", "1. GÜN")),
     ("UPPER", (380, 470, 700, 546), M("UPPER", "FELSŐ", "GORNJI", "BUSTO", "TRUNCHI", "SUPERIOR", "ÜST")),
     ((236, 570, 356, 610), (470, 570, 840, 610), "FULL UPPER BODY", M("FULL UPPER BODY", "TELJES FELSŐTEST", "CEO GORNJI DEO", "TUTTA LA PARTE ALTA", "TOT CORPUL DE SUS", "SUPERIOR COMPLETO", "TÜM ÜST VÜCUT")),
     690, 1040,
     [(["Dumbbell chest press"], (688, 731), M("Dumbbell chest press", "Mellnyomás kézisúlyzóval", "Potisak bučicama", "Panca con manubri", "Împins cu gantere", "Supino com halteres", "Dambıl göğüs press"), (739, 771), "3 x 10 reps"),
      (["Lat pulldown"], (888, 934), M("Lat pulldown", "Mellhez húzás", "Lat povlačenje", "Lat machine", "Helcometru", "Puxada alta", "Lat pulldown"), (942, 973), "3 x 12 reps"),
      (["Seated cable row"], (1085, 1122), M("Seated cable row", "Ülő kábeles evezés", "Veslanje na sajli", "Rematore al cavo", "Ramezare la cablu", "Remada no cabo", "Kablo row"), (1139, 1170), "3 x 10 reps"),
      (["Overhead press"], (1275, 1321), M("Overhead press", "Vállnyomás", "Potisak iznad glave", "Lento avanti", "Presă deasupra capului", "Desenvolvimento", "Omuz press"), (1329, 1360), "3 x 10 reps"),
      (["Biceps curl +", "triceps extension"], (1448, 1537), M("Biceps curl +\ntriceps extension", "Bicepszhajlítás +\ntricepsznyújtás", "Pregib za biceps +\nekstenzija za triceps", "Curl bicipiti +\nestensione tricipiti", "Flexii biceps +\nextensii triceps", "Rosca bíceps +\nextensão de tríceps", "Biseps curl +\ntriseps extension"), (1544, 1574), "3 x 12 reps")],
     ("Rest:", (396, 1618, 480, 1652), M("Rest:", "Pihenő:", "Odmor:", "Pausa:", "Pauză:", "Pausa:", "Mola:"), "60–90 s between sets", (488, 1618, 760, 1652),
      M("60–90 s between sets", "60–90 mp a sorozatok között", "60–90 s između serija", "60–90 s tra le serie", "60–90 s între serii", "60–90 s entre as séries", "Setler arası 60–90 sn"))),

 6: (("DAY 2", (100, 364, 980, 462), M("DAY 2", "2. NAP", "DAN 2", "GIORNO 2", "ZIUA 2", "DIA 2", "2. GÜN")),
     ("LOWER", (100, 464, 980, 576), M("LOWER", "ALSÓ", "DONJI", "GAMBE", "PICIOARE", "INFERIOR", "ALT")),
     ((250, 586, 380, 626), (560, 586, 800, 626), "FULL LEGS", M("FULL LEGS", "TELJES LÁB", "CELE NOGE", "GAMBE COMPLETE", "PICIOARE COMPLET", "PERNAS", "TÜM BACAK")),
     620, 1040,
     [(["Goblet squat"], (693, 739), M("Goblet squat", "Goblet guggolás", "Goblet čučanj", "Goblet squat", "Goblet squat", "Agachamento goblet", "Goblet squat"), (764, 796), "3 x 10 reps"),
      (["Romanian deadlift"], (894, 931), M("Romanian deadlift", "Román felhúzás", "Rumunsko mrtvo dizanje", "Stacco rumeno", "Îndreptări românești", "Terra romeno", "Romanian deadlift"), (964, 996), "3 x 10 reps"),
      (["Leg press"], (1083, 1128), M("Leg press", "Lábtoló gép", "Leg pres", "Leg press", "Presă pentru picioare", "Leg press", "Leg press"), (1152, 1184), "3 x 12 reps"),
      (["Walking lunges"], (1260, 1305), M("Walking lunges", "Sétáló kitörés", "Iskoraci u hodu", "Affondi camminati", "Fandări mergând", "Avanço andando", "Yürüyerek lunge"), (1329, 1361), "3 x 10 per leg"),
      (["Calf raises"], (1443, 1480), M("Calf raises", "Vádliemelés", "Podizanje na prste", "Calf raise", "Ridicări pe vârfuri", "Panturrilha", "Baldır kaldırma"), (1513, 1545), "3 x 15 reps")],
     ("Optional finishing cardio: 10–15 min", (360, 1604, 810, 1652), M("Optional finishing cardio: 10–15 min", "Választható levezető kardió: 10–15 perc", "Opcioni kardio na kraju: 10–15 min", "Cardio finale facoltativo: 10–15 min",
      "Cardio opțional la final: 10–15 min", "Cardio final opcional: 10–15 min", "İsteğe bağlı bitiş kardiyosu: 10–15 dk"))),
 7: (("DAY 3", (100, 356, 980, 494), M("DAY 3", "3. NAP", "DAN 3", "GIORNO 3", "ZIUA 3", "DIA 3", "3. GÜN")),
     ("CARDIO + ABS", (260, 514, 830, 582), M("CARDIO + ABS", "KARDIÓ + HAS", "KARDIO + TRBUŠNJACI", "CARDIO + ADDOME", "CARDIO + ABDOMEN", "CARDIO + ABDÔMEN", "KARDİYO + KARIN")),
     ((210, 614, 340, 655), (560, 614, 860, 655), "BURN + CORE", M("BURN + CORE", "ÉGETÉS + TÖRZS", "SAGOREVANJE + TRUP", "BRUCIA + CORE", "ARDERE + ABDOMEN", "QUEIMA + CORE", "YAKIM + KARIN")),
     470, 820,
     [(["Incline treadmill walk"], (752, 784), M("Incline treadmill walk", "Emelkedős futópad-séta", "Hodanje na traci uzbrdo", "Camminata in salita", "Mers pe bandă înclinată", "Esteira inclinada", "Eğimli koşu bandı"), None, "20 min"),
      (["Moderate cycling"], (896, 936), M("Moderate cycling", "Mérsékelt kerékpározás", "Umerena vožnja bicikla", "Bici moderata", "Bicicletă moderată", "Bike moderada", "Orta tempo bisiklet"), None, "10 min"),
      (["Front plank"], (1040, 1079), M("Front plank", "Alkarplank", "Prednji plank", "Plank frontale", "Planșă", "Prancha frontal", "Ön plank"), None, "3 x 40 s"),
      (["Leg raises"], (1170, 1209), M("Leg raises", "Lábemelés", "Podizanje nogu", "Alzate gambe", "Ridicări de picioare", "Elevação de pernas", "Bacak kaldırma"), None, "3 x 15 reps"),
      (["Bicycle crunch"], (1304, 1344), M("Bicycle crunch", "Bicikliző hasprés", "Bicikl trbušnjaci", "Crunch bicicletta", "Abdomene bicicletă", "Abdominal bicicleta", "Bisiklet mekik"), None, "3 x 20 reps"),
      (["Russian twist"], (1458, 1489), M("Russian twist", "Orosz csavarás", "Ruski uvrtaj", "Russian twist", "Răsuciri rusești", "Giro russo", "Russian twist"), None, "3 x 20 reps")],
     ("Keep rest short and your form clean", (300, 1598, 780, 1642), M("Keep rest short and your form clean", "Rövid pihenő, tiszta technika", "Kratak odmor, čista tehnika", "Recuperi brevi e tecnica pulita",
      "Pauze scurte și tehnică curată", "Descanso curto e técnica limpa", "Kısa dinlen, formunu temiz tut"))),
 8: (("DAY 4", (440, 360, 640, 424), M("DAY 4", "4. NAP", "DAN 4", "GIORNO 4", "ZIUA 4", "DIA 4", "4. GÜN")),
     ("QUADS + GLUTES", (100, 436, 980, 536), M("QUADS + GLUTES", "COMB + FENÉK", "KVADRICEPSI + GLUTEUS", "QUADRICIPITI + GLUTEI", "CVADRICEPȘI + FESIERI", "QUADRÍCEPS + GLÚTEOS", "BACAK + KALÇA")),
     ((80, 540, 520, 586), (570, 540, 1005, 586), "TONE & STRENGTH", M("TONE & STRENGTH", "FESZESSÉG ÉS ERŐ", "TONUS I SNAGA", "TONO E FORZA", "TONUS ȘI FORȚĂ", "TÔNUS E FORÇA", "SIKILIK VE GÜÇ")),
     556, 1040,
     [(["Hip thrust"], (629, 673), M("Hip thrust", "Csípőemelés", "Hip thrust", "Hip thrust", "Hip thrust", "Elevação pélvica", "Hip thrust"), (696, 725), "4 x 10 reps"),
      (["Bulgarian split squat"], (788, 835), M("Bulgarian split squat", "Bolgár guggolás", "Bugarski čučanj", "Affondo bulgaro", "Fandare bulgărească", "Agachamento búlgaro", "Bulgar split squat"), (856, 886), "3 x 10 per leg"),
      (["Leg extension"], (972, 1019), M("Leg extension", "Lábnyújtás", "Ekstenzija nogu", "Leg extension", "Extensii picioare", "Cadeira extensora", "Leg extension"), (1041, 1070), "3 x 12 reps"),
      (["Cable glute kickback"], (1158, 1206), M("Cable glute kickback", "Kábeles hátrarúgás", "Zabacivanje na sajli", "Kickback al cavo", "Kickback la cablu", "Coice no cabo", "Kablo kickback"), (1228, 1258), "3 x 15 per leg"),
      (["Hip abduction machine"], (1328, 1375), M("Hip abduction machine", "Abduktorgép", "Mašina za abdukciju", "Macchina abduttori", "Aparat de abducție", "Cadeira abdutora", "Abdüktör makinesi"), (1398, 1427), "3 x 15 reps"),
      (["Sumo squat"], (1490, 1535), M("Sumo squat", "Szumó guggolás", "Sumo čučanj", "Sumo squat", "Genuflexiuni sumo", "Agachamento sumô", "Sumo squat"), (1557, 1587), "3 x 12 reps")],
     ("Focus on controlling the movement", (330, 1620, 750, 1660), M("Focus on controlling the movement", "Figyelj a mozdulat kontrolljára", "Fokus na kontroli pokreta", "Controlla il movimento",
      "Concentrează-te pe controlul mișcării", "Foque em controlar o movimento", "Hareketi kontrol etmeye odaklan"))),
}
def jour(n, spec):
    (hj, rj, tj), (hu, ru, tu), (rf, rt, ht, tt), x0, x1, items, pied = spec
    zs, t = [], {}
    C(zs, t, n, "jour", "playfairL", hj, rj, tj)
    C(zs, t, n, "sous", "playfair" if n != 7 else "serifEtroit", hu, ru, tu)
    P = (lambda r: (r[..., 0] > 200) & (r[..., 0] - r[..., 1] > 90)) if n == 8 else D   # jour 4 : ses mots roses
    C(zs, t, n, "focus", "serifEtroit", "FOCUS", rf, FOCUS, pred=P)
    C(zs, t, n, "foc2", "serifEtroit", ht, rt, tt, pred=P)
    for i, (hn, (ny0, ny1), tn, ry, rv) in enumerate(items):
        Z(zs, t, n, f"n{i}", "serifEtroit", hn, (x0, ny0 - 6, x1, ny1 + 6), tn, xmax=x1)
        if ry is None:   # sa valeur dans sa pastille à droite (jour 3)
            C(zs, t, n, f"r{i}", "serifEtroit", rv, (840, ny0 - 6, 1030, ny1 + 6), R(rv))
        elif any(R(rv)[l] != rv for l in L):
            Z(zs, t, n, f"r{i}", "serifTexte", rv, (x0, ry[0] - 6, x1, ry[1] + 6), R(rv), xmax=x1)
    if pied and len(pied) == 6:
        hp, rp, tp, hq, rq, tq = pied
        Z(zs, t, n, "pied", "serifEtroit", hp, rp, tp, xmax=rq[0] - 4)
        Z(zs, t, n, "pied2", "serifTexte", hq, rq, tq, xmax=900)
    elif pied:
        hq, rq, tq = pied
        C(zs, t, n, "pied", "serifEtroit", hq, rq, tq, pred=P)
    S[n] = {"zones": zs, "t": t}
for n, sp in JOURS.items(): jour(n, sp)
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
for n_, ids_ in {1: ["titre"], 2: ["titre", "sous"], 3: ["titre"], 4: ["titre", "sous"], 5: ["jour"], 6: ["jour", "sous"], 7: ["jour"], 8: ["sous"]}.items():
    for id_ in ids_: papier_uni(n_, id_)
# jour 3 : son pied dans sa pastille au contour rose : effacé dans son crème intérieur
zp = next(z for z in S[7]["zones"] if z["id"] == "pied")
for k_ in ("masque", "lisse", "fond"): zp.pop(k_, None)
e_ = zp.get("efface") or zp["box"]
zp["efface"] = [e_[0], e_[1] + 3, e_[2], e_[3] - 6]; zp["fond"] = hexa(np.median(arr(7)[1606:1632, 320:360].reshape(-1, 3), 0))
S[7]["zones"][:] = [z for z in S[7]["zones"] if not z["id"].startswith("pied_e")]
exec(open("outils/fg021-calyra.py").read())
ordre = [1, 2, 3, 4, 9, 5, 6, 7, 8]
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
 "id": "fg-021", "format": "remake",
 "source": {"url": URL, "vues": m.get("vues", 11600), "publie_le": m.get("publie_le", ""), "accroche": "IDENTIFY YOUR BODY TYPE · the wrist test, then the endomorph plan"},
 "titre": M("identify your body type: the endomorph plan", "ismerd fel a testalkatod: az endomorf terv", "prepoznaj svoj tip tela: endomorf plan", "scopri il tuo tipo di corpo: il piano endomorfo",
            "află-ți tipul de corp: planul endomorf", "descubra seu tipo de corpo: o plano endomorfo", "vücut tipini bul: endomorf planı"),
 "legendes": M("wrap your wrist: which one are you? the endomorph plan is inside 🤍\n\n#bodytype #endomorph #workoutplan #fitgirl #gymtok",
               "fogd körbe a csuklód: te melyik vagy? benne az endomorf terv 🤍\n\n#testalkat #endomorf #edzésterv #fitness #fitlány",
               "obuhvati zglob: koji si ti tip? unutra je endomorf plan 🤍\n\n#tiptela #endomorf #planteninga #fitness #fitgirl",
               "avvolgi il polso: tu quale sei? dentro c’è il piano endomorfo 🤍\n\n#tipodicorpo #endomorfo #schedaallenamento #fitness #gymgirl",
               "cuprinde-ți încheietura: tu care ești? planul endomorf e înăuntru 🤍\n\n#tipdecorp #endomorf #planantrenament #fitness #gymgirl",
               "envolva o pulso: qual é o seu? o plano endomorfo tá aqui 🤍\n\n#tipodecorpo #endomorfo #treino #fitness #treinofeminino",
               "bileğini sar: sen hangisisin? endomorf planı içeride 🤍\n\n#vücuttipi #endomorf #antrenmanplanı #fitness #gymgirl"),
 "musique": {"titre": mus.get("titre", ""), "url": f"https://www.tiktok.com/music/son-{mus['id']}" if mus.get("id") else ""},
 "notes": "Son post « IDENTIFY YOUR BODY TYPE » version endomorphe (12 k vues) : le test du poignet, la fiche endomorphe, ses aliments et ses quatre jours, sur son papier crème et ses pastilles roses. Ses slides en 4:5 mises en 9:16 sans IA (`npm run reprendre -- 7695128874316746015 --etendre`) ; ses textes relevés sur son encre sombre (outils/fg021.py), effacés sur son papier ou dans ses pastilles, réécrits en Playfair Display 900, Noto Serif étroit 800 et Noto Serif 400 à sa taille ; « 3 x 10 » gardé, « reps » traduit. Sa slide Gymeo (sa dernière) devient la slide Calyra en 5e sur 9 : son titre réécrit, son paragraphe devenu le témoignage « Calyra is the app I use », la vraie capture à la place de ses deux téléphones, sa carte et ses trois rubriques sur les repas, son logo retiré.",
 "images": {img(n): {"source": "@fitgirlglowup", "url": URL, "slide": n} for n in ordre},
 "slides": slides,
}
json.dump(post, open("posts/fg-021.json", "w"), ensure_ascii=False, indent=1, default=lambda o: o.item())
print("fg-021 écrit :", len(slides), "slides")
