# Spec : BLEO, gagnants forts en anglais (4 décembre 2026)

Pour le dev. Source : rapport `2026-12-04-anglais-usa.md`, compléments 3 à 5, et lignes P50 à P54 du suivi. Rien n'est appliqué en prod : chaque point est à relire, coder et valider par un humain.

## Ce qui ne va pas aujourd'hui

Posts publiés du 8/11 au 1/12, rattachés à la catégorie du plan BLEO de leur jour (95 % des posts), toutes applis :

| Catégorie BLEO | Anglais : part | Percée (r ≥ 3) | Autres langues : part | Percée |
| --- | --- | --- | --- | --- |
| Récolte (gagnant, langue neuve) | 44,1 % | 15,3 % | 53,4 % | 18,3 % |
| Gagnant, langue déjà servie | 12,4 % | 23,5 % | 9,5 % | 18,6 % |
| À juger (test) | 26,9 % | 8,3 % | 22,0 % | 10,0 % |
| Non gagnant, langue neuve | 10,9 % | 6,8 % | 6,9 % | 7,7 % |
| Non gagnant, langue déjà servie | 0,2 % | — | 0,4 % | 7,0 % |

Trois constats :

1. **En anglais, 38 % des posts sont des tests ou des non-gagnants**, contre 29 % ailleurs. Or l'anglais (surtout les US) est le marché qui rapporte le plus par vue.
2. **Le mot « gagnant » de BLEO est trop large pour l'anglais.** Le verdict se donne à la famille, dès r ≥ 2. Une déclinaison jamais postée d'une famille gagnante est donc une « récolte ». Résultat, dans la récolte anglaise :

   | Meilleur passage du contenu lui-même avant le post | Posts | Percée | % ≥ 10 k |
   | --- | --- | --- | --- |
   | Fort : r ≥ 3 ou 10 k vues | 323 | **19,5 %** | 3,7 % |
   | Aucun passage mûr (gagnant par sa famille) | 154 | 11,7 % | 1,9 % |
   | Sous r 2 (gagnant par sa famille) | 73 | 8,2 % | 1,4 % |
   | Faible : r de 2 à 3 | 40 | 7,5 % | 2,5 % |

   Quand ils ont eux-mêmes déjà percé, les gagnants resservis en anglais percent à **25,7 %** (148 posts). Les autres font comme un test.
3. **En anglais, reposter un gagnant ne s'use pas** (complément 3) : au 2e passage, 31,7 % de percée contre 28,4 % au 1er. Dans les autres langues, le 2e passage tombe de 35,9 % à 27,2 %. Le facteur 0,6 par post est trop sévère pour l'anglais.

## Les changements

### A. Gagnant fort : une notion par contenu

- **Définition** : un contenu est un « gagnant fort » si l'un de ses passages mûrs, dans n'importe quelle langue, hors rappels, fait r ≥ 3 ou au moins 10 000 vues. C'est le contenu qui compte, pas sa famille.
- **Où** : calculé par `bleo-nuit` (et `bleo_nouveaux_avant_tirage`), dans une nouvelle colonne `bleo_valeurs.fort boolean` (ou `contenus.bleo_fort`). Elle se recalcule chaque nuit.
- **Réglage** : `reglages.bleo.anglais.fort_r = 3`, `reglages.bleo.anglais.fort_vues = 10000`.

### B. Comptes anglais : les gagnants forts d'abord, avec un repli

Au tirage de la file valeur (`bleo_tirage`, étape 4), et dans les remplaçants (`bleo_remplacants`), **pour un créneau d'un compte en langue `en`** :

```text
poids = (valeur × m)^3
m = 1                        si gagnant fort
m = anglais.facteur_faible   (0,6) si verdict « gagnant » mais pas fort
m = anglais.facteur_ng       (0,35) si non gagnant
```

- C'est une baisse de poids, pas une exclusion : quand un label n'a plus de gagnant fort servable, les autres reprennent le créneau. **Aucun créneau vide de plus.**
- Ordre de grandeur : un gagnant faible pèse environ 5 fois moins qu'un fort de même valeur, et un non-gagnant environ 23 fois moins.
- Le facteur `valeur.facteur_non_gagnant` (0,5) actuel est remplacé, pour l'anglais seulement, par `anglais.facteur_ng`.

### C. Plus de tests BLEO sur les comptes anglais

À l'étape 3 (placement des tests) :

