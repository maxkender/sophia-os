# fg-010 : « Every part of your BACK matters » (@fitgirlglowup, 7716627232281742623, 07/12, 43 k vues).
# Écrit posts/fg-010.json (python3 outils/fg010.py, depuis pods/fitgirl).
# Ses slides 1 (couverture photo) et 7 (sa slide Gymeo) : leur texte blanc à contour sombre est effacé une fois
# par inpainting classique (outils/couverture-inpaint.py, sans IA) ; les zones ci-dessous ne font qu'écrire.
# Ses slides 2 à 6 (cartes lavande) : ses légendes effacées une fois par outils/fg010-effacer.py (inpainting), réécrites en Montserrat.
import json
SRC = "7716627232281742623"; URL = f"https://www.tiktok.com/@fitgirlglowup/photo/{SRC}"
L = ['en', 'hu', 'sr', 'it', 'ro', 'pt-BR', 'tr']
img = lambda n: f"images/siennes/{SRC}/{n}.jpg"
TIT, SUB, PIL_, S2 = "#422543", "#9D75B5", "#9157B8", "#351736"
RIEN = [0, 0, 2, 2]  # une écriture seule : l'effacement est déjà fait (inpainting)

def ecrire(id, police, couleur, box, taille, lignes=1, align="centre", vertical="centre", pas=1.2, **k):
    z = {"id": id, "type": "texte", "police": police, "couleur": couleur, "box": box, "lignes": lignes, "taille": taille, "pas": pas}
    if align != "centre": z["align"] = align
    if vertical != "centre": z["vertical"] = vertical
    z.update(k); return z

# ---------- slide 1 : couverture ----------
cov = {
 'titre': {'en': "Every part of your BACK matters", 'hu': "A HÁTAD minden része számít", 'sr': "Svaki deo tvojih LEĐA je važan", 'it': "Ogni parte della tua SCHIENA conta", 'ro': "Fiecare parte a SPATELUI contează", 'pt-BR': "Cada parte das suas COSTAS importa", 'tr': "SIRTININ her bölümü önemli"},
 'sous': {'en': "(Train it layer by layer)", 'hu': "(Edzd rétegről rétegre)", 'sr': "(Treniraj sloj po sloj)", 'it': "(Allenala strato per strato)", 'ro': "(Antrenează-l strat cu strat)", 'pt-BR': "(Treine camada por camada)", 'tr': "(Katman katman çalış)"},
 'haut': {'en': "Upper", 'hu': "Felső", 'sr': "Gornja", 'it': "Alta", 'ro': "Superior", 'pt-BR': "Alta", 'tr': "Üst"},
 'lats': {'en': "lats", 'hu': "széles", 'sr': "latovi", 'it': "dorsali", 'ro': "dorsali", 'pt-BR': "dorsais", 'tr': "kanat"},
 'prof': {'en': "deep", 'hu': "mély", 'sr': "duboka", 'it': "profonda", 'ro': "profund", 'pt-BR': "profunda", 'tr': "derin"},
 'bas': {'en': "lower", 'hu': "alsó", 'sr': "donja", 'it': "bassa", 'ro': "inferior", 'pt-BR': "lombar", 'tr': "alt"},
}
W = "#FFFFFF"
s1 = {"image": img(1), "zones": [
  ecrire("titre", "tiktok", W, [20, 560, 1040, 110], 66, ombre=True, masque=W, efface=RIEN),
  ecrire("sous", "tiktok", W, [60, 668, 960, 62], 40, ombre=True, masque=W, efface=RIEN),
  ecrire("haut", "tiktok", W, [300, 824, 320, 58], 42, ombre=True, masque=W, efface=RIEN),
  ecrire("lats", "tiktok", W, [600, 995, 360, 90], 84, ombre=True, masque=W, efface=RIEN),
  ecrire("prof", "tiktok", W, [320, 1160, 320, 58], 42, ombre=True, masque=W, efface=RIEN),
  ecrire("bas", "tiktok", W, [320, 1420, 320, 52], 42, ombre=True, masque=W, efface=RIEN)]}

