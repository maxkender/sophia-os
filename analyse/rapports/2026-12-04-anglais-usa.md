# Analyse du 2026-12-04 : audit des comptes anglais, surtout les États-Unis, croisé avec l'appli Sophia

Données :
- **Vues TikTok** : base de l'OS. Relevé à jour (dernier à 02 h 35 UTC). 62 posts mûrs sans vues sur 9 734 (0,6 %).
- **Fenêtre principale** : 30 jours de posts mûrs, du 01/11 au 01/12 (J-33 → J-3), sans les rappels J+7. Les vues sont celles relevées à J+2.
- **Revenus** : `rc_proceeds_pays_semaine` (RevenueCat Sophia, revenus nets par pays et par semaine, relu le 04/12) et le cache `rc_metrics_cache` (essais par pays, 21/11-04/12, 20 pays au plus).
- **Appli Sophia** : sa base est lisible en lecture seule par son API REST (`afnmcoovdvbtkgohtdij`), ce qui est **nouveau**. J'y ai lu :
  - `subscription_events` : les événements RevenueCat bruts depuis le 02/11, soit 50 012 en production ;
  - `onboarding_events` : installations par pays, langue du téléphone et plateforme.
- **Réserves** :
  - La clé RevenueCat de la session est refusée (« Invalid API key »), y compris pour Micabo : `rc_micabo.py` ne marche plus.
  - Il manque des événements d'accueil dans l'appli : presque rien du 25 au 28/11, et un creux les 02-04/12.
  - RevenueCat compte par **pays**. Un essai US ne vient pas forcément de nos posts. Les ratios ci-dessous comparent des ordres de grandeur ; ils ne suffisent pas à attribuer un essai à un post.

## En bref

1. **L'anglais est la langue la plus faible de la flotte en vues.** Sur Sophia :
   - médiane 616 vues, contre 1 182 pour le reste de la flotte ;
   - 3,1 % de posts à 10 k, contre 9,7 % ;
   - 40 % de posts sous 500 vues, contre 17 % ;
   - 2 047 vues par compte et par jour, contre 8 000 à 15 000 dans les bonnes langues (hu, fi, ar, es, tr).

   **À contenu égal**, un même slideshow fait 0,40 fois ses vues des autres langues sur un compte US, et 0,34 fois sur les autres comptes anglais. Le problème vient donc du marché anglophone (très concurrentiel), pas de nos contenus ni de la traduction.
2. **Une vue US rapporte environ deux fois plus.** C'est ce qui sauve le marché :
   - essai → payant : 50 % aux États-Unis, contre 33 % en moyenne ;
   - 16,2 $ par essai, contre 12,4 $ ;
   - 21,9 € de revenu par 10 000 vues de nos comptes US, contre 11,3 € en TR, 11,8 € en IT et 7,9 € en HU.

   Mais le volume est minuscule. Les États-Unis pèsent 2 à 3,5 % du revenu Sophia par semaine, et tous les pays anglophones 3 à 6 %. La Turquie seule en pèse environ 10 %.
3. **Au prix actuel, un compte US ne rapporte pas plus qu'il ne coûte, au mieux.**
   - Côté revenu, l'hypothèse la plus généreuse attribue à nos 13 comptes US actifs tous les essais US des téléphones en anglais. Cela donne environ 3,6 $ par compte et par jour.
   - Côté coût, un posteur US payé par Ruul coûte 30 $ par semaine (4,3 $ par jour), et un posteur Upwork 14 $ (2 $ par jour).
   - Pour comparaison, un compte turc fait environ 18 $ par jour avec la même hypothèse, pour 1,4 $ de coût.
4. **La flotte US est en pleine création :**
   - 70 comptes US actifs, dont 56 créés ces 14 derniers jours ;
   - seulement 16 ont déjà posté ;
   - sur les 54 comptes US qui n'ont pas encore posté (56 sans post publié, moins deux qui ont reçu des créneaux sans jamais publier), 30 n'ont pas fini l'accueil, 9 l'ont fini sans démarrer leur warm-up et 15 sont en warm-up ;
   - parmi ces 54, 23 seulement serviront Sophia : les autres serviront Calyra (23) et Artura (10).

   C'est le moment de fixer un critère d'arrêt (voir « À améliorer »), avant de recruter davantage.
