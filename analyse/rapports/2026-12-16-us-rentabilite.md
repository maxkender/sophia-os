# Analyse du 2026-12-16 : les comptes États-Unis rapportent-ils ce qu'ils coûtent ?

Données : base de prod et base de l'appli Sophia, lues le 16/12.
- **Coût :** la paie réelle de chaque semaine, calculée par `paie_calculer_v3(lundi)`, pour les posteurs qui ont un compte aux États-Unis (`comptes.pays = 'US'`).
- **Vues :** passages publiés, hors rappels, vues relevées vers J+2 ou J+3.
- **Revenus et essais Sophia :**
  - revenu net par semaine aux États-Unis : `rc_proceeds_pays_semaine` (RevenueCat) ;
  - essais US de la base de l'appli (`subscription_events`, production) ;
  - passages au paywall par langue du téléphone (`onboarding_events`, étape `paywall`).
- **Réserves :**
  - RevenueCat compte par pays : un essai US ne vient pas forcément de nos posts.
  - Rien sur les revenus de Calyra et d'Artura (P110). Un tiers des comptes US qui postent servent Calyra : cette moitié-là ne peut pas être jugée.
  - La semaine du 14/12 est incomplète.

## Ce qui a changé

- **26/11 (migration 0867) :** les nouvelles recrues US sont payées 30 $ par compte et par semaine, contre 14 $ avant. Les anciens gardent 14 $.
- **4/12 (0945) :** en anglais, BLEO ne fait plus de tests. Les comptes anglais reçoivent surtout des contenus déjà gagnants ailleurs, avec une fatigue plus douce (0,85).
- **9/12 (1053) :** dans les podz, un passage en anglais ne compte plus comme test.
- **Le recrutement US a continué.** Le 4/12, l'audit proposait de le geler (P44). Depuis, 46 comptes US de plus ont été créés. Il y a aujourd'hui 110 comptes US actifs, dont 99 créés depuis le 20/11 ; 31 ont posté cette semaine.

## En bref

- **Pour Sophia, ce n'est pas rentable à 30 $, et rien ne montre que ça le deviendra.**
  - Les vues US ont triplé : 1,6 M la semaine du 7/12, pour 592 $ de paie.
  - Mais le revenu US de Sophia reste plat, autour de 600 € par semaine.
  - Les essais US baissent : 59 et 82 par semaine mi-novembre, 42 et 41 depuis. C'est −40 %, quand le reste du monde fait −20 %.
- **Une vue US coûte 4,4 fois plus cher** qu'une vue du reste de la flotte : 0,37 $ pour 1 000 vues, contre 0,08 $.
- **Le gros de la facture n'est pas encore arrivé.**
  - 94 comptes US sont à 30 $, dont 68 qui n'ont encore rien posté.
  - Quand ils posteront, la paie US passera d'environ 600 $ à environ 3 000 $ par semaine.
  - Même en donnant à nos comptes tous les essais US des téléphones en anglais, le revenu plafonne à environ 300 $ par semaine.
- **Le critère fixé le 4/12 n'est pas atteint.** Il fallait une médiane d'au moins 1 200 vues sur les posts n° 11 à 30 des comptes US Sophia. On est à 599 (posts n° 11 à 20) et 515 (n° 21 à 30).
- **Ce qui marche : History et psychologiefaits font des viraux aux États-Unis** (638 k, 302 k, 148 k, 123 k). Mais même le post à 638 k ne fait pas bouger les paywalls en anglais les jours suivants.

## Chiffres clés

**Coût et vues des comptes US, par semaine**

| Semaine | Posteurs US payés | Dont à 30 $ | Paie US | Posts faits / prévus | Vues Sophia US | Vues Calyra US |
| --- | --- | --- | --- | --- | --- | --- |
| 16/11 | 11 | 0 | 168 $ | 125 / 186 | 0,30 M | — |
| 23/11 | 12 | 0 | 182 $ | 131 / 177 | 0,46 M | — |
| 30/11 | 13 | 3 | 244 $ | 149 / 237 | 0,30 M | 0,01 M |
| 7/12 | 23 | 16 | 592 $ | 273 / 420 | 1,11 M | 0,48 M |

- Sur les 1,11 M de vues Sophia US de la semaine du 7/12, un seul post en fait 57 % : « 5 things banned in North Korea » (History, 638 k).
- Le meilleur compte Sophia US fait 59 % des vues Sophia US sur deux semaines. Le meilleur compte Calyra US fait 90 % des vues Calyra US.
- Reste de la flotte la même semaine : 6 991 $ de paie pour 82,9 M de vues, soit 0,08 $ pour 1 000 vues. Les comptes US : 0,37 $ (592 $ pour 1,6 M de vues).

