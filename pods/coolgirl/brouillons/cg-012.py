import json
P="7611976251938573590"; URL=f"https://www.tiktok.com/@coolgirllegacy/photo/{P}"
L=["en","hu","sr","it","ro","pt-BR","tr"]
TIT={"en":"26 things to start in january\nso you don’t waste the rest of the year",
"hu":"26 dolog, amit januárban kezdj el,\nhogy ne pazarold el az év többi részét",
"sr":"26 stvari koje treba da počneš u januaru\nda ne protraćiš ostatak godine",
"it":"26 cose da iniziare a gennaio\nper non sprecare il resto dell’anno",
"ro":"26 lucruri de început în ianuarie\nca să nu irosești restul anului",
"pt-BR":"26 coisas para começar em janeiro\npara não desperdiçar o resto do ano",
"tr":"yılın geri kalanını boşa harcamamak için\nocakta başlaman gereken 26 şey"}
I={
"en":["wake up early","start weekly journaling","learn a new language","start lifting weights","take a solo trip","start skincare + haircare routines","write letters to your future self","start walking 8–10k steps daily","create a capsule wardrobe","start a fitness routine","learn one masterpiece a day with an app like Artura","read 15 books","start investing, even small amounts","build multiple income streams","take a dance class","master meditation","fix your posture","master small talk","learn chess or strategy games","build a morning routine","spend more time with family","cook something for your parents","host a dinner for friends","upgrade your daily environment","decorate your apartment","finally chase the dream you keep delaying"],
"hu":["kelj korán","kezdj heti naplót írni","tanulj új nyelvet","kezdj el súlyzózni","utazz egyedül","alakíts ki bőr- és hajápolási rutint","írj leveleket a jövőbeli önmagadnak","tegyél meg napi 8–10 ezer lépést","állíts össze kapszularuhatárat","kezdj el rendszeresen edzeni","ismerj meg napi egy remekművet egy olyan appal, mint az Artura","olvass el 15 könyvet","kezdj el befektetni, akár kis összegekkel","építs ki több bevételi forrást","járj táncórára","sajátítsd el a meditációt","javíts a testtartásodon","tanuld meg a könnyed csevegést","tanulj sakkot vagy stratégiai játékokat","alakíts ki reggeli rutint","tölts több időt a családoddal","főzz valamit a szüleidnek","rendezz vacsorát a barátaidnak","tedd szebbé a mindennapi környezetedet","rendezd be a lakásodat","végre vágj bele az álmodba, amit folyton halogatsz"],
"sr":["ustaj rano","počni da pišeš dnevnik svake nedelje","nauči novi jezik","počni da dižeš tegove","otputuj sama","uvedi rutinu nege kože i kose","piši pisma sebi u budućnosti","hodaj 8–10 hiljada koraka dnevno","napravi kapsulnu garderobu","uvedi rutinu vežbanja","upoznaj jedno remek-delo dnevno uz aplikaciju kao što je Artura","pročitaj 15 knjiga","počni da investiraš, makar i male iznose","izgradi više izvora prihoda","upiši časove plesa","savladaj meditaciju","ispravi držanje","nauči da vodiš lak razgovor","nauči šah ili strateške igre","uvedi jutarnju rutinu","provodi više vremena sa porodicom","skuvaj nešto roditeljima","organizuj večeru za prijatelje","unapredi svoj svakodnevni prostor","uredi svoj stan","konačno kreni za snom koji stalno odlažeš"],
"it":["svegliati presto","inizia a scrivere un diario ogni settimana","impara una nuova lingua","inizia ad allenarti con i pesi","fai un viaggio da sola","inizia una routine per pelle e capelli","scrivi lettere al tuo io futuro","cammina 8–10 mila passi al giorno","crea un guardaroba capsula","inizia una routine di allenamento","scopri un capolavoro al giorno con un’app come Artura","leggi 15 libri","inizia a investire, anche piccole somme","crea più fonti di reddito","segui un corso di danza","impara a meditare","correggi la postura","impara l’arte della conversazione leggera","impara gli scacchi o i giochi di strategia","crea una routine mattutina","passa più tempo con la famiglia","cucina qualcosa per i tuoi genitori","organizza una cena per gli amici","migliora l’ambiente in cui vivi ogni giorno","arreda il tuo appartamento","insegui finalmente il sogno che continui a rimandare"],
"ro":["trezește-te devreme","începe un jurnal săptămânal","învață o limbă nouă","începe să ridici greutăți","fă o călătorie singură","începe o rutină de îngrijire a pielii și a părului","scrie scrisori viitoarei tale versiuni","fă 8–10 mii de pași pe zi","creează-ți o garderobă capsulă","începe o rutină de fitness","descoperă o capodoperă pe zi cu o aplicație ca Artura","citește 15 cărți","începe să investești, chiar și sume mici","construiește mai multe surse de venit","mergi la un curs de dans","învață să meditezi","corectează-ți postura","învață arta conversațiilor ușoare","învață șah sau jocuri de strategie","creează-ți o rutină de dimineață","petrece mai mult timp cu familia","gătește ceva pentru părinții tăi","organizează o cină pentru prieteni","îmbunătățește-ți mediul de zi cu zi","decorează-ți apartamentul","urmează-ți în sfârșit visul pe care tot îl amâni"],
"pt-BR":["acorde cedo","comece um diário semanal","aprenda um idioma novo","comece a fazer musculação","faça uma viagem sozinha","comece uma rotina de skincare e cabelo","escreva cartas para o seu eu do futuro","ande 8–10 mil passos por dia","monte um guarda-roupa cápsula","comece uma rotina de exercícios","conheça uma obra-prima por dia com um app como o Artura","leia 15 livros","comece a investir, mesmo que pouco","crie várias fontes de renda","faça aulas de dança","aprenda a meditar","corrija sua postura","domine a arte de puxar conversa","aprenda xadrez ou jogos de estratégia","crie uma rotina matinal","passe mais tempo com a família","cozinhe algo para os seus pais","receba amigos para um jantar","melhore o ambiente do seu dia a dia","decore seu apartamento","finalmente corra atrás do sonho que você vive adiando"],
"tr":["erken kalk","haftalık günlük tutmaya başla","yeni bir dil öğren","ağırlık çalışmaya başla","tek başına bir yolculuğa çık","cilt ve saç bakım rutini oluştur","gelecekteki kendine mektuplar yaz","günde 8–10 bin adım at","kapsül bir gardırop oluştur","bir spor rutini edin","Artura gibi bir uygulamayla her gün bir başyapıt öğren","15 kitap oku","küçük miktarlarla da olsa yatırım yapmaya başla","birden fazla gelir kaynağı kur","dans dersine yazıl","meditasyonu öğren","duruşunu düzelt","sohbet etme sanatında ustalaş","satranç ya da strateji oyunları öğren","bir sabah rutini oluştur","ailenle daha çok vakit geçir","annenle babana bir şey pişir","arkadaşların için bir akşam yemeği ver","günlük çevreni güzelleştir","evini dekore et","sonunda hep ertelediğin hayalin peşine düş"]}
LEG={"en":"start these in january and thank yourself by december ✨\n\n#newyear #selfimprovement #itgirl #glowup #coolgirl",
"hu":"kezdd el ezeket januárban, és decemberben hálás leszel magadnak ✨\n\n#újév #önfejlesztés #itgirl #glowup #motiváció",
"sr":"počni ovo u januaru i u decembru ćeš sebi biti zahvalna ✨\n\n#novagodina #samorazvoj #itgirl #glowup #motivacija",
"it":"inizia queste cose a gennaio e a dicembre ti ringrazierai ✨\n\n#annonuovo #crescitapersonale #itgirl #glowup #motivazione",
"ro":"începe-le în ianuarie și în decembrie îți vei mulțumi ✨\n\n#anulnou #dezvoltarepersonala #itgirl #glowup #motivatie",
"pt-BR":"comece em janeiro e agradeça a si mesma em dezembro ✨\n\n#anonovo #autodesenvolvimento #itgirl #glowup #motivacao",
"tr":"bunlara ocakta başla, aralıkta kendine teşekkür edeceksin ✨\n\n#yeniyıl #kişiselgelişim #itgirl #glowup #motivasyon"}
M=json.load(open("/tmp/claude-0/s/112484297676/scratchpad/m12.json")) if False else None
# ses légendes (x, y, l, h) mesurées sur ses slides : [haut, bas]
C={2:[[402,444,277,39],[310,974,461,39]],3:[[325,323,421,39],[341,974,388,39]],4:[[391,394,297,38],[209,970,662,30]],
   5:[[230,347,622,39],[237,1022,607,39]],6:[[273,347,524,39],[288,998,431,30]],7:[[292,340,490,44],[405,1023,317,47]],
   8:[[245,343,589,43],[239,998,604,39]],9:[[361,347,358,30],[351,998,368,30]],10:[[377,419,315,39],[369,998,344,30]],
   11:[[246,371,589,39],[301,998,469,38]],12:[[249,347,573,39],[215,998,650,39]],13:[[290,388,490,49],[216,949,637,38]],
   14:[[284,300,502,38],[109,1022,839,39]]}
