# Génère posts/ys-004.json : le remake de « 5 Reasons Consistency Breeds
# Success: » (@youngsmertoo, 40 k, 7563074245761223966), ses 7 slides gardées
# (Naoya Inoue), ses textes réécrits dans les 7 langues (son Archivo condensé),
# et l'étape Bovary AJOUTÉE (« 6. Words and thought: ») avant sa dernière
# (« Stay consistent. »), sur une autre de ses photos d'Inoue (« Sometimes… I
# feel like I have no real friends. », 7554495163268107551, slide 8 : Inoue et
# ses ceintures). Son « 5 Reasons » devient « 6 Reasons ».
#   HAUT=… python3 posts/gen-ys-004.py
import json
import os
import sys

ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ICI, "..", "outils"))
import gabarit as g  # noqa: E402

POST = "7563074245761223966"
AUTRE, N_AUTRE = "7554495163268107551", 8
URL = f"https://www.tiktok.com/@youngsmertoo/photo/{POST}"
URL_AUTRE = f"https://www.tiktok.com/@youngsmertoo/photo/{AUTRE}"
src = lambda n, p=POST: f"images/source/{p}/{n}.jpg"  # noqa: E731
T = 1320

LANGUES = ["en", "tr", "hu", "pt-BR", "sr", "it", "pl"]

