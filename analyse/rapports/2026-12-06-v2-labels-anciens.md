# Analyse du 2026-12-06 : BLEO V2 dans les labels anciens, un jour après

*6 décembre 2026, vers 14 h. Analyste, lecture seule de la base de prod.*

**Données.**
- Plans du 6/12 : avant V2 (run 69180ded, tiré le 5/12 à 14 h) et V2 (run 756de2d7, celui que minuit a suivi).
- 7 labels anciens mixtes : smart_girl, alpha_male, alpha_male_yellow, beau_smart_girl, RH, weird_alpha, clean_study.
- Taux par type de créneau : posts mûrs publiés du 16/11 au 2/12, sans les rappels.
  - « 10 k » : un contenu qui avait déjà un passage à 10 000 vues au moins 2 jours avant le post.
  - « Langue neuve » : premier post du contenu dans la langue.
- Stock de récolte : la définition du tirage V2 (gagnants jamais postés dans la langue ÷ créneaux du label dans la langue). Ici, on ne compte que les gagnants à 10 k.

**Réserve.** Aucun post V2 n'est encore mûr : ceux du 6/12 le seront le 9/12. Les chiffres « attendus » ci-dessous sont des estimations, pas une mesure.

## En bref

1. **Oui, il y a plus de récolte dans les labels anciens.** Dans les 7 labels, le plan V2 du 6/12 donne 392 créneaux à des gagnants à 10 k, contre 174 avant. Les tests passent de 142 à 49. Les gagnants sans 10 k passent de 368 à 190 créneaux.
   - Posts à 10 k attendus pour 100 créneaux : 4,9 avant, 8,4 en V2 (+70 %).
   - La plupart des créneaux en plus vont à des 10 k **resservis dans une langue déjà servie** (58 → 220). En moyenne, ils font 7 % de posts à 10 k, contre 16 % en langue neuve (116 → 172 créneaux).
   - *Corrigé le 6/12 après-midi (§5) :* cet écart ne veut pas dire que le tirage se trompe. Ce qui reste en langue neuve dans les grosses langues, ce sont des 10 k faibles. Un fort gagnant resservi fait mieux.
2. **Quatre labels n'ont plus rien à tester : smart_girl, alpha_male, RH et weird_alpha (0 test le 6/12), et clean_study n'en a qu'un.**
   - Aucun import frais. Les 505 full tests en attente ont été archivés.
   - Ce matin, les podz ont déposé exactement leur quota de full tests : 2, 2, 2, 2, 1, 1, 1.
3. **Deux labels n'ont plus rien à tester ET presque plus de récolte : clean_study et RH.**
   - **clean_study** : 1,7 jour de stock de 10 k en moyenne, moins de 7 jours dans ses 14 langues. Il vit de gagnants sans 10 k (1,8 % à 10 k).
   - **RH** : 2 à 6 jours de stock en tr, ro, it, el, de et fr, là où sont ses créneaux. Il ressert des 10 k (35 créneaux), mais chez RH, un 10 k resservi ne fait que 3,8 %.
   - smart_girl et weird_alpha ont plus de 5 semaines de récolte : pas d'urgence.
   - alpha_male est court en de et tr (4 jours), mais chez lui un 10 k resservi fait 13,2 % : ça tient.
4. **La cause : les imports sont taris dans ces labels.** Imports valides sur 7 jours : 0 pour clean_study, RH et weird_alpha ; 1 pour alpha_male et beau_smart_girl.
   - Aucun sujet d'éclaireur ne vise un label ancien depuis 14 jours.
   - 7 comptes candidats attendent une décision (alpha_male 4 depuis le 28/11, smart_girl 2, clean_study 1).
5. **Le plan : une échelle à 4 barreaux (§4), à appliquer seulement là où la récolte manque.** Dans l'ordre :
   - des imports frais (11,4 % en test, RH 32 %) ;
   - les vieux imports (environ 3 %, deux fois un full test) ;
   - la récolte d'un label voisin (clean_study ← smart_girl) ;
   - jamais plus de full tests (0,3 %).

## 1. Ce que V2 a changé dans les labels anciens (plan du 6/12)

| Label | Créneaux avant → V2 | Tests | 10 k langue neuve | 10 k resservis | Sans 10 k | 10 k attendus pour 100 créneaux |
| --- | --- | --- | --- | --- | --- | --- |
| alpha_male | 150 → 169 | 23 → 0 | 29 → 43 | 18 → 83 | 74 → 37 | 8,5 → 13,8 |
| smart_girl | 142 → 128 | 30 → 1 | 30 → 45 | 10 → 50 | 68 → 28 | 6,0 → 9,1 |
| alpha_male_yellow | 108 → 102 | 30 → 27 | 10 → 20 | 9 → 21 | 59 → 34 | 4,1 → 5,6 |
| RH | 92 → 82 | 15 → 0 | 19 → 27 | 9 → 35 | 49 → 20 | 4,8 → 7,2 |
| beau_smart_girl | 80 → 74 | 24 → 20 | 11 → 16 | 5 → 11 | 40 → 27 | 1,7 → 5,0 |
| weird_alpha | 78 → 47 | 7 → 0 | 14 → 13 | 6 → 15 | 51 → 19 | 2,0 → 3,5 |
| clean_study | 44 → 40 | 13 → 1 | 3 → 8 | 1 → 5 | 27 → 26 | 2,5 → 5,0 |
| **7 labels** | **694 → 642** | **142 → 49** | **116 → 172** | **58 → 220** | **368 → 190** | **4,9 → 8,4** |

