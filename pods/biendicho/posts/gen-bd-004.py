import json, re, sys

# Son « caballero » du 20/11 (24 k) : « en vez de «ahorita» » et six autres, « envíaselo a tu amigo / que siempre dice «ahorita» », puis la slide Bovary ajoutée.
FOND = "images/fonds/met-436017.jpg"
PROV = {"source": "met", "objet": 436017, "titre": "Monsieur Suisse", "artiste": "Gustave Courbet", "date": "1861", "url": "https://www.metmuseum.org/art/collection/search/436017"}

L = {
 "es": ("en vez de «{}»", "di", [
   ("ahorita", "«En algún momento entre este instante y el fin de los tiempos.»"),
   ("bájale", "«Le ruego moderar su ímpetu, estimado.»"),
   ("me cae gordo", "«Su sola presencia pone a prueba mi infinita paciencia.»"),
   ("simón", "«Afirmativo, y con el más genuino de los entusiasmos.»"),
   ("¿qué pedo?", "«¿Qué extraordinario acontecimiento nos convoca?»"),
   ("ya merito", "«Me hallo a escasos pasos de culminar mi empresa.»"),
   ("te quiero un chorro", "«Le profeso un afecto de proporciones torrenciales.»")],
  ("envíaselo a tu amigo", "que siempre dice «ahorita»"),
  ("no tengo palabras", "«Cada día aprendo una palabra nueva con Bovary.»")),
 "en": ("instead of «{}»", "say", [
   ("in a sec", "«At some point between this very instant and the end of time.»"),
   ("chill", "«I beg you to temper your vigor, my good sir.»"),
   ("I can't stand him", "«His mere presence puts my infinite patience to the test.»"),
   ("yup", "«Affirmative, and with the most genuine of enthusiasms.»"),
   ("what's going on?", "«What extraordinary occasion brings us together?»"),
   ("almost there", "«I find myself mere steps from completing my endeavor.»"),
   ("love you tons", "«I profess to you an affection of torrential proportions.»")],
  ("send this to your friend", "who always says «in a sec»"),
  ("I have no words", "«Each day I learn a new word with Bovary.»")),
 "tr": ("«{}» yerine", "de ki", [
   ("birazdan", "«Şu an ile zamanın sonu arasındaki bir anda.»"),
   ("sakin ol", "«Coşkunuzu biraz dizginlemenizi rica ederim, muhterem.»"),
   ("gıcık oluyorum", "«Sadece varlığı bile sonsuz sabrımı sınıyor.»"),
   ("aynen", "«Olumlu, hem de en içten coşkuyla.»"),
   ("ne oluyo ya?", "«Bizi hangi olağanüstü hadise bir araya getiriyor?»"),
   ("az kaldı", "«Teşebbüsümü tamamlamaya yalnızca birkaç adım uzaklıktayım.»"),
   ("seni çok seviyom", "«Size sel misali taşan bir sevgi besliyorum.»")],
  ("bunu arkadaşına gönder", "hep «birazdan» diyen"),
  ("söz bitti", "«Bovary ile her gün yeni bir kelime öğreniyorum.»")),
 "hu": ("«{}» helyett", "mondd", [
   ("mindjárt", "«Valamikor e pillanat és az idők végezete között.»"),
   ("nyugi", "«Kérem, mérsékelje hevességét, kedves uram.»"),
   ("nem bírom", "«Puszta jelenléte is próbára teszi végtelen türelmemet.»"),
   ("ja", "«Igenlő, mégpedig a legőszintébb lelkesedéssel.»"),
   ("mi folyik itt?", "«Miféle rendkívüli esemény szólít minket egybe?»"),
   ("már csak egy kicsi", "«Csupán néhány lépésre vagyok vállalkozásom bevégzésétől.»"),
   ("imádlak", "«Hömpölygő, áradó szeretettel viseltetem Ön iránt.»")],
  ("küldd el a haverodnak,", "aki mindig azt mondja: «mindjárt»"),
  ("nincsenek szavaim", "«Bovaryval minden nap megtanulok egy új szót.»")),
 "pt-BR": ("em vez de «{}»", "diga", [
   ("já já", "«Em algum momento entre este instante e o fim dos tempos.»"),
   ("calma aí", "«Rogo-lhe que modere seu ímpeto, prezado.»"),
   ("que ranço", "«Sua mera presença põe à prova minha infinita paciência.»"),
   ("pode crer", "«Afirmativo, e com o mais genuíno dos entusiasmos.»"),
   ("qual é a boa?", "«Que extraordinário acontecimento nos convoca?»"),
   ("tô quase", "«Encontro-me a escassos passos de concluir minha empreitada.»"),
   ("te amo demais", "«Professo-lhe um afeto de proporções torrenciais.»")],
  ("manda pro seu amigo", "que sempre diz «já já»"),
  ("tô sem palavras", "«Aprendo uma palavra nova por dia com o Bovary.»")),
 "sr": ("umesto «{}»", "reci", [
   ("sad ću", "«U nekom trenutku između ovog časa i kraja vremena.»"),
   ("polako, bre", "«Molim Vas da obuzdate svoj žar, poštovani.»"),
   ("ne mogu da ga smislim", "«Već samo njegovo prisustvo stavlja na kušnju moje beskrajno strpljenje.»"),
   ("aha", "«Potvrdno, i to sa najiskrenijim oduševljenjem.»"),
   ("koji je fazon?", "«Koji nas to izvanredan događaj okuplja?»"),
   ("samo što nisam", "«Nalazim se na svega nekoliko koraka od okončanja svog poduhvata.»"),
   ("volim te ludo", "«Gajim prema Vama naklonost bujičnih razmera.»")],
  ("pošalji ovo drugu", "koji uvek kaže «sad ću»"),
  ("nemam reči", "«Uz Bovary svaki dan naučim po jednu novu reč.»")),
 "it": ("invece di «{}»", "di'", [
   ("arrivo", "«In un momento imprecisato tra quest'istante e la fine dei tempi.»"),
   ("calmati", "«La prego di moderare il suo impeto, egregio.»"),
   ("non lo sopporto", "«La sua sola presenza mette alla prova la mia infinita pazienza.»"),
   ("sìsì", "«Affermativo, e col più genuino degli entusiasmi.»"),
   ("che succede?", "«Quale straordinario avvenimento ci convoca?»"),
   ("quasi fatto", "«Mi trovo a pochi passi dal portare a compimento la mia impresa.»"),
   ("ti voglio un mondo di bene", "«Le professo un affetto di proporzioni torrenziali.»")],
  ("mandalo al tuo amico", "che dice sempre «arrivo»"),
  ("non ho parole", "«Ogni giorno imparo una parola nuova con Bovary.»")),
}