5. **Ce qui marche en anglais existe, mais sur peu de comptes et peu de labels.**
   - Les comptes : @noah.focus532 (US, médiane 4 980, 10 viraux), @ben.grind980 (CA, 2 658), @alex.mental538 (US, 3 834 sur ses premiers posts), @hannah.improve345 (GB, 1,6 M de vues le 02/12).
   - Les thèmes : psychologie et « règles d'homme » (alpha_male, psychologiefaits, psych_art, History).
   - Les labels « fille qui étudie » ne font aucun viral en anglais : smart_girl, beau_smart_girl, classic_study, cozy_girl, RH.

## Chiffres clés

**Sophia, posts mûrs du 01/11 au 01/12, hors rappels**

| Groupe | Posts | Comptes | Vues médianes | % ≥ 10 k | % < 500 | Partages ‰ | Vues totales |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Flotte hors anglais | 16 947 | 528 | 1 182 | 9,7 % | 17 % | 8,6 | 125,8 M |
| Anglais, tous pays | 1 456 | 50 | 616 | 3,1 % | 40 % | — | 3,07 M (2,4 %) |
| en-US | 404 | 15 | 692 | 6,9 % | 40 % | 11,0 | 1,49 M |
| en-GB | 487 | 15 | 657 | 1,2 % | 33 % | 10,1 | 0,80 M |
| en-NZ | 258 | 7 | 662 | 1,2 % | 22 % | 1,3 | 0,38 M |
| en-CA | 66 | 2 | 1 452 | 12,1 % | 30 % | 1,8 | 0,29 M |
| en-AU | 104 | 4 | 472 | 0 % | 58 % | 1,2 | 0,06 M |
| en-IE | 66 | 2 | 271 | 0 % | 83 % | 1,1 | 0,03 M |
| en-ID / PH / SG | 68 | 4 | 176-209 | 0 % | 95-100 % | — | 0,02 M |

Classement des langues Sophia (médiane, puis vues par compte et par jour) :
- en tête : ru 2 898 et ar 2 391 (27 570 vues par compte et par jour) ;
- puis hu 1 920 (14 377) et fi 1 860 ;
- **en 616 (2 047), avant-dernier**, juste devant da 146.

**À âge de compte égal** (comptes créés depuis le 15/10, posts n° 1 à 30) :

| Posts n° | Autres langues | en-US | en, autres pays |
| --- | --- | --- | --- |
| 1-10 | 1 052 (13 % ≥ 10 k) | 474 (5 %) | 454 (0,3 %) |
| 11-20 | 1 157 (11 %) | 565 (5 %) | 601 (2 %) |
| 21-30 | 1 150 (10 %) | 577 (4 %) | 624 (1 %) |

Un compte anglais neuf démarre à la moitié d'un compte neuf des autres langues. Il ne rattrape pas son retard en 30 posts.

**Tendance hebdomadaire des posts US (médiane)**
- Fin septembre et octobre : 1 384 → 1 634 → 1 582. Il y avait alors 2 ou 3 comptes, dont @noah.focus532 et @ben.focus999.
- Puis 1 100 → 816 → 1 007 → 695 → 617 → 648 (semaine du 23/11).
- Toute la flotte baisse aussi, de 2 034 à 922 sur la même période, mais l'anglais part de plus bas.

**Revenus (RevenueCat Sophia)**

| | US | GB | Tous pays anglophones | TR (repère) | Total |
| --- | --- | --- | --- | --- | --- |
| Revenu net, semaines du 02 au 23/11 | 2 917 € (2,4 %) | 856 € (0,7 %) | ≈ 4,2 k€ (3-6 %/sem.) | 12 089 € (10 %) | 120 k€ |
| Essais, 21/11-04/12 (cache) | 120 (1,6 %) | < 101 (hors top 20) | — | 949 | 7 364 |
| Essais pour 10 k vues de nos comptes | 1,37 | — | — | 1,12 | ~1,0 |
| Revenu net pour 10 k vues de nos comptes | 21,9 € | 17,5 € | — | 11,3 € | — |
| Essai → payant (essais du 02 au 25/11) | **50,3 %** (165) | 34 % (50) | 56 % (41, AU/CA/NZ/IE) | 31,6 % | 32,8 % (9 426) |
| Revenu brut par essai | **16,2 $** | 15,7 $ | 20,1 $ | 11,1 $ | 12,4 $ |
| Prix médian payé | **34,99 $** | 45,8 $ | — | 39,3 $ | ~43 $ (UE) |

