# fg-022 : son « Want a flatter stomach? » (@fitgirlglowup, 7711431488163679519, 9 k vues) : cinq exercices pour le ventre,
# à la maison ou à la salle, ce qui aplatit vraiment le ventre et une semaine simple, sur son papier lilas.
# Écrit posts/fg-022.json (python3 outils/fg022.py, depuis pods/fitgirl), puis `npm run rendu -- fg-022`.
# Ses slides en 4:5 mises en 9:16 sans IA (`npm run reprendre -- 7711431488163679519 --etendre`). Mêmes outils de relevé que
# fg-016 à fg-021 (repris ici) : ses titres en Archivo 900 étroit, ses noms et libellés en Oswald 600, ses textes en
# Montserrat (ses noms d'exercice en gras dans ses légendes), ses phrases manuscrites en Cookie, relevés sur son encre violette.
# Sa slide Gymeo (6, sa dernière) devient la slide Calyra au milieu (4e sur 6) : voir outils/fg022-calyra.py.
import json, sys
import numpy as np
_src = open("outils/fg016.py").read().split("MUSCLES = {")[0].replace('SRC = "7688807533926026527"', 'SRC = "7711431488163679519"')
exec(_src)
F.update({"archivo": "polices/Archivo-900-66.ttf", "oswald": "polices/Oswald-600.ttf", "cookie": "polices/BiscuitScript-400.ttf",
          "montMoyen": "polices/Montserrat-Medium.ttf", "montGras": "polices/Montserrat-Bold.ttf", "mont": "polices/Montserrat-Regular.ttf"})
D = lambda r: r.sum(-1) < 330
PUR = lambda r: (r.sum(-1) < 330) | ((r.sum(-1) < 600) & (r[..., 2] - r[..., 1] > 40))
def Z(zs, t, n, id_, pol, hers, rect, textes, **k):
    if isinstance(hers, str): hers = [hers]
    kw = dict(k=len(hers), pred=D); kw.update(k)
    ajoute(zs, t, n, id_, pol, hers, rect, textes, **kw)
def C(zs, t, n, id_, pol, hers, rect, textes, **k):
    x0, x1 = rect[0], rect[2]
    Z(zs, t, n, id_, pol, hers, rect, textes, align="centre", cx=(x0 + x1) / 2, demi=(x1 - x0) / 2, **k)
S = {}
MAISON = M("AT HOME", "OTTHON", "KOD KUĆE", "A CASA", "ACASĂ", "EM CASA", "EVDE")
SALLE = M("AT THE GYM", "EDZŐTEREMBEN", "U TERETANI", "IN PALESTRA", "LA SALĂ", "NA ACADEMIA", "SALONDA")

# ---------------- 1. couverture ----------------
z1, t1 = [], {}
C(z1, t1, 1, "titre", "archivo", ["Want a flatter", "stomach?"], (60, 300, 1020, 590),
  M("Want a flatter\nstomach?", "Laposabb hasat\nszeretnél?", "Želiš ravniji\nstomak?", "Vuoi una pancia\npiù piatta?", "Vrei o burtă\nmai plată?", "Quer uma barriga\nmais chapada?", "Daha düz bir\nkarın mı istersin?"))
C(z1, t1, 1, "sous", "cookie", "5 exercises you can do at home or at the gym", (40, 612, 1040, 712),
  M("5 exercises you can do at home or at the gym", "5 gyakorlat otthonra vagy az edzőterembe", "5 vežbi za kuću ili za teretanu", "5 esercizi da fare a casa o in palestra",
    "5 exerciții pe care le poți face acasă sau la sală", "5 exercícios pra fazer em casa ou na academia", "Evde ya da salonda yapabileceğin 5 egzersiz"))
S[1] = {"zones": z1, "t": t1}

# ---------------- 2. exercices 1 à 3 ----------------
z2, t2 = [], {}
C(z2, t2, 2, "titre", "archivo", "Exercises 1 to 3", (60, 280, 1020, 420),
  M("Exercises 1 to 3", "1–3. gyakorlat", "Vežbe od 1 do 3", "Esercizi da 1 a 3", "Exercițiile 1–3", "Exercícios 1 a 3", "Egzersiz 1–3"))