**Ce qui revient à Sophia aux États-Unis**

| Semaine | Revenu net US (RevenueCat) | Essais US | Part des essais mondiaux | Paywalls US, téléphone en anglais | Paywalls US, téléphone en espagnol |
| --- | --- | --- | --- | --- | --- |
| 16/11 | 522 € | 59 | 1,6 % | 291 | 2 791 |
| 23/11 | 633 € | 82 | 2,0 % | 314 | 3 068 |
| 30/11 | 625 € | 42 | 1,4 % | 258 | 1 955 |
| 7/12 | 589 € | 41 | 1,3 % | 253 | 1 934 |

- **Les vues de nos comptes US ont triplé, mais les paywalls en anglais n'ont pas bougé.**
  - Le jour du post à 638 k (9/12) et les deux jours suivants : 30, 26 et 26 paywalls en anglais. Sur la période, ils varient entre 25 et 63 par jour.
  - Les 13 et 14/12, il y a eu 57 et 54 paywalls, après les posts à 302 k et 148 k. C'est un petit pic, mais ce niveau a déjà été vu sur d'autres week-ends (57 et 52 les 29 et 30/11).
- **88 % des paywalls US viennent de téléphones en espagnol.** Nos comptes anglais ne visent pas ce public (P47).

**Le plafond le plus généreux.** Le 4/12, 45 % des essais US identifiés venaient de téléphones en anglais. Cela fait 18 à 20 essais par semaine, à 16,2 $ brut chacun, soit environ 300 $ par semaine. C'est toute la demande anglophone US, quelle qu'en soit la source : bouche-à-oreille, comptes britanniques, recherche… Même si tout venait de nos comptes US, ça couvrirait la moitié de la paie d'aujourd'hui, et un dixième de la paie à venir.

**À âge de compte égal** (comptes US créés depuis le 15/10, hors rappels)

| Posts n° | Sophia : médiane / % à 10 k | Calyra : médiane / % à 10 k |
| --- | --- | --- |
| 1 à 10 | 466 / 6,3 % (29 comptes) | 377 / 1,9 % (25 comptes) |
| 11 à 20 | 599 / 9,2 % (15 comptes) | 397 / 5,5 % (9 comptes) |
| 21 à 30 | 515 / 3,6 % (10 comptes) | 434 / 0 % (1 compte) |
| 31 et plus | 408 / 1,5 % (8 comptes) | — |

Le critère du 4/12 (médiane d'au moins 1 200 sur les posts n° 11 à 30) n'est pas atteint : on en est à la moitié. Et ça ne monte pas avec l'âge du compte.

## Ce qui marche

- **L'anglais va un peu mieux depuis 0945, mais c'est encore une piste.**
  - Semaine du 7/12 en en-US : médiane de 755 et 9,1 % de posts à 10 k, contre 476 et 2,6 % la semaine du 30/11.
  - Le reste de la flotte monte aussi (de 814 à 1 040 de médiane). Le rapport entre les deux passe de 0,58 à 0,73.
  - Une seule semaine : à confirmer.
- **History et psychologiefaits.** Les 8 meilleurs posts US depuis le 7/12 viennent de ces deux labels (Sophia) et de looksmaxxing_man (Calyra, 226 k). C'était déjà ce que disait l'audit du 4/12 (P45, P51).

## Ce qui ne marche pas

- **Le revenu ne suit pas les vues.** C'est déjà ce que montrait P48 avec les viraux britanniques. Aujourd'hui, aucune mesure ne relie nos vues US aux essais.
- **Des comptes payés qui ne postent pas.** La semaine du 7/12, 273 posts faits sur 420 prévus (65 %). Le reste de la flotte est à 83 %.
- **Des comptes Sophia US sous 500 vues de médiane :** 4 sur 10 parmi ceux qui ont posté les deux dernières semaines.

## À améliorer

1. **Geler tout nouveau recrutement US.** C'est la proposition P44 du 4/12, restée sans suite.
   - **Qui :** Max (décision), recrutement.
   - **Gain :** pas de nouvelle paie à 30 $ par semaine sans retour mesurable.
2. **Décider des 68 comptes à 30 $ qui n'ont rien posté avant qu'ils commencent.** Par exemple : n'en garder que les 10 à 15 qui serviront History ou psychologiefaits, et arrêter les autres.
   - **Qui :** Max.
   - **Gain :** environ 2 000 $ par semaine évités, d'après les chiffres de ce rapport.
3. **Pour les comptes US qui postent, fixer un seuil d'arrêt à 20 posts.** Médiane sous 500 vues : on arrête (4 comptes Sophia sur 10 aujourd'hui).
   - **Qui :** ops.
