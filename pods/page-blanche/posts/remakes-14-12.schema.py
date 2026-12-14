import json,re
LANGS=['fr','en','de','es','it']
CAP={'fr':('assets/sophia/fr/lecon.jpg',[0,120,739,890]),'en':('assets/sophia/en/lecon.jpg',[0,150,924,1113]),'de':('assets/sophia/de/lecon.jpg',[0,150,924,1113]),
     'es':('assets/sophia/es/accueil.jpg',[0,120,739,890]),'it':('assets/sophia/it/accueil.jpg',[0,120,739,890])}
APP='assets/sophia/appstore.jpg'
def P(t): return re.sub(r'\]\]([.,:;!?”“»«"]+)',r'\1]]',t)
def T(lines,texte,**k): d={"en":lines,"texte":P(texte)}; d.update(k); return d
def norm(textes,sc=None):
  s={"textes":textes,"images":{"I1":"garder"}}
  if sc: s["scissions"]=sc
  return s
def schema(els): return {"textes":{},"images":{"X":"sophia_capture"},"schema":{"fond":"#fdfdfd","elements":els}}
def tx(x,y,l,t,s,**k): d={"t":"texte","x":x,"y":y,"l":l,"taille":s,"texte":P(t)}; d.update(k); return d

# ---------- A : 7704819370152725781 (party) ----------
A={
"en":["10/10 habits of people everyone wants at the party","(niche edition)",
 [("1. remember everyone's name","say it back straight away"),("2. leave while it's still fun","always leave them wanting more"),("3. ask one more question","people love being asked “then what?”"),
  ("4. say the compliment out loud","it lands better than you think"),("5. tell stories, not facts","start at the moment it went wrong"),("6. be the one who makes the plan","“meet at 8” beats “what's everyone doing?”"),
  ("7. laugh first","it gives everyone permission")],"send this to who's coming tonight",
 "be the one with the stories.","one new thing a day: 5 min on [[the Sophia app]]. today: why the renaissance started in italy"],
"fr":["10/10 habitudes des gens que tout le monde veut à la soirée","(version niche)",
 [("1. retiens le prénom de chacun","répète-le tout de suite"),("2. pars quand c'est encore drôle","laisse-les toujours en vouloir plus"),("3. pose une question de plus","on adore qu'on nous demande « et après ? »"),
  ("4. dis le compliment à voix haute","ça touche plus que tu crois"),("5. raconte des histoires, pas des faits","commence au moment où tout a dérapé"),("6. sois la personne qui organise","« rdv à 20 h » bat « vous faites quoi ? »"),
  ("7. ris en premier","ça autorise tout le monde")],"envoie ça à ceux qui viennent ce soir",
 "sois la personne qui a des histoires.","une chose nouvelle par jour : 5 min sur [[l'appli Sophia]]. aujourd'hui : pourquoi camus imagine sisyphe heureux"],
"de":["10/10 Gewohnheiten von Leuten, die jeder auf der Party haben will","(Nischen-Edition)",
 [("1. merk dir jeden Namen","sag ihn sofort zurück"),("2. geh, solange es noch lustig ist","lass sie immer mehr wollen"),("3. stell noch eine Frage","jeder liebt ein „und dann?“"),
  ("4. sag das Kompliment laut","es kommt besser an, als du denkst"),("5. erzähl Geschichten, keine Fakten","fang an dem Moment an, als es schiefging"),("6. sei die Person, die plant","„um 8 treffen“ schlägt „was machen alle?“"),
  ("7. lach zuerst","es gibt allen die Erlaubnis")],"schick das allen, die heute Abend kommen",
 "sei die Person mit den Geschichten.","jeden Tag etwas Neues: 5 Minuten in [[der Sophia-App]]. heute: wie der Urknall ablief"],
"es":["10/10 hábitos de la gente que todos quieren en la fiesta","(edición nicho)",
 [("1. recuerda el nombre de todos","repítelo enseguida"),("2. vete mientras sigue siendo divertido","déjalos siempre con ganas de más"),("3. haz una pregunta más","a todos les encanta un “¿y luego qué?”"),
  ("4. di el cumplido en voz alta","llega mejor de lo que crees"),("5. cuenta historias, no datos","empieza en el momento en que todo salió mal"),("6. sé quien hace el plan","“a las 8 en…” gana a “¿qué hace todo el mundo?”"),
  ("7. ríete primero","les da permiso a todos")],"manda esto a quien viene esta noche",
 "sé quien tiene las historias.","una cosa nueva al día: 5 min en [[la app Sophia]]. hoy: por qué el cielo es azul"],
"it":["10/10 abitudini delle persone che tutti vogliono alla festa","(edizione di nicchia)",
 [("1. ricorda il nome di tutti","ripetilo subito"),("2. vai via finché è ancora divertente","lasciali sempre con la voglia di altro"),("3. fai una domanda in più","tutti adorano un “e poi?”"),
  ("4. dì il complimento ad alta voce","arriva meglio di quanto pensi"),("5. racconta storie, non fatti","parti dal momento in cui è andato tutto storto"),("6. sii chi organizza","“alle 8 a…” batte “che fanno tutti?”"),
  ("7. ridi tu per primo","dà a tutti il permesso")],"manda questo a chi viene stasera",
 "sii la persona con le storie.","una cosa nuova al giorno: 5 minuti sull'[[app Sophia]]. oggi: perché la porpora era il colore dei re"],
}
ENA=[(["1. remember","everyone’s name"],["say it back straight away"],2),(["2. leave while it’s still fun"],["always leave them wanting more"],None),(["3. ask one more question"],["people love being asked “then what?”"],1),
     (["4. say the","compliment out loud"],["it lands better than you think"],2),(["5. tell stories, not facts"],["start at the moment it went wrong"],1),(["6. be the one who","makes the plan"],["“meet at 8” beats “what’s","everyone doing?”"],2),
     (["7. laugh first"],["it gives everyone permission"],1)]
