# BLEO et podz : diagnostic et plan (version consolidée)

*5 décembre 2026. Analyste, lecture seule de la base de prod.*

Ce rapport remplace les plans des audits n°2 et n°3 du même jour. J'ai tout repris depuis les données.
- Le §1 corrige mes erreurs.
- Chaque constat donne le nombre de posts, l'intervalle de confiance à 95 % et un niveau de certitude.
- Les comparaisons sont faites dans les mêmes semaines, parce que tout baisse depuis début novembre.

## En bref

1. **Les full tests des 7 anciens podz ne trouvent plus de gagnants.**
   - Depuis le 9/11, 0,4 % de leurs posts passent 10 k : 6 sur 1 467 [0,2-0,9].
   - Dans les mêmes labels et les mêmes semaines (16/11-2/12), les tests d'imports font 11,6 % (744 posts).
   - Les podz en livrent pourtant 63 par jour, soit 46 % de leurs livraisons.
   - *Certitude haute.*
2. **Les imports frais sont la meilleure source de nouveaux gagnants.**
   - Un import testé dans ses 10 premiers jours fait 11,7 % à 10 k (727 posts).
   - Il trouve 9,9 nouveaux gagnants pour 100 créneaux. Une déclinaison en trouve 2,0, un full test 0,2.
   - Il n'en arrive que 78 à 234 par semaine.
   - *Certitude haute.*
3. **Le seul signal fiable, c'est 10 k.**
   - Un contenu qui a déjà fait 10 k refait 13,9 % de posts à 10 k.
   - Un contenu qui n'a qu'un r ≥ 2 en refait 2,2 à 2,9 %, comme un contenu à r 1-2 (2,5 %).
   - Or 715 des 1 445 familles « gagnantes » de ces labels ne le sont que par un r ≥ 2 isolé.
   - *Certitude haute.*
4. **On garde les déclinaisons.**
   - Elles trouvent 10 fois plus de nouveaux gagnants que les full tests : 2,0 contre 0,2 pour 100 créneaux.
   - Mais une G2 ne vaut que si sa G1 a fait 10 k : 9,7 % dans ce cas, 2,3 % si la G1 n'a eu qu'un r ≥ 2.
   - *Certitude haute pour la G2.*
5. **BLEO sert déjà la récolte selon son score.**
   - Le poids au tirage d'un gagnant à 100-300 k vaut 18 fois celui d'un gagnant à 10-30 k.
   - Le vrai frein, c'est le stock : dans les grandes langues (tr, de, el, it, en), il ne tient que 6 à 12 jours.
   - *Certitude haute.*
6. **Les valeurs par défaut des classes sont fausses.**
   - Le recalcul du lundi a été prévu, mais jamais codé.
   - La règle de BLEO donne : podz 1,3 au lieu de 2,7 ; accroche gagnante 1,5 au lieu de 2,0 ; livre 2,3 au lieu de 4,0. L'import (2,0) est juste.
   - *Certitude haute.*
7. **Tout baisse depuis début novembre.**
   - Posts à 10 k des labels mixtes : 13,0 % la semaine du 2/11, 5,4 % celle du 23/11.
   - Dans le même temps, les comptes qui publient passent de 257 à 327-359, et les vues médianes de 1 545 à 873.

**Le plan en une phrase.**
- Couper les full tests en masse.
- Ne compter comme gagnant qu'un 10 k ou un r ≥ 2 confirmé.
- Corriger les valeurs par défaut.
- Garder les déclinaisons des familles à 10 k.
- Faire entrer plus d'imports frais.
- Sans plus d'imports, on gagne environ 20 % de posts à 10 k, mais on perd environ 20 % de nouveaux gagnants (§5).

## 1. Ce que je corrige

Plusieurs de mes chiffres et propositions d'aujourd'hui étaient faux ou mal posés. Voici la liste complète. Le reste du rapport n'utilise que des chiffres vérifiés.

