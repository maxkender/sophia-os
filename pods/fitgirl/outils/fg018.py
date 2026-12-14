# fg-018 : son « Lower belly pooch that won't budge? » (@fitgirlglowup, 7717692739483110687, 42 k vues, 10/12) : cinq exercices,
# chacun à la maison et à la salle, sur son papier rose pâle.
# Écrit posts/fg-018.json (python3 outils/fg018.py, depuis pods/fitgirl), puis `npm run rendu -- fg-018`.
# Ses slides en 4:5 mises en 9:16 sans IA (`npm run reprendre -- 7717692739483110687 --etendre`). Mêmes outils de relevé que
# fg-014 à fg-017 (repris ici) : Nunito 900 (ses titres et ses pastilles), Nunito 700 (ses puces), relevés sur son brun ;
# ses pastilles roses effacées au masque de son brun, ses puces repérées par leurs points roses.
# Sa slide Gymeo (7, sa dernière) devient la slide Calyra au milieu (4e sur 7) : voir outils/fg018-calyra.py.
import json, sys
import numpy as np
_src = open("outils/fg016.py").read().split("MUSCLES = {")[0].replace('SRC = "7688807533926026527"', 'SRC = "7717692739483110687"')
exec(_src)
F.update({"nunito9": "polices/Nunito-900.ttf", "nunito7": "polices/Nunito-700.ttf", "nunito8": "polices/Nunito-800.ttf"})
BRUN = lambda r: (r.sum(-1) < 420) & (r[..., 0] - r[..., 2] > 10)
POINT = lambda r: (r[..., 0] > 200) & (r[..., 0] - r[..., 1] > 80)

def masquer(zs, id_):
    """Ses textes dans ses pastilles roses : au masque de leur brun (le rose reconstitué autour)."""
    coul = next(z["couleur"] for z in zs if z["id"] == id_)
    for z in zs:
        if z["id"] == id_ or z["id"].startswith(id_ + "_e"):
            for k_ in ("lisse", "fond"): z.pop(k_, None)
            z["masque"] = coul

# ---------------- 1. couverture ----------------
z1, t1 = [], {}
ajoute(z1, t1, 1, "titre", "nunito9", ["Lower belly pooch", "that won't budge?"], (60, 385, 1030, 604),
       M("Lower belly pooch\nthat won't budge?", "Makacs alhasi\npocak?", "Donji stomak\nkoji ne popušta?", "Pancetta bassa\nche non va via?", "Burtica de jos\ncare nu pleacă?", "Barriguinha baixa\nque não sai?", "Gitmeyen alt\ngöbek mi?"),
       align="centre", cx=540, demi=480, k=2, pred=BRUN)
ajoute(z1, t1, 1, "sous", "nunito7", "5 exercises you can do at home or at the gym", (60, 648, 1030, 704),
       M("5 exercises you can do at home or at the gym", "5 gyakorlat otthonra vagy az edzőterembe", "5 vežbi za kuću ili teretanu", "5 esercizi da fare a casa o in palestra",
         "5 exerciții pentru acasă sau la sală", "5 exercícios para fazer em casa ou na academia", "Evde ya da salonda yapabileceğin 5 egzersiz"), align="centre", cx=540, demi=480, pred=BRUN)
S[1] = {"zones": z1, "t": t1}

