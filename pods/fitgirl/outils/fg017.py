# fg-017 : son « HOW TO GROW your glutes » (@fitgirlglowup, 7694056455992823071, 389 k vues) : ses trois fessiers
# expliqués puis cinq exercices pour chacun.
# Écrit posts/fg-017.json (python3 outils/fg017.py, depuis pods/fitgirl), puis `npm run rendu -- fg-017`.
# Ses slides en 4:5 mises en 9:16 sans IA (`npm run reprendre -- 7694056455992823071 --etendre`). Mêmes outils de relevé que
# fg-014 à fg-016 (repris ici) : Oswald (ses titres, ses étiquettes, ses puces), Montserrat espacé (ses sous-titres et son pied),
# Sacramento (son écriture « your glutes », OFL). Les noms latins des muscles (GLUTEUS MAXIMUS…) restent les siens,
# comme ses annotations sur ses dessins anatomiques.
# Sa slide Gymeo (6, sa dernière) devient la slide Calyra au milieu (4e sur 6) : voir outils/fg017-calyra.py.
import json, sys
import numpy as np
_src = open("outils/fg016.py").read().split("MUSCLES = {")[0].replace('SRC = "7688807533926026527"', 'SRC = "7694056455992823071"')
exec(_src)
F.update({"oswald": "polices/Oswald-600.ttf", "oswaldGras": "polices/Oswald-700.ttf", "oswaldFin": "polices/Oswald-400.ttf", "sacramento": "polices/Sacramento-400.ttf"})
SOMBRE3 = lambda r: r.sum(-1) < 420
PIED = M("STRONG GLUTES, A STRONGER VERSION OF YOU", "ERŐS FARIZOM, ERŐSEBB ÖNMAGAD", "JAK GLUTEUS, JAČA VERZIJA TEBE", "GLUTEI FORTI, UNA VERSIONE PIÙ FORTE DI TE",
         "FESIERI PUTERNICI, O VERSIUNE MAI PUTERNICĂ A TA", "GLÚTEOS FORTES, UMA VERSÃO MAIS FORTE DE VOCÊ", "GÜÇLÜ KALÇA, DAHA GÜÇLÜ BİR SEN")
ROSE2 = lambda r: (r[..., 0] > 150) & (r[..., 0] - r[..., 1] > 40)
def pied(zs, t, n, rect=(150, 1588, 950, 1636), demi=440):
    ajoute(zs, t, n, "pied", "oswaldFin", PIED["en"], rect, PIED, esp=0.34, align="centre", cx=540, demi=demi, seuil=40, fixe=True)

# ---------------- 1. couverture ----------------
z1, t1 = [], {}
ajoute(z1, t1, 1, "l1", "oswaldFin", "HOW TO", (330, 312, 750, 412), M("HOW TO", "HOGYAN", "KAKO DA", "COME FAR", "CUM SĂ-ȚI", "COMO FAZER", "İŞTE"), esp=0.1, align="centre", cx=540, demi=420, pred=NOIR)
ajoute(z1, t1, 1, "l2", "oswaldGras", "GROW", (150, 418, 950, 614), M("GROW", "NÖVELD", "POVEĆAŠ", "CRESCERE", "FACI", "CRESCER", "KALÇA"), align="centre", cx=540, demi=460, seuil=60)
BG1 = hexa(fond(1, (160, 640, 900, 700)))
LIGNE1 = hexa(np.median(arr(1)[771:774, 120:200].reshape(-1, 3), 0))
z1 += [{"id": "ecrit", "type": "efface", "fond": BG1, "box": [176, 612, 712, 151]},
       {"id": "ecrit2", "type": "efface", "fond": BG1, "box": [176, 763, 330, 7]}, {"id": "ecrit3", "type": "efface", "fond": BG1, "box": [572, 763, 316, 7]},
       {"id": "queue", "type": "efface", "fond": BG1, "box": [226, 769, 58, 44]},
       {"id": "trait", "type": "efface", "fond": LIGNE1, "box": [205, 771, 85, 3]}]