def postA(l):
  t1,t2,items,send,fin,app=A[l]; cp,cb=CAP[l]
  S={"1":norm({"T1":T(["10/10 habits of people","everyone wants at the party"],t1),"T2":T(["(niche edition)"],t2)})}
  for k,((ti,de),(e1,e2,sc)) in enumerate(zip(items,ENA)):
    n=str(k+2)
    if sc is None: S[n]=norm({"T1":T(e1,ti),"T2":T(e2,de)})
    else: S[n]=norm({"T1a":T(e1,ti),"T1b":T(e2,de)},{"T1":sc})
  S["8"]["textes"]["T2"]=T(["send this to who’s coming tonight"],send)
  S["9"]=schema([tx(60,70,960,fin,56,align="centre"),{"t":"image","x":290,"y":250,"l":500,"h":603,"source":cp,"boite":cb},
     {"t":"image","x":330,"y":890,"l":420,"h":170,"source":APP},tx(90,1100,900,app,34,align="centre")])
  return S

# ---------- B : 7708044093737225492 (lecture) ----------
B={
"en":["lecture got cancelled. now what?",[("1. find a building you've never been in","every campus has one"),("2. sit in on a random lecture","pick the weirdest title"),("3. try the café on the other side of campus","not your usual one"),("4. ask a classmate to grab lunch","they're free too"),("5. find the library's top floor","best view, nobody's there")],
 "6. stop at a club stall","just ask what they do","send this to your lecture buddy","(and 5 min a day of something new on [[the Sophia app]])"],
"fr":["cours annulé. et maintenant ?",[("1. entre dans un bâtiment que tu ne connais pas","chaque campus en a un"),("2. assiste à un cours au hasard","choisis le titre le plus bizarre"),("3. essaie le café à l'autre bout du campus","pas ton café habituel"),("4. propose un déj à quelqu'un de ta promo","son cours est annulé aussi"),("5. trouve le dernier étage de la bibli","la meilleure vue, et personne")],
 "6. arrête-toi à un stand d'asso","demande juste ce qu'ils font","envoie ça à ton binôme d'amphi","(et 5 min par jour de nouveau sur [[l'appli Sophia]])"],
"de":["Vorlesung fällt aus. und jetzt?",[("1. geh in ein Gebäude, in dem du noch nie warst","jeder Campus hat eins"),("2. setz dich in eine zufällige Vorlesung","nimm den seltsamsten Titel"),("3. probier das Café auf der anderen Seite vom Campus","nicht dein übliches"),("4. frag jemanden aus dem Kurs, ob ihr essen geht","die haben auch frei"),("5. such das oberste Stockwerk der Bibliothek","beste Aussicht, niemand da")],
 "6. halt an einem Stand einer Hochschulgruppe","frag einfach, was sie machen","schick das deinem Vorlesungs-Buddy","(und jeden Tag 5 Minuten was Neues in [[der Sophia-App]])"],
"es":["se canceló la clase. ¿y ahora qué?",[("1. entra en un edificio donde nunca has estado","todos los campus tienen uno"),("2. métete en una clase al azar","elige el título más raro"),("3. prueba la cafetería del otro lado del campus","no la de siempre"),("4. invita a alguien de clase a comer","también tiene hueco"),("5. busca la última planta de la biblioteca","la mejor vista, y no hay nadie")],
 "6. para en el puesto de un club","solo pregunta qué hacen","manda esto a tu compi de clase","(y 5 min al día de algo nuevo en [[la app Sophia]])"],
"it":["lezione annullata. e adesso?",[("1. trova un edificio che non conosci","ogni campus ne ha uno"),("2. entra a una lezione a caso","scegli il titolo più strano"),("3. prova il bar dall'altra parte del campus","non il solito"),("4. chiedi a un compagno di corso di pranzare insieme","anche lui è libero"),("5. trova l'ultimo piano della biblioteca","la vista migliore, e non c'è nessuno")],
 "6. fermati allo stand di un'associazione","chiedi solo cosa fanno","manda questo al tuo compagno di lezione","(e 5 minuti al giorno di qualcosa di nuovo sull'[[app Sophia]])"],
}
ENB=[(["1. find a building","you’ve never been in"],["every campus has one"]),(["2. sit in on a","random lecture"],["pick the weirdest title"]),(["3. try the café on the","other side of campus"],["not your usual one"]),(["4. ask a classmate","to grab lunch"],["they’re free too"]),(["5. find the library’s","top floor"],["best view, nobody’s there"])]
def postB(l):
  t1,items,t6,ask,send,app=B[l]; cp,cb=CAP[l]
  S={"1":norm({"T1":T(["lecture got cancelled.","now what?"],t1)})}
  for k,((ti,de),(e1,e2)) in enumerate(zip(items,ENB)):
    S[str(k+2)]=norm({"T1":T(e1,ti),"T2":T(e2,de)})
  S["7"]=schema([tx(64,200,960,t6,50),
     {"t":"image","x":62,"y":380,"l":480,"h":600,"source":"sources/7708044093737225492_7.jpg","boite":[190,326,540,690]},
     {"t":"image","x":562,"y":380,"l":456,"h":600,"source":cp,"boite":cb},
     tx(62,1000,480,ask,30,couleur="#555555"),tx(62,1062,960,send,36),tx(62,1117,960,app,28,couleur="#555555"),
     {"t":"image","x":62,"y":1190,"l":336,"h":136,"source":APP}])
  return S

