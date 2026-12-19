import json, sys

# Son « Cómo hablar como un caballero (pt.2) » (35 k, 11/11) : neuf paires, sa slide « envíaselo a esa persona », puis la slide Bovary ajoutée.
FOND = "images/fonds/met-436706.jpg"
PROV = {"source": "met", "objet": 436706, "titre": "Jacques-Louis Leblanc (1774–1846)", "artiste": "Jean Auguste Dominique Ingres", "date": "1823", "url": "https://www.metmuseum.org/art/collection/search/436706"}

# (avant, di, paires, (envoi haut, envoi bas), (bovary argot, bovary phrase)) par langue.
L = {
 "es": ("en vez de «{}»", "di", [
   ("ya valió", "«Lamento informar que todo esfuerzo ha resultado, en definitiva, infructuoso.»"),
   ("ando crudo", "«Hoy padezco los inclementes estragos de la celebración de anoche.»"),
   ("no hay bronca", "«Le aseguro que no existe inconveniente alguno; proceda usted con toda tranquilidad.»"),
   ("me late", "«Su propuesta cuenta con mi más sincero y entusiasta beneplácito.»"),
   ("está cañón", "«Me temo que la situación presenta una complejidad francamente considerable.»"),
   ("nel", "«Agradezco su amable propuesta, mas me temo que habré de declinarla.»"),
   ("qué padre", "«¡Qué espléndido acontecimiento! Mi corazón rebosa de júbilo.»"),
   ("¿qué onda?", "«Saludos cordiales. ¿Cómo se encuentra usted en esta magnífica jornada?»"),
   ("sale", "«Así quedamos, estimado. Considérelo, desde este instante, un hecho.»")],
  ("envíaselo a esa persona", "tan distinguida que merece hablar así"),
  ("no tengo palabras", "«Cada día aprendo una palabra nueva con Bovary.»")),
 "en": ("instead of «{}»", "say", [
   ("it's over", "«I regret to inform you that every effort has proven, in the end, fruitless.»"),
   ("so hungover", "«Today I suffer the merciless ravages of last night's festivities.»"),
   ("no worries", "«I assure you there is no inconvenience whatsoever; do proceed with complete peace of mind.»"),
   ("I'm down", "«Your proposal has my most sincere and enthusiastic approval.»"),
   ("it's rough", "«I fear the situation presents a frankly considerable complexity.»"),
   ("nah", "«I thank you for your kind proposal, but I fear I must decline it.»"),
   ("that's sick", "«What a splendid occasion! My heart overflows with joy.»"),
   ("what's up?", "«Cordial greetings. How do you find yourself on this magnificent day?»"),
   ("bet", "«Then it is settled, my good sir. Consider it, from this moment, done.»")],
  ("send this to that person", "so distinguished they deserve to speak like this"),
  ("I have no words", "«Each day I learn a new word with Bovary.»")),
 "tr": ("«{}» yerine", "de ki", [
   ("bitti ya", "«Tüm çabaların nihayetinde sonuçsuz kaldığını bildirmekten üzüntü duyarım.»"),
   ("akşamdan kalmayım", "«Bugün dün geceki kutlamanın amansız tahribatını çekmekteyim.»"),
   ("sıkıntı yok", "«Hiçbir mahzuru olmadığına sizi temin ederim; gönül rahatlığıyla devam buyurun.»"),
   ("varım", "«Teklifiniz en içten ve coşkulu onayımı almıştır.»"),
   ("durum fena", "«Korkarım durum, açıkçası kayda değer bir karmaşıklık arz ediyor.»"),
   ("yok ya", "«Nazik teklifiniz için teşekkür ederim, ancak korkarım reddetmek durumundayım.»"),
   ("efsane ya", "«Ne muhteşem bir hadise! Kalbim sevinçle dolup taşıyor.»"),
   ("naber?", "«En içten selamlarımla. Bu müstesna günde nasılsınız?»"),
   ("tamamdır", "«O hâlde anlaştık, muhterem. Bunu şu andan itibaren olmuş bilin.»")],
  ("bunu o kişiye gönder", "öyle seçkin ki böyle konuşmayı hak ediyor"),
  ("söz bitti", "«Bovary ile her gün yeni bir kelime öğreniyorum.»")),
 "hu": ("«{}» helyett", "mondd", [
   ("ennyi volt", "«Sajnálattal közlöm, hogy minden igyekezet végül hiábavalónak bizonyult.»"),
   ("másnapos vagyok", "«Ma a tegnap esti mulatság kíméletlen pusztítását szenvedem.»"),
   ("semmi gáz", "«Biztosíthatom, hogy semmiféle akadály nem áll fenn; folytassa teljes nyugalommal.»"),
   ("benne vagyok", "«Javaslata a legőszintébb és leglelkesebb jóváhagyásomat élvezi.»"),
   ("ez durva", "«Attól tartok, a helyzet meglehetősen jelentős bonyodalmat rejt.»"),
   ("kösz, nem", "«Köszönöm kedves ajánlatát, ám attól tartok, el kell utasítanom.»"),
   ("de király!", "«Micsoda pompás esemény! Szívem csordultig telik örömmel.»"),
   ("mizu?", "«Szívélyes üdvözletem. Hogy érzi magát ezen a csodás napon?»"),
   ("oké, megy", "«Akkor hát megegyeztünk, kedves uram. Tekintse ezt mostantól ténynek.»")],
  ("küldd el annak,", "aki olyan előkelő, hogy megérdemli az ilyen beszédet"),
  ("nincsenek szavaim", "«Bovaryval minden nap megtanulok egy új szót.»")),
 "pt-BR": ("em vez de «{}»", "diga", [
   ("já era", "«Lamento informar que todo esforço resultou, em definitivo, infrutífero.»"),
   ("tô de ressaca", "«Hoje padeço dos inclementes estragos da celebração de ontem à noite.»"),
   ("de boa", "«Asseguro-lhe que não há inconveniente algum; prossiga com toda a tranquilidade.»"),
   ("tô dentro", "«Sua proposta conta com meu mais sincero e entusiasmado beneplácito.»"),
   ("tá osso", "«Temo que a situação apresente uma complexidade francamente considerável.»"),
   ("nem rola", "«Agradeço sua amável proposta, mas temo que terei de declinar.»"),
   ("que massa", "«Que esplêndido acontecimento! Meu coração transborda de júbilo.»"),
   ("e aí?", "«Saudações cordiais. Como o senhor se encontra nesta magnífica jornada?»"),
   ("fechou", "«Assim fica combinado, prezado. Considere-o, desde já, um fato.»")],
  ("manda pra essa pessoa", "tão distinta que merece falar assim"),
  ("tô sem palavras", "«Aprendo uma palavra nova por dia com o Bovary.»")),
 "sr": ("umesto «{}»", "reci", [
   ("gotovo je", "«Sa žaljenjem Vas obaveštavam da se svaki trud na kraju pokazao uzaludnim.»"),
   ("mamuran sam", "«Danas trpim nemilosrdne posledice sinoćnjeg slavlja.»"),
   ("nema frke", "«Uveravam Vas da ne postoji nikakva smetnja; nastavite sasvim spokojno.»"),
   ("može", "«Vaš predlog ima moje najiskrenije i najoduševljenije odobrenje.»"),
   ("gusto je", "«Bojim se da situacija predstavlja zaista znatnu složenost.»"),
   ("ma ne", "«Zahvaljujem na ljubaznom predlogu, ali se bojim da moram da ga odbijem.»"),
   ("kida!", "«Kakav veličanstven događaj! Srce mi je prepuno radosti.»"),
   ("šta ima?", "«Srdačan pozdrav. Kako se osećate ovog divnog dana?»"),
   ("važi", "«Dogovoreno, poštovani. Smatrajte to, od ovog trenutka, svršenom stvari.»")],
  ("pošalji ovo toj osobi", "toliko otmenoj da zaslužuje ovakav govor"),
  ("nemam reči", "«Uz Bovary svaki dan naučim po jednu novu reč.»")),
 "it": ("invece di «{}»", "di'", [
   ("è finita", "«Mi duole informarla che ogni sforzo si è rivelato, in definitiva, vano.»"),
   ("sto da schifo", "«Oggi patisco gli inclementi strascichi dei festeggiamenti di ieri sera.»"),
   ("tranqui", "«Le assicuro che non sussiste inconveniente alcuno; proceda pure in tutta serenità.»"),
   ("ci sto", "«La sua proposta gode del mio più sincero ed entusiastico beneplacito.»"),
   ("è un casino", "«Temo che la situazione presenti una complessità francamente considerevole.»"),
   ("anche no", "«La ringrazio per la gentile proposta, ma temo di doverla declinare.»"),
   ("che figata", "«Che splendido avvenimento! Il mio cuore trabocca di giubilo.»"),
   ("che si dice?", "«Cordiali saluti. Come si trova in questa magnifica giornata?»"),
   ("andata", "«Siamo intesi, egregio. Lo consideri, sin da questo istante, cosa fatta.»")],
  ("giralo a quella persona", "così distinta che merita di parlare così"),
  ("non ho parole", "«Ogni giorno imparo una parola nuova con Bovary.»")),
}

