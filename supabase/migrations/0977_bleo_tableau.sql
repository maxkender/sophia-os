-- 0977 : le tableau de bord BLEO V2 (page /admin/bleo/tableau), en lecture seule.
--
-- Une fonction, un JSON. Les règles sont celles du tirage (bleo_tirage après 0976), pour que les
-- chiffres de la page soient ceux du plan :
--   * un contenu compte pour UN label, le plus petit de ses labels (comme bt_tests et bt_val) ;
--   * « testable » : famille connue, racine de sa famille ou accroche différente, import fini, et
--     pour un import, pas plus vieux que file_juger.age_max_import_jours (ou celui de son label) ;
--   * récolte à prendre : gagnant (ou famille gagnante), jugé, valeur > 0, jamais posté dans la
--     langue (bleo_valeurs.n_post = 0), dans les langues où le label a des créneaux au plan.
-- Contenu :
--   * labels : la file à juger (en attente de leurs passages de test, puis en mesure) et sa force
--     (vues de la source des imports : 1 M, 100 k, 10 k, moins, inconnues) ; les imports trop vieux
--     pour être testés à part ; la récolte à prendre ; les passages et les 10 k par semaine
--     (8 semaines), en test et en récolte.
--   * langues : par label et langue, créneaux et tests du plan, récolte à prendre (dont 10 k) et
--     en jours de créneaux ; la décision « langue de test » du plan (resume.langues_test, 0976).
--   * podz : les podz de la voie 1 (quota de full tests du jour et sa raison, boîte, livraisons
--     par jour sur p_jours jours avec le quota photographié ce jour-là, rythme de référence).
--   * plan : le dernier plan officiel ; v2 : ce que 0976 a archivé et recalculé.
-- Admins seulement (comme pods_tableau) ; les agents (sans auth.uid) la lisent aussi.

create or replace function public.bleo_tableau(p_jours integer default 21)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $function$
declare
  v_jours integer := greatest(7, least(coalesce(p_jours, 21), 60));
  v_auj date := (now() at time zone 'Europe/Paris')::date;
  v_debut timestamptz;
  v_sem timestamptz;
  reg jsonb;
  v_seuil numeric;
  v_frais integer;
  v_age_max integer;
  v_passages_test integer;
  v_par_parent integer;
  v_sans_test text[];
  v_run_id uuid;
  v_run_jour date;
  v_run_fini timestamptz;
  v_resume jsonb;
  v_tableau jsonb;
