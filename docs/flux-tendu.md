# BLEO · le flux tendu des posts chauds

Spec du 9/12/2026, décidée par Adrien. **Étape 1 construite et allumée le 9/12 (migration 1046)**, sur go d'Adrien : appliquée à la main au plan du 10/12 le soir même (167 créneaux pour 65 contenus), puis à chaque tirage de 14 h. **Réservation par paliers (étape A du plan patate chaude) construite et allumée le 14/12 (1103)**, sur go d'Adrien ; premier plan servi : le 15/12 (3.1 bis, 3.5). **Passe des tribus (étape B) construite et allumée le 14/12 (1104, 1105)**, sur go d'Adrien, avec des langues à part pour la tribu (3.5). Le plan du 15/12 a été réservé à nouveau le 14/12 vers 16 h avec les paliers et les tribus : c'est le premier plan servi avec les deux. Les promesses (étape 2) ne sont pas encore construites.

Le principe : **la demande crée l'offre**. Un post qui démarre fort est repéré grâce au relevé de la nuit. Au tirage de 14 h, son contenu réserve des créneaux dans les langues qui lui manquent, avant la loterie ; plus tard (étape 2), même là où sa traduction n'existe pas encore. Chaque créneau ainsi placé devient une commande, fabriquée l'après-midi et livrée avant minuit. Si elle n'est pas livrée, le système de remplacement qui existe déjà met un autre contenu sur le créneau : une promesse ratée ne coûte presque rien.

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

Les règles essayées, sur les mêmes passages :

| Avant 12 h | Entre 12 et 24 h | Passages repérés | Finissent à 25 k | Finissent à 10 k | Part des 25 k repérés |
|---|---|---|---|---|---|
| 5 000 | 10 000 | 1 041 | 57 % | 87 % | 79 % |
| 6 000 | 12 000 | – | 69 % | 96 % | 75 % |
| **7 000** | **10 000** | **788** | **71 %** | **99 %** | **74 %** |
| 8 000 | 12 000 | – | 79 % | 100 % | 68 % |
| 10 000 | 15 000 | – | 90 % | 100 % | 60 % |

La règle retenue par Adrien, **chaud = 7 000 vues avant 12 h, ou 10 000 vues entre 12 et 24 h** : 71 % finissent à 25 k, 99 % à 10 k ou plus ; elle repère 74 % des passages qui finiront à 25 k. Pour comparaison, 4,5 % des passages finissent à 25 k.

**Volume.** Avec cette règle, sur les 21 derniers jours : environ 14 contenus chauds par jour en texte + banque, et 1 à 2 en images finies, les livrés. Sur les 10 jours avant le 9/12 : 220 contenus (186 texte + banque, 34 livrés), soit 15 à 20 par jour.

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

(Mesuré avec la première règle, 5 000 / 10 000.) Le seuil en vues fait donc tout le travail. Diviser par la médiane du compte pénaliserait un chaud sur cinq (218 sur 1 041 sous 2), et en ferait même baisser la valeur d'un sur dix (100 sous 1).

Langue par langue, en texte + banque, la langue neuve fait 2,5 à 6 fois le taux de 25 k de la langue (sauf le japonais et le russe, à peine au-dessus) : néerlandais 38,5 % (11,5 % en moyenne dans la langue), arabe 35 % (13 %), serbe 34 % (11 %), polonais 27 % (6 %), hongrois 26,5 % (9 %), finnois 26 % (8 %) ; en bas, slovaque 4,3 % (0,7 %), slovène 3,4 % (0,7 %), estonien 1,5 % (0,5 %). Un deuxième post dans une langue déjà servie ne rapporte presque rien. Avec la règle 7 000 / 10 000, sur les posts publiés dans les 10 jours après la détection (contenus détectés avant le 26/11) : langue neuve 19,1 % de 25 k (1 966 posts), langue déjà publiée 6,3 % (652 posts). Les livrés sont un petit échantillon, plus faible : à mesurer avant d'y investir (voir l'ordre en 4).

