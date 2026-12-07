import json,sys
P="7625710184270269718"; URL=f"https://www.tiktok.com/@coolgirllegacy/photo/{P}"
L=["en","hu","sr","it","ro","pt-BR","tr"]
# per language: cover, then for slides 2..5: [TL, TR, BL, BR, categorie]
T={
"en":["hobbies for\nmysterious women",
 ["learning about wine","attending classical concerts","long solo walks","watching theatre","cultural hobbies"],
 ["reading philosophy or classical literature","learning a new language quietly","studying art history with an app like Artura","writing poetry or essays","intellectual hobbies"],
 ["playing chess","learning poker strategy","solving logic puzzles","debate clubs","strategic hobbies"],
 ["visiting museums alone","stargazing","people watching in cafes","long solo walks","solitary hobbies"]],
"hu":["hobbik titokzatos\nnőknek",
 ["ismerkedés a borokkal","klasszikus koncertek","hosszú, magányos séták","színházba járás","kulturális hobbik"],
 ["filozófia vagy klasszikus irodalom olvasása","csendes nyelvtanulás","művészettörténet egy olyan appal, mint az Artura","vers- vagy esszéírás","intellektuális hobbik"],
 ["sakkozás","pókerstratégia tanulása","logikai feladványok","vitaklubok","stratégiai hobbik"],
 ["egyedül múzeumba járni","csillagnézés","emberfigyelés kávézókban","hosszú, magányos séták","magányos hobbik"]],
"sr":["hobiji za\nmisteriozne žene",
 ["učenje o vinu","koncerti klasične muzike","duge šetnje u samoći","odlazak u pozorište","kulturni hobiji"],
 ["čitanje filozofije ili klasične književnosti","tiho učenje novog jezika","istorija umetnosti uz aplikaciju kao što je Artura","pisanje poezije ili eseja","intelektualni hobiji"],
 ["igranje šaha","učenje pokerske strategije","rešavanje logičkih zagonetki","debatni klubovi","strateški hobiji"],
 ["muzeji u samoći","posmatranje zvezda","posmatranje ljudi u kafićima","duge šetnje u samoći","hobiji u samoći"]],
"it":["hobby per donne\nmisteriose",
 ["scoprire il vino","concerti di musica classica","lunghe passeggiate da sola","andare a teatro","hobby culturali"],
 ["leggere filosofia o letteratura classica","imparare una lingua in silenzio","studiare storia dell’arte con un’app come Artura","scrivere poesie o saggi","hobby intellettuali"],
 ["giocare a scacchi","imparare la strategia del poker","risolvere enigmi logici","club di dibattito","hobby strategici"],
 ["visitare musei da sola","guardare le stelle","osservare la gente nei caffè","lunghe passeggiate da sola","hobby solitari"]],
"ro":["hobby-uri pentru\nfemei misterioase",
 ["să înveți despre vin","concerte de muzică clasică","plimbări lungi de una singură","mersul la teatru","hobby-uri culturale"],
 ["filozofie sau literatură clasică","o limbă nouă, învățată în liniște","istoria artei cu o aplicație ca Artura","poezie sau eseuri","hobby-uri intelectuale"],
 ["jocul de șah","strategia de poker","enigme de logică","cluburi de dezbateri","hobby-uri strategice"],
 ["muzee vizitate de una singură","privitul stelelor","oameni priviți din cafenele","plimbări lungi de una singură","hobby-uri solitare"]],
"pt-BR":["hobbies para mulheres\nmisteriosas",
 ["aprender sobre vinho","concertos de música clássica","longas caminhadas sozinha","ir ao teatro","hobbies culturais"],
 ["ler filosofia ou literatura clássica","aprender um idioma em silêncio","estudar história da arte com um app como o Artura","escrever poesia ou ensaios","hobbies intelectuais"],
 ["jogar xadrez","aprender estratégia de pôquer","resolver enigmas de lógica","clubes de debate","hobbies estratégicos"],
 ["visitar museus sozinha","observar as estrelas","observar pessoas em cafés","longas caminhadas sozinha","hobbies solitários"]],
"tr":["gizemli kadınlar\niçin hobiler",
 ["şarabı tanımak","klasik müzik konserleri","uzun yalnız yürüyüşler","tiyatroya gitmek","kültürel hobiler"],
 ["felsefe ya da klasik edebiyat okumak","sessizce yeni bir dil öğrenmek","Artura gibi bir uygulamayla sanat tarihi","şiir ya da deneme yazmak","entelektüel hobiler"],
 ["satranç oynamak","poker stratejisi öğrenmek","mantık bulmacaları çözmek","münazara kulüpleri","stratejik hobiler"],
 ["müzeleri tek başına gezmek","yıldızları izlemek","kafelerde insanları izlemek","uzun yalnız yürüyüşler","yalnız hobiler"]],
}
LEG={"en":"hobbies for the quietly intriguing 🖤\n\n#itgirl #mysterious #hobbies #darkacademia #richgirl",
"hu":"hobbik a csendesen titokzatosaknak 🖤\n\n#itgirl #hobbik #darkacademia #önfejlesztés #kultúra",
"sr":"hobiji za tiho misteriozne 🖤\n\n#itgirl #hobiji #darkacademia #samorazvoj #kultura",
"it":"hobby per chi è misteriosa in silenzio 🖤\n\n#itgirl #hobby #darkacademia #crescitapersonale #cultura",
"ro":"hobby-uri pentru cele discret misterioase 🖤\n\n#itgirl #hobby #darkacademia #dezvoltarepersonala #cultura",
"pt-BR":"hobbies para as discretamente misteriosas 🖤\n\n#itgirl #hobbies #darkacademia #autoconhecimento #cultura",
"tr":"sessizce gizemli olanlar için hobiler 🖤\n\n#itgirl #hobiler #darkacademia #kişiselgelişim #kültür"}
Z=json.load(open(sys.argv[1]))
ids=["tl","tr","bl","br","cat"]
slides=[]
for n in range(1,6):
    s={"image":f"images/source/{P}/{n}.jpg","zones":Z[str(n)]}
    for l in L:
        s[l]={"t":T[l][0]} if n==1 else {k:T[l][n-1][i] for i,k in enumerate(ids)}
    slides.append(s)
