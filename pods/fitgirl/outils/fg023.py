# fg-023 : son « WHY AREN'T MY GLUTES ROUND? » (@fitgirlglowup, 7705043291917618462) : sa couverture aux deux silhouettes,
# ses cinq exercices (à la maison et à la salle, sa clé, son conseil, pourquoi), sur son papier rose pâle.
# Écrit posts/fg-023.json (python3 outils/fg023.py, depuis pods/fitgirl), puis `npm run rendu -- fg-023`.
# Ses slides en 4:5 mises en 9:16 sans IA (`npm run reprendre -- 7705043291917618462 --etendre`). Mêmes outils de relevé que
# fg-016 à fg-022 (repris ici) : ses titres et étiquettes en Anton (comprimé à sa chasse), ses textes en Inter 600, relevés
# sur son rouge seul (pas le rose de ses tapis), ses pastilles « AT HOME » réécrites en blanc dans leur rouge.
# Sa slide Gymeo (7, sa dernière) devient la slide Calyra au milieu (4e sur 7) : voir outils/fg023-calyra.py.
import json, sys
import numpy as np
_src = open("outils/fg016.py").read().split("MUSCLES = {")[0].replace('SRC = "7688807533926026527"', 'SRC = "7705043291917618462"')
exec(_src)
# ses lettres dessinées n'ont pas une chasse constante : `zone` (de fg-014, avec les retouches de fg-015) refaite avec un
# étirement par zone jusqu'à 1,3, mesuré aussi sur ses mots courts (« KEY », « TIP »)
_z = open("outils/fg014.py").read(); _z = _z[_z.index("def zone("):_z.index("\nS = {}")]
for _av, _ap in (("pas=None, fixe=False, accent_her=None):", "pas=None, fixe=False, accent_her=None, pred=None):"),
               ("    b = bandes(n, rect, k, seuil)\n", "    b = bandes(n, rect, k, seuil, pred)\n"),
               ('        else: ze["masque"] = e["masque"]', '        elif "fond" in e: ze["fond"] = e["fond"]\n        else: ze["masque"] = e["masque"]'),
               ("0.7, 1.1)", "0.7, 1.3)"), ('if len(her.replace("*", "")) >= 5:', 'if len(her.replace("*", "")) >= 3:')):
    assert _av in _z, _av; _z = _z.replace(_av, _ap)
exec(_z)
F.update({"anton": "polices/Anton-400.ttf", "sansDemi": "polices/Inter-600.ttf", "sans": "polices/Inter-500.ttf",
          "playfairI": "polices/PlayfairDisplay-Italic-700.ttf", "barlowGrasI": "polices/BarlowCondensed-ExtraBoldItalic.ttf",
          "sansGras": "polices/Inter-700.ttf", "barlowGras": "polices/BarlowCondensed-ExtraBold.ttf"})
RG = lambda r: (r[..., 0] > 170) & (r[..., 1] < 115) & (r[..., 2] < 110)
BL = lambda r: r.min(-1) > 247
def Z(zs, t, n, id_, pol, hers, rect, textes, **k):
    if isinstance(hers, str): hers = [hers]
    kw = dict(k=len(hers), pred=RG); kw.update(k)
    ajoute(zs, t, n, id_, pol, hers, rect, textes, **kw)
def C(zs, t, n, id_, pol, hers, rect, textes, **k):
    x0, x1 = rect[0], rect[2]
    Z(zs, t, n, id_, pol, hers, rect, textes, align="centre", cx=(x0 + x1) / 2, demi=(x1 - x0) / 2, **k)
S = {}
MAISON = M("AT HOME", "OTTHON", "KOD KUĆE", "A CASA", "ACASĂ", "EM CASA", "EVDE")
SALLE = M("AT THE GYM", "EDZŐTEREMBEN", "U TERETANI", "IN PALESTRA", "LA SALĂ", "NA ACADEMIA", "SALONDA")
CLE = M("KEY", "A LÉNYEG", "KLJUČNO", "CHIAVE", "ESENȚIAL", "O SEGREDO", "ANAHTAR")
CONSEIL = M("TIP", "TIPP", "SAVET", "CONSIGLIO", "SFAT", "DICA", "İPUCU")
POURQUOI = M("WHY THIS EXERCISE?", "MIÉRT EZ A GYAKORLAT?", "ZAŠTO OVA VEŽBA?", "PERCHÉ QUESTO ESERCIZIO?", "DE CE ACEST EXERCIȚIU?", "POR QUE ESTE EXERCÍCIO?", "NEDEN BU EGZERSİZ?")