C(z2, t2, 2, "sous", "cookie", "Pick the version that fits where you train today.", (40, 422, 1040, 512),
  M("Pick the version that fits where you train today.", "Válaszd azt, ami illik ahhoz, ahol ma edzel.", "Izaberi verziju za mesto gde danas treniraš.", "Scegli la versione adatta a dove ti alleni oggi.",
    "Alege varianta potrivită locului unde te antrenezi azi.", "Escolha a versão que combina com onde você treina hoje.", "Bugün nerede çalışıyorsan ona uyanı seç."))
NOMS2 = [("Crunch", (140, 570, 520, 645), M("Crunch", "Hasprés", "Trbušnjaci", "Crunch", "Abdomene", "Abdominal", "Mekik")),
         ("Plank", (140, 948, 520, 1020), M("Plank", "Plank", "Plank", "Plank", "Planșă", "Prancha", "Plank")),
         ("Rotation", (140, 1290, 520, 1364), M("Rotation", "Rotáció", "Rotacija", "Rotazione", "Rotație", "Rotação", "Rotasyon"))]
VAL2 = [(705, ["Bicycle crunch,", "3 x 16-20 total"], M("Bicycle crunch,\n3 x 16-20 total", "Bicikliző hasprés,\n3 x 16-20 összesen", "Bicikl trbušnjaci,\n3 x 16-20 ukupno", "Crunch bicicletta,\n3 x 16-20 in tutto",
                                                     "Abdomene bicicletă,\n3 x 16-20 în total", "Abdominal bicicleta,\n3 x 16-20 no total", "Bisiklet mekik,\n3 x 16-20 toplam"),
               ["Cable crunch,", "3 x 12-15"], M("Cable crunch,\n3 x 12-15", "Kábeles hasprés,\n3 x 12-15", "Trbušnjaci na sajli,\n3 x 12-15", "Crunch al cavo,\n3 x 12-15",
                                                 "Abdomene la cablu,\n3 x 12-15", "Abdominal no cabo,\n3 x 12-15", "Kablo mekik,\n3 x 12-15")),
        (1061, ["Forearm plank,", "3 x 30-45 sec"], M("Forearm plank,\n3 x 30-45 sec", "Alkarplank,\n3 x 30-45 mp", "Plank na laktovima,\n3 x 30-45 s", "Plank avambracci,\n3 x 30-45 s",
                                                    "Planșă pe coate,\n3 x 30-45 s", "Prancha frontal,\n3 x 30-45 s", "Ön kol plank,\n3 x 30-45 sn"),
               ["Weighted plank,", "3 x 20-30 sec"], M("Weighted plank,\n3 x 20-30 sec", "Súlyozott plank,\n3 x 20-30 mp", "Plank sa tegom,\n3 x 20-30 s", "Plank zavorrato,\n3 x 20-30 s",
                                                     "Planșă cu greutate,\n3 x 20-30 s", "Prancha com peso,\n3 x 20-30 s", "Ağırlıklı plank,\n3 x 20-30 sn")),
        (1417, ["Russian twist,", "3 x 16-20 total"], M("Russian twist,\n3 x 16-20 total", "Orosz csavarás,\n3 x 16-20 összesen", "Ruski uvrtaj,\n3 x 16-20 ukupno", "Russian twist,\n3 x 16-20 in tutto",
                                                      "Răsuciri rusești,\n3 x 16-20 în total", "Giro russo,\n3 x 16-20 no total", "Russian twist,\n3 x 16-20 toplam"),
               ["Cable woodchop,", "3 x 10-12 per side"], M("Cable woodchop,\n3 x 10-12 per side", "Kábeles favágó,\n3 x 10-12 oldalanként", "Drvoseča na sajli,\n3 x 10-12 po strani", "Woodchop al cavo,\n3 x 10-12 per lato",
                                                          "Woodchop la cablu,\n3 x 10-12 pe parte", "Lenhador no cabo,\n3 x 10-12 por lado", "Kablo odun kesme,\n3 x 10-12 taraf başı"))]
for i, ((hn, rn, tn), (y, hm, tm, hg, tg)) in enumerate(zip(NOMS2, VAL2)):
    Z(z2, t2, 2, f"n{i}", "oswald", hn, rn, tn, xmax=515)
    C(z2, t2, 2, f"m{i}", "oswald", "AT HOME", (545, y, 785, y + 52), MAISON)
    C(z2, t2, 2, f"g{i}", "oswald", "AT THE GYM", (797, y, 1043, y + 52), SALLE)
    C(z2, t2, 2, f"mv{i}", "montMoyen", hm, (545, y + 60, 785, y + 150), tm)
    C(z2, t2, 2, f"gv{i}", "montMoyen", hg, (797, y + 60, 1043, y + 150), tg)
