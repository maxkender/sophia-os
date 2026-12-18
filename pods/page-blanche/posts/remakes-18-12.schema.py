import json,re
CAP={'fr':('assets/sophia/fr/lecon.jpg',[0,120,739,890]),'en':('assets/sophia/en/lecon.jpg',[0,150,924,1113]),'de':('assets/sophia/de/lecon.jpg',[0,150,924,1113]),
     'es':('assets/sophia/es/accueil.jpg',[0,120,739,890]),'it':('assets/sophia/it/accueil.jpg',[0,120,739,890])}
TOP={'fr':"pourquoi camus imagine sisyphe heureux",'en':"why the renaissance started in italy",'de':"wie der Urknall ablief",'es':"por qué el cielo es azul",'it':"perché la porpora era il colore dei re"}
APP='assets/sophia/appstore.jpg'
def P(t): return re.sub(r'\]\]([.,:;!?”“»«"…]+)',r'\1]]',t)
def schema(els,app=False): return {"textes":{},"images":({"X":"sophia_capture"} if app else {}),"schema":{"fond":"#fdfdfd","elements":els}}
def tx(x,y,l,t,s,**k): d={"t":"texte","x":x,"y":y,"l":l,"taille":s,"texte":P(t)}; d.update(k); return d
def im(x,y,l,h,src,b=None):
  d={"t":"image","x":x,"y":y,"l":l,"h":h,"source":src}
  if b: d["boite"]=b
  return d
def nl(t,s,l): return max(1,int(len(re.sub(r'\[\[|\]\]','',t))/(l/(s*0.5)))+1)
def page(src,x0,title,subs,box,ts=46,ss=29,y0=230,after=None):
  L=1080-2*x0; els=[tx(x0,y0,L,title,ts,interligne=1.2)]; y=y0+nl(title,ts,L)*int(ts*1.2)+16
  for s in subs: els.append(tx(x0,y,L,s,ss,couleur="#444444")); y+=nl(s,ss,L)*int(ss*1.3)+10
  yi=max(box[1],y+24); h=min(box[3],(1400 if not after else 1330)-yi)
  els.append(im(box[0],yi,box[2],h,src,[box[0],box[1],box[2],h]))
  if after: els.append(tx(x0,yi+h+24,L,after,ss))
  return els
def soph_split(src,x0,title,sub,box,l):
  cp,cb=CAP[l]; L=1080-2*x0
  els=[tx(x0,230,L,title,46,interligne=1.2)]; y=230+nl(title,46,L)*55+16
  els.append(tx(x0,y,L,sub,29,couleur="#444444")); y+=nl(sub,29,L)*38+30
  els+=[im(x0,y,450,560,src,[box[0]+120,box[1],470,box[3]]),im(x0+470,y,440,530,cp,cb),{"t":"image","x":x0,"y":y+580,"l":336,"h":136,"source":APP}]
  return schema(els,app=True)
def soph_center(title,sub,l):
  cp,cb=CAP[l]
  return schema([tx(60,90,960,title,54,align="centre"),im(290,260,500,603,cp,cb),{"t":"image","x":330,"y":900,"l":420,"h":170,"source":APP},tx(90,1100,900,sub,32,align="centre")],app=True)

