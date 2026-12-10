import json,os
P="7629070952239828246"; URL=f"https://www.tiktok.com/@coolgirllegacy/photo/{P}"
L=["en","hu","sr","it","ro","pt-BR","tr"]
C={"en":("6 habits","of people who","quietly get very rich"),
"hu":("6 szokás","azoktól, akik","csendben meggazdagodnak"),
"sr":("6 navika","ljudi koji","tiho postaju veoma bogati"),
"it":("6 abitudini","delle persone che","diventano ricche in silenzio"),
"ro":("6 obiceiuri","ale oamenilor care","se îmbogățesc în liniște"),
"pt-BR":("6 hábitos","de pessoas que","ficam muito ricas em silêncio"),
"tr":("sessizce çok zengin","olan insanların","6 alışkanlığı")}
H={
"en":[("THEY ACT BEFORE\nTHEY FEEL READY","They do not stay stuck in planning mode. Once something makes sense enough, they move. Action gives them information that planning never does."),
("THEY ARE CLEAR ABOUT WHAT THEY WANT","They are clear on their goals and priorities. When something comes up, they assess whether it directly supports those goals and moves them closer to what they are building."),
("THEY KEEP FEEDING THEIR MIND","They give a few minutes a day to something that sharpens their taste, like one masterpiece and its story with an app like Artura. Curiosity compounds, just like money."),
("THEY TEST QUICKLY AND MOVE ON","They take action, see what works, adjust and try again. Failure is treated as data, not a personal setback."),
("THEY ARE SELECTIVE WITH THEIR TIME","They do not agree to everything just because it sounds good. Protecting their time and energy allows them to focus on things that actually matter."),
("THEY BUILD MULTIPLE INCOME STREAMS","They do not rely on a single source of income. Over time, they create additional streams so one area of life does not control their financial stability.")],
"hu":[("NEM VÁRJÁK MEG, HOGY KÉSZEN ÁLLJANAK","Nem ragadnak le a tervezésnél. Ha valami elég értelmesnek tűnik, lépnek. A cselekvés olyan információt ad, amit a tervezés soha."),
("PONTOSAN TUDJÁK, MIT AKARNAK","Tisztában vannak a céljaikkal és a prioritásaikkal. Ha jön valami, megnézik, hogy közvetlenül szolgálja-e ezeket a célokat, és közelebb viszi-e őket ahhoz, amit építenek."),
("FOLYAMATOSAN TÁPLÁLJÁK AZ ELMÉJÜKET","Naponta pár percet szánnak valamire, ami csiszolja az ízlésüket, például egy remekműre és a történetére egy olyan appal, mint az Artura. A kíváncsiság kamatozik, akárcsak a pénz."),
("GYORSAN KIPRÓBÁLNAK, AZTÁN LÉPNEK TOVÁBB","Cselekszenek, megnézik, mi működik, módosítanak, és újra próbálkoznak. A kudarc számukra adat, nem személyes visszaesés."),
("MEGVÁLOGATJÁK, MIRE SZÁNNAK IDŐT","Nem mondanak igent mindenre csak azért, mert jól hangzik. Az idejük és az energiájuk védelme lehetővé teszi, hogy arra figyeljenek, ami tényleg számít."),
("TÖBB BEVÉTELI FORRÁST ÉPÍTENEK","Nem egyetlen bevételi forrásra támaszkodnak. Idővel újabb forrásokat építenek, így az élet egyetlen területe sem dönt a pénzügyi stabilitásukról.")],
"sr":[("DELUJU PRE NEGO ŠTO SE OSETE SPREMNIM","Ne zaglave u planiranju. Čim nešto ima dovoljno smisla, kreću. Akcija im daje informacije koje planiranje nikad ne da."),
("ZNAJU TAČNO ŠTA ŽELE","Jasni su u vezi sa svojim ciljevima i prioritetima. Kad se nešto pojavi, procene da li to direktno podržava te ciljeve i približava ih onome što grade."),
("STALNO HRANE SVOJ UM","Svaki dan odvoje par minuta za nešto što izoštrava njihov ukus, recimo jedno remek-delo i njegovu priču uz aplikaciju kao što je Artura. Radoznalost raste kao kamata, baš kao novac."),
("BRZO TESTIRAJU I IDU DALJE","Deluju, vide šta funkcioniše, prilagode se i pokušaju ponovo. Neuspeh je za njih podatak, a ne lični poraz."),
("PAŽLJIVO BIRAJU GDE DAJU SVOJE VREME","Ne pristaju na sve samo zato što zvuči dobro. Čuvanje vremena i energije im omogućava da se fokusiraju na ono što je zaista važno."),
("GRADE VIŠE IZVORA PRIHODA","Ne oslanjaju se na jedan izvor prihoda. Vremenom stvaraju dodatne izvore, pa nijedna oblast života ne kontroliše njihovu finansijsku stabilnost.")],
"it":[("AGISCONO PRIMA DI SENTIRSI PRONTE","Non restano bloccate nella pianificazione. Appena una cosa ha abbastanza senso, si muovono. L’azione dà loro informazioni che la pianificazione non darà mai."),
("SANNO ESATTAMENTE COSA VOGLIONO","Hanno chiari obiettivi e priorità. Quando arriva qualcosa, valutano se sostiene davvero quegli obiettivi e le avvicina a ciò che stanno costruendo."),
("NUTRONO SEMPRE LA LORO MENTE","Dedicano qualche minuto al giorno a qualcosa che affina il loro gusto, come un capolavoro e la sua storia con un’app come Artura. La curiosità si accumula, proprio come il denaro."),
("PROVANO IN FRETTA E VANNO AVANTI","Agiscono, vedono cosa funziona, aggiustano e riprovano. Il fallimento è un dato, non una sconfitta personale."),
("SCELGONO CON CURA COME USARE IL TEMPO","Non dicono sì a tutto solo perché suona bene. Proteggere tempo ed energia permette loro di concentrarsi su ciò che conta davvero."),
("COSTRUISCONO PIÙ FONTI DI REDDITO","Non dipendono da un’unica fonte di reddito. Col tempo creano nuove entrate, così nessun ambito della vita controlla la loro stabilità economica.")],
"ro":[("ACȚIONEAZĂ ÎNAINTE SĂ SE SIMTĂ PREGĂTIȚI","Nu rămân blocați în planificare. Când ceva are destul sens, trec la fapte. Acțiunea le dă informații pe care planificarea nu le dă niciodată."),
("ȘTIU CLAR CE VOR","Își cunosc bine obiectivele și prioritățile. Când apare ceva, evaluează dacă le susține direct obiectivele și îi apropie de ceea ce construiesc."),
("ÎȘI HRĂNESC MEREU MINTEA","Dau câteva minute pe zi pentru ceva care le rafinează gustul, de pildă o capodoperă și povestea ei cu o aplicație ca Artura. Curiozitatea crește în timp, exact ca banii."),
("TESTEAZĂ REPEDE ȘI MERG MAI DEPARTE","Acționează, văd ce funcționează, ajustează și încearcă din nou. Eșecul e pentru ei o informație, nu o înfrângere personală."),
("SUNT SELECTIVI CU TIMPUL LOR","Nu spun da la orice doar pentru că sună bine. Protejându-și timpul și energia, se pot concentra pe ce contează cu adevărat."),
("ÎȘI CONSTRUIESC MAI MULTE SURSE DE VENIT","Nu se bazează pe o singură sursă de venit. Cu timpul își creează surse noi, ca niciun domeniu al vieții să nu le controleze stabilitatea financiară.")],
"pt-BR":[("ELAS AGEM ANTES DE SE SENTIREM PRONTAS","Não ficam presas no modo planejamento. Quando algo faz sentido o suficiente, elas agem. A ação traz informações que o planejamento nunca traz."),
("ELAS SABEM EXATAMENTE O QUE QUEREM","Têm clareza sobre seus objetivos e prioridades. Quando algo aparece, avaliam se aquilo apoia diretamente esses objetivos e as aproxima do que estão construindo."),
("ELAS ALIMENTAM A MENTE TODOS OS DIAS","Reservam alguns minutos por dia para algo que refina o gosto, como uma obra-prima e a sua história com um app como o Artura. A curiosidade rende juros, assim como o dinheiro."),
("ELAS TESTAM RÁPIDO E SEGUEM EM FRENTE","Agem, veem o que funciona, ajustam e tentam de novo. O fracasso é tratado como dado, não como derrota pessoal."),
("ELAS ESCOLHEM BEM ONDE GASTAM O TEMPO","Não aceitam tudo só porque parece bom. Proteger o tempo e a energia permite que foquem no que realmente importa."),
("ELAS CRIAM VÁRIAS FONTES DE RENDA","Não dependem de uma única fonte de renda. Com o tempo, criam outras fontes para que nenhuma área da vida controle a sua estabilidade financeira.")],
"tr":[("HAZIR HİSSETMEDEN HAREKETE GEÇERLER","Planlama modunda takılıp kalmazlar. Bir şey yeterince mantıklı geldiğinde harekete geçerler. Eylem, planlamanın asla vermediği bilgiyi verir."),
("NE İSTEDİKLERİNİ NET BİLİRLER","Hedefleri ve öncelikleri konusunda nettirler. Bir şey çıktığında, bunun o hedefleri doğrudan destekleyip desteklemediğine ve onları kurdukları şeye yaklaştırıp yaklaştırmadığına bakarlar."),
("ZİHİNLERİNİ HEP BESLERLER","Her gün zevklerini inceltecek bir şeye birkaç dakika ayırırlar; örneğin Artura gibi bir uygulamayla bir başyapıt ve hikâyesi. Merak da para gibi katlanarak büyür."),
("HIZLA DENER VE YOLLARINA DEVAM EDERLER","Harekete geçer, neyin işe yaradığını görür, düzeltir ve yeniden denerler. Başarısızlık onlar için kişisel bir yenilgi değil, bir veridir."),
("ZAMANLARINI SEÇİCİ KULLANIRLAR","Kulağa iyi geldi diye her şeye evet demezler. Zamanlarını ve enerjilerini korumak, gerçekten önemli olana odaklanmalarını sağlar."),
("BİRDEN FAZLA GELİR KAYNAĞI KURARLAR","Tek bir gelir kaynağına güvenmezler. Zamanla yeni kaynaklar oluştururlar; böylece hayatın tek bir alanı finansal istikrarlarını kontrol etmez.")]}
LEG={"en":"6 habits of people who quietly get very rich 🤍\n\n#itgirl #richgirl #wealth #habits #coolgirl",
"hu":"6 szokás azoktól, akik csendben meggazdagodnak 🤍\n\n#itgirl #richgirl #pénzügyek #szokások #motiváció",
"sr":"6 navika ljudi koji tiho postaju veoma bogati 🤍\n\n#itgirl #richgirl #finansije #navike #motivacija",
"it":"6 abitudini delle persone che diventano ricche in silenzio 🤍\n\n#itgirl #richgirl #finanza #abitudini #motivazione",
"ro":"6 obiceiuri ale oamenilor care se îmbogățesc în liniște 🤍\n\n#itgirl #richgirl #finante #obiceiuri #motivatie",
"pt-BR":"6 hábitos de pessoas que ficam muito ricas em silêncio 🤍\n\n#itgirl #richgirl #financas #habitos #motivacao",
"tr":"sessizce çok zengin olan insanların 6 alışkanlığı 🤍\n\n#itgirl #richgirl #finans #alışkanlıklar #motivasyon"}
def z(**k): return k
def ligne(id,pol,base,t,cx=540,W=1040,lg=None,al=None,typ="titre"):
    h=round(t*1.05); y=round(base-0.765*t-(h-0.95*t)/2)
    d=dict(id=id,type=typ,police=pol,efface="rien",box=[round(cx-W/2),y,W,h],taille=t,pas=1.0,largeur=lg or W-40)
    if al: d["aligne"]=al
    return d
