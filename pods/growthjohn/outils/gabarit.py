#!/usr/bin/env python3
"""Gabarit d'une slide de @growthwithjohn2 : sa photo (la boîte non blanche la
plus grande) et ses lignes de texte (bandes de pixels sombres hors photo).

    python3 -I outils/gabarit.py images/source/<id>/<n>.jpg

Sort la boîte de la photo [x0, y0, x1, y1] et, pour chaque ligne de texte :
y du haut, y du bas, x de début et de fin (sur blanc, hors photo).
"""
import sys
import numpy as np
from PIL import Image

def boite_photo(a):
    # pixels « pas blancs » (photo) : écart au blanc > 18 sur au moins un canal
    nb = (a.min(axis=2) < 237)
    # le texte est fin : une fenêtre 24×24 pleine à 85 % est de la photo
    k = 24
    h, w = nb.shape
    hh, ww = h // k, w // k
    blocs = nb[:hh * k, :ww * k].reshape(hh, k, ww, k).mean(axis=(1, 3)) > 0.85
    if not blocs.any():
        return None
    # plus grande composante connexe des blocs
    vu = np.zeros_like(blocs)
    meilleur = None
    for i in range(hh):
        for j in range(ww):
            if blocs[i, j] and not vu[i, j]:
                pile = [(i, j)]; vu[i, j] = True; pts = []
                while pile:
                    y, x = pile.pop(); pts.append((y, x))
                    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        u, v = y + dy, x + dx
                        if 0 <= u < hh and 0 <= v < ww and blocs[u, v] and not vu[u, v]:
                            vu[u, v] = True; pile.append((u, v))
                if meilleur is None or len(pts) > len(meilleur):
                    meilleur = pts
    ys = [p[0] for p in meilleur]; xs = [p[1] for p in meilleur]
    y0, y1, x0, x1 = min(ys) * k, (max(ys) + 1) * k, min(xs) * k, (max(xs) + 1) * k
    # affiner au pixel : bords où la colonne / ligne devient non blanche
    def bord(prof, debut, sens):
        p = debut
        while 0 < p < len(prof) - 1 and prof[p + sens] > 0.5:
            p += sens
        return p
    colonnes = nb[y0:y1].mean(axis=0)
    lignes = nb[:, x0:x1].mean(axis=1)
    return [bord(colonnes, x0, -1), bord(lignes, y0, -1), bord(colonnes, x1 - 1, 1) + 1, bord(lignes, y1 - 1, 1) + 1]

def lignes_texte(a, boite):
    sombre = a.max(axis=2) < 110
    if boite:
        x0, y0, x1, y1 = boite
        sombre[max(0, y0 - 4):y1 + 4, max(0, x0 - 4):x1 + 4] = False
    prof = sombre.sum(axis=1)
    res = []; y = 0; h = len(prof)
    while y < h:
        if prof[y] > 0:
            d = y
            while y < h and prof[y] > 0:
                y += 1
            if y - d >= 6:
                xs = np.where(sombre[d:y].any(axis=0))[0]
                res.append((d, y, int(xs.min()), int(xs.max()) + 1))
        y += 1
    return res

for chemin in sys.argv[1:]:
    a = np.asarray(Image.open(chemin).convert("RGB")).astype(np.int16)
    b = boite_photo(a)
    print(chemin, "photo", b)
    for d, f, xa, xb in lignes_texte(a, b):
        print(f"  ligne y {d:4d}–{f:4d} (h {f - d:3d})  x {xa:4d}–{xb:4d}")
