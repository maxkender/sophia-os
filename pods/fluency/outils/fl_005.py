# fl-005 : « The greatest speech openings in history, ranked. » (@fluencytok, 10/12, 287 k).
from gabarit import T, C, blocs, couverture, carte, capture, ecrire

SON = "https://www.tiktok.com/@fluencytok/photo/7717809249459506454"
TITRES = {
    "en": "The greatest speech openings in\nhistory, ranked.",
    "tr": "Tarihin en iyi konuşma açılışları, sıralı.",
    "hu": "A történelem legjobb beszédnyitásai, rangsorolva.",
    "pt-BR": "As maiores aberturas de discurso da história, ranqueadas.",
    "sr": "Najbolji počeci govora u istoriji, rangirani.",
    "it": "Le migliori aperture di discorsi della storia, in classifica.",
    "pl": "Najlepsze otwarcia przemówień w historii – ranking.",
}

s1 = dict(blocs=[couverture(315, 171, 906, 492)], evite=[[207, 492, 666, 559]], textes={l: [t] for l, t in TITRES.items()})

ev2 = [[270, 785, 703, 458]]
s2 = dict(blocs=blocs([T(262, 2), C(406, 2, 743, 680, gras=True), C(547, 4, 719, 640)], ev2), evite=ev2, textes={
    "en": ["5 - Steve Jobs Stanford Commencement Address, 2005", "“Truth be told, I never graduated from college.”", "One of the world's most successful businessmen opened his address to university graduates by admitting he'd never graduated himself."],
    "tr": ["5 - Steve Jobs, Stanford Mezuniyet Konuşması, 2005", "“Doğrusunu söylemek gerekirse, üniversiteden hiç mezun olmadım.”", "Dünyanın en başarılı iş insanlarından biri, mezunlara yaptığı konuşmaya kendisinin hiç mezun olmadığını itiraf ederek başladı."],
    "hu": ["5 - Steve Jobs stanfordi diplomaosztó beszéde, 2005", "„Az igazat megvallva, sosem végeztem el az egyetemet.”", "A világ egyik legsikeresebb üzletembere úgy kezdte beszédét a végzősöknek, hogy bevallotta: ő maga sosem diplomázott le."],
    "pt-BR": ["5 - Steve Jobs, discurso de formatura em Stanford, 2005", "“Para falar a verdade, eu nunca me formei na faculdade.”", "Um dos empresários mais bem-sucedidos do mundo abriu seu discurso para formandos admitindo que ele mesmo nunca havia se formado."],
    "sr": ["5 - Stiv Džobs, govor na Stenfordu, 2005", "„Iskreno govoreći, nikada nisam završio fakultet.“", "Jedan od najuspešnijih poslovnih ljudi na svetu počeo je govor pred diplomcima priznanjem da on sam nikada nije diplomirao."],
    "it": ["5 - Steve Jobs, discorso ai laureati di Stanford, 2005", "“A dire il vero, non mi sono mai laureato.”", "Uno degli imprenditori di maggior successo al mondo aprì il suo discorso ai neolaureati ammettendo di non essersi mai laureato."],
    "pl": ["5 - Steve Jobs, przemówienie na Stanfordzie, 2005", "„Prawdę mówiąc, nigdy nie skończyłem studiów.”", "Jeden z najbardziej utytułowanych przedsiębiorców na świecie zaczął przemówienie do absolwentów od wyznania, że sam nigdy nie ukończył studiów."],
})

