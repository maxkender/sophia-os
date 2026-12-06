# Analyse du 2026-12-06 : un compte qui change de label vers un label 100 % podz perd-il des vues ?

Données : posts publiés depuis le 8/10, mûrs (plus de 3 jours), rappels J+7
exclus, relevé du 5/12. Labels de la vue `labels_100_podz`.
Deux groupes, d'après l'historique des posts (pas de date dans
`compte_labels`, et `comptes_deplacements` ne commence que le 20/11) :
- **déplacé** : le compte avait publié 5 posts ou plus sur un autre label avant
  son premier post sur le label 100 % podz (67 comptes) ;
- **neuf** : son premier post publié est sur le label 100 % podz, juste après
  le warm-up (101 comptes).
Les 30 comptes entre les deux (1 à 4 posts avant) sont écartés.

## En bref

- **Pas de perte nette au changement.** Même compte, avant et après : ses
  15 premiers posts sur le label 100 % podz font 96 % des vues médianes de ses
  15 derniers sur l'ancien label (94 % sur les 15 suivants). Ces comptes
  baissaient déjà de 9 % d'une série de 15 posts à la suivante avant de
  changer : le changement ne coûte pas plus que l'usure normale.
- **Sur un même label, les déplacés font autant ou plus que les neufs** en
  vues médianes (6 labels sur 7), et sans démarrage à froid.
- **Les neufs percent plus souvent à 10 k** (4,7 % contre 2,0 % sur leurs
  10 premiers posts), mais ont trois fois plus de posts morts. Piste : le coup
  de pouce que TikTok donne aux comptes neufs.
- **La vraie perte vient de l'écart entre labels** : venir de classic-study
  (−19 % en médiane, 19 comptes) ou aller vers Milly (−32 %, 10 comptes).

## Chiffres clés

Avant et après, même compte (52 comptes déplacés comparables) :

| Mesure | Valeur |
| --- | --- |
| 15 posts avant ÷ les 15 d'avant (tendance déjà là) | 0,91 |
| 15 premiers posts après ÷ 15 derniers avant | 0,96 |
| Posts 16 à 30 après ÷ 15 derniers avant | 0,94 |
| Comptes qui perdent | 31 sur 52 |
| Comptes qui perdent plus de la moitié | 8 sur 52 |

Déplacé contre neuf, tous labels réunis :

| Posts sur le label | Groupe | Posts | Comptes | Vues médianes | ≥ 10 k | < 100 vues |
| --- | --- | --- | --- | --- | --- | --- |
| 1 à 10 | déplacé | 635 | 55 | 728 | 2,0 % | 2,5 % |
| 1 à 10 | neuf | 828 | 100 | 645 | 4,7 % | 8,0 % |
| 11 à 30 | déplacé | 626 | 51 | 734 | 1,6 % | 2,6 % |
| 11 à 30 | neuf | 831 | 57 | 834 | 3,0 % | 3,0 % |
| 31 et plus | déplacé | 235 | 7 | 1 138 | 1,7 % | 0,0 % |
| 31 et plus | neuf | 363 | 30 | 810 | 1,9 % | 0,6 % |

Même label, vues médianes des déplacés ÷ celles des neufs (labels avec au
moins 3 comptes de chaque côté) : white-bg 1,56 ; fathomly 1,07 ;
mentalmaxxing 0,75 ; polytay 1,54 ; tracey 1,75 ; mariadiana_art 1,47 ;
highlevel_art 3,55. À 10 k, les neufs sont devant dans 5 de ces 7 labels,
mais sur quelques posts chacun : piste.

## Ce qui marche

- Déplacer un compte qui a déjà une audience vers un label 100 % podz : il
  garde ses vues et poste tout de suite sans posts morts.
- inspogirly, that-girl-study ou beau-smart-girl vers white-bg, polytay ou
  cozy-girl : souvent en hausse (jusqu'à ×1,8).

## Ce qui ne marche pas

- Partir d'un label fort : sur les 9 comptes qui perdent le plus (vues
  divisées par 2 à 5), 5 viennent de classic-study.
- Aller vers un label faible : 4 des 9 vont vers Milly (label à 494 vues
  médianes, voir le rapport du 5/12).

## À améliorer

1. **Ne plus déplacer un bon compte de classic-study vers un label
   100 % podz faible** ; si un label se vide, préférer un compte d'un label
   moyen. Qui : page Allocation, `fermeture_labels.ts` (réaffectation dans le
   même thème). Mesure : le ratio avant/après de ce rapport, par label
   d'origine, dans 30 jours.
2. **Garder les deux voies** : un compte neuf apporte plus de posts à 10 k, un
   compte déplacé plus de régularité. Rien à changer à l'attribution pour
   l'instant.

## Suivi des pistes précédentes

P43 (Atala, 37 comptes déplacés le 24/11) : les labels Calyra ne sont pas
dans `labels_100_podz` au 6/12, donc pas dans cette mesure.