post={"id":"cg-007","format":"remake","type_bleo":"full_test",
"source":{"url":URL,"vues":4880,"publie_le":"2026-04-06","accroche":"hobbies for mysterious women"},
"titre":{l:T[l][0].replace("\n"," ") for l in L},"legendes":LEG,
"musique":{"titre":"Cinnamon Girl","url":"https://www.tiktok.com/music/Cinnamon-Girl-6750949092106438658"},
"notes":"Full test du 06/12 (accroche jamais faite chez nous). Son post « hobbies for mysterious women » (6/04, 4,9 k vues, 5 slides : la couverture et quatre grilles de quatre photos légendées) refait SANS IA : ses photos au pixel près (images/source/"+P+"), son titre (Playfair Display), ses légendes (Open Sans Bold) et ses catégories (Open Sans Bold Italic, ajoutée à l'atelier : Fontsource 5.0.28, OFL) effacées par retouche et réécrites dans les 7 langues. Slide 3 (au milieu) : sa légende « studying art history » devient le conseil Artura (« studying art history with an app like Artura »), le LOGO d'Artura posé dessous ; jamais une capture. Slide 4 : l'écran du téléphone (une appli de poker) et l'étiquette d'une bouteille de vin (une marque) pixellisés.",
"images":{f"images/source/{P}/{n}.jpg":{"source":"sa slide","url":URL,"slide":n} for n in range(1,6)},
"slides":slides}
json.dump(post,open("posts/cg-007.json","w"),ensure_ascii=False,indent=1); print("ok")
