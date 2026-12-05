# Analyse du 2026-12-05 (n°3) : comment BLEO sert les podz, et pourquoi les vrais gagnants dorment

> **Remplacé le 05/12 au soir** par `2026-12-05-plan-bleo-podz.md` (plan consolidé). Plusieurs chiffres et propositions ci-dessous sont corrigés là-bas, au §1 : l'archivage des déclinaisons est retiré, les valeurs par défaut sont recalculées, la comparaison « preuve 20 % contre 3,6 % » est confondue avec la date.

Suite des audits n°1 et n°2. Ici, on démonte la mécanique :
- qui va dans le test ;
- pourquoi des perdants sont resservis ;
- pourquoi 652 contenus par semaine ;
- quand part un full test ;
- pourquoi les imports gagnants dorment.

**Données.**
- Sophia seule, labels anciens : smart_girl, beau_smart_girl, weird_alpha, alpha_male, alpha_male_yellow, RH, white_bg, clean_study.
- Posts publiés du 16/11 au 2/12, sans rappels.
- Sources :
  - les passages (`file_bleo`, `valeur_tirage`, `r_calcule_le`) ;
  - les valeurs du tirage (`bleo_valeurs`) ;
  - le rapport quotidien de BLEO (`bleo_runs`) ;
  - la jauge (`bleo_jauge`) et `bleo_rythme_resultats()` ;
  - les réglages (`reglages.bleo`) et la règle écrite (`docs/bleo.md`, A3 à A10) ;
  - le code du tirage (`bleo_tirage`).
- « Gagnant 10 k » : un contenu qui a déjà fait un passage à 10 000 vues ou plus.
- « Gagnant BLEO » : 10 000 vues **ou** r ≥ 2 ; une déclinaison pas encore jugée hérite du verdict « gagnant » de sa famille.

## En bref

1. **Oui, ce sont des podz, et oui, ils sont dans le test.** Il y a deux portes d'entrée.
   - Les **full tests** passent par la file à juger : 2 passages de test, puis verdict. Depuis le 16/11 : 1 319 posts de test de podz, contre 706 de tests d'imports.
   - Les **déclinaisons ne passent pas par le test.** Validées, elles sont tout de suite « jugées » et héritent du verdict gagnant de leur famille. BLEO les sert comme des gagnantes, avec une valeur de départ de 2,0, jusqu'à ce que leurs 2 premiers passages soient mûrs (72 h).
   - En moyenne, une déclinaison reçoit 2,5 passages avant son verdict, soit un test qui ne dit pas son nom.
2. **Les 64 % « qui n'ont rien prouvé », ce sont les podz qui se testent eux-mêmes.** Sur 6 011 posts de podz :

   | Ce qui est servi | Part |
   | --- | --- |
   | Full tests (file à juger) | 22 % |
   | Déclinaisons et originaux avant leur verdict | 36 % |
   | Perdants déjà connus | 7 % |
   | Gagnants faibles (r ≥ 2, jamais 10 k) | 18 % |
   | Vrais gagnants à 10 k | 18 % |

   - Environ 900 nouveaux contenus par semaine × environ 3 passages chacun font environ 2 700 posts : c'est exactement le volume des podz.
   - **Le volume des podz n'est pas un choix de diffusion : c'est le coût de tester ce qu'ils produisent.**
3. **Les « déjà jugés non gagnants » (18 %) sont pour les deux tiers un effet de retard.**
   - 683 posts sur 1 093 sont partis **avant** que BLEO connaisse le verdict : les r des 2 premiers passages n'étaient pas mûrs au tirage de 14 h.
   - Les 410 autres (7 % des posts de podz) sont partis en connaissance de cause. Un perdant garde une valeur au tirage de **1,57** en médiane alors qu'il fait r 0,65. La raison : sa valeur de départ (2,7 pour un full test, 2,0 pour une déclinaison) pèse autant que ses 2 vrais passages.
   - Le facteur 0,35 des non gagnants ne suffit pas : ils sont des centaines dans le pool.
   - **Ce n'est pas le repli de BLEO** (j'avais tort dans l'audit n°2). Les garde-fous ne bloquent presque rien : chaque fois qu'un perdant de smart_girl a été tiré, environ 94 gagnants à 10 k jamais servis dans cette langue restaient disponibles pour ce compte.
4. **Pourquoi 652 contenus par semaine : le rythme ne regarde que les podz entre eux.**
   - `bleo_rythme_resultats()` monte un pod de +1 ou +2 par jour quand son taux de « gagnants BLEO » dépasse celui de la flotte des podz.
   - Or ce taux compte r ≥ 2, et la flotte des podz est elle-même faible.
   - Aujourd'hui, il propose **+2 par jour pour weird_alpha** (24,8 % de « gagnants » contre 19,5 %), alors que son pod est à r 0,63 et sous 1 % à 10 k.
   - Rien ne baisse un pod sous r 1 ; le seul frein est « file à juger pleine ».
   - Résultat :
     - smart_girl et alpha_male à 37 contenus par jour ;
     - 5 000 passages de test en attente sur la flotte le 5/12 (500 à la mi-novembre).
5. **Quand part un full test : c'est un quota, pas une idée.**
   - La jauge impose 30 à 40 % de full tests dans le rythme du jour : 30 % au minimum, quelle que soit la boîte, contre 10 % dans la règle écrite.
   - smart_girl doit déposer environ 15 full tests par jour.
   - Plus le rythme monte, plus la boîte se vide vite, plus la part de full tests monte. Un cercle vicieux.
   - Oui : quand on demande beaucoup, la qualité baisse. Chaque vague est plus faible que la précédente (audit n°2, A1).
6. **Les gagnants faibles :**
   - Un contenu qui fait r ≥ 2 une fois (800 vues sur un compte à 400) devient « gagnant » pour toujours.
   - BLEO le sert alors à plein poids (2,8 % à 10 k ensuite) et ouvre sa famille aux déclinaisons.
   - **51 % des déclinaisons depuis le 16/11 déclinent une famille qui n'a jamais fait 10 k.**
   - Elles font 2,7 % à 10 k, contre 4,2 % pour les déclinaisons d'une famille à 10 k.