Les autres pays à forte valeur par vue sont FR (21,4 €), IL (20,9 €), DE (18,8 €) et JP (30,2 €).

**Appli : installations de novembre (02/11-01/12, `onboarding_events`)**

| Pays | Installations | Langue du téléphone | iOS |
| --- | --- | --- | --- |
| US | 8 299 | **es 5 487 (66 %)**, en 2 224, ru 186 | 19 % |
| GB | 1 157 | en 1 002 | 25 % |
| TR | 13 011 | tr 12 495 | 48 % |
| IT | 11 306 | it 10 653 | 72 % |
| DE | 4 582 | de 3 967 | 81 % |

À noter :
- Les installations US sont surtout des Android en espagnol : environ 450 par jour, contre environ 140 Android et 45 iPhone en anglais. Pourtant, 91 % des essais US passent par l'App Store.
- Parmi les essais US dont on retrouve la langue du téléphone (151 sur 243), 67 sont en espagnol et seulement 59 en anglais.
- La demande US payante vient donc pour près de moitié de la communauté hispanique, que nos comptes anglais ne visent pas.

## Les comptes, un par un

**États-Unis : 16 comptes qui postent** (`n10k` = posts à 10 k ou plus sur 33 jours ; créneaux = créneaux publiés sur créneaux prévus, sur 7 jours)

| Compte | Créé le | Label principal | Médiane | Meilleur post | n10k | Créneaux | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- |
| @noah.focus532 | 29/09 | alpha_male_yellow (originaux) | **4 980** | 27,3 k | 10 | 16/16 | modèle à copier |
| @alex.mental538 | 27/11 | psycho_alpha_male | 3 834 (2 posts mûrs) | 7,1 k | 0 | 8/8 | très bon départ |
| @abby.soul150 (Artura) | 26/11 | art_analyse | 1 574 (2) | 2,0 k | 0 | 8/8 | bon départ |
| @grace.wisdom61855 | 10/11 | psych_art | 1 066 | 59,5 k | 3 | 16/16 | bon |
| @olivia.ideas912 | 27/10 | alpha_male | 852 | 74,8 k | 5 | 16/16 | viral régulier |
| @liam.grind224 | 09/11 | History | 728 | 52,0 k | 3 | 16/16 | bon |
| @owen.leader112 | 10/11 | Sagace | 726 | 3,6 k | 0 | 16/16 | moyen |
| @ben.focus999 | 16/10 | alpha_male | 714 | **142,7 k** | 5 | 14/16 | star irrégulière (9 posts sous 200) |
| @mark.foster514 (Calyra) | 22/11 | male_fit | 539 (1) | 2,1 k | 0 | 8/8 | trop tôt |
| @george.psych305 | 27/11 | psycho_alpha_male | 472 (1) | 0,9 k | 0 | 6/8 | trop tôt |
| @olivia.level691 | 26/10 | weird_alpha | 422 | 15,2 k | 2 | 11/16 | faible |
| @isla.level813 | 11/11 | weird_alpha | 400 | 7,6 k | 0 | 13/16 | faible |
| **@mia.learns107** | 27/10 | white_bg | 533 | 11,4 k | 1 | **0/16** | **abandonné** : plus rien depuis le 13/11 (vérifié en direct), toujours servi |
| **@grace.develops46414** | 04/11 | RH | **150** | 1,2 k | 0 | 14/16 | **bridé** : ses 15 derniers posts entre 130 et 194 vues en direct, 27 posts mûrs sur 31 sous 200 |

**États-Unis : 54 comptes qui n'ont encore rien publié**
- 30 n'ont pas fini l'accueil :
  - 17 sont « invités » sur Ruul, dont 10 créés il y a plus de 7 jours (@hannah.thinks951, @im_sophia629, @megan.minds331, @sam.culture524, @ivy.studying163, @wilson_hannah303, @ryan.lessons858, @miles.wisdom140, @oscar.aware936, @james.facts570) ;
  - 13 passent par Upwork, dont @isla.wisdom310 créé le **31/10** et @sarah.letters909, @ben.evolves708.
