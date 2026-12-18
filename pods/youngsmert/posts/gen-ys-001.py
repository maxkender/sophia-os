# Génère posts/ys-001.json : le remake de « I'll teach you how to be confident
# in 6 steps » (@youngsmertoo, 966 k, 7557424779796417823), ses 7 slides
# gardées (Terence Crawford), ses textes réécrits dans les 7 langues, et
# l'étape Bovary AJOUTÉE (« 6. Words and Thought: ») avant sa dernière, sur
# une autre de ses photos de Crawford (« How to Get Ahead of 99% of People »,
# 7567113758271753502, slide 3 : ses ceintures). Son « 6 steps » devient
# « 7 steps », sa « 6. Physical confidence: » devient la 7.
#   python3 posts/gen-ys-001.py
import json
import os
import sys

ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ICI, "..", "outils"))
import gabarit as g  # noqa: E402

POST = "7557424779796417823"
AUTRE = "7567113758271753502"
URL = f"https://www.tiktok.com/@youngsmertoo/photo/{POST}"
URL_AUTRE = f"https://www.tiktok.com/@youngsmertoo/photo/{AUTRE}"
src = lambda n, p=POST: f"images/source/{p}/{n}.jpg"  # noqa: E731
T = 1320  # largeur imposée de ses titres d'une ligne

LANGUES = ["en", "tr", "hu", "pt-BR", "sr", "it", "pl"]

