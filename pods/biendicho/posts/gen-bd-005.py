import json, re, sys

# Son « caballero » du 12/11 (19 k) : « no digas «tengo hambre» / mejor di… » et cinq autres, « envíaselo a esa persona / que merece un trato distinguido », puis la slide Bovary ajoutée.
FOND = "images/fonds/met-436587.jpg"
PROV = {"source": "met", "objet": 436587, "titre": "Jean Jacques Caffiéri (1725–1792)", "artiste": "Jean-Baptiste Greuze", "date": "ca. 1765", "url": "https://www.metmuseum.org/art/collection/search/436587"}

L = {
 "es": ("no digas «{}»", "mejor di", [
   ("tengo hambre", "«Mi estómago clama por sustento con desesperación.»"),
   ("tengo sueño", "«Morfeo me reclama con insistencia en sus brazos.»"),
   ("qué flojera", "«Me invade una pereza de proporciones épicas.»"),
   ("me caes bien", "«Su sola presencia alegra esta humilde existencia.»"),
   ("estoy enojado", "«La ira se ha apoderado de mi noble espíritu.»"),
   ("ya me voy", "«Con su venia, emprendo la honrosa retirada.»")],
  ("envíaselo a esa persona", "que merece un trato distinguido"),
  ("no tengo palabras", "«Cada día aprendo una palabra nueva con Bovary.»")),
 "en": ("don't say «{}»", "say instead", [
   ("I'm hungry", "«My stomach cries out desperately for sustenance.»"),
   ("I'm sleepy", "«Morpheus insistently summons me into his arms.»"),
   ("ugh, I'm so lazy", "«I am overcome by a laziness of epic proportions.»"),
   ("you're cool", "«Your mere presence brightens this humble existence.»"),
   ("I'm mad", "«Wrath has taken hold of my noble spirit.»"),
   ("I'm out", "«By your leave, I shall make my honorable retreat.»")],
  ("send this to that person", "who deserves distinguished treatment"),
  ("I have no words", "«Each day I learn a new word with Bovary.»")),
 "tr": ("«{}» deme", "şöyle de", [
   ("acıktım", "«Midem çaresizce rızık için feryat ediyor.»"),
   ("uykum var", "«Morpheus ısrarla beni kollarına çağırıyor.»"),
   ("üşendim", "«Destansı boyutlarda bir tembellik beni esir aldı.»"),
   ("kafa adamsın", "«Sadece varlığınız bile bu mütevazı hayatı neşelendiriyor.»"),
   ("sinirliyim", "«Öfke, asil ruhumu ele geçirdi.»"),
   ("ben kaçar", "«İzninizle, şerefli geri çekilişime başlıyorum.»")],
  ("bunu o kişiye gönder", "seçkin bir muameleyi hak eden"),
  ("söz bitti", "«Bovary ile her gün yeni bir kelime öğreniyorum.»")),
 "hu": ("ne mondd: «{}»", "inkább mondd", [
   ("éhes vagyok", "«Gyomrom kétségbeesetten táplálékért kiált.»"),
   ("álmos vagyok", "«Morpheusz kitartóan hív a karjaiba.»"),
   ("de lusta vagyok", "«Epikus méretű lustaság kerített hatalmába.»"),
   ("bírlak", "«Puszta jelenléte felvidítja e szerény létet.»"),
   ("ideges vagyok", "«A harag hatalmába kerítette nemes lelkemet.»"),
   ("léptem", "«Engedelmével megkezdem tisztes visszavonulásomat.»")],
  ("küldd el annak,", "aki előkelő bánásmódot érdemel"),
  ("nincsenek szavaim", "«Bovaryval minden nap megtanulok egy új szót.»")),
 "pt-BR": ("não diga «{}»", "diga melhor", [
   ("tô com fome", "«Meu estômago clama desesperadamente por sustento.»"),
   ("tô com sono", "«Morfeu me reclama com insistência em seus braços.»"),
   ("que preguiça", "«Sou invadido por uma preguiça de proporções épicas.»"),
   ("curto você", "«Sua mera presença alegra esta humilde existência.»"),
   ("tô bravo", "«A ira se apoderou de meu nobre espírito.»"),
   ("fui", "«Com sua licença, empreendo minha honrosa retirada.»")],
  ("manda pra essa pessoa", "que merece um tratamento distinto"),
  ("tô sem palavras", "«Aprendo uma palavra nova por dia com o Bovary.»")),
 "sr": ("ne reci «{}»", "bolje reci", [
   ("gladan sam", "«Moj želudac očajnički vapi za okrepom.»"),
   ("pospan sam", "«Morfej me uporno doziva u svoj zagrljaj.»"),
   ("mrzi me", "«Obuzela me je lenjost epskih razmera.»"),
   ("gotivim te", "«Već samo Vaše prisustvo razvedrava ovo skromno postojanje.»"),
   ("ljut sam", "«Gnev je obuzeo moj plemeniti duh.»"),
   ("idem ja", "«Uz Vaše dopuštenje, započinjem časno povlačenje.»")],
  ("pošalji ovo toj osobi", "koja zaslužuje otmen tretman"),
  ("nemam reči", "«Uz Bovary svaki dan naučim po jednu novu reč.»")),
 "it": ("non dire «{}»", "di' piuttosto", [
   ("ho fame", "«Il mio stomaco reclama disperatamente sostentamento.»"),
   ("ho sonno", "«Morfeo mi reclama con insistenza tra le sue braccia.»"),
   ("che pigrizia", "«Mi pervade una pigrizia di proporzioni epiche.»"),
   ("mi stai simpatico", "«La sua sola presenza allieta questa umile esistenza.»"),
   ("sono arrabbiato", "«L'ira si è impadronita del mio nobile spirito.»"),
   ("io vado", "«Con il suo permesso, intraprendo un'onorevole ritirata.»")],
  ("giralo a quella persona", "che merita un trattamento distinto"),
  ("non ho parole", "«Ogni giorno imparo una parola nuova con Bovary.»")),
}

