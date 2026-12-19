# Génère posts/ys-003.json : le remake de « This is why you Should Be
# Delusional in Your Craft. » (@youngsmertoo, 134 k, 7558942624476826910), ses
# 9 slides gardées (Floyd Mayweather), ses textes réécrits dans les 7 langues
# (tout en Archivo Black, sans numéros), et la slide Bovary AJOUTÉE, sans
# numéro ni titre, avant sa dernière (« Stay delusional. Stay disciplined. »),
# sur une autre de ses photos de Mayweather (« Maybe you're not behind. »,
# 7688809395966332190, slide 4 : Mayweather jeune, gants rouges).
# Ses slides 3 et 4 portent un reste de copier-coller (« world eventually
# adapts to your vision. ») : on ne le recopie pas.
#   HAUT=… python3 posts/gen-ys-003.py
import json
import os
import sys

ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ICI, "..", "outils"))
import gabarit as g  # noqa: E402

POST = "7558942624476826910"
AUTRE, N_AUTRE = "7688809395966332190", 4
URL = f"https://www.tiktok.com/@youngsmertoo/photo/{POST}"
URL_AUTRE = f"https://www.tiktok.com/@youngsmertoo/photo/{AUTRE}"
src = lambda n, p=POST: f"images/source/{p}/{n}.jpg"  # noqa: E731
T = 1320

LANGUES = ["en", "tr", "hu", "pt-BR", "sr", "it", "pl"]

