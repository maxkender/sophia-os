# Commun aux générateurs des remakes (posts/ri-NNN.json) : les blocs, la
# slide Calyra (l'angle de placement du label, 17/12), sa checklist iOS
# traduite, l'écriture du post. Lancer : python3 generateurs/ri-NNN.py
import json
import os

LANGUES = ["en", "hu", "tr", "sr", "it", "pt-BR", "pl"]
RACINE = os.path.join(os.path.dirname(__file__), "..")
PSEUDO = [380, 146, 320, 38]  # son « ♡ ririlvrx ♡ » en haut de ses slides


def bloc(id, taille, pas, base, zone, mn, mx, ancre="haut", largeur=940, cx=540, couleur="#030303", **kw):
    b = {"id": id, "taille": taille, "pas": pas, "couleur": couleur, "cx": cx, "largeur": largeur,
         "base": base, "ancre": ancre, "min": mn, "max": mx, "zone": zone}
    b.update(kw)
    return b


def textes(slide, par_langue):
    """par_langue : {langue: {id: texte}}"""
    for l in LANGUES:
        slide[l] = par_langue[l]
    return slide


# ——— Sa checklist iOS (texte blanc sur noir, Inter Regular, aligné à gauche) ———
CHECKLIST = {
    "en": ["Hair", "Body", "Skincare", "Self care", "Nails", "Makeup", "Lips", "Teeth", "Fashion", "Jewellery", "Posture", "Smell"],
    "hu": ["Haj", "Test", "Bőrápolás", "Énidő", "Körmök", "Smink", "Ajkak", "Fogak", "Divat", "Ékszerek", "Testtartás", "Illat"],
    "tr": ["Saç", "Vücut", "Cilt bakımı", "Öz bakım", "Tırnaklar", "Makyaj", "Dudaklar", "Dişler", "Moda", "Takılar", "Duruş", "Koku"],
    "sr": ["Kosa", "Telo", "Nega kože", "Briga o sebi", "Nokti", "Šminka", "Usne", "Zubi", "Moda", "Nakit", "Držanje", "Miris"],
    "it": ["Capelli", "Corpo", "Skincare", "Self care", "Unghie", "Trucco", "Labbra", "Denti", "Moda", "Gioielli", "Postura", "Profumo"],
    "pt-BR": ["Cabelo", "Corpo", "Skincare", "Autocuidado", "Unhas", "Maquiagem", "Lábios", "Dentes", "Moda", "Joias", "Postura", "Cheiro"],
    "pl": ["Włosy", "Ciało", "Pielęgnacja skóry", "Dbanie o siebie", "Paznokcie", "Makijaż", "Usta", "Zęby", "Moda", "Biżuteria", "Postawa", "Zapach"],
}


def slide_checklist(image, base, pas=93.73, n=12, items=CHECKLIST, taille=45, x=168):
    """Sa capture de checklist iOS : `base` = la ligne de base de son premier item."""
    haut = round(base - 50)
    zone = [160, haut, 640, round((n - 1) * pas + 72)]
    s = {"image": image, "sans_pseudo": True, "blocs": [
        bloc("liste", taille, pas, base, zone, haut - 5, haut + zone[3] + 5, largeur=600, cx=x,
             couleur="#ebebeb", police="inter", aligne="gauche")]}
    return textes(s, {l: {"liste": "\n".join(items[l][:n])} for l in LANGUES})


# ——— LA slide Calyra, dans son style (angle de placement du label, 17/12) ———
CALYRA_TITRE = {
    "en": "Glow up from\nthe inside",
    "hu": "Glow up\nbelülről",
    "tr": "İçeriden\nglow up",
    "sr": "Glow up\niznutra",
    "it": "Il glow up parte\nda dentro",
    "pt-BR": "Glow up de\ndentro pra fora",
    "pl": "Glow up\nod środka",
}
CALYRA_PHRASE = {
    "en": "i track my protein with the Calyra app: i take a photo of my plate and it estimates the calories and macros",
    "hu": "a Calyra alkalmazással követem a fehérjét: lefotózom a tányérom, és megbecsüli a kalóriát és a makrókat",
    "tr": "proteinimi Calyra uygulamasıyla takip ediyorum: tabağımın fotoğrafını çekiyorum, kaloriyi ve makroları tahmin ediyor",
    "sr": "pratim proteine uz aplikaciju Calyra: slikam tanjir, a ona proceni kalorije i makroe",
    "it": "tengo d’occhio le proteine con l’app Calyra: fotografo il piatto e lei stima calorie e\u00a0macro",
    "pt-BR": "eu acompanho minha proteína com o app Calyra: tiro uma foto do prato e ele estima as calorias e os macros",
    "pl": "śledzę białko w aplikacji Calyra: robię zdjęcie talerza, a ona szacuje kalorie i makro",
}
CARTE = {
    "en": {"calories": "Calories", "proteines": "Protein", "lipides": "Fat", "glucides": "Carbs"},
    "hu": {"calories": "Kalória", "proteines": "Fehérje", "lipides": "Zsír", "glucides": "Szénhidrát"},
    "tr": {"calories": "Kalori", "proteines": "Protein", "lipides": "Yağ", "glucides": "Karbonhidrat"},
    "sr": {"calories": "Kalorije", "proteines": "Proteini", "lipides": "Masti", "glucides": "Ugljeni hidrati"},
    "it": {"calories": "Calorie", "proteines": "Proteine", "lipides": "Grassi", "glucides": "Carboidrati"},
    "pt-BR": {"calories": "Calorias", "proteines": "Proteínas", "lipides": "Gorduras", "glucides": "Carboidratos"},
    "pl": {"calories": "Kalorie", "proteines": "Białko", "lipides": "Tłuszcze", "glucides": "Węglowodany"},
}