7. **Pourquoi les vrais gagnants dorment : BLEO leur donne moins de poids qu'à une déclinaison pas testée.** Le tirage se fait au prorata de valeur³.

   | Candidat (labels anciens) | Valeur médiane | Poids au tirage | % à 10 k mesuré |
   | --- | --- | --- | --- |
   | Déclinaison pas encore jugée (pod) | 2,0 | **8,0** | 2,2 % |
   | Gagnant faible r ≥ 2 (pod) | 1,97 | **7,6** | 2,8 % |
   | Gagnant 10 k d'un pod, langue neuve | 1,60 | 4,1 | 15-27 % |
   | **Gagnant 10 k d'un import, langue neuve** | **1,43** | **2,9** | **20-27 %** |
   | Perdant connu (pod), après le facteur 0,35 | 1,57 × 0,35 | 0,17 | 0,8 % |

   L'ordre de BLEO est **l'inverse** de la réalité. Trois raisons :
   - **Valeurs de départ jamais recalculées.** La règle dit de les recalculer chaque lundi (moyenne du r au 1er passage sur 60 jours). La table `bleo_classes` est vide et le réglage n'a pas bougé :

     | Classe | Réglage | Mesuré (60 jours) |
     | --- | --- | --- |
     | Full test (podz) | 2,7 | 0,99 |
     | Déclinaison | 2,0 | 1,42 |
     | Import | 2,0 | 2,79 |

   - **Âge :** un import de plus de 45 jours vaut ×0,7, soit un poids ×0,34. C'est le cas de 45 à 82 % des imports gagnants à récolter. Les contenus des podz sont tous récents.
   - **Fatigue de thème : les déclinaisons cannibalisent l'original.**
     - Chaque déclinaison servie dans une langue multiplie la valeur de l'import gagnant du même thème, dans cette langue, par 0,75.
     - Un tiers des couples de récolte d'imports ont déjà pris cette fatigue.
     - 15 % ont une valeur proche de 0 : 1 317 couples sur 13 240.
   - **Le rapport de BLEO masque le problème.** Il compte en « récolte » tout « gagnant BLEO » en langue neuve, déclinaisons pas jugées et r ≥ 2 compris : 50 à 57 % de récolte chaque jour. La vraie récolte de gagnants à 10 k, c'est 31 % des créneaux de valeur des labels anciens.

8. **Pourquoi les full tests et les déclinaisons ne marchent pas (§7).** Ce n'est pas le format, c'est le sujet et le parent.
   - Avant BLEO, chaque original devait prouver son accroche (un post de la niche à 200 k vues, ou r ≥ 2 chez nous) : **20 % à 10 k**. Depuis la suppression de cette preuve le 1/11, et l'interdiction de reprendre un thème gagnant : **3,6 % pour les full tests**.
   - Les full tests ont glissé hors de la niche : la part « culture et lifestyle » (trains, plantes, voyages, mariages) passe de 10 % à **44 %**, et celle « statut et astuce cachée » (ce qui marche) de 38 % à **11 %**.
   - Les 2/3 des déclinaisons ont un parent sous 10 k : on décline des contenus qui n'ont rien prouvé.
   - Les podz restent utiles, à condition de leur redonner une preuve (propositions 9 à 12).

## Chiffres clés

### 1. Deux portes d'entrée pour les podz

