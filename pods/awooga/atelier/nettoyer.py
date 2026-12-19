"""Retire SES légendes posées sur une photo (sans IA) : un masque des lettres
(leur blanc, leur noir, ou toute une case), puis une retouche OpenCV qui
prolonge la photo autour (inpainting de Telea, ou FSR pour une grande case).

Usage :
  python3 atelier/nettoyer.py <sa slide> <sortie> [--blanc x,y,l,h] [--noir x,y,l,h] [--gris x,y,l,h]
         [--couleur x,y,l,h,r,g,b,tolérance] [--plein x,y,l,h] [--glyphes x,y,l,h] [--marge 5] [--fsr]

Il faut opencv-contrib-python-headless (pip). La slide nettoyée reste SA slide
(sa provenance dans `images` du post) ; le rendu y écrit notre texte (bloc à
zone vide [0, 0, 0, 0]).
"""
import sys
import numpy as np
import cv2

args = sys.argv[1:]
src, dst = args[0], args[1]
img = cv2.imread(src)
mask = np.zeros(img.shape[:2], np.uint8)
fonds = []  # (masque d'une case de glyphes, couleur de son fond clair) : repeinte de son fond après la retouche
marge, fsr = 5, False
i = 2
while i < len(args):
    a = args[i]
    if a == "--fsr":
        fsr = True; i += 1; continue
    v = [int(x) for x in args[i + 1].split(",")]
    i += 2
    if a == "--marge":
        marge = v[0]; continue
    x, y, l, h = v[:4]
    box = img[y:y + h, x:x + l].astype(int)
    if a == "--blanc":
        m = (box.min(2) > 185)
    elif a == "--noir":
        m = (box.max(2) < 75)
    elif a == "--gris":
        # Ses petites consignes grises sur un fond clair.
        m = (box.max(2) < 180)
    elif a == "--couleur":
        b, g, r, t = v[6], v[5], v[4], v[7]
        m = (np.abs(box - np.array([b, g, r])).max(2) < t)
    elif a == "--glyphes":
        # Ses petites lettres sombres sur un fond clair, sans les traits du dessin (les composantes longues).
        g = (box.max(2) < 200).astype(np.uint8)
        k, lab, st, _ = cv2.connectedComponentsWithStats(g, 8)
        m = np.zeros(g.shape, bool)
        for j in range(1, k):
            _, _, w, hh, ar = st[j]
            if hh <= 30 and w <= 40 and ar >= 3:
                m |= lab == j
        clair = box[box.min(2) > 225]
        if len(clair):
            mm = np.zeros(img.shape[:2], np.uint8)
            mm[y:y + h, x:x + l] = m.astype(np.uint8) * 255
            fonds.append((mm, np.median(clair, 0)))
    elif a == "--plein":
        m = np.ones(box.shape[:2], bool)
    else:
        raise SystemExit(f"option inconnue {a}")
    mask[y:y + h, x:x + l] |= (m * 255).astype(np.uint8)
if marge:
    mask = cv2.dilate(mask, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * marge + 1, 2 * marge + 1)))
if fsr:
    out = img.copy()
    cv2.xphoto.inpaint(img, 255 - mask, out, cv2.xphoto.INPAINT_FSR_FAST)
else:
    out = cv2.inpaint(img, mask, 7, cv2.INPAINT_TELEA)
for mm, coul in fonds:
    mm = cv2.dilate(mm, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * marge + 3, 2 * marge + 3)))
    out[mm > 0] = coul.astype(np.uint8)
cv2.imwrite(dst, out, [cv2.IMWRITE_JPEG_QUALITY, 95])
print(f"{dst} : {int((mask > 0).sum())} px retouchés")
