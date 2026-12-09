import json
P="7609346312080772374"; URL=f"https://www.tiktok.com/@coolgirllegacy/photo/{P}"
L=["en","hu","sr","it","ro","pt-BR","tr"]
T={
"en":[("8 psychology concepts","you probably haven’t heard of but will\nimmediately recognize in your own life"),
("THE CHEERLEADER EFFECT","People look more attractive in a group than alone. Your brain averages faces together, softening imperfections. That’s why group photos always hit harder."),
("THE SPOTLIGHT EFFECT","You overestimate how much people notice you. That awkward thing you said? They probably forgot within minutes."),
("THE BENJAMIN FRANKLIN EFFECT","If someone does you a favour, they’re more likely to like you after. Their brain assumes, “I helped them, so I must like them.” Asking for small help builds connection faster."),
("ILLUSION OF TRANSPARENCY","You think your nerves or awkwardness are obvious to everyone. They’re not. Most people are too busy thinking about themselves."),
("THE PRATFALL EFFECT","When someone competent makes a small mistake, they become more likeable. Perfection creates distance. Tiny flaws make you human."),
("THE MERE EXPOSURE EFFECT","The more often you see something, the more you tend to like it. That’s why art starts to “click” when you see one masterpiece a day with an app like Artura."),
("EFFORT JUSTIFICATION","The more effort you put into something, the more you convince yourself it was worth it. Even if it wasn’t. Your brain hates admitting wasted time."),
("TEMPORAL SELF-DISCONTINUITY","You see your future self as a different person. That’s why you procrastinate, overspend, or delay hard things. It feels like someone else will deal with it. The more connected you feel to “future you,” the better your decisions become.")],
"hu":[("8 pszichológiai jelenség","amiről valószínűleg nem hallottál, de rögtön\nfelismered a saját életedben"),
("A CHEERLEADER-HATÁS","Az emberek csoportban vonzóbbnak tűnnek, mint egyedül. Az agyad átlagolja az arcokat, és elsimítja a hibákat. Ezért jobbak mindig a csoportképek."),
("A REFLEKTORFÉNY-HATÁS","Túlbecsülöd, mennyire figyelnek rád az emberek. Az a kínos mondatod? Valószínűleg perceken belül elfelejtették."),
("A BENJAMIN FRANKLIN-HATÁS","Ha valaki szívességet tesz neked, utána jobban fog kedvelni. Az agya azt gondolja: „Segítettem neki, tehát biztosan kedvelem.” Egy kis segítség kérése gyorsabban köt össze."),
("AZ ÁTLÁTSZÓSÁG ILLÚZIÓJA","Azt hiszed, az idegességed vagy az esetlenséged mindenkinek nyilvánvaló. Pedig nem. A legtöbben túlságosan el vannak foglalva önmagukkal."),
("A PRATFALL-HATÁS","Ha egy rátermett ember apró hibát vét, szerethetőbbé válik. A tökéletesség távolságot teremt. Az apró hibák emberivé tesznek."),
("A PUSZTA EXPOZÍCIÓ HATÁSA","Minél gyakrabban látsz valamit, annál jobban szereted. Ezért kezd a művészet is „összeállni”, ha naponta megnézel egy remekművet egy olyan appal, mint az Artura."),
("AZ ERŐFESZÍTÉS IGAZOLÁSA","Minél több energiát fektetsz valamibe, annál inkább meggyőzöd magad, hogy megérte. Még ha nem is. Az agyad utálja beismerni az elvesztegetett időt."),
("AZ IDŐBELI ÉN-FOLYTONOSSÁG HIÁNYA","A jövőbeli önmagadat más emberként látod. Ezért halogatsz, költesz túl, vagy tolod el a nehéz dolgokat. Úgy érzed, majd valaki más megoldja. Minél közelebb érzed magad a „jövőbeli énedhez”, annál jobbak a döntéseid.")],
"sr":[("8 psiholoških pojmova","za koje verovatno nisi čula, ali ćeš ih\nodmah prepoznati u svom životu"),
("EFEKAT NAVIJAČICA","Ljudi izgledaju privlačnije u grupi nego sami. Mozak uprosečava lica i ublažava nesavršenosti. Zato su grupne fotografije uvek bolje."),
("EFEKAT REFLEKTORA","Precenjuješ koliko te ljudi primećuju. Ona neprijatna stvar koju si rekla? Verovatno su je zaboravili za nekoliko minuta."),
("EFEKAT BENDŽAMINA FRENKLINA","Ako ti neko učini uslugu, posle će te više voleti. Njegov mozak zaključi: „Pomogao sam joj, znači da mi se sviđa.” Traženje male pomoći brže gradi bliskost."),
("ILUZIJA PROVIDNOSTI","Misliš da su tvoja nervoza ili nespretnost svima očigledne. Nisu. Većina ljudi je previše zauzeta razmišljanjem o sebi."),
("EFEKAT GREŠKE","Kada sposobna osoba napravi malu grešku, postaje simpatičnija. Savršenstvo stvara distancu. Male mane te čine ljudskom."),
("EFEKAT PUKE IZLOŽENOSTI","Što češće nešto vidiš, to ti se više dopada. Zato umetnost počne da ti „legne” kad svaki dan pogledaš jedno remek-delo uz aplikaciju kao što je Artura."),
("OPRAVDANJE TRUDA","Što više truda uložiš u nešto, to se više uveravaš da je vredelo. Čak i kad nije. Mozak mrzi da prizna izgubljeno vreme."),
("VREMENSKI DISKONTINUITET SEBE","Svoju buduću verziju vidiš kao drugu osobu. Zato odlažeš, preteruješ s trošenjem ili izbegavaš teške stvari. Čini ti se da će neko drugi to rešiti. Što si povezanija sa „budućom sobom”, to su ti odluke bolje.")],
"it":[("8 concetti di psicologia","di cui forse non hai mai sentito parlare\nma che riconoscerai subito nella tua vita"),
("L’EFFETTO CHEERLEADER","Le persone sembrano più attraenti in gruppo che da sole. Il cervello fa la media dei volti e ammorbidisce le imperfezioni. Ecco perché le foto di gruppo colpiscono di più."),
("L’EFFETTO RIFLETTORE","Sopravvaluti quanto gli altri ti notino. Quella cosa imbarazzante che hai detto? Probabilmente l’hanno dimenticata in pochi minuti."),
("L’EFFETTO BENJAMIN FRANKLIN","Se qualcuno ti fa un favore, dopo è più probabile che tu gli piaccia. Il suo cervello pensa: “L’ho aiutata, quindi mi deve piacere.” Chiedere un piccolo aiuto crea legami più in fretta."),
("L’ILLUSIONE DI TRASPARENZA","Pensi che il tuo nervosismo o il tuo imbarazzo siano evidenti a tutti. Non è così. Quasi tutti sono troppo occupati a pensare a sé stessi."),
("L’EFFETTO PRATFALL","Quando una persona competente commette un piccolo errore, diventa più simpatica. La perfezione crea distanza. I piccoli difetti ti rendono umana."),
("L’EFFETTO DI MERA ESPOSIZIONE","Più spesso vedi qualcosa, più tende a piacerti. Per questo l’arte inizia a “parlarti” quando guardi un capolavoro al giorno con un’app come Artura."),
("LA GIUSTIFICAZIONE DELLO SFORZO","Più impegno metti in qualcosa, più ti convinci che ne valesse la pena. Anche quando non è vero. Il cervello odia ammettere di aver perso tempo."),
("LA DISCONTINUITÀ DEL SÉ FUTURO","Vedi il tuo io futuro come un’altra persona. Per questo rimandi, spendi troppo o eviti le cose difficili. Ti sembra che se ne occuperà qualcun altro. Più ti senti legata al “te del futuro”, migliori diventano le tue scelte.")],
"ro":[("8 concepte de psihologie","de care probabil n-ai auzit, dar pe care\nle vei recunoaște imediat în viața ta"),
("EFECTUL MAJORETEI","Oamenii par mai atrăgători în grup decât singuri. Creierul face media fețelor și estompează imperfecțiunile. De asta pozele de grup ies mereu mai bine."),
("EFECTUL REFLECTORULUI","Supraestimezi cât de mult te observă ceilalți. Lucrul jenant pe care l-ai spus? Probabil l-au uitat în câteva minute."),
("EFECTUL BENJAMIN FRANKLIN","Dacă cineva îți face o favoare, e mai probabil să te placă după aceea. Creierul lui își spune: „Am ajutat-o, deci trebuie s-o plac.” Să ceri un mic ajutor apropie oamenii mai repede."),
("ILUZIA TRANSPARENȚEI","Crezi că emoțiile sau stângăcia ta sunt evidente pentru toți. Nu sunt. Majoritatea oamenilor sunt prea ocupați să se gândească la ei înșiși."),
("EFECTUL PRATFALL","Când cineva competent face o mică greșeală, devine mai simpatic. Perfecțiunea creează distanță. Micile defecte te fac umană."),
("EFECTUL EXPUNERII SIMPLE","Cu cât vezi ceva mai des, cu atât îți place mai mult. De aceea arta începe să „prindă” când vezi o capodoperă pe zi cu o aplicație ca Artura."),
("JUSTIFICAREA EFORTULUI","Cu cât depui mai mult efort în ceva, cu atât te convingi mai tare că a meritat. Chiar dacă n-a meritat. Creierului îi e greu să recunoască timpul pierdut."),
("DISCONTINUITATEA TEMPORALĂ A SINELUI","Îți vezi versiunea din viitor ca pe o altă persoană. De aceea amâni, cheltui prea mult sau eviți lucrurile grele. Simți că se va ocupa altcineva. Cu cât te simți mai legată de „tu cea din viitor”, cu atât deciziile tale devin mai bune.")],
"pt-BR":[("8 conceitos de psicologia","que você provavelmente nunca ouviu falar,\nmas vai reconhecer na hora na sua vida"),
("O EFEITO LÍDER DE TORCIDA","As pessoas parecem mais atraentes em grupo do que sozinhas. O cérebro faz uma média dos rostos e suaviza as imperfeições. Por isso as fotos em grupo sempre ficam melhores."),
("O EFEITO HOLOFOTE","Você superestima o quanto as pessoas reparam em você. Aquela coisa constrangedora que você disse? Provavelmente esqueceram em minutos."),
("O EFEITO BENJAMIN FRANKLIN","Se alguém te faz um favor, a tendência é gostar mais de você depois. O cérebro pensa: “Eu a ajudei, então devo gostar dela.” Pedir uma pequena ajuda cria conexão mais rápido."),
("A ILUSÃO DE TRANSPARÊNCIA","Você acha que o seu nervosismo ou a sua timidez estão óbvios para todo mundo. Não estão. A maioria das pessoas está ocupada demais pensando em si mesma."),
("O EFEITO PRATFALL","Quando alguém competente comete um pequeno erro, fica mais simpático. A perfeição cria distância. Pequenas falhas te tornam humana."),
("O EFEITO DA MERA EXPOSIÇÃO","Quanto mais você vê algo, mais tende a gostar. É por isso que a arte começa a fazer sentido quando você vê uma obra-prima por dia com um app como o Artura."),
("A JUSTIFICATIVA DO ESFORÇO","Quanto mais esforço você coloca em algo, mais se convence de que valeu a pena. Mesmo quando não valeu. O cérebro odeia admitir tempo perdido."),
("A DESCONTINUIDADE DO EU FUTURO","Você enxerga o seu eu do futuro como outra pessoa. Por isso procrastina, gasta demais ou adia coisas difíceis. Parece que outra pessoa vai resolver. Quanto mais conectada você se sente ao “você do futuro”, melhores ficam as suas decisões.")],
"tr":[("8 psikoloji kavramı","muhtemelen hiç duymadığın ama kendi\nhayatında hemen tanıyacağın"),
("AMİGO KIZ ETKİSİ","İnsanlar grup içinde tek başlarına olduklarından daha çekici görünür. Beynin yüzlerin ortalamasını alır ve kusurları yumuşatır. Grup fotoğraflarının hep daha iyi durmasının sebebi bu."),
("SPOT IŞIĞI ETKİSİ","İnsanların seni ne kadar fark ettiğini abartırsın. Söylediğin o tuhaf şey mi? Muhtemelen birkaç dakikada unuttular."),
("BENJAMIN FRANKLIN ETKİSİ","Biri sana bir iyilik yaparsa, sonrasında seni sevme ihtimali artar. Beyni şöyle düşünür: “Ona yardım ettim, demek ki onu seviyorum.” Küçük bir yardım istemek bağı hızlandırır."),
("ŞEFFAFLIK YANILSAMASI","Gerginliğinin ya da beceriksizliğinin herkes tarafından fark edildiğini sanırsın. Edilmiyor. İnsanların çoğu kendini düşünmekle fazlasıyla meşgul."),
("PRATFALL ETKİSİ","Yetkin biri küçük bir hata yaptığında daha sevimli görünür. Mükemmellik mesafe yaratır. Küçük kusurlar seni insan yapar."),
("SALT MARUZ KALMA ETKİSİ","Bir şeyi ne kadar sık görürsen, onu o kadar sevme eğiliminde olursun. Artura gibi bir uygulamayla her gün bir başyapıt görünce sanatın sana “oturmaya” başlamasının sebebi bu."),
("ÇABANIN GEREKÇELENDİRİLMESİ","Bir şeye ne kadar emek verirsen, buna değdiğine kendini o kadar inandırırsın. Değmese bile. Beynin boşa giden zamanı kabul etmekten nefret eder."),
("ZAMANSAL BENLİK KOPUKLUĞU","Gelecekteki kendini başka biri gibi görürsün. Bu yüzden erteler, fazla harcar ya da zor işleri ötelersin. Sanki başka biri halledecekmiş gibi gelir. “Gelecekteki sen”e ne kadar bağlı hissedersen, kararların o kadar iyi olur.")]}
LEG={"en":"last one blew my mind 🧠 follow for more psychology concepts\n\n#psychology #itgirl #selfdevelopment #mindset #coolgirl",
"hu":"az utolsó teljesen lenyűgözött 🧠 kövess további pszichológiai jelenségekért\n\n#pszichológia #itgirl #önfejlesztés #gondolkodás #tudás",
"sr":"poslednji me je oduševio 🧠 prati za još psiholoških pojmova\n\n#psihologija #itgirl #samorazvoj #mindset #znanje",
"it":"l’ultimo mi ha sconvolta 🧠 seguimi per altri concetti di psicologia\n\n#psicologia #itgirl #crescitapersonale #mindset #cultura",
"ro":"ultimul m-a lăsat fără cuvinte 🧠 urmărește-mă pentru mai multe concepte de psihologie\n\n#psihologie #itgirl #dezvoltarepersonala #mindset #cultura",
"pt-BR":"o último me deixou chocada 🧠 me segue para mais conceitos de psicologia\n\n#psicologia #itgirl #autodesenvolvimento #mindset #conhecimento",
"tr":"sonuncusu aklımı başımdan aldı 🧠 daha fazla psikoloji kavramı için takip et\n\n#psikoloji #itgirl #kişiselgelişim #mindset #bilgi"}
# ses lignes mesurées : (titre haut,bas), (paragraphe haut,bas), centre x, largeur
M={2:((813,843),(898,1134),545,720),3:((887,917),(963,1155),555,720),4:((331,369),(403,647),545,720),
   5:((244,284),(329,565),388,540),6:((661,691),(744,936),545,700),7:((358,388),(443,687),563,720),
   8:((914,952),(998,1242),400,660),9:((253,283),(324,620),516,760)}