begin
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'bleo_tableau : réservé aux admins' using errcode = '42501';
  end if;

  select valeur into reg from reglages where cle = 'bleo';
  v_seuil := coalesce((reg->'verdict'->>'vues')::numeric, 10000);
  v_frais := coalesce((reg->'file_juger'->>'import_frais_jours')::int, 10);
  v_age_max := (reg->'file_juger'->>'age_max_import_jours')::int;
  v_passages_test := coalesce((reg->'file_juger'->>'passages_test')::int, 2);
  v_par_parent := coalesce((reg->'boite'->>'declinaisons_par_parent')::int, 3);
  v_sans_test := coalesce(array(select lower(x) from jsonb_array_elements_text(reg->'file_juger'->'langues_sans_test') x), '{}');
  v_debut := (v_auj - (v_jours - 1))::timestamp at time zone 'Europe/Paris';
  v_sem := (date_trunc('week', v_auj::timestamp) - interval '7 weeks') at time zone 'Europe/Paris';

  -- Le plan officiel le plus récent (celui que minuit prendra).
  select r.id, r.jour_vise, r.fini_le, r.resume into v_run_id, v_run_jour, v_run_fini, v_resume
    from bleo_runs r
   where r.fini_le is not null and r.erreur is null
   order by r.jour_vise desc, r.demarre_le desc limit 1;

  with
  -- Le label d'un contenu : le plus petit de ses labels (comme le tirage).
  cl1 as (
    select cl.contenu_id, min(cl.label_id::text)::uuid as label_id
      from contenu_labels cl
     group by cl.contenu_id
  ),
  -- Créneaux du dernier plan, par label et par langue (un jour de posts).
  creneaux as (
    select o.label_id, lower(o.langue) as langue, count(*) as n,
           count(*) filter (where o.file_bleo = 'juger') as tests,
           count(*) filter (where o.file_bleo = 'valeur') as recolte
      from bleo_ombre_passages o
     where o.run_id = v_run_id and o.label_id is not null
     group by 1, 2
  ),
  q as (select * from bleo_quota_full_tests()),
  labels_v as (
    select label_id from creneaux
    union
    select label_id from q
  ),
  -- Les contenus qui ont fait 10 k (un passage, hors rappels).
  dixk as (
    select distinct p.contenu_id
      from passages p
     where p.vues >= v_seuil and not coalesce(p.est_rappel, false)
  ),
  -- La file à juger ; « en attente » = pas encore leurs passages de test.
  ajuger as (
    select x.label_id, c.id, c.pod, c.type_bleo, c.created_at, c.vues_source,
           (select count(*) from passages p
             where p.contenu_id = c.id and not coalesce(p.est_rappel, false)
               and p.statut in ('assigne', 'valide_par_poster', 'publie')) as n_tests,
           exists (select 1 from dixk d where d.contenu_id = c.id) as dix_k,
           (f.id is not null and c.import_statut = 'done'
            and (f.racine_contenu_id = c.id or c.accroche_norm is distinct from f.accroche_norm)
            and (c.pod is not null or v_age_max is null
                 or c.created_at >= now() - make_interval(days => coalesce(
                      (select max((reg->'file_juger'->'age_max_import_jours_labels'->>l2.slug)::int)
                         from contenu_labels cl2 join labels l2 on l2.id = cl2.label_id
                        where cl2.contenu_id = c.id), v_age_max)))) as testable
      from contenus c
      join cl1 x on x.contenu_id = c.id
      left join bleo_familles f on f.id = c.famille_id
     where c.etat_bleo = 'a_juger' and c.statut = 'valide'
       and (c.pod is not null or c.import_statut = 'done')
       and x.label_id in (select label_id from labels_v)
  ),
  file as (
    select a.label_id,
           count(*) filter (where a.n_tests < v_passages_test) as en_attente,
           count(*) filter (where a.n_tests < v_passages_test and a.testable) as testables,
           count(*) filter (where a.n_tests < v_passages_test and a.testable and a.pod is null
                              and a.created_at >= now() - make_interval(days => v_frais)) as imports_frais,
           count(*) filter (where a.n_tests < v_passages_test and a.testable and a.pod is null
                              and a.created_at < now() - make_interval(days => v_frais)) as imports_plus_vieux,
           count(*) filter (where a.n_tests < v_passages_test and a.testable and a.pod is not null
                              and a.type_bleo = 'full_test') as full_tests,
           count(*) filter (where a.n_tests < v_passages_test and a.testable and a.pod is not null
                              and a.type_bleo is distinct from 'full_test') as autres_podz,
           count(*) filter (where a.n_tests < v_passages_test and not a.testable and a.pod is null) as imports_trop_vieux,
           count(*) filter (where a.n_tests < v_passages_test and not a.testable and a.pod is not null) as podz_non_testables,
           count(*) filter (where a.n_tests >= v_passages_test) as en_mesure,
           count(*) filter (where a.n_tests >= v_passages_test and a.dix_k) as en_mesure_10k,
           -- Force des imports testables en attente : les vues de leur source.
           count(*) filter (where a.n_tests < v_passages_test and a.testable and a.pod is null
                              and a.vues_source >= 1000000) as source_1m,
           count(*) filter (where a.n_tests < v_passages_test and a.testable and a.pod is null
                              and a.vues_source >= 100000 and a.vues_source < 1000000) as source_100k,
           count(*) filter (where a.n_tests < v_passages_test and a.testable and a.pod is null
                              and a.vues_source >= 10000 and a.vues_source < 100000) as source_10k,
           count(*) filter (where a.n_tests < v_passages_test and a.testable and a.pod is null
                              and a.vues_source < 10000) as source_moins_10k,
           count(*) filter (where a.n_tests < v_passages_test and a.testable and a.pod is null
                              and a.vues_source is null) as source_inconnue
      from ajuger a
     group by a.label_id
  ),
  -- Récolte encore à prendre (règle du tirage, bt_stock de 0976), dont ceux qui ont fait 10 k.
  recolte as (
    select x.label_id, lower(v.langue) as langue,
           count(*) as gagnants,
           count(*) filter (where v.n_post = 0) as a_prendre,
           count(*) filter (where v.n_post = 0 and d.contenu_id is not null) as a_prendre_10k
      from bleo_valeurs v
      join contenus c on c.id = v.contenu_id
      join cl1 x on x.contenu_id = v.contenu_id
      left join bleo_familles f on f.id = c.famille_id
      left join dixk d on d.contenu_id = v.contenu_id
     where c.statut = 'valide' and c.etat_bleo = 'juge' and v.valeur > 0
       and (case when coalesce(c.verdict, 'en_attente') = 'en_attente' and f.verdict = 'gagnante' then 'gagnant'
                 else coalesce(c.verdict, 'en_attente') end) = 'gagnant'
       and x.label_id in (select label_id from labels_v)
     group by 1, 2
  ),
  -- Les langues où le label a des créneaux au plan.
  langues as (
    select cr.label_id, cr.langue, cr.n as creneaux, cr.tests, cr.recolte as recolte_jour,
           coalesce(r.gagnants, 0) as gagnants, coalesce(r.a_prendre, 0) as a_prendre,
           coalesce(r.a_prendre_10k, 0) as a_prendre_10k
      from creneaux cr
      left join recolte r on r.label_id = cr.label_id and r.langue = cr.langue
  ),
  -- Passages et 10 k par semaine et par label, en test et en récolte (publiés et mesurés).
  sem as (
    select x.label_id, date_trunc('week', p.publie_at at time zone 'Europe/Paris')::date as semaine,
           count(*) as passages,
           count(*) filter (where p.vues >= v_seuil) as dix_k,
           count(*) filter (where p.file_bleo = 'juger') as tests,
           count(*) filter (where p.file_bleo = 'juger' and p.vues >= v_seuil) as tests_10k,
           count(*) filter (where p.file_bleo = 'valeur') as recolte,
           count(*) filter (where p.file_bleo = 'valeur' and p.vues >= v_seuil) as recolte_10k
      from passages p
      join cl1 x on x.contenu_id = p.contenu_id
     where p.statut = 'publie' and not coalesce(p.est_rappel, false) and p.vues is not null
       and p.publie_at >= v_sem
       and x.label_id in (select label_id from labels_v)
     group by 1, 2
  ),
  -- Les podz de la voie 1 : quota, boîte, livraisons par jour.
  places as (
    select b.label_id, count(*) as lignes, sum(greatest(0, v_par_parent - b.faites)) as places
      from bleo_boite b
     group by b.label_id
  ),
  livr as (
    select pl.pod, (coalesce(pl.depose_le, pl.created_at) at time zone 'Europe/Paris')::date as jour,
           count(*) filter (where pl.type_bleo = 'full_test') as ft,
           count(*) filter (where pl.type_bleo = 'declinaison') as decl,
           count(*) filter (where pl.type_bleo is null or pl.type_bleo not in ('full_test', 'declinaison')) as autres
      from pod_livraisons pl
     where coalesce(pl.depose_le, pl.created_at) >= v_debut
       and pl.pod in (select pod from q)
       and pl.statut <> 'rejetee'
     group by 1, 2
  ),
  jours as (
    select generate_series(v_auj - (v_jours - 1), v_auj, interval '1 day')::date as jour
  ),
  serie as (
    select q.pod,
           jsonb_agg(jsonb_build_object('jour', jr.jour, 'ft', coalesce(l.ft, 0), 'decl', coalesce(l.decl, 0),
                                        'autres', coalesce(l.autres, 0), 'quota', jj.full_tests_quota)
                     order by jr.jour) as jours
      from q
      cross join jours jr
      left join livr l on l.pod = q.pod and l.jour = jr.jour
      left join bleo_jauge_jours jj on jj.pod = q.pod and jj.jour = jr.jour
     group by q.pod
  )
  select jsonb_build_object(
    'genere_le', now(),
    'jour', v_auj,
    'seuil_10k', v_seuil,
    'passages_test', v_passages_test,
    'import_frais_jours', v_frais,
    'age_max_import_jours', v_age_max,
    'stock_max_jours', (reg->'file_juger'->'langues_test'->>'stock_max_jours')::numeric,
    'langues_sans_test', to_jsonb(v_sans_test),
    'v2', jsonb_build_object(
      'archives', (select count(*) from bleo_v2_journal where objet = 'archive'),
      'familles_recalculees', (select count(*) from bleo_v2_journal where objet = 'famille'),
      'contenus_recalcules', (select count(*) from bleo_v2_journal where objet = 'contenu')),
    'plan', case when v_run_id is null then null else jsonb_build_object(
      'run_id', v_run_id, 'jour_vise', v_run_jour, 'fini_le', v_run_fini,
      'tests_places', v_resume->'tests_places', 'par_categorie', v_resume->'par_categorie',
      'par_file', v_resume->'par_file', 'creneaux', v_resume->'creneaux') end,
    'labels', (
      select coalesce(jsonb_agg(jsonb_build_object(
               'label_id', l.id, 'label', l.nom, 'slug', l.slug,
               'cent_podz', exists (select 1 from labels_100_podz z where z.label_id = l.id),
               'creneaux', coalesce((select sum(cr.n) from creneaux cr where cr.label_id = l.id), 0),
               'tests_plan', coalesce((select sum(cr.tests) from creneaux cr where cr.label_id = l.id), 0),
               'file_juger', v_resume->'labels_file_juger'->l.nom,
               'age_max_import_jours', coalesce((reg->'file_juger'->'age_max_import_jours_labels'->>l.slug)::int, v_age_max),
               'a_juger', coalesce(to_jsonb(f) - 'label_id', '{}'::jsonb),
               'recolte_a_prendre', coalesce((select sum(lg.a_prendre) from langues lg where lg.label_id = l.id), 0),
               'recolte_a_prendre_10k', coalesce((select sum(lg.a_prendre_10k) from langues lg where lg.label_id = l.id), 0),
               'semaines', coalesce((select jsonb_agg(to_jsonb(s) - 'label_id' order by s.semaine)
                                       from sem s where s.label_id = l.id), '[]'::jsonb))
             order by l.nom), '[]'::jsonb)
        from labels l
        join labels_v lv on lv.label_id = l.id
        left join file f on f.label_id = l.id),
    'langues', (
      select coalesce(jsonb_agg(jsonb_build_object(
               'label_id', lg.label_id, 'label', l.nom, 'langue', lg.langue,
               'creneaux', lg.creneaux, 'tests', lg.tests, 'recolte_jour', lg.recolte_jour,
               'gagnants', lg.gagnants, 'a_prendre', lg.a_prendre, 'a_prendre_10k', lg.a_prendre_10k,
               'jours', case when lg.creneaux > 0 then round(lg.a_prendre::numeric / lg.creneaux, 1) end,
               'sans_test', lg.langue = any(v_sans_test),
               'test', v_resume->'langues_test'->l.nom->lg.langue)
             order by l.nom, lg.langue), '[]'::jsonb)
        from langues lg
        join labels l on l.id = lg.label_id),
    'podz', (
      select coalesce(jsonb_agg(jsonb_build_object(
               'pod', q.pod, 'label_id', q.label_id, 'label', l.nom, 'mixte', q.mixte,
               'quota', q.quota, 'raison', q.raison, 'plafond', q.plafond,
               'budget', q.budget, 'imports_passages', q.imports_passages, 'ft_attente', q.ft_attente,
               'ft_passages', q.ft_passages, 'ft_10k', q.ft_10k,
               'familles_en_boite', j.familles_en_boite, 'places_boite', coalesce(pl.places, 0),
               'par_jour_mesure', j.par_jour, 'part_full_test', j.part_full_test,
               'par_jour_reference', (reg->'podz'->'quota_ft'->'par_jour_reference'->>q.pod)::numeric,
               'jours', s.jours)
             order by q.mixte desc, q.pod), '[]'::jsonb)
        from q
        join labels l on l.id = q.label_id
        left join bleo_jauge j on j.pod = q.pod
        left join places pl on pl.label_id = q.label_id
        left join serie s on s.pod = q.pod)
  ) into v_tableau;

  return v_tableau;
end;
$function$;

revoke all on function public.bleo_tableau(integer) from public, anon;
grant execute on function public.bleo_tableau(integer) to authenticated, service_role;
