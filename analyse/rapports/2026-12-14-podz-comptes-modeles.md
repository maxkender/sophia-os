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
  comptes ont été ajoutés depuis le 7/12. **31 des 42 ont déjà été refaits, pour
  environ 190 dépôts** (validés ou à valider), le premier dès le 8/12.
- Dans 5 podz, le nouveau compte fournit déjà autant ou plus que le premier depuis son
  ajout : noah (jeniiii0214 23 contre 4), thinkuke (leah.elizabeth93 14 contre 4),
  polytay (growing.diaries 13 contre 10), psychlab (helidoe 12 contre 9), fathom
  (uselockedinapp 23 en 4 jours).
- **11 comptes n'ont donné aucun dépôt** (12 annoncés dans la première version :
  intellectuelathlete en a 3, déclarés dans `transcription.remake_de`). Quatre causes,
  détaillées plus bas : le format du nouveau compte n'est pas monté dans l'atelier
  (l'agent passe au suivant), l'agent écarte ses posts sur le fond, ses posts sont
  noyés dans la liste derrière ceux du premier compte, ou la consigne du podz ne
  prévoit pas de remakes.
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
| remakes_filbateman (filbateman_calyra) | intellectuelathlete | 10/12 | 61 | 3 (`remake_de`) |
| remakes_arkut (arkut_artura) | aleo.g | 10/12 | 8 | 2 (fichiers) |
| originaux_atala_built (built-run) | basarc.fr | 10/12 | 5 | 2 (fichiers) |
| remakes_inkform (inkform_calyra) | tipsconlorena | 09/12 | 18 | 2 (fichiers) |

Comptes ajoutés sans aucun dépôt (rang dans « Posts prouvés à refaire » le 14/12 ;
`npm run boite` n'en affiche que les 5 premiers, `cli-boite.ts` ligne 167) :

| Podz | Compte | Rang | Dans les 5 premiers | Dépôts du podz depuis l'ajout | Cause |
| --- | --- | --- | --- | --- | --- |
| originaux_tracey | thementalhealthmouse | 1 | 5 sur 5 | 25 : 19 déclinaisons + 6 remakes de traceygreen589 (10/12) | consigne sans remakes (piste) |
| originaux_dorian_art | minding.co | 1 | 5 sur 5 | 7 déclinaisons de dorian.frog | consigne sans remakes (piste) |
| remakes_kai | toji.gym1 | 1 | 4 sur 5 | 10, tous kai.maxed | format pas monté (écrit dans AGENT.md) |
| remakes_arkut | futureunreleased | 1 | 1 sur 5 | 19 : 17 arkutstudios, 2 aleo.g | format pas monté (piste) |
| originaux_atala_biomechanic | testo.cat | 3 | 2 sur 5 | 12 : 7 evofaceprime, 3 thebiomechanic, 2 katana_959 | écarté par l'agent (écrit) |
| remakes_inkform | tuguiafitness69, grs.fitness | 5, 10 | 1 sur 5 | 6 : 2 déclinaisons, 2 tipsconlorena, 2 sans lien | écarté par l'agent (écrit) |
| remakes_corpse | anngela830 | 13 | 0 | 11, tous corpseprize (753 restants) | noyé dans la liste |
| remakes_saxum | sharp_skincare | 29 | 0 | 5, tous project.saxum (108 restants) | noyé dans la liste |
| page_blanche | studybuddy893 | 13 | 0 | 15, répartis sur 6 autres comptes | noyé dans la liste |
| remakes_filbateman | lifeiswonderfullllllll | | | | relevé en échec (« aucun post lu : compte privé, renommé ou supprimé ») |

## Ce qui marche

- L'ajout depuis la page d'un label lance bien le relevé (`podz_releves_modeles`
  « fini » pour tous les comptes, sauf un compte illisible), et les podz piochent
  dans les nouveaux comptes dès le lendemain du relevé.
- Un nouveau compte est refait dès que sa consigne lui donne un gabarit : noah,
  thinkuke, polytay (growing.diaries), biomechanic (evofaceprime), filbateman
  (intellectuelathlete).

## Pourquoi 11 comptes n'ont rien donné

1. **Format pas monté dans l'atelier : l'agent passe au suivant.** `pods/ROUTINE.md`
   §5.1 le permet (« un post que ton rendu ne sait pas refaire au niveau, passe au
   suivant »). kai l'écrit pour toji.gym1, en tête de liste avec 245 k, 174 k et 133 k :
   « son format reste à décrire ici quand son tour vient ». Pendant ce temps, l'agent
   refait les posts de kai.maxed (8 à 67 k). arkut ne cite pas futureunreleased et n'a
   jamais relevé ses slides (aucune trace dans `pods/arkut/`). À l'inverse, un nouveau
   compte est refait dès qu'un gabarit lui est écrit : polytay (gabarit « liste » de
   growing.diaries le 10/12, 13 dépôts).
2. **Écarté par l'agent sur le fond.** biomechanic écarte les posts de testo.cat
   (127 k, 50 k, 45 k, 15 k) : « testostérone et hormones, rien de médical » (AGENT.md,
   11 au 13/12). La liste « Le médical » de `pods/CALYRA.md` ne cite pas les hormones :
   c'est l'agent qui l'étend. Or `pods/ROUTINE.md` (Adrien, 9/12) dit de refaire tous
   les posts sans en sauter. inkform juge grs.fitness et tuguiafitness69 « pas
   refaisables tels quels », et les garde pour des déclinaisons. Ses raisons :
   - pas de slide de pub ou de nutrition où mettre Calyra ;
   - le logo du compte sur chaque slide ;
   - une dernière slide qui vend son guide ;
   - un thème déjà gagné chez nous (refus `theme_gagnant`).
3. **Noyé dans la liste.** La liste range par palier de vues, puis récents, puis vues
   par jour, sans tenir compte du compte. Un premier compte à beaucoup de restants
   occupe tout le haut : corpseprize 753, project.saxum 108. Le podz livre 1 à 3 posts
   par jour et ne voit que les 5 premiers : anngela830 (rang 13), sharp_skincare
   (rang 29), studybuddy893 (rang 13, derrière 6 comptes) n'y arrivent pas.
4. **Consigne sans remakes (piste).** tracey et dorian_art ont 5 posts du nouveau
   compte sur 5 en tête de liste. Pourtant, ils ne font que des déclinaisons depuis
   l'ajout. Leur `AGENT.md` (« L'ordre de travail ») met « full tests et déclinaisons
   de ta boîte » d'abord, puis des originaux. Il n'y a pas d'étape remakes et le
   nouveau compte n'est pas cité. polytay a le même ordre mais un gabarit écrit pour
   son nouveau compte, et il le refait. Piste, pas preuve : on ne voit pas le
   raisonnement de l'agent.