# Les textes, slide par slide : (titre, texte) dans chaque langue.
COUV = {
    "en": "I'll teach you how to be confident in 7 steps",
    "tr": "Sana 7 adımda özgüvenli olmayı öğreteceğim",
    "hu": "Megtanítalak 7 lépésben magabiztosnak lenni",
    "pt-BR": "Vou te ensinar a ser confiante em 7 passos",
    "sr": "Naučiću te da budeš samopouzdan u 7 koraka",
    "it": "Ti insegno a essere sicuro di te in 7 passi",
    "pl": "Nauczę cię być pewnym siebie w 7 krokach",
}
S = {}
S[2] = {
    "en": ("1. Realization:", "Confidence begins when you understand that nobody is truly watching you.\nPeople are too focused on themselves to notice your every move, so live freely.\nYou don’t need validation from anyone but yourself.\nLet go of control. Let go of fear. Just be."),
    "tr": ("1. Farkındalık:", "Özgüven, kimsenin seni gerçekten izlemediğini anladığında başlar.\nİnsanlar her hareketini fark edemeyecek kadar kendileriyle meşgul, o yüzden özgürce yaşa.\nKendinden başka kimsenin onayına ihtiyacın yok.\nKontrolü bırak. Korkuyu bırak. Sadece ol."),
    "hu": ("1. Felismerés:", "A magabiztosság ott kezdődik, amikor megérted, hogy valójában senki sem figyel téged.\nAz emberek túlságosan magukkal vannak elfoglalva ahhoz, hogy minden mozdulatodat észrevegyék, úgyhogy élj szabadon.\nNincs szükséged más jóváhagyására, csak a tiédre.\nEngedd el az irányítást. Engedd el a félelmet. Csak légy."),
    "pt-BR": ("1. Percepção:", "A confiança começa quando você entende que ninguém está realmente te observando.\nAs pessoas estão ocupadas demais consigo mesmas para notar cada passo seu, então viva livre.\nVocê não precisa da aprovação de ninguém além de você mesmo.\nSolte o controle. Solte o medo. Apenas seja."),
    "sr": ("1. Spoznaja:", "Samopouzdanje počinje kada shvatiš da te niko zapravo ne posmatra.\nLjudi su previše zaokupljeni sobom da bi primetili svaki tvoj pokret, zato živi slobodno.\nNe treba ti ničije odobrenje osim tvog.\nPusti kontrolu. Pusti strah. Samo budi."),
    "it": ("1. Consapevolezza:", "La sicurezza inizia quando capisci che nessuno ti sta davvero guardando.\nLe persone sono troppo concentrate su sé stesse per notare ogni tua mossa, quindi vivi libero.\nNon ti serve l’approvazione di nessuno tranne la tua.\nLascia andare il controllo. Lascia andare la paura. Sii e basta."),
    "pl": ("1. Uświadomienie:", "Pewność siebie zaczyna się, gdy rozumiesz, że nikt tak naprawdę cię nie obserwuje.\nLudzie są zbyt zajęci sobą, żeby zauważać każdy twój ruch, więc żyj swobodnie.\nNie potrzebujesz niczyjej aprobaty poza własną.\nOdpuść kontrolę. Odpuść strach. Po prostu bądź."),
}
S[3] = {
    "en": ("2. Passion and Purpose:", "Understand that nobody is truly watching you.\nFind something that lights a fire in you, a sport, a skill, a craft.\nDo it because it makes you feel alive, not because others approve.\nIf you’re already on a path, master it. Study it. Evolve daily.\nWhen you give yourself fully to something, confidence naturally follows.\nYou don’t need validation from anyone but yourself.\nLet go of control. Let go of fear. Just be."),
    "tr": ("2. Tutku ve Amaç:", "Kimsenin seni gerçekten izlemediğini anla.\nİçinde ateş yakan bir şey bul: bir spor, bir beceri, bir zanaat.\nBaşkaları onaylasın diye değil, seni canlı hissettirdiği için yap.\nZaten bir yoldaysan, ustalaş. Çalış. Her gün geliş.\nKendini bir şeye tamamen verdiğinde özgüven kendiliğinden gelir.\nKendinden başka kimsenin onayına ihtiyacın yok.\nKontrolü bırak. Korkuyu bırak. Sadece ol."),
    "hu": ("2. Szenvedély és cél:", "Értsd meg, hogy valójában senki sem figyel téged.\nTalálj valamit, ami tüzet gyújt benned: egy sportot, egy készséget, egy mesterséget.\nAzért csináld, mert élőnek érzed magad tőle, ne azért, mert mások helyeslik.\nHa már úton vagy, légy benne mester. Tanuld. Fejlődj minden nap.\nHa teljesen odaadod magad valaminek, a magabiztosság magától jön.\nNincs szükséged senki jóváhagyására, csak a sajátodra.\nEngedd el az irányítást. Engedd el a félelmet. Csak légy."),
    "pt-BR": ("2. Paixão e Propósito:", "Entenda que ninguém está realmente te observando.\nEncontre algo que acenda um fogo em você: um esporte, uma habilidade, um ofício.\nFaça porque te faz sentir vivo, não porque os outros aprovam.\nSe você já está num caminho, domine-o. Estude. Evolua todo dia.\nQuando você se entrega por inteiro a algo, a confiança vem naturalmente.\nVocê não precisa da aprovação de ninguém além de você mesmo.\nSolte o controle. Solte o medo. Apenas seja."),
    "sr": ("2. Strast i svrha:", "Shvati da te niko zapravo ne posmatra.\nPronađi nešto što pali vatru u tebi: sport, veštinu, zanat.\nRadi to jer se zbog toga osećaš živim, a ne zato što drugi odobravaju.\nAko si već na putu, savladaj ga. Uči. Napreduj svaki dan.\nKada se potpuno predaš nečemu, samopouzdanje dolazi samo od sebe.\nNe treba ti ničije odobrenje osim tvog.\nPusti kontrolu. Pusti strah. Samo budi."),
    "it": ("2. Passione e scopo:", "Capisci che nessuno ti sta davvero guardando.\nTrova qualcosa che accenda un fuoco in te: uno sport, un’abilità, un mestiere.\nFallo perché ti fa sentire vivo, non perché gli altri approvano.\nSe sei già su una strada, padroneggiala. Studia. Migliora ogni giorno.\nQuando ti dai completamente a qualcosa, la sicurezza arriva da sola.\nNon ti serve l’approvazione di nessuno tranne la tua.\nLascia andare il controllo. Lascia andare la paura. Sii e basta."),
    "pl": ("2. Pasja i cel:", "Zrozum, że nikt tak naprawdę cię nie obserwuje.\nZnajdź coś, co rozpala w tobie ogień: sport, umiejętność, rzemiosło.\nRób to, bo czujesz, że żyjesz, a nie dlatego, że inni to akceptują.\nJeśli już jesteś na drodze, opanuj ją. Ucz się. Rozwijaj się codziennie.\nGdy oddajesz się czemuś w całości, pewność siebie przychodzi sama.\nNie potrzebujesz niczyjej aprobaty poza własną.\nOdpuść kontrolę. Odpuść strach. Po prostu bądź."),
}
S[4] = {
    "en": ("3. Self Trust:", "Confidence is built on promises the ones you keep to yourself.\nWhen you say you’ll do something and follow through, you prove to your mind that it can rely on you.\nThat’s where self-respect is born."),
    "tr": ("3. Kendine Güven:", "Özgüven sözler üzerine kurulur, kendine tuttuğun sözler.\nBir şey yapacağını söyleyip sonuna kadar götürdüğünde, zihnine sana güvenebileceğini kanıtlarsın.\nÖzsaygı işte orada doğar."),
    "hu": ("3. Bízz magadban:", "A magabiztosság ígéretekre épül: azokra, amelyeket magadnak megtartasz.\nHa azt mondod, megteszel valamit, és végig is viszed, bebizonyítod az elmédnek, hogy számíthat rád.\nItt születik az önbecsülés."),
    "pt-BR": ("3. Confiar em Si:", "A confiança é construída com promessas, as que você cumpre consigo mesmo.\nQuando você diz que vai fazer algo e vai até o fim, prova para a sua mente que ela pode contar com você.\nÉ aí que nasce o respeito próprio."),
    "sr": ("3. Poverenje u sebe:", "Samopouzdanje se gradi na obećanjima, onima koja održiš sebi.\nKada kažeš da ćeš nešto uraditi i to ispuniš, dokazuješ svom umu da može da se osloni na tebe.\nTu se rađa samopoštovanje."),
    "it": ("3. Fiducia in te stesso:", "La sicurezza si costruisce sulle promesse, quelle che mantieni con te stesso.\nQuando dici che farai qualcosa e lo porti a termine, dimostri alla tua mente che può contare su di te.\nÈ lì che nasce il rispetto di sé."),
    "pl": ("3. Zaufanie do siebie:", "Pewność siebie buduje się na obietnicach, tych, których dotrzymujesz sobie.\nGdy mówisz, że coś zrobisz, i doprowadzasz to do końca, udowadniasz umysłowi, że może na tobie polegać.\nTam rodzi się szacunek do siebie."),
}
S[5] = {
    "en": ("4. Discipline and Growth:", "Do the hard things. The uncomfortable things.\nDiscipline forges the mind the way fire hardens steel.\nIt strengthens your spirit, teaches resilience and transforms pain into power.\nThrough struggle you find your real self."),
    "tr": ("4. Disiplin ve Gelişim:", "Zor şeyleri yap. Rahatsız edici şeyleri.\nDisiplin zihni, ateşin çeliği sertleştirdiği gibi döver.\nRuhunu güçlendirir, sana dayanıklılığı öğretir ve acıyı güce dönüştürür.\nMücadelenin içinde gerçek kendini bulursun."),
    "hu": ("4. Fegyelem és fejlődés:", "Csináld a nehéz dolgokat. A kényelmetleneket.\nA fegyelem úgy kovácsolja az elmét, ahogy a tűz megedzi az acélt.\nErősíti a lelked, kitartásra tanít, és a fájdalmat erővé alakítja.\nA küzdelemben találod meg az igazi önmagad."),
    "pt-BR": ("4. Disciplina e Crescimento:", "Faça as coisas difíceis. As desconfortáveis.\nA disciplina forja a mente como o fogo endurece o aço.\nEla fortalece o seu espírito, ensina resiliência e transforma dor em poder.\nNa luta você encontra quem você realmente é."),
    "sr": ("4. Disciplina i rast:", "Radi teške stvari. Neprijatne stvari.\nDisciplina kuje um kao što vatra kali čelik.\nJača tvoj duh, uči te otpornosti i pretvara bol u snagu.\nKroz borbu pronalaziš pravog sebe."),
    "it": ("4. Disciplina e crescita:", "Fai le cose difficili. Quelle scomode.\nLa disciplina forgia la mente come il fuoco tempra l’acciaio.\nRafforza il tuo spirito, ti insegna la resilienza e trasforma il dolore in forza.\nNella lotta trovi il tuo vero io."),
    "pl": ("4. Dyscyplina i rozwój:", "Rób trudne rzeczy. Niewygodne rzeczy.\nDyscyplina kuje umysł tak, jak ogień hartuje stal.\nWzmacnia ducha, uczy odporności i zamienia ból w siłę.\nW walce odnajdujesz prawdziwego siebie."),
}
S[6] = {
    "en": ("5. Self-Talk and Identity:", "Your words shape your reality.\nIf you tell yourself you’re not enough, you’ll live like it.\nBut if you speak power into your name I am strong. I am worthy. I am becoming.\nyou’ll start walking like someone who believes it."),
    "tr": ("5. İç Ses ve Kimlik:", "Kelimelerin gerçekliğini şekillendirir.\nKendine yeterli olmadığını söylersen, öyle yaşarsın.\nAma kendine güçle seslenirsen: Ben güçlüyüm. Ben değerliyim. Ben gelişiyorum.\nkendine inanan biri gibi yürümeye başlarsın."),
    "hu": ("5. Belső hang és identitás:", "A szavaid formálják a valóságodat.\nHa azt mondod magadnak, hogy nem vagy elég, úgy is fogsz élni.\nDe ha erőt mondasz magadba: Erős vagyok. Értékes vagyok. Fejlődöm.\núgy kezdesz járni, mint aki hisz magában."),
    "pt-BR": ("5. Diálogo Interno e Identidade:", "Suas palavras moldam a sua realidade.\nSe você diz a si mesmo que não é suficiente, vai viver assim.\nMas se você fala com força sobre si: Eu sou forte. Eu sou digno. Eu estou me tornando.\nvocê começa a andar como alguém que acredita nisso."),
    "sr": ("5. Unutrašnji glas i identitet:", "Tvoje reči oblikuju tvoju stvarnost.\nAko sebi govoriš da nisi dovoljan, tako ćeš i živeti.\nAli ako sebi govoriš snagom: Jak sam. Vredan sam. Postajem.\npočećeš da hodaš kao neko ko u to veruje."),
    "it": ("5. Dialogo interiore e identità:", "Le tue parole plasmano la tua realtà.\nSe ti dici che non sei abbastanza, vivrai così.\nMa se dai forza al tuo nome: Sono forte. Valgo. Sto diventando.\ncomincerai a camminare come qualcuno che ci crede."),
    "pl": ("5. Dialog wewnętrzny i tożsamość:", "Twoje słowa kształtują twoją rzeczywistość.\nJeśli mówisz sobie, że nie wystarczasz, tak będziesz żyć.\nAle jeśli mówisz do siebie z mocą: Jestem silny. Jestem wart. Staję się.\nzaczniesz chodzić jak ktoś, kto w to wierzy."),
}
# L'étape Bovary, AJOUTÉE (Adrien, 17/12 : « learn how to speak so you can learn how to think »).
BOVARY = {
    "en": ("6. Words and Thought:", "Learn how to speak so you can learn how to think.\nEvery word you learn is a thought you can finally have.\nI learn one new word every day with Bovary.\nClear words. Clear mind. Calm confidence."),
    "tr": ("6. Kelimeler ve Düşünce:", "Düşünmeyi öğrenmek için konuşmayı öğren.\nÖğrendiğin her kelime, sonunda kurabildiğin bir düşüncedir.\nHer gün Bovary ile yeni bir kelime öğreniyorum.\nNet kelimeler. Net zihin. Sakin özgüven."),
    "hu": ("6. Szavak és gondolatok:", "Tanulj meg beszélni, hogy megtanulj gondolkodni.\nMinden új szó egy gondolat, amit végre meg tudsz fogalmazni.\nMinden nap egy új szót tanulok a Bovaryval.\nTiszta szavak. Tiszta fej. Nyugodt magabiztosság."),
    "pt-BR": ("6. Palavras e Pensamento:", "Aprenda a falar para poder aprender a pensar.\nCada palavra que você aprende é um pensamento que você finalmente pode ter.\nTodo dia eu aprendo uma palavra nova com o Bovary.\nPalavras claras. Mente clara. Confiança tranquila."),
    "sr": ("6. Reči i misli:", "Nauči da govoriš da bi naučio da misliš.\nSvaka reč koju naučiš je misao koju konačno možeš da imaš.\nSvaki dan učim jednu novu reč uz Bovary.\nJasne reči. Jasan um. Mirno samopouzdanje."),
    "it": ("6. Parole e pensiero:", "Impara a parlare, così impari a pensare.\nOgni parola che impari è un pensiero che finalmente puoi avere.\nOgni giorno imparo una parola nuova con Bovary.\nParole chiare. Mente chiara. Sicurezza calma."),
    "pl": ("6. Słowa i myśli:", "Naucz się mówić, żeby nauczyć się myśleć.\nKażde nowe słowo to myśl, którą wreszcie możesz mieć.\nCodziennie uczę się jednego nowego słowa z Bovary.\nJasne słowa. Jasny umysł. Spokojna pewność siebie."),
}
S[7] = {
    "en": ("7. Physical confidence:", "Move your body. Train it. Challenge it.\nWorking out isn’t just about looks it’s about presence.\nEach rep, each drop of sweat, tells your mind you are capable.\nA strong body creates a strong mind."),
    "tr": ("7. Fiziksel Özgüven:", "Bedenini hareket ettir. Çalıştır. Zorla.\nSpor sadece görünüşle ilgili değil, duruşla ilgili.\nHer tekrar, her ter damlası zihnine yapabileceğini söyler.\nGüçlü bir beden güçlü bir zihin yaratır."),
    "hu": ("7. Testi magabiztosság:", "Mozgasd a tested. Edzd. Tedd próbára.\nAz edzés nem csak a külsőről szól, hanem a kisugárzásról.\nMinden ismétlés, minden csepp verejték azt üzeni az elmédnek, hogy képes vagy rá.\nAz erős test erős elmét teremt."),
    "pt-BR": ("7. Confiança Física:", "Mova o seu corpo. Treine. Desafie.\nTreinar não é só sobre aparência, é sobre presença.\nCada repetição, cada gota de suor diz à sua mente que você é capaz.\nUm corpo forte cria uma mente forte."),
    "sr": ("7. Fizičko samopouzdanje:", "Pokreni telo. Treniraj ga. Izazovi ga.\nTrening nije samo zbog izgleda, već zbog prisustva.\nSvako ponavljanje, svaka kap znoja govori tvom umu da si sposoban.\nJako telo stvara jak um."),
    "it": ("7. Sicurezza fisica:", "Muovi il corpo. Allenalo. Sfidalo.\nAllenarsi non riguarda solo l’aspetto, riguarda la presenza.\nOgni ripetizione, ogni goccia di sudore dice alla tua mente che sei capace.\nUn corpo forte crea una mente forte."),
    "pl": ("7. Pewność fizyczna:", "Ruszaj ciałem. Trenuj je. Rzucaj mu wyzwania.\nTrening to nie tylko wygląd, to obecność.\nKażde powtórzenie, każda kropla potu mówi twojemu umysłowi, że dasz radę.\nSilne ciało tworzy silny umysł."),
}
LEGENDES = {
    "en": "#slideshow #relateable #confidence #boxing #hopecore",
    "tr": "#slideshow #özgüven #boks #hopecore #motivasyon",
    "hu": "#slideshow #magabiztosság #boksz #hopecore #motiváció",
    "pt-BR": "#slideshow #confiança #boxe #hopecore #motivação",
    "sr": "#slideshow #samopouzdanje #boks #hopecore #motivacija",
    "it": "#slideshow #autostima #boxe #hopecore #motivazione",
    "pl": "#slideshow #pewnośćsiebie #boks #hopecore #motywacja",
}

