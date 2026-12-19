# fl-014 : « Ways to speak with elegance and authority, ranked » (@fluencytok, 11/12, 58 k).
from gabarit import T, C, blocs, couverture, carte, capture, ecrire

SON = "https://www.tiktok.com/@fluencytok/photo/7718088078534921494"
TITRES = {
    "en": "Ways to speak with elegance\nand authority, ranked",
    "tr": "Zarafet ve otoriteyle konuşmanın yolları, sıralı",
    "hu": "Hogyan beszélj eleganciával és tekintéllyel – rangsorolva",
    "pt-BR": "Formas de falar com elegância e autoridade, ranqueadas",
    "sr": "Načini da govoriš elegantno i autoritativno, rangirani",
    "it": "Modi per parlare con eleganza e autorevolezza, in classifica",
    "pl": "Jak mówić z elegancją i autorytetem – ranking",
}

s1 = dict(blocs=[couverture(350, 210, 868, 497)], evite=[[212, 497, 655, 655]], textes={l: [t] for l, t in TITRES.items()})

ev2 = [[375, 645, 597, 597]]
s2 = dict(blocs=blocs([T(248), C(347, 5, 742, 660)], ev2), evite=ev2, textes={
    "en": ["5 - Become more precise", "Instead of using five sentences to\nexplain something, find the one\nsentence that captures exactly what\nyou mean. Precision is more impressive\nthan complexity."],
    "tr": ["5 - Daha net ol", "Bir şeyi açıklamak için beş cümle kullanmak yerine, tam olarak ne demek istediğini anlatan tek cümleyi bul. Netlik, karmaşıklıktan daha etkileyicidir."],
    "hu": ["5 - Légy pontosabb", "Ahelyett, hogy öt mondatban magyaráznál el valamit, találd meg azt az egyet, amely pontosan kifejezi, mire gondolsz. A pontosság lenyűgözőbb a bonyolultságnál."],
    "pt-BR": ["5 - Seja mais preciso", "Em vez de usar cinco frases para explicar algo, encontre a única frase que diz exatamente o que você quer dizer. Precisão impressiona mais que complexidade."],
    "sr": ["5 - Budi precizniji", "Umesto da nešto objašnjavaš u pet rečenica, pronađi jednu koja tačno kaže šta misliš. Preciznost je impresivnija od složenosti."],
    "it": ["5 - Sii più preciso", "Invece di usare cinque frasi per spiegare qualcosa, trova l’unica frase che dice esattamente ciò che intendi. La precisione colpisce più della complessità."],
    "pl": ["5 - Mów precyzyjniej", "Zamiast tłumaczyć coś w pięciu zdaniach, znajdź jedno, które dokładnie oddaje, co masz na myśli. Precyzja robi większe wrażenie niż złożoność."],
})

ev3 = [[352, 621, 620, 621]]
s3 = dict(blocs=blocs([T(251), C(351, 4, 630, 620)], ev3), evite=ev3, textes={
    "en": ["4 - Stop unnecessarily apologising", "Replace “Sorry, can I just say\nsomething?” with “I'd like to add\nsomething.” You don't need to\napologise for contributing."],
    "tr": ["4 - Gereksiz yere özür dilemeyi bırak", "“Pardon, bir şey söyleyebilir miyim?” yerine “Bir şey eklemek istiyorum.” de. Katkıda bulunduğun için özür dilemene gerek yok."],
    "hu": ["4 - Ne kérj feleslegesen bocsánatot", "A „Bocs, mondhatnék valamit?” helyett mondd: „Szeretnék hozzátenni valamit.” Nem kell bocsánatot kérned azért, mert hozzászólsz."],
    "pt-BR": ["4 - Pare de pedir desculpas sem motivo", "Troque “Desculpa, posso falar uma coisa?” por “Quero acrescentar algo.” Você não precisa pedir desculpas por contribuir."],
    "sr": ["4 - Prestani nepotrebno da se izvinjavaš", "Umesto „Izvini, mogu li nešto da kažem?“ reci „Želeo bih nešto da dodam.“ Ne moraš da se izvinjavaš što doprinosiš."],
    "it": ["4 - Smetti di scusarti senza motivo", "Sostituisci “Scusa, posso dire una cosa?” con “Vorrei aggiungere una cosa.” Non devi scusarti per il tuo contributo."],
    "pl": ["4 - Przestań niepotrzebnie przepraszać", "Zamiast „Przepraszam, mogę coś powiedzieć?” mów „Chciałbym coś dodać.” Nie musisz przepraszać za to, że zabierasz głos."],
})

