# @ssazem — analyse (relevé du 27/11)

80 posts relevés (Apify, 27/11), **tous des diaporamas** de 4 ou 5 slides,
presque un par jour du 3 septembre au 26 novembre 2026. 16,5 k abonnés (bio :
« 16.5k/20k »). Vues médianes : 8,9 k ; 1 post au-dessus de 100 k, 8 au-dessus
de 30 k, 38 au-dessus de 10 k. Un compte très régulier : le même gabarit, la
même légende, la même musique, et des vues qui tiennent.

## Ce qui marche

| Post | Vues | Enreg. | Sa première phrase |
| --- | --- | --- | --- |
| 22/09 | **222 k** | 3,2 % | believe in sudden positive shifts, / things can change for you at anytime. |
| 22/09 | 56,7 k | 2,4 % | what a privilege it is to have / another day to try again & again. |
| 17/10 | 38,5 k | 2,6 % | i won't tell anyone my spark is back / but there will be signs. |
| 28/09 | 37,3 k | 2,3 % | follow your soul, / it knows the way. |
| 12/09 | 34,3 k | 2,5 % | i don't care who i lose, / as long as i never lose myself again. (son autre gabarit) |
| 23/09 | 26,0 k | 2,3 % | the less you care, / the more you live. |

- **Cinq phrases de réconfort, une par slide**, sans titre ni couverture :
  « believe in sudden positive shifts », « the coolest thing in the world /
  is being yourself », « move like everything is gonna work out, / and it
  will », « seeking validation from others / is going to destroy you »,
  « you cannot always be happy, / but you can be brave », « as long as i
  try, / i am probably doing way better than i think ». Du « venting » doux :
  on se rassure, on se pardonne, on continue.
- **La photo porte le ton** : la moitié sont des acteurs dans des scènes
  calmes (Matthew McConaughey, Tom Cruise, Brad Pitt, Paul Walker, Christian
  Bale, Keanu Reeves), l'autre moitié des animaux qui ont l'air d'humains (un
  singe qui lève le pouce, un ours assis, un lion dans le vent, une vache
  devant le Cervin), des randonneurs de dos, des plages. Son tube n'a que des
  acteurs : c'est la phrase qui porte, pas la célébrité (ses posts d'animaux
  font autant : 56,7 k, 37,3 k).
- **Toujours « #fyp #venting »** et presque toujours la même musique
  (original sound - Matt, id 7638059143613434654).

## Son gabarit

- **1440 × 1440**, un cadre noir de 24 px, la photo en carte aux coins
  arrondis (rayon 34), un peu passée et grainée.
- **Times New Roman**, tout en minuscules (« i » compris), 69,7 px, lignes
  tous les 67 px : la phrase coupée en deux blocs qui se suivent sans blanc,
  le début calé à gauche, la suite calée à droite, des lignes courtes
  coupées à la main. Blanc sur une photo sombre, noir sur une claire, posé
  sur la zone calme de la photo (ciel, mur, herbe floue).
- Quelques posts sortent du gabarit (carrés de couleur sur les visages et
  italique entre guillemets ; gros texte gras en couleur ; machine à écrire
  espacée) : on ne les refait pas.

## Pour Sophia

Son public cherche à aller mieux, un jour après l'autre : « one small lesson
a day » y est chez soi. Sophia devient **une des cinq phrases** (ni la
première ni la dernière), à la place d'une des siennes, la même idée à la
première personne avec « on Sophia » dedans, et son logo sous la suite.

## Sans IA (demande d'Adrien du 27/11)

Aucune image générée : on reprend **ses** photos sans célébrité (un animal,
un paysage, un inconnu de dos), son texte effacé par une copie de texture
(`npm run compte`, du code à nous, aucun modèle), et sa phrase posée sur la
zone où était la sienne. Le manifeste liste, pour ses 40 posts les plus vus,
les slides reprenables (61 au 27/11). La banque alpha_male de l'OS reste un
dernier recours : surtout des images de voitures et de restaurants, loin de
son style.

## Relevé du 30/11 (100 posts, jusqu'au 16/08)

- Ses posts d'août (48 k, 40 k, 39 k, 34 k, 32 k…) sont dans un **autre
  gabarit** : images non carrées (1206 × 1142, 1206 × 898), Arial condensé,
  souvent des carrés de couleur sur les visages. `npm run compte` ne les prend
  pas (il attend sa carte de 1440) : on n'y reprend ni photo ni mise en page.
  Leurs phrases restent les siennes, mais il faut des photos de ses posts carrés.
- **Ce qui s'efface proprement** : son texte posé sur un fond lisse (ciel uni,
  ciel gris, brume plate, mur, flou de vitre). Sur nuages, herbe, eau,
  montagnes ou brume texturée, la copie de texture laisse des carrés : 14 essais
  écartés du 28 au 30/11 sur 24. Les photos propres de ses 40 posts carrés sont
  presque toutes prises (sz-001 à sz-003).
- `npm run compte` accepte une encre par zone (`--zone x0,y0,x1,y1,noir`) pour
  les slides où ses deux blocs n'ont pas la même couleur.