| # | Ce que j'ai dit | Ce qui est vrai |
| --- | --- | --- |
| 1 | Archiver 349 déclinaisons jamais publiées | **Retiré.** Une déclinaison d'une famille gagnante ne passe pas par la file à juger : elle va directement au tirage. Les archiver ne réduit donc pas le retard. Et elles trouvent 10 fois plus de nouveaux gagnants que les full tests (2,0 contre 0,2 pour 100 créneaux). |
| 2 | « Les mêmes créneaux en récolte auraient donné 900 posts à 10 k » | Je comparais des posts à 10 k, pas des nouveaux gagnants. La récolte sert un gagnant qui existe déjà : elle ne crée aucun gagnant. |
| 3 | « Le repli de BLEO sert des perdants » (audit n°2) | 62 % de ces posts étaient des contenus dont le verdict n'était pas encore connu au tirage. Le reste vient des valeurs par défaut trop hautes (§3.8). |
| 4 | « Ne plus pénaliser les gagnants pour la fatigue et l'âge » | **Abandonné.** Les deux effets sont réels. Fatigue de famille dans la langue : 23,1 %, puis 16,8 %, puis 11,1 % à 10 k (0, 1-2, 3 passages et plus). Âge : 24,9 % avant 45 jours, 20,1 % après. |
| 5 | « Les originaux d'avant BLEO » dans le retard | 97 % sont de vieux imports (1 000 sur 1 028). |
| 6 | « Ne pas supprimer les imports en attente : ce sont les meilleurs tests » | Vrai seulement des imports frais. Sur la même période (19/10-15/11) : 11,9 % à moins de 10 jours, 3,2 % au-delà de 30 jours. BLEO ne teste déjà plus les imports de plus de 30 jours. |
| 7 | Valeurs par défaut : « import 2,8 ; full test 0,99 » | Faux. Avec la règle de BLEO : import 2,00 (juste aujourd'hui), podz 1,30, accroche gagnante 1,51, livre 2,29. |
| 8 | « Une déclinaison pèse 8 au tirage, une récolte 2,9 » | 8 est un maximum (2,0³). En médiane, une déclinaison pèse 3,4 et une récolte 2,3. Le poids d'une récolte monte avec son score. Le vrai problème : le volume de déclinaisons et le stock de récolte des grandes langues. |
| 9 | « Avec preuve : 20 % à 10 k ; full tests : 3,6 % » | Confondu avec la date. La même semaine (26/10), les originaux avec preuve font 7,8 % et les full tests 6,2 %. L'effet de la preuve n'est pas démontré. |
| 10 | « r ≥ 2 sur les 2 premiers passages : 10,7 % ensuite » | Sur la période récente : 6,2 à 8,0 % (151 posts). Après un r ≥ 2 isolé : 2,2 à 2,9 %. |
| 11 | 100 % podz : « remake 4,4 %, full test 1,1 % » | Ce chiffre mélange deux périodes. Depuis le 16/11 : déclinaison 3,9 %, remake 2,4 %, full test 0,9 %. |
| 12 | « La récolte s'use en 7 semaines » (audit n°2) | Vrai en moyenne, faux là où ça compte. Le stock tient 6 à 12 jours en tr, de, el, it et en, mais plus de 100 jours dans les petites langues. |
| 13 | « smart_girl et alpha_male passent de 37 à 10 contenus par jour » | `par_jour` compte toutes les livraisons du podz : full tests et déclinaisons. Il faut couper les full tests, pas les déclinaisons (§5, étape 1). |
| 14 | « Les tests d'imports font 11,6 % » | Le chiffre varie beaucoup : 5,0 %, 17,1 % puis 6,3 % selon la semaine. Mais depuis le 9/11, ils battent les full tests chaque semaine. |

## 2. Comment BLEO décide

Rappel court, vérifié dans le code et dans les réglages du 5/12.

- **Chaque jour à 14 h (heure de Paris)**, BLEO remplit les créneaux du lendemain. Le 5/12 : 1 274 créneaux sur 637 comptes.
- **Deux files par label.**
  - La **file à juger** reçoit les tests.
    - 2 passages par contenu neuf, au plus 30 % des créneaux du label.
    - Elle sert le plus récent d'abord.
    - Un import de plus de 30 jours n'y entre plus. Un contenu de podz y entre toujours.
  - La **file valeur** reçoit tout le reste.
- **Valeur d'un contenu dans une langue** (file valeur) :
  - la **forme** est la moyenne de ses r (plafonnés à 20), avec 2 « r fictifs » égaux à la valeur par défaut de sa classe ;
  - × 0,6 par passage déjà fait dans cette langue ;
  - × 0,75 par passage de son thème dans la langue (60 jours) ;
  - × 0,7 après 45 jours.
- **Tirage** : chaque contenu a une chance proportionnelle à (valeur × facteur)³. Le facteur vaut 1 pour un gagnant, 0,35 sinon (depuis le 4/12).
- **Verdict d'une famille.**
  - Elle est gagnante, à vie, dès qu'un passage mûr fait 10 000 vues **ou** r ≥ 2.
  - Elle est non gagnante après 2 r mûrs sans l'un ni l'autre.
- **Une déclinaison d'une famille gagnante n'est pas testée.** Elle va directement au tirage valeur, avec le facteur 1 et la valeur par défaut de sa classe (accroche gagnante : 2,0).
- **Les podz.**
  - Voie 1 (les 7 anciens, plus adhd et art_histoire) :
    - le chef fixe `par_jour` (toutes les livraisons du podz) ;
    - la jauge demande 30 à 50 % de full tests, selon le stock de la boîte ;
    - le reste, ce sont des déclinaisons de la boîte.
  - Voie 2 (labels 100 % podz) : l'OS calcule le rythme sur ce que mangent les comptes, avec un stock cible de 10 jours.

**Deux mesures à ne jamais confondre.**
- **Posts à 10 k** : la part des posts qui font 10 000 vues. C'est ce que rapporte la récolte : des vues aujourd'hui.
- **Nouveaux gagnants pour 100 créneaux** : le premier passage d'un contenu à 10 k. C'est le travail des tests et des déclinaisons : les gagnants de demain. La récolte en fait 0, par définition.

## 3. Labels mixtes : le diagnostic

Périmètre : smart_girl, beau_smart_girl, weird_alpha, alpha_male, alpha_male_yellow, RH et clean_study (Sophia). 462 comptes actifs dans 29 langues. On compte les posts mûrs (72 h), sans les rappels.

### 3.1 Où vont les créneaux, et ce qu'ils rendent

Posts publiés du 16/11 au 2/12 : 9 642 posts mûrs, dont 6,3 % à 10 k. Le statut est celui du contenu au moment du tirage.

| Catégorie | Part des créneaux | Posts à 10 k [IC 95 %] | Nouveaux gagnants pour 100 créneaux |
| --- | --- | --- | --- |
| Récolte d'imports (gagnant 10 k, langue neuve) | 14,4 % | 18,4 % [16,4-20,5] | 0 |
| Récolte de podz | 6,8 % | 10,4 % [8,3-13,0] | 0 |
| Import à 10 k resservi dans une langue | 5,6 % | 8,2 % [6,2-10,8] | 0 |
| Podz à 10 k resservi dans une langue | 2,1 % | 5,5 % [3,1-9,5] | 0 |
| Tests d'imports | 7,7 % | 11,6 % [9,5-14,1] | **9,8** |
| Imports pas encore jugés | 2,4 % | 9,5 % | 2,2 |
| r ≥ 2 deux fois | 1,6 % | 6,2 à 8,0 % | 4,7 à 6,9 |
| Déclinaisons pas encore jugées | 24,0 % | 2,6 % [2,0-3,3] | 2,0 |
| r ≥ 2 une seule fois | 14,5 % | 2,7 à 2,9 % | 1,6 à 2,6 |
| Perdants jugés | 6,7 % | 0,9 à 2,8 % | 0,7 (podz) |
| Contenus de podz pas encore jugés | 1,7 % | 1,2 % | — |
| **Full tests des podz** | **12,6 %** | **0,2 % [0,1-0,7]** | **0,2** |

Lecture :
- 58 % des créneaux rendent 0,2 à 2,9 % à 10 k : déclinaisons, r ≥ 2 isolés, perdants, full tests et podz pas encore jugés.
- La récolte et les gagnants resservis prennent 29 % des créneaux et rendent 5,5 à 18,4 %.
- Les tests d'imports sont les seuls à rendre les deux : des vues (11,6 %) et des nouveaux gagnants (9,8 pour 100).
- *Certitude haute* : près de 10 000 posts, et des écarts bien plus grands que les intervalles.

### 3.2 Semaine par semaine

Posts à 10 k, par semaine de publication :

| Semaine | Tous les posts | Récolte d'imports | Import 10 k resservi | Tests d'imports | Déclinaisons non jugées | r ≥ 2 isolé (podz) | Full tests des podz |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 2/11 | 13,0 % | 34,4 % | 11,6 % | 4,5 % | 7,7 % | 14,6 % | 5,4 % |
| 9/11 | 9,4 % | 22,2 % | 9,8 % | 5,0 % | 3,8 % | 6,2 % | 2,8 % |
| 16/11 | 7,7 % | 22,2 % | 6,8 % | 17,1 % | 3,6 % | 2,4 % | 0,8 % |
| 23/11 | 5,4 % | 15,2 % | 8,9 % | 6,3 % | 2,0 % | 2,9 % | 0,0 % |
| 30/11 (3 jours mûrs) | 4,5 % | 17,7 % | 7,7 % | 0,0 % (34 posts) | 0,6 % | 2,4 % | 0,4 % |

Ce qui tient chaque semaine depuis le 9/11 :
- les tests d'imports battent les full tests des podz : 5,0 contre 2,8 ; 17,1 contre 0,8 ; 6,3 contre 0,0 ;
- un import à 10 k resservi bat une déclinaison non jugée : 9,8 contre 3,8 ; 6,8 contre 3,6 ; 8,9 contre 2,0 ;
- la récolte reste la meilleure catégorie (15 à 22 %).

Ce qui ne tient pas :
- le niveau des tests d'imports varie de 5 à 17 % selon la semaine ;
- la semaine du 2/11, les full tests (5,4 %) faisaient encore mieux que les tests d'imports (4,5 %).

Pourquoi tout baisse :

| Semaine | Comptes qui publient | Vues médianes | r médian | Posts à 10 k |
| --- | --- | --- | --- | --- |
| 26/10 | 208 | 1 673 | 1,03 | 9,8 % |
| 2/11 | 257 | 1 545 | 0,99 | 13,0 % |
| 9/11 | 284 | 1 314 | 0,94 | 9,4 % |
| 16/11 | 359 | 1 079 | 0,86 | 7,7 % |
| 23/11 | 327 | 873 | 0,81 | 5,4 % |

- Les comptes neufs ont peu de vues : plus il y en a, moins on fait de 10 k.
- Le r médian baisse aussi (1,03 → 0,81) : les posts font moins bien que l'historique de leur propre compte. Une partie de la baisse vient donc de ce qu'on sert.
- *Certitude moyenne sur la cause.*

### 3.3 Les full tests des anciens podz

Contenus créés depuis le 9/11, sur leurs 2 premiers passages mûrs. Livraisons du 28/11 au 4/12.

| Podz | Full tests : posts · % à 10 k | Déclinaisons : posts · % à 10 k | Livraisons par jour · dont full tests |
| --- | --- | --- | --- |
| smart_girl | 279 · 0,4 % | 370 · 4,6 % | 36,1 · 13,4 |
| alpha_male | 228 · 1,8 % | 263 · 4,9 % | 30,3 · 9,1 |
| beau_smart_girl | 282 · 0,4 % | 95 · 1,1 % | 18,0 · 14,7 |
| alpha_male_yellow | 243 · 0,0 % | 315 · 1,6 % | 18,0 · 7,1 |
| clean_study | 118 · 0,0 % | 101 · 0,0 % | 13,0 · 7,3 |
| weird_alpha | 138 · 0,0 % | 189 · 1,6 % | 11,1 · 4,4 |
| RH | 179 · 0,0 % | 190 · 2,6 % | 11,0 · 7,1 |
| **Total** | **1 467 · 0,4 % [0,2-0,9]** | **1 523 · 2,9 % [2,2-3,9]** | **137,6 · 63,3** |

- Les full tests font 0 à 1,8 % dans chaque podz, et pèsent 46 % des livraisons.
- La production des 7 podz est passée de 20 contenus par semaine (semaine du 5/10) à 826-857 (semaines du 23 et du 30/11), soit × 40.
  - Dans le même temps, leurs full tests passent de 6,2 % à 10 k (cohorte du 26/10) à 0,0 % (cohorte du 23/11).
  - Avant le 9/11, les sujets « statut » et « astuce cachée » faisaient 13 à 16 %. Depuis, tous les sujets font 0 à 3 %.
- Est-ce le volume, le choix des sujets ou la baisse générale ? Ces données ne permettent pas de le dire.
- *Certitude haute sur le constat, basse sur la cause.*
- `par_jour` (`pods/rythme.json`) compte toutes les livraisons du podz.
  - Le 4/12, Adrien a divisé par deux weird_alpha (7), alpha_male_yellow (9) et beau_smart_girl (9), sans hausse automatique.
  - smart_girl et alpha_male restent à 37, RH à 11, clean_study à 13.

### 3.4 Les imports frais

| Âge de l'import au test | Période | Posts | Posts à 10 k | Nouveaux gagnants pour 100 créneaux |
| --- | --- | --- | --- | --- |
| moins de 10 jours | 16/11-2/12 | 727 | 11,7 % [9,6-14,2] | 9,9 |
| moins de 10 jours | 19/10-15/11 | 59 | 11,9 % | — |
| 10 à 30 jours | 19/10-15/11 | 137 | 5,1 % | — |
| plus de 30 jours | 19/10-15/11 | 370 | 3,2 % | — |

- Ce que rapporte chaque contenu testé, en nouveaux gagnants :
  - un import frais : environ 0,2 (2 passages de test) ;
  - un full test : 0,004 ;
  - une déclinaison : 0,02 à 0,04.
- Imports valides arrivés par semaine dans ces labels, en novembre : 78, 196, 234 et 98.
- Le retard : 1 181 imports « à juger », dont 1 032 ont plus de 30 jours.
  - BLEO ne les testera plus, donc ils ne prennent aucun créneau.
  - Les archiver ne change que le compteur.
- *Certitude haute* : les imports frais sont la meilleure source.
- *Certitude moyenne* sur le niveau exact (5 à 17 % selon la semaine).

### 3.5 Qui est vraiment gagnant ?

Passages de la file valeur du 16/11 au 2/12, selon le meilleur résultat déjà connu du contenu au tirage.

| Meilleur résultat déjà connu | Labels mixtes : posts à 10 k (posts) | Labels 100 % podz |
| --- | --- | --- |
| r < 1 | 1,5 % (658) | 0,8 % (131) |
| r de 1 à 2 | 2,5 % (398) | 1,4 % (219) |
| r de 2 à 3, sans 10 k | 2,2 % (450) | 0,0 % (78) |
| r de 3 à 5, sans 10 k | 2,9 % (559) | 0,0 % (107) |
| r ≥ 5, sans 10 k | 4,6 % (503) | 3,1 % (163) |
| **10 k** | **13,9 % (2 692)** | 2,7 % (293) |

Labels d'import, même période :
- après un 10 k : 42,2 % (287 posts) ;
- après un r ≥ 2 sans 10 k : 4,2 % (72) ;
- sous r 2 : 7,2 % (83).

Ce qu'on en tire :
- **Un r ≥ 2 sans 10 k ne prédit rien.** Dans les labels mixtes : 2,2 % entre 2 et 3, 2,9 % entre 3 et 5, contre 2,5 % entre 1 et 2. Seul le 10 k sépare vraiment (13,9 %).
- **Combien de gagnants par semaine** dans les labels mixtes :
  - avec la règle actuelle, 134 à 245 contenus deviennent gagnants chaque semaine ;
  - plus de la moitié (52 à 69 %) ne le sont que par un r ≥ 2 isolé ;
  - le nombre de nouveaux gagnants à 10 k est de 59 à 109 par semaine (2/11-23/11).
- **Familles gagnantes de BLEO** dans ces labels : 1 445.
  - 664 par un 10 k.
  - 66 par un r ≥ 2 sur deux passages.
  - 715 par un r ≥ 2 isolé (49 %).
- Un r ≥ 2 isolé se confirme au passage suivant une fois sur trois : 29,7 % font r ≥ 2 ou 10 k (1 306 cas).
- **Réponse à « on n'aura pas assez de 10 k ? ».**
  - Les r ≥ 2 isolés ne sont pas des posts qui marchent : ensuite, ils font 2 à 3 %, comme une déclinaison non jugée.
  - Les posts qui marchent sont les 10 k (13,9 %) et les r ≥ 2 confirmés (6 à 8 %).
  - Il reste 602 familles à 10 k ouvertes dans les boîtes des 7 anciens podz.
- *Certitude haute* (plus de 2 500 passages).

### 3.6 Les déclinaisons

Déclinaisons créées depuis le 1/11, sur leurs 2 premiers passages, selon le parent au moment de la création :

| | Parent à 10 k | Parent à r ≥ 2 seulement |
| --- | --- | --- |
| G1 | 6,6 % [4,2-10,0] (290 posts) | 4,6 % [2,8-7,6] (305) |
| G2 | **9,7 % [5,5-16,6]** (113) | **2,3 % [1,0-5,3]** (215) |

- **Une G2 n'est utile que si sa G1 a fait 10 k.**
  - Aujourd'hui, une G2 part dès que sa G1 est « gagnante », c'est-à-dire 10 k **ou** r ≥ 2.
  - Réponse à « c'est pas déjà le cas ? » : non.
  - *Certitude haute* : les deux intervalles ne se touchent pas.
- Pour une G1, l'écart (6,6 contre 4,6 %) n'est pas sûr. *Certitude basse.*
- Par créneau, une déclinaison non jugée rend 2,6 % à 10 k et 2,0 nouveaux gagnants pour 100 créneaux. C'est 10 fois plus que les full tests : **on les garde**.
- Elles prennent 24 % des créneaux. Avec la valeur par défaut corrigée (§3.8), leur poids maximal passe de 8,0 à 3,4.

### 3.7 La récolte

**Le score compte déjà.** Récolte d'imports dans les labels mixtes, du 20/10 au 1/12, selon le meilleur passage du gagnant :

| Meilleur passage du gagnant | Posts | Posts à 10 k | Valeur au tirage (médiane) | Poids au tirage (médiane) |
| --- | --- | --- | --- | --- |
| 10-30 k | 1 118 | 14,5 % [12,5-16,7] | 2,38 | 13,5 |
| 30-100 k | 1 073 | 25,0 % [22,5-27,7] | 4,43 | 86,7 |
| 100-300 k | 412 | 37,1 % [32,6-41,9] | 6,22 | 240,6 |
| 300 k et plus | 47 | 36,2 % [24,0-50,5] | 5,16 | 137,6 |

- Un gagnant à 100-300 k pèse 18 fois plus qu'un gagnant à 10-30 k. Un import à 1 M de vues passe donc déjà devant : rien à changer.

**La fatigue est réelle.** Passages successifs du même import à 10 k dans une même langue :

| Passage dans la langue | Posts | Posts à 10 k |
| --- | --- | --- |
| 1er (récolte) | 2 650 | 22,6 % [21,1-24,3] |
| 2e | 815 | 9,7 % [7,8-11,9] |
| 3e | 193 | 6,7 % [4,0-11,2] |
| 4e | 40 | 5,0 % [1,4-16,5] |

- Un 2e passage (9,7 %) vaut encore près de 4 fois une déclinaison non jugée (2,6 %).
- Pourtant, il pèse 3,5 fois moins au tirage (poids médian 0,97 contre 3,38).

**Le stock manque dans les grandes langues.** Couples « gagnant 10 k × langue neuve », au 5/12 :

| Langue | Créneaux valeur par jour | Part de récolte | Stock (couples) | Jours de stock à 100 % de récolte |
| --- | --- | --- | --- | --- |
| tr | 46,9 | 16 % | 271 | 6 |
| de | 44,7 | 13 % | 267 | 6 |
| el | 39,6 | 18 % | 364 | 9 |
| it | 36,9 | 19 % | 345 | 9 |
| en | 35,4 | 23 % | 415 | 12 |
| fr | 23,2 | 17 % | 452 | 19 |

- Petites langues (lv, ru, no, nl, et, fi, he, lt, pt-BR, ja) : 41 à 58 % de récolte et 640 à 813 couples, soit plus de 100 jours.
- Pour nourrir les grandes langues, il faut plus de nouveaux gagnants, pas plus de poids sur la récolte.
- *Certitude haute.*

### 3.8 Les valeurs par défaut

| Classe | Utilisée par | Aujourd'hui | Mesurée (règle de BLEO : moyenne du 1er r plafonné, 60 jours) |
| --- | --- | --- | --- |
| import | imports | 2,0 | 2,00 |
| podz | full tests | 2,7 | 1,30 |
| accroche gagnante | déclinaisons G1 et G2 | 2,0 | 1,51 |
| livre | remakes | 4,0 | 2,29 |
| accroche non gagnante | quelques contenus | 1,5 | 1,83, sur 25 contenus seulement (il en faut 30) : on garde 1,5 |

- Le recalcul hebdomadaire était prévu (`bleo_classes`). Il n'a jamais été codé : la table est vide, et docs/bleo.md dit « pas commencé ».
- Les valeurs trop hautes ont deux effets.
  - Une déclinaison neuve pèse jusqu'à 8,0 (2,0³) au lieu de 3,4 (1,51³).
  - Un full test jugé perdant garde une forme gonflée. Avec deux r de 0,5, sa forme vaut 1,6 au lieu de 0,9. C'est pour ça que des perdants sont resservis.
- *Certitude haute* : c'est la règle de BLEO elle-même.

### 3.9 Le rapport de BLEO

- Le tirage du 5/12 (tous labels) affiche « récolte » pour 641 créneaux sur 1 274, soit 50 %.
- Ce chiffre mélange trois choses :
  - les vrais gagnants 10 k servis dans une langue neuve ;
  - les gagnants par r ≥ 2 ;
  - les déclinaisons non jugées.
- La vraie récolte de 10 k ne fait que 21 à 27 % des créneaux valeur des labels mixtes.
- C'est ce chiffre de 50 % qui donnait l'impression que la récolte passait déjà en premier.

## 4. Les labels 100 % podz

### 4.1 Ce qui change pour eux

- **Combien.**
  - La vue `labels_100_podz` compte 47 labels, dont 42 ont un podz actif.
  - 17 ont des posts publiés.
  - 25 n'en ont encore aucun, dont tous les podz Calyra.
- **r ≈ 1 par construction.**
  - Un compte ne publie que son label : sa médiane, c'est le label lui-même.
  - Le r compare donc deux contenus d'un même label, jamais deux labels.
  - On juge un label sur son % à 10 k et ses vues médianes.
- **Rythme (voie 2).** L'OS calcule les livraisons sur ce que mangent les comptes, avec un stock cible de 10 jours (`bleo_rythme_remakes`). Le chef ne touche pas `par_jour`.
- **Trois sortes de contenus**, chacune avec sa classe :
  - les remakes du compte modèle (livre : 4,0) ;
  - les full tests (podz : 2,7) ;
  - les déclinaisons (accroche gagnante : 2,0).
- **Garde-fou** : la même famille ne revient pas avant 6 jours sur un compte (10 jours ailleurs).
- **File à juger** : 30 % des créneaux au plus. Les labels neufs débordent : 60 à 90 % de leurs créneaux partent en repli `hors_file`.

### 4.2 Ce qui marche

Posts mûrs publiés depuis le 16/11, toutes sortes confondues :

| Label | Appli | Posts | Posts à 10 k | Vues médianes |
| --- | --- | --- | --- | --- |
| highlevel_art | Artura | 69 | 13,0 % | 591 |
| dorian | Sophia | 166 | 9,6 % | 1 071 |
| thinkuke_art | Artura | 29 | 6,9 % (piste) | 1 248 |
| sagace | Sophia | 259 | 5,4 % | 1 811 |
| mentalmaxxing | Sophia | 230 | 3,5 % | 1 258 |

- **Les déclinaisons** : 3,9 % à 10 k sur leurs 2 premiers passages depuis le 16/11 [2,3-6,8] (304 posts).
- **dorian** marche sur toutes les sortes : full test 6,7 % (30 posts), remake 13,3 % (15), déclinaison 8,2 % (49).
- **highlevel_art** : remakes 12,5 % (8) et déclinaisons 16,7 % (12). Les échantillons sont petits.
- **Les remakes de certains labels** : sagace 8,3 % (24), dorian 13,3 % (15).

### 4.3 Ce qui ne marche pas

| Problème | Chiffres | Certitude |
| --- | --- | --- |
| Full tests faibles | 0,9 % à 10 k avant comme après le 16/11 (113 et 531 posts). 0 sur 86 chez white_bg, 0 sur 54 chez milly, 0 sur 50 chez cozy_girl | haute |
| Remakes en baisse | 6,8 % avant le 16/11 (207 posts), 2,4 % depuis (212). Fathomly : 0 sur 51. white_bg : 0 sur 32 | haute sur la baisse |
| Perdants resservis | 14 % des créneaux, en hausse : 6 %, puis 15 %, puis 17 % par semaine. 50 % des créneaux de cozy_girl, 39 % de ceux de milly | haute |
| Gagnants faibles | 136 des 209 familles gagnantes (65 %) ne le sont que par un r ≥ 2 isolé | haute |
| Les 10 k se resservent mal | depuis le 16/11 : 2,7 % pour un 10 k resservi (293 posts), 4,1 % [2,0-8,2] pour la récolte | moyenne |
| Fathomly n'a plus de contenus | 1,5 contenu par jour pour 54 créneaux. 43 % de ses créneaux passent par le dernier repli (`tout`). « 5 Skills 99% Of People Don't Have » est servi 41 fois en 2 semaines | haute |
| Labels presque à zéro | cozy_girl 0 sur 148 posts (298 vues médianes), mariadiana_art 0 sur 91, milly 0,4 % (235), polytay 0,5 % (205), tracey 0,8 % (125) | haute sur le constat, basse sur la cause (comptes jeunes) |
| Labels en baisse | white_bg : 7,0 % (semaine du 2/11), 1,4 % depuis le 16/11 (502 posts). Fathomly : 10,4 % (semaine du 9/11), 1,4 % depuis (628). sagace : 9,5 % (semaine du 16/11), puis 3,6 %, puis 0 % | moyenne |
| Volume | les jours où le podz livre plus que sa médiane : 2,4 % à 10 k, contre 4,2 % les jours calmes | basse (piste) |

### 4.4 Les correctifs

1. **Plafonner la part de full tests**, label par label : 1 livraison sur 3 au plus.
   - Ne pas imposer un quota fixe de 3 full tests par jour. Il déborderait la file des petits labels d'environ 28 passages par jour.
2. **Gagnant = 10 k, ou r ≥ 2 confirmé**, comme ailleurs.
   - Les boîtes redeviennent honnêtes. Même avec une règle plus douce (un r ≥ 2 dans les 2 premiers passages suffit), 8 familles sur 11 sortent de la boîte de polytay et 4 sur 9 de celle de milly.
   - Risque faible : sur ces labels, les r ≥ 2 sans 10 k font ensuite 0 à 3 %.
3. **Corriger les valeurs par défaut** : livre 4,0 → 2,3 ; podz 2,7 → 1,3.
   - Les remakes et full tests jugés perdants perdent leur forme gonflée.
   - On resservira moins de perdants.
4. **Juger un label sur son % à 10 k** (ou ses vues médianes) face à la flotte des podz, sur 14 jours et au moins 30 posts mûrs. Jamais sur le r.
5. **Fathomly : relancer la production** (l'OS demande 9 contenus par jour), ou rendre des comptes.
6. **cozy_girl, mariadiana_art, milly, polytay, tracey : revoir le format** (compte modèle, sujet) ou réduire leurs comptes. Ne pas monter leur rythme.
7. **Ne pas appliquer aux labels 100 % podz la fatigue 0,8 des gagnants** (§5, étape 2) : leurs 10 k resservis ne font que 2,7 %.
8. **Ne pas monter dorian ni white_bg au-delà de 3 à 5 contenus par jour** tant que l'effet du volume n'est pas mesuré.
9. **Calyra : aucun chiffre encore.** Première mesure quand chaque compte aura 5 posts mûrs.
10. **Ne pas mettre les déclinaisons dans la file à juger** : sur ces labels, la simulation donne −15 % de posts à 10 k.

## 5. Le plan

Pour chaque action : quoi, pourquoi (le chiffre), certitude, qui, et comment on mesure.

### Étape 0 · Nettoyage (décidé le 5/12)

**0.1 Archiver les 505 full tests en attente des 7 anciens podz.**
- On garde les 36 qui ont déjà un passage à r ≥ 1.
- **On n'archive aucune déclinaison.**
- Pourquoi : les tests de podz publiés depuis le 16/11 font 0,0 à 0,8 % à 10 k selon la semaine. Ces full tests encombrent la file à juger des anciens podz.
- *Certitude haute.*
- Qui : Max a décidé ; le moteur exécute. La liste est donnée par `analyse/requetes/20_archives_proposees.sql`.
- Mesure : plus aucun full test des anciens podz de plus de 7 jours dans la file.

**0.2 Les 1 032 imports de plus de 30 jours « à juger » : rien d'urgent.**
- BLEO ne les teste plus et ils ne prennent aucun créneau.
- Les archiver ne fait que nettoyer le compteur `tests_a_placer` (5 131 le 5/12).

### Étape 1 · Anciens podz : deux livraisons séparées (chef des podz, dès demain)

**1.1 Full tests : 2 par jour et par podz, hors jauge.** Cela fait 14 par jour au lieu de 63.
- Pourquoi : 0,4 % à 10 k sur 1 467 posts depuis le 9/11, pour 46 % des livraisons.
- On garde un peu d'exploration : c'est la seule façon de trouver une accroche nouvelle dans un label.
- Règle de sortie, après 2 semaines (environ 200 full tests et 400 posts pour les 7 podz ensemble) :
  - à 2 % de posts à 10 k ou plus, on garde ;
  - en dessous, on arrête les full tests des anciens podz.
  - C'est le seuil qu'Adrien a déjà écrit dans `pods/rythme.json`.
  - On décide sur les 7 podz ensemble : 56 posts par podz, c'est trop peu pour trancher podz par podz.
- *Certitude haute sur le constat.* Le quota de 2 est un choix.

**1.2 Déclinaisons : seulement des familles à 10 k.**
- Une G2 seulement si sa G1 a fait 10 k.
- Pourquoi : une G2 fait 9,7 % si sa G1 a fait 10 k, 2,3 % si la G1 n'a eu qu'un r ≥ 2.
- Il y a assez de familles : 602 familles à 10 k sont ouvertes dans les 7 labels.
  - smart_girl 185, alpha_male 158, alpha_male_yellow 76, beau_smart_girl 75, weird_alpha 45, RH 45, clean_study 18.
- On garde les règles actuelles : une déclinaison par famille et par jour, 3 G1 au plus par parent.
- *Certitude haute pour la G2, basse pour la G1.*
- Qui : chef des podz, et le guichet (`bleo_verifier_depot`).

**1.3 Rythme : plus de hausse automatique pour les 7 anciens podz.**
- C'est ce qu'Adrien a déjà fait le 4/12 pour 3 d'entre eux.
- `par_jour` = 2 full tests + les déclinaisons que la boîte permet.
- Pourquoi : `bleo_rythme_resultats()` compare chaque podz à la moyenne des podz, et compte un r ≥ 2 isolé comme un gagnant. Un podz peut donc monter sans faire un seul 10 k.
- *Certitude haute.*
- Qui : chef des podz (`pods/rythme.json`) et moteur.

### Étape 2 · Réglages de BLEO (moteur, cette semaine)

**2.1 Nouvelle définition du gagnant : 10 000 vues, ou r ≥ 2 confirmé sur 2 passages.**
- Un r ≥ 2 isolé donne droit à un passage de confirmation. Il se confirme une fois sur trois (29,7 %).
- Pourquoi : après un r ≥ 2 isolé, un contenu fait 2,2 à 2,9 % à 10 k, comme à r 1-2 (2,5 %). Après un 10 k : 13,9 %. Après un r ≥ 2 confirmé : 6 à 8 %.
- Effet : environ la moitié des familles gagnantes perdent ce statut, sauf si elles se confirment (715 sur 1 445 dans les labels mixtes).
- Risque : moins de nouveaux gagnants, car les r ≥ 2 isolés en trouvent 1,6 à 2,6 pour 100 créneaux. La parade, c'est l'étape 3.
- La spec anglaise du 4/12 définit un « gagnant fort » à r ≥ 3 ou 10 k. Les chiffres ne soutiennent pas le seuil r ≥ 3 : 2,9 % ensuite, comme à r 1-2. À aligner.
- *Certitude haute.*
- Qui : moteur (`verdict`, A3).

**2.2 Recalculer les valeurs par défaut avec la règle de BLEO.**
- Coder le recalcul du lundi déjà prévu (`bleo_classes`). En attendant, saisir les valeurs à la main : podz 1,3 ; accroche gagnante 1,5 ; livre 2,3 ; import 2,0.
- Pourquoi : c'est la règle de BLEO elle-même, jamais appliquée.
- Effets :
  - une déclinaison neuve pèse au plus 3,4 au lieu de 8,0 ;
  - les perdants jugés perdent leur forme gonflée.
- *Certitude haute.*
- Qui : moteur (`reglages.bleo.classes`).

**2.3 Fatigue de passage : 0,6 → 0,8 pour les contenus à 10 k**, dans les labels mixtes et d'import seulement.
- Pourquoi : chaque semaine depuis le 9/11, un import à 10 k resservi dans une langue bat une déclinaison non jugée (6,8 à 9,8 % contre 2,0 à 3,8 %). Pourtant, il pèse 3,5 fois moins au tirage.
- Exceptions :
  - pas pour les labels 100 % podz, où les 10 k resservis ne font que 2,7 % ;
  - pour l'anglais, garder 0,85, décidé par Max le 4/12.
- *Certitude haute sur l'écart, moyenne sur le bon réglage (0,8).*
- Qui : moteur.

**2.4 Rapport de BLEO : découper la ligne « récolte » en trois** : récolte 10 k (langue neuve), gagnant r ≥ 2, déclinaison non jugée.
- Pourquoi : le rapport du 5/12 affiche 50 % de « récolte », pour 21 à 27 % de vraie récolte dans les labels mixtes.
- *Certitude haute.*
- Qui : moteur (`bleo_runs.resume`).

**2.5 File à juger : servir d'abord les imports de moins de 10 jours**, puis le reste, du plus récent au plus ancien.
- Pourquoi : un import testé dans ses 10 jours fait 11,9 % ; entre 10 et 30 jours, 5,1 %. Aujourd'hui, un full test créé le matin passe devant un import de 5 jours.
- *Certitude moyenne* : 59 et 137 posts sur la période où les deux existent.
- Qui : moteur (`bleo_tirage`).

### Étape 3 · Plus d'imports frais (sources, dès cette semaine)

**3.1 Environ 100 imports frais de plus par semaine pour les 7 labels mixtes.** En novembre, il en arrivait 78 à 234 par semaine.
- Pourquoi : c'est la meilleure source de nouveaux gagnants (9,9 pour 100 créneaux). Sans eux, le plan perd environ 20 % de nouveaux gagnants (projection ci-dessous).
- *Certitude haute sur la valeur d'un import frais.* La faisabilité dépend des sources disponibles : je ne la connais pas.
- Qui : éclaireurs, page Sources.

### Ce que le plan doit donner (projection)

Pour 100 créneaux des labels mixtes, avec le mélange du 16/11-2/12 et les rendements mesurés :

| Scénario | Posts à 10 k pour 100 créneaux | Nouveaux gagnants 10 k pour 100 créneaux |
| --- | --- | --- |
| Aujourd'hui | 6,3 | 1,8 |
| Étapes 1 et 2, sans plus d'imports | 7,6 (+20 %) | 1,4 (−20 %) |
| Étapes 1, 2 et 3 (+100 imports frais par semaine) | 7,8 (+23 %) | 1,8 (stable) |

- Par jour, pour environ 670 créneaux :
  - de 42 à 51-52 posts à 10 k ;
  - de 12 nouveaux gagnants à 9 sans plus d'imports, ou à 12 avec.
- Hypothèses, *certitude moyenne* :
  - les full tests passent de 12,6 % à 4 % des créneaux ;
  - les déclinaisons non jugées passent de 24 % à 15 %, avec un rendement de 3,3 % au lieu de 2,6 % (familles à 10 k seulement) ;
  - les r ≥ 2 isolés passent de 14,5 % à 4,5 % (le passage de confirmation) ;
  - les perdants passent de 6,7 % à 4 % ;
  - le reste va aux gagnants 10 k resservis, à 6 % de posts à 10 k au lieu de 7,5 %, parce qu'on les resservira plus ;
  - la récolte reste à 21 %, car son stock ne permet pas plus.
- C'est un ordre de grandeur. Seule la mesure de l'étape 4 donnera le vrai chiffre.

### Étape 4 · Mesurer chaque lundi pendant 3 semaines (analyste)

| Indicateur (labels mixtes) | Aujourd'hui | Objectif |
| --- | --- | --- |
| Posts à 10 k, sur les comptes déjà actifs le 23/11 | 5,4 % (semaine du 23/11) | +20 % |
| Nouveaux gagnants 10 k par semaine | 59 à 109 | au moins autant |
| Part des créneaux en full tests | 12,6 % | 4 % ou moins |
| Part des créneaux aux perdants et aux r ≥ 2 isolés | 21 % | 10 % ou moins |
| Full tests des anciens podz, posts à 10 k (cumul) | 0,4 % | décision à 2 %, après 2 semaines |
| Stock de récolte en jours (tr, de, el, it, en) | 6 à 12 jours | stable ou en hausse |

### Ce que je ne propose pas, et pourquoi

- **Archiver les déclinaisons** : retiré (§1, n°1).
- **Mettre les déclinaisons dans la file à juger** : −15 % de posts à 10 k sur les labels 100 % podz (simulation), et la file est déjà pleine.
- **Un quota fixe de 3 full tests par jour partout** : il déborde la file des petits labels d'environ 28 passages par jour.
- **Supprimer la fatigue ou l'âge** : les deux effets sont réels (§1, n°4).
- **Rendre la preuve obligatoire aux full tests** : son effet n'est pas démontré (§1, n°9).
  - À tester d'abord : pendant 2 semaines, un full test sur deux avec une preuve, comparé à l'autre.
- **Changer l'ordre de la récolte** : BLEO la classe déjà par score.

## 6. Effet sur les autres labels

Les réglages de BLEO valent pour tous les labels, sauf mention contraire.

| Changement | Labels mixtes | Labels d'import (Artura, Calyra, imports Sophia) | Labels 100 % podz |
| --- | --- | --- | --- |
| Gagnant = 10 k ou r ≥ 2 confirmé | 715 familles sur 1 445 à reconfirmer | 118 familles sur 272. Après un r ≥ 2 sans 10 k : 4,2 % (72 posts) ; après un 10 k : 42,2 % (287) | 136 familles sur 209. Risque faible : leurs r ≥ 2 font ensuite 0 à 3 % |
| Valeurs par défaut | déclinaisons et full tests jugés pèsent moins | import inchangé (2,0) : presque rien ne bouge | remakes et full tests jugés pèsent moins ; moins de perdants resservis |
| Fatigue 0,8 pour les 10 k | oui | oui (anglais : 0,85, inchangé) | non |
| 2 full tests par jour et par podz | les 7 anciens podz seulement | — | non : plafond de part, label par label (§4.4) |
| File à juger : imports frais d'abord | oui | oui | sans effet (pas d'imports) |

## 7. Méthode et limites

**Données**
- Base de prod en lecture seule, le 5/12 à 13 h 40 UTC.
- Passages publiés depuis le 1/07 (43 914), contenus, familles, labels, comptes, tirages de BLEO.
- Valeurs de BLEO : `bleo_valeurs`, photo du 5/12.

**Définitions**
- Post mûr : publié il y a 72 h ou plus. Les rappels J+7 sont exclus.
- Statut au tirage : on ne compte que les passages dont le r était calculé avant le tirage (la veille à 14 h).
- Label d'un passage : le label commun au contenu et au compte.
- Intervalles : Wilson à 95 %.

**Niveaux de certitude**
- Haute : écart net, sur plusieurs centaines de posts, stable semaine par semaine.
- Moyenne : écart net, mais petit échantillon ou une seule période.
- Basse : une piste.

**Limites**
- Tout baisse depuis début novembre : seules les comparaisons dans la même semaine sont sûres.
- La projection du §5 est statique. Elle ne modélise ni la réaction des podz, ni celle de la jauge.
- On ne peut pas séparer l'effet du volume, des sujets et de la baisse générale sur les full tests.
- Les labels 100 % podz n'ont que 2 à 3 semaines de recul, les labels Artura 10 jours, et les labels Calyra aucun post.
- Scripts : `analyse/outils/plan-bleo-2026-12-05/` (`pull.py` lit la base, `base.py` définit les catégories, `t1` à `t12` et `proj.py` font les calculs).
