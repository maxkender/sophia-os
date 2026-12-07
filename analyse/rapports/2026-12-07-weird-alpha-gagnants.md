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
