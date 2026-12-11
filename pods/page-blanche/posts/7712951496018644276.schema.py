import json
from PIL import Image
P="7712951496018644276"
EN={2:(["Play devil's advocate"],["Take something you","strongly believe and argue","against it. Look for the","strongest reasons you","might be wrong, not the","weak ones. You'll start","examining your beliefs","instead of defending them","on autopilot."]),
3:(["Learn basic statistics"],["Get comfortable with","probability, averages,","sample sizes, standard","deviation and correlation.","You'll spot misleading","numbers a lot faster, and","make more sense of"]),
4:(["Play strategy games"],["Play chess, Go or anything that makes you think","several moves ahead. They teach you to anticipate","consequences and decide with limited information.","It counts as studying, sort of."]),
5:(["Learn Bayesian reasoning"],["Stop treating things as completely true or","completely false. Ask how likely something is given","what you know, then shift that number when new"]),
7:(["Practice the Socratic","method"],["Whenever you hear an interesting claim, keep asking","questions. Why is it true, what evidence supports it,","and what assumptions does it depend on? Then ask","what happens if those assumptions are wrong."])}
IMG={2:'06734908',3:'03c1b034',4:'013ce982',5:'0192fd8d',7:'22018e2c'}
CAP={'fr':'assets/sophia/fr/lecon.jpg','en':'assets/sophia/en/lecon.jpg','de':'assets/sophia/de/lecon.jpg','it':'assets/sophia/it/accueil.jpg','hr':'assets/sophia/en/lecon.jpg'}
L={
"fr":dict(t="10/10 façons de devenir étonnamment fort en esprit critique",st="(validé par les neurosciences)",
 s={2:("joue l'avocat du diable","prends un truc auquel tu crois dur comme fer et argumente contre. cherche les meilleures raisons d'avoir tort, pas les plus faibles. tu vas examiner tes convictions au lieu de les défendre en pilote automatique."),
 3:("apprends les bases des stats","familiarise-toi avec les probabilités, les moyennes, la taille d'échantillon, l'écart-type et la corrélation. tu repéreras bien plus vite les chiffres trompeurs, et tu comprendras mieux les études."),
 4:("joue à des jeux de stratégie","échecs, go, tout ce qui te fait penser plusieurs coups à l'avance. ça t'apprend à anticiper les conséquences et à décider avec peu d'infos. ça compte comme réviser, en quelque sorte."),
 5:("apprends le raisonnement bayésien","arrête de voir les choses comme totalement vraies ou totalement fausses. demande-toi à quel point c'est probable vu ce que tu sais, puis ajuste quand de nouvelles preuves arrivent."),
 6:("étudie les biais cognitifs","ton cerveau prend des raccourcis, et certains faussent ton jugement en douce. apprends le biais de confirmation, l'ancrage, l'heuristique de disponibilité et le coût irrécupérable pour les repérer en pleine réflexion.","lire une liste de 20 biais, c'est le meilleur moyen d'en retenir 2. moi, j'apprends un truc par jour en 5 min sur [[l'appli Sophia]]. aujourd'hui : pourquoi camus imagine sisyphe heureux"),
 7:("pratique la méthode socratique","dès que t'entends une affirmation intéressante, pose des questions. pourquoi c'est vrai, quelles preuves la soutiennent, sur quelles hypothèses elle repose ? puis demande ce qui se passe si elles sont fausses.")}),
"en":dict(t="10/10 ways to get shockingly good at critical thinking",st="(neuroscience backed)",
 s={2:("Play devil's advocate","Take something you strongly believe and argue against it. Look for the strongest reasons you might be wrong, not the weak ones. You'll start examining your beliefs instead of defending them on autopilot."),
 3:("Learn basic statistics","Get comfortable with probability, averages, sample sizes, standard deviation and correlation. You'll spot misleading numbers a lot faster, and make more sense of research."),
 4:("Play strategy games","Play chess, Go or anything that makes you think several moves ahead. They teach you to anticipate consequences and decide with limited information. It counts as studying, sort of."),
 5:("Learn Bayesian reasoning","Stop treating things as completely true or completely false. Ask how likely something is given what you know, then shift that number when new evidence shows up."),
 6:("Study cognitive biases","Your brain takes shortcuts, and some of them quietly wreck your judgement. Learn confirmation bias, anchoring, the availability heuristic and the sunk cost fallacy so you can catch them mid-thought.","Reading a list of 20 biases is a good way to remember 2 of them. I learn one thing a day in 5 min on [[the Sophia app]]. Today: why the Renaissance started in Italy"),
 7:("Practice the Socratic method","Whenever you hear an interesting claim, keep asking questions. Why is it true, what evidence supports it, and what assumptions does it depend on? Then ask what happens if those assumptions are wrong.")}),
"de":dict(t="10/10 Wege, um erstaunlich gut im kritischen Denken zu werden",st="(neurowissenschaftlich belegt)",
 s={2:("Spiel den Advocatus Diaboli","Nimm etwas, woran du fest glaubst, und argumentiere dagegen. Such die stärksten Gründe, warum du falschliegen könntest, nicht die schwächsten. So prüfst du deine Überzeugungen, statt sie auf Autopilot zu verteidigen."),
 3:("Lern die Grundlagen der Statistik","Mach dich mit Wahrscheinlichkeit, Mittelwerten, Stichprobengröße, Standardabweichung und Korrelation vertraut. Du erkennst irreführende Zahlen viel schneller und verstehst Studien besser."),
 4:("Spiel Strategiespiele","Schach, Go oder alles, was dich mehrere Züge vorausdenken lässt. Du lernst, Folgen abzuschätzen und mit wenig Infos zu entscheiden. Zählt irgendwie auch als Lernen."),
 5:("Lern bayessches Denken","Hör auf, Dinge als komplett wahr oder komplett falsch zu sehen. Frag dich, wie wahrscheinlich etwas ist, und pass die Zahl an, wenn neue Belege auftauchen."),
 6:("Lern kognitive Verzerrungen kennen","Dein Gehirn nimmt Abkürzungen, und manche verzerren still dein Urteil. Lern den Bestätigungsfehler, den Ankereffekt, die Verfügbarkeitsheuristik und die Sunk-Cost-Falle, damit du sie mitten im Gedanken erwischst.","Eine Liste mit 20 Denkfehlern zu lesen ist der beste Weg, dir 2 zu merken. Ich lerne jeden Tag in 5 Minuten etwas Neues in [[der Sophia-App]]. Heute: was der Urknall eigentlich war"),
 7:("Übe die sokratische Methode","Wenn du eine spannende Behauptung hörst, frag weiter. Warum stimmt sie, welche Belege stützen sie, auf welchen Annahmen beruht sie? Dann frag, was passiert, wenn diese Annahmen falsch sind.")}),
"it":dict(t="10/10 modi per diventare incredibilmente bravi nel pensiero critico",st="(confermato dalle neuroscienze)",
 s={2:("Fai l'avvocato del diavolo","Prendi qualcosa in cui credi fortemente e argomenta contro. Cerca le ragioni più forti per cui potresti sbagliare, non le più deboli. Inizierai a esaminare le tue convinzioni invece di difenderle in automatico."),
 3:("Impara le basi della statistica","Familiarizza con probabilità, medie, dimensione del campione, deviazione standard e correlazione. Individuerai i numeri ingannevoli molto più in fretta e capirai meglio gli studi."),
 4:("Gioca a giochi di strategia","Scacchi, Go o qualsiasi cosa ti faccia pensare a più mosse di distanza. Ti insegnano ad anticipare le conseguenze e a decidere con poche informazioni. Conta come studiare, più o meno."),
 5:("Impara il ragionamento bayesiano","Smetti di vedere le cose come del tutto vere o del tutto false. Chiediti quanto è probabile qualcosa con quello che sai, poi aggiorna quando arrivano nuove prove."),
 6:("Studia i bias cognitivi","Il tuo cervello prende scorciatoie e alcune rovinano in silenzio il tuo giudizio. Impara il bias di conferma, l'ancoraggio, l'euristica della disponibilità e la fallacia dei costi irrecuperabili per beccarli a metà pensiero.","Leggere una lista di 20 bias è il modo migliore per ricordarne 2. Io imparo una cosa al giorno in 5 minuti sull'[[app Sophia]]. Oggi: perché la porpora era il colore dei re"),
 7:("Pratica il metodo socratico","Quando senti un'affermazione interessante, continua a fare domande. Perché è vera, quali prove la sostengono, su quali presupposti si basa? Poi chiediti cosa succede se quei presupposti sono sbagliati.")}),
"hr":dict(t="10/10 načina da postaneš nevjerojatno dobar u kritičkom razmišljanju",st="(potvrđeno neuroznanošću)",
 s={2:("Igraj vražjeg odvjetnika","Uzmi nešto u što čvrsto vjeruješ i argumentiraj protiv toga. Traži najjače razloge zašto bi mogao biti u krivu, ne najslabije. Počet ćeš preispitivati svoja uvjerenja umjesto da ih braniš na autopilotu."),
 3:("Nauči osnove statistike","Upoznaj se s vjerojatnošću, prosjecima, veličinom uzorka, standardnom devijacijom i korelacijom. Puno brže ćeš uočiti obmanjujuće brojke i bolje razumjeti istraživanja."),
 4:("Igraj strateške igre","Šah, go ili bilo što zbog čega razmišljaš nekoliko poteza unaprijed. Uče te predvidjeti posljedice i odlučivati s malo informacija. Računa se kao učenje, otprilike."),
 5:("Nauči Bayesovo zaključivanje","Prestani gledati na stvari kao potpuno istinite ili potpuno lažne. Pitaj se koliko je nešto vjerojatno s onim što znaš, pa promijeni procjenu kad stignu novi dokazi."),
 6:("Prouči kognitivne pristranosti","Tvoj mozak koristi prečace, a neki ti tiho kvare prosudbu. Nauči pristranost potvrđivanja, sidrenje, heuristiku dostupnosti i zabludu nepovratnog troška da ih uhvatiš usred misli.","Čitanje popisa od 20 pristranosti najbolji je način da zapamtiš 2. Ja svaki dan naučim nešto novo u 5 minuta u [[aplikaciji Sophia]]. Danas: zašto je renesansa nastala u Italiji"),
 7:("Vježbaj sokratsku metodu","Kad čuješ zanimljivu tvrdnju, nastavi postavljati pitanja. Zašto je istinita, koji je dokazi podržavaju, na kojim pretpostavkama počiva? Onda pitaj što se događa ako su te pretpostavke pogrešne.")}),
}
for l,c in L.items():
  d={"post_id":P,"slides":{}}
  d["slides"]["1"]={"textes":{},"images":{},"schema":{"fond":"#ffffff","elements":[
    {"t":"image","x":140,"y":113,"l":232,"h":232,"source":"sources/os_459f1fb0.jpg"},
    {"t":"image","x":419,"y":113,"l":232,"h":232,"source":"sources/os_0d107af2.jpg"},
    {"t":"image","x":707,"y":113,"l":232,"h":232,"source":"sources/os_03abcb19.jpg"},
    {"t":"texte","x":60,"y":415,"l":960,"taille":(60 if len(c['t'])<=56 else 52),"texte":c['t'],"align":"centre","interligne":1.18},
    {"t":"texte","x":60,"y":(590 if len(c['t'])<=56 else 600),"l":960,"taille":26,"texte":c['st'],"align":"centre"},
    {"t":"image","x":258,"y":736,"l":562,"h":614,"source":"sources/os_03b7033e.jpg"}]}}
  for s in (2,3,4,5,7):
    t1,t2=c['s'][s]; i=IMG[s]; w,h=Image.open(f'sources/os_{i}.jpg').size
    d["slides"][str(s)]={"textes":{"T1":{"en":EN[s][0],"texte":t1},"T2":{"en":EN[s][1],"texte":t2}},"images":{"I1":{"remplacer":{"source":f"sources/os_{i}.jpg","boite":[0,0,w,h]}}}}
  t1,t2,t6=c['s'][6]
  d["slides"]["6"]={"textes":{},"images":{"X":"sophia_capture"},"schema":{"fond":"#ffffff","elements":[
    {"t":"texte","x":60,"y":215,"l":960,"taille":(60 if len(t1)<=30 else 48),"texte":t1,"align":"centre"},
    {"t":"texte","x":59,"y":402,"l":540,"taille":29,"texte":t2},
    {"t":"texte","x":59,"y":800,"l":540,"taille":29,"texte":t6},
    {"t":"image","x":640,"y":420,"l":360,"h":700,"source":CAP[l]},
    {"t":"image","x":640,"y":1150,"l":360,"h":150,"source":"assets/sophia/appstore.jpg"}]}}
  json.dump(d,open(f'posts/{P}.{l}.json','w'),ensure_ascii=False,indent=1)
print('ok')
