import json,os
P="7629869111824125206"; URL=f"https://www.tiktok.com/@coolgirllegacy/photo/{P}"
L=["en","hu","sr","it","ro","pt-BR","tr"]
T={
"en":["how to become\ndangerously overeducated",
("Journal to understand yourself better","Writing things down helps you notice your patterns, biases and triggers. Over time, journalling creates clarity around how you think and why you act the way you do, which leads to better decisions."),
("Learn the stories behind great art","Every painting holds history, psychology and culture in one image. See one masterpiece a day with an app like Artura and you’ll start spotting references everywhere."),
("Listen to podcasts during low-effort tasks","Be selective about what you watch, read, and scroll. Prioritize depth over noise, long-form over soundbites, and learning over constant entertainment. What you consume daily becomes how you think."),
("Study psychology and human behaviour","Understanding how people think, react and make decisions gives you an edge in every area of life. It helps with communication, boundaries, leadership and spotting patterns instead of taking things personally.")],
"hu":["hogyan legyél\nveszélyesen művelt",
("Írj naplót, hogy jobban megértsd önmagad","Ha leírod a dolgokat, észreveszed a mintáidat, az előítéleteidet és a kiváltó okaidat. Idővel a naplóírás tisztábbá teszi, hogyan gondolkodsz és miért cselekszel úgy, ahogy, és ez jobb döntésekhez vezet."),
("Ismerd meg a nagy műalkotások történetét","Minden festmény egyetlen képben sűríti a történelmet, a pszichológiát és a kultúrát. Nézz meg naponta egy remekművet egy olyan appal, mint az Artura, és mindenhol észreveszed az utalásokat."),
("Hallgass podcastokat könnyű teendők közben","Válogasd meg, mit nézel, olvasol és görgetsz. A mélység legyen fontosabb a zajnál, a hosszú tartalom a rövid idézeteknél, a tanulás az állandó szórakozásnál. Amit naponta fogyasztasz, abból lesz a gondolkodásod."),
("Tanulj pszichológiát és emberi viselkedést","Ha érted, hogyan gondolkodnak, reagálnak és döntenek az emberek, az az élet minden területén előnyt ad. Segít a kommunikációban, a határaidban, a vezetésben, és abban, hogy mintákat láss, ahelyett hogy mindent magadra vennél.")],
"sr":["kako da postaneš\nopasno obrazovana",
("Piši dnevnik da bolje razumeš sebe","Kad zapisuješ stvari, primećuješ svoje obrasce, predrasude i okidače. Vremenom ti dnevnik razjasni kako razmišljaš i zašto se ponašaš kako se ponašaš, a to vodi boljim odlukama."),
("Upoznaj priče iza velike umetnosti","Svako umetničko delo nosi istoriju, psihologiju i kulturu u jednoj slici. Gledaj jedno remek-delo dnevno uz aplikaciju kao što je Artura i počećeš da prepoznaješ reference svuda."),
("Slušaj podkaste dok radiš lake poslove","Biraj šta gledaš, čitaš i skroluješ. Neka dubina bude ispred buke, duži sadržaj ispred kratkih isečaka, a učenje ispred stalne zabave. Ono što svakodnevno konzumiraš postaje način na koji razmišljaš."),
("Proučavaj psihologiju i ljudsko ponašanje","Kad razumeš kako ljudi razmišljaju, reaguju i donose odluke, imaš prednost u svakoj oblasti života. To pomaže u komunikaciji, postavljanju granica, vođenju i prepoznavanju obrazaca umesto da sve shvataš lično.")],
"it":["come diventare\npericolosamente colta",
("Scrivi un diario per capirti meglio","Mettere le cose per iscritto ti aiuta a notare i tuoi schemi, pregiudizi e fattori scatenanti. Col tempo, il diario ti chiarisce come pensi e perché agisci in un certo modo, e questo porta a decisioni migliori."),
("Scopri le storie dietro la grande arte","Ogni dipinto racchiude storia, psicologia e cultura in un’unica immagine. Guarda un capolavoro al giorno con un’app come Artura e inizierai a cogliere riferimenti ovunque."),
("Ascolta podcast mentre fai cose semplici","Scegli con cura cosa guardi, leggi e scorri. Preferisci la profondità al rumore, i contenuti lunghi alle frasi a effetto e l’imparare all’intrattenimento continuo. Quello che consumi ogni giorno diventa il tuo modo di pensare."),
("Studia la psicologia e il comportamento umano","Capire come le persone pensano, reagiscono e prendono decisioni ti dà un vantaggio in ogni ambito della vita. Aiuta con la comunicazione, i confini, la leadership e a riconoscere gli schemi invece di prendere tutto sul personale.")],
"ro":["cum să devii\npericulos de educată",
("Ține un jurnal ca să te înțelegi mai bine","Când scrii lucrurile, îți observi tiparele, prejudecățile și declanșatorii. Cu timpul, jurnalul îți limpezește felul în care gândești și de ce te porți așa cum o faci, iar asta duce la decizii mai bune."),
("Află poveștile din spatele marii arte","Fiecare tablou adună istorie, psihologie și cultură într-o singură imagine. Vezi o capodoperă pe zi cu o aplicație ca Artura și vei începe să recunoști referințe peste tot."),
("Ascultă podcasturi când faci lucruri simple","Alege atent ce privești, citești și derulezi. Pune profunzimea înaintea zgomotului, conținutul lung înaintea frazelor scurte și învățatul înaintea distracției continue. Ce consumi zilnic devine felul în care gândești."),
("Studiază psihologia și comportamentul uman","Să înțelegi cum gândesc, reacționează și decid oamenii îți dă un avantaj în fiecare domeniu al vieții. Te ajută la comunicare, limite, leadership și să vezi tipare în loc să iei totul personal.")],
"pt-BR":["como se tornar\nperigosamente culta",
("Escreva um diário para se entender melhor","Escrever as coisas ajuda você a perceber seus padrões, vieses e gatilhos. Com o tempo, o diário traz clareza sobre como você pensa e por que age do jeito que age, o que leva a decisões melhores."),
("Conheça as histórias por trás da grande arte","Cada quadro reúne história, psicologia e cultura em uma única imagem. Veja uma obra-prima por dia com um app como o Artura e você vai começar a notar referências em todo lugar."),
("Ouça podcasts durante tarefas leves","Seja seletiva com o que você assiste, lê e rola. Priorize profundidade em vez de ruído, conteúdo longo em vez de frases soltas e aprendizado em vez de entretenimento constante. O que você consome todo dia vira o seu jeito de pensar."),
("Estude psicologia e comportamento humano","Entender como as pessoas pensam, reagem e tomam decisões te dá vantagem em todas as áreas da vida. Ajuda na comunicação, nos limites, na liderança e a enxergar padrões em vez de levar tudo para o lado pessoal.")],
"tr":["tehlikeli derecede\nkültürlü olmanın yolları",
("Kendini daha iyi anlamak için günlük tut","Bir şeyleri yazmak; kalıplarını, önyargılarını ve tetikleyicilerini fark etmeni sağlar. Zamanla günlük tutmak nasıl düşündüğünü ve neden öyle davrandığını netleştirir, bu da daha iyi kararlara götürür."),
("Büyük sanatın arkasındaki hikâyeleri öğren","Her tablo tek bir görüntüde tarih, psikoloji ve kültür taşır. Artura gibi bir uygulamayla her gün bir başyapıt gör, göndermeleri her yerde fark etmeye başlarsın."),
("Basit işler yaparken podcast dinle","Ne izlediğini, okuduğunu ve kaydırdığını seç. Gürültü yerine derinliği, kısa alıntılar yerine uzun içerikleri, sürekli eğlence yerine öğrenmeyi seç. Her gün tükettiğin şey, düşünme biçimin olur."),
("Psikoloji ve insan davranışı çalış","İnsanların nasıl düşündüğünü, tepki verdiğini ve karar aldığını anlamak hayatın her alanında sana avantaj sağlar. İletişimde, sınır koymada, liderlikte ve her şeyi kişisel algılamak yerine kalıpları görmede yardımcı olur.")]}
LEG={"en":"how to become dangerously overeducated 📚\n\n#itgirl #welleducated #selfimprovement #psychology #coolgirl",
"hu":"hogyan legyél veszélyesen művelt 📚\n\n#itgirl #műveltség #önfejlesztés #pszichológia #tudás",
"sr":"kako da postaneš opasno obrazovana 📚\n\n#itgirl #obrazovanje #samorazvoj #psihologija #znanje",
"it":"come diventare pericolosamente colta 📚\n\n#itgirl #cultura #crescitapersonale #psicologia #conoscenza",
"ro":"cum să devii periculos de educată 📚\n\n#itgirl #cultura #dezvoltarepersonala #psihologie #cunoastere",
"pt-BR":"como se tornar perigosamente culta 📚\n\n#itgirl #cultura #autodesenvolvimento #psicologia #conhecimento",
"tr":"tehlikeli derecede kültürlü olmanın yolları 📚\n\n#itgirl #kültür #kişiselgelişim #psikoloji #bilgi"}
# ses blocs : titre (haut, bas, centre x), paragraphe (haut, bas, centre x)
B={2:((555,689,558),(701,852,565)),3:((538,663,555),(674,862,557)),4:((512,616,540),(643,827,540)),5:((544,653,552),(690,880,543))}
MASK={1:[[285,637,526,89],[85,734,908,108]],
 2:[[180,547,756,150],[143,693,844,167]],
 3:[[180,530,760,141],[134,666,847,204]],
 4:[[93,504,894,120],[119,635,841,200]],
 5:[[211,536,683,125],[110,682,860,206]]}
