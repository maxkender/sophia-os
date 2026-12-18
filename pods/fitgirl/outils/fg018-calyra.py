# fg-018, sa slide 7 (Gymeo, sa dernière) devenue la slide Calyra, 4e sur 7 : exécuté par outils/fg018.py (mêmes fonctions).
# Son titre gardé et traduit (« Your core won't get stronger if... ») ; son paragraphe réécrit sur ce que l'on mange ; son
# téléphone effacé sur son papier, la vraie capture de l'appli à sa place ; ses trois cases réécrites sur les repas ; sa phrase
# Gymeo devenue le témoignage ; son bouton rouge (picto, séparateur, « It's free on the App Store ») effacé dans son rouge et réécrit.
F.update({"playfairI": "polices/PlayfairDisplay-Italic-700.ttf", "nunito6": "polices/Nunito-600.ttf"})
z7, t7 = [], {}
ajoute(z7, t7, 7, "pil", "nunito9", "TRAIN IT RIGHT, NOT JUST HARD", (270, 272, 812, 314),
       M("TRAIN IT RIGHT, EAT IT RIGHT", "EDZ JÓL, EGYÉL JÓL", "TRENIRAJ DOBRO, JEDI DOBRO", "ALLENATI BENE, MANGIA BENE", "ANTRENEAZĂ-TE BINE, MĂNÂNCĂ BINE", "TREINE CERTO, COMA CERTO", "DOĞRU ÇALIŞ, DOĞRU YE"),
       align="centre", cx=540, demi=262, pred=BRUN)
ajoute(z7, t7, 7, "t1", "nunito9", "Your core won't", (235, 340, 850, 412),
       M("Your core won't", "A törzsed nem", "Tvoj trup neće", "Il tuo core non", "Abdomenul tău nu", "Seu core não vai", "Karın kasların"), align="centre", cx=544, demi=300, pred=BRUN)
ROUGE7 = lambda r: (r[..., 0] > 180) & (r[..., 0] - r[..., 1] > 70)
ajoute(z7, t7, 7, "t2", "playfairI", "get stronger if...", (275, 418, 868, 512),
       M("get stronger if...", "lesz erősebb, ha...", "ojačati ako...", "diventerà più forte se...", "se va întări dacă...", "ficar mais forte se...", "güçlenmez, eğer..."),
       align="centre", cx=572, demi=296, pred=ROUGE7)
P7 = M("you train hard but never check what you eat.\nYour abs are trained in the gym and rebuilt at the table:\nenough protein every day is what helps them recover.\nWithout it, you keep training on empty.",
       "keményen edzel, de sosem nézed, mit eszel.\nA hasizom a teremben dolgozik, és az asztalnál épül újra:\na napi elég fehérje segíti a regenerálódást.\nNélküle üres tankkal edzel.",
       "treniraš jako, ali nikad ne proveriš šta jedeš.\nTrbušnjaci rade u teretani, a obnavljaju se za stolom:\ndovoljno proteina svaki dan im pomaže da se oporave.\nBez toga treniraš na prazno.",
       "ti alleni tanto ma non controlli mai cosa mangi.\nGli addominali lavorano in palestra e si ricostruiscono a tavola:\nabbastanza proteine ogni giorno li aiutano a recuperare.\nSenza, ti alleni a vuoto.",
       "te antrenezi din greu, dar nu verifici ce mănânci.\nAbdomenul lucrează la sală și se reface la masă:\ndestule proteine în fiecare zi îl ajută să se refacă.\nFără ele, te antrenezi pe gol.",
       "você treina pesado mas nunca confere o que come.\nO abdômen trabalha na academia e se reconstrói na mesa:\nproteína suficiente todo dia ajuda na recuperação.\nSem isso, você treina no vazio.",
       "çok çalışıyorsun ama ne yediğine hiç bakmıyorsun.\nKarın kasların salonda çalışır, sofrada onarılır:\nher gün yeterli protein toparlanmalarına yardım eder.\nO olmadan boşa çalışırsın.")
