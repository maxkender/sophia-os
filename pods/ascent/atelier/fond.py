"""Usage : npm run fond -- <as-NNN> [--rapide] [--manquants]

Retire SON texte d'une slide sur photo (sa couverture : son titre blanc et son mot
en italique corail sur une bibliothèque), SANS IA : pour chaque slide du post qui a
`effacer` ({ "zones": [[x, y, l, h], …], "seuil": 120, "dilate": 9, "local": true }, en
px de sa slide, 1080 de large), un masque des pixels de son texte dans les zones :
  - `local` (sa photo) : ceux plus CLAIRS que leur voisinage (la médiane 51 × 51 de la
    photo autour) de plus de `seuil` (somme R+G+B), et ceux de son corail (rouge franc,
    bien plus rouge que vert et bleu, et qui s'écartent de leur voisinage) ;
  - sinon : ceux qui s'écartent de son fond uni (la couleur médiane du bord de la zone)
    de plus de `seuil` ;
élargi de `dilate` px, puis la reconstruction FSR d'OpenCV (cv2.xphoto.inpaint,
INPAINT_FSR : une méthode de traitement du signal, aucun modèle appris) refait sa
photo dessous. `flouter` ([[x, y, l, h]]) : une affiche ou une couverture de livre lisible
sur sa photo, floutée. Écrit images/fond/<son post>/<n>.jpg et pose `fond` sur la slide.
Écrit aussi sortie/fonds/<as>-<n>.jpg : REGARDE chaque fond seul avant de livrer.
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
# --manquants : ne refait que les fonds absents (une retouche interrompue reprend où elle en était, 13/12).
manquants = "--manquants" in args
racine = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
chemin = os.path.join(racine, "posts", f"{pid}.json")
post = json.load(open(chemin, encoding="utf-8"))
os.makedirs(os.path.join(racine, "sortie", "fonds"), exist_ok=True)
for i, s in enumerate(post["slides"], start=1):
    e = s.get("effacer")
    if not e:
        continue
    deja = os.path.join(racine, s["image"].replace("images/source/", "images/fond/"))
    if manquants and not e.get("tout") and os.path.exists(deja):
        s["fond"] = os.path.relpath(deja, racine)
        print(f"#{i} : déjà retouchée → {s['fond']}")
        continue
    if "pile" in e:
        # `pile` (roadmap, 15/12) : toutes ses slides sont la MÊME photo, ses textes posés à des places
        # différentes. Sa photo propre : pixel par pixel, sa slide la plus sombre là où elles diffèrent (ses
        # textes et ses boîtes sont plus clairs que sa photo), leur médiane ailleurs. `pile` : les zones
        # [n, x, y, l, h] où le texte de sa slide n est plus SOMBRE que la photo (sa boîte blanche à lettres noires).
        dossier = os.path.dirname(os.path.join(racine, s["image"]))
        noms = sorted((f for f in os.listdir(dossier) if f.endswith(".jpg")), key=lambda f: int(f.split(".")[0]))
        images_pile = [cv2.imread(os.path.join(dossier, f)) for f in noms]
        # Seules ses slides de la même taille que celle-ci (sa couverture peut être d'un autre format).
        ref = cv2.imread(os.path.join(racine, s["image"])).shape
        garde = [k for k, im in enumerate(images_pile) if im.shape == ref]
        pile = np.stack([images_pile[k].astype(np.int32) for k in garde])
        noms = [noms[k] for k in garde]
        lum = pile.sum(axis=3).astype(np.float64)
        for n, x, y, l, h in e["pile"]:
            if n - 1 in garde:
                lum[garde.index(n - 1), y : y + h, x : x + l] = np.nan
        ecart = np.nanmax(lum, axis=0) - np.nanmin(lum, axis=0)
        # `clair: true` (Marcus Aurelius, 15/12) : son encre est plus SOMBRE que son papier, on prend la plus claire.
        if e.get("clair"):
            plus_sombre = np.nanargmax(np.where(np.isnan(lum), -np.inf, lum), axis=0)
        else:
            plus_sombre = np.nanargmin(np.where(np.isnan(lum), np.inf, lum), axis=0)
        sombre = np.take_along_axis(pile, plus_sombre[None, ..., None].repeat(3, axis=3), axis=0)[0]
        mediane = np.median(pile, axis=0)
        propre = np.where((ecart < e.get("seuil_pile", e.get("seuil", 60)))[..., None], mediane, sombre).astype(np.uint8)
        if not e.get("zones"):
            fp = os.path.join(racine, s["image"].replace("images/source/", "images/fond/"))
            os.makedirs(os.path.dirname(fp), exist_ok=True)
            cv2.imwrite(fp, propre, [cv2.IMWRITE_JPEG_QUALITY, 95])
            s["fond"] = os.path.relpath(fp, racine)
            print(f"#{i} : sa photo propre, tirée de ses {len(noms)} slides → {s['fond']}")
            continue
        # Ce qui reste pareil sur toutes ses slides (son attribution) : retouché ensuite dans ses `zones`.
        print(f"#{i} : sa photo propre, tirée de ses {len(noms)} slides, puis ses zones retouchées")
        img = propre
    else:
        img = cv2.imread(os.path.join(racine, s["image"]))
    masque = np.zeros(img.shape[:2], np.uint8)
    for x, y, l, h, *propre in e.get("zones", []):
        # Une zone peut avoir son propre seuil (5e nombre) : son blanc sur un ciel clair (REACHER, 14/12).
        seuil = propre[0] if propre else e.get("seuil", 120)
        morceau = img[y : y + h, x : x + l].astype(np.int32)
        if e.get("cerne"):
            # `cerne` (18/12) : son texte blanc cerné de noir sur une photo à visages : seulement ses lettres
            # (le blanc pur), élargies de `cerne` px pour prendre leur contour, jamais le reste de la photo.
            b_, g_, r_ = morceau[..., 0], morceau[..., 1], morceau[..., 2]
            lettres = (np.minimum(np.minimum(r_, g_), b_) > e.get("blanc", 228)).astype(np.uint8)
            lettres = cv2.morphologyEx(lettres, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8))
            k = e["cerne"]
            m = cv2.dilate(lettres, np.ones((2 * k + 1, 2 * k + 1), np.uint8))
            masque[y : y + h, x : x + l] = np.maximum(masque[y : y + h, x : x + l], m * 255)
            continue
        if e.get("contour"):
            # Son texte blanc cerné de noir (« words for the feelings », 13/12) : les blancs collés à du noir,
            # et ce noir collé à du blanc (son contour), quel que soit le fond (neige comprise).
            b_, g_, r_ = morceau[..., 0], morceau[..., 1], morceau[..., 2]
            blanc = np.minimum(np.minimum(r_, g_), b_) > e.get("blanc", 215)
            noir = np.maximum(np.maximum(r_, g_), b_) < e.get("noir", 70)
            k = np.ones((9, 9), np.uint8)
            pres_noir = cv2.dilate(noir.astype(np.uint8), k) > 0
            pres_blanc = cv2.dilate(blanc.astype(np.uint8), k) > 0
            m = (blanc & pres_noir) | (noir & pres_blanc)
            masque[y : y + h, x : x + l] = np.maximum(masque[y : y + h, x : x + l], m.astype(np.uint8) * 255)
            if not e.get("local"):
                continue
        if e.get("local"):
            voisin = cv2.medianBlur(img[y : y + h, x : x + l], 51).astype(np.int32)
            ecart = morceau - voisin
            clair = ecart.sum(axis=2) > seuil
            b_, g_, r_ = morceau[..., 0], morceau[..., 1], morceau[..., 2]
            corail = (r_ > 170) & (r_ - g_ > 70) & (r_ - b_ > 60) & (np.abs(ecart).sum(axis=2) > seuil / 2)
            masque[y : y + h, x : x + l] = np.maximum(masque[y : y + h, x : x + l], (clair | corail).astype(np.uint8) * 255)
            continue
        bord = np.concatenate([morceau[:4].reshape(-1, 3), morceau[-4:].reshape(-1, 3), morceau[:, :4].reshape(-1, 3), morceau[:, -4:].reshape(-1, 3)])
        fond = np.median(bord, axis=0)
        ecart = np.abs(morceau - fond).sum(axis=2)
        masque[y : y + h, x : x + l] = np.maximum(masque[y : y + h, x : x + l], (ecart > e.get("seuil", 90)).astype(np.uint8) * 255)
    d = e.get("dilate", 6)
    masque = cv2.dilate(masque, np.ones((2 * d + 1, 2 * d + 1), np.uint8))
    sortie = img.copy()
    mode = cv2.xphoto.INPAINT_FSR_FAST if rapide else cv2.xphoto.INPAINT_FSR_BEST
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
            # [x, y, l, h, dx] ou [x, y, l, h, dx, dy] (17/12 : une boule de lumière voisine, plus bas).
            dy = dx[1] if len(dx) > 1 else 0
            dessus = sortie[y0 + dy : y1 + dy, x0 + dx[0] : x1 + dx[0]].astype(np.float32)
        else:
            cadre = sortie[y0:y1, x0:x1]
            bord = np.concatenate([cadre[:6].reshape(-1, 3), cadre[-6:].reshape(-1, 3), cadre[:, :6].reshape(-1, 3), cadre[:, -6:].reshape(-1, 3)])
            dessus = np.empty(cadre.shape, np.float32)
            dessus[:] = np.median(bord, axis=0)
        sortie[y0:y1, x0:x1] = (alpha * dessus + (1 - alpha) * sortie[y0:y1, x0:x1].astype(np.float32)).astype(np.uint8)
    # `flouter` ([x, y, l, h]) : une affiche ou une couverture de livre lisible sur sa photo,
    # floutée (flou gaussien, bords fondus) : aucun autre titre ni marque lisible.
    for x, y, l, h in e.get("flouter", []):
        b = 24
        y0, y1 = max(0, y - b), min(img.shape[0], y + h + b)
        x0, x1 = max(0, x - b), min(img.shape[1], x + l + b)
        alpha = np.zeros((y1 - y0, x1 - x0), np.float32)
        alpha[y - y0 : y - y0 + h, x - x0 : x - x0 + l] = 1
        alpha = cv2.GaussianBlur(alpha, (0, 0), b / 2.5)[..., None]
        flou = cv2.GaussianBlur(sortie[y0:y1, x0:x1], (0, 0), 9).astype(np.float32)
        sortie[y0:y1, x0:x1] = (alpha * flou + (1 - alpha) * sortie[y0:y1, x0:x1].astype(np.float32)).astype(np.uint8)
    dossier = os.path.join(racine, "images", "fond", os.path.basename(os.path.dirname(s["image"])))
    os.makedirs(dossier, exist_ok=True)
    # Le fond vidé de son illustration (la slide Calyra) a son propre nom : la slide d'origine sert aussi telle quelle.
    # `vide: false` (17/12) : un `tout` qui ne fait que recouvrir une petite zone par son fond voisin garde le nom de sa slide.
    nom = os.path.basename(s["image"]).replace(".jpg", "-vide.jpg") if e.get("tout") and e.get("vide", True) else os.path.basename(s["image"])
    cv2.imwrite(os.path.join(dossier, nom), sortie, [cv2.IMWRITE_JPEG_QUALITY, 95])
    cv2.imwrite(os.path.join(racine, "sortie", "fonds", f"{pid}-{i}.jpg"), sortie, [cv2.IMWRITE_JPEG_QUALITY, 90])
    s["fond"] = os.path.relpath(os.path.join(dossier, nom), racine)
    print(f"#{i} : {int(masque.sum() / 255)} px retouchés → {s['fond']} (à regarder : sortie/fonds/{pid}-{i}.jpg)")
json.dump(post, open(chemin, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
open(chemin, "a", encoding="utf-8").write("\n")