FLOU={4:[[160,840,110,250],[440,880,80,220],[640,1180,440,140]],5:[[110,1170,180,110]]}
slides=[]
for n in range(1,6):
    zs=[dict(id=f"m{i}",type="masque",box=b,seuil=(200 if (n,i)==(5,1) else 245)) for i,b in enumerate(MASK[n])]
    for j,b in enumerate(FLOU.get(n,[])): zs.append(dict(id=f"f{j}",type="flou",box=b))
    if n==1:
        zs.append(dict(id="t",type="titre",police="caslon",efface="rien",box=[20,630,1040,215],taille=92,pas=1.05,largeur=1000))
    else:
        (t0,t1,tc),(p0,p1,pc)=B[n]
        W=2*min(tc,1080-tc)-8
        zs.append(dict(id="t",type="titre",police="spartan",efface="rien",box=[round(tc-W/2),t0-6,W,t1-t0+12],taille=74,pas=0.95,largeur=760))
        W2=2*min(pc,1080-pc)-8; h=p1-p0+24
        zs.append(dict(id="p",type="legende",police="nunito",efface="rien",box=[round(pc-W2/2),round((p0+p1)/2-h/2),W2,h],taille=33,pas=1.2,largeur=840))
    if n==3: zs.append(dict(id="logo",type="artura",box=[502,915,110,110]))
    s={"image":f"images/source/{P}/{n}.jpg","zones":zs}
    for l in L: s[l]={"t":T[l][0]} if n==1 else {"t":T[l][n-1][0],"p":T[l][n-1][1]}
    f=f"images/fond/{P}/{n}.jpg"
    if os.path.exists(f): s["fond"]=f
    slides.append(s)