# ---------------- 2 à 6. ses exercices ----------------
FORCE = M("STRENGTH TRAINING", "ERŐSÍTŐ EDZÉS", "TRENING SNAGE", "ALLENAMENTO DI FORZA", "ANTRENAMENT DE FORȚĂ", "TREINO DE FORÇA", "KUVVET ANTRENMANI")
CARDIO = M("CARDIO", "KARDIÓ", "KARDIO", "CARDIO", "CARDIO", "CARDIO", "KARDİYO")
MAISON = M("AT HOME", "OTTHON", "KOD KUĆE", "A CASA", "ACASĂ", "EM CASA", "EVDE")
SALLE = M("AT THE GYM", "EDZŐTEREMBEN", "U TERETANI", "IN PALESTRA", "LA SALĂ", "NA ACADEMIA", "SALONDA")
EXOS = {
 2: (FORCE, M("DEAD BUGS", "DEAD BUG", "DEAD BUG", "DEAD BUG", "DEAD BUG", "DEAD BUG", "DEAD BUG"),
     [M("Slow reps on the floor", "Lassú ismétlések a földön", "Spora ponavljanja na podu", "Ripetizioni lente a terra", "Repetări lente pe podea", "Repetições lentas no chão", "Yerde yavaş tekrarlar"),
      M("Press your lower back\ninto the mat", "Nyomd a derekad\na matracba", "Pritisni donji deo leđa\nu prostirku", "Premi la zona lombare\nsul tappetino", "Lipește zona lombară\nde saltea", "Pressione a lombar\nno colchonete", "Bel boşluğunu\nmindere bastır")],
     [M("Hold a light dumbbell\noverhead", "Tarts egy könnyű súlyzót\na fejed fölött", "Drži laganu bučicu\niznad glave", "Tieni un manubrio leggero\nsopra la testa", "Ține o gantera ușoară\ndeasupra capului", "Segure um halter leve\nacima da cabeça", "Başının üstünde hafif\nbir dambıl tut"),
      M("Keep your ribs down", "Tartsd lent a bordáid", "Drži rebra dole", "Tieni giù le costole", "Ține coastele jos", "Mantenha as costelas baixas", "Kaburgalarını aşağıda tut")]),
 3: (FORCE, M("LEG RAISES", "LÁBEMELÉS", "PODIZANJE NOGU", "ALZATE GAMBE", "RIDICĂRI PICIOARE", "ABDOMINAL INFRA", "BACAK KALDIRMA"),
     [M("Lying leg raises", "Fekvő lábemelés", "Podizanje nogu u ležanju", "Alzate gambe a terra", "Ridicări din culcat", "Elevação de pernas deitada", "Yatarak bacak kaldırma"),
      M("Lower your legs slowly", "Lassan engedd le a lábad", "Polako spuštaj noge", "Abbassa le gambe piano", "Coboară picioarele încet", "Desça as pernas devagar", "Bacaklarını yavaşça aşağı al")],
     [M("Hanging knee raises", "Függő térdemelés", "Podizanje kolena u visu", "Raccolte alla sbarra", "Ridicări de genunchi la bară", "Elevação de joelhos suspensa", "Asılı diz çekme"),
      M("No swinging", "Semmi lendítés", "Bez njihanja", "Niente slancio", "Fără balans", "Sem balançar", "Sallanmak yok")]),
 4: (FORCE, M("PLANKS", "PLANK", "PLANK", "PLANK", "PLANȘĂ", "PRANCHA", "PLANK"),
     [M("Forearm plank, 30–45 sec", "Alkarplank, 30–45 mp", "Plank na podlakticama, 30–45 s", "Plank sugli avambracci, 30–45 s", "Planșă pe antebrațe, 30–45 s", "Prancha no antebraço, 30–45 s", "Önkol plank, 30–45 sn"),
      M("Squeeze your glutes", "Feszítsd meg a farizmod", "Stegni gluteus", "Stringi i glutei", "Strânge fesierii", "Contraia os glúteos", "Kalçanı sık")],
     [M("Plank with a plate\non your back", "Plank tárcsával\na hátadon", "Plank sa tegom\nna leđima", "Plank con un disco\nsulla schiena", "Planșă cu un disc\npe spate", "Prancha com anilha\nnas costas", "Sırtında plakayla\nplank"),
      M("Keep your hips level", "Tartsd egyenesen a csípőd", "Drži kukove u liniji", "Tieni i fianchi in linea", "Ține șoldurile drepte", "Mantenha o quadril alinhado", "Kalçanı düz tut")]),
 5: (FORCE, M("CRUNCHES", "HASPRÉS", "TRBUŠNJACI", "CRUNCH", "ABDOMENE", "ABDOMINAIS", "MEKİK"),
     [M("Slow bicycle crunches", "Lassú bicikliző hasprés", "Spori bicikl trbušnjaci", "Crunch bicicletta lenti", "Abdomene bicicletă lente", "Abdominal bicicleta lento", "Yavaş bisiklet mekik"),
      M("Twist from your ribs", "Bordából fordulj", "Okreći se iz rebara", "Ruota dalle costole", "Răsucește din coaste", "Gire a partir das costelas", "Kaburgalardan dön")],
     [M("Kneeling cable\ncrunches", "Térdelő kábeles\nhasprés", "Trbušnjaci na sajli\nu klečanju", "Crunch al cavo\nin ginocchio", "Abdomene la cablu\nîn genunchi", "Abdominal no cabo\najoelhada", "Diz çökerek\nkablo mekik"),
      M("Curl your ribs toward\nyour hips", "Húzd a bordáid\na csípőd felé", "Savij rebra prema\nkukovima", "Porta le costole\nverso i fianchi", "Adu coastele spre\nșolduri", "Leve as costelas em\ndireção ao quadril", "Kaburgalarını kalçana\ndoğru kıvır")]),
 6: (CARDIO, M("INCLINE WALK", "EMELKEDŐ SÉTA", "HODANJE UZBRDO", "CAMMINATA IN SALITA", "MERS ÎN PANTĂ", "ANDAR NA RAMPA", "EĞİMLİ YÜRÜYÜŞ"),
     [M("Brisk 30 min walk or\nstairs", "Lendületes 30 perc séta\nvagy lépcső", "Brza šetnja 30 min\nili stepenice", "Camminata veloce 30 min\no scale", "Mers alert 30 min\nsau scări", "Caminhada rápida 30 min\nou escadas", "30 dk tempolu yürüyüş\nveya merdiven"),
      M("Walk after meals", "Sétálj étkezés után", "Šetaj posle obroka", "Cammina dopo i pasti", "Plimbă-te după mese", "Caminhe depois de comer", "Yemekten sonra yürü")],
     [M("Incline treadmill,\n10–15 min", "Emelkedős futópad,\n10–15 perc", "Traka na nagibu,\n10–15 min", "Tapis roulant in salita,\n10–15 min", "Bandă înclinată,\n10–15 min", "Esteira inclinada,\n10–15 min", "Eğimli koşu bandı,\n10–15 dk"),
      M("Hold on lightly, don't\nlean on the bars", "Csak lazán fogd,\nne támaszkodj rá", "Drži se lagano, ne\noslanjaj se na rukohvat", "Tieniti appena, non\nappoggiarti alle barre", "Ține-te ușor, nu te\nsprijini de bare", "Segure de leve, não\nse apoie nas barras", "Hafifçe tutun, barlara\nyaslanma")]),
}
def puces(n, x0, x1, xd0, xd1):
    """Ses puces d'une colonne : leurs points roses (x xd0-xd1) donnent leur rangée, leurs lignes brunes le reste."""
    a = arr(n)[1340:1660, xd0:xd1]
    ys = np.nonzero(POINT(a).sum(1) > 3)[0] + 1340
    pts = []
    for y in ys:
        if pts and y - pts[-1][1] <= 2: pts[-1][1] = y
        else: pts.append([y, y])
    pts = [p for p in pts if p[1] - p[0] >= 8]
    out = []
    for i, (p0, p1) in enumerate(pts):
        ya = p0 - 14; yb = (pts[i + 1][0] - 14) if i + 1 < len(pts) else 1650
        rows = BRUN(arr(n)[ya:yb, x0:x1]).sum(1) > 0
        k, prev = 0, False
        for v in rows:
            if v and not prev: k += 1
            prev = v
        out.append(((x0, ya, x1, yb), k))
    return out
