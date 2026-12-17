# Génère posts/gj-001.json : le remake de « 5 niche things that make people
# instantly comfortable around you » (@growthwithjohn2, 480 k,
# 7711425848951213326), ses 6 slides et ses photos gardées, ses textes dans
# les 7 langues ; SA slide de pub (la 5e, « 4.hide your phone at dinner » et
# son app blocker « brainmaxx ») devient LA slide Bovary : « 4.say exactly
# what you mean », dans sa voix, et une vraie capture de Bovary (l'écran d'un
# mot, dans la langue) dans le cadre de la sienne.
#   python3 posts/gen-gj-001.py
import json
import os

ICI = os.path.dirname(os.path.abspath(__file__))
POST = "7711425848951213326"
URL = f"https://www.tiktok.com/@growthwithjohn2/photo/{POST}"
src = lambda n: f"images/source/{POST}/{n}.jpg"  # noqa: E731
LANGUES = ["en", "tr", "hu", "pt-BR", "sr", "it", "pl"]

# Ses mesures (outils/gabarit.py) : titre 82 px au pas de 89, texte 48,6 px au
# pas de 53, marge gauche 110, lignes pleines jusqu'au bord droit de ses
# photos (972) ; ligne de base = haut d'un « l » + 0,73 × taille.
TT, PT = 82, 89
TX, PX = 48.6, 53
X, LARG = 110, 862
NOIR = "#000000"
MARGE = 18


def titre(base, max_, lignes=2):
    """Son titre, ancré par sa DERNIÈRE ligne (`base`) : plus long, il monte."""
    return {"id": "titre", "taille": TT, "pas": PT, "couleur": NOIR, "x": X, "largeur": LARG, "base": base, "max": max_,
            "ancre": "bas", "lignesMax": lignes}


def texte(ecart, max_=1250, id_="texte", suit="titre"):
    return {"id": id_, "taille": TX, "pas": PX, "couleur": NOIR, "x": X, "largeur": LARG, "base": 0,
            "suit": suit, "ecart": ecart, "autour": True, "marge": MARGE, "max": max_}


