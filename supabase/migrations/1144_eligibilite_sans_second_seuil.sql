-- 1144 : plus de second seuil de note par application (Max, 19/12 : « fais en sorte qu'il n'y ait pas de
-- limite. La limite, c'est le calcul entre la pertinence et les vues »).
--
-- La seule porte d'un import est sa note (pertinence, vues et piste de la source), calculée une fois sur la
-- meilleure application de ses labels, au seuil de 63. Ensuite, chaque application exigeait EN PLUS sa propre
-- note ≥ 63 pour le servir (`contenu_pertinences.eligible`), à l'import comme au rattrapage d'une application
-- ajoutée à un label. Pour un même post, vues et piste sont les mêmes d'une application à l'autre : ce second
-- seuil ne filtrait donc que sur la pertinence. Or, sur les imports jugés depuis 75 jours, la pertinence ne
-- prédit pas les gagnants (34 % de gagnants sous 70, 29 % à 90 et plus) quand les vues le font (16 % sous
-- 10 k vues, 43 % au-delà d'un million).
--
-- Cas qui l'a montré : classic_girl_run. Ses 37 imports encore à tester avaient été notés pour Atala (63,2 à
-- 63,6), puis renotés pour Calyra le 01/12, quand le label est passé sur Calyra (pertinence 85 au lieu de 98,
-- note 60,6 à 62,8). Non éligibles pour Calyra, ils n'entraient plus dans le tirage : 2 tests sur 28 places
-- au plan du 20/12, 26 non-gagnants. La carte « Où il manque des imports neufs » les comptait quand même
-- (« 8 jours de tests »).
--
-- Ce que fait 1144 :
--   1. les lignes non éligibles à cause de ce seul seuil redeviennent éligibles : contenu importé (valide),
--      pertinence au moins au plancher (50, celui de `pertinenceSuffisante`), ni révocation à la main
--      (« Révoqué… »), ni écart à la livraison d'un podz multi-applications (« livraison pod… »).
--      465 lignes au 19/12 : Calyra 145 (dont 72 contenus à tester), Unswipe 256, micabo 37, Sophia 27.
--      Les lignes sous le plancher de pertinence restent écartées : ce sont des posts où l'application ne
--      peut pas se placer (« communication et relations sociales » dans clean_girl_run ou male_fit).
--   2. la carte (bleo_imports_manquants) ne compte plus dans le stock un contenu qu'aucune application de
--      ses labels ne peut servir : Sophia, sauf refus explicite ; les autres, s'il leur est éligible (la
--      règle du pool du tirage). Un import qu'aucun compte ne peut poster n'est pas du stock.
-- Le code (pertinence_apps.ts, `eligibiliteDepuisNote`) applique la même règle aux prochains imports et
-- rattrapages : plancher de pertinence seul hors Sophia ; Sophia garde sa note, ou une pertinence ≥ 50.
--
-- Sauvegarde : table sauvegarde_1144_eligibilite (les lignes passées à éligible, avec leur date d'avant).
-- Retour arrière :
--   update contenu_pertinences cp set eligible = false, updated_at = s.updated_at_avant
--     from sauvegarde_1144_eligibilite s
--    where s.contenu_id = cp.contenu_id and s.application_id = cp.application_id;
--   puis recréer bleo_imports_manquants depuis 1087.

set lock_timeout = '5s';

-- ---------------------------------------------------------------------------
-- 1. Les lignes bloquées par le seul seuil de note
-- ---------------------------------------------------------------------------
create table if not exists public.sauvegarde_1144_eligibilite (
  contenu_id uuid not null,
  application_id uuid not null,
  score integer,
  note numeric,
  updated_at_avant timestamptz,
  sauve_le timestamptz not null default now(),
  primary key (contenu_id, application_id)
);
alter table public.sauvegarde_1144_eligibilite enable row level security;
comment on table public.sauvegarde_1144_eligibilite is
  'Lignes contenu_pertinences passées à éligible par la migration 1144 (plus de second seuil de note par application, 19/12), pour le retour arrière.';

insert into public.sauvegarde_1144_eligibilite (contenu_id, application_id, score, note, updated_at_avant)
select cp.contenu_id, cp.application_id, cp.score, cp.note, cp.updated_at
  from public.contenu_pertinences cp
  join public.contenus c on c.id = cp.contenu_id
 where not cp.eligible
   and c.statut = 'valide' and c.import_statut = 'done'
   and cp.score >= 50
   and coalesce(cp.raison, '') not like 'Révoqué%'
   and coalesce(cp.raison, '') not like 'livraison pod%'
on conflict (contenu_id, application_id) do nothing;

update public.contenu_pertinences cp
   set eligible = true, updated_at = now()
  from public.sauvegarde_1144_eligibilite s
 where s.contenu_id = cp.contenu_id and s.application_id = cp.application_id
   and not cp.eligible;

-- ---------------------------------------------------------------------------
-- 2. La carte ne compte que le stock qu'un compte du label peut poster
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.bleo_imports_manquants()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  reg jsonb;
  v_run public.bleo_runs;
  v_frais integer;
  v_age_def integer;
  v_passages_test integer;
  v_labels jsonb;
  v_stock jsonb := '{}'::jsonb;
  it record;
  v_label text;
  v_rythme numeric;
  v_servis numeric;
  v_imports integer;
  v_frais_n integer;
  v_podz integer;
  v_tests integer;
  v_prio integer;
  v_vues_jour boolean;
begin
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'bleo_imports_manquants : réservé aux admins' using errcode = '42501';
  end if;

  select valeur into reg from reglages where cle = 'bleo';
  v_frais := coalesce((reg->'file_juger'->>'import_frais_jours')::int, 10);
  v_age_def := coalesce((reg->'file_juger'->>'age_max_import_jours')::int, 30);
  v_passages_test := coalesce((reg->'file_juger'->>'passages_test')::int, 2);
  -- 0998 : le rang des imports plus anciens (age_prioritaire_jours) et les vues par jour, comme le tirage.
  v_prio := coalesce((reg->'file_juger'->>'age_prioritaire_jours')::int, 30);
  v_vues_jour := coalesce((reg->'file_juger'->>'imports_vues_jour')::boolean, true);

  select * into v_run from bleo_runs
   where mode = 'actif' and fini_le is not null and erreur is null
   order by demarre_le desc limit 1;
  if v_run.id is null then
    return jsonb_build_object('jour', null, 'labels', '[]'::jsonb);
  end if;

  -- 1. Les labels du plan qui ont des places de test, et leurs places.
  with cent as (select label_id from labels_100_podz),
  plan as (
    select o.label_id,
           count(*)::int as creneaux,
           count(*) filter (where o.categorie = 'juger')::int as tests,
           count(*) filter (where o.categorie = 'recolte')::int as recolte,
           count(*) filter (where o.categorie = 'gagnant_servi')::int as gagnant_servi,
           count(*) filter (where o.categorie like 'non_gagnant%')::int as non_gagnant
      from bleo_ombre_passages o
     where o.run_id = v_run.id
       and not exists (select 1 from cent where cent.label_id = o.label_id)
     group by 1),
  p as (
    select l.id, l.nom, l.slug, plan.*,
           coalesce((v_run.resume->'labels_file_juger'->l.nom->>'capacite')::int, 0) as capacite,
           coalesce((v_run.resume->'labels_file_juger'->l.nom->>'utilise')::int, 0) as utilise,
           coalesce((v_run.resume->'tests_avant_non_gagnant_labels'->>l.nom)::int, 0) as tests_au_dela,
           coalesce((reg->'file_juger'->'age_max_import_jours_labels'->>l.slug)::int, v_age_def) as age_max
      from plan join labels l on l.id = plan.label_id)
  select coalesce(jsonb_object_agg(p.id::text, jsonb_build_object(
           'label_id', p.id, 'label', p.nom, 'slug', p.slug,
           'creneaux', p.creneaux, 'tests', p.tests, 'recolte', p.recolte,
           'gagnant_servi', p.gagnant_servi, 'non_gagnant', p.non_gagnant,
           'capacite', p.capacite, 'utilise', p.utilise, 'tests_au_dela', p.tests_au_dela,
           'age_max', p.age_max,
           'rythme', greatest(p.tests, p.capacite))), '{}'::jsonb)
    into v_labels
    from p
   where p.tests > 0 or p.capacite > 0;

  -- 2. Le stock à tester, comme le tirage le voit, servi jour après jour dans son ordre.
  for it in
    with t as (
      select (select min(cl.label_id::text) from contenu_labels cl where cl.contenu_id = c.id) as label_id,
             c.pod is not null as podz,
             c.created_at,
             extract(epoch from now() - c.created_at) / 86400.0 as age,
             -- 0998 : les vues par jour du post source d'un import (vues_source ÷ jours entre sa publication
             -- et l'import, au moins un), comme le tirage ; 0 sans identifiant TikTok.
             case when c.pod is null and v_vues_jour
                       and substring(coalesce(c.source_url, '') from '([0-9]{18,20})') is not null
                  then coalesce(c.vues_source, 0) / greatest(extract(epoch from c.created_at - to_timestamp(
                         (substring(c.source_url from '([0-9]{18,20})')::numeric / 4294967296)::bigint)) / 86400, 1)
                  else 0 end as vues_jour,
             -- La limite d'âge du contenu, comme le tirage (0918) : la plus longue de ses labels, sinon la générale.
             coalesce((select max((reg->'file_juger'->'age_max_import_jours_labels'->>l.slug)::int)
                         from contenu_labels cl join labels l on l.id = cl.label_id
                        where cl.contenu_id = c.id), v_age_def) as age_max,
             v_passages_test - (select count(*) from passages ps
                                 where ps.contenu_id = c.id and not coalesce(ps.est_rappel, false)
                                   and ps.statut in ('assigne', 'valide_par_poster', 'publie')
                                   -- 1087 : un test perdu ne compte pas, comme au tirage.
                                   and not public.bleo_test_perdu(ps.statut, ps.date_publication_prevue,
                                         ps.publie_at, ps.r, (reg->'file_juger'->>'test_perdu_jours')::int,
                                         (reg->'mesure'->>'maturite_heures')::int + 24)) as besoin
        from contenus c
        join bleo_familles f on f.id = c.famille_id
       where c.statut = 'valide' and c.import_statut = 'done' and c.etat_bleo = 'a_juger'
         and (f.racine_contenu_id = c.id or c.accroche_norm is distinct from f.accroche_norm)
         -- 1144 : seulement ce qu'un compte du label peut poster. Une application active d'un de ses labels
         -- le sert, comme le pool du tirage : Sophia, sauf refus explicite ; les autres, s'il leur est éligible.
         and exists (select 1
                       from contenu_labels cl2
                       join label_applications la on la.label_id = cl2.label_id
                       join applications a on a.id = la.application_id and a.actif
                      where cl2.contenu_id = c.id
                        and case when a.slug = 'sophia'
                                 then not exists (select 1 from contenu_pertinences cp
                                                   where cp.contenu_id = c.id and cp.application_id = a.id
                                                     and not cp.eligible)
                                 else exists (select 1 from contenu_pertinences cp
                                               where cp.contenu_id = c.id and cp.application_id = a.id
                                                 and cp.eligible) end))
    select t.label_id, t.podz, t.age, t.age_max, t.besoin
      from t
     where t.besoin > 0 and (t.podz or t.age <= t.age_max)
       and v_labels ? t.label_id
     order by t.label_id,
              -- 0998 : le rang du tirage (imports frais, podz, imports, imports au-delà de
              -- age_prioritaire_jours), puis, parmi les imports, du plus vu par jour au moins vu.
              case when not t.podz and t.age < v_frais then 0 when t.podz then 1
                   when t.age <= v_prio then 2 else 3 end,
              case when not t.podz then -t.vues_jour else 0 end,
              t.created_at desc
  loop
    if v_label is distinct from it.label_id then
      if v_label is not null then
        v_stock := v_stock || jsonb_build_object(v_label, jsonb_build_object(
          'imports', v_imports, 'imports_frais', v_frais_n, 'podz', v_podz,
          'tests_restants', v_tests, 'tests_servis', v_servis));
      end if;
      v_label := it.label_id;
      v_rythme := greatest((v_labels->v_label->>'rythme')::numeric, 1);
      v_servis := 0; v_imports := 0; v_frais_n := 0; v_podz := 0; v_tests := 0;
    end if;

    if it.podz then
      v_podz := v_podz + 1;
    else
      v_imports := v_imports + 1;
      if it.age < v_frais then
        v_frais_n := v_frais_n + 1;
      end if;
    end if;
    v_tests := v_tests + it.besoin;
    -- Son tour vient au jour floor(servis ÷ rythme) après demain ; un import trop vieux ce jour-là est perdu.
    if it.podz or it.age + floor(v_servis / v_rythme) <= it.age_max then
      v_servis := v_servis + it.besoin;
    end if;
  end loop;
  if v_label is not null then
    v_stock := v_stock || jsonb_build_object(v_label, jsonb_build_object(
      'imports', v_imports, 'imports_frais', v_frais_n, 'podz', v_podz,
      'tests_restants', v_tests, 'tests_servis', v_servis));
  end if;

  -- 3. Le flux des 60 derniers jours (refus sur 14 jours), les sources et les comptes proposés.
  return jsonb_build_object(
    'jour', v_run.jour_vise,
    'run_id', v_run.id,
    'tirage_le', v_run.fini_le,
    'calcule_le', now(),
    'import_frais_jours', v_frais,
    'passages_test', v_passages_test,
    'labels', coalesce((
      with imp as (
        select xl.label_id::text as k,
               count(*) filter (where c.created_at >= now() - interval '14 days')::int as recus,
               count(*) filter (where c.created_at >= now() - interval '14 days' and c.statut = 'valide')::int as acceptes,
               count(*) filter (where c.created_at >= now() - interval '14 days' and c.statut = 'rejete')::int as refuses,
               count(*) filter (where c.created_at >= now() - interval '14 days' and c.statut = 'rejete'
                                  and c.import_erreur ~* '^note ')::int as r_note,
               count(*) filter (where c.created_at >= now() - interval '14 days' and c.statut = 'rejete'
                                  and c.import_erreur !~* '^note ' and c.import_erreur ~* 'sticker')::int as r_sticker,
               count(*) filter (where c.created_at >= now() - interval '14 days' and c.statut = 'rejete'
                                  and c.import_erreur !~* '^note ' and c.import_erreur !~* 'sticker'
                                  and c.import_erreur ~* 'slides? seulement')::int as r_slides,
               count(*) filter (where c.created_at >= now() - interval '14 days' and c.statut = 'rejete'
                                  and c.import_erreur !~* '^note ' and c.import_erreur !~* 'sticker'
                                  and c.import_erreur !~* 'slides? seulement'
                                  and c.import_erreur ~* 'pertinence')::int as r_pertinence,
               count(*) filter (where c.created_at >= now() - interval '14 days' and c.statut = 'rejete'
                                  and c.import_erreur !~* '^note ' and c.import_erreur !~* 'sticker'
                                  and c.import_erreur !~* 'slides? seulement' and c.import_erreur !~* 'pertinence'
                                  and c.import_erreur ~* 'nettoyer')::int as r_nettoyage,
               max(c.created_at) filter (where c.statut = 'valide') as dernier_accepte
          from contenus c
          join contenu_labels xl on xl.contenu_id = c.id
         where c.creation_mode = 'import' and c.pod is null and c.created_at >= now() - interval '60 days'
           and v_labels ? xl.label_id::text
         group by 1),
      src as (
        select crl.label_id::text as k,
               count(distinct cr.id) filter (where cr.is_active)::int as actives
          from compte_reference_labels crl
          join comptes_reference cr on cr.id = crl.compte_reference_id
         where v_labels ? crl.label_id::text
         group by 1),
      cand as (
        select sc.label_id::text as k, count(*)::int as n
          from sources_candidats sc
         where sc.statut = 'propose' and v_labels ? sc.label_id::text
         group by 1)
      select jsonb_agg(
               (v_labels->lk.k)
               || coalesce(v_stock->lk.k, jsonb_build_object(
                    'imports', 0, 'imports_frais', 0, 'podz', 0, 'tests_restants', 0, 'tests_servis', 0))
               || jsonb_build_object(
                    'jours', round(coalesce((v_stock->lk.k->>'tests_servis')::numeric, 0)
                                   / greatest((v_labels->lk.k->>'rythme')::numeric, 1), 1),
                    'sources_actives', coalesce(src.actives, 0),
                    'candidats', coalesce(cand.n, 0),
                    'recus_14j', coalesce(imp.recus, 0),
                    'acceptes_14j', coalesce(imp.acceptes, 0),
                    'refuses_14j', coalesce(imp.refuses, 0),
                    'refus', jsonb_build_object(
                      'note', coalesce(imp.r_note, 0),
                      'sticker', coalesce(imp.r_sticker, 0),
                      'slides', coalesce(imp.r_slides, 0),
                      'pertinence', coalesce(imp.r_pertinence, 0),
                      'nettoyage', coalesce(imp.r_nettoyage, 0),
                      'autre', coalesce(imp.refuses - imp.r_note - imp.r_sticker - imp.r_slides
                                        - imp.r_pertinence - imp.r_nettoyage, 0)),
                    'dernier_import', (imp.dernier_accepte at time zone 'Europe/Paris')::date)
               order by v_labels->lk.k->>'label')
        from jsonb_object_keys(v_labels) as lk(k)
        left join imp on imp.k = lk.k
        left join src on src.k = lk.k
        left join cand on cand.k = lk.k), '[]'::jsonb)
  );
end;
$function$;

comment on function public.bleo_imports_manquants() is
  'Encart « Où il manque des imports neufs » (0997, 1144), pour /admin/bleo/tableau : par label mixte ou d''import du dernier plan actif, les places de test, le stock à tester compté comme le tirage (seulement ce qu''une application du label peut servir, 1144), les jours de tests à partir de demain, les imports refusés en 14 jours et leurs motifs, les sources et les comptes proposés. Lecture seule, admins.';
