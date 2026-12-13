import json
P="7702211236015934738"
FEAR=['0392cbc5','001cd438','03f972f0','2d9f540b','4623cc34','024621d9']
WANT=['a5ee0f29','02de10d3','4058ada5','1a70cd64','8e47f586','0c5fa775']
CAP={'fr':'assets/sophia/fr/lecon.jpg','en':'assets/sophia/en/lecon.jpg','de':'assets/sophia/de/lecon.jpg'}
L={
"fr":dict(t="anti-vision board > vision board",st="(si un peu de pression t'aide)",step="étape",
 s1="commence avec 6 cases : choisis 6 domaines de ta vie",cases=["sommeil","esprit","entourage","corps","argent","travail"],
 s2="une image par domaine : la vie qui te fait peur",s3="une ligne honnête sous chacune",
 peur=["5 alarmes, toujours en retard","scroll jusqu'à 2 h, encore","entourée de gens qui t'épuisent","à emporter, encore à minuit","argent envolé","tu détestes ton job"],
 s4="fais un deuxième tableau :\nla vie que tu veux à la place",
 envie=["réveillée et reposée","un esprit calme, la nature","des gens qui te tirent vers le haut","bouger parce que ça fait du bien","zéro stress d'argent","un job que tu aimes"],
 s5="entoure celle qui te fait le plus peur.\nc'est par là que tu commences cette semaine",
 fin="et voilà : une image claire de tes deux futurs",
 app="ma case « esprit » du nouveau tableau : 5 min par jour sur [[l'appli Sophia]] au lieu du scroll à 2 h du mat'. aujourd'hui : pourquoi camus imagine sisyphe heureux"),
"en":dict(t="anti-vision board > vision board",st="(if a little pressure helps you)",step="step",
 s1="start with 6 squares: pick any 6 life areas",cases=["sleep","mind","people","body","money","work"],
 s2="one image per area: the life you fear",s3="honest line under each",
 peur=["5 alarms, still late","scrolling till 2am, again","still around people who drain you","takeout again at midnight","money gone","hate your job"],
 s4="make a second board:\nthe life you want instead",
 envie=["waking up rested","a quiet mind, nature","people who make you better","moving because it feels good","no money stress","work you love"],
 s5="circle the one that scares you most.\nthat's where you start this week",
 fin="that's it! a clear picture of both futures",
 app="my “mind” square on the new board: 5 min a day on [[the Sophia app]] instead of scrolling at 2am. today: why the renaissance started in italy"),
"de":dict(t="Anti-Vision-Board > Vision Board",st="(wenn dir ein bisschen Druck hilft)",step="Schritt",
 s1="fang mit 6 Feldern an: such dir 6 Lebensbereiche aus",cases=["Schlaf","Kopf","Menschen","Körper","Geld","Arbeit"],
 s2="ein Bild pro Bereich: das Leben, vor dem du Angst hast",s3="eine ehrliche Zeile unter jedes",
 peur=["5 Wecker, trotzdem zu spät","Scrollen bis 2 Uhr, schon wieder","immer noch Leute, die dich auslaugen","schon wieder Lieferdienst um Mitternacht","Geld weg","du hasst deinen Job"],
 s4="mach ein zweites Board:\ndas Leben, das du stattdessen willst",
 envie=["ausgeschlafen aufwachen","ein ruhiger Kopf, Natur","Menschen, die dich besser machen","Bewegung, weil sie guttut","kein Geldstress","Arbeit, die du liebst"],
 s5="kreis das ein, was dir am meisten Angst macht.\ngenau da fängst du diese Woche an",
 fin="das war's: ein klares Bild von beiden Zukünften",
 app="mein „Kopf“-Feld auf dem neuen Board: 5 Minuten am Tag in [[der Sophia-App]] statt Scrollen um 2 Uhr. Heute: was der Urknall eigentlich war"),
"pl":dict(t="anti-vision board > vision board",st="(jeśli trochę presji ci pomaga)",step="krok",
 s1="zacznij od 6 pól: wybierz 6 obszarów życia",cases=["sen","głowa","ludzie","ciało","pieniądze","praca"],
 s2="jedno zdjęcie na obszar: życie, którego się boisz",s3="szczery podpis pod każdym",
 peur=["5 budzików, i tak spóźniona","scrollowanie do 2 w nocy, znowu","wciąż ludzie, którzy cię wysysają","znowu jedzenie na wynos o północy","pieniądze przepadły","nienawidzisz swojej pracy"],
 s4="zrób drugą tablicę:\nżycie, którego chcesz zamiast tego",
 envie=["budzisz się wyspana","spokojna głowa, natura","ludzie, którzy cię podnoszą","ruch, bo to przyjemne","zero stresu o pieniądze","praca, którą kochasz"],
 s5="zakreśl to, czego boisz się najbardziej.\nod tego zaczynasz w tym tygodniu",
 fin="i tyle: jasny obraz obu przyszłości",
 app="moje pole „głowa” na nowej tablicy: 5 minut dziennie w [[aplikacji Sophia]] zamiast scrollowania o 2 w nocy. dziś: dlaczego renesans zaczął się we Włoszech"),
"lv":dict(t="anti-vision board > vision board",st="(ja tev palīdz neliels spiediens)",step="solis",
 s1="sāc ar 6 lauciņiem: izvēlies 6 dzīves jomas",cases=["miegs","prāts","cilvēki","ķermenis","nauda","darbs"],
 s2="viens attēls katrai jomai: dzīve, no kuras baidies",s3="godīga rinda zem katra",
 peur=["5 modinātāji, tik un tā kavē","skrolēšana līdz 2 naktī, atkal","joprojām cilvēki, kas tevi nogurdina","atkal ēdiens līdzņemšanai pusnaktī","nauda pazudusi","tu ienīsti savu darbu"],
 s4="uztaisi otru dēli:\ndzīve, ko gribi tās vietā",
 envie=["mosties izgulējusies","mierīgs prāts, daba","cilvēki, kas tevi padara labāku","kustība, jo tā ir patīkama","nekāda naudas stresa","darbs, ko mīli"],
 s5="apvelc to, no kā visvairāk baidies.\nar to tu sāc šonedēļ",
 fin="tas arī viss: skaidrs priekšstats par abām nākotnēm",
 app="mans „prāta“ lauciņš jaunajā dēlī: 5 minūtes dienā [[Sophia lietotnē]] skrolēšanas vietā 2 naktī. šodien: kāpēc renesanse sākās Itālijā"),
}
def grille(ids,x,y,w,h):
  cw=w/3; ch=h/2; el=[]
  for k,i in enumerate(ids):
    el.append({"t":"image","x":round(x+(k%3)*cw),"y":round(y+(k//3)*ch),"l":round(cw)-2,"h":round(ch)-2,"source":f"sources/os_{i}.jpg"})
  return el
def legendes(txts,x,y_haut,y_bas,w,taille=19):
  cw=w/3; el=[]
  for k,t in enumerate(txts):
    yy=y_haut if k<3 else y_bas
    el.append({"t":"texte","x":round(x+(k%3)*cw),"y":yy,"l":round(cw),"taille":taille,"texte":t,"align":"centre"})
  return el
def etape(c,n,y=232): return {"t":"texte","x":108,"y":y,"l":400,"taille":42,"texte":f"{c['step']} {n}"}
for l,c in L.items():
  d={"post_id":P,"slides":{}}
  S=lambda els:{"textes":{},"images":{},"schema":{"fond":"#ffffff","elements":els}}
  d["slides"]["1"]=S([{"t":"image","x":0,"y":0,"l":538,"h":648,"source":"sources/os_0e14e78f.jpg"},{"t":"image","x":542,"y":0,"l":538,"h":648,"source":"sources/os_0208557a.jpg"},
    {"t":"texte","x":16,"y":690,"l":1040,"taille":62,"texte":c['t']},{"t":"texte","x":16,"y":790,"l":1040,"taille":34,"texte":c['st']}])
  X,W=115,740
  g=[{"t":"boite","x":X+(k%3)*W/3,"y":675+(k//3)*253,"l":W/3,"h":253,"epaisseur":2,"texte":c['cases'][k],"taille":30} for k in range(6)]
  d["slides"]["2"]=S([etape(c,1),{"t":"texte","x":108,"y":392,"l":880,"taille":38,"texte":c['s1']}]+g)
  d["slides"]["3"]=S([etape(c,2),{"t":"texte","x":108,"y":440,"l":880,"taille":38,"texte":c['s2']}]+grille(FEAR,X,675,W,510))
  d["slides"]["4"]=S([etape(c,3),{"t":"texte","x":108,"y":420,"l":880,"taille":38,"texte":c['s3']}]+legendes(c['peur'],X,598,1194,W)+grille(FEAR,X,662,W,512))
  d["slides"]["5"]=S([etape(c,4),{"t":"texte","x":108,"y":328,"l":880,"taille":38,"texte":c['s4']}]+legendes(c['envie'],X,598,1194,W)+grille(WANT,X,668,W,512))
  d["slides"]["6"]=S([etape(c,5),{"t":"texte","x":108,"y":372,"l":900,"taille":36,"texte":c['s5']}]+grille(FEAR,X,664,W,512)+[{"t":"cercle","x":X+W*5/6,"y":664+128,"r":150,"epaisseur":6}])
  d["slides"]["7"]={"textes":{},"images":{"X":"sophia_capture"},"schema":{"fond":"#ffffff","elements":[
    {"t":"image","x":0,"y":0,"l":538,"h":648,"source":CAP.get(l,'assets/sophia/en/lecon.jpg'),"boite":([0,120,739,890] if l=='fr' else [0,150,924,1113])},
    {"t":"image","x":542,"y":0,"l":538,"h":648,"source":"sources/os_7303570c.jpg"},
    {"t":"texte","x":38,"y":690,"l":1000,"taille":40,"texte":c['fin']},
    {"t":"texte","x":38,"y":800,"l":1000,"taille":32,"texte":c['app']},
    {"t":"image","x":38,"y":1010,"l":420,"h":170,"source":"assets/sophia/appstore.jpg"}]}}
  json.dump(d,open(f'posts/{P}.{l}.json','w'),ensure_ascii=False,indent=1)
print('ok')
