-- 0998 : BLEO, P104 (go de Max le 7/12, « applique go »). Dans la file à juger, à rang égal, l'import
-- dont le post source a fait le plus de vues par jour passe d'abord.
--
-- Avant : dans chaque rang de la file à juger (imports frais de moins de 10 jours, puis contenus de podz,
-- puis imports plus anciens), les imports passaient du plus récent au plus ancien, sans regarder leurs vues.
-- Maintenant : le rang reste (les imports frais d'abord) ; dans un rang, du plus vu par jour au moins vu.
-- Vues par jour = `vues_source` (relevées à l'import) divisées par les jours entre la publication du post
-- (date de son identifiant TikTok) et l'import, au moins un ; sans identifiant, 0 (en dernier).
-- Les contenus de podz gardent leur ordre (0987, 0988, 0992). Rien d'autre ne change : ni la part de la
-- file à juger, ni la récolte, ni les règles des langues, des comptes et des garde-fous.
-- Le même ordre vaut dans la boucle de la file à juger et pour les tests posés avant un non-gagnant
-- (0992, P101). `bleo_imports_manquants()` (0997) suit le même ordre pour ses jours de tests.
--
-- Pourquoi (P104, analyse/SUIVI.md, tests d'imports mûrs) : l'ordre « frais d'abord, puis vues par jour »
-- classe les futurs 10 k avec une AUC de 0,68, contre 0,55 pour l'ordre d'avant ; un post à 50 k+ publié
-- depuis moins de 30 jours fait 10 k dans 47 % de ses tests, environ 12 % au-delà de 6 mois, environ 3 %
-- sous 10 k.
--
-- Réglage : `file_juger.imports_vues_jour` (true).
-- Retour arrière : mettre `file_juger.imports_vues_jour` à false (le plus récent d'abord, comme avant).
--
-- ✅ Appliquée le 2026-12-07 à 16 h 13 (heure de Paris, MCP), sur go de Max. Essai à blanc avant (plan du 8/12, deux
-- tirages annulés, avant et après) : 264 → 266 tests d'imports ; sur un post source à 50 k+ : 121 → 199 ;
-- sous 10 k : 96 → 39 ; médiane des vues du post source : 32 300 → 159 650 ; imports frais : 162 → 163.
-- Le reste du plan ne bouge presque pas : récoltes 747 → 744, gagnants resservis 389 → 390, non-gagnants
-- 113 → 113, tests de podz 243 → 243, tests en anglais 14 → 14, aucun doublon de langue. Environ 80 contenus
-- d'import changent (109 sur 190 restent). Les tests posés au-delà du besoin (44 contenus, repli `hors_file`,
-- surtout des remakes de podz) existaient déjà et ne viennent pas de ce changement.

update public.reglages
   set valeur = jsonb_set(valeur, '{file_juger,imports_vues_jour}', 'true'::jsonb)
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
      raise exception '0998 : % : bloc % trouvé % fois (attendu 1), rien n''est changé', p_fn, i, n;
    end if;
    d := replace(d, p_paires[2 * i - 1], p_paires[2 * i]);
  end loop;
  execute d;
end;
$function$;

-- Le tirage.
select pg_temp.bleo_patcher('public.bleo_tirage(date, text)'::regprocedure, array[
$a$v_test_avant_ng boolean;$a$,
$b$v_test_avant_ng boolean;
  v_imports_vues_jour boolean;$b$,

$a$v_test_avant_ng := coalesce((reg->'file_juger'->>'tests_avant_non_gagnant')::boolean, false);$a$,
$b$v_test_avant_ng := coalesce((reg->'file_juger'->>'tests_avant_non_gagnant')::boolean, false);
  -- 0998 (P104) : dans la file à juger, les imports passent du plus vu par jour à la source au moins vu.
  v_imports_vues_jour := coalesce((reg->'file_juger'->>'imports_vues_jour')::boolean, true);$b$,

$a$where s.id = t.contenu_id and t.rang_type <= 1 and s.tiktok_id is not null;$a$,
$b$where s.id = t.contenu_id and t.rang_type <= 1 and s.tiktok_id is not null;

  -- 0998 (P104) : les vues par jour du post source d'un import : `vues_source` divisées par les jours
  -- entre sa publication (date de l'identifiant TikTok) et l'import (au moins un) ; sans identifiant, 0.
  update bt_tests t
     set vues_jour = t.vues_source / greatest(extract(epoch from t.created_at
                                     - to_timestamp((s.tiktok_id::numeric / 4294967296)::bigint)) / 86400, 1)
    from (select c.id, substring(coalesce(c.source_url, '') from '([0-9]{18,20})') as tiktok_id
            from contenus c
           where c.id in (select contenu_id from bt_tests where not est_podz)) s
   where v_imports_vues_jour and s.id = t.contenu_id and not t.est_podz and s.tiktok_id is not null;$b$,

$a$created_at desc, contenu_id loop$a$,
$b$-- 0998 (P104) : parmi les imports, du plus vu par jour au moins vu (le post source).
                     case when v_imports_vues_jour and not est_podz then -vues_jour else 0 end,
                     created_at desc, contenu_id loop$b$,

$a$t.created_at desc, t.contenu_id$a$,
$b$-- 0998 (P104) : parmi les imports, du plus vu par jour au moins vu (le post source).
                  case when v_imports_vues_jour and not t.est_podz then -t.vues_jour else 0 end,
                  t.created_at desc, t.contenu_id$b$
]);

-- La carte « Où il manque des imports neufs » (0997) : le même ordre.
create or replace function public.bleo_imports_manquants()
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $function$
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
                                   and ps.statut in ('assigne', 'valide_par_poster', 'publie')) as besoin
        from contenus c
        join bleo_familles f on f.id = c.famille_id
       where c.statut = 'valide' and c.import_statut = 'done' and c.etat_bleo = 'a_juger'
         and (f.racine_contenu_id = c.id or c.accroche_norm is distinct from f.accroche_norm))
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
  'Encart « Où il manque des imports neufs » (0997, ordre des imports de 0998), pour /admin/bleo/tableau : par label mixte ou d''import du dernier plan actif, les places de test, le stock à tester compté comme le tirage, les jours de tests à partir de demain, les imports refusés en 14 jours et leurs motifs, les sources et les comptes proposés. Lecture seule, admins.';

revoke all on function public.bleo_imports_manquants() from public, anon;
grant execute on function public.bleo_imports_manquants() to authenticated, service_role;
