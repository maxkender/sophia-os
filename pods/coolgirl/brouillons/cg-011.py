import json
P="7627392412041760022"; URL=f"https://www.tiktok.com/@coolgirllegacy/photo/{P}"
L=["en","hu","sr","it","ro","pt-BR","tr"]
N=[1,2,3,4,5,6,7,8,9,11]   # sa slide 10 (marques partout : yaourts, eaux, sac) laissée
T={
"en":["solo date ideas for\nmysterious women",
 ("solo museum","Walk at your own pace, linger where you want, leave when you feel ready"),
 ("solo café date","Order something comforting, sit by the window, and enjoy your own company"),
 ("solo movie night","Watch what you actually like, no compromising, no talking"),
 ("solo bookstore visit","Pick up random books, read first pages, and buy something you like"),
 ("solo long walk","No destination, no pressure, just you and your thoughts"),
 ("solo gallery hopping","Wander from room to room and learn the story behind each painting with an app like Artura"),
 ("solo journaling session","Sit somewhere quiet and write whatever comes to mind"),
 ("solo spa evening at home","Take a long bath, light candles, and slow everything down"),
 ("solo sunset watch","Sit still, no phone, and just let the moment pass slowly")],
"hu":["egyszemélyes randiötletek\ntitokzatos nőknek",
 ("egyedül a múzeumban","Haladj a saját tempódban, időzz, ahol szeretnél, és indulj, amikor készen állsz"),
 ("egyedül egy kávézóban","Rendelj valami megnyugtatót, ülj az ablak mellé, és élvezd a saját társaságodat"),
 ("egyszemélyes filmest","Azt nézd, amit tényleg szeretsz, kompromisszumok és beszélgetés nélkül"),
 ("egyedül a könyvesboltban","Vegyél le találomra könyveket, olvasd el az első oldalakat, és vedd meg, ami tetszik"),
 ("hosszú séta egyedül","Nincs úti cél, nincs nyomás, csak te és a gondolataid"),
 ("galériázás egyedül","Barangolj teremről teremre, és ismerd meg minden festmény történetét egy olyan appal, mint az Artura"),
 ("naplóírás egyedül","Ülj le valahol csendben, és írd le, ami eszedbe jut"),
 ("egyszemélyes spa-este otthon","Vegyél egy hosszú fürdőt, gyújts gyertyát, és lassíts le mindent"),
 ("naplemente egyedül","Ülj csendben, telefon nélkül, és hagyd, hogy a pillanat lassan elmúljon")],
"sr":["ideje za solo izlaske\nza misteriozne žene",
 ("sama u muzeju","Šetaj svojim tempom, zadrži se gde želiš, idi kad budeš spremna"),
 ("sama u kafiću","Naruči nešto što te greje, sedi pored prozora i uživaj u svom društvu"),
 ("filmsko veče za jednu","Gledaj ono što stvarno voliš, bez kompromisa, bez pričanja"),
 ("sama u knjižari","Uzimaj nasumične knjige, pročitaj prve stranice i kupi nešto što ti se dopada"),
 ("duga šetnja u samoći","Bez cilja, bez pritiska, samo ti i tvoje misli"),
 ("obilazak galerija u samoći","Lutaj iz sale u salu i saznaj priču iza svake slike uz aplikaciju kao što je Artura"),
 ("pisanje dnevnika u samoći","Sedi negde u tišini i piši šta god ti padne na pamet"),
 ("spa veče kod kuće za jednu","Okupaj se na duže, upali sveće i uspori sve"),
 ("zalazak sunca u samoći","Sedi mirno, bez telefona, i pusti da trenutak polako prođe")],
"it":["idee per uscire da sola\nper donne misteriose",
 ("museo da sola","Cammina al tuo ritmo, fermati dove vuoi, vai via quando ti senti pronta"),
 ("caffè da sola","Ordina qualcosa di confortante, siediti vicino alla finestra e goditi la tua compagnia"),
 ("serata film da sola","Guarda quello che ti piace davvero, senza compromessi, senza chiacchiere"),
 ("libreria da sola","Prendi libri a caso, leggi le prime pagine e compra qualcosa che ti piace"),
 ("lunga passeggiata da sola","Nessuna meta, nessuna pressione, solo tu e i tuoi pensieri"),
 ("giro per gallerie da sola","Passa da una sala all’altra e scopri la storia dietro ogni quadro con un’app come Artura"),
 ("diario da sola","Siediti in un posto tranquillo e scrivi qualunque cosa ti venga in mente"),
 ("serata spa a casa da sola","Fai un lungo bagno, accendi le candele e rallenta tutto"),
 ("tramonto da sola","Stai ferma, senza telefono, e lascia che il momento passi piano")],
"ro":["idei de întâlniri cu tine\npentru femei misterioase",
 ("muzeu de una singură","Mergi în ritmul tău, zăbovește unde vrei, pleacă atunci când te simți pregătită"),
 ("cafenea de una singură","Comandă ceva reconfortant, stai lângă fereastră și bucură-te de propria companie"),
 ("seară de film de una singură","Uită-te la ce îți place cu adevărat, fără compromisuri, fără vorbă"),
 ("librărie de una singură","Ia cărți la întâmplare, citește primele pagini și cumpără ceva ce îți place"),
 ("plimbare lungă de una singură","Fără destinație, fără presiune, doar tu și gândurile tale"),
 ("prin galerii de una singură","Treci din sală în sală și află povestea din spatele fiecărui tablou cu o aplicație ca Artura"),
 ("jurnal de una singură","Stai undeva în liniște și scrie orice îți trece prin minte"),
 ("spa acasă, de una singură","Fă o baie lungă, aprinde lumânări și încetinește totul"),
 ("apus de una singură","Stai liniștită, fără telefon, și lasă momentul să treacă încet")],
"pt-BR":["ideias de date sozinha\npara mulheres misteriosas",
 ("museu sozinha","Ande no seu ritmo, fique onde quiser, vá embora quando se sentir pronta"),
 ("café sozinha","Peça algo reconfortante, sente perto da janela e aproveite a sua própria companhia"),
 ("noite de cinema sozinha","Assista ao que você realmente gosta, sem concessões, sem conversa"),
 ("livraria sozinha","Pegue livros aleatórios, leia as primeiras páginas e compre algo de que goste"),
 ("caminhada longa sozinha","Sem destino, sem pressão, só você e seus pensamentos"),
 ("galerias sozinha","Passe de sala em sala e descubra a história por trás de cada quadro com um app como o Artura"),
 ("diário sozinha","Sente em algum lugar tranquilo e escreva o que vier à cabeça"),
 ("noite de spa em casa sozinha","Tome um banho demorado, acenda velas e desacelere tudo"),
 ("pôr do sol sozinha","Fique parada, sem celular, e deixe o momento passar devagar")],
"tr":["gizemli kadınlar için\ntek başına buluşma fikirleri",
 ("tek başına müze","Kendi hızında gez, istediğin yerde oyalan, hazır hissettiğinde çık"),
 ("tek başına kafe","İçini ısıtan bir şey sipariş et, pencere kenarına otur ve kendi arkadaşlığının tadını çıkar"),
 ("tek başına film gecesi","Gerçekten sevdiğin şeyi izle, taviz yok, konuşma yok"),
 ("tek başına kitapçı","Rastgele kitaplar al, ilk sayfaları oku ve hoşuna giden bir şey satın al"),
 ("tek başına uzun yürüyüş","Varış noktası yok, baskı yok, sadece sen ve düşüncelerin"),
 ("tek başına galeri gezmek","Salondan salona dolaş ve Artura gibi bir uygulamayla her tablonun arkasındaki hikâyeyi öğren"),
 ("tek başına günlük yazmak","Sessiz bir yere otur ve aklına ne gelirse yaz"),
 ("evde tek başına spa akşamı","Uzun bir banyo yap, mumları yak ve her şeyi yavaşlat"),
 ("tek başına gün batımı","Kıpırdamadan otur, telefon yok, anın yavaşça geçmesine izin ver")],
}
LEG={"en":"solo date ideas for the mysterious girl 🤍\n\n#itgirl #solodate #mysterious #selfcare #coolgirl",
"hu":"egyszemélyes randiötletek a titokzatos lányoknak 🤍\n\n#itgirl #énidő #titokzatos #önszeretet #hobbik",
"sr":"ideje za solo izlaske za misteriozne devojke 🤍\n\n#itgirl #vremezasebe #misteriozno #brigaosebi #hobiji",
"it":"idee per uscire da sola, per ragazze misteriose 🤍\n\n#itgirl #tempopersé #misteriosa #selfcare #hobby",
"ro":"idei de întâlniri cu tine, pentru fetele misterioase 🤍\n\n#itgirl #timppentrumine #misterioasa #selfcare #hobby",
"pt-BR":"ideias de date sozinha para a garota misteriosa 🤍\n\n#itgirl #datesozinha #misteriosa #autocuidado #hobbies",
"tr":"gizemli kızlar için tek başına buluşma fikirleri 🤍\n\n#itgirl #kendinezaman #gizemli #özbakım #hobiler"}
# Ses textes, mesurés sur ses slides : (haut du titre, haut du paragraphe, taille du paragraphe, largeur)
M={2:(601,680,33.5,700),3:(556,652,35,720),4:(606,697,34,600),5:(606,701,36,800),6:(600,692,37,780),
   7:(606,703,37,780),8:(611,705,35,800),9:(587,693,40,860),11:(606,705,44,960)}
