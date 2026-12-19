# fl-010 : « The hardest speeches ever delivered in history, ranked » (@fluencytok, 12/12, 71 k).
from gabarit import T, C, blocs, couverture, carte, capture, ecrire

SON = "https://www.tiktok.com/@fluencytok/photo/7718467988814384406"
TITRES = {
    "en": "The hardest speeches ever\ndelivered in history, ranked",
    "tr": "Tarihte yapılmış en sert konuşmalar, sıralı",
    "hu": "A történelem legkeményebb beszédei, rangsorolva",
    "pt-BR": "Os discursos mais duros já feitos na história, ranqueados",
    "sr": "Najoštriji govori ikada održani u istoriji, rangirani",
    "it": "I discorsi più duri mai pronunciati nella storia, in classifica",
    "pl": "Najostrzejsze przemówienia w historii – ranking",
}

s1 = dict(blocs=[couverture(338, 229, 849, 486)], evite=[[216, 486, 648, 623]], textes={l: [t] for l, t in TITRES.items()})

ev2 = [[540, 645, 432, 597]]
s2 = dict(blocs=blocs([T(248, 2), C(396, 7, 505, 420), C(772, 3, 492, 420, gras=True)], ev2), evite=ev2, textes={
    "en": ["5 - Elizabeth I The Speech at\nTilbury, 1588", "With the Spanish\nArmada threatening\nEngland, Elizabeth stood\nbefore her troops and\naddressed the very thing\nher enemies considered\nher greatest weakness.", "“I have the heart and\nstomach of a King, and\na King of England too.”"],
    "tr": ["5 - I. Elizabeth, Tilbury Konuşması, 1588", "İspanyol Armadası İngiltere’yi tehdit ederken Elizabeth askerlerinin karşısına çıktı ve düşmanlarının en büyük zayıflığı saydığı şeyden söz etti.", "“Bende bir kralın yüreği ve cesareti var, hem de bir İngiltere kralının.”"],
    "hu": ["5 - I. Erzsébet tilburyi beszéde, 1588", "Miközben a spanyol Armada Angliát fenyegette, Erzsébet a csapatai elé állt, és arról beszélt, amit ellenségei a gyengeségének hittek.", "„Egy király szíve és bátorsága van bennem, Anglia királyáé.”"],
    "pt-BR": ["5 - Elizabeth I, o discurso de Tilbury, 1588", "Com a Armada Espanhola ameaçando a Inglaterra, Elizabeth se colocou diante das tropas e falou justamente do que os inimigos viam como sua maior fraqueza.", "“Tenho o coração e a coragem de um rei, e de um rei da Inglaterra.”"],
    "sr": ["5 - Elizabeta I, govor u Tilberiju, 1588", "Dok je španska Armada pretila Engleskoj, Elizabeta je stala pred trupe i govorila o onome što su neprijatelji videli kao njenu najveću slabost.", "„Imam srce i hrabrost kralja, i to kralja Engleske.“"],
    "it": ["5 - Elisabetta I, il discorso di Tilbury, 1588", "Con l’Invincibile Armada che minacciava l’Inghilterra, Elisabetta si presentò alle truppe e affrontò ciò che i nemici consideravano la sua più grande debolezza.", "“Ho il cuore e il coraggio di un re, e per di più di un re d’Inghilterra.”"],
    "pl": ["5 - Elżbieta I, mowa w Tilbury, 1588", "Gdy hiszpańska Armada zagrażała Anglii, Elżbieta stanęła przed wojskiem i odniosła się do tego, co wrogowie uważali za jej największą słabość.", "„Mam serce i odwagę króla, i to króla Anglii.”"],
})

