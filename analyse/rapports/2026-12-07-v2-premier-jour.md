# Analyse du 2026-12-07 : premier jour de BLEO V2 dans les labels anciens

Données : base de prod, lue le 7/12 à 8 h 40.
- **Posts :** ceux du 6/12 (heure de Paris), le premier jour du plan V2 (run 756de2d7). Ce sont 547 posts hors rappels dans les 7 labels anciens (smart_girl, alpha_male, alpha_male_yellow, beau_smart_girl, RH, weird_alpha, clean_study).
- **Vues :** on n'a que le relevé J1, fait cette nuit, environ 11 h après la publication. Ce relevé existe pour 514 de ces posts.
- **Comparaison :** même relevé J1 pour les jours d'avant (`passage_vues_jalons`).
- **Le vrai verdict :** le relevé J3, le 9/12.
- **Réserve :** 12 posts à 10 k, c'est une piste, pas une preuve.

Requêtes : `analyse/outils/v2-premier-jour-2026-12-07/requetes.sql`.

## En bref

- **Le plan a fait ce qui était prévu.**
  - Full tests : 109 par jour → 3.
  - Créneaux à 10 k (langue neuve et resservis) : 154 → 298 par jour.
  - Tous tests confondus : 43 tests, pour 49 pronostiqués.
- **À J1, c'est le meilleur jour depuis le 30/11 :**
  - 12 posts à 10 k, contre 4 à 9 du 2 au 5/12 ;
  - 36 % des posts à 1 k ou plus, contre 17 à 21 % ;
  - médiane de 746 vues, contre 565 à 672.
- **Pronostic : en dessous.** Les taux de ces deux dernières semaines appliqués au plan donnent 12,7 posts à 10 k à J1 ; il y en a 12.
  - À maturité, cela fait environ 31 à 35 posts à 10 k, soit 6 à 7 %.
  - Le rapport du 6/12 annonçait 8,4 pour 100 créneaux. Sur les posts réellement publiés, cela fait 41 posts à 10 k (8 %).
  - L'écart vient des taux du rapport, pris du 16/11 au 2/12 : ils sont plus hauts que ceux d'aujourd'hui. Le plan, lui, n'y est pour rien.
- **Une partie du mieux vient du jour, pas de V2.** Le 6/12, les autres labels ont aussi monté.
  - Part des posts à 1 k : +6 points pour les podz, +11 pour les imports, +16 pour les labels anciens.
  - Le changement de mélange explique à lui seul +6 points. Le reste, c'est le jour.

## Chiffres clés

**Par jour, 7 labels anciens, hors rappels, vues à J1 (environ 11 h)**

| Jour | Posts | Médiane J1 | % à 1 k | Posts à 10 k à J1 | Posts à 10 k à J3 |
| --- | --- | --- | --- | --- | --- |
| 28/11 | 523 | 701 | 32,5 | 7 | 30 |
| 29/11 | 558 | 722 | 38,0 | 15 | 37 |
| 30/11 | 575 | 730 | 36,2 | 14 | 37 |
| 1/12 | 566 | 598 | 18,7 | 12 | 20 |
| 2/12 | 563 | 565 | 16,7 | 9 | 19 |
| 3/12 | 555 | 577 | 18,6 | 5 | 18 |
| 4/12 | 553 | 672 | 21,3 | 4 | 13 |
| 5/12 | 504 | 609 | 20,8 | 4 | (9/12) |
| **6/12 (V2)** | **514** | **746** | **36,4** | **12** | **(9/12)** |

Sur 11 jours (23/11 au 4/12, sans le 27/11), il y a 2,6 fois plus de posts à 10 k à J3 qu'à J1. Selon le jour, ce rapport va de 1,7 à 3,9.

**Par type de créneau : posts par jour et posts à 10 k à J1**

| Type | 1 au 5/12, par jour | 6/12 | Pronostic V2 (créneaux) | 10 k à J1 le 6/12 | Taux J1 de base | Taux J3 de base | Taux du rapport |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 10 k en langue neuve | 108 | 135 | 172 | 6 (4,4 %) | 5,8 % | 13,5 % | 15,6 % |
| 10 k resservi | 46 | 163 | 220 | 6 (3,7 %) | 1,8 % | 7,3 % | 7,2 % |
| sans 10 k | 272 | 173 | 190 | 0 | 0,5 % | 1,7 % | 2,3 % |
| test d'import | 14 | 40 | 49 (tous tests) | 0 | 2,7 % | 6,0 % | 11,4 % |
| full test (podz) | 109 | 3 | | 0 | 0,1 % | 0,1 % | 0,3 % |

« Base » : les posts du 23/11 au 4/12 qui ont un relevé J1 et un relevé J3, soit 6 140 posts.

Ce que ces taux donnent :

| Taux | Ancien mélange | Mélange du 6/12 |
| --- | --- | --- |
| Base, à J1 | 9,0 posts à 10 k | 12,7 |
| Base, à J3 | 23,5 | 35,4 (+51 %) |
| Taux du rapport, à J3 | | 41 |