ev3 = [[458, 755, 514, 487]]
s3 = dict(blocs=blocs([T(239, 3), C(441, 3, 718, 640, gras=True), C(629, 3, 737, 640, zh=96)], ev3), evite=ev3, effacer=[[98, 714, 300, 46]], textes={
    "en": ["4 - Frederick Douglass\nWhat to the Slave Is the Fourth of July?, 1852", "“He who could address this audience without a quailing sensation, has stronger nerves than I have.”", "Instead of pretending to be fearless, he acknowledged the gravity of what he was about to say."],
    "tr": ["4 - Frederick Douglass\nKöle İçin Dört Temmuz Nedir?, 1852", "“Bu dinleyicilere hiç ürpermeden hitap edebilen biri, benden daha sağlam sinirlere sahiptir.”", "Korkusuzmuş gibi davranmak yerine, söyleyeceklerinin ağırlığını kabul etti."],
    "hu": ["4 - Frederick Douglass\nMit jelent a rabszolgának július negyedike?, 1852", "„Akinek nem remeg a hangja, amikor ehhez a hallgatósághoz szól, annak erősebbek az idegei, mint nekem.”", "Ahelyett, hogy rettenthetetlennek tettette volna magát, elismerte szavai súlyát."],
    "pt-BR": ["4 - Frederick Douglass\nO que é o 4 de Julho para o escravo?, 1852", "“Quem conseguisse falar a este público sem estremecer teria nervos mais fortes que os meus.”", "Em vez de fingir que não tinha medo, ele reconheceu o peso do que ia dizer."],
    "sr": ["4 - Frederik Daglas\nŠta je robu Četvrti jul?, 1852", "„Ko bi mogao da se obrati ovoj publici bez treme, ima jače živce od mene.“", "Umesto da se pretvara da se ne boji, priznao je težinu onoga što će reći."],
    "it": ["4 - Frederick Douglass\nChe cos’è per lo schiavo il 4 luglio?, 1852", "“Chi riuscisse a rivolgersi a questo pubblico senza un fremito avrebbe nervi più saldi dei miei.”", "Invece di fingersi impavido, riconobbe la gravità di ciò che stava per dire."],
    "pl": ["4 - Frederick Douglass\nCzym dla niewolnika jest Czwarty Lipca?, 1852", "„Kto potrafiłby przemówić do tych słuchaczy bez drżenia, ma mocniejsze nerwy niż ja.”", "Nie udawał nieustraszonego: przyznał, jak ważne jest to, co powie."],
})

ev4 = [[316, 856, 656, 386]]
s4 = dict(blocs=blocs([T(285, 2), C(436, 3, 645, 560, gras=True), C(624, 3, 652, 570)], ev4), evite=ev4, textes={
    "en": ["3 - Abraham Lincoln\nThe Gettysburg Address, 1863", "“Four score and seven years ago our fathers brought forth on this continent, a new nation…”", "Lincoln began by reminding his audience of the ideals upon which their nation was founded."],
    "tr": ["3 - Abraham Lincoln\nGettysburg Konuşması, 1863", "“Seksen yedi yıl önce atalarımız bu kıtada yeni bir ulus kurdu…”", "Lincoln söze, dinleyicilerine uluslarının hangi idealler üzerine kurulduğunu hatırlatarak başladı."],
    "hu": ["3 - Abraham Lincoln\nA gettysburgi beszéd, 1863", "„Nyolcvanhét évvel ezelőtt atyáink új nemzetet hoztak létre ezen a kontinensen…”", "Lincoln azzal kezdte, hogy emlékeztette hallgatóit azokra az eszmékre, amelyekre nemzetüket alapították."],
    "pt-BR": ["3 - Abraham Lincoln\nO Discurso de Gettysburg, 1863", "“Há oitenta e sete anos, nossos pais criaram neste continente uma nova nação…”", "Lincoln começou lembrando ao público os ideais sobre os quais a nação havia sido fundada."],
    "sr": ["3 - Abraham Linkoln\nGetisburški govor, 1863", "„Pre osamdeset i sedam godina naši očevi stvorili su na ovom kontinentu novu naciju…“", "Linkoln je počeo podsećajući publiku na ideale na kojima je njihova nacija osnovana."],
    "it": ["3 - Abraham Lincoln\nIl discorso di Gettysburg, 1863", "“Ottantasette anni fa i nostri padri diedero vita, su questo continente, a una nuova nazione…”", "Lincoln iniziò ricordando al pubblico gli ideali su cui era stata fondata la loro nazione."],
    "pl": ["3 - Abraham Lincoln\nPrzemówienie gettysburskie, 1863", "„Osiemdziesiąt siedem lat temu nasi ojcowie powołali na tym kontynencie nowy naród…”", "Lincoln zaczął od przypomnienia słuchaczom ideałów, na których zbudowano ich naród."],
})