# ---------------- 1. couverture ----------------
z1, t1 = [], {}
C(z1, t1, 1, "titre", "anton", ["“WHY AREN’T MY", "GLUTES ROUND?”"], (120, 300, 980, 558),
  M("“WHY AREN’T MY\nGLUTES ROUND?”", "„MIÉRT NEM KEREK\nA FENEKEM?”", "„ZAŠTO MI GLUTEUSI\nNISU OKRUGLI?”", "“PERCHÉ I MIEI GLUTEI\nNON SONO TONDI?”",
    "„DE CE NU AM\nFESIERI ROTUNZI?”", "“POR QUE O BUMBUM\nFICA RETO?”", "“NEDEN POPOM\nYUVARLAK OLMUYOR?”"))
ETQ = [((60, 869, 228, 952), ["LESS", "ROUNDNESS"], M("LESS\nROUNDNESS", "KEVÉSBÉ\nKEREK", "MANJE\nOBLINA", "MENO\nTONDI", "MAI PUȚIN\nROTUNZI", "MENOS\nCURVAS", "DAHA AZ\nYUVARLAK")),
       ((60, 1013, 228, 1103), ["FLATTER", "GLUTES"], M("FLATTER\nGLUTES", "LAPOSABB\nFAR", "RAVNIJI\nGLUTEUS", "GLUTEI\nPIATTI", "FESIERI\nPLAȚI", "GLÚTEOS\nRETOS", "DAHA DÜZ\nKALÇA")),
       ((60, 1174, 228, 1263), ["LOW", "ACTIVATION"], M("LOW\nACTIVATION", "GYENGE\nIZOMMUNKA", "SLABA\nAKTIVACIJA", "POCA\nATTIVAZIONE", "SLABĂ\nACTIVARE", "ATIVAÇÃO\nFRACA", "AKTİVASYON\nDÜŞÜK")),
       ((868, 872, 1042, 960), ["MORE", "ROUNDNESS"], M("MORE\nROUNDNESS", "KEREKEBB\nFORMA", "VIŠE\nOBLINA", "PIÙ\nTONDI", "MAI\nROTUNZI", "MAIS\nCURVAS", "DAHA\nYUVARLAK")),
       ((868, 1026, 1042, 1113), ["STRONGER", "GLUTE"], M("STRONGER\nGLUTE", "ERŐSEBB\nFAR", "JAČI\nGLUTEUS", "GLUTEI\nFORTI", "FESIERI\nMAI TARI", "GLÚTEO\nMAIS FORTE", "DAHA GÜÇLÜ\nKALÇA")),
       ((872, 1195, 1042, 1270), ["FIRM", "LEGS"], M("FIRM\nLEGS", "FESZESEBB\nCOMB", "ČVRSTE\nNOGE", "GAMBE\nTONICHE", "PICIOARE\nFERME", "PERNAS\nFIRMES", "SIKI\nBACAKLAR"))]
for i, (r, h, tx) in enumerate(ETQ):
    Z(z1, t1, 1, f"e{i}", "anton", h, r, tx, xmax=r[2] - 4)
S[1] = {"zones": z1, "t": t1}

