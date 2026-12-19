# ri-010 : « Want to glow up? » ses avant/après en émojis (243 k, 7510221131157163286).
# Ses slides n'ont pas de texte : seul son pseudo est effacé.
from commun import *

P = "7510221131157163286"
S = f"images/source/{P}"
PHOTO = "images/banque/poulet-grille.jpg"


def sans_texte(n):
    return textes({"image": f"{S}/{n}.jpg", "effacer": [PSEUDO], "blocs": []}, {l: {} for l in LANGUES})


slides = [slide_couverture(f"{S}/1.jpg"), sans_texte(2), sans_texte(3), slide_calyra(PHOTO, [0, 330, 756, 847]),
          sans_texte(4), sans_texte(5), sans_texte(6)]

post = {
    "id": "ri-010",
    "format": "remake",
    "source": {"url": f"https://www.tiktok.com/@ririlvrx/photo/{P}", "vues": 243300, "publie_le": "2025-05-30",
               "accroche": "Want to glow up?"},
    "titre": {l: COUVERTURE[l].replace("\n", " ") for l in LANGUES},
    "legendes": {
        "en": "glow up: what doesn't work vs what does ✨ #glowup #glowuptips #thatgirl #selfcare #fyp",
        "hu": "glow up: ami nem működik és ami igen ✨ #glowup #tippek #thatgirl #selfcare #fyp",
        "tr": "glow up: işe yaramayan ve yarayan ✨ #glowup #ipuçları #thatgirl #özbakım #keşfet",
        "sr": "glow up: šta ne radi, a šta radi ✨ #glowup #saveti #thatgirl #selfcare #fyp",
        "it": "glow up: cosa non funziona e cosa sì ✨ #glowup #consigli #thatgirl #selfcare #perte",
        "pt-BR": "glow up: o que não funciona e o que funciona ✨ #glowup #dicas #thatgirl #autocuidado #fyp",
        "pl": "glow up: co nie działa, a co działa ✨ #glowup #porady #thatgirl #selfcare #dlaciebie",
    },
    "musique": {"titre": "som original", "url": "https://www.tiktok.com/music/som-original-7485016385543375621"},
    "notes": "Routine du 18/12. Son « Want to glow up? » (243 k) : sa couverture, puis ses cinq avant/après en émojis (cheveux, cils, ventre, dents, cheveux ; ses photos et ses produits gardés au pixel près, sans texte : seul son pseudo effacé), LA slide Calyra au milieu (angle du label).",
    "images": images_de(P, [1, 2, 3, 4, 5, 6], PHOTO, "24777677-dbf0-40c3-9044-9b67d908c320", "poulet grillé"),
    "slides": slides,
}
ecrire(souder(post))