# n : (chiffre (base, cx), titre (haut, bas, x0/cx, largeur, gauche?), paragraphe (haut, bas, centre, largeur, gauche?), taille titre, pas titre, taille par, pas par)
S={2:((417,540),(463,611,545,700,False),(664,848,551,800,False),70,1.41,37,1.4),
   3:((660,195),(544,726,284,560,True),(766,919,217,690,True),70,0.93,30,1.45),
   4:((491,532),(548,669,550,700,False),(706,820,556,800,False),70,1.03,30,1.5),
   5:((511,523),(546,660,563,560,False),(718,902,578,580,False),70,1.03,36,1.44),
   6:((503,541),(567,693,548,700,False),(752,885,540,860,False),70,1.07,37,1.4),
   7:((700,267),(616,717,344,540,True),(804,988,217,670,True),62,0.97,36,1.44)}
MASK={1:[[395,507,325,103],[170,603,770,244]],
 2:[[494,342,92,85],[25,453,760,69],[303,552,485,69],[153,654,816,56],[171,706,762,56],[134,758,835,56],[494,817,115,41]],
 3:[[150,535,690,135],[150,575,100,95],[275,664,190,72],[203,756,712,173]],
 4:[[500,413,80,88],[315,538,470,69],[342,610,419,69],[143,696,827,134]],
 5:[[476,454,95,67],[284,536,558,134],[285,708,586,204]],
 6:[[500,425,90,88],[251,557,594,146],[108,742,862,153]],
 7:[[180,606,700,120],[203,794,692,204]]}