COUV = {
    "en": "6 Reasons Consistency Breeds Success:",
    "tr": "Tutarlılığın Başarı Getirmesinin 6 Nedeni:",
    "hu": "6 ok, amiért a kitartás sikert szül:",
    "pt-BR": "6 Motivos Pelos Quais a Constância Gera Sucesso:",
    "sr": "6 razloga zašto doslednost rađa uspeh:",
    "it": "6 motivi per cui la costanza genera successo:",
    "pl": "6 powodów, dla których konsekwencja rodzi sukces:",
}
S = {}
S[2] = {
    "en": ("1. Small efforts compound over time:", "The progress you don’t notice today becomes the strength everyone sees tomorrow.\nConsistency turns small steps into unstoppable momentum."),
    "tr": ("1. Küçük çabalar zamanla birikir:", "Bugün fark etmediğin ilerleme, yarın herkesin gördüğü güce dönüşür.\nTutarlılık küçük adımları durdurulamaz bir ivmeye çevirir."),
    "hu": ("1. A kis erőfeszítések összeadódnak:", "A fejlődés, amit ma észre sem veszel, holnap mindenki által látott erő lesz.\nA kitartás a kis lépéseket megállíthatatlan lendületté alakítja."),
    "pt-BR": ("1. Pequenos esforços se acumulam:", "O progresso que você não percebe hoje vira a força que todos veem amanhã.\nA constância transforma pequenos passos em um impulso imparável."),
    "sr": ("1. Mali napori se vremenom sabiraju:", "Napredak koji danas ne primećuješ postaje snaga koju sutra svi vide.\nDoslednost pretvara male korake u nezaustavljiv zamah."),
    "it": ("1. I piccoli sforzi si sommano:", "Il progresso che oggi non noti diventa la forza che domani tutti vedono.\nLa costanza trasforma piccoli passi in uno slancio inarrestabile."),
    "pl": ("1. Małe wysiłki sumują się z czasem:", "Postęp, którego dziś nie widzisz, jutro staje się siłą, którą widzą wszyscy.\nKonsekwencja zamienia małe kroki w niepowstrzymany rozpęd."),
}
S[3] = {
    "en": ("2. Discipline beats motivation:", "Motivation fades. Discipline doesn’t.\nConsistency is what keeps you moving when the feeling is gone."),
    "tr": ("2. Disiplin motivasyonu yener:", "Motivasyon söner. Disiplin sönmez.\nTutarlılık, o his gittiğinde bile seni ilerleten şeydir."),
    "hu": ("2. A fegyelem legyőzi a motivációt:", "A motiváció elmúlik. A fegyelem nem.\nA kitartás visz előre akkor is, amikor az érzés már elmúlt."),
    "pt-BR": ("2. Disciplina vence motivação:", "A motivação passa. A disciplina não.\nA constância é o que te mantém em movimento quando a vontade some."),
    "sr": ("2. Disciplina pobeđuje motivaciju:", "Motivacija bledi. Disciplina ne.\nDoslednost te pokreće i kada osećaj nestane."),
    "it": ("2. La disciplina batte la motivazione:", "La motivazione svanisce. La disciplina no.\nLa costanza ti fa andare avanti quando la voglia è finita."),
    "pl": ("2. Dyscyplina wygrywa z motywacją:", "Motywacja mija. Dyscyplina nie.\nKonsekwencja pcha cię naprzód, gdy zapał już zniknie."),
}
S[4] = {
    "en": ("3. Repetition builds mastery:", "Every rep, every mistake, every try,\nit rewires your brain, sharpens your skill, and builds confidence."),
    "tr": ("3. Tekrar ustalık getirir:", "Her tekrar, her hata, her deneme\nbeynini yeniden şekillendirir, becerini keskinleştirir ve özgüven kazandırır."),
    "hu": ("3. Az ismétlés mesterré tesz:", "Minden ismétlés, minden hiba, minden próba\nátformálja az agyad, csiszolja a tudásod, és magabiztosságot épít."),
    "pt-BR": ("3. Repetição gera maestria:", "Cada repetição, cada erro, cada tentativa\nreprograma seu cérebro, afia sua habilidade e constrói confiança."),
    "sr": ("3. Ponavljanje gradi majstorstvo:", "Svako ponavljanje, svaka greška, svaki pokušaj\nmenja tvoj mozak, oštri tvoju veštinu i gradi samopouzdanje."),
    "it": ("3. La ripetizione crea maestria:", "Ogni ripetizione, ogni errore, ogni tentativo\nriprogramma il cervello, affina la tua abilità e costruisce sicurezza."),
    "pl": ("3. Powtarzanie buduje mistrzostwo:", "Każde powtórzenie, każdy błąd, każda próba\nprzestawia mózg, szlifuje umiejętności i buduje pewność siebie."),
}
S[5] = {
    "en": ("4. It separates dreamers from doers:", "Everyone wants results, but only the consistent stay long enough to earn them.\nConsistency is the quiet proof of real ambition."),
    "tr": ("4. Hayalcileri yapanlardan ayırır:", "Herkes sonuç ister, ama yalnızca tutarlı olanlar onları hak edecek kadar uzun kalır.\nTutarlılık gerçek hırsın sessiz kanıtıdır."),
    "hu": ("4. Elválasztja az álmodozókat a tettrekészektől:", "Mindenki eredményt akar, de csak a kitartók maradnak elég sokáig, hogy kiérdemeljék.\nA kitartás a valódi ambíció csendes bizonyítéka."),
    "pt-BR": ("4. Separa sonhadores de realizadores:", "Todo mundo quer resultados, mas só os constantes ficam tempo suficiente para conquistá-los.\nA constância é a prova silenciosa da ambição de verdade."),
    "sr": ("4. Odvaja sanjare od onih koji rade:", "Svi žele rezultate, ali samo dosledni ostanu dovoljno dugo da ih zasluže.\nDoslednost je tihi dokaz prave ambicije."),
    "it": ("4. Separa chi sogna da chi fa:", "Tutti vogliono risultati, ma solo i costanti restano abbastanza a lungo da guadagnarseli.\nLa costanza è la prova silenziosa della vera ambizione."),
    "pl": ("4. Oddziela marzycieli od działających:", "Każdy chce wyników, ale tylko konsekwentni zostają dość długo, by na nie zapracować.\nKonsekwencja to cichy dowód prawdziwej ambicji."),
}
S[6] = {
    "en": ("5. Consistency creates identity.", "When you show up every day, you become what you repeatedly do.\nIt’s not luck, it’s character forged through persistence."),
    "tr": ("5. Tutarlılık kimlik yaratır.", "Her gün ortaya çıktığında, tekrar tekrar yaptığın şeye dönüşürsün.\nBu şans değil, ısrarla dövülmüş karakterdir."),
    "hu": ("5. A kitartás identitást teremt.", "Ha minden nap megjelensz, azzá válsz, amit újra és újra csinálsz.\nEz nem szerencse, hanem kitartással kovácsolt jellem."),
    "pt-BR": ("5. A constância cria identidade.", "Quando você aparece todo dia, se torna aquilo que faz repetidamente.\nNão é sorte, é caráter forjado na persistência."),
    "sr": ("5. Doslednost stvara identitet.", "Kada se pojavljuješ svaki dan, postaješ ono što stalno radiš.\nTo nije sreća, već karakter iskovan upornošću."),
    "it": ("5. La costanza crea identità.", "Quando ti presenti ogni giorno, diventi ciò che fai ripetutamente.\nNon è fortuna, è carattere forgiato dalla perseveranza."),
    "pl": ("5. Konsekwencja tworzy tożsamość.", "Gdy pojawiasz się codziennie, stajesz się tym, co robisz raz za razem.\nTo nie szczęście, to charakter wykuty wytrwałością."),
}
# L'étape Bovary, AJOUTÉE (Adrien, 17/12 : « learn how to speak so you can learn how to think »),
# la fin adaptée à la constance ; trois phrases (son condensé est grand : la
# deuxième de ys-001, « Every word you learn… », ne tiendrait pas à sa taille).
BOVARY = {
    "en": ("6. Words and thought:", "Learn how to speak so you can learn how to think.\nI learn one new word every day with Bovary.\nOne word a day. Every day. That’s consistency."),
    "tr": ("6. Kelimeler ve düşünce:", "Düşünmeyi öğrenmek için konuşmayı öğren.\nHer gün Bovary ile yeni bir kelime öğreniyorum.\nGünde bir kelime. Her gün. İşte tutarlılık."),
    "hu": ("6. Szavak és gondolatok:", "Tanulj meg beszélni, hogy megtanulj gondolkodni.\nMinden nap egy új szót tanulok a Bovaryval.\nNapi egy szó. Minden nap. Ez a kitartás."),
    "pt-BR": ("6. Palavras e pensamento:", "Aprenda a falar para poder aprender a pensar.\nTodo dia eu aprendo uma palavra nova com o Bovary.\nUma palavra por dia. Todo dia. Isso é constância."),
    "sr": ("6. Reči i misli:", "Nauči da govoriš da bi naučio da misliš.\nSvaki dan učim jednu novu reč uz Bovary.\nJedna reč dnevno. Svaki dan. To je doslednost."),
    "it": ("6. Parole e pensiero:", "Impara a parlare, così impari a pensare.\nOgni giorno imparo una parola nuova con Bovary.\nUna parola al giorno. Ogni giorno. Questa è costanza."),
    "pl": ("6. Słowa i myśli:", "Naucz się mówić, żeby nauczyć się myśleć.\nCodziennie uczę się jednego nowego słowa z Bovary.\nJedno słowo dziennie. Codziennie. To jest konsekwencja."),
}
FIN = {
    "en": "Stay consistent.\nEven when it’s slow. Even when it’s silent.\nBecause consistency is how greatness is built.",
    "tr": "Tutarlı kal.\nYavaş olsa bile. Sessiz olsa bile.\nÇünkü büyüklük tutarlılıkla inşa edilir.",
    "hu": "Maradj kitartó.\nAkkor is, ha lassú. Akkor is, ha csendes.\nMert a nagyság kitartásból épül.",
    "pt-BR": "Seja constante.\nMesmo quando é lento. Mesmo quando é silencioso.\nPorque é com constância que se constrói a grandeza.",
    "sr": "Ostani dosledan.\nI kad je sporo. I kad je tiho.\nJer se veličina gradi doslednošću.",
    "it": "Resta costante.\nAnche quando è lento. Anche quando è silenzioso.\nPerché la grandezza si costruisce con la costanza.",
    "pl": "Bądź konsekwentny.\nNawet gdy idzie wolno. Nawet gdy jest cicho.\nBo wielkość buduje się konsekwencją.",
}
LEGENDES = {
    "en": "#fyp #slideshow #consistency #boxing",
    "tr": "#fyp #slideshow #tutarlılık #boks",
    "hu": "#fyp #slideshow #kitartás #boksz",
    "pt-BR": "#fyp #slideshow #constância #boxe",
    "sr": "#fyp #slideshow #doslednost #boks",
    "it": "#fyp #slideshow #costanza #boxe",
    "pl": "#fyp #slideshow #konsekwencja #boks",
}

