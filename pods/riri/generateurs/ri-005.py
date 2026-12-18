# ri-005 : « Want to glow up? » cheveux, ses conseils (338 k, 7541781971005934871).
# Sa slide 10 est une infographie d'un autre site (« Fast Hair Growth Weekly
# Routine », au petit texte) : retirée du remake (AGENT.md, « Faire un remake » 5).
from commun import *

P = "7541781971005934871"
S = f"images/source/{P}"
PHOTO = "images/banque/saumon-salade-pommes.jpg"
PSEUDO_GRAND = [290, 146, 500, 58]  # son pseudo plus grand sur ce post
PSEUDO_MOYEN = [350, 146, 380, 46]
LL = LANGUES


def par(d):
    """d : {id: {langue: texte}} → {langue: {id: texte}}"""
    return {l: {i: d[i][l] for i in d} for l in LL}


couverture = textes({"image": f"{S}/1.jpg", "effacer": [[365, 772, 350, 44]], "blocs": [
    bloc("titre", 77, 85, 891, [60, 826, 960, 98], 600, 1300, ancre="bas", largeur=980)]}, {
    "en": {"titre": "Want to glow up?"},
    "hu": {"titre": "Glow upra vágysz?"},
    "tr": {"titre": "Glow up olmak\nmı istiyorsun?"},
    "sr": {"titre": "Želiš glow up?"},
    "it": {"titre": "Vuoi fare glow up?"},
    "pt-BR": {"titre": "Quer dar um\nglow up?"},
    "pl": {"titre": "Chcesz glow up?"},
})

# ——— 2. Sa checklist iOS en capitales, la flèche rose recollée au bout de son premier item ———
CK = {
    "en": "HAIR\nMAKEUP\nBODY\nEVERYTHING SHOWER\nFOOD\nFACE\nTEETH\nNAILS\nMINDSET\nJEWELLERY",
    "hu": "HAJ\nSMINK\nTEST\nZUHANYRUTIN\nÉTEL\nARC\nFOGAK\nKÖRMÖK\nGONDOLKODÁSMÓD\nÉKSZEREK",
    "tr": "SAÇ\nMAKYAJ\nVÜCUT\nDUŞ RUTİNİ\nYEMEK\nYÜZ\nDİŞLER\nTIRNAKLAR\nZİHNİYET\nTAKILAR",
    "sr": "KOSA\nŠMINKA\nTELO\nRUTINA TUŠIRANJA\nHRANA\nLICE\nZUBI\nNOKTI\nNAČIN RAZMIŠLJANJA\nNAKIT",
    "it": "CAPELLI\nTRUCCO\nCORPO\nROUTINE DOCCIA\nCIBO\nVISO\nDENTI\nUNGHIE\nMINDSET\nGIOIELLI",
    "pt-BR": "CABELO\nMAQUIAGEM\nCORPO\nROTINA DE BANHO\nCOMIDA\nROSTO\nDENTES\nUNHAS\nMENTALIDADE\nJOIAS",
    "pl": "WŁOSY\nMAKIJAŻ\nCIAŁO\nRYTUAŁ POD PRYSZNICEM\nJEDZENIE\nTWARZ\nZĘBY\nPAZNOKCIE\nNASTAWIENIE\nBIŻUTERIA",
}
checklist = textes({"image": f"{S}/2.jpg", "sans_pseudo": True, "effacer": [[295, 505, 100, 80]],
                    "coller": {"src": [300, 512, 90, 66], "apres": "liste", "ecart": 33},
                    "blocs": [bloc("liste", 45, 93.8, 561, [160, 505, 640, 930], 500, 1440, largeur=700, cx=168,
                                   couleur="#ebebeb", police="inter", aligne="gauche")]},
                   {l: {"liste": CK[l]} for l in LL})

# ——— 3. Right way to dry your hair ———
s3 = {"image": f"{S}/3.jpg", "effacer": [PSEUDO_GRAND], "blocs": [
    bloc("titre", 81, 86, 274, [100, 206, 880, 185], 200, 470, largeur=900),
    bloc("liste", 66, 72.6, 583, [180, 525, 880, 870], 520, 1840, largeur=720, cx=199, aligne="gauche")]}
