# ri-013 : « Need help with your eye brows? I got you !! » (124 k, 7514736919880813846).
# Ses slides 4 à 8 viennent d'autres comptes et sites (BYRDIE, @thebeautyelite,
# « beauty »…) : retirées. LA slide Calyra entre ses deux slides (jamais la dernière).
from commun import *

P = "7514736919880813846"
S = f"images/source/{P}"
PHOTO = "images/banque/oeufs-poches-avocat.jpg"
NB = "\u00a0"

TITRE = {
    "en": f"Need help with your\neye brows? I got you{NB}!!",
    "hu": f"Segítség kell a\nszemöldöködhöz? Segítek{NB}!!",
    "tr": f"Kaşların için yardım\nmı lazım? Al sana{NB}!!",
    "sr": f"Treba ti pomoć oko\nobrva? Tu sam{NB}!!",
    "it": f"Ti serve aiuto con\nle sopracciglia?\nCi penso io{NB}!!",
    "pt-BR": f"Quer ajuda com as\nsobrancelhas?\nDeixa comigo{NB}!!",
    "pl": f"Potrzebujesz pomocy\nz brwiami? Pomogę{NB}!!",
}
couverture = textes({"image": f"{S}/1.jpg", "effacer": [[380, 838, 320, 42]], "blocs": [
    bloc("titre", 75, 84, 1022, [60, 879, 960, 170], 600, 1300, ancre="bas", largeur=980)]},
    {l: {"titre": TITRE[l]} for l in LANGUES})

huile = textes({"image": f"{S}/2.jpg", "effacer": [[380, 146, 320, 40]], "blocs": [
    bloc("texte", 72, 78.75, 825, [130, 760, 830, 410], 680, 1335, cx=530, largeur=760)]}, {
    "en": {"texte": "Make a diy brow\ngrowth oil, using just\ncastor oil, coconut\noil, vitamin e oil and\nrosemary oil"},
    "hu": {"texte": "Készíts házi szemöldöknövesztő olajat ricinusolajból, kókuszolajból, E-vitamin-olajból és rozmaringolajból"},
    "tr": {"texte": "Sadece hint yağı, hindistan cevizi yağı, E vitamini yağı ve biberiye yağıyla evde kaş uzatma yağı yap"},
    "sr": {"texte": "Napravi domaće ulje za rast obrva od ricinusovog, kokosovog, ulja vitamina E i ulja ruzmarina"},
    "it": {"texte": "Prepara un olio fai da te per le sopracciglia con olio di ricino, di cocco, di vitamina E e di rosmarino"},
    "pt-BR": {"texte": "Faça um óleo caseiro para as sobrancelhas só com óleo de rícino, de coco, de vitamina E e de alecrim"},
    "pl": {"texte": "Zrób domowy olejek na porost brwi z olejem rycynowym, kokosowym, witaminą E i rozmarynem"},
})

Z3 = [40, 470, 1000, 1340]
pousse = {"image": f"{S}/3.jpg", "effacer": [[380, 146, 320, 40]], "blocs": [
    bloc("titre", 70, 77, 258, [150, 200, 780, 160], 195, 440, largeur=900),
    bloc("p1", 52, 55, 522, Z3, 470, 605, cx=366, largeur=600),
    bloc("p2", 49, 55.4, 660, Z3, 600, 1015, cx=720, largeur=520),
    bloc("p3", 57, 64.25, 1066, Z3, 990, 1425, cx=337, largeur=540),
    bloc("p4", 56, 64.4, 1472, Z3, 1420, 1850, cx=702, largeur=600)]}
