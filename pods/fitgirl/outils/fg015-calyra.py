# fg-015, sa slide 10 (Gymeo, sa dernière) devenue la slide Calyra, 6e sur 10 : exécuté par outils/fg015.py (mêmes fonctions).
# Ses deux téléphones (et ses traits violets) effacés sur son papier lissé, la vraie capture de l'appli à leur place ;
# son étiquette, son titre et ses deux paragraphes réécrits : ce que l'on mange compte autant que ce que l'on soulève.
z10, t10 = [], {}
ROSE = lambda r: (r[..., 0] > 150) & (r[..., 0] - r[..., 2] > 50)
ajoute(z10, t10, 10, "etiq", "montDemi", "— BEFORE YOU START DAY 1 —", (230, 322, 850, 356),
       M("— BEFORE YOU START DAY 1 —", "— MIELŐTT ELKEZDED AZ 1. NAPOT —", "— PRE NEGO ŠTO POČNEŠ 1. DAN —", "— PRIMA DI INIZIARE IL GIORNO 1 —", "— ÎNAINTE DE ZIUA 1 —", "— ANTES DE COMEÇAR O DIA 1 —", "— 1. GÜNE BAŞLAMADAN ÖNCE —"),
       esp=0.2, align="centre", cx=540, demi=420, pred=ROSE)
_f0 = hexa(fond(10, (240, 326, 840, 352)))
z10 += [{"id": "tiret1", "type": "efface", "fond": _f0, "box": [244, 330, 60, 20]}, {"id": "tiret2", "type": "efface", "fond": _f0, "box": [776, 330, 60, 20]}]
ajoute(z10, t10, 10, "titre", "playfair", ["This routine won't do", "*anything for you if...*"], (120, 376, 970, 566),
       M("This routine won't do\n*anything for you if...*", "Ez a rutin semmit\n*sem ér, ha...*", "Ova rutina ti neće\n*ništa doneti ako...*", "Ova rutina non\n*servirà a nulla se...*".replace("Ova", "Questa"),
         "Rutina asta nu te\n*va ajuta deloc dacă...*", "Essa rotina não vai\n*fazer nada por você se...*", "Bu rutin sana hiçbir\n*işe yaramaz, eğer...*"),
       esp=-0.03, pa="playfairI", accent="#D9533F", align="centre", cx=540, demi=440, pred=ROUGE, accent_her="#D9533F")
ajoute(z10, t10, 10, "p1", "nunito6", ["you lift the same weight every single week. Muscle only", "grows when you add a little over time — that's", "progressive overload. That's why I use a fitness app."], (100, 572, 980, 704),
       M("you don't eat enough protein. Muscle is built from\nwhat you eat, not only from what you lift.\nThat's why I track my meals, not just my workouts.",
         "nem eszel elég fehérjét. Az izom abból épül,\namit megeszel, nem csak abból, amit emelsz.\nEzért követem az étkezéseimet is, nem csak az edzéseket.",
         "ne unosiš dovoljno proteina. Mišić se gradi od\nonoga što jedeš, ne samo od onoga što dižeš.\nZato pratim i obroke, ne samo treninge.",
         "non mangi abbastanza proteine. Il muscolo si costruisce\ncon ciò che mangi, non solo con ciò che sollevi.\nPer questo traccio i pasti, non solo gli allenamenti.",
         "nu mănânci destule proteine. Mușchiul se construiește\ndin ce mănânci, nu doar din ce ridici.\nDe aceea îmi urmăresc mesele, nu doar antrenamentele.",
         "você não come proteína suficiente. O músculo é feito\ndo que você come, não só do que você levanta.\nPor isso eu registro as refeições, não só os treinos.",
         "yeterince protein yemiyorsan. Kas sadece kaldırdığından\ndeğil, yediğinden de yapılır. Bu yüzden antrenmanlarımı\ndeğil, öğünlerimi de takip ediyorum."),
       align="centre", cx=540, demi=445, pred=SOMBRE)
z10.append({"id": "telephones", "type": "efface", "fond": hexa(np.median(np.concatenate([arr(10)[725:732, 520:960].reshape(-1, 3), arr(10)[1366:1372, 520:960].reshape(-1, 3)]), 0)), "box": [507, 733, 470, 645]})
z10.append(dict(z10[-1], id="ombre1", box=[499, 733, 8, 160]))   # son ombre de téléphone, au-dessus et au-dessous de son doigt
z10.append(dict(z10[-1], id="ombre2", box=[499, 948, 8, 415]))
z10.append({"id": "app", "type": "calyra", "box": [556, 742, 320, 626]})
ajoute(z10, t10, 10, "p2", "nunito6", ["I use Gymeo — it builds routines around my goals,", "logs every set in seconds, and its AI helps me add", "weight at the right time. And it's free to download."], (100, 1432, 980, 1574),
       M("I use the *Calyra* app: a photo of my plate and I see\ncalories, protein and macros. That's how I know\nI actually ate enough to grow.",
         "A *Calyra* alkalmazást használom: egy fotó a tányéromról,\nés látom a kalóriát, a fehérjét és a makrókat.\nÍgy tudom, hogy tényleg eleget ettem.",
         "Koristim aplikaciju *Calyra*: slikam tanjir i vidim\nkalorije, proteine i makroe. Tako znam\nda sam zaista pojela dovoljno.",
         "Uso l’app *Calyra*: una foto del piatto e vedo\ncalorie, proteine e macro. Così so\nse ho davvero mangiato abbastanza.",
         "Folosesc aplicația *Calyra*: o poză cu farfuria și văd\ncaloriile, proteinele și macro-urile. Așa știu\ncă am mâncat cu adevărat destul.",
         "Eu uso o app *Calyra*: uma foto do prato e vejo\ncalorias, proteína e macros. Assim eu sei\nque comi o suficiente de verdade.",
         "*Calyra* uygulamasını kullanıyorum: tabağımın fotoğrafını\nçekiyorum, kaloriyi, proteini ve makroları görüyorum.\nBöylece gerçekten yeterince yedim mi, biliyorum."),
       pa="nunito7", accent="#D9533F", align="centre", cx=540, demi=445, pred=lambda r: SOMBRE(r) | ROUGE(r))
S[10] = {"zones": z10, "t": t10}
