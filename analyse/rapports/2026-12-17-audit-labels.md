# Analyse du 2026-12-17 : audit des labels (alpha_male, yellow, film, retardataires)

*17 décembre 2026, vers 12 h. Analyste, lecture seule de la base de prod. Rien n'est appliqué.*

**Données.**
- Dernier relevé de vues : 17/12 à 1 h 59 (heure de Paris). Posts mûrs sans vues : 1,5 %. Âge médian du relevé : 56 h.
- Fenêtre : posts publiés du 24/11 au 14/12, mûrs (plus de 3 jours), sans les rappels. « 10 derniers jours » = publiés du 4 au 14/12.
- **Indice** (`×`), même calcul que le 15/12 :
  - posts à 10 k observés ÷ posts à 10 k attendus ;
  - l'attendu est le taux de la flotte dans la même langue et au même âge de compte (moins de 14 jours, 14 à 30 jours, plus de 30 jours) ;
  - History et psychologiefaits sont retirés de la référence ;
  - × 1,00 = un label moyen.
- Requêtes : `analyse/outils/audit-labels-2026-12-17/requetes.sql`.
- **Réserve nouvelle sur la référence.** Pour les comptes de moins de 14 jours, l'attendu (7,6 %) est tiré vers le haut par les labels Artura forts (art_analyse, adhd, highlevel_art, maelys_art). Sans eux, il serait de 5,7 %. Pour les labels dont tous les comptes sont jeunes (les labels Calyra), l'indice ci-dessous est donc trop bas d'environ un tiers.

## En bref

1. **Fusionner alpha_male et alpha_male_yellow : oui sur le fond, mais pas une fusion dure.**
   - alpha_male fait 2,6 fois mieux : 9,4 % de posts à 10 k contre 3,6 % (× 1,68 contre × 0,85). Il est devant dans 16 langues sur 18.
   - yellow faisait presque jeu égal jusqu'à mi-octobre (6,1 % contre 7,2 %). Il a décroché en novembre, à cause de deux choses :
     - son podz : 0,4 % de posts à 10 k sur 853 posts ;
     - ses sources : seule king.sokas tient (14,4 %), et 287 imports ont été refusés à la note depuis le 30/11.
   - Une fusion dure marche dans les deux sens : les 105 comptes alpha_male recevraient aussi les contenus yellow. Or alpha_male n'a pas de marge : 1,7 jour de tests en stock, et sa part de 10 k baisse depuis 5 semaines.
   - Je propose un **transfert à sens unique et par étapes** : les comptes yellow postent du alpha_male, jamais l'inverse.
     - La décision se prend après la lecture de l'A/B weird_alpha le 22/12. À mi-parcours, les comptes qui postent aussi du alpha_male font 10,4 % de posts à 10 k, contre 6,0 % pour les témoins.
     - Gain attendu : +20 à +35 posts à 10 k par semaine.
