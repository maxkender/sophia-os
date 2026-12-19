"""Usage : npm run fond -- <ms-NNN> [--rapide]

Retire SON texte d'une slide, SANS IA : pour chaque slide du post qui a `effacer`
({ "zones": [[x, y, l, h], …] ou [[x, y, l, h, "noir+corail"], …] sur une chambre, "seuil": 90, "dilate": 6, "tout": [[x, y, l, h]] }, en px de
la slide reprise, 1080 de large), un masque des pixels de son texte dans les zones : ceux qui
s'écartent de son fond (la couleur médiane du bord de la zone) de plus de `seuil` (somme des
écarts R+G+B) — ses capitales noires, corail et vertes et leur ombre ; élargi de `dilate` px,
puis la reconstruction FSR d'OpenCV (cv2.xphoto.inpaint, INPAINT_FSR : une méthode de
traitement du signal, aucun modèle appris) refait son fond dessous. Chaque rectangle de
`tout` (son illustration, sous la carte Calyra) est rempli de la couleur de son fond uni
(ou, avec un 5e nombre dx, recouvert par son fond voisin décalé de dx px), bords fondus.
Écrit images/fond/<son post>/<n>.jpg (<n>-vide.jpg avec `tout`) et pose `fond` sur la
slide. Écrit aussi sortie/fonds/<ms>-<n>.jpg : REGARDE chaque fond seul avant de livrer.
Prérequis : pip install opencv-contrib-python-headless (une fois par session).
"""
import json, os, sys
import cv2
import numpy as np

args = sys.argv[1:]
if not args:
    sys.exit(__doc__)