# Sa pub (Rhetoric) devient LA slide Bovary : son texte exact (« with Bovary »), une capture de Bovary, sa carte App Store refaite.
ecran5 = [108, 393, 366, 749]
mag5, eff5 = carte(510, 675)
ev5 = [ecran5, [510, 675, 462, 169]]
s5 = dict(app=True, blocs=blocs([T(280), C(408, 4, 948, 430, x=541)], ev5, chaine=False, max_bas=665), evite=ev5,
          effacer=[[100, 385, 382, 765]] + eff5, capture=capture("03_word-detail.jpg", ecran5), magasin=mag5, textes={
    "en": ["Learn to give impactful speeches", "Practise speaking, improvisation, presenting and persuasion with Bovary."],
    "tr": ["Etkileyici konuşmalar yapmayı öğren", "Konuşmayı, doğaçlamayı, sunum yapmayı ve ikna etmeyi Bovary ile çalış."],
    "hu": ["Tanulj meg hatásos beszédeket tartani", "Gyakorold a beszédet, az improvizációt, a prezentálást és a meggyőzést a Bovaryval."],
    "pt-BR": ["Aprenda a fazer discursos marcantes", "Pratique fala, improvisação, apresentações e persuasão com o Bovary."],
    "sr": ["Nauči da držiš upečatljive govore", "Vežbaj govor, improvizaciju, prezentovanje i ubeđivanje uz Bovary."],
    "it": ["Impara a tenere discorsi d’impatto", "Esercitati a parlare, improvvisare, presentare e persuadere con Bovary."],
    "pl": ["Naucz się przemawiać z mocą", "Ćwicz mówienie, improwizację, prezentowanie i perswazję z Bovary."],
})

ev6 = [[232, 782, 740, 460]]
s6 = dict(blocs=blocs([T(250, 2), C(412, 2, 467, 460, gras=True), C(553, 4, 564, 460)], ev6), evite=ev6, textes={
    "en": ["2 - Malcolm X The Ballot or the Bullet, 1964", "“Brothers and sisters, friends and enemies.”", "He broke the conventions of a formal introduction with six words. Unexpected. Witty. Unapologetic."],
    "tr": ["2 - Malcolm X, Oy ya da Kurşun, 1964", "“Kardeşlerim, dostlar ve düşmanlar.”", "Resmî bir açılışın kurallarını altı kelimeyle yıktı. Beklenmedik. Esprili. Özür dilemeden."],
    "hu": ["2 - Malcolm X, A szavazócédula vagy a golyó, 1964", "„Fivéreim és nővéreim, barátok és ellenségek.”", "Hat szóval rúgta fel a hivatalos bemutatkozás szabályait. Váratlan. Szellemes. Kertelés nélkül."],
    "pt-BR": ["2 - Malcolm X, O voto ou a bala, 1964", "“Irmãos e irmãs, amigos e inimigos.”", "Ele quebrou as regras de uma introdução formal com seis palavras. Inesperado. Espirituoso. Sem pedir desculpas."],
    "sr": ["2 - Malkolm Iks, Glasački listić ili metak, 1964", "„Braćo i sestre, prijatelji i neprijatelji.“", "Sa šest reči prekršio je pravila formalnog uvoda. Neočekivano. Duhovito. Bez izvinjenja."],
    "it": ["2 - Malcolm X, La scheda o il proiettile, 1964", "“Fratelli e sorelle, amici e nemici.”", "Ruppe le convenzioni di un’introduzione formale con sei parole. Inaspettato. Arguto. Senza scuse."],
    "pl": ["2 - Malcolm X, Kartka wyborcza albo kula, 1964", "„Bracia i siostry, przyjaciele i wrogowie.”", "Sześcioma słowami złamał zasady oficjalnego wstępu. Niespodziewanie. Dowcipnie. Bez przeprosin."],
})