2. **alpha_male_film (« alpha male film » de l'époque) est fermé et sans compte depuis le 15/10.**
   - C'était un format faible : 2,0 % de posts à 10 k d'août à mi-octobre, contre 6 à 7 % pour les deux autres labels alpha.
   - Ses comptes sont partis sur yellow, et 18 sont encore actifs. Les bons sont redirigeables avec le reste de yellow : noah.focus532, marco.drive152, louis.ambition622, alessia.mentalita837.
   - Ses 49 contenus ont déjà tous tourné. Ça ne vaut pas la peine de les rebrancher ailleurs.
3. **4 des 7 labels « à fermer » du 15/12 sont encore ouverts, et leurs podz livrent toujours** : tracey, thinkuke_art, Fathomly et polytay (× 0,15 à × 0,23, 134 contenus livrés en 7 jours). dorian_art, scilla_art et ssazem ont été fermés (migration 1109).
4. **Les nouvelles recrues vont encore aux labels faibles.** En 7 jours :
   - 18 sur yellow, contre 6 sur alpha_male ;
   - 17 sur clean_study (× 0,30, en baisse) ;
   - 18 sur RH, 16 sur weird_alpha, 14 sur beau_smart_girl.

   À la création, le choix du label équilibre d'abord le nombre de comptes par langue. Il ne regarde pas la part de 10 k.
5. **Deux nouveaux retardataires, et une fuite de créneaux** :
   - **Labels Calyra « fille »** (clean_girl_run, classic_girl_run, food_girl_carbs, dos_donts_run, debloat_food_girl) :
     - 2 posts à 10 k sur 382, pour environ 15 attendus avec la référence corrigée ;
     - ils portent déjà 207 comptes actifs, dont la plupart n'ont pas encore posté.
   - **5 podz lancés les 1er et 2/12** (noah_sophia, psychlab_sophia, corpse_sophia_art, radiant_calyra, kitty_calyra) : 0 post à 10 k sur 246, pour 16 attendus.
   - **Récolte gaspillée** : dans les labels qui reçoivent des imports, 3 673 posts de récolte depuis le 30/11 sont allés à des contenus de podz qui n'avaient jamais fait 10 k. Ils font 1,1 % de posts à 10 k, contre 6,3 % pour les contenus de podz qui en avaient déjà fait un.

## Chiffres clés

### alpha_male contre alpha_male_yellow (24/11 au 14/12)

| | alpha_male | alpha_male_yellow |
| --- | --- | --- |
| Comptes actifs | 105 | 67, dont 27 sans post mûr (créés depuis le 10/11) |
| Posts mûrs | 2 486 | 1 759 |
| Vues médianes | 1 249 | 775 |
| Posts à 10 k | 233 (9,4 %) | 64 (3,6 %) |
| Indice (10 derniers jours) | × 1,68 (× 1,58) | × 0,85 (× 0,73) |
| Posts de contenus importés : nombre, % à 10 k | 1 532, 13,5 % | 907, 6,7 % |
| Posts de contenus de podz : nombre, % à 10 k | 954, 2,7 % | 853, 0,4 % |
| Imports gardés en 7 jours (tenue BLEO du 17/12) | 125 | 30 |
| Tests en stock | 1,7 jour (28 imports à tester) | 0,1 jour (0) |
| Créneaux que le stock de 10 k couvre sur 14 jours (r14) | 64 % | 47 % |
| Nouveaux comptes en 7 jours | 6 | 18 |
| Du 31/07 au 16/10 : posts, % à 10 k | 1 378, 7,2 % | 1 609, 6,1 % |

- **Par langue** (au moins 30 posts de chaque côté) : alpha_male a la meilleure part de 10 k dans 16 langues sur 18. Les deux exceptions sont ro et cs. Exemples :
  - es : 14,1 % contre 3,3 % ;
  - fr : 15,8 % contre 0,9 % ;
  - hu : 14,4 % contre 6,4 % ;
  - it : 7,6 % contre 2,4 %.
- **alpha_male baisse aussi.** Sa part de 10 k par semaine passe de 16,4 % à 14,9 %, 12,0 %, 8,2 %, puis 8,6 % (semaines du 9/11 au 7/12).
  - Ses imports sont revenus : 94 gardés la semaine du 7/12, 65 depuis le 14/12.
  - Mais ils font moins bien : 10,5 % de posts à 10 k la semaine du 7/12, contre 17 à 18 % mi-novembre.
- **Sources yellow** (posts du 24/11 au 14/12) :
  - king.sokas : 14,4 % sur 326 posts, au niveau d'alpha_male ;
  - scaling.7 : 5,2 % ; aesthetico7647 : 4,8 % ; celonstudio : 3,2 % ; supermaxing : 1,4 % ;
  - rockyjune00, masonmffvbf, ascendmotionx et stonemag.co : 0 sur 154 posts à eux quatre.
  - Nuance (voir le complément) : chez rockyjune00 et stonemag.co, ces posts sont des reposts de vieux gagnants usés, pas de nouveaux contenus.
- **Sources alpha_male** :
  - daily.geez : 28,6 % ; fremrag : 26,1 % ; infinitydream7 : 19,2 % ; destiny77337 : 17,9 % ; millyjhino : 17,1 % ;
  - selfsculpt_ : 2,6 % ; motiondreambig : 2,5 % ; disiplin.you : 0 sur 47.
- **Le podz yellow (pod 4)** ne livre plus depuis le 9/12, mais ses anciens contenus restent servis en récolte.
  - Depuis le 30/11 : 319 posts de contenus qui n'avaient jamais fait 10 k, aucun à 10 k ; 73 posts de contenus qui en avaient fait un, 1 à 10 k.
  - Même chose dans alpha_male : 390 posts à 1,5 % et 172 posts à 7,6 %.
- **A/B weird_alpha (P78), à mi-parcours** (plans du 7 au 14/12, posts mûrs à 72 h) :

  | Groupe | Posts | Comptes | Vues médianes | % à 10 k |
  | --- | --- | --- | --- | --- |
  | Test (weird_alpha + alpha_male) | 193, dont 174 de contenus alpha_male | 15 | 1 112 | 10,4 % |
  | Témoin (weird_alpha seul) | 200 | 15 | 840 | 6,0 % |

  - L'écart n'est pas encore significatif (p ≈ 0,11). La lecture prévue reste le 22/12.
  - Avant le test, les deux groupes étaient à 1,9 %.

### alpha_male_film

- Bilan du 31/07 au 16/10 : 738 posts mesurés, vues médianes 932, 15 posts à 10 k (2,0 %).
- Sur la même période : alpha_male 7,2 %, yellow 6,1 %.
- Le label est fermé deux fois :
  - par la nuit le 16/10 (performance 0,58 sur 234 posts, `fermes_auto`) ;
  - pour Sophia (`labels_fermes_app`).
- Aucun compte ne le porte.
- Contenus : 49 validés (48 de @dqnuproject, 1 de @uzzr06). Tous ont déjà été postés (784 passages pour 66 contenus), le dernier le 16/10.
- Source : @dqnuproject est encore active, mais n'a fait qu'un import depuis août (le 19/11).
- Comptes : 28 ont posté du film, et 18 sont encore actifs aujourd'hui.

  | Où ils sont aujourd'hui | Comptes |
  | --- | --- |
  | yellow (dont 2 avec weird_alpha) | 9 |
  | alpha_male + weird_alpha | 4 |
  | smart_girl | 2 |
  | beau_smart_girl, RH, weird_alpha | 1 chacun |

- Les meilleurs aujourd'hui (posts du 24/11 au 14/12) :

  | Compte | Langue | Label | Vues médianes | % à 10 k |
  | --- | --- | --- | --- | --- |
  | noah.focus532 | en | yellow | 3 810 | 4,9 % |
  | alessia.mentalita837 | it | yellow + weird_alpha | 3 326 | 0 % |
  | marco.drive152 | it | yellow | 1 953 | 7,7 % |
  | louis.ambition622 | fr | yellow | 1 342 | 2,6 % |

  Ce sont de bons comptes posés sur un contenu faible. Ils font partie des candidats du transfert yellow → alpha_male.

### Labels à la traîne (24/11 au 14/12)

**Encore ouverts et très loin du niveau** (déjà proposés à la fermeture le 15/12) :

| Label | Appli, palier | Comptes actifs | Posts | 10 k (attendus) | Indice | 10 derniers jours | Livrés en 7 jours |
| --- | --- | --- | --- | --- | --- | --- | --- |
| tracey | Artura + Calyra, 2 | 14 | 344 | 3 (20,6) | × 0,15 | × 0,18 | 36 |
| thinkuke_art | Artura, 3 | 20 | 231 | 3 (19,4) | × 0,15 | × 0,07 | 21 |
| Fathomly | Sophia | 9 | 724 | 6 (32,6) | × 0,18 | × 0,08 | 56 |
| polytay | Sophia | 12 | 378 | 3 (12,9) | × 0,23 | × 0,29 | 21 |

- Pour chacun, la probabilité d'un tel retard par hasard est sous 0,2 % (Poisson).
- Fermés le 15/12 par la migration 1109 : dorian_art (0 sur 125), scilla_art (1 sur 117), ssazem (0 sur 110).

**Gros labels Sophia sous le niveau**, qui reçoivent encore des recrues :

| Label | Comptes actifs | Posts | 10 k | Indice | 10 derniers jours | Recrues en 7 jours |
| --- | --- | --- | --- | --- | --- | --- |
| clean_study | 58 | 663 | 10 (1,5 %) | × 0,30 | × 0,22, en baisse | 17 |
| Sagace | 24 | 404 | 7 (1,7 %) | × 0,36 | × 0,18, en baisse | 6 |
| weird_alpha | 66 | 1 165 | 24 (2,1 %) | × 0,42 | × 0,90, en hausse (A/B) | 16 |
| beau_smart_girl | 66 | 1 340 | 29 (2,2 %) | × 0,47 | × 0,57 | 14 |
| white_bg | 21 (palier 3) | 630 | 20 (3,2 %) | × 0,58 | × 0,97, en hausse | 0 |
| RH | 65 | 1 422 | 55 (3,9 %) | × 0,79 | × 0,64, en baisse | 18 |
| alpha_male_yellow | 67 | 1 759 | 64 (3,6 %) | × 0,85 | × 0,73, en baisse | 18 |

**Calyra** (lancés du 19/11 au 1/12, comptes presque tous jeunes, donc indice sous-estimé d'environ un tiers) :

| Label | Comptes actifs | Posts | 10 k (attendus) | Indice |
| --- | --- | --- | --- | --- |
| classic_girl_run | 51 | 124 | 1 (5,3) | × 0,19 |
| clean_girl_run | 58 | 97 | 1 (5,4) | × 0,18 |
| food_girl_carbs | 68 | 56 | 0 (3,7) | × 0,00 |
| dos_donts_run | 9 | 60 | 0 (3,8) | × 0,00 |
| debloat_food_girl | 21 | 45 | 0 (1,5) | — |
| male_fit | 140 | 996 | 51 (5,1 %) | × 0,55 |
| classic_female_fit | 92 | 594 | 28 (4,7 %) | × 0,59 |
| faceless_female_fit | 90 | 631 | 40 (6,3 %) | × 0,89 |
| looksmaxxing_man | 42 | 102 | 8 (7,8 %) | × 1,48 |

- Les 5 labels « fille » font 2 posts à 10 k sur 382, pour environ 20 attendus (15 avec la référence corrigée).
- Ils portent 207 comptes actifs, dont seulement 42 ont posté dans la fenêtre.

**Podz lancés les 1er et 2/12, au palier 1** : 0 post à 10 k sur 246, pour 15,8 attendus.

| Podz | Posts | Vues médianes | Livrés en 7 jours |
| --- | --- | --- | --- |
| noah_sophia | 72 | 1 516 | 24 |
| psychlab_sophia | 47 | 459 | 20 |
| corpse_sophia_art | 41 | 444 | 10 |
| radiant_calyra | 44 | 427 | 14 |
| kitty_calyra | 42 | 874 | 24 |

- Un par un, c'est trop tôt pour juger. Ensemble, le retard est net : la probabilité d'un tel écart par hasard est d'environ 1 sur 7 millions.
- À l'inverse, d'autres podz récents percent tout de suite : maelys_art (lancé le 7/12) fait 25 posts à 10 k sur 88, pagine_sophia 23 sur 78.

**Au niveau ou au-dessus**, pour comparer :
- psychologiefaits × 10,8 ; History × 7,9 ; pagine_sophia × 5,1 ; maelys_art × 3,8 ;
- psych_art × 3,1 ; psycho_alpha_male × 3,1 ; charl × 3,0 ; highlevel_art × 2,9 ;
- adhd × 2,2 ; art_analyse × 2,2 ; Dorian × 1,75 ; alpha_male × 1,68 ; looksmaxxing_man × 1,48 ; msclzz × 1,31 ;
- smart_girl × 0,91 ; mentalmaxxing × 0,85 (× 1,18 sur 10 jours) ; become_sophia × 0,82.

## Ce qui marche

- Les imports d'alpha_male (13,5 % de posts à 10 k), surtout daily.geez, fremrag, infinitydream7, destiny77337 et millyjhino (17 à 29 %).
- king.sokas dans yellow (14,4 %).
- psycho_alpha_male (× 3,1).
  - Il a 134 imports à tester (23 jours de tests en stock).
  - Mais son stock de 10 k est mince : il couvre 13 % des créneaux sur 7 jours.
  - C'est une bonne place pour des comptes neufs qui font des tests, pas encore pour récolter.
- Deux reprises sur 10 jours : weird_alpha (× 0,42 → × 0,90, sans doute l'A/B) et white_bg (× 0,58 → × 0,97).

## Ce qui ne marche pas

- **Les contenus de podz servis en récolte sans avoir jamais fait 10 k.** Sur les labels qui reçoivent des imports, du 30/11 au 14/12 :

  | | Posts | % à 10 k |
  | --- | --- | --- |
  | Contenus de podz sans 10 k avant | 3 673 | 1,1 % |
  | Contenus de podz avec un 10 k avant | 1 172 | 6,3 % |

  - Labels où ces posts font 0 à 0,3 % de 10 k : RH (0 sur 325), yellow (0 sur 319), beau_smart_girl (0 sur 230), Fathomly (0 sur 127), weird_alpha (1 sur 369), Sagace (1 sur 199).
  - Ça confirme P58 avec des chiffres frais.
- **yellow** : un podz mort (0,4 %) et des sources faibles (70 % des imports refusés à la note).
- **Les 4 labels « à fermer » encore ouverts** continuent de recevoir 134 contenus par semaine.
- **clean_study et Sagace** s'enfoncent : × 0,22 et × 0,18 sur les 10 derniers jours.

## Alertes

1. **Recrues envoyées sur les labels faibles.** À la création, le choix du label équilibre d'abord les comptes par langue.
   - Avec `decroissance_langue` = 0,5, un label à × 2 n'a jamais plus d'un compte d'avance sur un label à × 1 dans une même langue.
   - La performance ne fait que départager. Elle se mesure sur les vues des 15 derniers jours, pas sur la part de 10 k.
   - yellow a moins de comptes par langue qu'alpha_male. Il reçoit donc 3 fois plus de recrues que lui, alors qu'il fait 2,6 fois moins de 10 k.
   - La fermeture automatique est désactivée (`fermeture_min_posts` = 1 milliard).
   - Rien ne permet de fermer un label aux seules créations. `labels_fermes_app` retire aussi le label, la nuit, aux comptes qui le portent.
2. **alpha_male s'use.** Sa part de 10 k baisse 5 semaines de suite (16,4 % → 8,6 %), avec 1,7 jour de tests en stock. Le transfert depuis yellow ne doit pas se faire d'un bloc.
3. **207 comptes Calyra actifs** sont posés sur 5 labels « fille » qui ne percent pas encore.

## À améliorer

1. **alpha_male et yellow : transfert à sens unique, par étapes** (Max décide ; moteur, ops).
   - **a. Tout de suite, sans toucher aux comptes qui ont un public :**
     - Passer les 27 comptes yellow qui n'ont encore aucun post mûr (créés depuis le 10/11) sur alpha_male ou psycho_alpha_male, selon la langue, par `compte_deplacer` (journal, annulable). psycho_alpha_male prend ceux des langues où alpha_male a le moins de stock.
     - Donner aussi le label alpha_male aux 10 contenus yellow qui ont fait 10 k dans les 7 derniers jours (liste au complément), cette semaine, tant qu'ils sont frais.
     - Sources (corrigé l'après-midi, voir le complément) : garder king.sokas et aesthetico7647 ; mettre en pause masonmffvbf, celonstudio et stonemag.co ; ascendmotionx après le verdict de ses 13 contenus en test. rockyjune00, rockyjune11, supermaxing, klevr.mind, rileyscsinspo et _thecharismacode n'importent plus rien (dernier import entre le 19/08 et le 11/11) : rien à faire.
   - **b. Le 22/12, lire l'A/B weird_alpha (P78).** S'il gagne :
     - ajouter alpha_male à la moitié des comptes yellow qui postent (environ 20, tirés au sort par langue et classement, comme P78) ;
     - relire deux semaines plus tard.
   - **c. Si ça gagne encore :**
     - alpha_male sur tous les comptes yellow ;
     - king.sokas rebranchée sur alpha_male ;
     - yellow fermé (ses contenus restent en base) et son podz arrêté.
   - **d. Quand les tribus seront lues** (flux tendu 3.5) : fermer le sens yellow → alpha_male (`bleo_label_fermetures`, source yellow, receveur alpha_male).
   - **Condition** : alpha_male garde au moins 100 imports gardés par semaine.
   - **Gain attendu** :
     - les comptes yellow postent environ 84 posts par jour, à 3,6 % de 10 k ;
     - au niveau de l'A/B (+4 points) : +24 posts à 10 k par semaine ;
     - au niveau d'alpha_male : +34 ;
     - moins si le stock d'alpha_male s'use plus vite.
   - **Comment on saura** :
     - `21_ab_weird_alpha.sql` le 22/12 ;
     - la même lecture sur les comptes yellow tirés au sort ;
     - le r14 d'alpha_male dans la tenue (64 % aujourd'hui).
2. **alpha_male_film** : rien à faire côté comptes ni contenus. Par ménage, désactiver la source @dqnuproject (ops).
3. **Fermer tracey, thinkuke_art, Fathomly et polytay** comme dorian_art, scilla_art et ssazem (Max décide ; ops, podz).
   - Arrêter aussi leurs livraisons (134 contenus en 7 jours).
   - Destinations du 15/12 :
     - Artura → art_analyse ou adhd ;
     - Calyra de tracey → faceless_female_fit ;
     - polytay → smart_girl ;
     - Fathomly → psych_art ou psychologiefaits.
   - Comment on saura : `04_labels` sur les comptes déplacés, 10 jours après.
4. **Choix du label à la création : faire peser la part de 10 k**, c'est-à-dire l'indice (moteur).
   - Aujourd'hui, l'équilibre par langue décide presque seul, et la performance mesurée sur les vues ne fait que départager.
   - Le choix entre places de podz lit déjà la part de 10 k sur 14 jours (`partDixKLissee`). On peut l'étendre aux labels d'import.
   - C'est le point 3 du 15/12, étendu au choix des recrues.
   - En attendant, il faut un moyen de fermer un label aux seules créations, sans le retirer aux comptes qui le portent. Première cible : yellow, clean_study, Sagace, et les labels Calyra « fille » jusqu'à leur verdict.
   - Comment on saura : nouveaux comptes par label sur 7 jours (requête du rapport).
5. **Récolte : ne plus servir un contenu de podz qui n'a jamais fait 10 k** (moteur, à chiffrer d'abord à blanc sur un plan).
   - Ses créneaux iraient aux tests d'imports frais ou aux gagnants 10 k resservis.
   - Gain attendu : environ 245 créneaux par jour sont aujourd'hui à 1,1 %. Avec un remplaçant à 5 %, ce serait jusqu'à +65 posts à 10 k par semaine. Ce sera moins là où le label n'a rien d'autre à servir (P101).
6. **Calyra « fille » et podz du 1er/2/12 : verdict le 24/12** (analyste).
   - Calyra « fille » : avec environ 100 posts mûrs chacun et la référence corrigée.
   - Podz : aucun palier de plus avant un premier post à 10 k (P86).

## Complément de l'après-midi : que garder des sources yellow ?

Question : les sources yellow, y a-t-il du bon à garder ? C'est quand même du contenu.

- **Mettre une source en pause n'efface rien.** Ses contenus restent en base et continuent d'être servis. Seuls ses nouveaux posts cessent d'être importés.
- **Le bon, ce sont 10 contenus, pas les sources.**
  - Les 13 sources yellow ont 90 contenus qui ont déjà fait au moins un 10 k.
  - 10 en ont fait un dans les 7 derniers jours :

    | Contenu | Source | Posts | Langues | Posts à 10 k | Dernier 10 k | Meilleur post (vues) |
    | --- | --- | --- | --- | --- | --- | --- |
    | 7f0c74b3 | king.sokas | 40 | 22 | 12 | 15/12 | 122 000 |
    | c4f63f64 | king.sokas | 33 | 20 | 5 | 15/12 | 25 000 |
    | b2c52d8c | king.sokas | 39 | 19 | 13 | 13/12 | 65 900 |
    | b95d65d1 | king.sokas | 11 | 10 | 1 | 12/12 | 24 800 |
    | a8d9132e | king.sokas | 17 | 15 | 2 | 12/12 | 14 500 |
    | efd130cd | king.sokas | 40 | 24 | 9 | 10/12 | 118 300 |
    | 59159efa | aesthetico7647 | 23 | 16 | 2 | 12/12 | 79 500 |
    | 006e901e | aesthetico7647 | 34 | 19 | 4 | 10/12 | 27 000 |
    | a135380c | scaling.7 | 16 | 15 | 1 | 14/12 | 40 200 |
    | 2ce6e2f4 | scaling.7 | 28 | 16 | 3 | 14/12 | 31 000 |

  - Ils ont été postés dans 10 à 24 des 27 langues d'alpha_male.
  - Yellow n'a aucun compte dans 5 de ces langues : et, ja, nl, ru et sl. Ces 10 contenus n'y ont presque jamais été postés : cela fait environ 41 langues neuves, qu'on ne leur ouvre qu'en leur donnant aussi le label alpha_male.
  - Gain attendu : de l'ordre de 6 à 12 posts à 10 k, une seule fois, à condition de le faire cette semaine (voir la règle de fraîcheur ci-dessous).
- **Un gagnant ne vaut que tant que son 10 k est frais** (toute la flotte, imports, posts du 24/11 au 14/12) :

  | Dernier 10 k du contenu | Langue neuve | Langue déjà postée |
  | --- | --- | --- |
  | moins de 7 jours | 30,7 % (3 046 posts) | 12,4 % (1 324) |
  | 7 à 14 jours | 14,8 % (399) | 5,1 % (273) |
  | 14 à 30 jours | 6,8 % (338) | 2,9 % (276) |
  | plus de 30 jours | 4,0 % (353) | 0,8 % (241) |

  - En comparaison, les 3 premiers posts d'un import (son test) font 10,9 % (5 867 posts), et un non-gagnant resservi 2,7 % (2 103 posts).
  - C'est la loi de P82 (podz), vérifiée ici sur les imports.
- **L'ancien or de yellow est usé.**
  - Les 7 anciennes sources (stonemag.co, rockyjune00, rockyjune11, supermaxing, klevr.mind, _thecharismacode, rileyscsinspo) ont 70 gagnants.
  - Ils ont été très bons en septembre et octobre : stonemag.co faisait 18,5 % de 10 k sur ses reposts avant le 24/11, avec un record à 683 500 vues.
  - Leur dernier 10 k date du 28/10 au 26/11. Selon la source, chacun a été posté en moyenne 13 à 27 fois, dans 10 à 17 langues.
  - Depuis le 24/11 : 1 post à 10 k sur 140 reposts. Les garder en rotation ne sert à rien.
- **Les nouveaux posts des sources ne valent presque rien.**
  - Depuis le 30/11, 320 imports de sources yellow ont été refusés :
    - 194 hors sujet pour Sophia (pertinence sous 50) ;
    - 93 dans le sujet, mais trop faibles chez la source (1 000 à 2 000 vues, ELO sous le seuil de 63) ;
    - 33 qui ne sont pas des slideshows (moins de 3 slides).
  - Une source donne son meilleur au premier lot, quand on importe ses posts les plus vus :
    - king.sokas : 52 000 vues en moyenne chez la source au premier lot (8 gagnants sur 21 postés), 9 000 au deuxième (1 sur 33), 2 000 au troisième (92 refusés sur 92) ;
    - stonemag.co : 133 000 au premier lot, 6 600 depuis novembre (5 refusés sur 5).
- **Verdict par source :**

  | Source | Contenus frais | Nouveaux posts | Proposition |
  | --- | --- | --- | --- |
  | king.sokas | 6 | 92 refusés sur 92 le 7/12 | garder : c'est le modèle du label (`attendu`) ; sur alpha_male à l'étape c |
  | aesthetico7647 | 2 | 49 refusés sur 51 le 30/11 | garder pour l'instant |
  | scaling.7 | 2 | essai jugé « ne tient pas » le 14/12 | rien à faire |
  | ascendmotionx | 0 (0 sur 43 posts) | 13 contenus encore en test | attendre leur verdict, puis pause s'il n'y a rien |
  | masonmffvbf | 0 (0 sur 36 posts) | 43 refusés sur 48 | pause |
  | celonstudio | 0 (3 usés) | 71 refusés sur 100 | pause |
  | stonemag.co | 0 (12 usés) | 5 refusés sur 5 depuis novembre | pause |
  | rockyjune00, rockyjune11, supermaxing, klevr.mind, rileyscsinspo, _thecharismacode | 0 (58 usés) | plus aucun import depuis le 19/08 à 11/11 selon la source | rien à faire |

- **Le vrai gaspillage, c'est de resservir les vieux gagnants** (P122, nouvelle).
  - Sur toute la flotte, du 24/11 au 14/12 : 1 208 reposts d'imports dont le dernier 10 k date de plus de 14 jours, à 3,9 % de 10 k, contre 10,9 % pour un test d'import.
  - Dans yellow, c'est faute de mieux : il n'a plus d'import à tester (0,1 jour de tests en stock). Le transfert vers alpha_male règle cela pour ses comptes.
  - Proposition (moteur, à chiffrer à blanc avec P82 et P118) : dans la valeur, compter l'âge du dernier 10 k, et préférer un test d'import ou un gagnant frais à un gagnant dont le dernier 10 k a plus de 14 jours.

## Suivi des pistes précédentes

- **P9** (alpha_male_film faible) : confirmée et close.
  - Fermé par la nuit le 16/10, aucun compte.
  - 2,0 % de posts à 10 k sur 738 posts, contre 6 à 7 % pour alpha_male et yellow.
- **P58** (podz faibles) : confirmée. La récolte de contenus de podz qui n'ont jamais fait 10 k fait 1,1 % (3 673 posts), et 0 % dans yellow, RH et beau_smart_girl.
- **P78** (A/B weird_alpha) : à mi-parcours, le test est devant (10,4 % contre 6,0 %, p ≈ 0,11). Lecture le 22/12.
- **P111** (alpha_male sans imports) : les imports sont revenus (94 gardés la semaine du 7/12), mais la part de 10 k continue de baisser (8,6 % la semaine du 7/12).
- **P115** (labels à fermer) :
  - 3 sur 7 sont fermés (1109) ;
  - tracey, thinkuke_art, Fathomly et polytay sont encore ouverts et livrent ;
  - la fermeture aux recrues n'est pas faite : les 5 labels faibles ont reçu 6 à 18 recrues chacun en 7 jours.
