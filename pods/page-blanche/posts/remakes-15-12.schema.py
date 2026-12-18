import json,re
CAP={'fr':('assets/sophia/fr/lecon.jpg',[0,120,739,890]),'en':('assets/sophia/en/lecon.jpg',[0,150,924,1113]),'de':('assets/sophia/de/lecon.jpg',[0,150,924,1113]),
     'es':('assets/sophia/es/accueil.jpg',[0,120,739,890]),'it':('assets/sophia/it/accueil.jpg',[0,120,739,890]),
     'pl':('assets/sophia/en/lecon.jpg',[0,150,924,1113]),'lv':('assets/sophia/en/lecon.jpg',[0,150,924,1113])}
APP='assets/sophia/appstore.jpg'
def P(t): return re.sub(r'\]\]([.,:;!?”“»«"]+)',r'\1]]',t)
def T(lines,texte): return {"en":lines,"texte":P(texte)}
def norm(textes,sc=None):
  s={"textes":textes,"images":{"I1":"garder"}}
  if sc: s["scissions"]=sc
  return s
def schema(els,app=False,fond="#fdfdfd"):
  return {"textes":{},"images":({"X":"sophia_capture"} if app else {}),"schema":{"fond":fond,"elements":els}}
def tx(x,y,l,t,s,**k): d={"t":"texte","x":x,"y":y,"l":l,"taille":s,"texte":P(t)}; d.update(k); return d
def im(x,y,l,h,src,b): return {"t":"image","x":x,"y":y,"l":l,"h":h,"source":src,"boite":b}