**L'urgence compte moins que la couverture.** Le taux de 25 k d'une langue neuve est plat sur les 10 premiers jours après la détection (16,5 %, 19,2 %, 15,0 %, 18,3 %, 16,9 %, 16,1 %, 12,6 %, 14,9 %, 14,1 %, 18,5 % du jour 0 au jour 9). Il baisse ensuite lentement (demi-vie d'environ 20 jours, mesurée pour 1045). Ce qui manque, c'est le nombre de langues :

| Format | Langues publiées à la détection | À J+3 | À J+10 | Langues du label |
|---|---|---|---|---|
| Texte + banque (352 contenus) | 5,0 | 6,2 | 10,0 | 24,5 |
| Livré (22 contenus) | 4,0 | 5,7 | 8,4 | 16,7 |

Un contenu chaud n'atteint que 40 % des langues de son label en 10 jours. Deux raisons :

- le tirage ne connaît un post que par son r, calculé à 72 h (maturité). Avant, la forme du contenu reste sa valeur par défaut, et la file à juger le traite comme les autres. D'où le pic de publication des langues neuves au jour 4 (478 posts, contre 153 à 213 les jours 0 à 3) ;
- même quand sa valeur monte, le tirage reste une loterie (poids = valeur³) entre environ 450 contenus par label sur 10 jours, pour environ 100 créneaux du label par jour, répartis sur 57 comptes et 24 langues. Un contenu chaud y gagne un ou deux créneaux par jour, rarement dans ses langues neuves. Monter son poids ne suffit pas : il faut lui réserver ses langues.

**Ce que coûtent les créneaux qu'il prend.** Sur les plans du 15/11 au 5/12, les créneaux de la file valeur à valeur basse (moins de 2,2) finissent rarement à 25 k : récolte (gagnant jamais publié dans la langue) 1,3 % (5 895 posts), gagnant déjà servi 0,7 % (1 072), non-gagnant 3,3 à 3,9 %. Au-dessus de 2,2 : 7 à 10 %.

Pour les livrés, deux trous s'ajoutent : leurs decks existent dans 12,3 langues en moyenne mais ils ne sont publiés que dans 6,5 ; et 48 des 53 livrés chauds des 21 derniers jours manquent d'au moins une langue de leur podz (19,9 langues en moyenne).

## 2. Les quatre temps

| Heure (Paris) | Qui | Quoi |
|---|---|---|
| 4 h | relevé de nuit (existe) | Les vues de tous les posts récents |
| 14 h | `bleo_tirage_cron` (1046) | 1. **Repérage** des posts chauds dans les relevés des 30 dernières heures. 2. Le tirage, inchangé. 3. **Réservation** : dans le plan qui vient d'être tiré, chaque contenu chaud prend des créneaux dans les langues neuves de son label. (Étape 2 : un livré chaud sera aussi placé dans les langues de son podz où son deck manque ; chaque créneau ainsi placé sera une **promesse**, et deviendra une **commande ferme**.) |
| 14 h 30 à 22 h | agent des commandes (à créer) | Fabrique les langues des commandes fermes ; validation automatique en 1 h environ |
| 23 h, minuit | minuit (existe) | Le deck est prêt : le post part. Sinon `bleo_remplacants` met un autre contenu sur le créneau, et la commande reste ouverte comme commande de rattrapage |

## 3. Les pièces

### 3.1 Le signal chaud et la réservation (étape 1, construite : 1046)

Tout se passe dans `bleo_tirage_cron`, à 14 h. Le repérage pourrait tourner dès 5 h, mais rien ne s'en sert avant le tirage : il lit le relevé de 4 h, juste avant que le tirage en ait besoin. Le tirage lui-même (`bleo_tirage`) n'est pas touché.

**1. Repérage** (`bleo_chauds_reperer`, avant le tirage). Un passage publié, hors rappel, est chaud si un relevé des 30 dernières heures (`passage_vues_jalons`) lui donne 7 000 vues ou plus avant 12 h d'âge (âge = relevé − `publie_at`), ou 10 000 ou plus entre 12 et 24 h. Son contenu entre dans la table `bleo_chauds` : une ligne par contenu (`premier_releve` : le relevé qui l'a repéré, gardé ; `dernier_releve` : le dernier relevé chaud ; vues, âge, livré ou non, label, langues publiées à la détection). Pas de r provisoire ni de division par la médiane du compte (1) : la règle en vues suffit à dire « chaud », et c'est la réservation qui agit.

**2. Réservation** (`bleo_chauds_reserver`, juste après le tirage, dans le plan du lendemain). Pour chaque contenu chaud repéré depuis moins de 10 jours (`fenetre_jours`), du plus vu au moins vu :

- **ses langues neuves** : les langues des comptes actifs de son label où il n'a jamais eu de passage (assigné, validé ou publié, rappels exclus) et où le plan ne le met pas déjà ; les langues au meilleur taux de 25 k (45 derniers jours) d'abord ;
- **au plus 5 langues neuves par contenu et par jour** (`langues_par_jour`), en comptant celles que la loterie lui a déjà données dans ce plan ;
- dans chaque langue, il prend **le créneau de la file valeur au plus faible `valeur_tirage`** d'un compte de son label dans cette langue ;
- jamais à la place d'un test (file à juger), d'un rappel, ou d'un autre chaud placé dans une langue neuve pour lui. Un chaud que la loterie a mis dans une langue déjà publiée peut céder sa place (6,3 % de 25 k contre 19,1 %) ;
- mêmes règles d'éligibilité que le vivier du tirage (`bleo_chaud_servable` : appli, UGC, pertinence, decks ; un livré seulement dans les langues où son deck est prêt) ; jamais deux fois le même contenu sur un compte ; pas la même accroche (thème) sur le compte à moins de 10 jours (6 pour les labels de podz), ni ailleurs dans son plan ;
- **au plus 25 % des créneaux du label dans le plan** (`part_label_max`) pris par des chauds.

Le créneau garde `file_bleo = valeur`, prend `categorie = recolte` et la valeur du chaud dans cette langue. Chaque réservation est tracée dans `bleo_chauds_places` (créneau, contenu remplacé, sa valeur). À minuit, rien ne change : si le contenu n'est pas servable, `bleo_remplacants` remplit le créneau comme pour tout créneau du plan.

Pas vérifiés à la réservation : le budget de la famille (20 % des créneaux du label sur 7 jours), remplacé par le plafond de 25 % du label ; la même couverture, rare hors de la même accroche ; la règle « un compte par langue » des contenus de podz, tenue d'elle-même (une seule place par langue et par contenu).

