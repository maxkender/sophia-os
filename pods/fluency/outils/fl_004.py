# fl-004 : « The 5 greatest speeches ever delivered, ranked. » (@fluencytok, 08/12, 559 k).
from gabarit import T, C, blocs, couverture, capture, ecrire

SON = "https://www.tiktok.com/@fluencytok/photo/7716876092946058518"
TITRES = {
    "en": "The 5 greatest speeches\never delivered, ranked.",
    "tr": "Tarihin en büyük 5 konuşması, sıralı.",
    "hu": "Az 5 legnagyobb beszéd, amely valaha elhangzott, rangsorolva.",
    "pt-BR": "Os 5 maiores discursos já feitos, ranqueados.",
    "sr": "Pet najvećih govora ikada održanih, rangirani.",
    "it": "I 5 discorsi più grandi mai pronunciati, in classifica.",
    "pl": "5 najwspanialszych przemówień w historii – ranking.",
}
APPRENDRE = {"en": "What to learn:", "tr": "Ne öğrenmeli:", "hu": "A tanulság:", "pt-BR": "A lição:",
             "sr": "Šta naučiti:", "it": "Cosa imparare:", "pl": "Lekcja:"}


def lecon(textes):
    return {l: [t[0], t[1], f"*{APPRENDRE[l]}* {t[2]}"] for l, t in textes.items()}


s1 = dict(blocs=[couverture(286, 261, 818, 438)], evite=[[212, 438, 656, 656]], textes={l: [t] for l, t in TITRES.items()})

ev2 = [[367, 752, 579, 431]]
s2 = dict(blocs=blocs([T(228, 2), C(387, 4, 844, 750), C(622, 2, 801, 750)], ev2), evite=ev2, textes=lecon({
    "en": ["5 - John F. Kennedy Inaugural Address,\n1961", "“Ask not what your country can do for you—\nask what you can do for your country.” Kennedy reversed a single sentence to transform an expectation into a responsibility.", "Contrast makes your words unforgettable"],
    "tr": ["5 - John F. Kennedy, Göreve Başlama Konuşması, 1961", "“Ülkenin senin için ne yapabileceğini sorma; senin ülken için ne yapabileceğini sor.” Kennedy tek bir cümleyi tersine çevirerek bir beklentiyi sorumluluğa dönüştürdü.", "Karşıtlık sözlerini unutulmaz kılar"],
    "hu": ["5 - John F. Kennedy beiktatási beszéde, 1961", "„Ne azt kérdezd, mit tehet érted a hazád\u00a0– azt kérdezd, te mit tehetsz a hazádért.” Kennedy egyetlen mondatot fordított meg, és egy elvárást felelősséggé alakított.", "Az ellentét felejthetetlenné teszi a szavaidat"],
    "pt-BR": ["5 - John F. Kennedy, discurso de posse, 1961", "“Não pergunte o que seu país pode fazer por você; pergunte o que você pode fazer por ele.” Kennedy inverteu uma frase e fez de uma expectativa uma responsabilidade.", "O contraste torna as palavras inesquecíveis"],
    "sr": ["5 - Džon F. Kenedi, inauguracioni govor, 1961", "„Ne pitaj šta tvoja zemlja može da učini za tebe\u00a0– pitaj šta ti možeš da učiniš za nju.“ Kenedi je preokrenuo jednu rečenicu i pretvorio očekivanje u odgovornost.", "Kontrast čini tvoje reči nezaboravnim"],
    "it": ["5 - John F. Kennedy, discorso inaugurale, 1961", "“Non chiederti cosa il tuo Paese può fare per te, chiediti cosa puoi fare tu per lui.” Kennedy ribaltò una sola frase e trasformò un’aspettativa in una responsabilità.", "Il contrasto rende le tue parole indimenticabili"],
    "pl": ["5 - John F. Kennedy, przemówienie inauguracyjne, 1961", "„Nie pytaj, co twój kraj może zrobić dla ciebie\u00a0– zapytaj, co ty możesz zrobić dla niego.” Kennedy odwrócił jedno zdanie i zamienił oczekiwanie w odpowiedzialność.", "Kontrast sprawia, że słowa zapadają w pamięć"],
}))