post={"id":"cg-014","format":"remake",
"source":{"url":URL,"vues":25900,"publie_le":"2026-04-17","accroche":"how to become dangerously overeducated"},
"titre":{l:T[l][0].replace("\n"," ") for l in L},"legendes":LEG,
"musique":{"titre":"siren sounds","url":"https://www.tiktok.com/music/siren-sounds-7617505515154049799"},
"notes":"Remake d'un post prouvé (25,9 k) : « how to become dangerously overeducated » (17/04, 5 slides : sa couverture au musée, puis quatre habitudes en titre et paragraphe sur deux photos) refait SANS IA : ses photos au pixel près, ses textes retirés par `npm run fond` (FSR d'OpenCV, seuil 245 : seulement son blanc, pas les pages claires dessous) et réécrits dans ses polices (Libre Caslon Condensed, League Spartan Bold, Nunito ExtraBold : ajoutées à l'atelier, OFL) dans les 7 langues. Slide 3 (au milieu) : son « Ask why and question assumptions » devient le conseil Artura (« See one masterpiece a day with an app like Artura »), le LOGO dessous ; jamais une capture. Pixellisés : les étiquettes de vin et le titre de la vidéo sur la tablette (slide 4), le logo d'une tablette (slide 5).",
"images":{f"images/source/{P}/{n}.jpg":{"source":"sa slide","url":URL,"slide":n} for n in range(1,6)},
"slides":slides}
json.dump(post,open("posts/cg-014.json","w"),ensure_ascii=False,indent=1); print("ok")