ev7 = [[498, 769, 474, 473]]
s7 = dict(blocs=blocs([T(252, 2), C(403, 2, 751, 775, gras=True), C(544, 4, 867, 775)], ev7), evite=ev7, textes={
    "en": ["1 - Cicero First Oration Against Catiline,\n63\u00a0BC", "“How long, Catiline, will you abuse our patience?”", "Standing before the Roman Senate, Cicero opened his speech by confronting the very man he accused of conspiring against Rome.\nNo introduction. Straight into the accusation."],
    "tr": ["1 - Cicero, Catilina’ya Karşı Birinci Söylev, MÖ\u00a063", "“Ne zamana dek, Catilina, sabrımızı istismar edeceksin?”", "Roma Senatosu’nun önünde Cicero, söze Roma’ya karşı komplo kurmakla suçladığı adamla doğrudan yüzleşerek başladı.\nGiriş yok. Doğrudan suçlama."],
    "hu": ["1 - Cicero, Első beszéd Catilina ellen, i.\u00a0e.\u00a063", "„Meddig élsz még vissza, Catilina, a türelmünkkel?”", "A római szenátus előtt Cicero azzal kezdte beszédét, hogy szembefordult azzal, akit Róma elleni összeesküvéssel vádolt.\nSemmi bevezetés. Egyenesen a vád."],
    "pt-BR": ["1 - Cícero, Primeira Catilinária, 63\u00a0a.C.", "“Até quando, Catilina, abusarás da nossa paciência?”", "Diante do Senado romano, Cícero abriu o discurso confrontando o próprio homem que acusava de conspirar contra Roma.\nSem introdução. Direto à acusação."],
    "sr": ["1 - Ciceron, Prvi govor protiv Katiline, 63.\u00a0p.\u00a0n.\u00a0e.", "„Dokle ćeš, Katilina, zloupotrebljavati naše strpljenje?“", "Pred rimskim Senatom Ciceron je počeo govor suočavajući se upravo s čovekom kojeg je optužio za zaveru protiv Rima.\nBez uvoda. Pravo na optužbu."],
    "it": ["1 - Cicerone, Prima Catilinaria, 63\u00a0a.C.", "“Fino a quando, Catilina, abuserai della nostra pazienza?”", "Davanti al Senato romano, Cicerone aprì il discorso affrontando proprio l’uomo che accusava di cospirare contro Roma.\nNessuna introduzione. Dritto all’accusa."],
    "pl": ["1 - Cyceron, Pierwsza mowa przeciw Katylinie, 63\u00a0r.\u00a0p.n.e.", "„Jak długo jeszcze, Katylino, będziesz nadużywał naszej cierpliwości?”", "Stojąc przed rzymskim senatem, Cyceron zaczął mowę od konfrontacji z człowiekiem, którego oskarżał o spisek przeciw Rzymowi.\nBez wstępu. Prosto do oskarżenia."],
})

ecrire("fl-005", SON, 286700, "2026-12-10", "The greatest speech openings in history, ranked.",
       {"titre": "original sound", "url": "https://www.tiktok.com/music/original-sound-7640565251863284493"},
       "Remake de son post du 10/12 (287 k). Ses 7 slides gardées, ses textes réécrits ; sa slide 5 (pub Rhetoric) devient LA slide Bovary : son texte exact (« with Bovary »), une capture de Bovary (« word detail », l'écran seul, dans la langue), sa carte App Store refaite.",
       [s1, s2, s3, s4, s5, s6, s7], TITRES)