- 9 ont fini l'accueil, mais leur warm-up n'a pas démarré, dont @mark.wonder785 et @emily.and.clouds365_ (8 jours).
- 12 sont en warm-up : ils devraient poster dans les prochains jours.
- 3 sont classés inactif mais reçoivent encore des créneaux, sans jamais publier :
  - @violett888 : 16 créneaux en 7 jours ;
  - @adam.focus433 : 16 ;
  - @grace.poems878 : 8.
- 1 compte Ruul est « à ajouter » depuis 14 jours : @hughes.mason556.
- Répartition par application : 23 sans réglage (Sophia par défaut), 23 Calyra et 10 Artura (`parts_applications`).

**Autres pays anglophones**
- Royaume-Uni :
  - **@hannah.improve345** (psychologiefaits) : 1,6 M, 339 k, 277 k et 165 k vues entre le 28/11 et le 02/12 ;
  - @mark.focus457 (45,7 k), @chloe.reads168 (20,8 k), @chloe.improve (969 de médiane) ;
  - faibles : @emily.improve133 (373, environ 359 en direct) et @mia.reads296 (274) ;
  - classés inactif mais encore servis : @olivia.hayes914 (5 créneaux sur 16), @jack.growth949 (12/16), @thomas.thinker517 (3/16) et @emma2000.mint (0/8).
- Canada : **@ben.grind980** (2 658, 8 viraux), le meilleur compte anglais régulier. @mia.wisdom173 (Artura/Micabo) est à 318.
- Nouvelle-Zélande : @sweet.poppy104 (Artura, 1 756), @ben.growth999 (1 115, mais classé inactif et 11 créneaux sur 16). Les 5 autres comptes sont entre 612 et 751 : réguliers, sans viral.
- Australie : @ruby.books789 (413, environ 245 en direct), @lily.thrives442 (638). @olivia.reflections541 : 0 créneau publié sur 8.
- Irlande : @emily.learns738 (279, environ 330 en direct).
- **Hors des marchés visés** (comptes `en` posés en Indonésie, aux Philippines, à Singapour, au Vietnam, en Inde et en Afghanistan) :
  - @mia.books670 (ID) : 101 de médiane, 94 en direct, un post à 0 ;
  - @ella.growth259 (ID) : 211, 182 en direct ;
  - @will.smart899 (PH) : 209 ;
  - @lucy.emotions329 (SG) : 176 ;
  - 2 comptes IN pas encore lancés, et @adam.strength274 (AF) sans aucun post depuis le 17/10.

## Ce qui marche

- **Les thèmes psychologie et « règles d'homme »** : tous les viraux anglais du mois en viennent.
  - Les accroches : « manipulation tricks you need to know » (1,6 M), « 5 unwritten rules for guys » (142 k), « 5 weird body language facts » (119 k), « 8 signs a man grew up with no father » (75 k), « Psychology Tricks You Should Know » (60 k), « 5 things banned in North Korea » (52 k), « 7 signs a man was raised right » (46 k, 38 k et 37 k sur trois comptes).
  - Dans les autres langues, psychologiefaits fait **65 % de posts à 10 k** (médiane 25 400 sur 276 posts) et History 49 % (médiane 9 161). Aucun compte US ne porte psychologiefaits.
- **Les originaux des podz alpha** : « 7 signs a man was raised right » a fait plus de 35 k sur 3 comptes. Le compte qui porte le label alpha_male_yellow aux États-Unis (@noah.focus532) a une médiane de 4 980.
- **Les clients US paient.** Essai → payant à 50 %, contre 33 %. Le US est le seul marché où une vue vaut le double de la moyenne alors que son prix est **le plus bas** (34,99 $ par an).

## Ce qui ne marche pas

- **Le marché anglais lui-même.** À contenu égal, on fait 0,34 à 0,40 fois les vues des autres langues. Un compte neuf ne rattrape pas son retard en 30 posts.
- **Les labels « fille qui étudie » en anglais : aucun viral.**
  - smart_girl : 164 posts, médiane 668, 2 viraux. Aux États-Unis : 97 sur 11 posts.
  - beau_smart_girl : 104 posts, 657, aucun viral.
  - RH : médiane 150 aux États-Unis, 598 ailleurs en anglais, aucun viral.
  - classic_study, cozy_girl (83) et Dorian (148) : rien non plus.
