import json
from PIL import Image
CAP={'fr':'assets/sophia/fr/lecon.jpg','en':'assets/sophia/en/lecon.jpg','de':'assets/sophia/de/lecon.jpg','es':'assets/sophia/es/accueil.jpg','it':'assets/sophia/it/accueil.jpg'}
def cap(l): return CAP.get(l,'assets/sophia/en/lecon.jpg')
def img(i):
  w,h=Image.open(f'sources/os_{i}.jpg').size; return {"remplacer":{"source":f"sources/os_{i}.jpg","boite":[0,0,w,h]}}
def cover(thumbs,big,t,st):
  return {"textes":{},"images":{},"schema":{"fond":"#ffffff","elements":[
    {"t":"image","x":140,"y":120,"l":232,"h":232,"source":f"sources/os_{thumbs[0]}.jpg"},
    {"t":"image","x":419,"y":120,"l":232,"h":232,"source":f"sources/os_{thumbs[1]}.jpg"},
    {"t":"image","x":707,"y":120,"l":232,"h":232,"source":f"sources/os_{thumbs[2]}.jpg"},
    {"t":"texte","x":60,"y":415,"l":960,"taille":(62 if len(t)<=52 else 52),"texte":t,"align":"centre","interligne":1.18},
    {"t":"texte","x":60,"y":(600 if len(t)<=52 else 610),"l":960,"taille":28,"texte":st,"align":"centre"},
    {"t":"image","x":258,"y":722,"l":562,"h":628,"source":f"sources/os_{big}.jpg"}]}}
def appslide(l,titre,paras,ys):
  el=[{"t":"texte","x":60,"y":180,"l":960,"taille":(62 if len(titre)<=28 else 50),"texte":titre,"align":"centre"}]
  for p,y in zip(paras,ys): el.append({"t":"texte","x":55,"y":y,"l":520,"taille":29,"texte":p})
  el+= [{"t":"image","x":630,"y":420,"l":370,"h":710,"source":cap(l)},{"t":"image","x":640,"y":1160,"l":350,"h":140,"source":"assets/sophia/appstore.jpg"}]
  return {"textes":{},"images":{"X":"sophia_capture"},"schema":{"fond":"#ffffff","elements":el}}
def normal(en,t,i):
  return {"textes":{k:{"en":en[k],"texte":t[k]} for k in en},"images":{"I1":img(i)}}