ev4 = [[383, 653, 589, 589]]
s4 = dict(blocs=blocs([T(294), C(398, 4, 633, 620)], ev4), evite=ev4, textes={
    "en": ["3 - Develop a measured delivery", "Pause between important points.\nFinish your sentences without\nrushing. Allow people time to\nappreciate what you're saying."],
    "tr": ["3 - Ölçülü bir konuşma tarzı geliştir", "Önemli noktalar arasında dur. Cümlelerini acele etmeden bitir. İnsanlara söylediğini takdir etmeleri için zaman tanı."],
    "hu": ["3 - Alakíts ki megfontolt előadásmódot", "Tarts szünetet a fontos gondolatok között. Kapkodás nélkül fejezd be a mondataidat. Hagyj időt, hogy értékeljék, amit mondasz."],
    "pt-BR": ["3 - Desenvolva uma fala pausada", "Faça pausas entre os pontos importantes. Termine as frases sem pressa. Dê tempo para as pessoas apreciarem o que você diz."],
    "sr": ["3 - Razvij odmeren način govora", "Pravi pauze između važnih tačaka. Završavaj rečenice bez žurbe. Daj ljudima vremena da cene ono što govoriš."],
    "it": ["3 - Sviluppa un eloquio misurato", "Fai una pausa tra i punti importanti. Finisci le frasi senza fretta. Lascia alle persone il tempo di apprezzare ciò che dici."],
    "pl": ["3 - Wypracuj spokojny sposób mówienia", "Rób pauzy między ważnymi punktami. Kończ zdania bez pośpiechu. Daj ludziom czas, by docenili to, co mówisz."],
})

# Sa pub (Rhetoric) devient LA slide Bovary : son texte exact (« with Bovary »), une capture de Bovary, sa carte App Store refaite.
ecran5 = [572, 455, 366, 747]
mag5, eff5 = carte(78, 680, h=168)
ev5 = [ecran5, [78, 680, 462, 168]]
s5 = dict(app=True, blocs=blocs([T(290), C(429, 4, 515, 430)], ev5, chaine=False, max_bas=670), evite=ev5,
          effacer=[[564, 447, 382, 763]] + eff5, capture=capture("03_word-detail.jpg", ecran5), magasin=mag5, textes={
    "en": ["Get better at speaking in 30 days", "Practise speaking, improvisation, presenting and persuasion with Bovary."],
    "tr": ["30 günde daha iyi konuş", "Konuşmayı, doğaçlamayı, sunum yapmayı ve ikna etmeyi Bovary ile çalış."],
    "hu": ["Beszélj jobban 30 nap alatt", "Gyakorold a beszédet, az improvizációt, a prezentálást és a meggyőzést a Bovaryval."],
    "pt-BR": ["Fale melhor em 30 dias", "Pratique fala, improvisação, apresentações e persuasão com o Bovary."],
    "sr": ["Govori bolje za 30 dana", "Vežbaj govor, improvizaciju, prezentovanje i ubeđivanje uz Bovary."],
    "it": ["Parla meglio in 30 giorni", "Esercitati a parlare, improvvisare, presentare e persuadere con Bovary."],
    "pl": ["Mów lepiej w 30 dni", "Ćwicz mówienie, improwizację, prezentowanie i perswazję z Bovary."],
})