textes(s3, par({
    "titre": {
        "en": "Right way to dry\nyour hair", "hu": "A haj helyes\nszárítása", "tr": "Saçını doğru\nkurutmanın yolu",
        "sr": "Pravi način da\nosušiš kosu", "it": "Il modo giusto per\nasciugare i capelli",
        "pt-BR": "O jeito certo de\nsecar o cabelo", "pl": "Jak dobrze\nsuszyć włosy"},
    "liste": {
        "en": "1. Squeeze out excess\nwater\n\n2. Use microfibre\ntowel or a t-shirt\n\n3. Wrap the towel or t-\nshirt around for 10-15\nminutes\n\n4. Do not rub your\nhair with the towel",
        "hu": "1. Nyomd ki a felesleges vizet\n\n2. Használj mikroszálas törölközőt vagy pólót\n\n3. Tekerd a törölközőt vagy a pólót a hajadra 10-15 percre\n\n4. Ne dörzsöld a hajad a törölközővel",
        "tr": "1. Fazla suyu sık\n\n2. Mikrofiber havlu ya da tişört kullan\n\n3. Havluyu ya da tişörtü 10-15 dakika saçına sar\n\n4. Saçını havluyla ovalama",
        "sr": "1. Iscedi višak vode\n\n2. Koristi peškir od mikrovlakana ili majicu\n\n3. Umotaj kosu u peškir ili majicu na 10-15 minuta\n\n4. Ne trljaj kosu peškirom",
        "it": "1. Strizza l’acqua in eccesso\n\n2. Usa un asciugamano in microfibra o una t-shirt\n\n3. Avvolgi i capelli nell’asciugamano o nella t-shirt per 10-15 minuti\n\n4. Non sfregare i capelli\ncon l’asciugamano",
        "pt-BR": "1. Tire o excesso de água\n\n2. Use uma toalha de microfibra ou uma camiseta\n\n3. Enrole o cabelo na toalha ou na camiseta por 10-15 minutos\n\n4. Não esfregue o cabelo com a toalha",
        "pl": "1. Odciśnij nadmiar wody\n\n2. Użyj ręcznika z mikrofibry lub koszulki\n\n3. Owiń włosy ręcznikiem lub koszulką na 10-15 minut\n\n4. Nie trzyj włosów ręcznikiem"},
}))

# ——— 4. Brushes for every hair type : ses étiquettes, deux à cheval sur le bas gris de ses photos ———
s4 = {"image": f"{S}/4.jpg", "effacer": [PSEUDO_GRAND],
      "peindre": [[520, 700, 520, 90, "#fefefe"], [634, 700, 291, 56, "#f2f2f2"],
                  [70, 1140, 380, 62, "#fefefe"], [108, 1140, 296, 22, "#f1f1f1"]],
      "blocs": [
          bloc("titre", 79, 86, 288, [150, 215, 780, 185], 205, 440, largeur=900),
          bloc("e1", 61, 64, 743, [60, 690, 400, 82], 686, 775, cx=237, largeur=470),
          bloc("e2", 63, 66, 760, None, 700, 790, cx=756, largeur=500),
          bloc("e3", 60, 64, 1191, None, 1140, 1210, cx=268, largeur=420),
          bloc("e4", 60, 63, 1223, [560, 1170, 460, 140], 1168, 1310, cx=782, largeur=440),
          bloc("e5", 68, 72, 1713, [100, 1650, 400, 75], 1620, 1760, cx=300, largeur=480)]}
for b in s4["blocs"]:
    if b["zone"] is None:
        del b["zone"]
