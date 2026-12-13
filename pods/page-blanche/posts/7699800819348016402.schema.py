import json
from PIL import Image
P="7699800819348016402"
def boite(n):
  im=Image.open(f'sources/{P}_{n}.jpg').convert('L')
  reg=im.crop((500,520,1080,1250)).point(lambda v:255 if v<235 else 0)
  x0,y0,x1,y1=reg.getbbox(); return [500+x0,520+y0,x1-x0,y1-y0]
CAP={'fr':('assets/sophia/fr/lecon.jpg',[0,120,739,890]),'de':('assets/sophia/de/lecon.jpg',[0,150,924,1113])}
L={
"en":dict(cover="a tea for every annoying thing your body does",
 t=[("puffy eyes in the morning","chamomile","drink one, then put the cooled tea bags on your eyes."),
    ("period cramps","raspberry leaf","traditionally used to support your cycle. start drinking it a few days before."),
    ("afternoon slump","tie guan yin","a chinese oolong: floral, creamy, gentle caffeine. one leaf can be brewed again and again."),
    ("jittery and anxious","ivan chai","russian fireweed tea: the cozy black-tea taste, without the shaky hands."),
    ("food coma after\ngreasy food","pu-erh","an aged tea from yunnan, traditionally drunk after heavy food in china."),
    ("chin breakouts\nbefore your period","spearmint","a popular cycle-friendly ritual. two cups a day."),
    ("coffee-stained smile","white tea","the palest tea there is. your teeth will barely notice it.")],
 fin="and for the 3pm brain fog?",
 app="a cup of tea and 5 min on [[the Sophia app]] instead of scrolling. today: why the renaissance started in italy"),
"fr":dict(cover="un thé pour chaque truc agaçant que fait ton corps",
 t=[("les yeux gonflés le matin","camomille","bois-en une tasse, puis pose les sachets refroidis sur tes yeux."),
    ("les douleurs de règles","feuille de framboisier","utilisée traditionnellement pour accompagner le cycle. commence à en boire quelques jours avant."),
    ("le coup de barre de l'aprèm","tie guan yin","un oolong chinois : floral, crémeux, un peu de caféine. une même feuille s'infuse encore et encore."),
    ("nerveuse et anxieuse","ivan chai","le thé d'épilobe russe : le goût réconfortant du thé noir, sans les mains qui tremblent."),
    ("le coup de massue après\nun repas gras","pu-erh","un thé vieilli du yunnan, bu traditionnellement après les repas lourds en chine."),
    ("les boutons sur le menton\navant les règles","menthe verte","un rituel très apprécié pendant le cycle. deux tasses par jour."),
    ("le sourire taché par le café","thé blanc","le thé le plus pâle qui existe. tes dents le remarqueront à peine.")],
 fin="et pour le cerveau en bouillie à 15 h ?",
 app="une tasse de thé et 5 min sur [[l'appli Sophia]] au lieu du scroll. aujourd'hui : pourquoi camus imagine sisyphe heureux"),
"de":dict(cover="ein Tee für jede nervige Sache, die dein Körper macht",
 t=[("geschwollene Augen am Morgen","Kamille","eine Tasse trinken, dann die abgekühlten Teebeutel auf die Augen legen."),
    ("Regelschmerzen","Himbeerblätter","traditionell zur Unterstützung des Zyklus. ein paar Tage vorher anfangen."),
    ("Nachmittagstief","Tie Guan Yin","ein chinesischer Oolong: blumig, cremig, sanftes Koffein. ein Blatt lässt sich immer wieder aufgießen."),
    ("zittrig und unruhig","Iwan-Tee","russischer Weidenröschentee: der gemütliche Schwarztee-Geschmack, ohne zittrige Hände."),
    ("Fresskoma nach\nfettigem Essen","Pu-Erh","ein gereifter Tee aus Yunnan, in China traditionell nach schwerem Essen getrunken."),
    ("Pickel am Kinn\nvor der Periode","Grüne Minze","ein beliebtes Ritual für den Zyklus. zwei Tassen am Tag."),
    ("Kaffeeflecken auf den Zähnen","Weißer Tee","der hellste Tee, den es gibt. deine Zähne merken ihn kaum.")],
 fin="und gegen das Gehirn-Tief um 15 Uhr?",
 app="eine Tasse Tee und 5 Minuten in [[der Sophia-App]] statt Scrollen. heute: was der Urknall eigentlich war"),
"pl":dict(cover="herbata na każdą irytującą rzecz, którą robi twoje ciało",
 t=[("opuchnięte oczy rano","rumianek","wypij filiżankę, a potem połóż ostudzone torebki na oczy."),
    ("bóle menstruacyjne","liść maliny","tradycyjnie wspiera cykl. zacznij pić kilka dni wcześniej."),
    ("popołudniowy spadek","tie guan yin","chiński oolong: kwiatowy, kremowy, łagodna kofeina. jeden liść można parzyć wiele razy."),
    ("roztrzęsiona i niespokojna","iwan czaj","rosyjska herbata z wierzbówki: przytulny smak czarnej herbaty, bez drżących rąk."),
    ("śpiączka po\ntłustym jedzeniu","pu-erh","leżakowana herbata z yunnanu, w chinach tradycyjnie pita po ciężkim jedzeniu."),
    ("pryszcze na brodzie\nprzed okresem","mięta zielona","popularny rytuał na czas cyklu. dwie filiżanki dziennie."),
    ("zęby przebarwione kawą","biała herbata","najjaśniejsza herbata, jaka istnieje. twoje zęby ledwo ją zauważą.")],
 fin="a na mgłę w głowie o 15?",
 app="filiżanka herbaty i 5 minut w [[aplikacji Sophia]] zamiast scrollowania. dziś: dlaczego renesans zaczął się we Włoszech"),
"lv":dict(cover="tēja katrai kaitinošai lietai, ko dara tavs ķermenis",
 t=[("pietūkušas acis no rīta","kumelīte","izdzer tasi, tad uzliec atdzisušos tējas maisiņus uz acīm."),
    ("menstruāciju sāpes","aveņu lapas","tradicionāli izmanto cikla atbalstam. sāc dzert dažas dienas iepriekš."),
    ("pēcpusdienas nogurums","tie guan yin","ķīniešu ulun tēja: ziedu, krēmīga, maigs kofeīns. vienu lapu var plaucēt atkal un atkal."),
    ("nervoza un satraukta","ivana tēja","krievu ugunspuķes tēja: mājīga melnās tējas garša, bez trīcošām rokām."),
    ("smagums pēc\ntreknas maltītes","puer","izturēta tēja no Juņnaņas, ko Ķīnā tradicionāli dzer pēc smagas maltītes."),
    ("pinnes uz zoda\npirms mēnešreizēm","zaļā mētra","populārs rituāls cikla laikā. divas tases dienā."),
    ("kafijas iekrāsoti zobi","baltā tēja","visgaišākā tēja, kāda vien ir. tavi zobi to gandrīz nepamanīs.")],
 fin="un pret smadzeņu miglu pulksten 15?",
 app="tase tējas un 5 minūtes [[Sophia lietotnē]] skrolēšanas vietā. šodien: kāpēc renesanse sākās Itālijā"),
}
B={n:boite(n) for n in range(2,9)}
for l,c in L.items():
  d={"post_id":P,"slides":{}}
  S=lambda els:{"textes":{},"images":{},"schema":{"fond":"#ffffff","elements":els}}
  d["slides"]["1"]=S([{"t":"image","x":0,"y":0,"l":538,"h":648,"source":"sources/os_37a17b24.jpg"},{"t":"image","x":542,"y":0,"l":538,"h":648,"source":"sources/os_01681f8e.jpg"},
    {"t":"texte","x":24,"y":690,"l":760,"taille":50,"texte":c['cover']}])
  for k,(ti,nom,desc) in enumerate(c['t']):
    n=k+2; bx=B[n]
    d["slides"][str(n)]=S([
      {"t":"texte","x":60,"y":240 if "\n" not in ti else 200,"l":960,"taille":54,"texte":ti,"align":"centre"},
      {"t":"fleche","x1":523,"y1":372,"x2":523,"y2":474,"epaisseur":2,"pointe":0},
      {"t":"texte","x":66,"y":560,"l":440,"taille":40,"texte":f"[{nom}]"},
      {"t":"texte","x":72,"y":630,"l":430,"taille":31,"texte":desc},
      {"t":"image","x":bx[0],"y":bx[1],"l":bx[2],"h":bx[3],"source":f"sources/{P}_{n}.jpg","boite":bx}])
  cp,cb=CAP.get(l,('assets/sophia/en/lecon.jpg',[0,150,924,1113]))
  d["slides"]["9"]={"textes":{},"images":{"X":"sophia_capture"},"schema":{"fond":"#ffffff","elements":[
    {"t":"image","x":0,"y":0,"l":538,"h":648,"source":cp,"boite":cb},
    {"t":"image","x":542,"y":0,"l":538,"h":648,"source":"sources/os_3f44d608.jpg"},
    {"t":"texte","x":38,"y":690,"l":1000,"taille":44,"texte":c['fin']},
    {"t":"texte","x":38,"y":780,"l":1000,"taille":34,"texte":c['app']},
    {"t":"image","x":38,"y":1010,"l":420,"h":170,"source":"assets/sophia/appstore.jpg"}]}}
  open(f'posts/{P}.{l}.json','w').write(json.dumps(d,ensure_ascii=False,indent=1)+'\n')
print(B)
