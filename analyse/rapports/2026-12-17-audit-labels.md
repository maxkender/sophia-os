# Analyse du 2026-12-17 : audit des labels (alpha_male, yellow, film, retardataires)

*17 décembre 2026, vers 12 h. Analyste, lecture seule de la base de prod. Rien n'est appliqué.*

*Mise à jour de fin de journée : le plan de fusion est validé et appliqué le 17/12 à 17 h 10 (migration 1120) : yellow fermé, podz 4 et 9 arrêtés. Voir « Complément de fin de journée » en bas.*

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
     - Sources (corrigé le soir, voir le complément du soir § 3) : king.sokas, stonemag.co et aesthetico7647 passent sur alpha_male ; pause pour masonmffvbf, celonstudio et ascendmotionx. rockyjune00, rockyjune11, supermaxing, klevr.mind, rileyscsinspo et _thecharismacode n'importent plus rien (dernier import entre le 19/08 et le 11/11) : rien à faire.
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
  - Depuis le 30/11, 320 imports de sources yellow ont été refusés.
  - **Corrigé le soir** : le partage « 194 hors sujet, 93 trop faibles, 33 pas des slideshows » était faux, la pertinence ne refuse pas seule. Le bon décompte est au complément du soir, § 1.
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
  | stonemag.co | 0 (12 usés) | 5 refusés sur 5 depuis novembre | garder (corrigé le soir : son contenu fait 27,8 % quand il a 40 k vues chez la source) |
  | rockyjune00, rockyjune11, supermaxing, klevr.mind, rileyscsinspo, _thecharismacode | 0 (58 usés) | plus aucun import depuis le 19/08 à 11/11 selon la source | rien à faire |

- **Le vrai gaspillage, c'est de resservir les vieux gagnants** (P122, nouvelle).
  - Sur toute la flotte, du 24/11 au 14/12 : 1 208 reposts d'imports dont le dernier 10 k date de plus de 14 jours, à 3,9 % de 10 k, contre 10,9 % pour un test d'import.
  - Dans yellow, c'est faute de mieux : il n'a plus d'import à tester (0,1 jour de tests en stock). Le transfert vers alpha_male règle cela pour ses comptes.
  - Proposition (moteur, à chiffrer à blanc avec P82 et P118) : dans la valeur, compter l'âge du dernier 10 k, et préférer un test d'import ou un gagnant frais à un gagnant dont le dernier 10 k a plus de 14 jours.

## Complément du soir : refus d'import revus, alpha_male_film, fusion des 3 labels

### 1. Les refus d'import des sources yellow, revus de près

- **Ce que fait la note d'import** (`import_contenu.ts`, réglages `scoring`) :
  - note = (0,5 × 50 + base) ÷ 1,5, refus sous 63 ;
  - base = 45 % de piste de la source + 55 % × (70 % de vues chez la source + 30 % de pertinence Sophia) ;
  - au-delà de 40 000 vues chez la source, l'import est forcé ;
  - la pertinence ne refuse donc jamais seule. Recalculée avec cette formule, la note retombe au centième près sur celle en base.
- **Les 320 refus depuis le 30/11, recomptés :**
  - 33 ne sont pas des slideshows (1 ou 2 images) ;
  - 127 ont trop peu de vues chez la source : même avec une pertinence de 100, ils restaient sous 63 ;
  - 160 ont basculé à cause de la pertinence, dont 146 notés avant le changement d'angle du 7/12 (ci-dessous).
- **king.sokas, lot par lot** (les lots vont des posts les plus vus aux moins vus) :

  | Lot | Posts | Gardés | Vues chez la source (médiane) | Âge du post à l'import | Refus : pas un slideshow | Refus : trop peu de vues | Refus : pertinence |
  | --- | --- | --- | --- | --- | --- | --- | --- |
  | 24/11 | 30 | 23 | 39 600 | 49 jours | 1 | 0 | 6 |
  | 4/12 | 100 | 42 | 7 700 | 79 jours | 3 | 0 | 55 (pertinence moyenne 24) |
  | 7/12, 5 h 50 | 92 | 0 | 1 500 | 87 jours | 18 | 55 | 19 (3 500 vues en médiane) |

  - Le lot du 7/12 n'est pas « trop frais » : ce sont de vieux posts qui n'ont pas pris chez la source. Ses refus sont presque tous justes (73 sur 92 pour les vues ou le format).
