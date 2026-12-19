# ri-007 : « Want to glow up? » lèvres (293 k, 7513337903787822358).
# Ses slides 4 à 9 sont des infographies d'autres sites (« How to Apply a Lip
# Liner », « LIP CARE TIPS », BE BEAUTIFUL, BEAUTY SPACE…) : retirées.
from commun import *

P = "7513337903787822358"
S = f"images/source/{P}"
PHOTO = "images/banque/poulet-salade-pates.jpg"

levres = textes({"image": f"{S}/3.jpg", "effacer": [[340, 146, 400, 48]], "blocs": [
    bloc("titre", 77, 88, 293, [100, 228, 880, 182], 222, 465, largeur=940)]}, {
    "en": {"titre": "Need Cheap lip\nproducts? I got you!"},
    "hu": {"titre": "Olcsó szájápolókra\nvágysz? Segítek!"},
    "tr": {"titre": "Ucuz dudak ürünleri mi\narıyorsun? Al sana!"},
    "sr": {"titre": "Treba ti jeftina\nnega usana? Tu sam!"},
    "it": {"titre": "Cerchi prodotti labbra\neconomici? Ci penso io!"},
    "pt-BR": {"titre": "Quer produtos de lábios\nbaratos? Deixa comigo!"},
    "pl": {"titre": "Tanie kosmetyki do ust?\nMam coś dla ciebie!"},
})

slides = [slide_couverture(f"{S}/1.jpg"), slide_checklist(f"{S}/2.jpg", 450), levres,
          slide_calyra(PHOTO, [0, 330, 756, 847]), slide_checklist(f"{S}/10.jpg", 461)]

post = {
    "id": "ri-007",
    "format": "remake",
    "source": {"url": f"https://www.tiktok.com/@ririlvrx/photo/{P}", "vues": 293200, "publie_le": "2025-06-07",
               "accroche": "Want to glow up?"},
    "titre": {l: COUVERTURE[l].replace("\n", " ") for l in LANGUES},
    "legendes": {
        "en": "lip glow up on a budget 💋 #glowup #glowuptips #lipcare #lipproducts #fyp",
        "hu": "ajak glow up kis pénzből 💋 #glowup #ajakápolás #tippek #smink #fyp",
        "tr": "uygun fiyatlı dudak glow up 💋 #glowup #dudakbakımı #ipuçları #makyaj #keşfet",
        "sr": "glow up usana za malo novca 💋 #glowup #negausana #saveti #šminka #fyp",
        "it": "glow up delle labbra low cost 💋 #glowup #labbra #lipcare #consigli #perte",
        "pt-BR": "glow up dos lábios gastando pouco 💋 #glowup #lábios #cuidadoscomoslábios #dicas #fyp",
        "pl": "glow up ust za małe pieniądze 💋 #glowup #pielęgnacjaust #porady #makijaż #dlaciebie",
    },
    "musique": {"titre": "original sound", "url": "https://www.tiktok.com/music/original-sound-7420917929828485905"},
    "notes": "Routine du 18/12. Son « Want to glow up? » (293 k, lèvres) : sa couverture, sa checklist iOS (cheveux à maquillage cochés, traduite), sa slide « Need Cheap lip products? I got you! » (ses produits gardés au pixel près, son titre réécrit), LA slide Calyra (angle du label), sa checklist (lèvres cochées). Ses slides 4 à 9, infographies d'autres sites, retirées. Son pseudo effacé.",
    "images": images_de(P, [1, 2, 3, 10], PHOTO, "8123ae59-b226-42dd-8902-069c6be5fb6d", "poulet, salade de pâtes"),
    "slides": slides,
}
ecrire(souder(post))
