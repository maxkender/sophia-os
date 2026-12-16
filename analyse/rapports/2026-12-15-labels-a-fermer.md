# Analyse du 2026-12-15 : quels labels fermer ?

*15 décembre 2026, vers 18 h. Analyste, lecture seule de la base de prod.*

**Données.**
- Dernier relevé de vues : 15/12 à 1 h 48. Posts mûrs sans vues : 1,6 %. Âge médian du relevé : 56 h.
- Fenêtre : posts publiés du 21/11 au 12/12, mûrs (plus de 3 jours), sans les rappels.
- Un post compte pour le label de son contenu.
- La mesure principale est la part de posts à 10 000 vues ou plus. Un label se juge sur sa part de posts à 10 k et ses vues médianes, pas sur r (r ≈ 1 par construction).
- **Indice** (`×`) : posts à 10 k observés ÷ posts à 10 k attendus.
  - L'attendu est le taux de la flotte dans la même langue et au même âge de compte : moins de 14 jours, 14 à 30 jours, plus de 30 jours. Un label jeune a des comptes jeunes, qui font moins de vues.
  - History et psychologiefaits sont retirés de la référence, sinon ils tirent tout vers le haut (52 % et 62 % de posts à 10 k).
  - × 1,00 = un label moyen.
- **Assez de recul** : label lancé au plus tard le 30/11 (2 semaines ou plus) et environ 100 posts mûrs ou plus.

**Réserves.**
- C'est un écart à la moyenne, pas une preuve que les comptes feraient mieux ailleurs. Un compte déplacé change de public.
- Les labels Calyra et les podz lancés à partir du 7/12 ont trop peu de recul : ils ne sont pas jugés ici.

## En bref

1. **7 labels ont assez de recul et sont très loin du niveau. Je recommande de les fermer et de déplacer leurs comptes** :
   - **3 podz Artura** : dorian_art, scilla_art, thinkuke_art ;
   - **tracey** (Artura et Calyra) ;
   - **3 labels Sophia** : ssazem, polytay, Fathomly.
   - Ensemble : 2 009 posts en 3 semaines, 16 à 10 k (0,8 %), 92 comptes actifs.
   - Leurs comptes sont vivants (1 à 3 comptes morts par label). C'est donc le contenu qui ne perce pas, pas les comptes.
2. **5 gros labels Sophia sont sous le niveau sans être perdus** : weird_alpha, clean_study, beau_smart_girl, white_bg et Sagace (× 0,32 à 0,55, 18 à 65 comptes chacun).
   - Je ne les fermerais pas d'un coup.
   - Je les fermerais aux nouvelles recrues, puis je déplacerais leurs comptes par vagues si ça ne remonte pas.
3. **Les destinations sont nettes** :
   - Artura : art_analyse (× 2,05) et adhd (× 2,17), qui reçoivent 300 à 400 imports en 14 jours ;
   - Sophia, côté homme : psychologiefaits, History, psych_art (× 3,0), psycho_alpha_male (× 2,6) et alpha_male (× 1,9) ;
   - Sophia, côté femme : rien de fort. smart_girl est au niveau (× 0,96) ; pagine_sophia est prometteur (× 5,7) mais n'a que 62 posts.

## Chiffres clés

**À fermer** (21/11 au 12/12)

| Label | Appli | Lancé | Comptes actifs | Posts mûrs | 10 k | % 10 k (attendu) | Indice | Vues médianes | % ≥ 1 k |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| dorian_art | Artura (podz, palier 2) | 30/11 | 11 | 115 | 0 | 0 % (8,2 %) | × 0,00 | 222 | 5 % |
| scilla_art | Artura (podz, palier 2) | 30/11 | 10 | 104 | 0 | 0 % (7,3 %) | × 0,00 | 374 | 6 % |
| ssazem | Sophia (podz, palier 2) | 30/11 | 14 | 99 | 0 | 0 % (5,7 %) | × 0,00 | 218 | 2 % |
| thinkuke_art | Artura (podz, palier 3) | 30/11 | 20 | 197 | 2 | 1,0 % (8,4 %) | × 0,12 | 840 | 47 % |
| tracey | Artura + Calyra (podz, palier 2) | 25/11 | 14 | 315 | 3 | 1,0 % (6,0 %) | × 0,16 | 658 | 29 % |
| polytay | Sophia (podz) | 21/11 | 12 | 388 | 3 | 0,8 % (3,4 %) | × 0,23 | 658 | 17 % |
| Fathomly | Sophia (podz remakes) | 26/10 | 11 | 791 | 8 | 1,0 % (4,1 %) | × 0,25 | 716 | 24 % |