C(z2, t2, 2, "pied", "cookie", "Same movement, different tools.", (250, 1660, 834, 1752),
  M("Same movement, different tools.", "Ugyanaz a mozdulat, más eszköz.", "Isti pokret, drugi alat.", "Stesso movimento, attrezzi diversi.", "Aceeași mișcare, alte unelte.", "Mesmo movimento, outras ferramentas.", "Aynı hareket, farklı araç."), pred=PUR)
S[2] = {"zones": z2, "t": t2}

# ---------------- 3. exercices 4 et 5 ----------------
z3, t3 = [], {}
C(z3, t3, 3, "titre", "archivo", "Exercises 4 and 5", (60, 262, 1020, 380),
  M("Exercises 4 and 5", "4. és 5. gyakorlat", "Vežbe 4 i 5", "Esercizi 4 e 5", "Exercițiile 4 și 5", "Exercícios 4 e 5", "Egzersiz 4 ve 5"))
C(z3, t3, 3, "sous", "cookie", "Two moves that finish off a full core routine.", (60, 398, 1020, 482),
  M("Two moves that finish off a full core routine.", "Két mozdulat, ami lezár egy teljes törzsedzést.", "Dva pokreta koja zaokružuju ceo trening trupa.", "Due esercizi che chiudono una routine per il core.",
    "Două mișcări care încheie o rutină pentru abdomen.", "Dois movimentos que fecham um treino de core completo.", "Tam bir karın rutinini bitiren iki hareket."))
NOMS3 = [("Leg raise", (132, 521, 1000, 582), M("Leg raise", "Lábemelés", "Podizanje nogu", "Alzate gambe", "Ridicări de picioare", "Elevação de pernas", "Bacak kaldırma")),
         ("Anti-rotation", (132, 1018, 1000, 1094), M("Anti-rotation", "Rotációgátlás", "Antirotacija", "Antirotazione", "Antirotație", "Antirrotação", "Anti-rotasyon"))]
LEG3 = [(922, ["*Lying leg raise,* 3 x 10-12"], M("*Lying leg raise,* 3 x 10-12", "*Fekvő lábemelés,* 3 x 10-12", "*Ležeće podizanje nogu,* 3 x 10-12", "*Alzate gambe a terra,* 3 x 10-12",
                                                "*Ridicări din culcat,* 3 x 10-12", "*Elevação deitada,* 3 x 10-12", "*Yatarak bacak kaldırma,* 3 x 10-12"),
              ["*Hanging knee raise,* 3 x 10-12"], M("*Hanging knee raise,* 3 x 10-12", "*Függő térdemelés,* 3 x 10-12", "*Kolena u visu,* 3 x 10-12", "*Ginocchia alla sbarra,* 3 x 10-12",
                                                    "*Genunchi la bară,* 3 x 10-12", "*Joelhos na barra,* 3 x 10-12", "*Asılı diz çekme,* 3 x 10-12")),
        (1405, ["*Dead bug,* 3 x 8-10 per side"], M("*Dead bug,* 3 x 8-10 per side", "*Dead bug,* 3 x 8-10 oldalanként", "*Dead bug,* 3 x 8-10 po strani", "*Dead bug,* 3 x 8-10 per lato",
                                                  "*Dead bug,* 3 x 8-10 pe parte", "*Dead bug,* 3 x 8-10 por lado", "*Dead bug,* 3 x 8-10 taraf başı"),
               ["*Cable press-out,* 3 x 8-10 per side"], M("*Cable press-out,* 3 x 8-10 per side", "*Kábeles kitolás,* 3 x 8-10 oldalanként", "*Potisak sa sajle,* 3 x 8-10 po strani", "*Press-out al cavo,* 3 x 8-10 per lato",
                                                          "*Press-out la cablu,* 3 x 8-10 pe parte", "*Press-out no cabo,* 3 x 8-10 por lado", "*Kablo press-out,* 3 x 8-10 taraf başı"))]