TITRE = {
 "es": "Cómo decir «ahorita» como un caballero",
 "en": "How to say “in a sec” like a gentleman",
 "tr": "“Birazdan” demenin centilmence yolu",
 "hu": "Hogyan mondd úriemberként, hogy „mindjárt”",
 "pt-BR": "Como dizer “já já” como um cavalheiro",
 "sr": "Kako da kažeš „sad ću“ kao pravi džentlmen",
 "it": "Come dire «arrivo» da vero gentiluomo",
}
CREDIT = {
 "es": "Retrato: Gustave Courbet, 1861 (The Met, dominio público).",
 "en": "Portrait: Gustave Courbet, 1861 (The Met, public domain).",
 "tr": "Portre: Gustave Courbet, 1861 (The Met, kamu malı).",
 "hu": "Portré: Gustave Courbet, 1861 (The Met, közkincs).",
 "pt-BR": "Retrato: Gustave Courbet, 1861 (The Met, domínio público).",
 "sr": "Portret: Gustave Courbet, 1861 (The Met, javno dobro).",
 "it": "Ritratto: Gustave Courbet, 1861 (The Met, pubblico dominio).",
}
ACCROCHE = {
 "es": "¿A quién se lo vas a mandar? 🧐", "en": "Who are you sending this to? 🧐", "tr": "Bunu kime göndereceksin? 🧐",
 "hu": "Kinek küldöd el? 🧐", "pt-BR": "Pra quem você vai mandar? 🧐", "sr": "Kome ćeš ovo da pošalješ? 🧐", "it": "A chi lo mandi? 🧐",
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

N = 7
slides = [{"type": "retrato", "fond": FOND} for _ in range(N + 1)] + [{"type": "retrato_app", "fond": FOND}]
for lg, (avant, di, paires, envoi, bov) in L.items():
    for i, (a, f) in enumerate(paires):
        slides[i][lg] = {"haut": avant.format(a), "di": di, "frase": f}
    slides[N][lg] = {"haut": envoi[0], "di": "", "frase": re.sub(r"«[^»]*»", lambda m: m.group(0).replace(" ", "\u00a0"), envoi[1])}
    slides[N + 1][lg] = {"haut": avant.format(bov[0]), "di": di, "frase": bov[1].replace(" Bovary.»", "\u00a0Bovary.»")}

# Jamais un mot seul en fin de ligne (hors espagnol, qui garde sa mise en page) : les deux derniers mots liés.
def lier(t):
    a, sep, b = t.rpartition(" ")
    # Seulement un dernier mot court, et une paire qui tient sans réduire le texte.
    return f"{a}\u00a0{b}" if sep and " " in a.strip() and len(b) <= 8 and len(a.rsplit(" ", 1)[-1]) + len(b) <= 17 else t
for s in slides:
    for lg in L:
        if lg == "es":
            continue
        s[lg]["frase"] = lier(s[lg]["frase"])
        if len(s[lg]["haut"]) > 24 and s[lg].get("di"):
            s[lg]["haut"] = lier(s[lg]["haut"])

# Les guillemets de chaque langue (l'espagnol et l'italien gardent «…»).
Q = {"en": ("“", "”"), "tr": ("“", "”"), "pt-BR": ("“", "”"), "hu": ("„", "”"), "sr": ("„", "“")}
for s in slides:
    for lg, (o, f) in Q.items():
        for k in ("haut", "frase"):
            s[lg][k] = s[lg][k].replace("«", o).replace("»", f)

post = {
 "id": "bd-004",
 "format": "remake",
 "gabarit": "caballero",
 "source": {"url": "https://www.tiktok.com/@biendicho.app/photo/7710333751762373895", "vues": 23800, "publie_le": "2026-11-20", "accroche": "en vez de «ahorita» · di «En algún momento entre este instante y el fin de los tiempos.» (son portrait d'un vieux gentilhomme au monocle)"},
 "titre": TITRE,
 "legendes": {lg: f"{ACCROCHE[lg]}\n{CREDIT[lg]}\n{TAGS[lg]}" for lg in L},
 "musique": {"titre": "Violin of Fire", "url": "https://www.tiktok.com/music/violin-of-fire-7665645985612187702"},
 "notes": "Son « caballero » du 20/11 (24 k) : sept paires argot mexicain / tournure solennelle sur le même portrait (un vieux gentilhomme au monocle, l'air peint par une IA), puis « envíaselo a tu amigo / que siempre dice «ahorita» ». Refait sur un vrai portrait du domaine public (Courbet, Monsieur Suisse, 1861, The Met : un vieil homme à lunettes), l'argot et la tournure solennelle DE chaque langue (l'envoi reprend l'argot de la slide 1 de la langue), et la slide Bovary AJOUTÉE à la fin avec le badge App Store. L'espagnol garde ses textes mot pour mot.",
 "images": {FOND: PROV},
 "slides": slides,
}
json.dump(post, open(sys.argv[1], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("ok", len(slides))