- un compte `en` n'est pas candidat pour un passage de test, sauf si le label a moins de 2 langues hors anglais avec des comptes qui ont une médiane ;
- vérifié le 4/12 : tous les labels qui ont un compte anglais ont au moins 2 langues hors anglais. Le repli ne joue donc pour aucun label aujourd'hui ;
- **réglage** : `reglages.bleo.file_juger.langues_sans_test = ["en"]`.

Effet :
- environ 105 tests par semaine passent de l'anglais aux autres langues, environ +2 % de leurs créneaux ;
- les originaux anglais des podz sont testés traduits d'abord, puis servis en anglais s'ils gagnent.

Effet de bord à surveiller :
- la file à juger d'un label se calcule en part de ses créneaux (30 % au plus) ;
- sans l'anglais, les petits labels ont moins de créneaux de test ;
- à suivre dans le rapport : tests non placés par label.

### D. Fatigue par post plus douce pour les gagnants forts en anglais (validé par Max le 4/12)

Dans `bleo_valeurs` (A5) :

```text
fatigue = valeur.fatigue_post            (0,6)   cas général
fatigue = anglais.fatigue_post_fort      (0,85)  si langue = en et contenu fort
```

- **Garde-fou US** : le même contenu pas sur deux comptes `pays = 'US'` à moins de `anglais.us_meme_contenu_jours` (7) jours.
  - Ça s'ajoute aux garde-fous A8, dans la liste des relâches après `meme_contenu`.
  - Raison : un gagnant US reposté sur un autre compte US n'a percé qu'une fois sur 8. L'audience est peut-être partagée (piste, n = 8).
  - Du Royaume-Uni vers les US, pas de règle : 3 percées sur 5.
- La règle `meme_contenu_jours` (60 jours sur le même compte) ne change pas.

### E. Non gagnant en langue neuve, partout (option, petit levier)

- `valeur.facteur_non_gagnant` passe de 0,5 à **0,35** : poids divisé par 23 au lieu de 8.
- Aujourd'hui, environ 90 % de ces posts sont tirés sans relâche : ils sont pris par le tirage au hasard alors qu'il restait des gagnants. Baisser leur poids ne vide donc pas de créneaux, puisqu'ils restent en repli.
- Gain attendu : environ 7 % → 3-4 % des posts hors anglais, soit environ +0,5 point de percée. C'est petit, et ça peut se faire en même temps.

### F. Labels (admin, sans code)

- Ajouter **mentalmaxxing** aux comptes anglais et US : 50 % de percée en anglais contre 17,5 % ailleurs (26 posts, piste).
- **Dorian** : 0 percée sur 18 en anglais contre 31 % ailleurs. Retirer Dorian du compte anglais qui l'a, et lui donner un label proche.
- Comptes anglais sur un label qui n'a presque pas de gagnants forts (voir le stock ci-dessous) : leur donner un 2e label proche.

## Stock : est-ce que ça tient ?

Gagnants forts par label qui ont un compte anglais. Posts anglais de la semaine passée, gagnants forts jamais passés en anglais, déjà passés (réutilisables avec D), nouveaux par semaine sur 4 semaines :

| Label | Posts anglais par semaine | Forts jamais en anglais | Forts déjà en anglais | Nouveaux forts par semaine |
| --- | --- | --- | --- | --- |
| alpha_male | 82 | 168 | 179 | 30 |
| alpha_male_yellow | 68 | 115 | 140 | 22 |
| beau_smart_girl | 62 | 86 | 123 | 12 |
| smart_girl | 50 | 191 | 230 | 32 |
| RH | 48 | 31 | 109 | 17 |
| weird_alpha | 28 | 155 | 148 | 14 |
| psychologiefaits | 14 | 30 | 26 | 14 |
| art_analyse | 37 | 6 | 13 | 5 |
| History | 37 | 7 | 30 | 9 |
| Fathomly | 28 | 0 | 44 | 9 |
| white_bg | 28 | 17 | 62 | 11 |
| psycho_alpha_male | 20 | 1 | 2 | 1 |
| male_fit | 16 | 2 | 3 | 1 |
| 14 petits labels à 1 compte anglais | 10 à 14 chacun | 0 à 6 | 0 à 20 | 0 à 6 |

