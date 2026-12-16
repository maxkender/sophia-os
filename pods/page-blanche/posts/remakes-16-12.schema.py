import json,re
CAP={'fr':('assets/sophia/fr/lecon.jpg',[0,120,739,890]),'en':('assets/sophia/en/lecon.jpg',[0,150,924,1113]),'de':('assets/sophia/de/lecon.jpg',[0,150,924,1113]),
     'es':('assets/sophia/es/accueil.jpg',[0,120,739,890]),'it':('assets/sophia/it/accueil.jpg',[0,120,739,890]),'pt-BR':('assets/sophia/en/lecon.jpg',[0,150,924,1113])}
APP='assets/sophia/appstore.jpg'
def P(t): return re.sub(r'\]\]([.,:;!?”“»«"]+)',r'\1]]',t)
def T(lines,texte): return {"en":lines,"texte":P(texte)}
def norm(textes,sc=None):
  s={"textes":textes,"images":{"I1":"garder"}}
  if sc: s["scissions"]=sc
  return s
def schema(els,app=False,fond="#ffffff"): return {"textes":{},"images":({"X":"sophia_capture"} if app else {}),"schema":{"fond":fond,"elements":els}}
def tx(x,y,l,t,s,**k): d={"t":"texte","x":x,"y":y,"l":l,"taille":s,"texte":P(t)}; d.update(k); return d
def im(x,y,l,h,src,b=None):
  d={"t":"image","x":x,"y":y,"l":l,"h":h,"source":src}
  if b: d["boite"]=b
  return d
def corps(paras,y0,taille=33,l=970,x=55,gap=40):
  # place paragraphs one after another (estimate height)
  el=[]; y=y0
  for p in paras:
    el.append(tx(x,y,l,p,taille,interligne=1.3))
    cpl=l/(taille*0.5); n=max(1,int(len(p)/cpl)+1); y+=int(n*taille*1.3)+gap
  return el,y