# ---------- slide 2 : la carte blanche aux 4 zones ----------
s2rows = [(319, 391), (714, 788), (1078, 1151), (1474, 1547)]
s2t = {
 'en': [("Upper Back", "Helps create a stronger and more defined upper back."), ("Lower Back", "Helps strengthen the lower back and improve core stability."), ("Lats", "Helps create a wider back shape and improve pulling strength."), ("Deep Back", "Stabilizes your spine and helps with posture and movement.")],
 'hu': [("Felső hát", "Erősebb és szálkásabb felső hátat épít."), ("Alsó hát", "Erősíti a derekat és javítja a törzs stabilitását."), ("Széles hátizom", "Szélesebb hátat formál, és erősíti a húzó mozdulatokat."), ("Mély hátizmok", "Stabilizálja a gerincet, és segít a tartásban és a mozgásban.")],
 'sr': [("Gornja leđa", "Pomaže da gornja leđa budu jača i definisanija."), ("Donja leđa", "Jača donji deo leđa i poboljšava stabilnost trupa."), ("Latovi", "Daju leđima širi oblik i jaču snagu povlačenja."), ("Duboki mišići", "Stabilizuju kičmu i pomažu držanju i pokretu.")],
 'it': [("Schiena alta", "Aiuta a rendere la schiena alta più forte e definita."), ("Zona lombare", "Rafforza la zona lombare e migliora la stabilità del core."), ("Dorsali", "Allargano la schiena e migliorano la forza nelle trazioni."), ("Muscoli profondi", "Stabilizzano la colonna e aiutano postura e movimento.")],
 'ro': [("Spatele superior", "Te ajută să ai un spate superior mai puternic și mai definit."), ("Zona lombară", "Întărește zona lombară și îmbunătățește stabilitatea trunchiului."), ("Dorsalii", "Lărgesc spatele și îmbunătățesc forța de tracțiune."), ("Mușchii profunzi", "Stabilizează coloana și ajută la postură și mișcare.")],
 'pt-BR': [("Parte alta", "Deixa a parte alta das costas mais forte e definida."), ("Lombar", "Fortalece a lombar e melhora a estabilidade do core."), ("Dorsais", "Deixam as costas mais largas e melhoram a força de puxada."), ("Músculos profundos", "Estabilizam a coluna e ajudam na postura e no movimento.")],
 'tr': [("Üst sırt", "Daha güçlü ve belirgin bir üst sırt oluşturur."), ("Alt sırt", "Beli güçlendirir ve gövde dengesini artırır."), ("Kanat kasları", "Sırtı genişletir ve çekiş gücünü artırır."), ("Derin sırt kasları", "Omurgayı dengeler, duruşa ve harekete yardım eder.")],
}
z2 = []
for i, (yt, yd) in enumerate(s2rows):
    z2.append(ecrire(f"t{i}", "montGras", S2, [525, yt, 434, 60], 52, vertical="haut", masque=W, efface=RIEN))
    z2.append(ecrire(f"d{i}", "montDemi", S2, [540, yd, 404, 130], 32, lignes=3, vertical="haut", pas=1.27, efface=RIEN, masque=W))
s2 = {"image": img(2), "zones": z2}

# ---------- slides 3 à 6 : légendes et pastille ----------
# (titre [x0,y0,x1,y1], sous-titre [x0,y0,x1,y1], alignement) ; colonne gauche jusqu'à 528, droite jusqu'à 1062.
CAP = {
 3: [([39, 813, 224, 846], [39, 859, 373, 889], "g"), ([586, 813, 1008, 846], [586, 858, 916, 889], "g"),
     ([38, 1565, 458, 1599], [39, 1610, 437, 1640], "g"), ([588, 1565, 919, 1599], [586, 1610, 939, 1640], "g")],
 4: [([33, 845, 319, 870], [37, 885, 345, 913], "g"), ([771, 848, 1038, 876], [714, 885, 1052, 907], "d"),
     ([32, 1613, 517, 1644], [37, 1653, 425, 1682], "g"), ([673, 1613, 945, 1644], [657, 1653, 957, 1676], "c")],
 5: [([47, 839, 312, 873], [46, 885, 257, 914], "g"), ([648, 839, 996, 866], [648, 883, 1020, 907], "g"),
     ([44, 1658, 505, 1690], [45, 1703, 255, 1732], "g"), ([593, 1655, 740, 1690], [594, 1698, 1012, 1723], "g")],
 6: [([40, 814, 364, 838], [39, 855, 339, 883], "g"), ([623, 814, 899, 838], [622, 855, 1003, 884], "g"),
     ([39, 1537, 364, 1567], [39, 1577, 372, 1606], "g"), ([623, 1538, 783, 1568], [602, 1578, 1049, 1606], "g")],
}
# Sa pastille [x0, x1, y0, y1] (son fond #ECDDFA) et son texte : redessinée par `pilule` à la largeur de chaque langue.
PILL = {3: ([287, 792, 922, 1023], [330, 948, 757, 996]), 4: ([283, 794, 945, 1042], [321, 969, 759, 1017]),
        5: ([392, 687, 963, 1068], [448, 987, 635, 1045]), 6: ([312, 766, 912, 1012], [351, 934, 727, 983])}
