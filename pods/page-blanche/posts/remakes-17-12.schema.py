import json,re
CAP={'fr':('assets/sophia/fr/lecon.jpg',[0,120,739,890]),'en':('assets/sophia/en/lecon.jpg',[0,150,924,1113]),'de':('assets/sophia/de/lecon.jpg',[0,150,924,1113]),
     'es':('assets/sophia/es/accueil.jpg',[0,120,739,890]),'it':('assets/sophia/it/accueil.jpg',[0,120,739,890]),'pt-BR':('assets/sophia/en/lecon.jpg',[0,150,924,1113])}
APP='assets/sophia/appstore.jpg'
def P(t): return re.sub(r'\]\]([.,:;!?”“»«"]+)',r'\1]]',t)
def schema(els,app=False,fond="#ffffff"): return {"textes":{},"images":({"X":"sophia_capture"} if app else {}),"schema":{"fond":fond,"elements":els}}
def tx(x,y,l,t,s,**k): d={"t":"texte","x":x,"y":y,"l":l,"taille":s,"texte":P(t)}; d.update(k); return d
def im(x,y,l,h,src,b=None):
  d={"t":"image","x":x,"y":y,"l":l,"h":h,"source":src}
  if b: d["boite"]=b
  return d
def nl(t,s,l): return max(1,int(len(t)/(l/(s*0.52)))+1)

# ---------- S : 7719913741164367126 (@studybuddy893) ----------
S_="7719913741164367126"; SS=f"sources/{S_}_"
SB={2:[347,614,398,663],3:[330,700,440,520],5:[632,380,248,372],6:[280,722,520,550],7:[289,896,500,253]}
SL={
"en":["7 niche things teachers notice about the smartest student","(it's not the grades)",{
 2:("their homework is on time","not perfect, [[just on time]]. every time."),3:("they say hello by name","[[\"good morning, mr. weber\"]]. takes 2 seconds, almost nobody does it."),
 4:("they ask one good question","not ten. [[one question that shows they thought about it.]]"),5:("they look up when you explain","[[eye contact]] tells a teacher you're with them."),
 6:("they don't argue about one point","they ask [[\"how can i do it better?\"]] instead."),7:("they say thanks","[[after a good lesson]]. it's rare, and teachers remember it.")},
 "my good questions usually come from 5 min on [[the Sophia app]] the night before. today: why the renaissance started in italy"],
"fr":["7 trucs de niche que les profs remarquent chez l'élève le plus brillant","(c'est pas les notes)",{
 2:("ses devoirs sont rendus à l'heure","pas parfaits, [[juste à l'heure]]. à chaque fois."),3:("il dit bonjour avec le nom","[[« bonjour, monsieur weber »]]. 2 secondes, presque personne ne le fait."),
 4:("il pose une bonne question","pas dix. [[une question qui montre qu'il a réfléchi.]]"),5:("il lève les yeux quand tu expliques","[[le contact visuel]] dit au prof que tu suis."),
 6:("il ne conteste pas un point","il demande plutôt [[« comment je peux faire mieux ? »]]"),7:("il dit merci","[[après un bon cours]]. c'est rare, et les profs s'en souviennent.")},
 "mes bonnes questions viennent souvent de 5 min sur [[l'appli Sophia]] la veille. aujourd'hui : pourquoi camus imagine sisyphe heureux"],
"de":["7 Nischen-Dinge, die Lehrkräfte am klügsten Schüler bemerken","(es sind nicht die Noten)",{
 2:("die Hausaufgaben kommen pünktlich","nicht perfekt, [[einfach pünktlich]]. jedes Mal."),3:("sie grüßen mit Namen","[[„guten Morgen, Herr Weber“]]. dauert 2 Sekunden, fast niemand macht es."),
 4:("sie stellen eine gute Frage","nicht zehn. [[eine Frage, die zeigt, dass sie nachgedacht haben.]]"),5:("sie schauen auf, wenn du erklärst","[[Blickkontakt]] zeigt der Lehrkraft, dass du dabei bist."),
 6:("sie diskutieren nicht über einen Punkt","sie fragen stattdessen [[„wie kann ich es besser machen?“]]"),7:("sie sagen danke","[[nach einer guten Stunde]]. das ist selten, und Lehrkräfte merken es sich.")},
 "meine guten Fragen kommen oft aus 5 Minuten in [[der Sophia-App]] am Abend davor. heute: wie der Urknall ablief"],
"es":["7 cosas de nicho que los profes notan en el alumno más listo","(no son las notas)",{
 2:("entrega los deberes a tiempo","no perfectos, [[solo a tiempo]]. siempre."),3:("saluda por el nombre","[[“buenos días, profesor weber”]]. 2 segundos, casi nadie lo hace."),
 4:("hace una buena pregunta","no diez. [[una pregunta que demuestra que lo ha pensado.]]"),5:("levanta la vista cuando explicas","[[el contacto visual]] le dice al profe que estás ahí."),
 6:("no discute una nota","pregunta [[“¿cómo puedo hacerlo mejor?”]]"),7:("da las gracias","[[después de una buena clase]]. es raro, y los profes se acuerdan.")},
 "mis buenas preguntas suelen salir de 5 min en [[la app Sophia]] la noche antes. hoy: por qué el cielo es azul"],
"it":["7 cose di nicchia che i prof notano nello studente più brillante","(non sono i voti)",{
 2:("consegna i compiti in tempo","non perfetti, [[solo in tempo]]. sempre."),3:("saluta per nome","[[“buongiorno, professor weber”]]. 2 secondi, quasi nessuno lo fa."),
 4:("fa una buona domanda","non dieci. [[una domanda che mostra che ci ha pensato.]]"),5:("alza lo sguardo quando spieghi","[[il contatto visivo]] dice al prof che lo stai seguendo."),
 6:("non contesta un voto","chiede invece [[“come posso fare meglio?”]]"),7:("dice grazie","[[dopo una bella lezione]]. è raro, e i prof se lo ricordano.")},
 "le mie domande migliori arrivano spesso da 5 minuti sull'[[app Sophia]] la sera prima. oggi: perché la porpora era il colore dei re"],
}
def postS(l):
  t,st,M,soph=SL[l]; cp,cb=CAP[l]; R={}
  R["1"]=schema([tx(72,200,936,t,62,interligne=1.18),im(364,576,352,621,SS+"1.jpg",[364,576,352,621]),tx(300,1224,480,st,26,align="centre")])
  for n in range(2,8):
    ti,su=M[n]; y2=240+nl(ti,56,936)*70+50
    els=[tx(72,240,936,ti,56),tx(72,y2,936,su,30)]
    if n==4:
      y3=y2+nl(su,30,936)*42+60
      els+=[tx(72,y3,470,soph,30,interligne=1.3),im(590,y3,420,506,cp,cb),{"t":"image","x":72,"y":y3+330,"l":420,"h":170,"source":APP}]
      R["4"]=schema(els,app=True)
    else:
      b=SB[n]
      if n==5: els[1]=tx(72,y2,520,su,30); els.append(im(b[0],max(b[1],y2-10),b[2],b[3],SS+f"{n}.jpg",b))
      else: els.append(im(b[0],max(b[1],y2+nl(su,30,936)*42+40),b[2],b[3],SS+f"{n}.jpg",b))
      R[str(n)]=schema(els)
  return R