# ---------- W : 7700472081493822721 (sons, @wellnessquitters) ----------
W="7700472081493822721"; SW=f"sources/{W}_"
W_IMG={2:[521,786,526,528],3:[62,233,515,416],4:[424,218,496,372],5:[482,225,490,369],6:[402,279,529,390],7:[398,749,560,419],8:[277,830,656,456]}
W_TXT={2:553,3:731,4:719,5:720,6:761,7:386,8:442}
WL={
"en":["your brain responds to sound more than you think","[a sound for whatever your brain is doing right now]",
 [("racing thoughts → 10 hz binaural beats","headphones on. a slightly different tone in each ear, and your brain tunes into the calm 10 hz rhythm."),
  ("can't get creative → coffee shop noise","a 2012 study found that a moderate background hum, like a busy café, boosted creative thinking more than silence."),
  ("can't read or study → video game soundtracks","unexpected, but they're written to keep players focused for hours without getting annoying. works just as well for studying."),
  ("need a reset → a cat purring","a soft 25–50 hz rumble. somehow it makes everything feel less urgent."),
  ("can't fall asleep → pink noise","softer than white noise, like steady rain. studies link it to deeper sleep."),
  ("overstimulated → singing bowls","tibetan singing bowls make one long tone that slowly fades. your brain follows it and slows down too."),
  ("anxious breathing → ocean waves","the rhythm of the waves matches slow breathing, and you start breathing along.")],
 "how to use them",["binaural beats only work with headphones","keep the volume low","10–30 minutes is enough","search the name on spotify or youtube"],
 "and when my brain needs something new: 5 min on [[the Sophia app]]. today: why the renaissance started in italy"],
"fr":["ton cerveau réagit au son plus que tu ne le crois","[un son pour chaque état de ton cerveau]",
 [("pensées qui s'emballent → battements binauraux à 10 hz","casque sur les oreilles. un son un peu différent dans chaque oreille, et ton cerveau se cale sur le rythme calme de 10 hz."),
  ("pas d'inspiration → bruit de café","une étude de 2012 a montré qu'un fond sonore modéré, comme un café animé, stimule plus la créativité que le silence."),
  ("impossible de lire ou réviser → musiques de jeux vidéo","inattendu, mais elles sont faites pour garder les joueurs concentrés des heures sans agacer. ça marche aussi pour réviser."),
  ("besoin de souffler → un chat qui ronronne","un grondement doux de 25 à 50 hz. bizarrement, tout paraît moins urgent."),
  ("impossible de dormir → bruit rose","plus doux que le bruit blanc, comme une pluie régulière. des études le relient à un sommeil plus profond."),
  ("surstimulée → bols chantants","les bols chantants tibétains font un long son qui s'éteint doucement. ton cerveau le suit et ralentit aussi."),
  ("respiration anxieuse → vagues de l'océan","le rythme des vagues suit une respiration lente, et tu te mets à respirer avec elles.")],
 "comment les utiliser",["les battements binauraux ne marchent qu'avec un casque","volume bas","10 à 30 minutes suffisent","cherche le nom sur spotify ou youtube"],
 "et quand mon cerveau a besoin de nouveau : 5 min sur [[l'appli Sophia]]. aujourd'hui : pourquoi camus imagine sisyphe heureux"],
"de":["dein Gehirn reagiert stärker auf Klang, als du denkst","[ein Klang für alles, was dein Kopf gerade macht]",
 [("rasende Gedanken → binaurale Beats mit 10 Hz","Kopfhörer auf. in jedem Ohr ein leicht anderer Ton, und dein Gehirn stellt sich auf den ruhigen 10-Hz-Rhythmus ein."),
  ("keine Kreativität → Café-Geräusche","eine Studie von 2012 zeigte: ein mäßiges Hintergrundsummen wie in einem vollen Café fördert kreatives Denken mehr als Stille."),
  ("kann nicht lesen oder lernen → Videospiel-Soundtracks","unerwartet, aber sie sollen Spieler stundenlang fokussiert halten, ohne zu nerven. klappt auch beim Lernen."),
  ("brauche einen Reset → eine schnurrende Katze","ein sanftes Brummen von 25–50 Hz. irgendwie wirkt alles weniger dringend."),
  ("kann nicht einschlafen → rosa Rauschen","sanfter als weißes Rauschen, wie gleichmäßiger Regen. Studien bringen es mit tieferem Schlaf in Verbindung."),
  ("reizüberflutet → Klangschalen","tibetische Klangschalen erzeugen einen langen Ton, der langsam verklingt. dein Gehirn folgt ihm und wird auch langsamer."),
  ("ängstliches Atmen → Meereswellen","der Rhythmus der Wellen passt zu langsamem Atmen, und du atmest mit.")],
 "so nutzt du sie",["binaurale Beats wirken nur mit Kopfhörern","Lautstärke niedrig halten","10–30 Minuten reichen","such den Namen auf Spotify oder YouTube"],
 "und wenn mein Kopf was Neues braucht: 5 Minuten in [[der Sophia-App]]. heute: wie der Urknall ablief"],
"pl":["twój mózg reaguje na dźwięk bardziej, niż myślisz","[dźwięk na każdy stan twojego mózgu]",
 [("gonitwa myśli → dudnienia binauralne 10 hz","słuchawki na uszy. w każdym uchu trochę inny ton, a mózg dostraja się do spokojnego rytmu 10 hz."),
  ("brak kreatywności → szum kawiarni","badanie z 2012 pokazało, że umiarkowany szum w tle, jak w gwarnej kawiarni, pobudza kreatywność bardziej niż cisza."),
  ("nie możesz czytać ani się uczyć → muzyka z gier","nieoczekiwane, ale jest pisana tak, by gracze byli skupieni godzinami i się nie irytowali. do nauki działa tak samo."),
  ("potrzebujesz resetu → mruczący kot","miękki pomruk 25–50 hz. jakoś wszystko wydaje się mniej pilne."),
  ("nie możesz zasnąć → szum różowy","łagodniejszy niż biały szum, jak równy deszcz. badania wiążą go z głębszym snem."),
  ("przebodźcowanie → misy dźwiękowe","tybetańskie misy wydają jeden długi ton, który powoli cichnie. mózg za nim podąża i też zwalnia."),
  ("niespokojny oddech → fale oceanu","rytm fal pasuje do powolnego oddechu i zaczynasz oddychać razem z nimi.")],
 "jak ich używać",["dudnienia binauralne działają tylko w słuchawkach","niska głośność","10–30 minut wystarczy","wyszukaj nazwę na spotify albo youtube"],
 "a kiedy mózg potrzebuje czegoś nowego: 5 minut w [[aplikacji Sophia]]. dziś: dlaczego renesans zaczął się we Włoszech"],
"lv":["tavas smadzenes reaģē uz skaņu vairāk, nekā tu domā","[skaņa jebkuram tavu smadzeņu stāvoklim]",
 [("domas skrien → 10 hz binaurālie ritmi","austiņas ausīs. katrā ausī nedaudz atšķirīgs tonis, un smadzenes noskaņojas uz mierīgo 10 hz ritmu."),
  ("nav radošuma → kafejnīcas troksnis","2012. gada pētījums atklāja, ka mērens fona troksnis, kā rosīgā kafejnīcā, veicina radošu domāšanu vairāk nekā klusums."),
  ("nevari lasīt vai mācīties → videospēļu mūzika","negaidīti, bet tā ir rakstīta, lai spēlētāji stundām ilgi būtu koncentrēti un nekaitinātos. mācībām der tikpat labi."),
  ("vajag atiestatīties → kaķa murrāšana","maiga 25–50 hz dūkoņa. kaut kā viss šķiet mazāk steidzams."),
  ("nevari aizmigt → rozā troksnis","maigāks par balto troksni, kā vienmērīgs lietus. pētījumi to saista ar dziļāku miegu."),
  ("pārstimulēta → dziedošās bļodas","tibetiešu dziedošās bļodas rada vienu garu toni, kas lēnām izgaist. smadzenes tam seko un arī palēninās."),
  ("satraukta elpošana → okeāna viļņi","viļņu ritms atbilst lēnai elpošanai, un tu sāc elpot līdzi.")],
 "kā tās lietot",["binaurālie ritmi darbojas tikai ar austiņām","turi skaļumu zemu","pietiek ar 10–30 minūtēm","meklē nosaukumu spotify vai youtube"],
 "un kad smadzenēm vajag ko jaunu: 5 minūtes [[Sophia lietotnē]]. šodien: kāpēc renesanse sākās Itālijā"],
}
def postW(l):
  t,st,items,howt,how,app=WL[l]; cp,cb=CAP[l]
  S={"1":schema([im(0,702,1080,648,SW+"1.jpg",[0,702,1080,648]),tx(20,500,760,t,44),tx(20,640,1000,st,24)],fond="#ffffff")}
  for k,(ti,de) in enumerate(items):
    n=k+2; b=W_IMG[n]; y=W_TXT[n]
    dy=70 if len(ti)<=42 else 125
    S[str(n)]=schema([im(b[0],b[1],b[2],b[3],SW+f"{n}.jpg",b),tx(60,y,960,ti,40),tx(62,y+dy,880,de,28)],fond="#ffffff")
  S["9"]=schema([im(0,0,538,648,cp,cb),im(542,0,538,648,SW+"9.jpg",[540,0,540,648]),tx(20,684,1000,howt,40),
     tx(24,770,1000,"\n".join("• "+x for x in how),32,interligne=1.3),tx(24,1010,1000,app,28),
     {"t":"image","x":24,"y":1150,"l":336,"h":136,"source":APP}],app=True,fond="#ffffff")
  return S