ev3 = [[520, 748, 452, 494]]
s3 = dict(blocs=blocs([T(233, 2), C(394, 2, 823, 770, gras=True), C(535, 5, 829, 740, zh=189)], ev3), evite=ev3, effacer=[[98, 714, 230, 46]], textes={
    "en": ["4 - Winston Churchill We Shall Fight\non the Beaches, 1940", "“We shall fight on the beaches … we shall\nfight in the hills; we shall never surrender.”", "With France collapsing and Britain facing the\nprospect of invasion, Churchill stood before\nParliament. He promised resistance in every\ncorner of the country. Victory was still far\nfrom certain."],
    "tr": ["4 - Winston Churchill, Sahillerde Savaşacağız, 1940", "“Sahillerde savaşacağız… tepelerde savaşacağız; asla teslim olmayacağız.”", "Fransa çökerken ve İngiltere işgalle karşı karşıyayken Churchill Parlamento’nun önüne çıktı. Ülkenin her köşesinde direniş sözü verdi. Zafer hâlâ çok uzaktı."],
    "hu": ["4 - Winston Churchill, A partokon fogunk harcolni, 1940", "„A partokon fogunk harcolni… a dombokon fogunk harcolni; soha nem adjuk meg magunkat.”", "Franciaország összeomlott, Nagy-Britanniát invázió fenyegette. Churchill a parlament elé állt, és ellenállást ígért mindenütt. A győzelem messze volt."],
    "pt-BR": ["4 - Winston Churchill, Lutaremos nas praias, 1940", "“Lutaremos nas praias… lutaremos nas colinas; jamais nos renderemos.”", "Com a França em colapso e a Grã-Bretanha sob ameaça de invasão, Churchill foi ao Parlamento. Prometeu resistência em cada canto do país. A vitória ainda era incerta."],
    "sr": ["4 - Vinston Čerčil, Borićemo se na plažama, 1940", "„Borićemo se na plažama… borićemo se na brdima; nikada se nećemo predati.“", "Dok se Francuska raspadala, a Britaniji pretila invazija, Čerčil je stao pred parlament. Obećao je otpor u svakom kutku zemlje. Pobeda je bila daleko."],
    "it": ["4 - Winston Churchill, Combatteremo sulle spiagge, 1940", "“Combatteremo sulle spiagge… combatteremo sulle colline; non ci arrenderemo mai.”", "Con la Francia al collasso e l’invasione alle porte, Churchill parlò al Parlamento. Promise resistenza in ogni angolo del Paese. La vittoria era incerta."],
    "pl": ["4 - Winston Churchill, Będziemy walczyć na plażach, 1940", "„Będziemy walczyć na plażach… będziemy walczyć na wzgórzach; nigdy się nie poddamy.”", "Francja upadała, Wielkiej Brytanii groziła inwazja. Churchill stanął przed parlamentem i obiecał opór w każdym zakątku kraju. Do zwycięstwa było daleko."],
})

ev4 = [[354, 829, 618, 413]]
s4 = dict(blocs=blocs([T(269, 2), C(417, 3, 699, 700, gras=True), C(605, 4, 738, 670)], ev4), evite=ev4, textes={
    "en": ["3 - Malala Yousafzai United Nations\nAddress, 2013", "“They thought that the bullets would\nsilence us… And then, out of that\nsilence came, thousands of voices.”", "At 15, the Taliban shot her for\nadvocating girls' education.\nOn her 16th birthday, she stood before\nthe United Nations."],
    "tr": ["3 - Malala Yusufzay, Birleşmiş Milletler Konuşması, 2013", "“Kurşunların bizi susturacağını sandılar… Ama o sessizlikten binlerce ses yükseldi.”", "15 yaşında, kızların eğitimini savunduğu için Taliban tarafından vuruldu.\n16. doğum gününde Birleşmiş Milletler’in karşısındaydı."],
    "hu": ["3 - Malála Juszufzai ENSZ-beszéde, 2013", "„Azt hitték, a golyók elhallgattatnak minket… De a csendből ezernyi hang szólalt meg.”", "15 évesen a tálibok rálőttek, mert kiállt a lányok oktatásáért.\n16. születésnapján az ENSZ előtt beszélt."],
    "pt-BR": ["3 - Malala Yousafzai, discurso na ONU, 2013", "“Eles pensaram que as balas nos calariam… E então, daquele silêncio, vieram milhares de vozes.”", "Aos 15 anos, foi baleada pelo Talibã por defender a educação das meninas.\nNo seu 16º aniversário, discursou na ONU."],
    "sr": ["3 - Malala Jusafzai, govor u Ujedinjenim nacijama, 2013", "„Mislili su da će nas meci ućutkati… A onda se iz te tišine začulo hiljade glasova.“", "U 15. godini talibani su je ranili jer se zalagala za obrazovanje devojčica.\nNa svoj 16. rođendan stala je pred Ujedinjene nacije."],
    "it": ["3 - Malala Yousafzai, discorso alle Nazioni Unite, 2013", "“Pensavano che i proiettili ci avrebbero zittiti… E invece, da quel silenzio, sono nate migliaia di voci.”", "A 15 anni i talebani le spararono perché difendeva l’istruzione delle ragazze.\nAl suo 16° compleanno parlò alle Nazioni Unite."],
    "pl": ["3 - Malala Yousafzai, przemówienie w ONZ, 2013", "„Myśleli, że kule nas uciszą… A potem z tej ciszy wyrosły tysiące głosów.”", "W wieku 15 lat talibowie postrzelili ją za walkę o edukację dziewcząt.\nW swoje 16. urodziny przemówiła w ONZ."],
})

