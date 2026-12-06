# Analyse du 2026-12-05 (n°2) : pourquoi les originaux des podz sont devenus moyens, et ce que valent les imports

Suite de l'audit n°1 (`2026-12-05-audit-labels-anciens.md`). Questions posées :
- Le prouver : les originaux ont-ils vraiment remplacé les imports en devenant moyens, et le seuil d'environ 150 posts par semaine tient-il ?
- Les imports de ces labels : y en a-t-il assez pour tenir ?
- Y a-t-il un épuisement, et des images en boucle ?
- Les « imports gagnants » existent-ils, et est-ce la récolte ?

**Données.**
- Sophia seule, passages publiés sans rappels.
- Mûrs : publiés il y a plus de 3 jours.
- r = vues ÷ médiane du compte (colonne `passages.r`).
- Labels anciens : smart_girl, beau_smart_girl, weird_alpha, alpha_male, alpha_male_yellow, RH, white_bg, clean_study. Leurs 8 pods d'originaux sont regroupés sauf mention.
- « Gagnant 10 k » : un contenu dont un passage a fait 10 000 vues ou plus, compté **avant** le passage étudié.
- La semaine du 30/11 n'a que 2 jours de posts mûrs : elle est indicative.

## En bref

1. **Les nouveaux originaux sont de moins en moins bons à mesure qu'on en fait plus.** Au 1er et 2e passage d'un contenu (sa vraie valeur, avant toute resservie) :

   | Semaine de création | Nouveaux contenus | r médian | % à 10 k |
   | --- | --- | --- | --- |
   | 12/10 | 20 | 1,86 | 25,6 % |
   | 19/10 | 122 | 1,34 | 17,2 % |
   | 26/10 | 329 | 0,92 | 7,6 % |
   | 02/11 | 414 | 0,82 | 3,5 % |
   | 09/11 | 437 | 0,75 | 3,4 % |
   | 16/11 | 627 | 0,69 | 1,6 % |
   | 23/11 | 652 | 0,65 | 0,8 % |

   - Ce n'est pas la plateforme : sur les mêmes semaines, les imports des mêmes labels restent à r 0,95-1,04 et à 6-17 % de posts à 10 k.
   - Ce ne sont pas les comptes : r se mesure par rapport à la normale de chaque compte.
2. **Ce qui remplit les créneaux des podz aujourd'hui, ce sont surtout des contenus qui n'ont rien prouvé.** Depuis le 16/11, sur 6 011 posts de podz :
   - **42 %** sont des contenus jamais gagnants (déclinaisons pas encore jugées et non gagnants resservis) : r 0,72, 1,6 % à 10 k ;
   - **22 %** sont des tests : r 0,59, **0,3 %** à 10 k, contre r 0,85 et 11,8 % pour un test d'import ;
   - **18 %** sont des « gagnants faibles » (r ≥ 2 sans jamais 10 k) : r 0,87, 2,8 % ;
   - **seulement 18 %** sont des gagnants à 10 k, qui marchent : r 1,0-1,05, 5,5-10 %.
3. **Les imports gagnants existent, en grand nombre, et oui, c'est la récolte.** Un import gagnant à 10 k servi dans une **langue neuve** fait :
   - r 1,26-1,39, **20 à 27 %** de posts à 10 k ;
   - et ça ne s'use pas : c'est même mieux après la 16e resservie (26,9 %).
   - **Le stock est là :** environ 650 imports gagnants à 10 k dans les labels anciens, et environ **10 600 couples (contenu, langue) jamais servis** sur les langues des comptes.
   - Exemple : smart_girl compte 210 imports gagnants et 3 879 couples à récolter. Seuls 116 de ces imports ont été servis ces 14 derniers jours.
4. **Épuisement : non pour les imports, oui pour les podz.**
   - Rendement par post (nouveaux gagnants à 10 k ÷ posts) :
     - imports : entre 1,3 et 4,2 %, autour de 2 %, sans tendance ;
     - podz : 8,9 % (19/10) → 7,1 % → 3,4 % → 2,2 % → 1,6 % → **1,1 %** (23/11).
   - On fait 9 fois plus de posts de podz pour le même nombre de gagnants (27 → 29 par semaine).
