# Génère posts/ys-002.json : le remake de « How to Be Humble » (@youngsmertoo,
# 210 k, 7558202709455752478), ses 9 slides gardées (Gennady Golovkin), ses
# textes réécrits dans les 7 langues, et l'étape Bovary AJOUTÉE
# (« 8. Words and Thought: ») avant sa dernière (sa conclusion sans numéro),
# sur une autre de ses photos de Golovkin (« Choose Kindness. Even When It's
# Hard. », 7602778399194516767, slide 4 : Golovkin qui sourit, les bras levés).
# Sa couverture n'a pas de nombre : rien à renuméroter.
#   python3 posts/gen-ys-002.py
import json
import os
import sys

ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ICI, "..", "outils"))
import gabarit as g  # noqa: E402

POST = "7558202709455752478"
AUTRE, N_AUTRE = "7602778399194516767", 4
URL = f"https://www.tiktok.com/@youngsmertoo/photo/{POST}"
URL_AUTRE = f"https://www.tiktok.com/@youngsmertoo/photo/{AUTRE}"
src = lambda n, p=POST: f"images/source/{p}/{n}.jpg"  # noqa: E731
T = 1320  # largeur imposée de ses titres d'une ligne

LANGUES = ["en", "tr", "hu", "pt-BR", "sr", "it", "pl"]