for i, ((hn, rn, tn), (y, hm, tm, hg, tg), yp) in enumerate(zip(NOMS3, LEG3, (586, 1104))):
    Z(z3, t3, 3, f"n{i}", "oswald", hn, rn, tn, xmax=1000)
    C(z3, t3, 3, f"m{i}", "oswald", "AT HOME", (205, yp, 395, yp + 46), MAISON, esp=0.01)
    C(z3, t3, 3, f"g{i}", "oswald", "AT THE GYM", (690, yp, 898, yp + 46), SALLE, esp=0.01)
    C(z3, t3, 3, f"ml{i}", "montMoyen", hm, (62, y, 528, y + 46), tm, pa="montGras")
    C(z3, t3, 3, f"gl{i}", "montMoyen", hg, (556, y, 1044, y + 46), tg, pa="montGras")
# le point de son « i » (au-dessus de sa ligne relevée) : effacé au masque de sa couleur
z3.append({"id": "n0_point", "type": "efface", "masque": next(z["couleur"] for z in z3 if z["id"] == "n0"), "box": [296, 504, 24, 20]})
Z(z3, t3, 3, "faire", "archivo", "MAKE IT WORK", (380, 1500, 1010, 1562),
  M("MAKE IT WORK", "HOGY MŰKÖDJÖN", "DA BI DELOVALO", "PERCHÉ FUNZIONI", "CA SĂ MEARGĂ", "PARA FUNCIONAR", "İŞE YARAMASI İÇİN"), xmax=1005)
Z(z3, t3, 3, "faire2", "montMoyen", ["Train your core two to three times a week", "and keep the movement slow and controlled."], (380, 1566, 1010, 1645),
  M("Train your core two to three times a week\nand keep the movement slow and controlled.", "Eddz törzset hetente kétszer-háromszor,\nlassú és kontrollált mozdulatokkal.",
    "Treniraj trup dva do tri puta nedeljno,\npolako i pod kontrolom.", "Allena il core due o tre volte a settimana,\ncon movimenti lenti e controllati.",
    "Lucrează abdomenul de 2-3 ori pe săptămână,\ncu mișcări lente și controlate.", "Treine o core de duas a três vezes por semana,\ncom movimentos lentos e controlados.",
    "Karnını haftada iki üç kez çalıştır,\nhareketi yavaş ve kontrollü yap."), xmax=1010)
C(z3, t3, 3, "pied", "cookie", "Five moves, every angle of your core covered.", (150, 1690, 930, 1764),
  M("Five moves, every angle of your core covered.", "Öt mozdulat, a törzsed minden oldala.", "Pet pokreta, svaki ugao trupa pokriven.", "Cinque esercizi, ogni angolo del core.",
    "Cinci mișcări, fiecare unghi al abdomenului.", "Cinco movimentos, todos os ângulos do core.", "Beş hareket, karnının her açısı."), pred=PUR)
S[3] = {"zones": z3, "t": t3}

# ---------------- 4. ce qui aplatit vraiment le ventre ----------------
z4, t4 = [], {}
C(z4, t4, 4, "titre", "archivo", ["What actually flattens", "your stomach"], (60, 270, 1020, 480),
  M("What actually flattens\nyour stomach", "Mitől lesz tényleg\nlaposabb a hasad", "Šta stvarno čini\nstomak ravnijim", "Cosa appiattisce\ndavvero la pancia",
    "Ce îți aplatizează\ncu adevărat burta", "O que realmente\nachata a barriga", "Karnını gerçekten\nne düzleştirir"))
C(z4, t4, 4, "sous", "cookie", "It's not the exercise alone.", (200, 492, 880, 570),
  M("It's not the exercise alone.", "Nem csak a gyakorlaton múlik.", "Nije samo do vežbe.", "Non è solo l’esercizio.", "Nu e doar exercițiul.", "Não é só o exercício.", "Mesele sadece egzersiz değil."))