SCR = M("your glutes", "a farizmod", "svoj gluteus", "i tuoi glutei", "fesierii să crească", "seus glúteos", "nasıl büyür")
k_ = 560 / (largeur("sacramento", "your glutes") / 100)
z1.append({"id": "script", "type": "texte", "police": "sacramento", "couleur": hexa(np.median(arr(1)[430:600, 300:800][SOMBRE3(arr(1)[430:600, 300:800])], 0)) if False else "#9A7666",
           "lignes": 1, "taille": round(k_, 1), "align": "centre", "vertical": "bas", "box": [100, 744 - int(k_ * 0.99) - 1, 880, int(k_ * 0.99) + 1], "masque": "#9A7666", "efface": [0, 0, 2, 2],
           "tailles": {l: round(min(k_, 100 * 760 / largeur("sacramento", v)), 1) for l, v in SCR.items()}})
t1["script"] = SCR
S[1] = {"zones": z1, "t": t1}

# ---------------- 2. ses trois fessiers ----------------
z2, t2 = [], {}
ajoute(z2, t2, 2, "titre", "oswaldGras", "KNOW YOUR *GLUTES*", (150, 300, 940, 415), M("KNOW YOUR *GLUTES*", "ISMERD A *FARIZMAID*", "UPOZNAJ SVOJE *GLUTEUSE*", "CONOSCI I TUOI *GLUTEI*", "CUNOAȘTE-ȚI *FESIERII*", "CONHEÇA SEUS *GLÚTEOS*", "*KALÇA* KASLARINI TANI"),
       pa="oswaldGras", accent="#B95574", align="centre", cx=540, demi=470, seuil=60, accent_her="#B95574")