# ---------------- 2 à 6. ses exercices ----------------
# par slide : titre (rect, sa ligne, traductions), y de ses pastilles, ses quatre puces (rect, ses lignes, traductions),
# sa clé (titre, texte), son conseil (titre, texte), son pourquoi (titre, texte)
EX = {
 2: dict(titre=((120, 414, 960, 540), "GLUTE BRIDGE", M("GLUTE BRIDGE", "FARIZOM HÍD", "MOST ZA GLUTEUS", "PONTE GLUTEI", "PUNTE FESIERĂ", "ELEVAÇÃO PÉLVICA", "KALÇA KÖPRÜSÜ")),
         pil=(594, 660),
         puces=[((140, 680, 532, 760), ["Activates the glute with", "no equipment."], M("Activates the glute with\nno equipment.", "Aktiválja a farizmot\neszköz nélkül.", "Aktivira gluteus\nbez opreme.", "Attiva il gluteo\nsenza attrezzi.", "Activează fesierul\nfără echipament.", "Ativa o glúteo\nsem equipamento.", "Ekipmansız\nkalçayı çalıştırır.")),
                ((140, 768, 532, 850), ["Perfect to start, or for a", "day without the gym."], M("Perfect to start, or for a\nday without the gym.", "Ideális kezdésnek, vagy\nedzőterem nélküli napra.", "Savršen za početak ili\nza dan bez teretane.", "Perfetto per iniziare o\nper un giorno senza palestra.", "Perfect ca început sau\npentru o zi fără sală.", "Perfeito pra começar ou\npra um dia sem academia.", "Başlangıç için ya da\nsalonsuz bir gün için ideal.")),
                ((652, 680, 1060, 760), ["With a barbell you can", "keep adding weight."], M("With a barbell you can\nkeep adding weight.", "Rúddal folyamatosan\nnövelheted a súlyt.", "Sa šipkom možeš\nstalno dodavati težinu.", "Con il bilanciere puoi\naumentare il carico.", "Cu haltera poți\nadăuga mereu greutate.", "Com a barra você pode\nir aumentando o peso.", "Halterle ağırlığı\nartırmaya devam edersin.")),
                ((652, 768, 1060, 850), ["This is where you have", "the most room to progress."], M("This is where you have\nthe most room to progress.", "Itt van a legtöbb\nlehetőséged fejlődni.", "Ovde imaš najviše\nprostora za napredak.", "Qui hai più margine\nper progredire.", "Aici ai cel mai mult\nloc de progres.", "É aqui que você tem\nmais espaço pra evoluir.", "En çok gelişme alanı\nburada.")),
                ],
         cle=((176, 1190, 300, 1250), (176, 1250, 516, 1350), ["Squeeze the glute hard at", "the top, without arching", "your lower back."],
              M("Squeeze the glute hard at\nthe top, without arching\nyour lower back.", "Fent szorítsd meg erősen\na farizmot, de ne homoríts\na deréknál.", "Snažno stegni gluteus\nna vrhu, bez savijanja\ndonjeg dela leđa.",
                "Stringi forte il gluteo\nin alto, senza inarcare\nla zona lombare.", "Strânge bine fesierul\nsus, fără să arcuiești\nzona lombară.", "Contraia bem o glúteo\nem cima, sem arquear\na lombar.", "Tepede kalçanı iyice sık,\nbelini çukurlaştırmadan.")),
         conseil=((706, 1190, 800, 1250), (708, 1250, 1032, 1350), ["Start at home to master", "the technique before", "adding load."],
              M("Start at home to master\nthe technique before\nadding load.", "Kezdd otthon, hogy\nelsajátítsd a technikát,\nmielőtt súlyt adsz.", "Počni kod kuće da\nsavladaš tehniku pre\nnego što dodaš teg.",
                "Inizia a casa per\nimparare la tecnica prima\ndi aggiungere carico.", "Începe acasă ca să\nstăpânești tehnica înainte\nde a pune greutate.", "Comece em casa pra\ndominar a técnica antes\nde colocar carga.", "Yük eklemeden önce\ntekniği öğrenmek için\nevde başla.")),
         pq=((200, 1400, 700, 1466), (198, 1470, 1030, 1546), ["The glute bridge activates the glute max directly, with or without", "equipment — ideal for progressing gradually."],
              M("The glute bridge activates the glute max directly, with or without\nequipment — ideal for progressing gradually.",
                "A csípőemelés közvetlenül dolgoztatja a nagy farizmot, eszközzel vagy\nanélkül: ideális a fokozatos fejlődéshez.",
                "Most za gluteus direktno aktivira veliki gluteus, sa opremom ili bez nje,\nidealno za postepeni napredak.",
                "Il ponte attiva direttamente il grande gluteo, con o senza attrezzi:\nideale per progredire gradualmente.",
                "Puntea activează direct fesierul mare, cu sau fără echipament,\nideal pentru un progres treptat.",
                "A elevação pélvica ativa o glúteo máximo direto, com ou sem\nequipamento: ideal pra evoluir aos poucos.",
                "Kalça köprüsü büyük kalça kasını doğrudan çalıştırır, ekipmanla ya da\nekipmansız: kademeli ilerlemek için ideal."))),
}