ajoute(z7, t7, 7, "par", "nunito6", ["you do the same moves with the same reps, week after week.", "Your abs get stronger when you gradually add reps, weight or time,", "and that's called progressive overload. Without it, you keep", "repeating what's already easy."],
       (90, 538, 995, 676), P7, align="centre", cx=540, demi=448, k=4, pred=BRUN)
# sa première ligne passe juste sous son dessin (sa hanche finit à y 540) : ses effacements commencent à y 543, sur son papier
for z in z7:
    if z["id"] == "par" or z["id"].startswith("par_e"):
        e = z.get("efface") or z["box"]
        if e[1] < 543: e[3] -= 543 - e[1]; e[1] = 543
        z["efface"] = e
        for k_ in ("masque", "lisse"): z.pop(k_, None)
        z["fond"] = hexa(fond(7, (90, 540, 995, 680)))
BG7 = hexa(np.median(np.concatenate([arr(7)[690:1370, 352:358].reshape(-1, 3), arr(7)[690:1370, 694:700].reshape(-1, 3)]), 0))
z7.append({"id": "telephone", "type": "efface", "lisse": True, "box": [356, 688, 342, 688]})
z7.append({"id": "app", "type": "calyra", "box": [358, 694, 338, 666]})
CASES7 = [
 (["LOG YOUR", "SETS"], (80, 772, 340, 880), 340, M("LOG MY\nMEALS", "MINDEN\nÉTKEZÉS", "BELEŽIM\nOBROKE", "REGISTRO\nI PASTI", "ÎMI NOTEZ\nMESELE", "REGISTRO\nREFEIÇÕES", "ÖĞÜN\nKAYDI"),
  ["So you never", "forget what", "you did."], (80, 915, 340, 1040), 336, M("One photo of my\nplate, and it's\nlogged.", "Egy fotó a\ntányéromról,\nés kész.", "Jedna slika\ntanjira i\nzapisano je.", "Una foto del\npiatto ed è\nregistrato.", "O poză cu\nfarfuria și e\nnotată.", "Uma foto do\nprato e está\nregistrado.", "Tabağımın bir\nfotoğrafı, ve\nkaydedildi.")),
 (["PROGRESSION"], (725, 758, 1025, 806), 1025, M("PROTEIN", "FEHÉRJE", "PROTEINI", "PROTEINE", "PROTEINE", "PROTEÍNA", "PROTEİN"),
  ["So every week", "gets a little", "harder."], (725, 838, 878, 946), 935, M("So I know if I\nate enough\ntoday.", "Tudom, ettem-e\nma eleget.", "Znam da li\nsam pojela\ndovoljno.", "So se oggi\nho mangiato\nabbastanza.", "Știu dacă azi\nam mâncat\ndestul.", "Sei se comi\no suficiente\nhoje.", "Bugün yeterince\nyedim mi,\nbiliyorum.")),
 (["HISTORY"], (725, 1070, 925, 1118), 1025, M("HISTORY", "ELŐZMÉNYEK", "ISTORIJA", "STORICO", "ISTORIC", "HISTÓRICO", "GEÇMİŞ"),
  ["So you can", "actually see", "what's", "working."], (725, 1150, 872, 1290), 884, M("So I can\nsee what\nI ate, day\nby day.", "Látom, mit\nettem,\nnapról\nnapra.", "Vidim šta\nsam jela,\ndan po\ndan.", "Vedo cosa\nho mangiato,\ngiorno per\ngiorno.", "Văd ce\nam mâncat,\nzi de\nzi.", "Vejo o que\ncomi,\ndia a\ndia.", "Gün gün\nne yediğimi\ngörüyorum.")),
]
for i, (ht, rt, xt, tt, hd, rd, xd, td) in enumerate(CASES7):
    ajoute(z7, t7, 7, f"k{i}t", "nunito9", ht, rt, tt, xmax=xt, k=len(ht), pred=BRUN)
    if i == 1:
        # « harder. » touche son graphique (ses barres à x 885+) : ses deux premières lignes relevées jusqu'à x 960, la troisième à part
        ajoute(z7, t7, 7, "k1d", "nunito6", hd[:2], (725, 838, 960, 909), td, xmax=xd, k=2, pred=BRUN)
        zk = next(z for z in z7 if z["id"] == "k1d"); zk["lignes"] = 3; zk["box"][3] += int(zk["taille"] * zk["pas"])
        b3 = bandes(7, (725, 910, 878, 948), 1, pred=BRUN)[0]
        z7.append({"id": "k1d_e3", "type": "efface", "fond": hexa(fond(7, (722, 900, 882, 952))), "box": [int(b3[2]) - 4, int(b3[0]) - 4, int(b3[3] - b3[2]) + 8, int(b3[1] - b3[0]) + 8]})
    else:
        ajoute(z7, t7, 7, f"k{i}d", "nunito6", hd, rd, td, xmax=xd, k=len(hd), pred=BRUN)