COUV = {
    "en": ("5 niche things that make people instantly comfortable around you", "(as someone who used to make every conversation feel awkward)"),
    "tr": ("insanların yanında anında rahat hissetmesini sağlayan 5 niş şey", "(her sohbeti tuhaflaştıran biri olarak)"),
    "hu": ("5 apróság, amitől az emberek azonnal jól érzik magukat melletted", "(valakiként, aki régen minden beszélgetést kínossá tett)"),
    "pt-BR": ("5 coisas de nicho que deixam qualquer um à vontade com você na hora", "(de alguém que deixava toda conversa constrangedora)"),
    "sr": ("5 sitnica zbog kojih se ljudi odmah osećaju opušteno pored tebe", "(kao neko ko je svaki razgovor činio neprijatnim)"),
    "it": ("5 cose di nicchia che mettono subito a proprio agio le persone con te", "(da uno che rendeva imbarazzante ogni conversazione)"),
    "pl": ("5 drobiazgów, przy których ludzie od razu czują się przy tobie swobodnie", "(jako ktoś, kto każdą rozmowę robił niezręczną)"),
}
S = {}
S[2] = {
    "en": ("1.smile before you say hello", "not a big grin, just a warm face. i used to walk up looking so serious that people thought i was annoyed. a small smile tells someone you're _safe_ before you've said a word."),
    "tr": ("1.merhaba demeden önce gülümse", "kocaman bir sırıtış değil, sadece sıcak bir yüz. eskiden insanlara o kadar ciddi bir yüzle yaklaşırdım ki kızgın olduğumu sanırlardı. küçük bir gülümseme, daha tek kelime etmeden _güvende_ olduklarını söyler."),
    "hu": ("1.mosolyogj, mielőtt köszönsz", "nem nagy vigyor, csak egy meleg arc. régen olyan komoly arccal mentem oda az emberekhez, hogy azt hitték, mérges vagyok. egy kis mosoly már egy szó előtt elárulja, hogy _biztonságban_ vannak."),
    "pt-BR": ("1.sorria antes de dizer oi", "não um sorrisão, só um rosto acolhedor. eu chegava nas pessoas tão sério que elas achavam que eu estava irritado. um sorriso pequeno diz que a pessoa está _segura_ antes de você falar qualquer coisa."),
    "sr": ("1.nasmeši se pre nego što kažeš zdravo", "ne veliki osmeh, samo topao izraz lica. prilazio sam ljudima toliko ozbiljan da su mislili da sam iznerviran. mali osmeh govori nekome da je _siguran_ pre nego što si rekao ijednu reč."),
    "it": ("1.sorridi prima di dire ciao", "non un sorrisone, solo un viso caldo. mi avvicinavo alla gente così serio che pensavano fossi infastidito. un piccolo sorriso dice a qualcuno che è al _sicuro_ prima ancora che tu parli."),
    "pl": ("1.uśmiechnij się, zanim powiesz cześć", "nie wielki uśmiech, tylko ciepła twarz. podchodziłem do ludzi tak poważny, że myśleli, że jestem zirytowany. mały uśmiech mówi komuś, że jest _bezpieczny_, zanim powiesz choć słowo."),
}
S[3] = {
    "en": ("2.laugh at yourself", "spill the coffee, say the wrong name, own it. i used to go red and get defensive over every tiny mistake. laughing it off shows people they don't have to be _perfect_ around you either."),
    "tr": ("2.kendine gül", "kahveyi dök, yanlış ismi söyle, sahiplen. eskiden her küçük hatada kızarır, savunmaya geçerdim. gülüp geçmek, insanlara senin yanında da _mükemmel_ olmak zorunda olmadıklarını gösterir."),
    "hu": ("2.nevess magadon", "kiöntöd a kávét, rossz nevet mondasz, vállald. régen minden apró hibánál elvörösödtem és védekezni kezdtem. ha nevetsz rajta, az embereknek is megmutatod, hogy melletted nem kell _tökéletesnek_ lenniük."),
    "pt-BR": ("2.ria de si mesmo", "derrubou o café, errou o nome, assuma. eu ficava vermelho e na defensiva a cada errinho. rir disso mostra às pessoas que elas também não precisam ser _perfeitas_ perto de você."),
    "sr": ("2.smej se sebi", "prosuo si kafu, rekao pogrešno ime, priznaj. crveneo sam i branio se zbog svake sitne greške. kad se tome nasmeješ, pokazuješ ljudima da ni oni ne moraju da budu _savršeni_ pored tebe."),
    "it": ("2.ridi di te stesso", "rovesci il caffè, sbagli nome, ammettilo. diventavo rosso e mi mettevo sulla difensiva per ogni minimo errore. riderci su mostra alle persone che nemmeno loro devono essere _perfette_ con te."),
    "pl": ("2.śmiej się z siebie", "wylejesz kawę, pomylisz imię, przyznaj się. czerwieniłem się i broniłem przy każdym drobnym błędzie. śmiech pokazuje ludziom, że przy tobie też nie muszą być _idealni_."),
}
S[4] = {
    "en": ("3.go first with something real", "admit you're tired, or nervous, or a bit lost this year. i used to keep everything polished and nobody ever opened up to me. a little honesty from you gives people _permission_ to be honest back."),
    "tr": ("3.gerçek bir şeyle ilk sen başla", "yorgun, gergin ya da bu yıl biraz kaybolmuş olduğunu itiraf et. eskiden her şeyi kusursuz gösterirdim ve kimse bana açılmazdı. senden gelen biraz dürüstlük, insanlara dürüst olmak için _izin_ verir."),
    "hu": ("3.te nyiss először valami igazival", "valld be, hogy fáradt vagy, ideges, vagy idén kicsit elveszett. régen mindent tökéletesnek mutattam, és senki sem nyílt meg nekem. egy kis őszinteség tőled _engedélyt_ ad másoknak, hogy ők is őszinték legyenek."),
    "pt-BR": ("3.abra algo verdadeiro primeiro", "admita que está cansado, nervoso ou meio perdido este ano. eu deixava tudo impecável e ninguém nunca se abria comigo. um pouco de sinceridade sua dá _permissão_ para as pessoas serem sinceras de volta."),
    "sr": ("3.prvi podeli nešto iskreno", "priznaj da si umoran, nervozan ili malo izgubljen ove godine. sve sam držao uglancano i niko mi se nikad nije otvorio. malo iskrenosti od tebe daje ljudima _dozvolu_ da i oni budu iskreni."),
    "it": ("3.apriti per primo con qualcosa di vero", "ammetti che sei stanco, nervoso o un po' perso quest'anno. tenevo tutto impeccabile e nessuno si apriva mai con me. un po' di sincerità da parte tua dà alle persone il _permesso_ di essere sincere a loro volta."),
    "pl": ("3.zacznij od czegoś prawdziwego", "przyznaj, że jesteś zmęczony, zdenerwowany albo trochę zagubiony w tym roku. wszystko u mnie było wypolerowane i nikt nigdy mi się nie otwierał. odrobina szczerości z twojej strony daje ludziom _pozwolenie_, by też byli szczerzy."),
}
# LA slide Bovary : sa slide de pub (son app blocker), dans sa voix.
S[5] = {
    "en": ("4.say what you mean", "vague answers make people guess, and guessing makes them tense. i used to say \"it's fine\" and \"whatever\" because i never had the right _words_ ready.\n\ni started learning one new word a day with bovary and now i can say exactly how i feel without making it _weird_."),
    "tr": ("4.tam olarak ne demek istediğini söyle", "belirsiz cevaplar insanları tahmin etmeye zorlar, tahmin etmek de onları gerer. eskiden hiç doğru _kelimeler_ hazır olmadığı için \"sorun yok\" ve \"fark etmez\" derdim.\n\nbovary ile her gün yeni bir kelime öğrenmeye başladım ve artık ne hissettiğimi ortamı _tuhaflaştırmadan_ tam olarak söyleyebiliyorum."),
    "hu": ("4.mondd ki pontosan, amit gondolsz", "a homályos válaszok találgatásra kényszerítik az embereket, a találgatás pedig feszültté teszi őket. régen azt mondtam, „semmi baj” meg „mindegy”, mert sosem voltak kéznél a megfelelő _szavak_.\n\nelkezdtem minden nap egy új szót tanulni a bovaryval, és most pontosan ki tudom mondani, mit érzek, anélkül, hogy _kínos_ lenne."),
    "pt-BR": ("4.diga exatamente o que você quer dizer", "respostas vagas fazem as pessoas adivinharem, e adivinhar as deixa tensas. eu dizia \"tá tudo bem\" e \"tanto faz\" porque nunca tinha as _palavras_ certas prontas.\n\ncomecei a aprender uma palavra nova por dia com o bovary e agora consigo dizer exatamente o que sinto sem deixar o clima _estranho_."),
    "sr": ("4.reci tačno ono što misliš", "nejasni odgovori teraju ljude da pogađaju, a pogađanje ih čini napetim. govorio sam „sve je okej“ i „svejedno“ jer nikad nisam imao prave _reči_ spremne.\n\npočeo sam da učim jednu novu reč dnevno uz bovary i sad mogu tačno da kažem šta osećam, a da ne bude _čudno_."),
    "it": ("4.di' esattamente quello che intendi", "le risposte vaghe costringono le persone a indovinare, e indovinare le rende tese. dicevo \"va bene\" e \"fa lo stesso\" perché non avevo mai le _parole_ giuste pronte.\n\nho iniziato a imparare una parola nuova al giorno con bovary e ora riesco a dire esattamente come mi sento senza rendere tutto _strano_."),
    "pl": ("4.mów dokładnie to, co masz na myśli", "mgliste odpowiedzi każą ludziom zgadywać, a zgadywanie ich spina. mówiłem „jest okej” i „wszystko jedno”, bo nigdy nie miałem pod ręką właściwych _słów_.\n\nzacząłem uczyć się jednego nowego słowa dziennie z bovary i teraz potrafię powiedzieć dokładnie, co czuję, bez _dziwnej_ atmosfery."),
}
S[6] = {
    "en": ("5.talk slower than you think you should", "rushing tells people you're nervous, and nerves are contagious. i used to talk so fast i'd run out of breath. a slower voice makes everyone around you _settle_, you included."),
    "tr": ("5.düşündüğünden daha yavaş konuş", "acele etmek insanlara gergin olduğunu söyler, gerginlik de bulaşıcıdır. eskiden o kadar hızlı konuşurdum ki nefesim kesilirdi. daha yavaş bir ses, sen de dahil herkesi _sakinleştirir_."),
    "hu": ("5.beszélj lassabban, mint gondolnád", "a sietség elárulja, hogy ideges vagy, és az idegesség ragályos. régen olyan gyorsan beszéltem, hogy kifogytam a levegőből. egy lassabb hang mindenkit _megnyugtat_ körülötted, téged is."),
    "pt-BR": ("5.fale mais devagar do que acha que deveria", "a pressa mostra que você está nervoso, e nervosismo é contagioso. eu falava tão rápido que ficava sem ar. uma voz mais calma faz todo mundo ao redor _relaxar_, inclusive você."),
    "sr": ("5.pričaj sporije nego što misliš da treba", "žurba govori ljudima da si nervozan, a nervoza je zarazna. pričao sam toliko brzo da bi mi ponestalo daha. sporiji glas _smiruje_ sve oko tebe, pa i tebe."),
    "it": ("5.parla più piano di quanto pensi", "la fretta dice alle persone che sei nervoso, e il nervosismo è contagioso. parlavo così veloce da restare senza fiato. una voce più lenta fa _rilassare_ tutti intorno a te, te compreso."),
    "pl": ("5.mów wolniej, niż ci się wydaje", "pośpiech mówi ludziom, że się denerwujesz, a nerwy są zaraźliwe. mówiłem tak szybko, że brakowało mi tchu. wolniejszy głos sprawia, że wszyscy wokół się _uspokajają_, ty też."),
}
LEGENDES = {
    "en": "#socialskills #confidence #selfimprovement",
    "tr": "#sosyalbeceriler #özgüven #kişiselgelişim",
    "hu": "#szociáliskészségek #magabiztosság #önfejlesztés",
    "pt-BR": "#habilidadessociais #confiança #autodesenvolvimento",
    "sr": "#socijalneveštine #samopouzdanje #samorazvoj",
    "it": "#abilitàsociali #autostima #crescitapersonale",
    "pl": "#umiejętnościspołeczne #pewnośćsiebie #samorozwój",
}

