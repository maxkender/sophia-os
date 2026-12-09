# BLEO · le flux tendu des posts chauds

Spec du 9/12/2026, décidée par Adrien. Pas encore implémentée.

Le principe : **la demande crée l'offre**. Un post qui démarre fort est repéré dès la nuit. Le tirage de 14 h le place dans les langues qui lui manquent, même là où sa traduction n'existe pas encore. Chaque créneau ainsi placé devient une commande, fabriquée l'après-midi et livrée avant minuit. Si elle n'est pas livrée, le système de remplacement qui existe déjà met un autre contenu sur le créneau : une promesse ratée ne coûte presque rien.

Origine : les messages d'Adrien du 9/12 (« un gagnant est une patate chaude, il faut le redistribuer sous 5 jours dans le plus de langues possible »), et la proposition « familles de labels » (Claude Doc du 9/12, étape 6 : « les commandes chaudes »).

## 1. Ce que disent les données

Toutes les mesures sont sur la base de l'OS, le 9/12, passages publiés hors rappels.

**Le signal existe dès 4 h du matin.** Le relevé des vues de 4 h tourne chaque nuit depuis le 2/11 (`passage_vues_jalons`, 57 441 relevés). Il voit les posts de la veille, âgés de quelques heures à un jour. Le relevé de 12 h du 9/12 était exceptionnel : rien ne repose dessus.

Sur les passages publiés avant le 29/11 (les vues finales sont acquises), selon les vues au relevé de 4 h :

| Âge au relevé | Vues au relevé | Passages | Finissent à 25 k | Finissent à 10 k | Part des 25 k repérés |
|---|---|---|---|---|---|
| moins de 12 h (médiane 8 h) | 5 000 ou plus | 663 | 48 % | 79 % | 71 % |
| moins de 12 h | 10 000 ou plus | 239 | 89 % | 100 % | 48 % |
| 12 à 24 h (médiane 16 h) | 5 000 ou plus | 856 | 34 % | 70 % | 96 % |
| 12 à 24 h | 10 000 ou plus | 378 | 73 % | 100 % | 90 % |

La règle retenue, **chaud = 5 000 vues avant 12 h, ou 10 000 vues entre 12 et 24 h** : 1 041 passages, dont 57 % finissent à 25 k et 87 % à 10 k ou plus ; elle repère 79 % des passages qui finiront à 25 k. Pour comparaison, 4,5 % des passages finissent à 25 k.

**Volume.** Sur les 21 derniers jours : 292 contenus chauds en texte + banque (14 par jour) et 53 en images finies, les livrés (2 à 3 par jour).

**Ce que vaut une langue neuve.** Les posts d'un contenu chaud dans une langue où il n'avait jamais été publié, dans les 7 jours :

| Format | Posts | Contenus | Finissent à 25 k | Finissent à 10 k | Vues médianes |
|---|---|---|---|---|---|
| Texte + banque, langue neuve | 2 001 | 366 | 16,6 % | 28,2 % | 4 024 |
| Texte + banque, langue déjà servie | 292 | 161 | 5,1 % | 11,3 % | 2 506 |
| Livré, langue neuve | 89 | 25 | 5,6 % | 13,5 % | 1 129 |
| Livré, langue déjà servie | 29 | 6 | 0 % | 0 % | 694 |

**Le compte qui a fait le post ne change rien.** Un chaud sur dix est sur un compte dont la médiane dépasse 36 400 vues : rapporté à cette médiane, il paraît moyen. Pourtant ses posts en langue neuve font aussi bien :

| Vues du post chaud ÷ médiane de son compte | Contenus | Posts en langue neuve | Finissent à 25 k | Finissent à 10 k |
|---|---|---|---|---|
| moins de 1 | 32 | 82 | 11,0 % | 28,0 % |
| 1 à 2 | 47 | 157 | 14,0 % | 19,1 % |
| 2 à 5 | 132 | 539 | 10,0 % | 17,8 % |
| 5 ou plus | 292 | 2 299 | 16,8 % | 28,4 % |

