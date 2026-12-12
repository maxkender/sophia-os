# fg-016 : son « THE SECRET TO A V-SHAPED BACK » (@fitgirlglowup, 7688807533926026527, 2,9 M vues) : sa carte du dos et
# ses trois planches de muscles au crayon, cinq exercices chacune.
# Écrit posts/fg-016.json (python3 outils/fg016.py, depuis pods/fitgirl), puis `npm run rendu -- fg-016`.
# Ses slides en 4:5 mises en 9:16 sans IA (`npm run reprendre -- 7688807533926026527 --etendre`). Mêmes outils de relevé
# que fg-014 et fg-015 (repris ici) : ses titres noirs et ses sous-titres roses en Noto Serif étroit, ses légendes
# relevées dans leurs cases (son noir seul, pas son crayon), ses parenthèses en Noto Serif, ses phrases en italique.
# Sa slide Gymeo (6, sa dernière) devient la slide Calyra au milieu (4e sur 6) : voir outils/fg016-calyra.py.
import json, sys
import numpy as np
_src = open("outils/fg015.py").read().split("PILL_MOTS = {")[0].replace('SRC = "7703601638405066014"', 'SRC = "7688807533926026527"')
exec(_src)
F.update({"serifTexte": "polices/NotoSerif-SemiCondensed-400.ttf", "italique": "polices/SourceSerif4-Italic-600.ttf", "barlowDemi": "polices/BarlowCondensed-Bold.ttf",
          "montDemi": "polices/Montserrat-SemiBold.ttf", "montGras": "polices/Montserrat-Bold.ttf"})
def bandes(n, rect, k, seuil=90, pred=None):
    """Comme fg-014, mais ses morceaux de moins de 9 rangées (jambages, virgules) rejoignent la ligne d'au-dessus."""
    a = arr(n); x0, y0, x1, y1 = rect
    bg = fond(n, rect)
    r = a[y0:y1, x0:x1]; d = np.abs(r - bg).sum(-1); Mk = pred(r) if pred else d > seuil
    prof = Mk.sum(1)
    runs, y = [], 0
    while y < len(prof):
        if prof[y]:
            s0 = y
            while y < len(prof) and prof[y]: y += 1
            if runs and (y - s0 < 9 or runs[-1][1] - runs[-1][0] < 9) and s0 - runs[-1][1] <= 6: runs[-1][1] = y
            else: runs.append([s0, y])
        else: y += 1
    while len(runs) < k:
        i = max(range(len(runs)), key=lambda j: runs[j][1] - runs[j][0])
        s0, e = runs[i]; h = e - s0
        m = s0 + h // 4 + int(np.argmin(prof[s0 + h // 4: e - h // 4]))
        runs[i:i + 1] = [[s0, m], [m + 1, e]]
    if len(runs) != k: raise SystemExit(f"slide {n} {rect} : {len(runs)} lignes au lieu de {k} : {[(s0 + y0, e + y0) for s0, e in runs]}")
    out = []
    for s0, e in runs:
        m = Mk[s0:e]; ys, xs = np.nonzero(m)
        dd = d[s0:e][m]
        fort = dd >= np.percentile(dd, 70)
        col = np.median(r[s0:e][m][fort], 0)
        out.append((y0 + s0 + ys.min(), y0 + s0 + ys.max() + 1, x0 + xs.min(), x0 + xs.max() + 1, hexa(col)))
    return out
NOIR = lambda r: r.sum(-1) < 170
ROSE = lambda r: (r[..., 0] > 170) & (r[..., 0] - r[..., 1] > 70)
SOMBRE2 = lambda r: r.sum(-1) < 330

MUSCLES = {
 "LATISSIMUS DORSI": M("LATISSIMUS\nDORSI", "SZÉLES\nHÁTIZOM", "LATISSIMUS\nDORSI", "GRAN\nDORSALE", "MARELE\nDORSAL", "GRANDE\nDORSAL", "KANAT\nKASI"),
 "TRAPEZIUS & RHOMBOIDS": M("TRAPEZIUS &\nRHOMBOIDS", "CSUKLYÁS ÉS\nRÓMBUSZIZOM", "TRAPEZ I\nROMBOIDI", "TRAPEZIO E\nROMBOIDI", "TRAPEZ ȘI\nROMBOIZI", "TRAPÉZIO E\nROMBOIDES", "TRAPEZ VE\nROMBOİD"),
 "ERECTOR SPINAE": M("ERECTOR\nSPINAE", "GERINC-\nFESZÍTŐK", "PODIZAČI\nKIČME", "ERETTORI\nSPINALI", "ERECTORII\nSPINALI", "ERETORES\nDA ESPINHA", "OMURGA\nDİKLEŞTİRİCİ"),
}
un = lambda d: {l: v.replace("-\n", "").replace("\n", " ") for l, v in d.items()}