ev6 = [[352, 623, 620, 619]]
s6 = dict(blocs=blocs([T(295), C(386, 4, 677, 620)], ev6), evite=ev6, textes={
    "en": ["2 - Disagree gracefully", "“I understand your perspective, but\nI see it differently.” You can\nchallenge someone's reasoning\nwithout attacking their character."],
    "tr": ["2 - Zarafetle karşı çık", "“Bakış açını anlıyorum ama ben farklı görüyorum.” Birinin mantığına, karakterine saldırmadan itiraz edebilirsin."],
    "hu": ["2 - Ellenkezz elegánsan", "„Értem, amit mondasz, de én másképp látom.” Megkérdőjelezheted valaki érvelését anélkül, hogy a személyét támadnád."],
    "pt-BR": ["2 - Discorde com elegância", "“Entendo seu ponto de vista, mas vejo de outra forma.” Você pode questionar o raciocínio de alguém sem atacar o caráter da pessoa."],
    "sr": ["2 - Ne slaži se elegantno", "„Razumem tvoju perspektivu, ali ja to vidim drugačije.“ Možeš da osporiš nečije rezonovanje, a da ne napadaš njegov karakter."],
    "it": ["2 - Dissenti con eleganza", "“Capisco il tuo punto di vista, ma la vedo diversamente.” Puoi contestare il ragionamento di qualcuno senza attaccarne il carattere."],
    "pl": ["2 - Nie zgadzaj się z klasą", "„Rozumiem twój punkt widzenia, ale widzę to inaczej.” Możesz podważyć czyjeś rozumowanie, nie atakując jego charakteru."],
})

ev7 = [[251, 761, 721, 481]]
s7 = dict(blocs=blocs([T(295), C(388, 4, 746, 660)], ev7), evite=ev7, textes={
    "en": ["1 - Speak with warmth", "Authority doesn't require coldness. The\nability to be approachable while\nremaining assertive is an incredibly\nvaluable social skill."],
    "tr": ["1 - Sıcaklıkla konuş", "Otorite soğukluk gerektirmez. Kararlı kalırken ulaşılabilir olabilmek inanılmaz derecede değerli bir sosyal beceridir."],
    "hu": ["1 - Beszélj melegséggel", "A tekintélyhez nem kell ridegség. Határozottnak és mégis megközelíthetőnek lenni hihetetlenül értékes társas készség."],
    "pt-BR": ["1 - Fale com calor humano", "Autoridade não exige frieza. Ser acessível sem deixar de ser assertivo é uma habilidade social incrivelmente valiosa."],
    "sr": ["1 - Govori toplo", "Autoritet ne zahteva hladnoću. Biti pristupačan, a ostati odlučan, neverovatno je vredna društvena veština."],
    "it": ["1 - Parla con calore", "L’autorevolezza non richiede freddezza. Saper essere accessibili restando assertivi è un’abilità sociale preziosissima."],
    "pl": ["1 - Mów z ciepłem", "Autorytet nie wymaga chłodu. Umiejętność bycia przystępnym przy zachowaniu stanowczości to niezwykle cenna umiejętność społeczna."],
})

ecrire("fl-014", SON, 57800, "2026-12-11", "Ways to speak with elegance and authority, ranked",
       {"titre": "Return to Zero Beztebya (Slowed Reverb Instr.)", "url": "https://www.tiktok.com/music/return-to-zero-beztebya-slowed-reverb-instr-7293648114715592706"},
       "Remake de son post du 11/12 (58 k). Ses 7 slides gardées, ses textes réécrits ; sa slide 5 (pub Rhetoric) devient LA slide Bovary : son texte exact (« with Bovary »), une capture de Bovary (« word detail »), sa carte App Store refaite.",
       [s1, s2, s3, s4, s5, s6, s7], TITRES)