PUCES = [
 ((596, 624), ["It's the largest muscle in the glutes."], M("It's the largest muscle in the glutes.", "A farizmok közül a legnagyobb.", "Najveći je mišić zadnjice.", "È il muscolo più grande dei glutei.", "Este cel mai mare mușchi al fesierilor.", "É o maior músculo dos glúteos.", "Kalçadaki en büyük kastır.")),
 ((634, 662), ["It gives shape and volume."], M("It gives shape and volume.", "Formát és volument ad.", "Daje oblik i volumen.", "Dà forma e volume.", "Dă formă și volum.", "Dá forma e volume.", "Şekil ve hacim verir.")),
 ((672, 738), ["It's activated in movements like", "squats, hip thrusts and deadlifts."], M("It's activated in movements like\nsquats, hip thrusts and deadlifts.", "Guggolásnál, csípőemelésnél\nés felhúzásnál dolgozik.", "Aktivira se u čučnjevima,\nhip thrustu i mrtvom dizanju.", "Si attiva in movimenti come\nsquat, hip thrust e stacchi.", "Lucrează în mișcări ca genuflexiuni,\nhip thrust și îndreptări.", "É ativado em movimentos como\nagachamento, hip thrust e terra.", "Squat, hip thrust ve deadlift gibi\nhareketlerde çalışır.")),
 ((954, 984), ["It sits on the outer side of the glute."], M("It sits on the outer side of the glute.", "A farizom külső oldalán ül.", "Nalazi se na spoljnoj strani zadnjice.", "Si trova sul lato esterno del gluteo.", "Stă pe partea exterioară a fesei.", "Fica na lateral externa do glúteo.", "Kalçanın dış yanında yer alır.")),
 ((993, 1057), ["It helps with stability, balance", "and a rounder shape."], M("It helps with stability, balance\nand a rounder shape.", "Segíti a stabilitást, az egyensúlyt\nés a kerekebb formát.", "Pomaže stabilnost, ravnotežu\ni okrugliji oblik.", "Aiuta stabilità, equilibrio\ne una forma più rotonda.", "Ajută stabilitatea, echilibrul\nși o formă mai rotundă.", "Ajuda na estabilidade, no equilíbrio\ne num formato mais redondo.", "Denge, stabilite ve daha\nyuvarlak bir şekil sağlar.")),
 ((1065, 1160), ["It's activated by exercises like", "side kicks, banded walks and", "hip abduction."], M("It's activated by exercises like\nside kicks, banded walks and\nhip abduction.", "Oldalrúgás, gumiszalagos séta\nés csípőtávolítás\naktiválja.", "Aktiviraju ga bočni odnoži,\nhod sa trakom\ni abdukcija kuka.", "Si attiva con slanci laterali,\ncamminate con elastico\ne abduzione dell’anca.", "Se activează prin lovituri laterale,\nmers cu bandă\nși abducția șoldului.", "É ativado por chute lateral,\ncaminhada com elástico\ne abdução de quadril.", "Yana tekme, bantla yürüyüş\nve kalça abdüksiyonu\nile çalışır.")),
 ((1299, 1329), ["It's the smallest muscle in the glutes."], M("It's the smallest muscle in the glutes.", "A farizmok közül a legkisebb.", "Najmanji je mišić zadnjice.", "È il muscolo più piccolo dei glutei.", "Este cel mai mic mușchi al fesierilor.", "É o menor músculo dos glúteos.", "Kalçadaki en küçük kastır.")),
 ((1337, 1367), ["It sits underneath the gluteus medius."], M("It sits underneath the gluteus medius.", "A gluteus medius alatt helyezkedik el.", "Nalazi se ispod gluteus mediusa.", "Si trova sotto il gluteus medius.", "Stă sub gluteus medius.", "Fica embaixo do gluteus medius.", "Gluteus medius'un altında yer alır.")),
 ((1375, 1440), ["It helps with hip stability and", "lateral movements."], M("It helps with hip stability and\nlateral movements.", "Segíti a csípő stabilitását\nés az oldalirányú mozgást.", "Pomaže stabilnost kuka\ni bočne pokrete.", "Aiuta la stabilità dell’anca\ne i movimenti laterali.", "Ajută stabilitatea șoldului\nși mișcările laterale.", "Ajuda na estabilidade do quadril\ne nos movimentos laterais.", "Kalça stabilitesine ve yana\nhareketlere yardım eder.")),
 ((1448, 1546), ["It's activated by exercises like hip", "abduction, lateral walks and fire", "hydrants."], M("It's activated by exercises like hip\nabduction, lateral walks and fire\nhydrants.", "Csípőtávolítás, oldalazás\nés fire hydrant\naktiválja.", "Aktiviraju ga abdukcija,\nbočni hod\ni fire hydrant.", "Si attiva con abduzione,\ncamminate laterali\ne fire hydrant.", "Se activează prin abducție,\nmers lateral\nși fire hydrant.", "É ativado por abdução,\ncaminhada lateral\ne hidrante.", "Abdüksiyon, yan yürüyüş\nve fire hydrant\nile çalışır.")),
]
for i, ((y0, y1), hers, tr) in enumerate(PUCES):
    ajoute(z2, t2, 2, f"b{i}", "oswaldFin", hers, (632, y0 - 4, 1060, y1 + 4), tr, xmax=1052, k=len(hers), pred=SOMBRE3)
pied(z2, t2, 2)
S[2] = {"zones": z2, "t": t2}

# ---------------- 3 à 5. ses exercices ----------------
SOUS = {3: ((300, 424, 780, 456), M("EXERCISES FOR STRONGER GLUTES", "GYAKORLATOK AZ ERŐSEBB FARIZOMÉRT", "VEŽBE ZA JAČI GLUTEUS", "ESERCIZI PER GLUTEI PIÙ FORTI", "EXERCIȚII PENTRU FESIERI MAI PUTERNICI", "EXERCÍCIOS PARA GLÚTEOS MAIS FORTES", "DAHA GÜÇLÜ KALÇA İÇİN EGZERSİZLER")),
        4: ((230, 474, 850, 512), M("EXERCISES TO ACTIVATE AND STRENGTHEN", "GYAKORLATOK AKTIVÁLÁSRA ÉS ERŐSÍTÉSRE", "VEŽBE ZA AKTIVACIJU I JAČANJE", "ESERCIZI PER ATTIVARE E RAFFORZARE", "EXERCIȚII DE ACTIVARE ȘI ÎNTĂRIRE", "EXERCÍCIOS PARA ATIVAR E FORTALECER", "AKTİVE ETMEK VE GÜÇLENDİRMEK İÇİN")),
        5: ((176, 422, 904, 452), M("ALL OF THESE EXERCISES ALSO ACTIVATE THE GLUTEUS MEDIUS", "EZEK A GYAKORLATOK A GLUTEUS MEDIUST IS AKTIVÁLJÁK", "SVE OVE VEŽBE AKTIVIRAJU I GLUTEUS MEDIUS", "TUTTI QUESTI ESERCIZI ATTIVANO ANCHE IL GLUTEUS MEDIUS",
                                    "TOATE ACESTE EXERCIȚII ACTIVEAZĂ ȘI GLUTEUS MEDIUS", "TODOS ESSES EXERCÍCIOS TAMBÉM ATIVAM O GLUTEUS MEDIUS", "BU EGZERSİZLERİN HEPSİ GLUTEUS MEDIUS'U DA ÇALIŞTIRIR"))}
