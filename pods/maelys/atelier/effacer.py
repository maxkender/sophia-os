# Usage : npm run effacer -- <ma-NNN>            (chaque slide « photo » du post)
#         npm run effacer -- --mesurer <image> [x0,y0,x1,y1]
#
# Le gabarit « photo » (ses photos à texte blanc incrusté, 15/12) : on garde SA
# photo et on en retire ses textes, son icône Delesta et les marques lisibles,
# SANS IA : une reconstruction par le signal (FSR, « frequency selective
# reconstruction », module xphoto d'OpenCV), qui prolonge les textures autour du
# trou, comme un tampon de retouche. Rien n'est généré : seuls les pixels sous
# ses lettres sont recalculés depuis les siens, puis nos textes sont posés à la
# même place au rendu (slides.ts, gabarit « photo »).
#
# Ce qu'on retire est écrit dans le post (`effacer` de la slide) :
#   textes : boîtes [x0, y0, x1, y1] où ses lettres blanches (et leur ombre) sont retirées ;
#   blocs  : boîtes retirées entières (son icône Delesta, un logo de marque) ;
#   marques: boîtes où l'encre sombre d'une marque sur fond clair est retirée (étiquette, lavabo) ;
#   blanc  : boîtes de ses textes sur un fond blanc uni, repeintes de la couleur de leur bord ;
#   claires: boîtes où les lettres claires d'une marque sont retirées (un nom blanc sur une boîte sombre) ;
#   uni    : la slide est une capture à fond uni : le trou est repeint de sa couleur ;
#   meilleur : masque serré et reconstruction FSR la plus fine (lente) pour ses grandes lettres sur fond structuré.
# Écrit images/propre/<son post>/<n>.jpg (le `fond` de la slide).
#
# --mesurer : ses lignes de texte blanc (hauteur, bords, milieu) dans l'image ou la boîte.
#
# Dépendance : pip install opencv-contrib-python-headless (le module xphoto).

import json, os, sys
import cv2
import numpy as np

RACINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")


def lettres(img, boite, seuil=170, sat=70):
    """Ses lettres blanches dans la boîte (et leur bord adouci)."""
    x0, y0, x1, y1 = boite
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    m = np.zeros(img.shape[:2], np.uint8)
    sub = hsv[y0:y1, x0:x1]
    m[y0:y1, x0:x1] = ((sub[..., 2] > seuil) & (sub[..., 1] < sat)).astype(np.uint8) * 255
    return m


def encre(img, boite, ecart=55):
    """L'encre sombre d'une marque sur un fond clair (une étiquette, un lavabo) dans la boîte."""
    x0, y0, x1, y1 = boite
    v = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)[..., 2]
    m = np.zeros(img.shape[:2], np.uint8)
    sub = v[y0:y1, x0:x1]
    m[y0:y1, x0:x1] = (sub < np.median(sub) - ecart).astype(np.uint8) * 255
    return cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))


def clair(img, boite, ecart=40):
    """Les lettres claires d'une marque sur un fond plus sombre (un nom blanc sur un tube rose) dans la boîte."""
    x0, y0, x1, y1 = boite
    v = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)[..., 2]
    m = np.zeros(img.shape[:2], np.uint8)
    sub = v[y0:y1, x0:x1]
    m[y0:y1, x0:x1] = (sub > np.median(sub) + ecart).astype(np.uint8) * 255
    return cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))


def mesurer(chemin, boite=None):
    img = cv2.imread(chemin)
    h, w = img.shape[:2]
    boite = boite or [0, 0, w, h]
    m = lettres(img, boite, 235, 40) > 0
    rangs = np.where(m.sum(1) > 3)[0]
    if not len(rangs):
        print("aucune ligne blanche")
        return
    groupes, debut, prec = [], rangs[0], rangs[0]
    for r in rangs[1:]:
        if r - prec > 3:
            groupes.append((debut, prec))
            debut = r
        prec = r
    groupes.append((debut, prec))
    print(f"{chemin} : {w} × {h}")
    for a, b in groupes:
        cols = np.where(m[a : b + 1].sum(0) > 0)[0]
        print(f"  ligne y {a}-{b} (haut {b - a + 1}) · x {cols.min()}-{cols.max()} · milieu {(cols.min() + cols.max()) / 2:.1f}")