# ---------------- 1. couverture ----------------
z1, t1 = [], {}
ajoute(z1, t1, 1, "l1", "serifEtroit", "THE SECRET TO", (300, 332, 780, 405), M("THE SECRET TO", "A TITOK:", "TAJNA ZA", "IL SEGRETO PER", "SECRETUL PENTRU", "O SEGREDO PARA", "İŞTE SIRRI:"), align="centre", cx=540, demi=440, pred=NOIR)
ajoute(z1, t1, 1, "l2", "serifEtroit", "A V-SHAPED BACK", (55, 408, 1025, 536), M("A V-SHAPED BACK", "V ALAKÚ HÁT", "LEĐA U OBLIKU V", "UNA SCHIENA A V", "UN SPATE ÎN V", "COSTAS EM V", "V ŞEKLİNDE SIRT"), align="centre", cx=540, demi=480, pred=ROSE)
ajoute(z1, t1, 1, "l3", "italique", "that defines your waist", (190, 540, 890, 612), M("that defines your waist", "ami kiemeli a derekad", "koja ističu tvoj struk", "che definisce il punto vita", "care îți definește talia", "que definem a sua cintura", "belini belirginleştiren"), align="centre", cx=540, demi=440, pred=NOIR)
# ses jambages (« f », « y ») descendent sous son cadre noir : toute sa ligne effacée sur son papier lissé
z1.insert(0, {"id": "l3_fond", "type": "efface", "lisse": True, "box": [196, 538, 694, 86]})
S[1] = {"zones": z1, "t": t1}

# ---------------- 2. sa carte du dos ----------------
z2, t2 = [], {}
ajoute(z2, t2, 2, "titre", "serifEtroit", "KNOW YOUR BACK", (120, 325, 960, 440), M("KNOW YOUR BACK", "ISMERD A HÁTAD", "UPOZNAJ SVOJA LEĐA", "CONOSCI LA TUA SCHIENA", "CUNOAȘTE-ȚI SPATELE", "CONHEÇA SUAS COSTAS", "SIRTINI TANI"), align="centre", cx=540, demi=460, pred=NOIR)
for i, (cle, (y0, y1)) in enumerate(zip(MUSCLES, [(612, 738), (972, 1098), (1332, 1458)])):
    ajoute(z2, t2, 2, f"m{i}", "serifEtroit", cle.replace(" & ", " &\n").replace(" ", "\n", 1).split("\n")[:2] if "&" not in cle else ["TRAPEZIUS &", "RHOMBOIDS"], (722, y0, 1012, y1), MUSCLES[cle], align="centre", cx=870, demi=112, k=2, pred=NOIR)
S[2] = {"zones": z2, "t": t2}

# ---------------- 3 à 5. ses planches ----------------
SOUS = {3: M("The muscle that gives you your V-shape", "Az izom, ami a V alakot adja", "Mišić koji ti daje oblik slova V", "Il muscolo che ti dà la forma a V", "Mușchiul care îți dă forma de V", "O músculo que te dá o formato em V", "Sana V şeklini veren kas"),
        4: M("Thickness and posture for your back", "Vastagság és tartás a hátadnak", "Debljina i držanje za tvoja leđa", "Spessore e postura per la tua schiena", "Grosime și postură pentru spatele tău", "Espessura e postura para suas costas", "Sırtın için kalınlık ve duruş"),
        5: M("Your natural corset, the key to your waist", "A természetes fűződ, a derekad kulcsa", "Tvoj prirodni korset, ključ struka", "Il tuo corsetto naturale, la chiave della vita", "Corsetul tău natural, cheia taliei", "Seu espartilho natural, a chave da cintura", "Doğal korsen, belinin anahtarı")}