# ---------- D : 7710116343370091797 (plans, @trydetour) ----------
D="7710116343370091797"
DL={
"en":["10/10 habits of people who [[always have plans]]",[("1. they text [[first]].","they're the one who sends “who's free tonight?” at 4pm. someone always is."),
  ("2. they send a [[time]], not a “we should”.","“thursday, 7pm, the ramen place on the corner.” no poll, no “when works for everyone”."),
  ("3. they keep it [[easy]].","a sunset walk by the river, a cheap coffee and a lap of the park. low effort means it actually happens."),
  ("4. they keep a [[list]].","a notes app list of every bar, gig and café someone mentioned. “idk what to do” never happens."),
  ("5. they go [[small]] and often.","tuesday trivia, a thursday walk, sunday markets. small plans every week beat one big trip a year.")],
 "be the friend with [[the plan]].","my ideas come from [[the Sophia app]]: 5 min of history or art a day, so i always have somewhere to suggest."],
"fr":["10/10 habitudes des gens qui [[ont toujours des plans]]",[("1. ils écrivent [[en premier]].","c'est eux qui envoient « qui est dispo ce soir ? » à 16 h. quelqu'un l'est toujours."),
  ("2. ils donnent une [[heure]], pas un « faudrait qu'on ».","« jeudi, 19 h, le resto de ramen du coin. » pas de sondage, pas de « quand ça arrange tout le monde »."),
  ("3. ils font [[simple]].","une balade au coucher du soleil, un café pas cher et un tour du parc. peu d'effort, donc ça se fait vraiment."),
  ("4. ils ont une [[liste]].","une liste dans leurs notes avec chaque bar, concert et café que quelqu'un a cité. « je sais pas quoi faire » n'arrive jamais."),
  ("5. ils voient [[petit]], et souvent.","un quiz le mardi, une balade le jeudi, le marché le dimanche. des petits plans chaque semaine valent mieux qu'un gros voyage par an.")],
 "sois la personne qui a [[le plan]].","mes idées viennent de [[l'appli Sophia]] : 5 min d'histoire ou d'art par jour, alors j'ai toujours un endroit à proposer."],
"de":["10/10 Gewohnheiten von Leuten, die [[immer Pläne haben]]",[("1. sie schreiben [[zuerst]].","sie schicken um 16 Uhr „wer hat heute Abend Zeit?“. irgendwer hat immer Zeit."),
  ("2. sie nennen eine [[Uhrzeit]], kein „wir sollten mal“.","„Donnerstag, 19 Uhr, der Ramen-Laden an der Ecke.“ keine Umfrage, kein „wann passt es allen?“"),
  ("3. sie halten es [[einfach]].","ein Spaziergang zum Sonnenuntergang, ein günstiger Kaffee und eine Runde durch den Park. wenig Aufwand heißt: es passiert wirklich."),
  ("4. sie führen eine [[Liste]].","eine Notiz mit jeder Bar, jedem Konzert und jedem Café, das jemand erwähnt hat. „keine Ahnung, was wir machen“ gibt's nie."),
  ("5. sie planen [[klein]] und oft.","Quiz am Dienstag, Spaziergang am Donnerstag, Markt am Sonntag. kleine Pläne jede Woche schlagen eine große Reise im Jahr.")],
 "sei die Person mit [[dem Plan]].","meine Ideen kommen aus [[der Sophia-App]]: 5 Minuten Geschichte oder Kunst am Tag, also habe ich immer einen Ort vorzuschlagen."],
"es":["10/10 hábitos de la gente que [[siempre tiene planes]]",[("1. escriben [[primero]].","son quienes mandan “¿quién está libre esta noche?” a las 4. siempre hay alguien."),
  ("2. ponen una [[hora]], no un “tenemos que quedar”.","“jueves, 7 de la tarde, el ramen de la esquina.” sin encuestas, sin “¿cuándo le va bien a todos?”"),
  ("3. lo hacen [[fácil]].","un paseo al atardecer, un café barato y una vuelta al parque. poco esfuerzo significa que de verdad pasa."),
  ("4. tienen una [[lista]].","una lista en las notas con cada bar, concierto y café que alguien mencionó. el “no sé qué hacer” nunca pasa."),
  ("5. van a lo [[pequeño]] y seguido.","trivia el martes, un paseo el jueves, mercadillo el domingo. planes pequeños cada semana ganan a un gran viaje al año.")],
 "sé la persona con [[el plan]].","mis ideas salen de [[la app Sophia]]: 5 min de historia o arte al día, así que siempre tengo un sitio que proponer."],
"it":["10/10 abitudini delle persone che [[hanno sempre un programma]]",[("1. scrivono [[per primi]].","sono quelli che alle 16 mandano “chi è libero stasera?”. qualcuno lo è sempre."),
  ("2. danno un [[orario]], non un “dovremmo vederci”.","“giovedì, ore 19, il ramen all'angolo.” niente sondaggi, niente “quando va bene a tutti?”"),
  ("3. la fanno [[facile]].","una passeggiata al tramonto, un caffè economico e un giro del parco. poco sforzo vuol dire che succede davvero."),
  ("4. hanno una [[lista]].","una lista nelle note con ogni bar, concerto e caffè che qualcuno ha nominato. il “boh, che facciamo?” non capita mai."),
  ("5. puntano sul [[piccolo]], e spesso.","quiz il martedì, passeggiata il giovedì, mercatino la domenica. piccoli piani ogni settimana battono un grande viaggio all'anno.")],
 "sii la persona con [[il piano]].","le mie idee arrivano dall'[[app Sophia]]: 5 minuti di storia o arte al giorno, così ho sempre un posto da proporre."],
}
END=[(["1. they text first."],["they’re the one who sends “who’s free","tonight?” at 4pm. someone always is."]),
     (["2. they send a time, not a “we","should”."],["“thursday, 7pm, hakata gensuke on russell","st.” no poll, no “when works for everyone”."]),
     (["3. they keep it easy."],["a sunset walk along the yarra, a $5 coffee","and a lap of the tan. low effort means it","actually happens."]),
     (["4. they keep a list."],["a notes app list of every bar, gig and café","someone mentioned. “idk what to do” never","happens."]),
     (["5. they go small and often."],["tuesday trivia, a thursday walk, sunday","markets. small plans every week beat one big","trip a year."])]