EX[3] = dict(titre=((120, 421, 960, 556), "SQUAT", M("SQUAT", "GUGGOLÁS", "ČUČANJ", "SQUAT", "GENUFLEXIUNE", "AGACHAMENTO", "SQUAT")),
    pil=(582, 646),
    puces=[((140, 662, 532, 732), ["Your own bodyweight is", "already enough."], M("Your own bodyweight is\nalready enough.", "A saját testsúlyod\nis elég.", "Tvoja telesna težina\nje dovoljna.", "Il tuo peso corporeo\nbasta già.", "Greutatea corpului tău\ne de ajuns.", "O peso do seu corpo\njá é suficiente.", "Kendi vücut ağırlığın\nyeterli.")),
           ((140, 744, 532, 812), ["Lower only as far as you", "can keep your back straight."], M("Lower only as far as you\ncan keep your back straight.", "Csak addig menj le, amíg\negyenes marad a hátad.", "Spusti se samo dok\nleđa ostaju prava.", "Scendi solo finché\nla schiena resta dritta.", "Coboară doar cât îți\npoți ține spatele drept.", "Desça só até onde\nconsegue manter as costas retas.", "Sırtın düz kaldığı\nkadar aşağı in.")),
           ((652, 662, 1060, 732), ["With a barbell you can", "load much more weight."], M("With a barbell you can\nload much more weight.", "Rúddal sokkal több\nsúlyt tehetsz fel.", "Sa šipkom možeš\nmnogo više opteretiti.", "Con il bilanciere puoi\ncaricare molto di più.", "Cu haltera poți pune\nmult mai multă greutate.", "Com a barra dá pra\ncolocar bem mais peso.", "Halterle çok daha fazla\nağırlık yükleyebilirsin.")),
           ((652, 744, 1060, 812), ["It’s the exercise with the", "most room to improve."], M("It’s the exercise with the\nmost room to improve.", "Ebben a gyakorlatban\nfejlődhetsz a legtöbbet.", "To je vežba sa najviše\nprostora za napredak.", "È l’esercizio con più\nmargine di crescita.", "E exercițiul cu cel mai\nmult loc de progres.", "É o exercício com mais\nespaço pra evoluir.", "En çok gelişme alanı\nolan egzersiz bu."))],
    cle=((176, 1268, 300, 1326), (182, 1328, 512, 1416), ["Keep your chest up and", "your knees in line with", "your toes."],
         M("Keep your chest up and\nyour knees in line with\nyour toes.", "Tartsd fent a mellkasod,\na térded a lábujjaid\nvonalában.", "Grudi gore, a kolena\nu liniji sa prstima\nna nogama.", "Petto in alto e\nginocchia in linea\ncon le punte dei piedi.",
           "Pieptul sus și genunchii\nîn linie cu vârfurile\npicioarelor.", "Peito para cima e\njoelhos alinhados\ncom os pés.", "Göğsünü dik tut,\ndizlerin ayak uçlarınla\naynı hizada olsun.")),
    conseil=((704, 1268, 800, 1328), (706, 1330, 1030, 1400), ["Add depth before", "you add load."],
         M("Add depth before\nyou add load.", "Előbb a mélységet növeld,\naztán a súlyt.", "Prvo dubina,\npa onda teg.", "Prima la profondità,\npoi il carico.", "Întâi adâncimea,\napoi greutatea.", "Primeiro a amplitude,\ndepois a carga.", "Önce derinlik,\nsonra ağırlık.")),
    pq=((198, 1466, 700, 1524), (198, 1526, 1030, 1592), ["The squat is the base movement with the most room to improve", "as you progress from bodyweight to barbell."],
         M("The squat is the base movement with the most room to improve\nas you progress from bodyweight to barbell.",
           "A guggolás az az alapmozdulat, amelyben a legtöbbet fejlődhetsz,\nahogy a saját testsúlytól eljutsz a rúdig.",
           "Čučanj je osnovni pokret sa najviše prostora za napredak,\nod sopstvene težine do šipke.",
           "Lo squat è il movimento base con più margine di crescita,\ndal corpo libero al bilanciere.",
           "Genuflexiunea e mișcarea de bază cu cel mai mult loc de progres,\nde la greutatea corpului la halteră.",
           "O agachamento é o movimento base com mais espaço pra evoluir,\ndo peso do corpo até a barra.",
           "Squat, vücut ağırlığından haltere geçerken en çok\ngelişme alanı olan temel harekettir.")))
