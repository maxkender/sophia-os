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

## Complément 2 : ce qui passe en anglais, le marché US, et le stock

Question posée le 04/12. Données : posts Sophia mûrs, hors rappels. r = vues ÷ médiane du compte, percée = r ≥ 3.

### 1. Le meilleur filtre : n'envoyer en anglais que ce qui a déjà gagné ailleurs

Posts anglais des 60 derniers jours, classés selon ce que le contenu avait fait dans les autres langues **avant** son passage en anglais :

| Avant l'anglais | Posts | r médian | Percée | % ≥ 10 k | Percée US |
| --- | --- | --- | --- | --- | --- |
| Jamais passé ailleurs (le test se fait en anglais) | 693 (37 %) | 0,95 | 10,8 % | 2,0 % | 12,9 % |
| Moyen ou faible ailleurs | 247 (13 %) | 0,87 | 7,3 % | 0,4 % | 6,3 % |
| Bon ailleurs (r 1,5 à 3) | 164 (9 %) | 0,99 | 7,3 % | 1,8 % | 6,5 % |
| **Déjà gagnant ailleurs (≥ 10 k ou r ≥ 3)** | 788 (42 %) | **1,10** | **22,1 %** | **6,1 %** | **24,3 %** |

Ce que ça montre :
- Un contenu déjà gagnant dans une autre langue perce **deux fois plus** en anglais et fait **trois fois plus** de posts à 10 k.
- C'est un meilleur critère que les vues de la source TikTok, et il vaut pour toutes les origines : reprise anglaise, traduction et original des podz.
- Aujourd'hui, la moitié des posts anglais part sur des contenus jamais testés ou déjà moyens ailleurs. Ces 940 posts percent à 7-11 %.
- Une partie vient de la file « à juger » de BLEO : elle place les 2 passages de test d'un contenu sur des comptes de langues différentes, et donc parfois sur un compte anglais.

### 2. Ce qui garde sa force en anglais, à contenu égal

Pour les contenus passés en anglais et dans d'autres langues, on compare la percée en anglais à la percée ailleurs (le ratio). La famille d'accroche est lue sur la première slide anglaise. Les échantillons vont de 9 à 185 posts anglais par famille : ce sont des pistes.