TITRE = {
 "es": "Cómo hablar como un caballero (pt.2)",
 "en": "How to talk like a gentleman (pt.2)",
 "tr": "Bir centilmen gibi nasıl konuşulur (2. bölüm)",
 "hu": "Hogyan beszélj úgy, mint egy úriember (2. rész)",
 "pt-BR": "Como falar como um cavalheiro (pt.2)",
 "sr": "Kako da govoriš kao pravi džentlmen (2. deo)",
 "it": "Come parlare da vero gentiluomo (pt.2)",
}
CREDIT = {
 "es": "Retrato: Jean Auguste Dominique Ingres, 1823 (The Met, dominio público).",
 "en": "Portrait: Jean Auguste Dominique Ingres, 1823 (The Met, public domain).",
 "tr": "Portre: Jean Auguste Dominique Ingres, 1823 (The Met, kamu malı).",
 "hu": "Portré: Jean Auguste Dominique Ingres, 1823 (The Met, közkincs).",
 "pt-BR": "Retrato: Jean Auguste Dominique Ingres, 1823 (The Met, domínio público).",
 "sr": "Portret: Jean Auguste Dominique Ingres, 1823 (The Met, javno dobro).",
 "it": "Ritratto: Jean Auguste Dominique Ingres, 1823 (The Met, pubblico dominio).",
}
ACCROCHE = {
 "es": "¿Cuál te sabías? 🧐🍷", "en": "Which one did you already know? 🧐🍷", "tr": "Hangisini zaten biliyordun? 🧐🍷",
 "hu": "Melyiket ismerted már? 🧐🍷", "pt-BR": "Qual você já conhecia? 🧐🍷", "sr": "Koju si već znao? 🧐🍷", "it": "Quale conoscevi già? 🧐🍷",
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

N = 9
slides = [{"type": "retrato", "fond": FOND} for _ in range(N + 1)] + [{"type": "retrato_app", "fond": FOND}]
for lg, (avant, di, paires, envoi, bov) in L.items():
    for i, (a, f) in enumerate(paires):
        slides[i][lg] = {"haut": avant.format(a), "di": di, "frase": f}
    slides[N][lg] = {"haut": envoi[0], "di": "", "frase": envoi[1]}
    slides[N + 1][lg] = {"haut": avant.format(bov[0]), "di": di, "frase": bov[1].replace(" Bovary.»", "\u00a0Bovary.»").replace(" Bovaryval", " Bovaryval")}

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
 "id": "bd-003",
 "format": "remake",
 "gabarit": "caballero",
 "source": {"url": "https://www.tiktok.com/@biendicho.app/photo/7706755992930897159", "vues": 35100, "publie_le": "2026-11-11", "accroche": "Cómo hablar como un caballero (pt.2) : en vez de «ya valió» · di «Lamento informar que todo esfuerzo ha resultado, en definitiva, infructuoso.»"},
 "titre": TITRE,
 "legendes": {lg: f"{ACCROCHE[lg]}\n{CREDIT[lg]}\n{TAGS[lg]}" for lg in L},
 "musique": {"titre": "I Can Do Anything / Finale", "url": "https://www.tiktok.com/music/i-can-do-anything-finale-7117396146837784577"},
 "notes": "Son « caballero » pt.2 (35 k, 11/11) : neuf paires argot mexicain / tournure solennelle sur le même portrait (un gentilhomme en haut-de-forme, l'air peint par une IA), puis « envíaselo a esa persona / tan distinguida que merece hablar así ». Refait sur un vrai portrait du domaine public (Ingres, Jacques-Louis Leblanc, 1823, The Met), l'argot et la tournure solennelle DE chaque langue, et la slide Bovary AJOUTÉE à la fin avec le badge App Store. L'espagnol garde ses textes mot pour mot.",
 "images": {FOND: PROV},
 "slides": slides,
}
json.dump(post, open(sys.argv[1], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("ok", len(slides))