# ---------- C : 7710873776350661908 (fun friend) ----------
C={
"en":["10/10 habits that made me [[the fun friend again]]",[("1. i stopped saying [[“maybe”]].","it's a no in disguise. i say yes or no straight away."),("2. i plan the [[stupid]] stuff.","mini golf, karaoke, a 6am swim. the dumb plans are the ones people remember."),("3. i text the [[quiet]] ones.","the friend who never gets invited always","comes."),("4. i take the [[photos]].","someone has to. the group chat lives off them."),("5. i bring a [[snack]].","sounds small. people remember it.")],
 "6. i always have an [[idea]].","mine comes from [[the Sophia app]]: 5 min of history or art a day, so i always have something to suggest."],
"fr":["10/10 habitudes qui ont refait de moi [[l'amie fun]]",[("1. j'ai arrêté de dire [[« peut-être »]].","c'est un non déguisé. je dis oui ou non tout de suite."),("2. je propose les trucs [[débiles]].","mini-golf, karaoké, baignade à 6 h. ce sont les plans bêtes dont on se souvient."),("3. j'écris aux [[discrets]].","l'ami qu'on n'invite jamais vient","toujours."),("4. je prends les [[photos]].","il faut bien quelqu'un. le groupe vit grâce à elles."),("5. j'apporte un [[snack]].","ça a l'air de rien. on s'en souvient.")],
 "6. j'ai toujours une [[idée]].","la mienne vient de [[l'appli Sophia]] : 5 min d'histoire ou d'art par jour, alors j'ai toujours un truc à proposer."],
"de":["10/10 Gewohnheiten, die mich wieder zur [[lustigen Freundin]] gemacht haben",[("1. ich sage nicht mehr [[„vielleicht“]].","das ist ein verkapptes Nein. ich sage sofort ja oder nein."),("2. ich plane den [[albernen]] Kram.","Minigolf, Karaoke, Schwimmen um 6. an die dummen Pläne erinnern sich alle."),("3. ich schreibe den [[Stillen]].","die Freundin, die nie eingeladen wird, kommt","immer."),("4. ich mache die [[Fotos]].","irgendwer muss ja. der Gruppenchat lebt davon."),("5. ich bringe einen [[Snack]] mit.","klingt klein. die Leute merken es sich.")],
 "6. ich habe immer eine [[Idee]].","meine kommen aus [[der Sophia-App]]: 5 Minuten Geschichte oder Kunst am Tag, also habe ich immer was vorzuschlagen."],
"es":["10/10 hábitos que me volvieron a hacer [[la amiga divertida]]",[("1. dejé de decir [[“quizás”]].","es un no disfrazado. digo sí o no al momento."),("2. planeo las cosas [[tontas]].","minigolf, karaoke, nadar a las 6 am. los planes tontos son los que se recuerdan."),("3. le escribo a los [[callados]].","el amigo al que nunca invitan siempre","viene."),("4. yo hago las [[fotos]].","alguien tiene que hacerlo. el grupo vive de ellas."),("5. llevo un [[snack]].","parece poca cosa. la gente lo recuerda.")],
 "6. siempre tengo una [[idea]].","las mías salen de [[la app Sophia]]: 5 min de historia o arte al día, así que siempre tengo algo que proponer."],
"it":["10/10 abitudini che mi hanno resa di nuovo [[l'amica divertente]]",[("1. ho smesso di dire [[“forse”]].","è un no travestito. dico sì o no subito."),("2. organizzo le cose [[stupide]].","minigolf, karaoke, un bagno alle 6. i piani scemi sono quelli che si ricordano."),("3. scrivo a chi sta [[in silenzio]].","l'amico che non viene mai invitato viene","sempre."),("4. faccio io le [[foto]].","qualcuno deve farlo. la chat di gruppo vive di quelle."),("5. porto uno [[snack]].","sembra poco. la gente se lo ricorda.")],
 "6. ho sempre un'[[idea]].","le mie arrivano dall'[[app Sophia]]: 5 minuti di storia o arte al giorno, così ho sempre qualcosa da proporre."],
}
ENC=[(["1. i stopped saying “maybe”."],["it's a no in disguise. i say yes or no straight","away."]),(["2. i plan the stupid stuff."],["mini golf, karaoke, a 6am swim. the dumb","plans are the ones people remember."]),
     (["3. i text the quiet ones."],["the friend who never gets invited always"],["comes."]),(["4. i take the photos."],["someone has to. the group chat lives off","them."]),(["5. i bring a snack."],["sounds small. people remember it."])]