ev3 = [[329, 810, 643, 432]]
s3 = dict(blocs=blocs([T(300, 2), C(452, 4, 792, 700), C(687, 2, 748, 700)], ev3), evite=ev3, textes=lecon({
    "en": ["4 - Abraham Lincoln, The Gettysburg Address, 1863", "In roughly 272 words, Lincoln redefined what America was fighting for.\nHe delivered one of the most celebrated speeches in history in around two minutes.", "Powerful speakers don't necessarily speak for longer."],
    "tr": ["4 - Abraham Lincoln, Gettysburg Konuşması, 1863", "Lincoln yaklaşık 272 kelimeyle Amerika’nın ne için savaştığını yeniden tanımladı.\nTarihin en ünlü konuşmalarından birini yaklaşık iki dakikada yaptı.", "Güçlü konuşmacılar mutlaka daha uzun konuşmaz."],
    "hu": ["4 - Abraham Lincoln, a gettysburgi beszéd, 1863", "Lincoln nagyjából 272 szóban fogalmazta újra, miért harcol Amerika.\nA történelem egyik leghíresebb beszédét két perc alatt mondta el.", "A hatásos szónokok nem feltétlenül beszélnek hosszabban."],
    "pt-BR": ["4 - Abraham Lincoln, o Discurso de Gettysburg, 1863", "Em cerca de 272 palavras, Lincoln redefiniu pelo que os Estados Unidos lutavam.\nFez um dos discursos mais célebres da história em uns dois minutos.", "Bons oradores não precisam falar mais."],
    "sr": ["4 - Abraham Linkoln, Getisburški govor, 1863", "U otprilike 272 reči Linkoln je iznova definisao za šta se Amerika bori.\nJedan od najslavnijih govora u istoriji održao je za oko dva minuta.", "Moćni govornici ne govore nužno duže."],
    "it": ["4 - Abraham Lincoln, il discorso di Gettysburg, 1863", "In circa 272 parole, Lincoln ridefinì ciò per cui l’America stava combattendo.\nPronunciò uno dei discorsi più celebri della storia in circa due minuti.", "Gli oratori più efficaci non parlano necessariamente più a lungo."],
    "pl": ["4 - Abraham Lincoln, przemówienie gettysburskie, 1863", "W około 272 słowach Lincoln na nowo określił, o co walczy Ameryka.\nJedno z najsłynniejszych przemówień w historii wygłosił w około dwie minuty.", "Wielcy mówcy niekoniecznie mówią dłużej."],
}))

ev4 = [[346, 766, 670, 417]]
s4 = dict(blocs=blocs([T(297, 2), C(463, 3, 1010, 910), C(651, 2, 1028, 945)], ev4), evite=ev4, textes=lecon({
    "en": ["3 - Winston Churchill - We Shall Fight\non the Beaches, 1940", "With Britain facing the threat of invasion, Churchill used relentless repetition to communicate defiance.\nHe acknowledged the danger without surrendering to it.", "Repetition creates rhythm, conviction and authority."],
    "tr": ["3 - Winston Churchill - Sahillerde Savaşacağız, 1940", "İngiltere işgal tehdidiyle karşı karşıyayken Churchill, meydan okumayı aktarmak için amansız tekrarlar kullandı.\nTehlikeyi kabul etti ama ona teslim olmadı.", "Tekrar; ritim, inanç ve otorite yaratır."],
    "hu": ["3 - Winston Churchill - A partokon fogunk harcolni, 1940", "Miközben Nagy-Britanniát invázió fenyegette, Churchill könyörtelen ismétléssel fejezte ki a dacot.\nElismerte a veszélyt, de nem hódolt be neki.", "Az ismétlés ritmust, meggyőződést és tekintélyt teremt."],
    "pt-BR": ["3 - Winston Churchill - Lutaremos nas praias, 1940", "Com a Grã-Bretanha sob ameaça de invasão, Churchill usou a repetição implacável para transmitir resistência.\nEle reconheceu o perigo sem se render a ele.", "A repetição cria ritmo, convicção e autoridade."],
    "sr": ["3 - Vinston Čerčil - Borićemo se na plažama, 1940", "Dok je Britaniji pretila invazija, Čerčil je neumoljivim ponavljanjem iskazao prkos.\nPriznao je opasnost, a da joj se nije predao.", "Ponavljanje stvara ritam, uverenje i autoritet."],
    "it": ["3 - Winston Churchill - Combatteremo sulle spiagge, 1940", "Con la Gran Bretagna minacciata d’invasione, Churchill usò una ripetizione incessante per esprimere sfida.\nRiconobbe il pericolo senza arrendersi.", "La ripetizione crea ritmo, convinzione e autorità."],
    "pl": ["3 - Winston Churchill - Będziemy walczyć na plażach, 1940", "Gdy Wielkiej Brytanii groziła inwazja, Churchill nieustępliwym powtarzaniem wyraził opór.\nUznał niebezpieczeństwo, ale mu się nie poddał.", "Powtórzenie buduje rytm, przekonanie i autorytet."],
}))