*Sans 10 k : gagnants sans 10 k et non-gagnants. Les rappels ne sont pas dans les colonnes.*

Pourquoi il y a moins de créneaux :
- 33 comptes ont été désactivés le 5/12 au soir (P80) ;
- l'A/B weird_alpha (P78) a ajouté alpha_male à 23 comptes weird_alpha. Une partie de leurs créneaux est donc passée à alpha_male (weird_alpha 78 → 47, alpha_male 150 → 169).

Sur les mêmes 603 comptes, P77 estimait +25 posts à 10 k par jour dans ces labels.

**Taux mesurés par type de créneau** (posts à 10 k, du 16/11 au 2/12) :

| Label | 10 k, langue neuve | 10 k resservi | Sans 10 k | Test d'import | Test de podz |
| --- | --- | --- | --- | --- | --- |
| alpha_male | 23,8 % (735) | 13,2 % (228) | 3,6 % | 14,2 % (295) | 0 % (216) |
| smart_girl | 15,2 % (495) | 6,6 % (183) | 4,2 % | 8,2 % (207) | 0,8 % (260) |
| RH | 15,1 % (352) | **3,8 % (130)** | 2,5 % | **32,1 % (28)** | 0 % (141) |
| clean_study | 14,5 % (62) | 0 sur 17 | 1,8 % | 5,0 % (20) | 0,9 % (112) |
| alpha_male_yellow | 10,4 % (297) | 3,9 % (102) | 1,8 % | 8,2 % (159) | 0 % (212) |
| beau_smart_girl | 6,3 % (272) | 4,9 % (82) | 0,8 % | 9,8 % (41) | 0,4 % (276) |
| weird_alpha | 6,1 % (164) | 4,4 % (68) | 0,9 % | 0 sur 3 | 0 % (110) |
| **7 labels** | **15,6 %** | **7,2 %** | **2,3 %** | **11,4 %** | **0,3 %** |

## 2. Les deux situations

**A. Il reste des imports à tester, mais la récolte est courte : alpha_male_yellow et beau_smart_girl.**

C'est le cas que V2 sait gérer. Les tests vont d'abord dans les langues où la récolte manque :
- alpha_male_yellow : 4 tests en de, en it et en es (4 à 6 jours de stock), aucun en tr, en ro ni en lt ;
- beau_smart_girl : 4 tests en it (2 jours de stock), 3 en el. Aucun en tr ni en nl, et c'est voulu : un 10 k trouvé dans ces langues se retrouve mal ailleurs.

Rien à changer. Il faut seulement que les imports continuent d'arriver : alpha_male_yellow en a reçu 73 valides en 7 jours, beau_smart_girl 1.

**B. Plus rien à tester, et une récolte courte : clean_study et RH, et alpha_male dans quelques langues.**

| Label | À tester aujourd'hui | Stock de 10 k (jours) | Langues courtes (moins de 7 jours) | Ce que V2 met à la place |
| --- | --- | --- | --- | --- |
| clean_study | 0 import frais ; 5 imports de 30 à 60 jours ; 2 full tests par jour | 1,7 en moyenne | toutes les 14 (es 0, tr, es-419, de et it 1, …) | des gagnants sans 10 k : 26 créneaux sur 40, à 1,8 % |
| RH | 0 import frais ; 52 de plus de 60 jours ; 1 full test par jour (frein qualité) | 12,4 en moyenne | tr 2, ro 3, it 4, el 5, de 6, fr 6 | 35 créneaux de 10 k resservis, à 3,8 % (it : 5 sur 6, bg : 4 sur 4) |
| alpha_male | 4 imports de 10 à 30 jours ; 467 de plus de 60 jours ; 2 full tests par jour | 17,9 en moyenne | de 4, tr 4, el 6, hu 6 | des 10 k resservis, à 13,2 % : ça tient |
| smart_girl | 1 import frais ; 12 imports de 30 à 60 jours ; 68 de plus de 60 jours | 37,7 | el 6 | pas d'urgence |
| weird_alpha | 1 import de 10 à 30 jours ; 111 de plus de 60 jours | 35,8 | aucune | pas d'urgence |

Dans cette situation, V2 se rabat d'abord sur les 10 k resservis, puis sur les gagnants sans 10 k. Ça marche chez alpha_male (13 %), pas chez RH (3,8 %) ni chez clean_study (1,8 %). Le quota de full tests ne remonte pas au-delà de 2 par jour, et c'est voulu : 0,3 % de posts à 10 k en test.

## 3. Pourquoi plus rien n'arrive : les imports sont taris

Imports reçus dans ces labels (14 jours) :

| Label | Reçus | Valides | Valides sur 7 jours | Dernier import valide |
| --- | --- | --- | --- | --- |
| smart_girl | 413 | 103 | 23 | 3/12 |
| alpha_male_yellow | 314 | 105 | 73 | 4/12 |
| alpha_male | 113 | 100 | 1 | 1/12 |
| RH | 35 | 2 | 0 | 27/11 |
| beau_smart_girl | 34 | 21 | 1 | 30/11 |
| weird_alpha | 43 | 1 | 0 | 23/11 |
| clean_study | 6 | 0 | 0 | aucun |