# (ses lignes, rectangle de relevé, largeur jusqu'où écrire, traductions ; police)
EX = {
 3: [(["HIP THRUST"], (108, 510, 300, 550), 310, M("HIP THRUST", "CSÍPŐEMELÉS", "HIP THRUST", "HIP THRUST", "HIP THRUST", "ELEVAÇÃO PÉLVICA", "HIP THRUST"), "oswald"),
     (["(GLUTE BRIDGE)"], (108, 550, 340, 578), 360, M("(GLUTE BRIDGE)", "(FARIZOMHÍD)", "(GLUTE MOST)", "(PONTE GLUTEI)", "(PUNTE FESIERI)", "(PONTE DE GLÚTEOS)", "(KALÇA KÖPRÜSÜ)"), "oswaldFin"),
     (["ROMANIAN DEADLIFT"], (812, 510, 1050, 550), 1060, M("ROMANIAN DEADLIFT", "ROMÁN FELHÚZÁS", "RUMUNSKO MRTVO DIZANJE", "STACCO RUMENO", "ÎNDREPTĂRI ROMÂNEȘTI", "TERRA ROMENO", "ROMANIAN DEADLIFT"), "oswald"),
     (["LEG PRESS"], (108, 908, 300, 950), 340, M("LEG PRESS", "LÁBTOLÓ GÉP", "LEG PRES", "LEG PRESS", "PRESA", "LEG PRESS", "LEG PRESS"), "oswald"),
     (["SQUAT"], (860, 908, 1000, 950), 1040, M("SQUAT", "GUGGOLÁS", "ČUČANJ", "SQUAT", "GENUFLEXIUNI", "AGACHAMENTO", "SQUAT"), "oswald"),
     (["BACK EXTENSION"], (462, 1276, 684, 1316), 692, M("BACK EXTENSION", "HÁTEMELÉS", "EKSTENZIJA LEĐA", "ESTENSIONI SCHIENA", "HIPEREXTENSII", "EXTENSÃO LOMBAR", "SIRT EKSTANSİYONU"), "oswald"),
     (["(GLUTE-FOCUSED)"], (462, 1316, 684, 1344), 700, M("(GLUTE-FOCUSED)", "(FARIZOMRA FÓKUSZÁLVA)", "(FOKUS NA GLUTEUS)", "(FOCUS GLUTEI)", "(ACCENT PE FESIERI)", "(FOCO NO GLÚTEO)", "(KALÇA ODAKLI)"), "oswaldFin")],
 4: [(["BULGARIAN SPLIT SQUAT"], (90, 534, 380, 572), 400, M("BULGARIAN SPLIT SQUAT", "BOLGÁR GUGGOLÁS", "BUGARSKI ČUČANJ", "AFFONDO BULGARO", "FANDARE BULGĂREASCĂ", "AGACHAMENTO BÚLGARO", "BULGAR SPLIT SQUAT"), "oswald"),
     (["(GLUTEUS MEDIUS FOCUS)"], (90, 572, 380, 600), 400, M("(GLUTEUS MEDIUS FOCUS)", "(GLUTEUS MEDIUS FÓKUSZ)", "(FOKUS: GLUTEUS MEDIUS)", "(FOCUS GLUTEUS MEDIUS)", "(ACCENT: GLUTEUS MEDIUS)", "(FOCO: GLUTEUS MEDIUS)", "(GLUTEUS MEDIUS ODAKLI)"), "oswaldFin"),
     (["LATERAL STEP UP"], (832, 534, 1040, 572), 1066, M("LATERAL STEP UP", "OLDALSÓ FELLÉPÉS", "BOČNI STEP UP", "STEP UP LATERALE", "URCARE LATERALĂ", "SUBIDA LATERAL", "YANA STEP UP"), "oswald"),
     (["ABDUCTION", "on the MACHINE"], (90, 960, 300, 1036), 330, M("ABDUCTION\non the MACHINE", "ABDUKCIÓ\nGÉPEN", "ABDUKCIJA\nna MAŠINI", "ABDUZIONE\nalla MACCHINA", "ABDUCȚIE\nla APARAT", "ABDUÇÃO\nna MÁQUINA", "MAKİNEDE\nABDÜKSİYON"), "oswald"),
     (["DIAGONAL CABLE KICKBACK"], (822, 960, 1075, 998), 1075, M("DIAGONAL CABLE KICKBACK", "ÁTLÓS KÁBELES KICKBACK", "DIJAGONALNI KICKBACK", "KICKBACK DIAGONALE", "KICKBACK DIAGONAL", "COICE DIAGONAL NO CABO", "ÇAPRAZ KABLO KICKBACK"), "oswald"),
     (["SINGLE-LEG PRESS"], (448, 1334, 670, 1376), 720, M("SINGLE-LEG PRESS", "EGYLÁBAS LÁBTOLÁS", "PRESA JEDNOM NOGOM", "PRESSA A UNA GAMBA", "PRESĂ CU UN PICIOR", "LEG PRESS UNILATERAL", "TEK BACAK PRESS"), "oswald")],
 5: [(["CABLE SIDE KICK"], (104, 508, 330, 552), 350, M("CABLE SIDE KICK", "KÁBELES OLDALRÚGÁS", "BOČNI ODNOŽ NA SAJLI", "SLANCIO AL CAVO", "LOVITURĂ LA CABLU", "CHUTE LATERAL NO CABO", "KABLO YANA TEKME"), "oswald"),
     (["SIDE-LYING LEG RAISE"], (762, 508, 1050, 552), 1062, M("SIDE-LYING LEG RAISE", "OLDALFEKVŐ LÁBEMELÉS", "BOČNO PODIZANJE NOGE", "ALZATA LATERALE DA SDRAIATA", "RIDICĂRI LATERALE DIN CULCAT", "ELEVAÇÃO LATERAL DEITADA", "YAN YATIŞ BACAK KALDIRMA"), "oswald"),
     (["LATERAL BAND WALK"], (104, 956, 340, 1000), 380, M("LATERAL BAND WALK", "OLDALAZÁS SZALAGGAL", "BOČNI HOD SA TRAKOM", "CAMMINATA LATERALE", "MERS LATERAL CU BANDĂ", "CAMINHADA LATERAL", "BANTLA YAN YÜRÜYÜŞ"), "oswald"),
     (["FIRE HYDRANT"], (852, 956, 1050, 1000), 1062, M("FIRE HYDRANT", "FIRE HYDRANT", "FIRE HYDRANT", "FIRE HYDRANT", "FIRE HYDRANT", "HIDRANTE", "FIRE HYDRANT"), "oswald"),
     (["CLAMSHELL"], (448, 1304, 600, 1348), 660, M("CLAMSHELL", "KAGYLÓ", "ŠKOLJKA", "CLAMSHELL", "SCOICA", "OSTRA", "İSTİRİDYE"), "oswald")],
}
def planche(n):
    zs, t = [], {}
    rect, tr = SOUS[n]
    ajoute(zs, t, n, "sous", "oswaldFin", tr["en"], rect, tr, esp=0.12, align="centre", cx=(rect[0] + rect[2]) / 2, demi=(rect[2] - rect[0]) / 2 + 60, pred=SOMBRE3, fixe=True)
    for i, (hers, r, xm, tr, pol) in enumerate(EX[n]):
        if all(v == tr["en"] for v in tr.values()): continue
        ajoute(zs, t, n, f"e{i}", pol, hers, r, tr, xmax=xm, k=len(hers), pred=SOMBRE3)
        if (n in (3, 5) and pol == "oswald") or (n == 3 and i == 6):   # ses étiquettes dans ses pastilles roses : au masque de leur couleur, sa pastille reconstituée autour
            for z in zs:
                if z["id"] == f"e{i}" or z["id"].startswith(f"e{i}_e"):
                    for k_ in ("lisse", "fond"): z.pop(k_, None)
                    z["masque"] = next(q["couleur"] for q in zs if q["id"] == f"e{i}")
    if n == 3: pied(zs, t, n)
    S[n] = {"zones": zs, "t": t}