T = {  # par slide : 4 légendes (titre, sous-titre) puis la pastille
 'en': {3: [("Face pulls", "- targets upper back"), ("Chest-supported rows", "- builds upper back"), ("Wide-grip seated rows", "- focuses on upper back"), ("Reverse pec deck", "- isolates upper back"), "UPPER BACK"],
        4: [("Back extensions", "- targets lower back"), ("Superman holds", "- focuses on lower back"), ("Roman chair hyperextensions", "- strengthens lower back"), ("Good mornings", "- builds lower back"), "LOWER BACK"],
        5: [("Lat pulldowns", "- targets lats"), ("Seated cable rows", "- builds back thickness"), ("Single arm dumbbell rows", "- targets lats"), ("Pull ups", "- maximizes lat activation"), "LATS"],
        6: [("Romanian deadlifts", "- targets deep back"), ("Back extensions", "- strengthens lower back"), ("Cable pull throughs", "- activates deep back"), ("Bird dogs", "- improves deep back stability"), "DEEP BACK"]},
 'hu': {3: [("Face pull", "- a felső hátat célozza"), ("Mellre támasztott evezés", "- a felső hátat építi"), ("Széles fogású ülő evezés", "- a felső hátra fókuszál"), ("Fordított pec deck", "- a felső hátat izolálja"), "FELSŐ HÁT"],
        4: [("Hátnyújtás", "- a derekat célozza"), ("Superman tartás", "- a derékra fókuszál"), ("Hiperextenzió", "- erősíti a derekat"), ("Good morning", "- a derekat építi"), "ALSÓ HÁT"],
        5: [("Lehúzás csigán", "- a széles hátizmot célozza"), ("Ülő kábeles evezés", "- vastagabb hátat épít"), ("Egykezes súlyzós evezés", "- a széles hátizmot célozza"), ("Húzódzkodás", "- a széles hátizmot dolgoztatja"), "SZÉLES HÁT"],
        6: [("Román felhúzás", "- a mély hátizmokat célozza"), ("Hátnyújtás", "- erősíti a derekat"), ("Cable pull through", "- bekapcsolja a mély hátizmokat"), ("Bird dog", "- a mély hátizmok stabilitásáért"), "MÉLY IZMOK"]},
 'sr': {3: [("Face pull", "- cilja gornja leđa"), ("Veslanje sa osloncem", "- gradi gornja leđa"), ("Veslanje širokim hvatom", "- fokus na gornjim leđima"), ("Obrnuti pec deck", "- izoluje gornja leđa"), "GORNJA LEĐA"],
        4: [("Ekstenzije leđa", "- cilja donja leđa"), ("Superman izdržaj", "- fokus na donjim leđima"), ("Hiperekstenzije", "- jača donja leđa"), ("Good morning", "- gradi donja leđa"), "DONJA LEĐA"],
        5: [("Lat pulldown", "- cilja latove"), ("Sedeće veslanje na sajli", "- daje deblja leđa"), ("Veslanje jednom rukom", "- cilja latove"), ("Zgibovi", "- aktiviraju latove"), "LATOVI"],
        6: [("Rumunsko mrtvo dizanje", "- cilja duboke mišiće leđa"), ("Ekstenzije leđa", "- jača donja leđa"), ("Cable pull through", "- aktivira duboke mišiće leđa"), ("Bird dog", "- stabilizuje leđa"), "DUBOKI MIŠIĆI"]},
 'it': {3: [("Face pull", "- lavora la schiena alta"), ("Rematore con appoggio", "- costruisce la schiena alta"), ("Pulley presa larga", "- sulla schiena alta"), ("Pec deck inverso", "- isola la schiena alta"), "SCHIENA ALTA"],
        4: [("Estensioni lombari", "- lavora la zona lombare"), ("Superman", "- sulla zona lombare"), ("Hyperextension", "- rafforza la zona lombare"), ("Good morning", "- costruisce la zona lombare"), "ZONA LOMBARE"],
        5: [("Lat machine", "- lavora i dorsali"), ("Pulley basso", "- dà spessore alla schiena"), ("Rematore a un braccio", "- lavora i dorsali"), ("Trazioni", "- attivano i dorsali"), "DORSALI"],
        6: [("Stacco rumeno", "- lavora i muscoli profondi"), ("Estensioni lombari", "- rafforza la zona lombare"), ("Cable pull through", "- attiva i muscoli profondi"), ("Bird dog", "- migliora la stabilità profonda"), "MUSCOLI PROFONDI"]},
 'ro': {3: [("Face pull", "- lucrează spatele superior"), ("Ramat cu pieptul sprijinit", "- construiește spatele superior"), ("Ramat la scripete, priză largă", "- pe spatele superior"), ("Pec deck invers", "- izolează spatele superior"), "SPATELE SUPERIOR"],
        4: [("Extensii lombare", "- lucrează zona lombară"), ("Superman static", "- pe zona lombară"), ("Hiperextensii", "- întărește zona lombară"), ("Good morning", "- construiește zona lombară"), "ZONA LOMBARĂ"],
        5: [("Lat pulldown", "- lucrează dorsalii"), ("Ramat la cablu din șezut", "- îngroașă spatele"), ("Ramat cu o mână", "- lucrează dorsalii"), ("Tracțiuni", "- activează dorsalii"), "DORSALI"],
        6: [("Îndreptări românești", "- lucrează mușchii profunzi"), ("Extensii lombare", "- întărește zona lombară"), ("Cable pull through", "- activează mușchii profunzi"), ("Bird dog", "- stabilizează spatele"), "MUȘCHI PROFUNZI"]},
 'pt-BR': {3: [("Face pull", "- trabalha a parte alta"), ("Remada com apoio no peito", "- constrói a parte alta"), ("Remada sentada pegada aberta", "- foca na parte alta"), ("Crucifixo inverso na máquina", "- isola a parte alta"), "PARTE ALTA"],
        4: [("Extensão lombar", "- trabalha a lombar"), ("Superman isométrico", "- foca na lombar"), ("Hiperextensão", "- fortalece a lombar"), ("Good morning", "- constrói a lombar"), "LOMBAR"],
        5: [("Puxada alta", "- trabalha os dorsais"), ("Remada baixa no cabo", "- dá espessura às costas"), ("Remada unilateral", "- trabalha os dorsais"), ("Barra fixa", "- ativa ao máximo os dorsais"), "DORSAIS"],
        6: [("Levantamento terra romeno", "- trabalha os músculos profundos"), ("Extensão lombar", "- fortalece a lombar"), ("Pull through no cabo", "- ativa os músculos profundos"), ("Perdigueiro", "- estabiliza as costas"), "PROFUNDOS"]},
 'tr': {3: [("Face pull", "- üst sırtı çalıştırır"), ("Göğüs destekli row", "- üst sırtı geliştirir"), ("Geniş tutuş oturarak row", "- üst sırta odaklanır"), ("Ters pec deck", "- üst sırtı izole eder"), "ÜST SIRT"],
        4: [("Sırt ekstansiyonu", "- beli çalıştırır"), ("Superman tutuşu", "- bele odaklanır"), ("Hiperekstansiyon", "- beli güçlendirir"), ("Good morning", "- beli geliştirir"), "ALT SIRT"],
        5: [("Lat pulldown", "- kanat kaslarını çalıştırır"), ("Oturarak kablo row", "- sırta kalınlık katar"), ("Tek kol dumbbell row", "- kanat kaslarını çalıştırır"), ("Barfiks", "- kanatları en çok çalıştırır"), "KANATLAR"],
        6: [("Romanian deadlift", "- derin kasları çalıştırır"), ("Sırt ekstansiyonu", "- beli güçlendirir"), ("Cable pull through", "- derin kasları aktive eder"), ("Bird dog", "- derin sırt dengesini artırır"), "DERİN KASLAR"]},
}
def slide_cartes(n):
    zs = []
    for i, (t, s, al) in enumerate(CAP[n]):
        droite = t[0] >= 540
        x0, x1 = (560, 1062) if droite else (18, 528)
        a = {"g": "gauche", "d": "droite", "c": "centre"}[al]
        def box(b, h):
            if al == "g": return [b[0], b[1], x1 - b[0], h]
            if al == "d": return [x0, b[1], b[2] - x0, h]
            c = (b[0] + b[2]) // 2; w = 2 * min(c - x0, x1 - c); return [c - w // 2, b[1], w, h]
        zs.append(ecrire(f"t{i}", "montGras", TIT, box(t, 44), 36, align=a, vertical="haut", masque=W, efface=RIEN))
        zs.append(ecrire(f"s{i}", "montDemi", SUB, box(s, 40), 32, align=a, vertical="haut", masque=W, efface=RIEN))
    pb, pt = PILL[n]
    cx, cy = (pb[0] + pb[1]) / 2, (pb[2] + pb[3]) / 2
    zs.append(ecrire("pastille", "montGras", PIL_, [40, round(cy - 50), 1000, 100], 62, masque=W, efface=RIEN,
                     pilule={"fond": "#ECDDFA", "min": pb[1] - pb[0] + 4, "hauteur": pb[3] - pb[2] + 4, "rayon": 24, "marge": 44}))
    return {"image": img(n), "zones": zs}