- Depuis V2 (5/12, 17 h), aucun import valide n'est arrivé dans ces 7 labels.
- Les comptes sources de ces labels sont épuisés.
- Les éclaireurs n'ont aucun sujet sur ces labels : les 4 derniers sujets (26 au 30/11) portaient sur le fitness, l'adhd, la psychologie et l'éloquence.
- 7 candidats attendent une décision : alpha_male 4 (depuis le 28/11), smart_girl 2 (4/12), clean_study 1 (2/12).

Le plan du 5/12 (P75) demandait +94 imports par semaine pour RH, +48 pour clean_study et +95 pour alpha_male. Rien n'a encore bougé.

## 4. Le plan : que faire quand un label n'a plus rien à tester et peu de récolte

La règle : on ne déclenche rien tant que le label a au moins 7 jours de stock de 10 k dans une langue. En dessous, on monte l'échelle, barreau par barreau.

| # | Barreau | Rendement | Pour qui | Qui décide | Comment on saura |
| --- | --- | --- | --- | --- | --- |
| 0 | V2 tout seul : la part à tester non prise va à la récolte, puis aux 10 k resservis | 7 % pour un 10 k resservi (RH 3,8 %, alpha_male 13 %) | tous | déjà en place | P77, mardis 8/12 et 15/12 |
| 1 | **Imports frais** : un sujet d'éclaireur par label, et trancher les 7 candidats en attente | 11,4 % en test (RH 32 %, alpha_male 14 %) ; un import qui perce se récolte ensuite à 15 % dans une vingtaine de langues | **RH et clean_study d'abord**, puis alpha_male et weird_alpha | Max (sujets et candidats), éclaireurs | imports valides par semaine et par label (§3) ; tests placés dans le plan |
| 2 | **Vieux imports**, seulement dans les langues de moins de 7 jours de stock, après les imports frais et les full tests (P79) | 3,5 % de 30 à 60 jours, 2,9 % au-delà : deux fois un full test, et ce qui perce redevient de la récolte | RH (52), clean_study (5), beau_smart_girl (49) ; pas alpha_male, où le resservi fait 13 % | Max (go), moteur : règle du tirage à écrire | % à 10 k de ces tests ; jours de stock de RH en tr, ro, it et el |
| 3 | **Emprunter la récolte d'un label voisin** : smart_girl sur une partie des comptes clean_study, comme l'A/B weird_alpha + alpha_male (P78) | inconnu : c'est ce que mesure l'A/B (lecture le 22/12) | clean_study : 1,7 jour de 10 k, alors que smart_girl en a 12 à 109 jours dans 11 de ses 14 langues | Max (go) | A/B sur la moitié des 45 comptes clean_study, 14 jours, même requête que `21_ab_weird_alpha.sql` |
| ✗ | Plus de full tests | 0,3 % de posts à 10 k (1 327 posts de test depuis le 16/11) | personne | — | quota inchangé tant que les full tests restent sous 2 % (P77) |

**Ce que je recommande, dans l'ordre :**

1. **Aujourd'hui : ouvrir deux sujets d'éclaireurs, RH et clean_study.**
   - Les sujets vont dans la Bible des comptes (`sources_sujets`).
   - Trancher les 7 candidats en attente.
   - C'est le seul levier qui crée de nouveaux gagnants.
   - **Gain attendu :** 20 imports frais par semaine dans RH, c'est 40 posts de test. Ils feraient 5 posts à 10 k au taux moyen (11,4 %), 13 au taux de RH (32 %, mais sur 28 posts seulement). Surtout, chaque import qui perce devient un gagnant à récolter dans une vingtaine de langues, à 15 %.
2. **Cette semaine : le go sur P79, réduit aux langues de moins de 7 jours de stock.**
   - Pour RH, ça remplace une partie des 35 créneaux de 10 k resservis (3,8 %) par ses 52 vieux imports.
   - Le gain du jour est à peu près nul ; le gain des gagnants trouvés, lui, est réel.
3. **clean_study : décider l'A/B avec smart_girl.**
   - On peut le décider maintenant, ou attendre la lecture de l'A/B weird_alpha le 22/12.
   - Attendre veut dire 16 jours de plus à 5 posts à 10 k pour 100 créneaux.
4. **smart_girl, weird_alpha et alpha_male : rien.**
   - Ils ont des semaines de récolte, ou un resservi qui marche.
   - On ne leur ajoute pas de vieux imports.
5. **Ne pas juger V2 avant le 9/12.** La mesure du mardi 8/12 (P77) ne verra que les posts du 6/12, à moins de 2 jours. La vraie lecture : le 15/12.

## Suivi

- P73 : V2 tourne ; plan du 6/12 vérifié label par label (§1).
- P75 : rien n'a bougé ; les imports sont taris dans RH, clean_study, weird_alpha et alpha_male (§3).
- P79 : proposition resserrée aux langues de moins de 7 jours de stock de 10 k (§4).
- P93 (nouvelle) : l'échelle du §4 pour les labels sans rien à tester et à récolte courte.

## 5. Précisions (6/12 après-midi, après les questions de Max)

**1. Un 10 k resservi plutôt qu'un 10 k en langue neuve : pourquoi ?**

Les 16 % et 7 % sont des moyennes qui mélangent des contenus très différents. La valeur du tirage explique l'essentiel de l'écart.

Gagnants à 10 k servis hors test, labels anciens, posts mûrs du 16/11 au 2/12 :

| Valeur du tirage | Langue neuve | Langue déjà servie |
| --- | --- | --- |
| moins de 1,5 | 4,9 % (304) | 2,8 % (290) |
| 1,5 à 2,5 | 7,8 % (605) | 6,0 % (200) |
| 2,5 à 4 | 15,4 % (552) | 11,1 % (190) |
| 4 ou plus | 24,3 % (916) | 13,1 % (130) |