pid = args[0]
rapide = "--rapide" in args
# --slides 2,4 : seulement ces slides (les autres gardent leur fond), pour essayer vite.
seules = {int(n) for n in args[args.index("--slides") + 1].split(",")} if "--slides" in args else None
racine = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
chemin = os.path.join(racine, "posts", f"{pid}.json")
post = json.load(open(chemin, encoding="utf-8"))
os.makedirs(os.path.join(racine, "sortie", "fonds"), exist_ok=True)
def masque_de(s):
    """Le masque de SON texte sur une slide (zones `effacer`), élargi de `dilate` px."""
    e = s["effacer"]
    img = cv2.imread(os.path.join(racine, s["image"]))
    masque = np.zeros(img.shape[:2], np.uint8)
    for z in e.get("zones", []):
        x, y, l, h = z[:4]
        morceau = img[y : y + h, x : x + l].astype(np.int32)
        if len(z) > 4:
            # Sur une chambre (fond qui n'est pas uni) : seulement les pixels de SES couleurs de texte
            # (« noir », « corail », « vert », « blanc », joints par +), leur ombre prise par l'élargissement.
            b, g, r = morceau[..., 0], morceau[..., 1], morceau[..., 2]
            sel = np.zeros(morceau.shape[:2], bool)
            for c in z[4].split("+"):
                if c == "noir":
                    sel |= (r < 70) & (g < 70) & (b < 70)
                elif c == "corail":
                    sel |= (r > 190) & (r - g > 70) & (r - b > 90)
                elif c == "vert":
                    sel |= (g > 140) & (g - r > 60) & (g - b > 40)
                elif c == "blanc":
                    sel |= (r > 225) & (g > 225) & (b > 225)
                elif c == "disque":
                    # son logo rond : le disque noir et tout ce qu'il contient (ses lettres), rien autour
                    noir = ((r + g + b) < 150).astype(np.uint8)
                    n, lab, st, _ = cv2.connectedComponentsWithStats(noir)
                    if n > 1:
                        k = 1 + int(np.argmax(st[1:, 4]))
                        disque = (lab == k).astype(np.uint8)
                        cs, _ = cv2.findContours(disque, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
                        plein = np.zeros_like(disque)
                        # son enveloppe convexe : ses lettres coupent le bord du disque
                        cv2.fillConvexPoly(plein, cv2.convexHull(np.vstack(cs)), 1)
                        sel |= plein > 0
                elif c == "marine":
                    # son bleu marine et ses bords fondus dans le crème, sans le noir de ses traits
                    # (gris : b ≈ r) ni le violet de ses personnages (r bien au-dessus de g)
                    sel |= (b - r > 15) & (g - r > -10) & (r < 200)
                elif c == "ombre":
                    # son ombre portée, semi-transparente : nettement plus sombre que son mur
                    sel |= (r + g + b) < 360
            masque[y : y + h, x : x + l] = np.maximum(masque[y : y + h, x : x + l], sel.astype(np.uint8) * 255)
            continue
        bord = np.concatenate([morceau[:4].reshape(-1, 3), morceau[-4:].reshape(-1, 3), morceau[:, :4].reshape(-1, 3), morceau[:, -4:].reshape(-1, 3)])
        fond = np.median(bord, axis=0)
        ecart = np.abs(morceau - fond).sum(axis=2)
        masque[y : y + h, x : x + l] = np.maximum(masque[y : y + h, x : x + l], (ecart > e.get("seuil", 90)).astype(np.uint8) * 255)
    # `ombre_portee` : [dx, dy] : son ombre, décalée sous ses lettres, est retirée avec elles
    lettres = masque.copy()
    if e.get("ombre_portee"):
        ox, oy = e["ombre_portee"]
        for k in range(1, max(abs(ox), abs(oy)) + 1):
            t = k / max(abs(ox), abs(oy))
            M = np.float32([[1, 0, round(ox * t)], [0, 1, round(oy * t)]])
            masque = np.maximum(masque, cv2.warpAffine(masque, M, (masque.shape[1], masque.shape[0])))
    d = e.get("dilate", 6)
    large = cv2.dilate(masque, np.ones((2 * d + 1, 2 * d + 1), np.uint8))
    # `garder` : des rectangles (une tête sous son texte) où seuls ses pixels de texte, à peine
    # élargis, sont retirés : ses cheveux autour restent les siens (son ombre translucide y reste,
    # sous la nôtre).
    for x, y, l, h in e.get("garder", []):
        large[y : y + h, x : x + l] = cv2.dilate(lettres, np.ones((5, 5), np.uint8))[y : y + h, x : x + l]
    # `proteger_violet` : [[x, y, l, h]] : là, rien à moins de 5 px de son personnage violet n'est
    # retiré (le trait noir de sa tête, juste sous son texte, reste le sien).
    for x, y, l, h in e.get("proteger_violet", []):
        part = img[y : y + h, x : x + l].astype(np.int32)
        violet = ((part[..., 2] > 90) & (part[..., 0] > 140) & (part[..., 1] < 90)).astype(np.uint8)
        pres = cv2.dilate(violet, np.ones((11, 11), np.uint8)) > 0
        large[y : y + h, x : x + l][pres] = 0
    return img, large


for i, s in enumerate(post["slides"], start=1):
    e = s.get("effacer")
    if not e or (seules and i not in seules):
        continue
    img, masque = masque_de(s)
    # `pile` : les numéros (dans ce post) de ses slides sur LE MÊME décor (sa chambre, au pixel près).
    # Chaque pixel caché par son texte reprend la médiane de ce même pixel sur les slides de la pile
    # où il n'est pas caché : son propre décor, relevé ailleurs ; la retouche FSR ne garde que les
    # pixels cachés partout.
    if e.get("pile"):
        js = [j for j in e["pile"] if j != i]
        autres = [masque_de(post["slides"][j - 1]) for j in js]
        pile = np.stack([a for a, _ in autres]).astype(np.float32)
        libre = np.stack([m == 0 for _, m in autres])
        # `pile_exclure` : {"4": [[x, y, l, h]]} : là, la slide 4 montre son athlète, pas sa chambre.
        for k, j in enumerate(js):
            for x, y, l, h in e.get("pile_exclure", {}).get(str(j), []):
                libre[k, y : y + h, x : x + l] = False
        pile[~libre] = np.nan
        with np.errstate(all="ignore"):
            med = np.nanmedian(pile, axis=0)
        # ce qui s'écarte de sa chambre dans ses zones (le bord de son ombre, que les couleurs ratent)
        # est caché aussi, sauf dans `garder` (une tête)
        zone = np.zeros(masque.shape, bool)
        for z in e.get("zones", []):
            zone[z[1] : z[1] + z[3], z[0] : z[0] + z[2]] = True
        for x, y, l, h in e.get("garder", []):
            zone[y : y + h, x : x + l] = False
        with np.errstate(all="ignore"):
            ecart = np.nan_to_num(np.abs(img.astype(np.float32) - med).sum(axis=2), nan=0)
        masque[zone & (ecart > 45)] = 255
        reprend = (masque > 0) & libre.any(axis=0)
        img = img.copy()
        img[reprend] = med[reprend].astype(np.uint8)
        masque[reprend] = 0
        print(f"#{i} : {int(reprend.sum())} px repris de son décor sur ses autres slides")
    # `vertical` : les pixels cachés sur toutes ses slides reprennent, colonne par colonne, sa chambre
    # juste au-dessus (« haut ») ou un fondu entre le dessus et le dessous (« fondu ») : son rideau
    # et son mur sont verticaux. Sans IA : ses propres pixels.
    # `couture` : y de la couture de son collage (deux images l'une sur l'autre) : chaque moitié se
    # prolonge jusqu'à la couture, colonne par colonne (ses propres pixels, sans IA).
    if e.get("couture") and e.get("couture_fsr") and masque.any():
        # variante : la retouche FSR, moitié par moitié (elle ne mélange jamais ses deux images)
        img = img.copy()
        cy = e["couture"]
        mode = cv2.xphoto.INPAINT_FSR_FAST if rapide else cv2.xphoto.INPAINT_FSR_BEST
        for y0, y1 in ((0, cy), (cy, img.shape[0])):
            part = img[y0:y1].copy()
            out = part.copy()
            cv2.xphoto.inpaint(part, 255 - masque[y0:y1], out, mode)
            img[y0:y1] = out
        print(f"#{i} : {int((masque > 0).sum())} px retouchés moitié par moitié")
        masque[:] = 0
    if e.get("couture") and masque.any():
        img = img.copy()
        cy = e["couture"]
        trou = masque > 0
        H = img.shape[0]
        src = img.copy()
        for x in np.where(trou.any(axis=0))[0]:
            col = trou[:, x]
            for y in range(cy - 1, -1, -1):
                if col[y]:
                    k = y
                    while k > 0 and col[k]:
                        k -= 1
                    img[k + 1 : y + 1, x] = src[max(0, k - 1), x]
                    break
            for y in range(cy, H):
                if col[y]:
                    k = y
                    while k < H - 1 and col[k]:
                        k += 1
                    img[y:k, x] = src[min(H - 1, k + 1), x]
                    break
        doux = cv2.GaussianBlur(img, (7, 1), 0)
        img[trou] = doux[trou]
        print(f"#{i} : {int(trou.sum())} px repris de son collage, de part et d'autre de la couture")
        masque[:] = 0
    # une zone marquée « c » (6e élément) : ses pixels de texte y prennent la couleur de son fond
    # clair autour (la médiane de ses pixels clairs dans la zone), sans retouche : au ras d'un
    # personnage, la retouche tirerait son trait noir dans le fond.
    for z in [z for z in e.get("zones", []) if len(z) > 5 and z[5] == "c"]:
        x, y, l, h = z[:4]
        part = img[y : y + h, x : x + l]
        trou = masque[y : y + h, x : x + l] > 0
        clair = (part.astype(np.int32).sum(axis=2) > 600) & ~trou
        if trou.any() and clair.any():
            img = img.copy()
            img[y : y + h, x : x + l][trou] = np.median(part[clair], axis=0).astype(np.uint8)
            masque[y : y + h, x : x + l] = 0
    # une zone marquée « v » (6e élément) se remplit colonne par colonne même sans `vertical` ;
    # le reste de la slide garde la retouche FSR
    zones_v = [z for z in e.get("zones", []) if len(z) > 5 and z[5] == "v"]
    reste = None
    if zones_v and not e.get("vertical"):
        dans = np.zeros(masque.shape, bool)
        for z in zones_v:
            dans[z[1] : z[1] + z[3], z[0] : z[0] + z[2]] = True
        reste = masque.copy()
        reste[dans] = 0
        masque[~dans] = 0
        e = dict(e, vertical="fondu")
    if e.get("vertical") and masque.any():
        img = img.copy()
        # les petits écarts entre deux trous d'une même colonne se ferment : sa chambre se lit au-dessus et au-dessous de tout le texte
        avant = masque.copy()
        masque = cv2.morphologyEx(masque, cv2.MORPH_CLOSE, np.ones((25, 1), np.uint8))
        tete = np.zeros(masque.shape, bool)
        for gx, gy, gl, gh in e.get("garder", []):
            tete[gy : gy + gh, gx : gx + gl] = True
        masque[tete] = avant[tete]
        trou = masque > 0
        H = img.shape[0]
        for x in np.where(trou.any(axis=0))[0]:
            col = trou[:, x]
            y = 0
            while y < H:
                if not col[y]:
                    y += 1
                    continue
                y0 = y
                while y < H and col[y]:
                    y += 1
                # sa chambre un peu à l'écart du trou (3 à 9 px), moyennée : sans le bord de son ombre
                def lit(a, b):
                    ys = [k for k in range(max(0, a), min(H, b)) if not col[k]]
                    return img[ys, x].astype(np.float32).mean(axis=0) if ys else None
                haut = lit(y0 - 9, y0 - 3)
                bas = lit(y + 3, y + 9)
                n = y - y0
                if haut is None:
                    haut = bas if bas is not None else img[max(0, y0 - 1), x].astype(np.float32)
                if tete[y0, x] and bas is not None:
                    # dans sa tête : ses cheveux juste en dessous
                    img[y0:y, x] = bas.astype(np.uint8)
                elif e["vertical"] == "fondu" and bas is not None:
                    t = (np.arange(1, n + 1, dtype=np.float32) / (n + 1))[:, None]
                    img[y0:y, x] = ((1 - t) * haut + t * bas).astype(np.uint8)
                else:
                    img[y0:y, x] = haut.astype(np.uint8)
        # un léger flou horizontal sur les pixels repris, pour fondre les colonnes entre elles
        doux = cv2.GaussianBlur(img, (9, 3), 0)
        img[trou] = doux[trou]
        print(f"#{i} : {int(trou.sum())} px repris de sa chambre au-dessus")
        masque[:] = 0
    if reste is not None:
        masque = reste
    sortie = img.copy()
    mode = cv2.xphoto.INPAINT_FSR_FAST if rapide else cv2.xphoto.INPAINT_FSR_BEST
    if masque.any():
        cv2.xphoto.inpaint(img, 255 - masque, sortie, mode)
    # `tout` ([x, y, l, h] ou [x, y, l, h, dx]) : une illustration entière, trop grande pour la
    # retouche : remplie de la couleur de son fond uni, ou recouverte par son fond voisin décalé
    # de dx px, aux bords fondus. Aucune image générée : son propre fond.
    for x, y, l, h, *dx in e.get("tout", []):
        b = 40
        y0, y1 = max(0, y - b), min(img.shape[0], y + h + b)
        x0, x1 = max(0, x - b), min(img.shape[1], x + l + b)
        alpha = np.zeros((y1 - y0, x1 - x0), np.float32)
        alpha[y - y0 : y - y0 + h, x - x0 : x - x0 + l] = 1
        alpha = cv2.GaussianBlur(cv2.dilate(alpha, np.ones((b + 1, b + 1), np.uint8)), (0, 0), b / 2.5)[..., None]
        if dx:
            dessus = sortie[y0:y1, x0 + dx[0] : x1 + dx[0]].astype(np.float32)
        else:
            cadre = sortie[y0:y1, x0:x1]
            bord = np.concatenate([cadre[:6].reshape(-1, 3), cadre[-6:].reshape(-1, 3), cadre[:, :6].reshape(-1, 3), cadre[:, -6:].reshape(-1, 3)])
            dessus = np.empty(cadre.shape, np.float32)
            dessus[:] = np.median(bord, axis=0)
        sortie[y0:y1, x0:x1] = (alpha * dessus + (1 - alpha) * sortie[y0:y1, x0:x1].astype(np.float32)).astype(np.uint8)
    # `flou` : [[x, y, l, h]] : une marque lisible (un paquet, une canette), floutée fort
    for x, y, l, h in e.get("flou", []):
        sortie[y : y + h, x : x + l] = cv2.GaussianBlur(sortie[y : y + h, x : x + l], (0, 0), 14)
    dossier = os.path.join(racine, "images", "fond", os.path.basename(os.path.dirname(s["image"])))
    os.makedirs(dossier, exist_ok=True)
    # Le fond vidé de son illustration (la slide Calyra) a son propre nom : la slide d'origine sert aussi telle quelle.
    nom = os.path.basename(s["image"]).replace(".jpg", "-vide.jpg") if e.get("tout") else os.path.basename(s["image"])
    cv2.imwrite(os.path.join(dossier, nom), sortie, [cv2.IMWRITE_JPEG_QUALITY, 95])
    cv2.imwrite(os.path.join(racine, "sortie", "fonds", f"{pid}-{i}.jpg"), sortie, [cv2.IMWRITE_JPEG_QUALITY, 90])
    s["fond"] = os.path.relpath(os.path.join(dossier, nom), racine)
    print(f"#{i} : {int(masque.sum() / 255)} px retouchés → {s['fond']} (à regarder : sortie/fonds/{pid}-{i}.jpg)")
json.dump(post, open(chemin, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
open(chemin, "a", encoding="utf-8").write("\n")
