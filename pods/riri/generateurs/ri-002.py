# ri-002 : « Want to glow up? » cheveux (6,5 M, 7510685196283383062).
from commun import *

P = "7510685196283383062"
S = f"images/source/{P}"
PHOTO = "images/banque/saumon-asperges-riz.jpg"

couverture = textes({"image": f"{S}/1.jpg", "effacer": [[365, 772, 350, 44]], "blocs": [
    bloc("titre", 77, 85, 891, [60, 826, 960, 98], 600, 1300, ancre="bas", largeur=980)]}, {
    "en": {"titre": "Want to glow up?"},
    "hu": {"titre": "Glow upra vágysz?"},
    "tr": {"titre": "Glow up olmak\nmı istiyorsun?"},
    "sr": {"titre": "Želiš glow up?"},
    "it": {"titre": "Vuoi fare glow up?"},
    "pt-BR": {"titre": "Quer dar um\nglow up?"},
    "pl": {"titre": "Chcesz glow up?"},
})

TYPES = {
    "en": ["Straight hair", "Wavy hair", "curly hair", "4a-c hair"],
    "hu": ["Egyenes haj", "Hullámos haj", "göndör haj", "4a-c haj"],
    "tr": ["Düz saç", "Dalgalı saç", "kıvırcık saç", "4a-c saç"],
    "sr": ["Ravna kosa", "Talasasta kosa", "kovrdžava kosa", "4a-c kosa"],
    "it": ["Capelli lisci", "Capelli mossi", "capelli ricci", "capelli 4a-c"],
    "pt-BR": ["Cabelo liso", "Cabelo ondulado", "cabelo cacheado", "cabelo 4a-c"],
    "pl": ["Proste włosy", "Falowane włosy", "kręcone włosy", "włosy 4a-c"],
}
# (slide, taille, base, zone, min, max)
GEO = [
    (3, 62, 678, [150, 614, 780, 104], 606, 728),
    (4, 62, 678, [150, 625, 780, 100], 621, 730),
    (5, 70, 701, [200, 634, 680, 84], 630, 719),
    (6, 69, 702, [200, 638, 680, 92], 634, 732),
]
cheveux = []
for i, (n, t, base, zone, mn, mx) in enumerate(GEO):
    cheveux.append(textes({"image": f"{S}/{n}.jpg", "effacer": [PSEUDO], "blocs": [
        bloc("titre", t, round(t * 1.08), base, zone, mn, mx, largeur=860)]},
        {l: {"titre": TYPES[l][i]} for l in LANGUES}))

calyra = slide_calyra(PHOTO, [0, 330, 756, 847])
slides = [couverture, slide_checklist(f"{S}/2.jpg", 460), cheveux[0], cheveux[1], calyra,
          cheveux[2], cheveux[3], slide_checklist(f"{S}/7.jpg", 452)]

post = {
    "id": "ri-002",
    "format": "remake",
    "source": {"url": f"https://www.tiktok.com/@ririlvrx/photo/{P}", "vues": 6500000, "publie_le": "2025-05-31",
               "accroche": "Want to glow up?"},
    "titre": {l: couverture[l]["titre"].replace("\n", " ") for l in LANGUES},
    "legendes": {
        "en": "hair glow up for every hair type 💇‍♀️ #glowup #glowuptips #haircare #hairtok #fyp",
        "hu": "glow up minden hajtípusra 💇‍♀️ #glowup #hajápolás #tippek #haj #fyp",
        "tr": "her saç tipi için glow up 💇‍♀️ #glowup #saçbakımı #ipuçları #saç #keşfet",
        "sr": "glow up za svaki tip kose 💇‍♀️ #glowup #negakose #saveti #kosa #fyp",
        "it": "glow up per ogni tipo di capelli 💇‍♀️ #glowup #capelli #haircare #consigli #perte",
        "pt-BR": "glow up pra cada tipo de cabelo 💇‍♀️ #glowup #cabelo #cuidadoscomocabelo #dicas #fyp",
        "pl": "glow up dla każdego typu włosów 💇‍♀️ #glowup #pielęgnacjawłosów #włosy #porady #dlaciebie",
    },
    "musique": {"titre": "original sound", "url": "https://www.tiktok.com/music/original-sound-6888315366930402053"},
    "notes": "Routine du 17/12. Son « Want to glow up? » (6,5 M, cheveux) : sa couverture, sa checklist iOS (traduite, Inter Regular sur son noir), ses quatre slides par type de cheveux (ses collages de produits gardés au pixel près, seuls ses titres réécrits), LA slide Calyra au milieu (angle de placement du label : « Glow up from the inside », une vraie photo de la banque, la vraie carte, protéines entourées), sa checklist cochée. Son pseudo effacé partout. Ses slides 2 et 7 (captures 1170 × 1286 et × 1306) posées au centre de son noir, comme TikTok les affiche.",
    "images": images_de(P, [1, 2, 3, 4, 5, 6, 7], PHOTO, "a74d3185-6218-4711-9f48-ccd62a2695b8", "saumon, asperges et riz"),
    "slides": slides,
}
ecrire(post)