# Sa pub (Rhetoric) devient LA slide Bovary : son texte exact, une capture de Bovary, sa carte App Store refaite.
ecran5 = [590, 423, 382, 777]
mag5, eff5 = carte(108, 643)
ev5 = [ecran5, [108, 643, 462, 169]]
s5 = dict(app=True, blocs=blocs([T(324), C(451, 3, 542, 440)], ev5, chaine=False, max_bas=633), evite=ev5,
          effacer=[[582, 415, 398, 793]] + eff5, capture=capture("04_games.jpg", ecran5), magasin=mag5, textes={
    "en": ["Train your fluency like a muscle", "learn how to debate, think on your feet, and persuade people"],
    "tr": ["Akıcılığını bir kas gibi çalıştır", "tartışmayı, anında düşünmeyi ve insanları ikna etmeyi öğren"],
    "hu": ["Eddzd a beszédedet, mint egy izmot", "tanulj meg vitázni, gyorsan gondolkodni és meggyőzni az embereket"],
    "pt-BR": ["Treine sua fluência como um músculo", "aprenda a debater, a pensar rápido e a persuadir as pessoas"],
    "sr": ["Treniraj tečnost govora kao mišić", "nauči da debatuješ, brzo razmišljaš i ubeđuješ ljude"],
    "it": ["Allena la tua fluidità come un muscolo", "impara a dibattere, a pensare in fretta e a persuadere le persone"],
    "pl": ["Trenuj swoją płynność jak mięsień", "naucz się debatować, myśleć na bieżąco i przekonywać ludzi"],
})

ev6 = [[335, 765, 637, 477]]
s6 = dict(blocs=blocs([T(236, 2), C(381, 2, 712, 640, gras=True), C(522, 4, 727, 640)], ev6), evite=ev6, textes={
    "en": ["2 - Theodore Roosevelt Milwaukee\nCampaign Speech, 1912", "“It takes more than that to kill a Bull\nMoose.”", "Moments before delivering his speech,\nRoosevelt was shot in the chest.\nHe went on stage anyway. The bullet\nwas still inside him."],
    "tr": ["2 - Theodore Roosevelt, Milwaukee Seçim Konuşması, 1912", "“Bir Bull Moose’u öldürmek için bundan fazlası gerekir.”", "Konuşmasını yapmadan hemen önce Roosevelt göğsünden vuruldu.\nYine de sahneye çıktı. Kurşun hâlâ içindeydi."],
    "hu": ["2 - Theodore Roosevelt milwaukee-i kampánybeszéde, 1912", "„Ennél több kell ahhoz, hogy megöljenek egy Bull Moose-t.”", "Néhány perccel a beszéde előtt Roosevelt mellkasába golyót lőttek.\nMégis színpadra lépett. A golyó még benne volt."],
    "pt-BR": ["2 - Theodore Roosevelt, discurso de campanha em Milwaukee, 1912", "“É preciso mais do que isso para matar um Bull Moose.”", "Momentos antes do discurso, Roosevelt levou um tiro no peito.\nMesmo assim, subiu ao palco. A bala ainda estava dentro dele."],
    "sr": ["2 - Teodor Ruzvelt, predizborni govor u Milvokiju, 1912", "„Potrebno je više od toga da se ubije jedan Bull Moose.“", "Neposredno pred govor Ruzvelt je pogođen metkom u grudi.\nIpak je izašao na binu. Metak je i dalje bio u njemu."],
    "it": ["2 - Theodore Roosevelt, discorso elettorale a Milwaukee, 1912", "“Ci vuole ben altro per uccidere un Bull Moose.”", "Poco prima del discorso, Roosevelt fu colpito al petto da un proiettile.\nSalì comunque sul palco. Il proiettile era ancora dentro di lui."],
    "pl": ["2 - Theodore Roosevelt, przemówienie wyborcze w Milwaukee, 1912", "„Trzeba czegoś więcej, żeby zabić Bull Moose’a.”", "Chwilę przed przemówieniem Roosevelt został postrzelony w klatkę piersiową.\nMimo to wyszedł na scenę. Kula wciąż tkwiła w jego ciele."],
})

