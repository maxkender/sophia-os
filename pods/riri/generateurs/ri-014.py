# ri-014 : « Want your curls to be like this? » (125 k, 7513630717251734806).
# Ses étapes numérotées 1 à 6 (son « 4. » en double corrigé : 1 à 7).
from commun import *

P = "7513630717251734806"
S = f"images/source/{P}"
PHOTO = "images/banque/oeufs-avocat-assiette.jpg"


def slide(n, pseudo, blocs, t):
    return textes({"image": f"{S}/{n}.jpg", "effacer": [pseudo], "blocs": blocs}, {l: {"titre": t[l]} for l in LANGUES})


TITRE = {"en": "Want your curls\nto be like this?", "hu": "Ilyen fürtöket\nszeretnél?", "tr": "Buklelerin böyle\nolsun mu istiyorsun?",
         "sr": "Želiš ovakve\nkovrdže?", "it": "Vuoi dei ricci\ncosì?", "pt-BR": "Quer cachos\nassim?", "pl": "Chcesz takie\nloki?"}
s1 = slide(1, [380, 548, 320, 42], [bloc("titre", 63, 71, 709, [150, 589, 780, 130], 400, 790, ancre="bas", largeur=900)], TITRE)
s2 = slide(2, [380, 385, 320, 42], [bloc("titre", 64, 72, 526, [150, 472, 780, 285], 460, 830, largeur=900)], {
    "en": "1. Spray water on\nyour hair until it’s\ndripping wet and\nthen brush",
    "hu": "1. Spriccelj vizet a hajadra, amíg csöpögősen vizes nem lesz, aztán fésüld át",
    "tr": "1. Saçın sırılsıklam olana kadar su sık, sonra tara",
    "sr": "1. Prskaj kosu vodom dok ne bude potpuno mokra, pa je raščešljaj",
    "it": "1. Spruzza acqua sui capelli finché non gocciolano, poi spazzola",
    "pt-BR": "1. Borrife água no cabelo até ficar encharcado e depois escove",
    "pl": "1. Spryskaj włosy wodą, aż będą ociekać, a potem je rozczesz"})
s3 = slide(3, [380, 385, 320, 42], [bloc("titre", 70, 76, 616, [100, 550, 880, 80], 530, 730, largeur=940)], {
    "en": "2. Leave in hair mask", "hu": "2. Öblítés nélküli hajpakolás", "tr": "2. Durulanmayan saç maskesi",
    "sr": "2. Maska za kosu bez ispiranja", "it": "2. Maschera senza risciacquo", "pt-BR": "2. Máscara sem enxágue",
    "pl": "2. Maska bez spłukiwania"})
s4 = slide(4, [380, 452, 320, 42], [bloc("titre", 67, 78, 562, [150, 500, 780, 165], 490, 725, largeur=900)], {
    "en": "3. Curl cream\n(don’t scrunch yet)", "hu": "3. Göndörítő krém\n(még ne gyűrd)", "tr": "3. Bukle kremi\n(henüz sıkıştırma)",
    "sr": "3. Krema za kovrdže\n(još ne gužvaj)", "it": "3. Crema per ricci\n(non strizzare ancora)",
    "pt-BR": "3. Creme de cachos\n(não amasse ainda)", "pl": "3. Krem do loków\n(jeszcze nie ugniataj)"})
s5 = slide(5, [380, 452, 320, 42], [bloc("titre", 68, 78, 565, [150, 500, 780, 78], 490, 650, largeur=900)], {
    "en": "4. Hair mousse", "hu": "4. Hajhab", "tr": "4. Saç köpüğü", "sr": "4. Pena za kosu", "it": "4. Mousse per capelli",
    "pt-BR": "4. Mousse para cabelo", "pl": "4. Pianka do włosów"})
s6 = slide(6, [380, 385, 320, 42], [bloc("titre", 74, 81, 519, [150, 450, 780, 175], 440, 710, largeur=900)], {
    "en": "5. Hair gel\n(Scrunch a lot)", "hu": "5. Hajzselé\n(gyűrd sokat)", "tr": "5. Saç jölesi\n(bolca sıkıştır)",
    "sr": "5. Gel za kosu\n(gužvaj dosta)", "it": "5. Gel per capelli\n(strizza tanto)", "pt-BR": "5. Gel de cabelo\n(amasse bastante)",
    "pl": "5. Żel do włosów\n(mocno ugniataj)"})
s7 = slide(7, [380, 400, 320, 42], [bloc("titre", 80, 84, 557, [100, 485, 880, 100], 470, 690, largeur=940)], {
    "en": "6. Diffuse or hair dry", "hu": "6. Diffúzor vagy hajszárító", "tr": "6. Difüzör ya da fön",
    "sr": "6. Difuzer ili fen", "it": "6. Diffusore o phon", "pt-BR": "6. Difusor ou secador", "pl": "6. Dyfuzor lub suszarka"})
s8 = slide(8, [380, 465, 320, 42], [bloc("titre", 79, 84, 596, [150, 520, 780, 90], 505, 705, largeur=900)], {
    "en": "7. Hair oil", "hu": "7. Hajolaj", "tr": "7. Saç yağı", "sr": "7. Ulje za kosu", "it": "7. Olio per capelli",
    "pt-BR": "7. Óleo capilar", "pl": "7. Olejek do włosów"})

slides = [s1, s2, s3, s4, slide_calyra(PHOTO, [0, 330, 756, 847]), s5, s6, s7, s8]

post = {
    "id": "ri-014",
    "format": "remake",
    "source": {"url": f"https://www.tiktok.com/@ririlvrx/photo/{P}", "vues": 124500, "publie_le": "2025-06-08",
               "accroche": "Want your curls to be like this?"},
    "titre": {l: TITRE[l].replace("\n", " ") for l in LANGUES},
    "legendes": {
        "en": "my curly hair routine ➰ #curlyhair #curlyhairroutine #glowup #haircare #fyp",
        "hu": "a göndör haj rutinom ➰ #göndörhaj #hajrutin #glowup #hajápolás #fyp",
        "tr": "kıvırcık saç rutinim ➰ #kıvırcıksaç #saçrutini #glowup #saçbakımı #keşfet",
        "sr": "moja rutina za kovrdžavu kosu ➰ #kovrdže #negakose #glowup #rutina #fyp",
        "it": "la mia routine per i ricci ➰ #capellicci #ricci #glowup #haircare #perte",
        "pt-BR": "minha rotina de cachos ➰ #cachos #cabelocacheado #glowup #rotina #fyp",
        "pl": "moja rutyna do loków ➰ #loki #kręconewłosy #glowup #pielęgnacja #dlaciebie",
    },
    "musique": {"titre": "I will be watching you", "url": "https://www.tiktok.com/music/i-will-be-watching-you-7456817705721301766"},
    "notes": "Routine du 19/12. Son « Want your curls to be like this? » (125 k) : sa couverture et ses sept étapes (ses photos et ses produits gardés au pixel près, ses titres réécrits ; son « 4. » en double renuméroté de 1 à 7), LA slide Calyra au milieu (angle du label). Son pseudo effacé.",
    "images": images_de(P, [1, 2, 3, 4, 5, 6, 7, 8], PHOTO, "15f414b1-7931-4f55-b87a-796a6fe9aadf", "œufs au plat, avocat"),
    "slides": slides,
}
ecrire(souder(post))