| Étape | Full test | Déclinaison |
| --- | --- | --- |
| Qui décide d'en faire | La jauge : 30-40 % du rythme du jour | La boîte : familles « gagnantes BLEO » (10 k ou r ≥ 2) |
| Combien par jour (smart_girl) | ~15 | ~22 |
| Valeur de départ (réglage) | 2,7 | 2,0 |
| r mesuré au 1er passage (60 j) | médiane 0,70, moyenne 0,99 | médiane 0,83, moyenne 1,42 |
| % à 10 k aux 2 premiers passages (16-23/11) | 0-0,2 % | 2,0-2,7 % |
| Passe par la file à juger ? | Oui (2 tests) | **Non** : servie comme gagnante dès la validation |
| Passages avant verdict (médiane) | 2 | 2 (moyenne 2,5, jusqu'à 18) |

### 2. Ce que BLEO sert pour les podz (16/11 → 2/12, 6 011 posts)

| Catégorie | Posts | Part | r médian | % à 10 k |
| --- | --- | --- | --- | --- |
| Full test (file à juger) | 1 319 | 22 % | 0,59 | 0,3 % |
| Avant verdict (déclinaisons surtout) | 2 157 | 36 % | 0,72-0,79 | 1,6-2,5 % |
| Perdant connu au tirage | 410 | 7 % | 0,64-0,67 | 0,5-1 % |
| Gagnant faible (r ≥ 2, jamais 10 k) | 1 079 | 18 % | 0,87 | 2,8 % |
| Gagnant 10 k (récolte ou langue servie) | 1 068 | 18 % | 1,01-1,05 | 5,5-10,4 % |

### 3. Le rythme des pods (au 5/12)

| Pod | Contenus par jour | « Gagnants BLEO » (21 j) | Flotte des podz | Proposition du jour | Vrais r et % à 10 k (sem. du 23/11) |
| --- | --- | --- | --- | --- | --- |
| smart_girl | 37 | 22,1 % | 19,5 % | 0 (file pleine) | 0,72 · 4,3 % |
| alpha_male | 37 → 32 | 23,9 % | 19,5 % | **+1** | 0,81 · 3,0 % |
| weird_alpha | ~11 | 24,8 % | 19,5 % | **+2** | 0,71 · 0,5 % |
| alpha_male_yellow | 18 → 9 (4/12) | 15,5 % | 19,5 % | 0 | 0,76 · 0,5 % |
| beau_smart_girl | 18 → 9 (4/12) | 15,3 % | 19,5 % | 0 (file pleine) | 0,79 · 1,5 % |
| RH | 11 | 13,5 % | 19,5 % | 0 | 0,73 · 3,7 % |
| clean_study | 13 | 14,8 % | 19,5 % | 0 (file pleine) | 0,76 · 1,9 % |

- Les règles : +2 au-dessus de 1,25 × la flotte, +1 au-dessus de la flotte, -1 seulement sous 0,5 × la flotte.
- **Aucune règle ne regarde r ni le % à 10 k.**
- **Passages de test en attente sur la flotte** (rapport BLEO) :

  | Date | En attente |
  | --- | --- |
  | 10/11 | 532 |
  | 20/11 | 1 685 |
  | 26/11 | 2 838 |
  | 1/12 | 4 860 |
  | 5/12 | 5 002 |

  On en place environ 250 par jour : **20 jours de retard**.

### 4. La jauge des full tests (au 5/12)

| Pod | Familles en boîte | Semaines de boîte | Part de full tests imposée |
| --- | --- | --- | --- |
| alpha_male | 307 | 4,1 | 30 % |
| beau_smart_girl | 162 | 4,2 | 30 % |
| alpha_male_yellow | 116 | 3,0 | 30 % |
| smart_girl | 188 | 2,2 | 40 % |
| RH | 39 | 1,5 | 40 % |
| weird_alpha | 32 | 1,3 | 40 % |
| clean_study | 34 | 1,1 | 40 % |

- Le réglage `jauge.parts` vaut [0,3 ; 0,3 ; 0,4 ; 0,5]. La règle écrite disait 10 % au-dessus de 6 semaines : **on ne descend jamais sous 30 %.**

### 5. Les déclinaisons : sur quelles familles ?

| Label | Déclinaisons depuis le 16/11 | Sur une famille jamais à 10 k |
| --- | --- | --- |
| smart_girl | 379 | 39 % |
| alpha_male | 356 | 53 % |
| alpha_male_yellow | 202 | 47 % |
| weird_alpha | 115 | 60 % |
| clean_study | 107 | 82 % |
| RH | 104 | 29 % |
| beau_smart_girl | 75 | 76 % |

| Déclinaison (créées du 2 au 27/11) | Contenus | r médian | % à 10 k |
| --- | --- | --- | --- |
| d'une famille à 10 k | 517 | 0,83 | 4,2 % |
| d'une famille gagnante seulement à r ≥ 2 | 584 | 0,78 | 2,7 % |
| *pour comparer : le gagnant 10 k lui-même, en langue neuve* | — | 1,26-1,39 | 20-27 % |

**Une déclinaison vaut 5 fois moins que de resservir l'original gagnant dans une langue neuve.**

### 6. Pourquoi les imports gagnants dorment

**6a. Valeur au moment du tirage** (passages servis du 16/11 au 2/12, `valeur_tirage`)

| Origine | Catégorie | Posts | Valeur médiane (quartiles) |
| --- | --- | --- | --- |
| Import | Gagnant 10 k, langue neuve | 1 483 | 3,18 (1,99 - 5,61) |
| Pod | Gagnant 10 k, langue neuve | 892 | 2,84 (1,90 - 4,28) |
| Pod | Gagnant faible | 1 105 | 1,97 (1,46 - 2,33) |
| Pod | Pas encore jugé | 1 474 | 1,74 (1,50 - 2,00) |
| Pod | Perdant (avant le facteur 0,35) | 1 092 | 1,57 (1,35 - 1,97) |
| Import | Perdant | 167 | 1,00 (0,84 - 1,37) |

Ceux qui sont tirés sont les meilleurs de leur catégorie. Le stock non tiré se lit dans `bleo_valeurs` (6b).

**6b. Le stock de récolte des imports gagnants à 10 k, selon la fatigue de thème déjà prise** (`bleo_valeurs`, au 5/12)

| Passages du même thème déjà servis dans la langue | Couples | Forme | Valeur | Facteur d'âge moyen |
| --- | --- | --- | --- | --- |
| 0 | 7 816 | 2,19 | 1,43 | 0,77 |
| 1-2 | 2 982 | 2,27 | 1,11 | 0,74 |
| 3-5 | 1 125 | 2,21 | 0,53 | 0,73 |
| 6-10 | 519 | 2,33 | 0,18 | 0,74 |
| 11+ | 798 | 2,15 | 0,01 | 0,71 |

La forme (ce que le contenu vaut vraiment) reste à 2,2 partout. C'est la fatigue apportée par les autres contenus du thème, surtout les déclinaisons, et l'âge qui tuent sa valeur.

**6c. Les garde-fous ne sont pas en cause.**
- Vérification sur les 132 perdants de podz tirés dans smart_girl du 20 au 26/11.
- Pour chaque tirage, il y avait 110 gagnants à 10 k du label jamais servis dans la langue du compte.
- Après les règles « même contenu 60 j », « même thème 10 j » et « même couverture 10 j » sur ce compte, il en restait **94**.

### 7. Pourquoi les full tests et les déclinaisons des podz ne marchent pas

Contenus des 8 pods d'originaux créés du 19/10 au 26/11, mesurés sur leurs 2 premiers passages Sophia (hors rappels). « % à 10 k » : part des contenus dont un des 2 premiers passages atteint 10 000 vues. Les « historiques » sont les originaux d'avant BLEO, écrits avec une preuve.

**7a. Les trois types côte à côte.**

| Type | Contenus | r médian | % à 10 k |
| --- | --- | --- | --- |
| Historique (avant BLEO, avec preuve) | 159 | 1,28 | 20,1 % |
| Déclinaison, 1re génération | 701 | 0,81 | 6,1 % |
| Déclinaison, 2e génération | 376 | 0,79 | 5,9 % |
| Full test | 890 | 0,67 | 3,6 % |

- Ce n'est pas la langue : full tests en 0,67 · 3,9 % (anglais) et 0,67 · 3,1 % (français). Les historiques font 1,62 · 19,9 % et 1,05 · 24,7 %.
- Ce n'est pas le pod : aucun pod ne dépasse 7 % à 10 k sur ses full tests, alors que les historiques de chaque pod font 17 à 29 %.

| Pod | Full tests | Déclinaisons | Historiques |
| --- | --- | --- | --- |
| smart_girl | 0,61 · 4,1 % | 0,82 · 9,5 % | 1,73 · 16,7 % |
| alpha_male | 0,65 · 5,1 % | 0,86 · 10 % | 2,16 · 22,7 % |
| alpha_male_yellow | 0,72 · 4,7 % | 0,82 · 4,3 % | 2,25 · 29,3 % |
| beau_smart_girl | 0,74 · 2,2 % | 0,68 · 0 % | 1,45 · 17,9 % |
| rh | 0,54 · 5,5 % | 0,76 · 6,5 % | — |
| weird_alpha | 0,62 · 0,9 % | 0,77 · 3,4 % | — |
| clean_study | 0,80 · 7 % | 0,78 · 1,6 % | — |
| page_blanche | 0,82 · 0 % | 1,58 · 3,9 % | — |

- Ce n'est pas la forme : la longueur de l'accroche et le nombre de slides ne changent rien.

**7b. La vraie cause : la preuve a disparu, et les sujets ont dérivé.**
- Jusqu'au 1/11, la règle de chaque pod (`pods/<pod>/AGENT.md`) exigeait une preuve pour chaque schéma d'accroche : un post de la niche à 200 k vues de moins de 30 jours, ou r ≥ 2 chez nous. Elle a été retirée avec BLEO (« ni schema_id ni preuve »).
- En plus, la règle du full test (`pods/ROUTINE.md` §4.4) impose une accroche jamais faite chez nous, et le guichet refuse `theme_gagnant`. Résultat : le pod n'a **plus le droit** de repartir de ce qui marche. Il invente, et plus il produit, plus il s'éloigne de la niche.
- Classement des 1 079 accroches par Gemini en 6 familles de sujets :

| Période | Contenus | Statut (paraître intelligent, attirant, respecté) | Astuce cachée (« secret », « weird trick ») | Pratique | Dév. perso abstrait | Culture et lifestyle |
| --- | --- | --- | --- | --- | --- | --- |
| Historiques | 225 | 44 % | 19 % | 10 % | 20 % | 7 % |
| Full tests 26/10-8/11 | 263 | 24 % | 14 % | 29 % | 22 % | 10 % |
| Full tests 9-15/11 | 158 | 16 % | 5 % | 25 % | 27 % | 27 % |
| Full tests 16-26/11 | 433 | **9 %** | **2 %** | 21 % | 22 % | **44 %** |

- Rendement des full tests par famille de sujets (toute la période) :

| Sujet | Full tests | r médian | % à 10 k |
| --- | --- | --- | --- |
| Astuce cachée | 52 | 0,88 | 9,6 % |
| Statut | 130 | 0,81 | 9,2 % |
| Pratique | 207 | 0,62 | 3,9 % |
| Culture et lifestyle | 258 | 0,63 | 1,6 % |
| Dév. perso abstrait | 197 | 0,66 | 1,5 % |

- Les sujets de la niche (statut, astuce cachée) rendent **6 fois plus** que la culture et le lifestyle. Ce sont justement eux qui ont disparu.
- Par pod, la part « culture et lifestyle » des full tests avant et après le 9/11 : smart_girl 50 % → **93 %**, beau_smart_girl 32 % → **74 %**, alpha_male 8 % → 37 %.
- Autres signes : les accroches « secret / weird / psychology / trick / hack » font 25 % des historiques et 6 % des full tests. Les accroches qui commencent par un chiffre (« 6 protector habits… ») font 32 % des historiques gagnants et 4 à 6 % des full tests.

**Exemples.**
- Full tests qui ont marché (presque tous du 29/10 au 9/11, encore dans la niche) : « les phrases latines à glisser dans une conversation » (101 k), « les phrases que les filles sûres d'elles ne disent jamais » (79,7 k), « les trucs sur lesquels tu DOIS MENTIR en entretien » (67 k), « weird psychology tricks… » (38 k), « How to become the calmest guy in any room ».
- Full tests flops après le 16/11 (hors niche, sans gain social promis) : « scandinavian winter traditions », « how to keep a houseplant alive », « the most beautiful train journeys », « Wedding guest rules », « Rules for surviving a long flight », « How to travel cheap », « les mots désuets ».
- Historiques (avec preuve) : « habits i stole from the most attractive women i know » (212 k), « Rare skills that will make you unforgettable » (130 k), « 6 protector habits every man should have » (105 k), « 6 fois où j'ai MENTI en entretien » (72 k).

**7c. Le volume du jour use le pod.**

| Contenus du pod ce jour-là | Full tests | Déclinaisons |
| --- | --- | --- |
| Moins de 10 | 0,78 · 3,7 % | 0,81 · 6,3 % |
| 10 à 19 | 0,67 · 4,4 % | 0,80 · 6,6 % |
| 20 à 34 | **0,49 · 0 %** | 0,74 · 3,8 % |

- Au-delà de 20 contenus par jour, le full test ne fait plus rien. Les historiques, faits à moins de 10 par jour, faisaient 1,47 · 22 %.
- Réponse à « si on lui demande beaucoup, il fait n'importe quoi ? » : **oui**, mesurablement.

**7d. Les déclinaisons valent ce que vaut leur parent.** Déclinaisons créées du 26/10 au 26/11, selon le meilleur passage du parent :

| Parent | Parent sous 10 k | Parent 10-50 k | Parent 50 k et plus |
| --- | --- | --- | --- |
| Import | 253 · r 0,71 · 4,0 % | 135 · 0,81 · 6,7 % | 37 · 0,95 · 10,8 % |
| Original de pod | 458 · 0,83 · 5,2 % | 166 · 0,80 · 9,6 % | 28 · 0,81 · 7,1 % |

- **66 % des déclinaisons viennent d'un parent sous 10 k** (un parent « gagnant » par r ≥ 2 seulement, ou par héritage).
- Décliner un import à 50 k et plus double le rendement (10,8 % contre 4,0 %). On en fait très peu (37).

**7e. Est-ce qu'on a encore besoin des podz ?** Oui, mais pas comme aujourd'hui.
- La récolte s'use : un gagnant fait le tour des langues, puis il faut du neuf. Le stock de récolte tient environ 7 semaines (audit n°2).
- Les podz savent faire du neuf qui marche : les historiques (20 %) font mieux que les imports testés (11,8 %). Il faut leur rendre ce qui marchait : une preuve, peu de volume, la niche.

## Ce qui marche

- **Resservir un gagnant à 10 k dans une langue neuve** : 20-27 % à 10 k (imports), 15-27 % (originaux).
- **La file à juger pour les imports** : r 0,85, 11,8 % à 10 k.
- **Les originaux avec preuve** (historiques) : r 1,28, 20 % à 10 k. **Les full tests sur les sujets de la niche** (statut, astuce cachée) : 9-10 % à 10 k.

## Ce qui ne marche pas

- **Les déclinaisons servies comme des gagnantes avant tout test** : 36 % des posts des podz, 1,6-2,5 % à 10 k.
- **Les full tests imposés par quota** : 22 % des posts des podz, 0,3 % à 10 k.
- **Le rythme relatif** : il monte des pods sous r 1.
- **Les full tests sans preuve, hors niche** : 44 % de culture et lifestyle depuis le 16/11, 1,6 % à 10 k. Au-delà de 20 contenus par jour, 0 %.
- **Les déclinaisons de parents faibles** : 2/3 des déclinaisons, 4-5 % à 10 k.

## Alertes

1. **Les valeurs de départ ne sont pas recalculées** (`bleo_classes` vide) : full test 2,7 au lieu de 0,99, import 2,0 au lieu de 2,79.
2. **`bleo_rythme_resultats()` propose +2 par jour pour weird_alpha** aujourd'hui.
3. **5 000 passages de test en attente.**
4. **Le rapport de BLEO compte comme « récolte » des contenus jamais gagnants à 10 k**, ce qui cache le problème au pilotage.

## Propositions simples

Chaque proposition dit : ce qu'on change, pourquoi, ce qu'on attend, comment on le voit.

1. **Recalculer les valeurs de départ, comme la règle le prévoit.** (moteur, réglage)
   - Réglage : full test 1,0, déclinaison 1,4, import 2,8. Puis le calcul automatique du lundi, à remettre en marche.
   - Pourquoi : aujourd'hui, un original pas testé pèse 6 fois plus qu'un import neuf, alors qu'il fait moins bien.
   - Attendu : les tests d'imports et la récolte passent devant les nouveautés des podz.
   - On le voit : la valeur médiane au tirage des « pas encore jugés » des podz passe sous 1,4.
2. **Gagnant = 10 000 vues, ou r ≥ 2 sur ses 2 premiers passages.** Plus de r ≥ 2 une seule fois. (moteur, `verdict.r`) *Corrigée après relecture, voir « Compléments ».*
   - Pourquoi : un gagnant faible resservi fait 2,8 % à 10 k, et ses déclinaisons 2,7 %.
   - Attendu : 1 079 posts en 2 semaines passent des gagnants faibles à la récolte. La boîte ne propose que des familles à 10 k.
   - On le voit : la part de gagnants faibles dans les posts des podz tombe vers 0.
3. **Une déclinaison passe par la file à juger, comme un full test.** Elle n'hérite plus du verdict de sa famille. (moteur)
   - Pourquoi : aujourd'hui, elle est servie comme gagnante (poids 8) pendant 2 à 3 passages, sans contrôle de volume.
   - Attendu : le volume des podz est limité par la capacité de test du label, et non plus par ce qu'ils produisent.
   - On le voit : la catégorie « avant verdict » des podz hors file à juger tombe vers 0.
4. **~~Ne pas faire payer à un gagnant la fatigue de ses déclinaisons, ni son âge.~~ Abandonnée après calcul (voir « Compléments ») : la fatigue et l'âge sont réels. À la place : une déclinaison n'est servie dans une langue qu'après son gagnant.** (moteur)
   - La fatigue de thème ne compte que les passages des gagnants à 10 k du thème. Pas de facteur d'âge pour un gagnant à 10 k.
   - Pourquoi : un tiers du stock de récolte des imports est étouffé par les déclinaisons, et 45 à 82 % par l'âge.
   - On le voit : la part de vraie récolte à 10 k dans les créneaux de valeur des labels anciens passe de 31 % à plus de 50 %.
5. **Un perdant connu ne revient pas tant que la récolte a du stock** (facteur 0 au lieu de 0,35), et le verdict attend les r mûrs avant de resservir une nouveauté. (moteur)
   - Attendu : 1 093 posts en 2 semaines rendus à la récolte.
6. **Un rythme qui regarde les vraies vues.** (moteur, chef des podz)
   - Aucune hausse si le pod est sous r 1 ou sous le % à 10 k des imports de son label.
   - -50 % si c'est le cas 2 semaines de suite.
   - Jamais plus de contenus que la file à juger ne peut tester en 3 jours.
   - Pourquoi : aujourd'hui, weird_alpha reçoit +2 à r 0,63.
   - On le voit : les passages de test en attente retombent sous 1 000.
7. **Full tests : un petit quota fixe**, par exemple 3 par jour et par pod, au lieu de 30-40 % du rythme. (moteur, `jauge.parts`)
   - Pourquoi : à 15 par jour, les accroches inventées font 0 à 0,2 % à 10 k.
   - On le voit : le % à 10 k des full tests remonte vers 5 % (niveau du 26/10).
8. **Corriger le rapport de BLEO** : séparer « récolte d'un gagnant à 10 k » de « gagnant hérité ou r ≥ 2 ». (moteur)

**Pour les podz eux-mêmes (§7) :**

9. **Remettre la preuve pour chaque full test.** (chef des podz, `pods/ROUTINE.md` §4.4, guichet)
   - L'accroche doit venir d'un post de la niche à 200 k vues ou plus de moins de 30 jours, ou d'un gagnant à 10 k chez nous (import ou original). La preuve est jointe au dépôt.
   - Autoriser les variantes d'un thème gagnant (lever le refus `theme_gagnant` pour un full test), en gardant le refus `accroche_existante`.
   - Pourquoi : avec preuve, 20 % à 10 k ; sans, 3,6 %.
   - On le voit : le % à 10 k des full tests remonte au-dessus de 10 %.
10. **Rester dans la niche.** (chef des podz, `AGENT.md` de chaque pod)
   - Chaque accroche promet un gain social : paraître intelligent, attirant, respecté, ou un secret que les autres ignorent. Plus de culture générale, de voyage, de déco ou de recettes sans ce gain.
   - Pourquoi : statut et astuce cachée 9-10 % à 10 k ; culture et lifestyle 1,6 %.
   - On le voit : la part « culture et lifestyle » des full tests repasse sous 10 %.
11. **Ne décliner que des parents à 10 k, de préférence à 50 k.** (moteur, guichet)
   - Pourquoi : 66 % des déclinaisons partent d'un parent sous 10 k, à 4-5 % ; un import à 50 k décliné fait 10,8 %.
   - On le voit : la part de déclinaisons à parent sous 10 k tombe vers 0.
12. **Au plus 10 contenus par jour et par pod** (full tests et déclinaisons ensemble). (chef des podz, `pods/rythme.json`)
   - Pourquoi : au-delà de 20 par jour, les full tests font 0 % à 10 k.
   - Avec la proposition 7 (3 full tests par jour), le reste en déclinaisons de vrais gagnants.

**Ordre conseillé :**
- d'abord 1, 2 et 6 (de simples réglages) ;
- puis 3, 4 et 5 (le code du tirage) ;
- enfin 7 et 8.
- Côté podz, 9 à 12 en même temps que 1 : ce sont des règles d'écriture, sans code.

**Gain attendu au total.** La catégorie « vraie récolte » des labels anciens passe d'environ 2 400 posts toutes les 2 semaines à environ 5 000. Les labels anciens remontent vers 10-12 % de posts à 10 k, contre 4,4 % aujourd'hui.

## Compléments après relecture (5/12, questions de Max)

Calculs sur tous les posts Sophia (hors rappels) publiés du 1/08 au 2/12 : 37 330 passages, 7 357 contenus.

**A. « Déjà jugés non gagnants » : ce qu'est le retard.**
- Le r d'un post n'est calculé qu'à 72 h (maturité). Le verdict attend les r de ses 2 premiers passages.
- Un contenu publié lundi et mardi n'a donc son verdict que jeudi ou vendredi. Entre-temps, il garde sa valeur de départ (2,7 pour un full test) et BLEO le tire encore : 3e, 4e passage.
- C'est le cas de 683 des 1 093 posts « perdants resservis » : au moment du tirage, ils n'étaient pas encore perdants.

**B. Les tests en attente : ce n'est pas que les podz.** 5 002 passages à placer au 5/12 (toute la flotte). Contenus « à juger » sans verdict :

| Type | Contenus | Jamais publiés | Jamais publiés depuis plus de 14 jours | Déjà un r mûr sous 0,5 |
| --- | --- | --- | --- | --- |
| Import | 2 205 | 1 798 | 624 | 35 |
| Full test (podz) | 1 195 | 543 | 83 | 96 |
| Historique (contenus d'avant BLEO : 1 000 imports du 21/07 au 25/10, 28 originaux de pods) | 1 028 | 754 | 754 | 77 |
| Reprise | 549 | 500 | 158 | 0 |
| Remake | 217 | 144 | 20 | 7 |

- Nettoyage proposé (à décider, rien n'est écrit en prod) : archiver les full tests des podz anciens jamais publiés depuis plus de 14 jours ; juger tout de suite non gagnant un contenu dont le 1er r mûr est sous 0,5 (≈ 215).
- *Correction du 5/12 :* les « historiques » en attente ne sont pas des originaux de pods mais, à 97 %, des **imports d'avant le 25/10 jamais testés** (1 000 sur 1 028). Ne pas les supprimer : les tester après la récolte et les imports récents (âge : ×0,7 dans la valeur).
- **Ne pas supprimer les imports en attente** : un test d'import fait 11,8 % à 10 k, trois fois un full test. Il faut au contraire les faire passer avant les full tests.

**C. Gagnant r ≥ 2 : tout dépend s'il le fait une fois ou deux.** Rendement des passages suivants, selon les 2 premiers passages du contenu :

| Les 2 premiers passages | Contenus | r ensuite | % à 10 k ensuite |
| --- | --- | --- | --- |
| Un passage à 10 k | 628 | 1,27 | 20,2 % |
| r ≥ 2 sur **les deux** | 150 | 1,13 | **10,7 %** |
| r ≥ 3 une seule fois | 442 | 1,00 | 6,5 % |
| r ≥ 2 une seule fois | 380 | 0,93 | 5,0 % |
| Meilleur r entre 1 et 2 | 1 344 | 0,89 | 3,9 % |
| Meilleur r sous 1 | 2 002 | 0,72 | 2,1 % |

- r ≥ 2 deux fois vaut un test d'import (11,8 %) : c'est un vrai gagnant, à garder. r ≥ 2 une seule fois, c'est à peine mieux qu'un r entre 1 et 2 : du bruit.
- Volume : 35 à 55 nouveaux gagnants à 10 k par semaine (114 la semaine du 16/11), plus 6 à 20 « r ≥ 2 deux fois ». Les « r ≥ 2 une fois » qui sortiraient des gagnants : 20 à 60 par semaine.
- **Proposition 2 corrigée** : gagnant = 10 k, ou r ≥ 2 sur les 2 premiers passages. Un r ≥ 2 isolé donne droit à un passage de test de plus, pas au statut de gagnant.

**D. Âge et fatigue : la proposition 4 était fausse.** Récolte = un contenu déjà à 10 k servi dans une langue neuve (5 465 posts du 20/10 au 2/12, 22,4 % à 10 k).

| Âge du contenu (imports) | Posts | r | % à 10 k |
| --- | --- | --- | --- |
| Moins de 30 jours | 1 460 | 1,24 | 28,7 % |
| 30-45 jours | 821 | 1,40 | 27,0 % |
| 45-60 jours | 422 | 1,34 | 25,1 % |
| 60-90 jours | 856 | 1,16 | 16,6 % |
| Plus de 90 jours | 387 | 1,04 | 13,2 % |

- À rang de langue égal (6e à 15e langue), moins de 45 jours : 22,4 % ; plus de 45 jours : 15,8 %. L'âge coûte bien environ 30 %. Le facteur ×0,7 est juste.

| Posts de la même famille déjà servis dans cette langue (60 jours) | Posts | % à 10 k |
| --- | --- | --- |
| 0 | 4 657 | 24,2 % |
| 1-2 | 592 | 12,7 % |
| 3-5 | 91 | 14,3 % |
| 6 et plus | 125 | 6,4 % |

- La fatigue est réelle : une déclinaison servie dans une langue divise par deux ce que le gagnant y fera ensuite.
- Donc on garde l'âge et la fatigue. **Le vrai problème, c'est l'ordre** : les déclinaisons passent avant le gagnant et lui « mangent » ses langues.
- **Proposition 4 remplacée** : dans une langue, on sert d'abord le gagnant ; une déclinaison n'y va qu'après.
- Même vieux et fatigué, un gagnant (13-17 % à 10 k) reste loin devant une déclinaison pas testée (2,2 %) : l'écart de poids (8,0 contre 2,9) reste le cœur du problème (proposition 1).

**E. L'ordre de service voulu, et la séparation dans les podz.**
- Aujourd'hui, **rien ne priorise la récolte** : le tirage se fait au prorata de valeur³, et une déclinaison pas testée (8,0) passe devant un gagnant récolté (2,9).
- Ordre voulu dans un label :
  1. la récolte (gagnant à 10 k ou r ≥ 2 deux fois, dans une langue neuve, avant ses déclinaisons) ;
  2. les tests d'imports (11,8 % à 10 k) ;
  3. les déclinaisons G1 d'un parent à 10 k, valeur de départ baissée à 1,4 (poids 2,7 au lieu de 8) ;
  4. les full tests, en petit quota fixe.
- Déclinaisons : **G1** = déclinaison directe d'un contenu (1 509 depuis le 29/10) ; **G2** = déclinaison d'une déclinaison (882 depuis le 2/11). Elles rendent pareil (6,1 % et 5,9 %). Une G2 ne devrait partir que si sa G1 a fait 10 k.
- Dans les podz, deux livraisons séparées, avec chacune son volume et son suivi :
  - **full tests** : quota fixe (≈ 3 par jour et par pod), avec preuve, jugés sur leur propre % à 10 k ;
  - **déclinaisons** : leur nombre suit le stock de gagnants à 10 k du pod, pas un rythme ; jugées à part.
  - Le rythme actuel (`pods/rythme.json`, jauge) mélange les deux et fixe les full tests à 30-40 % d'un total : à remplacer par ces deux compteurs.

**F. Un ordre souple, piloté par le stock (et pas un ordre fixe).**
- Il faut aussi produire des gagnants. Sophia publie environ 5 000 posts par semaine dans 30 langues et sort 60 à 160 nouveaux gagnants à 10 k par semaine. Un gagnant se récolte dans environ 20 langues. Pour tenir 2 500 posts de récolte par semaine, il faut environ 125 nouveaux gagnants par semaine : on est en dessous certaines semaines. La récolte seule s'épuise.
- Le principe existe déjà : la jauge (`jauge.parts` 30 → 50 % selon les semaines de stock, seuils 6 / 3 / 1). Deux défauts :
  1. elle compte le stock en « gagnants BLEO » (r ≥ 2 une fois, déclinaisons qui héritent du verdict) ; à compter en gagnants à 10 k ou r ≥ 2 deux fois, et en couples (gagnant, langue) jamais servis ;
  2. elle verse tout le budget d'exploration aux full tests des podz ; à répartir selon le rendement mesuré (nouveaux gagnants par post, sur 3 semaines) entre tests d'imports, déclinaisons G1 de parents à 10 k et full tests avec preuve, avec un plancher pour chacun.
- Résultat : récolte d'abord **dans la limite du stock** ; si le stock baisse, la part d'exploration monte (jusqu'à 50 %) ; dans l'exploration, la source qui produit le plus de gagnants reçoit le plus de créneaux.

**G. Full test avec preuve et déclinaison : deux métiers différents.**
- Une **déclinaison** part d'un de nos gagnants : même famille, mêmes langues. Elle exploite, mais elle use le gagnant (fatigue : 24 → 13 % à 10 k dans la langue, §D).
- Un **full test avec preuve** part d'un post de la niche qui n'est pas à nous (200 k vues et plus, moins de 30 jours) : c'est une famille neuve, avec 30 langues neuves à récolter. Il renouvelle le stock.
- Quand nos familles sont épuisées, seules des familles neuves relancent la récolte : on a besoin des deux, mais pas pour la même chose.

**H. Précisions sur le plan (5/12, suite).**

*Nettoyage plus large (labels anciens).*
- Full tests des 7 pods anciens encore à juger : 541. *Décision de Max (5/12) :* **archiver tous sauf les 36 qui ont déjà un r ≥ 1**, soit 505 (120 jamais publiés, 156 à 1er r sous 1, 229 dont le r n'est pas encore là). Liste : `analyse/requetes/20_archives_proposees.sql`.
- Déclinaisons des 7 pods anciens sans verdict : 1 068. Dont 349 jamais publiées et issues d'un parent qui n'a jamais fait 10 k : **à archiver**. Les 227 jamais publiées d'un parent à 10 k restent, et passeront par la file à juger.
- Total : environ 850 contenus archivés, sans perdre de gagnant connu.

*Le score du gagnant compte énormément.* Récolte (langue neuve) selon le meilleur passage déjà fait par le contenu, du 20/10 au 2/12 :

| Meilleur passage déjà fait | Imports : posts | r | % à 10 k | % à 100 k | Originaux : % à 10 k |
| --- | --- | --- | --- | --- | --- |
| 10-30 k | 1 504 | 1,08 | 14,1 % | 0,6 % | 12,5 % |
| 30-100 k | 1 489 | 1,28 | 23,1 % | 1,7 % | 17,1 % |
| 100-300 k | 678 | 1,84 | 40,4 % | 10,3 % | 37,6 % |
| 300 k-1 M | 261 | 1,94 | 51,0 % | 17,6 % | 28,2 % (39 posts) |
| 1 M et plus | 31 | 2,16 | 71,0 % | 29,0 % | — |

- Donc pas d'ordre fixe : **on sert ce qui a la meilleure chance mesurée**. Un import à 1 M passe devant tout ; un petit gagnant à 10-30 k (14 %) passe encore devant une déclinaison pas testée (2,2 %), un test d'import (11,8 %) ou un full test (3,6 %).
- BLEO tient déjà compte du score par la forme (r moyen), mais chaque r est plafonné à 20 et la valeur de départ des nouveautés écrase l'écart.
- « Le gagnant avant ses déclinaisons dans une langue » ne vaut que pour une même famille : c'est la fatigue (§D), pas un ordre entre familles.

*La récolte ne produit pas de gagnants : elle produit des vues.* Nouveaux gagnants à 10 k (contenus qui font leur premier 10 k) pour 100 créneaux, contenus lancés du 20/10 au 25/11 :

| Usage du créneau | Créneaux | Nouveaux gagnants | Pour 100 créneaux |
| --- | --- | --- | --- |
| Test d'un original de pod avec preuve (avant BLEO) | 410 | 47 | 11,5 |
| Test d'un import | 2 220 | 162 | 7,3 |
| Resservir un r ≥ 2 deux fois | 401 | 22 | 5,5 |
| Test d'un remake | 298 | 12 | 4,0 |
| Test d'une déclinaison | 1 619 | 57 | 3,5 |
| Resservir un r ≥ 2 une fois | 2 098 | 59 | 2,8 |
| Test d'un full test | 1 637 | 32 | 2,0 |
| Récolte d'un gagnant | — | 0 (c'est déjà un gagnant) | 0 |

- Deux métiers : la **récolte** fait les vues d'aujourd'hui (22 % de posts à 10 k), l'**exploration** fait les gagnants de demain.
- Pour l'exploration, l'ordre est clair : test d'import et original avec preuve d'abord, puis r ≥ 2 deux fois, remakes, déclinaisons, r ≥ 2 une fois ; le full test sans preuve en dernier.
- Un r ≥ 2 une fois produit un peu plus de gagnants qu'un full test (2,8 contre 2,0) : il reste dans l'exploration (un test de plus), pas dans la récolte.

*Le rythme des pods = tout ce qu'ils livrent* (full tests + déclinaisons), pas seulement les full tests. Dans le plan : full tests ≈ 3 par jour avec preuve ; déclinaisons selon la boîte de vrais gagnants ; le total plafonné à 10 par jour.

*G2 : déjà en partie.* Aujourd'hui, une G2 part d'une G1 « gagnante » (`docs/bleo.md` A9) : 10 k **ou r ≥ 2 une fois**. Le plan resserre seulement la définition du gagnant.

*Aura-t-on assez de gagnants avec la définition stricte ?*
- Les contenus « r ≥ 2 une fois » (822 en 9 semaines) ont reçu 4 197 passages ensuite, avec 5 à 6,5 % à 10 k : environ 250 posts à 10 k. Les mêmes créneaux en récolte (22 % à 10 k) en auraient donné environ 900.
- Ils gardent un passage de test de plus : ceux qui confirment (r ≥ 2 deux fois, 10,7 %) restent gagnants.
- Pour produire des gagnants, le meilleur créneau est le test d'import (11,8 %), puis la déclinaison d'un parent à 50 k et plus (10,8 %) et le full test avec preuve dans la niche (9-10 %). Le full test actuel (3,6 %) est le pire. Le plan déplace l'exploration vers les premiers : on produit **plus** de gagnants par créneau, pas moins.

## Plan d'action

Rien n'est écrit en production par l'analyste : chaque étape est à décider par Max, puis à faire par le moteur (BLEO) ou le chef des podz.

**Étape 0. Nettoyer la file (aujourd'hui, Max décide).**
- Labels anciens : archiver 505 full tests (tous sauf les 36 qui ont déjà un r ≥ 1) et 349 déclinaisons jamais publiées d'un parent jamais à 10 k (§H).
- Ailleurs : juger non gagnant, sans attendre, un contenu dont le 1er r mûr est sous 0,5.
- Ne pas toucher aux imports en attente (2 205 récents + 1 000 d'avant le 25/10) : ce sont les meilleurs tests (11,8 % à 10 k).

**Étape 1. Trois réglages (cette semaine, sans code).**
1. Valeurs de départ : full test 1,0 ; déclinaison 1,4 ; import 2,8. Une déclinaison pas testée passe d'un poids de 8 à 2,7, sous la récolte. Remettre en marche le recalcul du lundi.
2. Gagnant = 10 k, ou r ≥ 2 sur ses 2 premiers passages. Un r ≥ 2 isolé donne droit à un passage de test de plus.
3. Rythme : aucune hausse pour un pod sous r 1 ; smart-girl et alpha-male repassent de 37 à 10 contenus par jour.

**Étape 2. Le tirage (1 à 2 semaines, code BLEO).**
4. On sert ce qui a la meilleure chance mesurée de faire 10 k (le score du gagnant compte : 14 % à 10-30 k, 71 % à 1 M et plus), dans la limite du stock. Dans une langue, un gagnant passe avant ses propres déclinaisons.
5. La jauge compte le stock en vrais gagnants (couples gagnant × langue jamais servis). Elle ouvre l'exploration de 30 à 50 % quand le stock baisse, et la répartit selon le rendement mesuré entre tests d'imports, déclinaisons et full tests.
6. Les déclinaisons passent par la file à juger. Une G2 ne part que si sa G1 a fait 10 k.
7. Un perdant connu ne revient pas tant qu'il reste de la récolte.
8. Le rapport de BLEO sépare la vraie récolte (10 k) du reste.

**Étape 3. Les podz (en même temps que l'étape 1, règles d'écriture).**
9. Deux livraisons séparées, suivies chacune :
   - full tests : environ 3 par jour et par pod, avec une preuve externe (post de la niche à 200 k vues et plus, moins de 30 jours), dans la niche (statut, astuce cachée) ;
   - déclinaisons : seulement sur un gagnant à 10 k de la boîte, leur nombre suit le stock.
10. Au plus 10 contenus par jour et par pod.

**Comment on voit que ça marche (à 2 puis 4 semaines, labels anciens).**

| Indicateur | Aujourd'hui | Cible |
| --- | --- | --- |
| Posts à 10 k | 4,4 % | 8 à 10 % |
| Vraie récolte (10 k, langue neuve) dans les créneaux de valeur | 31 % | 50 % et plus |
| Tests en attente (flotte) | 5 002 | moins de 1 000 |
| Full tests à 10 k | 0-3,6 % | 8 % et plus |
| Nouveaux gagnants à 10 k par semaine (Sophia) | 60 à 160 | pas moins qu'avant |

Garde-fou : si les nouveaux gagnants baissent 2 semaines de suite, on monte la part d'exploration.

**Impact sur les autres labels qui utilisent BLEO.**
- Les créneaux sont ceux des comptes, et le pool d'un compte n'a que les contenus de ses labels (`docs/bleo.md`, pool et tirage). Changer les poids ne déplace donc aucun post d'un label à un autre : cela change seulement l'ordre à l'intérieur d'un label.
- Posts publiés du 16/11 au 2/12, labels de plus de 150 posts :

| Groupe | Labels (exemples) | Part des podz | % à 10 k | Effet du plan |
| --- | --- | --- | --- | --- |
| Labels d'imports | psychologiefaits (59,4 %), History (44,0 %), art_analyse (14,1 %), classic_study (1,3 %) | 0 à 19 % | 1-59 % | Positif ou neutre : leurs gagnants font déjà 10 k, leurs tests d'imports passent devant |
| Labels mixtes (cible) | alpha_male (12,6 %), smart_girl (6,9 %), RH, alpha_male_yellow, beau_smart_girl, weird_alpha, clean_study | 37 à 81 % | 1,7-12,6 % | C'est le but : la récolte et les imports reprennent leur place |
| Labels 100 % podz | Dorian (10,1 %), Sagace (5,5 %), mentalmaxxing, Fathomly, white_bg, polytay, Milly, cozy_girl, et les podz Calyra et Artura | 100 % | 0-10 % | **Risque**, voir ci-dessous |

- Les risques pour les labels 100 % podz, et la parade :
  - **Le quota fixe de full tests.** Ces labels n'ont rien d'autre à servir. Un quota de 3 par jour laisserait des créneaux vides, ou ferait revenir des perdants. Parade : le quota ne s'applique qu'aux labels qui ont de la récolte ou des imports. Un label sans stock garde toute son exploration (la jauge le fait si elle compte le vrai stock).
  - **La file à juger plafonnée à 30 %.** Milly, polytay et cozy_girl y sont déjà à 48-66 %. Y ajouter leurs déclinaisons bloquerait. Parade : plafond à 100 % pour un label sans stock de récolte.
  - **Gagnant = 10 k ou r ≥ 2 deux fois.** Ces labels font peu de 10 k : moins de gagnants, donc moins de déclinaisons et plus de full tests. C'est voulu, mais à suivre : appliquer d'abord aux labels mixtes, et aux labels 100 % podz après 2 semaines de mesure.
  - **Le rythme sur les vraies vues.** Un pod sous r 1 ne monte plus. Mais on ne descend jamais sous ce qu'il faut pour remplir les créneaux du label sans resservir de perdants.
- Les valeurs de départ et « le gagnant avant ses déclinaisons » ne jouent qu'à l'intérieur d'un label : sans risque pour les autres.

**Étude des labels 100 % podz (rapport `2026-12-05-labels-100-podz.md`) : le plan est différent pour eux.**
- 42 labels actifs, seulement 17 avec des posts (les 16 podz Calyra n'ont encore aucun passage). 2,9 % des posts à 10 k.
- Sur leurs 2 premiers passages : full test 1,1 % à 10 k ; remake 4,4 % ; G1 3,7 % ; G2 4,3 %. **Le remake fait 4 fois mieux que le full test.**
- Ensuite : un contenu à 10 k fait encore 8,5 % ; un r ≥ 2 dans ses 2 premiers passages, 3,0 % ; un r ≥ 2 tardif, 0,6 %.
- Créneaux : 38 % file à juger, 21 % déclinaisons pas jugées, 16,5 % r ≥ 2 seul, 14 % perdants (6 → 17 % par semaine), **10 % vrais gagnants**. Stock de récolte : 232 couples, environ 7 jours.
- Sur ces labels, chaque compte ne publie que le label : **r ≈ 1 par construction**. Le r ne sert pas à juger le label, seulement à comparer ses contenus.
- Ce qui change dans le plan pour ces labels :
  - gagnant = 10 k ou r ≥ 2 sur les 2 premiers passages : **oui** (≈ 41 créneaux par jour rendus, sans perte) ;
  - quota de 3 full tests par jour : **non**. Plus de remakes, et un plafond de part de full tests par label (par exemple 1 sur 3) ;
  - déclinaisons dans la file à juger : **non** tant que leur stock de 10 k est sous une semaine (sinon −15 % de posts à 10 k : les créneaux iraient à des perdants) ;
  - rythme : jugé sur le % à 10 k par rapport à la flotte des podz (14 jours, 30 posts mûrs au moins), **pas sur le r** ;
  - cas à part : relancer Fathomly (1,5 contenu par jour pour 54 créneaux, 43 % de répétitions) ; revoir cozy_girl et milly (50 % et 39 % de créneaux à des perdants, 0 % à 10 k) ; dorian et white_bg pas au-delà de 3 à 5 contenus par jour.

## Suivi des pistes précédentes

- **Audit n°2, sur le repli de BLEO** : corrigé. Ce n'est pas le repli. 62 % des « perdants resservis » sont un retard de verdict ; le reste vient de valeurs de départ trop hautes.
- **P60** (priorité à la récolte) : précisée par les propositions 1, 3 et 4.
- **P61** (couper le repli) : remplacée par la proposition 5.
- **P62** (seuil r ≥ 2, valeurs de départ) : confirmée. Les valeurs ne sont pas recalculées (`bleo_classes` vide).
- **P63** (moins de full tests) : chiffrée. Quota de la jauge à 30 % au minimum.
- **Nouvelles pistes :** P64 à P68 dans `SUIVI.md`.
