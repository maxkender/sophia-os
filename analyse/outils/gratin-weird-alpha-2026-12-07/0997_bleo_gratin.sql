-- 0997 : BLEO, le gratin avant fermeture d'un label (P104). PROPOSITION de l'analyste, pas appliquée.
-- À copier dans supabase/migrations/ et à appliquer sur go de Max (voir essai.sql pour l'essai à blanc).
--
-- Pourquoi (rapport analyse/rapports/2026-12-07-weird-alpha-gagnants.md) :
--   weird_alpha va fermer. Avant, on écoule pendant 3 jours ce qui rapporte encore, et seulement ça.
--   Un contenu dont le dernier 10 k a moins de 14 jours fait 11,6 % de posts à 10 k (médiane 2 794),
--   un vieux 10 k 5 à 7 %, un contenu jamais à 10 k 1,6 % (médiane 942). Dans le plan du 8/12,
--   33 créneaux weird_alpha sur 50 allaient à des contenus jamais à 10 k.
--
-- La règle, pour chaque label de `reglages.bleo.gratin.labels` (slug → dernier jour visé inclus) :
--   (1) Le gratin = les contenus du label qui ont fait 10 k (verdict.vues) sur un passage publié
--       depuis `gratin.dix_k_jours` jours (30), toutes langues. Seuls eux sont tirés dans la file
--       valeur, dans toutes les langues ; la fatigue habituelle fait passer les langues neuves d'abord.
--   (2) Les autres contenus du label (hors gratin) ne sont plus tirés, sauf au nouveau repli 7, quand
--       le créneau ne trouve plus rien d'autre (gratin épuisé dans la langue du compte, et rien dans les
--       autres labels du compte). Le créneau sort alors avec la relâche `hors_gratin`. Au repli 7, un
--       contenu à juger n'est jamais pris, et l'écart « même contenu » sur le compte est rétabli.
--   (3) Les tests : les contenus de podz du label ne sont plus testés (tests de podz weird_alpha :
--       0 sur 114 à 10 k). Les imports à juger n'ont plus qu'un passage de test (au lieu de
--       `file_juger.passages_test`) : on est fixé, sans y mettre deux créneaux.
--   Un compte qui a d'autres labels (33 des 60 comptes weird_alpha, dont les 25 qui ont alpha_male)
--   prend le reste de ses créneaux dans ses autres labels, comme avant.
--   Le résumé du tirage compte, par label du gratin, les créneaux, les tests et les `hors_gratin`.
--
-- Chiffres attendus (plan du 8/12 : 50 créneaux weird_alpha par jour, 25 contenus de gratin) :
--   - 150 créneaux sur 3 jours, dont environ 98 en langue neuve ;
--   - il manque du gratin en langue neuve pour environ 52 créneaux : en 15, es-419 7, de 6, fr 6,
--     el 5, pt-br 5, tr 4, pl 3, hu 1. Ils prennent d'abord un contenu du gratin déjà passé dans
--     la langue, puis `hors_gratin` ;
--   - environ 14 posts à 10 k sur les 3 jours, contre ~6 avec le plan actuel.
--
-- Calendrier proposé : appliquer le 8/12 au matin. Le tirage du 8/12 à 14 h vise le 9/12 : gratin
-- pour les plans des 9, 10 et 11/12 (dernier jour 2026-12-11), puis fermeture de weird_alpha et
-- bascule des comptes (psychologiefaits, History, alpha_male) avant le tirage du 11/12 à 14 h.
-- Vérifier d'abord qu'une bascule ce jour-là ne retire pas le plan du 11/12 (cf. P100).
-- L'A/B weird_alpha (P78) n'est plus lisible pendant le gratin : les deux groupes changent.
--
-- Réglage : `gratin` = {"labels": {"weird-alpha": "2026-12-11"}, "dix_k_jours": 30}.
-- Sans la clé, ou après la date, le tirage est le même qu'avant (repli 7 vide).
-- Retour arrière : `update reglages set valeur = valeur - 'gratin' where cle = 'bleo';`
--
-- Fonction lue en prod le 7/12 (md5 de pg_get_functiondef : bf24f8254dba74c80ac2d8a634d15ace).
-- Les 7 blocs remplacés y sont présents une fois chacun ; le patcher s'arrête sinon.

update public.reglages
   set valeur = jsonb_set(valeur, '{gratin}',
                          '{"labels": {"weird-alpha": "2026-12-11"}, "dix_k_jours": 30}'::jsonb)
 where cle = 'bleo';

create or replace function pg_temp.bleo_patcher(p_fn regprocedure, p_paires text[])
returns void
language plpgsql
as $function$
declare
  d text;
  i integer;
  n integer;