for n in (3, 4, 5): planche(n)
exec(open("outils/fg017-calyra.py").read())
ordre = [1, 2, 3, 6, 4, 5]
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
 "id": "fg-017", "format": "remake",
 "source": {"url": URL, "vues": m.get("vues", 389000), "publie_le": m.get("publie_le", ""), "accroche": "HOW TO GROW your glutes · the 3 glute muscles and 5 exercises for each"},
 "titre": M("how to grow your glutes: the 3 muscles and what to train", "így növeld a farizmod: a 3 izom és mit eddz", "kako da povećaš gluteus: 3 mišića i šta trenirati", "come far crescere i glutei: i 3 muscoli e cosa allenare",
            "cum să-ți crești fesierii: cei 3 mușchi și ce să antrenezi", "como fazer os glúteos crescerem: os 3 músculos e o que treinar", "kalçanı büyüt: 3 kas ve ne çalışmalısın"),
 "legendes": M("save it and build your glute day 🤍\n\n#gluteworkout #glutes #gymgirl #workoutplan #gymtok",
               "mentsd el és rakd össze a fenéknapod 🤍\n\n#fenékedzés #farizom #fitness #edzésterv #fitlány",
               "sačuvaj i složi svoj dan za gluteus 🤍\n\n#treningzaguzu #gluteus #fitness #planteninga #fitgirl",
               "salvalo e costruisci il tuo giorno glutei 🤍\n\n#allenamentoglutei #glutei #fitness #schedaallenamento #gymgirl",
               "salvează și construiește-ți ziua de fesieri 🤍\n\n#antrenamentfesieri #fesieri #fitness #planantrenament #gymgirl",
               "salva e monta seu treino de glúteos 🤍\n\n#treinodegluteo #gluteos #fitness #treino #treinofeminino",
               "kaydet ve kalça gününü kur 🤍\n\n#kalçaantrenmanı #kalça #fitness #antrenmanplanı #gymgirl"),
 "musique": {"titre": mus.get("titre", ""), "url": f"https://www.tiktok.com/music/son-{mus['id']}" if mus.get("id") else ""},
 "notes": "Son post « HOW TO GROW your glutes » (389 k vues) : sa couverture, ses trois fessiers expliqués et cinq exercices pour chacun, sur ses planches anatomiques. Ses slides en 4:5 mises en 9:16 sans IA (`npm run reprendre -- 7694056455992823071 --etendre`) ; ses textes relevés sur ses lettres (outils/fg017.py), effacés sur son papier ou dans ses pastilles, réécrits en Oswald, Montserrat espacé et Sacramento (son écriture, OFL, ajoutée au moteur) ; les noms latins des muscles et ses annotations sur ses dessins gardés. Sa slide Gymeo (sa dernière) devient la slide Calyra en 4e sur 6 : son conseil « 2 ou 3 exercices » réécrit, la vraie capture à la place de ses deux téléphones, le témoignage « I use the CALYRA app », ses coches et son bandeau réécrits sans logo.",
 "images": {img(n): {"source": "@fitgirlglowup", "url": URL, "slide": n} for n in ordre},
 "slides": slides,
}
json.dump(post, open("posts/fg-017.json", "w"), ensure_ascii=False, indent=1, default=lambda o: o.item())
print("fg-017 écrit :", len(slides), "slides")
