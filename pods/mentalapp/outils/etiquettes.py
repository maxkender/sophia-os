# Étiquettes d'un graphique 2x2 : texte sombre sur le fond uni, hors vignettes.
import sys, json
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
chemin, sortie_json, sortie_png = sys.argv[1:4]
zone = [int(v) for v in sys.argv[4].split(',')] if len(sys.argv) > 4 else None  # x0,y0,x1,y1
im = Image.open(chemin).convert('RGB'); a = np.asarray(im).astype(int)
H, W, _ = a.shape
fond = np.median(a[5:40, 5:40].reshape(-1, 3), axis=0)
dist = np.abs(a - fond).sum(axis=2)
nonfond = dist > 45
lab, n = nd.label(nonfond)
objs = nd.find_objects(lab)
vign = np.zeros((H, W), bool)
for i, sl in enumerate(objs):
    h = sl[0].stop - sl[0].start; w = sl[1].stop - sl[1].start
    if h >= 40 and w >= 40 and (lab[sl] == i + 1).sum() > 0.35 * h * w:
        vign[max(0, sl[0].start - 3):sl[0].stop + 3, max(0, sl[1].start - 3):sl[1].stop + 3] = True
lum = 0.299 * a[..., 0] + 0.587 * a[..., 1] + 0.114 * a[..., 2]
texte = (lum < 120) & ~vign
if zone:
    m = np.zeros_like(texte); m[zone[1]:zone[3], zone[0]:zone[2]] = True; texte &= m
# traits longs (axes) retirés
lab2, n2 = nd.label(texte)
for i, sl in enumerate(nd.find_objects(lab2)):
    h = sl[0].stop - sl[0].start; w = sl[1].stop - sl[1].start
    if h > 30 or w > 120 and h < 5: texte[sl][lab2[sl] == i + 1] = False
# lignes : dilatation horizontale, puis étiquettes : dilatation verticale
lig, nl = nd.label(nd.binary_dilation(texte, structure=np.ones((3, 13))))
lignes = []
for i, sl in enumerate(nd.find_objects(lig)):
    sub = texte[sl] & (lig[sl] == i + 1)
    ys, xs = np.nonzero(sub)
    if len(ys) < 15: continue
    lignes.append([int(sl[1].start + xs.min()), int(sl[0].start + ys.min()), int(xs.max() - xs.min() + 1), int(ys.max() - ys.min() + 1)])
# regrouper les lignes empilées (écart vertical < 8, recouvrement horizontal)
lignes.sort(key=lambda b: (b[1], b[0]))
groupes = []
for b in lignes:
    for g in groupes:
        d = g[-1]
        cx_b = b[0] + b[2] / 2; cx_d = d[0] + d[2] / 2
        if 0 <= b[1] - (d[1] + d[3]) < 9 and abs(cx_b - cx_d) < 40:
            g.append(b); break
    else:
        groupes.append([b])
groupes.sort(key=lambda g: (g[0][1], g[0][0]))
json.dump(groupes, open(sortie_json, 'w'))
d = ImageDraw.Draw(im)
for k, g in enumerate(groupes):
    for b in g: d.rectangle([b[0], b[1], b[0] + b[2], b[1] + b[3]], outline=(230, 0, 0))
    d.text((g[0][0] + g[0][2] + 2, g[0][1] - 4), str(k), fill=(0, 0, 255))
im.save(sortie_png)
print(len(groupes))