FLOU={4:[[650,700,125,300],[0,1060,105,125],[425,690,125,240]],8:[[0,740,500,610]]}
slides=[]
s={"image":f"images/source/{P}/1.jpg","zones":[
  dict(id="m1",type="masque",box=[180,604,710,68]),dict(id="m2",type="masque",box=[45,684,990,74]),
  dict(id="t",type="titre",gras=True,efface="rien",box=[20,600,1040,170],taille=54,pas=1.48,largeur=1000)]}
for l in L: s[l]={"t":TIT[l]}
slides.append(s)
k=0
for n in range(2,15):
    zs=[]
    for j,(x,y,w,h) in enumerate(C[n]): zs.append(dict(id=f"m{j}",type="masque",box=[x-10,y-8,w+20,h+16]))
    for j,b in enumerate(FLOU.get(n,[])): zs.append(dict(id=f"f{j}",type="flou",box=b))
    for j,(x,y,w,h) in enumerate(C[n]):
        cy=y+h/2 + (4 if h<35 else 0)
        zs.append(dict(id="ab"[j],type="legende",efface="rien",box=[40,round(cy-65),1000,130],taille=36,pas=1.36,largeur=(680 if (n,j)==(7,0) else 900)))
    if n==4: zs.insert(0,dict(id="img",type="image",src="images/banque/soins.jpg",box=[0,675,1080,675]))
    if n==7: zs.append(dict(id="logo",type="artura",box=[485,430,110,110]))
    s={"image":f"images/source/{P}/{n}.jpg","zones":zs}
    for l in L: s[l]={"a":I[l][k],"b":I[l][k+1]}
    k+=2; slides.append(s)