5. **Images en boucle : réel mais secondaire.**
   - Une couverture déjà postée par le même compte perd 0,2 à 0,3 de r (pods : 0,76-0,94 → 0,64-0,69 ; imports : 0,94-1,10 → 0,61-0,76).
   - Cela touche 9,5 % des posts de podz (684 depuis le 9/11) et 3,6 % des imports.
   - weird_alpha (100 %), RH (97 %) et alpha_yellow (95 %) reprennent presque toujours une couverture déjà vue, presque toujours celle d'un import.
   - Chez alpha_yellow, plus la couverture a servi, plus elle perd : r 1,07 → 0,85 → 0,78 → 0,71, et 15,4 % → 0 % à 10 k.
   - Ailleurs, l'effet est faible ou nul. Ce n'est pas la cause principale.
6. **Le seuil de 150 posts par semaine n'est qu'un repère.** r médian des semaines de chaque pod, selon son volume :

   | Volume du pod (posts par semaine) | Semaines de pod | r médian |
   | --- | --- | --- |
   | moins de 100 | 13 | 1,95 |
   | 100 à 199 | 14 | 1,10 |
   | 200 à 299 | 7 | 0,98 |
   | 300 à 399 | 9 | 0,94 |
   | 400 et plus | 6 | 0,80 |

   - La pente est nette, mais volume et calendrier montent ensemble.
   - Sur la seule semaine du 2/11 : les pods sous 150 posts font r 1,29 (médiane), ceux au-dessus 1,09. L'effet existe, il est plus faible que ce que le tableau laisse croire.
   - La preuve solide reste le point 1 : chaque nouvelle vague d'originaux est moins bonne que la précédente.

## Chiffres clés

### A. Pourquoi les originaux sont devenus moyens

**A1. Les nouveaux contenus, par semaine de création et par type** (r médian et % à 10 k aux 2 premiers passages)

| Semaine | Full tests | Déclinaisons |
| --- | --- | --- |
| 19/10 (historiques) | 115 contenus · r 1,51 · 17,6 % | — |
| 26/10 | 201 · r 0,88 · 6,3 % | 26 · r 0,72 · 15,8 % |
| 02/11 | 140 · r 0,80 · 2,1 % | 330 · r 0,83 · 4,0 % |
| 09/11 | 177 · r 0,65 · 2,0 % | 317 · r 0,82 · 4,3 % |
| 16/11 | 269 · r 0,57 · 0,2 % | 435 · r 0,79 · 2,7 % |
| 23/11 | 375 · r 0,58 · 0,0 % | 528 · r 0,77 · 2,0 % |

