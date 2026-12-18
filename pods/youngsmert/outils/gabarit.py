# Gabarit des remakes @youngsmertoo : mesure SES slides (son bandeau, ses lignes
# de texte) et calcule les blocs (taille, pas, lignes de base, zone) en posant
# SES textes (anglais) dans nos polices : la taille est celle qui donne la
# largeur de SES lignes. Utilisé par posts/gen-ys-NNN.py.
#   mesurer(chemin) -> (fond, bas_du_bandeau, lignes [(haut, bas, x0, x1)])
#   blocs(chemin, [(id, police, [ses lignes en anglais], indices de ses lignes[, largeur imposée])], cx=720)
# Un titre d'une ligne prend une largeur imposée (1320) : ses titres traduits
# peuvent être plus longs que le sien.
import os
import numpy as np
from PIL import Image, ImageFont

ICI = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.dirname(ICI)
POLICES = {
    "titre": os.path.join(RACINE, "polices", "Archivo-Condense-800.ttf"),
    "etroit": os.path.join(RACINE, "polices", "Archivo-Condense-800.ttf"),
    "corps": os.path.join(RACINE, "polices", "ArchivoBlack-400.ttf"),
}
ESPACEMENT = {"titre": 0.02, "etroit": 0.02, "corps": 0.0}
ENCRE = "#151515"


def mesurer(chemin):
    a = np.asarray(Image.open(os.path.join(RACINE, chemin)).convert("RGB")).astype(int)
    fond = np.median(a[2:6, :].reshape(-1, 3), 0)
    # Le bandeau va jusqu'au bord : ses huit colonnes de gauche et de droite
    # sont de son fond (son texte ne les touche pas) ; la photo, non.
    bords = np.concatenate([a[:, :8], a[:, -8:]], 1)
    net = (np.abs(bords - fond).sum(2) < 30).mean(1)
    bas = a.shape[0]
    for y in range(a.shape[0] - 8):
        if all(net[y + k] < 0.5 for k in range(8)):
            bas = y
            break
    sombre = a.sum(2) < 250
    lignes, dedans = [], False
    for y in range(bas):
        d = sombre[y, 20:-20].sum() > 2
        if d and not dedans:
            s, dedans = y, True
        if not d and dedans:
            xs = np.where(sombre[s:y].any(0))[0]
            lignes.append((s, y, int(xs.min()), int(xs.max())))
            dedans = False
    # Une photo aux bords clairs (salle, ring blanc) trompe les colonnes du
    # bord : le bandeau s'arrête aussi à la première ligne, sous son texte,
    # dont moins de la moitié des pixels sont de son fond.
    if lignes:
        part = (np.abs(a - fond).sum(2) < 30).mean(1)
        y = lignes[-1][1]
        while y < bas and part[y] > 0.5:
            y += 1
        bas = min(bas, y)
        lignes = [l for l in lignes if l[0] < bas]
    hexa = "#%02X%02X%02X" % tuple(int(v) for v in fond)
    return hexa, bas, lignes


def largeur(police, texte, taille):
    f = ImageFont.truetype(POLICES[police], 100)
    return taille / 100 * f.getlength(texte) + ESPACEMENT[police] * taille * (len(texte) - 1)


def haut_encre(police, texte, taille):
    """Le haut de l'encre d'une ligne, au-dessus de sa ligne de base (px, positif)."""
    f = ImageFont.truetype(POLICES[police], max(1, round(taille)))
    return -f.getbbox(texte, anchor="ls")[1] * taille / max(1, round(taille))


def blocs(chemin, specs, cx=720, marge_largeur=24):
    fond, bas, lignes = mesurer(chemin)
    out, precedent = [], None
    for spec in specs:
        id_, police, textes, idx = spec[:4]
        force = spec[4] if len(spec) > 4 else None
        ls = [lignes[i] for i in idx]
        assert len(ls) == len(textes), (chemin, id_, len(ls), len(textes))
        # La taille : celle qui donne la largeur de SES lignes (les plus longues).
        w = [l[3] - l[2] + 1 for l in ls]
        cand = sorted(zip(w, textes), reverse=True)[: max(1, len(w) // 2 + 1)]
        tailles = [ww / (largeur(police, t, 100) / 100) for ww, t in cand]
        taille = round(float(np.median(tailles)), 1)
        bases = [l[0] + haut_encre(police, t, taille) for l, t in zip(ls, textes)]
        pas = round(float(np.mean(np.diff(bases))), 1) if len(bases) > 1 else round(taille * 1.2, 1)
        b = dict(id=id_, police=police, taille=taille, pas=pas, espacement=ESPACEMENT[police], couleur=ENCRE,
                 cx=cx, largeur=force or (max(w) + marge_largeur), base=round(bases[0], 1), min=6, max=bas - 2,
                 zone=[0, 0, 1440, bas])
        if precedent is not None:
            b["suit"] = precedent[0]
            b["ecart"] = round(bases[0] - precedent[1], 1)
        out.append(b)
        precedent = (id_, bases[-1])
    return fond, bas, out


def equilibre(texte, police, taille, larg):
    """Coupe chaque phrase trop large pour `larg` à `taille` en autant de lignes qu'il faut (2 ou 3),
    de largeurs proches, de préférence après une ponctuation (« Learn how to speak so you / can learn
    how to think. »), jamais un mot seul."""
    import itertools
    out = []
    for p in texte.split("\n"):
        mots = p.split(" ")
        if largeur(police, p, taille) <= larg or len(mots) < 4:
            out.append(p)
            continue
        meilleur = None
        for k in (2, 3):
            for coupes in itertools.combinations(range(2, len(mots) - 1), k - 1):
                bornes = (0,) + coupes + (len(mots),)
                if any(b - a < 2 for a, b in zip(bornes, bornes[1:])):
                    continue
                lignes = [" ".join(mots[a:b]) for a, b in zip(bornes, bornes[1:])]
                w = max(largeur(police, l, taille) for l in lignes)
                cout = w * (0.85 ** sum(mots[c - 1][-1] in ".,;:" for c in coupes))
                if w <= larg and (meilleur is None or cout < meilleur[0]):
                    meilleur = (cout, lignes)
            if meilleur:
                break
        out += meilleur[1] if meilleur else [p]
    return "\n".join(out)
