# ri-012 : « Want white teeth but you are broke? I got you! » (190 k, 7513433913151294742).
# Sa slide 7 (« Coconut oil pulling », innerspiritglow.in) et sa slide 8 (une
# infographie d'un autre site) retirées.
from commun import *

P = "7513433913151294742"
S = f"images/source/{P}"
PHOTO = "images/banque/tartines-oeufs.jpg"

TITRE = {
    "en": "Want white teeth but\nyou are broke?\nI got you!",
    "hu": "Fehér fogat akarsz,\nde le vagy égve?\nSegítek!",
    "tr": "Beyaz dişler istiyorsun\nama paran yok mu?\nAl sana!",
    "sr": "Želiš bele zube,\na nemaš para?\nTu sam!",
    "it": "Vuoi denti bianchi\nma sei al verde?\nCi penso io!",
    "pt-BR": "Quer dentes brancos\nmas tá sem grana?\nDeixa comigo!",
    "pl": "Chcesz białe zęby,\nale nie masz kasy?\nMam coś dla ciebie!",
}
couverture = textes({"image": f"{S}/1.jpg", "effacer": [[360, 826, 360, 46]], "blocs": [
    bloc("titre", 70, 78, 1094, [60, 876, 960, 245], 600, 1128, ancre="bas", largeur=980)]},
    {l: {"titre": TITRE[l]} for l in LANGUES})


def para(n, taille, pas, base, zone, mn, mx, largeur, t):
    return textes({"image": f"{S}/{n}.jpg", "effacer": [[360, 144, 360, 48]], "blocs": [
        bloc("texte", taille, pas, base, zone, mn, mx, largeur=largeur)]}, {l: {"texte": t[l]} for l in LANGUES})


huile = para(3, 55, 62.9, 1066, [150, 1010, 780, 640], 920, 1860, 640, {
    "en": "Coconut oil is good for\nyour teeth because of\nits antibacterial and\nanti-inflammatory\nproperties. It can\nhelp reduce plaque\nand tartar, combat\nbad breath, and even\nreduce mild tooth\ndiscoloration.",
    "hu": "A kókuszolaj jót tesz a fogaknak antibakteriális és gyulladáscsökkentő tulajdonságai miatt. Segíthet csökkenteni a lepedéket és a fogkövet, a rossz leheletet, és enyhíti a fogak elszíneződését.",
    "tr": "Hindistan cevizi yağı, antibakteriyel ve iltihap önleyici özellikleri sayesinde dişlere iyi gelir. Plak ve diş taşını azaltmaya, ağız kokusuyla mücadeleye ve hafif diş renk değişimini azaltmaya yardımcı olabilir.",
    "sr": "Kokosovo ulje je dobro za zube zbog svojih antibakterijskih i antiinflamatornih svojstava. Može da pomogne da se smanje plak i kamenac, da se suzbije loš zadah i čak ublaži blaga promena boje zuba.",
    "it": "L’olio di cocco fa bene ai denti grazie alle sue proprietà antibatteriche e antinfiammatorie. Può aiutare a ridurre placca e tartaro, combattere l’alito cattivo e persino attenuare le lievi macchie dei denti.",
    "pt-BR": "O óleo de coco faz bem para os dentes por suas propriedades antibacterianas e anti-inflamatórias. Pode ajudar a reduzir a placa e o tártaro, combater o mau hálito e até diminuir manchas leves nos dentes.",
    "pl": "Olej kokosowy jest dobry dla zębów dzięki właściwościom antybakteryjnym i przeciwzapalnym. Może pomóc zmniejszyć płytkę i kamień, walczyć z nieświeżym oddechem, a nawet rozjaśnić lekkie przebarwienia.",
})
bicarbonate = para(4, 64, 70.6, 1088, [150, 1030, 780, 440], 860, 1840, 650, {
    "en": "The fine particles can\nhelp remove stains,\nbut should not be\nused too frequently\nas they can wear\naway tooth enamel.",
    "hu": "A finom részecskék segíthetnek eltávolítani az elszíneződéseket, de ne használd túl gyakran, mert koptathatják a fogzománcot.",
    "tr": "İnce parçacıklar lekeleri çıkarmaya yardımcı olabilir ama diş minesini aşındırabilir, o yüzden çok sık kullanma.",
    "sr": "Sitne čestice mogu da pomognu da se uklone mrlje, ali ih ne treba koristiti prečesto jer mogu da istroše zubnu gleđ.",
    "it": "Le particelle fini possono aiutare a togliere le macchie, ma non vanno usate troppo spesso perché possono consumare lo smalto dei denti.",
    "pt-BR": "As partículas finas ajudam a tirar manchas, mas não devem ser usadas com muita frequência porque podem desgastar o esmalte dos dentes.",
    "pl": "Drobne cząsteczki mogą pomóc usunąć przebarwienia, ale nie używaj ich zbyt często, bo mogą ścierać szkliwo.",
})
fruits = para(5, 73, 79.7, 972, [150, 905, 780, 560], 720, 1860, 640, {
    "en": "The acid in these\nfruits can help\nremove stains, but\nshould not be used\ntoo often to avoid\ndamaging tooth\nenamel.",
    "hu": "Ezekben a gyümölcsökben lévő sav segíthet eltávolítani az elszíneződéseket, de ne használd túl gyakran, hogy ne károsítsa a fogzománcot.",
    "tr": "Bu meyvelerdeki asit lekeleri çıkarmaya yardımcı olabilir ama diş minesine zarar vermemek için sık kullanma.",
    "sr": "Kiselina u ovom voću može da pomogne da se uklone mrlje, ali je ne treba koristiti prečesto da ne bi oštetila zubnu gleđ.",
    "it": "L’acido di questa frutta può aiutare a togliere le macchie, ma non va usato troppo spesso per non danneggiare lo smalto.",
    "pt-BR": "O ácido dessas frutas pode ajudar a tirar manchas, mas não deve ser usado com muita frequência para não danificar o esmalte.",
    "pl": "Kwas w tych owocach może pomóc usunąć przebarwienia, ale nie stosuj go zbyt często, żeby nie uszkodzić szkliwa zębów.",
})
charbon = para(6, 63, 72.75, 1237, [150, 1180, 780, 375], 940, 1860, 640, {
    "en": "Some toothpastes\ncontain activated\ncharcoal, which can\nbind bacteria and\npollutants.",
    "hu": "Egyes fogkrémek aktív szenet tartalmaznak, amely megköti a baktériumokat és a szennyeződéseket.",
    "tr": "Bazı diş macunları bakterileri ve kirleticileri bağlayabilen aktif kömür içerir.",
    "sr": "Neke paste za zube sadrže aktivni ugalj, koji može da veže bakterije i nečistoće.",
    "it": "Alcuni dentifrici contengono carbone attivo, che può legare batteri e impurità.",
    "pt-BR": "Alguns cremes dentais têm carvão ativado, que pode reter bactérias e impurezas.",
    "pl": "Niektóre pasty do zębów zawierają węgiel aktywny, który wiąże bakterie i zanieczyszczenia.",
})

