import json, sys

FOND = "images/fonds/met-437465.jpg"
PROV = {"source": "met", "objet": 437465, "titre": "Portrait of a Man", "artiste": "Hyacinthe Rigaud", "date": "1693", "url": "https://www.metmuseum.org/art/collection/search/437465"}

# (avant, di, argot, phrase) par langue ; 7 paires + la slide Bovary.
L = {
 "es": ("en vez de «{}»", "di", [
   ("aguas", "«Le ruego extreme precauciones, pues el peligro acecha.»"),
   ("¿neta?", "«¿Me asegura usted que tal afirmación es verídica?»"),
   ("qué hueva", "«Me invade una desidia de proporciones colosales.»"),
   ("me vale", "«Tal asunto me resulta absolutamente indiferente.»"),
   ("ni modo", "«Habré de resignarme ante lo inevitable.»"),
   ("no manches", "«Me resulta del todo inverosímil lo que me relata.»"),
   ("jajaja", "«Su ocurrencia me ha provocado un regocijo incontenible.»"),
   ("no tengo palabras", "«Cada día aprendo una palabra nueva con Bovary.»")]),
 "en": ("instead of «{}»", "say", [
   ("heads up", "«I beg you to take every precaution, for danger lurks.»"),
   ("fr?", "«Do you assure me that such a claim is truthful?»"),
   ("ugh, so boring", "«I am overcome by a sloth of colossal proportions.»"),
   ("idc", "«This matter is of complete indifference to me.»"),
   ("oh well", "«I shall resign myself to the inevitable.»"),
   ("no way", "«What you relate strikes me as wholly implausible.»"),
   ("lmao", "«Your wit has stirred in me an uncontainable mirth.»"),
   ("I have no words", "«Each day I learn a new word with Bovary.»")]),
 "tr": ("«{}» yerine", "de ki", [
   ("aman ha", "«Azami özeni göstermenizi rica ederim, zira tehlike kol geziyor.»"),
   ("cidden mi?", "«Bu beyanın hakikate uygun olduğuna emin misiniz?»"),
   ("of ya, üşendim", "«Muazzam boyutlarda bir üşengeçlik beni esir aldı.»"),
   ("bana ne", "«Bu mesele bana tamamen kayıtsız gelmektedir.»"),
   ("neyse ya", "«Kaçınılmaz olana boyun eğmekten başka çarem yok.»"),
   ("yok artık", "«Anlattıklarınız bana son derece inanılmaz geliyor.»"),
   ("ahahah", "«Nükteniz bende zapt edilemez bir neşe uyandırdı.»"),
   ("söz bitti", "«Bovary ile her gün yeni bir kelime öğreniyorum.»")]),
 "hu": ("«{}» helyett", "mondd", [
   ("vigyi", "«Kérem, tegyen meg minden óvintézkedést, mert veszély leselkedik.»"),
   ("most komoly?", "«Biztosít arról, hogy e kijelentés megfelel a valóságnak?»"),
   ("uncsi", "«Kolosszális méretű restség kerített hatalmába.»"),
   ("tökmindegy", "«Ez az ügy számomra teljességgel közömbös.»"),
   ("ez van", "«Bele kell nyugodnom az elkerülhetetlenbe.»"),
   ("ne már", "«Amit elbeszél, számomra teljességgel hihetetlen.»"),
   ("hahaha", "«Szellemessége féktelen derültséget váltott ki belőlem.»"),
   ("nincsenek szavaim", "«Bovaryval minden nap megtanulok egy új szót.»")]),
 "pt-BR": ("em vez de «{}»", "diga", [
   ("se liga", "«Rogo-lhe que redobre as precauções, pois o perigo espreita.»"),
   ("jura?", "«O senhor me assegura que tal afirmação é verídica?»"),
   ("que preguiça", "«Sou tomado por uma indolência de proporções colossais.»"),
   ("tô nem aí", "«Tal assunto me é absolutamente indiferente.»"),
   ("fazer o quê", "«Hei de resignar-me diante do inevitável.»"),
   ("fala sério", "«Parece-me de todo inverossímil o que o senhor me relata.»"),
   ("kkkkk", "«Sua tirada me causou um regozijo incontível.»"),
   ("tô sem palavras", "«Aprendo uma palavra nova por dia com o Bovary.»")]),
 "sr": ("umesto «{}»", "reci", [
   ("pazi bre", "«Molim Vas da preduzmete sve mere opreza, jer opasnost vreba.»"),
   ("majke ti?", "«Uveravate li me da je ta tvrdnja istinita?»"),
   ("smor", "«Obuzela me je lenjost kolosalnih razmera.»"),
   ("boli me uvo", "«Ta stvar mi je potpuno ravnodušna.»"),
   ("šta da se radi", "«Moraću da se pomirim sa neizbežnim.»"),
   ("ma daj", "«Ono što mi pripovedate čini mi se sasvim neverovatnim.»"),
   ("hahaha", "«Vaša dosetka izazvala je u meni nezadrživo veselje.»"),
   ("nemam reči", "«Uz Bovary svaki dan naučim po jednu novu reč.»")]),
 "it": ("invece di «{}»", "di'", [
   ("occhio", "«La prego di usare ogni cautela, poiché il pericolo è in agguato.»"),
   ("ma sul serio?", "«Mi assicura che tale affermazione corrisponde al vero?»"),
   ("che sbatti", "«Mi pervade un'accidia di proporzioni colossali.»"),
   ("me ne frego", "«Tale questione mi lascia del tutto indifferente.»"),
   ("vabbè", "«Dovrò rassegnarmi all'inevitabile.»"),
   ("ma va'", "«Ciò che mi racconta mi pare del tutto inverosimile.»"),
   ("ahahah", "«La sua arguzia mi ha suscitato un'ilarità incontenibile.»"),
   ("non ho parole", "«Ogni giorno imparo una parola nuova con Bovary.»")]),
}