# ---------- T : 7711116102947933492 (@thaddeus.octo) ----------
T_="7711116102947933492"; ST=f"sources/{T_}_"
TB={2:[443,922,578,349],3:[443,940,578,348],4:[492,941,529,347],5:[501,948,529,344]}
TL={
"en":["5 weird traits of hyperintelligent people","(copy them)",{
 2:("they know how stupid they are","The more you learn, the more you realise how much you don't know. You start noticing gaps in your knowledge you didn't even know existed. It's a strange cycle where becoming smarter makes you more aware of your own stupidity."),
 3:("entertain ideas they strongly disagree with","They don't automatically dismiss an idea because it goes against what they believe. They can put their opinions aside and explore an opposing argument just to see if there's something worth learning. Being wrong isn't exactly a life-threatening event."),
 4:("talk to themselves out loud","Sometimes the easiest way to organise your thoughts is to get them out of your head. They might explain a problem to an imaginary audience, argue both sides of a decision, or talk themselves through a hard task. Basically, free office meetings with yourself."),
 5:("take longer to form an opinion","They don't always rush to pick a side. They consider different explanations, look for missing information, and think about what might change their minds. Sometimes \"I haven't made up my mind yet\" is a sign that someone is thinking carefully.")},
 "learn in microdoses",["They don't just study for 3 hours and call it a day. They break learning into small chunks spread through the day.","Mine is a 5-minute lesson on [[the Sophia app]] between classes. Today: why the Renaissance started in Italy."]],
"fr":["5 traits bizarres des gens hyper intelligents","(copie-les)",{
 2:("ils savent à quel point ils sont bêtes","Plus tu apprends, plus tu réalises tout ce que tu ne sais pas. Tu remarques des trous dans tes connaissances dont tu ignorais l'existence. C'est un drôle de cycle : devenir plus intelligent te rend plus conscient de ta propre bêtise."),
 3:("ils considèrent les idées qu'ils rejettent","Ils n'écartent pas une idée juste parce qu'elle va contre ce qu'ils pensent. Ils peuvent mettre leur avis de côté et explorer l'argument opposé, juste pour voir s'il y a quelque chose à apprendre. Avoir tort, ça ne tue personne."),
 4:("ils se parlent à voix haute","Parfois, le plus simple pour ranger ses pensées, c'est de les sortir de sa tête. Ils expliquent un problème à un public imaginaire, débattent des deux côtés d'une décision ou se guident à voix haute dans une tâche difficile. En gros, des réunions gratuites avec soi-même."),
 5:("ils prennent leur temps pour se faire un avis","Ils ne se précipitent pas pour choisir un camp. Ils envisagent plusieurs explications, cherchent ce qui manque et se demandent ce qui pourrait les faire changer d'avis. Parfois, « je ne sais pas encore » montre que quelqu'un réfléchit vraiment.")},
 "ils apprennent par micro-doses",["Ils ne révisent pas 3 heures d'affilée pour ensuite tout lâcher. Ils découpent l'apprentissage en petits morceaux tout au long de la journée.","Moi, c'est une leçon de 5 minutes sur [[l'appli Sophia]] entre deux cours. Aujourd'hui : pourquoi Camus imagine Sisyphe heureux."]],
"de":["5 seltsame Eigenschaften hochintelligenter Menschen","(kopier sie)",{
 2:("sie wissen, wie dumm sie sind","Je mehr du lernst, desto mehr merkst du, was du alles nicht weißt. Du entdeckst Lücken in deinem Wissen, von denen du nichts ahntest. Ein seltsamer Kreislauf: Klüger werden macht dir deine eigene Dummheit bewusster."),
 3:("sie lassen Ideen zu, die sie ablehnen","Sie verwerfen eine Idee nicht automatisch, nur weil sie ihrer Meinung widerspricht. Sie können ihre Sicht beiseitelegen und das Gegenargument durchspielen, um zu sehen, ob man etwas daraus lernen kann. Sich zu irren ist nicht gerade lebensgefährlich."),
 4:("sie reden laut mit sich selbst","Manchmal ist der einfachste Weg, Gedanken zu ordnen, sie aus dem Kopf zu holen. Sie erklären ein Problem einem imaginären Publikum, diskutieren beide Seiten einer Entscheidung oder sprechen sich durch eine schwierige Aufgabe. Quasi kostenlose Meetings mit sich selbst."),
 5:("sie brauchen länger für eine Meinung","Sie legen sich nicht sofort fest. Sie wägen Erklärungen ab, suchen fehlende Infos und überlegen, was ihre Meinung ändern könnte. Manchmal ist „Ich hab mich noch nicht entschieden“ ein Zeichen, dass jemand gründlich nachdenkt.")},
 "sie lernen in Mikrodosen",["Sie lernen nicht 3 Stunden am Stück und lassen es dann. Sie teilen das Lernen in kleine Häppchen über den Tag.","Bei mir ist es eine 5-Minuten-Lektion in [[der Sophia-App]] zwischen den Vorlesungen. Heute: wie der Urknall ablief."]],
"it":["5 tratti strani delle persone super intelligenti","(copiali)",{
 2:("sanno quanto sono stupidi","Più impari, più ti rendi conto di quanto non sai. Inizi a notare lacune nelle tue conoscenze che non sapevi nemmeno di avere. È un ciclo strano: diventare più intelligente ti rende più consapevole della tua stupidità."),
 3:("prendono in considerazione idee che rifiutano","Non scartano un'idea solo perché va contro quello che pensano. Sanno mettere da parte la loro opinione ed esplorare l'argomento opposto, solo per vedere se c'è qualcosa da imparare. Sbagliare non è proprio una questione di vita o di morte."),
 4:("parlano da soli ad alta voce","A volte il modo più semplice per ordinare i pensieri è tirarli fuori dalla testa. Spiegano un problema a un pubblico immaginario, discutono entrambi i lati di una decisione o si guidano a voce in un compito difficile. In pratica, riunioni gratis con se stessi."),
 5:("ci mettono di più a farsi un'opinione","Non hanno fretta di schierarsi. Considerano spiegazioni diverse, cercano le informazioni mancanti e pensano a cosa potrebbe fargli cambiare idea. A volte «non ho ancora deciso» è segno che qualcuno sta pensando davvero.")},
 "imparano a piccole dosi",["Non studiano 3 ore di fila per poi mollare tutto. Dividono l'apprendimento in piccoli pezzi durante la giornata.","Il mio è una lezione di 5 minuti sull'[[app Sophia]] tra una lezione e l'altra. Oggi: perché la porpora era il colore dei re."]],
"pt-BR":["5 traços estranhos de pessoas superinteligentes","(copie eles)",{
 2:("elas sabem o quanto são burras","Quanto mais você aprende, mais percebe o quanto não sabe. Você começa a notar lacunas no seu conhecimento que nem sabia que existiam. É um ciclo estranho: ficar mais inteligente te deixa mais consciente da sua própria burrice."),
 3:("consideram ideias das quais discordam","Elas não descartam uma ideia só porque ela vai contra o que acreditam. Conseguem deixar a opinião de lado e explorar o argumento oposto só para ver se há algo a aprender. Estar errado não é exatamente uma ameaça à vida."),
 4:("falam sozinhas em voz alta","Às vezes, o jeito mais fácil de organizar os pensamentos é tirá-los da cabeça. Elas explicam um problema para uma plateia imaginária, discutem os dois lados de uma decisão ou se guiam em voz alta numa tarefa difícil. Basicamente, reuniões grátis consigo mesmas."),
 5:("demoram mais para formar uma opinião","Elas não correm para escolher um lado. Consideram explicações diferentes, buscam a informação que falta e pensam no que poderia mudar a opinião delas. Às vezes, \"ainda não decidi\" é sinal de que alguém está pensando com cuidado.")},
 "aprendem em microdoses",["Elas não estudam 3 horas seguidas e encerram o dia. Dividem o aprendizado em pedaços pequenos ao longo do dia.","O meu é uma lição de 5 minutos no [[app Sophia]] entre as aulas. Hoje: por que o Renascimento começou na Itália."]],
}
def postT(l):
  t,st,M,at,ap=TL[l]; cp,cb=CAP[l]; R={}
  R["1"]=schema([tx(84,180,900,t,64,interligne=1.12),im(86,405,886,554,ST+"1.jpg",[86,405,886,554]),tx(560,990,416,st,32,align="droite")])
  for n in range(2,6):
    ti,p=M[n]; b=TB[n]
    yb=180+nl(ti,62,960)*72+70
    els=[tx(55,180,960,ti,62,interligne=1.12),tx(56,yb,560,p,33,interligne=1.3)]
    els.append(im(b[0],b[1],b[2],b[3],ST+f"{n}.jpg",b)); R[str(n)]=schema(els)
  els=[tx(55,200,960,at,62),tx(55,380,470,ap[0],31,interligne=1.3),tx(55,700,470,ap[1],31,interligne=1.3),
       im(570,380,440,530,cp,cb),{"t":"image","x":570,"y":960,"l":420,"h":170,"source":APP}]
  R["6"]=schema(els,app=True); return R

