# Analyse du 2026-12-05 : audit des labels anciens (smart_girl, beau_smart_girl, weird_alpha et les autres)

**Données.** Sophia seule (`applications.slug = 'sophia'`), passages publiés, sans les rappels.
- Seuls les posts mûrs comptent, publiés il y a plus de 3 jours. La semaine du 30/11 est donc partielle : posts du 30/11 au 2/12.
- r = vues ÷ médiane du compte. Les médianes des comptes sont calculées du 20/09 à J-3, à partir de 5 posts.
- On juge un label à sa médiane de vues et à son % de posts à 10 k ; son r vaut environ 1 par construction.

**Labels audités :**

| Label | Créé le | Pod d'originaux |
| --- | --- | --- |
| smart_girl | 29/07 | `originaux_smart_girl` |
| beau_smart_girl | 29/07 | `originaux_beau_smart_girl` |
| weird_alpha | 29/07 | `originaux_weird_alpha` |
| alpha_male | 29/07 | `originaux_alpha_male` |
| alpha_male_yellow | 10/08 | `originaux_alpha_yellow` |
| RH | 28/09 | `originaux_rh` |
| white_bg | 05/10 | `page_blanche` |
| clean_study | 10/10 | `originaux_clean_study` |

**Hors champ :**
- classic_study est un label Micabo, sans compte Sophia actif.
- clean_girl_run et classic_girl_run sont des labels Calyra, sans aucun post.

**Points de comparaison :** psychologiefaits et History, les deux labels récents qui marchent.

**Périodes :**
- A = 26/10 au 8/11.
- B = 20/11 au 1/12.
- « 24 derniers jours » = du 11/11 au 2/12.

## En bref

1. **Ton impression est juste : tous les labels anciens ont été divisés par 2 à 3 depuis début novembre.**
   - Groupe des labels anciens : médiane 1 649 vues et 14,3 % à 10 k (semaine du 2/11), puis 876 et 5,3 % (23/11), puis 754 et 4,4 % (30/11).
   - Les posts sous 500 vues passent de 11 % à 30 %.
2. **Ce n'est ni les comptes, ni les langues.**
   - Sur les mêmes comptes (panel fixe A vs B), smart_girl passe de 2 146 à 1 060 vues de médiane et de 15,3 % à 5,4 % à 10 k. Même chute sur tous les labels.
   - La chute touche toutes les langues et tous les rangs de passage.
3. **La cause principale : les originaux des podz ont remplacé les imports, et ils sont devenus moyens.**
   - Part des podz dans les posts des labels anciens : 2 % (5/10), puis 42 % (2/11), puis 66 % (30/11).
   - Leur % à 10 k passe dans le même temps de 19,4 % à 1,1 %.
   - Les imports, eux, restent entre 10 et 15 % à 10 k toute la période.
   - Les imports ont été mis en pause du 26/10 au 8/11 sur tous les labels anciens, puis peu validés (smart_girl, semaine du 30/11 : 201 créés, 23 validés). Les podz sont validés à 100 % et leur volume a été multiplié par 10 à 17.
4. **Chaque pod d'originaux suit la même courbe** : fort au lancement, puis r sous 1 dès qu'il dépasse environ 150 posts par semaine.
   - smart_girl : r 1,66, 17,7 % à 10 k (2/11), puis r 0,64, 1,8 % (30/11).
   - weird_alpha : r 2,60 (12/10), puis 0,63.
   - alpha_yellow : r 4,57 (12/10), puis 0,63 et 0 % à 10 k.
   - Aujourd'hui, un original de pod fait **moins bien que la normale du compte** qui le poste (r 0,6 à 0,9).
5. **Classement des labels anciens (B, puis comptes) :**
   - alpha_male tient encore (12,8 % à 10 k sur le panel, 11 comptes stars).
   - smart_girl est moyen (5 %).
   - alpha_male_yellow et RH sont faibles (5-6 %).
   - weird_alpha, beau_smart_girl, white_bg et clean_study sont à plat (0,4 à 3,8 %).
