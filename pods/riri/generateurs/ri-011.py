# ri-011 : « Need nail inspiration for summer? I got you !! » (228 k, 7512193773707840790).
# Ses huit photos d'ongles (sans texte ni pseudo) gardées telles quelles.
from commun import *

P = "7512193773707840790"
S = f"images/source/{P}"
PHOTO = "images/banque/oeufs-avocat-tomates.jpg"
NB = "\u00a0"

TITRE = {
    "en": f"Need nail inspiration\nfor summer?\nI got you{NB}!!",
    "hu": f"Nyári körmös\nötletek kellenek?\nSegítek{NB}!!",
    "tr": f"Yaz için tırnak\nilhamı mı lazım?\nAl sana{NB}!!",
    "sr": f"Treba ti inspiracija\nza nokte za leto?\nTu sam{NB}!!",
    "it": f"Cerchi idee per le\nunghie d’estate?\nCi penso io{NB}!!",
    "pt-BR": f"Quer inspiração\nde unhas pro verão?\nDeixa comigo{NB}!!",
    "pl": f"Szukasz inspiracji\nna letnie paznokcie?\nMam coś dla ciebie{NB}!!",
}
couverture = textes({"image": f"{S}/1.jpg", "effacer": [[360, 836, 360, 44]], "blocs": [
    bloc("titre", 61, 70, 1093, [60, 895, 960, 225], 600, 1300, ancre="bas", largeur=980)]},
    {l: {"titre": TITRE[l]} for l in LANGUES})

slides = [couverture, slide_checklist(f"{S}/2.jpg", 458)]
slides += [slide_telle_quelle(f"{S}/{n}.jpg") for n in (3, 4, 5, 6)]
slides += [slide_calyra(PHOTO, [0, 330, 756, 847])]
slides += [slide_telle_quelle(f"{S}/{n}.jpg") for n in (7, 8, 9, 10)]
slides += [slide_checklist(f"{S}/11.jpg", 458)]

post = {
    "id": "ri-011",
    "format": "remake",
    "source": {"url": f"https://www.tiktok.com/@ririlvrx/photo/{P}", "vues": 227700, "publie_le": "2025-06-04",
               "accroche": "Need nail inspiration for summer? I got you !!"},
    "titre": {l: TITRE[l].replace("\n", " ") for l in LANGUES},
    "legendes": {
        "en": "summer nail inspo 💅🌺 #nails #nailinspo #summernails #glowup #fyp",
        "hu": "nyári körmös ötletek 💅🌺 #köröm #körmösötletek #nyár #glowup #fyp",
        "tr": "yaz tırnak ilhamı 💅🌺 #tırnak #tırnaktasarımı #yaz #glowup #keşfet",
        "sr": "inspiracija za letnje nokte 💅🌺 #nokti #inspiracija #leto #glowup #fyp",
        "it": "idee unghie per l’estate 💅🌺 #unghie #nailart #estate #glowup #perte",
        "pt-BR": "inspiração de unhas pro verão 💅🌺 #unhas #unhasdecoradas #verão #glowup #fyp",
        "pl": "inspiracje na letnie paznokcie 💅🌺 #paznokcie #inspiracje #lato #glowup #dlaciebie",
    },
    "musique": {"titre": "son original", "url": "https://www.tiktok.com/music/son-original-7508298668093541142"},
    "notes": "Routine du 19/12. Son « Need nail inspiration for summer? I got you !! » (228 k) : sa couverture (titre réécrit, son pseudo effacé), sa checklist iOS (traduite), ses huit photos d'ongles gardées telles quelles (sans texte ni pseudo), LA slide Calyra au milieu (angle du label), sa checklist (ongles cochés).",
    "images": images_de(P, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], PHOTO, "3147bf81-92a5-492b-95c4-61f1eee43176", "œufs, avocat et tomates"),
    "slides": slides,
}
ecrire(souder(post))
