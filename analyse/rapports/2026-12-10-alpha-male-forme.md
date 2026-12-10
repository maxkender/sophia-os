# Analyse du 2026-12-10 : alpha_male, forme à −20 % et stock vide

Données : base de prod, lue le 10/12. Vues à 3 jours (`passage_vues_jalons`, age_jours = 3), hors rappels. Label alpha_male (Sophia).

La fiche du label disait :
- forme −20 % (1 098 vues à 3 jours, contre 1 372 la semaine d'avant) ;
- 2 posts à tester (0 import, 2 full tests) ;
- 452 imports trop vieux.

## En bref

- **La baisse vient de la semaine avant V2 (1 au 5/12), pas de V2.** Les 6 et 7/12 (V2) remontent : médiane de 1 851 et 1 548, 16 posts à 10 k chaque jour.
- **Ce n'est pas le mélange tests / récolte.** La part des tests baisse (25 % → 15 %). C'est la récolte qui faiblit : la médiane des posts de récolte passe de 1 811 à 1 225, la part à 10 k de 15 % à 8 %, et la valeur de tirage médiane de 3 à 2.
- **Le label ne reçoit plus d'imports.** 73, 96 et 107 imports les semaines du 9, du 16 et du 23/11 ; 6 la semaine du 30/11 (1 gardé) ; puis seulement les 2 sources à l'essai du 7/12. Sans imports, pas de nouveaux gagnants : la récolte en langue neuve s'use, et V2 vit des gagnants resservis.
- **« 0 import à tester » n'est pas un bug.** Les 34 slideshows gardés des 2 sources à l'essai (disiplin.you, sztukaatrakcji) ont déjà leurs 2 passages de test (publiés le 9/12 ou posés le 10/12). Ils sont en test, plus à tester.
- **Les 452 imports trop vieux ont tous plus de 60 jours.** 147 de millyjhino (importés le 29/09), 305 de juillet et août (motiondreambig, selfsculpt_, infinitydream7…). 389 n'ont jamais eu un seul passage. Le bouton « vieux imports » de la tenue (60 jours) n'en rattraperait aucun.

## Par jour (vues à 3 jours)

| Publiés | Posts | Médiane | Posts à 10 k par jour |
| --- | --- | --- | --- |
| 16 au 29/11 | 112 à 136 par jour | 1 025 à 3 305 | 12 à 27 |
| 1 au 5/12 | 112 à 128 par jour | 921 à 1 196 | 4 à 10 |
| 6/12 (V2) | 130 | 1 851 | 16 |
| 7/12 (V2) | 116 | 1 548 | 16 |

Les deux semaines de la fiche :
- « récente » : posts publiés il y a 3 à 10 jours, soit du 30/11 au 7/12 ;
- « d'avant » : du 23 au 30/11.

Les journées du 1 au 5/12 sortent de la fenêtre vers le 13 au 15/12 : la forme devrait remonter si V2 tient.

## La récolte (`file_bleo = valeur`)

| Publiés | Langue neuve : médiane, à 10 k | Resservis : médiane, à 10 k | Part des resservis |
| --- | --- | --- | --- |
| 23 au 29/11 | 1 811, 14,8 % | 1 830, 16,7 % | 16 % |
| 30/11 au 5/12 | 1 204, 8,4 % | 1 294, 8,2 % | 16 % |
| 6 et 7/12 (V2) | 1 070, 7,4 % | 3 264, 20,2 % | 44 % |

La récolte en langue neuve baisse trois semaines de suite. Le rebond de V2 tient aux resservis, qui puisent dans un stock fini de gagnants.

## À améliorer

1. **Remettre des imports dans alpha_male.**
   - **Comment :** mettre à jour les sources qui tiennent, ou valider des propositions des éclaireurs pour ce label.
   - **Qui :** ops, éclaireurs.
   - **Comment on saura :** imports gardés par semaine du label, et `labels_stock` (imports à tester > 0).
2. **Option (décision humaine) : tester les 147 imports de millyjhino** en portant la limite d'âge d'alpha_male à 90 jours. Rien n'est appliqué.
   ```sql
   update reglages
      set valeur = jsonb_set(valeur, '{file_juger,age_max_import_jours_labels}',
                             coalesce(valeur->'file_juger'->'age_max_import_jours_labels', '{}'::jsonb)
                             || '{"alpha-male": 90}'::jsonb)
    where cle = 'bleo';
   ```
   - **Clé :** c'est le slug (`alpha-male`), pas le nom.
   - **Risque :** des accroches vieilles de deux mois et demi. À juger sur leurs tests.
3. **Verdict des 2 sources à l'essai lundi 14/12 à 6 h**, si elles ont 10 posts mesurés. Premières mesures à J+1 : médiane de 603 et 704, aucun post à 10 k. C'est trop tôt pour juger.