EX[4] = dict(titre=((120, 419, 960, 550), "LUNGE", M("LUNGE", "KITÖRÉS", "ISKORAK", "AFFONDO", "FANDARE", "AVANÇO", "LUNGE")),
    pil=(582, 644),
    puces=[((150, 661, 532, 736), ["The forward step already", "challenges the glute."], M("The forward step already\nchallenges the glute.", "Már az előrelépés is\ndolgoztatja a farizmot.", "Već iskorak napred\nizaziva gluteus.", "Il passo in avanti\nsfida già il gluteo.", "Pasul în față deja\nsolicită fesierul.", "O passo à frente já\ndesafia o glúteo.", "Öne adım atmak bile\nkalçayı zorlar.")),
           ((150, 744, 532, 814), ["Keep your torso upright,", "don’t lean it."], M("Keep your torso upright,\ndon’t lean it.", "Tartsd egyenesen\na törzsed, ne dőlj.", "Drži trup uspravno,\nne naginji ga.", "Tieni il busto dritto,\nnon inclinarlo.", "Ține trunchiul drept,\nnu-l înclina.", "Mantenha o tronco reto,\nsem inclinar.", "Gövdeni dik tut,\neğilme.")),
           ((652, 660, 1060, 736), ["Dumbbells raise", "the difficulty."], M("Dumbbells raise\nthe difficulty.", "A kézisúlyzó\nnehezíti.", "Bučice povećavaju\ntežinu.", "I manubri alzano\nla difficoltà.", "Ganterele cresc\ndificultatea.", "Os halteres aumentam\na dificuldade.", "Dambıllar zorluğu\nartırır.")),
           ((652, 744, 1060, 818), ["Alternate legs on", "each rep."], M("Alternate legs on\neach rep.", "Válts lábat\nminden ismétlésnél.", "Menjaj nogu\nu svakom ponavljanju.", "Alterna le gambe\na ogni ripetizione.", "Alternează picioarele\nla fiecare repetare.", "Alterne as pernas\na cada repetição.", "Her tekrarda\nbacak değiştir."))],
    cle=((176, 1262, 300, 1320), (178, 1321, 520, 1418), ["Lower straight down,", "don’t let the front knee", "pass your toes."],
         M("Lower straight down,\ndon’t let the front knee\npass your toes.", "Egyenesen ereszkedj le,\nés az első térd ne menjen\na lábujjak elé.", "Spuštaj se pravo dole,\nprednje koleno ne sme\npreći prste.",
           "Scendi dritta,\nsenza che il ginocchio avanti\nsuperi le punte.", "Coboară drept în jos,\nfără ca genunchiul din față\nsă treacă de vârfuri.", "Desça reto,\nsem deixar o joelho da frente\npassar dos pés.", "Dik bir şekilde in,\nöndeki diz ayak uçlarını\ngeçmesin.")),
    conseil=((704, 1264, 800, 1320), (706, 1322, 1032, 1420), ["Control the way down", "more than the way up to", "feel the glute more."],
         M("Control the way down\nmore than the way up to\nfeel the glute more.", "A lefelé utat jobban\nkontrolláld, mint a felfelét,\nígy jobban érzed a farizmot.", "Kontroliši spuštanje\nviše nego podizanje\nda bolje osetiš gluteus.",
           "Controlla la discesa\npiù della salita per\nsentire di più il gluteo.", "Controlează coborârea\nmai mult decât urcarea ca\nsă simți mai bine fesierul.", "Controle a descida\nmais do que a subida pra\nsentir mais o glúteo.", "Kalçanı daha iyi hissetmek\niçin inişi çıkıştan\ndaha kontrollü yap.")),
    pq=((198, 1462, 700, 1520), (198, 1522, 1030, 1592), ["The lunge demands balance and single-leg work, which helps", "correct differences between the two glutes."],
         M("The lunge demands balance and single-leg work, which helps\ncorrect differences between the two glutes.",
           "A kitörés egyensúlyt és egylábas munkát kíván, ami segít\nkiegyenlíteni a két farizom közti különbséget.",
           "Iskorak traži ravnotežu i rad jednom nogom, što pomaže\nda ispraviš razlike između dva gluteusa.",
           "L’affondo chiede equilibrio e lavoro su una gamba, che aiuta\na correggere le differenze tra i due glutei.",
           "Fandarea cere echilibru și lucru pe un picior, ceea ce ajută\nla corectarea diferențelor dintre cei doi fesieri.",
           "O avanço exige equilíbrio e trabalho unilateral, o que ajuda\na corrigir diferenças entre os dois glúteos.",
           "Lunge denge ve tek bacak çalışması ister, bu da iki kalça\narasındaki farkları düzeltmeye yardım eder.")))
EX[5] = dict(titre=((130, 416, 950, 544), "GLUTE KICKBACK", M("GLUTE KICKBACK", "HÁTRARÚGÁS", "ZABACIVANJE NOGE", "KICKBACK GLUTEI", "KICKBACK FESIER", "COICE", "KALÇA KICKBACK")),
    pil=(598, 652),
    puces=[((215, 679, 540, 746), ["All you need is a", "resistance band."], M("All you need is a\nresistance band.", "Csak egy\nerősítő gumi kell.", "Dovoljna ti je\nelastična traka.", "Ti basta\nun elastico.", "Îți trebuie doar\no bandă elastică.", "Você só precisa\nde um elástico.", "Tek ihtiyacın\nbir direnç bandı.")),
           ((215, 763, 540, 868), ["Squeeze at the top", "before lowering", "the leg."], M("Squeeze at the top\nbefore lowering\nthe leg.", "Fent szoríts,\nmielőtt leengeded\na lábad.", "Stegni na vrhu\npre nego što\nspustiš nogu.", "Stringi in alto\nprima di abbassare\nla gamba.", "Strânge sus\nînainte să cobori\npiciorul.", "Contraia em cima\nantes de descer\na perna.", "Bacağını indirmeden\nönce tepede\nsık.")),
           ((680, 681, 962, 748), ["The cable keeps", "constant tension."], M("The cable keeps\nconstant tension.", "A kábel állandó\nfeszültséget tart.", "Sajla drži\nstalnu napetost.", "Il cavo mantiene\nla tensione costante.", "Cablul păstrează\ntensiunea constantă.", "O cabo mantém\na tensão constante.", "Kablo sabit\ngerilim sağlar.")),
           ((680, 766, 962, 838), ["You can adjust the", "load little by little."], M("You can adjust the\nload little by little.", "A súlyt apránként\nállíthatod.", "Teg možeš\npodešavati postepeno.", "Puoi regolare il carico\npoco alla volta.", "Poți ajusta greutatea\npuțin câte puțin.", "Dá pra ajustar a carga\naos poucos.", "Ağırlığı azar azar\nayarlayabilirsin."))],
    cle=((172, 1257, 290, 1310), (190, 1310, 520, 1406), ["Drive the leg back", "without arching", "your lower back."],
         M("Drive the leg back\nwithout arching\nyour lower back.", "Told hátra a lábad\nhomorítás\nnélkül.", "Gurni nogu nazad\nbez savijanja\ndonjeg dela leđa.", "Spingi la gamba indietro\nsenza inarcare\nla zona lombare.",
           "Împinge piciorul înapoi\nfără să arcuiești\nzona lombară.", "Leve a perna para trás\nsem arquear\na lombar.", "Bacağını geriye it,\nbelini\nçukurlaştırma.")),
    conseil=((704, 1257, 800, 1310), (710, 1310, 1032, 1406), ["Pause for one second", "at the top before", "lowering."],
         M("Pause for one second\nat the top before\nlowering.", "Fent tarts egy\nmásodpercet, mielőtt\nleengeded.", "Zadrži sekund\nna vrhu pre\nspuštanja.", "Fermati un secondo\nin alto prima\ndi scendere.",
           "Oprește-te o secundă\nsus înainte\nsă cobori.", "Segure um segundo\nem cima antes\nde descer.", "İndirmeden önce\ntepede bir saniye\nbekle.")),
    pq=((205, 1446, 700, 1505), (205, 1507, 1030, 1578), ["It isolates the glute max with constant tension,", "great for feeling the contraction better."],
         M("It isolates the glute max with constant tension,\ngreat for feeling the contraction better.", "Állandó feszültséggel különíti el a nagy farizmot,\nígy jobban érzed az összehúzódást.",
           "Izoluje veliki gluteus uz stalnu napetost,\nodlično da bolje osetiš kontrakciju.", "Isola il grande gluteo con tensione costante,\nottimo per sentire meglio la contrazione.",
           "Izolează fesierul mare cu tensiune constantă,\nbun ca să simți mai bine contracția.", "Isola o glúteo máximo com tensão constante,\nótimo pra sentir melhor a contração.",
           "Büyük kalça kasını sabit gerilimle izole eder,\nkasılmayı daha iyi hissetmek için harika.")))