BAS = {3: ("Progress over perfection.", M("Progress over perfection.", "Fejlődés a tökéletesség helyett.", "Napredak pre savršenstva.", "Il progresso prima della perfezione.", "Progresul înaintea perfecțiunii.", "Progresso acima da perfeição.", "Mükemmellik değil, ilerleme.")),
       4: ("Firm posture, strong back.", M("Firm posture, strong back.", "Feszes tartás, erős hát.", "Čvrsto držanje, jaka leđa.", "Postura salda, schiena forte.", "Postură fermă, spate puternic.", "Postura firme, costas fortes.", "Dik duruş, güçlü sırt.")),
       5: ("Strong inside, defined outside.", M("Strong inside, defined outside.", "Belül erős, kívül formás.", "Jaka iznutra, oblikovana spolja.", "Forte dentro, definita fuori.", "Puternică înăuntru, definită în afară.", "Forte por dentro, definida por fora.", "İçeriden güçlü, dışarıdan belirgin."))}
TITRES = {3: "LATISSIMUS DORSI", 4: "TRAPEZIUS & RHOMBOIDS", 5: "ERECTOR SPINAE"}
# (ses lignes en capitales, sa parenthèse ou None, case x0-x1, y0-y1 de ses légendes, traductions, parenthèses traduites)
EXOS = {
 3: [(["LAT PULLDOWN"], "(wide grip)", (42, 370), (920, 1002), M("LAT PULLDOWN", "MELLHEZ HÚZÁS", "LAT POVLAČENJE", "LAT MACHINE", "HELCOMETRU", "PUXADA ALTA", "LAT PULLDOWN"),
      M("(wide grip)", "(széles fogás)", "(širok hvat)", "(presa larga)", "(priză largă)", "(pegada aberta)", "(geniş tutuş)")),
     (["LAT PULLDOWN"], "(close underhand grip)", (708, 1040), (920, 1002), M("LAT PULLDOWN", "MELLHEZ HÚZÁS", "LAT POVLAČENJE", "LAT MACHINE", "HELCOMETRU", "PUXADA ALTA", "LAT PULLDOWN"),
      M("(close underhand grip)", "(szűk, supinált fogás)", "(uzak hvat odozdo)", "(presa stretta supina)", "(priză îngustă, supinată)", "(pegada fechada supinada)", "(dar, ters tutuş)")),
     (["SEATED CABLE ROW"], "(neutral grip)", (42, 342), (1380, 1466), M("SEATED CABLE ROW", "ÜLŐ KÁBELES EVEZÉS", "VESLANJE NA SAJLI", "REMATORE AL CAVO", "RAMEZARE LA CABLU", "REMADA NO CABO", "KABLO ROW"),
      M("(neutral grip)", "(semleges fogás)", "(neutralan hvat)", "(presa neutra)", "(priză neutră)", "(pegada neutra)", "(nötr tutuş)")),
     (["CONVERGING", "MACHINE ROW"], None, (378, 702), (1386, 1472), M("CONVERGING\nMACHINE ROW", "KONVERGÁLÓ\nGÉPES EVEZÉS", "KONVERGENTNO\nVESLANJE", "REMATORE\nCONVERGENTE", "RAMEZARE LA\nAPARAT CONVERGENT", "REMADA\nCONVERGENTE", "KONVERJAN\nMAKİNE ROW"), None),
     (["ASSISTED PULL-UP", "MACHINE"], None, (738, 1040), (1380, 1466), M("ASSISTED PULL-UP\nMACHINE", "GÉPPEL SEGÍTETT\nHÚZÓDZKODÁS", "ZGIBOVI\nSA POMOĆI", "TRAZIONI\nASSISTITE", "TRACȚIUNI\nASISTATE", "BARRA FIXA\nASSISTIDA", "DESTEKLİ\nBARFİKS"), None)],
 4: [(["BENT-OVER", "BARBELL ROW"], None, (42, 374), (900, 990), M("BENT-OVER\nBARBELL ROW", "DÖNTÖTT TÖRZSŰ\nRÚDEVEZÉS", "VESLANJE ŠIPKOM\nU PREGIBU", "REMATORE\nCON BILANCIERE", "RAMEZARE\nCU HALTERA", "REMADA CURVADA\nCOM BARRA", "EĞİLEREK\nBARBELL ROW"), None),
     (["DUMBBELL", "REVERSE FLY"], None, (708, 1040), (900, 990), M("DUMBBELL\nREVERSE FLY", "DÖNTÖTT\nTÁRÓZÁS", "OBRNUTO\nRAZVLAČENJE", "ALZATE\nPOSTERIORI", "FLUTURĂRI\nINVERSE", "CRUCIFIXO\nINVERSO", "DAMBIL\nREVERSE FLY"), None),
     (["CABLE FACE PULL", "(WITH ROPE)"], None, (42, 348), (1384, 1468), M("CABLE FACE PULL\n(WITH ROPE)", "KÁBELES FACE PULL\n(KÖTÉLLEL)", "FACE PULL NA SAJLI\n(SA KONOPCEM)", "FACE PULL AL CAVO\n(CON CORDA)", "FACE PULL LA CABLU\n(CU FRÂNGHIE)", "FACE PULL NO CABO\n(COM CORDA)", "KABLO FACE PULL\n(HALATLA)"), None),
     (["DUMBBELL", "SHRUGS"], None, (378, 702), (1384, 1468), M("DUMBBELL\nSHRUGS", "VÁLLVONOGATÁS\nKÉZISÚLYZÓVAL", "SLEGANJE RAMENIMA\nSA BUČICAMA", "SCROLLATE\nCON MANUBRI", "RIDICĂRI DIN UMERI\nCU GANTERE", "ENCOLHIMENTO\nCOM HALTERES", "DAMBIL\nSHRUG"), None),
     (["PRONE “Y” RAISES"], None, (728, 1040), (1400, 1460), M("PRONE “Y” RAISES", "HASON „Y” EMELÉS", "„Y” PODIZANJE", "ALZATE A “Y”", "RIDICĂRI ÎN „Y”", "ELEVAÇÃO EM “Y”", "YÜZÜSTÜ “Y” KALDIRMA"), None)],
 5: [(["ROMAN CHAIR", "HYPEREXTENSION"], None, (42, 368), (882, 972), M("ROMAN CHAIR\nHYPEREXTENSION", "HÁTEMELÉS\nRÓMAI PADON", "HIPEREKSTENZIJA\nNA KLUPI", "IPERESTENSIONI\nPANCA ROMANA", "HIPEREXTENSII\nBANCA ROMANĂ", "HIPEREXTENSÃO\nBANCO ROMANO", "ROMAN CHAIR\nHİPEREKSTANSİYON"), None),
     (["MACHINE BACK", "EXTENSION"], None, (712, 1040), (882, 972), M("MACHINE BACK\nEXTENSION", "GÉPES\nHÁTNYÚJTÁS", "EKSTENZIJA LEĐA\nNA MAŠINI", "ESTENSIONE\nLOMBARE", "EXTENSII SPATE\nLA APARAT", "EXTENSÃO LOMBAR\nNA MÁQUINA", "MAKİNEDE SIRT\nEKSTANSİYONU"), None),
     (["CABLE ROMANIAN", "DEADLIFT"], None, (42, 348), (1372, 1462), M("CABLE ROMANIAN\nDEADLIFT", "KÁBELES ROMÁN\nFELHÚZÁS", "RUMUNSKO MRTVO\nDIZANJE NA SAJLI", "STACCO RUMENO\nAL CAVO", "ÎNDREPTĂRI\nLA CABLU", "TERRA ROMENO\nNO CABO", "KABLO ROMANIAN\nDEADLIFT"), None),
     (["SUPERMAN", "ON MAT"], None, (372, 712), (1372, 1462), M("SUPERMAN\nON MAT", "SUPERMAN\nSZŐNYEGEN", "SUPERMEN\nNA PROSTIRCI", "SUPERMAN\nSUL TAPPETINO", "SUPERMAN\nPE SALTEA", "SUPER-HOMEM\nNO COLCHONETE", "MATTA\nSUPERMAN"), None),
     (["LOW CABLE", "GOOD MORNINGS"], None, (736, 1048), (1372, 1462), M("LOW CABLE\nGOOD MORNINGS", "ALSÓ CSIGÁS\nGOOD MORNING", "GOOD MORNING\nNA DONJOJ SAJLI", "GOOD MORNING\nAL CAVO BASSO", "GOOD MORNING\nLA CABLU JOS", "BOM DIA\nNO CABO BAIXO", "ALT KABLO\nGOOD MORNING"), None)],
}
def planche(n):
    zs, t = [], {}
    ajoute(zs, t, n, "titre", "serifEtroit", TITRES[n], (60, 318, 1020, 418), un(MUSCLES[TITRES[n]]), align="centre", cx=540, demi=470, pred=NOIR)
    ajoute(zs, t, n, "sous", "serifEtroit", SOUS[n]["en"], (60, 416, 1020, 490), SOUS[n], align="centre", cx=540, demi=470, pred=ROSE)
    her, tr = BAS[n]
    ajoute(zs, t, n, "bas", "italique", her, (336, 1500, 752, 1572), tr, align="centre", cx=540, demi=250, pred=NOIR)
    for i, (caps, par, (x0, x1), (y0, y1), tc, tp) in enumerate(EXOS[n]):
        cx = (x0 + x1) / 2; demi = (x1 - x0) / 2 - 14
        if par:
            b = bandes(n, (x0 + 6, y0, x1 - 6, y1), 2, pred=NOIR); mid = (b[0][1] + b[1][0]) // 2
            ajoute(zs, t, n, f"e{i}", "serifEtroit", caps, (x0 + 6, y0, x1 - 6, mid), tc, align="centre", cx=cx, demi=demi, pred=NOIR)
            ajoute(zs, t, n, f"p{i}", "serifTexte", par, (x0 + 6, mid, x1 - 6, y1), tp, align="centre", cx=cx, demi=demi, pred=NOIR)
        else:
            ajoute(zs, t, n, f"e{i}", "serifEtroit", caps, (x0 + 6, y0, x1 - 6, y1), tc, align="centre", cx=cx, demi=demi, k=len(caps), pred=NOIR)
    S[n] = {"zones": zs, "t": t}