- **Les comptes de pays à faible revenu** (ID, PH, SG, IN, VN) : de 100 à 210 vues de médiane, et presque aucun revenu à attendre.
- **Les viraux anglais ne se voient pas dans les essais.** Le 1,6 M de @hannah.improve345 (02/12) et ses 339 k (01/12) n'ont fait bouger ni les essais GB (3-4 par jour) ni les essais US (4 à 6 par jour, en baisse). C'est une piste, pas une preuve : il y a un trou de suivi et le délai est court. Mais aucun pic n'apparaît.

## Alertes

1. **Comptes à fermer ou à remplacer** (vérifiés en direct le 04/12) :
   - @grace.develops46414 (US, bridé) ;
   - @mia.books670 et @ella.growth259 (ID, morts) ;
   - @mia.learns107 (US, abandonné depuis le 13/11, mais 16 créneaux par semaine).
2. **Comptes classés inactif toujours servis** (P14, toujours ouverte) : @violett888, @adam.focus433, @grace.poems878, @olivia.reflections541, @emma2000.mint, @mia.learns107, @olivia.hayes914, @thomas.thinker517 et @jack.growth949. En tout, 120 créneaux prévus sur 7 jours, dont 20 seulement publiés. À l'inverse, @ben.growth999 (NZ) est classé inactif alors qu'il a une médiane de 1 115 et un post à 48,5 k : son classement est à revoir.
3. **Accueil bloqué** : 10 comptes US invités sur Ruul il y a plus de 7 jours ne se sont jamais connectés. @isla.wisdom310 attend depuis le 31/10.
4. **Données** :
   - trou dans `onboarding_events` du 25 au 28/11 (quelques installations par jour au lieu de 700 aux États-Unis), et creux du 02 au 04/12 ;
   - clé RevenueCat de la session invalide ;
   - `rc_proceeds_pays_semaine` : les semaines du 28/09 au 26/10 sont marquées incomplètes (2 à 9 k€ au lieu d'environ 30 k€) ;
   - la ligne « Total » de cette table a `pays = null` : à exclure des sommes.

## À améliorer

1. **Geler les nouveaux recrutements anglais pour Sophia** jusqu'à ce que la vague US en cours ait fait ses preuves.
   - Le critère : sur les 23 comptes US Sophia qui vont démarrer, une médiane d'au moins 1 200 vues sur les posts n° 11 à 30.
   - Pourquoi ce seuil : dans l'hypothèse généreuse, une vue US vaut environ 0,001 $. Un posteur Upwork (2 $ par jour) se rembourse vers 2 000 vues par jour, soit environ 1 000 par post. Un posteur Ruul (4,3 $ par jour) demande environ 2 200 vues par post.
   - Qui : recrutement.
   - Gain : environ 30 $ par semaine pour chaque recrue Ruul qui n'aurait pas été rentable.
   - Comment on saura : la requête « à âge de compte égal » de ce rapport, relancée le 18/12.
2. **Déplacer les comptes anglais vers les labels qui percent** :
   - vers psychologiefaits, History, alpha_male, alpha_male_yellow (originaux), psych_art, psycho_alpha_male ;
   - depuis smart_girl, beau_smart_girl, RH, classic_study et cozy_girl, en respectant le genre des comptes ;
   - à appliquer en priorité aux 23 comptes US Sophia qui n'ont pas encore démarré.
   - Qui : admin (`compte_deplacer`).
   - Gain : environ 4 points de % de posts à 10 k par compte, de 2 % (labels « fille ») à 6-10 % (psy/alpha en anglais).
   - Comment on saura : `04` filtré sur `langue = 'en'`.
3. **Fermer les comptes morts et arrêter de servir les comptes inactifs** (alertes 1 et 2).
   - Qui : ops et moteur.
   - Gain : environ 100 créneaux par semaine rendus aux bons comptes.
4. **Arrêter les comptes `en` hors des marchés riches** (ID, PH, SG, IN, VN, AF), sauf décision contraire.
   - Qui : recrutement et ops.
5. **Relancer ou couper les 10 comptes US invités sur Ruul depuis plus de 7 jours** qui ne se sont jamais connectés, ainsi que @isla.wisdom310.
   - Qui : support.
6. **Piste produit, pas une décision d'analyste.** Le prix US (34,99 $) est 20 % sous l'Europe alors que l'essai y convertit à 50 %. Un test de prix US pourrait valoir plus que dix comptes de plus. L'appli dispose déjà des offres `p1y-geo` et `annual-promo-geo` pour ça.
7. **Piste marché.** Les deux tiers des installations US sont des téléphones en espagnol, et 44 % des essais US identifiés aussi. Avant de recruter des comptes anglais aux États-Unis, la question à poser est celle de comptes es-419 ciblés États-Unis.
   - Qui : direction.
   - Comment on saura : essais US par langue du téléphone (méthode de ce rapport : `subscription_events` joint à `onboarding_events` par `user_id`).

## Suivi des pistes précédentes

- **P14** (comptes inactifs toujours servis) : toujours ouverte, 9 comptes anglais concernés le 04/12.
- **P7** (ouvrir les langues qui rendent des essais) : l'anglais fait 1,37 essai pour 10 k vues aux États-Unis, mais avec la plus petite portée par compte. Voir P44.
- Nouvelles pistes P44 à P48 ajoutées dans `SUIVI.md`.

## Complément : y a-t-il une fatigue des contenus repris tels quels de l'anglais ?

Question posée le 04/12. Données : posts Sophia mûrs sur 60 jours, hors rappels. r = vues ÷ médiane du compte. Une « percée », c'est r ≥ 3.

**Sur les comptes anglais, par origine du contenu** (1 894 posts)

| Origine | Part des posts | r médian | Percée | % ≥ 10 k |
| --- | --- | --- | --- | --- |
| Repris d'une source anglaise | 51 % | 1,00 | 13,9 % | 2,3 % |
| Originaux des podz | 31 % | 0,99 | 13,0 % | 4,2 % |
| Traduits du français | 16 % | 1,04 | **19,3 %** | 4,0 % |

**À contenu égal** (582 contenus de source anglaise passés à la fois sur un compte anglais et en traduction), selon les vues de la source TikTok :

| Vues de la source | Posts en anglais | r en anglais | Percée en anglais | r traduit | Percée traduit |
| --- | --- | --- | --- | --- | --- |
| < 100 k | 545 | 1,00 | **11,0 %** | 1,21 | 25,3 % |
| 100-500 k | 170 | 1,03 | 16,5 % | 1,35 | 30,6 % |
| 0,5-2 M | 81 | 1,04 | 24,7 % | 1,31 | 33,9 % |
| ≥ 2 M | 28 | 1,09 | 32,1 % | 1,42 | 35,4 % |

Pour comparaison, un contenu de source française posté en français ne perd rien : il fait 1,10 fois sa version traduite (167 contenus).

**Lecture**
- **En médiane, pas de fatigue** : r de 1,00 contre 1,04 à 1,09. Un post repris fait la normale de son compte.
- **En percée, un vrai handicap.** Le même contenu perce deux fois moins souvent en anglais qu'en traduction (11 % contre 25 % pour les petites sources). C'est donc là que l'anglais perd ses viraux.
- **Ce n'est probablement pas « le public l'a déjà vu ».** L'écart se resserre quand la source est très vue (32 % contre 35 % au-delà de 2 M). Une fatigue de déjà-vu frapperait au contraire le plus fort les sources les plus vues.
- **Plus probable :** en anglais, une petite source est un slideshow banal sur un marché saturé de ce format, alors qu'en traduction le même contenu est neuf.
- **Autre piste, non mesurée :** TikTok reconnaît peut-être une copie quasi identique (mêmes images, même texte), ce qu'une traduction évite.

**À améliorer**
- Sur les comptes anglais, ne plus servir de reprises de sources anglaises à moins de 500 k vues. Elles font 57 % des posts anglais de source anglaise et percent à 11 %. Servir à la place des sources ≥ 500 k (25-32 %) et des contenus traduits du français (19 %).
  - Qui : moteur (pertinence par langue).
  - Gain attendu : environ +6 points de percée sur la moitié des posts anglais.
- Tester des reprises anglaises « rhabillées » (nouvelles images, texte réécrit) contre des copies telles quelles, 10 comptes contre 10, pour trancher entre marché saturé et détection de copie.
  - Qui : podz, moteur.
- Comment on saura : la requête de ce complément (percée selon les vues de la source), relancée dans 3 semaines.