# Ses photos (outils/gabarit.py), [x, y, l, h].
PHOTO = {
    1: [492, 633, 480, 358],
    2: [528, 511, 444, 330],
    3: [107, 511, 445, 330],
    4: [532, 456, 440, 443],
    6: [108, 552, 444, 336],
}
# Sa capture de Brainmaxx : x 536–973, y 378–960, coins ronds. La nôtre :
# l'écran d'un mot de Bovary (la fiche App Store, 645 × 1398 : écran x 68–576),
# recadré à SES proportions (437 × 582).
CADRE = [536, 378, 437, 582]
RECADRAGE = [68, 446, 508, 676]


def colle(t):
    """Ses paragraphes ne finissent jamais sur un mot seul : les deux derniers mots, collés (espace insécable)."""
    def un(p):
        mots = p.split(" ")
        if len(mots) < 4 or len(mots[-2]) + len(mots[-1]) > 19:  # trop large pour sa colonne à côté d'une photo
            return p
        return " ".join(mots[:-2]) + " " + mots[-2] + "\u00a0" + mots[-1]
    return "\n".join(un(p) for p in t.split("\n"))


def slide(n, blocs, textes, app=False):
    s = {"image": src(n), "garder": [PHOTO[n]] if n in PHOTO else [], "blocs": blocs}
    if app:
        s["app"] = True
        s["capture"] = {"ecran": "03_word-detail.jpg", "cadre": CADRE, "recadrage": RECADRAGE, "rayon": 30, "bord": "#E6E0DA"}
    for lg in LANGUES:
        s[lg] = textes[lg]
    return s


