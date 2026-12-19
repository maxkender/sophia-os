"""Usage : npm run fond -- <ak-NNN> [--rapide]

Retire SON texte d'une slide, SANS IA : pour chaque slide du post qui a `effacer`
({ "zone": [x, y, l, h], "seuil": 200, "dilate": 5 } sur 1080 × 1920 ; "sombre": true pour un texte foncé, "rouge": true pour des lettres rouges ; pour un
texte foncé sur fond clair ; "methode": "texture" pour un fond peint, recopié par motifs
INPAINT_SHIFTMAP au lieu de FSR), un masque des pixels clairs (ou foncés) de son texte dans la zone (sa carte de citation, son sous-titre),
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
        if z.get("rouge"):
            # Ses lettres rouges sur une carte claire (« LIVE YOUR LIFE TO THE FULLEST ») : le masque par la teinte.
            hsv = cv2.cvtColor(img[y : y + h, x : x + l], cv2.COLOR_BGR2HSV)
            lettres = ((hsv[..., 0] < 12) | (hsv[..., 0] > 165)) & (hsv[..., 1] > z.get("saturation", 90))
        m = np.zeros(gris.shape, np.uint8)
        m[y : y + h, x : x + l] = lettres.astype(np.uint8) * 255
        d = z.get("dilate", 5)
        masque |= cv2.dilate(m, np.ones((2 * d + 1, 2 * d + 1), np.uint8))
    sortie = img.copy()
    zones = e if isinstance(e, list) else [e]
    if any(z.get("methode") == "texture" for z in zones):
        # Un fond peint ou texturé (« YOU CREATE YOU » sur sa toile) : la reconstruction par
        # recopie de motifs (INPAINT_SHIFTMAP, en Lab), sur le rectangle du masque élargi.
        ys, xs = np.where(masque > 0)
        x0, x1 = max(0, xs.min() - 120), min(img.shape[1], xs.max() + 120)
        y0, y1 = max(0, ys.min() - 120), min(img.shape[0], ys.max() + 120)
        lab = cv2.cvtColor(img[y0:y1, x0:x1], cv2.COLOR_BGR2Lab)
        res = lab.copy()
        cv2.xphoto.inpaint(lab, 255 - masque[y0:y1, x0:x1], res, cv2.xphoto.INPAINT_SHIFTMAP)
        sortie[y0:y1, x0:x1] = cv2.cvtColor(res, cv2.COLOR_Lab2BGR)
    else:
        cv2.xphoto.inpaint(img, 255 - masque, sortie, mode)
    # `lisser` : sur un fond tout en dégradé (son halo cyan), un flou large sur la zone retouchée efface les traces.
    k = max([z.get("lisser", 0) for z in zones] + [0])
    if k:
        flou = cv2.GaussianBlur(sortie, (0, 0), k)
        poids = cv2.GaussianBlur((masque > 0).astype(np.float32), (0, 0), k / 2)[..., None]
        sortie = (sortie * (1 - poids) + flou * poids).astype(np.uint8)
    dossier = os.path.join(racine, "images", "fond", os.path.basename(os.path.dirname(s["image"])))
    os.makedirs(dossier, exist_ok=True)
    nom = os.path.basename(s["image"])
    cv2.imwrite(os.path.join(dossier, nom), sortie, [cv2.IMWRITE_JPEG_QUALITY, 95])
    cv2.imwrite(os.path.join(racine, "sortie", "fonds", f"{pid}-{i}.jpg"), sortie, [cv2.IMWRITE_JPEG_QUALITY, 90])
    s["fond"] = os.path.relpath(os.path.join(dossier, nom), racine)
    print(f"#{i} : {int(masque.sum() / 255)} px retouchés → {s['fond']} (à regarder : sortie/fonds/{pid}-{i}.jpg)")
json.dump(post, open(chemin, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
open(chemin, "a", encoding="utf-8").write("\n")