T3 = {
    "titre": {"en": "Regrow your\neyebrows", "hu": "Növeszd vissza\na szemöldököd", "tr": "Kaşlarını yeniden\nuzat",
              "sr": "Neka ti obrve\nponovo izrastu", "it": "Fai ricrescere\nle sopracciglia", "pt-BR": "Faça suas\nsobrancelhas crescerem",
              "pl": "Odbuduj\nswoje brwi"},
    "p1": {"en": "1. Don’t pluck or wax", "hu": "1. Ne szedd és ne gyantázd", "tr": "1. Alma ve ağda yapma",
           "sr": "1. Ne čupaj i ne depiliraj", "it": "1. Niente pinzetta né ceretta", "pt-BR": "1. Não tire nem faça cera",
           "pl": "1. Nie wyrywaj i nie depiluj"},
    "p2": {"en": "2. Grow them in rows:\nAllow hairs closest to\nthe bottom of the\nexisting brow to grow\nin, and soon you will\nhave a new row",
           "hu": "2. Sorokban:\nhagyd kinőni az alsó szálakat, így új sor nő",
           "tr": "2. Sıra sıra uzat:\nalt kenardaki kılları bırak, yeni bir sıra çıksın",
           "sr": "2. U redovima:\npusti donje dlačice da izrastu i dobićeš novi red",
           "it": "2. A file:\nlascia crescere i peli in basso e avrai una nuova fila",
           "pt-BR": "2. Em fileiras:\ndeixe os fios de baixo crescerem e terá uma nova fileira",
           "pl": "2. Rzędami:\npozwól odrosnąć dolnym włoskom, a będziesz mieć nowy rząd"},
    "p3": {"en": "3. Exfoliate:\nExfoliating with a\nbaby or soft\ntoothbrush helps to\nexfoliate the area",
           "hu": "3. Hámlasztás:\negy baba- vagy puha fogkefe segít hámlasztani a területet",
           "tr": "3. Peeling:\nbebek ya da yumuşak bir diş fırçası bölgeyi arındırmaya yardımcı olur",
           "sr": "3. Piling:\nbebi ili mekana četkica za zube pomaže da se ta zona ispilinguje",
           "it": "3. Esfolia:\nuno spazzolino per bambini o morbido aiuta a esfoliare la zona",
           "pt-BR": "3. Esfolie:\numa escova de dentes infantil ou macia ajuda a esfoliar a área",
           "pl": "3. Złuszczaj:\nmiękka lub dziecięca szczoteczka pomoże złuszczyć skórę"},
    "p4": {"en": "4. Try brow serum:\nThere are tons of lash\nand brow serums to\nchoose from to help\ngive your hair growth\na boost",
           "hu": "4. Szemöldökszérum:\nrengeteg pilla- és szemöldökszérum közül választhatsz, hogy lendületet adj a növekedésnek",
           "tr": "4. Kaş serumu dene:\nkılların uzamasına destek olacak bir sürü kirpik ve kaş serumu var",
           "sr": "4. Probaj serum za obrve:\nima mnogo seruma za trepavice i obrve koji mogu da podstaknu rast dlačica",
           "it": "4. Prova un siero:\nci sono tantissimi sieri per ciglia e sopracciglia per dare una spinta alla crescita",
           "pt-BR": "4. Use um sérum:\ntem vários séruns de cílios e sobrancelhas para dar um empurrão no crescimento",
           "pl": "4. Wypróbuj serum do brwi:\njest mnóstwo serum do rzęs i brwi, które wspomogą porost włosków"},
}
textes(pousse, {l: {i: T3[i][l] for i in T3} for l in LANGUES})

slides = [couverture, huile, slide_calyra(PHOTO, [100, 150, 840, 940]), pousse]

post = {
    "id": "ri-013",
    "format": "remake",
    "source": {"url": f"https://www.tiktok.com/@ririlvrx/photo/{P}", "vues": 124100, "publie_le": "2025-06-11",
               "accroche": "Need help with your eye brows? I got you !!"},
    "titre": {l: TITRE[l].replace("\n", " ") for l in LANGUES},
    "legendes": {
        "en": "brow glow up tips 🤎 #eyebrows #browgrowth #glowup #glowuptips #fyp",
        "hu": "szemöldök glow up tippek 🤎 #szemöldök #glowup #tippek #szépség #fyp",
        "tr": "kaş glow up ipuçları 🤎 #kaş #kaşbakımı #glowup #ipuçları #keşfet",
        "sr": "saveti za glow up obrva 🤎 #obrve #glowup #saveti #lepota #fyp",
        "it": "consigli glow up per le sopracciglia 🤎 #sopracciglia #glowup #consigli #beauty #perte",
        "pt-BR": "dicas de glow up pras sobrancelhas 🤎 #sobrancelhas #glowup #dicas #beleza #fyp",
        "pl": "porady glow up dla brwi 🤎 #brwi #glowup #porady #uroda #dlaciebie",
    },
    "musique": {"titre": "undressed by sombr out march 21st", "url": "https://www.tiktok.com/music/undressed-by-sombr-out-march-21st-7476593757761178399"},
    "notes": "Routine du 19/12. Son « Need help with your eye brows? I got you !! » (124 k) : sa couverture, sa slide d'huile de pousse maison (ses flacons gardés, son texte traduit ; sa faute « castrol » corrigée), LA slide Calyra (angle du label), sa slide « Regrow your eyebrows » (ses quatre conseils en zigzag). Ses slides 4 à 8, d'autres comptes et sites, retirées : la slide Calyra passe donc avant sa dernière slide. Son pseudo effacé.",
    "images": images_de(P, [1, 2, 3], PHOTO, "bd60db84-bcd9-484a-933b-12698098d749", "œufs pochés et avocat"),
    "slides": slides,
}
ecrire(souder(post))