slides = [
    # Couverture : titre (sa 3e ligne : haut d'un « d » à 554), sa parenthèse à côté de la photo.
    slide(1, [titre(554 + 60, 640, 4), texte(65, 1250, "sous")],
          {lg: {"titre": COUV[lg][0], "sous": COUV[lg][1]} for lg in LANGUES}),
]
for n, haut_titre, ecart, max_titre in [(2, 431, 66, 515), (3, 431, 66, 515), (4, 379, 66, 460), (5, 299, 66, 385), (6, 477, 65, 560)]:
    slides.append(slide(n, [titre(haut_titre + 60, max_titre, 2 if n != 6 else 3), texte(ecart)],
                        {lg: {"titre": S[n][lg][0], "texte": colle(S[n][lg][1])} for lg in LANGUES}, app=(n == 5)))

post = {
    "id": "gj-001",
    "format": "remake",
    "source": {"url": URL, "vues": 480200, "publie_le": "2026-11-23", "accroche": COUV["en"][0]},
    "titre": {lg: COUV[lg][0] for lg in LANGUES},
    "legendes": LEGENDES,
    "musique": {"titre": "original sound · b", "url": "https://www.tiktok.com/music/original-sound-7614740312052878093"},
    "notes": "Son tube (480 k). Ses 6 slides et ses photos gardées, ses textes dans les 7 langues ; sa slide de pub (« 4.hide your phone at dinner », son app blocker brainmaxx et sa capture) devient la slide Bovary « 4.say what you mean », dans sa voix, avec l'écran d'un mot de Bovary dans la langue dans le cadre de sa capture.",
    "images": {src(n): {"source": "@growthwithjohn2", "url": URL, "slide": n} for n in range(1, 7)},
    "slides": slides,
}
with open(os.path.join(ICI, "gj-001.json"), "w", encoding="utf-8") as f:
    json.dump(post, f, ensure_ascii=False, indent=2)
    f.write("\n")
print("posts/gj-001.json :", len(slides), "slides,", len(LANGUES), "langues")
