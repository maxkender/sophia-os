# ri-008 : « Want to glow up? » cheveux, ses collages par type (288 k, 7513854195619941654).
from commun import *

P = "7513854195619941654"
S = f"images/source/{P}"
PHOTO = "images/banque/poulet-curry-riz.jpg"

TYPES = {
    "en": ["Straight hair", "Wavy hair", "Curly hair", "4a-c hair"],
    "hu": ["Egyenes haj", "Hullámos haj", "Göndör haj", "4a-c haj"],
    "tr": ["Düz saç", "Dalgalı saç", "Kıvırcık saç", "4a-c saç"],
    "sr": ["Ravna kosa", "Talasasta", "Kovrdžava", "4a-c kosa"],
    "it": ["Capelli lisci", "Capelli mossi", "Capelli ricci", "Capelli 4a-c"],
    "pt-BR": ["Cabelo liso", "Ondulado", "Cacheado", "Cabelo 4a-c"],
    "pl": ["Proste włosy", "Falowane", "Kręcone", "Włosy 4a-c"],
}
# (slide, pseudo, taille, base, zone, min, max, largeur) : ses titres entre ses produits
GEO = [
    (2, [370, 146, 340, 44], 68, 757, [300, 690, 490, 95], 686, 790, 470),
    (3, [370, 146, 340, 44], 68, 757, [330, 690, 420, 95], 686, 790, 400),
    (4, [370, 146, 340, 44], 68, 776, [330, 705, 390, 100], 702, 808, 380),
    (5, [350, 146, 380, 48], 79, 791, [300, 715, 480, 90], 712, 808, 440),
]
cheveux = []
for i, (n, ps, t, base, zone, mn, mx, lg) in enumerate(GEO):
    cheveux.append(textes({"image": f"{S}/{n}.jpg", "effacer": [ps], "blocs": [
        bloc("titre", t, round(t * 1.08), base, zone, mn, mx, largeur=lg)]},
        {l: {"titre": TYPES[l][i]} for l in LANGUES}))

slides = [slide_couverture(f"{S}/1.jpg"), cheveux[0], cheveux[1], slide_calyra(PHOTO, [0, 330, 756, 847]),
          cheveux[2], cheveux[3]]

post = {
    "id": "ri-008",
    "format": "remake",
    "source": {"url": f"https://www.tiktok.com/@ririlvrx/photo/{P}", "vues": 287600, "publie_le": "2025-06-09",
               "accroche": "Want to glow up?"},
    "titre": {l: COUVERTURE[l].replace("\n", " ") for l in LANGUES},
    "legendes": {
        "en": "another one: hair glow up for every hair type 💇‍♀️ #glowup #glowuptips #haircare #hairproducts #fyp",
        "hu": "még egy: haj glow up minden hajtípusra 💇‍♀️ #glowup #hajápolás #tippek #haj #fyp",
        "tr": "bir tane daha: her saç tipine glow up 💇‍♀️ #glowup #saçbakımı #ipuçları #saç #keşfet",
        "sr": "još jedan: glow up za svaki tip kose 💇‍♀️ #glowup #negakose #saveti #kosa #fyp",
        "it": "un altro: glow up per ogni tipo di capelli 💇‍♀️ #glowup #capelli #haircare #consigli #perte",
        "pt-BR": "mais um: glow up pra cada tipo de cabelo 💇‍♀️ #glowup #cabelo #cuidadoscomocabelo #dicas #fyp",
        "pl": "jeszcze jeden: glow up dla każdego typu włosów 💇‍♀️ #glowup #pielęgnacjawłosów #włosy #porady #dlaciebie",
    },
    "musique": {"titre": "original sound", "url": "https://www.tiktok.com/music/original-sound-7479534915378301718"},
    "notes": "Routine du 18/12. Son « Another one » « Want to glow up? » (288 k, cheveux) : sa couverture, ses quatre collages par type de cheveux (ses produits et ses photos gardés au pixel près, seuls ses titres réécrits entre ses produits), LA slide Calyra au milieu (angle du label). Son pseudo effacé.",
    "images": images_de(P, [1, 2, 3, 4, 5], PHOTO, "0aada4d9-9632-4e03-be20-6419b14f5509", "poulet au curry et riz"),
    "slides": slides,
}
ecrire(souder(post))