ev7 = [[232, 825, 740, 417]]
s7 = dict(blocs=blocs([T(294, 2), C(442, 2, 764, 680, gras=True), C(583, 3, 748, 660)], ev7), evite=ev7, textes={
    "en": ["1 - Martin Luther King Jr. I've Been to the\nMountaintop, 1968", "“I've seen the Promised Land. I may not\nget there with you.”", "Speaking in Memphis, King reflected on\nhis own mortality. He was assassinated\nthe following day."],
    "tr": ["1 - Martin Luther King Jr., Dağın Zirvesine Çıktım, 1968", "“Vaat edilmiş toprakları gördüm. Oraya sizinle birlikte varamayabilirim.”", "Memphis’teki konuşmasında King kendi ölümlülüğü üzerine düşündü. Ertesi gün suikaste kurban gitti."],
    "hu": ["1 - Martin Luther King Jr. - Jártam a hegytetőn, 1968", "„Láttam az Ígéret Földjét. Lehet, hogy nem jutok el oda veletek.”", "Memphisben King a saját halandóságáról beszélt. Másnap meggyilkolták."],
    "pt-BR": ["1 - Martin Luther King Jr., Estive no topo da montanha, 1968", "“Eu vi a Terra Prometida. Talvez eu não chegue lá com vocês.”", "Em Memphis, King refletiu sobre a própria mortalidade. Foi assassinado no dia seguinte."],
    "sr": ["1 - Martin Luter King mlađi, Bio sam na vrhu planine, 1968", "„Video sam Obećanu zemlju. Možda neću stići tamo s vama.“", "U Memfisu je King govorio o sopstvenoj smrtnosti. Ubijen je sledećeg dana."],
    "it": ["1 - Martin Luther King Jr., Sono stato sulla cima della montagna, 1968", "“Ho visto la Terra Promessa. Forse non ci arriverò con voi.”", "A Memphis, King rifletté sulla propria mortalità. Fu assassinato il giorno dopo."],
    "pl": ["1 - Martin Luther King Jr., Byłem na szczycie góry, 1968", "„Widziałem Ziemię Obiecaną. Może nie dotrę tam razem z wami.”", "W Memphis King rozważał własną śmiertelność. Następnego dnia został zamordowany."],
})

ecrire("fl-010", SON, 71100, "2026-12-12", "The hardest speeches ever delivered in history, ranked",
       {"titre": "original sound - 𝐒𝐚𝐛𝐚 ☦︎", "url": "https://www.tiktok.com/music/original-sound-7531850669838322449"},
       "Remake de son post du 12/12 (71 k). Ses 7 slides gardées, ses textes réécrits (ses coquilles « YousafzaiUnited » et le guillemet manquant de Malala corrigés) ; sa slide 5 (pub Rhetoric) devient LA slide Bovary : son texte exact, une capture de Bovary (« games », l'écran seul, dans la langue), sa carte App Store refaite.",
       [s1, s2, s3, s4, s5, s6, s7], TITRES)
