# Gabarit des remakes @fluencytok : calcule les blocs (lignes de base, zones,
# chaînage) depuis SES lignes mesurées (haut de la première ligne, nombre de
# lignes), comme le générateur du pilote fl-001. Usage : python3 outils/<post>.py
import json, os, re

RACINE = os.path.join(os.path.dirname(__file__), "..")
LANGUES = ["en", "tr", "hu", "pt-BR", "sr", "it", "pl"]
ENCRE = "#1f1f1f"
TITRE = dict(taille=58.5, pas=61, espacement=-0.065)
CORPS = dict(taille=37.5, pas=47.3, espacement=-0.01)
# Ligne de base = haut de sa première ligne (capitale) + ce décalage.
DECAL = {"T": 39.8, "C": 25.1}
HASHTAGS = "#intelligence #presenting #speeches #persuasion #socialskills"


def T(top, n=1, x=108, largeur=915, st=None):
    return dict(k="T", top=top, n=n, x=x, largeur=largeur, st=st)


def C(top, n, x1, largeur, gras=False, x=108, zh=None, st=None):
    return dict(k="C", top=top, n=n, x=x, x1=x1, largeur=largeur, gras=gras, zh=zh, st=st)


def couverture(top, x0, x1, image_haut, cx=None, n=2):
    """Sa couverture : deux lignes centrées au-dessus de son image."""
    cx = cx if cx is not None else round((x0 + x1) / 2, 1)
    return dict(id="titre", taille=58, pas=61, espacement=-0.05, couleur=ENCRE, cx=cx, largeur=860,
                base=round(top + 39.5, 1), min=top - 60, max=image_haut - 8,
                zone=[x0 - 14, top - 11, x1 - x0 + 28, (n - 1) * 61 + 72])


def _inter(a, b):
    return a[0] < b[0] + b[2] and b[0] < a[0] + a[2] and a[1] < b[1] + b[3] and b[1] < a[1] + a[3]


def blocs(specs, evite, chaine=True, max_bas=1265):
    out, prec = [], None
    for i, s in enumerate(specs):
        ident = ["titre", "b1", "b2", "b3", "b4"][i]
        perso = dict(s.get("st") or {})  # un autre gabarit (police, taille, pas, décalage de la ligne de base)
        decal = perso.pop("decal", DECAL[s["k"]])
        st = dict(TITRE if s["k"] == "T" else CORPS, **perso)
        base = round(s["top"] + decal, 1)
        p = st["pas"] if s.get("st") else (61 if s["k"] == "T" else 47)
        if s["k"] == "T":
            zone = [98, s["top"] - 11, 930, round((s["n"] - 1) * p + 72)]
        else:
            zone = [s["x"] - 10, s["top"] - 9, s["x1"] - s["x"] + 22, s.get("zh") or round((s["n"] - 1) * p + 53)]
        for e in evite:
            if _inter(zone, e):
                raise SystemExit(f"zone {zone} touche son image {e}")
        b = dict(id=ident, **st, couleur=ENCRE)
        if s["k"] == "C":
            b["couleurGras"] = ENCRE
        bas = max_bas
        if not chaine and i + 1 < len(specs):
            bas = specs[i + 1]["top"] - 12  # sa colonne : le titre reste au-dessus du paragraphe
        b.update(x=s["x"], largeur=s["largeur"], base=base, min=s["top"] - 70 if not out else 150, max=bas, zone=zone)
        if s.get("gras"):
            b["gras"] = True
        if out and chaine:
            b["suit"] = prec["id"]
            b["ecart"] = round(base - (prec["base"] + (prec["n"] - 1) * prec["pas"]), 1)
        b_n = dict(b, n=s["n"])
        prec = b_n
        out.append(b)
    return out


def carte(cx, cy, l=462, h=169):
    """Sa carte noire de l'App Store (même dessin que celle du pilote, à l'échelle) : le magasin et les zones à effacer."""
    k = h / 180
    ix, iy, ic = cx + 25 * k, cy + 20 * k, 144 * k
    x = cx + 190 * k
    m = dict(icone=[round(ix, 1), round(iy, 1), round(ic, 1), round(ic, 1)], x=round(x, 1), baseNom=round(cy + 45.5 * k, 1),
             baseSous=round(cy + 73 * k, 1), tailleNom=round(26.5 * k, 1), tailleSous=round(18 * k, 1),
             largeur=round(cx + l - x - 17, 1), basMax=round(cy + 122 * k, 1))
    eff = [[round(ix - 4), round(iy - 4), round(ic + 9), round(ic + 9)], [round(x - 8), round(cy + 18 * k), round(cx + l - 10 - (x - 8)), round(66 * k)]]
    return m, eff


def capture(ecran, cadre):
    """Une vraie capture de Bovary (l'écran seul, sous la barre d'état) dans le cadre de la sienne."""
    # Comme le pilote : l'écran entier (sans la barre d'état), à la largeur de sa capture, aligné en haut ;
    # le reste de son cadre est effacé (blanc).
    x, y, l, h = cadre
    return dict(ecran=ecran, cadre=[x, y, l, round(l * 944 / 510)], recadrage=[67, 452, 510, 944])


NBSP = "\u00a0"


def sans_veuve(t, langue):
    """Traductions : jamais un mot seul sur la dernière ligne d'un paragraphe (les deux derniers mots liés par une
    espace insécable) ; en polonais et en serbe, jamais un mot d'une lettre en fin de ligne."""
    if langue == "en":
        return t
    t = t.replace(" – ", NBSP + "– ")
    paras = []
    for p in t.split("\n"):
        if langue in ("pl", "sr"):
            p = re.sub(r"(?<![\w’'])([aiwzouksAIWZOUKS]) ", lambda m: m.group(1) + NBSP, p)
        i = p.rfind(" ")
        j = p.rfind(" ", 0, i) if i > 0 else -1
        if i > 0 and len(p[j + 1:].strip("*_")) <= 22:
            p = p[:i] + NBSP + p[i + 1:]
        paras.append(p)
    return "\n".join(paras)


def ecrire(ident, source, vues, publie_le, accroche, musique, notes, slides, titres):
    post_id = source.rsplit("/", 1)[1]
    url = f"https://www.tiktok.com/@fluencytok/photo/{post_id}"
    images, sortie = {}, []
    for n, s in enumerate(slides, start=1):
        img = f"images/source/{post_id}/{n}.jpg"
        images[img] = dict(source="@fluencytok", url=url, slide=n)
        textes = s.pop("textes")
        d = dict(image=img, **s)
        for l in LANGUES:
            if len(textes[l]) != len(d["blocs"]):
                raise SystemExit(f"{ident} slide {n} {l} : {len(textes[l])} textes pour {len(d['blocs'])} blocs")
            d[l] = {b["id"]: sans_veuve(t, l) for b, t in zip(d["blocs"], textes[l])}
        sortie.append(d)
    post = dict(id=ident, format="remake", source=dict(url=url, vues=vues, publie_le=publie_le, accroche=accroche),
                titre={l: titres[l].replace("\n", " ") for l in LANGUES},
                legendes={l: f"{titres[l].replace(chr(10), ' ')} {HASHTAGS}" for l in LANGUES},
                musique=musique, notes=notes, images=images, slides=sortie)
    with open(os.path.join(RACINE, "posts", f"{ident}.json"), "w", encoding="utf-8") as f:
        json.dump(post, f, ensure_ascii=False, indent=1)
        f.write("\n")
    print(f"posts/{ident}.json : {len(sortie)} slides")