textes(s4, par({
    "titre": {"en": "Brushes for every\nhair type", "hu": "Kefék minden\nhajtípusra", "tr": "Her saç tipine\nuygun fırçalar",
              "sr": "Četke za svaki\ntip kose", "it": "Spazzole per ogni\ntipo di capelli", "pt-BR": "Escovas para cada\ntipo de cabelo",
              "pl": "Szczotki do każdego\nrodzaju włosów"},
    "e1": {"en": "Curly hair", "hu": "Göndör haj", "tr": "Kıvırcık saç", "sr": "Kovrdžava kosa", "it": "Capelli ricci",
           "pt-BR": "Cabelo cacheado", "pl": "Kręcone włosy"},
    "e2": {"en": "Thinning hair", "hu": "Ritkuló haj", "tr": "Seyrelen saç", "sr": "Proređena kosa", "it": "Capelli diradati",
           "pt-BR": "Cabelo ralo", "pl": "Rzadkie włosy"},
    "e3": {"en": "Fine hair", "hu": "Vékony haj", "tr": "İnce saç", "sr": "Tanka kosa", "it": "Capelli fini",
           "pt-BR": "Cabelo fino", "pl": "Cienkie włosy"},
    "e4": {"en": "Long hair /\nstraight hair", "hu": "Hosszú haj /\negyenes haj", "tr": "Uzun saç /\ndüz saç",
           "sr": "Duga kosa /\nravna kosa", "it": "Capelli lunghi /\ncapelli lisci", "pt-BR": "Cabelo longo /\ncabelo liso",
           "pl": "Długie włosy /\nproste włosy"},
    "e5": {"en": "Thick hair", "hu": "Dús haj", "tr": "Gür saç", "sr": "Gusta kosa", "it": "Capelli folti",
           "pt-BR": "Cabelo grosso", "pl": "Gęste włosy"},
}))

# ——— 5. Hot water / Cold water ———
s5 = {"image": f"{S}/5.jpg", "effacer": [[300, 146, 480, 56]], "blocs": [
    bloc("t1", 69, 70, 377, [60, 318, 440, 72], 300, 400, cx=273, largeur=460),
    bloc("t2", 69, 70, 379, [580, 320, 440, 72], 300, 400, cx=805, largeur=460),
    bloc("g1", 60, 64.5, 514, [40, 462, 480, 840], 462, 725, cx=266, largeur=400),
    bloc("g2", 60, 64.5, 837, [40, 462, 480, 840], 780, 855, cx=266, largeur=400),
    bloc("g3", 60, 64.5, 966, [40, 462, 480, 840], 910, 1112, cx=266, largeur=400),
    bloc("g4", 60, 64.5, 1225, [40, 462, 480, 840], 1170, 1305, cx=266, largeur=400),
    bloc("d1", 55, 60.6, 514, [560, 462, 500, 790], 462, 660, cx=817, largeur=400),
    bloc("d2", 55, 60.6, 756, [560, 462, 500, 790], 700, 835, cx=817, largeur=400),
    bloc("d3", 55, 60.6, 938, [560, 462, 500, 790], 885, 1075, cx=817, largeur=400),
    bloc("d4", 55, 60.6, 1180, [560, 462, 500, 790], 1120, 1260, cx=817, largeur=400),
    bloc("p", 45, 48.8, 1410, [240, 1365, 600, 410], 1360, 1880, cx=540, largeur=480)]}
