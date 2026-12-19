# ri-006 : « Want to glow up? » body care (381 k, 7511090225741827351).
# Sa slide 3 (« Body Care Checklist », FLAFFEES.COM) est l'infographie d'un autre
# site : retirée. Ses collages de produits (slides 4 à 8, repris ailleurs, sans
# son pseudo) sont gardés tels quels, étiquettes de produit comprises.
from commun import *

P = "7511090225741827351"
S = f"images/source/{P}"
PHOTO = "images/banque/saumon-riz-brocoli-2.jpg"

slides = [slide_couverture(f"{S}/1.jpg"), slide_checklist(f"{S}/2.jpg", 452),
          slide_telle_quelle(f"{S}/4.jpg"), slide_telle_quelle(f"{S}/5.jpg"),
          slide_calyra(PHOTO, [0, 330, 756, 847]),
          slide_telle_quelle(f"{S}/6.jpg"), slide_telle_quelle(f"{S}/7.jpg"), slide_telle_quelle(f"{S}/8.jpg"),
          slide_checklist(f"{S}/9.jpg", 466)]

post = {
    "id": "ri-006",
    "format": "remake",
    "source": {"url": f"https://www.tiktok.com/@ririlvrx/photo/{P}", "vues": 381100, "publie_le": "2025-06-01",
               "accroche": "Want to glow up?"},
    "titre": {l: COUVERTURE[l].replace("\n", " ") for l in LANGUES},
    "legendes": {
        "en": "body care glow up 🛁✨ #glowup #glowuptips #bodycare #everythingshower #fyp",
        "hu": "testápolás glow up 🛁✨ #glowup #testápolás #bodycare #tippek #fyp",
        "tr": "vücut bakımı glow up 🛁✨ #glowup #vücutbakımı #bodycare #ipuçları #keşfet",
        "sr": "glow up nega tela 🛁✨ #glowup #negatela #bodycare #saveti #fyp",
        "it": "glow up del corpo 🛁✨ #glowup #bodycare #curadelcorpo #consigli #perte",
        "pt-BR": "glow up do corpo 🛁✨ #glowup #cuidadoscomocorpo #bodycare #dicas #fyp",
        "pl": "glow up pielęgnacji ciała 🛁✨ #glowup #pielęgnacjaciała #bodycare #porady #dlaciebie",
    },
    "musique": {"titre": "SHAKE IT TO THE MAX (FLY) [REMIX]", "url": "https://www.tiktok.com/music/shake-it-to-the-max-fly-remix-7468711641658525713"},
    "notes": "Routine du 18/12 (le post sauté le 17/12, refait en premier). Son « Want to glow up? » (381 k, body care) : sa couverture, sa checklist iOS (cheveux cochés, traduite), ses cinq collages de produits gardés tels quels (repris ailleurs, sans son pseudo ; leurs étiquettes de produit en anglais), LA slide Calyra au milieu (angle du label), sa checklist (corps coché). Sa slide 3, « Body Care Checklist » de FLAFFEES.COM, retirée. Son pseudo effacé.",
    "images": images_de(P, [1, 2, 4, 5, 6, 7, 8, 9], PHOTO, "9480e99a-20b0-499d-aeee-5aebed383e80", "saumon, riz et brocoli"),
    "slides": slides,
}
ecrire(souder(post))