# ---------- X : 7711978905749540148 (@trydetour) ----------
X="7711978905749540148"
XB={1:[56,472,815,699],2:[56,406,815,609],3:[56,471,815,609],4:[56,405,815,609],5:[56,471,815,609],6:[56,405,815,609],7:[56,471,815,609]}
XL={
"en":[("everyone says your city has so much to do. [[name 3 things you did last month.]]",[]),("“brunch, the pub, a birthday” [[doesn't count.]]",[]),("we live in one of the best cities in the world",["and [[do 1% of it.]]"]),("it's not that there's nothing to do.",["there's [[too much]], so we pick nothing."]),("so we go back to the [[same 4 places.]]",["because they're easy."]),("imagine if something just told you",["[[where to go this week.]]"]),
 ("send this to the friend who'd [[actually go]] with you.","and to always have something to talk about there: 5 min a day on [[the Sophia app]]. today: "+TOP['en'])],
"fr":[("tout le monde dit que ta ville a plein de trucs à faire. [[cite 3 trucs que t'as faits le mois dernier.]]",[]),("« brunch, bar, anniversaire » [[ça compte pas.]]",[]),("on vit dans une des plus belles villes du monde",["et on en [[fait 1 %.]]"]),("c'est pas qu'il y a rien à faire.",["y en a [[trop]], alors on choisit rien."]),("alors on retourne aux [[4 mêmes endroits.]]",["parce que c'est facile."]),("imagine que quelque chose te dise juste",["[[où aller cette semaine.]]"]),
 ("envoie ça à l'ami qui [[irait vraiment]] avec toi.","et pour avoir toujours un truc à raconter là-bas : 5 min par jour sur [[l'appli Sophia]]. aujourd'hui : "+TOP['fr'])],
"de":[("alle sagen, in deiner Stadt gibt's so viel zu tun. [[nenn 3 Dinge, die du letzten Monat gemacht hast.]]",[]),("„Brunch, Kneipe, Geburtstag“ [[zählt nicht.]]",[]),("wir leben in einer der besten Städte der Welt",["und [[nutzen 1 % davon.]]"]),("es ist nicht so, dass es nichts zu tun gibt.",["es gibt [[zu viel]], also machen wir nichts."]),("also gehen wir zurück an die [[gleichen 4 Orte.]]",["weil's einfach ist."]),("stell dir vor, dir würde einfach jemand sagen,",["[[wohin du diese Woche gehst.]]"]),
 ("schick das dem Freund, der [[wirklich mitkommen]] würde.","und damit ihr dort immer Gesprächsstoff habt: 5 Minuten am Tag in [[der Sophia-App]]. heute: "+TOP['de'])],
"es":[("todos dicen que tu ciudad tiene muchísimo que hacer. [[di 3 cosas que hiciste el mes pasado.]]",[]),("“brunch, el bar, un cumpleaños” [[no cuenta.]]",[]),("vivimos en una de las mejores ciudades del mundo",["y [[hacemos el 1 %.]]"]),("no es que no haya nada que hacer.",["hay [[demasiado]], así que no elegimos nada."]),("así que volvemos a los [[mismos 4 sitios.]]",["porque es fácil."]),("imagina que algo te dijera",["[[adónde ir esta semana.]]"]),
 ("manda esto al amigo que [[iría de verdad]] contigo.","y para tener siempre de qué hablar allí: 5 min al día en [[la app Sophia]]. hoy: "+TOP['es'])],
"it":[("tutti dicono che nella tua città c'è tantissimo da fare. [[nomina 3 cose che hai fatto il mese scorso.]]",[]),("“brunch, il pub, un compleanno” [[non contano.]]",[]),("viviamo in una delle città più belle del mondo",["e ne [[facciamo l'1%.]]"]),("non è che non ci sia niente da fare.",["c'è [[troppo]], quindi non scegliamo niente."]),("così torniamo negli [[stessi 4 posti.]]",["perché è facile."]),("immagina se qualcosa ti dicesse",["[[dove andare questa settimana.]]"]),
 ("manda questo all'amico che [[ci andrebbe davvero]] con te.","e per avere sempre qualcosa da raccontare lì: 5 minuti al giorno sull'[[app Sophia]]. oggi: "+TOP['it'])],
}
def postX(l):
  D=XL[l]; R={}
  for i in range(6): t,s=D[i]; R[str(i+1)]=schema(page(f"sources/{X}_{i+1}.jpg",56,t,s,XB[i+1]))
  t,s=D[6]; R["7"]=soph_split(f"sources/{X}_7.jpg",56,t,s,XB[7],l); return R