slides=[]
for n in range(1,8):
    zs=[dict(id=f"m{i}",type="masque",box=b) for i,b in enumerate(MASK[n])]
    if n==7: zs+=[dict(id="f0",type="flou",box=[950,235,130,130]),dict(id="f1",type="flou",box=[245,355,160,130])]
    if n==1:
        zs+= [ligne("a","cormi",600,113,lg=1000),ligne("b","corm",704,124,lg=1000),ligne("c","cormi",800,113,lg=1000)]
        for z0 in zs[-3:]: z0["espace"]=-0.02
    else:
        (nb,ncx),(t0,t1,tx,tw,tg),(p0,p1,pc,pw,pg),tt,tp,pt,pp=S[n]
        zs.append(ligne("n","cormi",nb,125,cx=ncx,W=220,lg=200))
        if tg:
            tz=dict(id="t",type="titre",police="oran",efface="rien",box=[tx-10,t0-12,tw+20,t1-t0+40],taille=tt,pas=tp,largeur=tw,aligne="gauche")
            pz=dict(id="p",type="texte",police="quest",efface="rien",box=[pc-10,p0-30,pw+20,p1-p0+90],taille=pt,pas=pp,largeur=pw,aligne="gauche")
        else:
            hh=t1-t0+28; yy=t0-14
            if n==2: hh=240; yy=round((t0+t1)/2-120)
            tz=dict(id="t",type="titre",police="oran",efface="rien",box=[round(tx-(tw+80)/2),yy,tw+80,hh],taille=tt,pas=tp,largeur=tw)
            h=p1-p0+110; W=min(pw+60,2*min(pc,1080-pc)-8)
            pz=dict(id="p",type="texte",police="quest",efface="rien",box=[round(pc-W/2),round((p0+p1)/2-h/2),W,h],taille=pt,pas=pp,largeur=pw)
        zs+=[tz,pz]
    if n==4: zs.append(dict(id="logo",type="artura",box=[500,880,110,110]))
    s={"image":f"images/source/{P}/{n}.jpg","zones":zs}
    for l in L:
        s[l]=dict(zip("abc",C[l])) if n==1 else {"n":f"{n-1}.","t":H[l][n-2][0],"p":H[l][n-2][1]}
    f=f"images/fond/{P}/{n}.jpg"
    if os.path.exists(f): s["fond"]=f
    slides.append(s)
