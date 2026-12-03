# @the.modern.man : ce qui marche

Relevé du 02/12 (Apify, ses 60 derniers posts ; `sources/manifeste.json`).

## Le compte

- En anglais, **8,1 k abonnés**, des diaporamas pour hommes : sport, peau, visage, hormones, sommeil.
- Sa bio pousse sa communauté payante (« Join the Modern Man Community… »). Il n'a **aucune slide d'appli** : le point Calyra s'**ajoute** au milieu de ses posts.
- Ses tubes sont très au-dessus de sa taille : 485 k (caféine), 287,4 k (testostérone), 230,3 k (course), 193,4 k (acné), 148,2 k (cardio), 129,9 k (masse osseuse). Ses posts tiennent entre 87 k et 121 k ensuite.

## Le format

- **Le fond** : un papier froissé gris clair, **le même sur toutes ses slides** (écart moyen de 1 niveau sur 255 d'une slide à l'autre). C'est ce qui permet d'effacer ses textes sans tache : `npm run papier` recompose ce papier nu à partir de ses slides.
- **L'en-tête**, sur chaque slide : « IMPROVE ALL / ASPECTS » à gauche, « THEMODERNMAN » à droite (Montserrat Regular espacée, gris foncé). En pied : « @THEMODERNMAN » en gris. Le nom et le @ sont effacés ; l'en-tête est traduit, « THEMODERNMAN » devient « MEN'S GUIDE ».
- **La couverture** : un grand titre en Bebas Neue (163 px), un mot en rouge (« HOW *CARDIO* CHANGES YOUR FACE »), un sous-titre en Montserrat Bold (« (More isn't better) »), une photo en noir et blanc détourée, « slide to learn » en Arial Bold Italic blanc.
- **Le contraste** : « WRONG | RIGHT », deux photos, une légende rouge et une verte, « SLIDE FOR WHY → ».
- **Les slides de points** : un titre souligné en deux lignes (« CARDIO DONE » noir, « WRONG » rouge ou « RIGHT » vert), puis trois points : une photo détourée à gauche, à droite un intertitre (Arial Bold, rouge ou vert), un paragraphe (Arial Bold noir) et parfois « Plan: … ». Son meilleur point porte « THE BEST » souligné en rouge.
- **La fin** : une phrase en Bebas (« RUN EASY / STAY LEAN »), « (SEND THIS TO THE FRIEND WHO…) » en rouge, « FOLLOW @THEMODERNMAN FOR MORE ».

## Ce qui reste à surveiller

- **Ses photos portent des marques** : Nike (virgules sur les chaussures, les chaussettes, un chrono), Technogym (tapis). Elles sont retouchées une à une (zones `masque` avec `contour`).
- **Des visages de célébrités** sur certains posts (caféine, course) : ces posts ne se refont pas tels quels.
- **Des conseils hormonaux ou chiffrés** (testostérone, masse osseuse) : à garder seulement s'ils restent prudents, jamais en promesse médicale.

## Le point Calyra

Il n'a pas de slide d'appli : le point Calyra est **ajouté au milieu** (jamais la couverture ni la dernière), sur son papier recomposé, dans le gabarit de ses slides de points. Par exemple, dans mx-001 :
- le titre « CARDIO NEEDS / FUEL » ;
- deux points (« Enough protein », « Know your plate ») ;
- la vraie capture de l'appli, sans logo ni nom de l'appli ;
- sa flèche, reprise de sa slide 4.

Calyra est citée avec le mot « app » de la langue : « I snap my meals in the Calyra app: it estimates the calories, protein, carbs and fat from the photo. »