IT4 = [(["Core training builds the muscle"], (404, 636, 1010, 698), M("Core training builds the muscle", "A törzsedzés izmot épít", "Trening trupa gradi mišić", "Allenare il core costruisce muscolo",
                                                                    "Antrenamentul construiește mușchiul", "Treinar o core constrói músculo", "Karın antrenmanı kas yapar"),
        ["It strengthens and tightens what's", "underneath, which is real progress."], (404, 700, 1010, 784),
        M("It strengthens and tightens what's\nunderneath, which is real progress.", "Erősíti és feszesíti, ami alatta van,\nés ez valódi fejlődés.", "Jača i zateže ono što je ispod,\na to je pravi napredak.",
          "Rinforza e tonifica ciò che c’è sotto,\ned è un vero progresso.", "Întărește și tonifiază ce e dedesubt,\niar asta e progres real.", "Fortalece e firma o que está por baixo,\no que é progresso de verdade.",
          "Alttakini güçlendirir ve sıkılaştırır,\nbu da gerçek bir ilerlemedir.")),
       (["Visibility depends on overall", "fat levels"], (404, 875, 1010, 980), M("Visibility depends on overall\nfat levels", "A láthatóság a teljes\nzsírszinttől függ", "Vidljivost zavisi od ukupnog\nnivoa masti",
                                                                                "Vederlo dipende dal grasso\ncorporeo totale", "Vizibilitatea depinde de\ngrăsimea totală", "Aparecer depende da gordura\ncorporal total", "Görünmesi toplam yağ\noranına bağlı"),
        ["No single exercise burns fat from", "one specific area."], (404, 986, 1010, 1070),
        M("No single exercise burns fat from\none specific area.", "Egyetlen gyakorlat sem éget zsírt\negy adott helyről.", "Nijedna vežba ne topi salo\nsa jednog određenog mesta.",
          "Nessun esercizio brucia grasso\nda una zona precisa.", "Niciun exercițiu nu arde grăsime\ndintr-o singură zonă.", "Nenhum exercício queima gordura\nde uma área específica.",
          "Hiçbir egzersiz tek bir bölgeden\nyağ yakmaz.")),
       (["Daily movement adds up"], (404, 1144, 1010, 1205), M("Daily movement adds up", "A napi mozgás összeadódik", "Svakodnevno kretanje se sabira", "Il movimento di ogni giorno conta",
                                                              "Mișcarea zilnică se adună", "O movimento diário se soma", "Günlük hareket birikir"),
        ["Walking and staying active support", "the calorie balance that reveals", "definition."], (404, 1205, 1010, 1322),
        M("Walking and staying active support\nthe calorie balance that reveals\ndefinition.", "A séta és az aktív nap segíti\nazt a kalóriaegyensúlyt, ami\nláthatóvá teszi a formát.",
          "Šetnja i aktivnost pomažu\nkalorijski balans koji\notkriva definiciju.", "Camminare e stare attiva aiuta\nil bilancio calorico che mostra\nla definizione.",
          "Mersul și o zi activă susțin\nbalanța calorică ce scoate\nla iveală definiția.", "Caminhar e ficar ativa ajuda\no balanço calórico que revela\na definição.",
          "Yürümek ve aktif kalmak,\ntanımı ortaya çıkaran kalori\ndengesine destek olur.")),
       (["Consistency beats intensity"], (404, 1417, 1010, 1479), M("Consistency beats intensity", "A kitartás legyőzi az intenzitást", "Doslednost pobeđuje intenzitet", "La costanza batte l’intensità",
                                                                  "Constanța bate intensitatea", "Constância vence intensidade", "İstikrar yoğunluğu yener"),
        ["A routine you repeat for months", "works better than one hard week."], (404, 1481, 1010, 1562),
        M("A routine you repeat for months\nworks better than one hard week.", "A hónapokig ismételt rutin\ntöbbet ér egy kemény hétnél.", "Rutina koju ponavljaš mesecima\nradi bolje od jedne teške nedelje.",
          "Una routine ripetuta per mesi\nfunziona meglio di una settimana dura.", "O rutină repetată luni la rând\nmerge mai bine decât o săptămână grea.", "Uma rotina repetida por meses\nfunciona melhor que uma semana pesada.",
          "Aylarca tekrarladığın bir rutin,\ntek bir zor haftadan iyidir."))]
for i, (hh, rh, th, hb, rb, tb) in enumerate(IT4):
    Z(z4, t4, 4, f"h{i}", "oswald", hh, rh, th, xmax=1012)
    Z(z4, t4, 4, f"b{i}", "montMoyen", hb, rb, tb, xmax=1012)
C(z4, t4, 4, "pied", "cookie", "Train your core because it's strong, not just to see it.", (110, 1670, 990, 1745),
  M("Train your core because it's strong, not just to see it.", "Eddz a törzsedért, mert erős, ne csak a látványért.", "Treniraj trup jer je jak, ne samo da bi se video.",
    "Allena il core perché è forte, non solo per vederlo.", "Antrenează-ți abdomenul ca să fie puternic, nu doar să se vadă.", "Treine o core para ser forte, não só para aparecer.",
    "Karnını güçlü olsun diye çalıştır, sadece görünsün diye değil."), pred=PUR)
S[4] = {"zones": z4, "t": t4}

