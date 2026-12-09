import json,sys
P="7631673627586399510"; URL=f"https://www.tiktok.com/@coolgirllegacy/photo/{P}"
L=["en","hu","sr","it","ro","pt-BR","tr"]
# cover, then slides 2..6: [TL, TR, BL, BR, cat]
T={
"en":["hobbies for\nelegant women",
 ["long walks through quiet, tree-lined streets","journaling with a fountain pen","reading in a sunlit corner of a café","sketching or watercolour painting","solitary hobbies"],
 ["playing chess in a quiet setting","reading biographies of influential people","studying negotiation and diplomacy","observing social dynamics in formal settings","strategic hobbies"],
 ["reading philosophy and art history, with an app like Artura","following long form essays and lectures","studying international relations and history","learning a second language with intention","intellectual hobbies"],
 ["hosting small, intimate dinners","attending private events or members-only spaces","joining a book or salon-style discussion group","engaging in thoughtful, unhurried conversation","social hobbies"],
 ["attending opera, ballet, or chamber music evenings","visiting galleries and smaller, lesser-known museums","collecting first editions or vintage books","browsing antique shops and estate sales","cultural hobbies"]],
"hu":["hobbik elegáns\nnőknek",
 ["hosszú séták csendes, fasoros utcákon","naplóírás töltőtollal","olvasás egy napfényes kávézó sarkában","rajzolás vagy akvarellfestés","magányos hobbik"],
 ["sakkozás csendes környezetben","befolyásos emberek életrajzainak olvasása","tárgyalástechnika és diplomácia tanulása","társas dinamikák figyelése formális helyzetekben","stratégiai hobbik"],
 ["filozófia és művészettörténet olvasása, egy olyan appal, mint az Artura","hosszú esszék és előadások követése","nemzetközi kapcsolatok és történelem tanulása","tudatos nyelvtanulás","intellektuális hobbik"],
 ["kis, meghitt vacsorák rendezése","zártkörű események és klubok","könyv- vagy szalonbeszélgetős csoport","elmélyült, ráérős beszélgetések","társasági hobbik"],
 ["opera, balett vagy kamarazene esték","galériák és kisebb, kevésbé ismert múzeumok","első kiadások és régi könyvek gyűjtése","antikváriumok és hagyatéki vásárok böngészése","kulturális hobbik"]],
"sr":["hobiji za\nelegantne žene",
 ["duge šetnje mirnim ulicama sa drvoredima","pisanje dnevnika naliv-perom","čitanje u sunčanom uglu kafića","crtanje ili slikanje akvarelom","hobiji u samoći"],
 ["šah u mirnom okruženju","čitanje biografija uticajnih ljudi","učenje pregovaranja i diplomatije","posmatranje društvene dinamike u formalnom okruženju","strateški hobiji"],
 ["čitanje filozofije i istorije umetnosti, uz aplikaciju kao što je Artura","praćenje dugih eseja i predavanja","proučavanje međunarodnih odnosa i istorije","učenje drugog jezika sa namerom","intelektualni hobiji"],
 ["male, intimne večere","privatni događaji i klubovi za članove","grupa za razgovor o knjigama","promišljeni, neužurbani razgovori","društveni hobiji"],
 ["večeri opere, baleta ili kamerne muzike","galerije i manji, manje poznati muzeji","skupljanje prvih izdanja i starih knjiga","obilazak antikvarnica i rasprodaja","kulturni hobiji"]],
"it":["hobby per donne\neleganti",
 ["lunghe passeggiate in viali tranquilli e alberati","scrivere un diario con la stilografica","leggere nell’angolo soleggiato di un caffè","disegnare o dipingere ad acquerello","hobby solitari"],
 ["giocare a scacchi in un posto tranquillo","leggere biografie di persone influenti","studiare negoziazione e diplomazia","osservare le dinamiche sociali negli ambienti formali","hobby strategici"],
 ["leggere filosofia e storia dell’arte, con un’app come Artura","seguire saggi lunghi e lezioni","studiare relazioni internazionali e storia","imparare una seconda lingua con intenzione","hobby intellettuali"],
 ["organizzare piccole cene intime","eventi privati e club esclusivi","un gruppo di lettura o un salotto letterario","conversazioni profonde e senza fretta","hobby sociali"],
 ["serate all’opera, al balletto o di musica da camera","gallerie e piccoli musei meno conosciuti","collezionare prime edizioni o libri d’epoca","curiosare tra antiquari e svendite","hobby culturali"]],
"ro":["hobby-uri pentru\nfemei elegante",
 ["plimbări lungi pe străzi liniștite, cu copaci","jurnal scris cu stiloul","cititul într-un colț însorit de cafenea","desen sau pictură în acuarelă","hobby-uri solitare"],
 ["șah într-un loc liniștit","biografii ale oamenilor influenți","studiul negocierii și al diplomației","observarea dinamicii sociale în medii formale","hobby-uri strategice"],
 ["filozofie și istoria artei, cu o aplicație ca Artura","eseuri lungi și prelegeri","studiul relațiilor internaționale și al istoriei","o a doua limbă, învățată cu intenție","hobby-uri intelectuale"],
 ["cine mici și intime","evenimente private și cluburi exclusiviste","un club de carte sau un salon de discuții","conversații profunde, fără grabă","hobby-uri sociale"],
 ["seri de operă, balet sau muzică de cameră","galerii și muzee mici, mai puțin cunoscute","colecții de prime ediții sau cărți vechi","anticariate și vânzări de moșteniri","hobby-uri culturale"]],
"pt-BR":["hobbies para mulheres\nelegantes",
 ["longas caminhadas por ruas calmas e arborizadas","escrever um diário com caneta-tinteiro","ler num canto ensolarado de um café","desenhar ou pintar em aquarela","hobbies solitários"],
 ["jogar xadrez em um lugar tranquilo","ler biografias de pessoas influentes","estudar negociação e diplomacia","observar dinâmicas sociais em ambientes formais","hobbies estratégicos"],
 ["ler filosofia e história da arte, com um app como o Artura","acompanhar ensaios longos e palestras","estudar relações internacionais e história","aprender um segundo idioma com intenção","hobbies intelectuais"],
 ["receber para jantares pequenos e íntimos","eventos privados e clubes exclusivos","um clube do livro ou um salão de conversa","conversas profundas e sem pressa","hobbies sociais"],
 ["noites de ópera, balé ou música de câmara","galerias e museus menores e pouco conhecidos","colecionar primeiras edições ou livros antigos","garimpar antiquários e bazares","hobbies culturais"]],
"tr":["zarif kadınlar\niçin hobiler",
 ["sakin, ağaçlı sokaklarda uzun yürüyüşler","dolma kalemle günlük tutmak","bir kafenin güneşli köşesinde okumak","eskiz ya da suluboya resim","yalnız hobiler"],
 ["sakin bir ortamda satranç","etkili insanların biyografilerini okumak","müzakere ve diplomasi çalışmak","resmî ortamlarda sosyal dinamikleri gözlemlemek","stratejik hobiler"],
 ["Artura gibi bir uygulamayla felsefe ve sanat tarihi okumak","uzun denemeleri ve dersleri takip etmek","uluslararası ilişkiler ve tarih çalışmak","bilinçli olarak ikinci bir dil öğrenmek","entelektüel hobiler"],
 ["küçük, samimi akşam yemekleri vermek","özel etkinlikler ve üyelere özel kulüpler","bir kitap ya da sohbet grubuna katılmak","derin, acelesiz sohbetler","sosyal hobiler"],
 ["opera, bale ya da oda müziği geceleri","galeriler ve küçük, az bilinen müzeler","ilk baskıları ya da eski kitapları toplamak","antikacıları ve eşya satışlarını gezmek","kültürel hobiler"]],
}
LEG={"en":"hobbies for the quietly elegant 🤍\n\n#itgirl #elegance #hobbies #oldmoney #darkacademia",
"hu":"hobbik a csendesen elegánsaknak 🤍\n\n#itgirl #elegancia #hobbik #oldmoney #kultúra",
"sr":"hobiji za tiho elegantne 🤍\n\n#itgirl #elegancija #hobiji #oldmoney #kultura",
"it":"hobby per chi è elegante in silenzio 🤍\n\n#itgirl #eleganza #hobby #oldmoney #cultura",
"ro":"hobby-uri pentru cele discret elegante 🤍\n\n#itgirl #eleganta #hobby #oldmoney #cultura",
"pt-BR":"hobbies para as discretamente elegantes 🤍\n\n#itgirl #elegancia #hobbies #oldmoney #cultura",
"tr":"sessizce zarif olanlar için hobiler 🤍\n\n#itgirl #zarafet #hobiler #oldmoney #kültür"}
Z=json.load(open(sys.argv[1]))
ids=["tl","tr","bl","br","cat"]
slides=[]
for n in range(1,7):
    s={"image":f"images/source/{P}/{n}.jpg","zones":Z[str(n)]}
    for l in L:
        s[l]={"t":T[l][0]} if n==1 else {k:T[l][n-1][i] for i,k in enumerate(ids)}
    slides.append(s)