# ---------- K : 7705552412605467924 (@detourdares), slides 2160 x 2880 ----------
K_="7705552412605467924"; SK=f"sources/{K_}_"
KL={
"en":[("10/10 habits of people who are impossible to say no to","(niche edition)"),[("1. they ask “you in?” not “you free?”","it's an invite, not a question"),("2. they already have the plan","you just have to turn up"),("3. they make you feel like the fun one","you leave buzzing"),("4. they remember what you said last time","and bring it up"),("5. they never cancel","so you don't either"),("6. they always know one more spot","the night never ends early"),("7. they turn strangers into the group","everyone leaves with a new friend")],
 "send this to who you can't say no to","be that person.","one new thing a day: 5 min on [[the Sophia app]]. today: why the renaissance started in italy"],
"fr":[("10/10 habitudes des gens à qui on ne peut pas dire non","(version niche)"),[("1. ils demandent « tu viens ? », pas « t'es dispo ? »","c'est une invitation, pas une question"),("2. ils ont déjà le plan","t'as juste à venir"),("3. ils te font sentir que t'es le plus drôle","tu repars sur un nuage"),("4. ils se souviennent de ce que t'as dit la dernière fois","et ils en reparlent"),("5. ils n'annulent jamais","alors toi non plus"),("6. ils connaissent toujours un dernier endroit","la soirée ne finit jamais tôt"),("7. ils transforment des inconnus en bande","tout le monde repart avec un nouvel ami")],
 "envoie ça à la personne à qui tu ne sais pas dire non","sois cette personne.","une chose nouvelle par jour : 5 min sur [[l'appli Sophia]]. aujourd'hui : pourquoi camus imagine sisyphe heureux"],
"de":[("10/10 Gewohnheiten von Leuten, denen man nicht absagen kann","(Nischen-Edition)"),[("1. sie fragen „bist du dabei?“, nicht „hast du Zeit?“","das ist eine Einladung, keine Frage"),("2. sie haben den Plan schon","du musst nur auftauchen"),("3. bei ihnen fühlst du dich wie der Lustige","du gehst völlig aufgedreht nach Hause"),("4. sie erinnern sich, was du letztes Mal gesagt hast","und sprechen es an"),("5. sie sagen nie ab","also du auch nicht"),("6. sie kennen immer noch einen Ort","der Abend endet nie früh"),("7. sie machen aus Fremden eine Gruppe","alle gehen mit einem neuen Freund heim")],
 "schick das der Person, der du nicht absagen kannst","sei diese Person.","jeden Tag etwas Neues: 5 Minuten in [[der Sophia-App]]. heute: wie der Urknall ablief"],
"es":[("10/10 hábitos de la gente a la que no puedes decir que no","(edición nicho)"),[("1. preguntan “¿te apuntas?”, no “¿estás libre?”","es una invitación, no una pregunta"),("2. ya tienen el plan","tú solo tienes que aparecer"),("3. hacen que te sientas el gracioso","te vas con el subidón"),("4. recuerdan lo que dijiste la última vez","y lo sacan"),("5. nunca cancelan","así que tú tampoco"),("6. siempre conocen un sitio más","la noche nunca acaba pronto"),("7. convierten a desconocidos en grupo","todos se van con un amigo nuevo")],
 "manda esto a quien no sabes decirle que no","sé esa persona.","una cosa nueva al día: 5 min en [[la app Sophia]]. hoy: por qué el cielo es azul"],
"it":[("10/10 abitudini delle persone a cui non si può dire di no","(edizione di nicchia)"),[("1. chiedono “ci sei?”, non “sei libero?”","è un invito, non una domanda"),("2. hanno già il programma","devi solo presentarti"),("3. ti fanno sentire il più divertente","te ne vai carico"),("4. ricordano cosa hai detto l'ultima volta","e lo tirano fuori"),("5. non disdicono mai","quindi nemmeno tu"),("6. conoscono sempre un posto in più","la serata non finisce mai presto"),("7. trasformano sconosciuti in un gruppo","tutti se ne vanno con un amico nuovo")],
 "manda questo a chi non sai dire di no","sii quella persona.","una cosa nuova al giorno: 5 minuti sull'[[app Sophia]]. oggi: perché la porpora era il colore dei re"],
}
KB={1:[124,808,1612,1560],2:[124,943,1612,1380],3:[123,799,1614,1380],4:[124,943,1612,1380],5:[124,943,1612,1380],6:[124,799,1613,1381],7:[123,942,1614,1382],8:[124,942,1613,1382]}
def postK(l):
  (t,st),items,send,fin,app=KL[l]; cp,cb=CAP[l]; R={}
  b=KB[1]; R["1"]=schema([tx(124,470,1900,t,96,interligne=1.2),im(b[0],b[1],b[2],b[3],SK+"1.jpg",b),tx(124,2400,1612,st,40,align="droite")],fond="#fdfdfd")
  for k,(ti,de) in enumerate(items):
    n=k+2; b=KB[n]; L1=nl(ti,92,1800)
    yt=470; ys=yt+L1*130+20
    yi=max(b[1],ys+110)
    els=[tx(124,yt,1800,ti,92,interligne=1.2),tx(124,ys,1800,de,64),im(b[0],yi,b[2],min(b[3],2860-yi-(160 if n==8 else 0)),SK+f"{n}.jpg",b)]
    if n==8: els.append(tx(124,yi+min(b[3],2860-yi-160)+40,1700,send,62))
    R[str(n)]=schema(els,fond="#fdfdfd")
  R["9"]=schema([tx(120,140,1920,fin,112,align="centre"),im(580,500,1000,1206,cp,cb),{"t":"image","x":660,"y":1780,"l":840,"h":340,"source":APP},tx(180,2200,1800,app,68,align="centre")],app=True,fond="#fdfdfd")
  return R

for pid,f,langs in [(S_,postS,['fr','en','de','es','it']),(T_,postT,['fr','en','de','it','pt-BR']),(K_,postK,['fr','en','de','es','it'])]:
  for l in langs:
    open(f'posts/{pid}.{l}.json','w').write(json.dumps({"post_id":pid,"slides":f(l)},ensure_ascii=False,indent=1)+'\n')
print('ok')
