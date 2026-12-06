# Analyse du 2026-12-06 : passer un posteur à 2 comptes, est-ce que ça coûte des vues au 1er ?

Données :
- **Base de l'OS**, relevé à jour (dernier à 02 h 01 UTC). 188 posts mûrs sans vues sur 21 247 en 30 jours (0,9 %).
- **Posts mûrs** (plus de 3 jours), sans les rappels J+7. Les vues sont celles relevées à J+2. Historique depuis le 22/07.
- **Requêtes** : `requetes/22_doublement_comptes.sql`.
- **Réserves** :
  - L'échantillon est petit : 48 doublements mesurables, dont 10 lancés le 30/11 qui n'ont que 5 à 7 posts mûrs.
  - Les posteurs doublés sont choisis parmi les bons. Le groupe témoin doit donc être choisi avec soin (voir la méthode).

## En bref

1. **Non, le 1er compte ne perd pas de vues quand le posteur prend un 2e compte.** C'est vrai une fois corrigé l'effet de sélection. L'effet mesuré est de **+2 %** sur les 14 jours qui suivent, avec un intervalle de confiance à 95 % de **−12 % à +19 %**. Sur les jours 14 à 28, il est de **+13 %** (IC de −4 % à +34 %). Une perte de plus de 12 % est donc peu probable.
2. **La baisse qu'on voit à l'œil est réelle, mais le 2e compte n'en est pas la cause.** Le 1er compte fait −21 % de vues médianes dans les 14 jours qui suivent. Mais depuis le 18/11, on propose le 2e compte aux comptes qui ont fait le plus de vues sur les 7 derniers jours. On les prend donc **en plein pic**, et un pic redescend toujours. Les comptes proposés au doublement sans l'avoir eu chutent autant, ou presque, et les deux groupes finissent au **même niveau** (1 186 contre 1 126 vues médianes pour la semaine du 19/11, 884 contre 884 pour celle du 26/11).
3. **Oui, doubler est rentable : c'est la meilleure façon d'ajouter un compte.** Le posteur est payé par compte, donc un 2e compte coûte autant qu'un compte de nouveau posteur. Sur ses 28 premiers jours, le 2e compte fait en moyenne **+24 % de vues** (296 k contre 238 k) et **+79 % en médiane** (239 k contre 134 k). Il a aussi plus de posts à 10 k (5,0 contre 3,6). Et il n'y a ni recrutement ni posteur qui lâche : 92 % des 2e comptes postent encore en semaine 4, contre 80 % des nouveaux posteurs.
4. **À surveiller : les doublements lancés le 30/11.** Leurs premiers jours sont à −15 % (7 sur 10 sous la prédiction). Ce n'est pas significatif : chaque compte n'a que 5 à 7 posts mûrs et l'intervalle va de −41 % à +27 %. À remesurer le 14/12.

## Chiffres clés