TEM7 = M("*Calyra* That’s why I use the Calyra app: one photo of my\nplate and I see calories, protein and macros,\nso every meal actually moves me forward.",
         "*Calyra* Ezért használom a Calyra alkalmazást: egy fotó a\ntányéromról, és látom a kalóriát, a fehérjét és a makrókat,\nígy minden étkezés tényleg előre visz.",
         "*Calyra* Zato koristim aplikaciju Calyra: jedna slika tanjira\ni vidim kalorije, proteine i makroe,\npa me svaki obrok zaista vodi napred.",
         "*Calyra* Per questo uso l’app Calyra: una foto del piatto\ne vedo calorie, proteine e macro,\ncosì ogni pasto mi porta davvero avanti.",
         "*Calyra* De asta folosesc aplicația Calyra: o poză cu farfuria\nși văd caloriile, proteinele și macro-urile,\nca fiecare masă să mă ducă înainte.",
         "*Calyra* Por isso eu uso o app Calyra: uma foto do prato\ne vejo calorias, proteína e macros,\nentão cada refeição me leva pra frente.",
         "*Calyra* Bu yüzden Calyra uygulamasını kullanıyorum: tabağımın\nfotoğrafıyla kaloriyi, proteini ve makroları görüyorum,\nböylece her öğün beni gerçekten ileri taşıyor.")
ajoute(z7, t7, 7, "tem", "nunito6", ["Gymeo That's why I use a free app called Gymeo: you log every", "set in seconds and its AI coach tells you when to add weight or reps,", "so every workout actually moves you forward."],
       (70, 1392, 1012, 1512), TEM7, pa="nunito9", accent="#E4616A", align="centre", cx=540, demi=468, k=3, pred=lambda r: BRUN(r) | ROUGE7(r), accent_her="#E4616A")
ROUGEB = hexa(np.median(arr(7)[1556:1562, 400:900].reshape(-1, 3), 0))
z7.append({"id": "bouton", "type": "efface", "fond": ROUGEB, "box": [170, 1556, 760, 88]})
B7 = M("Train it. Then feed it.", "Eddz. Aztán tápláld.", "Treniraj. Pa ga nahrani.", "Allenalo. Poi nutrilo.", "Antrenează-l. Apoi hrănește-l.", "Treine. Depois alimente.", "Çalıştır. Sonra besle.")
s7 = 32 / 0.71
z7.append({"id": "b", "type": "texte", "police": "nunito9", "couleur": "#FFFFFF", "lignes": 1, "taille": round(s7, 1), "align": "centre", "vertical": "bas",
           "box": [150, 1616 - int(s7 * 0.99) - 1, 780, int(s7 * 0.99) + 1], "masque": "#FFFFFF", "efface": [0, 0, 2, 2],
           "tailles": {l: round(min(s7, 100 * 770 / largeur("nunito9", v)), 1) for l, v in B7.items()}})
t7["b"] = B7
S[7] = {"zones": z7, "t": t7}
