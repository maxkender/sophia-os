# fg-009 : « Your quads will stay FLAT until you understand this ». Écrit posts/fg-009.json (python3 outils/fg009.py, depuis pods/fitgirl).
import json
SRC="7701157303159983390"; URL=f"https://www.tiktok.com/@fitgirlglowup/photo/{SRC}"
L=['en','hu','sr','it','ro','pt-BR','tr']
img=lambda n:f"images/siennes/{SRC}/{n}.jpg"
N="#111111"
cover={
'en':"Your quads will stay\nFLAT until you\nunderstand this",
'hu':"A combizmod LAPOS\nmarad, amíg ezt\nmeg nem érted",
'sr':"Kvadricepsi će ti\nostati RAVNI dok\nne shvatiš ovo",
'it':"I quadricipiti\nresteranno PIATTI finché\nnon capisci questo",
'ro':"Cvadricepșii tăi vor\nrămâne PLAȚI până\nnu înțelegi asta",
'pt-BR':"Seu quadríceps vai ficar\nSEM VOLUME até você\nentender isso",
'tr':"Bunu anlayana kadar\nön bacak kasların\nDÜZ kalacak",
}
lab={
'en':("BILATERAL","Two-leg work","UNILATERAL","One-leg work"),
'hu':("KÉTOLDALI","Két lábbal","EGYOLDALI","Egy lábbal"),
'sr':("BILATERALNO","Obe noge","UNILATERALNO","Jedna noga"),
'it':("BILATERALE","Due gambe","UNILATERALE","Una gamba"),
'ro':("BILATERAL","Ambele picioare","UNILATERAL","Un singur picior"),
'pt-BR':("BILATERAL","Duas pernas","UNILATERAL","Uma perna"),
'tr':("ÇİFT TARAFLI","İki bacakla","TEK TARAFLI","Tek bacakla"),
}
liste={
'en':("BILATERAL (strength base)",["Back squat","Leg press","Hack squat"],"UNILATERAL (fixes imbalances)",["Bulgarian split squat","Step-up","Walking lunge"]),
'hu':("KÉTOLDALI (az erő alapja)",["Guggolás rúddal","Leg press","Hack guggolás"],"EGYOLDALI (kiegyensúlyoz)",["Bolgár guggolás","Fellépés","Kitörés sétálva"]),
'sr':("BILATERALNO (osnova snage)",["Čučanj sa šipkom","Leg press","Hack čučanj"],"UNILATERALNO (ispravlja disbalans)",["Bugarski čučanj","Step-up","Iskoraci u hodu"]),
'it':("BILATERALE (base di forza)",["Back squat","Leg press","Hack squat"],"UNILATERALE (corregge gli squilibri)",["Affondi bulgari","Step-up","Affondi camminati"]),
'ro':("BILATERAL (baza de forță)",["Genuflexiuni cu bara","Leg press","Hack squat"],"UNILATERAL (corectează dezechilibrele)",["Fandări bulgărești","Step-up","Fandări din mers"]),
'pt-BR':("BILATERAL (base de força)",["Agachamento livre","Leg press","Hack squat"],"UNILATERAL (corrige desequilíbrios)",["Agachamento búlgaro","Step-up","Avanço caminhando"]),
'tr':("ÇİFT TARAFLI (güç temeli)",["Back squat","Leg press","Hack squat"],"TEK TARAFLI (dengesizliği düzeltir)",["Bulgarian split squat","Step-up","Yürüyerek lunge"]),
}
titre2={'en':"The part nobody tells you about quads:",'hu':"Amit senki nem mond el a combizomról:",'sr':"Ono što ti niko ne kaže o kvadricepsima:",'it':"Quello che nessuno ti dice sui quadricipiti:",'ro':"Ce nu-ți spune nimeni despre cvadricepși:",'pt-BR':"O que ninguém te conta sobre quadríceps:",'tr':"Ön bacak kasları hakkında kimsenin söylemediği:"}
p3={
'en':"A muscle only grows if you eat enough to build it, and that part happens in the kitchen. What actually changed things for me: tracking my plates with the *Calyra app.* One photo, and I see my calories and protein for the day.",
'hu':"Az izom csak akkor nő, ha eleget eszel hozzá, és ez a konyhában dől el. Ami nálam tényleg mindent megváltoztatott: a *Calyra alkalmazással* követem a tányéromat. Egy fotó, és látom a napi kalóriát és fehérjét.",
'sr':"Mišić raste samo ako jedeš dovoljno da ga izgradiš, a to se rešava u kuhinji. Ono što je meni zaista sve promenilo: pratim svoje obroke u *aplikaciji Calyra.* Jedna fotografija i vidim kalorije i proteine za taj dan.",
'it':"Un muscolo cresce solo se mangi abbastanza per costruirlo, e questo si decide in cucina. Quello che ha davvero cambiato tutto per me: tracciare i miei piatti con *l’app Calyra.* Una foto, e vedo calorie e proteine della giornata.",
'ro':"Un mușchi crește doar dacă mănânci destul ca să-l construiești, iar asta se decide în bucătărie. Ce a schimbat cu adevărat totul pentru mine: îmi urmăresc farfuriile în *aplicația Calyra.* O poză și văd caloriile și proteinele din ziua aceea.",
'pt-BR':"O músculo só cresce se você come o suficiente pra construir, e isso se resolve na cozinha. O que realmente mudou tudo pra mim: registrar meus pratos no *app Calyra.* Uma foto e eu vejo as calorias e a proteína do dia.",
'tr':"Kas ancak onu inşa edecek kadar yediğinde büyür ve bu mutfakta belirlenir. Benim için her şeyi gerçekten değiştiren şey: tabaklarımı *Calyra uygulamasıyla* takip etmek. Bir fotoğraf ve günün kalorisini ve proteinini görüyorum.",
}
t4={
'en':"Also, if you notice one leg working harder than the other, take note of these 3 things:",
'hu':"Ha pedig azt veszed észre, hogy az egyik lábad jobban dolgozik, jegyezd meg ezt a 3 dolgot:",
'sr':"I ako primetiš da jedna noga radi više od druge, zapamti ove 3 stvari:",
'it':"E se noti che una gamba lavora più dell’altra, segnati queste 3 cose:",
'ro':"Și dacă observi că un picior lucrează mai mult decât celălalt, notează-ți aceste 3 lucruri:",
'pt-BR':"E se você perceber que uma perna trabalha mais que a outra, anota essas 3 coisas:",
'tr':"Bir bacağının diğerinden daha çok çalıştığını fark edersen, şu 3 şeyi not al:",
}
p4={
'en':["Add one unilateral exercise per session.","Training one leg at a time stops your dominant leg from compensating for the other.","Always start with your weaker leg.","That way it gets the same intensity as the stronger one, not just what's left over.","Alternate bilateral and unilateral through your week.","You already know both types of exercise exist; now you need to know when to use each one.","Save this for your next leg day."],
'hu':["Edzésenként egy egyoldali gyakorlat.","Ha egyszerre egy lábat edzel, az erősebbik nem tudja kisegíteni a másikat.","Mindig a gyengébb lábaddal kezdj.","Így az is ugyanazt az intenzitást kapja, nem csak azt, ami a végére marad.","Váltogasd a kétoldali és az egyoldali gyakorlatokat a héten.","Már tudod, hogy mindkét fajta létezik; most azt kell tudnod, mikor melyiket használd.","Mentsd el a következő lábnapra."],
'sr':["Dodaj jednu unilateralnu vežbu na svakom treningu.","Kad radiš jednu po jednu nogu, dominantna noga ne može da nadoknađuje drugu.","Uvek počni slabijom nogom.","Tako i ona dobija isti intenzitet kao jača, a ne samo ono što ostane.","Smenjuj bilateralne i unilateralne vežbe tokom nedelje.","Već znaš da postoje obe vrste vežbi; sad treba da znaš kada da koristiš koju.","Sačuvaj za sledeći trening nogu."],
'it':["Aggiungi un esercizio unilaterale per allenamento.","Allenare una gamba alla volta impedisce alla gamba dominante di compensare per l’altra.","Inizia sempre dalla gamba più debole.","Così riceve la stessa intensità della più forte, non solo quello che resta.","Alterna bilaterale e unilaterale durante la settimana.","Sai già che esistono entrambi i tipi di esercizio; ora devi sapere quando usare ciascuno.","Salvalo per il prossimo leg day."],
'ro':["Adaugă un exercițiu unilateral la fiecare antrenament.","Când lucrezi câte un picior, piciorul dominant nu mai poate compensa pentru celălalt.","Începe mereu cu piciorul mai slab.","Așa primește aceeași intensitate ca cel puternic, nu doar ce a mai rămas.","Alternează bilateral și unilateral în timpul săptămânii.","Știi deja că există ambele tipuri de exerciții; acum trebuie să știi când să-l folosești pe fiecare.","Salvează pentru următoarea zi de picioare."],
'pt-BR':["Coloque um exercício unilateral por treino.","Treinar uma perna de cada vez impede que a perna dominante compense pela outra.","Comece sempre pela perna mais fraca.","Assim ela recebe a mesma intensidade que a mais forte, e não só o que sobrou.","Alterne bilateral e unilateral ao longo da semana.","Você já sabe que os dois tipos de exercício existem; agora precisa saber quando usar cada um.","Salva pro próximo treino de perna."],
'tr':["Her antrenmana bir tek taraflı egzersiz ekle.","Bacakları tek tek çalıştırmak, baskın bacağının diğerini telafi etmesini engeller.","Her zaman zayıf bacağınla başla.","Böylece o da güçlü bacakla aynı yoğunluğu alır, sadece geriye kalanı değil.","Hafta boyunca çift taraflı ve tek taraflıyı dönüşümlü yap.","İki egzersiz türünün de var olduğunu zaten biliyorsun; şimdi hangisini ne zaman kullanacağını bilmelisin.","Bir sonraki bacak günün için kaydet."],
}
titres={'en':"your quads will stay FLAT until you understand this",'hu':"a combizmod lapos marad, amíg ezt meg nem érted",'sr':"kvadricepsi će ti ostati ravni dok ne shvatiš ovo",'it':"i quadricipiti resteranno piatti finché non capisci questo",'ro':"cvadricepșii vor rămâne plați până nu înțelegi asta",'pt-BR':"seu quadríceps vai ficar sem volume até você entender isso",'tr':"bunu anlayana kadar ön bacak kasların düz kalacak"}
leg={
'en':"bilateral for strength, unilateral for balance 🤍 save it for leg day\n\n#quads #legday #fitgirl #gymtok #womenwholift",
'hu':"kétoldali az erőért, egyoldali az egyensúlyért 🤍 mentsd el a lábnapra\n\n#lábnap #edzés #fitness #edzőterem #fitlány",
'sr':"bilateralno za snagu, unilateralno za ravnotežu 🤍 sačuvaj za trening nogu\n\n#noge #trening #teretana #fitness #fitgirl",
'it':"bilaterale per la forza, unilaterale per l’equilibrio 🤍 salvalo per il leg day\n\n#legday #allenamento #palestra #fitness #gymgirl",
'ro':"bilateral pentru forță, unilateral pentru echilibru 🤍 salvează pentru ziua de picioare\n\n#picioare #antrenament #sala #fitness #gymgirl",
'pt-BR':"bilateral pra força, unilateral pro equilíbrio 🤍 salva pro treino de perna\n\n#treinodeperna #treinofeminino #academia #fitness #treino",
'tr':"güç için çift taraflı, denge için tek taraflı 🤍 bacak günü için kaydet\n\n#bacakgünü #antrenman #spor #fitness #gymgirl",
}
carte=json.load(open('posts/fg-004.json'))['slides'][2]
# Sa couverture : son texte blanc effacé une fois pour toutes par outils/couverture-inpaint.py (zone 150,1180,780,280) ;
# ici, seulement nos lignes (le `masque` sur un point ne trouve plus rien à effacer).
s1={"image":img(1),"zones":[
 {"id":"titre","type":"texte","police":"tiktok","couleur":"#FFFFFF","ombre":True,"box":[40,1180,1000,262],"lignes":3,"pas":1.22,"taille":77.5,"masque":"#FFFFFF","efface":[0,0,2,2]}]}