# ---------- J : 7715302227363024136 (Patrick Jane) ----------
J="7715302227363024136"; SJ=f"sources/{J}_"
JB={2:[445,801,573,495],3:[470,901,573,409],4:[536,969,507,339],6:[531,901,512,407],7:[552,888,491,382]}
JL={
"en":["10/10 habits to steal from Patrick Jane","(genius edition)",{
 2:("Pay attention to details",["Remember people's names, the things they mention in passing and small changes in their behaviour. If a friend tells you they're preparing for an important interview, remember to ask how it went. My friends get surprised each time I bring up something they only mentioned once months ago, haha."]),
 3:("Think several steps ahead",["Before making a decision, consider how other people might react and what those reactions could lead to. If you're negotiating with someone, for example, don't just think about what you'll say.","Consider how they'll respond, what they'll probably ask next and how you'll handle it. It's not overthinking if you use it the right way."]),
 4:("Observe before you speak",["Most people are so busy thinking about what they're going to say that they barely notice what's happening around them. Patrick Jane does the opposite: he pays attention to expressions, tone of voice, posture and little behavioural patterns.","Make a habit of observing before jumping to conclusions. You'll start noticing things other people overlook."]),
 5:("Become ridiculously curious",["Patrick Jane's knowledge of human behaviour, psychology and random subjects gives him an edge in almost every situation. Explore unfamiliar subjects and learn things simply because they fascinate you.","Mine: 5 min a day on [[the Sophia app]]. Today: why the Renaissance started in Italy."]),
 6:("Question your assumptions",["Your first interpretation of a situation isn't necessarily the right one. Someone being quiet doesn't automatically mean they're upset with you. A confident person isn't necessarily competent, and a popular opinion isn't necessarily true.","Get into the habit of separating what you know from what you merely assume."]),
 7:("Ask better questions",["Don't settle for the first answer someone gives you. Ask follow-up questions that make people explain their reasoning. Instead of asking whether they enjoyed a movie, ask what they actually liked about it. The more specific your questions, the more interesting your conversations get."])}],
"fr":["10/10 habitudes à voler à Patrick Jane","(édition génie)",{
 2:("Fais attention aux détails",["Retiens les prénoms, les choses qu'on dit en passant et les petits changements de comportement. Si un ami te dit qu'il prépare un entretien important, pense à lui demander comment ça s'est passé. Mes amis sont surpris à chaque fois que je ressors un truc qu'ils ont dit une seule fois il y a des mois, haha."]),
 3:("Pense plusieurs coups à l'avance",["Avant de décider, demande-toi comment les autres vont réagir et à quoi ces réactions peuvent mener. Si tu négocies avec quelqu'un, par exemple, ne pense pas seulement à ce que tu vas dire.","Pense à ce qu'il va répondre, à ce qu'il va sûrement demander ensuite et à comment tu vas gérer. C'est pas trop réfléchir si tu le fais bien."]),
 4:("Observe avant de parler",["La plupart des gens sont tellement occupés à penser à ce qu'ils vont dire qu'ils remarquent à peine ce qui se passe autour. Patrick Jane fait l'inverse : il regarde les expressions, le ton de la voix, la posture et les petites habitudes.","Prends l'habitude d'observer avant de tirer des conclusions. Tu vas remarquer ce que les autres ratent."]),
 5:("Deviens ridiculement curieux",["Ce que Patrick Jane sait du comportement humain, de la psychologie et de mille sujets lui donne un avantage presque partout. Explore des sujets inconnus et apprends des choses juste parce qu'elles te fascinent.","Moi : 5 min par jour sur [[l'appli Sophia]]. Aujourd'hui : pourquoi Camus imagine Sisyphe heureux."]),
 6:("Remets en question tes suppositions",["Ta première lecture d'une situation n'est pas forcément la bonne. Quelqu'un de silencieux ne t'en veut pas forcément. Une personne sûre d'elle n'est pas forcément compétente, et une opinion populaire n'est pas forcément vraie.","Prends l'habitude de séparer ce que tu sais de ce que tu supposes."]),
 7:("Pose de meilleures questions",["Ne te contente pas de la première réponse. Pose des questions de relance qui poussent les gens à expliquer leur raisonnement. Au lieu de demander si quelqu'un a aimé un film, demande ce qu'il a vraiment aimé dedans. Plus tes questions sont précises, plus tes conversations deviennent intéressantes."])}],
"de":["10/10 Gewohnheiten, die du Patrick Jane klauen solltest","(Genie-Edition)",{
 2:("Achte auf Details",["Merk dir Namen, Dinge, die nebenbei erwähnt werden, und kleine Veränderungen im Verhalten. Wenn ein Freund erzählt, dass er sich auf ein wichtiges Vorstellungsgespräch vorbereitet, frag später, wie es lief. Meine Freunde sind jedes Mal überrascht, wenn ich etwas anspreche, das sie vor Monaten nur einmal erwähnt haben, haha."]),
 3:("Denk mehrere Züge voraus",["Bevor du entscheidest, überleg, wie andere reagieren könnten und wohin das führen kann. Wenn du zum Beispiel verhandelst, denk nicht nur daran, was du sagen wirst.","Überleg, wie sie antworten, was sie als Nächstes fragen und wie du damit umgehst. Das ist kein Overthinking, wenn du es richtig nutzt."]),
 4:("Beobachte, bevor du sprichst",["Die meisten sind so damit beschäftigt, was sie sagen wollen, dass sie kaum merken, was um sie herum passiert. Patrick Jane macht das Gegenteil: Er achtet auf Mimik, Tonfall, Haltung und kleine Verhaltensmuster.","Gewöhn dir an zu beobachten, bevor du Schlüsse ziehst. Du wirst Dinge bemerken, die andere übersehen."]),
 5:("Werd lächerlich neugierig",["Patrick Janes Wissen über menschliches Verhalten, Psychologie und alle möglichen Themen verschafft ihm fast überall einen Vorteil. Erkunde fremde Themen und lerne Dinge, einfach weil sie dich faszinieren.","Bei mir: 5 Minuten am Tag in [[der Sophia-App]]. Heute: wie der Urknall ablief."]),
 6:("Hinterfrag deine Annahmen",["Deine erste Deutung einer Situation ist nicht unbedingt die richtige. Wenn jemand still ist, heißt das nicht automatisch, dass er sauer auf dich ist. Selbstbewusst heißt nicht kompetent, und eine beliebte Meinung ist nicht automatisch wahr.","Gewöhn dir an, zu trennen, was du weißt und was du nur annimmst."]),
 7:("Stell bessere Fragen",["Gib dich nicht mit der ersten Antwort zufrieden. Stell Nachfragen, damit Leute ihre Gedanken erklären. Statt zu fragen, ob jemandem ein Film gefallen hat, frag, was genau ihm gefallen hat. Je genauer deine Fragen, desto spannender deine Gespräche."])}],
"it":["10/10 abitudini da rubare a Patrick Jane","(edizione genio)",{
 2:("Fai attenzione ai dettagli",["Ricorda i nomi, le cose dette di sfuggita e i piccoli cambiamenti nel comportamento. Se un amico ti dice che si sta preparando per un colloquio importante, ricordati di chiedergli com'è andata. I miei amici si stupiscono ogni volta che tiro fuori qualcosa che hanno detto una volta sola mesi fa, haha."]),
 3:("Pensa a più mosse di distanza",["Prima di decidere, chiediti come potrebbero reagire gli altri e dove possono portare quelle reazioni. Se stai trattando con qualcuno, per esempio, non pensare solo a cosa dirai tu.","Pensa a come risponderà, a cosa chiederà dopo e a come lo gestirai. Non è pensare troppo, se lo usi nel modo giusto."]),
 4:("Osserva prima di parlare",["La maggior parte delle persone è così presa da cosa dire che quasi non nota cosa succede intorno. Patrick Jane fa l'opposto: guarda le espressioni, il tono di voce, la postura e i piccoli schemi di comportamento.","Prendi l'abitudine di osservare prima di trarre conclusioni. Inizierai a notare cose che gli altri non vedono."]),
 5:("Diventa ridicolmente curioso",["Quello che Patrick Jane sa di comportamento umano, psicologia e mille argomenti gli dà un vantaggio quasi ovunque. Esplora argomenti nuovi e impara cose solo perché ti affascinano.","Io: 5 minuti al giorno sull'[[app Sophia]]. Oggi: perché la porpora era il colore dei re."]),
 6:("Metti in dubbio le tue supposizioni",["La tua prima lettura di una situazione non è per forza quella giusta. Se qualcuno è silenzioso, non vuol dire che ce l'abbia con te. Una persona sicura di sé non è per forza competente, e un'opinione popolare non è per forza vera.","Abituati a separare ciò che sai da ciò che semplicemente supponi."]),
 7:("Fai domande migliori",["Non accontentarti della prima risposta. Fai domande di approfondimento che spingano le persone a spiegare il loro ragionamento. Invece di chiedere se un film è piaciuto, chiedi cosa è piaciuto davvero. Più le tue domande sono precise, più le conversazioni diventano interessanti."])}],
"pt-BR":["10/10 hábitos para roubar do Patrick Jane","(edição gênio)",{
 2:("Preste atenção aos detalhes",["Lembre os nomes das pessoas, as coisas que elas falam de passagem e as pequenas mudanças no comportamento. Se um amigo diz que está se preparando para uma entrevista importante, lembre de perguntar como foi. Meus amigos se surpreendem toda vez que eu falo de algo que eles mencionaram uma vez só, meses atrás, haha."]),
 3:("Pense vários passos à frente",["Antes de decidir, pense em como os outros podem reagir e aonde essas reações podem levar. Se você está negociando com alguém, por exemplo, não pense só no que você vai dizer.","Pense em como ele vai responder, no que provavelmente vai perguntar depois e em como você vai lidar. Não é pensar demais se você usa do jeito certo."]),
 4:("Observe antes de falar",["A maioria das pessoas está tão ocupada pensando no que vai dizer que mal percebe o que acontece ao redor. Patrick Jane faz o contrário: presta atenção nas expressões, no tom de voz, na postura e nos pequenos padrões de comportamento.","Crie o hábito de observar antes de tirar conclusões. Você vai começar a notar coisas que os outros deixam passar."]),
 5:("Fique ridiculamente curioso",["O que Patrick Jane sabe de comportamento humano, psicologia e mil assuntos dá a ele vantagem em quase toda situação. Explore assuntos desconhecidos e aprenda coisas só porque elas te fascinam.","O meu: 5 min por dia no [[app Sophia]]. Hoje: por que o Renascimento começou na Itália."]),
 6:("Questione suas suposições",["Sua primeira leitura de uma situação não é necessariamente a certa. Alguém quieto não está necessariamente chateado com você. Uma pessoa confiante não é necessariamente competente, e uma opinião popular não é necessariamente verdadeira.","Crie o hábito de separar o que você sabe do que você só supõe."]),
 7:("Faça perguntas melhores",["Não se contente com a primeira resposta. Faça perguntas de acompanhamento que levem as pessoas a explicar o raciocínio. Em vez de perguntar se alguém gostou de um filme, pergunte do que ela realmente gostou. Quanto mais específicas suas perguntas, mais interessantes ficam suas conversas."])}],
}
def postJ(l):
  t,st,S0=JL[l]; cp,cb=CAP[l]; S={}
  crops=[[170,0,200,190],[700,0,240,190],[40,690,290,290],[770,690,310,310]]
  el=[]
  for k,c in enumerate(crops): el.append(im(110+(k%2)*440,80+(k//2)*440,420,420,SJ+"1.jpg",c))
  el+=[tx(60,990,960,t,60,align="centre"),tx(60,1180,960,st,32,align="centre")]
  S["1"]=schema(el)
  for n in range(2,8):
    ti,paras=S0[n]
    if n==5:
      els=[tx(60,200,960,ti,56,align="centre")]
      e,y=corps([paras[0]],360); els+=e
      els+=[tx(55,y+20,500,paras[1],33,interligne=1.3),im(600,y,420,506,cp,cb),{"t":"image","x":55,"y":y+260,"l":420,"h":170,"source":APP}]
      S["5"]=schema(els,app=True)
    else:
      b=JB[n]; els=[tx(60,200,960,ti,56,align="centre")]
      e,y=corps(paras,360); els+=e
      yy=max(b[1],y); h=min(b[3],1340-yy)
      els.append(im(b[0],yy,b[2],h,SJ+f"{n}.jpg",b))
      S[str(n)]=schema(els)
  return S

# ---------- U : 7715302566162074888 (unrecognizable) ----------
U="7715302566162074888"; SU=f"sources/{U}_"
UL={
"en":["how to become UNRECOGNIZABLE in 3 months","(college edition)",{
 2:("learn to speak up for yourself","ask questions in class, talk to your professors when you're stuck, and stop pretending you understand something just to avoid looking stupid. if you need help, ask for it. if you disagree, explain why. looking stupid is way better than being stupid."),
 3:("move your body consistently","lift a few times a week, play a sport, or walk more between classes. pick something you can keep doing even when college gets busy. three months of consistency will do more for you than one intense week followed by two months of avoiding exercise."),
 4:("get your sleep schedule under control","you don't need to become a 5 a.m. person. you just gotta stop adding an extra 30 minutes after the time you said you'd sleep. wake up around the same time, and don't sacrifice a whole night's sleep for something you could've started earlier. you'll feel it in your mood, focus and energy first."),
 5:("stop saying yes to everything","you don't have to attend every party, join every group project, or accept every invitation just because someone asked. choose what you want to do, and protect the time you need for school, sleep, and yourself. being social is good. being permanently unavailable to yourself isn't."),
 6:("become a familiar face somewhere","go to the same club meetings, attend campus events, or study in a shared space regularly. you don't have to be the most interesting person in every room. just show up often enough that people start recognising you. familiarity makes starting conversations a lot less awkward.")},
 "learn beyond your syllabus",["you probably have a list of things you're curious about but never have time for: art, history, how the universe began.","i do one 5-minute lesson a day on [[the Sophia app]] between classes. today: why the renaissance started in italy.","three months of that and you'll have something to say in every conversation."]],
"fr":["comment devenir MÉCONNAISSABLE en 3 mois","(édition fac)",{
 2:("apprends à prendre la parole","pose des questions en cours, va voir tes profs quand tu bloques, et arrête de faire semblant de comprendre juste pour ne pas avoir l'air bête. si t'as besoin d'aide, demande. si t'es pas d'accord, explique pourquoi. avoir l'air bête vaut bien mieux que l'être."),
 3:("bouge ton corps régulièrement","de la muscu quelques fois par semaine, un sport, ou plus de marche entre les cours. choisis un truc que tu peux tenir même quand la fac s'accélère. trois mois de régularité feront plus pour toi qu'une semaine intense suivie de deux mois à fuir le sport."),
 4:("reprends ton sommeil en main","pas besoin de devenir quelqu'un qui se lève à 5 h. arrête juste d'ajouter 30 minutes après l'heure où t'avais dit que tu dormirais. lève-toi à peu près à la même heure, et ne sacrifie pas une nuit entière pour un truc que t'aurais pu commencer plus tôt. ton humeur, ta concentration et ton énergie le sentiront en premier."),
 5:("arrête de dire oui à tout","t'es pas obligé d'aller à chaque soirée, de rejoindre chaque projet de groupe ou d'accepter chaque invitation juste parce qu'on te l'a proposé. choisis ce que tu veux faire, et protège le temps qu'il te faut pour les cours, le sommeil et toi. être sociable, c'est bien. être toujours indisponible pour toi-même, non."),
 6:("deviens un visage familier quelque part","va aux mêmes réunions d'asso, aux événements du campus, ou révise régulièrement dans un espace partagé. pas besoin d'être la personne la plus intéressante de chaque pièce. viens juste assez souvent pour qu'on te reconnaisse. la familiarité rend les débuts de conversation beaucoup moins gênants.")},
 "apprends au-delà du programme",["t'as sûrement une liste de trucs qui te rendent curieux sans jamais trouver le temps : l'art, l'histoire, comment l'univers a commencé.","je fais une leçon de 5 minutes par jour sur [[l'appli Sophia]] entre deux cours. aujourd'hui : pourquoi camus imagine sisyphe heureux.","trois mois comme ça, et t'auras toujours quelque chose à dire."]],
"de":["wie du in 3 Monaten NICHT WIEDERZUERKENNEN bist","(Uni-Edition)",{
 2:("lern, für dich einzustehen","stell Fragen in der Vorlesung, sprich mit deinen Profs, wenn du feststeckst, und hör auf, so zu tun, als würdest du etwas verstehen, nur um nicht dumm dazustehen. wenn du Hilfe brauchst, frag. wenn du anderer Meinung bist, erklär warum. dumm dastehen ist viel besser als dumm sein."),
 3:("beweg dich regelmäßig","ein paar Mal die Woche Krafttraining, ein Sport oder mehr Laufen zwischen den Kursen. such dir etwas, das du auch durchziehst, wenn die Uni stressig wird. drei Monate Regelmäßigkeit bringen dir mehr als eine harte Woche und danach zwei Monate Sportpause."),
 4:("bring deinen Schlaf unter Kontrolle","du musst kein 5-Uhr-Mensch werden. hör nur auf, nach der Zeit, zu der du schlafen wolltest, noch 30 Minuten dranzuhängen. steh ungefähr zur gleichen Zeit auf und opfere keine ganze Nacht für etwas, das du früher hättest anfangen können. du merkst es zuerst an Laune, Fokus und Energie."),
 5:("hör auf, zu allem ja zu sagen","du musst nicht zu jeder Party, in jedes Gruppenprojekt oder jede Einladung annehmen, nur weil jemand gefragt hat. such dir aus, was du willst, und schütz die Zeit für Uni, Schlaf und dich selbst. sozial sein ist gut. für dich selbst nie verfügbar sein nicht."),
 6:("werd irgendwo zum bekannten Gesicht","geh zu denselben Treffen einer Hochschulgruppe, zu Campus-Events oder lern regelmäßig im selben Raum. du musst nicht die interessanteste Person im Raum sein. tauch einfach oft genug auf, dass man dich erkennt. Vertrautheit macht es viel leichter, ins Gespräch zu kommen.")},
 "lern über den Lehrplan hinaus",["du hast bestimmt eine Liste mit Dingen, die dich interessieren, für die du nie Zeit hast: Kunst, Geschichte, wie das Universum begann.","ich mache zwischen den Vorlesungen eine 5-Minuten-Lektion am Tag in [[der Sophia-App]]. heute: wie der Urknall ablief.","drei Monate so, und du hast in jedem Gespräch etwas zu sagen."]],
"it":["come diventare IRRICONOSCIBILE in 3 mesi","(edizione università)",{
 2:("impara a farti sentire","fai domande a lezione, parla con i professori quando sei bloccato e smetti di fingere di capire solo per non sembrare stupido. se hai bisogno di aiuto, chiedilo. se non sei d'accordo, spiega perché. sembrare stupido è molto meglio che esserlo."),
 3:("muovi il corpo con costanza","pesi qualche volta a settimana, uno sport o più camminate tra una lezione e l'altra. scegli qualcosa che riesci a mantenere anche quando l'università si fa pesante. tre mesi di costanza fanno più di una settimana intensa seguita da due mesi senza sport."),
 4:("rimetti in ordine il sonno","non devi diventare uno che si sveglia alle 5. devi solo smettere di aggiungere 30 minuti dopo l'ora in cui avevi detto che saresti andato a dormire. svegliati più o meno alla stessa ora e non sacrificare una notte intera per qualcosa che potevi iniziare prima. lo sentirai prima di tutto nell'umore, nella concentrazione e nell'energia."),
 5:("smetti di dire sì a tutto","non devi andare a ogni festa, entrare in ogni progetto di gruppo o accettare ogni invito solo perché te l'hanno chiesto. scegli cosa vuoi fare e proteggi il tempo che ti serve per lo studio, il sonno e te stesso. essere socievole è bello. non essere mai disponibile per te stesso no."),
 6:("diventa un volto familiare da qualche parte","vai agli stessi incontri di un'associazione, agli eventi del campus o studia spesso in uno spazio condiviso. non devi essere la persona più interessante della stanza. fatti vedere abbastanza spesso da farti riconoscere. la familiarità rende molto meno imbarazzante iniziare una conversazione.")},
 "impara oltre il programma",["probabilmente hai una lista di cose che ti incuriosiscono ma per cui non hai mai tempo: arte, storia, come è iniziato l'universo.","io faccio una lezione di 5 minuti al giorno sull'[[app Sophia]] tra una lezione e l'altra. oggi: perché la porpora era il colore dei re.","tre mesi così e avrai sempre qualcosa da dire."]],
"pt-BR":["como ficar IRRECONHECÍVEL em 3 meses","(edição faculdade)",{
 2:("aprenda a se posicionar","faça perguntas na aula, fale com os professores quando travar e pare de fingir que entendeu só para não parecer burro. se precisar de ajuda, peça. se discordar, explique por quê. parecer burro é muito melhor do que ser."),
 3:("mexa o corpo com constância","musculação algumas vezes por semana, um esporte ou mais caminhada entre as aulas. escolha algo que você consiga manter mesmo quando a faculdade apertar. três meses de constância fazem mais por você do que uma semana intensa seguida de dois meses fugindo do exercício."),
 4:("coloque o sono em ordem","você não precisa virar uma pessoa das 5 da manhã. só pare de acrescentar mais 30 minutos depois do horário em que disse que ia dormir. acorde mais ou menos no mesmo horário e não sacrifique uma noite inteira por algo que dava para começar antes. você vai sentir primeiro no humor, no foco e na energia."),
 5:("pare de dizer sim pra tudo","você não precisa ir a toda festa, entrar em todo trabalho em grupo ou aceitar todo convite só porque alguém chamou. escolha o que quer fazer e proteja o tempo que precisa para a faculdade, o sono e você. ser sociável é bom. estar sempre indisponível pra você mesmo, não."),
 6:("vire um rosto conhecido em algum lugar","vá às mesmas reuniões de um grupo, aos eventos do campus ou estude sempre num espaço compartilhado. você não precisa ser a pessoa mais interessante de cada sala. só apareça vezes suficientes para começarem a te reconhecer. a familiaridade deixa puxar conversa bem menos constrangedor.")},
 "aprenda além da grade",["você provavelmente tem uma lista de coisas que te deixam curioso, mas nunca tem tempo: arte, história, como o universo começou.","eu faço uma lição de 5 minutos por dia no [[app Sophia]] entre as aulas. hoje: por que o renascimento começou na itália.","três meses assim e você vai ter algo a dizer em qualquer conversa."]],
}
UB={2:[484,962,550,344],3:[484,963,550,343],4:[484,963,550,343],5:[484,874,550,432],6:[484,963,550,343]}
def postU(l):
  t,st,S0,at,ap=UL[l]; cp,cb=CAP[l]; S={}
  S["1"]=schema([im(140,99,232,233,SU+"1.jpg",[140,99,232,233]),im(419,94,242,243,SU+"1.jpg",[419,94,242,243]),im(707,99,233,234,SU+"1.jpg",[707,99,233,234]),
     tx(60,400,960,t,56,align="centre",interligne=1.15),tx(60,650,960,st,30,align="centre"),im(270,740,540,580,"sources/os_21b2bb54.jpg")])
  for n in range(2,7):
    ti,p=S0[n]; b=UB[n]
    els=[tx(80,230,920,ti,56,align="centre",interligne=1.15)]
    e,y=corps([p],470); els+=e
    yy=max(b[1],y); h=min(b[3],1340-yy)
    els.append(im(b[0],yy,b[2],h,SU+f"{n}.jpg",b)); S[str(n)]=schema(els)
  els=[tx(80,150,920,at,56,align="centre",interligne=1.15)]
  e,y=corps(ap,400,taille=31,l=520,gap=30); els+=e
  els+=[im(610,400,420,506,cp,cb),{"t":"image","x":630,"y":960,"l":380,"h":153,"source":APP}]
  S["7"]=schema(els,app=True); return S

# ---------- K : 7705201748050300180 (unforgettable, @detourdares) ----------
K="7705201748050300180"
KL={
"en":[("10/10 habits to become offensively unforgettable","(niche edition)"),[("1. book the trip the same week","don't wait for the perfect time"),("2. dive in before you check how cold it is","everyone else follows"),("3. ask the old guy at the bar for his best story","he's been waiting for someone to ask"),("4. get lost in a new city on purpose","no map, no plan"),("5. sing at karaoke like no one's there","commit to it"),("6. dance first when no one else will","they'll talk about it for weeks"),("7. say yes before you overthink it","the best nights start this way")],
 "send this to who you'd do it with","be the one they remember.","one new thing a day: 5 min on [[the Sophia app]]. today: why the renaissance started in italy"],
"fr":[("10/10 habitudes pour devenir outrageusement inoubliable","(version niche)"),[("1. réserve le voyage la semaine même","n'attends pas le moment parfait"),("2. plonge avant de vérifier si l'eau est froide","les autres suivront"),("3. demande au vieux du bar sa meilleure histoire","il attend que quelqu'un lui demande"),("4. perds-toi exprès dans une nouvelle ville","pas de carte, pas de plan"),("5. chante au karaoké comme si personne n'était là","à fond"),("6. danse en premier quand personne n'ose","on en parlera pendant des semaines"),("7. dis oui avant de trop réfléchir","les meilleures soirées commencent comme ça")],
 "envoie ça à la personne avec qui tu le ferais","sois la personne dont on se souvient.","une chose nouvelle par jour : 5 min sur [[l'appli Sophia]]. aujourd'hui : pourquoi camus imagine sisyphe heureux"],
"de":[("10/10 Gewohnheiten, um unverschämt unvergesslich zu werden","(Nischen-Edition)"),[("1. buch die Reise noch in derselben Woche","wart nicht auf den perfekten Moment"),("2. spring rein, bevor du prüfst, wie kalt es ist","alle anderen folgen"),("3. frag den alten Mann an der Bar nach seiner besten Geschichte","er wartet darauf, dass jemand fragt"),("4. verlauf dich absichtlich in einer neuen Stadt","keine Karte, kein Plan"),("5. sing beim Karaoke, als wäre niemand da","zieh es durch"),("6. tanz als Erste, wenn sich keiner traut","sie reden wochenlang darüber"),("7. sag ja, bevor du es zerdenkst","so fangen die besten Abende an")],
 "schick das der Person, mit der du es machen würdest","sei die Person, an die man sich erinnert.","jeden Tag etwas Neues: 5 Minuten in [[der Sophia-App]]. heute: wie der Urknall ablief"],
"es":[("10/10 hábitos para volverte descaradamente inolvidable","(edición nicho)"),[("1. reserva el viaje esa misma semana","no esperes el momento perfecto"),("2. tírate antes de comprobar lo fría que está","los demás te siguen"),("3. pídele al señor mayor del bar su mejor historia","lleva tiempo esperando que alguien se la pida"),("4. piérdete a propósito en una ciudad nueva","sin mapa, sin plan"),("5. canta en el karaoke como si no hubiera nadie","a tope"),("6. baila primero cuando nadie se atreve","hablarán de ello durante semanas"),("7. di que sí antes de pensarlo demasiado","las mejores noches empiezan así")],
 "manda esto a quien lo harías","sé la persona que recuerdan.","una cosa nueva al día: 5 min en [[la app Sophia]]. hoy: por qué el cielo es azul"],
"it":[("10/10 abitudini per diventare sfacciatamente indimenticabile","(edizione di nicchia)"),[("1. prenota il viaggio nella stessa settimana","non aspettare il momento perfetto"),("2. tuffati prima di controllare quanto è fredda","gli altri ti seguono"),("3. chiedi al signore anziano del bar la sua storia migliore","aspetta da tempo che qualcuno gliela chieda"),("4. perditi apposta in una città nuova","niente mappa, niente piano"),("5. canta al karaoke come se non ci fosse nessuno","vai fino in fondo"),("6. balla per primo quando nessuno osa","ne parleranno per settimane"),("7. dì di sì prima di pensarci troppo","le serate migliori iniziano così")],
 "manda questo a chi lo faresti con te","sii la persona che ricordano.","una cosa nuova al giorno: 5 minuti sull'[[app Sophia]]. oggi: perché la porpora era il colore dei re"],
}
ENK=[(["1. book the trip","the same week"],["don’t wait for the perfect time"],None),(["2. dive in before you","check how cold it is"],["everyone else follows"],None),
     (["3. ask the old guy at the","bar for his best story"],["he’s been waiting for someone to ask"],2),(["4. get lost in a new","city on purpose"],["no map, no plan"],2),
     (["5. sing at karaoke","like no one’s there"],["commit to it"],None),(["6. dance first when","no one else will"],["they’ll talk about it for weeks"],2),(["7. say yes before","you overthink it"],["the best nights start this way"],2)]
def postK(l):
  (t,st),items,send,fin,app=KL[l]; cp,cb=CAP[l]; S={}
  S["1"]=schema([tx(124,280,1900,t,96),im(124,808,1612,1560,f"sources/{K}_1.jpg",[124,808,1612,1560]),tx(124,2400,1612,st,40,align="droite")],fond="#fdfdfd")
  for k,((ti,de),(e1,e2,sc)) in enumerate(zip(items,ENK)):
    n=str(k+2)
    if sc: S[n]=norm({"T1a":T(e1,ti),"T1b":T(e2,de)},{"T1":sc})
    else: S[n]=norm({"T1":T(e1,ti),"T2":T(e2,de)})
  S["8"]["textes"]["T2"]=T(["send this to who you’d do it with"],send)
  S["9"]=schema([tx(60,70,960,fin,56,align="centre"),im(290,250,500,603,cp,cb),{"t":"image","x":330,"y":890,"l":420,"h":170,"source":APP},tx(90,1100,900,app,34,align="centre")],app=True,fond="#fdfdfd")
  return S

for pid,f,langs in [(J,postJ,['fr','en','de','it','pt-BR']),(U,postU,['fr','en','de','it','pt-BR']),(K,postK,['fr','en','de','es','it'])]:
  for l in langs:
    open(f'posts/{pid}.{l}.json','w').write(json.dumps({"post_id":pid,"slides":f(l)},ensure_ascii=False,indent=1)+'\n')
print('ok')
