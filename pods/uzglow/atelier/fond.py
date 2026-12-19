"""Usage : npm run fond -- <uz-NNN> [--rapide] [--slide N]

Retire SON texte d'une slide, SANS IA. Ses slides sont des collages sur un blanc uni
(254, 254, 254) : ses textes noirs sont sur ce blanc, et parfois débordent sur une de ses
photos (« Meditasyon » sur la montagne) ; son @ est sur le blanc ou sur une photo. Pour
chaque slide du post qui a `effacer` ({ "zones": [...], "seuil": 100, "noir": 90,
"dilate": 3, "flouter": [[x, y, l, h]] }, en px de sa slide, 1080 de large), chaque zone :
  - `[x, y, l, h]` (son blanc seul : la zone ne touche aucune photo) : repeinte de son
    blanc, lettres, ombres et halo compris ;
  - `[x, y, l, h, "photo"]` (ses lettres sur une photo) : un masque de ses lettres, les
    pixels SOMBRES (aucune composante au-dessus de `noir`) ET plus sombres que leur
    voisinage (la médiane 51 × 51 autour) de plus de `seuil` (somme R+G+B), élargi de
    `dilate` px (`[x, y, l, h, "photo", 101]` : la médiane sur 101 × 101), puis la reconstruction FSR d'OpenCV (cv2.xphoto.inpaint, INPAINT_FSR :
    une méthode de traitement du signal, aucun modèle appris) refait sa photo dessous ;
  - `[x, y, l, h, "clair"]` (des lettres BLANCHES sur une photo) : comme "photo", mais
    les pixels CLAIRS (chaque composante au-dessus de `clair`, 200 par défaut) et plus
    clairs que leur voisinage de plus de `seuil` ;
  - `[x, y, l, h, "texte", police, taille, x, y, "son texte"]` (ses lettres sur une photo
    sombre, où la détection prendrait aussi la photo) : le masque est son texte retracé dans
    sa police (fichier de polices/), à sa taille, ligne de base en (x, y), puis FSR ;
  - `[x, y, l, h, "tout"]` (son @ dans une case noire sur une photo) : toute la zone refaite
    par la même reconstruction FSR ;
  - `[x, y, l, h, "disque", cx, cy, r]` (un de ses pois noirs coupé par la retouche) : dans
    la zone, le disque (cx, cy, r) repeint de la couleur médiane de son noir, bord adouci ;
  - `[x, y, l, h, "uni"]` (son texte dans un encadré de couleur unie) : la zone repeinte de
    la couleur médiane de ses pixels clairs ;
  - `[x, y, l, h, "copier", dy]` (son @ sur une photo de mer) : la zone recouverte par sa
    propre photo `dy` px plus bas (ses vagues continuent), bords fondus.
`flouter` : une marque lisible sur une de ses photos (le logo d'une bouteille), floutée,
bords fondus. Écrit images/fond/<son post>/<n>.jpg et pose `fond` sur la slide. Écrit
aussi sortie/fonds/<uz>-<n>.jpg : REGARDE chaque fond seul avant de livrer.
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
# --slide N : ne refait que la Ne slide du post (une retouche, sans refaire les autres).
seule = int(args[args.index("--slide") + 1]) if "--slide" in args else None
racine = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
chemin = os.path.join(racine, "posts", f"{pid}.json")
post = json.load(open(chemin, encoding="utf-8"))
os.makedirs(os.path.join(racine, "sortie", "fonds"), exist_ok=True)
for i, s in enumerate(post["slides"], start=1):
    e = s.get("effacer")
    if not e or (seule and i != seule):
        continue
    img = cv2.imread(os.path.join(racine, s["image"]))
    # Son blanc d'abord : la retouche des lettres sur photo ne doit pas reprendre leurs voisines.
    for z in e.get("zones", []):
        if len(z) == 4:
            x, y, l, h = z
            img[y : y + h, x : x + l] = e.get("blanc", 254)
        elif len(z) == 5 and z[4] == "uni":
            # Son encadré de couleur unie (un gris) : repeint de la médiane de ses pixels clairs.
            x, y, l, h = z[:4]
            zone = img[y : y + h, x : x + l].reshape(-1, 3)
            clairs = zone[zone.max(axis=1) > 150]
            img[y : y + h, x : x + l] = np.median(clairs, axis=0).astype(np.uint8)
    somme = img.astype(np.int32).sum(axis=2)
    voisinage = cv2.medianBlur(img, 51).astype(np.int32).sum(axis=2)
    seuil, noir = e.get("seuil", 100), e.get("noir", 90)
    masque = np.zeros(img.shape[:2], np.uint8)
    for z in e.get("zones", []):
        x, y, l, h = z[:4]
        # Une fenêtre de voisinage propre à la zone (6e valeur) : ses grandes lettres noires
        # assombrissent la médiane 51 × 51 ; une fenêtre plus large (ou plus petite) la corrige.
        vois = voisinage
        if len(z) > 5 and z[4] in ("photo", "clair"):
            k = int(z[5]) | 1
            vois = cv2.medianBlur(img, min(k, 255)).astype(np.int32).sum(axis=2)
        if len(z) > 4 and z[4] == "photo":
            m = img[y : y + h, x : x + l].astype(np.int32)
            sel = (m.max(axis=2) < noir) & (vois[y : y + h, x : x + l] - somme[y : y + h, x : x + l] > seuil)
            masque[y : y + h, x : x + l] = np.maximum(masque[y : y + h, x : x + l], sel.astype(np.uint8) * 255)
        elif len(z) > 4 and z[4] == "tout":
            # Son @ dans une case noire posée sur sa photo : toute la zone refaite par la FSR.
            masque[y : y + h, x : x + l] = 255
        elif len(z) > 4 and z[4] == "clair":
            m = img[y : y + h, x : x + l].astype(np.int32)
            sel = (m.min(axis=2) > e.get("clair", 200)) & (somme[y : y + h, x : x + l] - vois[y : y + h, x : x + l] > seuil)
            masque[y : y + h, x : x + l] = np.maximum(masque[y : y + h, x : x + l], sel.astype(np.uint8) * 255)
    # Ses lettres posées sur une photo sombre (des bouchons noirs) : le masque est SON texte
    # retracé dans sa police, à sa place (aucune détection), puis la même reconstruction FSR.
    for z in e.get("zones", []):
        if len(z) > 4 and z[4] == "texte":
            from PIL import Image, ImageDraw, ImageFont
            _, _, _, _, _, fichier, taille, bx, by, texte = z
            m = Image.new("L", (img.shape[1], img.shape[0]), 0)
            ImageDraw.Draw(m).text((bx, by), texte, font=ImageFont.truetype(os.path.join(racine, "polices", fichier), taille), anchor="ls", fill=255)
            masque = np.maximum(masque, (np.asarray(m) > 60).astype(np.uint8) * 255)
    d = e.get("dilate", 3)
    masque = cv2.dilate(masque, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * d + 1, 2 * d + 1)))
    # Un de ses pois noirs coupé par son emoji : redessiné AVANT la retouche (sur le cercle ajusté
    # à son bord visible, de la couleur de son noir alentour) et retiré du masque ; la FSR ne
    # refait que le drap autour, avec le pois entier pour contexte.
    for z in e.get("zones", []):
        if len(z) > 4 and z[4] == "disque":
            x, y, l, h = z[:4]
            cx, cy, r = z[5:8]
            yy, xx = np.mgrid[0 : img.shape[0], 0 : img.shape[1]]
            d = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2)
            dansz = (xx >= x) & (xx < x + l) & (yy >= y) & (yy < y + h)
            pres = (d < r - 3) & ~dansz & (d > r - 25) & (img.max(axis=2) < 70)
            couleur = np.median(img[pres], axis=0)
            alpha = np.clip(r - d + 0.5, 0, 1)[y : y + h, x : x + l, None]
            zone = img[y : y + h, x : x + l].astype(np.float32)
            # sa texture : le pois en miroir (2·cx − x), là où le miroir sort de la zone ; sinon sa couleur
            xm = np.clip(np.round(2 * cx - xx[y : y + h, x : x + l]).astype(int), 0, img.shape[1] - 1)
            miroir = img[yy[y : y + h, x : x + l], xm].astype(np.float32)
            libre = ((xm < x) | (xm >= x + l))[..., None]
            fond_pois = np.where(libre & (miroir.max(axis=2, keepdims=True) < 90), miroir, couleur)
            img = img.copy()
            img[y : y + h, x : x + l] = (alpha * fond_pois + (1 - alpha) * zone).astype(np.uint8)
            masque[y : y + h, x : x + l][alpha[..., 0] > 0.5] = 0
    sortie = img.copy()
    if masque.any():
        mode = cv2.xphoto.INPAINT_FSR_FAST if rapide else cv2.xphoto.INPAINT_FSR_BEST
        cv2.xphoto.inpaint(img, 255 - masque, sortie, mode)
    for z in e.get("zones", []):
        x, y, l, h = z[:4]
        if len(z) > 4 and z[4] == "copier":
            dy, b = z[5], 6
            y0, y1, x0, x1 = y - b, y + h + b, x - b, x + l + b
            alpha = np.zeros((y1 - y0, x1 - x0), np.float32)
            alpha[b:-b, b:-b] = 1
            alpha = cv2.GaussianBlur(alpha, (0, 0), b / 2)[..., None]
            dessus = img[y0 + dy : y1 + dy, x0:x1].astype(np.float32)
            sortie[y0:y1, x0:x1] = (alpha * dessus + (1 - alpha) * sortie[y0:y1, x0:x1].astype(np.float32)).astype(np.uint8)
    # Une marque lisible sur une de ses photos : floutée, bords fondus.
    for x, y, l, h in e.get("flouter", []):
        b = 12
        y0, y1 = max(0, y - b), min(img.shape[0], y + h + b)
        x0, x1 = max(0, x - b), min(img.shape[1], x + l + b)
        flou = cv2.GaussianBlur(sortie[y0:y1, x0:x1], (0, 0), 7).astype(np.float32)
        alpha = np.zeros((y1 - y0, x1 - x0), np.float32)
        alpha[y - y0 : y - y0 + h, x - x0 : x - x0 + l] = 1
        alpha = cv2.GaussianBlur(alpha, (0, 0), b / 2.5)[..., None]
        sortie[y0:y1, x0:x1] = (alpha * flou + (1 - alpha) * sortie[y0:y1, x0:x1].astype(np.float32)).astype(np.uint8)
    dossier = os.path.join(racine, "images", "fond", os.path.basename(os.path.dirname(s["image"])))
    os.makedirs(dossier, exist_ok=True)
    nom = os.path.basename(s["image"])
    cv2.imwrite(os.path.join(dossier, nom), sortie, [cv2.IMWRITE_JPEG_QUALITY, 95])
    cv2.imwrite(os.path.join(racine, "sortie", "fonds", f"{pid}-{i}.jpg"), sortie, [cv2.IMWRITE_JPEG_QUALITY, 90])
    s["fond"] = os.path.relpath(os.path.join(dossier, nom), racine)
    print(f"#{i} : {int(masque.sum() / 255)} px retouchés → {s['fond']} (à regarder : sortie/fonds/{pid}-{i}.jpg)")
json.dump(post, open(chemin, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
open(chemin, "a", encoding="utf-8").write("\n")