- **Les full tests (accroches inventées) se sont effondrés** : 6,3 % à 10 k → 0 %. Plus on en dépose, plus ils sont faibles. Les podz semblent avoir épuisé leurs bonnes idées et inventent des accroches qui ne prennent pas.
- **Les déclinaisons** (une accroche gagnante reprise avec d'autres items) résistent mieux, mais tombent aussi : 4 % → 2 %. Une déclinaison vaut à peu près un quart d'un gagnant d'origine.

**A2. Comment BLEO sert les podz** (posts des podz du 16/11 au 2/12)

| Ce qui est servi | Posts | Part | r médian | % à 10 k |
| --- | --- | --- | --- | --- |
| Test (file à juger) | 1 319 | 21,9 % | 0,59 | 0,3 % |
| Gagnant 10 k, langue neuve (récolte) | 848 | 14,1 % | 1,05 | 10,4 % |
| Gagnant 10 k, langue déjà servie | 220 | 3,7 % | 1,01 | 5,5 % |
| Gagnant faible (r ≥ 2, jamais 10 k) | 1 079 | 18,0 % | 0,87 | 2,8 % |
| Ni gagnant ni jugé (détail ci-dessous) | 2 545 | 42,3 % | 0,72 | 1,6 % |

Détail de la dernière ligne :

| Contenu | État | Posts | r médian | % à 10 k |
| --- | --- | --- | --- | --- |
| Déclinaison | 1er passage, sans test | 869 | 0,79 | 2,5 % |
| Déclinaison | pas encore jugée | 550 | 0,72 | 1,6 % |
| Déclinaison | déjà jugée non gagnante | 624 | 0,67 | 1,0 % |
| Full test | déjà jugé non gagnant | 399 | 0,64 | 0,5 % |

- **1 023 posts en 2 semaines vont à des contenus déjà jugés non gagnants.** C'est le repli de BLEO, qui préfère un perdant à un créneau vide. Il ne devrait pas se déclencher : le stock de récolte (section B) suffit à remplir ces créneaux.
- **Le gagnant « faible » (r ≥ 2 sans 10 k) ne prédit rien** : resservi, il fait r 0,87 et 2,8 %, à peine mieux qu'un non gagnant (0,72 ; 1,6 %). Sur un compte à 400 vues de médiane, r 2 = 800 vues : c'est du bruit qui revient à la moyenne. C'est pourquoi BLEO compte 30 à 67 % de « gagnants » chez les podz (audit n°1, §9).
- **Les valeurs de départ favorisent les podz** (`reglages`, `depart`) : un contenu de podz pas encore mesuré part à **2,7**, un import à **2,0**. Or un original mesuré fait r 0,6-0,8 au départ, un import 0,85-0,9. Tant qu'il a moins de 2 mesures, l'original passe devant l'import qu'il devrait suivre.

**A3. Le volume a monté, les gagnants non**

| Semaine | Posts des podz | Nouveaux gagnants 10 k (podz) | Rendement | Posts des imports | Nouveaux gagnants 10 k (imports) | Rendement |
| --- | --- | --- | --- | --- | --- | --- |
| 19/10 | 302 | 27 | 8,9 % | 2 001 | 36 | 1,8 % |
| 26/10 | 694 | 49 | 7,1 % | 1 689 | 40 | 2,4 % |
| 02/11 | 1 187 | 40 | 3,4 % | 1 666 | 33 | 2,0 % |
| 09/11 | 1 780 | 39 | 2,2 % | 1 500 | 20 | 1,3 % |
| 16/11 | 2 596 | 42 | 1,6 % | 1 580 | 67 | 4,2 % |
| 23/11 | 2 690 | 29 | 1,1 % | 1 684 | 37 | 2,2 % |

Les podz trouvent toujours 30 à 40 gagnants par semaine, comme quand ils faisaient 700 posts. Les 2 000 posts de plus n'ont rien rapporté. C'est la définition d'un volume épuisé.

### B. Les imports : y en a-t-il assez ?

**B1. Le stock par label** (imports validés et importés, comptes Sophia actifs)

| Label | Comptes | Langues | Imports validés | Jamais servis | Gagnants 10 k | Dont servis ces 14 j | Couples (gagnant, langue) jamais servis |
| --- | --- | --- | --- | --- | --- | --- | --- |
| smart_girl | 83 | 29 | 974 | 93 | **210** | 116 | **3 879** |
| alpha_male | 99 | 27 | 1 397 | 458 | 149 | 113 | 2 412 |
| weird_alpha | 62 | 26 | 503 | 135 | 102 | **29** | 1 643 |
| alpha_male_yellow | 65 | 24 | 529 | 152 | 83 | 54 | 1 037 |
| beau_smart_girl | 57 | 25 | 494 | 129 | 60 | 45 | 971 |
| RH | 61 | 25 | 144 | 53 | 48 | 42 | 630 |
| clean_study | 47 | 22 | 112 | 71 | 3 | 3 | 42 |
| white_bg | 21 | — | 0 | — | — | — | — |
| *psychologiefaits* | 39 | 22 | 334 | 244 | 60 | 57 | 991 |
| *History* | 28 | 16 | 241 | 165 | 43 | 43 | 468 |

- **Oui, il y a des imports gagnants**, et beaucoup dorment.
  - weird_alpha : 102 gagnants, 29 servis en 14 jours.
  - smart_girl : 94 gagnants pas servis en 14 jours.
- **Les labels sans stock sont white_bg (0 import) et clean_study (3 gagnants)**. Pour eux, la recommandation est différente : sans podz qui marche, ils n'ont pas de quoi vivre.

**B2. Ce que rapporte un gagnant resservi, selon la langue** (labels anciens, posts du 1/11 au 2/12, après sa première victoire)

| Origine | Langue | Rang après la victoire | Posts | r médian | % à 10 k | Vues médianes |
| --- | --- | --- | --- | --- | --- | --- |
| Import | **neuve (récolte)** | 1-5e | 897 | 1,27 | 20,2 % | 2 813 |
| Import | **neuve (récolte)** | 6-15e | 1 226 | 1,26 | 23,7 % | 2 798 |
| Import | **neuve (récolte)** | 16e+ | 677 | 1,39 | 26,9 % | 3 788 |
| Import | déjà servie | 1-5e | 100 | 1,00 | 6,0 % | 1 256 |
| Import | déjà servie | 6-15e | 430 | 0,98 | 7,0 % | 1 328 |
| Import | déjà servie | 16e+ | 458 | 1,00 | 12,0 % | 1 467 |
| Pod | neuve (récolte) | 1-5e | 689 | 1,20 | 15,7 % | 2 258 |
| Pod | neuve (récolte) | 6-15e | 640 | 1,11 | 15,3 % | 1 960 |
| Pod | neuve (récolte) | 16e+ | 183 | 1,60 | 26,8 % | 4 556 |

- **La récolte est le meilleur créneau de la flotte** : 20-27 % de posts à 10 k, contre 1-3 % pour un original pas encore gagnant.
- **Elle ne s'épuise pas** : un gagnant reste bon d'une langue à l'autre, même après 16 resservies. La sélection joue (les bons durent plus longtemps), mais rien ne montre d'usure.
- **Une langue déjà servie** vaut moins (6-12 %), mais encore 3 à 6 fois plus qu'un original moyen.
- **Un original des podz qui a gagné à 10 k se récolte aussi bien qu'un import** (15-27 %). Le problème n'est pas « original contre import ». C'est **« gagnant prouvé » contre « pas encore prouvé »**.

**B3. Assez pour tenir ?**
- Aujourd'hui, les labels anciens font environ 4 400 posts par semaine : 2 700 de podz et 1 700 d'imports.
- Avec les podz plafonnés à 30 %, il faut environ 1 400 posts d'imports en plus par semaine.
- Le stock de récolte (environ 10 600 couples, un contenu pouvant compter dans deux labels) couvre cet écart **environ 7 semaines**, sans rien ajouter.
- S'y ajoutent les nouveaux gagnants d'imports (20 à 67 par semaine, chacun ouvrant une vingtaine de langues) et les resservies en langue déjà servie (6-12 %).
- **Le stock tient**, à condition de relancer l'import de sources : 4 nouveaux gagnants d'imports seulement la semaine du 30/11, partielle.

### C. Images en boucle

**C1. La couverture déjà postée par le même compte** (posts du 9/11 au 2/12)

| Origine | Couverture | Posts | r médian | % à 10 k |
| --- | --- | --- | --- | --- |
| Import | jamais sur ce compte | 4 932 | 0,94-1,10 | 11-18 % |
| Import | déjà postée par ce compte | 188 | 0,61-0,76 | 4-9 % |
| Pod | jamais sur ce compte | 6 473 | 0,76-0,94 | 3,6-7,8 % |
| Pod | déjà postée par ce compte | 684 | 0,64-0,69 | 1,3-4,3 % |

**C2. La réutilisation des couvertures par pod** (contenus validés, empreinte de couverture)

| Pod | Contenus | Couvertures distinctes | Couverture déjà vue ailleurs | Venue d'un import (parmi les reprises) |
| --- | --- | --- | --- | --- |
| weird_alpha | 424 | 283 | 100 % | 100 % |
| RH | 453 | 169 | 97 % | 100 % |
| alpha_yellow | 607 | 306 | 95 % | 77-88 % |
| alpha_male | 644 | 540 | 35 % | 78-100 % |
| clean_study | 324 | 296 | 32 % | 76-100 % |
| beau_smart_girl | 458 | 372 | 24 % | 0-60 % |
| smart_girl | 799 | 760 | 20 % | 95-100 % |

- Les photos des slides viennent souvent de quelques posts sources :
  - alpha_yellow : 21 posts sources ; 37 % de ses slides portent une image reprise dans 5 contenus ou plus, jusqu'à 65 contenus pour la même ;
  - beau_smart_girl : 14 posts sources ; une même image dans jusqu'à 40 contenus ;
  - clean_study : 3 posts sources.
- L'effet sur les vues est clair seulement chez alpha_yellow. Le reste de la baisse tient au texte (A1), pas aux images.

## Ce qui marche

- **La récolte des gagnants à 10 k**, imports et originaux confondus : 20 à 27 % de posts à 10 k, sans usure visible.
- **Les tests d'imports** : r 0,85 et 11,8 % à 10 k, contre r 0,59 et 0,3 % pour les tests des podz.
- **Les originaux du début** (historiques, semaine du 19/10) : r 1,51, 17,6 %.

## Ce qui ne marche pas

- **Les full tests des podz depuis le 9/11** : r 0,57-0,65, 0-2 % à 10 k, de plus en plus nombreux (177 → 375 par semaine).
- **Les resservies de non gagnants** (1 023 posts en 2 semaines) et de **gagnants faibles** (1 079) : r 0,64-0,87.
- **La même couverture sur le même compte** : -0,2 à -0,3 de r.

## Alertes

1. **Le repli de BLEO sert des perdants** alors que 10 600 couples de récolte attendent.
2. **La valeur de départ des podz (2,7) est au-dessus de celle des imports (2,0)**, à l'inverse de ce qu'on mesure (r 0,6-0,8 contre 0,85-0,9).
3. **Le seuil « r ≥ 2 » de gagnant** fait passer pour gagnants des contenus qui ne le sont pas (2,8 % à 10 k ensuite).
4. **L'import de sources a ralenti** : 4 nouveaux gagnants d'imports la semaine du 30/11 (partielle), contre 37 la semaine d'avant.

## À améliorer

Correction de la recommandation n°1 de l'audit n°1 : **« rendre les créneaux aux imports gagnants » veut dire « à la récolte des gagnants à 10 k »**, imports et originaux confondus, en langue neuve d'abord.

1. **Donner la priorité à la récolte des gagnants à 10 k, et plafonner ce qui n'a rien prouvé.**
   - Les tests et déclinaisons non jugées des podz ne prennent pas plus de 30 % des créneaux d'un label ancien. Le reste va à la récolte (langue neuve), puis aux gagnants en langue déjà servie.
   - Qui : moteur (BLEO).
   - Gain attendu :
     - environ 1 400 posts par semaine passent de 1,6 % à environ 20 % à 10 k, soit autour de 250 viraux de plus par semaine ;
     - le % à 10 k des labels anciens revient vers 10-12 %.
   - Comment on saura : tableau A2 chaque semaine (part et % à 10 k par catégorie).
2. **Couper le repli vers les non gagnants tant que la récolte a du stock.**
   - Qui : moteur.
   - Gain : 1 023 posts en 2 semaines passent de 0,5-1 % à environ 20 %.
   - Comment on saura : catégorie « déjà jugé non gagnant » à 0 dans A2.
3. **Gagnant = 10 k vues, pas r ≥ 2**, pour les labels anciens. P55 le propose déjà pour l'anglais (r ≥ 3 ou 10 k).
   - Qui : moteur.
   - Gain : 1 079 posts en 2 semaines sortent de la classe « gagnant ».
   - Comment on saura : le % à 10 k des resservies de gagnants remonte au-dessus de 10 %.
4. **Aligner les valeurs de départ sur ce qu'on mesure** : podz à 2,0 ou moins tant que le pod est sous r 1 sur 2 semaines.
   - Qui : moteur (`reglages`, `depart`).
5. **Réduire les full tests des podz**, plutôt que les déclinaisons.
   - Les full tests sont à 0-0,2 % à 10 k depuis le 16/11 ; les déclinaisons à 2-2,7 %.
   - Viser moins de 50 full tests par semaine pour les 8 pods, sur des accroches tirées des imports gagnants des 14 derniers jours.
   - Qui : chef des podz.
   - Comment on saura : full tests à 10 k ≥ 5 % (leur niveau du 26/10).
6. **Couvertures : jamais deux fois la même sur un compte**, et pas plus de 3 contenus par image source chez alpha_yellow, RH et weird_alpha.
   - Qui : moteur (garde-fou de tirage), podz.
   - Gain : environ +0,2 de r sur 10 % des posts des podz.
7. **Relancer l'import de sources** sur smart_girl, alpha_male et weird_alpha, pour que la récolte se renouvelle (P57).
   - Pour white_bg et clean_study, sans stock d'imports, décider : sources neuves, ou réduction du label.

## Suivi des pistes précédentes

- **P56** (plafonner les podz) : précisée. Ce qu'il faut plafonner, ce sont les tests et les non jugés, pas les originaux gagnants (qui se récoltent aussi bien que les imports). Voir P60.
- **P57** (relancer les imports) : confirmée. Le stock de récolte est là (10 600 couples), mais seulement 4 nouveaux gagnants d'imports la semaine du 30/11.
- **P58** (pods faibles et seuil de gagnant) : chiffrée. Les gagnants faibles resservis font 2,8 % à 10 k (P62).
- **P55** (seuil de gagnant fort) : appuyée.
- **Nouvelles pistes :** P60 à P63 dans `SUIVI.md`.
