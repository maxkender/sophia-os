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
            # (« noir », « corail », « vert », joints par +), leur ombre prise par l'élargissement.
            b, g, r = morceau[..., 0], morceau[..., 1], morceau[..., 2]
            sel = np.zeros(morceau.shape[:2], bool)
            for c in z[4].split("+"):
                if c == "noir":
                    sel |= (r < 70) & (g < 70) & (b < 70)
                elif c == "corail":
                    sel |= (r > 190) & (r - g > 70) & (r - b > 90)
                elif c == "vert":
                    sel |= (g > 140) & (g - r > 60)
            masque[y : y + h, x : x + l] = np.maximum(masque[y : y + h, x : x + l], sel.astype(np.uint8) * 255)
            continue
        bord = np.concatenate([morceau[:4].reshape(-1, 3), morceau[-4:].reshape(-1, 3), morceau[:, :4].reshape(-1, 3), morceau[:, -4:].reshape(-1, 3)])
        fond = np.median(bord, axis=0)
        ecart = np.abs(morceau - fond).sum(axis=2)
        masque[y : y + h, x : x + l] = np.maximum(masque[y : y + h, x : x + l], (ecart > e.get("seuil", 90)).astype(np.uint8) * 255)
    d = e.get("dilate", 6)
    large = cv2.dilate(masque, np.ones((2 * d + 1, 2 * d + 1), np.uint8))
    # `garder` : des rectangles (une tête sous son texte) où seuls ses pixels de texte, à peine
    # élargis, sont retirés : ses cheveux autour restent les siens.
    for x, y, l, h in e.get("garder", []):
        large[y : y + h, x : x + l] = cv2.dilate(masque, np.ones((5, 5), np.uint8))[y : y + h, x : x + l]
    return img, large


for i, s in enumerate(post["slides"], start=1):
    e = s.get("effacer")
    if not e:
        continue
    img, masque = masque_de(s)
    # `pile` : les numéros (dans ce post) de ses slides sur LE MÊME décor (sa chambre, au pixel près).
    # Chaque pixel caché par son texte reprend la médiane de ce même pixel sur les slides de la pile
    # où il n'est pas caché : son propre décor, relevé ailleurs ; la retouche FSR ne garde que les
    # pixels cachés partout.
    if e.get("pile"):
        autres = [masque_de(post["slides"][j - 1]) for j in e["pile"] if j != i]
        pile = np.stack([a for a, _ in autres]).astype(np.float32)
        libre = np.stack([m == 0 for _, m in autres])
        pile[~libre] = np.nan
        with np.errstate(all="ignore"):
            med = np.nanmedian(pile, axis=0)
        reprend = (masque > 0) & libre.any(axis=0)
        img = img.copy()
        img[reprend] = med[reprend].astype(np.uint8)
        masque[reprend] = 0
        print(f"#{i} : {int(reprend.sum())} px repris de son décor sur ses autres slides")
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