def postC(l):
  t1,items,t6,app=C[l]; cp,cb=CAP[l]
  S={"1":norm({"T1":T(["10/10 habits that made me","the fun friend again"],t1)})}
  for k,(it,en) in enumerate(zip(items,ENC)):
    n=str(k+2)
    if len(it)==3: S[n]=norm({"T1a":T(en[0],it[0]),"T1b":T(en[1],it[1]),"T2":T(en[2],it[2])},{"T1":1})
    else: S[n]=norm({"T1a":T(en[0],it[0]),"T1b":T(en[1],it[1])},{"T1":1})
  S["7"]=schema([tx(84,180,940,t6,50),tx(86,270,900,app,30,couleur="#444444"),
     {"t":"image","x":84,"y":440,"l":460,"h":600,"source":"sources/7710873776350661908_7.jpg","boite":[140,590,460,600]},
     {"t":"image","x":566,"y":440,"l":440,"h":600,"source":cp,"boite":cb},
     {"t":"image","x":84,"y":1080,"l":420,"h":170,"source":APP}])
  return S

for pid,f in [("7704819370152725781",postA),("7708044093737225492",postB),("7710873776350661908",postC)]:
  for l in LANGS:
    open(f'posts/{pid}.{l}.json','w').write(json.dumps({"post_id":pid,"slides":f(l)},ensure_ascii=False,indent=1)+'\n')
print('ok')