s2={"image":img(2),"zones":[
 {"id":"t1","type":"texte","police":"archivo","couleur":N,"box":[509,230,560,96],"lignes":1,"align":"gauche","taille":114,"masque":N,"efface":[495,226,585,100]},
 {"id":"l1","type":"texte","police":"notesGras","couleur":N,"box":[631,497,440,60],"lignes":1,"align":"gauche","taille":52,"masque":N,"efface":[625,498,450,66]},
 {"id":"t2","type":"texte","police":"archivo","couleur":N,"box":[509,1168,560,96],"lignes":1,"align":"gauche","taille":118,"masque":N,"efface":[495,1163,585,104]},
 {"id":"l2","type":"texte","police":"notesGras","couleur":N,"box":[633,1438,440,60],"lignes":1,"align":"gauche","taille":52,"masque":N,"efface":[627,1438,450,68]}]}
s3={"image":img(3),"zones":[
 {"id":"corps","type":"efface","box":[60,235,990,620],"fond":"#FFFFFF"},
 {"id":"liste","type":"texte","police":"notes","policeAccent":"notesGras","couleur":N,"accent":N,"box":[93,262,940,600],"lignes":10,"align":"gauche","vertical":"haut","pas":1.53,"taille":39},
 {"id":"titre2","type":"texte","police":"notesGras","couleur":N,"box":[93,915,930,116],"lignes":2,"align":"gauche","vertical":"haut","pas":1.2,"taille":41},
 {"id":"app","type":"calyra","box":[93,1050,300,640]},
 {"id":"p","type":"texte","police":"notes","policeAccent":"notesGras","couleur":N,"accent":N,"box":[425,1060,600,640],"lignes":13,"align":"gauche","vertical":"haut","pas":1.36,"taille":40.5}]}