textes(s5, par({
    "t1": {"en": "Hot water", "hu": "Meleg víz", "tr": "Sıcak su", "sr": "Topla voda", "it": "Acqua calda", "pt-BR": "Água quente", "pl": "Gorąca woda"},
    "t2": {"en": "Cold water", "hu": "Hideg víz", "tr": "Soğuk su", "sr": "Hladna voda", "it": "Acqua fredda", "pt-BR": "Água fria", "pl": "Zimna woda"},
    "g1": {"en": "Removes\ndirt,\noil and\nbuild up", "hu": "Lemossa a koszt, zsírt és lerakódást",
           "tr": "Kiri, yağı ve birikintiyi temizler", "sr": "Uklanja prljavštinu, masnoću i naslage",
           "it": "Elimina sporco, sebo e residui", "pt-BR": "Remove sujeira, oleosidade e resíduos", "pl": "Usuwa brud, sebum i osad"},
    "g2": {"en": "Causes frizz", "hu": "Szöszösít", "tr": "Kabartır", "sr": "Stvara frizz",
           "it": "Crea crespo", "pt-BR": "Causa frizz", "pl": "Puszy włosy"},
    "g3": {"en": "Makes hair\ncolour fade\nfaster", "hu": "Gyorsabban fakul tőle a hajszín",
           "tr": "Saç rengi daha hızlı solar", "sr": "Boja kose brže bledi", "it": "Il colore sbiadisce più in fretta",
           "pt-BR": "Desbota a cor\nmais rápido", "pl": "Kolor włosów szybciej blaknie"},
    "g4": {"en": "Dry and\nbrittle hair", "hu": "Száraz, töredezett haj", "tr": "Kuru ve kırılgan saç", "sr": "Suva i lomljiva kosa",
           "it": "Capelli secchi e fragili", "pt-BR": "Cabelo seco e quebradiço", "pl": "Suche i łamliwe włosy"},
    "d1": {"en": "Seals the\nmoisture in\nyour hair", "hu": "Bezárja a nedvességet a hajba", "tr": "Nemi saçının içinde tutar",
           "sr": "Zadržava vlagu u kosi", "it": "Sigilla l’idratazione nei capelli", "pt-BR": "Sela a hidratação no cabelo",
           "pl": "Zamyka wilgoć we włosach"},
    "d2": {"en": "Increases\nshine", "hu": "Fényesebb lesz", "tr": "Parlaklığı artırır", "sr": "Pojačava sjaj",
           "it": "Aumenta la lucentezza", "pt-BR": "Aumenta o brilho", "pl": "Dodaje blasku"},
    "d3": {"en": "Hair looks\nflat and less\nbouncy", "hu": "A haj lapos és kevésbé dús", "tr": "Saç düz ve daha az hacimli görünür",
           "sr": "Kosa izgleda ravno i bez volumena", "it": "Capelli piatti e meno voluminosi", "pt-BR": "Cabelo fica sem volume e sem balanço",
           "pl": "Włosy są płaskie i mniej sprężyste"},
    "d4": {"en": "Smooth\nhair", "hu": "Sima haj", "tr": "Pürüzsüz saç", "sr": "Glatka kosa", "it": "Capelli morbidi",
           "pt-BR": "Cabelo macio", "pl": "Gładkie włosy"},
    "p": {"en": "Wash your hair with\nwarm water to\nremove product build\nup and dirt. But at the\nend, rinse with cool\nwater to add shine,\nseal in moisture, and\nprevent frizz",
          "hu": "Mosd a hajad langyos vízzel, hogy eltávolítsd a termékmaradékot és a koszt. A végén öblítsd le hideg vízzel: fényesebb lesz, bezárja a nedvességet és megelőzi a szöszösödést",
          "tr": "Ürün birikintisini ve kiri gidermek için saçını ılık suyla yıka. Sonunda soğuk suyla durula: parlaklık katar, nemi hapseder ve kabarmayı önler",
          "sr": "Operi kosu mlakom vodom da skineš ostatke proizvoda i prljavštinu. Na kraju je isperi hladnom vodom: dodaje sjaj, zadržava vlagu i sprečava neposlušnu kosu",
          "it": "Lava i capelli con acqua tiepida per eliminare residui di prodotto e sporco. Alla fine, risciacqua con acqua fresca per dare lucentezza, sigillare l’idratazione ed evitare il crespo",
          "pt-BR": "Lave o cabelo com água morna para tirar resíduos de produto e sujeira. No final, enxágue com água fria para dar brilho, selar a hidratação e evitar o frizz",
          "pl": "Myj włosy ciepłą wodą, żeby usunąć resztki kosmetyków i brud. Na koniec spłucz je chłodną wodą, żeby dodać blasku, zamknąć wilgoć i zapobiec puszeniu"},
}))

# ——— 6. How often to wash your hair ———
s6 = {"image": f"{S}/6.jpg", "effacer": [PSEUDO_GRAND], "blocs": [
    bloc("titre", 82, 89, 279, [100, 210, 880, 185], 200, 445, largeur=900),
    bloc("liste", 68, 74.47, 522, [100, 465, 880, 1280], 455, 1860, largeur=900)]}
