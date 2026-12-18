# ri-003 : « Want to glow up? » peau (1,2 M, 7511380715829841174).
# Ses slides 4, 5 et 6 sont des infographies d'autres sites (SKINSIMPLETRUE.COM,
# THEMAKEUP.ORG, BSMFT.BLOGSPOT.COM, leur texte en petit) : retirées du remake
# (AGENT.md, « Faire un remake » 5).
from commun import *

P = "7511380715829841174"
S = f"images/source/{P}"
PHOTO = "images/banque/bol-saumon-concombre.jpg"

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

soins = textes({"image": f"{S}/3.jpg", "effacer": [], "sans_pseudo": True, "blocs": [
    bloc("titre", 90, 98, 313, [150, 140, 780, 186], 130, 385, ancre="bas", largeur=900)]}, {
    "en": {"titre": "Cheap (good)\nskincare"},
    "hu": {"titre": "Olcsó (jó)\nbőrápolás"},
    "tr": {"titre": "Ucuz (iyi)\ncilt bakımı"},
    "sr": {"titre": "Jeftina (dobra)\nnega kože"},
    "it": {"titre": "Skincare\neconomica (e buona)"},
    "pt-BR": {"titre": "Skincare barato\n(e bom)"},
    "pl": {"titre": "Tania (dobra)\npielęgnacja"},
})

calyra = slide_calyra(PHOTO, [0, 250, 933, 1045])
slides = [couverture, slide_checklist(f"{S}/2.jpg", 457), soins, calyra, slide_checklist(f"{S}/7.jpg", 461)]

post = {
    "id": "ri-003",
    "format": "remake",
    "source": {"url": f"https://www.tiktok.com/@ririlvrx/photo/{P}", "vues": 1200000, "publie_le": "2025-06-02",
               "accroche": "Want to glow up?"},
    "titre": {l: couverture[l]["titre"].replace("\n", " ") for l in LANGUES},
    "legendes": {
        "en": "skin glow up on a budget 🧴✨ #glowup #glowuptips #skincare #skincareroutine #fyp",
        "hu": "bőr glow up kis pénzből 🧴✨ #glowup #bőrápolás #tippek #skincare #fyp",
        "tr": "uygun fiyatlı cilt glow up 🧴✨ #glowup #ciltbakımı #ipuçları #skincare #keşfet",
        "sr": "glow up kože za malo novca 🧴✨ #glowup #negakože #saveti #skincare #fyp",
        "it": "glow up della pelle low cost 🧴✨ #glowup #skincare #skincareroutine #consigli #perte",
        "pt-BR": "glow up da pele gastando pouco 🧴✨ #glowup #skincare #cuidadoscomapele #dicas #fyp",
        "pl": "glow up skóry za małe pieniądze 🧴✨ #glowup #pielęgnacja #skincare #porady #dlaciebie",
    },
    "musique": {"titre": "som original", "url": "https://www.tiktok.com/music/som-original-7459069415412632326"},
    "notes": "Routine du 17/12. Son « Want to glow up? » (1,2 M, peau) : sa couverture, sa checklist iOS (cheveux et corps cochés, traduite), sa slide « Cheap (good) skincare » (ses produits gardés au pixel près, son titre réécrit), LA slide Calyra (angle du label : « Glow up from the inside »), sa checklist (peau cochée). Ses slides 4, 5 et 6, infographies d'autres sites au petit texte (SKINSIMPLETRUE.COM, THEMAKEUP.ORG, BSMFT.BLOGSPOT.COM), retirées. Son pseudo effacé.",
    "images": images_de(P, [1, 2, 3, 7], PHOTO, "baf1c6ea-5710-44bb-bc88-148c12da6e8a", "bol de saumon, riz et concombre"),
    "slides": slides,
}
ecrire(post)