# SES lignes en anglais (pour mesurer ses tailles) et leurs indices dans le bandeau.
SES = {
    1: [("titre", "titre", ["I'll teach you how to be", "confident in 6 steps"], [0, 1])],
    2: [("titre", "titre", ["1. Realization:"], [0], T),
        ("texte", "corps", ["Confidence begins when you understand that", "nobody is truly watching you.", "People are too focused on themselves to", "notice your every move, so live freely.", "You don’t need validation from anyone but", "yourself.", "Let go of control. Let go of fear. Just be."], [1, 2, 3, 4, 5, 6, 7])],
    3: [("titre", "titre", ["2. Passion and Purpose:"], [0], T),
        ("texte", "etroit", ["Understand that nobody is truly watching you.", "Find something that lights a fire in you, a sport, a skill, a craft.", "Do it because it makes you feel alive, not because others approve.", "If you’re already on a path, master it. Study it. Evolve daily.", "When you give yourself fully to something, confidence naturally follows.", "You don’t need validation from anyone but yourself.", "Let go of control. Let go of fear. Just be."], [1, 2, 3, 4, 5, 6, 7])],
    4: [("titre", "titre", ["3. Self Trust:"], [0], T),
        ("texte", "etroit", ["Confidence is built on promises the ones you keep to", "yourself.", "When you say you’ll do something and follow through,", "you prove to your mind that it can rely on you.", "That’s where self-respect is born."], [1, 2, 3, 4, 5])],
    5: [("titre", "titre", ["4. Discipline and Growth:"], [0], T),
        ("texte", "etroit", ["Do the hard things. The uncomfortable things.", "Discipline forges the mind the way fire hardens steel.", "It strengthens your spirit, teaches resilience and", "transforms pain into power.", "Through struggle you find your real self."], [1, 2, 3, 4, 5])],
    6: [("titre", "titre", ["5. Self-Talk and Identity:"], [0], T),
        ("texte", "etroit", ["Your words shape your reality.", "If you tell yourself you’re not enough, you’ll live like it.", "But if you speak power into your name I am strong. I am", "worthy. I am becoming.", "you’ll start walking like someone who believes it."], [1, 2, 3, 4, 5])],
    7: [("titre", "titre", ["6. Physical confidence:"], [0], T),
        ("texte", "etroit", ["Move your body. Train it. Challenge it.", "Working out isn’t just about looks it’s about", "presence.", "Each rep, each drop of sweat, tells your mind", "you are capable.", "A strong body creates a strong mind."], [1, 2, 3, 4, 5, 6])],
}