for n in (3, 4, 5): planche(n)
exec(open("outils/fg016-calyra.py").read())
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
 "id": "fg-016", "format": "remake",
 "source": {"url": URL, "vues": m.get("vues", 2900000), "publie_le": m.get("publie_le", ""), "accroche": "THE SECRET TO A V-SHAPED BACK · know your back, then train each muscle"},
 "titre": M("the secret to a v-shaped back", "a v alakú hát titka", "tajna leđa u obliku slova v", "il segreto per una schiena a v", "secretul unui spate în v", "o segredo das costas em v", "v şeklinde sırtın sırrı"),
 "legendes": M("save it for your next back day 🤍\n\n#backworkout #vshape #gymgirl #workoutplan #gymtok",
               "mentsd el a következő hátnapodra 🤍\n\n#hátedzés #edzésterv #fitness #fitlány #edzőterem",
               "sačuvaj za sledeći trening leđa 🤍\n\n#treningleđa #planteninga #fitness #fitgirl #teretana",
               "salvalo per il prossimo giorno di schiena 🤍\n\n#allenamentoschiena #schedaallenamento #fitness #gymgirl #palestra",
               "salvează pentru următoarea zi de spate 🤍\n\n#antrenamentspate #planantrenament #fitness #gymgirl #sala",
               "salva pro próximo treino de costas 🤍\n\n#treinodecostas #treino #fitness #treinofeminino #academia",
               "bir sonraki sırt günün için kaydet 🤍\n\n#sırtantrenmanı #antrenmanplanı #fitness #gymgirl #spor"),
 "musique": {"titre": mus.get("titre", ""), "url": f"https://www.tiktok.com/music/son-{mus['id']}" if mus.get("id") else ""},
 "notes": "Son post « THE SECRET TO A V-SHAPED BACK » (2,9 M vues) : sa couverture, sa carte du dos (trois muscles) et ses trois planches au crayon (grand dorsal, trapèzes et rhomboïdes, érecteurs du rachis), cinq exercices chacune. Ses slides en 4:5 mises en 9:16 sans IA (`npm run reprendre -- 7688807533926026527 --etendre`) ; ses titres et légendes relevés sur son noir seul (pas son crayon) dans leurs cases (outils/fg016.py), effacés sur son papier, réécrits en Noto Serif étroit, ses parenthèses en Noto Serif, ses phrases en italique. Sa slide Gymeo (sa dernière) devient la slide Calyra en 4e sur 6 : la vraie capture à la place de son téléphone, son titre et ses six cases réécrits sur les repas, le témoignage « I use an app called CALYRA », sa ligne de pictos devenue une phrase, son bandeau rose réécrit sans logo.",
 "images": {img(n): {"source": "@fitgirlglowup", "url": URL, "slide": n} for n in ordre},
 "slides": slides,
}
json.dump(post, open("posts/fg-016.json", "w"), ensure_ascii=False, indent=1, default=lambda o: o.item())
print("fg-016 écrit :", len(slides), "slides")