begin
  d := pg_get_functiondef(p_fn);
  for i in 1 .. array_length(p_paires, 1) / 2 loop
    n := (length(d) - length(replace(d, p_paires[2 * i - 1], ''))) / length(p_paires[2 * i - 1]);
    if n <> 1 then
      raise exception '0997 : % : bloc % trouvé % fois (attendu 1), rien n''est changé', p_fn, i, n;
    end if;
    d := replace(d, p_paires[2 * i - 1], p_paires[2 * i]);
  end loop;
  execute d;
end;
$function$;

select pg_temp.bleo_patcher('public.bleo_tirage(date, text)'::regprocedure, array[
-- 1. Variables.
$a$  v_tests_ng integer := 0;$a$,
$b$  v_tests_ng integer := 0;
  v_gratin_labels uuid[];
  v_gratin_jours integer;$b$,

-- 2. Le gratin : contenus hors gratin marqués, tests des podz retirés, imports à un seul test.
$a$-- 0992 : les contenus déjà placés dans le plan se cherchent souvent par contenu.
  create index on bt_creneaux (contenu_id);$a$,
$b$-- 0992 : les contenus déjà placés dans le plan se cherchent souvent par contenu.
  create index on bt_creneaux (contenu_id);

  -- 0997 (P104) : le gratin d'un label avant sa fermeture (gratin.labels : slug → dernier jour visé).
  -- Seuls les contenus du label à 10 k depuis gratin.dix_k_jours sont tirés ; les autres attendent le
  -- repli 7. Pas de test pour ses contenus de podz, un seul passage de test pour ses imports.
  v_gratin_jours := coalesce((reg->'gratin'->>'dix_k_jours')::int, 30);
  v_gratin_labels := coalesce(array(
    select l.id from labels l
     where l.slug is not null
       and coalesce(reg->'gratin'->'labels', '{}'::jsonb) ? l.slug
       and v_jour <= (reg->'gratin'->'labels'->>l.slug)::date), '{}');
  alter table bt_val add column hors_gratin boolean not null default false;
  if cardinality(v_gratin_labels) > 0 then
    update bt_val v
       set hors_gratin = true
     where exists (select 1 from contenu_labels cl
                    where cl.contenu_id = v.contenu_id and cl.label_id = any(v_gratin_labels))
       and not exists (select 1 from passages p
                        where p.contenu_id = v.contenu_id and p.statut = 'publie'
                          and not coalesce(p.est_rappel, false) and p.vues >= v_seuil_10k
                          and p.publie_at >= v_debut_jour - make_interval(days => v_gratin_jours));
    delete from bt_tests t
     where t.est_podz
       and exists (select 1 from contenu_labels cl
                    where cl.contenu_id = t.contenu_id and cl.label_id = any(v_gratin_labels));
    update bt_tests t
       set besoin = t.besoin - greatest(v_passages_test - 1, 0)
     where not t.est_podz
       and exists (select 1 from contenu_labels cl
                    where cl.contenu_id = t.contenu_id and cl.label_id = any(v_gratin_labels));
  end if;$b$,

-- 3. Un repli de plus.
$a$      for niveau in 0..6 loop$a$,
$b$      -- 0997 (P104) : repli 7, les contenus hors gratin (vide sans gratin).
      for niveau in 0..7 loop$b$,

-- 4. Hors gratin : seulement au repli 7, et jamais un contenu à juger.
$a$and (v.etat = 'juge' or (niveau >= 4 and v.etat = 'a_juger')) and v.valeur > 0$a$,
$b$and (v.etat = 'juge' or (niveau >= 4 and v.etat = 'a_juger')) and v.valeur > 0
             -- 0997 (P104) : un contenu hors gratin seulement au repli 7, et jamais à juger.
             and (not v.hors_gratin or (niveau >= 7 and v.etat = 'juge'))$b$,

-- 5. Au repli 7, l'écart « même contenu » sur le compte revient (le repli 6 seul le lève).
$a$and abs(h.jour - v_jour) < case when niveau >= 6 then 1 else v_j_contenu end)$a$,
$b$and abs(h.jour - v_jour) < case when niveau = 6 then 1 else v_j_contenu end)$b$,

-- 6. La relâche du repli 7.
$a$when 5 then 'perdant'
                                     else 'tout' end$a$,
$b$when 5 then 'perdant' when 6 then 'tout'
                                     else 'hors_gratin' end$b$,

-- 7. Le résumé.
$a$    'tests_a_placer', (select$a$,
$b$    -- 0997 (P104) : par label du gratin, les créneaux, les tests et ceux pris hors gratin.
    'gratin', (select coalesce(jsonb_object_agg(l.nom, jsonb_build_object(
                         'creneaux', z.n, 'tests', z.t, 'hors_gratin', z.hg)), '{}'::jsonb)
                 from (select sc.label_id, count(*) as n,
                              count(*) filter (where sc.file = 'juger') as t,
                              count(*) filter (where sc.relache = 'hors_gratin') as hg
                         from bt_creneaux sc
                        where sc.label_id = any(v_gratin_labels)
                        group by sc.label_id) z
                 join labels l on l.id = z.label_id),
    'tests_a_placer', (select$b$
]);
