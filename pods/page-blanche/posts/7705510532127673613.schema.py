import json
from PIL import Image
P="7705510532127673613"
EN={2:(["1.Do nothing or do the","work"],["If you don't feel like","working, that's fine.","But don't distract","yourself with your","phone. Just sit there","until working feels","better than being","bored."]),
3:(["2.Pair boring tasks with","something fun"],["Only listen to your","favorite podcast while","cleaning, walking, or","working out. Pairing","something enjoyable","with something","difficult makes it","easier to stick to."]),
4:(["3.Make your plan","impossible to ignore"],["Try using planner apps","that keeps current tasks","visible on lock screen. It's","much easier to follow","your plan when it's","always right in front of","you."]),
5:(["4.Record yourself working","or studying"],["Set up your phone","and record yourself","doing your tasks like","you're filming a vlog. It","can make boring tasks","more engaging while","keeping your phone","occupied."]),
6:(["5.Make time audible"],["Set a subtle sound to","play every 30 or 60","minutes. It reminds","you that time is","passing when you're","completely absorbed","in something."])}
IMG={2:'268143c0',3:'126a0f7f',5:'02cc93bc',6:'0fae1159'}
L={
"fr":dict(t="5 habitudes pour arrêter de gâcher ta vie",st="(pour les procrastinateurs chroniques)",
 s={2:("1. ne fais rien, ou fais le boulot","t'as pas envie de bosser ? ok. mais te distrais pas avec ton tel. reste juste assise là jusqu'à ce que bosser devienne [[moins chiant que l'ennui]]."),
 3:("2. associe une tâche chiante à un truc sympa","ton podcast préféré, tu l'écoutes [[seulement]] en faisant le ménage, en marchant ou au sport. mélanger un plaisir et une corvée, ça aide à tenir."),
 4:("3. rends tes pauses [[utiles]]","avant je scrollais H24 entre deux tâches. maintenant, quand je prends mon tel par réflexe, j'apprends un truc en 5 min sur [[l'appli Sophia]] et je me remets au boulot."),
 5:("4. filme-toi en train de bosser","pose ton tel et filme-toi pendant tes tâches comme si tu tournais un vlog. ça rend les trucs chiants plus prenants, et ton tel est [[occupé]]."),
 6:("5. rends le temps [[audible]]","mets un petit son toutes les 30 ou 60 minutes. ça te rappelle que le temps passe quand t'es complètement absorbée par autre chose.")}),
"en":dict(t="5 habits to stop wasting your life",st="(for chronic procrastinators)",
 s={2:("1.Do nothing or do the work","If you don't feel like working, that's fine. But don't distract yourself with your phone. Just sit there until working feels [[better than being bored]]."),
 3:("2.Pair boring tasks with something fun","Only listen to your favorite podcast while cleaning, walking, or working out. Pairing something enjoyable with something difficult makes it easier to stick to."),
 4:("3.Make your breaks [[useful]]","I used to doomscroll between tasks. Now when I grab my phone out of habit, I learn something in 5 min on [[the Sophia app]] and get back to work."),
 5:("4.Record yourself working or studying","Set up your phone and record yourself doing your tasks like you're filming a vlog. It can make boring tasks more engaging while keeping your phone [[occupied]]."),
 6:("5.Make time [[audible]]","Set a subtle sound to play every 30 or 60 minutes. It reminds you that time is passing when you're completely absorbed in something.")}),
"es":dict(t="5 hábitos para dejar de desperdiciar tu vida",st="(para procrastinadores crónicos)",
 s={2:("1. no hagas nada o haz el trabajo","¿no te apetece trabajar? vale. pero no te distraigas con el móvil. quédate ahí sentada hasta que trabajar sea [[mejor que aburrirte]]."),
 3:("2. junta las tareas aburridas con algo divertido","escucha tu podcast favorito [[solo]] mientras limpias, caminas o entrenas. juntar algo que te gusta con algo difícil hace más fácil mantenerlo."),
 4:("3. haz que tus descansos sean [[útiles]]","antes hacía scroll entre tarea y tarea. ahora, cuando cojo el móvil por inercia, aprendo algo en 5 min en [[la app Sophia]] y vuelvo al trabajo."),
 5:("4. grábate trabajando o estudiando","coloca el móvil y grábate haciendo tus tareas como si fuera un vlog. las tareas aburridas se vuelven más llevaderas y el móvil está [[ocupado]]."),
 6:("5. haz que el tiempo [[suene]]","pon un sonido suave cada 30 o 60 minutos. te recuerda que el tiempo pasa cuando estás totalmente metida en algo.")}),
"el":dict(t="5 συνήθειες για να σταματήσεις να σπαταλάς τη ζωή σου",st="(για χρόνιους αναβλητικούς)",
 s={2:("1. μην κάνεις τίποτα ή κάνε τη δουλειά","δεν έχεις όρεξη για δουλειά; οκ. αλλά μην αποσπάσαι με το κινητό. κάτσε απλώς εκεί μέχρι η δουλειά να γίνει [[καλύτερη από τη βαρεμάρα]]."),
 3:("2. συνδύασε τις βαρετές δουλειές με κάτι ωραίο","άκου το αγαπημένο σου podcast [[μόνο]] όταν καθαρίζεις, περπατάς ή γυμνάζεσαι. όταν συνδυάζεις κάτι ευχάριστο με κάτι δύσκολο, το κρατάς πιο εύκολα."),
 4:("3. κάνε τα διαλείμματά σου [[χρήσιμα]]","παλιά έκανα scroll ανάμεσα στις δουλειές. τώρα, όταν πιάνω το κινητό από συνήθεια, μαθαίνω κάτι σε 5 λεπτά στην [[εφαρμογή Sophia]] και γυρνάω στη δουλειά."),
 5:("4. βιντεοσκόπησε τον εαυτό σου να δουλεύει","στήσε το κινητό και τράβα τον εαυτό σου σαν να γυρίζεις vlog. οι βαρετές δουλειές γίνονται πιο ενδιαφέρουσες και το κινητό είναι [[απασχολημένο]]."),
 6:("5. κάνε τον χρόνο να [[ακούγεται]]","βάλε έναν διακριτικό ήχο κάθε 30 ή 60 λεπτά. σου θυμίζει ότι ο χρόνος περνάει όταν είσαι εντελώς απορροφημένη σε κάτι.")}),
"fi":dict(t="5 tapaa lopettaa elämän haaskaaminen",st="(kroonisille vitkuttelijoille)",
 s={2:("1. älä tee mitään tai tee työ","eikö huvita tehdä töitä? ok. mutta älä viihdytä itseäsi puhelimella. istu vain siinä, kunnes työnteko tuntuu [[paremmalta kuin tylsyys]]."),
 3:("2. yhdistä tylsä tehtävä johonkin kivaan","kuuntele lempipodcastiasi [[vain]] siivotessa, kävellessä tai treenatessa. kun yhdistät mukavan asian vaikeaan, siinä on helpompi pysyä."),
 4:("3. tee tauoistasi [[hyödyllisiä]]","ennen skrollasin tehtävien välissä. nyt kun tartun puhelimeen tottumuksesta, opin jotain 5 minuutissa [[Sophia-sovelluksessa]] ja palaan töihin."),
 5:("4. kuvaa itsesi tekemässä töitä","laita puhelin kuvaamaan, kun teet tehtäviäsi, kuin tekisit vlogia. tylsät jutut muuttuvat kiinnostavammiksi ja puhelin on [[varattu]]."),
 6:("5. tee ajasta [[kuuluvaa]]","laita hiljainen äänimerkki soimaan 30 tai 60 minuutin välein. se muistuttaa, että aika kuluu, kun olet täysin uppoutunut johonkin.")}),
}
for l,c in L.items():
  d={"post_id":P,"slides":{}}
  d["slides"]["1"]={"textes":{},"images":{},"schema":{"fond":"#ffffff","elements":[
    {"t":"texte","x":97,"y":(195 if len(c["t"])<=42 else 120),"l":900,"taille":(74 if len(c["t"])<=42 else 60),"texte":c["t"],"interligne":1.3},
    {"t":"image","x":96,"y":442,"l":620,"h":620,"source":"sources/os_0341ad9d.jpg"},
    {"t":"texte","x":97,"y":1105,"l":900,"taille":34,"texte":c['st']}]}}
  for s in range(2,7):
    t1,t2=c['s'][s]
    sd={"textes":{"T1":{"en":EN[s][0],"texte":t1},"T2":{"en":EN[s][1],"texte":t2}}}
    if s==4: sd["images"]={"I1":"sophia_capture"}
    else:
      i=IMG[s]; w,h=Image.open(f'sources/os_{i}.jpg').size
      sd["images"]={"I1":{"remplacer":{"source":f"sources/os_{i}.jpg","boite":[0,0,w,h]}}}
    d["slides"][str(s)]=sd
  json.dump(d,open(f'posts/{P}.{l}.json','w'),ensure_ascii=False,indent=1)
print('ok')