- **À valeur égale,** la langue neuve fait mieux.
- **Mais le stock en langue neuve des grosses langues est faible.** Les forts gagnants y ont déjà été postés : ces langues ont le plus de créneaux, elles ont été servies en premier.
  - alpha_male en allemand : 46 contenus à 10 k jamais postés en allemand, de valeur médiane 1,3 (au plus 2,4). Les 10 k resservis choisis en allemand le 6/12 valent 4,5 en moyenne.
  - Même chose en tr (médiane 1,2) et en el (1,3), et chez smart_girl en el (0,5).
- Un 10 k n'est pas une garantie : certains contenus ont fait 10 k une fois, puis peu ailleurs. Leur valeur le dit.
- **Le tirage a donc raison** de servir un fort gagnant déjà posté une ou deux fois dans la langue (environ 11 à 13 %) plutôt qu'un 10 k faible jamais posté (environ 5 à 8 %).
- Limite : les valeurs mesurées viennent d'avant V2. Avec la fatigue à 0,8, un 10 k resservi vaut plus qu'avant à force égale.

**2. « Court en de et tr (4 jours) » chez alpha_male.**

Ça veut dire : il reste environ 50 contenus à 10 k jamais postés en allemand. alpha_male a 12 à 14 créneaux par jour en allemand. Si chaque créneau en prenait un, le stock tiendrait 4 jours.

En pratique, le tirage n'y puise pas : il ressert des forts gagnants, qui font 13,2 % chez alpha_male. Ce n'est donc pas un problème pour alpha_male.

**3. « Plein d'imports à tester », mais aucun test : le plafond de 30 jours.**

Le tirage ne teste aucun import de plus de 30 jours. C'est le réglage `reglages.bleo.file_juger.age_max_import_jours = 30`, avec deux exceptions par label, `age_max_import_jours_labels` : history et psychologiefaits à 60.

Imports qui pourraient être testés (moins de 2 passages, hors reprises) :

| Label | Testables | Dont de moins de 30 jours |
| --- | --- | --- |
| alpha_male | 452 (401 jamais postés, importés de juillet à septembre) | 0 |
| alpha_male_yellow | 102 | 20 |
| weird_alpha | 96 | 1 |
| smart_girl | 62 | 1 |
| RH | 52 | 0 |
| beau_smart_girl | 33 | 16 |
| clean_study | 5 | 0 |

- Les 4 imports récents d'alpha_male (23/11) sont des reprises : même accroche qu'une famille existante. Ils attendent le verdict de leur famille et ne sont pas testés.
- **Conséquence pour P79 : pas de code à écrire.** Ajouter `"rh"` (et `"clean-study"`) à `age_max_import_jours_labels` suffit.
  - Les tests V2 vont d'abord dans les langues à moins de 21 jours de stock, donc là où RH manque de récolte.
  - Pour alpha_male, mieux vaut ne pas le faire : ses 40 places de test passeraient à des imports de plus de 60 jours (2,9 % en test), à la place de 10 k resservis (13,2 %).

**4. « V2 gère déjà, il y place ses tests en premier » (alpha_male_yellow, beau_smart_girl).**