textes(s6, par({
    "titre": {"en": "How often to wash\nyour hair", "hu": "Milyen gyakran\nmoss hajat", "tr": "Saçını ne sıklıkla\nyıkamalısın",
              "sr": "Koliko često da\nperes kosu", "it": "Ogni quanto lavare\ni capelli", "pt-BR": "Com que frequência\nlavar o cabelo",
              "pl": "Jak często\nmyć włosy"},
    "liste": {
        "en": "OILY HAIR\nEvery day\n\nDRY/DAMAGED HAIR\nEvery 5-7 days\n\nFINE/THIN HAIR\nEvery day\n\nWAVY/CURLY HAIR\nEvery 4-5 days\n\nCOILY HAIR\nOnce per week\n\nTHICK HAIR\nOnce per week",
        "hu": "ZSÍROS HAJ\nMinden nap\n\nSZÁRAZ/SÉRÜLT HAJ\n5-7 naponta\n\nVÉKONY HAJ\nMinden nap\n\nHULLÁMOS/GÖNDÖR\n4-5 naponta\n\nAFRO HAJ\nHetente egyszer\n\nDÚS HAJ\nHetente egyszer",
        "tr": "YAĞLI SAÇ\nHer gün\n\nKURU/YIPRANMIŞ SAÇ\n5-7 günde bir\n\nİNCE SAÇ\nHer gün\n\nDALGALI/KIVIRCIK\n4-5 günde bir\n\nKIVIR KIVIR SAÇ\nHaftada bir\n\nGÜR SAÇ\nHaftada bir",
        "sr": "MASNA KOSA\nSvaki dan\n\nSUVA/OŠTEĆENA KOSA\nNa 5-7 dana\n\nTANKA KOSA\nSvaki dan\n\nTALASASTA/KOVRDŽAVA\nNa 4-5 dana\n\nAFRO KOSA\nJednom nedeljno\n\nGUSTA KOSA\nJednom nedeljno",
        "it": "CAPELLI GRASSI\nOgni giorno\n\nSECCHI/DANNEGGIATI\nOgni 5-7 giorni\n\nCAPELLI FINI\nOgni giorno\n\nMOSSI/RICCI\nOgni 4-5 giorni\n\nCAPELLI AFRO\nUna volta a settimana\n\nCAPELLI FOLTI\nUna volta a settimana",
        "pt-BR": "CABELO OLEOSO\nTodo dia\n\nSECO/DANIFICADO\nA cada 5-7 dias\n\nCABELO FINO\nTodo dia\n\nONDULADO/CACHEADO\nA cada 4-5 dias\n\nCABELO CRESPO\nUma vez por semana\n\nCABELO GROSSO\nUma vez por semana",
        "pl": "TŁUSTE WŁOSY\nCodziennie\n\nSUCHE/ZNISZCZONE\nCo 5-7 dni\n\nCIENKIE WŁOSY\nCodziennie\n\nFALOWANE/KRĘCONE\nCo 4-5 dni\n\nWŁOSY AFRO\nRaz w tygodniu\n\nGĘSTE WŁOSY\nRaz w tygodniu"},
}))

# ——— 7. How to clean your hair brush ———
s7 = {"image": f"{S}/7.jpg", "effacer": [PSEUDO_GRAND], "blocs": [
    bloc("titre", 78, 87, 281, [100, 215, 880, 165], 205, 450, largeur=900),
    bloc("liste", 61, 68.25, 531, [200, 478, 860, 965], 470, 1860, largeur=640, cx=250, aligne="gauche")]}
