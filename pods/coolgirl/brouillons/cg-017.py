import json,os
P="7613071089333456131"; URL=f"https://www.tiktok.com/@coolgirllegacy/photo/{P}"
L=["en","hu","sr","it","ro","pt-BR","tr"]
T={
"en":[("they rejected me","they redirected me"),("I failed","I gathered data"),("I’m behind","I’m on my timeline"),("nothing is working","something is forming"),("this is embarrassing","this is growth"),("I don’t understand art","I’m learning it, one masterpiece a day with an app like Artura"),("why is this happening to me?","what is this teaching me?"),("I’m jealous","it’s showing me what I want"),("they don’t like me","I’m not meant for everyone"),("I’m too sensitive","I feel deeply"),("this is taking too long","strong foundations take time"),("I’ll be too old by the time I achieve my dreams","time will pass anyway")],
"hu":[("elutasítottak","átirányítottak"),("kudarcot vallottam","adatot gyűjtöttem"),("le vagyok maradva","a saját időmben haladok"),("semmi sem működik","valami épp formálódik"),("ez ciki","ez fejlődés"),("nem értek a művészethez","tanulom, napi egy remekművel, egy olyan appal, mint az Artura"),("miért történik ez velem?","mit tanít nekem ez?"),("féltékeny vagyok","megmutatja, mit akarok"),("nem kedvelnek","nem mindenkinek szólok"),("túl érzékeny vagyok","mélyen érzek"),("ez túl sokáig tart","az erős alapokhoz idő kell"),("túl öreg leszek, mire elérem az álmaimat","az idő úgyis eltelik")],
"sr":[("odbili su me","preusmerili su me"),("nisam uspela","skupila sam podatke"),("kasnim","idem svojim tempom"),("ništa ne funkcioniše","nešto se stvara"),("ovo je sramota","ovo je rast"),("ne razumem umetnost","učim je, jedno remek-delo dnevno uz aplikaciju kao što je Artura"),("zašto mi se ovo dešava?","šta me ovo uči?"),("ljubomorna sam","pokazuje mi šta želim"),("ne sviđam im se","nisam za svakoga"),("previše sam osetljiva","duboko osećam"),("ovo traje predugo","za čvrste temelje treba vremena"),("biću prestara dok ostvarim svoje snove","vreme će svakako proći")],
"it":[("mi hanno rifiutata","mi hanno indirizzata altrove"),("ho fallito","ho raccolto dati"),("sono indietro","seguo i miei tempi"),("non funziona niente","qualcosa sta prendendo forma"),("che imbarazzo","questa è crescita"),("non capisco l’arte","la sto imparando, un capolavoro al giorno con un’app come Artura"),("perché succede proprio a me?","cosa mi sta insegnando?"),("sono gelosa","mi mostra cosa voglio"),("non piaccio a nessuno","non sono fatta per tutti"),("sono troppo sensibile","sento le cose in profondità"),("ci vuole troppo tempo","le basi solide richiedono tempo"),("sarò troppo vecchia quando realizzerò i miei sogni","il tempo passerà comunque")],
"ro":[("m-au respins","m-au redirecționat"),("am eșuat","am adunat date"),("am rămas în urmă","merg în ritmul meu"),("nimic nu merge","ceva prinde formă"),("ce jenant","asta e creștere"),("nu înțeleg arta","o învăț, o capodoperă pe zi, cu o aplicație ca Artura"),("de ce mi se întâmplă asta?","ce mă învață asta?"),("sunt geloasă","îmi arată ce îmi doresc"),("nu mă plac","nu sunt pentru toată lumea"),("sunt prea sensibilă","simt profund"),("durează prea mult","temeliile solide cer timp"),("voi fi prea bătrână până îmi ating visurile","timpul va trece oricum")],
"pt-BR":[("me rejeitaram","me redirecionaram"),("eu fracassei","eu coletei dados"),("estou atrasada","estou no meu tempo"),("nada está dando certo","algo está se formando"),("que vergonha","isso é crescimento"),("eu não entendo de arte","estou aprendendo, uma obra-prima por dia com um app como o Artura"),("por que isso está acontecendo comigo?","o que isso está me ensinando?"),("estou com inveja","isso me mostra o que eu quero"),("eles não gostam de mim","não sou para todo mundo"),("sou sensível demais","eu sinto profundamente"),("isso está demorando demais","bases sólidas levam tempo"),("vou estar velha demais quando realizar meus sonhos","o tempo vai passar de qualquer jeito")],
"tr":[("beni reddettiler","beni yönlendirdiler"),("başarısız oldum","veri topladım"),("geride kaldım","kendi zamanımdayım"),("hiçbir şey işe yaramıyor","bir şey şekilleniyor"),("bu çok utanç verici","bu bir büyüme"),("sanattan anlamıyorum","Artura gibi bir uygulamayla her gün bir başyapıtla öğreniyorum"),("bu neden benim başıma geliyor?","bu bana ne öğretiyor?"),("kıskanıyorum","bu bana ne istediğimi gösteriyor"),("beni sevmiyorlar","herkese göre değilim"),("fazla hassasım","derinden hissediyorum"),("bu çok uzun sürüyor","sağlam temeller zaman alır"),("hayallerime ulaştığımda çok yaşlı olacağım","zaman nasılsa geçecek")]}
TIT={"en":"change the way you talk about things","hu":"változtass azon, ahogy a dolgokról beszélsz","sr":"promeni način na koji govoriš o stvarima","it":"cambia il modo in cui parli delle cose","ro":"schimbă felul în care vorbești despre lucruri","pt-BR":"mude o jeito como você fala das coisas","tr":"olaylar hakkında konuşma şeklini değiştir"}
LEG={"en":"change the way you talk about things and watch your life transform 🩷\n\n#psychology #mindset #itgirl #selfimprovement #coolgirl",
"hu":"változtass azon, ahogy a dolgokról beszélsz, és figyeld, hogyan változik az életed 🩷\n\n#pszichológia #gondolkodás #itgirl #önfejlesztés #motiváció",
"sr":"promeni način na koji govoriš o stvarima i gledaj kako ti se život menja 🩷\n\n#psihologija #mindset #itgirl #samorazvoj #motivacija",
"it":"cambia il modo in cui parli delle cose e guarda la tua vita trasformarsi 🩷\n\n#psicologia #mindset #itgirl #crescitapersonale #motivazione",
"ro":"schimbă felul în care vorbești despre lucruri și privește cum ți se transformă viața 🩷\n\n#psihologie #mindset #itgirl #dezvoltarepersonala #motivatie",
"pt-BR":"mude o jeito como você fala das coisas e veja sua vida se transformar 🩷\n\n#psicologia #mindset #itgirl #autodesenvolvimento #motivacao",
"tr":"olaylar hakkında konuşma şeklini değiştir ve hayatının dönüşmesini izle 🩷\n\n#psikoloji #mindset #itgirl #kişiselgelişim #motivasyon"}
B={int(k):v for k,v in json.load(open("brouillons/cg-017.mesures.json")).items()}
B[6][1]=[290,925,440,60]; B[8][0]=[400,335,250,46]; B[12][0]=[100,330,880,115]
slides=[]
for n in range(1,13):
    zones=[]
    for k,(x,y,w,h) in zip(("a","b"),B[n]):
        zones.append({"id":"m"+k,"type":"masque","box":[max(0,x-14),max(0,y-12),min(1080-max(0,x-14),w+28),h+26]})
    for k,(x,y,w,h) in zip(("a","b"),B[n]):
        cy=y+h/2
        z={"id":k,"type":"texte","efface":"rien","box":[40,int(cy-75),1000,150],"taille":48,"pas":1.3,"largeur":900}
        if k=="a": z["barre"]=True
        zones.append(z)
    if n==6: zones.append({"id":"logo","type":"artura","box":[485,1060,110,110]})
    if n==12: zones.append({"id":"f0","type":"flou","box":[575,1270,140,80]})
    s={"image":f"images/source/{P}/{n}.jpg","zones":zones}
    for l in L: s[l]={"a":T[l][n-1][0],"b":T[l][n-1][1]}
    f=f"images/fond/{P}/{n}.jpg"
    if os.path.exists(f): s["fond"]=f
    slides.append(s)
post={"id":"cg-017","format":"remake",
"source":{"url":URL,"vues":5800,"publie_le":"2026-03-03","accroche":"they rejected me / they redirected me"},
"titre":TIT,"legendes":LEG,
"musique":{"titre":"Ethereal","url":"https://www.tiktok.com/music/ethereal-7281761738507176737"},
"notes":"Remake d'un post à refaire (5,8 k, 03/03 : 12 slides de deux photos, en haut une pensée barrée, en bas sa reformulation, en Open Sans) refait SANS IA : ses photos au pixel près, ses textes retirés par `npm run fond` (FSR d'OpenCV) et réécrits dans les 7 langues, le trait barré redessiné (`barre`, ajouté à l'atelier). Slide 6 (au milieu) : sa paire « I lost them / I learned myself » devient le conseil Artura (« I don’t understand art » barré, « I’m learning it, one masterpiece a day with an app like Artura »), le LOGO dessous ; jamais une capture. Pixellisé : un paquet de cartes de marque (slide 12).",
"images":{f"images/source/{P}/{n}.jpg":{"source":"sa slide","url":URL,"slide":n} for n in range(1,13)},
"slides":slides}
json.dump(post,open("posts/cg-017.json","w"),ensure_ascii=False,indent=1); print("ok")
