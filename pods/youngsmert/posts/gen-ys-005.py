# Génère posts/ys-005.json : le remake de « Sometimes… I feel like I have no
# real friends. » (@youngsmertoo, 48 k, 7554495163268107551), ses 10 slides
# gardées (Naoya Inoue), ses textes réécrits dans les 7 langues (Archivo Black
# pour ses slides 1 à 3, son condensé ensuite), et la slide Bovary AJOUTÉE,
# sans numéro ni titre (son post n'en a pas), avant sa conclusion (« If you're
# struggling with social anxiety, remember this: » + « You are loved. »), sur
# une autre de ses photos d'Inoue (« 5 Reasons Consistency Breeds Success: »,
# 7563074245761223966, slide 2 : Inoue en garde, t-shirt blanc).
# Son cœur (émoji) de la dernière slide n'est pas repris : nos polices ne l'ont pas.
#   HAUT=… python3 posts/gen-ys-005.py
import json
import os
import sys

ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ICI, "..", "outils"))
import gabarit as g  # noqa: E402

POST = "7554495163268107551"
AUTRE, N_AUTRE = "7563074245761223966", 2
URL = f"https://www.tiktok.com/@youngsmertoo/photo/{POST}"
URL_AUTRE = f"https://www.tiktok.com/@youngsmertoo/photo/{AUTRE}"
src = lambda n, p=POST: f"images/source/{p}/{n}.jpg"  # noqa: E731
T = 1320
AVANT = 9  # la slide Bovary va avant sa slide 9 (sa conclusion en deux slides)

LANGUES = ["en", "tr", "hu", "pt-BR", "sr", "it", "pl"]