textes(s7, par({
    "titre": {"en": "How to clean your\nhair brush", "hu": "Hogyan tisztítsd\na hajkeféd", "tr": "Saç fırçanı nasıl\ntemizlersin",
              "sr": "Kako da očistiš\nčetku za kosu", "it": "Come pulire\nla spazzola", "pt-BR": "Como limpar sua\nescova de cabelo",
              "pl": "Jak wyczyścić\nszczotkę do włosów"},
    "liste": {
        "en": "1. Use a comb to pull\nout all the hair\n\n2. Fill a bowl with\nwarm water and\nshampoo\n\n3. Swirl around the\nbrush in the water\nand keep it in the\nwater for 1-2 hours\n\n4. Keep the brush\noutside to dry",
        "hu": "1. Egy fésűvel szedd ki az összes hajszálat\n\n2. Tölts meg egy tálat meleg vízzel és samponnal\n\n3. Mozgasd meg benne a kefét, és hagyd a vízben 1-2 órán át\n\n4. Hagyd a kefét levegőn megszáradni",
        "tr": "1. Bir tarakla tüm saçları çıkar\n\n2. Bir kaseyi ılık su ve şampuanla doldur\n\n3. Fırçayı suda çalkala ve 1-2 saat suda beklet\n\n4. Fırçayı açık havada kurumaya bırak",
        "sr": "1. Češljem izvuci svu kosu\n\n2. Napuni činiju toplom vodom i šamponom\n\n3. Promućkaj četku u vodi i ostavi je u vodi 1-2 sata\n\n4. Ostavi četku napolju da se osuši",
        "it": "1. Con un pettine togli tutti i capelli\n\n2. Riempi una ciotola di acqua tiepida e shampoo\n\n3. Muovi la spazzola nell’acqua e lasciala in ammollo per 1-2 ore\n\n4. Lascia asciugare la spazzola all’aria",
        "pt-BR": "1. Use um pente para tirar todos os fios\n\n2. Encha uma tigela com água morna e shampoo\n\n3. Mexa a escova na água e deixe de molho por 1-2 horas\n\n4. Deixe a escova secar ao ar livre",
        "pl": "1. Grzebieniem usuń wszystkie włosy\n\n2. Napełnij miskę ciepłą wodą z szamponem\n\n3. Zamieszaj szczotką w wodzie i zostaw ją w niej na 1-2 godziny\n\n4. Zostaw szczotkę do wyschnięcia na powietrzu"},
}))

# ——— 8. Ses quatre conseils en zigzag ———
Z8 = [20, 245, 1050, 1565]
s8 = {"image": f"{S}/8.jpg", "effacer": [PSEUDO_MOYEN], "blocs": [
    bloc("c1", 54, 59.8, 295, Z8, 240, 945, cx=301, largeur=540),
    bloc("c2", 52, 57.2, 653, Z8, 600, 1440, cx=775, largeur=545),
    bloc("c3", 52, 55.8, 1006, Z8, 955, 1835, cx=286, largeur=510),
    bloc("c4", 52, 57.6, 1496, Z8, 1445, 1880, cx=751, largeur=510)]}
