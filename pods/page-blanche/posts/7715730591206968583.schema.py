import json,sys
L={
"fr":dict(cover="comment transformer n'importe quel grand rêve en un truc faisable ce soir",
 s=["étape 1 : écris ton rêve tout en haut","étape 2 : juste en dessous, écris ce qui doit arriver juste avant","étape 3 : pose la même question à chaque nouvelle marche","étape 4 : arrête-toi quand la dernière marche se fait aujourd'hui","la même échelle marche pour tous les rêves : la dernière marche est toujours petite"],
 reve="le rêve",auj="aujourd'hui",
 b=["un mois à bali","billets et logement réservés","l'argent est mis de côté","mettre une somme fixe de côté chaque mois","chercher ce que coûte vraiment un mois là-bas"],
 r3=["une peau nette","parler espagnol","ma propre boîte"],a3=["prendre rdv chez un dermato","choisir une série à regarder en espagnol","noter 3 trucs pour lesquels on me demande de l'aide"],
 app="mon échelle à moi : « parler d'art sans bluffer » tout en haut. la dernière marche ? 5 min par soir sur [[l'appli Sophia]]"),
"en":dict(cover="the way to turn any big dream into something you can do tonight",
 s=["step 1: write your dream at the very top","step 2: below it, write what has to happen right before it","step 3: keep asking the same question about every new step","step 4: stop when the bottom step is something you can do today","the same ladder works for any dream, the bottom step is always small"],
 reve="the dream",auj="today",
 b=["a month in bali","tickets and a place booked","the money is saved","putting a set amount aside every month","find out what a month there really costs"],
 r3=["clear skin","fluent spanish","my own business"],a3=["book a dermatologist","pick one show to watch in spanish","write down 3 things people ask me for help with"],
 app="my own ladder: “talk about art without bluffing” at the top. the bottom step? 5 min a night on [[the Sophia app]]"),
"es":dict(cover="cómo convertir cualquier gran sueño en algo que puedes hacer esta noche",
 s=["paso 1: escribe tu sueño arriba del todo","paso 2: debajo, escribe lo que tiene que pasar justo antes","paso 3: hazte la misma pregunta con cada nuevo escalón","paso 4: para cuando el último escalón sea algo que puedes hacer hoy","la misma escalera sirve para cualquier sueño, el último escalón siempre es pequeño"],
 reve="el sueño",auj="hoy",
 b=["un mes en bali","billetes y alojamiento reservados","el dinero está ahorrado","apartar una cantidad fija cada mes","averiguar cuánto cuesta de verdad un mes allí"],
 r3=["piel limpia","hablar inglés con soltura","mi propio negocio"],a3=["pedir cita con el dermatólogo","elegir una serie para ver en inglés","apuntar 3 cosas en las que me piden ayuda"],
 app="mi escalera: «hablar de arte sin fingir» arriba del todo. ¿el último escalón? 5 min cada noche en [[la app Sophia]]"),
"de":dict(cover="so wird aus jedem großen Traum etwas, das du heute Abend machen kannst",
 s=["Schritt 1: schreib deinen Traum ganz nach oben","Schritt 2: schreib darunter, was direkt davor passieren muss","Schritt 3: stell dieselbe Frage bei jeder neuen Stufe","Schritt 4: hör auf, wenn die unterste Stufe etwas für heute ist","dieselbe Leiter klappt für jeden Traum, die unterste Stufe ist immer klein"],
 reve="der Traum",auj="heute",
 b=["ein Monat auf Bali","Flug und Unterkunft gebucht","das Geld ist gespart","jeden Monat einen festen Betrag zurücklegen","rausfinden, was ein Monat dort wirklich kostet"],
 r3=["reine Haut","fließend Spanisch","mein eigenes Business"],a3=["Termin beim Hautarzt machen","eine Serie auf Spanisch aussuchen","3 Dinge aufschreiben, bei denen mich Leute um Hilfe bitten"],
 app="meine eigene Leiter: „über Kunst reden, ohne zu bluffen“ ganz oben. die unterste Stufe? 5 Minuten pro Abend in [[der Sophia-App]]"),
"it":dict(cover="come trasformare qualsiasi grande sogno in qualcosa che puoi fare stasera",
 s=["step 1: scrivi il tuo sogno in cima","step 2: sotto, scrivi cosa deve succedere subito prima","step 3: fatti la stessa domanda a ogni nuovo gradino","step 4: fermati quando l'ultimo gradino è qualcosa da fare oggi","la stessa scala funziona per ogni sogno, l'ultimo gradino è sempre piccolo"],
 reve="il sogno",auj="oggi",
 b=["un mese a bali","biglietti e alloggio prenotati","i soldi sono messi da parte","mettere da parte una cifra fissa ogni mese","scoprire quanto costa davvero un mese lì"],
 r3=["pelle pulita","parlare spagnolo","la mia attività"],a3=["prenotare dal dermatologo","scegliere una serie da guardare in spagnolo","scrivere 3 cose per cui mi chiedono aiuto"],
 app="la mia scala: «parlare d'arte senza bluffare» in cima. l'ultimo gradino? 5 minuti ogni sera sull'[[app Sophia]]"),
}
BX,BL,BH=262,556,94
YS=[395,582,769,954,1139]
def titre(t): return {"t":"texte","x":111,"y":178,"l":858,"taille":36,"texte":t}
def echelle(n,c,last_today=False):
  el=[{"t":"texte","x":250,"y":352,"l":300,"taille":17,"texte":c['reve']}]
  for i in range(n):
    thick= last_today and i==n-1
    if thick: el.append({"t":"texte","x":250,"y":YS[i]-38,"l":300,"taille":17,"texte":c['auj']})
    el.append({"t":"boite","x":BX,"y":YS[i],"l":BL,"h":BH,"epaisseur":4 if thick else 2,"texte":c['b'][i],"taille":24})
    if i>0: el.append({"t":"fleche","x1":540,"y1":YS[i]-8,"x2":540,"y2":YS[i-1]+BH+10,"epaisseur":2})
  return el