ev5 = [[336, 829, 636, 358]]
s5 = dict(blocs=blocs([T(280, 2), C(439, 5, 950, 860), C(721, 2, 919, 860)], ev5), evite=ev5, textes=lecon({
    "en": ["2 - Nelson Mandela - I Am Prepared to\nDie, 1964", "Facing a potential death sentence, Mandela used his courtroom speech to defend his vision of equality rather than plead for his freedom.\nHis closing words demonstrated the depth of his conviction.", "Conviction is more persuasive than vocabulary."],
    "tr": ["2 - Nelson Mandela - Ölmeye Hazırım, 1964", "Olası bir idam cezasıyla karşı karşıyayken Mandela, mahkemedeki konuşmasını özgürlüğü için yalvarmak yerine eşitlik vizyonunu savunmak için kullandı.\nKapanış sözleri inancının derinliğini gösterdi.", "İnanç, kelime dağarcığından daha ikna edicidir."],
    "hu": ["2 - Nelson Mandela - Kész vagyok meghalni, 1964", "Mandela a halálbüntetés lehetőségével szembenézve bírósági beszédében nem a szabadságáért könyörgött, hanem az egyenlőségről alkotott elképzelését védte.\nZáró szavai megmutatták meggyőződése mélységét.", "A meggyőződés meggyőzőbb a szókincsnél."],
    "pt-BR": ["2 - Nelson Mandela - Estou preparado para morrer, 1964", "Diante de uma possível pena de morte, Mandela usou seu discurso no tribunal para defender a igualdade, não para implorar pela liberdade.\nSuas palavras finais mostraram a força de sua convicção.", "A convicção convence mais que o vocabulário."],
    "sr": ["2 - Nelson Mandela - Spreman sam da umrem, 1964", "Suočen sa mogućom smrtnom kaznom, Mandela je govorom u sudnici branio svoju viziju jednakosti umesto da moli za slobodu.\nNjegove završne reči pokazale su dubinu njegovog uverenja.", "Uverenje je ubedljivije od rečnika."],
    "it": ["2 - Nelson Mandela - Sono pronto a morire, 1964", "Di fronte a una possibile condanna a morte, Mandela usò il suo discorso in tribunale per difendere la sua visione di uguaglianza invece di implorare la libertà.\nLe sue parole finali mostrarono la profondità della sua convinzione.", "La convinzione persuade più del vocabolario."],
    "pl": ["2 - Nelson Mandela - Jestem gotów umrzeć, 1964", "W obliczu możliwego wyroku śmierci Mandela wykorzystał przemówienie w sądzie, by bronić wizji równości, zamiast błagać o wolność.\nJego końcowe słowa pokazały głębię jego przekonań.", "Przekonanie ma większą siłę perswazji niż słownictwo."],
}))

# Sa pub (Rhetoric) devient LA slide Bovary : son texte exact (« That's why I use Bovary »), une capture de Bovary, sa carte App Store refaite.
ecran6 = [686, 469, 313, 654]
carte6 = [108, 879, 543, 111]
mag6 = dict(icone=[135, 892, 81, 81], x=231, baseNom=926, baseSous=954, tailleNom=19, tailleSous=15, largeur=342, basMax=981)
ev6 = [ecran6, carte6]
s6 = dict(app=True, blocs=blocs([T(280, 2), C(430, 7, 639, 540)], ev6, max_bas=869), evite=ev6,
          effacer=[[678, 461, 329, 670], [131, 888, 89, 89], [223, 898, 352, 66]], capture=capture("04_games.jpg", ecran6), magasin=mag6, textes={
    "en": ["Learn to become the best speaker in the room", "Speaking is a skill, not a personality trait. You can train your ability to persuade, think on your feet and speak with conviction. _That's why I use Bovary_, an app that turns speaking practice into a game."],
    "tr": ["Ortamdaki en iyi konuşmacı olmayı öğren", "Konuşmak bir kişilik özelliği değil, bir beceridir. İkna etme, anında düşünme ve inançla konuşma yeteneğini çalıştırabilirsin. _Bu yüzden Bovary kullanıyorum_: konuşma pratiğini bir oyuna dönüştüren bir uygulama."],
    "hu": ["Tanuld meg, hogyan légy a legjobb szónok a teremben", "A beszéd készség, nem személyiségjegy. Fejlesztheted a meggyőzés, a gyors gondolkodás és a magabiztos beszéd képességét. _Ezért használom a Bovaryt_, egy appot, amely játékká alakítja a beszédgyakorlást."],
    "pt-BR": ["Aprenda a ser o melhor orador da sala", "Falar bem é uma habilidade, não um traço de personalidade. Você pode treinar sua capacidade de persuadir, pensar rápido e falar com convicção. _É\u00a0por isso que eu uso o Bovary_, um app que transforma a prática da fala em um jogo."],
    "sr": ["Nauči da budeš najbolji govornik u prostoriji", "Govor je veština, a ne osobina ličnosti. Možeš da treniraš sposobnost da ubeđuješ, brzo razmišljaš i govoriš sa uverenjem. _Zato koristim Bovary_, aplikaciju koja vežbanje govora pretvara u igru."],
    "it": ["Impara a diventare il miglior oratore della stanza", "Parlare è un’abilità, non un tratto della personalità. Puoi allenare la tua capacità di persuadere, pensare in fretta e parlare con convinzione. _Per questo uso Bovary_, un’app che trasforma l’esercizio del parlare in un gioco."],
    "pl": ["Naucz się być najlepszym mówcą w sali", "Mówienie to umiejętność, a nie cecha osobowości. Możesz trenować umiejętność przekonywania, szybkiego myślenia i mówienia z przekonaniem. _Dlatego używam Bovary_, aplikacji, która zamienia ćwiczenie mówienia w grę."],
})