6. **Les deux vrais gagnants de la flotte sont psychologiefaits et History.**
   - psychologiefaits : médiane 19 400 sur les comptes jeunes, 59 % à 10 k, médiane des comptes 29 250, 17 comptes stars.
   - History : 6 440 de médiane, 41 % à 10 k.
   - Les autres labels récents ne font pas mieux que les anciens. Le problème n'est donc pas « ancien vs neuf ».
7. **LoRA : 9 slideshows sur 10 sont originaux.** Le n°8 (langues) est une réécriture proche d'un post d'entraînement à 162 k vues. Voir la section « Vérification anti-copie ».

## Chiffres clés

### 1. Tendance par label (toute la flotte Sophia, par semaine)

| Label | Pic (semaine) | 23/11 | 30/11 (partiel) |
| --- | --- | --- | --- |
| smart_girl | 2 160 · 13,5 % (26/10) | 1 065 · 5,5 % | 806 · 4,7 % |
| beau_smart_girl | 1 626 · 10,5 % (31/08) | 775 · 2,4 % | 740 · 0,6 % |
| weird_alpha | 6 978 · 40,4 % (31/08) | 816 · 1,2 % | 685 · 0,6 % |
| alpha_male | 5 080 · 29,6 % (2/11) | — | 1 405 · 12 % |
| alpha_male_yellow | 2 246 · 11,1 % (26/10) | — | 740 · 2,3 % |
| RH | 4 291 · 24,9 % (26/10) | — | 774 · 6,1 % |
| white_bg | ~1 200 (oct.) | ~790 · 1-2 % | ~790 · 1-2 % |
| clean_study | 1 290 · 3,6 % (2/11) | — | 514 · 1,2 % |

Chaque case donne la médiane des vues, puis le % de posts à 10 k.

**Repères de flotte (B) :**
- Autres labels Sophia récents : environ 880 de médiane, 10-15 % à 10 k (tirés par psychologiefaits et History).
- Artura : 590-700. Calyra : 419. Micabo : environ 880.

### 2. Panel à comptes fixes : les mêmes comptes, en A puis en B

| Label | Comptes | Médiane A → B | % à 10 k A → B |
| --- | --- | --- | --- |
| alpha_male | 42 | 3 316 → 1 340 | 20,6 → 12,8 |
| smart_girl | 53 | 2 146 → 1 060 | 15,3 → 5,4 |
| RH | 21 | 2 436 → 821 | 18,4 → 6,2 |
| alpha_male_yellow | 35 | 1 867 → 906 | 10,4 → 5,0 |
| beau_smart_girl | 8 | 1 494 → 866 | 7,6 → 3,8 |
| weird_alpha | 27 | 1 808 → 797 | 7,9 → 1,5 |
| white_bg | 7 | 1 262 → 810 | — |

**Le nombre de comptes des labels anciens passe de 236 à 343.** Mais le panel montre que les mêmes comptes ont été divisés par deux : les comptes neufs n'expliquent pas la baisse. Le rapport du 2/11 disait l'inverse pour la baisse d'octobre ; ce n'est plus vrai pour celle de novembre.

### 3. Rang du passage et âge des comptes

- **Par rang du contenu**, la chute est la même partout, et le mélange des rangs n'a pas changé :
  - 1er passage : 1 316 · 5,9 % → 780 · 2,5 % ;
  - 16e à 40e passage : 2 736 · 18,7 % → 1 393 · 12,6 %.
- **Par âge du compte (B)** :
  - Labels anciens : environ 5-6 % à 10 k à tous les âges.
  - Labels récents : 19,1 % sur les comptes de moins de 14 jours, puis 4,6 % (14-30 j), 0 % (30-60 j) et 1,9 % (60 j et plus).
  - Leur avance vient donc des comptes neufs de psychologiefaits et History.