# Ses textes, slide par slide (un seul bloc, son Archivo Black).
X = {}
X[1] = {
    "en": "This is why you Should Be Delusional in Your Craft.",
    "tr": "Bu yüzden işinde delice inanmalısın.",
    "hu": "Ezért kell őrülten hinned abban, amit csinálsz.",
    "pt-BR": "É por isso que você deve ser delirante no que faz.",
    "sr": "Zato treba sumanuto da veruješ u svoj zanat.",
    "it": "Ecco perché dovresti credere follemente nel tuo mestiere.",
    "pl": "Dlatego powinieneś szalenie wierzyć w to, co robisz.",
}
X[2] = {
    "en": "Being delusional in your craft isn’t about ignoring reality,\nit’s about bending it.\nIt’s believing in something so deeply that the world eventually adapts to your vision.",
    "tr": "İşinde delice inanmak gerçeği görmezden gelmek değil,\ngerçeği bükmektir.\nBir şeye öyle derinden inanmaktır ki sonunda dünya senin vizyonuna uyum sağlar.",
    "hu": "Őrülten hinni abban, amit csinálsz, nem a valóság tagadása,\nhanem annak meghajlítása.\nOlyan mélyen hinni valamiben, hogy végül a világ alkalmazkodik az elképzelésedhez.",
    "pt-BR": "Ser delirante no que você faz não é ignorar a realidade,\né dobrá-la.\nÉ acreditar em algo tão profundamente que o mundo acaba se adaptando à sua visão.",
    "sr": "Sumanuto verovati u svoj zanat ne znači ignorisati stvarnost,\nveć je savijati.\nTo je verovati u nešto toliko duboko da se svet na kraju prilagodi tvojoj viziji.",
    "it": "Credere follemente nel tuo mestiere non significa ignorare la realtà,\nma piegarla.\nÈ credere in qualcosa così profondamente che alla fine il mondo si adatta alla tua visione.",
    "pl": "Szalona wiara w to, co robisz, to nie ignorowanie rzeczywistości,\nto jej naginanie.\nTo wiara tak głęboka, że świat w końcu dopasowuje się do twojej wizji.",
}
X[3] = {
    "en": "Delusion destroys limiting beliefs.\nWhen you believe you can do the impossible,\nyou stop operating within boundaries others built for you.",
    "tr": "Delice inanç sınırlayıcı inançları yok eder.\nİmkânsızı yapabileceğine inandığında,\nbaşkalarının senin için çizdiği sınırların içinde yaşamayı bırakırsın.",
    "hu": "Az őrült hit lerombolja a korlátozó hiedelmeket.\nHa elhiszed, hogy képes vagy a lehetetlenre,\nkilépsz a mások által épített határok közül.",
    "pt-BR": "O delírio destrói crenças limitantes.\nQuando você acredita que pode fazer o impossível,\npara de viver dentro dos limites que os outros construíram para você.",
    "sr": "Sumanuta vera uništava ograničavajuća uverenja.\nKada veruješ da možeš da uradiš nemoguće,\nprestaješ da živiš u granicama koje su drugi izgradili za tebe.",
    "it": "La fede folle distrugge le convinzioni limitanti.\nQuando credi di poter fare l’impossibile,\nsmetti di muoverti dentro i confini che altri hanno costruito per te.",
    "pl": "Szalona wiara niszczy ograniczające przekonania.\nGdy wierzysz, że możesz zrobić niemożliwe,\nprzestajesz działać w granicach, które zbudowali dla ciebie inni.",
}
X[4] = {
    "en": "It builds confidence and resilience.\nWhen your mind refuses to accept doubt,\nfailure becomes fuel instead of proof that you should quit.",
    "tr": "Özgüven ve dayanıklılık kazandırır.\nZihnin şüpheyi kabul etmeyi reddettiğinde,\nbaşarısızlık bırakman gerektiğinin kanıtı değil, yakıtın olur.",
    "hu": "Magabiztosságot és kitartást épít.\nHa az elméd nem hajlandó elfogadni a kételyt,\na kudarc üzemanyag lesz, nem bizonyíték arra, hogy fel kéne adnod.",
    "pt-BR": "Isso constrói confiança e resiliência.\nQuando sua mente se recusa a aceitar a dúvida,\no fracasso vira combustível, e não prova de que você deveria desistir.",
    "sr": "Gradi samopouzdanje i otpornost.\nKada tvoj um odbija da prihvati sumnju,\nneuspeh postaje gorivo, a ne dokaz da treba da odustaneš.",
    "it": "Costruisce sicurezza e resilienza.\nQuando la tua mente rifiuta di accettare il dubbio,\nil fallimento diventa carburante, non la prova che dovresti mollare.",
    "pl": "Buduje pewność siebie i odporność.\nGdy twój umysł nie przyjmuje zwątpienia,\nporażka staje się paliwem, a nie dowodem, że powinieneś się poddać.",
}
X[5] = {
    "en": "Delusion attracts life-changing opportunities.\nWhen you move like you’re already great,\npeople start treating you like you are.\nReality mirrors belief.",
    "tr": "Delice inanç hayatını değiştiren fırsatları çeker.\nZaten büyükmüş gibi hareket ettiğinde,\ninsanlar sana öyle davranmaya başlar.\nGerçeklik inancını yansıtır.",
    "hu": "Az őrült hit életet megváltoztató lehetőségeket vonz.\nHa úgy mozogsz, mintha már nagy lennél,\naz emberek is úgy kezdenek bánni veled.\nA valóság a hitedet tükrözi.",
    "pt-BR": "O delírio atrai oportunidades que mudam a vida.\nQuando você age como se já fosse grande,\nas pessoas começam a te tratar assim.\nA realidade reflete a crença.",
    "sr": "Sumanuta vera privlači prilike koje menjaju život.\nKada se ponašaš kao da si već veliki,\nljudi počnu tako i da te tretiraju.\nStvarnost odražava veru.",
    "it": "La fede folle attira opportunità che cambiano la vita.\nQuando ti muovi come se fossi già grande,\nla gente inizia a trattarti come tale.\nLa realtà rispecchia ciò in cui credi.",
    "pl": "Szalona wiara przyciąga okazje, które zmieniają życie.\nGdy zachowujesz się, jakbyś już był wielki,\nludzie zaczynają cię tak traktować.\nRzeczywistość odbija wiarę.",
}
X[6] = {
    "en": "If you don’t believe, who will?\nEvery legend started as a person no one understood.\nFaith in yourself comes before recognition from others.",
    "tr": "Sen inanmazsan, kim inanacak?\nHer efsane, kimsenin anlamadığı biri olarak başladı.\nKendine inanmak, başkalarının takdirinden önce gelir.",
    "hu": "Ha te nem hiszel benne, ki fog?\nMinden legenda olyasvalakiként kezdte, akit senki sem értett.\nAz önmagadba vetett hit megelőzi mások elismerését.",
    "pt-BR": "Se você não acreditar, quem vai?\nToda lenda começou como alguém que ninguém entendia.\nA fé em si mesmo vem antes do reconhecimento dos outros.",
    "sr": "Ako ti ne veruješ, ko će?\nSvaka legenda je počela kao neko koga niko nije razumeo.\nVera u sebe dolazi pre priznanja drugih.",
    "it": "Se non ci credi tu, chi lo farà?\nOgni leggenda è partita come qualcuno che nessuno capiva.\nLa fede in te stesso viene prima del riconoscimento degli altri.",
    "pl": "Jeśli ty nie uwierzysz, to kto?\nKażda legenda zaczynała jako ktoś, kogo nikt nie rozumiał.\nWiara w siebie przychodzi przed uznaniem innych.",
}
X[7] = {
    "en": "Being delusional makes you immune to validation.\nYou stop needing approval,\nand start building your dream on conviction, not applause.",
    "tr": "Delice inanmak seni onay arayışına karşı bağışık yapar.\nOnay beklemeyi bırakırsın\nve hayalini alkışla değil, inançla kurmaya başlarsın.",
    "hu": "Az őrült hit immunissá tesz a megerősítésre.\nNem vársz többé jóváhagyást,\nés az álmodat meggyőződésre építed, nem tapsra.",
    "pt-BR": "Ser delirante te deixa imune à validação.\nVocê para de precisar de aprovação\ne começa a construir seu sonho na convicção, não no aplauso.",
    "sr": "Sumanuta vera te čini imunim na tuđe odobravanje.\nPrestaješ da tražiš potvrdu\ni gradiš svoj san na uverenju, ne na aplauzu.",
    "it": "Credere follemente ti rende immune all’approvazione.\nSmetti di aver bisogno del consenso\ne costruisci il tuo sogno sulla convinzione, non sugli applausi.",
    "pl": "Szalona wiara uodparnia cię na potrzebę aprobaty.\nPrzestajesz szukać akceptacji\ni budujesz marzenie na przekonaniu, nie na oklaskach.",
}
X[8] = {
    "en": "In time, that delusion becomes truth.\nBecause when belief meets relentless work,\nthe impossible stops being impossible.",
    "tr": "Zamanla o delice inanç gerçeğe dönüşür.\nÇünkü inanç bitmeyen emekle buluşunca,\nimkânsız artık imkânsız değildir.",
    "hu": "Idővel ez az őrült hit valósággá válik.\nMert amikor a hit szüntelen munkával találkozik,\na lehetetlen megszűnik lehetetlen lenni.",
    "pt-BR": "Com o tempo, esse delírio vira verdade.\nPorque quando a crença encontra o trabalho incansável,\no impossível deixa de ser impossível.",
    "sr": "Vremenom ta sumanuta vera postaje istina.\nJer kada se vera spoji sa neumornim radom,\nnemoguće prestaje da bude nemoguće.",
    "it": "Col tempo, quella follia diventa verità.\nPerché quando la fede incontra il lavoro instancabile,\nl’impossibile smette di essere impossibile.",
    "pl": "Z czasem ta szalona wiara staje się prawdą.\nBo gdy wiara spotyka nieustanną pracę,\nniemożliwe przestaje być niemożliwe.",
}
X[9] = {
    "en": "Stay delusional. Stay disciplined.\nThat’s how dreams turn into legacies.",
    "tr": "Delice inan. Disiplinli kal.\nHayaller böyle mirasa dönüşür.",
    "hu": "Higgy őrülten. Maradj fegyelmezett.\nÍgy lesznek az álmokból örökségek.",
    "pt-BR": "Continue delirante. Continue disciplinado.\nÉ assim que sonhos viram legados.",
    "sr": "Veruj sumanuto. Ostani disciplinovan.\nTako snovi postaju nasleđe.",
    "it": "Credi follemente. Resta disciplinato.\nÈ così che i sogni diventano eredità.",
    "pl": "Wierz szaleńczo. Bądź zdyscyplinowany.\nTak marzenia stają się dziedzictwem.",
}
# La slide Bovary, AJOUTÉE, sans numéro ni titre (son post n'en a pas), la fin adaptée à la vision.
BOVARY = {
    "en": "Learn how to speak so you can learn how to think.\nEvery word you learn is a thought you can finally have.\nI learn one new word every day with Bovary.\nName your vision clearly. Then make it real.",
    "tr": "Düşünmeyi öğrenmek için konuşmayı öğren.\nÖğrendiğin her kelime, sonunda kurabildiğin bir düşüncedir.\nHer gün Bovary ile yeni bir kelime öğreniyorum.\nVizyonuna net bir isim ver. Sonra onu gerçek yap.",
    "hu": "Tanulj meg beszélni, hogy megtanulj gondolkodni.\nMinden új szó egy gondolat, amit végre meg tudsz fogalmazni.\nMinden nap egy új szót tanulok a Bovaryval.\nNevezd meg tisztán a víziód. Aztán valósítsd meg.",
    "pt-BR": "Aprenda a falar para poder aprender a pensar.\nCada palavra que você aprende é um pensamento que você finalmente pode ter.\nTodo dia eu aprendo uma palavra nova com o Bovary.\nDê um nome claro à sua visão. Depois, torne-a real.",
    "sr": "Nauči da govoriš da bi naučio da misliš.\nSvaka reč koju naučiš je misao koju konačno možeš da imaš.\nSvaki dan učim jednu novu reč uz Bovary.\nJasno imenuj svoju viziju. Onda je ostvari.",
    "it": "Impara a parlare, così impari a pensare.\nOgni parola che impari è un pensiero che finalmente puoi avere.\nOgni giorno imparo una parola nuova con Bovary.\nDai un nome alla tua visione. Poi rendila reale.",
    "pl": "Naucz się mówić, żeby nauczyć się myśleć.\nKażde nowe słowo to myśl, którą wreszcie możesz mieć.\nCodziennie uczę się jednego nowego słowa z Bovary.\nNazwij jasno swoją wizję. Potem ją urzeczywistnij.",
}
LEGENDES = {
    "en": "#fyp #relatable #selfbelief #hopecore #boxing🥊",
    "tr": "#fyp #kendineinan #özgüven #hopecore #boks🥊",
    "hu": "#fyp #önbizalom #hit #hopecore #boksz🥊",
    "pt-BR": "#fyp #autoconfiança #fé #hopecore #boxe🥊",
    "sr": "#fyp #verausebe #samopouzdanje #hopecore #boks🥊",
    "it": "#fyp #credereinsé #autostima #hopecore #boxe🥊",
    "pl": "#fyp #wiarawsiebie #pewnośćsiebie #hopecore #boks🥊",
}

