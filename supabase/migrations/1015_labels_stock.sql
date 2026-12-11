-- 1015 (08/12, Adrien : « le stock doit montrer le nombre de récoltes qu'il reste (dans chaque langue), le nombre
-- de posts encore à tester (imports ou remakes pour les 100 % podz) ») : labels_stock(p_label), le stock d'un
-- label (ou de tous, sans argument) pour la grille et la page des labels. Lecture seule.
--
-- Les règles sont celles du tirage, comme bleo_tableau (0977) et bleo_imports_manquants (0997) :
--   * à tester : contenu valide, import fini, `a_juger`, racine de sa famille ou accroche différente, à qui il
--     manque des passages de test (file_juger.passages_test, 2, moins ceux déjà faits ou posés) ; un import
--     seulement dans sa limite d'âge (age_max_import_jours, ou celle de son label), frais sous
--     import_frais_jours (10) ; les contenus de podz n'ont pas de limite. Comptés par type : import, remake,
--     full test, déclinaison ; les imports trop vieux à part ;
--   * récolte à prendre, par langue : contenu gagnant (ou de famille gagnante), jugé, valeur > 0, jamais posté
--     dans la langue (bleo_valeurs.n_post = 0), dans les langues où le label a un compte actif.
--
-- Additif. Retour arrière : drop function public.labels_stock(uuid);

create or replace function public.labels_stock(p_label uuid default null)
returns jsonb
language sql
stable
security definer
set search_path to 'public'
as $$
  with reg as (
    select coalesce((valeur->'file_juger'->>'import_frais_jours')::int, 10) as frais,
           coalesce((valeur->'file_juger'->>'age_max_import_jours')::int, 30) as age_def,
           coalesce((valeur->'file_juger'->>'passages_test')::int, 2) as passages_test,
           valeur->'file_juger'->'age_max_import_jours_labels' as ages
      from (select 1) u left join public.reglages r on r.cle = 'bleo'
  ),
  lab as (
    select l.id, l.slug from public.labels l
     where (p_label is null or l.id = p_label) and public.is_admin_strict()
  ),
  t as (
    select cl.label_id, c.pod is not null as podz, coalesce(c.type_bleo, case when c.pod is null then 'import' else 'full_test' end) as type,
           extract(epoch from now() - c.created_at) / 86400.0 as age,
           coalesce((reg.ages->>lab.slug)::int, reg.age_def) as age_max, reg.frais,
           reg.passages_test - (select count(*) from public.passages ps
                                 where ps.contenu_id = c.id and not coalesce(ps.est_rappel, false)
                                   and ps.statut in ('assigne', 'valide_par_poster', 'publie')) as besoin
      from public.contenus c
      join public.contenu_labels cl on cl.contenu_id = c.id
      join lab on lab.id = cl.label_id
      join public.bleo_familles f on f.id = c.famille_id
      cross join reg
     where c.statut = 'valide' and c.import_statut = 'done' and c.etat_bleo = 'a_juger'
       and (f.racine_contenu_id = c.id or c.accroche_norm is distinct from f.accroche_norm)
  ),
  tests as (
    select label_id,
           count(*) filter (where not podz and age <= age_max)::int as imports,
           count(*) filter (where not podz and age < frais)::int as imports_frais,
           count(*) filter (where not podz and age > age_max)::int as imports_trop_vieux,
           count(*) filter (where podz and type = 'remake')::int as remakes,
           count(*) filter (where podz and type = 'full_test')::int as full_tests,
           count(*) filter (where podz and type not in ('remake', 'full_test'))::int as autres_podz,
           coalesce(sum(besoin) filter (where podz or age <= age_max), 0)::int as tests_restants
      from t where besoin > 0 group by 1
  ),
  comptes as (
    select k.label_id, lower(c.langue) as cle, min(c.langue) as langue, count(*)::int as n
      from public.compte_labels k
      join public.comptes c on c.id = k.compte_id and c.is_active and c.langue is not null
      join lab on lab.id = k.label_id
     group by 1, 2
  ),
  recolte as (
    select cl.label_id, lower(v.langue) as cle, count(*)::int as gagnants, count(*) filter (where v.n_post = 0)::int as a_prendre
      from public.bleo_valeurs v
      join public.contenus c on c.id = v.contenu_id
      join public.contenu_labels cl on cl.contenu_id = c.id
      join lab on lab.id = cl.label_id
      left join public.bleo_familles f on f.id = c.famille_id
     where c.statut = 'valide' and c.etat_bleo = 'juge' and v.valeur > 0
       and (case when coalesce(c.verdict, 'en_attente') = 'en_attente' and f.verdict = 'gagnante' then 'gagnant'
                 else coalesce(c.verdict, 'en_attente') end) = 'gagnant'
     group by 1, 2
  ),
  langues as (
    select k.label_id,
           jsonb_agg(jsonb_build_object('langue', k.langue, 'comptes', k.n, 'gagnants', coalesce(r.gagnants, 0),
                                        'a_prendre', coalesce(r.a_prendre, 0)) order by coalesce(r.a_prendre, 0) desc, k.langue) as langues
      from comptes k left join recolte r on r.label_id = k.label_id and r.cle = k.cle
     group by 1
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'label_id', lab.id,
           'imports', coalesce(x.imports, 0), 'imports_frais', coalesce(x.imports_frais, 0),
           'imports_trop_vieux', coalesce(x.imports_trop_vieux, 0),
           'remakes', coalesce(x.remakes, 0), 'full_tests', coalesce(x.full_tests, 0), 'autres_podz', coalesce(x.autres_podz, 0),
           'tests_restants', coalesce(x.tests_restants, 0),
           'langues', coalesce(g.langues, '[]'::jsonb))), '[]'::jsonb)
    from lab
    left join tests x on x.label_id = lab.id
    left join langues g on g.label_id = lab.id;
$$;

revoke all on function public.labels_stock(uuid) from public, anon;
grant execute on function public.labels_stock(uuid) to authenticated, service_role;

comment on function public.labels_stock(uuid) is
  'Page Labels (1015) : par label (ou pour un seul), les contenus encore à tester (imports, frais, trop vieux, remakes, full tests, autres contenus de podz, passages de test restants) et, par langue où il a un compte actif, les gagnants et la récolte à prendre. Règles du tirage BLEO. Admins seulement.';

-- ✅ Appliquée le 2026-12-08 (MCP). Vérifié sur la base : History, 192 imports à tester (58 frais, 367 passages
-- de test), 794 récoltes à prendre sur 20 langues ; les mêmes chiffres que la requête de 0997.
