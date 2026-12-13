import json
P="7715183246430014728"
POS=[(195,232,230,60),(440,232,230,60),(697,232,230,60),(943,232,230,60),
     (197,488,220,60),(441,488,260,60),(730,488,230,60),(946,488,210,60),
     (215,737,240,60),(472,737,220,60),(711,743,180,110),(922,737,190,60),
     (254,1005,260,60),(571,1003,170,60),(877,1005,280,60),(537,1360,250,110)]
L={
"en":(("Rabbit hole of","autistic interests"),["Trains","Astronomy","Geography","Computers","Planets","Programming","Dinosaurs","Chess","Cartography","Electronics","Geo\ncaching","Politics","Cephalopods","Tetris","Coin collecting","Voynich\nmanuscript"],"Go down any rabbit hole\nwith Sophia"),
"fr":(("Le terrier des","intérêts autistiques"),["Trains","Astronomie","Géographie","Ordinateurs","Planètes","Programmation","Dinosaures","Échecs","Cartographie","Électronique","Géo\ncaching","Politique","Céphalopodes","Tetris","Numismatique","Manuscrit\nde Voynich"],"Descends dans n'importe\nquel terrier avec Sophia"),
"de":(("Kaninchenbau der","autistischen Interessen"),["Züge","Astronomie","Geografie","Computer","Planeten","Programmieren","Dinosaurier","Schach","Kartografie","Elektronik","Geo\ncaching","Politik","Kopffüßer","Tetris","Münzen sammeln","Voynich-\nManuskript"],"Geh jedem Kaninchenbau\nauf den Grund – mit Sophia"),
"pl":(("Królicza nora","autystycznych pasji"),["Pociągi","Astronomia","Geografia","Komputery","Planety","Programowanie","Dinozaury","Szachy","Kartografia","Elektronika","Geo\ncaching","Polityka","Głowonogi","Tetris","Numizmatyka","Manuskrypt\nWojnicza"],"Wejdź w każdą króliczą\nnorę z Sophią"),
"lv":(("Truša ala:","autisma intereses"),["Vilcieni","Astronomija","Ģeogrāfija","Datori","Planētas","Programmēšana","Dinozauri","Šahs","Kartogrāfija","Elektronika","Ģeo\nslēpņošana","Politika","Galvkāji","Tetris","Monētu vākšana","Voiniča\nmanuskripts"],"Ienirsti jebkurā\ntruša alā ar Sophia"),
}
CAP={'fr':('assets/sophia/fr/lecon.jpg',[0,120,739,890]),'de':('assets/sophia/de/lecon.jpg',[0,150,924,1113])}
for l,(tt,lab,fin) in L.items():
  d={"post_id":P,"slides":{}}
  d["slides"]["1"]={"textes":{},"images":{},"schema":{"fond":"#592625","elements":[
    {"t":"texte","x":40,"y":140,"l":1000,"taille":96,"texte":tt[0],"align":"centre","couleur":"#ffffff"},
    {"t":"image","x":278,"y":310,"l":515,"h":772,"source":f"sources/{P}_1.jpg","boite":[278,310,515,772]},
    {"t":"texte","x":30,"y":1130,"l":1020,"taille":92,"texte":tt[1],"align":"centre","couleur":"#ffffff"}]}}
  els=[{"t":"image","x":0,"y":0,"l":1080,"h":1440,"source":f"sources/{P}_2.jpg","boite":[0,0,1080,1440]}]
  for (cx,cy,w,h),t in zip(POS,lab):
    els.append({"t":"boite","x":cx-w//2,"y":cy-h//2,"l":w,"h":h,"epaisseur":0,"fond":"#3a2a1f","texte":t,"taille":30,"couleur":"#ffffff"})
  d["slides"]["2"]={"textes":{},"images":{},"schema":{"fond":"#b1b1b1","elements":els}}
  cp,cb=CAP.get(l,('assets/sophia/en/lecon.jpg',[0,150,924,1113]))
  d["slides"]["3"]={"textes":{},"images":{"X":"sophia_capture"},"schema":{"fond":"#b1b1b1","elements":[
    {"t":"texte","x":40,"y":60,"l":1000,"taille":66,"texte":fin,"align":"centre"},
    {"t":"image","x":290,"y":300,"l":500,"h":603,"source":cp,"boite":cb},
    {"t":"image","x":330,"y":980,"l":420,"h":170,"source":"assets/sophia/appstore.jpg"},
    {"t":"texte","x":40,"y":1190,"l":1000,"taille":44,"texte":"(link in bio)" if l=='en' else {"fr":"(lien en bio)","de":"(Link in Bio)","pl":"(link w bio)","lv":"(saite bio)"}[l],"align":"centre"}]}}
  open(f'posts/{P}.{l}.json','w').write(json.dumps(d,ensure_ascii=False,indent=1)+'\n')