EX[6] = dict(titre=((120, 414, 960, 543), "ABDUCTION", M("ABDUCTION", "ABDUKCIÓ", "ABDUKCIJA", "ABDUZIONE", "ABDUCȚIE", "ABDUÇÃO", "ABDÜKSİYON")),
    pil=(560, 612),
    puces=[((140, 633, 532, 704), ["A band around the", "ankles is enough."], M("A band around the\nankles is enough.", "Elég egy gumi\na bokád körül.", "Dovoljna je traka\noko članaka.", "Basta un elastico\nintorno alle caviglie.", "Ajunge o bandă\nîn jurul gleznelor.", "Basta um elástico\nnos tornozelos.", "Ayak bileklerinde\nbir bant yeterli.")),
           ((140, 712, 532, 784), ["Lift the leg without", "swaying your hip."], M("Lift the leg without\nswaying your hip.", "Emeld a lábad,\nne billegtesd a csípőd.", "Podigni nogu\nbez njihanja kuka.", "Solleva la gamba\nsenza oscillare l’anca.", "Ridică piciorul\nfără să legeni șoldul.", "Levante a perna\nsem balançar o quadril.", "Kalçanı sallamadan\nbacağını kaldır.")),
           ((652, 632, 1060, 704), ["The machine isolates", "the glute med better."], M("The machine isolates\nthe glute med better.", "A gép jobban elszigeteli\na középső farizmot.", "Mašina bolje izoluje\nsrednji gluteus.", "La macchina isola meglio\nil medio gluteo.", "Aparatul izolează mai bine\nfesierul mijlociu.", "A máquina isola melhor\no glúteo médio.", "Makine orta kalça kasını\ndaha iyi izole eder.")),
           ((652, 712, 1060, 778), ["Lean your torso slightly", "forward."], M("Lean your torso slightly\nforward.", "Dőlj kicsit\nelőre.", "Nagni trup\nmalo napred.", "Inclina il busto\nleggermente in avanti.", "Apleacă puțin\ntrunchiul în față.", "Incline o tronco\num pouco à frente.", "Gövdeni hafifçe\nöne eğ."))],
    cle=((180, 1266, 300, 1310), (186, 1311, 512, 1402), ["Keep your hip stable,", "don’t sway your torso to", "lift the leg."],
         M("Keep your hip stable,\ndon’t sway your torso to\nlift the leg.", "Tartsd stabilan a csípőd,\nne lendítsd a törzsed\na lábemeléshez.", "Drži kuk stabilnim,\nne njiši trup da\npodigneš nogu.",
           "Tieni l’anca stabile,\nnon oscillare il busto\nper alzare la gamba.", "Ține șoldul stabil,\nnu legăna trunchiul ca\nsă ridici piciorul.", "Mantenha o quadril firme,\nsem balançar o tronco\npra subir a perna.", "Kalçanı sabit tut,\nbacağı kaldırmak için\ngövdeni sallama.")),
    conseil=((696, 1267, 800, 1311), (704, 1313, 1032, 1378), ["Control the return, don’t", "let the leg drop suddenly."],
         M("Control the return, don’t\nlet the leg drop suddenly.", "Kontrolláld a visszautat,\nne ejtsd le hirtelen a lábad.", "Kontroliši povratak,\nne puštaj nogu naglo.", "Controlla il ritorno,\nnon far cadere la gamba.",
           "Controlează revenirea,\nnu lăsa piciorul să cadă.", "Controle a volta,\nsem deixar a perna cair.", "Dönüşü kontrol et,\nbacağını aniden bırakma.")),
    pq=((198, 1437, 700, 1490), (198, 1493, 1030, 1562), ["It works the glute med, key for adding more shape", "and stability to the hip."],
         M("It works the glute med, key for adding more shape\nand stability to the hip.", "A középső farizmot dolgoztatja, ez a kulcsa\na csípő formájának és stabilitásának.",
           "Radi srednji gluteus, ključan za lepši oblik\ni stabilnost kuka.", "Lavora il medio gluteo, chiave per dare più forma\ne stabilità all’anca.",
           "Lucrează fesierul mijlociu, cheia pentru mai multă formă\nși stabilitate a șoldului.", "Trabalha o glúteo médio, chave pra dar mais forma\ne estabilidade ao quadril.",
           "Orta kalça kasını çalıştırır; kalçaya daha fazla şekil\nve denge kazandırmanın anahtarı.")))