- **La pertinence était mal réglée avant le 7/12 vers 16 h.**
  - Jusque-là, le juge ne lisait pas l'angle du label (commit b4bb5cf4d du 7/12). Sur les imports des sources alpha du 23/11 au 7/12, il notait en moyenne 36, avec 72 % des contenus sous 50 et 57 % gardés (669 contenus).
  - Depuis : 79 de moyenne, 11 % sous 50 et 79 % gardés (434 contenus).
  - Les lots de king.sokas du 4/12 et du 7/12 ont été jugés avant le changement.
- **Dans les labels alpha, la pertinence ne prédit pas les vues, c'est même l'inverse** (imports gardés, posts du 1/10 à J-3) :

  | Pertinence | Contenus | Posts | Posts à 10 k | Dont source à 20 k vues et plus |
  | --- | --- | --- | --- | --- |
  | moins de 30 | 296 | 1 817 | 16,4 % | 17,6 % |
  | 30 à 49 | 355 | 1 704 | 11,0 % | 13,5 % |
  | 50 à 69 | 198 | 1 057 | 10,4 % | 10,3 % |
  | 70 et plus | 593 | 2 753 | 8,3 % | 10,9 % |

  - Elle sert à juger si Sophia se place bien dans le post, ce qui compte pour la conversion. On ne peut pas mesurer ici l'effet sur les essais ; sur les vues, elle ne sert à rien dans ces labels.
- **Ce qu'on peut reprendre :**
  - Refusés avant le 7/12 qui passeraient avec la pertinence moyenne d'aujourd'hui (79) : 153 dans les sources yellow et 96 dans les sources alpha_male.
  - Mais ce sont les vues chez la source qui font le résultat :

    | Source | Moins de 10 k vues chez la source | 10 à 40 k | 40 k et plus |
    | --- | --- | --- | --- |
    | king.sokas | 0 sur 33 tests | 6,5 % (3 gagnants sur 21 contenus) | 18,9 % (6 sur 14) |
    | millyjhino | 3,2 % (7 sur 113) | 7,1 % (20 sur 124) | 20,2 % (19 sur 78) |
    | stonemag.co | 6,7 % (1 sur 7) | 12,5 % (1 sur 6) | 27,8 % (10 sur 12) |

  - Ne valent la peine que les refusés d'au moins 10 k vues chez la source, venant de sources fortes, à 14 % de posts à 10 k ou plus chez nous depuis le 1/10 (fremrag 29,5 %, daily.geez 24,6 %, stonemag.co 16,4 %, millyjhino 16,3 %, king.sokas 14,3 %) : 38 contenus (king.sokas 19, daily.geez 11, fremrag 4, millyjhino 3, stonemag.co 1). On peut en attendre environ 7 % de 10 k en test, et à peu près un gagnant sur sept.
  - daily.geez ne tient qu'à un contenu (1 gagnant sur 9) : ses 11 sont un pari.
  - Restent dehors, sous 14 % chez nous : jco.mindset 6 (8,1 %), trusttheprocces1 5 (1,8 %), aesthetico7647 4 (6,4 %), masonmffvbf 3 (0 sur 36 posts), et 1 chacun pour selfsculpt_, _thecharismacode et scaling.7.
  - celonstudio en a 62 (22 400 vues en médiane), mais son contenu fait 3,1 % chez nous (131 posts) : à laisser.

### 2. alpha_male_film

- **Ce que c'est** : 65 contenus de @dqnuproject, plus 1 autre. Ce sont des maximes de motivation en 5 slides (« Charisma isn't about being the loudest person in the room… »), postées de fin juillet au 18/10.
- **Résultats** : 15 posts à 10 k sur 738 mesurés (2,0 %), médiane autour de 1 000 vues.

  | Mois | Posts | Posts à 10 k | Tests (3 premiers posts) |
  | --- | --- | --- | --- |
  | août | 234 | 3,8 % | 5,3 % |
  | septembre | 297 | 0,7 % | 2,6 % |
  | octobre | 205 | 2,0 % | 0 % |