def effacer(post_id):
    p = json.load(open(os.path.join(RACINE, "posts", f"{post_id}.json"), encoding="utf8"))
    for i, s in enumerate(p["slides"], 1):
        if s.get("gabarit") != "photo":
            continue
        e = s.get("effacer") or {}
        img = cv2.imread(os.path.join(RACINE, s["image"]))
        trou = np.zeros(img.shape[:2], np.uint8)
        for b in e.get("textes", []):
            trou |= lettres(img, b)
        # Seulement ses lettres près de ses mots (le masque de cli-masque.ts), et ses mots eux-mêmes.
        chemin = os.path.join(RACINE, (s.get("fond") or "").replace(".jpg", ".masque.png"))
        if os.path.exists(chemin):
            mots = cv2.imread(chemin, cv2.IMREAD_GRAYSCALE)
            pres = cv2.dilate(mots, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (25, 25)))
            trou = (trou & pres) | (mots > 60).astype(np.uint8) * 255
        # Leurs bords adoucis et leur ombre.
        # `meilleur` (grandes lettres sur un fond structuré : façades, ferronneries) : un masque plus serré et la
        # reconstruction FSR la plus fine (environ 5 min par slide), sinon la rapide.
        meilleur = bool(e.get("meilleur"))
        d = 7 if meilleur else 11
        trou = cv2.dilate(trou, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (d, d)))
        # Les lettres claires d'une marque (« Hatch » sur sa boîte, un nom blanc sur un emballage) : sans le filtre de ses mots.
        for b in e.get("claires", []):
            trou |= cv2.dilate(lettres(img, b), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))) | clair(img, b)
        for b in e.get("marques", []):
            trou |= encre(img, b)
        for x0, y0, x1, y1 in e.get("blocs", []):
            trou[y0:y1, x0:x1] = 255
        if e.get("uni"):
            # Une capture à fond uni : sa couleur (la médiane hors du trou).
            couleur = np.median(img[trou == 0].reshape(-1, 3), axis=0)
            out = img.copy()
            out[trou > 0] = couleur
        else:
            out = np.zeros_like(img)
            cv2.xphoto.inpaint(img, 255 - trou, out, cv2.xphoto.INPAINT_FSR_BEST if meilleur else cv2.xphoto.INPAINT_FSR_FAST)
        # Ses textes sur un fond blanc uni (ses listes de produits) : la boîte repeinte de la couleur de son bord.
        for x0, y0, x1, y1 in e.get("blanc", []):
            bord = np.concatenate([out[y0, x0:x1], out[y1 - 1, x0:x1], out[y0:y1, x0], out[y0:y1, x1 - 1]])
            out[y0:y1, x0:x1] = np.median(bord, axis=0)
        dest = s.get("fond") or f"images/propre/{s['image'].split('/')[-2]}/{i}.jpg"
        os.makedirs(os.path.dirname(os.path.join(RACINE, dest)), exist_ok=True)
        cv2.imwrite(os.path.join(RACINE, dest), out, [cv2.IMWRITE_JPEG_QUALITY, 95])
        print(f"{post_id} slide {i} : {dest} ({int((trou > 0).sum())} px retirés)")


if __name__ == "__main__":
    a = sys.argv[1:]
    if not a:
        sys.exit("usage : npm run effacer -- <ma-NNN> | --mesurer <image> [x0,y0,x1,y1]")
    if a[0] == "--mesurer":
        mesurer(a[1], [int(v) for v in a[2].split(",")] if len(a) > 2 else None)
    else:
        import subprocess
        subprocess.run(["node", os.path.join(RACINE, "atelier", "cli-masque.ts"), a[0]], check=True)
        effacer(a[0])