- **Labels anciens par âge du compte, depuis le 16/11 (% à 10 k) :**
  - alpha_male : 14,2 % sur les comptes anciens ;
  - smart_girl : 6,5-9,9 % ;
  - weird_alpha : 1,7-2,2 % ;
  - beau_smart_girl : 1,6-3,6 % ;
  - alpha_male_yellow : 1,3-4,7 % ;
  - white_bg : 0,4-2,4 %.

### 4. Langues

La chute touche toutes les langues. Elle est la plus forte sur les petits marchés, qui portaient les viraux. % à 10 k des labels anciens, A → B :

| Langue | A → B |
| --- | --- |
| lt | 64 → 5,5 |
| fi | 42,5 → 5,8 |
| ar | 40 → 12 |
| he | 30,8 → 6,9 |
| pl | 20,5 → 9,1 |
| el | 18,3 → 6,6 |
| hu | 17,8 → 8,2 |
| es | 17,8 → 6,0 |
| lv, ru, sv | même sens |
| en | 6,5 → 2,0 (médiane 747 → 563) |

**Dans la même langue en B, les labels récents font mieux** (% à 10 k, labels récents vs anciens) :
- tr : 16,9 vs 8,1 ;
- it : 15,0 vs 4,3 ;
- hu : 34,7 vs 8,2 ;
- ro : 17,6 vs 3,1.

La langue n'est donc pas la cause. C'est ce qu'on sert dans ces langues.

### 5. Origine des contenus : podz contre imports (24 derniers jours)

Chaque case donne le % de posts à 10 k, et le r médian quand il est connu.

| Label | Pod, full test | Pod, déclinaison | Import historique | Import frais |
| --- | --- | --- | --- | --- |
| smart_girl | r 0,69 · 2,0 % | r 0,91 · 6,6 % | 10,9 % | 9,2 % |
| beau_smart_girl | 1,3 % | 0,6 % | r 1,11 · 5,7 % | 8,6 % |
| weird_alpha | 1,0 % | 1,9 % | 3,5 % | — |
| alpha_male_yellow | 2,4 % | 1,3 % | — | r 1,20 · 13,1 % |
| RH | 3,1 % | 3,9 % | r 1,32 · 17,5 % | 16,7 % |
| alpha_male | r 0,61 · 2,2 % | 7,4 % | 13 % | 21,6 % |
| white_bg (page_blanche) | 0 % | 2,6 % | — | remake 1,1 % |
| clean_study | 2,2 % | 0,8 % | 7,1 % | — |

- **Partout, l'import fait 2 à 10 fois mieux que l'original de pod.**
- Les premiers originaux, ceux de la phase « historique », marchaient :
  - smart_girl : r 1,24 · 15,2 % ;
  - alpha_male : r 1,59 · 19,6 %.
- C'est le volume qui a tué la qualité, pas l'idée.

### 6. Le mélange des posts, semaine par semaine (labels anciens)

| Semaine | Part des podz | Podz, % à 10 k | Imports, % à 10 k |
| --- | --- | --- | --- |
| 05/10 | 2 % | 19,4 | — |
| 12/10 | 6 % | 14,6 | — |
| 19/10 | 14 % | 14,6 | 8,1 |
| 26/10 | 28 % | 11,8 | 15,3 |
| 02/11 | 42 % | 9,7 | 11,6 |
| 09/11 | 54 % | 7,3 | 12,7 |
| 16/11 | 61 % | 4,1 | 10,2 |
| 23/11 | 62 % | 2,3 | 10,8 |
| 30/11 | 66 % | 1,1 | — |

**C'est le graphe central de l'audit.** Les imports tiennent leur niveau ; les podz prennent les deux tiers des créneaux et s'effondrent. Le label moyen suit la part des podz.

### 7. Chaque pod, semaine par semaine