- **Les meilleurs** : 13 contenus ont fait un 10 k, dont 2 seulement deux fois. Les 5 qui ont dépassé 19 000 vues :

  | Contenu | Accroche | Meilleur post | Posts à 10 k | Langues | Dernier 10 k |
  | --- | --- | --- | --- | --- | --- |
  | 2003a9ac (rejeté depuis) | A great social life isn't built through luck… | 54 800 | 2 | 7 | 15/10 |
  | 4e7e58ad | People don't remember the loudest person in the room… | 44 100 | 1 | 14 | 10/08 |
  | 7f2ef08d | Charisma isn't about being the loudest person in the room… | 28 500 | 1 | 8 | 07/08 |
  | bd9f1859 | (sans titre) | 22 100 | 1 | 12 | 28/08 |
  | 801701a9 | Most hobbies entertain you. These hobbies make you smarter… | 19 000 | 1 | 11 | 14/10 |

- **Pas de retour après repos.**
  - Il reste des langues à ces contenus (8 en moyenne sur 27), mais leur dernier 10 k date de 2 à 4 mois.
  - Sur toute la flotte, un vieux gagnant (dernier 10 k à plus de 30 jours) reposté après 30 jours de pause fait 6,2 % de 10 k dans une langue neuve (65 posts), contre 7,0 % sans pause (685 posts).
- **Et ça ne colle pas à la ligne d'alpha_male**, qui exclut les « maximes de motivation » (`labels.attendu`).
- **Verdict** : rien d'important à garder. Au plus les 5 meilleurs, pour un tour de tests dans des langues neuves, avec environ 5 à 6 % de 10 k à en attendre.

### 3. Fusionner les 3 labels en ne gardant que le meilleur de yellow et de film

D'accord sur le fond. Concrètement (Max décide ; moteur, ops) :

- **Comptes** :
  - Les 67 comptes actifs de yellow le quittent.
  - Les quelque 40 qui postent vont sur alpha_male.
  - Les 27 sans post mûr vont sur psycho_alpha_male (23 jours de tests en stock, indice × 3,1), ou sur alpha_male dans les langues où psycho_alpha_male est déjà servi.
  - Film n'a plus de compte.
- **Contenus portés sur alpha_male** :
  - yellow : les 10 gagnants frais, plus les 18 contenus encore en test de king.sokas (15) et scaling.7 (3) ;
  - les 38 refusés à reprendre (§ 1), après une nouvelle note avec la pertinence d'aujourd'hui ;
  - film : rien, ou ses 5 meilleurs.
- **Ce qui reste derrière** (en base, plus servi) : les 80 gagnants usés de yellow, ses non-gagnants jugés, les tests de celonstudio et d'ascendmotionx (0 sur 43), et les 61 autres contenus de film.
- **Sources** :
  - king.sokas, stonemag.co et aesthetico7647 passent sur alpha_male ; aesthetico7647 en sursis (6,4 % chez nous depuis le 1/10, mais 2 gagnants frais) : pause si son prochain lot ne donne rien ;
  - pause pour masonmffvbf, celonstudio et ascendmotionx ;
  - les 6 anciennes ne font plus rien.
- **Podz** : arrêter le podz yellow (pod 4), qui ne livre plus depuis le 9/12. Le podz alpha_male (pod 9) continue.
- **Puis** fermer yellow (`labels_fermes_app`) ; film l'est déjà.
- **Outil** :
  - `label_fusionner` (1075) ne convient pas : il refuse un label qui a un podz (alpha_male a le pod 9, yellow le pod 4), et il déplace tout le stock.
  - `podz_fusionner` déplace tout, lui aussi.
  - Il faut une variante partielle : déplacer les comptes (`compte_deplacer`, journalisé et annulable), ajouter alpha_male à une liste de contenus avec leurs familles BLEO, rebrancher les sources choisies, puis fermer. À faire tourner à blanc d'abord.
