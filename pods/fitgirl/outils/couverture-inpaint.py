# Usage : python3 outils/couverture-inpaint.py <slide.jpg> x y l h [dilatation]
#
# Sa couverture photo dont le texte blanc (et son ombre) est posé sur un fond
# trop varié pour la recopie du rendu (`recopie` : pensée pour un sol uni) :
# ses lettres blanches de la zone, dilatées pour prendre leur ombre douce, sont
# effacées par inpainting classique (OpenCV, méthode de Telea : diffusion des
# pixels voisins, SANS IA), et la slide est réécrite en place. Le reste de sa
# photo n'est pas touché. Demande `pip install opencv-python-headless`.
import sys
import cv2
import numpy as np

f, x, y, l, h = sys.argv[1], *map(int, sys.argv[2:6])
dil = int(sys.argv[6]) if len(sys.argv) > 6 else 16
im = cv2.imread(f)
m = np.zeros(im.shape[:2], np.uint8)
m[y:y + h, x:x + l] = (im[y:y + h, x:x + l].min(axis=2) > 200).astype(np.uint8) * 255
m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)), iterations=dil)
cv2.imwrite(f, cv2.inpaint(im, m, 15, cv2.INPAINT_TELEA), [cv2.IMWRITE_JPEG_QUALITY, 95])
print(f"{f} : {int((m > 0).sum())} px effacés")