Chaque case donne le r médian, puis le % à 10 k. Le nombre de posts est entre parenthèses.

| Pod | 12/10 | 19/10 | 26/10 | 02/11 | 09/11 | 16/11 | 23/11 | 30/11 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| smart_girl | — | 2,17 · 22 % (18) | 1,57 · 17,5 % (97) | 1,66 · 17,7 % (192) | 1,21 · 11,7 % (334) | 0,91 · 5,9 % (506) | 0,72 · 4,3 % (467) | 0,64 · 1,8 % |
| beau_smart_girl | — | 4,99 · 30 % (10) | 1,20 · 6,9 % (29) | 1,09 · 2,1 % (142) | 1,00 · 0,7 % (145) | 0,96 · 0,4 % (234) | 0,79 · 1,5 % (275) | 0,73 · 1,0 % |
| weird_alpha | 2,60 · 18,8 % (48) | 1,76 · 8,1 % (148) | 1,42 · 7,4 % (217) | 1,01 · 4,1 % (315) | 0,94 · 2,0 % (342) | 0,82 · 2,3 % (391) | 0,71 · 0,5 % (391) | 0,63 · 0,8 % |
| alpha_male | — | — | 1,95 · 7,7 % (26) | 1,79 · 24,3 % (103) | 1,29 · 18,9 % (175) | 1,00 · 8,5 % (306) | 0,81 · 3,0 % (332) | 0,48 · 0,9 % |
| alpha_yellow | 4,57 · 50 % (12) | 3,51 · 33,8 % (74) | 1,65 · 14,5 % (220) | 1,17 · 11,2 % (241) | 0,92 · 6,6 % (396) | 0,86 · 2,7 % (477) | 0,76 · 0,5 % (430) | 0,63 · 0 % |
| RH | — | 1,41 · 14,3 % (21) | 1,44 · 21,1 % (95) | 0,91 · 12,1 % (157) | 1,04 · 9,9 % (304) | 0,84 · 5,4 % (463) | 0,73 · 3,7 % (401) | 0,62 · 2,1 % |
| clean_study | — | — | 2,39 · 0 % (10) | 1,45 · 4,5 % (112) | 1,07 · 3,7 % (134) | 1,03 · 3,0 % (134) | 0,76 · 1,9 % (160) | 0,68 · 0 % |
| page_blanche | 1,19 · 3,3 % (60) | 1,11 · 7,8 % (103) | 1,17 · 3,5 % (85) | 1,13 · 7,0 % (129) | 0,98 · 0,8 % (123) | 0,88 · 1,0 % (201) | 0,98 · 2,3 % (221) | 0,91 · 0 % |

**Lecture.** Chaque pod passe sous r 1 dès qu'il dépasse 150 à 300 posts par semaine. La règle « gagnant au r » de BLEO arrive trop tard : on a multiplié le volume avant de savoir si la recette tenait.

### 8. Production de contenus par semaine

- **Podz, nouveaux contenus validés par semaine (100 % de validation) :**
  - smart_girl : 13 → 222 ;
  - alpha_male : jusqu'à 196 ;
  - beau_smart_girl : environ 100 ;
  - clean_study : environ 80 ;
  - RH : environ 70 ;
  - weird_alpha : environ 63 ;
  - white_bg : 40-56.
- **Imports :**
  - pause complète du 26/10 au 8/11 sur les labels anciens ;
  - depuis, validation faible (smart_girl, semaine du 30/11 : 201 créés, 23 validés) ;
  - white_bg n'a jamais eu un seul import.

### 9. Verdicts BLEO (contenus créés depuis le 26/10, gagnants parmi les jugés)