cartes = {n: slide_cartes(n) for n in (3, 4, 5, 6)}

# ---------- slide 7 : sa slide Gymeo devenue la slide Calyra (6e sur 7) ----------
s7t = {
 'en': "Bonus tip\na defined back comes from hitting every zone,\nnot just one: upper, lower, lats and deep.\nBut muscle also needs fuel. What actually\nchanged things for me: tracking my plates\nwith the Calyra app.",
 'hu': "Bónusz tipp\na szálkás hát abból jön, hogy minden zónát edzel,\nnem csak egyet: felsőt, alsót, széleset és mélyet.\nDe az izomnak üzemanyag is kell. Ami nálam\ntényleg mindent megváltoztatott: a Calyra\nalkalmazással követem a tányéromat.",
 'sr': "Bonus savet\ndefinisana leđa dolaze od rada na svakoj zoni,\nne samo jednoj: gornja, donja, latovi i duboki.\nAli mišićima treba i gorivo. Ono što je meni\nzaista sve promenilo: pratim svoje obroke\nu aplikaciji Calyra.",
 'it': "Consiglio bonus\nuna schiena definita viene dal lavorare ogni zona,\nnon solo una: alta, bassa, dorsali e profonda.\nMa il muscolo ha bisogno anche di carburante.\nQuello che ha davvero cambiato tutto per me:\ntracciare i miei piatti con l’app Calyra.",
 'ro': "Sfat bonus\nun spate definit vine din a lucra fiecare zonă,\nnu doar una: superior, inferior, dorsali și profund.\nDar mușchii au nevoie și de combustibil. Ce a\nschimbat cu adevărat totul pentru mine: îmi\nurmăresc farfuriile în aplicația Calyra.",
 'pt-BR': "Dica bônus\ncostas definidas vêm de treinar todas as zonas,\nnão só uma: alta, baixa, dorsais e profunda.\nMas o músculo também precisa de combustível.\nO que realmente mudou tudo pra mim:\nregistrar meus pratos no app Calyra.",
 'tr': "Bonus ipucu\nbelirgin bir sırt her bölgeyi çalıştırmaktan gelir,\nsadece birini değil: üst, alt, kanat ve derin.\nAma kasların yakıta da ihtiyacı var. Benim için\nher şeyi gerçekten değiştiren şey: tabaklarımı\nCalyra uygulamasıyla takip etmek.",
}
carte = json.load(open('posts/fg-004.json'))['slides'][2]
s7 = {"image": img(7), "zones": [
  {"id": "app", "type": "calyra", "box": [125, 540, 706, 1380]},
  ecrire("p", "tiktok", W, [24, 226, 1032, 330], 44, lignes=6, vertical="haut", pas=1.3, ombre=True, masque=W, efface=RIEN)]}

