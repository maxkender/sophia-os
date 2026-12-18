# Le gabarit commun des remakes gj-002 et suivants (ses mesures, relevées par
# outils/gabarit.py, sont les mêmes d'un post à l'autre) : chaque
# posts/gen-gj-NNN.py donne ses boîtes, ses lignes de base et ses textes, et
# `ecrire_post` écrit posts/gj-NNN.json.
import json
import os

ICI = os.path.dirname(os.path.abspath(__file__))
LANGUES = ["en", "tr", "hu", "pt-BR", "sr", "it", "pl"]

# Titre 82 px au pas de 89, texte 48,6 px au pas de 53, marge gauche 110,
# lignes pleines jusqu'au bord droit de ses photos (972).
TT, PT = 82, 89
TX, PX = 48.6, 53
X, LARG = 110, 862
NOIR = "#000000"
MARGE = 18
# L'écran d'un téléphone sur la fiche App Store de Bovary (645 × 1398) : x 68–576, sous l'îlot (y ≥ 446).
ECRAN_X, ECRAN_L, ECRAN_Y, ECRAN_BAS = 68, 508, 446, 1398


def titre(base, max_, lignes=2):
    """Son titre, ancré par sa DERNIÈRE ligne (`base`) : plus long, il monte."""
    return {"id": "titre", "taille": TT, "pas": PT, "couleur": NOIR, "x": X, "largeur": LARG, "base": base, "max": max_,
            "ancre": "bas", "lignesMax": lignes}


def texte(ecart, max_=1250, id_="texte", suit="titre"):
    return {"id": id_, "taille": TX, "pas": PX, "couleur": NOIR, "x": X, "largeur": LARG, "base": 0,
            "suit": suit, "ecart": ecart, "autour": True, "marge": MARGE, "max": max_}


def colle(t):
    """Ses paragraphes ne finissent jamais sur un mot seul : les deux derniers mots, collés (espace insécable)."""
    def un(p):
        mots = p.split(" ")
        if len(mots) < 4 or len(mots[-2]) + len(mots[-1]) > 19:  # trop large pour sa colonne à côté d'une photo
            return p
        return " ".join(mots[:-2]) + " " + mots[-2] + "\u00a0" + mots[-1]
    return "\n".join(un(p) for p in t.split("\n"))


def recadrage(cadre):
    """L'écran du téléphone recadré aux proportions de SON cadre (le plus large possible, depuis le haut de l'écran)."""
    _, _, l, h = cadre
    w = ECRAN_L
    hh = round(w * h / l)
    if ECRAN_Y + hh > ECRAN_BAS:
        hh = ECRAN_BAS - ECRAN_Y
        w = round(hh * l / h)
    x = ECRAN_X + (ECRAN_L - w) // 2
    return [x, ECRAN_Y, w, hh]


def ecrire_post(id_, post_id, vues, publie_le, couv, s, legendes, musique, mise, notes):
    """`mise` : {n: (boîte [x, y, l, h], base de la dernière ligne du titre, lignes permises, écart du texte)} ;
    la slide de pub (sa capture) porte un 5e élément : l'écran de Bovary."""
    url = f"https://www.tiktok.com/@growthwithjohn2/photo/{post_id}"
    src = lambda n: f"images/source/{post_id}/{n}.jpg"  # noqa: E731
    slides = []
    for n in range(1, 7):
        m = mise[n]
        boite, base, lignes, ecart = m[:4]
        sl = {"image": src(n), "garder": [] if len(m) > 4 else [boite],
              "blocs": [titre(base, boite[1] + 4 if n > 1 else boite[1] + 4, lignes), texte(ecart, 1250, "sous" if n == 1 else "texte")]}
        if len(m) > 4:
            sl["app"] = True
            sl["capture"] = {"ecran": m[4], "cadre": boite, "recadrage": recadrage(boite), "rayon": 30, "bord": "#E6E0DA"}
        for lg in LANGUES:
            if n == 1:
                sl[lg] = {"titre": couv[lg][0], "sous": couv[lg][1]}
            else:
                sl[lg] = {"titre": s[n][lg][0], "texte": colle(s[n][lg][1])}
        slides.append(sl)
    post = {
        "id": id_,
        "format": "remake",
        "source": {"url": url, "vues": vues, "publie_le": publie_le, "accroche": couv["en"][0]},
        "titre": {lg: couv[lg][0] for lg in LANGUES},
        "legendes": legendes,
        "musique": musique,
        "notes": notes,
        "images": {src(n): {"source": "@growthwithjohn2", "url": url, "slide": n} for n in range(1, 7)},
        "slides": slides,
    }
    with open(os.path.join(ICI, f"{id_}.json"), "w", encoding="utf-8") as f:
        json.dump(post, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print(f"posts/{id_}.json :", len(slides), "slides,", len(LANGUES), "langues")