# SES lignes en anglais (pour mesurer ses tailles) et leurs indices dans le bandeau.
SES = {
    1: ["This is why you", "Should Be Delusional", "in Your Craft."],
    2: ["Being delusional in your craft isn’t about", "ignoring reality", "it’s about bending it.", "It’s believing in something so deeply that", "the world eventually adapts to your vision."],
    3: ["Delusion destroys limiting beliefs.", "When you believe you can do the", "impossible,", "you stop operating within boundaries", "others built for you.", "world eventually adapts to your vision."],
    4: ["It builds confidence and resilience.", "When your mind refuses to accept", "doubt,", "failure becomes fuel instead of", "proof that you should quit. adapts to", "your vision."],
    5: ["Delusion attracts life-changing", "opportunities.", "When you move like you’re already great,", "people start treating you like you are.", "Reality mirrors belief."],
    6: ["If you don’t believe, who will?", "Every legend started as a person no one", "understood.", "Faith in yourself comes before", "recognition from others."],
    7: ["Being delusional makes you immune to", "validation.", "You stop needing approval,", "and start building your dream on", "conviction, not applause."],
    8: ["In time, that delusion becomes truth.", "Because when belief meets relentless", "work", "the impossible stops being impossible."],
    9: ["Stay delusional. Stay", "disciplined.", "That’s how dreams turn into", "legacies."],
}
IDX = {4: [0, 1, 2, 3, 4, 6]}  # slide 4 : une virgule mesurée à part (sa ligne 5)