Z=json.load(open("brouillons/cg-011.zones.json"))
FLOU={4:[[58,92,352,216],[705,92,272,168],[428,452,58,134],[848,965,84,140],[672,908,186,96]],
      5:[[543,928,330,80],[668,1022,64,112]],
      9:[[328,242,210,148]]}
slides=[]
for n in N:
    zs=[dict(id=f"m{i}",type="masque",box=b) for i,b in enumerate(Z[str(n)])]
    if n==1:
        zs.append(dict(id="t",type="titre",efface="rien",box=[40,551,1000,230],taille=84,pas=1.02,largeur=960))
    else:
        tt,pp,ts,lg=M[n]
        t=65 if n==9 else 68
        zs.append(dict(id="t",type="titre",gras=True,efface="rien",box=[30,round(tt-(100-0.95*t)/2),1020,100],taille=t,pas=1.0,largeur=1000))
        pas=1.36 if n==11 else 1.4
        bloc=(pas+0.95)*ts
        zs.append(dict(id="p",type="legende",efface="rien",box=[40,round(pp-(150-bloc)/2),1000,150],taille=ts,pas=pas,largeur=lg))
    if n==7: zs.append(dict(id="logo",type="artura",box=[485,860,110,110]))
    for i,b in enumerate(FLOU.get(n,[])): zs.append(dict(id=f"f{i}",type="flou",box=b))
    s={"image":f"images/source/{P}/{n}.jpg","zones":zs}
    k=N.index(n)
    for l in L:
        s[l]={"t":T[l][0]} if n==1 else {"t":T[l][k][0],"p":T[l][k][1]}
    slides.append(s)