def colle(t):
    """Jamais un mot seul sur une ligne : les deux derniers mots de chaque phrase sont liés (espace insécable)."""
    return "\n".join(p[: p.rfind(" ")] + "\u00a0" + p[p.rfind(" ") + 1:] if " " in p else p for p in t.split("\n"))


slides, images = [], {}
for n in range(1, 8):
    fond, bas, bl = g.blocs(src(n), SES[n], cx=737 if n == 1 else 720)
    s = {"image": src(n), "fond": fond, "blocs": bl}
    for l in LANGUES:
        s[l] = {"titre": colle(COUV[l])} if n == 1 else {"titre": S[n][l][0], "texte": colle(S[n][l][1])}
    images[src(n)] = {"source": "@youngsmertoo", "url": URL, "slide": n}
    if n == 7:
        # Avant sa dernière : l'étape Bovary, dans le style de sa slide 6
        # (« 5. Self-Talk and Identity: », son titre et son condensé), son
        # bandeau sur une autre de ses photos de Crawford (ses ceintures).
        _, _, modele = g.blocs(src(6), SES[6])
        HAUT = 700
        bv = []
        for b in modele:
            b = dict(b, max=HAUT - 8, zone=[0, 0, 1440, HAUT])
            bv.append(b)
        autre = src(3, AUTRE)
        _, bas_autre, _ = g.mesurer(autre)
        sb = {"image": autre, "app": True, "bande": {"hauteur": HAUT, "couleur": "#F1F4ED", "photo": bas_autre, "decalage": -1}, "fond": "#F1F4ED", "blocs": bv}
        for l in LANGUES:
            sb[l] = {"titre": BOVARY[l][0], "texte": colle(BOVARY[l][1])}
        slides.append(sb)
        images[autre] = {"source": "@youngsmertoo", "url": URL_AUTRE, "slide": 3}
    slides.append(s)

post = {
    "id": "ys-001",
    "format": "remake",
    "source": {"url": URL, "vues": 965500, "publie_le": "2025-10-04", "accroche": "I'll teach you how to be confident in 6 steps"},
    "titre": COUV,
    "legendes": LEGENDES,
    "musique": {"titre": "original sound · Valentina", "url": "https://www.tiktok.com/music/original-sound-7546302484097043214"},
    "notes": "Son tube (966 k), Terence Crawford. Ses 7 slides gardées, son bandeau réécrit ; l'étape Bovary « 6. Words and Thought: » ajoutée avant sa dernière (sa « 6. Physical confidence: » devient la 7, son « 6 steps » « 7 steps »), sur sa photo de Crawford aux ceintures (7567113758271753502, slide 3).",
    "images": images,
    "slides": slides,
}
with open(os.path.join(ICI, "ys-001.json"), "w") as f:
    json.dump(post, f, ensure_ascii=False, indent=1)
print("posts/ys-001.json :", len(slides), "slides")