COUV = {
    "en": "How to Be Humble",
    "tr": "Nasıl Alçakgönüllü Olunur",
    "hu": "Hogyan légy alázatos",
    "pt-BR": "Como Ser Humilde",
    "sr": "Kako da budeš skroman",
    "it": "Come essere umile",
    "pl": "Jak być pokornym",
}
S = {}
S[2] = {
    "en": ("1. Remember Where You Came From:", "No matter how far you go, never forget the moments that shaped you.\nGratitude keeps your feet on the ground."),
    "tr": ("1. Nereden Geldiğini Unutma:", "Ne kadar ileri gidersen git, seni şekillendiren anları asla unutma.\nŞükran ayaklarını yere bastırır."),
    "hu": ("1. Ne felejtsd el, honnan jöttél:", "Akármilyen messzire jutsz, soha ne felejtsd el a pillanatokat, amelyek formáltak.\nA hála a földön tartja a lábad."),
    "pt-BR": ("1. Lembre de Onde Você Veio:", "Não importa o quão longe você vá, nunca esqueça os momentos que te moldaram.\nA gratidão mantém seus pés no chão."),
    "sr": ("1. Seti se odakle si došao:", "Koliko god daleko stigao, nikad ne zaboravi trenutke koji su te oblikovali.\nZahvalnost te drži na zemlji."),
    "it": ("1. Ricorda da dove vieni:", "Non importa quanto lontano arrivi, non dimenticare mai i momenti che ti hanno formato.\nLa gratitudine ti tiene con i piedi per terra."),
    "pl": ("1. Pamiętaj, skąd pochodzisz:", "Bez względu na to, jak daleko zajdziesz, nie zapominaj chwil, które cię ukształtowały.\nWdzięczność trzyma cię twardo na ziemi."),
}
S[3] = {
    "en": ("2. Listen More Than You Speak", "Humble people don’t need to prove they’re right they learn, observe, and grow through understanding others."),
    "tr": ("2. Konuştuğundan Fazla Dinle", "Alçakgönüllü insanlar haklı olduklarını kanıtlamak zorunda değil; öğrenir, gözlemler ve başkalarını anlayarak büyürler."),
    "hu": ("2. Többet hallgass, mint beszélj", "Az alázatos embereknek nem kell bizonyítaniuk, hogy igazuk van: tanulnak, figyelnek, és mások megértésén keresztül fejlődnek."),
    "pt-BR": ("2. Escute Mais do Que Fala", "Pessoas humildes não precisam provar que estão certas: elas aprendem, observam e crescem entendendo os outros."),
    "sr": ("2. Slušaj više nego što govoriš", "Skromni ljudi ne moraju da dokazuju da su u pravu: oni uče, posmatraju i rastu razumevajući druge."),
    "it": ("2. Ascolta più di quanto parli", "Le persone umili non hanno bisogno di dimostrare di avere ragione: imparano, osservano e crescono capendo gli altri."),
    "pl": ("2. Słuchaj więcej, niż mówisz", "Pokorni ludzie nie muszą udowadniać, że mają rację: uczą się, obserwują i rosną, rozumiejąc innych."),
}
S[4] = {
    "en": ("3. Don’t Compare, Just Improve:", "Comparison feeds ego.\nProgress feeds growth.\nFocus on becoming better than your past self not better than someone else."),
    "tr": ("3. Kıyaslama, Sadece Geliş:", "Kıyaslamak egoyu besler.\nİlerlemek gelişimi besler.\nBaşkasından değil, geçmişteki halinden daha iyi olmaya odaklan."),
    "hu": ("3. Ne hasonlítgass, csak fejlődj:", "Az összehasonlítás az egót táplálja.\nA haladás a fejlődést.\nArra figyelj, hogy jobb légy a múltbeli önmagadnál, ne másnál."),
    "pt-BR": ("3. Não Compare, Apenas Evolua:", "A comparação alimenta o ego.\nO progresso alimenta o crescimento.\nFoque em ser melhor do que você era, não melhor do que outra pessoa."),
    "sr": ("3. Ne poredi se, samo napreduj:", "Poređenje hrani ego.\nNapredak hrani rast.\nFokusiraj se da budeš bolji od sebe iz prošlosti, a ne od nekog drugog."),
    "it": ("3. Non confrontarti, migliora:", "Il confronto nutre l’ego.\nIl progresso nutre la crescita.\nConcentrati sul diventare migliore di chi eri, non migliore di qualcun altro."),
    "pl": ("3. Nie porównuj się, rośnij:", "Porównywanie karmi ego.\nPostęp karmi rozwój.\nSkup się na tym, by być lepszym od siebie z przeszłości, a nie od kogoś innego."),
}
S[5] = {
    "en": ("4. Acknowledge Others’ Greatness:", "Confidence is lifting yourself.\nHumility is lifting others too."),
    "tr": ("4. Başkalarının Büyüklüğünü Takdir Et:", "Özgüven kendini yükseltmektir.\nAlçakgönüllülük başkalarını da yükseltmektir."),
    "hu": ("4. Ismerd el mások nagyságát:", "A magabiztosság az, hogy felemeled magad.\nAz alázat az, hogy másokat is felemelsz."),
    "pt-BR": ("4. Reconheça a Grandeza dos Outros:", "Confiança é elevar a si mesmo.\nHumildade é elevar os outros também."),
    "sr": ("4. Priznaj tuđu veličinu:", "Samopouzdanje je kad podižeš sebe.\nSkromnost je kad podižeš i druge."),
    "it": ("4. Riconosci la grandezza degli altri:", "La sicurezza è sollevare te stesso.\nL’umiltà è sollevare anche gli altri."),
    "pl": ("4. Doceniaj wielkość innych:", "Pewność siebie to podnoszenie siebie.\nPokora to podnoszenie także innych."),
}
S[6] = {
    "en": ("5. Accept Criticism Without Ego:", "Not every correction is an attack sometimes it’s a lesson.\nA humble person learns from everything."),
    "tr": ("5. Eleştiriyi Egosuz Kabul Et:", "Her düzeltme bir saldırı değildir, bazen bir derstir.\nAlçakgönüllü biri her şeyden öğrenir."),
    "hu": ("5. Fogadd a kritikát ego nélkül:", "Nem minden javítás támadás, néha lecke.\nAz alázatos ember mindenből tanul."),
    "pt-BR": ("5. Aceite Críticas Sem Ego:", "Nem toda correção é um ataque, às vezes é uma lição.\nUma pessoa humilde aprende com tudo."),
    "sr": ("5. Prihvati kritiku bez ega:", "Nije svaka ispravka napad, ponekad je lekcija.\nSkromna osoba uči iz svega."),
    "it": ("5. Accetta le critiche senza ego:", "Non ogni correzione è un attacco, a volte è una lezione.\nUna persona umile impara da tutto."),
    "pl": ("5. Przyjmuj krytykę bez ego:", "Nie każda uwaga to atak, czasem to lekcja.\nPokorny człowiek uczy się ze wszystkiego."),
}
S[7] = {
    "en": ("6. Let Your Actions Speak:", "Real ones don’t talk about what they’ll do they just do it.\nHumility is silent confidence."),
    "tr": ("6. Bırak Eylemlerin Konuşsun:", "Gerçek olanlar ne yapacaklarını anlatmaz, sadece yaparlar.\nAlçakgönüllülük sessiz özgüvendir."),
    "hu": ("6. A tetteid beszéljenek:", "Az igaziak nem beszélnek arról, mit fognak tenni, egyszerűen megteszik.\nAz alázat csendes magabiztosság."),
    "pt-BR": ("6. Deixe Suas Ações Falarem:", "Os verdadeiros não falam sobre o que vão fazer, eles simplesmente fazem.\nHumildade é confiança silenciosa."),
    "sr": ("6. Neka tvoja dela govore:", "Pravi ne pričaju o tome šta će uraditi, oni to jednostavno urade.\nSkromnost je tiho samopouzdanje."),
    "it": ("6. Lascia parlare le azioni:", "Quelli veri non parlano di ciò che faranno, lo fanno e basta.\nL’umiltà è sicurezza silenziosa."),
    "pl": ("6. Niech mówią twoje czyny:", "Prawdziwi nie mówią o tym, co zrobią, po prostu to robią.\nPokora to cicha pewność siebie."),
}
S[8] = {
    "en": ("7. Stay a Student of Life:", "No matter how much you know, there’s always more to learn.\nThe humble never stop evolving."),
    "tr": ("7. Hayatın Öğrencisi Kal:", "Ne kadar çok bilirsen bil, öğrenecek hep daha fazlası vardır.\nAlçakgönüllüler gelişmeyi asla bırakmaz."),
    "hu": ("7. Maradj az élet tanítványa:", "Akármennyit tudsz, mindig van még mit tanulni.\nAz alázatosak sosem hagyják abba a fejlődést."),
    "pt-BR": ("7. Seja Aluno da Vida:", "Não importa o quanto você sabe, sempre há mais para aprender.\nOs humildes nunca param de evoluir."),
    "sr": ("7. Ostani učenik života:", "Koliko god da znaš, uvek ima još da se nauči.\nSkromni nikad ne prestaju da napreduju."),
    "it": ("7. Resta studente della vita:", "Non importa quanto sai, c’è sempre altro da imparare.\nGli umili non smettono mai di evolversi."),
    "pl": ("7. Bądź uczniem życia:", "Nieważne, ile wiesz, zawsze jest coś więcej do nauczenia.\nPokorni nigdy nie przestają się rozwijać."),
}
# L'étape Bovary, AJOUTÉE (Adrien, 17/12 : « learn how to speak so you can learn how to think »),
# la fin adaptée à l'humilité.
BOVARY = {
    "en": ("8. Words and Thought:", "Learn how to speak so you can learn how to think.\nEvery word you learn is a thought you can finally have.\nI learn one new word every day with Bovary.\nBetter words. Less ego. Stay humble."),
    "tr": ("8. Kelimeler ve Düşünce:", "Düşünmeyi öğrenmek için konuşmayı öğren.\nÖğrendiğin her kelime, sonunda kurabildiğin bir düşüncedir.\nHer gün Bovary ile yeni bir kelime öğreniyorum.\nİyi kelimeler. Az ego. Alçakgönüllü kal."),
    "hu": ("8. Szavak és gondolatok:", "Tanulj meg beszélni, hogy megtanulj gondolkodni.\nMinden új szó egy gondolat, amit végre meg tudsz fogalmazni.\nMinden nap egy új szót tanulok a Bovaryval.\nJobb szavak. Kevesebb ego. Maradj alázatos."),
    "pt-BR": ("8. Palavras e Pensamento:", "Aprenda a falar para poder aprender a pensar.\nCada palavra que você aprende é um pensamento que você finalmente pode ter.\nTodo dia eu aprendo uma palavra nova com o Bovary.\nPalavras melhores. Menos ego. Seja humilde."),
    "sr": ("8. Reči i misli:", "Nauči da govoriš da bi naučio da misliš.\nSvaka reč koju naučiš je misao koju konačno možeš da imaš.\nSvaki dan učim jednu novu reč uz Bovary.\nBolje reči. Manje ega. Ostani skroman."),
    "it": ("8. Parole e pensiero:", "Impara a parlare, così impari a pensare.\nOgni parola che impari è un pensiero che finalmente puoi avere.\nOgni giorno imparo una parola nuova con Bovary.\nParole migliori. Meno ego. Resta umile."),
    "pl": ("8. Słowa i myśli:", "Naucz się mówić, żeby nauczyć się myśleć.\nKażde nowe słowo to myśl, którą wreszcie możesz mieć.\nCodziennie uczę się jednego nowego słowa z Bovary.\nLepsze słowa. Mniej ego. Zostań pokorny."),
}
# Sa conclusion, sans numéro (son condensé, sans titre).
FIN = {
    "en": "Be humble enough to listen, confident enough to act, and wise enough to know the difference.\nThat's real greatness.",
    "tr": "Dinleyecek kadar alçakgönüllü, harekete geçecek kadar özgüvenli ve farkı bilecek kadar bilge ol.\nGerçek büyüklük budur.",
    "hu": "Légy alázatos, hogy meghallgass, magabiztos, hogy cselekedj, és bölcs, hogy lásd a különbséget.\nEz az igazi nagyság.",
    "pt-BR": "Seja humilde para ouvir, confiante para agir e sábio para saber a diferença.\nIsso é grandeza de verdade.",
    "sr": "Budi skroman da slušaš, samouveren da deluješ i mudar da znaš razliku.\nTo je prava veličina.",
    "it": "Sii abbastanza umile da ascoltare, abbastanza sicuro da agire e abbastanza saggio da capire la differenza.\nQuesta è la vera grandezza.",
    "pl": "Bądź na tyle pokorny, by słuchać, na tyle pewny siebie, by działać, i na tyle mądry, by znać różnicę.\nTo jest prawdziwa wielkość.",
}
LEGENDES = {
    "en": "#fyp #relatable #boxing🥊 #hopecore #quotes",
    "tr": "#fyp #alçakgönüllülük #boks🥊 #hopecore #sözler",
    "hu": "#fyp #alázat #boksz🥊 #hopecore #idézetek",
    "pt-BR": "#fyp #humildade #boxe🥊 #hopecore #frases",
    "sr": "#fyp #skromnost #boks🥊 #hopecore #citati",
    "it": "#fyp #umiltà #boxe🥊 #hopecore #citazioni",
    "pl": "#fyp #pokora #boks🥊 #hopecore #cytaty",
}