# ---------------- 5. une semaine simple ----------------
z5, t5 = [], {}
C(z5, t5, 5, "titre", "archivo", "A simple week to start", (60, 250, 1020, 376),
  M("A simple week to start", "Egy egyszerű kezdő hét", "Jednostavna nedelja za početak", "La tua prima settimana", "O săptămână simplă de început", "Sua primeira semana", "Başlamak için basit bir hafta"))
C(z5, t5, 5, "sous", "cookie", "Two or three core days, and rest in between.", (100, 380, 980, 462),
  M("Two or three core days, and rest in between.", "Két-három törzsnap, közte pihenő.", "Dva ili tri dana za trup, pa dan odmora.", "Due o tre giorni di core, con riposo in mezzo.",
    "Două sau trei zile de abdomen, cu pauză între ele.", "Dois ou três dias de core, com descanso no meio.", "İki üç karın günü, arada dinlenme."))
JRS = [("MONDAY", (132, 476, 520, 540), M("MONDAY", "HÉTFŐ", "PONEDELJAK", "LUNEDÌ", "LUNI", "SEGUNDA", "PAZARTESİ")),
       ("WEDNESDAY", (132, 808, 470, 876), M("WEDNESDAY", "SZERDA", "SREDA", "MERCOLEDÌ", "MIERCURI", "QUARTA", "ÇARŞAMBA")),
       ("FRIDAY", (132, 1122, 520, 1186), M("FRIDAY", "PÉNTEK", "PETAK", "VENERDÌ", "VINERI", "SEXTA", "CUMA"))]
PR5 = [(["Forearm plank or", "cable crunch,", "bicycle crunch or", "cable woodchop,", "dead bug."], (684, 556, 1042, 750),
        M("Forearm plank or\ncable crunch,\nbicycle crunch or\ncable woodchop,\ndead bug.", "Alkarplank vagy\nkábeles hasprés,\nbicikliző hasprés vagy\nkábeles favágó,\ndead bug.",
          "Plank na laktovima ili\ntrbušnjaci na sajli,\nbicikl trbušnjaci ili\ndrvoseča na sajli,\ndead bug.", "Plank avambracci o\ncrunch al cavo,\ncrunch bicicletta o\nwoodchop al cavo,\ndead bug.",
          "Planșă pe coate sau\nabdomene la cablu,\nabdomene bicicletă sau\nwoodchop la cablu,\ndead bug.", "Prancha frontal ou\nabdominal no cabo,\nabdominal bicicleta ou\nlenhador no cabo,\ndead bug.",
          "Ön kol plank ya da\nkablo mekik,\nbisiklet mekik ya da\nkablo odun kesme,\ndead bug.")),
       (["Lying leg raise or", "hanging knee raise,", "Russian twist,", "plank."], (684, 862, 1042, 1022),
        M("Lying leg raise or\nhanging knee raise,\nRussian twist,\nplank.", "Fekvő lábemelés vagy\nfüggő térdemelés,\norosz csavarás,\nplank.", "Ležeće podizanje nogu\nili kolena u visu,\nruski uvrtaj,\nplank.",
          "Alzate gambe a terra o\nginocchia alla sbarra,\nRussian twist,\nplank.", "Ridicări din culcat sau\ngenunchi la bară,\nrăsuciri rusești,\nplanșă.", "Elevação deitada ou\njoelhos na barra,\ngiro russo,\nprancha.",
          "Yatarak bacak kaldırma\nya da asılı diz çekme,\nRussian twist,\nplank.")),
       (["Cable crunch or", "bicycle crunch,", "cable woodchop or", "Russian twist,", "dead bug."], (684, 1164, 1042, 1360),
        M("Cable crunch or\nbicycle crunch,\ncable woodchop or\nRussian twist,\ndead bug.", "Kábeles hasprés vagy\nbicikliző hasprés,\nkábeles favágó vagy\norosz csavarás,\ndead bug.",
          "Trbušnjaci na sajli ili\nbicikl trbušnjaci,\ndrvoseča na sajli ili\nruski uvrtaj,\ndead bug.", "Crunch al cavo o\ncrunch bicicletta,\nwoodchop al cavo o\nRussian twist,\ndead bug.",
          "Abdomene la cablu sau\nabdomene bicicletă,\nwoodchop la cablu sau\nrăsuciri rusești,\ndead bug.", "Abdominal no cabo ou\nabdominal bicicleta,\nlenhador no cabo ou\ngiro russo,\ndead bug.",
          "Kablo mekik ya da\nbisiklet mekik,\nkablo odun kesme ya da\nRussian twist,\ndead bug."))]
