"""Usage : npm run fond -- <pa-NNN> [--rapide]

Retire SES textes d'une slide, SANS IA (comme les podz 62 à 66) : pour chaque slide du
post qui a `effacer` (une liste de { "zone": [x, y, l, h], "seuil": 200, "dilate": 7, "contour": false }
sur 1080 × 1920), un masque des pixels clairs de son texte dans chaque zone, élargi de
`dilate` px (son ombre de texte TikTok avec), puis la reconstruction FSR d'OpenCV
(cv2.xphoto.inpaint, INPAINT_FSR_BEST : du traitement du signal, aucun modèle appris)
refait la photo dessous. Écrit images/retouche/<son post>/<n>.jpg et pose `retouche`
sur la slide : le rendu part d'elle. Écrit aussi sortie/fonds/<pa>-<n>.jpg : REGARDE
chaque fond seul avant de livrer (une trace de lettre, une ombre, un objet abîmé ?).
Prérequis : pip install opencv-contrib-python-headless (une fois par session).
"""
import json, os, sys
import cv2
import numpy as np

args = sys.argv[1:]
if not args:
    sys.exit(__doc__)
pid = args[0]
mode = cv2.xphoto.INPAINT_FSR_FAST if "--rapide" in args else cv2.xphoto.INPAINT_FSR_BEST
racine = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
chemin = os.path.join(racine, "posts", f"{pid}.json")
post = json.load(open(chemin, encoding="utf-8"))
os.makedirs(os.path.join(racine, "sortie", "fonds"), exist_ok=True)
for i, s in enumerate(post["slides"], start=1):
    zones = s.get("effacer")
    if not zones or not s.get("image"):
        continue
    img = cv2.imread(os.path.join(racine, s["image"]))
    gris = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    masque = np.zeros(gris.shape, np.uint8)
    for e in zones:
        x, y, l, h = e["zone"]
        m = np.zeros(gris.shape, np.uint8)
        m[y : y + h, x : x + l] = (gris[y : y + h, x : x + l] >= e.get("seuil", 200)).astype(np.uint8) * 255
        if e.get("contour"):
            # Son texte détouré : seulement le blanc qui touche son contour noir (pas les clairs du dessin).
            noir = cv2.dilate((gris <= 40).astype(np.uint8) * 255, np.ones((13, 13), np.uint8))
            m = np.minimum(m, noir)
        d = e.get("dilate", 7)
        m = cv2.dilate(m, np.ones((2 * d + 1, 2 * d + 1), np.uint8))
        masque = np.maximum(masque, m)
    sortie = img.copy()
    cv2.xphoto.inpaint(img, 255 - masque, sortie, mode)
    dossier = os.path.join(racine, "images", "retouche", os.path.basename(os.path.dirname(s["image"])))
    os.makedirs(dossier, exist_ok=True)
    nom = os.path.basename(s["image"])
    cv2.imwrite(os.path.join(dossier, nom), sortie, [cv2.IMWRITE_JPEG_QUALITY, 95])
    cv2.imwrite(os.path.join(racine, "sortie", "fonds", f"{pid}-{i}.jpg"), sortie, [cv2.IMWRITE_JPEG_QUALITY, 90])
    s["retouche"] = os.path.relpath(os.path.join(dossier, nom), racine)
    print(f"#{i} : {int(masque.sum() / 255)} px retouchés → {s['retouche']} (à regarder : sortie/fonds/{pid}-{i}.jpg)")
json.dump(post, open(chemin, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