# SES lignes en anglais (pour mesurer ses tailles) et leurs indices dans le bandeau.
SES = {
    1: [("titre", "titre", ["How to Be Humble"], [0], T)],
    2: [("titre", "titre", ["1. Remember Where You Came", "From:"], [0, 1]),
        ("texte", "corps", ["No matter how far you go, never forget the", "moments that shaped you.", "Gratitude keeps your feet on the ground."], [2, 3, 4])],
    3: [("titre", "titre", ["2. Listen More Than You", "Speak"], [0, 1]),
        ("texte", "corps", ["Humble people don’t need to prove", "they’re right they learn, observe,", "and grow through understanding", "others."], [2, 3, 4, 5])],
    4: [("titre", "titre", ["3. Don’t Compare, Just", "Improve:"], [0, 1]),
        ("texte", "corps", ["Comparison feeds ego.", "Progress feeds growth.", "Focus on becoming better than your past", "self not better than someone else."], [2, 3, 4, 5])],
    5: [("titre", "titre", ["4. Acknowledge Others’", "Greatness:"], [0, 1]),
        ("texte", "corps", ["Confidence is lifting yourself.", "Humility is lifting others too."], [2, 3], T)],
    6: [("titre", "titre", ["5. Accept Criticism Without", "Ego:"], [0, 1]),
        ("texte", "corps", ["Not every correction is an attack", "sometimes it’s a lesson.", "A humble person learns from everything."], [2, 3, 4], T)],
    7: [("titre", "titre", ["6. Let Your Actions Speak:"], [0], T),
        ("texte", "corps", ["Real ones don’t talk about what they’ll", "do they just do it.", "Humility is silent confidence."], [1, 2, 3], T)],
    8: [("titre", "titre", ["7. Stay a Student of Life:"], [0], T),
        ("texte", "corps", ["No matter how much you know,", "there’s always more to learn.", "The humble never stop evolving."], [1, 2, 3], T)],
    9: [("texte", "etroit", ["Be humble enough to listen, confident enough to", "act, and wise enough to know the difference.", "That's real greatness."], [0, 1, 2], T)],
}