LIG={1:[(577,672,52,1017),(686,729,140,1000),(729,775,140,1000)],
 2:[(813,843,270,799),(898,935,201,888),(950,986,205,882),(1002,1038,235,851),(1054,1091,226,861),(1106,1134,471,599)],
 3:[(887,917,305,774),(963,991,299,814),(1015,1052,260,854),(1067,1104,290,825),(1119,1155,355,758)],
 4:[(331,369,221,870),(403,439,279,813),(455,491,224,866),(507,544,216,873),(559,595,266,826),(611,647,222,860)],
 5:[(244,284,180,600),(329,365,174,619),(381,409,131,644),(434,469,139,637),(485,521,132,645),(537,565,223,552)],
 6:[(661,691,224,762),(744,780,221,865),(796,832,236,844),(848,876,210,870),(900,936,282,796)],
 7:[(358,388,290,789),(443,479,240,884),(495,531,211,914),(547,583,222,902),(599,635,216,910),(653,687,481,644)],
 8:[(914,952,183,640),(998,1034,155,667),(1050,1086,143,636),(1102,1138,112,708),(1154,1182,95,711),(1206,1242,81,620)],
 9:[(253,283,150,884),(324,360,178,854),(376,413,179,853),(428,464,161,871),(480,508,173,861),(532,568,150,884),(584,620,205,816)]}