SES = {
    1: [("titre", "titre", ["5 Reasons Consistency Breeds", "Success:"], [0, 1], T)],
    2: [("titre", "titre", ["1. Small efforts compound over time:"], [0], T),
        ("texte", "etroit", ["The progress you don’t notice today becomes the", "strength everyone sees tomorrow.", "Consistency turns small steps into unstoppable", "momentum."], [1, 2, 3, 4], T)],
    3: [("titre", "titre", ["2. Discipline beats motivation:"], [0], T),
        ("texte", "etroit", ["Motivation fades. Discipline doesn’t.", "Consistency is what keeps you moving when the", "feeling is gone."], [1, 2, 3], T)],
    4: [("titre", "titre", ["3. Repetition builds mastery:"], [0], T),
        ("texte", "etroit", ["Every rep, every mistake, every try", "it rewires your brain, sharpens your skill, and", "builds confidence."], [1, 2, 3], T)],
    5: [("titre", "titre", ["4. It separates dreamers from doers:"], [0], T),
        ("texte", "etroit", ["Everyone wants results, but only the", "consistent stay long enough to earn them.", "Consistency is the quiet proof of real", "ambition."], [1, 2, 3, 4], T)],
    6: [("titre", "titre", ["5. Consistency creates identity."], [0], T),
        ("texte", "etroit", ["When you show up every day, you become", "what you repeatedly do.", "It’s not luck it’s character forged through", "persistence."], [1, 2, 3, 4], T)],
    7: [("texte", "etroit", ["Stay consistent.", "Even when it’s slow. Even when it’s", "silent.", "Because consistency is how greatness is", "built."], [0, 1, 2, 3, 4], T)],
}