4. **Si l'objectif est le revenu US, viser le public hispanophone.** 88 % des paywalls US et environ la moitié des essais US viennent de téléphones en espagnol (P47).
   - Piste : des comptes es-419 tournés vers les États-Unis, tenus par des posteurs d'Amérique latine, donc moins chers.
   - Ou un test de prix US, plus bas qu'en Europe, avec 50 % de conversion des essais.
   - **Qui :** direction.
5. **Brancher RevenueCat Calyra (P110).** Sans ça, la part Calyra des comptes US (un tiers des comptes qui postent, 0,48 M de vues la semaine du 7/12) ne peut pas être jugée.

**Comment on saura :** les deux tableaux de ce rapport, relancés le 23/12 :
- paie US (`paie_calculer_v3`) ;
- revenu et essais US (`rc_proceeds_pays_semaine`, `subscription_events`) ;
- paywalls en anglais (`onboarding_events`, `country = US`, `step = paywall`).

## Mise à jour du 16/12 au soir : Calyra (RevenueCat)

La clé RevenueCat Calyra marche depuis le 16/12 au soir. C'est le projet RevenueCat « Nutria (9e3eaa) », `proj0f84a0cc`. Ses pays d'essais (Turquie, Italie, Israël, Arabie saoudite, Grèce) sont ceux de Calyra.

**Les comptes US Calyra ne sont pas rentables non plus.**

| Semaine | Essais Calyra, total | Essais Calyra US | Revenu brut Calyra US | Posts Calyra US (OS) | Vues Calyra US (OS) |
|---|---|---|---|---|---|
| 2/11 | 986 | 9 | 115 € | 0 | 0 |
| 9/11 | 846 | 9 | 52 € | 0 | 0 |
| 16/11 | 656 | 5 | 45 € | 0 | 0 |
| 23/11 | 745 | 4 | 54 € | 0 | 0 |
| 30/11 | 672 | 8 | 55 € | 12 | 9 k |
| 7/12 | 859 | 10 | 39 € | 135 | 484 k |
| 14/12 (3 jours) | 375 | 4 | 139 € | 96 | 66 k |

- **Environ 1 essai US par jour**, avant comme après l'arrivée des comptes US. Après les trois viraux US (47,5 k le 10/12, 226,5 k le 12/12, 68,6 k le 13/12), les essais US font 1, 2, 2, 2, 2 et 1 par jour du 11 au 16/12.
- **Le revenu brut Calyra US, toutes sources confondues, fait 39 à 139 € par semaine.** Les 13 comptes US Calyra actifs coûtent 374 $ par semaine. Même si on leur attribuait tout ce revenu, ils ne seraient pas rentables.
- **Le revenu Calyra vient d'ailleurs.** La semaine du 7/12, les pays en tête des essais sont Israël (82), la Turquie (73), l'Italie (73), l'Arabie saoudite (64) et la Grèce (42). Les États-Unis pèsent environ 1 % des essais et 0,4 à 0,6 % du revenu.
- **Signal hors US, à suivre.** Les essais Calyra, tous pays confondus, passent de 672 (30/11) à 859 (7/12). C'est la semaine où les vues Calyra de l'OS passent de 1,4 M à 7,6 M. Les 14 et 15/12 font 156 et 142 essais, contre 100 à 120 par jour en novembre. On ne peut pas encore l'attribuer à l'OS : Calyra faisait déjà 986 essais la semaine du 2/11, sans aucun post de l'OS.

**Conséquence.** Le point 5 de « À améliorer » est fait. Les conclusions ne changent pas : basculer des comptes US vers Calyra ne sauverait rien. Pour Calyra, l'effort doit aller vers les langues de ses marchés (tr, it, he, ar, el), pas vers l'anglais US.

Source : RevenueCat, charts `trials_new` et `revenue` du projet `proj0f84a0cc`, segment `country`. La résolution est la semaine, et le jour pour les essais. Le revenu est brut, avant la part des stores.

## Suivi des pistes précédentes

- P44 (geler le recrutement anglais tant que les comptes US n'ont pas fait leurs preuves) : **confirmée**. Le critère n'est pas atteint (515 à 599 contre 1 200), le revenu US est plat, et le recrutement a continué (110 comptes actifs).
- P47 (marché US hispanophone) : toujours vrai, 88 % des paywalls US.
- P48 (les viraux anglais ne font pas bouger les essais) : confirmée sur les comptes US. Le post à 638 k du 9/12 n'a laissé aucune trace dans les paywalls en anglais.
- Nouvelle piste : P118 (comptes US non rentables pour Sophia à 30 $). Le 16/12 au soir, c'est confirmé aussi pour Calyra.
- P110 (RevenueCat Calyra) : la clé marche, on peut lire Calyra en lecture ponctuelle. Il manque toujours le cache de l'OS.