post={"id":"cg-015","format":"remake",
"source":{"url":URL,"vues":17700,"publie_le":"2026-04-15","accroche":"6 habits of people who quietly get very rich"},
"titre":{l:" ".join(C[l]) for l in L},"legendes":LEG,
"musique":{"titre":"i love vlada","url":"https://www.tiktok.com/music/i-love-vlada-7262356106323004193"},
"notes":"Remake d'un post prouvé (17,7 k) : « 6 habits of people who quietly get very rich » (15/04, 7 slides : sa couverture, puis une habitude par slide, chiffre en italique, titre en capitales condensées, paragraphe) refait SANS IA : ses photos au pixel près, ses textes retirés par `npm run fond` (FSR d'OpenCV) et réécrits dans ses polices (Cormorant Garamond, Oranienbaum, Questrial : ajoutées à l'atelier, OFL) dans les 7 langues. Pixellisée : l'enseigne d'une boulangerie (slide 7). Ses paragraphes justifiés (habitudes 2 et 6) alignés à gauche. Slide 4 (au milieu) : son habitude 3 (« they keep their goals private ») devient l'habitude Artura (« one masterpiece and its story with an app like Artura »), le LOGO dessous ; jamais une capture.",
"images":{f"images/source/{P}/{n}.jpg":{"source":"sa slide","url":URL,"slide":n} for n in range(1,8)},
"slides":slides}
json.dump(post,open("posts/cg-015.json","w"),ensure_ascii=False,indent=1); print("ok")
