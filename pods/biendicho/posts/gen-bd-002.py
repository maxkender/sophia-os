import json, sys

# Sa carte « deja de decir «muy» » (208 k, 29/10) : couverture, 6 mots, sa slide de marque devenue la slide Bovary.
# Par langue : (portada, [(envez, palabra, silabas, def, ejemplo)] × 6, fuente, app).
L = {
 "es": (("Habla más elegante:", "deja de decir\n«muy»", "6 palabras que dicen lo mismo, pero mejor."), [
   ("«muy limpio»", "Impoluto", "im·po·lu·to  ·  adjetivo", "Limpio, sin una sola mancha.", "«Dejó la cocina impoluta.»"),
   ("«muy callado»", "Taciturno", "ta·ci·tur·no  ·  adjetivo", "Callado y de pocas palabras; a veces, también melancólico.", "«Desde que volvió del viaje anda taciturno.»"),
   ("«muy hablador»", "Locuaz", "lo·cuaz  ·  adjetivo", "Que habla mucho y con facilidad.", "«Con dos cafés encima se pone locuaz.»"),
   ("«muy feliz»", "Exultante", "e·xul·tan·te  ·  adjetivo", "Que no puede contener su alegría.", "«Salió exultante de la entrevista.»"),
   ("«muy enamorado»", "Prendado", "pren·da·do  ·  adjetivo", "Enamorado, cautivado por alguien o por algo.", "«Quedó prendado de ella desde el primer día.»"),
   ("«muy obvio»", "Palmario", "pal·ma·rio  ·  adjetivo", "Claro, evidente; que salta a la vista.", "«La diferencia era palmaria.»")],
  "Definición basada en el Diccionario de la RAE",
  ("Envíaselo a esa persona que anda prendada.", "O a quien todavía dice «muy» para todo.", "Guárdalo para tu próxima plática", "Descarga Bovary para hablar cada día mejor")),
 "en": (("Speak more elegantly:", "stop saying\n«very»", "6 words that say the same thing, but better."), [
   ("«very clean»", "Immaculate", "im·mac·u·late  ·  adjective", "Perfectly clean, without a single stain.", "«She left the kitchen immaculate.»"),
   ("«very quiet»", "Taciturn", "tac·i·turn  ·  adjective", "Quiet and of few words; at times, also gloomy.", "«He's been taciturn since he got back from the trip.»"),
   ("«very talkative»", "Loquacious", "lo·qua·cious  ·  adjective", "Talking a lot, and with ease.", "«Two coffees in, he gets loquacious.»"),
   ("«very happy»", "Elated", "e·lat·ed  ·  adjective", "So happy you can't contain it.", "«She left the interview elated.»"),
   ("«very in love»", "Smitten", "smit·ten  ·  adjective", "Deeply taken with someone or something.", "«He was smitten with her from day one.»"),
   ("«very obvious»", "Manifest", "man·i·fest  ·  adjective", "Clear and evident; plain to see.", "«The difference was manifest.»")],
  "Definition based on the Merriam-Webster Dictionary",
  ("Send this to your smitten friend.", "Or to anyone who still says «very» about everything.", "Save it for your next chat", "Download Bovary to speak better every day")),
 "tr": (("Daha zarif konuş:", "«çok» demeyi\nbırak", "Aynı şeyi söyleyen, ama daha güzel söyleyen 6 kelime."), [
   ("«çok temiz»", "Lekesiz", "le·ke·siz  ·  sıfat", "Hiç lekesi olmayan, tertemiz.", "«Mutfağı lekesiz bıraktı.»"),
   ("«çok sessiz»", "Suskun", "sus·kun  ·  sıfat", "Az konuşan, sessiz; bazen de hüzünlü.", "«Yolculuktan döndüğünden beri suskun.»"),
   ("«çok konuşkan»", "Hoşsohbet", "hoş·soh·bet  ·  sıfat", "Konuşması tatlı ve akıcı olan.", "«İki kahveden sonra pek hoşsohbet oluyor.»"),
   ("«çok mutlu»", "Bahtiyar", "bah·ti·yar  ·  sıfat", "Mutlu, mesut; sevinci yüzünden okunan.", "«Görüşmeden bahtiyar çıktı.»"),
   ("«çok âşık»", "Meftun", "mef·tun  ·  sıfat", "Gönül vermiş, tutkun.", "«İlk günden ona meftun oldu.»"),
   ("«çok belli»", "Aşikâr", "a·şi·kâr  ·  sıfat", "Açık, belli, ortada.", "«Aradaki fark aşikârdı.»")],
  "TDK Güncel Türkçe Sözlük'e dayanan tanım",
  ("Bunu meftun olan o kişiye gönder.", "Ya da hâlâ her şeye «çok» diyene.", "Bir sonraki sohbetin için kaydet", "Her gün daha güzel konuşmak için Bovary'yi indir")),
 "hu": (("Beszélj elegánsabban:", "ne mondd,\nhogy «nagyon»", "6 szó, ami ugyanazt mondja, csak szebben."), [
   ("«nagyon tiszta»", "Makulátlan", "ma·ku·lát·lan  ·  melléknév", "Hibátlanul tiszta, egyetlen folt nélkül.", "«Makulátlan konyhát hagyott maga után.»"),
   ("«nagyon csendes»", "Szűkszavú", "szűk·sza·vú  ·  melléknév", "Kevés beszédű, hallgatag; néha borongós is.", "«Mióta hazajött az útról, szűkszavú.»"),
   ("«nagyon beszédes»", "Bőbeszédű", "bő·be·szé·dű  ·  melléknév", "Aki sokat és könnyen beszél.", "«Két kávé után bőbeszédű lesz.»"),
   ("«nagyon boldog»", "Ujjongó", "uj·jon·gó  ·  melléknév", "Aki nem tudja visszafogni az örömét.", "«Ujjongó arccal jött ki az interjúról.»"),
   ("«nagyon szerelmes»", "Elbűvölt", "el·bű·völt  ·  melléknév", "Akit valaki vagy valami rabul ejtett.", "«Az első naptól elbűvölten nézte a lányt.»"),
   ("«nagyon nyilvánvaló»", "Kézenfekvő", "ké·zen·fek·vő  ·  melléknév", "Világos, nyilvánvaló; szembeötlő.", "«A különbség kézenfekvő volt.»")],
  "A Magyar értelmező kéziszótár alapján",
  ("Küldd el annak, akit épp elbűvölt valaki.", "Vagy annak, aki még mindig mindenre azt mondja: «nagyon».", "Mentsd el a következő beszélgetésedhez", "Töltsd le a Bovaryt, hogy minden nap szebben beszélj")),
 "pt-BR": (("Fale com mais elegância:", "pare de dizer\n«muito»", "6 palavras que dizem o mesmo, só que melhor."), [
   ("«muito limpo»", "Imaculado", "i·ma·cu·la·do  ·  adjetivo", "Limpíssimo, sem uma única mancha.", "«Deixou a cozinha imaculada.»"),
   ("«muito calado»", "Taciturno", "ta·ci·tur·no  ·  adjetivo", "Calado e de poucas palavras; às vezes, também melancólico.", "«Desde que voltou da viagem, anda taciturno.»"),
   ("«muito falante»", "Loquaz", "lo·quaz  ·  adjetivo", "Que fala muito e com facilidade.", "«Depois de dois cafés, fica loquaz.»"),
   ("«muito feliz»", "Exultante", "e·xul·tan·te  ·  adjetivo", "Que não consegue conter a alegria.", "«Saiu exultante da entrevista.»"),
   ("«muito apaixonado»", "Embevecido", "em·be·ve·ci·do  ·  adjetivo", "Encantado, cativado por alguém ou algo.", "«Ficou embevecido por ela desde o primeiro dia.»"),
   ("«muito óbvio»", "Patente", "pa·ten·te  ·  adjetivo", "Claro, evidente; que salta aos olhos.", "«A diferença era patente.»")],
  "Definição baseada no Dicionário Houaiss",
  ("Manda pra essa pessoa que anda embevecida.", "Ou pra quem ainda diz «muito» pra tudo.", "Salva pro seu próximo papo", "Baixe o Bovary para falar melhor a cada dia")),
 "sr": (("Govori otmenije:", "ne govori\n«veoma»", "6 reči koje kažu isto, ali lepše."), [
   ("«veoma čisto»", "Besprekoran", "bes·pre·ko·ran  ·  pridev", "Bez ijedne mane ili mrlje.", "«Ostavila je kuhinju besprekornom.»"),
   ("«veoma tih»", "Mučaljiv", "mu·ča·ljiv  ·  pridev", "Ćutljiv, škrt na rečima; ponekad i setan.", "«Otkako se vratio s puta, mučaljiv je.»"),
   ("«veoma pričljiv»", "Rečit", "re·čit  ·  pridev", "Koji govori mnogo i s lakoćom.", "«Posle dve kafe postane rečit.»"),
   ("«veoma srećan»", "Ushićen", "us·hi·ćen  ·  pridev", "Koji ne može da obuzda radost.", "«Izašao je ushićen sa razgovora.»"),
   ("«veoma zaljubljen»", "Opčinjen", "op·či·njen  ·  pridev", "Zanesen, očaran nekim ili nečim.", "«Bio je opčinjen njome od prvog dana.»"),
   ("«veoma očigledno»", "Razvidan", "raz·vi·dan  ·  pridev", "Jasan, očigledan; koji upada u oči.", "«Razlika je bila razvidna.»")],
  "Definicija prema Rečniku Matice srpske",
  ("Pošalji ovo onome ko je opčinjen.", "Ili onome ko još za sve kaže «veoma».", "Sačuvaj za sledeći razgovor", "Preuzmi Bovary da svakog dana govoriš lepše")),
 "it": (("Parla con più stile:", "smetti di dire\n«molto»", "6 parole che dicono lo stesso, ma meglio."), [
   ("«molto pulito»", "Immacolato", "im·ma·co·la·to  ·  aggettivo", "Pulitissimo, senza una sola macchia.", "«Ha lasciato la cucina immacolata.»"),
   ("«molto silenzioso»", "Taciturno", "ta·ci·tur·no  ·  aggettivo", "Silenzioso e di poche parole; a volte anche malinconico.", "«Da quando è tornato dal viaggio è taciturno.»"),
   ("«molto chiacchierone»", "Loquace", "lo·qua·ce  ·  aggettivo", "Che parla molto e con facilità.", "«Dopo due caffè diventa loquace.»"),
   ("«molto felice»", "Esultante", "e·sul·tan·te  ·  aggettivo", "Che non riesce a contenere la propria gioia.", "«È uscita esultante dal colloquio.»"),
   ("«molto innamorato»", "Invaghito", "in·va·ghi·to  ·  aggettivo", "Innamorato, attratto da qualcuno o qualcosa.", "«Si è invaghito di lei dal primo giorno.»"),
   ("«molto ovvio»", "Lampante", "lam·pan·te  ·  aggettivo", "Chiaro, evidente; che salta agli occhi.", "«La differenza era lampante.»")],
  "Definizione basata sul Vocabolario Treccani",
  ("Mandalo a chi si è invaghito.", "O a chi dice ancora «molto» per tutto.", "Salvalo per la tua prossima chiacchierata", "Scarica Bovary per parlare meglio ogni giorno")),
}