post={"id":"cg-009","format":"remake",
"source":{"url":URL,"vues":43100,"publie_le":"2026-04-22","accroche":"hobbies for elegant women"},
"titre":{l:T[l][0].replace("\n"," ") for l in L},"legendes":LEG,
"musique":{"titre":"suara asli","url":"https://www.tiktok.com/music/suara-asli-7425224534448966405"},
"notes":"Remake d'un post prouvé (« Posts prouvés à refaire », 43 k) : « hobbies for elegant women » (22/04, 6 slides : la couverture et cinq grilles de quatre photos légendées) refait SANS IA : ses photos au pixel près, ses textes retirés par `npm run fond` (reconstruction FSR d'OpenCV, sans modèle appris) puis réécrits (Playfair Display, Open Sans Bold, Open Sans Bold Italic) dans les 7 langues. Slide 4 (au milieu) : sa case « reading philosophy » devient le conseil Artura (« reading philosophy and art history, with an app like Artura »), le LOGO d'Artura dessous ; jamais une capture. Pixellisés : le logo Apple d'un portable (slide 4) et l'écran d'une rencontre littéraire avec le nom d'une autrice et une couverture (slide 5).",
"images":{f"images/source/{P}/{n}.jpg":{"source":"sa slide","url":URL,"slide":n} for n in range(1,7)},
"slides":slides}
json.dump(post,open("posts/cg-009.json","w"),ensure_ascii=False,indent=1); print("ok")