slides = [couverture, slide_checklist(f"{S}/2.jpg", 461), huile, bicarbonate,
          slide_calyra(PHOTO, [0, 300, 791, 886]), fruits, charbon, slide_checklist(f"{S}/9.jpg", 476)]

post = {
    "id": "ri-012",
    "format": "remake",
    "source": {"url": f"https://www.tiktok.com/@ririlvrx/photo/{P}", "vues": 189900, "publie_le": "2025-06-08",
               "accroche": "Want white teeth but you are broke? I got you!"},
    "titre": {l: TITRE[l].replace("\n", " ") for l in LANGUES},
    "legendes": {
        "en": "white teeth on a budget 🦷✨ #whiteteeth #glowup #glowuptips #selfcare #fyp",
        "hu": "fehér fogak kis pénzből 🦷✨ #fehérfogak #glowup #tippek #selfcare #fyp",
        "tr": "uygun fiyatlı beyaz dişler 🦷✨ #beyazdişler #glowup #ipuçları #özbakım #keşfet",
        "sr": "beli zubi za malo novca 🦷✨ #belizubi #glowup #saveti #selfcare #fyp",
        "it": "denti bianchi low cost 🦷✨ #dentibianchi #glowup #consigli #selfcare #perte",
        "pt-BR": "dentes brancos gastando pouco 🦷✨ #dentesbrancos #glowup #dicas #autocuidado #fyp",
        "pl": "białe zęby za małe pieniądze 🦷✨ #białezęby #glowup #porady #selfcare #dlaciebie",
    },
    "musique": {"titre": "original sound", "url": "https://www.tiktok.com/music/original-sound-7432572643414510366"},
    "notes": "Routine du 19/12. Son « Want white teeth but you are broke? I got you! » (190 k) : sa couverture (sa photo gardée, son titre réécrit), sa checklist iOS (traduite), ses quatre slides de conseils (huile de coco, bicarbonate, fruits, charbon : ses produits gardés au pixel près, ses textes traduits au plus près), LA slide Calyra au milieu (angle du label), sa checklist (dents cochées). Ses slides 7 (innerspiritglow.in) et 8 (infographie d'un autre site) retirées. Son pseudo effacé.",
    "images": images_de(P, [1, 2, 3, 4, 5, 6, 9], PHOTO, "04e435d5-063b-40f4-99a3-810193af5087", "tartines aux œufs et avocat"),
    "slides": slides,
}
ecrire(souder(post))