X = {}
X[1] = {
    "en": "Sometimes… I feel like I have no real friends.",
    "tr": "Bazen… hiç gerçek arkadaşım yokmuş gibi hissediyorum.",
    "hu": "Néha… úgy érzem, nincsenek igazi barátaim.",
    "pt-BR": "Às vezes… sinto que não tenho amigos de verdade.",
    "sr": "Ponekad… osećam da nemam prave prijatelje.",
    "it": "A volte… mi sembra di non avere veri amici.",
    "pl": "Czasem… czuję, że nie mam prawdziwych przyjaciół.",
}
X[2] = {
    "en": "Like I’m wearing a mask just to fit in.",
    "tr": "Sanki uyum için maske takıyormuşum gibi.",
    "hu": "Mintha maszkot viselnék, csak hogy beilleszkedjek.",
    "pt-BR": "Como se usasse uma máscara para me encaixar.",
    "sr": "Kao da nosim masku samo da bih se uklopio.",
    "it": "Come se portassi una maschera per adattarmi.",
    "pl": "Jakbym nosił maskę, tylko żeby pasować.",
}
X[3] = {
    "en": "Secretly, I’ve been dealing with social anxiety.",
    "tr": "Gizlice sosyal kaygıyla boğuşuyorum.",
    "hu": "Titokban szociális szorongással küzdök.",
    "pt-BR": "Em segredo, venho lidando com ansiedade social.",
    "sr": "Potajno se borim sa socijalnom anksioznošću.",
    "it": "Di nascosto, sto affrontando l’ansia sociale.",
    "pl": "Po cichu zmagam się z lękiem społecznym.",
}
X[4] = {
    "en": "But today I asked myself…\nwhy am I chasing validation?",
    "tr": "Ama bugün kendime sordum…\nneden onay peşinde koşuyorum?",
    "hu": "De ma megkérdeztem magamtól…\nmiért hajszolom mások elismerését?",
    "pt-BR": "Mas hoje eu me perguntei…\npor que busco aprovação?",
    "sr": "Ali danas sam se zapitao…\nzašto jurim tuđe odobravanje?",
    "it": "Ma oggi mi sono chiesto…\nperché inseguo l’approvazione?",
    "pl": "Ale dziś zapytałem siebie…\ndlaczego gonię za aprobatą?",
}
X[5] = {
    "en": "From people I don’t even want to be like…",
    "tr": "Benzemek bile istemediğim insanlardan…",
    "hu": "Olyanoktól, akikre nem is akarok hasonlítani…",
    "pt-BR": "De pessoas com quem eu nem quero parecer…",
    "sr": "Od ljudi na koje ne želim ni da ličim…",
    "it": "Da persone a cui non voglio nemmeno somigliare…",
    "pl": "Od ludzi, do których nawet nie chcę być podobny…",
}
X[6] = {
    "en": "From people who wouldn’t care if I lived or died.",
    "tr": "Yaşasam da ölsem de umursamayacak insanlardan.",
    "hu": "Olyanoktól, akiket nem érdekelne, élek vagy halok.",
    "pt-BR": "De pessoas que não ligariam se eu vivesse ou morresse.",
    "sr": "Od ljudi kojima bi bilo svejedno da li sam živ ili mrtav.",
    "it": "Da persone a cui non importerebbe se vivessi o morissi.",
    "pl": "Od ludzi, których nie obchodziłoby, czy żyję, czy nie.",
}
X[7] = {
    "en": "Their opinions won’t feed me. Won’t build me. Won’t shape my future.",
    "tr": "Fikirleri beni doyurmayacak. Beni inşa etmeyecek. Geleceğimi şekillendirmeyecek.",
    "hu": "A véleményük nem etet meg. Nem épít fel. Nem formálja a jövőmet.",
    "pt-BR": "A opinião deles não vai me alimentar. Não vai me construir. Não vai moldar meu futuro.",
    "sr": "Njihovo mišljenje me neće nahraniti. Neće me izgraditi. Neće oblikovati moju budućnost.",
    "it": "Le loro opinioni non mi sfameranno. Non mi costruiranno. Non decideranno il mio futuro.",
    "pl": "Ich opinie mnie nie wykarmią. Nie zbudują mnie. Nie ukształtują mojej przyszłości.",
}
X[8] = {
    "en": "So why give it energy?\nThe only thing I can truly control… is myself.",
    "tr": "Peki neden ona enerji vereyim?\nGerçekten kontrol edebildiğim tek şey… kendimim.",
    "hu": "Akkor miért adnék neki energiát?\nAz egyetlen, amit igazán irányíthatok… én magam vagyok.",
    "pt-BR": "Então por que dar energia a isso?\nA única coisa que eu realmente controlo… sou eu mesmo.",
    "sr": "Pa zašto da mu dajem energiju?\nJedino što zaista mogu da kontrolišem… sam ja.",
    "it": "Allora perché dargli energia?\nL’unica cosa che posso davvero controllare… sono io.",
    "pl": "Więc po co dawać temu energię?\nJedyne, co naprawdę kontroluję… to ja sam.",
}
X[9] = {
    "en": "If you’re struggling with social anxiety, remember this:",
    "tr": "Sosyal kaygıyla boğuşuyorsan, şunu unutma:",
    "hu": "Ha szociális szorongással küzdesz, ezt jegyezd meg:",
    "pt-BR": "Se você está lutando contra a ansiedade social, lembre-se disso:",
    "sr": "Ako se boriš sa socijalnom anksioznošću, zapamti ovo:",
    "it": "Se stai lottando con l’ansia sociale, ricorda questo:",
    "pl": "Jeśli zmagasz się z lękiem społecznym, zapamiętaj to:",
}
X[10] = {
    "en": "You are loved. You are enough.\nBe your true self — the right people will find you.",
    "tr": "Seviliyorsun. Yeterlisin.\nGerçek kendin ol, doğru insanlar seni bulacak.",
    "hu": "Szeretnek. Elég vagy.\nLégy önmagad, a megfelelő emberek rád fognak találni.",
    "pt-BR": "Você é amado. Você é suficiente.\nSeja você mesmo, as pessoas certas vão te encontrar.",
    "sr": "Voljen si. Dovoljan si.\nBudi svoj, pravi ljudi će te pronaći.",
    "it": "Sei amato. Sei abbastanza.\nSii te stesso, le persone giuste ti troveranno.",
    "pl": "Jesteś kochany. Wystarczysz.\nBądź sobą, właściwi ludzie cię znajdą.",
}
# La slide Bovary, AJOUTÉE, sans titre, à la première personne comme son récit ;
# la fin adaptée à l'anxiété sociale (nommer ce qu'on ressent). Deux phrases, comme
# son récit (une phrase par slide) : son condensé est grand.
BOVARY = {
    "en": "Learn how to speak so you can learn how to think.\nSo I learn one new word a day with Bovary, to name what I feel.",
    "tr": "Düşünmeyi öğrenmek için konuşmayı öğren.\nBen de her gün Bovary ile bir kelime öğreniyorum, hislerime isim vermek için.",
    "hu": "Tanulj meg beszélni, hogy megtanulj gondolkodni.\nÍgy minden nap tanulok egy szót a Bovaryval, hogy meg tudjam nevezni, amit érzek.",
    "pt-BR": "Aprenda a falar para poder aprender a pensar.\nEntão aprendo uma palavra por dia com o Bovary, para nomear o que sinto.",
    "sr": "Nauči da govoriš da bi naučio da misliš.\nZato svaki dan učim jednu reč uz Bovary, da imenujem ono što osećam.",
    "it": "Impara a parlare, così impari a pensare.\nCosì imparo una parola al giorno con Bovary, per dare un nome a ciò che provo.",
    "pl": "Naucz się mówić, żeby nauczyć się myśleć.\nWięc codziennie uczę się słowa z Bovary, by nazwać to, co czuję.",
}
LEGENDES = {
    "en": "#fyp #relatable #hopecore #boxing #mindset",
    "tr": "#fyp #sosyalkaygı #hopecore #boks #zihniyet",
    "hu": "#fyp #szorongás #hopecore #boksz #mindset",
    "pt-BR": "#fyp #ansiedadesocial #hopecore #boxe #mentalidade",
    "sr": "#fyp #anksioznost #hopecore #boks #mindset",
    "it": "#fyp #ansiasociale #hopecore #boxe #mentalità",
    "pl": "#fyp #lękspołeczny #hopecore #boks #nastawienie",
}