def planche(n):
    zs, t = [], {}
    et, tt, gauche, droite = EXOS[n]
    ajoute(zs, t, n, "etiq", "nunito8", et["en"], (80, 392, 1000, 438), et, esp=0.25, align="centre", cx=540, demi=440, pred=BRUN)
    # son numéro dans son rond rouge reste le sien : le titre est relevé à droite du rond
    rond = np.nonzero(POINT(arr(n)[470:604, 40:420]).any(0))[0]
    x_rond = 40 + int(rond.max()) + 12
    ajoute(zs, t, n, "titre", "nunito9", tt["en"], (x_rond, 470, 1062, 604), tt, xmax=1050, pred=BRUN)
    ajoute(zs, t, n, "maison", "nunito9", "AT HOME", (90, 715, 520, 800), MAISON, align="centre", cx=(81 + 486) / 2, demi=186, pred=BRUN); masquer(zs, "maison")
    ajoute(zs, t, n, "salle", "nunito9", "AT THE GYM", (600, 715, 1020, 800), SALLE, align="centre", cx=(589 + 1026) / 2, demi=196, pred=BRUN); masquer(zs, "salle")
    for col, (x0, x1, xd0, xd1, tx) in enumerate(((78, 532, 40, 70, gauche), (622, 1070, 580, 612, droite))):
        ps = puces(n, x0, x1, xd0, xd1)
        assert len(ps) == len(tx), (n, col, ps)
        for j, ((rect, k), tr) in enumerate(zip(ps, tx)):
            hers = tr["en"].split("\n")
            assert len(hers) == k, (n, col, j, k, hers)
            ajoute(zs, t, n, f"p{col}{j}", "nunito7", hers, rect, tr, xmax=x1 - 6, k=k, pred=BRUN)
    S[n] = {"zones": zs, "t": t}