def colonnes(c):
  el=[]
  for k,x in enumerate([112,412,712]):
    el.append({"t":"texte","x":x,"y":400,"l":250,"taille":17,"texte":c['reve']})
    el.append({"t":"boite","x":x,"y":440,"l":256,"h":100,"epaisseur":2,"texte":c['r3'][k],"taille":22})
    el.append({"t":"texte","x":x,"y":1014,"l":250,"taille":17,"texte":c['auj']})
    el.append({"t":"boite","x":x,"y":1054,"l":256,"h":140,"epaisseur":4,"texte":c['a3'][k],"taille":21})
    el.append({"t":"fleche","x1":x+128,"y1":1046,"x2":x+128,"y2":550,"epaisseur":2,"pointille":True})
  return el
for l,c in L.items():
  d={"post_id":"7715730591206968583","slides":{}}
  d["slides"]["1"]={"textes":{"T1":{"en":["by @thewellnessforquitters"],"texte":""},"T2":{"en":["the way to turn any big dream","into something you can do tonight"],"texte":c['cover']}},
    "images":{"I1":{"remplacer":{"source":"sources/os_0a89963a.jpg","boite":[0,1050,1504,891]}}}}
  sch=[echelle(1,c),echelle(2,c),echelle(4,c),echelle(5,c,True)]
  for i,els in enumerate(sch):
    d["slides"][str(i+2)]={"textes":{},"images":{},"schema":{"fond":"#fbfbfb","elements":[titre(c['s'][i])]+els}}
  d["slides"]["6"]={"textes":{},"images":{},"schema":{"fond":"#fbfbfb","elements":[{"t":"texte","x":104,"y":178,"l":870,"taille":36,"texte":c['s'][4]}]+colonnes(c)}}
  d["slides"]["7"]={"textes":{"T1":{"en":["welcome to the club","@thewellnessforquitters on Substack"],"texte":c['app']}},"images":{"I1":"sophia_capture"}}
  json.dump(d,open(f'posts/7715730591206968583.{l}.json','w'),ensure_ascii=False,indent=1)
print('ok')