imgs={f"images/source/{P}/{n}.jpg":{"source":"sa slide","url":URL,"slide":n} for n in range(1,15)}
imgs["images/banque/soins.jpg"]={"banque":"0e14e78f-c81b-4298-a0a3-d3b5f39355a4"}
post={"id":"cg-012","format":"remake",
"source":{"url":URL,"vues":70900,"publie_le":"2026-02-28","accroche":"26 things to start in march so you don’t waste the rest of the year"},
"titre":{l:TIT[l].replace("\n"," ") for l in L},"legendes":LEG,
"musique":{"titre":"Indecision","url":"https://www.tiktok.com/music/indecision-7387653745814177809"},
"notes":"Remake d'un post prouvé (70,9 k) : « 26 things to start in march so you don’t waste the rest of the year » (28/02, 14 slides : la couverture et 13 slides de deux photos légendées), son mois passé à janvier (livré en décembre), refait SANS IA : ses photos au pixel près, ses légendes retirées par `npm run fond` (FSR d'OpenCV) et réécrites (Playfair Display Bold, Open Sans Bold) dans les 7 langues. Slide 7 (au milieu) : sa légende « start an online business » (une femme devant un écran qui montre un tableau) devient le conseil Artura (« learn one masterpiece a day with an app like Artura »), le LOGO dessous ; jamais une capture. Slide 4 : sa photo de soins (Garnier, La Roche-Posay et d'autres marques lisibles) remplacée par une photo de la banque (0e14e78f), deux marques encore pixellisées ; slide 8 : l'écran de la tablette (un profil) pixellisé ; « £50 » devenu « even small amounts ».",
"images":imgs,"slides":slides}
for i,sl in enumerate(slides): sl["fond"]=f"images/fond/{P}/{i+1}.jpg"
json.dump(post,open("posts/cg-012.json","w"),ensure_ascii=False,indent=1); print("ok")