TITRE = {
 "es": "Cómo hablar como un caballero",
 "en": "How to talk like a gentleman",
 "tr": "Bir centilmen gibi nasıl konuşulur",
 "hu": "Hogyan beszélj úgy, mint egy úriember",
 "pt-BR": "Como falar como um cavalheiro",
 "sr": "Kako da govoriš kao pravi džentlmen",
 "it": "Come parlare da vero gentiluomo",
}
CREDIT = {
 "es": "Retrato: Hyacinthe Rigaud, 1693 (The Met, dominio público).",
 "en": "Portrait: Hyacinthe Rigaud, 1693 (The Met, public domain).",
 "tr": "Portre: Hyacinthe Rigaud, 1693 (The Met, kamu malı).",
 "hu": "Portré: Hyacinthe Rigaud, 1693 (The Met, közkincs).",
 "pt-BR": "Retrato: Hyacinthe Rigaud, 1693 (The Met, domínio público).",
 "sr": "Portret: Hyacinthe Rigaud, 1693 (The Met, javno dobro).",
 "it": "Ritratto: Hyacinthe Rigaud, 1693 (The Met, pubblico dominio).",
}
ACCROCHE = {
 "es": "¿Cuál vas a usar hoy? 🧐🍷",
 "en": "Which one are you using today? 🧐🍷",
 "tr": "Bugün hangisini kullanacaksın? 🧐🍷",
 "hu": "Ma melyiket használod? 🧐🍷",
 "pt-BR": "Qual você vai usar hoje? 🧐🍷",
 "sr": "Koju ćeš danas da iskoristiš? 🧐🍷",
 "it": "Quale userai oggi? 🧐🍷",
}
TAGS = {
 "es": "#español #vocabulario #hablarbien #palabrasbonitas",
 "en": "#vocabulary #english #wordsmatter #speakwell",
 "tr": "#türkçe #kelime #kelimedağarcığı #güzelkonuşmak",
 "hu": "#magyar #szókincs #magyarnyelv #szavak",
 "pt-BR": "#português #vocabulário #falarbem #palavras",
 "sr": "#srpski #rečnik #lepreči #jezik",
 "it": "#italiano #vocabolario #parlarebene #parole",
}

slides = []
for i in range(8):
    s = {"type": "retrato_app" if i == 7 else "retrato", "fond": FOND}
    for lg, (avant, di, paires) in L.items():
        a, f = paires[i]
        s[lg] = {"haut": avant.format(a), "di": di, "frase": f}
    slides.append(s)

post = {
 "id": "bd-001",
 "format": "remake",
 "gabarit": "caballero",
 "source": {"url": "https://www.tiktok.com/@biendicho.app/video/7704790649933024519", "vues": 458000, "publie_le": "2026-11-05", "accroche": "en vez de «aguas» · di «Le ruego extreme precauciones, pues el peligro acecha.» (el argot mexicano, luego su versión más solemne, sobre un retrato de caballero)"},
 "titre": TITRE,
 "legendes": {lg: f"{ACCROCHE[lg]}\n{CREDIT[lg]}\n{TAGS[lg]}" for lg in L},
 "musique": {"titre": "Vivaldi..... · LY", "url": "https://www.tiktok.com/music/Vivaldi-7456984810428205829"},
 "notes": "Son meilleur post (458 k, 05/11) : sept slides sur le même portrait (un gentilhomme à perruque, l'air peint par une IA), l'argot mexicain en haut, sa version la plus solennelle en bas ; pas de slide de marque. Refait sur un vrai portrait du domaine public (Rigaud, 1693, The Met), avec l'argot et la tournure solennelle DE chaque langue, et une slide Bovary AJOUTÉE à la fin dans le même gabarit (« en vez de «no tengo palabras» · di «Cada día aprendo una palabra nueva con Bovary.» ») avec le badge App Store. L'espagnol garde ses sept phrases mot pour mot.",
 "images": {FOND: PROV},
 "slides": slides,
}
for s in slides:
    for lg in L:
        s[lg]["frase"] = s[lg]["frase"].replace(" Bovary.»", "\u00a0Bovary.»")
json.dump(post, open(sys.argv[1], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("ok", len(slides))
# Les guillemets de chaque langue (l'espagnol et l'italien gardent «…»).
Q = {"en": ("“", "”"), "tr": ("“", "”"), "pt-BR": ("“", "”"), "hu": ("„", "”"), "sr": ("„", "“")}
for s in post["slides"]:
    for lg, (o, f) in Q.items():
        for k in ("haut", "frase"):
            s[lg][k] = s[lg][k].replace("«", o).replace("»", f)
json.dump(post, open(sys.argv[1], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("guillemets ok")
