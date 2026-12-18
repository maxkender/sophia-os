# ri-004 : « Want to glow up? » selfcare (415 k, 7511814251967745302).
# Ses slides 4 à 7 sont des infographies d'autres sites (@balancedwithamber,
# Flaffees.com, une « Sunday routine » au petit texte) : retirées du remake
# (AGENT.md, « Faire un remake » 5).
from commun import *

P = "7511814251967745302"
S = f"images/source/{P}"
PHOTO = "images/banque/saumon-pommes-asperges.jpg"
NB = "\u00a0"


def soude(t):
    """Traductions : le tiret collé au premier mot, les deux derniers mots ensemble (jamais un mot seul)."""
    t = t.replace("- ", "-" + NB, 1)
    i = t.rfind(" ")
    j = t.rfind(" ", 0, i)
    # Seulement si les deux derniers mots tiennent ensemble sur une ligne.
    return t if i < 0 or len(t) - j > 15 else t[:i] + NB + t[i + 1:]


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

ZONE = [20, 420, 1040, 1310]
# id, taille, pas, base (sa première ligne), cx, largeur, min, max
CASES = [
    ("g1", 49.1, 56, 470, 292, 490, 420, 590),
    ("g2", 46.0, 53, 645, 272, 490, 598, 800),
    ("g3", 50.7, 57, 876, 281, 490, 815, 1000),
    ("g4", 47.2, 54, 1082, 274, 490, 1025, 1215),
    ("g5", 49.6, 55, 1285, 297, 490, 1232, 1385),
    ("g6", 48.0, 55, 1448, 302, 530, 1400, 1580),
    ("g7", 50.9, 59, 1650, 300, 490, 1598, 1728),
    ("d1", 56.3, 64, 475, 778, 470, 420, 600),
    ("d2", 46.7, 53, 671, 783, 470, 615, 800),
    ("d3", 61.2, 66, 913, 780, 470, 840, 1010),
    ("d4", 43.3, 50.5, 1066, 782, 470, 1025, 1215),
    ("d5", 47.1, 52, 1280, 793, 470, 1232, 1385),
    ("d6", 50.6, 55, 1494, 790, 470, 1400, 1580),
    ("d7", 51.3, 59, 1649, 794, 470, 1598, 1728),
]
LISTE = {
    "en": ["- Create an evening\nroutine", "-Do what you love\nmost for 1-2 hours a\nday", "- Make yourself a\nhealthy breakfast",
           "- Go for a walk if you\nare too stressed", "- Drink much water", "- Listen to music while\nyou clean or study",
           "- Workout if you feel\nmotivated", "- find a relaxing\nhobby", "- shower after a long\nday", "- Do a to do list",
           "- go to sleep and wake\nup at the same time\nevery day", "- make a new playlist", "- Clean your room",
           "- Spend time with\nfriends"],
    "hu": ["- Legyen esti rutinod", "- Napi 1-2 órát csinálj olyat, amit a legjobban szeretsz", "- Készíts magadnak egészséges reggelit",
           "- Sétálj egyet, ha túl stresszes vagy", "- Igyál sok vizet", "- Hallgass zenét takarítás vagy tanulás közben",
           "- Eddz, ha motivált vagy", "- keress egy pihentető hobbit", "- zuhanyozz le egy hosszú nap után", "- Írj teendőlistát",
           "- feküdj le és kelj fel\nnaponta ugyanakkor", "- készíts új\nlejátszási listát", "- Takarítsd ki a szobád",
           "- Tölts időt a barátaiddal"],
    "tr": ["- Bir akşam rutini oluştur", "- Günde 1-2 saat en sevdiğin şeyi yap", "- Kendine sağlıklı bir kahvaltı hazırla",
           "- Çok stresliysen yürüyüşe çık", "- Bol su iç", "- Temizlik yaparken ya da ders çalışırken müzik dinle",
           "- Hevesliysen\nspor yap", "- rahatlatıcı bir hobi bul", "- uzun bir günün ardından duş al", "- Yapılacaklar listesi yap",
           "- her gün aynı saatte uyu ve uyan", "- yeni bir çalma listesi yap", "- Odanı topla",
           "- Arkadaşlarınla vakit geçir"],
    "sr": ["- Napravi večernju rutinu", "- Radi ono što najviše voliš 1-2 sata dnevno", "- Napravi sebi zdrav doručak",
           "- Prošetaj ako si previše pod stresom", "- Pij mnogo vode", "- Slušaj muziku dok čistiš ili učiš",
           "- Vežbaj ako se osećaš motivisano", "- nađi hobi koji te opušta", "- istuširaj se posle dugog dana", "- Napravi listu obaveza",
           "- idi na spavanje i budi se u isto vreme svaki dan", "- napravi novu plejlistu", "- Očisti svoju sobu",
           "- Provedi vreme\nsa prijateljima"],
    "it": ["- Crea una routine serale", "- Fai ciò che ami di più per 1-2 ore al giorno", "- Preparati una colazione sana",
           "- Fai una passeggiata se sei troppo stressata", "- Bevi tanta acqua", "- Ascolta musica mentre pulisci o studi",
           "- Allenati se ti senti motivata", "- trova un hobby\nche ti rilassa", "- fai una doccia dopo una lunga giornata", "- Fai una\nto do list",
           "- vai a dormire e svegliati alla stessa ora ogni giorno", "- crea una nuova playlist", "- Pulisci la tua camera",
           "- Passa del tempo con le amiche"],
    "pt-BR": ["- Crie uma rotina noturna", "- Faça o que você mais ama por 1-2 horas por dia", "- Prepare um café da manhã saudável",
              "- Faça uma caminhada se estiver estressada", "- Beba bastante água", "- Ouça música enquanto limpa ou estuda",
              "- Treine quando\nestiver motivada", "- encontre um hobby relaxante", "- tome um banho depois de um dia longo", "- Faça uma lista de tarefas",
              "- durma e acorde no mesmo horário todo dia", "- faça uma nova playlist", "- Arrume seu quarto",
              "- Passe tempo com as amigas"],
    "pl": ["- Stwórz wieczorną rutynę", "- Rób to, co kochasz,\n1-2 godziny dziennie", "- Zrób sobie\nzdrowe śniadanie",
           "- Idź na spacer, gdy jesteś zestresowana", "- Pij dużo wody", "- Słuchaj muzyki podczas sprzątania lub nauki",
           "- Ćwicz, gdy masz motywację", "- znajdź hobby,\nktóre relaksuje", "- weź prysznic po długim dniu", "- Zrób listę zadań",
           "- chodź spać i wstawaj codziennie o tej samej porze", "- zrób nową playlistę", "- Posprzątaj pokój",
           "- Spędzaj czas z przyjaciółmi"],
}
TITRE = {"en": "Selfcare checklist", "hu": "Énidő lista", "tr": "Öz bakım listesi", "sr": "Lista brige o sebi",
         "it": "Checklist self care", "pt-BR": "Checklist de autocuidado", "pl": "Lista dbania o siebie"}

