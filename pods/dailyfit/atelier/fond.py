"""Usage : npm run fond -- <df-NNN> [--rapide]

Retire SON texte d'une slide, SANS IA : pour chaque slide du post qui a `effacer`
({ "zones": [[x, y, l, h], …], "seuil": 150, "dilate": 5, "tout": [[x, y, l, h]] } sur
1080 × 1440), un masque des pixels SOMBRES de son texte dans les zones (son numéro,
son titre noir, sa phrase, le sous-titre bleu canard de la couverture), plus chaque
rectangle de `tout` recouvert par son fond voisin (une illustration à retirer, sous la
carte Calyra) ; le masque élargi de `dilate` px, puis la reconstruction FSR d'OpenCV (cv2.xphoto.inpaint,
INPAINT_FSR : une méthode de traitement du signal, aucun modèle appris) refait son
fond menthe dessous. Écrit images/fond/<son post>/<n>.jpg et pose `fond` sur la slide :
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
rapide = "--rapide" in args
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
    for x, y, l, h in e.get("zones", []):
        morceau = gris[y : y + h, x : x + l]
        masque[y : y + h, x : x + l] = np.maximum(masque[y : y + h, x : x + l], (morceau <= e.get("seuil", 150)).astype(np.uint8) * 255)
    # `rects` : des rectangles retouchés en entier (ses icônes, sur son fond uni).
    for x, y, l, h in e.get("rects", []):
        masque[y : y + h, x : x + l] = 255
    d = e.get("dilate", 5)
    masque = cv2.dilate(masque, np.ones((2 * d + 1, 2 * d + 1), np.uint8))
    sortie = img.copy()
    mode = cv2.xphoto.INPAINT_FSR_FAST if rapide else cv2.xphoto.INPAINT_FSR_BEST
    cv2.xphoto.inpaint(img, 255 - masque, sortie, mode)
    # `telea` : un grand rectangle (son illustration sous la carte Calyra) retouché par TELEA d'OpenCV (rapide, aucun modèle appris).
    if e.get("telea"):
        mt = np.zeros(gris.shape, np.uint8)
        for x, y, l, h in e["telea"]:
            mt[y : y + h, x : x + l] = 255
        sortie = cv2.inpaint(sortie, mt, 9, cv2.INPAINT_TELEA)
    # `aplat` : un rectangle sur SON fond parfaitement uni (écart-type nul, @fit.zone86) : rempli de la couleur de son fond,
    # prise sur le bord du rectangle (refusé si ce bord n'est pas uni).
    for x, y, l, h in e.get("aplat", []):
        bord = np.concatenate([img[y, x : x + l], img[y + h - 1, x : x + l], img[y : y + h, x], img[y : y + h, x + l - 1]])
        if bord.std(0).max() > 2.5:
            sys.exit(f"#{i} : le bord de l'aplat {[x, y, l, h]} n'est pas uni ({bord.std(0).max():.1f}) : prends `zones` ou `rects`")
        sortie[y : y + h, x : x + l] = np.median(bord, 0).astype(np.uint8)
    # `tout` ([x, y, l, h, dx]) : une illustration entière, trop grande pour la retouche :
    # recouverte par SON fond voisin (le même rectangle décalé de dx px, à droite par
    # défaut), aux bords fondus. Aucune image générée : son propre fond menthe.
    for x, y, l, h, *dx in e.get("tout", []):
        dx = dx[0] if dx else l + 20
        b = 40
        y0, y1 = max(0, y - b), min(img.shape[0], y + h + b)
        x0, x1 = max(0, x - b), min(img.shape[1], x + l + b)
        alpha = np.zeros((y1 - y0, x1 - x0), np.float32)
        alpha[y - y0 : y - y0 + h, x - x0 : x - x0 + l] = 1
        alpha = cv2.GaussianBlur(cv2.dilate(alpha, np.ones((b + 1, b + 1), np.uint8)), (0, 0), b / 2.5)[..., None]
        voisin = sortie[y0:y1, x0 + dx : x1 + dx].astype(np.float32)
        sortie[y0:y1, x0:x1] = (alpha * voisin + (1 - alpha) * sortie[y0:y1, x0:x1].astype(np.float32)).astype(np.uint8)
    dossier = os.path.join(racine, "images", "fond", os.path.basename(os.path.dirname(s["image"])))
    os.makedirs(dossier, exist_ok=True)
    # Le fond vidé de son illustration (la slide Calyra) a son propre nom : la slide d'origine sert aussi telle quelle.
    # `vide: true` : une de SES slides sans illustration (sa couverture « Morning Habits ») dont on retire tout le texte : son fond nu, le même dans tous ses posts.
    nom = os.path.basename(s["image"]).replace(".jpg", "-vide.jpg") if (e.get("tout") or e.get("vide") or e.get("telea")) else os.path.basename(s["image"])
    cv2.imwrite(os.path.join(dossier, nom), sortie, [cv2.IMWRITE_JPEG_QUALITY, 95])
    cv2.imwrite(os.path.join(racine, "sortie", "fonds", f"{pid}-{i}.jpg"), sortie, [cv2.IMWRITE_JPEG_QUALITY, 90])
    s["fond"] = os.path.relpath(os.path.join(dossier, nom), racine)
    print(f"#{i} : {int(masque.sum() / 255)} px retouchés → {s['fond']} (à regarder : sortie/fonds/{pid}-{i}.jpg)")
json.dump(post, open(chemin, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
open(chemin, "a", encoding="utf-8").write("\n")