slides=[]
for n in range(1,10):
    zs=[dict(id=f"m{i}",type="masque",box=[x0-12,y0-8,x1-x0+24,y1-y0+16]) for i,(y0,y1,x0,x1) in enumerate(LIG[n])]
    if n==1:
        zs+= [dict(id="t",type="titre",efface="rien",box=[20,567,1040,115],taille=92,pas=1.0,largeur=1000),
              dict(id="p",type="texte",efface="rien",box=[40,682,1000,100],taille=39,pas=1.1,largeur=960)]
    else:
        (t0,t1),(p0,p1),cx,lg=M[n]
        W=min(lg+40,2*min(cx,1080-cx)-4); x=round(cx-W/2)
        zs.append(dict(id="t",type="legende",efface="rien",box=[x,t0-25,W,(t1-t0)+50],taille=41,pas=1.2,largeur=lg,contour=1.6))
        h=(p1-p0)+150; y=round((p0+p1)/2-h/2)
        zs.append(dict(id="p",type="legende",efface="rien",box=[x,max(0,y),W,min(h,1350-max(0,y))],taille=36,pas=1.44,largeur=lg,contour=1.6))
    if n==7: zs.append(dict(id="logo",type="artura",box=[cx-55,750,110,110]))
    s={"image":f"images/source/{P}/{n}.jpg","zones":zs}
    for l in L: s[l]={"t":T[l][n-1][0],"p":T[l][n-1][1]}
    slides.append(s)