def colle(t):
    """Jamais un mot seul sur une ligne : les deux derniers mots de chaque phrase sont liés (espace insécable)."""
    return "\n".join(p[: p.rfind(" ")] + "\u00a0" + p[p.rfind(" ") + 1:] if " " in p else p for p in t.split("\n"))


def spec(n):
    # Sa couverture garde sa largeur (ses trois lignes) ; ses paragraphes, toute la largeur.
    return [("texte", "corps", SES[n], IDX.get(n, list(range(len(SES[n])))))] if n == 1 else [("texte", "corps", SES[n], IDX.get(n, list(range(len(SES[n])))), T)]


HAUT = int(os.environ.get("HAUT", 780))
slides, images = [], {}
for n in range(1, 10):
    fond, bas, bl = g.blocs(src(n), spec(n))
    # Jamais une ligne contre sa photo : notre texte s'arrête où finit le sien
    # (+ 20 px), pas au bord de son bandeau.
    # (Slides 3 et 4 : sous son vrai texte, pas sous son reste de copier-coller.)
    fin = {3: 480, 4: 480}.get(n) or g.mesurer(src(n))[2][-1][1]
    bl = [dict(b, max=min(b["max"], fin + 20)) for b in bl]
    s = {"image": src(n), "fond": fond, "blocs": bl}
    for l in LANGUES:
        s[l] = {"texte": colle(X[n][l])}
    images[src(n)] = {"source": "@youngsmertoo", "url": URL, "slide": n}
    if n == 9:
        # Avant sa dernière : la slide Bovary, à la taille et au pas de sa
        # slide 6 (« If you don't believe, who will? »), son bandeau sur une
        # autre de ses photos de Mayweather.
        _, _, (x6,) = g.blocs(src(6), spec(6))
        b = dict(x6, base=100.0, max=HAUT - 8, zone=[0, 0, 1440, HAUT])  # son haut de bandeau (slides 3 et 4)
        autre = src(N_AUTRE, AUTRE)
        _, bas_autre, _ = g.mesurer(autre)
        sb = {"image": autre, "app": True, "bande": {"hauteur": HAUT, "couleur": fond, "photo": bas_autre, "decalage": -1}, "fond": fond, "blocs": [b]}
        for l in LANGUES:
            sb[l] = {"texte": colle(g.equilibre(BOVARY[l], b["police"], b["taille"], b["largeur"]))}
        slides.append(sb)
        images[autre] = {"source": "@youngsmertoo", "url": URL_AUTRE, "slide": N_AUTRE}
    slides.append(s)

post = {
    "id": "ys-003",
    "format": "remake",
    "source": {"url": URL, "vues": 133900, "publie_le": "2025-10-08", "accroche": "This is why you Should Be Delusional in Your Craft."},
    "titre": X[1],
    "legendes": LEGENDES,
    "musique": {"titre": "Chamber of Reflection", "url": "https://www.tiktok.com/music/chamber-of-reflection-7185064054417786881"},
    "notes": "134 k, Floyd Mayweather. Ses 9 slides gardées, son bandeau réécrit (sans ses restes de copier-coller des slides 3 et 4) ; la slide Bovary, sans numéro, ajoutée avant sa dernière (fin : nommer sa vision), sur sa photo de Mayweather jeune (7688809395966332190, slide 4).",
    "images": images,
    "slides": slides,
}
with open(os.path.join(ICI, "ys-003.json"), "w") as f:
    json.dump(post, f, ensure_ascii=False, indent=1)
print("posts/ys-003.json :", len(slides), "slides")