def slide_calyra(photo, recadrage):
    s = {
        "image": "blanc",
        "app": True,
        "photos": [{"src": photo, "cadre": [290, 420, 500, 560], "recadrage": recadrage, "rayon": 34}],
        "blocs": [
            bloc("titre", 80, 87, 260, [60, 190, 960, 10], 150, 400),
            bloc("phrase", 62, 74, 1470, [60, 1410, 960, 10], 1400, 1840, largeur=900),
        ],
        "calyra": {"x": 210, "y": 905, "largeur": 660, "colonne": "proteines", "carte": CARTE},
    }
    return textes(s, {l: {"titre": CALYRA_TITRE[l], "phrase": CALYRA_PHRASE[l]} for l in LANGUES})


def images_de(post_id, slides_siennes, photo, banque_id, desc):
    url = f"https://www.tiktok.com/@ririlvrx/photo/{post_id}"
    im = {f"images/source/{post_id}/{n}.jpg": {"source": "sa slide", "url": url, "slide": n} for n in slides_siennes}
    im[photo] = {"source": f"banque de l'OS (photo réelle, {desc})", "banque": banque_id}
    return im


def ecrire(post):
    chemin = os.path.join(RACINE, "posts", f"{post['id']}.json")
    with open(chemin, "w") as f:
        json.dump(post, f, ensure_ascii=False, indent=1)
        f.write("\n")
    print(chemin)


# ——— Jamais un mot seul en fin de paragraphe dans les traductions ———
def _fonte(b, taille):
    from PIL import ImageFont
    f = "Inter-Regular.otf" if b.get("police") == "inter" else "SourceSerif4-Black.ttf"
    return ImageFont.truetype(os.path.join(RACINE, "polices", f), size=taille)


def souder(post):
    """Dans chaque langue sauf l'anglais (ses coupures à elle), colle les deux derniers mots de chaque
    paragraphe d'une espace insécable quand ils tiennent ensemble dans la largeur du bloc."""
    for s in post["slides"]:
        for b in s["blocs"]:
            if b.get("police") == "inter":
                continue
            f = _fonte(b, b["taille"])
            for l in LANGUES:
                if l == "en" or b["id"] not in s.get(l, {}):
                    continue
                paras = s[l][b["id"]].split("\n")
                for k, p in enumerate(paras):
                    i = p.rfind(" ")
                    if i <= 0 or p[:i].strip() in ("-", ""):
                        continue
                    j = p.rfind(" ", 0, i)
                    duo = p[j + 1:]
                    if f.getlength(duo) <= b["largeur"] * 0.95:
                        paras[k] = p[:i] + "\u00a0" + p[i + 1:]
                s[l][b["id"]] = "\n".join(paras)
    return post


# ——— Sa couverture « Want to glow up? » (son pseudo juste au-dessus du titre) ———
COUVERTURE = {
    "en": "Want to glow up?", "hu": "Glow upra vágysz?", "tr": "Glow up olmak\nmı istiyorsun?", "sr": "Želiš glow up?",
    "it": "Vuoi fare glow up?", "pt-BR": "Quer dar um\nglow up?", "pl": "Chcesz glow up?",
}


def slide_couverture(image, textes_l=COUVERTURE):
    s = {"image": image, "effacer": [[365, 772, 350, 44]], "blocs": [
        bloc("titre", 77, 85, 891, [60, 826, 960, 98], 600, 1300, ancre="bas", largeur=980)]}
    return textes(s, {l: {"titre": textes_l[l]} for l in LANGUES})


def slide_telle_quelle(image):
    """Un collage de produits repris ailleurs, gardé tel quel (ses photos, leurs étiquettes de produit), sans son pseudo."""
    s = {"image": image, "sans_pseudo": True, "blocs": []}
    return textes(s, {l: {} for l in LANGUES})
