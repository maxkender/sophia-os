# Analyse du 2026-12-07 : les gagnants weird_alpha rapportent-ils encore ?

Données : posts mûrs (plus de 3 jours) du 5/10 au 4/12, rappels J+7 exclus. « Gagnant » = le contenu
avait déjà un passage à 10 k au moins 2 jours avant le post. Requêtes :
`outils/weird-alpha-gagnants-2026-12-07/requetes.sql`. Réserve : la semaine du 30/11 ne compte que
44 posts de gagnants (piste). L'A/B weird_alpha + alpha_male (P78) n'a encore aucun post mûr.

## En bref

- **Non, presque plus.** Les posts de gagnants weird_alpha sont passés de 15-17 % de 10 k (début
  novembre) à 3,4 % (semaine du 23/11) puis 2,3 % (semaine du 30/11). Leur médiane passe de 4 200 à 570 vues.
- **Ils ne battent même plus la normale du compte** : r 0,99 du 16/11 au 4/12 (1,25 du 2 au 15/11).
  À comparer : gagnants alpha_male r 1,19 et 21 % de 10 k, smart_girl r 1,05 et 12,6 %.
- **Deux causes** : les comptes weird_alpha ont perdu de la portée (médiane 2 860 → 1 171), et les
  vieux gagnants « crush / dating » sont épuisés (25 à 43 passages chacun).
- **Ce qui marche encore** : 6 gagnants sur 51 ont refait un 10 k depuis le 16/11, surtout les deux
  originaux « psychology tricks » du podz.

## Chiffres clés

Gagnants weird_alpha par semaine :

| Semaine | Posts | Médiane | % à 10 k | 10 k, langue neuve | 10 k, langue déjà faite |
| --- | --- | --- | --- | --- | --- |
| 05/10 | 130 | 4 108 | 15,4 % | 16,1 % | 14,0 % |
| 26/10 | 262 | 3 070 | 9,9 % | 9,7 % | 10,3 % |
| 02/11 | 141 | 4 206 | 17,0 % | 20,2 % | 8,1 % |
| 09/11 | 110 | 1 639 | 16,4 % | 20,0 % | 8,6 % |
| 16/11 | 84 | 1 784 | 9,5 % | 10,8 % | 5,3 % |
| 23/11 | 117 | 1 172 | 3,4 % | 2,4 % | 5,7 % |
| 30/11 | 44 | 570 | 2,3 % | 3,4 % | 0 sur 15 |

Le reste du label (non gagnants) : 3,9 % de 10 k début octobre, 0 % la semaine du 30/11 (289 posts).

r (vues ÷ médiane du compte sur 28 jours), 16/11-4/12 :

| Label | Gagnants : r / % 10 k / médiane | Non gagnants : r / % 10 k | Médiane des comptes |
| --- | --- | --- | --- |
| weird_alpha | 0,99 / 5,3 % / 1 220 | 0,73 / 0,7 % | 1 171 |
| alpha_male | 1,19 / 21,0 % / 2 672 | 0,58 / 5,1 % | 2 186 |
| smart_girl | 1,05 / 12,6 % / 1 829 | 0,68 / 3,9 % | 1 654 |

## Ce qui marche encore (depuis le 16/11)

| Contenu | Rang | Origine | Passages au total | 10 k depuis 16/11 | Médiane depuis 16/11 |
| --- | --- | --- | --- | --- | --- |
| « weird psychology tricks that actually work » (8e8ac2ae) | S | podz | 34 (12 à 10 k) | 2 sur 3 (fi, es) | 11 900 |
| « strange mind tricks that work on almost everyone » (4fa757eb) | S | podz | 23 (4 à 10 k) | 3 sur 20 (tr 66 k, sv, fi) | 3 528 |
| « Usually how it all starts… » (7681e503) | C | import | 27 | 4 sur 21 (fr, el ×2, it) | 1 670 |
| « Subtle, but true » (2c65f6e5) | D | import | 37 | 2 sur 12 (hr, hu) | 1 705 |

## Ce qui ne marche plus

Les gros gagnants « crush / il est amoureux » d'août-septembre : 0 sur 8 à 15 passages chacun depuis
le 16/11 (« If he does these, you're in » 43 passages, « This is how you know he's falling in love » 43,
« His body knows » 36, « Actions speak » 32). Ils ont fait le tour des langues.

## À améliorer

1. **Arrêter de resservir les vieux gagnants dating** de weird_alpha (zéro 10 k depuis 3 semaines sur
   8 passages ou plus) — moteur, via la fatigue des 10 k (P73). Gain : environ 70 créneaux par
   quinzaine rendus à des contenus qui font mieux que 1 200 vues. Mesure : requête 3, chaque semaine.