for i, ((hj, rj, tj), (hp, rp, tp)) in enumerate(zip(JRS, PR5)):
    Z(z5, t5, 5, f"j{i}", "oswald", hj, rj, tj, xmax=rj[2])
    Z(z5, t5, 5, f"p{i}", "montMoyen", hp, rp, tp, xmax=1040)
C(z5, t5, 5, "repos", "oswald", "TUESDAY, THURSDAY, WEEKEND:", (110, 1500, 970, 1572),
  M("TUESDAY, THURSDAY, WEEKEND:", "KEDD, CSÜTÖRTÖK, HÉTVÉGE:", "UTORAK, ČETVRTAK, VIKEND:", "MARTEDÌ, GIOVEDÌ, WEEKEND:", "MARȚI, JOI, WEEKEND:", "TERÇA, QUINTA, FIM DE SEMANA:", "SALI, PERŞEMBE, HAFTA SONU:"))
C(z5, t5, 5, "repos2", "montMoyen", "rest, a walk or easy movement.", (200, 1582, 880, 1632),
  M("rest, a walk or easy movement.", "pihenő, séta vagy könnyű mozgás.", "odmor, šetnja ili lagano kretanje.", "riposo, una passeggiata o movimento leggero.",
    "odihnă, o plimbare sau mișcare ușoară.", "descanso, caminhada ou movimento leve.", "dinlenme, yürüyüş ya da hafif hareket."))
C(z5, t5, 5, "pied", "cookie", "Consistency beats a perfect ab workout.", (180, 1692, 900, 1776),
  M("Consistency beats a perfect ab workout.", "A kitartás többet ér egy tökéletes hasedzésnél.", "Doslednost je važnija od savršenog treninga.", "La costanza batte l’allenamento perfetto.",
    "Constanța bate antrenamentul perfect.", "Constância vence o treino de abdômen perfeito.", "İstikrar, kusursuz bir karın antrenmanını yener."), pred=PUR)
S[5] = {"zones": z5, "t": t5}

exec(open("outils/fg022-calyra.py").read())
# ses titres et ses phrases sur son papier uni : effacés d'un bloc dans sa couleur (son lissage y laissait des stries)
def papier_uni(n, id_):
    """Son titre ou sa phrase au masque laisse une frange : si le cadre réuni de ses lignes est sur son papier uni,
    on l'efface d'un bloc dans sa couleur."""
    zs = S[n]["zones"]; grp = [z for z in zs if z["id"] == id_ or z["id"].startswith(id_ + "_e")]
    bx = [z.get("efface") or z["box"] for z in grp]
    x0 = min(b[0] for b in bx); y0 = min(b[1] for b in bx); x1 = max(b[0] + b[2] for b in bx); y1 = max(b[1] + b[3] for b in bx)
    a = arr(n)
    med0 = np.median(a[y0 - 3:y0, x0:x1].reshape(-1, 3), 0)
    k_ = 0
    while k_ < 5 and (np.abs(a[y1:y1 + 3, x0:x1].reshape(-1, 3) - med0).sum(-1) > 24).mean() > 0.01: y1 -= 1; k_ += 1
    ring = np.concatenate([a[y0 - 3:y0, x0:x1].reshape(-1, 3), a[y1:y1 + 3, x0:x1].reshape(-1, 3), a[y0:y1, x0 - 3:x0].reshape(-1, 3), a[y0:y1, x1:x1 + 3].reshape(-1, 3)])
    med = np.median(ring, 0)
    if (np.abs(ring - med).sum(-1) > 24).mean() > 0.01: AVERT.append(f"{n}/{id_} : pourtour pas uni, masque gardé"); return
    zs[:] = [z for z in zs if not z["id"].startswith(id_ + "_e")]
    z = next(z for z in zs if z["id"] == id_)
    for k_ in ("masque", "lisse", "fond"): z.pop(k_, None)
    z["masque"] = z["couleur"]; z["efface"] = [0, 0, 2, 2]
    zs.insert(0, {"id": id_ + "_fond", "type": "efface", "fond": hexa(med), "box": [x0, y0, x1 - x0, y1 - y0]})