ev7 = [[403, 791, 569, 451]]
s7 = dict(blocs=blocs([T(280, 2), C(439, 4, 986, 885), C(674, 2, 923, 885)], ev7), evite=ev7, textes=lecon({
    "en": ["1 - Martin Luther King Jr. - I Have a\nDream, 1963", "King didn't simply explain the injustices of the present.\nHe made his audience imagine a different future through vivid imagery, repetition and emotional delivery.", "Don't just tell people what to think.\nMake them feel something."],
    "tr": ["1 - Martin Luther King Jr. - Bir Hayalim Var, 1963", "King yalnızca bugünün adaletsizliklerini anlatmadı.\nCanlı imgeler, tekrarlar ve duygusal anlatımla dinleyicilerine farklı bir gelecek hayal ettirdi.", "İnsanlara sadece ne düşüneceklerini söyleme.\nOnlara bir şey hissettir."],
    "hu": ["1 - Martin Luther King Jr. - Van egy álmom, 1963", "King nem csak a jelen igazságtalanságait magyarázta el.\nÉlénk képekkel, ismétléssel és érzelemmel más jövőt képzeltetett el a hallgatóival.", "Ne csak mondd meg, mit gondoljanak.\nÉreztess velük valamit."],
    "pt-BR": ["1 - Martin Luther King Jr. - Eu tenho um sonho, 1963", "King não se limitou a explicar as injustiças do presente.\nFez a plateia imaginar outro futuro com imagens vívidas, repetição e emoção.", "Não diga só o que as pessoas devem pensar.\nFaça-as sentir algo."],
    "sr": ["1 - Martin Luter King mlađi - Imam san, 1963", "King nije samo objasnio nepravde sadašnjosti.\nŽivim slikama, ponavljanjem i emotivnim nastupom naterao je publiku da zamisli drugačiju budućnost.", "Nemoj ljudima samo da govoriš šta da misle.\nNateraj ih da nešto osete."],
    "it": ["1 - Martin Luther King Jr. - I Have a Dream, 1963", "King non si limitò a spiegare le ingiustizie del presente.\nFece immaginare al pubblico un futuro diverso con immagini vivide, ripetizione ed emozione.", "Non dire solo alle persone cosa pensare.\nFa’ provare loro qualcosa."],
    "pl": ["1 - Martin Luther King Jr. - Mam marzenie, 1963", "King nie tylko wyjaśnił niesprawiedliwości teraźniejszości.\nŻywymi obrazami, powtórzeniami i emocjami sprawił, że słuchacze wyobrazili sobie inną przyszłość.", "Nie mów ludziom tylko, co mają myśleć.\nSpraw, by coś poczuli."],
}))

ecrire("fl-004", SON, 559300, "2026-12-08", "The 5 greatest speeches ever delivered, ranked.",
       {"titre": "som original", "url": "https://www.tiktok.com/music/som-original-7666442855837076241"},
       "Remake de son post du 08/12 (559 k). Ses 7 slides gardées, ses textes réécrits ; sa slide 6 (pub Rhetoric) devient LA slide Bovary : son texte exact (« That's why I use _Bovary_ »), une capture de Bovary (« games », l'écran seul, dans la langue), sa carte App Store refaite.",
       [s1, s2, s3, s4, s5, s6, s7], TITRES)