2. **Décliner les deux « psychology tricks »** du podz (les seuls gagnants qui percent encore,
   r et 10 k au-dessus d'alpha_male) et les finir dans les langues pas encore faites — chef des podz.
3. **Laisser courir l'A/B P78** (alpha_male sur 23 comptes weird_alpha, lecture le 22/12) : vu ces
   chiffres, il a de bonnes chances de gagner. Les gagnants alpha_male font 4 fois plus de 10 k.
4. Les comptes weird_alpha ont perdu 60 % de médiane en deux mois : rejoint P59 (comptes jeunes sous
   500 à basculer).

## Suivi

- P12 (originaux weird_alpha) : confirmé en négatif pour le label dans son ensemble, sauf les deux
  « psychology tricks ».
- P78 : rien de mûr, lecture le 22/12.
- Nouvelle piste P104.

## Complément (7/12 soir) : ne leur donner que le gratin ?

**Les comptes.** 60 comptes actifs portent weird_alpha, répartis sur 27 langues (1 à 5 comptes par
langue). Ils postent 82 posts par jour, dont 62 en weird_alpha. 25 de ces comptes ont aussi alpha_male :
les 23 comptes test de l'A/B et 2 autres. 33 comptes ont plusieurs labels.

**La fraîcheur du dernier 10 k sépare bien les contenus** (posts mûrs du 20/10 au 4/12) :

| Contenu au moment du post | weird_alpha : posts / médiane / % 10 k | alpha_male | smart_girl |
| --- | --- | --- | --- |
| dernier 10 k il y a moins de 14 jours | 644 / 2 794 / 11,6 % | 1 527 / 4 521 / 28,9 % | 1 470 / 3 228 / 19,0 % |
| dernier 10 k il y a 14 à 30 jours | 206 / 1 802 / 5,3 % | 170 / 3 540 / 20,0 % | 346 / 1 631 / 13,9 % |
| dernier 10 k il y a plus de 30 jours | 171 / 1 818 / 7,0 % | 134 / 1 398 / 9,7 % | 211 / 1 328 / 8,5 % |
| jamais 10 k | 2 502 / 942 / 1,6 % | 2 408 / 1 282 / 5,2 % | 2 980 / 1 151 / 4,3 % |

**Le plan du 8/12** (tirage 4ef32ace, 7/12 à 14 h) donne 50 créneaux à weird_alpha :
- 9 vont à un 10 k de moins de 14 jours ;
- 8 vont à un 10 k plus ancien ;
- 33 (66 %) vont à des contenus qui n'ont jamais fait 10 k : 18 récoltes « r ≥ 2 », 7 gagnants
  resservis, 5 non-gagnants et 3 tests.

**Mais le gratin de weird_alpha seul ne suffit pas.** Il n'y a que 8 contenus weird_alpha avec un
10 k de moins de 14 jours, soit 0 à 6 langues à faire par langue de compte, environ 1 à 3 jours de
stock. Le gratin, c'est alpha_male : 56 contenus avec un 10 k de moins de 14 jours, et 4 à 56
contenus pas encore faits par langue. Exceptions : en 10, de 5, tr 4. En de et en tr, alpha_male
manque déjà de récolte (P93).

**Proposition, en deux étapes :**
1. **Dans weird_alpha, tout de suite, ne servir que les contenus dont le dernier 10 k date de moins
   de 30 jours.** On coupe les vieux hooks dating et les gagnants sans 10 k. Ça touche les deux
   groupes de l'A/B pareil, donc l'A/B reste lisible. Gain attendu : environ 35 créneaux par jour,
   passés de ~1 000 vues et 1,6 % de 10 k à ce qu'on met à la place.
2. **Ce qu'on met à la place : alpha_male frais.** Sur les 25 comptes qui l'ont, c'est déjà le cas.
   Pour l'étendre aux 35 autres avant le 22/12, il faut sacrifier le groupe témoin de l'A/B. Les
   chiffres ci-dessus plaident déjà pour (28,9 % contre 11,6 % de 10 k, à fraîcheur égale). Garder
   de et tr hors du coup. Décision de Max.

## Complément 2 (7/12) : profiter du stock 2-3 jours, puis fermer

**Ce qui reste à écouler dans weird_alpha :**
- 27 contenus ont fait un 10 k il y a moins de 30 jours, dont 8 il y a moins de 14 jours. Ils
  ouvrent 265 créneaux en langue neuve sur les langues des 60 comptes (80 pour ceux de moins de
  14 jours). Les comptes ont 50 à 62 créneaux weird_alpha par jour : 3 jours ne prennent donc que
  du gratin, sans jamais resservir une langue.
- 65 contenus de moins de 10 jours n'ont jamais été postés : 38 imports et 27 contenus de podz.
- 34 passages sont déjà assignés pour les jours à venir.

**Ce que rapportent 3 jours de gratin seul** (~165 créneaux) :
- 80 créneaux à 11,6 % de 10 k et 85 à ~6 % : environ 14 posts à 10 k ;
- au même rythme, le plan actuel ferait environ 6 posts à 10 k (2 par jour : 9 créneaux frais,
  8 vieux 10 k, 33 sans 10 k) ;
- le gain est réel mais petit : environ 8 posts à 10 k de plus.

**Les contenus en attente :**
- Les 27 contenus de podz ne valent pas un créneau : les tests de podz weird_alpha sont à 0 sur 114.
- Les 38 imports : un passage chacun, pour être fixé. Un import qui perce suivra les comptes dans
  leur nouveau label s'il y entre.

**Après la fermeture : où mettre les 60 comptes** (posts mûrs du 16/11 au 4/12) :

| Label | Médiane | % 10 k | Gagnants frais | Comptes actifs |
| --- | --- | --- | --- | --- |
| psychologiefaits | 19 200 | 60,1 % | 69 | 37 |
| History | 7 734 | 45,0 % | 48 | 35 |
| alpha_male | 1 436 | 12,2 % | 56 | 106 |

Réserves :
- psychologiefaits et History tournent surtout avec 1 compte par langue, des comptes mûrs.
  Leurs médianes ne se transposent pas telles quelles à des comptes weird_alpha à ~1 200 vues.
- Une bascule de 60 comptes d'un coup diluerait leur stock de 10 k.

Proposition : psychologiefaits et History dans les langues où ils percent (hu, el, it, tr, es, nl,
fi, no, lt, lv, sr, he), avec au plus 1 à 2 comptes de plus par langue. Le reste en alpha_male (les
25 qui l'ont déjà le gardent seul). Mesure : `04` par label et `08` sur les comptes déplacés, à J+7.

## Complément 3 (7/12) : la règle « gratin 3 jours », prête pour le moteur

Fichiers : `outils/gratin-weird-alpha-2026-12-07/`.
- `0997_bleo_gratin.sql` : la migration, à copier dans `supabase/migrations/`.
- `essai.sql` : l'essai à blanc, dans une transaction annulée.
- `test_local.sql` : le test sur un Postgres local.

**La règle.** Réglage `bleo.gratin` = `{"labels": {"weird-alpha": "2026-12-11"}, "dix_k_jours": 30}`.
- **Les contenus tirés :** jusqu'au plan du 11/12, le tirage ne prend dans weird_alpha que les
  contenus qui ont fait 10 k depuis moins de 30 jours (25 aujourd'hui). La fatigue habituelle fait
  passer les langues neuves d'abord.
- **Le reste du label :** il ne sort qu'à un nouveau repli 7, quand le compte n'a plus rien d'autre.
  La relâche est alors `hors_gratin`, et c'est compté dans le résumé du tirage (`gratin`).
- **Les tests :** plus de test pour les contenus de podz du label. Un seul passage de test par import.
- **Les comptes qui ont d'autres labels** prennent le reste de leurs créneaux dans ces labels.

**Vérifié :**
- les 7 blocs remplacés existent une fois chacun dans `bleo_tirage` en prod (md5 bf24f825…) ;
- le nouveau code compile et se comporte comme prévu sur un tirage miniature (Postgres 16 local) :
  gratin d'abord, `hors_gratin` en dernier recours, contenu de podz jamais tiré, import à un test ;
  après la date, plan identique à aujourd'hui.

**Pas fait :** l'essai à blanc sur la vraie base. L'analyste n'écrit pas en prod, même dans une
transaction annulée. C'est `essai.sql`, pour qui applique.

**Attendu :**
- 150 créneaux weird_alpha sur 3 jours, dont environ 98 en langue neuve ;
- environ 52 créneaux reprennent un gratin déjà passé dans la langue, puis `hors_gratin` ;
  c'est surtout en anglais, en espagnol d'Amérique latine, en allemand et en français ;
- environ 14 posts à 10 k, contre ~6.

**Calendrier :**
- appliquer le 8/12 au matin : gratin pour les plans des 9, 10 et 11/12 ;
- puis fermer weird_alpha et basculer les comptes avant le tirage du 11/12 à 14 h, après avoir
  vérifié que la bascule ne retire pas le plan du jour (P100).
- L'A/B P78 n'est plus lisible pendant ce temps.
