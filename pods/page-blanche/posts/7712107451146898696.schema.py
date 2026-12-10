import json
R="#d63b38"
L={
"fr":dict(cover="si t'as peur de te lancer dans un truc en 2027, fais ça",
 s=["étape 1 : écris ce qui te fait peur sous forme de question","étape 2 : en dessous, écris les 3 pires choses qui pourraient vraiment arriver","étape 3 : à côté de chacune, écris comment tu l'éviterais","étape 4 : puis comment tu réparerais si ça arrive quand même","étape 5 : écris ce que tu gagnes si ça marche, même à moitié","étape 6 : écris ce que ça te coûte de ne rien faire","c'est tout : ta peur, un plan pour chaque pire scénario, et le vrai prix de l'attente"],
 q="et si je lançais ma propre boîte ?",h=["pire scénario","l'éviter","réparer"],
 w=["ça rapporte rien","je perds mes économies","les gens pensent que j'ai échoué"],p=["tester à côté d'abord","fixer une limite : 500 €","en parler à personne tant que ça marche pas"],f=["reprendre un job","les remettre de côté en 6 mois","dans un an, personne s'en souvient"],
 ok=["si ça marche","mon propre revenu","une nouvelle compétence","la preuve que je peux"],
 rien="si je fais rien",t=["6 mois","1 an","3 ans"],c=["même job, mêmes plaintes","quelqu'un d'autre lance mon idée","toujours « en train de planifier »"],
 app="ma peur à moi, c'était de me remettre à apprendre. ce qui a remplacé mon scroll : un livre, des marches, et [[l'appli Sophia]] quand je prends mon tel quand même"),
"en":dict(cover="if you're scared to start something in 2027 do this",
 s=["step 1: write the thing you're scared of as a question","step 2: under it, write the 3 worst things that could actually happen","step 3: next to each, write how you'd prevent it","step 4: then how you'd fix it if it happens anyway","step 5: write what you get if it works, even halfway","step 6: write what doing nothing costs you","that's it: your fear, a plan for every worst case, and the real price of waiting"],
 q="what if i start my own business?",h=["worst case","prevent it","fix it"],
 w=["it makes no money","i lose my savings","people think i failed"],p=["test it on the side first","set a limit: $500","tell no one until it works"],f=["go back to a job","save it back in 6 months","nobody remembers in a year"],
 ok=["if it works","my own income","a new skill","proof i can"],
 rien="if i do nothing",t=["6 months","1 year","3 years"],c=["same job, same complaints","someone else does my idea","still “planning”"],
 app="my own fear was getting back into learning. what replaced my scrolling: a book, long walks, and [[the Sophia app]] when i grab my phone anyway"),
"it":dict(cover="se hai paura di iniziare qualcosa nel 2027, fai così",
 s=["step 1: scrivi la cosa che ti fa paura come una domanda","step 2: sotto, scrivi le 3 cose peggiori che potrebbero davvero succedere","step 3: accanto a ognuna, scrivi come la eviteresti","step 4: poi come rimedieresti se succede comunque","step 5: scrivi cosa ci guadagni se funziona, anche a metà","step 6: scrivi quanto ti costa non fare niente","tutto qui: la tua paura, un piano per ogni scenario peggiore e il vero prezzo dell'attesa"],
 q="e se aprissi una mia attività?",h=["scenario peggiore","evitarlo","rimediare"],
 w=["non guadagna niente","perdo i miei risparmi","la gente pensa che ho fallito"],p=["provarci prima nel tempo libero","fissare un limite: 500 €","non dirlo a nessuno finché non funziona"],f=["tornare a un lavoro","rimetterli da parte in 6 mesi","tra un anno nessuno se lo ricorda"],
 ok=["se funziona","un mio reddito","una nuova competenza","la prova che ce la faccio"],
 rien="se non faccio niente",t=["6 mesi","1 anno","3 anni"],c=["stesso lavoro, stesse lamentele","qualcun altro realizza la mia idea","ancora «a pianificare»"],
 app="la mia paura era rimettermi a studiare. al posto dello scroll: un libro, lunghe passeggiate e l'[[app Sophia]] quando prendo comunque il telefono"),
"tr":dict(cover="2027'de bir şeye başlamaktan korkuyorsan bunu yap",
 s=["adım 1: korktuğun şeyi bir soru olarak yaz","adım 2: altına gerçekten olabilecek en kötü 3 şeyi yaz","adım 3: her birinin yanına onu nasıl önleyeceğini yaz","adım 4: sonra yine de olursa nasıl düzelteceğini yaz","adım 5: işe yararsa, yarısı bile olsa, ne kazanacağını yaz","adım 6: hiçbir şey yapmamanın sana neye mal olacağını yaz","işte bu kadar: korkun, her kötü senaryo için bir plan ve beklemenin gerçek bedeli"],
 q="ya kendi işimi kurarsam?",h=["en kötü senaryo","önle","düzelt"],
 w=["hiç para kazandırmaz","birikimimi kaybederim","insanlar başarısız oldu der"],p=["önce yan iş olarak dene","bir sınır koy: 20.000 TL","işe yarayana kadar kimseye söyleme"],f=["bir işe geri dön","6 ayda yeniden biriktir","bir yıl sonra kimse hatırlamaz"],
 ok=["işe yararsa","kendi gelirim","yeni bir beceri","yapabildiğimin kanıtı"],
 rien="hiçbir şey yapmazsam",t=["6 ay","1 yıl","3 yıl"],c=["aynı iş, aynı şikâyetler","fikrimi başkası yapar","hâlâ «plan yapıyorum»"],
 app="benim korkum yeniden öğrenmeye başlamaktı. kaydırmanın yerini bir kitap, uzun yürüyüşler ve telefonu yine de elime aldığımda [[Sophia uygulaması]] aldı"),
"pl":dict(cover="jeśli boisz się zacząć coś w 2027, zrób to",
 s=["krok 1: zapisz to, czego się boisz, jako pytanie","krok 2: pod spodem zapisz 3 najgorsze rzeczy, które naprawdę mogą się stać","krok 3: obok każdej zapisz, jak byś jej zapobiegła","krok 4: potem jak to naprawisz, jeśli i tak się stanie","krok 5: zapisz, co zyskasz, jeśli się uda, nawet w połowie","krok 6: zapisz, ile kosztuje cię nicnierobienie","i tyle: twój strach, plan na każdy najgorszy scenariusz i prawdziwa cena czekania"],
 q="a co, jeśli założę własną firmę?",h=["najgorszy scenariusz","zapobiec","naprawić"],
 w=["nie przynosi pieniędzy","tracę oszczędności","ludzie myślą, że mi nie wyszło"],p=["najpierw przetestować po godzinach","ustalić limit: 2000 zł","nikomu nie mówić, dopóki nie zadziała"],f=["wrócić na etat","odłożyć je znowu w 6 miesięcy","za rok nikt nie pamięta"],
 ok=["jeśli się uda","własny dochód","nowa umiejętność","dowód, że potrafię"],
 rien="jeśli nic nie zrobię",t=["6 miesięcy","1 rok","3 lata"],c=["ta sama praca, te same narzekania","ktoś inny zrealizuje mój pomysł","nadal „planuję”"],
 app="mój strach to był powrót do nauki. scrollowanie zastąpiły mi: książka, długie spacery i [[aplikacja Sophia]], kiedy i tak biorę telefon do ręki"),
}
X=110; W=860; C3=[287,287,286]; C2=[258,602]; C4=[214,264,190,192]
def titre(t,y=300): return {"t":"texte","x":X,"y":y,"l":W,"taille":38,"texte":t}
def tab_peur(c,y,etape,hq=112,hh=90,hr=150,taille=27):
  cols=C3
  rows=[[{"texte":c['q'],"couleur":R,"align":"centre","taille":32}]]
  if etape>=2:
    hd=[{"texte":c['h'][0],"couleur":R,"align":"centre"}, {"texte":c['h'][1] if etape>=3 else "","couleur":R,"align":"centre"}, {"texte":c['h'][2] if etape>=4 else "","couleur":R,"align":"centre"}]
    rows.append(hd)
    for i in range(3): rows.append([c['w'][i], c['p'][i] if etape>=3 else "", c['f'][i] if etape>=4 else ""])
  lignes=[hq]+([hh]+[hr]*3 if etape>=2 else [])
  return {"t":"tableau","x":X,"y":y,"colonnes":cols,"lignes":lignes,"cellules":rows,"taille":taille,"epaisseur":1.5,"cadre":4}