| Label | Full tests | Déclinaisons | Imports / remakes | En attente |
| --- | --- | --- | --- | --- |
| smart_girl | 28/147 (19 %) | 88/218 (40 %) | 34/104 (33 %) | 300 décl. + 87 FT |
| beau_smart_girl | 30/154 (19 %) | 22/75 (29 %) | — | — |
| weird_alpha | 27/101 (27 %) | 39/120 (33 %) | — | — |
| alpha_male_yellow | 31/169 (18 %) | 66/192 (34 %) | — | — |
| RH | 31/143 (22 %) | 37/133 (28 %) | — | — |
| alpha_male | 19/115 (17 %) | 55/128 (43 %) | 56/153 imports (37 %) | — |
| white_bg | 18/72 (25 %) | 36/54 (67 %) | 15/27 remakes (56 %) | — |
| clean_study | 23/81 (28 %) | 25/68 (37 %) | — | — |

**Alerte.** BLEO déclare « gagnants » 30 à 67 % des déclinaisons, alors que les mêmes pods font 0 à 7 % à 10 k et un r médian sous 1. Exemple : white_bg, 67 % de déclinaisons gagnantes, 0 à 2,6 % à 10 k.
- Le seuil de gagnant est trop bas pour des labels dont la normale est à 800 vues. Un gagnant y vaut à peine la normale d'un bon compte.
- Ces faux gagnants sont resservis, ce qui entretient la boucle.

### 10. Comptes

| Label | Actifs | Médiane des médianes de compte | Stars / bien / passables / mauvais | Créés il y a moins de 21 j |
| --- | --- | --- | --- | --- |
| alpha_male | 99 | 1 625 | 11 / 40 / 34 / 4 | 23 |
| smart_girl | 83 | 1 160 | 2 / 31 / 34 / 6 | 14 |
| weird_alpha | 62 | 851 | 1 / 23 / 25 / 8 | 12 (10 sous 500) |
| beau_smart_girl | 57 | 802 | 0 / 15 / 28 / 8 | 18 |
| white_bg | 21 | 791 | 6 mauvais | 2 (5 sous 500) |
| alpha_male_yellow | 65 | 778 | 2 / 29 / 23 / 6 | 12 (10 sous 500) |
| RH | 61 | 778 | 0 / 17 / 28 / 7 | 11 (11 sous 500) |
| clean_study | 47 | 741 | — | 24 |
| *psychologiefaits* | 39 | **29 250** | **17 stars** | 33 |
| *History* | 28 | **5 941** | **7 stars** | 21 |

**Les comptes neufs des labels faibles démarrent mal** : 10 sur 12 sous 500 vues de médiane chez alpha_male_yellow et weird_alpha, 11 sur 11 chez RH. Les mêmes comptes neufs mis sur psychologiefaits démarrent à 19 400.

### 11. Ce qui marche et ce qui flop dans les labels (24 derniers jours, au moins 3 passages)

**smart_girl**
- Tops, surtout des imports :
  - « Free ways to become disgustingly educated (without a degree) » : médiane 15 300 ;
  - une liste de bonnes manières japonaises : 13 600, max 212 700 ;
  - « hobbies that make you insanely attractive » : 11 100 ;
  - un post serbe « soignée et intelligente à l'école » ;
  - un seul pod dans le haut : « deja de decir «muy»… » (10 700).
- Flops, tous des pods :
  - « how to become an outrageously smart critical thinker » ;
  - « las mujeres que descubrieron cómo funciona el universo » ;
  - « comment les abeilles font du miel ».

**beau_smart_girl**
- Tops :
  - le pod allemand « Fragen im Unterricht » (6 691) ;
  - « secret habits i stole from girls who always look put together » (5 584).
- Flops : des pods en slovène et en turc (270-364).

**weird_alpha**
- Tops :
  - le pod russe « странные психотрюки » (6 479) ;
  - « strange mind tricks that work on almost everyone » (22 passages, médiane 3 956, max 73 300).
- Flops :
  - « things people notice before you even speak » (154) ;
  - « mental shifts that make you completely unbothered » (295).