s4={"image":img(4),"zones":[
 {"id":"corps","type":"efface","box":[40,140,1010,1680],"fond":"#FFFFFF"},
 {"id":"titre","type":"texte","police":"notesGras","couleur":N,"box":[90,163,940,230],"lignes":3,"align":"gauche","vertical":"haut","pas":1.28,"taille":56},
 {"id":"p","type":"texte","police":"notes","policeAccent":"notesGras","couleur":N,"accent":N,"box":[93,450,900,1330],"lignes":26,"align":"gauche","vertical":"haut","pas":1.3,"taille":40.5}]}
for l in L:
  s1[l]={"titre":cover[l]}
  a,b,c,d=lab[l]; s2[l]={"t1":a,"l1":b,"t2":c,"l2":d}
  h1,i1,h2,i2=liste[l]
  s3[l]={"liste":f"*{h1}*\n"+"\n".join("- "+x for x in i1)+"\n\n\n"+f"*{h2}*\n"+"\n".join("- "+x for x in i2),"titre2":titre2[l],"p":p3[l],"carte":carte[l]["carte"]}
  q=p4[l]; s4[l]={"titre":t4[l],"p":f"*1- {q[0]}*\n{q[1]}\n\n*2- {q[2]}*\n{q[3]}\n\n*3- {q[4]}*\n{q[5]}\n\n{q[6]}"}