**Par label à J1 : posts à 10 k et % à 1 k (piste : de 35 à 127 posts par label)**

| Label | Posts 6/12 | 10 k à J1, 6/12 | % à 10 k, 1-5/12 | % à 10 k attendu à J1 (pronostic ÷ 2,6) | % à 1 k, 1-5/12 → 6/12 |
| --- | --- | --- | --- | --- | --- |
| alpha_male | 127 | 6 (4,7 %) | 3,2 % | 5,3 % | 29,7 → 51,2 |
| smart_girl | 101 | 4 (4,0 %) | 0,9 % | 3,5 % | 20,1 → 40,6 |
| alpha_male_yellow | 92 | 1 (1,1 %) | 1,1 % | 2,2 % | 17,3 → 29,3 |
| RH | 68 | 1 (1,5 %) | 1,1 % | 2,8 % | 15,9 → 36,8 |
| beau_smart_girl | 56 | 0 | 0,3 % | 1,9 % | 15,7 → 23,2 |
| clean_study | 35 | 0 | 0,6 % | 1,9 % | 11,9 → 20,0 |
| weird_alpha | 35 | 0 | 0 % | 1,3 % | 13,4 → 25,7 |

## Ce qui marche

- **alpha_male et smart_girl font ce qui était prévu.**
  - Ils ont fait 10 des 12 posts à 10 k.
  - Leur part à 1 k a doublé (alpha_male 51 %, smart_girl 41 %).
- **Les 10 k resservis : 6 posts à 10 k dès J1 (3,7 %),** contre 1,8 % à J1 en base. C'est le pari de V2 : plutôt un fort gagnant déjà posté qu'un 10 k faible jamais posté (rapport du 6/12, §5). Il tient le premier jour, sur 163 posts.
- **Plus aucun full test dans ces labels** (3 posts). Ils faisaient 109 posts par jour à 0,1 % de posts à 10 k.

## Ce qui ne marche pas

- **Les taux ont baissé depuis le rapport.** Le pronostic du 6/12 reposait sur la période du 16/11 au 2/12. Du 23/11 au 4/12 :
  - un 10 k en langue neuve fait 13,5 % au lieu de 15,6 % ;
  - un test d'import fait 6 % au lieu de 11,4 %.
  - Le gain relatif tient : +51 % avec les mêmes taux, contre +70 % pronostiqués. Mais le niveau est plus bas.
- **Rien encore pour beau_smart_girl, clean_study et weird_alpha**, ni pour les 40 tests d'import du jour. C'est attendu : 1 à 2 posts à 10 k chacun au plus, à J1.
- **On ne publie que 86 % du plan :** 553 posts publiés pour 642 créneaux. C'était déjà le cas avant V2 (environ 550 par jour).

## Alertes

- **Le creux du 1 au 5/12 était propre aux labels anciens.**
  - Leur part à 1 k est passée de 36 % à 19 %, dans tous les types de créneau. Pour les podz, elle n'a perdu que 2 à 5 points.
  - Ce ne sont pas les full tests qui ont plombé les comptes. Les comptes qui en ont posté 3 ou plus ont baissé autant que les autres (41 → 22 % contre 39 → 23 %).
  - Le 6/12, ils remontent : à 39 % pour les comptes sans full test, à 30 % pour les autres.
  - Cause inconnue : à suivre avec les J1 des 7 et 8/12.
- Comptes à 1–50 vues : 9 le 6/12, contre 11 à 19 les jours d'avant. Rien de nouveau.

## À améliorer

| Action | Qui | Gain attendu | Comment on saura |
| --- | --- | --- | --- |
| Ne rien toucher à V2 avant le relevé J3 | Max | éviter de juger sur 12 posts | J3 du 6/12, le 9/12 au matin : environ 31 à 35 posts à 10 k attendus (6 à 7 %), 41 pour le pronostic |
| Refaire les pronostics avec les taux des deux dernières semaines | analyste | des attentes justes : environ 35 posts à 10 k par jour au lieu de 41 à 54 sur ces labels | P77, mesure du mardi 8/12 |
| Lire les J1 des 7 et 8/12 contre les autres labels | analyste | séparer l'effet du jour (dimanche) de celui de V2 | % à 1 k des labels anciens contre les podz : l'écart doit rester d'environ +6 points |
| Imports frais pour RH et clean_study (P75, P93) | Max, éclaireurs | inchangé : c'est le seul levier qui crée de nouveaux gagnants | imports valides par semaine |

## Suivi des pistes précédentes

- **P77 :** premier jour lu à J1. Le mélange est conforme ; les posts à 10 k sont en dessous du pronostic, parce que les taux ont baissé. Verdict au J3 du 9/12.
- **P73 :** V2 tourne comme prévu le premier jour (full tests 109 → 3).
- **P75 :** toujours aucun import frais dans RH, clean_study, weird_alpha et alpha_male.