# ---------- physique ----------
P1="7715183600538275080"
EN1={2:{"T1":["Understand concepts","before formulas"],"T2":["Let's use the formula for","force (f = ma) as an","example.  Don't just","memorize what mass and","acceleration mean. Say a","paper pellet and an SUV","both hit you at 30 mph.","One gives you a bruise; the","other gives you a very","expensive hospital visit,","because the SUV has","vastly more mass, so it"]},
3:{"T1":["Learn to derive equations"],"T2":["Formulas aren't random","letters. Find out where","they come from and how","they connect to other","principles. Once you can","derive an equation, you","don't need to memorise it.","A cool and easy way to","start is with the","dimensional analysis table."]},
5:{"T1":["Experiment whenever","you can"],"T2":["Build a simple circuit, drop different things off a table,","play with magnets and annoy whoever you live with.","Watching a principle happen in front of you makes it a","whole lot easier to understand than reading about it.","My first one was applying the method Eratosthenes","used to calculate Earth's circumference. It didn't work"]},
6:{"T1":["Keep an error log"],"T2":["Every time you get a question wrong, write down what","went wrong and why. Was it the concept, a maths","mistake or a bad assumption? Review the list regularly"]},
7:{"T1":["Draw what's happening"],"T2":["Sketch the forces, draw the","diagram, plot the graph and","picture how things move.","It's much easier to see","what's going on than to","stare at equations and","hope."]}}
IMG1={2:'2b3d4c4b',3:'380e8f85',5:'20924fa6',6:'04454a82',7:'7ee43c19'}
T1={
"fr":dict(t="10/10 façons de devenir bêtement fort en physique",st="(enregistre ça)",
 n={2:{"T1":"les concepts avant les formules","T2":"prends la formule de la force (f = ma). apprends pas juste ce que veulent dire masse et accélération. une boulette de papier et un SUV te percutent à 50 km/h. l'un te fait un bleu, l'autre t'envoie à l'hôpital, parce que le SUV a [[bien plus de masse]], donc il exerce bien plus de force sur toi."},
 3:{"T1":"apprends à démontrer les équations","T2":"une formule, c'est pas des lettres au hasard. cherche d'où elle vient et comment elle se relie aux autres principes. une fois que tu sais la démontrer, [[plus besoin de l'apprendre par cœur.]] pour commencer, le tableau d'analyse dimensionnelle, c'est simple et efficace."},
 5:{"T1":"fais des expériences dès que tu peux","T2":"monte un petit circuit, fais tomber des objets de la table, joue avec des aimants et énerve tes colocs. voir un principe se produire devant toi, c'est [[bien plus parlant]] que de lire dessus. ma première : refaire la méthode d'ératosthène pour mesurer la circonférence de la terre. raté, mais je me souviens encore comment il a fait."},
 6:{"T1":"tiens un carnet d'erreurs","T2":"chaque fois que tu rates une question, note ce qui a coincé et pourquoi : le concept, une erreur de calcul, une mauvaise hypothèse ? relis la liste souvent et tu referas [[plus jamais la même erreur.]]"},
 7:{"T1":"dessine ce qui se passe","T2":"esquisse les forces, fais le schéma, trace le graphe, imagine comment les choses bougent. c'est [[bien plus facile]] à voir que de fixer des équations en espérant."}},
 app=("comprends le contexte",["la physique, c'est plus simple quand tu sais d'où elle vient : qui a découvert quoi, et pourquoi ça a tout changé.","moi, j'apprends un truc par jour en 5 min sur [[l'appli Sophia]] : histoire, sciences, philo. aujourd'hui : pourquoi camus imagine sisyphe heureux.","c'est pas un manuel, c'est la culture qui rend le reste plus facile à retenir."])),
"en":dict(t="10/10 ways to get stupidly good at physics",st="(save this)",
 n={2:{"T1":"Understand concepts before formulas","T2":"Let's use the formula for force (f = ma) as an example. Don't just memorize what mass and acceleration mean. Say a paper pellet and an SUV both hit you at 30 mph. One gives you a bruise; the other gives you a very expensive hospital visit, because the SUV has [[vastly more mass]], so it exerts more force on you."},
 3:{"T1":"Learn to derive equations","T2":"Formulas aren't random letters. Find out where they come from and how they connect to other principles. Once you can derive an equation, [[you don't need to memorise it.]] A cool and easy way to start is with the dimensional analysis table."},
 5:{"T1":"Experiment whenever you can","T2":"Build a simple circuit, drop different things off a table, play with magnets and annoy whoever you live with. Watching a principle happen in front of you makes it [[a whole lot easier to understand]] than reading about it. My first one was the method Eratosthenes used to measure Earth's circumference. It didn't work, but I still remember how he did it."},
 6:{"T1":"Keep an error log","T2":"Every time you get a question wrong, write down what went wrong and why. Was it the concept, a maths mistake or a bad assumption? Review the list regularly and you'll [[stop making the same mistake twice.]]"},
 7:{"T1":"Draw what's happening","T2":"Sketch the forces, draw the diagram, plot the graph and picture how things move. It's [[much easier]] to see what's going on than to stare at equations and hope."}},
 app=("Learn the story behind it",["Physics gets easier when you know where it comes from: who discovered what, and why it changed everything.","I learn one thing a day in 5 min on [[the Sophia app]]: history, science, philosophy. Today: why the Renaissance started in Italy.","It's not a textbook, it's the background that makes the rest stick."])),
"es":dict(t="10/10 formas de ser absurdamente bueno en física",st="(guárdalo)",
 n={2:{"T1":"entiende los conceptos antes que las fórmulas","T2":"usemos la fórmula de la fuerza (f = ma). no te limites a memorizar qué son masa y aceleración. una bolita de papel y un SUV te golpean a 50 km/h: uno te deja un moratón, el otro te manda al hospital, porque el SUV tiene [[muchísima más masa]] y ejerce mucha más fuerza sobre ti."},
 3:{"T1":"aprende a deducir ecuaciones","T2":"las fórmulas no son letras al azar. descubre de dónde salen y cómo se conectan con otros principios. cuando sabes deducir una ecuación, [[ya no tienes que memorizarla.]] una forma fácil de empezar es la tabla de análisis dimensional."},
 5:{"T1":"experimenta siempre que puedas","T2":"monta un circuito sencillo, tira cosas desde la mesa, juega con imanes y molesta a quien viva contigo. ver un principio delante de ti es [[mucho más fácil de entender]] que leer sobre él. mi primer experimento fue el método de eratóstenes para medir la circunferencia de la tierra. salió mal, pero sigo recordando cómo lo hizo."},
 6:{"T1":"lleva un registro de errores","T2":"cada vez que falles una pregunta, apunta qué salió mal y por qué: ¿el concepto, un error de cálculo o una mala suposición? repasa la lista a menudo y [[dejarás de cometer el mismo error dos veces.]]"},
 7:{"T1":"dibuja lo que está pasando","T2":"esboza las fuerzas, haz el diagrama, traza la gráfica e imagina cómo se mueven las cosas. es [[mucho más fácil]] verlo que mirar ecuaciones y rezar."}},
 app=("aprende la historia detrás",["la física es más fácil cuando sabes de dónde viene: quién descubrió qué y por qué lo cambió todo.","yo aprendo algo cada día en 5 min con [[la app Sophia]]: historia, ciencia, filosofía. hoy: por qué el cielo es azul.","no es un libro de texto, es el contexto que hace que lo demás se quede."])),
"tr":dict(t="fizikte saçma derecede iyi olmanın 10/10 yolu",st="(bunu kaydet)",
 n={2:{"T1":"formüllerden önce kavramları anla","T2":"kuvvet formülünü (f = ma) örnek alalım. kütle ve ivmenin ne demek olduğunu ezberlemekle kalma. bir kâğıt topu ve bir SUV sana 50 km/s hızla çarpsın: biri morluk bırakır, diğeri seni hastanelik eder, çünkü SUV'un [[çok daha fazla kütlesi]] var, sana çok daha fazla kuvvet uygular."},
 3:{"T1":"denklemleri türetmeyi öğren","T2":"formüller rastgele harfler değil. nereden geldiklerini ve diğer ilkelere nasıl bağlandıklarını bul. bir denklemi türetebildiğinde artık [[ezberlemen gerekmez]] ve başlamak için kolay bir yol var: boyut analizi tablosu."},
 5:{"T1":"fırsat buldukça deney yap","T2":"basit bir devre kur, masadan farklı şeyler düşür, mıknatıslarla oyna ve ev arkadaşlarını delirt. bir ilkenin gözünün önünde gerçekleştiğini görmek, onu okumaktan [[çok daha kolay anlaşılır.]] ilk deneyim eratosthenes'in dünya'nın çevresini ölçme yöntemiydi. tutmadı ama nasıl yaptığını hâlâ hatırlıyorum."},
 6:{"T1":"bir hata defteri tut","T2":"bir soruyu her yanlış yaptığında neyin ters gittiğini ve nedenini yaz: kavram mı, hesap hatası mı, yanlış bir varsayım mı? listeyi düzenli tekrar et, [[aynı hatayı iki kez yapmazsın.]]"},
 7:{"T1":"olanı çiz","T2":"kuvvetleri karala, şemayı çiz, grafiği oluştur ve şeylerin nasıl hareket ettiğini hayal et. denklemlere bakıp umut etmekten [[çok daha kolay]] görürsün."}},
 app=("arkasındaki hikâyeyi öğren",["fizik, nereden geldiğini bilince daha kolaylaşıyor: kim neyi keşfetti ve neden her şeyi değiştirdi.","ben her gün [[Sophia uygulamasında]] 5 dakikada bir şey öğreniyorum: tarih, bilim, felsefe. bugün: rönesans neden italya'da başladı.","bir ders kitabı değil, gerisini akılda tutmayı kolaylaştıran arka plan."])),
"pt-BR":dict(t="10/10 jeitos de ficar absurdamente bom em física",st="(salva isso)",
 n={2:{"T1":"entenda os conceitos antes das fórmulas","T2":"vamos usar a fórmula da força (f = ma). não decore só o que é massa e aceleração. uma bolinha de papel e um SUV te atingem a 50 km/h: um deixa um roxo, o outro te manda pro hospital, porque o SUV tem [[muito mais massa]] e faz muito mais força em você."},
 3:{"T1":"aprenda a deduzir equações","T2":"fórmulas não são letras aleatórias. descubra de onde vêm e como se ligam a outros princípios. quando você sabe deduzir uma equação, [[não precisa decorar.]] um jeito fácil de começar é a tabela de análise dimensional."},
 5:{"T1":"faça experimentos sempre que puder","T2":"monte um circuito simples, derrube coisas da mesa, brinque com ímãs e irrite quem mora com você. ver um princípio acontecer na sua frente é [[muito mais fácil de entender]] do que ler sobre ele. o meu primeiro foi o método de eratóstenes para medir a circunferência da terra. deu errado, mas ainda lembro como ele fez."},
 6:{"T1":"mantenha um caderno de erros","T2":"toda vez que errar uma questão, anote o que deu errado e por quê: o conceito, um erro de conta ou uma suposição errada? revise a lista sempre e você [[para de cometer o mesmo erro duas vezes.]]"},
 7:{"T1":"desenhe o que está acontecendo","T2":"rabisque as forças, faça o diagrama, trace o gráfico e imagine como as coisas se movem. é [[muito mais fácil]] ver do que encarar equações e torcer."}},
 app=("aprenda a história por trás",["física fica mais fácil quando você sabe de onde ela vem: quem descobriu o quê e por que isso mudou tudo.","eu aprendo uma coisa por dia em 5 min no [[app Sophia]]: história, ciência, filosofia. hoje: por que o renascimento começou na itália.","não é um livro didático, é o contexto que faz o resto ficar na cabeça."])),
}
for l,c in T1.items():
  d={"post_id":P1,"slides":{}}
  d["slides"]["1"]=cover(['00bde499','33bc5688','11aafc4a'],'598805a2',c['t'],c['st'])
  for s in (2,3,5,6,7): d["slides"][str(s)]=normal(EN1[s],c['n'][s],IMG1[s])
  titre,paras=c['app']; d["slides"]["4"]=appslide(l,titre,paras,[380,640,900])
  d["slides"]=dict(sorted(d["slides"].items(),key=lambda x:int(x[0])))
  json.dump(d,open(f'posts/{P1}.{l}.json','w'),ensure_ascii=False,indent=1)