post={"id":"fg-009","format":"remake",
 "source":{"url":URL,"vues":9146,"publie_le":"2026-10-27","accroche":"Your quads will stay FLAT until you understand this"},
 "titre":titres,"legendes":leg,
 "musique":{"titre":"оригинальный звук","url":"https://www.tiktok.com/music/original-sound-7660841093667293985"},
 "notes":"Son post « Your quads will stay FLAT until you understand this » (9146 vues, 2026-10-27, palier 5 k), 4 slides, déjà en local (images/siennes, relevé avant le 09/12) : le CDN TikTok est refusé par le réseau de la session le 09/12, les posts plus hauts de la liste n'ont pas pu être repris. Sa couverture photo (son texte blanc sur un fond trop varié pour la recopie : effacé par inpainting classique, sans IA, outils/couverture-inpaint.py, puis réécrit en TikTok Sans), sa planche d'anatomie (ses étiquettes en Archivo Black et DM Sans), ses notes iPhone (DM Sans), au pixel près, ses textes réécrits dans les 7 langues. La slide Calyra est sa slide 3 (sa liste), complétée dans sa page blanche : la vraie capture de l'appli et le témoignage « tracking my plates with the Calyra app » (cta comme fg-004). Sa slide 4 (ses 3 conseils, la dernière) perd ses photos avant/après d'une personne et sa phrase d'appli (Gymeo, « Download it free »).",
 "images":{img(n):{"source":"@fitgirlglowup","url":URL,"slide":n} for n in range(1,5)},
 "slides":[s1,s2,s3,s4]}
json.dump(post,open('posts/fg-009.json','w'),ensure_ascii=False,indent=1)
print('ok')