def exo(n, d):
    zs, t = [], {}
    (rt, ht, tt) = d["titre"]
    C(zs, t, n, "titre", "anton", ht, rt, tt)
    # ses titres sous son rond numéroté (x 430-570) : une capitale accentuée qui tomberait dessous → titre réduit à 80 %
    # (sa ligne de base gardée, son haut descend sous le rond)
    zt = next(z for z in zs if z["id"] == "titre")
    for l, tx in tt.items():
        w = largeur("anton", tx, etire=zt.get("etire", 1.0)) * zt["tailles"][l] / 100; x = 540 - w / 2
        for ch in tx:
            cw = largeur("anton", ch, etire=zt.get("etire", 1.0)) * zt["tailles"][l] / 100
            if ch in "ÁÉÍÓÖŐÚÜŰÀÈÌÒÙÂÊÎÔÃÕŠŽČĆĂĞİ" and x + cw > 425 and x < 575:
                zt["tailles"][l] = round(zt["tailles"][l] * 0.8, 1); INFO.append(f"{n}/titre {l} réduit sous le rond"); break
            x += cw
    # son titre : effacé d'un bloc sur son papier, de sous son rond jusqu'à sa vague violette (gardée), puis au masque de
    # son rouge sous la vague (le lissage y tirait le violet de la vague)
    a = arr(n); bt = bandes(n, rt, 1, pred=RG)[0]; t_, b_, x0_, x1_ = bt[0], bt[1], bt[2], bt[3]
    reg = a[t_:b_ + 20, x0_:x1_]
    vio = (reg[..., 2] - reg[..., 1] > 30) & (reg[..., 0] - reg[..., 1] > 30) & (reg[..., 2] > 140)
    rows = np.nonzero(vio.sum(1) > 3)[0]
    bas = min(b_ + 6, t_ + int(rows[0]) - 2) if len(rows) else b_ + 6
    col = a[t_ - 40:t_, 440:560]; rr = np.nonzero(RG(col).any(1))[0]
    haut = max(t_ - 6, t_ - 40 + int(rr.max()) + 3) if len(rr) else t_ - 6
    bx = [int(x0_) - 6, int(haut), int(x1_ - x0_) + 12, int(bas - haut)]
    pap = np.median(a[haut - 3:haut, bx[0]:bx[0] + bx[2]].reshape(-1, 3), 0)
    zs[:] = [z for z in zs if not z["id"].startswith("titre_e")]
    zt = next(z for z in zs if z["id"] == "titre")
    for k_ in ("masque", "lisse", "fond"): zt.pop(k_, None)
    zt["masque"] = zt["couleur"]; zt["efface"] = [bx[0], bas - 2, bx[2], int(b_ + 6 - bas + 2)] if bas < b_ + 6 else [0, 0, 2, 2]
    zs.insert(0, {"id": "titre_fond", "type": "efface", "fond": hexa(pap), "box": bx})
    y0, y1 = d["pil"]
    C(zs, t, n, "maison", "anton", "AT HOME", (100, y0, 540, y1), MAISON, pred=BL)
    C(zs, t, n, "salle", "anton", "AT THE GYM", (560, y0, 1040, y1), SALLE, pred=BL)
    # ses pastilles : leur rouge a un dégradé (un `fond` uni y laissait une bande claire, le lissage ses lettres)
    for id_ in ("maison", "salle"):
        zp = next(z for z in zs if z["id"] == id_); e_ = zp.get("efface") or zp["box"]
        for k_ in ("masque", "lisse", "fond"): zp.pop(k_, None)
        a = arr(n); bp = bandes(n, (100, y0, 540, y1) if id_ == "maison" else (560, y0, 1040, y1), 1, pred=BL)[0]
        # lissées rangée par rangée entre les deux bords de leur cadre (son rouge à gauche et à droite de ses lettres) :
        # son dégradé gardé, sans reprendre ni ses lettres ni le bord clair de sa pastille
        zp["lisse"] = "rangees"; zp["efface"] = [int(bp[2]) - 10, int(bp[0]) - 7, int(bp[3] - bp[2]) + 20, int(bp[1] - bp[0]) + 14]
        zs[:] = [z for z in zs if not z["id"].startswith(id_ + "_e")]
    for i, (r, h, tx) in enumerate(d["puces"]):
        Z(zs, t, n, f"p{i}", "sansDemi", h, r, tx, xmax=r[2] - 4)
    for nom, tr in (("cle", CLE), ("conseil", CONSEIL)):
        rt_, rb, hb, tb = d[nom]
        Z(zs, t, n, nom, "anton", {"cle": "KEY", "conseil": "TIP"}[nom], rt_, tr, xmax=rb[2])
        Z(zs, t, n, nom + "_t", "sansDemi", hb, rb, tb, xmax=rb[2])
    rt_, rb, hb, tb = d["pq"]
    Z(zs, t, n, "pq", "anton", "WHY THIS EXERCISE?", rt_, POURQUOI, xmax=rb[2])
    Z(zs, t, n, "pq_t", "sansDemi", hb, rb, tb, xmax=rb[2])
    S[n] = {"zones": zs, "t": t}