| Famille d'accroche | Percée en anglais | Percée ailleurs | Ratio |
| --- | --- | --- | --- |
| Images sans texte posé par nous (remakes, texte dans l'image) | 15,5 % | 12,4 % | **1,25** |
| Compétences (« skills… ») | 26,5 % | 31,3 % | 0,85 |
| Hobbies | 20,9 % | 25,9 % | 0,81 |
| Faits (« facts », « did you know ») | 31,6 % | 41,2 % | 0,77 |
| Psychologie (manipulation, langage du corps) | 28,6 % | 38,4 % | 0,74 |
| Livres, applis, sites | 16,7 % | 26,6 % | 0,63 |
| Signes (« signs a man… ») | 19,6 % | 36,6 % | 0,54 |
| Histoire | 16,3 % | 30,6 % | 0,53 |
| Habitudes | 14,9 % | 29,3 % | 0,51 |
| Règles | 17,0 % | 34,4 % | 0,49 |
| Tuto « how to », « tips » | 12,4 % | 25,6 % | 0,49 |
| « Things… » | 12,7 % | 27,1 % | 0,47 |
| Études | 11,1 % | 33,9 % | **0,33** |

Lecture :
- **Les contenus qui apprennent quelque chose de précis passent bien en anglais** : faits, psychologie, compétences, hobbies.
- **Les listes génériques s'effondrent** : how to, things, habitudes, règles, études. Ce sont les formats les plus courants sur le TikTok anglophone ; en traduction, ils paraissent neufs.

### 3. Le marché US

**Côté TikTok : le contenu « homme » marche aux États-Unis, le contenu « femme » non.** Genre du label, 60 jours :

| | Contenus « homme » | Contenus « femme » |
| --- | --- | --- |
| en-US | médiane 1 422, 13,1 % ≥ 10 k (320 posts) | médiane 484, 2,1 % (236) |
| en-US sans @noah.focus532 | environ 800, 7,8 % ≥ 10 k (205) | — |
| Anglais hors US | 657, 3,5 % | 611, 0,5 % |
| Autres langues | 1 510, 13,0 % | 1 323, 8,0 % |

Hors @noah.focus532, un compte US « homme » fait environ deux fois les vues d'un compte US « femme », et quatre fois plus de posts à 10 k.

**Côté appli : qui installe et qui paie aux États-Unis** (réponses à l'accueil, novembre)
- Téléphones en anglais : 58 % de femmes, 55 % de 18-24 ans, 19 % de moins de 18 ans. L'objectif « moins d'écran » y est cité plus souvent qu'ailleurs (18 %).
- Téléphones en espagnol : 61 % d'hommes.
- **Ceux qui prennent l'essai (US, anglais) sont plus âgés** : les 25-34 ans font 34 % des essais pour 19 % des installations, les moins de 18 ans 10 % pour 19 %.
- Sujets choisis : histoire, sciences, comprendre le monde, au même niveau que partout. Aucune préférence US particulière.
- Les vues viennent des contenus « homme », mais les utilisateurs anglophones de l'appli sont surtout des femmes. On ne peut pas savoir si ce sont les mêmes personnes. C'est à tester (point 4.3).

### 4. Aura-t-on assez de contenu ?

**En volume, oui, et largement.**
- Sur 14 jours, les labels qui marchent aux États-Unis ont reçu environ 1 100 nouveaux contenus que la règle « pas de reprise anglaise sous 500 k » autoriserait : alpha_male 411, alpha_male_yellow 251, weird_alpha 141, male_fit 126, psychologiefaits 73, History 71, psycho_alpha_male 51.
- S'y ajoute un stock d'environ 1 600 contenus jamais passés en anglais dans ces labels.
- Le besoin anglais actuel est d'environ 78 posts par jour, toutes applis.

**En contenus déjà gagnants (le bon filtre), c'est juste.**

| | Volume |
| --- | --- |
| Nouveaux gagnants BLEO, toutes langues | environ 240 par semaine |
| Contenus à ≥ 10 k ailleurs jamais passés en anglais | 294 |
| Besoin anglais Sophia aujourd'hui | environ 550 posts par semaine |
| Besoin anglais Sophia si les 23 comptes US Sophia démarrent | environ 1 000 posts par semaine |

- Un gagnant peut être posté sur 2 ou 3 comptes anglais (BLEO baisse sa valeur à chaque post dans une langue), ce qui donne environ 500 à 700 posts gagnants par semaine.
- **Assez pour la flotte anglaise actuelle, environ 60 % du besoin si la vague US démarre.** Le reste : reprises anglaises de sources ≥ 500 k (196 la semaine dernière), traductions du français, puis originaux.
- Les gagnants doivent aussi être **dans les labels des comptes**. Des comptes anglais sur peu de labels (alpha, psy) épuisent plus vite leurs gagnants. Il faut donner 2 ou 3 labels proches à chaque compte anglais.
- Les 8 petits labels qui ne vivent que de remakes de comptes anglais (Fathomly, cozy_girl, mentalmaxxing, Milly, msclzz, polytay, raretheory, ssazem) n'auraient plus rien avec la règle des 500 k. Avec le filtre « déjà gagnant ailleurs », ils gardent leurs contenus gagnants.

### 5. À améliorer (complète P49)

1. **Remplacer la règle « pas de reprise sous 500 k » par « en anglais, seulement des contenus déjà gagnants ailleurs »**, et compléter avec des sources ≥ 500 k quand les gagnants manquent.
   - Qui : moteur (pool des comptes `en`, filtre ou fort bonus de valeur).
   - Gain attendu : percée de 13-14 % à environ 20 %, % ≥ 10 k de 2-3 % à environ 5 %, sur les posts anglais.
2. **Ne plus placer de passage de test BLEO sur un compte anglais.** Le test se fait dans les langues où la percée coûte peu (hu, pl, tr, el…), et l'anglais récolte.
   - Qui : moteur (`bleo-assignation`, étape 3).
   - Gain : 37 % des posts anglais passent de 11 % à 22 % de percée.
3. **Aux États-Unis, labels « homme », psychologie, faits et compétences** pour les comptes à lancer. Garder 2 ou 3 labels par compte pour ne pas épuiser les gagnants.
   - En parallèle, **un test de 5 comptes US « femme »** sur faits, psychologie et hobbies (pas sur les études), pour viser les utilisatrices anglophones de l'appli.
   - Qui : admin (`compte_deplacer`), recrutement.
4. **Côté podz anglais, écrire des faits, de la psychologie et des compétences précises, pas des listes génériques** (how to, things, habitudes, règles).
   - Qui : chef des podz.
- Comment on saura : les trois requêtes de ce complément (percée selon le passé du contenu, selon la famille d'accroche, et par genre de label), relancées le 18/12.

## Complément 3 : pays ou langue ? Un contenu qui a percé au Royaume-Uni s'use-t-il aux États-Unis ?

**Question.** L'OS compte l'usure d'un contenu par langue (« en »), pas par pays. Un post qui a déjà percé sur un compte GB, puis reposté sur un compte US, est-il pénalisé ?

**Méthode.**
- Posts anglais Sophia des 63 derniers jours, mûrs à J+3, rappels exclus.
- Pour chaque contenu, on numérote ses passages anglais dans l'ordre (1er, 2e, 3e…).
- On regarde le passage précédent : a-t-il percé (r ≥ 3 ou ≥ 10 k) ? Sur quel pays ?

**1. En anglais, reposter un gagnant ne s'use pas. Dans les autres langues, si.**

| Zone | Passage | Le précédent avait… | n | r médian | Percée | % ≥ 10 k |
| --- | --- | --- | --- | --- | --- | --- |
| Anglais | 1er | — | 204 | 1,26 | 28,4 % | 7,8 % |
| Anglais | 2e | percé | 60 | 1,35 | **31,7 %** | 10,0 % |
| Anglais | 2e | pas percé | 152 | 1,05 | 15,8 % | 2,6 % |
| Anglais | 3e et plus | percé | 18 | 1,06 | 27,8 % | 16,7 % |
| Autres langues | 1er | — | 2 043 | 1,67 | 35,9 % | 21,6 % |
| Autres langues | 2e | percé | 964 | 1,45 | **27,2 %** | 9,9 % |
| Autres langues | 2e | pas percé | 1 807 | 0,95 | 12,8 % | 5,2 % |
| Autres langues | 3e et plus | percé | 394 | 1,08 | 23,1 % | 6,6 % |

- Dans les autres langues, le 2e passage d'un gagnant perd un quart de sa percée et la moitié de ses posts à 10 k : c'est la fatigue que BLEO modélise (0,6 par post).
- En anglais, le 2e passage d'un gagnant perce **autant ou mieux** que le 1er. Le marché anglophone est assez grand pour qu'un même gagnant serve plusieurs fois.

**2. Découpé par pays : pas de pénalité « déjà percé en GB → US ».**

| Passage précédent (gagnant) | Vers | n | Percée | % ≥ 10 k |
| --- | --- | --- | --- | --- |
| Compte GB | compte US | 5 | 60 % | 40 % |
| Compte GB | autre compte anglais | 19 | 31,6 % | 10,5 % |
| Compte US | compte US | 8 | 12,5 % | 0 % |
| Compte US | autre compte anglais | 22 | 36,4 % | 13,6 % |
| Autre compte anglais | compte US | 7 | 42,9 % | 14,3 % |

- Toutes ces cases sont sous 20 passages : ce sont des pistes.
- Rien n'indique qu'un gagnant GB s'use aux États-Unis. Au contraire, les 5 reprises GB → US ont bien marché (souvent le même jour, écart médian 0 jour).
- Seule case faible : un gagnant US reposté sur un autre compte US (1 percée sur 8). C'est cohérent avec une audience US partagée, mais trop petit pour conclure.

**3. Le vrai biais « pays » est ailleurs : l'attribution.**
- Le pays d'un compte, c'est le marché qu'on lui donne. Ce n'est pas le pays de ceux qui le regardent. TikTok montre un post anglais à des Américains, des Anglais, des Australiens, etc.
- RevenueCat compte les essais par pays de l'utilisateur. Un compte GB qui fait 1,6 M de vues amène sans doute surtout des essais US.
- Il faut donc juger le bloc anglophone en entier (vues de tous les comptes anglais face aux essais US + GB + CA + AU), et pas compte GB face à essais GB.

**À améliorer.**
1. **Allonger la vie des gagnants en anglais.** Pour la langue « en », remplacer le facteur 0,6 par post par environ 0,85 pour les contenus qui ont percé en anglais, avec un écart d'au moins 7 jours entre deux comptes US.
   - Qui : moteur (`bleo_valeurs`, facteur par langue).
   - Gain : environ 1 à 2 passages gagnants de plus par contenu, ce qui comble une bonne part du manque de stock vu au complément 2 (environ 60 % du besoin si la vague US démarre).
   - Comment on saura : la même requête relancée le 18/12, avec au moins 20 passages par case.
2. **Ne pas créer de règle « par pays »** dans le moteur. Les données ne montrent pas de fatigue d'un pays anglophone à l'autre.

## Complément 4 : stock pas traduit, et les remakes au texte dans l'image

**1. Servir en anglais des contenus pas traduits (VO anglaise) : oui, à condition qu'ils aient déjà gagné ailleurs.**

Posts anglais Sophia des 63 derniers jours, selon la langue d'origine du contenu et son passé :

| Origine | Passé du contenu | n | Percée | % ≥ 10 k | Vues médianes |
| --- | --- | --- | --- | --- | --- |
| VO anglaise | déjà gagnant dans une autre langue | 710 | 21,5 % | 5,8 % | 806 |
| Traduit vers l'anglais | déjà gagnant dans une autre langue | 294 | 23,5 % | 6,8 % | 641 |
| VO anglaise | source < 500 k ou original, pas gagnant ailleurs | 585 | 6,5 % | 0,9 % | 600 |
| Traduit vers l'anglais | source < 500 k ou original, pas gagnant ailleurs | 271 | 6,3 % | 0 % | 475 |
| VO anglaise | source ≥ 500 k, pas gagnant ailleurs | 30 | 0 % | 0 % | 586 |

- À passé égal, VO et traduit font pareil (21,5 % contre 23,5 % ; 6,5 % contre 6,3 %). L'écart du complément 1 (11 % contre 25 %) venait surtout de ce que les VO anglaises étaient servies sans test, pas de la langue d'origine.
- Ce qui compte, c'est « déjà gagnant chez nous », pas « traduit ou non » ni les vues de la source : les sources ≥ 500 k jamais gagnantes ailleurs font 0 percée sur 30 (piste).
- Ça confirme la règle du complément 2 et la rend plus simple : en anglais, seulement des contenus déjà gagnants ailleurs, VO ou traduits.

**2. Les « images sans texte posé » (ratio 1,25), ce sont bien les podz.**
- Tous sont des contenus d'import rattachés à un podz, dont les slides sont rendues avec le texte dans l'image.
- Mais le 1,25 vient de deux ou trois podz seulement. Les autres font moins bien en anglais.

| Podz (label) | Contenus | Percée en anglais (n) | Percée ailleurs (n) |
| --- | --- | --- | --- |
| remakes_mentalapp (mentalmaxxing) | 26 | **50,0 %** (26) | 17,5 % (126) |
| originaux_polytay (polytay) | 19 | **15,8 %** (19) | 1,6 % (128) |
| page_blanche (white_bg, source fr) | 68 | 17,2 % (93) | 14,8 % (352) |
| remakes_fathom (Fathomly) | 66 | 14,5 % (83) | 12,9 % (618) |
| remakes_sagace (Sagace, source fr) | 22 | 13,6 % (22) | 15,5 % (129) |
| remakes_studyingsmiski (cozy_girl) | 15 | 6,7 % (15) | 0 % (80) |
| originaux_milly (Milly) | 20 | 0 % (20) | 4,3 % (140) |
| originaux_dorian (Dorian) | 17 | **0 %** (18) | 30,9 % (68) |
| remakes_kaja (Kaja) | 8 | 0 % (8) | 15,6 % (32) |

- Toutes les cases anglaises sont sous 30 posts : ce sont des pistes.
- mentalmaxxing marche bien mieux en anglais qu'ailleurs : à pousser sur les comptes anglais et US.
- Dorian fait l'inverse : 0 percée sur 18 en anglais, 31 % ailleurs. C'est cohérent avec un format très reconnaissable de @dorian.frog, déjà vu par le public anglophone. Le servir surtout hors anglais.

**À améliorer.**
1. **En anglais, servir les gagnants d'ailleurs, qu'ils soient en VO ou traduits.** Ne pas chercher à tout traduire.
   - Qui : moteur (pool `en`).
2. **Donner le label mentalmaxxing aux comptes anglais et US ; servir Dorian (et Kaja) surtout hors anglais.**
   - Qui : admin (labels des comptes), moteur.
   - Comment on saura : percée en anglais de ces labels le 18/12.

## Complément 5 : pourquoi ne pas servir que des gagnants partout ? Et le test des reprises « rhabillées »

**Percée selon le passé du contenu au moment du post, toutes langues** (Sophia, 63 jours ; « déjà gagnant » = a percé dans une autre langue au moins 2 jours avant ; « neuf » = premier passage du contenu chez nous) :

| Zone | Passé du contenu | n | r médian | Percée | % ≥ 10 k |
| --- | --- | --- | --- | --- | --- |
| Anglais | déjà gagnant ailleurs | 788 | 1,10 | 22,1 % | 6,1 % |
| Anglais | neuf | 690 | 0,95 | 10,9 % | 2,0 % |
| Anglais | testé, pas gagnant (définition large, voir le correctif) | 415 | 0,92 | 7,2 % | 1,0 % |
| fr, de, es, it | déjà gagnant ailleurs | 3 011 | 1,25 | 28,4 % | 11,2 % |
| fr, de, es, it | neuf | 2 611 | 0,93 | 13,2 % | 6,2 % |
| fr, de, es, it | testé, pas gagnant | 1 929 | 0,88 | 8,7 % | 2,0 % |
| Autres langues | déjà gagnant ailleurs | 8 184 | 1,28 | 25,8 % | 16,8 % |
| Autres langues | neuf | 5 151 | 0,86 | 12,1 % | 6,5 % |
| Autres langues | testé, pas gagnant | 4 007 | 0,83 | 8,8 % | 2,7 % |

**1. On ne peut pas servir que des gagnants partout : les gagnants naissent des tests.**
- Partout, un gagnant perce environ deux fois plus qu'un contenu neuf. Tester coûte donc environ la moitié de la percée, dans toutes les langues.
- Les contenus neufs font environ 32 % des posts : c'est le budget de test qui fabrique les gagnants (environ 240 par semaine). Sans lui, le stock s'épuise en quelques semaines.
- La question est donc où tester. Il faut tester là où une vue rapporte le moins, et récolter là où elle rapporte le plus. L'anglais (et surtout les US) est le marché qui paie le mieux par vue (rapport principal) : on y récolte et on teste ailleurs.

**2. Correctif : les contenus « testés, pas gagnants » ne sont plus resservis. BLEO l'a déjà réglé.**
- Mon premier chiffre (24 % des posts) était faux. Il couvrait 63 jours, dont la période d'avant BLEO (2/11) et d'avant la baisse des perdants resservis (0661, 7/11). Il comptait aussi le 2e passage de test d'un contenu encore en test, et les déclinaisons d'une famille gagnante.
- Mesure refaite avec les catégories du plan BLEO de chaque jour : posts publiés du 8/11 au 1/12, toutes applis, 95 % rattachés au plan.

| Catégorie BLEO | Anglais : part des posts | Percée | % ≥ 10 k | Autres langues : part des posts | Percée | % ≥ 10 k |
| --- | --- | --- | --- | --- | --- | --- |
| Récolte (gagnant, langue neuve) | 44,1 % | 15,3 % | 2,9 % | 53,4 % | 18,3 % | 10,0 % |
| Gagnant, langue déjà servie | 12,4 % | **23,5 %** | 3,6 % | 9,5 % | 18,6 % | 7,4 % |
| À juger (test) | **26,9 %** | 8,3 % | 1,1 % | 22,0 % | 10,0 % | 6,2 % |
| Non gagnant, langue neuve | **10,9 %** | 6,8 % | 2,7 % | 6,9 % | 7,7 % | 5,8 % |
| Non gagnant, langue déjà servie | 0,2 % | — | — | 0,4 % | 7,0 % | 1,4 % |
| Hors plan et rappels | 5,4 % | | | 7,9 % | | |

- « Non gagnant, langue déjà servie » : 0,4 % des posts. Le levier est déjà pris.
- Ce qui reste, c'est **« Non gagnant, langue neuve »** : un contenu pas encore gagnant, servi dans une nouvelle langue. Il fait 7 % des posts hors anglais et 11 % en anglais, et perce à 7-8 %, moins qu'un test (8-10 %). Ce sont surtout les contenus que BLEO garde parce que la forme lissée les laisse près de la moyenne (à vérifier contenu par contenu).
- **En anglais, 38 % des posts sont des tests ou des non-gagnants** (26,9 % + 10,9 %), plus que dans les autres langues (29 %). C'est bien le levier « anglais = gagnants seulement », mais il est plus petit que je ne l'avais écrit.
  - Gain revu : ces 38 % passeraient de 7-8 % de percée à 15-23 % (récolte et gagnants resservis en anglais), soit environ **+3 à +5 points de percée** sur l'ensemble des posts anglais. Ce n'est pas « la moitié des posts de 6-7 % à 22 % ».
  - En anglais, un gagnant resservi (23,5 %) perce mieux qu'une récolte (15,3 %). C'est cohérent avec le complément 3, et ça soutient le facteur 0,85.
  - La récolte en anglais (15,3 %) est moins bonne qu'avec mon seuil « gagnant fort » (r ≥ 3 ou 10 k : 22 %). BLEO déclare gagnant à r ≥ 2. Pour l'anglais, il vaut mieux viser les gagnants forts.

**3. Le test des reprises « rhabillées » (P49, point 2) : le complément 4 y répond déjà en partie.**
- La question : une reprise anglaise copiée telle quelle flope-t-elle parce que le public l'a déjà vue (marché saturé), ou parce que TikTok reconnaît la copie (détection) ?
- Ce qu'on sait déjà : un contenu neuf traduit vers l'anglais (texte réécrit, mêmes images) fait 6,3 % de percée, et une VO anglaise copiée 6,5 %. Réécrire le texte ne sauve donc pas un contenu faible. Et les remakes des podz, refaits au pixel près avec un texte réécrit, font comme les autres en anglais (complément 4). La piste « détection de copie » est affaiblie, et la qualité du contenu (testé ou non) explique l'essentiel.
- Recommandation : **ne pas monter ce test maintenant**. Le filtre « gagnants seulement » règle le problème, que la cause soit la saturation ou la détection.
- Si on veut quand même trancher plus tard, voici le bon montage. Prendre 30 sources anglaises à 500 k ou plus jamais postées. Chacune est postée deux fois le même jour, sur deux comptes anglais de mêmes labels : une copie telle quelle, et une version rhabillée par le podz du label (images de la banque, texte réécrit). On alterne les comptes d'une source à l'autre. On lit le r médian apparié au bout de 2 semaines. Coût : 30 rhabillages pour les podz.