**3. Protégé.** Le repérage et la réservation tournent chacun dans un bloc à part : une erreur n'arrête jamais le tirage, et une réservation ratée laisse le plan du tirage intact. Les deux résultats sont écrits dans `bleo_runs.resume` (`chauds`, `reservation`).

**Essai à blanc sur le plan du 10/12** (tiré le 9/12 à 14 h, 1 772 créneaux), avec les 220 chauds des 10 derniers jours : 166 créneaux réservés pour 64 contenus, dans 32 langues. Créneaux pris : 118 récoltes et 28 gagnants déjà servis, à valeur basse (médiane 1,69), 15 chauds dans une langue déjà publiée, 8 non-gagnants. Le plafond de 25 % du label a joué 41 fois (alpha_male 38 créneaux, smart_girl 31). Sur 2 321 couples (chaud, langue neuve), 998 n'avaient aucun créneau de leur label dans cette langue au plan du lendemain : la réservation ne crée pas de créneaux, elle prend ceux qui existent.

### 3.1 bis La réservation par paliers (étape A du plan patate chaude, construite : 1103)

Mesuré sur les 255 posts réservés publiés les 10 et 11/12 : tout dépend de la patate. Fraîche (servie 1 ou 2 jours après le repérage) et déjà à 25 k au repérage : 39 % de 25 k ; fraîche à 10–25 k : 14 % ; plus vieille à 25 k : 15 % ; plus vieille à 10–25 k : 3,8 % ; sous 10 k : 0 sur 41. Et le créneau pris coûte de plus en plus (valeur médiane 1,72 au plan du 10/12, 2,83 au plan du 14/12). La règle simple ne regarde ni l'un ni l'autre.

`bleo_chauds_reserver_paliers`, même moment, même plan, label de la patate seulement :

- **Palier** (`bleo_chauds_palier`, d'après `bleo_chauds.vues` et les jours entre le repérage et le jour du plan) : A (≤ 2 jours et ≥ 25 k) 39 %, jusqu'à 10 langues neuves par jour ; B (≤ 2 jours à 10–25 k, ou plus vieille à ≥ 25 k) 15 %, 5 langues ; C (le reste) 4 %, 2 langues ; sous 10 k au repérage : exclue (toujours repérée, pour le suivi).
- **Chance de la patate** = taux du palier, × 0,5 dans une langue où le taux de 25 k de l'OS est sous 3,5 %.
- **Chance du créneau** = barème de sa valeur (`bleo_chauds_bareme`) : < 1 : 0,5 % ; 1–2 : 1,3 % ; 2–2,5 : 3,5 % ; 2,5–3 : 5,0 % ; 3–4 : 9,2 % ; ≥ 4 : 14,7 %.
- **Placement par gain décroissant** (chance de la patate − chance du créneau), tant que le gain dépasse 2 points, dans les plafonds : langues du palier (celles que la loterie lui a déjà données comprises), 25 % des créneaux du label, une place par langue et par patate. Une A passe avant une B, et prend d'abord les créneaux les plus faibles. Tout le reste est la règle simple (créneaux possibles, éligibilité, accroche, protégés).
- Chaque place garde `regle`, `palier`, `chance` et `chance_creneau` dans `bleo_chauds_places`.

`bleo_chauds_reserver` choisit la règle d'après `reservation.regle` (« simple » ou « paliers »). À blanc sur un plan déjà réservé, la règle des paliers relit le plan tel que le tirage l'a laissé : les deux règles se comparent sur le même plan.

**À blanc sur le plan du 15/12** (déjà réservé par la règle simple), avec le modèle (taux des paliers, barème) :

| | Règle simple (servie) | Paliers |
|---|---|---|
| Créneaux réservés | 193 (69 contenus) | 135 (42 contenus) |
| dont A / B / C / exclues | 29 / 124 / 23 / 17 | 53 / 77 / 5 / 0 |
| Valeur remplacée médiane | 2,86 | 1,96 |
| 25 k attendus des patates | 25,9 | 28,1 |
| 25 k attendus des créneaux pris | 14,1 | 6,8 |
| Gain attendu | +11,8 | +21,2 |
| Créneaux pris à perte ou sous la marge | 89 | 0 |

Moins de créneaux, plus de 25 k : environ +9 par jour, dans la fourchette du plan (+5 à +10). Le plafond de 25 % du label ne joue presque plus (1 label, contre 109 fois pour la règle simple).

### 3.2 Les promesses des livrés (tirage de 14 h)

Dans `bleo_chauds_reserver` : un contenu livré chaud peut aussi réserver un créneau d'un compte de son label dans une langue L même sans deck dans L, si :

- L fait partie des langues de son podz (`pods.langues`) : on reste dans le palier, les traductions restent faites à la main par les règles du podz ;
- le podz est en flux tendu (`flux_tendu.promesses.podz`, vide = tous) ;
- le plafond du jour n'est pas atteint : `max_jour` langues promises en tout (départ 20), `max_par_contenu` par contenu (départ 6), les langues au meilleur taux de 25 k d'abord (1) ;
- la règle « un compte par langue » des contenus de podz est respectée.

Le créneau est marqué promesse dans `bleo_chauds_places`. Après le tirage, chaque promesse devient une commande ferme dans `bleo_commandes_langue` : nouvelles colonnes `ferme` (booléen), `echeance` (le jour même, 22 h), `run_id`. Une commande de rattrapage déjà ouverte pour ce contenu est reprise : ses langues sont complétées et elle passe ferme.

### 3.3 L'agent des commandes (14 h 30 à 22 h)

Un agent dédié, réveillé à 14 h 35 puis toutes les deux heures jusqu'à 20 h 35. Il ne fait qu'une chose : fabriquer les langues des commandes fermes, pour tous les podz, dans une seule file (`bleo_commandes_fermes()` : échéance, puis score 1045).

Pour chaque commande :

1. Lire les règles du podz (son `AGENT.md` et sa fiche) : format, slide d'appli, polices, traduction.
2. Partir du deck livré dans la langue source, traduire à la main dans les langues de la commande, rendre.
3. Livrer en complément : `npm run livrer -- <id> --langues … --complement`. La validation automatique (toutes les 10 minutes, 1 h) rend le deck prêt avant minuit.

Accès : un jeton propre à l'agent, qui ne peut livrer que des compléments de langues, pour tous les podz (droit à ajouter au guichet). Le jeton ne s'écrit jamais dans un fichier, un commit ou un message (pods/TRANSFERT.md).

Les podz ne changent pas de routine : les commandes de rattrapage restent dans leur boîte, triées par 1045. Une commande ferme que l'agent n'a pas tenue y reste, en tête puisqu'elle est fraîche et grosse.

### 3.4 Minuit

Rien à construire. Un créneau promis dont le deck n'est pas prêt n'est pas servable : `bleo_remplacants` (0643, 0989) le remplit. La commande perd `ferme` et reste ouverte comme commande de rattrapage. Le bilan compte la promesse comme ratée.

### 3.5 Les tribus (étape B du plan patate chaude, construite et allumée : 1104, 1105)

Une patate de texte + banque part aussi sur les comptes des autres labels de sa tribu, dans les langues neuves pour elle (jamais dans une langue déjà servie : 5,1 % de 25 k). Elle garde l'appli du compte qui la poste : le deck est cuisiné pour cette appli. Une tribu peut être cross-app (1100, décision d'Adrien du 14/12) : le contenu doit alors être éligible pour l'appli du receveur. Les livrés restent dans leur label jusqu'à la porte des livrés.