def postD(l):
  t1,items,fin,app=DL[l]; cp,cb=CAP[l]
  S={"1":norm({"T1":T(["10/10 habits of people who","always have plans"],t1)})}
  for k,((ti,de),(e1,e2)) in enumerate(zip(items,END)):
    n=str(k+2)
    if k==1: S[n]=norm({"T1":T(e1,ti),"T2":T(e2,de)})
    else: S[n]=norm({"T1a":T(e1,ti),"T1b":T(e2,de)},{"T1":1})
  S["7"]=schema([tx(84,180,940,fin,50),tx(86,270,900,app,30,couleur="#444444"),
     im(84,440,460,600,f"sources/{D}_7.jpg",[150,361,470,600]),im(566,440,440,600,cp,cb),
     {"t":"image","x":84,"y":1080,"l":420,"h":170,"source":APP}],app=True)
  return S

# ---------- E : 7705553636423634196 (après la salle, @trydetour) ----------
E="7705553636423634196"
EL={
"en":[("gym's done. it's 11am. now what?","(don't go home first)"),[("1. get a coffee somewhere new","you're already out"),("2. text your gym mate: “breakfast?”","don't go home first"),("3. go for a swim","the sea, not the gym pool"),("4. walk a part of town you never go to","you're warmed up anyway"),("5. join a pickup game","basketball, soccer, anything"),("6. go to a market","eat your protein there")],
 "send this to your gym mate","that's 6. there are 365.","one new thing a day: 5 min on [[the Sophia app]]. today: why the renaissance started in italy"],
"fr":[("salle finie. il est 11 h. et maintenant ?","(ne rentre pas tout de suite)"),[("1. prends un café dans un endroit nouveau","t'es déjà dehors"),("2. écris à ton pote de salle : « petit-déj ? »","ne rentre pas d'abord"),("3. va nager","la mer, pas la piscine de la salle"),("4. marche dans un quartier où tu ne vas jamais","t'es échauffé de toute façon"),("5. rejoins un match improvisé","basket, foot, n'importe quoi"),("6. va au marché","mange tes protéines là-bas")],
 "envoie ça à ton pote de salle","ça fait 6. il y en a 365.","une chose nouvelle par jour : 5 min sur [[l'appli Sophia]]. aujourd'hui : pourquoi camus imagine sisyphe heureux"],
"de":[("Training fertig. 11 Uhr. und jetzt?","(geh nicht erst heim)"),[("1. trink einen Kaffee an einem neuen Ort","du bist eh schon draußen"),("2. schreib deinem Gym-Buddy: „Frühstück?“","geh nicht erst heim"),("3. geh schwimmen","im Meer, nicht im Gym-Pool"),("4. lauf durch ein Viertel, in das du nie gehst","du bist eh aufgewärmt"),("5. spiel bei einem offenen Spiel mit","Basketball, Fußball, egal"),("6. geh auf einen Markt","iss dein Protein dort")],
 "schick das deinem Gym-Buddy","das sind 6. es gibt 365.","jeden Tag etwas Neues: 5 Minuten in [[der Sophia-App]]. heute: wie der Urknall ablief"],
"es":[("gym terminado. son las 11. ¿y ahora qué?","(no vuelvas a casa todavía)"),[("1. tómate un café en un sitio nuevo","ya estás fuera"),("2. escríbele a tu compi del gym: “¿desayunamos?”","no vuelvas a casa primero"),("3. ve a nadar","al mar, no a la piscina del gym"),("4. camina por una zona a la que nunca vas","total, ya has calentado"),("5. únete a un partido improvisado","básquet, fútbol, lo que sea"),("6. ve a un mercado","cómete la proteína allí")],
 "manda esto a tu compi del gym","esas son 6. hay 365.","una cosa nueva al día: 5 min en [[la app Sophia]]. hoy: por qué el cielo es azul"],
"it":[("palestra finita. sono le 11. e adesso?","(non tornare subito a casa)"),[("1. prendi un caffè in un posto nuovo","tanto sei già fuori"),("2. scrivi al tuo compagno di palestra: “colazione?”","non tornare prima a casa"),("3. vai a nuotare","il mare, non la piscina della palestra"),("4. cammina in una zona dove non vai mai","tanto sei già riscaldato"),("5. unisciti a una partita improvvisata","basket, calcio, qualsiasi cosa"),("6. vai al mercato","mangia lì le tue proteine")],
 "manda questo al tuo compagno di palestra","queste sono 6. ce ne sono 365.","una cosa nuova al giorno: 5 minuti sull'[[app Sophia]]. oggi: perché la porpora era il colore dei re"],
}
ENE=[(["gym’s done. it’s 11am.","now what?"],["(don’t go home first)"],2),
     (["1. get a coffee","somewhere new"],["you’re already out"],2),(["2. text your gym","mate: “breakfast?”"],["don’t go home first"],2),(["3. go for a swim"],["the sea, not the gym pool"],1),
     (["4. walk a part of","town you never go to"],["you’re warmed up anyway"],2),(["5. join a pickup game"],["basketball, soccer, anything"],1),(["6. go to a market"],["eat your protein there"],1)]
def postE(l):
  first,items,send,fin,app=EL[l]; cp,cb=CAP[l]
  S={}
  for k,((ti,de),(e1,e2,sc)) in enumerate(zip([first]+items,ENE)):
    S[str(k+1)]=norm({"T1a":T(e1,ti),"T1b":T(e2,de)},{"T1":sc})
  S["7"]["textes"]["T2"]=T(["send this to your gym mate"],send)
  S["8"]=schema([tx(60,70,960,fin,56,align="centre"),im(290,250,500,603,cp,cb),
     {"t":"image","x":330,"y":890,"l":420,"h":170,"source":APP},tx(90,1100,900,app,34,align="centre")],app=True)
  return S

for pid,f,langs in [(W,postW,['fr','en','de','pl','lv']),(D,postD,['fr','en','de','es','it']),(E,postE,['fr','en','de','es','it'])]:
  for l in langs:
    open(f'posts/{pid}.{l}.json','w').write(json.dumps({"post_id":pid,"slides":f(l)},ensure_ascii=False,indent=1)+'\n')
print('ok')