- **Condition sur le stock** :
  - alpha_male fusionné, ce serait environ 145 comptes, sur 28 imports à tester (1,7 jour).
  - Le départ des 27 jeunes comptes vers psycho_alpha_male et la pertinence corrigée (79 % d'imports gardés contre 57 %) doivent suffire, à vérifier.
  - Comment on saura : imports gardés par semaine d'alpha_male (au moins 100, P111), r14 et part de 10 k dans la tenue.
- **Gain attendu** :
  - les comptes yellow postent environ 84 posts par jour à 3,6 % de 10 k ;
  - au niveau d'alpha_male (8,6 à 9,4 %), cela fait +29 à +34 posts à 10 k par semaine ;
  - plus si une partie va sur psycho_alpha_male.
- **L'A/B weird_alpha du 22/12 (P78)** n'est plus un préalable pour yellow : alpha_male est devant dans 16 langues sur 18. Il reste utile pour weird_alpha.

## Complément de fin de journée : le plan validé et appliqué

Plan validé le 17/12 en fin d'après-midi, avec un changement : **les deux podz s'arrêtent**, le 4 (yellow) et le 9 (alpha_male). Le podz 9 fait 2,9 % de posts à 10 k sur 14 jours, presque tout en récolte de vieux contenus, contre 10,5 à 17 % pour les imports d'alpha_male. Appliqué le 17/12 à 17 h 10 (heure de Paris) : voir « Appliqué » plus bas.

### Ce que fait le script

Brouillon : `analyse/outils/audit-labels-2026-12-17/brouillon_1120_fermer_alpha_yellow.sql` ; version appliquée : `supabase/migrations/1120_fermer_alpha_yellow.sql` (une seule transaction ; il s'arrête sans rien faire si une vérification échoue).

1. **27 contenus passent sur alpha_male, avec leurs familles BLEO** :
   - les 10 gagnants frais des imports yellow ;
   - le dernier gagnant du podz 4 (`73692491`, 10 k le 9/12) ;
   - les 3 imports de king.sokas pas encore jugés ;
   - et 13 variantes écrites par le podz 4 sur les mêmes accroches, qui suivent leur famille.
   - Une famille rejoint celle d'alpha_male qui a la même accroche (`ce4de436` → `c18907c2`, qui devient gagnante).
2. **Les 38 refusés à reprendre** (P123) passent sur alpha_male et repartent dans la file d'import, pour une nouvelle note avec l'angle d'aujourd'hui. Coût : une dizaine de dollars au plus.
3. **Podz 4 et 9 fermés** (guichet et validation automatique). Leurs deux routines du matin (6 h 27 et 7 h 17) sont à couper à part.
4. **Les 67 comptes actifs de yellow** :
   - ceux qui ont un post de plus de 3 jours vont sur alpha_male (41 ou 42 selon l'heure) ;
   - les autres sur psycho_alpha_male (25 ou 26) ;
   - chaque déplacement est journalisé et annulable.
5. **yellow fermé pour Sophia**, aussi pour les nouveaux comptes.
6. **Sources** : king.sokas, stonemag.co et aesthetico7647 importent désormais dans alpha_male. Les 10 autres sources yellow sont éteintes (scaling.7 comprise, plus 6 anciennes qui n'importent plus rien).

### Ce qu'on a appris en l'écrivant

- **Rebrancher une source emmène tous ses anciens contenus.**
  - Un déclencheur (`compte_reference_labels_propager`) recopie les labels d'une source sur tous ses contenus.
  - Pour les 3 sources, environ 110 vieux contenus valides (dont 12 gagnants usés de stonemag.co) et 200 refusés passeraient sur alpha_male.
  - Le script coupe ce déclencheur le temps du geste : seuls les nouveaux posts iront sur alpha_male.
  - Attention ensuite : changer les labels de ces 3 sources depuis la page Sources relancerait la recopie.
- **yellow était « ouvert de force »** (`labels_ouverts_app`), et l'ouverture forcée l'emporte sur la fermeture. Le fermer, c'est aussi l'en retirer.
- **Pas besoin de toucher à la description d'alpha_male** (je l'avais proposé) :
  - le juge des imports lit l'angle du label, qui couvre déjà le style de king.sokas ;
  - les éclaireurs prennent comme modèles les sources actives du label, et king.sokas en fera partie.
- **Arrêter les reposts des vieux contenus du podz 9 n'a pas d'interrupteur** : la fermeture des familles est recalculée chaque nuit. Il faut la règle P118, à part, à blanc d'abord. En attendant, fermer le podz arrête seulement les nouveaux contenus.
- **Déplacer un compte coûte 2,1 s** (calcul qui prépare le tirage). 66 comptes, ce serait plus de 2 minutes dans une même transaction. Le script coupe ce calcul pendant la boucle et le fait une seule fois à la fin.
- **Des « 18 en test » de king.sokas et scaling.7, il n'en reste que 3** (king.sokas) : les autres ont été jugés depuis. Les 3 partent sur alpha_male.

### Essai

Sur une copie locale des lignes touchées (3 335 contenus, 2 316 familles, 140 comptes ; fonctions et déclencheurs copiés de la prod) :

- la migration passe, et une deuxième passe ne change rien ;
- la migration suivie du script de retour (`brouillon_1120_retour.sql`) rend l'état d'avant, sauf le journal des 66 déplacements annulés.

### Appliqué le 17/12

1. **Migration 1120**, appliquée à 17 h 10 (heure de Paris), en une transaction, vérifiée après coup :
   - 27 contenus et 14 familles sur alpha_male ; `ce4de436` réunie à `c18907c2`, gagnante ;
   - podz 4 et 9 fermés (guichet et validation automatique) ;
   - comptes : 41 sur alpha_male, 25 sur psycho_alpha_male, et yellow retiré à sofia.cultura4148, qui avait déjà alpha_male. Plus aucun compte actif sur yellow ;
   - yellow fermé pour Sophia, retiré des ouverts forcés ;
   - king.sokas, stonemag.co et aesthetico7647 importent dans alpha_male ; plus aucune source yellow allumée. Leurs 309 vieux contenus restent sur yellow ;
   - sauvegarde : 144 lignes dans `sauvegarde_1120_alpha`. Retour arrière : `docs/sql/1120_retour_arriere.sql`.
2. **Les 2 routines du matin des podz 4 et 9 sont coupées.**
3. **PR** [maxkender/sophia-os#3455](https://github.com/maxkender/sophia-os/pull/3455), mergée à 17 h 17 : la migration, le retour arrière, et les 2 podz en pause dans `pods/rythme.json` et dans le tableau du chef des podz.
4. **Les 38 réimports** sont passés en 4 minutes (17 h 10 à 17 h 14) :
   - 24 sont gardés à la note (pertinence d'environ 70) et continuent (nettoyage, ELO) ;
   - 14 sont de nouveau refusés (pertinence d'environ 22 : sujets trop loin de la culture générale pour Sophia) : king.sokas 7 sur 19, millyjhino 3 sur 3, fremrag 2 sur 4, daily.geez 1 sur 11, stonemag.co 1 sur 1.
5. **Migration 1121 (règle P118 pour les podz fermés)**, appliquée à 17 h 40, vérifiée après coup (le code des 2 fonctions est exactement celui testé sur une copie) :
   - un contenu jugé d'un podz fermé qui n'a jamais fait 10 k n'est plus servi : ni au tirage, ni en remplaçant. Les contenus à 10 k restent, ceux encore à juger finissent leurs tests ;
   - interrupteur `reglages.bleo.valeur.podz_fermes_sans_10k_exclus` ; retour arrière : `docs/sql/1121_retour_arriere.sql` ;
   - 1 536 contenus sortis de 17 podz fermés (podz 9 : 620, ses 39 contenus à 10 k restent ; podz 4 : 557 ; remakes_louaannee : 3).
6. **Tirage du 18/12 relancé** à 17 h 40 (run `d3c1d56b`, 2 min 08), comme le 15/12 : le plan de 14 h (run `c75cae45`) avait été tiré avant 1120 et est marqué « remplacé par le tirage du soir ».
   - Même taille : 2 156 créneaux, 2 vides ; 211 places réservées aux chauds (209 avant) ; 24 livraisons rattachées avant le tirage.
   - Contenus sortis par 1121 au plan : 12 → 0 (podz 9 : 4 → 0, podz 4 : 7 → 0, louaannee : 1 → 0).
   - Les 44 anciens comptes yellow qui postent demain (88 créneaux) : contenus yellow 47 → 0, contenus du podz 4 11 → 0, contenus de leurs labels 22 → 72 ; les 16 autres sont des récoltes de psycho_alpha_male sur des comptes alpha_male (même tribu). Les 22 autres comptes n'ont aucun créneau demain, dans les deux plans (2 en chauffe, 20 sans chauffe).
   - Les remplaçants marchent avec la règle : 120 candidats essayés sur 12 comptes alpha_male, aucun contenu sorti.
7. **PR** [maxkender/sophia-os#3457](https://github.com/maxkender/sophia-os/pull/3457), mergée à 17 h 51 : la migration 1121, son retour arrière et le script de la relance du tirage.
8. **Page Labels & applications** : yellow n'y était pas grisé, car la page ne lisait pas les fermetures des réglages. Elle grise maintenant, avec un badge « fermé », tout label fermé pour toutes les applications qu'il sert : 12 en prod (yellow, alpha_male_film, bitter_sophia, coolgirl_art, cozy_girl, dorian_art, ivy_art, mariadiana_art, Milly, Plony, scilla_art, ssazem). PR [maxkender/sophia-os#3458](https://github.com/maxkender/sophia-os/pull/3458), mergée à 18 h 13.

**Comment on saura** :
- part de 10 k des anciens comptes yellow à 7 et 14 jours (attendu : de 3,6 % vers 8 à 9 %) ;
- imports gardés par semaine d'alpha_male (au moins 100, P111) ;
- % à 10 k en test des 38 repris.

## Complément du soir : alpha_male tient-il la charge ?

Question du 17/12 au soir : avec les 41 comptes de yellow en plus, alpha_male va-t-il tenir, langue par langue ? Mesuré en lecture seule sur le plan relancé du 18/12 (run `d3c1d56b`).

**Demain, oui.**
- 216 créneaux d'alpha_male (137 dans le plan de 14 h), sur 115 comptes qui postent, dont les 41 venus de yellow.
- 60 tests d'imports et 151 gagnants qui ont déjà fait 10 k ; 1 perdant, aucun créneau vide.

**Le stock par langue** : gagnants à 10 k jamais postés dans la langue, au rythme de demain, en comptant les nouveaux 10 k (0,7 par jour ; 6 par semaine le 8/12, 3,5 aujourd'hui).
- 4 à 7 jours en allemand, anglais, turc, hongrois, grec et italien ;
- 9 à 20 jours en roumain, croate, bulgare, tchèque, finnois, espagnol, polonais, suédois, français et portugais du Brésil ;
- plus de 3 semaines dans les 10 autres langues.
- Une langue à sec ne laisse pas de créneau vide : le moteur ressert des gagnants déjà postés dans la langue, qui font beaucoup moins de 10 k (P122).

**Ce qui décide : les imports.**
- alpha_male a maintenant 57 créneaux de test par jour (36 avant), tous pris demain.
- Il ne reste que 35 contenus à tester (68 passages) : la file est vide après le 18/12.
- Les imports gardés (80 à 100 par semaine, une vingtaine de passages de test par jour) ne remplissent que 40 % de cette capacité. Le reste repart en récolte, ce qui vide plus vite les langues justes.
- La tenue du moteur, refaite sur le plan relancé, passe de vert à orange (r14 0,41 pour un seuil de 0,5 ; imports à 0,47 de la capacité pour 0,5). `bleo_tenue_jours` montre encore le plan de 14 h pour le 18/12 : la tenue n'est calculée qu'à 14 h 25.

**Les langues qui patinent déjà** (posts publiés il y a 3 à 17 jours ; alpha_male : 9,7 % à 10 k sur 1 943 posts) :
- allemand 1,4 % (143 posts), anglais 0,9 % (109), letton 1,9 % (54), slovène 2,5 % (81), estonien 3,0 % (33), roumain 3,8 % (79) ;
- en face : japonais 43 % (28), lituanien 25 % (28), portugais du Brésil 17 % (58), hébreu 16 % (76), turc 16 % (140), polonais 15 % (73), hongrois 14 % (121).
- L'allemand cumule les deux : résultats faibles et stock parmi les plus justes. Il a reçu 3 comptes de yellow (7 en tout).

**psycho_alpha_male** :
- il marche bien : 20,6 % à 10 k (233 posts) ;
- mais seuls 23 de ses 77 comptes postent. Les 54 autres n'ont pas commencé (22 venus de yellow, 23 créés cette semaine) : pas de chauffe, aucun post depuis 7 jours ;
- 192 imports attendent leurs tests, pour 9 créneaux de test par jour ; ses gagnants jamais postés par langue sont rares (4 à 18) ;
- quand ses 54 comptes démarreront, sa demande passera d'environ 46 à 150 posts par jour : plus de tests, mais d'abord des reposts des mêmes gagnants.
- alpha_male a aussi 31 comptes qui ne postent pas encore (28 sans chauffe, 3 en chauffe).

**Proposé (rien n'est fait)** :
1. Plus d'imports pour alpha_male : environ 200 gardés par semaine pour remplir ses tests (nouvelles sources, imports plus fréquents des sources rebranchées).
2. Ne plus mettre de comptes allemands ni anglais sur alpha_male tant que ces langues restent sous 2 %.
3. Tester les imports de psycho_alpha_male sur les créneaux de test libres d'alpha_male (même tribu) : à vérifier dans le moteur.

**Comment on saura** : la tenue d'alpha_male au tirage du 19/12, ses tests par jour, et la part de 10 k par langue des anciens comptes yellow à 7 et 14 jours.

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