# SES lignes en anglais, sa police par slide.
SES = {
    1: ("corps", ["Sometimes… I feel like I", "have no real friends."]),
    2: ("corps", ["Like I’m wearing a", "mask just to fit in."]),
    3: ("corps", ["Secretly, I’ve been", "dealing with social", "anxiety."]),
    4: ("etroit", ["But today I asked myself…", "why am I chasing validation?"]),
    5: ("etroit", ["From people I don’t even", "want to be like…"]),
    6: ("etroit", ["From people who", "wouldn’t care if I lived", "or died."]),
    7: ("etroit", ["Their opinions won’t feed", "me. Won’t build me. Won’t", "shape my future."]),
    8: ("etroit", ["So why give it energy?", "The only thing I can truly control… is", "myself."]),
    9: ("etroit", ["If you’re struggling with social", "anxiety, remember this:"]),
    10: ("etroit", ["You are loved. You are enough.", "Be your true self — the right", "people will find you."]),
}


def colle(t):
    """Jamais un mot seul sur une ligne : les deux derniers mots de chaque phrase sont liés (espace insécable)."""
    return "\n".join(p[: p.rfind(" ")] + "\u00a0" + p[p.rfind(" ") + 1:] if " " in p else p for p in t.split("\n"))


def blocs(n):
    police, lignes = SES[n]
    fond, bas, bl = g.blocs(src(n), [("texte", police, lignes, list(range(len(lignes))), T)])
    # Jamais une ligne contre sa photo : notre texte s'arrête où finit le sien (+ 24 px).
    fin = g.mesurer(src(n))[2][-1][1]
    return fond, bas, [dict(b, max=min(b["max"], fin + 24)) for b in bl]


HAUT = int(os.environ.get("HAUT", 640))
slides, images = [], {}
for n in range(1, 11):
    fond, bas, bl = blocs(n)
    if n == AVANT:
        # La slide Bovary, à la taille et au pas de sa slide 8 (« So why give
        # it energy? »), son bandeau sur une autre de ses photos d'Inoue.
        _, _, (x8,) = blocs(8)
        b = dict(x8, base=141.0, max=HAUT - 24, zone=[0, 0, 1440, HAUT])
        autre = src(N_AUTRE, AUTRE)
        _, bas_autre, _ = g.mesurer(autre)
        sb = {"image": autre, "app": True, "bande": {"hauteur": HAUT, "couleur": fond, "photo": bas_autre, "decalage": -1}, "fond": fond, "blocs": [b]}
        for l in LANGUES:
            sb[l] = {"texte": colle(g.equilibre(BOVARY[l], b["police"], b["taille"], b["largeur"]))}
        slides.append(sb)
        images[autre] = {"source": "@youngsmertoo", "url": URL_AUTRE, "slide": N_AUTRE}
    s = {"image": src(n), "fond": fond, "blocs": bl}
    for l in LANGUES:
        s[l] = {"texte": colle(X[n][l])}
    images[src(n)] = {"source": "@youngsmertoo", "url": URL, "slide": n}
    slides.append(s)

post = {
    "id": "ys-005",
    "format": "remake",
    "source": {"url": URL, "vues": 47600, "publie_le": "2025-09-26", "accroche": "Sometimes… I feel like I have no real friends."},
    "titre": X[1],
    "legendes": LEGENDES,
    "musique": {"titre": "wish trippie redd orchestra version ON YT", "url": "https://www.tiktok.com/music/wish-trippie-redd-orchestra-version-on-yt-7529537814942321463"},
    "notes": "48 k, Naoya Inoue, récit à la première personne sur l'anxiété sociale. Ses 10 slides gardées, son bandeau réécrit (sans son cœur émoji) ; la slide Bovary, sans numéro ni titre, ajoutée avant sa conclusion en deux slides (fin : nommer ce qu'on ressent), sur sa photo d'Inoue en garde (7563074245761223966, slide 2).",
    "images": images,
    "slides": slides,
}
with open(os.path.join(ICI, "ys-005.json"), "w") as f:
    json.dump(post, f, ensure_ascii=False, indent=1)
print("posts/ys-005.json :", len(slides), "slides")