for n, d in EX.items(): exo(n, d)
exec(open("outils/fg023-calyra.py").read())
ordre = [1, 2, 3, 7, 4, 5, 6]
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
 "id": "fg-023", "format": "remake",
 "source": {"url": URL, "vues": m.get("vues", 4898), "publie_le": m.get("publie_le", ""), "accroche": "“WHY AREN'T MY GLUTES ROUND?” · 5 exercises, at home or at the gym"},
 "titre": M("why aren't my glutes round? 5 exercises to fix it", "miért nem kerek a fenekem? 5 gyakorlat", "zašto mi gluteusi nisu okrugli? 5 vežbi", "perché i miei glutei non sono tondi? 5 esercizi",
            "de ce nu am fesieri rotunzi? 5 exerciții", "por que o bumbum fica reto? 5 exercícios", "kalçam neden yuvarlak değil? 5 egzersiz"),
 "legendes": M("at home or at the gym, all 5 have a version for you 🤍\n\n#gluteworkout #glutes #booty #gymgirl #workoutplan",
               "otthon vagy edzőteremben, mind az 5-nek van verziója 🤍\n\n#farizom #fenékedzés #edzésterv #fitness #fitlány",
               "kod kuće ili u teretani, svih 5 ima verziju za tebe 🤍\n\n#gluteus #treningzadupe #planteninga #fitness #fitgirl",
               "a casa o in palestra, tutti e 5 hanno la tua versione 🤍\n\n#glutei #allenamentoglutei #schedaallenamento #fitness #gymgirl",
               "acasă sau la sală, toate 5 au o variantă pentru tine 🤍\n\n#fesieri #antrenamentfesieri #planantrenament #fitness #gymgirl",
               "em casa ou na academia, os 5 têm uma versão pra você 🤍\n\n#gluteos #treinodegluteo #treino #fitness #treinofeminino",
               "evde ya da salonda, 5'inin de sana uygun bir versiyonu var 🤍\n\n#kalça #kalçaantrenmanı #antrenmanplanı #fitness #gymgirl"),
 "musique": {"titre": mus.get("titre", ""), "url": f"https://www.tiktok.com/music/son-{mus['id']}" if mus.get("id") else ""},
 "notes": "Son post « WHY AREN'T MY GLUTES ROUND? » : sa couverture aux deux silhouettes et ses cinq exercices (à la maison et à la salle, sa clé, son conseil, pourquoi), sur son papier rose pâle. Ses slides en 4:5 mises en 9:16 sans IA (`npm run reprendre -- 7705043291917618462 --etendre`) ; ses textes relevés sur son rouge seul (outils/fg023.py), effacés sur son papier ou dans ses pastilles, réécrits en Anton (étiré à sa chasse, zone par zone) et Inter 600. Sa slide Gymeo (sa dernière) devient la slide Calyra en 4e sur 7 : la vraie capture posée à l'angle de son téléphone, son titre et ses deux paragraphes réécrits sur les repas (témoignage « I use the Calyra app »), sa citation en Playfair italique, ses six rubriques et sa bulle réécrites.",
 "images": {img(n): {"source": "@fitgirlglowup", "url": URL, "slide": n} for n in ordre},
 "slides": slides,
}
json.dump(post, open("posts/fg-023.json", "w"), ensure_ascii=False, indent=1, default=lambda o: o.item())
print("fg-023 écrit :", len(slides), "slides")