**Les données et la page (1098, 14/12).** Page `/admin/bleo/tribus` (admin) :
- `bleo_tribus` : nom, appli (vide = cross-app, 1100 ; avec une appli, seuls les labels qui la servent entrent), emoji (1099), `active` (une tribu non active n'est pas lue). La coupe proposée du 14/12 a été retirée (1100) : Adrien fait les tribus à la main. Ses six tribus sont actives depuis le 14/12 : alpha, female_gym, girly, male_gym, psycologie, white_bg.
- `bleo_tribu_labels` : un label dans une seule tribu ; `envoie` (ses patates partent vers la tribu) et `recoit` (ses comptes postent celles de la tribu). `recoit` vide = automatique : un label 100 % podz (`labels_100_podz`) ne reçoit pas, ses comptes jugent son podz (règle d'Adrien, 14/12).
- `bleo_label_fermetures` : un sens fermé, tribu ou pas. (source, receveur) = les comptes du receveur ne postent jamais les contenus de la source ; l'autre sens reste ouvert.

**La passe de la tribu (1104).** Règle d'Adrien (14/12) : les posteurs du label passent avant la tribu. `bleo_chauds_reserver_paliers` fait donc deux passes, juste après le tirage de 14 h :
1. Passe du label (cercle 1) : la règle des paliers (3.1 bis), inchangée.
2. Passe de la tribu (cercle 2), sur ce que la passe 1 a laissé : les couples (patate, langue) qu'elle n'a pas placés, sur les créneaux encore libres. Avec un seul calcul par gain, une A de la tribu (39 % × 0,5 ≈ 20 %) passerait devant une B du label (15 %).

La passe 2 suit le même calcul : chance = taux du palier × facteur de la tribu (0,5 : 9,2 % de 25 k contre 19,5 % dans le label dans l'historique) × facteur de la langue ; gain = chance − barème du créneau, pris tant qu'il dépasse 2 points. Elle ne prend que :
- les patates A, B, C d'un label d'une tribu active qui envoie, en texte + banque ;
- les créneaux de file valeur d'un autre label de la même tribu qui reçoit ;
- sans sens fermé (source = label de la patate, receveur = label du créneau) ;
- dans une tribu limitée à une appli, les créneaux de cette appli ; dans une tribu cross-app, si l'appli du créneau n'est pas une appli du label d'origine, le contenu doit y être éligible (`contenu_pertinences.eligible`), en plus de `bleo_chaud_servable`.

Plafonds : 25 % des créneaux du label receveur, toutes origines confondues, et un créneau par langue et par patate, partagés avec la passe 1. Les langues du palier (A 10, B 5, C 2 par jour) sont à part pour la tribu depuis 1105 (`tribus.langues_a_part`, choix d'Adrien du 14/12) : une B peut aller dans 5 langues neuves par son label et 5 par sa tribu le même jour. Le label ne perd rien : sa passe ne change pas, et la tribu ne prend que ce qu'il a laissé. Avec `langues_a_part = false`, le plafond est partagé (1104). Un compte reçoit au plus une patate d'un autre label par jour (`max_par_compte`). Le reste comme la passe 1 : jamais deux fois le même contenu sur un compte, pas la même accroche dans le plan du compte ni à moins de `meme_famille_jours`.

Chaque place de la passe 2 est notée dans `bleo_chauds_places` avec `cercle = 2`, `label_receveur_id` et `tribu_id` ; les réservations d'avant sont au cercle 1, avec leur label receveur repris du plan. `bleo_chauds_reserver_paliers(run, appliquer, tribus)` : `tribus` vide suit le réglage, `true` force la passe 2 à blanc.

À blanc sur le plan du 15/12 (14/12, tirage de 14 h, règle des paliers, six tribus d'Adrien actives) :

| | Places | Contenus | 25 k attendus | Créneaux pris | Gain |
|---|---|---|---|---|---|
| Passe du label seule | 135 | 42 | 28,1 | 6,8 | +21,2 |
| + passe de la tribu, langues partagées (1104) | +32 | 11 | +2,5 | +0,6 | +1,9 |
| + passe de la tribu, langues à part (1105, allumée) | +70 | 19 | +5,0 | +1,2 | +3,9 |

Avec les langues partagées, 156 des 208 couples (patate, langue) que la tribu pouvait prendre au-dessus de la marge butaient sur le plafond de langues du palier : la passe du label avait déjà pris les 5 langues de la plupart des B. D'où les langues à part. 16 butent sur un label receveur à 25 % (psychologiefaits et psych_art se prennent leurs propres patates ; weird_alpha est plein). Paires principales : psycho_alpha_male vers alpha_male_yellow (11) et alpha_male (7), classic_female_fit vers faceless_female_fit (4). La tribu white_bg ne fait rien : tous ses labels sont 100 % podz, et ses patates sont des livrés.

**Allumée le 14/12 vers 16 h** (go d'Adrien) : `tribus.actif = true`, `langues_a_part = true`. Le plan du 15/12, réservé à 14 h avec la règle simple (193 créneaux), a été refait à la main avant minuit : chaque créneau a repris son contenu, sa valeur et sa catégorie d'origine (sa relâche, perdue, est vide), puis la réservation paliers + tribus a tourné : 205 créneaux, 135 du label et 70 de la tribu (alpha 49, girly 12, female_gym 4, male_gym 3, psycologie 2), 33,1 posts à 25 k attendus contre 8 pour les créneaux pris. Les 193 réservations annulées sont gardées dans `bleo_runs.resume.reservation_refaite`. Garde-fous vérifiés sur le plan réel : aucun compte à deux patates d'un autre label, aucun label au-delà de 25 %, rien vers un label 100 % podz, aucun livré en tribu, aucune langue déjà servie.

### 3.6 Les livrés A dans leur tribu et l'agent des tribus (étape E du plan patate chaude : 1139, 1140, allumée le 18/12)

**Décision d'Adrien (18/12).** Un livré A part aussi chez les autres labels de sa tribu, podz compris, sans attendre la porte des livrés. Un agent dédié fabrique les langues qui lui manquent entre 14 h 35 et 22 h. Ses règles :
- palier A seulement : les livrés B et C ont fait 0 post à 25 k sur 20 mûrs ; s'y ajoute le palier A15 de 1140 (plus bas) ;
- toujours dans la tribu ;
- au plus 20 commandes par jour pour l'agent ;
- un deck part tel quel sur un compte d'une autre appli, avec la slide d'appli de son podz d'origine (« pas grave »).

Pourquoi : 21 livrés ont passé 25 000 vues en 14 jours, environ 1,5 par jour, et c'est leur label qui les bloque, pas leurs decks. Par exemple :
- victoire_sophia (4 comptes) publie ses patates dans 3 langues pour 7 decks prêts ;
- kai_calyra (1 compte) dans 1,5 langue pour 7 decks ;
- built-run (2 comptes) dans 1 langue pour 10 decks.

Les posts de pagine_sophia sur ses patates font 26 % de 25 k (28 sur 106).

**La passe 3 (cercle 3), dans `bleo_chauds_reserver_paliers`.** Elle tourne après les passes du label et de la tribu, sur ce qu'elles ont laissé. Elle prend :
- les livrés d'un palier du réglage (`paliers`, A) d'un label qui envoie ;
- les créneaux de file valeur d'un autre label de la même tribu. `recoit` vide vaut oui pour cette passe, labels 100 % podz compris ; `recoit = false` ferme toujours. Les créneaux « juger » d'un podz restent à son podz.

Elle garde les plafonds et garde-fous des passes 1 et 2 :
- 25 % des créneaux du label receveur, toutes passes comprises ;
- une patate d'un autre label par compte et par jour, passe 2 comprise ;
- un créneau par langue et par patate ;
- les langues du palier, à part (A : 10) ;
- jamais une langue déjà servie ;
- pas la même accroche ;
- jamais un contenu déjà passé sur le compte ;
- les sens fermés.

L'appli du compte n'entre pas en compte ; l'UGC, oui.

Le calcul est celui de la passe 2 : chance = taux du palier × `facteur` (0,5) × facteur de la langue, prise si elle dépasse le barème du créneau de la marge.

Pour chaque (livré, compte, langue), `bleo_livre_tribu_deck` répond l'une de ces trois valeurs :
- **pret** : un deck existe dans la langue (le deck d'origine, ou celui de l'appli du compte) ;
- **a_fabriquer** : pas de deck, mais l'atelier du podz d'origine produit la langue (`pods.langues_pretes`, via `bleo_livre_langue_atelier`) ;
- **rien** : ni l'un ni l'autre ; le couple est compté (`couples_sans_deck_ni_atelier`) et laissé.

L'ordre est celui du gain seul (chance moins barème du créneau), comme aux passes 1 et 2 : depuis 1140, un deck prêt ne passe plus avant une commande (décision d'Adrien du 18/12 : « classer uniquement par gain »). Seule exception : un vrai A passe toujours avant un A15. Au-delà de `max_commandes_jour`, une commande n'est pas prise (`commandes_au_max`). Chaque place est notée dans `bleo_chauds_places` avec `cercle = 3`. Le bilan (`bleo_chauds_bilan_paliers`) la range déjà par cercle et par paire.

**Le palier A15, pour les podz seulement (1140).** Décision d'Adrien du 18/12 : un podz perce plus difficilement qu'un label classique, mais un livré qui perce rapporte beaucoup plus. Dans cette passe seulement (les livrés sont tous des podz), un livré de palier B frais (2 jours au plus) entre 15 000 et 25 000 vues part aussi dans sa tribu :
- son taux est de 0,10, environ quatre fois plus bas que celui d'un vrai A (0,39), comme dans la mesure du 18/12 : sur les reposts dans les 7 jours, 3,9 % de 25 k pour un livré entre 15 et 25 k (5 sur 129), contre 15,5 % au-dessus de 25 k (28 sur 181), et 1,9 % en moyenne ;
- 5 langues au plus ;
- il ne prend donc que les créneaux qui rapportent le moins, la moitié la plus faible du barème ;
- un vrai A gagne toujours une place disputée ;
- sa place est notée `palier = 'A15'`, qui a sa ligne à part dans le bilan.

Au bout de 7 jours (vers le 26/12), on mesure son vrai taux et on l'ajuste, ou on remonte le seuil à 25 k (`a15.actif = false`).

**Les commandes (`bleo_commandes_tribu`).** Une ligne par créneau à fabriquer, avec :
- le podz d'origine ;
- la langue de son atelier, et celle du compte receveur ;
- les labels d'origine et receveur, et la tribu ;
- l'échéance : 22 h (`echeance`), la veille du jour du plan.

Les statuts : `a_faire`, `livree`, `ratee` et `annulee`. `bleo_commandes_tribu_maj` passe une commande à `livree` dès que le deck sert dans la langue (`bleo_deck_sert`). Le cron `bleo-commandes-tribu` passe à `ratee`, à 23 h 50, celles qui n'ont pas été livrées.

**L'agent des tribus** (`pods/tribus/AGENT.md`). Il se réveille à 14 h 35, 16 h 35, 18 h 35 et 20 h 35. À chaque passage :
- il lit sa boîte (`node pods/tribus/boite.mjs`, action `boite_tribus`, `bleo_commandes_tribu_boite`), qui donne par livré le podz, le dossier de l'atelier, l'id du post, les langues et l'échéance ;
- dans l'atelier du podz d'origine, il traduit les langues commandées de `posts/<id>.json` à la main, selon les règles de ce podz ;
- il livre en complément (`npm run livrer -- <id> --langues … --complement`). La validation automatique (1 h) rend le deck prêt avant minuit.

Son accès est un jeton à part, dont l'empreinte est dans `reglages.agent_tribus.jeton_hash`, posée à l'allumage. Au guichet `pods` (`pods/agent_tribus.ts`), il ne peut que :
- lire les langues d'un podz, sans rien déclarer ;
- lire sa boîte ;
- déposer un complément d'un post validé, dans les seules langues d'une commande ouverte de ce podz pour ce contenu.

Tout le reste lui répond 401 ou 403.

**Minuit.** Pour un créneau du plan placé au cercle 3, un deck prêt dans la langue part. Ce peut être celui de l'appli du compte, ou à défaut le deck d'origine (`decksAssignation.sophia`), tel quel. Le passage garde l'appli du créneau (`assignation_contenu.ts`, `LignePlanBleo.livreTribu`). Sans deck, le créneau va au remplaçant, comme une promesse non tenue (3.4).

**À blanc le 18/12** (plan du 18/12, run 5e2b33f2, 1139 appliquée et éteinte). Avec le réglage éteint, les passes 1 et 2 sortent exactement les mêmes chiffres qu'avant 1139 : 133 places pour le label (+21,5) et 61 pour la tribu (+5,8), avec les mêmes paires.

Pour tester la passe 3, sept podz ont été rangés dans des tribus provisoires, dans une transaction annulée :
- pagine et victoire dans girly ;
- mentalmaxxing dans psycologie ;
- highlevel dans alpha ;
- kai et built-run dans male_gym ;
- inkform dans female_gym.

Résultat :

| | Places | Livrés | 25 k attendus | Créneaux pris | Gain |
|---|---|---|---|---|---|
| Passe 3 (livrés A de la tribu) | +18 | 5 | +2,8 | 0,6 | +2,2 |

Sur ces 18 places, 17 ont déjà un deck dans la langue et 1 seule devient une commande. Les paires :
- victoire_sophia vers smart_girl (8), vers beau_smart_girl (2) et vers pagine_sophia (1) ;
- built-run vers male_fit (5) et vers looksmaxxing_man (1) ;
- highlevel_art vers weird_alpha (1, la commande).

Ce qui limite :
- les langues : 69 couples (livré, langue) au-dessus de la marge n'ont ni deck ni atelier qui produise la langue, contre 24 qui en ont un ;
- les plafonds, peu : un compte a déjà reçu sa patate d'un autre label, un label receveur est à 25 %.

Appliquée dans la même transaction annulée, la réservation écrit ses commandes : 2 lignes, un livré dans la boîte (highlevel hl-065, ro et tr, 2 comptes), avec l'id du post retrouvé. La fermeture tourne sans erreur.

**Réglage** `flux_tendu.reservation.tribus.livres`, **éteint** :
```json
{ "actif": false, "paliers": ["A"], "facteur": 0.5, "max_commandes_jour": 20, "echeance": "22:00" }
```

`bleo_chauds_reserver_paliers(run, false, true)` force à blanc les passes 2 et 3. Pour allumer, il faut :
1. qu'Adrien range les podz dans les tribus (page Tribus). Aujourd'hui, seul dorian est dans une tribu (white_bg) ;
2. poser l'empreinte du jeton de l'agent ;
3. ouvrir la session de l'agent avec son jeton, et ses quatre réveils ;
4. passer `livres.actif = true`, effet au tirage suivant.

## 4. Dans quel ordre

1. **Le repérage et la réservation (3.1). Construits le 9/12 (1046)** : base seulement, le tirage n'est pas touché. Allumés le 9/12 au soir (`reservation.actif = true`), sur go d'Adrien ; premier plan servi : le 10/12. Gain attendu : environ 166 créneaux le premier jour (les chauds des 10 derniers jours d'un coup), puis sans doute 100 à 150 par jour. Chacun passe d'environ 1,3 % de 25 k (le créneau pris) à 16 à 19 % (une langue neuve d'un chaud) : de l'ordre de +20 posts à 25 k par jour, si le taux des langues neuves tient quand on les sert plus tôt et en plus grand nombre, sur des comptes que la loterie n'aurait pas choisis. La mesure dira le vrai chiffre. La réservation teste aussi les livrés dans les langues où leur deck existe déjà, à plus grande échelle que les 89 posts d'aujourd'hui.
1 bis. **La réservation par paliers (3.1 bis). Construite et allumée le 14/12 (1103)**, sur go d'Adrien (`reservation.regle = "paliers"`) ; premier plan servi : le 15/12, dont la réservation a été refaite le 14/12 vers 16 h (3.5). Mesurée le 14/12 : les patates réservées font 13,3 % de 25 k, mais 39 % pour une A et 0 % sous 10 k ; à blanc sur le plan du 15/12, environ +9 posts à 25 k par jour attendus de plus que la règle simple, avec 58 créneaux de moins.
2. **Les promesses et l'agent des commandes (3.2, 3.3).** Ils servent à fabriquer, dans l'après-midi, les langues qu'un livré chaud n'a pas encore. Ça ne vaut le coup que si un livré chaud rapporte vraiment dans une langue neuve. Le test : après l'étape 1, sur au moins 100 posts de livrés chauds dans une langue neuve, il faut au moins deux fois plus de 25 k que la moyenne de la langue (aujourd'hui 5,6 % sur 89 posts, à peine au-dessus). Sinon on n'y investit pas.
3. **Les tribus (3.5). Construites et allumées le 14/12 (1104, 1105)**, sur go d'Adrien, avec des langues à part pour la tribu ; six tribus actives, faites par Adrien. Premier plan servi : le 15/12 (réservation refaite le 14/12 vers 16 h) : +70 créneaux, environ +4 posts à 25 k par jour attendus.
4. **Les livrés A dans leur tribu et l'agent des tribus (3.6). Construits le 18/12 (1139), classés par gain avec le palier A15 (1140), allumés le 18/12 au soir** sur go d'Adrien, une fois les podz rangés dans leurs tribus (pages, dark et yt_videos activées le 18/12). Décision d'Adrien du 18/12, à la place des promesses (2) pour les livrés A. À blanc sur le plan du 19/12 : 4 places (2 A de victoire_sophia chez pagine_sophia, 2 A15 de noah_sophia chez Dorian et thinkuke_art), decks prêts, aucune commande. Premier plan servi : le 19/12, dont la réservation a été refaite le 18/12 vers 16 h 30 sur go d'Adrien (191 places : les 187 d'avant, plus ces 4 ; trace dans `bleo_runs.resume.reservation_refaite`). Gain attendu : environ 10 créneaux par jour et +1 à +3 posts à 25 k, à mesurer par paire.

## 5. Réglages

`reglages.bleo.flux_tendu`, ajouté par 1046 avec la réservation éteinte, allumée le 9/12 au soir (`actif: true`) :

```json
{
  "chaud": { "age_h_1": 12, "vues_1": 7000, "age_h_2": 24, "vues_2": 10000, "releves_heures": 30 },
  "reservation": { "actif": false, "fenetre_jours": 10, "langues_par_jour": 5, "part_label_max": 0.25 }
}
```

Ajouté par 1103 dans `reservation`, sans toucher aux clés existantes (`bleo_chauds_regle()` les relit avec les valeurs de départ) :

```json
{
  "regle": "simple",
  "vues_min": 10000, "vues_fort": 25000, "jours_frais": 2, "marge": 0.02,
  "langue_faible": { "seuil": 0.035, "facteur": 0.5 },
  "paliers": { "A": { "taux": 0.39, "langues": 10 }, "B": { "taux": 0.15, "langues": 5 }, "C": { "taux": 0.04, "langues": 2 } },
  "bareme": [ { "jusqua": 1, "taux": 0.005 }, { "jusqua": 2, "taux": 0.013 }, { "jusqua": 2.5, "taux": 0.035 },
              { "jusqua": 3, "taux": 0.05 }, { "jusqua": 4, "taux": 0.092 }, { "jusqua": null, "taux": 0.147 } ]
}
```

`regle = "paliers"` allume la règle des paliers, effet au tirage suivant ; `"simple"` la remet. Allumée le 14/12 (go d'Adrien). Les taux des paliers et le barème se recalibrent dans ce réglage, chaque semaine, d'après `bleo_chauds_bilan_paliers`.

Ajouté par 1104 dans `reservation`, éteint :

```json
{ "tribus": { "actif": false, "facteur": 0.5, "max_par_compte": 1 } }
```

1105 y ajoute `"langues_a_part": false`. `tribus.actif = true` allume la passe de la tribu (3.5), effet au tirage suivant ; `langues_a_part = true` lui donne son propre plafond de langues. Les deux allumés le 14/12 vers 16 h (go d'Adrien).

1139 y ajoute `"livres": { "actif": false, "paliers": ["A"], "facteur": 0.5, "max_commandes_jour": 20, "echeance": "22:00" }` dans `tribus`, éteint (3.6). `reglages.agent_tribus.jeton_hash` (l'empreinte du jeton de l'agent) se pose à l'allumage.

1140 y ajoute `"a15": { "actif": true, "vues_min": 15000, "taux": 0.10, "langues": 5 }` dans `livres` (3.6). Le 18/12 au soir, sur go d'Adrien : empreinte du jeton posée, session de l'agent ouverte avec ses 4 passages, puis `livres.actif = true`.

Plus tard : `promesses` (étape 2 : `actif`, `podz`, `max_jour` 20, `max_par_contenu` 6, `echeance` « 22:00 »).

## 6. La mesure

`bleo_chauds_bilan(jours)` (1046, 1081), par jour de tirage : contenus chauds repérés (texte + banque, livrés), créneaux réservés pour le lendemain par le tirage que minuit a suivi (un tirage refait ne compte pas deux fois), servis, publiés, mûrs (72 h), à 10 k et à 25 k. À suivre :

- **Signal** : chauds repérés par jour, et parmi leurs passages chauds devenus mûrs, la part à 25 k et à 10 k (références : 71 % et 99 %).
- **Couverture** : langues publiées des contenus chauds à J+3 et J+10 (références : 6,2 et 10,0 en texte + banque ; 5,7 et 8,4 en livré).
- **Rendement** : taux de 25 k des créneaux réservés, une fois mûrs (référence : 19,1 % pour une langue neuve servie par la loterie ; le créneau pris faisait environ 1,3 %), par format (livrés : 5,6 %), et taux de 25 k du tirage entier (il doit monter, pas seulement se déplacer).
- **Servis** : la part des créneaux réservés vraiment publiée (les autres sont remplis par `bleo_remplacants`).
- **Promesses** (étape 2) : placées, tenues (deck prêt à minuit), remplacées. Arrêt si moins de la moitié sont tenues sur 7 jours.

`bleo_chauds_bilan_paliers(jours)` (1103) : par palier et format (texte, livré), puis par plan et palier, les créneaux réservés du tirage suivi, servis, publiés, mûrs, à 25 k, les 25 k attendus des patates et des créneaux pris (barème), et le gain net (25 k obtenus − 25 k attendus des créneaux pris). Mûr = après le relevé de la 3e nuit (relevés à 4 h), le dernier, et non plus 72 h. Les réservations d'avant 1103 sont rangées dans leur palier après coup, avec la même règle. Sur les 14 jours au 14/12, en texte + banque : A 37,5 % de 25 k (48 posts mûrs), B 14,4 % (90), C 4,1 % (73), exclues 0 % (40). Depuis 1104, le bilan range aussi par cercle (`par_cercle`, et `cercle` dans `par_palier` et `par_plan`) et suit chaque paire de labels du cercle 2 et plus (`par_paire` : label d'origine, label receveur, places, posts mûrs, à 25 k, chance moyenne des patates et des créneaux pris, gain net) : c'est le compteur qui ouvrira et fermera les paires.

Retour arrière : `flux_tendu.reservation.actif = false`, effet au tirage suivant ; le repérage continue, il n'écrit que dans `bleo_chauds`. Pour tout enlever : reprendre `bleo_tirage_cron` de 0641.
