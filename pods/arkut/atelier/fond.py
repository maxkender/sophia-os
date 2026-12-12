"""Usage : npm run fond -- <ak-NNN> [--rapide]

Retire SON texte d'une slide, SANS IA : pour chaque slide du post qui a `effacer`
({ "zone": [x, y, l, h], "seuil": 200, "dilate": 5 } sur 1080 × 1920 ; "sombre": true pour un
texte foncé sur fond clair), un masque des pixels clairs (ou foncés) de son texte dans la zone (sa carte de citation, son sous-titre),
élargi de `dilate` px, puis la reconstruction FSR d'OpenCV (cv2.xphoto.inpaint,
INPAINT_FSR_BEST : une méthode de traitement du signal, aucun modèle appris) refait
la photo dessous. Écrit images/fond/<son post>/<n>.jpg et pose `fond` sur la slide :
le rendu part de ce fond. Écrit aussi sortie/fonds/<ak>-<n>.jpg : REGARDE chaque fond
seul avant de livrer (une trace de lettre, une ombre, un objet abîmé ?).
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
    e = s.get("effacer")
    if not e:
        continue
    img = cv2.imread(os.path.join(racine, s["image"]))
    gris = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    masque = np.zeros(gris.shape, np.uint8)
    # Plusieurs zones possibles (ses deux sous-titres, une carte et son tampon) : une liste.
    for z in e if isinstance(e, list) else [e]:
        x, y, l, h = z["zone"]
        morceau = gris[y : y + h, x : x + l]
        # `sombre` : son texte est foncé sur un fond clair (sa carte manuscrite au feutre noir).
        lettres = morceau <= z.get("seuil", 120) if z.get("sombre") else morceau >= z.get("seuil", 200)
        m = np.zeros(gris.shape, np.uint8)
        m[y : y + h, x : x + l] = lettres.astype(np.uint8) * 255
        d = z.get("dilate", 5)
        masque |= cv2.dilate(m, np.ones((2 * d + 1, 2 * d + 1), np.uint8))
    sortie = img.copy()
    cv2.xphoto.inpaint(img, 255 - masque, sortie, mode)
    dossier = os.path.join(racine, "images", "fond", os.path.basename(os.path.dirname(s["image"])))
    os.makedirs(dossier, exist_ok=True)
    nom = os.path.basename(s["image"])
    cv2.imwrite(os.path.join(dossier, nom), sortie, [cv2.IMWRITE_JPEG_QUALITY, 95])
    cv2.imwrite(os.path.join(racine, "sortie", "fonds", f"{pid}-{i}.jpg"), sortie, [cv2.IMWRITE_JPEG_QUALITY, 90])
    s["fond"] = os.path.relpath(os.path.join(dossier, nom), racine)
    print(f"#{i} : {int(masque.sum() / 255)} px retouchés → {s['fond']} (à regarder : sortie/fonds/{pid}-{i}.jpg)")
json.dump(post, open(chemin, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
open(chemin, "a", encoding="utf-8").write("\n")
