# @patricia_iz1 — analyse (relevé du 01/12)

29 posts relevés (Apify, 01/12), presque tous des diaporamas en français,
publiés surtout de janvier à avril 2025, 13,2 k abonnés. Des séances de
musculation pour femmes (« Tu veux plus de conseils et un programme adapté
à tes objectifs ? »), sans aucune appli placée.

## Ce qui marche

| Post | Vues | Enreg. | Accroche (couverture) |
| --- | --- | --- | --- |
| 27/01/2025 | **754,7 k** | 41,9 k | Tu veux augmenter le volume de ton fessier à la maison ? Alors essaye ça >>> (5 exercices) |
| 23/01/2025 | **625,2 k** | 32,2 k | 4 exercices pour muscler son dos et affiner sa taille >>>>> |
| 08/01/2025 | 474,2 k | 24,2 k | (fessiers, 5 exercices) |
| 05/01/2025 | 365,2 k | 10,4 k | (pecs) |
| 09/03/2025 | 291,7 k | 16,8 k | Tu veux une taille fine avec des abdos renforcés ? Alors fait cette séance >>>> |

- Un taux d'enregistrement très haut (5,5 % sur son tube) : des séances
  qu'on garde pour la salle.
- Les familles : fessiers (à la maison ou en salle), dos et taille fine,
  abdos et taille fine, pecs, épaules, bras.

## Son gabarit

- Couverture : une photo sombre de salle de sport (la même d'un post à
  l'autre : des haltères, des miroirs), sa question en blanc au milieu, en
  texte de TikTok (TikTok Sans), puis « Alors essaye ça >>> ».
- Puis un exercice par slide : une illustration (une femme dessinée en
  tenue noire, ou en brassière bleue sur des machines) sur fond blanc, de
  taille variable (720 × 682, 1080 × 1018, 1080 × 1526…), le nom de
  l'exercice et ses répétitions ou ses séries en noir au-dessus (« Glute
  bridge unilatérale / 15 répétitions », « Tirage vertical / 4x12reps »).
- Une marque lisible sur sa couverture du 27/01 (« TECHNOGYM » sur deux
  disques de fonte) : floutée chez nous.

## L'angle de Calyra

Ses séances n'ont pas de slide d'appli : le podz ajoute une page Calyra au
milieu de la séance, dans son style (fond blanc, son texte, la vraie capture
de l'appli à la place de l'illustration) : les muscles se construisent avec
des protéines, et l'appli Calyra estime les calories et les macros de
l'assiette en une photo.

## Posts prouvés encore « à refaire » pour l'OS (08/12) : aucun ne se refait proprement

La boîte en liste 12 ; aucun ne peut partir sans doublon ni défaut. À écarter avec
`podz_ecarter('patricia', '<lien>', '<raison>')` (0986), ce que le podz ne peut pas faire lui-même :

| Post (id) | Vues | Raison |
| --- | --- | --- |
| 7456134813108473110 (épaules) | 143,5 k | déjà livré en full test pa-004 (mêmes slides, sans lien source) |
| 7456138891255500054 (biceps) | 118,7 k | déjà livré en full test pa-005 |
| 7456854864732359958 (abdos) | 46,2 k | déjà livré en full test pa-006 |
| 7465399321287068950 (pompes) | 82,1 k | déjà livré en full test pa-009 |
| 7486652887733488918 (fessiers-abdos maison) | 51,9 k | déjà livré en full test pa-010 |
| 7489049927125863702 (dos taille fine) | 16,3 k | déjà livré en full test pa-013 |
| 7457556883663047958 (quadriceps) | 10 k | déjà livré en full test pa-014 |
| 7490513643092708630 (fessiers) | 102 k | 2 exercices sur 4 seulement retouchables, sa couverture promet une séance complète |
| 7456848427104652566 (trapèzes) | 42,9 k | ses titres touchent les dessins (3 slides sur 4) |
| 7472154447410515222 (pecs) | 20 k | ses titres sont posés sur la Smith (2 slides), sa couverture = celle de pa-012 |
| 7472149457698589974 (épaules) | 13,2 k | ses textes touchent les dessins (4 slides sur 5) |
| 7464662355792678166 (taille fine) | 18 k | ses textes mordent le tapis et le dessin, le filigrane d'un autre compte |
| 7458006196591627542 (push pull legs) | 14,9 k | une infographie en anglais aux polices que l'atelier n'a pas |

## 09/12 (agent temporaire) : 3 remakes déposés

Le matin, les slides ne se téléchargeaient pas (le CDN de TikTok est fermé au
réseau). Corrigé par la PR #2881 : la veille lit les slides sur Apify. Le
guichet compte encore 15 posts prouvés à refaire (`remakes_a_faire`), et
`npm run boite` dépasse son délai (`bleo_boite_posts : statement timeout`).
Les 3 posts du jour sont donc des remakes avec leur lien source, et seulement
ses dessins dont le texte ne touche pas l'illustration :

| Remake | Son post | Gardé | Laissé |
| --- | --- | --- | --- |
| pa-021 « Séance fessiers à la barre » | 7490513643092708630 (102 k) | couverture, hip thrust, RDL | fentes bulgares, kick back |
| pa-022 « 2 exos pour finir ta séance pecs » | 7472154447410515222 (20 k) | couverture, dips, écarté poulie | 2 développés à la Smith |
| pa-023 « Séance épaules et trapèzes aux haltères » | 7456848427104652566 (43 k) | couverture, shrugs + SON oiseau (épaules du 16/02) | 3 exos trapèzes |

À retenir : sur ces couvertures, le `masque` de « Alors essaye… » doit passer
AVANT les `flou` des disques (sinon le flou étale le « A » et il en reste une
tache grise). Restent faisables : la séance épaules 7472149457698589974 n'a
plus que son « oiseau » propre (déjà pris) ; 7462854021171285250 (débat de
salles, des marques partout) et 7499249346341276950 (infographie aux polices
absentes) ne se refont pas proprement.

## 10/12 (agent temporaire) : 3 remakes de ses posts déjà passés en full test

Consigne d'Adrien (09/12) : tout refaire, sans écarter. Ses 3 premiers posts
prouvés de la boîte avaient été livrés en full test sans leur lien (pa-004,
pa-005, pa-009). Ils sont refaits en remakes, avec SON accroche et sa musique,
les mêmes slides et des pages Calyra neuves, à une autre place :
pa-024 « Meilleurs exos épaules » (143,5 k, Calyra en 4e), pa-025 « Meilleurs
exos biceps » (118,7 k, 3e), pa-026 « Tu veux des gros pecs sans matériel ? »
(82,1 k, 5e).

À retenir : dans une slide, les zones `masque`, `efface` et `flou` doivent
passer AVANT `titre` et `couverture`. Sinon le masque qui gommait l'accent de
son « É » gomme aussi le nôtre. pa-004 est parti avec « Ɛlévations frontales »
et « Ɛlévations latérales » (accent mangé). Restent dans la boîte : 51,9 k
fessiers-abdos (pa-010), 46,2 k abdos (pa-006), puis les posts de 10 k et moins.