# ---------- smart again ----------
P2="7712951007180868872"
EN2={2:{"T1":["Study a painting for 10","minutes each week."],"T2":["Pick a painting and stare at","it for 10 minutes. Examine","the colours, composition,","tiny details, symbolism, and","the things you probably","would've missed if you","glanced at it for three","seconds."],"T3":["It teaches you to observe."]},
3:{"T1":["Keep a “stupid things”","journal"],"T2":["Whenever you come across something","you don't understand, write it down. Could","be a weird fact, an unfamiliar word, or why","elephants can't fly. Write em all down and","investigate at least one question every","week."]},
4:{"T1":["Read scientific papers","occasionally"],"T2":["Yeah, you probably won't","know what homeostasis or","morphogenesis means, but","that's the point. Pay attention","to the research question,","methodology, findings, and","whether the conclusions","make sense. And make sure","you get your thumbs ready"]},
5:{"T1":["Read hard books"],"T2":["Pick up books that introduce unfamiliar concepts,","challenge your assumptions, or make you pause","every three paragraphs to figure out what the hell","you just read. The Communist Manifesto was the","first hard book I read, and I had to Google what","bourgeoisie meant every 5 minutes, lol."]},
6:{"T1":["Play strategy games"],"T2":["If you're gonna have fun, at least get smarter when","you're at it. Play more chess, Go, bridge, or anything","that forces you to think several moves ahead. They","teach you to anticipate consequences, recognise","patterns, and consider possibilities before making","decisions."]}}
IMG2={2:'25e6cba4',3:'00b3be1d',4:'341721da',5:'04f592c7',6:'1098d754'}
T2={
"fr":dict(t="10/10 habitudes pour redevenir intelligent",st="(édition niche #2)",
 n={2:{"T1":"un tableau, 10 minutes par semaine","T2":"choisis un tableau et regarde-le 10 minutes. les couleurs, la composition, les petits détails, les symboles, tout ce que t'aurais raté en le regardant [[trois secondes.]]","T3":"ça t'apprend à observer."},
 3:{"T1":"tiens un carnet des « trucs bêtes »","T2":"dès que tu tombes sur un truc que tu comprends pas, note-le : un fait bizarre, un mot inconnu, pourquoi les éléphants sautent pas. note tout et [[creuse au moins une question par semaine.]]"},
 4:{"T1":"lis des articles scientifiques de temps en temps","T2":"oui, tu sauras sûrement pas ce que veut dire homéostasie, et c'est le but. regarde la question de recherche, la méthode, les résultats, et si les conclusions tiennent. et prépare tes pouces, [[tu vas googler à fond.]]"},
 5:{"T1":"lis des livres difficiles","T2":"prends des livres qui t'apprennent des concepts nouveaux, qui bousculent tes certitudes ou qui te font t'arrêter tous les trois paragraphes pour comprendre ce que tu viens de lire. mon premier, c'était le manifeste du parti communiste, et je googlais « bourgeoisie » [[toutes les 5 minutes.]]"},
 6:{"T1":"joue à des jeux de stratégie","T2":"quitte à t'amuser, autant devenir plus malin. échecs, go, bridge, tout ce qui te force à penser plusieurs coups à l'avance. ça t'apprend à [[anticiper les conséquences]], repérer des schémas et peser les options avant de décider."}},
 app=("prends ta dose de savoir",["t'as sûrement des dizaines de trucs qui te rendent curieux sans que t'aies jamais pris le temps : les civilisations anciennes, la physique quantique, comment pensent les pieuvres.","le problème, c'est qu'apprendre un sujet veut souvent dire des heures de vidéos et d'articles.","moi, c'est une leçon de 5 min par jour sur [[l'appli Sophia.]] aujourd'hui : pourquoi camus imagine sisyphe heureux."])),
"en":dict(t="10/10 habits to become smart again",st="(niche edition #2)",
 n={2:{"T1":"Study a painting for 10 minutes each week.","T2":"Pick a painting and stare at it for 10 minutes. Examine the colours, composition, tiny details, symbolism, and the things you probably would've missed if you glanced at it for [[three seconds.]]","T3":"It teaches you to observe."},
 3:{"T1":"Keep a “stupid things” journal","T2":"Whenever you come across something you don't understand, write it down. Could be a weird fact, an unfamiliar word, or why elephants can't jump. Write em all down and [[investigate at least one question every week.]]"},
 4:{"T1":"Read scientific papers occasionally","T2":"Yeah, you probably won't know what homeostasis means, but that's the point. Pay attention to the research question, methodology, findings, and whether the conclusions make sense. And get your thumbs ready because [[you'll Google like hell.]]"},
 5:{"T1":"Read hard books","T2":"Pick up books that introduce unfamiliar concepts, challenge your assumptions, or make you pause every three paragraphs to figure out what you just read. The Communist Manifesto was the first hard book I read, and I had to Google what bourgeoisie meant [[every 5 minutes]], lol."},
 6:{"T1":"Play strategy games","T2":"If you're gonna have fun, at least get smarter while you're at it. Play chess, Go, bridge, or anything that forces you to think several moves ahead. They teach you to [[anticipate consequences]], recognise patterns, and consider possibilities before deciding."}},
 app=("Microdose knowledge",["You probably have dozens of things you've been curious about but never got around to learning: ancient civilizations, quantum physics, how octopuses think.","The problem is that learning something usually means digging through hours of videos and articles.","Mine is a 5-minute lesson a day on [[the Sophia app.]] Today: why the Renaissance started in Italy."])),
"de":dict(t="10/10 Gewohnheiten, um wieder schlau zu werden",st="(Nischen-Edition #2)",
 n={2:{"T1":"Ein Gemälde, 10 Minuten pro Woche","T2":"Such dir ein Gemälde aus und schau es 10 Minuten lang an. Farben, Komposition, winzige Details, Symbolik und alles, was du bei [[drei Sekunden]] Hinschauen verpasst hättest.","T3":"So lernst du zu beobachten."},
 3:{"T1":"Führ ein „dumme Fragen“-Heft","T2":"Wenn du auf etwas stößt, das du nicht verstehst, schreib es auf: ein seltsamer Fakt, ein unbekanntes Wort, warum Elefanten nicht springen. Schreib alles auf und [[geh jede Woche mindestens einer Frage nach.]]"},
 4:{"T1":"Lies ab und zu wissenschaftliche Studien","T2":"Klar, du weißt wahrscheinlich nicht, was Homöostase heißt, und genau darum geht's. Achte auf die Forschungsfrage, die Methode, die Ergebnisse und ob die Schlüsse Sinn ergeben. Und mach dich bereit, [[du wirst viel googeln.]]"},
 5:{"T1":"Lies schwierige Bücher","T2":"Nimm Bücher, die dir neue Konzepte zeigen, deine Annahmen infrage stellen oder dich alle drei Absätze anhalten lassen, um zu verstehen, was du gerade gelesen hast. Mein erstes war das Kommunistische Manifest, und ich hab [[alle 5 Minuten]] gegoogelt, was Bourgeoisie heißt."},
 6:{"T1":"Spiel Strategiespiele","T2":"Wenn du schon Spaß hast, werd dabei wenigstens schlauer. Schach, Go, Bridge oder alles, was dich mehrere Züge vorausdenken lässt. Du lernst, [[Folgen vorherzusehen]], Muster zu erkennen und Möglichkeiten abzuwägen, bevor du entscheidest."}},
 app=("Wissen in kleinen Dosen",["Du hast bestimmt Dutzende Dinge, die dich neugierig machen, für die du dir aber nie Zeit genommen hast: alte Zivilisationen, Quantenphysik, wie Oktopusse denken.","Das Problem: etwas zu lernen heißt meistens, sich durch Stunden an Videos und Artikeln zu wühlen.","Bei mir ist es eine 5-Minuten-Lektion pro Tag in [[der Sophia-App.]] Heute: was der Urknall eigentlich war."])),
"it":dict(t="10/10 abitudini per tornare intelligenti",st="(edizione di nicchia #2)",
 n={2:{"T1":"Un quadro, 10 minuti a settimana","T2":"Scegli un quadro e guardalo per 10 minuti. Colori, composizione, piccoli dettagli, simbolismo e tutto quello che ti saresti perso guardandolo per [[tre secondi.]]","T3":"Ti insegna a osservare."},
 3:{"T1":"Tieni un diario delle “cose stupide”","T2":"Ogni volta che trovi qualcosa che non capisci, scrivilo: un fatto strano, una parola sconosciuta, perché gli elefanti non saltano. Scrivi tutto e [[approfondisci almeno una domanda a settimana.]]"},
 4:{"T1":"Leggi ogni tanto articoli scientifici","T2":"Sì, probabilmente non saprai cosa vuol dire omeostasi, ed è proprio questo il punto. Guarda la domanda di ricerca, il metodo, i risultati e se le conclusioni hanno senso. E prepara i pollici, perché [[cercherai su Google di continuo.]]"},
 5:{"T1":"Leggi libri difficili","T2":"Scegli libri che ti presentano concetti nuovi, mettono in dubbio le tue idee o ti fanno fermare ogni tre paragrafi per capire cosa hai appena letto. Il mio primo è stato il Manifesto del Partito Comunista, e cercavo cosa volesse dire borghesia [[ogni 5 minuti.]]"},
 6:{"T1":"Gioca a giochi di strategia","T2":"Se proprio devi divertirti, almeno diventa più sveglio. Scacchi, Go, bridge o qualsiasi cosa ti costringa a pensare a più mosse di distanza. Ti insegnano ad [[anticipare le conseguenze]], riconoscere schemi e valutare le possibilità prima di decidere."}},
 app=("Sapere a piccole dosi",["Probabilmente hai decine di cose che ti incuriosiscono ma che non hai mai approfondito: civiltà antiche, fisica quantistica, come pensano i polpi.","Il problema è che imparare qualcosa di solito vuol dire scavare tra ore di video e articoli.","La mia è una lezione di 5 minuti al giorno sull'[[app Sophia.]] Oggi: perché la porpora era il colore dei re."])),
"da":dict(t="10/10 vaner, der gør dig klog igen",st="(niche-udgave #2)",
 n={2:{"T1":"Et maleri, 10 minutter om ugen","T2":"Vælg et maleri og stir på det i 10 minutter. Farverne, kompositionen, de små detaljer, symbolikken og alt det, du ville have overset, hvis du kun kiggede i [[tre sekunder.]]","T3":"Det lærer dig at observere."},
 3:{"T1":"Før en „dumme spørgsmål“-dagbog","T2":"Hver gang du støder på noget, du ikke forstår, så skriv det ned: et mærkeligt faktum, et ukendt ord, hvorfor elefanter ikke kan hoppe. Skriv det hele ned og [[undersøg mindst ét spørgsmål om ugen.]]"},
 4:{"T1":"Læs videnskabelige artikler en gang imellem","T2":"Ja, du ved nok ikke, hvad homeostase betyder, og det er pointen. Læg mærke til forskningsspørgsmålet, metoden, resultaterne og om konklusionerne giver mening. Og gør tommelfingrene klar, for [[du kommer til at google løs.]]"},
 5:{"T1":"Læs svære bøger","T2":"Vælg bøger, der introducerer nye begreber, udfordrer dine antagelser eller får dig til at stoppe hvert tredje afsnit for at forstå, hvad du lige har læst. Min første var Det Kommunistiske Manifest, og jeg googlede, hvad bourgeoisi betød, [[hvert 5. minut.]]"},
 6:{"T1":"Spil strategispil","T2":"Hvis du alligevel skal hygge dig, så bliv i det mindste klogere imens. Skak, go, bridge eller alt, der tvinger dig til at tænke flere træk frem. Det lærer dig at [[forudse konsekvenser]], se mønstre og overveje muligheder, før du beslutter dig."}},
 app=("Viden i små doser",["Du har sikkert snesevis af ting, du er nysgerrig på, men aldrig har fået lært: oldtidens civilisationer, kvantefysik, hvordan blæksprutter tænker.","Problemet er, at det at lære noget normalt betyder timevis af videoer og artikler.","Min er en 5-minutters lektion om dagen i [[Sophia-appen.]] I dag: hvorfor renæssancen begyndte i Italien."])),
}
for l,c in T2.items():
  d={"post_id":P2,"slides":{}}
  d["slides"]["1"]=cover(['14165ea4','032e018c','03a46d36'],'027656c7',c['t'],c['st'])
  for s in (2,3,4,5,6): d["slides"][str(s)]=normal(EN2[s],c['n'][s],IMG2[s])
  titre,paras=c['app']; d["slides"]["7"]=appslide(l,titre,paras,[352,700,960])
  json.dump(d,open(f'posts/{P2}.{l}.json','w'),ensure_ascii=False,indent=1)
print('ok')