Le seuil en vues fait donc tout le travail. Diviser par la médiane du compte pénaliserait un chaud sur cinq (218 sur 1 041 sous 2), et en ferait même baisser la valeur d'un sur dix (100 sous 1).

Langue par langue, en texte + banque, la langue neuve fait 2,5 à 6 fois le taux de 25 k de la langue (sauf le japonais et le russe, à peine au-dessus) : néerlandais 38,5 % (11,5 % en moyenne dans la langue), arabe 35 % (13 %), serbe 34 % (11 %), polonais 27 % (6 %), hongrois 26,5 % (9 %), finnois 26 % (8 %) ; en bas, slovaque 4,3 % (0,7 %), slovène 3,4 % (0,7 %), estonien 1,5 % (0,5 %). Un deuxième post dans une langue déjà servie ne rapporte presque rien. Les livrés sont un petit échantillon, plus faible : à mesurer avant d'y investir (voir l'ordre en 4).

**L'urgence compte moins que la couverture.** Le taux de 25 k d'une langue neuve est plat sur les 10 premiers jours après la détection (16,5 %, 19,2 %, 15,0 %, 18,3 %, 16,9 %, 16,1 %, 12,6 %, 14,9 %, 14,1 %, 18,5 % du jour 0 au jour 9). Il baisse ensuite lentement (demi-vie d'environ 20 jours, mesurée pour 1045). Ce qui manque, c'est le nombre de langues :

| Format | Langues publiées à la détection | À J+3 | À J+10 | Langues du label |
|---|---|---|---|---|
| Texte + banque (352 contenus) | 5,0 | 6,2 | 10,0 | 24,5 |
| Livré (22 contenus) | 4,0 | 5,7 | 8,4 | 16,7 |

Un contenu chaud n'atteint que 40 % des langues de son label en 10 jours. Pourquoi : le tirage ne connaît un post que par son r, calculé à 72 h (maturité). Avant, la forme du contenu reste sa valeur par défaut, et la file à juger le traite comme les autres. D'où le pic de publication des langues neuves au jour 4 (478 posts, contre 153 à 213 les jours 0 à 3).

Pour les livrés, deux trous s'ajoutent : leurs decks existent dans 12,3 langues en moyenne mais ils ne sont publiés que dans 6,5 ; et 48 des 53 livrés chauds des 21 derniers jours manquent d'au moins une langue de leur podz (19,9 langues en moyenne).

## 2. Les quatre temps

| Heure (Paris) | Qui | Quoi |
|---|---|---|
| 4 h | relevé de nuit (existe) | Les vues de tous les posts récents |
| 5 h | nuit BLEO (`bleo_nuit`, à modifier) | Les posts chauds sont repérés ; leur contenu reçoit un r provisoire, sort de la file à juger et compte comme gagnant |
| 14 h | tirage (`bleo_tirage`, à modifier pour les livrés) | Les contenus chauds montent d'eux-mêmes (valeur³) dans les langues de leur label. Un livré chaud est aussi placé dans les langues de son podz où son deck manque : chaque créneau ainsi placé est une **promesse**, et devient une **commande ferme** |
| 14 h 30 à 22 h | agent des commandes (à créer) | Fabrique les langues des commandes fermes ; validation automatique en 1 h environ |
| 23 h, minuit | minuit (existe) | Le deck est prêt : le post part. Sinon `bleo_remplacants` met un autre contenu sur le créneau, et la commande reste ouverte comme commande de rattrapage |

## 3. Les pièces

### 3.1 Le signal chaud (nuit BLEO, 5 h)

Nouvelle table `bleo_chauds` : `passage_id` (clé), `contenu_id`, `detecte_le`, `vues`, `age_heures`, `r_provisoire`, `confirme` (null tant que le passage n'est pas mûr ; puis vrai s'il finit à 10 k ou plus).

Dans `bleo_nuit`, avant le calcul des formes (A5) :

1. **Repérage.** Pour chaque passage publié, hors rappel, pas encore mûr, dont les vues ont été relevées depuis 12 h ou moins : âge = `stats_maj_at` − `publie_at`. Chaud si âge < 12 h et vues ≥ 5 000, ou 12 h ≤ âge < 24 h et vues ≥ 10 000. Un passage repéré reste dans la table, avec son r provisoire, jusqu'à sa maturité.
2. **r provisoire** = 6 pour tout passage chaud (`flux_tendu.r_chaud`), quel que soit son compte : c'est le r médian qu'ont fini par avoir les passages chauds une fois mûrs (5,9). Pas de division par la médiane du compte, qui ne prédit rien ici (1).
3. **Forme (A5).** Le r provisoire d'un passage chaud compte comme un r tant que le passage n'est pas mûr ; à maturité, son vrai r le remplace. Les passages qui ne sont pas chauds ne comptent toujours qu'à maturité.
4. **État et verdict.** Le contenu d'un passage chaud passe `juge` (comme la sortie à 10 000 vues de la file à juger, A4) et compte comme `gagnant` au tirage (facteur 1 au lieu de `facteur_non_gagnant` 0,35) jusqu'au verdict de sa famille. Il compte aussi parmi les contenus « 10 k » pour la fatigue (`fatigue_post_10k`).

Exemple : un import (forme par défaut 2,0) dont un post a 6 000 vues à 8 h. Sa forme passe à (2 × 2 + 6) ÷ 3 = 3,3 ; avec l'exposant 3 du tirage, son poids est multiplié par 4,6 dans chaque langue où il n'a jamais été publié. Pour un livré (défaut 2,3) : forme 3,5, poids × 3,6. Si ce n'est pas assez pour qu'il soit tiré, on monte `r_chaud`.

Ce que ça donne sans rien d'autre : en texte + banque, le tirage de 14 h place le contenu dans les langues de son label dès le lendemain de sa détection, au lieu du jour 4. Pour les livrés, dans les langues où le deck existe déjà (12,3 langues en moyenne, 6,5 publiées).

Garde-fous inchangés : une famille par compte en 10 jours (6 pour les labels de podz), budget de la famille (20 % des créneaux du label sur 7 jours, au moins 2), même couverture, un compte par langue pour un contenu de podz. Si le budget de famille bride les chauds, on le relèvera pour eux seulement ; à décider sur la mesure.

### 3.2 Les promesses des livrés (tirage de 14 h)

Dans `bleo_tirage` (patch par `bleo_patcher`, comme 0998) : un contenu livré chaud devient candidat sur un compte de son label dans une langue L même sans deck dans L, si :

- L fait partie des langues de son podz (`pods.langues`) : on reste dans le palier, les traductions restent faites à la main par les règles du podz ;
- le podz est en flux tendu (`flux_tendu.promesses.podz`, vide = tous) ;
- le plafond du jour n'est pas atteint : `max_jour` langues promises en tout (départ 20), `max_par_contenu` par contenu (départ 6), les langues au meilleur taux de 25 k d'abord (1) ;
- la règle « un compte par langue » des contenus de podz est respectée.

Le créneau est écrit au plan avec la catégorie `promesse`. Après le tirage, chaque promesse devient une commande ferme dans `bleo_commandes_langue` : nouvelles colonnes `ferme` (booléen), `echeance` (le jour même, 22 h), `run_id`. Une commande de rattrapage déjà ouverte pour ce contenu est reprise : ses langues sont complétées et elle passe ferme.

### 3.3 L'agent des commandes (14 h 30 à 22 h)

Un agent dédié, réveillé à 14 h 35 puis toutes les deux heures jusqu'à 20 h 35. Il ne fait qu'une chose : fabriquer les langues des commandes fermes, pour tous les podz, dans une seule file (`bleo_commandes_fermes()` : échéance, puis score 1045).

Pour chaque commande :

1. Lire les règles du podz (son `AGENT.md` et sa fiche) : format, slide d'appli, polices, traduction.
2. Partir du deck livré dans la langue source, traduire à la main dans les langues de la commande, rendre.
3. Livrer en complément : `npm run livrer -- <id> --langues … --complement`. La validation automatique (toutes les 10 minutes, 1 h) rend le deck prêt avant minuit.

Accès : un jeton propre à l'agent, qui ne peut livrer que des compléments de langues, pour tous les podz (droit à ajouter au guichet). Le jeton ne s'écrit jamais dans un fichier, un commit ou un message (pods/TRANSFERT.md).

Les podz ne changent pas de routine : les commandes de rattrapage restent dans leur boîte, triées par 1045. Une commande ferme que l'agent n'a pas tenue y reste, en tête puisqu'elle est fraîche et grosse.

### 3.4 Minuit

Rien à construire. Un créneau `promesse` dont le deck n'est pas prêt n'est pas servable : `bleo_remplacants` (0643, 0989) le remplit. La commande perd `ferme` et reste ouverte comme commande de rattrapage. Le bilan compte la promesse comme ratée.

### 3.5 Les tribus (plus tard)

Un contenu chaud de texte + banque devient candidat sur les comptes des autres labels de sa tribu, seulement dans les langues que son label n'a pas (jamais dans une langue déjà servie : 5,1 % de 25 k), avec sa valeur × 0,8 (transfert mesuré entre labels : r × 0,82). Même appli obligatoire : le deck est cuisiné pour l'appli du compte. Il faut d'abord une table des tribus (label → tribu) ; premier découpage dans la proposition du 9/12 (5 tribus). Pour un livré, la même règle vaut dans les langues de son podz que son label n'a pas.

## 4. Dans quel ordre

1. **Le signal chaud (3.1).** Base seulement : `bleo_chauds`, un patch de `bleo_nuit`, le réglage. Aucun changement de tirage. Gain attendu en texte + banque : si un contenu chaud atteint 12 langues à J+3 au lieu de 6,2, cela fait environ 6 posts de plus par contenu, soit environ 85 créneaux par jour à environ 16 % de 25 k au lieu de 4,5 % : de l'ordre de +10 posts à 25 k par jour au plus. La mesure dira le vrai chiffre. Le signal teste aussi les livrés dans les langues où leur deck existe déjà, à plus grande échelle que les 89 posts d'aujourd'hui.
2. **Les promesses et l'agent des commandes (3.2, 3.3)**, si la mesure de l'étape 1 montre que les livrés chauds font au moins deux fois le taux de 25 k de la langue dans une langue neuve (sur 100 posts au moins). Sinon on n'y investit pas.
3. **Les tribus (3.5)**, une fois la liste des tribus tranchée par Max et Adrien.

## 5. Réglages

`reglages.bleo.flux_tendu`, ajouté éteint :

```json
{
  "actif": false,
  "chaud": { "age_h_1": 12, "vues_1": 5000, "age_h_2": 24, "vues_2": 10000 },
  "r_chaud": 6,
  "promesses": { "actif": false, "podz": [], "max_jour": 20, "max_par_contenu": 6, "echeance": "22:00" },
  "tribus": { "actif": false, "facteur": 0.8 }
}
```

## 6. La mesure

`bleo_flux_tendu_bilan(jour)`, lue par le rapport BLEO :

- **Signal** : chauds repérés par jour, et parmi ceux devenus mûrs, la part à 25 k et à 10 k (références : 57 % et 87 %).
- **Couverture** : langues publiées des contenus chauds à J+3 et J+10 (références : 6,2 et 10,0 en texte + banque ; 5,7 et 8,4 en livré).
- **Rendement** : taux de 25 k des posts de contenus chauds en langue neuve, par format (références : 16,6 % et 5,6 %), et taux de 25 k du tirage entier (il doit monter, pas seulement se déplacer).
- **Promesses** (étape 2) : placées, tenues (deck prêt à minuit), remplacées. Arrêt si moins de la moitié sont tenues sur 7 jours.

Retour arrière : `flux_tendu.actif = false`. Les r provisoires ne comptent plus dès la nuit suivante ; les vrais r ne sont jamais modifiés.