# ---------- Y : 7704247443000560916 (@detourdares) ----------
Y="7704247443000560916"
YB={1:[62,404,805,779],2:[62,400,805,689],3:[62,400,805,689],4:[62,453,805,689],5:[62,453,805,689],6:[62,400,805,689],7:[62,453,805,689],8:[62,400,805,689]}
YL={
"en":[("10/10 habits to become disgustingly magnetic","(niche edition)"),[("1. cook one great dinner","learn one dish you can make for 6"),("2. tell a story well","start at the moment it went wrong"),("3. remember names","say it straight back: “nice to meet you, sam”"),("4. play one song","just one, on anything, all the way through"),("5. know the good spots","keep a list of places to take people"),("6. host a night","invite 4 people. cards and snacks is enough"),("7. talk to anyone","ask: “how did you end up here?”")],"save this. send it to who'd learn one with you","one new thing a day.","5 min on [[the Sophia app]]. today: "+TOP['en']],
"fr":[("10/10 habitudes pour devenir indécemment magnétique","(version niche)"),[("1. cuisine un super dîner","apprends un plat que tu peux faire pour 6"),("2. raconte bien une histoire","commence au moment où tout a dérapé"),("3. retiens les prénoms","répète-le direct : « enchanté, sam »"),("4. joue un morceau","un seul, sur n'importe quoi, du début à la fin"),("5. connais les bons endroits","garde une liste d'endroits où emmener les gens"),("6. organise une soirée","invite 4 personnes. des cartes et des chips suffisent"),("7. parle à tout le monde","demande : « comment t'as atterri ici ? »")],"enregistre ça. envoie-le à qui en apprendrait un avec toi","une chose nouvelle par jour.","5 min sur [[l'appli Sophia]]. aujourd'hui : "+TOP['fr']],
"de":[("10/10 Gewohnheiten, um unverschämt anziehend zu werden","(Nischen-Edition)"),[("1. koch ein richtig gutes Abendessen","lern ein Gericht, das du für 6 machen kannst"),("2. erzähl eine Geschichte gut","fang an dem Moment an, als es schiefging"),("3. merk dir Namen","sag ihn sofort zurück: „schön dich kennenzulernen, Sam“"),("4. spiel einen Song","nur einen, auf irgendwas, komplett durch"),("5. kenn die guten Orte","führ eine Liste mit Orten, an die du Leute mitnimmst"),("6. lad zu einem Abend ein","lad 4 Leute ein. Karten und Snacks reichen"),("7. sprich mit jedem","frag: „wie bist du hier gelandet?“")],"speicher das. schick es dem, der eins mit dir lernen würde","jeden Tag etwas Neues.","5 Minuten in [[der Sophia-App]]. heute: "+TOP['de']],
"es":[("10/10 hábitos para volverte descaradamente magnético","(edición nicho)"),[("1. cocina una cena increíble","aprende un plato que puedas hacer para 6"),("2. cuenta bien una historia","empieza en el momento en que todo salió mal"),("3. recuerda los nombres","repítelo enseguida: “encantado, sam”"),("4. toca una canción","solo una, con lo que sea, de principio a fin"),("5. conoce los buenos sitios","ten una lista de lugares a los que llevar a la gente"),("6. organiza una noche","invita a 4 personas. cartas y picoteo es suficiente"),("7. habla con cualquiera","pregunta: “¿cómo acabaste aquí?”")],"guarda esto. mándalo a quien aprendería uno contigo","una cosa nueva al día.","5 min en [[la app Sophia]]. hoy: "+TOP['es']],
"it":[("10/10 abitudini per diventare sfacciatamente magnetico","(edizione di nicchia)"),[("1. cucina una cena pazzesca","impara un piatto che sai fare per 6"),("2. racconta bene una storia","parti dal momento in cui è andato tutto storto"),("3. ricorda i nomi","ripetilo subito: “piacere, sam”"),("4. suona una canzone","una sola, su qualsiasi cosa, dall'inizio alla fine"),("5. conosci i posti giusti","tieni una lista di posti dove portare la gente"),("6. organizza una serata","invita 4 persone. carte e snack bastano"),("7. parla con chiunque","chiedi: “come sei finito qui?”")],"salvalo. mandalo a chi ne imparerebbe uno con te","una cosa nuova al giorno.","5 minuti sull'[[app Sophia]]. oggi: "+TOP['it']],
}
def postY(l):
  (t,st),items,save,fin,sub=YL[l]; R={}
  R["1"]=schema(page(f"sources/{Y}_1.jpg",62,t,[st],YB[1]))
  for k,(ti,de) in enumerate(items):
    n=k+2; R[str(n)]=schema(page(f"sources/{Y}_{n}.jpg",62,ti,[de],YB[n],after=(save if n==8 else None)))
  R["9"]=soph_center(fin,sub,l); return R

