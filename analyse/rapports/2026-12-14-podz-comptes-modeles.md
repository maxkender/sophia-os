# Analyse du 2026-12-14 : les comptes modèles ajoutés aux labels 100 % podz

Données : base de prod le 14/12 vers 15 h 30 UTC. `pods.modeles` (comptes modèles),
`podz_posts_modeles` et `podz_releves_modeles` (relevés), `pod_livraisons` (dépôts,
tous statuts). Le rattachement d'un dépôt à un compte se fait par l'identifiant TikTok
du post refait (`source_url` / `source_id`), comme `podz_posts_refaits()`. Six podz
déposent avec un code interne (« ak-018 ») : pour eux, le compte vient du champ
`source` / `remake_de` des fichiers `pods/<podz>/posts/*.json` sur main.

Question : les labels 100 % podz qui ont plusieurs comptes de référence (certains
ajoutés depuis le 7/12), ça marche ? Y a-t-il des dépôts venant d'autres comptes que
le premier ?

## En bref

- Oui, le mécanisme marche : 28 podz actifs ont plusieurs comptes modèles, et 42
  comptes ont été ajoutés depuis le 7/12. **30 des 42 ont déjà été refaits, pour
  environ 188 dépôts** (validés ou à valider), le premier dès le 8/12.
- Dans 5 podz, le nouveau compte fournit déjà autant ou plus que le premier depuis son
  ajout : noah (jeniiii0214 23 contre 4), thinkuke (leah.elizabeth93 14 contre 4),
  polytay (growing.diaries 13 contre 10), psychlab (helidoe 12 contre 9), fathom
  (uselockedinapp 23 en 4 jours).
- **12 comptes n'ont donné aucun dépôt.** Le plus gros manque est
  thementalhealthmouse (tracey) : 1 000 posts relevés, 384 à 10 k, 0 dépôt, alors que
  le podz a déposé 36 fois depuis le 8/12, dont 32 d'après traceygreen589 (4 sans
  compte cité).
- Trop tôt pour juger les vues : les dépôts des nouveaux comptes datent du 9 au 14/12,
  leurs posts ne sont pas mûrs (J+3).

## Chiffres clés

Comptes ajoutés depuis le 7/12 (hors katrina.run et diyetteyz, présents dès le relevé
du 6/12), dépôts rattachés à ce compte :

| Podz (label) | Nouveau compte | Relevé | Posts à 10 k | Dépôts |
| --- | --- | --- | --- | --- |
| remakes_fathom (fathomly) | uselockedinapp | 10/12 | 55 | 23 |
| remakes_noah (noah_sophia) | jeniiii0214 | 08/12 | 30 | 23 |
| originaux_thinkuke (thinkuke_art) | leah.elizabeth93 | 08/12 | 6 | 17 |
| originaux_polytay (polytay) | growing.diaries | 08/12 | 41 | 13 |
| remakes_psychlab (psychlab_sophia) | helidoe | 10/12 | 25 | 12 |
| page_blanche (white-bg) | 5 comptes sur 6 | 08-10/12 | 7 à 16 | 14 |
| originaux_atala_wellness (wellness-run) | lm00s | 09/12 | 27 | 9 |
| remakes_patricia (patricia_calyra) | gymbratzzzz | 10/12 | 183 | 9 |
| originaux_atala_biomechanic | evofaceprime, katana_959 | 09-10/12 | 178, 23 | 7, 2 |
| originaux_maya (maya_calyra) | kenziefit7 | 11/12 | 7 | 7 |
| remakes_mentalapp (mentalmaxxing) | usefixate, motivationwithbasalt | 08-10/12 | 23, 34 | 8, 4 |
| remakes_petals (petals_art) | quiet_claire | 10/12 | 12 | 6 |
| remakes_radiant (radiant_calyra) | jessicas_tt, whychloex, primal_eur | 08-10/12 | 217, 79, 109 | 2, 3, 1 |
| remakes_sagace (sagace) | for.xylp, thefeedfilter | 10/12 | 11, 34 | 5, 1 |
| remakes_dailyfit (dailyfit_calyra) | fit.zone86 | 10/12 | 8 | 5 (fichiers) |
| originaux_raretheory (raretheory) | bdnf.milly | 10/12 | 116 | 4 |
| originaux_atala (dos-donts-run) | runwithella60 | 10/12 | 10 | 4 |
| remakes_zayn (zayn_calyra) | guiafitness69 | 11/12 | 126 | 3 |
| remakes_arkut (arkut_artura) | aleo.g | 10/12 | 8 | 2 (fichiers) |
| originaux_atala_built (built-run) | basarc.fr | 10/12 | 5 | 2 (fichiers) |
| remakes_inkform (inkform_calyra) | tipsconlorena | 09/12 | 18 | 2 (fichiers) |