def tab_ok(c,y,h=147,taille=27):
  return {"t":"tableau","x":X,"y":y,"colonnes":C4,"lignes":[h],"cellules":[[{"texte":c['ok'][0],"couleur":R,"align":"centre"}]+[{"texte":x,"align":"centre"} for x in c['ok'][1:]]],"taille":taille,"epaisseur":1.5,"cadre":4}
def tab_rien(c,y,hh=102,hr=120,taille=27):
  rows=[[{"texte":c['rien'],"couleur":R,"align":"centre"}]]+[[{"texte":c['t'][i],"couleur":R},c['c'][i]] for i in range(3)]
  return {"t":"tableau","x":X,"y":y,"colonnes":C2,"lignes":[hh,hr,hr,hr],"cellules":rows,"taille":taille,"epaisseur":1.5,"cadre":4}
for l,c in L.items():
  d={"post_id":"7712107451146898696","slides":{}}
  d["slides"]["1"]={"textes":{},"images":{},"schema":{"fond":"#ffffff","elements":[
    {"t":"image","x":0,"y":710,"l":1080,"h":640,"source":"sources/os_019f847d.jpg","boite":[0,650,1760,1043]},
    {"t":"texte","x":19,"y":555,"l":1040,"taille":60,"texte":c['cover'],"interligne":1.08}]}}
  E=[[titre(c['s'][0],290),tab_peur(c,450,1,hq=150)],
     [titre(c['s'][1],290),tab_peur(c,440,2)],
     [titre(c['s'][2],290),tab_peur(c,420,3)],
     [titre(c['s'][3],290),tab_peur(c,420,4)],
     [titre(c['s'][4],290),tab_ok(c,450)],
     [titre(c['s'][5],290),tab_rien(c,430)],
     [titre(c['s'][6],250),tab_peur(c,360,4,hq=86,hh=50,hr=108,taille=24),tab_ok(c,858,h=100,taille=24),tab_rien(c,980,hh=56,hr=72,taille=24)]]
  for i,els in enumerate(E):
    d["slides"][str(i+2)]={"textes":{},"images":{},"schema":{"fond":"#ffffff","elements":els}}
  d["slides"]["9"]={"textes":{"T1":{"en":["welcome to the club","@thewellnessforquitters on Substack"],"texte":c['app']}},"images":{"I1":"sophia_capture"}}
  json.dump(d,open(f'posts/7712107451146898696.{l}.json','w'),ensure_ascii=False,indent=1)
print('ok')