textes(s8, par({
    "c1": {"en": "1. Use a T-shirt not a\ntowel\n(Ditch rough towels.\nGently dry your hair\nwith a cotton t-shirt\nfor less frizz)",
           "hu": "1. Törölköző helyett póló\n(Hagyd a durva törölközőket. Pamutpólóval szárítsd a hajad, így kevésbé lesz szöszös)",
           "tr": "1. Havlu yerine tişört\n(Sert havluları bırak. Saçını pamuklu bir tişörtle nazikçe kurula, daha az kabarsın)",
           "sr": "1. Majica umesto peškira\n(Zaboravi grube peškire. Nežno osuši kosu pamučnom majicom da bude manje neposlušna)",
           "it": "1. Una t-shirt, non l’asciugamano\n(Basta asciugamani ruvidi. Asciuga i capelli con una t-shirt di cotone, per meno crespo)",
           "pt-BR": "1. Camiseta em vez de toalha\n(Esqueça as toalhas ásperas. Seque o cabelo com uma camiseta de algodão para ter menos frizz)",
           "pl": "1. Koszulka zamiast ręcznika\n(Odstaw szorstkie ręczniki. Delikatnie osusz włosy bawełnianą koszulką, będą mniej się puszyć)"},
    "c2": {"en": "2. Leave-in\nConditioner\n(Coat your hair with\nleave-in 10-15 min\nbefore shampooing. It\nprotects from harsh\nwater)",
           "hu": "2. Öblítés nélküli balzsam\n(Kend be a hajad 10-15 perccel samponozás előtt. Védi a kemény víztől)",
           "tr": "2. Bakım kremi\n(Şampuandan 10-15 dk önce saçına sür. Sert sudan korur)",
           "sr": "2. Regenerator bez ispiranja\n(Nanesi ga 10-15 min pre pranja. Štiti kosu od tvrde vode)",
           "it": "2. Balsamo senza risciacquo\n(Applicalo 10-15 min prima dello shampoo. Protegge dall’acqua dura)",
           "pt-BR": "2. Leave-in\n(Passe o leave-in 10-15 min antes do shampoo. Ele protege da água dura)",
           "pl": "2. Odżywka bez spłukiwania\n(Nałóż ją 10-15 min przed myciem. Chroni przed twardą wodą)"},
    "c3": {"en": "3.\nCool Shot =\nSalon Finish\n(Use the cool setting\nfor the last minute of\nblow drying.\nIt seals the cuticle\nand adds shine).",
           "hu": "3.\nHideg levegő = szalonos hatás\n(A szárítás utolsó percében használd a hideg fokozatot. Lezárja a kutikulát és fényt ad).",
           "tr": "3.\nSoğuk hava = kuaför bitişi\n(Kurutmanın son dakikasında soğuk ayarı kullan. Kütikülü kapatır ve parlaklık katar).",
           "sr": "3.\nHladan vazduh = kao iz salona\n(Poslednji minut sušenja koristi hladan vazduh. Zatvara kutikulu i daje sjaj).",
           "it": "3.\nGetto freddo = effetto salone\n(Usa l’aria fredda nell’ultimo minuto di asciugatura. Sigilla la cuticola e dà lucentezza).",
           "pt-BR": "3.\nJato frio = acabamento de salão\n(Use o ar frio no último minuto da secagem. Ele sela a cutícula e dá brilho).",
           "pl": "3.\nZimny nawiew = efekt z salonu\n(Przez ostatnią minutę suszenia używaj zimnego nawiewu. Domyka łuskę włosa i dodaje blasku)."},
    "c4": {"en": "4.Sleep on Silk\n(Silk or satin\npillowcases reduce\nfriction and protect\nyour ends. Wake up\nfrizz-free.)",
           "hu": "4. Aludj selymen\n(A selyem vagy szatén párnahuzat kíméli a hajvégeket. Szöszmentesen ébredsz.)",
           "tr": "4. İpek üzerinde uyu\n(İpek ya da saten yastık kılıfı sürtünmeyi azaltır ve uçları korur. Kabarmadan uyan.)",
           "sr": "4. Spavaj na svili\n(Jastučnice od svile ili satena smanjuju trenje i čuvaju vrhove. Budiš se bez neposlušne kose.)",
           "it": "4. Dormi sulla seta\n(Le federe di seta o raso riducono l’attrito e proteggono le punte. Ti svegli senza crespo.)",
           "pt-BR": "4. Durma na seda\n(Fronhas de seda ou cetim reduzem o atrito e protegem as pontas. Acorde sem frizz.)",
           "pl": "4. Śpij na jedwabiu\n(Poszewki z jedwabiu lub satyny zmniejszają tarcie i chronią końcówki. Budzisz się bez puszenia.)"},
}))

# ——— 9. How to grow your hair faster naturally ———
s9 = {"image": f"{S}/9.jpg", "effacer": [PSEUDO_MOYEN], "blocs": [
    bloc("titre", 74, 80, 252, [120, 192, 840, 165], 185, 520, largeur=900),
    bloc("liste", 85, 93.6, 653, [200, 585, 860, 750], 560, 1860, largeur=840, cx=222, aligne="gauche")]}