def colle(t):
    """Jamais un mot seul sur une ligne : les deux derniers mots de chaque phrase sont liés (espace insécable)."""
    return "\n".join(p[: p.rfind(" ")] + "\u00a0" + p[p.rfind(" ") + 1:] if " " in p else p for p in t.split("\n"))


def blocs(n):
    fond, bas, bl = g.blocs(src(n), SES[n])
    # Jamais une ligne contre sa photo : notre texte s'arrête où finit le sien
    # (+ 20 px ; sa slide 2 touche sa photo : jamais au-delà de son bandeau − 14).
    fin = [l for l in g.mesurer(src(n))[2] if l[1] - l[0] > 8][-1][1]
    return fond, bas, [dict(b, max=min(b["max"], fin + 20, bas - 14)) for b in bl]


HAUT = int(os.environ.get("HAUT", 700))
slides, images = [], {}
for n in range(1, 8):
    fond, bas, bl = blocs(n)
    s = {"image": src(n), "fond": fond, "blocs": bl}
    for l in LANGUES:
        if n == 1:
            s[l] = {"titre": colle(COUV[l])}
        elif n == 7:
            s[l] = {"texte": colle(FIN[l])}
        else:
            s[l] = {"titre": S[n][l][0], "texte": colle(S[n][l][1])}
    images[src(n)] = {"source": "@youngsmertoo", "url": URL, "slide": n}
    if n == 7:
        # Avant sa conclusion : l'étape Bovary, dans le style de sa slide 3
        # (son titre d'une ligne, son condensé, son écart), son bandeau sur une
        # autre de ses photos d'Inoue.
        _, _, modele = g.blocs(src(3), SES[3])
        bv = [dict(b, max=HAUT - 20, zone=[0, 0, 1440, HAUT]) for b in modele]
        autre = src(N_AUTRE, AUTRE)
        _, bas_autre, _ = g.mesurer(autre)
        sb = {"image": autre, "app": True, "bande": {"hauteur": HAUT, "couleur": fond, "photo": bas_autre, "decalage": -1}, "fond": fond, "blocs": bv}
        x = bv[1]
        for l in LANGUES:
            sb[l] = {"titre": BOVARY[l][0], "texte": colle(g.equilibre(BOVARY[l][1], x["police"], x["taille"], x["largeur"]))}
        slides.append(sb)
        images[autre] = {"source": "@youngsmertoo", "url": URL_AUTRE, "slide": N_AUTRE}
    slides.append(s)

post = {
    "id": "ys-004",
    "format": "remake",
    "source": {"url": URL, "vues": 39600, "publie_le": "2025-10-19", "accroche": "5 Reasons Consistency Breeds Success:"},
    "titre": COUV,
    "legendes": LEGENDES,
    "musique": {"titre": "Originalton - realgymcore", "url": "https://www.tiktok.com/music/originalton-realgymcore-7462587245674220321"},
    "notes": "40 k, Naoya Inoue. Ses 7 slides gardées, son bandeau réécrit ; l'étape Bovary « 6. Words and thought: » (fin : un mot par jour, c'est la constance) ajoutée avant sa conclusion (son « 5 Reasons » devient « 6 Reasons »), sur sa photo d'Inoue aux ceintures (7554495163268107551, slide 8).",
    "images": images,
    "slides": slides,
}
with open(os.path.join(ICI, "ys-004.json"), "w") as f:
    json.dump(post, f, ensure_ascii=False, indent=1)
print("posts/ys-004.json :", len(slides), "slides")
