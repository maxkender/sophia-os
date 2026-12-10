"""Usage : npm run fond -- <cg-NNN> [--dilate 6] [--rapide]

Retire SES textes de ses slides, SANS IA : pour chaque slide du post, un masque des pixels
clairs de son texte dans les zones `titre`, `texte`, `legende` et `masque` (sans `efface`),
élargi de --dilate px (son liseré et son ombre portée), puis la reconstruction FSR d'OpenCV
(cv2.xphoto.inpaint, INPAINT_FSR_BEST : une méthode de traitement du signal, aucun modèle
appris) refait la photo dessous. Écrit images/fond/<son post>/<n>.jpg et pose `fond` sur la
slide du post : le rendu part de ce fond et n'efface plus rien (atelier/slides.ts).
Prérequis : pip install opencv-contrib-python-headless (une fois par session).
Regarde toujours le fond seul (sortie/fonds/) avant de livrer : une trace, un objet abîmé ?
Élargis ou resserre la zone, ou garde l'ancienne retouche pour cette slide (retire `fond`).
"""
import json, os, sys
import cv2
import numpy as np

args = sys.argv[1:]
pid = args[0]
dil = int(args[args.index("--dilate") + 1]) if "--dilate" in args else 6
mode = cv2.xphoto.INPAINT_FSR_FAST if "--rapide" in args else cv2.xphoto.INPAINT_FSR_BEST
racine = os.path.join(os.path.dirname(__file__), "..")
chemin = os.path.join(racine, "posts", f"{pid}.json")
post = json.load(open(chemin))
os.makedirs(os.path.join(racine, "sortie", "fonds"), exist_ok=True)
for n, s in enumerate(post["slides"], 1):
    zs = [z for z in s["zones"] if z["type"] in ("titre", "texte", "legende", "masque") and "efface" not in z]
    if not zs:
        continue
    im = cv2.imread(os.path.join(racine, s["image"]))
    masque = np.zeros(im.shape[:2], np.uint8)
    for z in zs:
        x, y, l, h = z["box"]
        sub = im[y:y + h, x:x + l].astype(int)
        seuil = z.get("seuil", 200)
        # seuil au-dessus de 230 (cg-014) : pris tel quel, pour ne prendre que son texte blanc sur une page claire
        masque[y:y + h, x:x + l][sub.min(axis=2) > (seuil if seuil > 230 else seuil - 30)] = 255
    masque = cv2.dilate(masque, np.ones((3, 3), np.uint8), iterations=dil)
    dst = np.zeros_like(im)
    cv2.xphoto.inpaint(im, 255 - masque, dst, mode)
    dossier = os.path.join(racine, "images", "fond", s["image"].split("/")[2])
    os.makedirs(dossier, exist_ok=True)
    sortie = os.path.join(dossier, f"{s['image'].split('/')[3]}")
    cv2.imwrite(sortie, dst, [cv2.IMWRITE_JPEG_QUALITY, 95])
    cv2.imwrite(os.path.join(racine, "sortie", "fonds", f"{pid}_{n}.jpg"), dst, [cv2.IMWRITE_JPEG_QUALITY, 85])
    s["fond"] = os.path.relpath(sortie, racine)
    print(f"{pid} #{n} : {s['fond']}")
json.dump(post, open(chemin, "w"), ensure_ascii=False, indent=1)