| | Valeur |
| --- | --- |
| Posteurs à 2 comptes (historique) | 84, toujours dans la même langue |
| Recréations (le 1er s'arrête au démarrage du 2e) : exclues | 24 |
| Doublements mesurables (le 1er continue, avec un historique avant) | 48 |
| Cadence du 1er compte avant puis après le doublement | 27-28 posts en 14 jours dans les deux cas : le posteur tient les deux |
| Le 1er et le 2e compte partagent un label (labels actuels) | 4 cas sur 51 |
| Contenus postés à la fois sur le 1er et le 2e compte | 0 % (novembre), 3 % (septembre-octobre) |
| **Effet sur le 1er compte, J0-14, corrigé** | **+2 %** (IC 95 % : −12 % à +19 %, n = 48) |
| Effet sur le 1er compte, J14-28, corrigé | +13 % (IC : −4 % à +34 %, n = 31) |
| Même comparaison sans correction (après contre pic) | −21 % (IC : −32 % à −7 %) |
| 2e compte contre nouveau posteur lancé à ±4 jours, 28 jours | 49,6 contre 42,9 posts ; 296 k contre 238 k vues en moyenne ; 239 k contre 134 k en médiane |
| Toujours actif à J+28 | posteurs doublés 92 % (n = 26) ; posteurs à un compte 78 % (n = 837) |

## Méthode, et pourquoi le chiffre brut trompe

**La sélection.** Depuis le 18/11 (migration 0761), la proposition de 2e compte du jeudi classe les comptes par vues médianes, puis par part de viraux, sur J-8 → J-2. Avant (offres du samedi, 31/10 et 07/11), les doublés étaient aussi de bons comptes. Résultat : la fenêtre « 14 jours avant » contient le pic qui a fait choisir le compte. Sur les comptes seuls, seule **la moitié à 80 %** d'un écart de vues sur 14 jours tient les 14 jours suivants (coefficient de 0,46 à 0,83 selon la date).

**Premier contrôle : les comptes proposés mais pas doublés.** Ils ont été choisis de la même façon (proposés le jeudi sans décision ou refusés, ou offre du samedi restée sans réponse).

| Semaine de l'offre | Doublés : pic → après | Témoins : pic → après | Doublés, après / avant la sélection (J-42 → J-14) | Témoins, idem |
| --- | --- | --- | --- | --- |
| jeudi 19/11 (8 contre 40) | 3 772 → 1 186 (−74 %) | 2 492 → 1 126 (−54 %) | −46 % (n = 5) | −50 % (n = 30) |
| jeudi 26/11 (7 contre 29) | 3 238 → 884 (−73 %) | 1 392 → 884 (−38 %) | −49 % (n = 2) | −64 % (n = 26) |
| samedi 07/11 (7 contre 19) | 5 016 → 1 492 (−76 %) | 3 910 → 1 309 (−66 %) | −10 % (n = 3) | +25 % (n = 7) |

Les doublés chutent plus, mais seulement parce qu'ils partaient de plus haut : ils retombent au niveau des témoins. Rapportés à leur niveau d'avant la sélection, les deux groupes font pareil. Ces groupes sont trop petits pour une preuve : c'est le contrôle suivant qui compte.

**Deuxième contrôle : un modèle sur tous les doublements.**
- À chaque date de démarrage d'un 2e compte, les témoins sont tous les comptes seuls (de 16 à 170 selon la date).
- Sur ces témoins, on ajuste les vues médianes « après » sur deux choses : le niveau de base (J-42 → J-14) et le pic (J-14 → J0).
- On regarde ensuite de combien le 1er compte doublé s'écarte de sa prédiction.

| Doublements | n | Effet moyen | IC 95 % | Sous la prédiction |
| --- | --- | --- | --- | --- |
| tous, J0-14 | 48 | +2 % | −12 % à +19 % | 23 sur 48 |
| septembre-octobre | 23 | +10 % | −9 % à +31 % | 8 sur 23 |
| 2 au 23/11 | 15 | +3 % | −20 % à +38 % | 8 sur 15 |
| 30/11 (pas encore mûrs) | 10 | −15 % | −41 % à +27 % | 7 sur 10 |
| tous, J14-28 | 31 | +13 % | −4 % à +34 % | 13 sur 31 |

**La rentabilité.** Selon `docs/qg-api.md`, le coût d'un posteur est son tarif de la semaine multiplié par le nombre de ses comptes qui ont publié. Le 2e compte coûte donc un compte entier, exactement comme un compte de nouveau posteur. On compare alors le 2e compte au 1er compte des nouveaux posteurs lancés à ±4 jours (26 2e comptes contre 261 nouveaux, lancés il y a plus de 31 jours) :
- vues médianes par post : +16 % sur J0-14 et +12 % sur J14-28 ;
- en septembre-octobre : +40 % et +27 % ;
- en novembre : à égalité (+2 % et −6 %).

Le gain vient surtout de la régularité (49,6 posts en 28 jours contre 42,9, et 92 % encore actifs en semaine 4 contre 80 %) et des viraux (5,0 posts à 10 k contre 3,6). On achète plus de vues d'un posteur qui a déjà fait ses preuves. Et on évite le coût du recrutement : HM, onboarding, et les 20 % de nouveaux qui lâchent avant la semaine 4.

## Ce qui marche

- **Le doublement tel qu'il est réglé** : même langue, mais un autre label et d'autres contenus (aucun contenu commun en novembre). Le 1er compte garde sa cadence et ses vues, et le 2e en ajoute autant qu'un nouveau posteur, voire plus.
- **Les posteurs doublés ne s'épuisent pas** : 91 % postent encore à J+21, contre 82 % des posteurs à un compte. Une partie vient de la sélection (on double les bons), mais il n'y a aucun signe de lassitude.

## Ce qui ne marche pas

- **Lire la chute du 1er compte comme un effet du doublement.** Le compte a été choisi sur un pic de 7 jours, donc il redescend de toute façon. Les comptes proposés mais pas doublés font la même chose.
- **Choisir sur 7 jours, c'est en partie choisir sur la chance** (piste). Un 7 jours chanceux pèse autant qu'un posteur régulier. Ça ne coûte pas de vues au 1er compte, mais on risque de passer à côté de posteurs réguliers qui feraient de meilleurs 2e comptes.

## Alertes

- **Les doublements du 30/11** (10 posteurs) : −15 % sur leurs premiers jours, non significatif. 19 autres 2e comptes ont été créés pour le jeudi 03/12. À remesurer le 14/12 avec `22` (1).

## À améliorer

| # | Action | Qui | Gain attendu | Comment on saura |
| --- | --- | --- | --- | --- |
| 1 | **Continuer et élargir le doublement** (plus d'offres acceptées par semaine, pays où c'est autorisé), en gardant un autre label et aucun contenu commun | ops (Weekly decisions, jeudi) | Chaque 2e compte apporte ≈ 300 k vues sur ses 28 premiers jours, soit environ +24 % par rapport à un compte de nouveau posteur au même coût, sans recrutement | `22` (2) chaque mois : 2e compte contre nouveaux, et `22` (1) : effet sur le 1er compte qui reste ≥ −10 % |
| 2 | **Ne pas juger un 1er compte doublé sur sa chute des 2 semaines suivantes** (Kill du samedi, classement) : comparer à son niveau d'avant la sélection (J-42 → J-14), pas à son pic | ops, moteur (classement) | Éviter de couper de bons comptes pour un retour à la normale | Nombre de 1ers comptes doublés coupés dans les 4 semaines |
| 3 | **Piste : classer les offres sur 28 jours au lieu de 7** (médiane et régularité des posts), pour choisir des posteurs réguliers plutôt que chanceux | ops / moteur (0761) | Non chiffré : ça demande de comparer les deux classements sur les prochaines offres | `22` (2) par mode de classement |
| 4 | Remesurer la cohorte du 30/11 et celle du 03/12 | analyste | Confirmer qu'il n'y a pas de perte (ou repérer un label choisi qui ne va pas) | `22` (1) le 14/12 et le 21/12 |

## Suivi des pistes précédentes

- P34 (21/10) notait « ~60 nouveaux comptes à ~55 % d'un compte établi ». C'est cohérent : un compte neuf démarre bas. Un 2e compte démarre plus haut qu'un nouveau posteur (+16 % en médiane sur J0-14).
- Nouvelle ligne P90 dans `SUIVI.md`.
