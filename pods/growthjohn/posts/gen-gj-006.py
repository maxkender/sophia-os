# Génère posts/gj-006.json : le remake de « how to become obsessed with your
# own life again (part 2) » (@growthwithjohn2, 358 k, 7702036651509337357) ;
# sa slide de pub (la 5e, « 4.stop comparing your life » et son app blocker)
# devient la slide Bovary, même titre, qui mène aux mots, avec le widget de
# Bovary (le mot du jour) dans le cadre de sa capture.
#   python3 posts/gen-gj-006.py
from gj_commun import ecrire_post

POST = "7702036651509337357"

COUV = {
    "en": ("how to become obsessed with your own life again (part\u00a02)", "(as someone who used to live for the weekend)"),
    "tr": ("kendi hayatına yeniden nasıl bayılırsın (2.\u00a0bölüm)", "(sadece hafta sonu için yaşayan biri olarak)"),
    "hu": ("hogyan szeress bele újra a saját életedbe (2.\u00a0rész)", "(valakiként, aki régen csak a hétvégéért élt)"),
    "pt-BR": ("como ficar obcecado pela sua própria vida de novo (parte\u00a02)", "(de alguém que vivia só pro fim de semana)"),
    "sr": ("kako da ponovo postaneš opsednut svojim životom (2.\u00a0deo)", "(kao neko ko je živeo samo za vikend)"),
    "it": ("come tornare a essere ossessionato dalla tua vita (parte\u00a02)", "(da uno che viveva solo per il weekend)"),
    "pl": ("jak znowu mieć obsesję na punkcie własnego życia (część\u00a02)", "(jako ktoś, kto żył tylko dla weekendów)"),
}
S = {}
S[2] = {
    "en": ("1.make weekdays worth it", "a good breakfast on a tuesday, a walk after work, dinner with a friend midweek. i used to save every good thing for saturday and _survived_ the rest. your week is most of your life."),
    "tr": ("1.hafta içini değerli kıl", "salı günü güzel bir kahvaltı, iş çıkışı bir yürüyüş, hafta ortası bir arkadaşla akşam yemeği. eskiden her güzel şeyi cumartesiye saklar, geri kalanını _idare ederdim_. haftan, hayatının büyük kısmı."),
    "hu": ("1.legyenek jók a hétköznapok", "egy jó reggeli kedden, egy séta munka után, vacsora egy baráttal a hét közepén. régen minden jót szombatra tartogattam, a többit csak _túléltem_. a heted az életed nagy része."),
    "pt-BR": ("1.faça os dias úteis valerem a pena", "um café da manhã gostoso na terça, uma caminhada depois do trabalho, um jantar com um amigo no meio da semana. eu guardava tudo de bom pro sábado e só _sobrevivia_ ao resto. a semana é a maior parte da sua vida."),
    "sr": ("1.neka radni dani vrede", "dobar doručak u utorak, šetnja posle posla, večera sa drugom usred nedelje. sve lepo sam čuvao za subotu, a ostatak sam samo _preživljavao_. tvoja nedelja je veći deo tvog života."),
    "it": ("1.rendi speciali i giorni feriali", "una bella colazione di martedì, una passeggiata dopo il lavoro, una cena con un amico a metà settimana. tenevo ogni cosa bella per il sabato e al resto _sopravvivevo_ e basta. la settimana è quasi tutta la tua vita."),
    "pl": ("1.niech dni robocze będą coś warte", "dobre śniadanie we wtorek, spacer po pracy, kolacja z przyjacielem w środku tygodnia. wszystko, co dobre, odkładałem na sobotę, a resztę tylko _przetrwałem_. tydzień to większość twojego życia."),
}
S[3] = {
    "en": ("2.fix something yourself", "a bike, a shelf, an old car. i used to pay someone or ignore it. there's a quiet pride in doing it _yourself_ that no screen ever gives you."),
    "tr": ("2.bir şeyi kendin tamir et", "bir bisiklet, bir raf, eski bir araba. eskiden birine para verir ya da görmezden gelirdim. bir şeyi _kendin_ yapmanın, hiçbir ekranın vermediği sessiz bir gururu var."),
    "hu": ("2.javíts meg valamit magad", "egy bicikli, egy polc, egy régi autó. régen fizettem valakinek, vagy nem foglalkoztam vele. abban, hogy _magad_ csinálod meg, van egy csendes büszkeség, amit semmilyen képernyő nem ad meg."),
    "pt-BR": ("2.conserte algo você mesmo", "uma bike, uma prateleira, um carro velho. eu pagava alguém ou ignorava. existe um orgulho silencioso em fazer _você mesmo_ que nenhuma tela te dá."),
    "sr": ("2.popravi nešto sam", "bicikl, polica, stari auto. plaćao sam nekoga ili ignorisao. postoji tihi ponos kad nešto uradiš _sam_, koji ti nijedan ekran ne daje."),
    "it": ("2.aggiusta qualcosa da solo", "una bici, una mensola, una vecchia macchina. pagavo qualcuno o lasciavo perdere. c'è un orgoglio silenzioso nel farlo _da solo_ che nessuno schermo ti dà."),
    "pl": ("2.napraw coś sam", "rower, półka, stare auto. płaciłem komuś albo to ignorowałem. jest cicha duma w zrobieniu czegoś _samemu_, której nie da ci żaden ekran."),
}
S[4] = {
    "en": ("3.say yes to the random\u00a0plan", "the last minute trip, the swim at the beach, the drive with no plan. i used to say no because i was tired and then spent the night _on my phone_ anyway."),
    "tr": ("3.rastgele plana evet de", "son dakika gezisi, sahilde yüzmek, plansız bir araba turu. eskiden yorgunum diye hayır der, sonra geceyi yine de _telefonda_ geçirirdim."),
    "hu": ("3.mondj igent a hirtelen tervre", "az utolsó pillanatos út, a fürdés a tengerparton, a cél nélküli autózás. régen nemet mondtam, mert fáradt voltam, aztán az estét úgyis _a telefonomon_ töltöttem."),
    "pt-BR": ("3.diga sim pro plano aleatório", "a viagem de última hora, o mergulho na praia, o rolê de carro sem rumo. eu dizia não porque estava cansado e depois passava a noite _no celular_ do mesmo jeito."),
    "sr": ("3.reci da spontanom planu", "put u poslednjem trenutku, kupanje na plaži, vožnja bez plana. govorio sam ne jer sam bio umoran, a onda sam ionako proveo noć _na telefonu_."),
    "it": ("3.di' di sì al piano improvvisato", "la gita all'ultimo minuto, il bagno al mare, il giro in macchina senza meta. dicevo di no perché ero stanco e poi passavo comunque la serata _sul telefono_."),
    "pl": ("3.mów tak spontanicznym planom", "wyjazd na ostatnią chwilę, kąpiel na plaży, jazda bez celu. odmawiałem, bo byłem zmęczony, a potem i tak spędzałem wieczór _w telefonie_."),
}
# LA slide Bovary : sa slide de pub (son app blocker), dans sa voix.
S[5] = {
    "en": ("4.stop comparing your life", "everyone posts the best ten seconds of their week. i used to hold my whole life up against them and felt like mine was _boring_. it never was, i just didn't have the words for it.\n\npro tip: learn one new word a day with bovary. finding the right word for a good day makes you actually _notice_ it."),
    "tr": ("4.hayatını kıyaslamayı bırak", "herkes haftasının en iyi on saniyesini paylaşıyor. eskiden bütün hayatımı onlarla kıyaslar, benimkinin _sıkıcı_ olduğunu düşünürdüm. hiç değildi, sadece onu anlatacak kelimelerim yoktu.\n\nküçük bir tavsiye: bovary ile her gün yeni bir kelime öğren. güzel bir gün için doğru kelimeyi bulmak, onu gerçekten _fark etmeni_ sağlar."),
    "hu": ("4.ne hasonlítsd az életed másokéhoz", "mindenki a hete legjobb tíz másodpercét posztolja. régen az egész életemet hozzájuk mértem, és _unalmasnak_ éreztem. sosem volt az, csak nem voltak rá szavaim.\n\ntipp: tanulj minden nap egy új szót a bovaryval. ha megtalálod a jó szót egy jó napra, tényleg _észreveszed_."),
    "pt-BR": ("4.pare de comparar sua vida", "todo mundo posta os melhores dez segundos da semana. eu comparava minha vida inteira com aquilo e achava a minha _chata_. nunca foi, eu só não tinha as palavras pra ela.\n\ndica: aprenda uma palavra nova por dia com o bovary. achar a palavra certa pra um dia bom faz você _perceber_ ele de verdade."),
    "sr": ("4.prestani da porediš svoj život", "svi objavljuju najboljih deset sekundi svoje nedelje. ceo svoj život sam merio njima i mislio da je moj _dosadan_. nikad nije bio, samo nisam imao reči za njega.\n\nsavet: uči jednu novu reč dnevno uz bovary. kad nađeš pravu reč za lep dan, stvarno ga _primetiš_."),
    "it": ("4.smetti di confrontare la tua vita", "tutti postano i dieci secondi migliori della loro settimana. confrontavo tutta la mia vita con quelli e la trovavo _noiosa_. non lo è mai stata, mi mancavano solo le parole.\n\nconsiglio: impara una parola nuova al giorno con bovary. trovare la parola giusta per una bella giornata te la fa _notare_ davvero."),
    "pl": ("4.przestań porównywać swoje życie", "każdy wrzuca najlepsze dziesięć sekund swojego tygodnia. przykładałem do nich całe swoje życie i wydawało mi się _nudne_. nigdy nie było, po prostu brakowało mi słów.\n\nrada: ucz się jednego nowego słowa dziennie z bovary. kiedy znajdziesz właściwe słowo na dobry dzień, naprawdę go _zauważasz_."),
}
S[6] = {
    "en": ("5.write down the good days", "one line before bed about something you liked. i used to think nothing happened to me. reading it back a month later shows you how much of your life you _actually enjoy_."),
    "tr": ("5.güzel günleri yaz", "yatmadan önce sevdiğin bir şey hakkında tek bir satır. eskiden bana hiçbir şey olmadığını düşünürdüm. bir ay sonra tekrar okumak, hayatının ne kadarından _gerçekten keyif aldığını_ gösterir."),
    "hu": ("5.írd le a jó napokat", "egy sor lefekvés előtt valamiről, ami tetszett. régen azt hittem, velem semmi sem történik. ha egy hónap múlva visszaolvasod, látod, az életed mekkora részét _élvezed igazán_."),
    "pt-BR": ("5.anote os dias bons", "uma linha antes de dormir sobre algo que você curtiu. eu achava que nada acontecia comigo. reler um mês depois mostra o quanto da sua vida você _realmente curte_."),
    "sr": ("5.zapisuj dobre dane", "jedan red pred spavanje o nečemu što ti se svidelo. mislio sam da mi se ništa ne dešava. kad to pročitaš mesec dana kasnije, vidiš koliko svog života _stvarno uživaš_."),
    "it": ("5.scrivi le giornate belle", "una riga prima di dormire su qualcosa che ti è piaciuto. pensavo che non mi succedesse mai niente. rileggerla un mese dopo ti mostra quanto della tua vita _ti godi davvero_."),
    "pl": ("5.zapisuj dobre dni", "jedno zdanie przed snem o czymś, co ci się podobało. myślałem, że nic mi się nie przydarza. kiedy przeczytasz to miesiąc później, widzisz, jak bardzo _naprawdę cieszysz się_ swoim życiem."),
}
LEGENDES = {
    "en": "#offline #selfimprovement #mindfulness",
    "tr": "#çevrimdışı #kişiselgelişim #farkındalık",
    "hu": "#offline #önfejlesztés #tudatosság",
    "pt-BR": "#offline #autodesenvolvimento #mindfulness",
    "sr": "#oflajn #samorazvoj #svesnost",
    "it": "#offline #crescitapersonale #mindfulness",
    "pl": "#offline #samorozwój #uważność",
}
MISE = {
    1: ([492, 632, 481, 360], 613, 4, 66),
    2: ([108, 485, 444, 440], 465, 2, 66),
    3: ([528, 538, 444, 329], 518, 2, 66),
    4: ([528, 511, 444, 329], 491, 2, 66),
    5: ([96, 427, 439, 582], 385, 2, 66, "05_widget.jpg"),
    6: ([108, 511, 440, 329], 492, 2, 65),
}
ecrire_post(
    "gj-006", POST, 358300, "2026-10-29", COUV, S, LEGENDES,
    {"titre": "âm thanh gốc - 𝓶𝓪𝓲𝓲✮⋆˙♡", "url": "https://www.tiktok.com/music/a-m-thanh-go-c-7667230693751032583"},
    MISE,
    "Son 358 k (son 2e tube). Ses 6 slides et ses photos gardées, ses textes dans les 7 langues ; sa slide de pub (« 4.stop comparing your life », son app blocker et sa capture) devient la slide Bovary, même titre, dans sa voix (les mots pour dire une bonne journée), avec le widget de Bovary (le mot du jour) dans la langue dans le cadre de sa capture.",
)