def colle(t):
    """Jamais un mot seul sur une ligne : les deux derniers mots de chaque phrase sont liés (espace insécable)."""
    return "\n".join(p[: p.rfind(" ")] + "\u00a0" + p[p.rfind(" ") + 1:] if " " in p else p for p in t.split("\n"))


HAUT = int(os.environ.get("HAUT", 700))
slides, images = [], {}
for n in range(1, 10):
    fond, bas, bl = g.blocs(src(n), SES[n])
    s = {"image": src(n), "fond": fond, "blocs": bl}
    for l in LANGUES:
        if n == 1:
            s[l] = {"titre": COUV[l]}
        elif n == 9:
            s[l] = {"texte": colle(FIN[l])}
        else:
            s[l] = {"titre": S[n][l][0], "texte": colle(S[n][l][1])}
    images[src(n)] = {"source": "@youngsmertoo", "url": URL, "slide": n}
    if n == 9:
        # Avant sa conclusion : l'étape Bovary, dans le style de ses slides 7 et 8
        # (son titre d'une ligne et son Archivo
        # Black à la taille de sa slide 6), son bandeau sur une autre de ses photos de Golovkin.
        # Son titre d'une ligne (slide 8), son Archivo Black à la taille de sa
        # slide 6 (la plus petite du post) sur toute la largeur, et l'écart
        # titre-paragraphe de sa slide 2.
        _, _, (t8, _) = g.blocs(src(8), SES[8])
        _, _, (_, x6) = g.blocs(src(6), SES[6])
        _, _, (_, x2) = g.blocs(src(2), SES[2])
        bv = [dict(t8, base=130.0), dict(x6, suit="titre", ecart=x2["ecart"], largeur=T)]
        bv = [dict(b, max=HAUT - 8, zone=[0, 0, 1440, HAUT]) for b in bv]
        autre = src(N_AUTRE, AUTRE)
        _, bas_autre, _ = g.mesurer(autre)
        sb = {"image": autre, "app": True, "bande": {"hauteur": HAUT, "couleur": fond, "photo": bas_autre, "decalage": -1}, "fond": fond, "blocs": bv}
        for l in LANGUES:
            x = bv[1]
            sb[l] = {"titre": BOVARY[l][0], "texte": colle(g.equilibre(BOVARY[l][1], x["police"], x["taille"], x["largeur"]))}
        slides.append(sb)
        images[autre] = {"source": "@youngsmertoo", "url": URL_AUTRE, "slide": N_AUTRE}
    slides.append(s)

post = {
    "id": "ys-002",
    "format": "remake",
    "source": {"url": URL, "vues": 209900, "publie_le": "2025-10-06", "accroche": "How to Be Humble"},
    "titre": COUV,
    "legendes": LEGENDES,
    "musique": {"titre": "original sound · LanguFilms", "url": "https://www.tiktok.com/music/original-sound-7291278974100622112"},
    "notes": "Son 3e tube (210 k), Gennady Golovkin. Ses 9 slides gardées, son bandeau réécrit ; l'étape Bovary « 8. Words and Thought: » (fin adaptée à l'humilité) ajoutée avant sa conclusion, sur sa photo de Golovkin bras levés (7602778399194516767, slide 4).",
    "images": images,
    "slides": slides,
}
with open(os.path.join(ICI, "ys-002.json"), "w") as f:
    json.dump(post, f, ensure_ascii=False, indent=1)
print("posts/ys-002.json :", len(slides), "slides")