« Ses tests », ce sont les créneaux de test du label : au plus 30 % de ses créneaux hors anglais, remplis par sa file à juger (imports frais d'abord, chacun sur 2 posts).
- V2 choisit les langues de ces tests :
  - d'abord celles où le label a le moins de 10 k à récolter ;
  - au plus la moitié des créneaux d'une langue ;
  - tr, pl et nl en dernier.
- alpha_male_yellow, le 6/12 : 27 tests.
  - 4 en de, 4 en it et 4 en es (4 à 6 jours de stock), puis 3 chacun en hu, fr, hr, el et sr.
  - 0 en ro (15 jours), en tr et en lt.
- La raison : dans une langue où il n'y a plus de bon gagnant à poster, un test ne prend la place que d'un post faible. Dans une langue riche en récolte, il prendrait celle d'un 10 k à 15-25 %.

## 6. Vue d'ensemble du 6/12 : ce qui a baissé, ce qui l'a remplacé, combien de labels tiennent

**Plan du 6/12, avant V2 (69180ded) et en V2 (756de2d7), puis plan du 7/12 (8b64378b), 7 labels anciens :**

| Créneaux | 6/12 avant | 6/12 V2 | 7/12 V2 |
| --- | --- | --- | --- |
| Full tests des podz | 118 | 1 | 22 (11 full tests × 2 passages) |
| Tests d'imports | 24 | 48 | 28 |
| Déclinaisons servies comme gagnantes | 230 | 112 | 145 |
| Autres gagnants sans 10 k | 113 | 60 | 60 |
| 10 k en langue neuve | 116 | 172 | 170 |
| 10 k resservis | 58 | 220 | 203 |
| Perdants et rappels | 35 | 29 | 36 |
| **Total** | **694** | **642** | **664** |

- **Ce qui a baissé :** les full tests (118 → 1, puis 22) et les déclinaisons de familles sans 10 k (230 → 112-145).
- **Ce qui les remplace : les gagnants à 10 k** (174 → 392-373). Pas les remakes : les podz des labels mixtes n'en font pas. Les remakes n'existent que dans les labels 100 % podz.
  - Le 6/12, leurs créneaux de remake sont passés de 17 à 15.
  - Le 7/12, ils passent à 77, parce que les comptes des nouveaux labels de remakes entrent au tirage. Ce n'est pas un effet de V2.
- **Production des podz des labels mixtes :** environ 157 contenus par jour du 1er au 4/12 (71 full tests, 86 déclinaisons), 73 le 6/12 (13 full tests, 60 déclinaisons).
- **Labels 100 % podz :** V2 n'y change presque rien (full tests 67 → 62 créneaux le 6/12).
- **Le 7/12 :** 1 522 créneaux contre 1 206, avec 158 comptes de plus, dont le warm-up finit le 7/12 (surtout fitness, Calyra, adhd et art_analyse). Ce n'est pas lié à V2.

**Combien de labels tiennent** (23 labels mixtes ou d'imports dans le plan du 7/12 ; les 39 labels 100 % podz vivent de leurs podz, voir P82 à P88) :

| Situation | Labels | Ce qui les fait tenir |
| --- | --- | --- |
| Des semaines de récolte (5) | smart_girl (37 jours de stock de 10 k), weird_alpha (38), alpha_male (17, et son 10 k resservi fait 13 %), alpha_male_yellow (18,5, et 73 imports en 7 jours), beau_smart_girl (13,6, et 12 imports testables) | la récolte |
| Récolte courte, mais des imports à tester (14) | art_analyse (230 testables), psychologiefaits (188), History (160), psycho_alpha_male (83), adhd (31, et 24 contenus de podz) ; 9 labels fitness et Calyra (male_fit, faceless_female_fit, classic_female_fit, go_muscu_1, weight_loss_girl, classic_girl_run, looksmaxxing_man, clean_girl_run, debloat_food_girl) | les tests d'imports. Les labels fitness tiennent en volume, mais leurs imports font peu de 10 k (0 à 5 % en test, P75) |
| Rien à tester, récolte courte (3) | RH (47 % de ses créneaux dans des langues à moins de 7 jours de stock), clean_study (1,7 jour), psych_art (0 jour, 2 imports testables, aucun en 7 jours) | rien : ils ne tiennent pas |

*become_sophia (4 créneaux) n'a ni stock ni import.*

**À deux semaines, la boîte des podz.** Places de déclinaison restantes ÷ déclinaisons livrées le 6/12 :
- smart_girl 233 ÷ 18, soit environ 13 jours ;
- alpha_male 308 ÷ 16, environ 19 jours ;
- alpha_male_yellow 125 ÷ 8, environ 16 jours ;
- beau_smart_girl 180 ÷ 4, environ 45 jours ;
- RH 61 ÷ 5, environ 12 jours ;
- weird_alpha 54 ÷ 4, environ 13 jours ;
- clean_study 18 ÷ 2, environ 9 jours.

Sans nouvelles familles à 10 k, la plupart des podz des labels anciens n'auront plus rien à décliner vers le 20/12. Or les nouvelles familles viennent des tests, donc surtout des imports frais.

## 7. Plan du 7/12, labels qui ne tiennent pas, et ce que montre la page BLEO

**Plan du 7/12, labels anciens.**

- **Full tests : 1 → 22 créneaux.** Le plan du 6/12 a été tiré le 5/12 au soir, juste après l'archivage des 505 full tests en attente : il n'y avait plus rien à tester (le seul créneau est un reste de clean_study du 30/11).
  - Le 6/12 au matin, les podz ont déposé leur quota, soit 11 full tests.
  - Le tirage de 14 h les a classés, puis posés sur 2 passages chacun : alpha_male 4, smart_girl 4, beau_smart_girl 4, clean_study 4, RH 2, weird_alpha 2, alpha_male_yellow 2.
  - C'est le régime normal V2 : environ 10 à 11 full tests par jour, soit 20 à 22 créneaux. alpha_male et alpha_male_yellow viennent de passer au frein qualité (quota 1).
- **Tests d'imports : 48 → 28.** Les imports frais d'alpha_male_yellow et de beau_smart_girl, arrivés du 30/11 au 4/12, ont eu leurs 2 passages de test le 6/12. Il n'en arrive plus.
  - alpha_male_yellow : 27 → 11 ; beau_smart_girl : 20 → 17 (dont 14 de 10 à 30 jours) ; smart_girl : 1 → 0.
  - Sans nouveaux imports, ces tests tombent à presque rien en 1 à 2 jours.

**Quand un label ne tient pas.** Le tirage remplit toujours tous les créneaux (aucun créneau vide). Il descend une échelle : tests, 10 k en langue neuve, 10 k resservis, gagnants sans 10 k, perdants en langue neuve, puis il relâche les garde-fous. Le compte poste donc toujours, mais du plus faible : ses vues baissent. Le 7/12 :

| Label | Créneaux | Tests | Gagnants à 10 k | Gagnants sans 10 k | Perdants |
| --- | --- | --- | --- | --- | --- |
| RH | 84 | 2 (full tests) | 59 (surtout resservis, 3,8 %) | 18 | 5 |
| clean_study | 42 | 4 (full tests) | 10 | 26 (1,8 %) | 2 |
| psych_art | 14 | 6 (ses derniers imports, par repli `hors_file`) | 0 | 0 | 8 |

- Le seul automatisme : le quota de full tests monte au plafond quand les imports manquent (clean_study 2 ; RH 1, à cause du frein qualité). psych_art n'a pas de podz, donc pas de full test.
- Rien d'autre n'est prévu : aucune alerte de recrutement, aucun déplacement de comptes.

**La page `/admin/bleo/tableau` (0977)** montre déjà :
- par label : créneaux, tests du plan sur la place pour en faire, testables, imports frais, plus vieux et trop vieux (plus de 30 jours), full tests en attente, force des sources, récolte à prendre (dont 10 k) ;
- par langue : créneaux, tests, jours de récolte ;
- par podz : quota et raison, boîte (familles, places), livraisons par jour ;
- des alertes : récolte courte, label sans test, frein qualité, boîte vide ;
- les 10 k par semaine, en test et en récolte.

Trois manques pour décider où mettre les imports :
1. **Les jours de récolte comptent tous les gagnants, pas seulement les 10 k.** Les gagnants sans 10 k font 2,3 %, à peine plus qu'un perdant, donc la page rassure à tort.
   - clean_study apparaît à 18 à 27 jours par langue, alors qu'il a 0 à 2,5 jours de 10 k.
   - RH en tr : 8 jours affichés, 2,1 jours de 10 k ; en el : 15 contre 4,7 ; en it : 14,5 contre 3,7.
   - La donnée existe déjà (`a_prendre_10k`) : c'est un changement de la page seulement, et l'alerte passerait à « moins de 7 jours de 10 k ».
2. **Aucun chiffre sur les imports reçus.** Il manque, par label : les imports valides sur 7 et 14 jours, les rejetés, la date du dernier import. C'est ce qui aurait montré que RH n'a rien reçu depuis le 27/11. Il faut l'ajouter à `bleo_tableau` (une migration).
3. **La boîte des podz n'est pas en jours.** Il faudrait ajouter places ÷ déclinaisons par jour (calculable sur la page, avec les livraisons qu'elle a déjà).

Proposition (P94) : ces trois ajouts, plus une ligne d'état par label (« tient sur la récolte », « tient sur ses imports », « ne tient pas : il faut N imports par semaine »). Changement de code et migration : go de Max.

Requêtes : celles de ce rapport sont dans `analyse/outils/v2-labels-anciens-2026-12-06/`.

## 8. Règle de tenue des labels et vue à l'avance (proposition, 6/12 soir)

**Pourquoi le tirage a posé les 22 full tests avant de la récolte.**
- La part à tester (30 % des créneaux des langues de test) est réservée aux tests. Ce que les tests ne prennent pas va à la récolte (0976).
- Dans cette part, l'ordre est : imports de moins de 10 jours, puis contenus des podz (full tests), puis imports de 10 à 30 jours. Les tests vont d'abord dans les langues où la récolte est la plus courte.
- Les imports passent donc bien avant : alpha_male_yellow a 11 tests d'imports demain, beau_smart_girl 17. Les 5 autres labels anciens n'ont aucun import testable : les full tests sont les seuls tests qui leur restent.
- Coût : chaque full test prend un créneau qui serait allé à la récolte, en pratique un 10 k resservi (7,2 % de posts à 10 k), alors qu'un full test fait 0,3 %. Pour 22 créneaux, cela fait environ 1,5 post à 10 k de moins par jour, sur 7 labels.
- C'est voulu par V2 : garder un petit flux d'idées neuves quand aucun import n'arrive. Le frein qualité a déjà mis alpha_male et alpha_male_yellow à 1 full test par jour.
- À trancher au point de P71, vers le 19/12 : si les full tests restent sous 1 % de posts à 10 k, passer leur quota à 0 dans les labels qui tiennent sur la récolte.

**La règle.** Elle est calculée chaque jour après le tirage de 14 h, pour chaque label mixte ou d'import. Les labels 100 % podz gardent la règle de P86.

Trois mesures, lues dans le plan qui vient d'être tiré :
- **R7 et R14 (récolte).** Part des créneaux hors anglais que le stock de 10 k jamais postés dans leur langue pourrait encore remplir dans 7 et 14 jours, si chaque créneau en prenait un.
  - Par langue : stock + nouveaux 10 k créés × jours − créneaux × jours > 0.
  - Nouveaux 10 k : ceux que le label crée sans import, mesurés sur les 14 derniers jours mûrs. Ce sont surtout des déclinaisons des podz, et des gagnants qui passent 10 k plus tard. Les 10 k trouvés en test d'import sont comptés à part, dans T et F.
  - C'est le cas le plus dur. Le tirage ne pose un 10 k neuf que sur environ un créneau sur quatre (demain, hors anglais : RH 23 sur 76, alpha_male 46 sur 166, clean_study 6 sur 40) : il préfère des 10 k resservis de plus forte valeur. Le stock dure donc plus longtemps que la frise ne le dit, mais les créneaux du milieu vont à des resservis qui s'usent à chaque passage.
- **T (tests).** Jours de tests en stock : (imports testables + contenus de podz en attente) × 2 passages ÷ place pour tester par jour. T est plafonné aux jours qui restent avant que la moitié des imports testables passe la limite d'âge (30 jours ; 60 pour history et psychologiefaits).
- **F (flux).** Imports valides reçus par semaine, en moyenne sur 14 jours, ÷ besoin. Le besoin est la place pour tester × 7 ÷ 2.

**Rien ne se fait seul** (décision de Max, 6/12 au soir). La règle calcule et affiche ; chaque action est un bouton que Max active. Elle ne crée aucun sujet d'éclaireur.

| État | Condition | Ce que la page montre et propose |
| --- | --- | --- |
| Vert | R14 ≥ 50 %, ou F ≥ 50 % avec au moins un import en 7 jours, ou T ≥ 14 jours | rien |
| Orange | ni vert ni rouge | le label est signalé, avec ses candidats d'éclaireurs en attente. Si R7 < 50 % et que le label a des imports de 30 à 60 jours : bouton « ouvrir les vieux imports » (`age_max_import_jours_labels` à 60, réversible, noté au journal) |
| Rouge | R7 < 25 % et T < 3 jours et aucun import valide en 7 jours | comme orange, et le label de secours est affiché |
| Rouge 7 jours de suite | — | bouton « plan B » : le label de secours ajouté à la moitié des comptes du label, tirée au hasard, pour 14 jours |
| Fin du plan B, 14 jours plus tard | au moins 20 posts mûrs de chaque côté | le % de posts à 10 k des comptes avec et sans le secours. Max choisit, quand il veut : garder, étendre le secours aux témoins, le retirer, ou déplacer tous les comptes du plan vers le secours. Repère proposé : étendre si les comptes avec le secours font au moins 1,5 fois plus |
| Sortie | 7 jours verts de suite | l'alerte s'éteint ; un plan B en cours ne s'arrête que si Max l'arrête |

Garde-fous :
- un seul plan B à la fois par label ;
- pas de plan B sur un label de moins de 21 jours ;
- le secours doit garder R14 ≥ 50 % une fois les créneaux ajoutés.

**Label de secours.** Il sert la même appli, au même genre, avec R14 ≥ 50 %. On prend celui qui garde le plus de jours de 10 k une fois les créneaux ajoutés. Max confirme que l'audience colle. Proposé aujourd'hui :
- clean_study (Sophia, femme) → smart_girl (R14 70 %) ;
- RH (Sophia, femme) : aucun secours proposé. Max a refusé weird_alpha le 6/12 au soir ; il choisira le secours au lancement du plan B. smart_girl ne peut pas prendre RH en plus de clean_study : environ 60 créneaux de plus par jour, et son R14 tomberait vers 50 % ;
- psych_art (Sophia, homme) → alpha_male (R14 61 % ; 7 créneaux de plus ne changent rien). psychologiefaits est plus proche par le thème, mais son R14 est à 48 % ;
- become_sophia (Sophia, homme, 5 comptes) → alpha_male.

**Classement du 6/12 (plan du 7/12, requête `tenue.sql`).**

| État | Label | R7 | R14 | T (jours) | Imports 7 j / 14 j | Besoin par semaine | Dernier import |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Rouge | clean_study | 5 % | 0 % | 0,3 | 0 / 0 | 42 | 24/10 |
| Rouge | psych_art | 0 % | 0 % | 1,3 | 0 / 15 | 11 | 27/11 |
| Rouge | become_sophia | 0 % | 0 % | 0 | 0 / 0 | 4 | 20/11 |
| Orange | RH | 53 % | 42 % | 0,1 | 0 / 2 | 77 | 27/11 |
| Orange | beau_smart_girl | 67 % | 44 % | 1,3 | 1 / 21 | 74 | 30/11 |
| Orange | classic_girl_run | 0 % | 0 % | 13,2 | 0 / 90 | 14 | 27/11 |
| Orange | clean_girl_run | 0 % | 0 % | 13,1 | 0 / 0 | 7 | 20/11 |

- Les 16 autres sont verts.
  - Sur la récolte : alpha_male, smart_girl, weird_alpha.
  - Sur le flux : alpha_male_yellow (73 imports en 7 jours), adhd, art_analyse, psychologiefaits, History et les labels fit.
  - Sur le stock de tests : looksmaxxing_man, debloat_food_girl.
- Si rien ne change, le premier plan B possible est pour clean_study et psych_art, le lundi 14/12 (7 jours rouges, du 7 au 13/12).

**Vue à l'avance : part des créneaux hors anglais que le stock de 10 k neufs pourrait encore remplir, avec les nouveaux 10 k créés sans import.**

| Label | Nouveaux 10 k par semaine | J+3 | J+7 | J+14 | J+21 |
| --- | --- | --- | --- | --- | --- |
| weird_alpha | 2 | 100 % | 100 % | 91 % | 91 % |
| smart_girl | 15,5 | 100 % | 100 % | 70 % | 58 % |
| alpha_male | 6,5 | 100 % | 67 % | 61 % | 40 % |
| alpha_male_yellow | 4,5 | 100 % | 71 % | 41 % | 30 % |
| beau_smart_girl | 2 | 81 % | 67 % | 44 % | 28 % |
| RH | 5,5 | 87 % | 53 % | 42 % | 26 % |
| clean_study | 1,5 | 10 % | 5 % | 0 % | 0 % |
| psych_art | 1 | 0 % | 0 % | 0 % | 0 % |

- Sans les nouveaux 10 k (première version de ce tableau), alpha_male tombait à 17 % à J+21, RH à 26 % dès J+14, smart_girl à 51 % à J+21. Le reste bouge peu.
- Un nouveau 10 k ajoute environ un contenu à chaque langue du label, alors que chaque langue prend 1 à 16 créneaux par jour. Sans imports, la création ne compense donc qu'une petite partie.
- Les 10 k créés viennent pour plus de la moitié des déclinaisons des podz (smart_girl 19 sur 31, RH 8 sur 11, alpha_male 9 sur 13). Jusqu'au 20/12 environ, la mesure contient des posts d'avant V2, quand il y avait plus de déclinaisons : elle est un peu trop haute.

Ce que ça donne en clair :
- **psych_art.** 8 perdants sur 14 créneaux demain, environ 11 le 8/12, puis que des perdants à partir du 9/12. Ses 7 gagnants ne sont plus posés : le tirage n'en met aucun dans le plan du 7/12. Il lui reste 2 imports testables et il n'a reçu aucun import depuis le 27/11.
- **clean_study.** Plus de 10 k neuf sur 9 créneaux sur 10 à partir du 9/12. Ses créneaux vont à des gagnants sans 10 k (1,8 %), pas à des perdants.
- **RH.** Des 10 k neufs sur la moitié des créneaux jusqu'au 13/12, sur 4 sur 10 au 20/12, sur un quart au 27/12. Il reçoit 1 import par semaine pour un besoin de 77.

**La carte « Tenue des labels » sur `/admin/bleo/tableau`.** Une ligne par label, les rouges en haut :
- l'état, et depuis combien de jours ;
- la frise : part des créneaux que le stock de 10 k neufs pourrait remplir à J+3, J+7, J+14 et J+21, nouveaux 10 k compris, et les jours de tests en stock ;
- le prochain mur, en clair : la première date où ça casse. Par exemple « que des perdants à partir du 9/12 », ou « plus de 10 k neuf sur 9 créneaux sur 10 à partir du 9/12 » ;
  - « que des perdants » = date à partir de laquelle plus de la moitié du plan va à des perdants. On la calcule comme aujourd'hui + T, quand le plan n'a plus de gagnant posable ;
- les imports : reçus sur 7 et 14 jours, besoin par semaine, date du dernier ;
- demain : tests, 10 k, gagnants sans 10 k, perdants ;
- les boutons que Max active (ouvrir les vieux imports, plan B), et ce qui est en cours : vieux imports ouverts, plan B (secours, jour N sur 14).

Ce qu'il faut construire :
- une fonction `bleo_tenue()` qui calcule les trois mesures et l'état à partir du dernier tirage ;
- une table `bleo_tenue_jours`, une ligne par label et par jour, remplie à la fin du tirage. Elle sert à compter les jours rouges de suite ;
- la carte sur la page ;
- les boutons « ouvrir les vieux imports » et « plan B », que Max active ; rien ne part seul.

La requête `analyse/outils/v2-labels-anciens-2026-12-06/tenue.sql` en est la base, testée sur le plan du 7/12.

**Construit le 6/12 au soir (go de Max).**
- Migration `supabase/migrations/0983_bleo_tenue.sql` :
  - `bleo_tenue_calculer()` remplit `bleo_tenue_jours` (une ligne par label et par jour de plan), chaque jour à 14 h 25 après le tirage (tâche `bleo-tenue`). Elle ajoute R3, R21 et les imports de 30 à 60 jours ;
  - `bleo_tenue()` est la lecture pour la page ;
  - trois boutons, réservés à l'admin et notés au journal `bleo_tenue_journal` : `bleo_tenue_vieux_imports` (ouvrir ou refermer), `bleo_plan_b_lancer`, `bleo_plan_b_clore`.
- Plan B :
  - il refuse tant que le label n'a pas 7 jours rouges de suite, s'il a moins de 21 jours ou un plan B en cours, et si le secours ne sert pas la même appli ;
  - le secours est ajouté à la moitié des comptes actifs, tirée au hasard. Chaque ajout est noté dans `comptes_deplacements` ;
  - le plan compte dès demain s'il est lancé avant 14 h, dès après-demain ensuite ;
  - aucun secours n'est imposé : celui des réglages est seulement présélectionné, et RH n'en a pas.
- La carte « Tenue des labels » est sur la page, entre le plan de demain et les podz. Les labels verts y sont repliés. Elle a des tests (`tenue.test.ts`, `CarteTenue.test.tsx`).
- Migration appliquée en prod le 6/12 vers 15 h 30. Elle portait d'abord le numéro 0981, déjà pris par `0981_soupape_dix_k` : renumérotée 0983 dans le dépôt et dans l'historique des migrations de la prod (0982 est `podz_posts_modeles`). Premier calcul (plan du 7/12) : 3 rouges, 4 oranges et 16 verts, comme le classement plus haut.
- Les boutons ont été essayés sur clean_study dans une transaction annulée. Rien n'est resté.
  - Les vieux imports s'ouvrent (60 jours) puis se referment : la limite revient à ce qu'elle était.
  - Le plan B est refusé à 1 jour rouge, et refusé pour RH, qui est orange.
  - Avec 7 jours rouges simulés : 22 comptes reçoivent smart_girl, 23 restent témoins, 22 ajouts sont notés, début le 8/12.
  - Un deuxième plan B est refusé. La clôture « déplacer » fait passer les 45 comptes du plan à smart_girl.

**Vérifié, sans suite : les perdants dans les labels neufs.**
- Demain, male_fit pose 19 perdants sur 34 créneaux, dont 16 hors anglais, alors que 180 imports attendent leur test. La part à tester est pleine : 9 sur 9.
- Laisser les tests dépasser 30 % quand l'autre choix est un perdant ? Les chiffres ne le justifient pas.
  - Dans les labels d'import, du 10/11 au 3/12 : un perdant posté après son verdict a une médiane de 982 vues (50 posts), un test d'import 854 (591 posts).
  - Le % à 10 k d'un perdant est sans doute faussé : un perdant qui fait 10 k change de verdict.
- La règle ne met donc pas en rouge un label qui a des tests en stock, même si demain il pose beaucoup de perdants.