post={"id":"cg-011","format":"remake",
"source":{"url":URL,"vues":20400,"publie_le":"2026-04-11","accroche":"solo date ideas for mysterious women"},
"titre":{l:T[l][0].replace("\n"," ") for l in L},"legendes":LEG,
"musique":{"titre":"Being a Girl","url":"https://www.tiktok.com/music/Being-a-Girl-7346137389485688833"},
"notes":"Remake d'un post prouvé (20,4 k) : « solo date ideas for mysterious women » (11/04, 11 slides : la couverture et dix idées, chacune un titre en Playfair Display Bold et un paragraphe en Open Sans Bold sur quatre photos) refait SANS IA : ses photos au pixel près, ses textes retirés par `npm run fond` (FSR d'OpenCV, sans modèle appris) et réécrits dans les 7 langues. Sa slide 10 (« solo shopping date » : yaourts, eaux, fromage frais et sac de marque partout) est laissée : 10 slides. Slide 7 (au milieu) : « solo gallery hopping » devient le conseil Artura (« learn the story behind each painting with an app like Artura »), le LOGO d'Artura dessous ; jamais une capture. Pixellisés : les deux écrans de télé (un film, une plateforme), une canette, un gobelet de cinéma et l'écran de la salle (slide 4), les couvertures lisibles d'auteurs (slide 5), l'écran de la tablette (slide 9).",
"images":{f"images/source/{P}/{n}.jpg":{"source":"sa slide","url":URL,"slide":n} for n in N},
"slides":slides}
json.dump(post,open("posts/cg-011.json","w"),ensure_ascii=False,indent=1); print("ok")