# ---------- Z : 7711168882563730708 (@detourdares, dates) ----------
Z="7711168882563730708"
ZB={1:[84,372,739,819],2:[84,504,739,599],3:[84,431,739,599],4:[84,431,739,599],5:[84,481,739,599],6:[84,531,739,599],7:[84,481,739,599],8:[84,482,739,599]}
ZL={
"en":[("10/10 city dates that [[actually get you a second date]]",[]),("1. a [[rooftop cinema]] in summer.",["deckchairs, a movie and the city lights.","book the back row."]),("2. dumplings in [[chinatown.]]",["cheap, always busy.","sit at the shared table and order too much."]),("3. the [[pier]] after sunset.",["walk to the end and wait.","the city lights come on one by one. free."]),("4. jazz in [[a tiny bar.]]",["10pm, tiny room, live band.","but there's one problem with every list like this…"]),("here's the [[problem.]]",["you'll save this. you'll send it to them. and you'll still end up at dinner and drinks.","it's not that you need more ideas. it's that nothing makes you actually go…"]),
 ("so here's my [[fix.]]","5 min a day on [[the Sophia app]], then i pick a date that fits. today: "+TOP['en']),("send this to [[your date.]]",["for dates, mates, or just you xx"])],
"fr":[("10/10 dates en ville qui [[t'obtiennent vraiment un deuxième date]]",[]),("1. un [[cinéma en plein air]] l'été.",["transats, un film et les lumières de la ville.","prends le dernier rang."]),("2. des raviolis dans le [[quartier chinois.]]",["pas cher, toujours plein.","assieds-toi à la table commune et commande trop."]),("3. la [[jetée]] après le coucher du soleil.",["marche jusqu'au bout et attends.","les lumières de la ville s'allument une à une. gratuit."]),("4. du jazz dans [[un bar minuscule.]]",["22 h, salle minuscule, groupe live.","mais il y a un problème avec toutes les listes comme celle-ci…"]),("voilà le [[problème.]]",["tu vas l'enregistrer. tu vas l'envoyer. et vous finirez quand même au resto puis au bar.","c'est pas que tu manques d'idées. c'est que rien ne te fait vraiment y aller…"]),
 ("alors voilà ma [[solution.]]","5 min par jour sur [[l'appli Sophia]], puis je choisis un date qui va avec. aujourd'hui : "+TOP['fr']),("envoie ça à [[ton date.]]",["pour les dates, les potes, ou juste toi xx"])],
"de":[("10/10 Dates in der Stadt, die [[dir wirklich ein zweites Date bringen]]",[]),("1. ein [[Open-Air-Kino]] im Sommer.",["Liegestühle, ein Film und die Lichter der Stadt.","nimm die letzte Reihe."]),("2. Dumplings im [[Asia-Viertel.]]",["günstig, immer voll.","setz dich an den Gemeinschaftstisch und bestell zu viel."]),("3. der [[Steg]] nach Sonnenuntergang.",["lauf bis ans Ende und wart.","die Lichter der Stadt gehen eins nach dem anderen an. gratis."]),("4. Jazz in [[einer winzigen Bar.]]",["22 Uhr, winziger Raum, Liveband.","aber es gibt ein Problem mit jeder Liste wie dieser…"]),("hier ist das [[Problem.]]",["du speicherst das. du schickst es weiter. und ihr landet trotzdem beim Essen und auf einen Drink.","dir fehlen nicht die Ideen. dir fehlt etwas, das dich wirklich hingehen lässt…"]),
 ("also hier meine [[Lösung.]]","5 Minuten am Tag in [[der Sophia-App]], dann such ich ein Date, das dazu passt. heute: "+TOP['de']),("schick das [[deinem Date.]]",["für Dates, Freunde oder nur dich xx"])],
"es":[("10/10 citas en la ciudad que [[de verdad te consiguen una segunda cita]]",[]),("1. un [[cine al aire libre]] en verano.",["tumbonas, una peli y las luces de la ciudad.","reserva la última fila."]),("2. dumplings en el [[barrio chino.]]",["barato, siempre lleno.","siéntate en la mesa compartida y pide demasiado."]),("3. el [[muelle]] después del atardecer.",["camina hasta el final y espera.","las luces de la ciudad se encienden una a una. gratis."]),("4. jazz en [[un bar diminuto.]]",["10 de la noche, sala diminuta, banda en directo.","pero hay un problema con todas las listas como esta…"]),("este es el [[problema.]]",["lo vas a guardar. se lo vas a mandar. y acabaréis igual en una cena y unas copas.","no es que te falten ideas. es que nada hace que vayas de verdad…"]),
 ("así que esta es mi [[solución.]]","5 min al día en [[la app Sophia]], y luego elijo una cita que encaje. hoy: "+TOP['es']),("manda esto a [[tu cita.]]",["para citas, amigos, o solo para ti xx"])],
"it":[("10/10 appuntamenti in città che [[ti fanno davvero avere un secondo appuntamento]]",[]),("1. un [[cinema all'aperto]] d'estate.",["sdraio, un film e le luci della città.","prenota l'ultima fila."]),("2. ravioli cinesi nella [[chinatown.]]",["economico, sempre pieno.","siediti al tavolo comune e ordina troppo."]),("3. il [[molo]] dopo il tramonto.",["cammina fino in fondo e aspetta.","le luci della città si accendono una a una. gratis."]),("4. jazz in [[un bar minuscolo.]]",["alle 22, stanza minuscola, band dal vivo.","ma c'è un problema con tutte le liste come questa…"]),("ecco il [[problema.]]",["lo salverai. glielo manderai. e finirete comunque a cena e a bere qualcosa.","non è che ti servono più idee. è che niente ti fa andare davvero…"]),
 ("quindi ecco la mia [[soluzione.]]","5 minuti al giorno sull'[[app Sophia]], poi scelgo un appuntamento che c'entri. oggi: "+TOP['it']),("manda questo [[al tuo appuntamento.]]",["per appuntamenti, amici, o solo per te xx"])],
}
def postZ(l):
  D=ZL[l]; R={}
  for i in range(6): t,s=D[i]; R[str(i+1)]=schema(page(f"sources/{Z}_{i+1}.jpg",84,t,s,ZB[i+1],ss=28))
  t,s=D[6]; R["7"]=soph_split(f"sources/{Z}_8.jpg",84,t,s,ZB[8],l)
  t,s=D[7]; R["8"]=schema(page(f"sources/{Z}_8.jpg",84,t,s,ZB[8],ss=28)); return R

for pid,f in [(X,postX),(Y,postY),(Z,postZ)]:
  for l in ['fr','en','de','es','it']:
    open(f'posts/{pid}.{l}.json','w').write(json.dumps({"post_id":pid,"slides":f(l)},ensure_ascii=False,indent=1)+'\n')
print('ok')