blocs = [bloc("titre", 66, 72, 253, [60, 195, 960, 72], 185, 275, largeur=960)]
blocs += [bloc(i, t, p, b, ZONE, mn, mx, largeur=lg, cx=cx) for (i, t, p, b, cx, lg, mn, mx) in CASES]
liste = {"image": f"{S}/3.jpg", "effacer": [[370, 146, 340, 42]], "blocs": blocs}
for l in LANGUES:
    d = {"titre": TITRE[l]}
    for k, (i, *_r) in enumerate(CASES):
        d[i] = LISTE[l][k] if l == "en" else soude(LISTE[l][k])
    liste[l] = d

calyra = slide_calyra(PHOTO, [100, 150, 1000, 1120])
slides = [couverture, slide_checklist(f"{S}/2.jpg", 461), liste, calyra, slide_checklist(f"{S}/8.jpg", 458)]

post = {
    "id": "ri-004",
    "format": "remake",
    "source": {"url": f"https://www.tiktok.com/@ririlvrx/photo/{P}", "vues": 414500, "publie_le": "2025-06-03",
               "accroche": "Want to glow up?"},
    "titre": {l: couverture[l]["titre"].replace("\n", " ") for l in LANGUES},
    "legendes": {
        "en": "self care glow up checklist 🫧 #glowup #glowuptips #selfcare #selfcarechecklist #fyp",
        "hu": "énidő glow up lista 🫧 #glowup #énidő #selfcare #tippek #fyp",
        "tr": "öz bakım glow up listesi 🫧 #glowup #özbakım #selfcare #ipuçları #keşfet",
        "sr": "glow up lista brige o sebi 🫧 #glowup #brigaosebi #selfcare #saveti #fyp",
        "it": "checklist self care per il glow up 🫧 #glowup #selfcare #benessere #consigli #perte",
        "pt-BR": "checklist de autocuidado pro glow up 🫧 #glowup #autocuidado #selfcare #dicas #fyp",
        "pl": "lista dbania o siebie na glow up 🫧 #glowup #selfcare #dbanieosiebie #porady #dlaciebie",
    },
    "musique": {"titre": "good days", "url": "https://www.tiktok.com/music/good-days-7327834087098845984"},
    "notes": "Routine du 17/12. Son « Want to glow up? » (415 k, selfcare) : sa couverture, sa checklist iOS (cheveux, corps, peau cochés, traduite), sa « Selfcare checklist » (ses 14 conseils en deux colonnes, réécrits case par case à SA taille), LA slide Calyra (angle du label), sa checklist (selfcare cochée). Ses slides 4 à 7, infographies d'autres sites (@balancedwithamber, Flaffees.com, une « Sunday routine »), retirées. Son pseudo effacé.",
    "images": images_de(P, [1, 2, 3, 8], PHOTO, "c6bb7097-8bf2-4b2f-8901-d81de49f8bbc", "saumon, pommes de terre et asperges"),
    "slides": slides,
}
ecrire(post)