for l in L:
    s1[l] = {k: cov[k][l] for k in cov}
    s2[l] = {}
    for i, (t, d) in enumerate(s2t[l]): s2[l][f"t{i}"] = t; s2[l][f"d{i}"] = d
    for n in (3, 4, 5, 6):
        v = T[l][n]; cartes[n][l] = {"pastille": v[4]}
        for i in range(4): cartes[n][l][f"t{i}"] = v[i][0]; cartes[n][l][f"s{i}"] = v[i][1]
    s7[l] = {"p": s7t[l], "carte": carte[l]["carte"]}

titres = {'en': "every part of your BACK matters", 'hu': "a hátad minden része számít", 'sr': "svaki deo tvojih leđa je važan", 'it': "ogni parte della tua schiena conta", 'ro': "fiecare parte a spatelui contează", 'pt-BR': "cada parte das suas costas importa", 'tr': "sırtının her bölümü önemli"}
leg = {
 'en': "upper, lower, lats and deep: train every layer 🤍 save it for back day\n\n#backworkout #backday #fitgirl #gymtok #womenwholift",
 'hu': "felső, alsó, széles és mély: eddz minden réteget 🤍 mentsd el a hátnapra\n\n#hátedzés #edzés #fitness #edzőterem #fitlány",
 'sr': "gornja, donja, latovi i duboki: treniraj svaki sloj 🤍 sačuvaj za trening leđa\n\n#leđa #trening #teretana #fitness #fitgirl",
 'it': "alta, bassa, dorsali e profonda: allena ogni strato 🤍 salvalo per il giorno schiena\n\n#schiena #allenamento #palestra #fitness #gymgirl",
 'ro': "superior, inferior, dorsali și profund: antrenează fiecare strat 🤍 salvează pentru ziua de spate\n\n#spate #antrenament #sala #fitness #gymgirl",
 'pt-BR': "alta, lombar, dorsais e profundos: treine cada camada 🤍 salva pro treino de costas\n\n#treinodecostas #treinofeminino #academia #fitness #treino",
 'tr': "üst, alt, kanat ve derin: her katmanı çalış 🤍 sırt günü için kaydet\n\n#sırtantrenmanı #antrenman #spor #fitness #gymgirl",
}
ordre = [s1, s2, cartes[3], cartes[4], cartes[5], s7, cartes[6]]
post = {"id": "fg-010", "format": "remake",
 "source": {"url": URL, "vues": 43300, "publie_le": "2026-12-07", "accroche": "Every part of your BACK matters"},
 "titre": titres, "legendes": leg,
 "musique": {"titre": "som original", "url": "https://www.tiktok.com/music/som-original-7611011808765545237"},
 "notes": "Son post « Every part of your BACK matters » (43 k vues, 07/12, en tête de « Posts prouvés à refaire » le 10/12), 7 slides au pixel près : sa couverture photo et sa slide d'appli, recadrées en 9:16 (`npm run reprendre -- 7716627232281742623 --remplir 1,7`), leur texte blanc à contour sombre effacé une fois par inpainting classique (OpenCV Telea, sans IA, outils/couverture-inpaint.py) et réécrit en TikTok Sans ; ses cartes lavande (slides 2 à 6), chaque légende effacée une fois par inpainting (outils/fg010-effacer.py) et réécrite en Montserrat (ajoutée à l'atelier, OFL, du podz charl). Sa slide Gymeo (sa 7e, la dernière) devient la slide Calyra et passe en 6e, avant DEEP BACK : la vraie capture de Calyra (libellés traduits) recouvre son téléphone, son « Gymeo app » est effacé, et son bonus tip garde son conseil (toutes les zones) puis le témoignage « tracking my plates with the Calyra app » (cta comme fg-004).",
 "images": {img(n): {"source": "@fitgirlglowup", "url": URL, "slide": n} for n in range(1, 8)},
 "slides": ordre}
json.dump(post, open('posts/fg-010.json', 'w'), ensure_ascii=False, indent=1)
print('ok')
