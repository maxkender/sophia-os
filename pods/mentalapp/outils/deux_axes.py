# Aide pour les remakes en graphique 2×2 de @usefixate (mode du 12/12, voir AGENT.md).
# Usage : depuis pods/mentalapp, un petit script de post importe ce module
#   import sys; sys.path.insert(0, 'outils'); from deux_axes import Post
#   p = Post('<id>', ['en','fr',...], 'chemin/etiquettes.json')   # sortie de outils/etiquettes.py
#   p.etiquette([3], "same|wake time", ("same|wake time", "...", ...))
#   ... puis p.ecrire()
# Il remplit posts/<id>.json : toutes les détections gardées, chaque texte posé à la main.
import json
import numpy as np
from PIL import Image
from scipy import ndimage as nd

FOND = '#f4f1ea'


def bandes(x, y, l, h, pas=30):
    return [[x, yy, l, min(pas, y + h - yy)] for yy in range(y, y + h, pas)]


class Post:
    def __init__(self, ident, langues, etiquettes=None, slide=2):
        self.id = ident
        self.L = langues
        self.t = json.load(open(f'posts/{ident}.json'))
        self.S = {s['position']: s for s in self.t['slides']}
        for s in self.t['slides']:
            for b in s['blocs']:
                b['action'] = 'garder'
        self.G = json.load(open(etiquettes)) if etiquettes else []
        self.slide = slide
        img = Image.open(f'sources/{ident}/{slide}.jpg')
        self.rgb = np.asarray(img.convert('RGB'))
        self.lum = np.asarray(img.convert('L')).astype(int)
        self.vign = self._vignettes()

    def T(self, *v):
        return {k: (x.split('|') if isinstance(x, str) else x) for k, x in zip(self.L, v)}

    def _vignettes(self):
        a = self.rgb.astype(int)
        H, W, _ = a.shape
        fond = np.median(a[5:40, 5:40].reshape(-1, 3), axis=0)
        lab, _ = nd.label(np.abs(a - fond).sum(axis=2) > 45)
        v = np.zeros((H, W), bool)
        for i, sl in enumerate(nd.find_objects(lab)):
            h = sl[0].stop - sl[0].start
            w = sl[1].stop - sl[1].start
            if h >= 40 and w >= 40 and (lab[sl] == i + 1).sum() > 0.35 * h * w:
                v[max(0, sl[0].start - 4):sl[0].stop + 4, max(0, sl[1].start - 6):sl[1].stop + 6] = True
        return v

    def couleur(self, b):
        x, y, w, h = b
        sub = self.rgb[y:y + h, x:x + w].reshape(-1, 3).astype(int)
        l = sub.mean(axis=1)
        return '#%02x%02x%02x' % tuple(np.median(sub[l < l.min() + 40], axis=0).astype(int))

    def _etendue(self, x0, x1, y0, y1):
        sub = self.lum[y0:y1, x0:x1] < 120
        xs = np.nonzero(sub.any(axis=0))[0]
        ys = np.nonzero(sub.any(axis=1))[0]
        return [int(x0 + xs.min()), int(y0 + ys.min()), int(xs.max() - xs.min() + 1), int(ys.max() - ys.min() + 1)]

    def _scinder(self, b):
        x, y, w, h = b
        if h < 30:
            return [b]
        prof = (self.lum[y:y + h, x:x + w] < 120).sum(axis=1)
        a, z = int(h * 0.3), int(h * 0.7)
        cut = a + int(np.argmin(prof[a:z]))
        return [self._etendue(x, x + w, y, y + cut), self._etendue(x, x + w, y + cut + 1, y + h)]

    def lignes(self, idx, n):
        out = []
        for i in idx:
            for b in self.G[i]:
                out += self._scinder(b)
        rangs = []
        for b in sorted(out, key=lambda b: b[1] + b[3] / 2):
            c = b[1] + b[3] / 2
            if rangs and abs(c - rangs[-1][0]) < 12:
                rangs[-1][1].append(b)
            else:
                rangs.append([c, [b]])
        lig = [[min(b[0] for b in r), min(b[1] for b in r), max(b[0] + b[2] for b in r) - min(b[0] for b in r),
                max(b[1] + b[3] for b in r) - min(b[1] for b in r)] for _, r in rangs]
        assert len(lig) == n, (idx, lig)
        return lig

    def libre(self, lig):
        x = min(l[0] for l in lig)
        y = min(l[1] for l in lig)
        x1 = max(l[0] + l[2] for l in lig)
        y1 = max(l[1] + l[3] for l in lig)
        cx = (x + x1) // 2
        g0, d0 = (64, 532) if cx < 540 else (548, 1016)
        rows = self.vign[y - 2:y1 + 2]
        g = cx
        while g > g0 and not rows[:, g].any():
            g -= 1
        d = cx
        while d < d0 and not rows[:, d].any():
            d += 1
        return [int(g + 2), int(d - 2)]

    @staticmethod
    def bloc(i, lignes, en, textes, libre, couleur='#1f1e1a', align='centre', graisse=400, taille=None, fond=FOND):
        xs = [l[0] for l in lignes]
        ys = [l[1] for l in lignes]
        b = {'id': i, 'boite': [min(xs), min(ys), max(l[0] + l[2] for l in lignes) - min(xs), max(l[1] + l[3] for l in lignes) - min(ys)],
             'lignes': lignes, 'alignement': align, 'couleur': couleur, 'fond': fond, 'libre': libre, 'probable': 'texte',
             'action': 'traduire', 'graisse': graisse, 'en': en, 'textes': textes}
        if taille:
            b['taille'] = taille
        return b

    @staticmethod
    def efface(i, x, y, l, h, fond=FOND):
        return {'id': i, 'boite': [x, y, l, h], 'lignes': bandes(x, y, l, h), 'alignement': 'centre', 'couleur': '#111111', 'fond': fond,
                'libre': [0, 1080], 'probable': 'autre', 'action': 'effacer', 'en': [], 'textes': {}}

    def etiquette(self, idx, en, traductions, align=None):
        ens = en.split('|')
        lig = self.lignes(idx, len(ens))
        libre = self.libre(lig) if not align else ([62, 534] if lig[0][0] < 540 else [548, 1018])
        k = sum(1 for b in self.S[self.slide]['blocs'] if b['id'].startswith('e') and b['action'] == 'traduire')
        b = self.bloc(f'e{k}', lig, ens, self.T(*traductions), libre, self.couleur(lig[0]), align or 'centre')
        self.S[self.slide]['blocs'].append(b)
        return b

    def ajoute(self, position, *blocs):
        self.S[position]['blocs'].extend(blocs)

    def ecrire(self):
        json.dump(self.t, open(f'posts/{self.id}.json', 'w'), ensure_ascii=False, indent=1)