**Ce qui revient :**
- Les tops sont des listes concrètes et « secrètes » : manières, astuces, psychotrucs, « sans diplôme ».
- Les flops sont des sujets de culture générale (abeilles, femmes scientifiques) ou du développement personnel abstrait (« mental shifts », « critical thinker »).

## Ce qui marche

- **Les imports dans les labels anciens** : 4 à 22 % à 10 k selon le label (9-22 % sur smart_girl, alpha_male, alpha_male_yellow et RH), stables depuis octobre.
- **alpha_male** reste le meilleur label ancien : 11 comptes stars, 12,8 % à 10 k sur le panel, imports frais à 21,6 %.
- **RH en import** : r 1,32, 17,5 % à 10 k. C'est le pod RH qui le tire vers le bas.
- **Les originaux au lancement** : r 1,5 à 4,5 tant que le pod reste sous environ 100 posts par semaine.
- **psychologiefaits et History**, de loin, sur les comptes neufs comme anciens.

## Ce qui ne marche pas

- **Les originaux de podz en volume** : r 0,5 à 0,9, 0 à 2 % à 10 k cette semaine, sur les 8 pods des labels anciens.
- **weird_alpha, beau_smart_girl, white_bg et clean_study** en entier : moins de 4 % à 10 k, médiane de compte sous 860.
- **Les comptes neufs posés sur ces labels** : 80 à 100 % restent sous 500 vues de médiane.
- **L'anglais** sur les labels « fille qui étudie » : 2 % à 10 k, comme le disait déjà P45.

## Alertes

1. **Gagnants BLEO trop larges** : 40-67 % des déclinaisons sont gagnantes, alors que ces pods font 1-7 % à 10 k. Le resservi entretient le volume des podz.
2. **Le retard de jugement** sur smart_girl : 300 déclinaisons et 87 full tests en attente. On publie des contenus non jugés à plein volume.
3. **La pause des imports** du 26/10 au 8/11, puis leur validation à 11 % (23/201), alors qu'ils sont 2 à 10 fois meilleurs que les podz sur ces labels.

## Vérification anti-copie du LoRA (`analyse/lora-girl-aesthetic/`)