textes(s9, par({
    "titre": {"en": "How to grow your\nhair faster naturally", "hu": "Így nő gyorsabban\na hajad, természetesen",
              "tr": "Saçını doğal yoldan\ndaha hızlı uzatmak", "sr": "Kako da ti kosa\nbrže raste, prirodno",
              "it": "Far crescere i capelli\npiù in fretta, al naturale", "pt-BR": "Como fazer o cabelo\ncrescer mais rápido",
              "pl": "Jak przyspieszyć\nporost włosów"},
    "liste": {
        "en": "- Scalp massage\n- Healthy diet\n- Aloe vera\n- Rice water\n- Rosemary oil\n- Less heat\n- Silk pillowcase\n- Hydration",
        "hu": "- Fejbőrmasszázs\n- Egészséges étrend\n- Aloe vera\n- Rizsvíz\n- Rozmaringolaj\n- Kevesebb hő\n- Selyem párnahuzat\n- Hidratálás",
        "tr": "- Kafa derisi masajı\n- Sağlıklı beslenme\n- Aloe vera\n- Pirinç suyu\n- Biberiye yağı\n- Daha az ısı\n- İpek yastık kılıfı\n- Nem",
        "sr": "- Masaža kože glave\n- Zdrava ishrana\n- Aloja vera\n- Pirinčana voda\n- Ulje ruzmarina\n- Manje toplote\n- Svilena jastučnica\n- Hidratacija",
        "it": "- Massaggi alla cute\n- Dieta sana\n- Aloe vera\n- Acqua di riso\n- Olio di rosmarino\n- Meno calore\n- Federa di seta\n- Idratazione",
        "pt-BR": "- Massagem capilar\n- Dieta saudável\n- Babosa\n- Água de arroz\n- Óleo de alecrim\n- Menos calor\n- Fronha de seda\n- Hidratação",
        "pl": "- Masaż skóry głowy\n- Zdrowa dieta\n- Aloes\n- Woda ryżowa\n- Olej rozmarynowy\n- Mniej ciepła\n- Jedwab na noc\n- Nawilżenie"},
}))

calyra = slide_calyra(PHOTO, [0, 330, 756, 847])
slides = [couverture, checklist, s3, s4, s5, s6, calyra, s7, s8, s9]

post = {
    "id": "ri-005",
    "format": "remake",
    "source": {"url": f"https://www.tiktok.com/@ririlvrx/photo/{P}", "vues": 337700, "publie_le": "2025-08-23",
               "accroche": "Want to glow up?"},
    "titre": {l: couverture[l]["titre"].replace("\n", " ") for l in LL},
    "legendes": {
        "en": "hair care tips for your glow up 💆‍♀️ #glowup #glowuptips #haircare #hairtips #fyp",
        "hu": "hajápolási tippek a glow uphoz 💆‍♀️ #glowup #hajápolás #tippek #haj #fyp",
        "tr": "glow up için saç bakımı ipuçları 💆‍♀️ #glowup #saçbakımı #ipuçları #saç #keşfet",
        "sr": "saveti za negu kose za tvoj glow up 💆‍♀️ #glowup #negakose #saveti #kosa #fyp",
        "it": "consigli per i capelli per il tuo glow up 💆‍♀️ #glowup #capelli #haircare #consigli #perte",
        "pt-BR": "dicas de cuidados com o cabelo pro glow up 💆‍♀️ #glowup #cabelo #cuidadoscomocabelo #dicas #fyp",
        "pl": "porady pielęgnacji włosów na glow up 💆‍♀️ #glowup #pielęgnacjawłosów #włosy #porady #dlaciebie",
    },
    "musique": {"titre": "original sound", "url": "https://www.tiktok.com/music/original-sound-7528919621370399502"},
    "notes": "Routine du 17/12. Son « Want to glow up? » (338 k, ses conseils cheveux) : sa couverture, sa checklist iOS en capitales (traduite, sa flèche rose recollée au bout du premier item), ses slides « Right way to dry your hair », « Brushes for every hair type » (ses brosses gardées, ses étiquettes réécrites, le bas gris de deux de ses photos repeint de son gris), « Hot water / Cold water », « How often to wash your hair », LA slide Calyra (angle du label), « How to clean your hair brush », ses quatre conseils en zigzag, « How to grow your hair faster naturally ». Ses fautes de frappe corrigées (« pull out », « water and », « pillowcase »). Sa slide 10, infographie d'un autre site au petit texte, retirée. Son pseudo effacé.",
    "images": images_de(P, [1, 2, 3, 4, 5, 6, 7, 8, 9], PHOTO, "fb4c4c83-55bd-4a36-82ca-02d5ba5f9858", "saumon, riz et salade"),
    "slides": slides,
}
ecrire(souder(post))