Comptes ajoutés sans aucun dépôt :

| Podz | Compte | Posts à 10 k | Dépôts du podz depuis le 8/12 |
| --- | --- | --- | --- |
| originaux_tracey | thementalhealthmouse | 389 | 36 : 32 d'après traceygreen589, 4 sans compte cité |
| remakes_arkut | futureunreleased | 50 | 20 |
| originaux_atala_biomechanic | testo.cat | 82 | 16 |
| remakes_filbateman | intellectuelathlete | 61 | 7 originaux (mode texte) |
| remakes_filbateman | lifeiswonderfullllllll | relevé en échec (« aucun post lu : compte privé, renommé ou supprimé ») | |
| remakes_saxum | sharp_skincare | 36 | 7 originaux (mode texte), tous project.saxum |
| remakes_inkform | grs.fitness, tuguiafitness69 | 22, 13 | 6 |
| remakes_kai | toji.gym1 | 10 | 11, tous kai.maxed |
| remakes_corpse | anngela830 | 10 | 10, tous corpseprize |
| originaux_dorian_art | minding.co | 15 | 7, tous dorian.frog |
| page_blanche | studybuddy893 | 5 | 14 d'après ses 5 autres nouveaux comptes |

## Ce qui marche

- L'ajout depuis la page d'un label lance bien le relevé (`podz_releves_modeles`
  « fini » pour tous les comptes, sauf un compte illisible), et les podz piochent
  dans les nouveaux comptes dès le lendemain du relevé.
- Les podz qui citent leurs nouveaux comptes dans leur consigne les utilisent : noah,
  thinkuke, biomechanic (evofaceprime).

## Ce qui ne marche pas

- Quatre podz n'ont jamais refait leur nouveau compte, et leur `AGENT.md` ne le cite
  pas : tracey (thementalhealthmouse), dorian_art (minding.co), saxum (sharp_skincare),
  arkut (futureunreleased). Piste : l'agent du podz ne lit que sa consigne, pas
  `pods.modeles`. kai (toji.gym1), corpse (anngela830), inkform (grs.fitness,
  tuguiafitness69) et biomechanic (testo.cat) le citent sans l'utiliser.
- Six podz déposent avec un code interne au lieu du lien du post refait (arkut,
  dailyfit, built, inkform pour 4 dépôts, saxum, filbateman ; tracey pour 4 dépôts du
  9/12) : la base ne sait pas quel post ils ont refait, et le compteur « restants » de
  la page Podz (`podz_posts_prouves`) ne les décompte pas.

## À améliorer

1. **Chef des podz** : ajouter le nouveau compte dans la consigne des 4 podz qui ne
   le citent pas (tracey en premier : 384 posts à 10 k en réserve, puis arkut,
   dorian_art, saxum), et voir pourquoi kai, corpse, inkform et biomechanic ne
   refont pas le leur alors que leur consigne le cite. Gain : un
   deuxième réservoir de posts prouvés. Mesure : relancer la requête de ce rapport
   (dépôts par compte modèle) le 18/12.
2. **Podz** : déposer avec le lien TikTok du post refait dans `source_url` (le code
   interne peut rester dans le titre). Gain : le compteur de la page Podz devient
   juste et on sait quel compte nourrit quoi. Mesure : part des dépôts du 15 au 18/12
   rattachés à un post de `podz_posts_modeles`.
3. **filbateman** : retirer lifeiswonderfullllllll (relevé en échec) ou corriger son
   @.
4. Le 18/12 au plus tôt : comparer le % à 10 k des dépôts des nouveaux comptes à
   celui du premier compte, par podz (posts mûrs seulement).

## Suivi des pistes précédentes

Nouvelle piste P115 dans `SUIVI.md`.