- Pour chacun, la probabilité d'un tel retard par hasard est sous 1 % (Poisson sur l'attendu).
- Les 10 derniers jours ne montrent pas de reprise : thinkuke_art 0 sur 120, Fathomly 0,4 %, polytay 0,8 %, tracey 1,6 %.
- thinkuke_art est un cas à part : ses vues ordinaires sont au niveau (47 % de posts à 1 k ou plus, × 1,07), mais rien ne perce. Sa production a aussi ralenti : 3 contenus par jour jusqu'au 10/12, 1 par jour les 12 et 13/12.

**Sous le niveau, à fermer aux recrues**

| Label | Comptes actifs | Posts mûrs | % 10 k (attendu) | Indice | 10 derniers jours |
| --- | --- | --- | --- | --- | --- |
| weird_alpha | 65 (27 aussi en alpha_male, A/B P78) | 1 276 | 1,6 % (5,1 %) | × 0,32 | 3,4 %, en hausse |
| clean_study | 57 | 680 | 1,9 % (5,1 %) | × 0,38 | 1,3 % |
| beau_smart_girl | 64 | 1 377 | 2,0 % (4,8 %) | × 0,42 | 2,0 % |
| white_bg | 21 (palier 3) | 654 | 2,8 % (5,5 %) | × 0,50 | 4,1 % |
| Sagace | 22 | 400 | 2,5 % (4,6 %) | × 0,55 | 1,2 % |

**Au niveau ou au-dessus** (pour comparer) :
- psychologiefaits × 11,6 ; History × 8,4 ;
- psych_art × 3,0 ; highlevel_art × 2,9 ; psycho_alpha_male × 2,6 ;
- adhd × 2,2 ; art_analyse × 2,1 ; Dorian × 2,0 ; alpha_male × 1,9 ;
- smart_girl × 0,96 ; RH × 0,82 ; alpha_male_yellow × 0,78.

**Trop tôt pour juger** (lancés le 7/12 ou après, ou moins de 100 posts) :
- les labels Calyra : male_fit × 0,55, classic_female_fit × 0,54, faceless_female_fit × 0,93, clean_girl_run 0 sur 71, classic_girl_run 1 sur 96, manga_tok, debloat_food_girl, food_girl_carbs ;
- tous les podz Calyra ;
- raretheory (1 sur 56), noah_sophia (0 sur 58, mais vues médianes de 1 516), psychlab_sophia, corpse_sophia_art, et les podz du 14/12.

## Ce qui marche

- **Artura** : art_analyse et adhd font 16 à 18 % de posts à 10 k avec 92 à 97 % de comptes de moins de 14 jours. highlevel_art fait 20 %.
- **Sophia** : les labels « homme » ou neutres d'import dominent (psychologiefaits, History, psych_art, psycho_alpha_male, alpha_male).

## Ce qui ne marche pas

- Les podz d'originaux et de remakes lancés fin novembre sur des comptes modèles à peu de 10 k : dorian_art, scilla_art, ssazem, thinkuke_art, tracey, polytay.
- Ils ont quand même grandi par paliers (P86 : le palier se juge sur r, qui vaut 1 par construction).
- Fathomly ne remonte pas en 7 semaines.
- Côté Sophia femme, aucun label n'est au-dessus du niveau.

## À améliorer

1. **Fermer les 7 labels et déplacer leurs comptes** (Max décide, puis moteur et ops).
   - Destinations :
     - dorian_art, scilla_art, thinkuke_art → art_analyse ou adhd ;
     - tracey → art_analyse ou adhd pour Artura, faceless_female_fit pour Calyra ;
     - ssazem (homme) → psychologiefaits ou History ;
     - polytay (femme) → smart_girl ;
     - Fathomly → psych_art ou psychologiefaits.
   - Arrêter aussi les agents des podz concernés et leurs tâches planifiées.
   - Gain attendu, avec prudence :
     - ces 92 comptes font 0,8 % de posts à 10 k aujourd'hui ;
     - au taux de leurs destinations (16 à 60 %), même divisé par deux pour le changement de public, ce serait plusieurs dizaines de posts à 10 k par semaine en plus.
   - Comment on saura : `04_labels` et le calcul d'indice de ce rapport sur les comptes déplacés, 10 jours après.
2. **Fermer aux nouvelles recrues** weird_alpha, clean_study, beau_smart_girl, white_bg et Sagace (moteur, choix de label).
   - Revoir dans 10 jours.
   - weird_alpha : attendre d'abord le verdict de l'A/B avec alpha_male (P78).
3. **Les paliers de podz** doivent se juger sur la part de 10 k, pas sur r (rappel de P86). Sinon, des labels sans percée continuent de grandir : thinkuke_art est au palier 3 avec 1 % de posts à 10 k.

## Suivi des pistes précédentes

- P86 (paliers sur r) : toujours vrai. dorian_art (0 sur 115) et scilla_art (0 sur 104), déjà signalés le 6/12, n'ont toujours aucun post à 10 k.
- P101 (labels qui postent du faible) : thinkuke_art et Fathomly confirmés faibles.