TITRE = {
 "es": "No digas «tengo hambre»",
 "en": "Don't say “I'm hungry”",
 "tr": "“Acıktım” deme",
 "hu": "Ne mondd: „éhes vagyok”",
 "pt-BR": "Não diga “tô com fome”",
 "sr": "Ne reci „gladan sam“",
 "it": "Non dire «ho fame»",
}
CREDIT = {
 "es": "Retrato: Jean-Baptiste Greuze, hacia 1765 (The Met, dominio público).",
 "en": "Portrait: Jean-Baptiste Greuze, ca. 1765 (The Met, public domain).",
 "tr": "Portre: Jean-Baptiste Greuze, 1765 civarı (The Met, kamu malı).",
 "hu": "Portré: Jean-Baptiste Greuze, 1765 körül (The Met, közkincs).",
 "pt-BR": "Retrato: Jean-Baptiste Greuze, c. 1765 (The Met, domínio público).",
 "sr": "Portret: Jean-Baptiste Greuze, oko 1765. (The Met, javno dobro).",
 "it": "Ritratto: Jean-Baptiste Greuze, 1765 circa (The Met, pubblico dominio).",
}
ACCROCHE = {
 "es": "¿Cuál usarías hoy? 🎩", "en": "Which one would you use today? 🎩", "tr": "Bugün hangisini kullanırdın? 🎩",
 "hu": "Ma melyiket használnád? 🎩", "pt-BR": "Qual você usaria hoje? 🎩", "sr": "Koju bi danas iskoristio? 🎩", "it": "Quale useresti oggi? 🎩",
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

N = 6
slides = [{"type": "retrato", "fond": FOND} for _ in range(N + 1)] + [{"type": "retrato_app", "fond": FOND}]
for lg, (avant, di, paires, envoi, bov) in L.items():
    for i, (a, f) in enumerate(paires):
        slides[i][lg] = {"haut": avant.format(a), "di": di, "frase": f}
    slides[N][lg] = {"haut": envoi[0], "di": "", "frase": envoi[1]}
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
        # L'argot cité ne se coupe pas : « „éhes vagyok” » reste sur une ligne.
        s[lg]["haut"] = re.sub(r"«[^»]{1,18}»", lambda m: m.group(0).replace(" ", "\u00a0"), s[lg]["haut"])

# Les guillemets de chaque langue (l'espagnol et l'italien gardent «…»).
Q = {"en": ("“", "”"), "tr": ("“", "”"), "pt-BR": ("“", "”"), "hu": ("„", "”"), "sr": ("„", "“")}
for s in slides:
    for lg, (o, f) in Q.items():
        for k in ("haut", "frase"):
            s[lg][k] = s[lg][k].replace("«", o).replace("»", f)

post = {
 "id": "bd-005",
 "format": "remake",
 "gabarit": "caballero",
 "source": {"url": "https://www.tiktok.com/@biendicho.app/photo/7707409516723178759", "vues": 18600, "publie_le": "2026-11-12", "accroche": "no digas «tengo hambre» · mejor di «Mi estómago clama por sustento con desesperación.» (son jeune gentilhomme à perruque)"},
 "titre": TITRE,
 "legendes": {lg: f"{ACCROCHE[lg]}\n{CREDIT[lg]}\n{TAGS[lg]}" for lg in L},
 "musique": {"titre": "Roman Empire", "url": "https://www.tiktok.com/music/roman-empire-7412710539639506945"},
 "notes": "Son « caballero » du 12/11 (19 k) : six paires « no digas… / mejor di… » sur le même portrait (un jeune gentilhomme à perruque, l'air peint par une IA), puis « envíaselo a esa persona / que merece un trato distinguido ». Refait sur un vrai portrait du domaine public (Greuze, Jean Jacques Caffiéri, vers 1765, The Met ; recadré dans l'ovale), le parler du quotidien et la tournure solennelle DE chaque langue, et la slide Bovary AJOUTÉE à la fin avec le badge App Store. L'espagnol garde ses textes mot pour mot.",
 "images": {FOND: PROV},
 "slides": slides,
}
json.dump(post, open(sys.argv[1], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("ok", len(slides))