for n in EXOS: planche(n)
exec(open("outils/fg018-calyra.py").read())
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
 "id": "fg-018", "format": "remake",
 "source": {"url": URL, "vues": m.get("vues", 41500), "publie_le": m.get("publie_le", "2026-12-10"), "accroche": "Lower belly pooch that won't budge? · 5 exercises, at home or at the gym"},
 "titre": M("lower belly pooch that won't budge? 5 exercises, home or gym", "makacs alhasi pocak? 5 gyakorlat, otthon vagy teremben", "donji stomak koji ne popušta? 5 vežbi, kod kuće ili u teretani",
            "pancetta bassa che non va via? 5 esercizi, a casa o in palestra", "burtica de jos care nu pleacă? 5 exerciții, acasă sau la sală", "barriguinha baixa que não sai? 5 exercícios, em casa ou na academia", "gitmeyen alt göbek mi? evde ya da salonda 5 egzersiz"),
 "legendes": M("save it for your next core day 🤍\n\n#coreworkout #absworkout #homeworkout #gymgirl #gymtok",
               "mentsd el a következő hasizomnapodra 🤍\n\n#hasizom #hasedzés #otthoniedzés #fitness #fitlány",
               "sačuvaj za sledeći trening stomaka 🤍\n\n#trbušnjaci #treningkodkuce #fitness #fitgirl #teretana",
               "salvalo per il prossimo giorno di addome 🤍\n\n#addominali #allenamentoacasa #fitness #gymgirl #palestra",
               "salvează pentru următoarea zi de abdomen 🤍\n\n#abdomen #antrenamentacasa #fitness #gymgirl #sala",
               "salva pro próximo treino de abdômen 🤍\n\n#abdomen #treinoemcasa #fitness #treinofeminino #academia",
               "bir sonraki karın günün için kaydet 🤍\n\n#karınkası #evdeantrenman #fitness #gymgirl #spor"),
 "musique": {"titre": mus.get("titre", ""), "url": f"https://www.tiktok.com/music/son-{mus['id']}" if mus.get("id") else ""},
 "notes": "Son post « Lower belly pooch that won't budge? » (42 k vues, 10/12) : sa couverture et cinq exercices, chacun à la maison et à la salle, sur son papier rose pâle. Ses slides en 4:5 mises en 9:16 sans IA (`npm run reprendre -- 7717692739483110687 --etendre`) ; ses textes relevés sur son brun (outils/fg018.py), ses puces repérées par leurs points roses, effacés sur son papier ou au masque dans ses pastilles, réécrits en Nunito 900 et 700 à sa taille. Sa slide Gymeo (sa dernière) devient la slide Calyra en 4e sur 7 : son titre gardé, son paragraphe réécrit sur ce que l’on mange, la vraie capture à la place de son téléphone, ses trois cases sur les repas, le témoignage « I use the Calyra app », son bouton réécrit sans App Store.",
 "images": {img(n): {"source": "@fitgirlglowup", "url": URL, "slide": n} for n in ordre},
 "slides": slides,
}
json.dump(post, open("posts/fg-018.json", "w"), ensure_ascii=False, indent=1, default=lambda o: o.item())
print("fg-018 écrit :", len(slides), "slides")
