# ri-009 : « Want to glow up? » maquillage (258 k, 7512570969291083030).
# Ses slides 4 à 7 viennent d'autres sites (« How to apply makeup », ses
# pinceaux étiquetés, FASHION WOMEN, cultcutter.com) : retirées.
from commun import *

P = "7512570969291083030"
S = f"images/source/{P}"
PHOTO = "images/banque/poulet-pates.jpg"

pas_cher = textes({"image": f"{S}/2.jpg", "effacer": [[340, 146, 400, 48]], "blocs": [
    bloc("titre", 69, 76, 273, [100, 205, 880, 100], 200, 370, largeur=940)]}, {
    "en": {"titre": "Cheap (good) make up"}, "hu": {"titre": "Olcsó (jó) smink"}, "tr": {"titre": "Ucuz (iyi) makyaj"},
    "sr": {"titre": "Jeftina (dobra) šminka"}, "it": {"titre": "Trucco economico (e buono)"},
    "pt-BR": {"titre": "Maquiagem barata (e boa)"}, "pl": {"titre": "Tani (dobry) makijaż"},
})
plus_jamais = textes({"image": f"{S}/3.jpg", "effacer": [[340, 146, 400, 46]], "blocs": [
    bloc("titre", 66, 75, 260, [100, 200, 880, 165], 195, 376, largeur=940)]}, {
    "en": {"titre": "Make up i wouldn’t\nbuy again"},
    "hu": {"titre": "Smink, amit nem\nvennék meg újra"},
    "tr": {"titre": "Bir daha almayacağım\nmakyaj ürünleri"},
    "sr": {"titre": "Šminka koju ne bih\nponovo kupila"},
    "it": {"titre": "Trucchi che non\nricomprerei"},
    "pt-BR": {"titre": "Maquiagem que eu não\ncompraria de novo"},
    "pl": {"titre": "Kosmetyki, których\nnie kupię ponownie"},
})

slides = [slide_couverture(f"{S}/1.jpg"), pas_cher, plus_jamais, slide_calyra(PHOTO, [0, 330, 756, 847]),
          slide_checklist(f"{S}/8.jpg", 450)]

post = {
    "id": "ri-009",
    "format": "remake",
    "source": {"url": f"https://www.tiktok.com/@ririlvrx/photo/{P}", "vues": 258100, "publie_le": "2025-06-05",
               "accroche": "Want to glow up?"},
    "titre": {l: COUVERTURE[l].replace("\n", " ") for l in LANGUES},
    "legendes": {
        "en": "makeup glow up on a budget 💄 #glowup #glowuptips #makeup #drugstoremakeup #fyp",
        "hu": "smink glow up kis pénzből 💄 #glowup #smink #tippek #makeup #fyp",
        "tr": "uygun fiyatlı makyaj glow up 💄 #glowup #makyaj #ipuçları #makeup #keşfet",
        "sr": "glow up šminke za malo novca 💄 #glowup #šminka #saveti #makeup #fyp",
        "it": "glow up del trucco low cost 💄 #glowup #trucco #makeup #consigli #perte",
        "pt-BR": "glow up de maquiagem gastando pouco 💄 #glowup #maquiagem #makeup #dicas #fyp",
        "pl": "glow up makijażu za małe pieniądze 💄 #glowup #makijaż #makeup #porady #dlaciebie",
    },
    "musique": {"titre": "original sound", "url": "https://www.tiktok.com/music/original-sound-7466699244754307862"},
    "notes": "Routine du 18/12. Son « Want to glow up? » (258 k, maquillage) : sa couverture, ses slides « Cheap (good) make up » et « Make up i wouldn’t buy again » (ses produits gardés au pixel près, ses titres réécrits), LA slide Calyra (angle du label), sa checklist iOS (maquillage coché, traduite). Ses slides 4 à 7, d'autres sites, retirées. Son pseudo effacé.",
    "images": images_de(P, [1, 2, 3, 8], PHOTO, "2357fde8-709b-46a8-b788-2312780e8690", "poulet et pâtes"),
    "slides": slides,
}
ecrire(souder(post))