Les 10 slideshows écrits par le LoRA ont été comparés aux **1 758 posts** du corpus nettoyé (pas seulement aux 400 d'entraînement) :
- part des suites de 8 mots déjà présentes dans un post du corpus ;
- accroche identique ;
- similarité de texte avec le post le plus proche.

| Deck | 8-grammes copiés | Accroche identique | Similarité max |
| --- | --- | --- | --- |
| 1-7, 9, 10 | 0 à 1,6 % | aucune | 0,01 à 0,07 |
| **8 (langues)** | **7,4 %** | non, mais même titre | **0,21** |

- **Les 9 autres sont des textes neufs**, pas du copier-coller.
- **Le n°8 réécrit de près un post d'entraînement à 162 100 vues**, « 6 Languages That Open the Most Doors Internationally » : même titre, mêmes langues dans un ordre proche. Le passage commun le plus long est « languages that open the most doors internationally 1 english the global language of business ».
- La consigne donnée au LoRA reprenait le sujet exact de ce post, ce qui l'a poussé à le ressortir. À ne pas publier tel quel.
- Résultat cohérent avec l'éval : le checkpoint choisi est celui de l'époque 1, avant la mémorisation (NLL test 1,635 contre 1,713 à l'époque 3).

## À améliorer

1. **Plafonner la part des podz à 30 % des passages de chaque label ancien**, tant que le pod n'est pas au-dessus de r 1,1 sur 2 semaines. Rendre les créneaux libérés aux imports gagnants.
   - Qui : moteur (BLEO), chef des podz.
   - Gain attendu : en revenant au mélange du 26/10 (28 % de podz), le groupe des labels anciens remonte d'environ 4,4 % à 9-10 % à 10 k, soit à peu près 2 fois plus de viraux à volume égal.
   - Comment on saura : le tableau 6 (part des podz et % à 10 k par origine), chaque semaine.
2. **Relancer les imports sur les labels anciens et revoir le taux de validation** (11 % sur smart_girl).
   - Qui : sourcing et validation.
   - Gain : les imports frais font 9 à 22 % à 10 k contre 1-7 % pour les podz.
   - Comment on saura : imports validés par semaine et par label (≥ 60 visés sur smart_girl et alpha_male), et leur % à 10 k.
3. **Couper ou réduire fortement les pods faibles** : weird_alpha, beau_smart_girl, alpha_yellow, page_blanche et clean_study, tous à r ≤ 0,76 et ≤ 1,5 % à 10 k depuis 2 semaines.
   - Les ramener à environ 20 nouveaux contenus par semaine (le volume où ils battaient leur normale), seulement sur les familles des tops du §11.
   - Qui : chef des podz.
   - Gain : environ 1 500 créneaux par semaine rendus aux imports et aux labels qui marchent.
   - Comment on saura : r médian du pod ≥ 1,2 à petit volume, sinon arrêt.
4. **Garder smart_girl, alpha_male et RH, mais en import d'abord**, avec un pod limité à ses formats qui marchent.
   - smart_girl : listes « disgustingly educated », manières, hobbies attirants, conseils de langue concrets (« deja de decir muy »).
   - Plus de culture générale (abeilles, femmes scientifiques).
   - Qui : pod smart_girl, pod alpha_male, pod RH.
   - Comment on saura : le % à 10 k des originaux de la semaine, ≥ 8 % visé.
5. **Relever le seuil de gagnant BLEO pour ces labels** (P55 propose r ≥ 3 ou 10 k pour l'anglais) et trier le retard d'attente de smart_girl avant d'en produire plus.
   - Qui : moteur (BLEO).
   - Gain : arrêter de resservir des déclinaisons à 800 vues.
   - Comment on saura : la part de gagnants parmi les déclinaisons revient vers le % réel de percée (10-20 %), et l'attente passe sous 100.
6. **Mettre les nouveaux comptes sur psychologiefaits et History, plus sur les labels faibles.** Basculer en priorité les comptes de moins de 21 jours qui sont sous 500 vues de médiane : 10 sur alpha_male_yellow, 10 sur weird_alpha, 11 sur RH et 5 sur white_bg.
   - Qui : admin (`compte_labels`).
   - Gain : un compte neuf démarre à 19 400 de médiane sur psychologiefaits, contre moins de 500 aujourd'hui.
   - Comment on saura : la médiane des comptes basculés à J+14.
7. **Ne pas publier le deck LoRA n°8** tel quel. Les 9 autres peuvent passer en full test.

## Suivi des pistes précédentes

- **P12** (originaux weird_alpha prometteurs) : à fermer en négatif. r 2,60 (12/10), puis 0,63 (30/11), 0,5-0,8 % à 10 k à 390 posts par semaine.
- **P42** (stats des podz en baisse) : confirmée et aggravée. Ce n'est plus l'effet des comptes : sur un panel fixe, les mêmes comptes sont divisés par 2. C'est la qualité moyenne des originaux à fort volume. Nouvelle piste P56.
- **P45** (sortir les comptes anglais des labels « fille qui étudie ») : confirmée (en, 2 % à 10 k en B). Élargie à tous les comptes neufs des labels faibles (P59).
- **P24** (réserves tendues sur white_bg, beau_smart_girl et alpha_male_yellow) : n'est plus le problème. Ces labels ont été remplis par les podz, et c'est ce remplissage qui les fait baisser.
- **P55** (seuil de gagnant fort) : appuyée par l'alerte 1. À étendre aux labels anciens, toutes langues.

**Nouvelles pistes :** P56 à P59 dans `SUIVI.md`.