Correction de la première version : les dépôts à code interne (ak-, sx-, fb-…) ne
posent pas de problème. `podz_posts_refaits()` lit aussi
`transcription.remake_de.tiktok_id`. Depuis le 8/12, seuls 5 dépôts sur 785 (hors
déclinaisons) ne sont rattachés à aucun post.

## À améliorer

1. **Chef des podz, kai et arkut** : monter le gabarit du nouveau compte (toji.gym1,
   futureunreleased) et l'écrire dans `AGENT.md`, comme polytay pour growing.diaries.
   Gain : 20 et 49 posts prouvés à refaire. Mesure : dépôts de ces comptes le 18/12.
2. **Chef des podz, tracey et dorian_art** :
   - ajouter à « L'ordre de travail » l'étape de `pods/ROUTINE.md` §5.2 : les remakes
     de la liste avant les déclinaisons ;
   - écrire un gabarit pour thementalhealthmouse (765 posts à refaire, 5 sur 5 en
     tête) et pour minding.co (20).

   Mesure : dépôts rattachés à ces comptes le 18/12.
3. **À trancher par Max ou Adrien : biomechanic et testo.cat.** Les hormones
   sont-elles du « médical » pour Calyra ? Si non, l'agent les refait comme le reste
   (115 posts). Si oui, les écarter dans la base (`ecarte`) pour qu'ils sortent de
   la liste au lieu de rester en tête.
4. **Liste « Posts prouvés à refaire » : alterner les comptes dans un palier**
   (proposé, pas appliqué). Gain : anngela830, sharp_skincare et studybuddy893
   arrivent dans les 5 premiers. Mesure : dépôts par compte modèle le 18/12. Le SQL
   est prêt : même fonction, avec une clé `tour` (le rang du post dans son compte et
   son palier).

   ```sql
   create or replace function public.podz_posts_prouves_restants(p_pod text, p_limite integer default 100)
    returns table(tiktok_id text, compte text, url text, publie_le timestamptz, vues bigint,
                  partages bigint, enregistrements bigint, legende text)
    language sql stable security definer set search_path to 'public'
   as $function$
     with cfg as (
       select coalesce((select (valeur -> 'podz' -> 'remakes_d_abord' ->> 'recents_jours')::int
                          from reglages where cle = 'bleo'), 60) as recents,
              coalesce((select (valeur -> 'podz' -> 'remakes_d_abord' ->> 'recents_avant_palier')::boolean
                          from reglages where cle = 'bleo'), false) as recents_avant
     ),
     r as (select x.tiktok_id from public.podz_posts_refaits() x where x.pod = p_pod
           union
           select y.tiktok_id from public.podz_posts_dans_label() y where y.pod = p_pod),
     c as (
       select m.*,
              case when cfg.recents_avant
                   then coalesce(m.publie_le >= now() - make_interval(days => cfg.recents), false) else false end as k0,
              public.podz_palier_vues(m.vues) as k1,
              coalesce(m.publie_le >= now() - make_interval(days => cfg.recents), false) as k2,
              case when m.publie_le is null then 0
                   else m.vues / greatest(extract(epoch from coalesce(m.releve_le, now()) - m.publie_le) / 86400, 1)
              end as k3
         from podz_posts_modeles m
         cross join cfg
         left join r on r.tiktok_id = m.tiktok_id
        where m.pod = p_pod and m.retenu and m.vues >= public.podz_seuil_remake() and r.tiktok_id is null
          and m.ecarte is null and (auth.uid() is null or public.is_admin())
     ),
     o as (
       select c.*, row_number() over (partition by c.k0, c.k1, c.compte
                                      order by c.k2 desc, c.k3 desc, c.vues desc) as tour
         from c
     )
     select o.tiktok_id, o.compte, o.url, o.publie_le, o.vues, o.partages, o.enregistrements, o.legende
       from o
      order by o.k0 desc, o.k1 asc, o.tour asc, o.k2 desc, o.k3 desc, o.vues desc
      limit greatest(coalesce(p_limite, 100), 1);
   $function$;
   ```

   Retour arrière : remettre la définition actuelle (celle de 1014). Le guichet ne
   vérifie que l'appartenance à la liste, pas le rang : le changement ne touche que
   l'ordre affiché.
5. **filbateman** : retirer lifeiswonderfullllllll (relevé en échec) ou corriger son @.
6. Le 18/12 au plus tôt : comparer le % à 10 k des dépôts des nouveaux comptes à
   celui du premier compte, par podz (posts mûrs seulement).

## Suivi des pistes précédentes

Nouvelle piste P115 dans `SUIVI.md`.