for n_, ids_ in {1: ["titre", "sous"], 2: ["titre", "sous", "pied"], 3: ["titre", "sous", "pied"], 4: ["titre", "sous", "pied"], 5: ["titre", "sous", "pied"], 6: ["titre", "sous", "tem"]}.items():
    for id_ in ids_: papier_uni(n_, id_)
# le haut de son « L » (une rangée au-dessus de sa ligne relevée)
S[3]["zones"].append({"id": "n0_haut", "type": "efface", "masque": next(z["couleur"] for z in S[3]["zones"] if z["id"] == "n0"), "box": [136, 502, 26, 22]})
ordre = [1, 2, 3, 6, 4, 5]
print("\n".join(AVERT))
fg1 = json.load(open("posts/fg-001.json"))
CARTE = {l: fg1["slides"][5][l]["carte"] for l in L}
slides = []
for n in ordre:
    s_ = S[n]
    o = {"image": img(n), "zones": s_["zones"]}
    for l in L:
        o[l] = {k: v[l] for k, v in s_["t"].items()}
        if any(z["type"] == "calyra" for z in s_["zones"]): o[l]["carte"] = CARTE[l]
    slides.append(o)
man = json.load(open("sources/manifeste.json"))
m = next((p for p in man["posts"] if SRC in p["url"]), {})
mus = m.get("musique") or {}
post = {
 "id": "fg-022", "format": "remake",
 "source": {"url": URL, "vues": m.get("vues", 9000), "publie_le": m.get("publie_le", ""), "accroche": "Want a flatter stomach? · 5 core exercises, at home or at the gym"},
 "titre": M("want a flatter stomach? 5 core exercises", "laposabb hasat szeretnél? 5 törzsgyakorlat", "želiš ravniji stomak? 5 vežbi za trup", "vuoi una pancia più piatta? 5 esercizi per il core",
            "vrei o burtă mai plată? 5 exerciții pentru abdomen", "quer uma barriga mais chapada? 5 exercícios de core", "daha düz bir karın mı? 5 karın egzersizi"),
 "legendes": M("at home or at the gym, pick your version 🤍\n\n#coreworkout #absworkout #flatstomach #gymgirl #workoutplan",
               "otthon vagy edzőteremben, válaszd a te verziód 🤍\n\n#hasizom #törzsedzés #edzésterv #fitness #fitlány",
               "kod kuće ili u teretani, izaberi svoju verziju 🤍\n\n#trbušnjaci #treningtrupa #planteninga #fitness #fitgirl",
               "a casa o in palestra, scegli la tua versione 🤍\n\n#addominali #allenamentocore #schedaallenamento #fitness #gymgirl",
               "acasă sau la sală, alege-ți varianta 🤍\n\n#abdomen #antrenamentabdomen #planantrenament #fitness #gymgirl",
               "em casa ou na academia, escolha sua versão 🤍\n\n#abdomen #treinodecore #treino #fitness #treinofeminino",
               "evde ya da salonda, kendi versiyonunu seç 🤍\n\n#karınkası #karınantrenmanı #antrenmanplanı #fitness #gymgirl"),
 "musique": {"titre": mus.get("titre", ""), "url": f"https://www.tiktok.com/music/son-{mus['id']}" if mus.get("id") else ""},
 "notes": "Son post « Want a flatter stomach? » (9 k vues) : cinq exercices pour le ventre (version maison et version salle), ce qui aplatit vraiment le ventre et une semaine simple, sur son papier lilas. Ses slides en 4:5 mises en 9:16 sans IA (`npm run reprendre -- 7711431488163679519 --etendre`) ; ses textes relevés sur son encre violette (outils/fg022.py), effacés sur son papier ou dans ses cartes et pastilles, réécrits en Archivo 900 étroit, Oswald 600, Montserrat et Cookie à sa taille ; séries « 3 x 10-12 » gardées, « per side », « sec » et « total » traduits. Sa slide Gymeo (sa dernière) devient la slide Calyra en 4e sur 6 : la vraie capture à la place de son téléphone, son titre réécrit sur les repas, sa phrase devenue le témoignage « I really use the Calyra app », ses six cases et ses libellés d'icônes réécrits sur les repas, son bandeau du bas sans logo ni bouton.",
 "images": {img(n): {"source": "@fitgirlglowup", "url": URL, "slide": n} for n in ordre},
 "slides": slides,
}
json.dump(post, open("posts/fg-022.json", "w"), ensure_ascii=False, indent=1, default=lambda o: o.item())
print("fg-022 écrit :", len(slides), "slides")