TITRE = {
 "es": "Deja de decir «muy»", "en": "Stop saying “very”", "tr": "“Çok” demeyi bırak",
 "hu": "Ne mondd, hogy „nagyon”", "pt-BR": "Pare de dizer “muito”", "sr": "Ne govori „veoma“",
 "it": "Smetti di dire «molto»",
}
ACCROCHE = {
 "es": "¿Cuál es tu favorita?", "en": "Which one's your favorite?", "tr": "En sevdiğin hangisi?",
 "hu": "Melyik a kedvenced?", "pt-BR": "Qual é a sua favorita?", "sr": "Koja ti je omiljena?", "it": "Qual è la tua preferita?",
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

slides = [{"type": "portada"}] + [{"type": "palabra"} for _ in range(6)] + [{"type": "app"}]
for lg, (por, mots, fuente, app) in L.items():
    slides[0][lg] = {"ante": por[0], "titulo": por[1], "sub": por[2]}
    for i, (envez, pal, sil, df, ej) in enumerate(mots):
        slides[1 + i][lg] = {"num": str(i + 1), "envez": envez, "palabra": pal, "silabas": sil, "def": df, "ejemplo": ej, "fuente": fuente}
    slides[7][lg] = {"titulo": app[0], "linea": app[1], "boton": app[2], "pie": app[3]}

# Jamais un mot seul en fin de ligne : les deux derniers mots des phrases longues sont liés (espace insécable).
def lier(t):
    a, sep, b = t.rpartition(" ")
    return f"{a}\u00a0{b}" if sep and len(t) > 25 else t
for s in slides:
    for lg in L:
        for k in ("def", "ejemplo", "linea", "sub"):
            if k in s[lg] and "\n" not in s[lg][k]:
                s[lg][k] = lier(s[lg][k])

# Les guillemets de chaque langue (l'espagnol et l'italien gardent «…»).
Q = {"en": ("“", "”"), "tr": ("“", "”"), "pt-BR": ("“", "”"), "hu": ("„", "”"), "sr": ("„", "“")}
for s in slides:
    for lg, (o, f) in Q.items():
        for k, v in s[lg].items():
            s[lg][k] = v.replace("«", o).replace("»", f)

post = {
 "id": "bd-002",
 "format": "remake",
 "gabarit": "carte",
 "source": {"url": "https://www.tiktok.com/@biendicho.app/photo/7701981850750815495", "vues": 208100, "publie_le": "2026-10-29", "accroche": "Habla más elegante: deja de decir «muy» (6 palabras que dicen lo mismo, pero mejor)"},
 "titre": TITRE,
 "legendes": {lg: f"{ACCROCHE[lg]}\n{TAGS[lg]}" for lg in L},
 "musique": {"titre": "Minuet", "url": "https://www.tiktok.com/music/minuet-6722903727709095938"},
 "notes": "Sa carte à 208 k (29/10) : couverture, six « muy + adjectif » remplacés par un mot soutenu (définition RAE, exemple), sa slide de marque devenue la slide Bovary (son texte, « Descarga Bovary para hablar cada día mejor », l'icône et le badge). L'espagnol garde ses textes mot pour mot ; chaque langue prend « très + adjectif » DE la langue et six mots soutenus vrais de cette langue, avec la source de son dictionnaire (Merriam-Webster, TDK, Magyar értelmező kéziszótár, Houaiss, Rečnik Matice srpske, Treccani).",
 "images": {},
 "slides": slides,
}
json.dump(post, open(sys.argv[1], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("ok", len(slides))