post={"id":"cg-013","format":"remake",
"source":{"url":URL,"vues":33500,"publie_le":"2026-02-21","accroche":"8 psychology concepts you probably haven’t heard of but will immediately recognize in your own life"},
"titre":{l:(T[l][0][0]+" "+T[l][0][1].replace("\n"," ")) for l in L},"legendes":LEG,
"musique":{"titre":"Ethereal","url":"https://www.tiktok.com/music/ethereal-7281761738507176737"},
"notes":"Remake d'un post prouvé (33,5 k) : « 8 psychology concepts » (21/02, 9 slides : la couverture et huit notions, chacune un titre en capitales et un paragraphe en Open Sans Bold sur une photo) refait SANS IA : ses photos au pixel près, ses textes retirés par `npm run fond` (FSR d'OpenCV) et réécrits dans les 7 langues, ses fautes corrigées (« FRANLIN », « DISCONTINUTY »). Slide 7 (sur sa photo de galerie de tableaux) : sa « cognitive dissonance » devient le conseil Artura, « the mere exposure effect » (Zajonc, 1968 : plus on voit une chose, plus on tend à l’aimer), avec « one masterpiece a day with an app like Artura » et le LOGO dessous ; jamais une capture.",
"images":{f"images/source/{P}/{n}.jpg":{"source":"sa slide","url":URL,"slide":n} for n in range(1,10)},
"slides":slides}
for i,sl in enumerate(slides):
    import os
    f=f"images/fond/{P}/{i+1}.jpg"
    if os.path.exists(f): sl["fond"]=f
json.dump(post,open("posts/cg-013.json","w"),ensure_ascii=False,indent=1); print("ok")