- **Grands labels** (alpha_male, alpha_male_yellow, beau_smart_girl, smart_girl, weird_alpha, RH, psychologiefaits) : assez pour des mois, surtout avec D.
- **Labels moyens** (History, Fathomly, white_bg) : ça tient avec la réutilisation de D.
- **Petits labels** (art_analyse, psycho_alpha_male, male_fit, labels Artura, cozy_girl, ssazem…) : pas assez de gagnants forts. Le repli de B les fait tourner comme aujourd'hui, sans gain mais sans perte. Pour qu'ils en profitent, il faut F (un 2e label).
- Si les 23 comptes US Sophia démarrent : ils doivent aller sur les grands labels (homme, psychologie, faits) pour que ça tienne (complément 2).

## Gain attendu

- **Posts anglais** : la percée passe d'environ 13 % à 16-18 % (+3 à +5 points). Les 38 % de tests et non-gagnants, plus la moitié faible de la récolte, sont remplacés en majorité par des gagnants forts (19,5-25,7 %).
- **Autres langues** : environ +2 % de tests en plus, et environ +0,5 point de percée avec E.
- **Les 10 k** en anglais montent peu (2,9 % → environ 4 %). Le gain porte surtout sur la régularité.

## Comment on saura

- **Requêtes** : la percée et le % ≥ 10 k par catégorie du plan, et par force du gagnant, en anglais et ailleurs. C'est la requête du complément 5, à mettre dans `analyse/requetes/`.
- **Mesure** : 14 jours après la mise en prod, sur les posts mûrs.
- **Cibles en anglais** :
  - part des tests et des non-gagnants : de 38 % à moins de 15 % ;
  - part des gagnants forts : plus de 60 % ;
  - percée : au moins 16 %.
- **Arrêt** : créneaux vides au-dessus de 0,5 % (le réglage `ab.arret_creneaux_vides`), ou percée anglaise en baisse.
- **Option prudente** : passer par l'A/B de BLEO (`reglages.bleo.ab`) sur la moitié des comptes anglais pendant 11 jours avant de généraliser. Mais avec environ 50 comptes anglais actifs, l'écart ne sera lisible qu'en percée, pas en 10 k.

## Décision du 4/12 : phase 1 = E, C et D

Max choisit de commencer par E, C et D, puis de mesurer. A et B attendront.

- **E** : un réglage seul, le code existe (0661). À passer par une migration, comme 0661, pour garder la trace et le retour arrière :
  ```sql
  update public.reglages set valeur = jsonb_set(valeur, '{valeur,facteur_non_gagnant}', '0.35'::jsonb) where cle = 'bleo';
  ```
- **C** : un filtre à l'étape 3 de `bleo_tirage`, avec `file_juger.langues_sans_test = ["en"]`.
- **D sans A** : on n'a pas encore la notion de « fort ». On applique donc 0,85 aux contenus au verdict « gagnant » en anglais. C'est presque pareil, parce que la fatigue ne joue que sur les contenus déjà servis en anglais, et que 89 % des gagnants resservis en anglais sont des forts (148 sur 166). Le garde-fou des 7 jours entre deux comptes US est optionnel en phase 1 : on mesure plutôt les reprises US → US.
- **Gain attendu de la phase 1** : environ +2,5 à +3,5 points de percée en anglais.
  - Les tests (27 % des posts anglais, à 8,3 %) sont remplacés par le tirage valeur, qui fait environ 15-16 % en anglais.
  - E et D améliorent ce tirage.
  - A et B ajouteraient environ 1 à 2 points en remplaçant la récolte faible (environ 20 % des posts anglais, à 8-12 %).
- **Mesure** : 14 jours après la mise en prod. Si la percée anglaise reste sous 16 %, on code A et B.

## SQL des réglages (prêt, pas appliqué)

À lancer seulement quand le code de A à D est déployé : le code doit lire ces clés.

```sql
update public.reglages
   set valeur = jsonb_set(
         jsonb_set(valeur, '{anglais}', '{"fort_r":3,"fort_vues":10000,"facteur_faible":0.6,"facteur_ng":0.35,"fatigue_post_fort":0.85,"us_meme_contenu_jours":7}'::jsonb),
         '{file_juger,langues_sans_test}', '["en"]'::jsonb)
 where cle = 'bleo';
-- E (option), applicable seul, le code existe déjà (0661) :
-- update public.reglages set valeur = jsonb_set(valeur, '{valeur,facteur_non_gagnant}', '0.35'::jsonb) where cle = 'bleo';
-- Retour arrière : retirer la clé anglais et file_juger.langues_sans_test ; facteur_non_gagnant à 0.5.
```
