-- 09/12 (Max) : « pas besoin d'exactement ressembler », « l'idée c'est surtout que ça colle pour l'app, c'est le plus
-- important ». La consigne des sujets « Sources pour le label … » ne demande plus que les comptes RESSEMBLENT aux
-- modèles (même format, même ton) : règle d'or, le compte colle à l'app servie par le label ; des sujets proches et le
-- même public suffisent. Seul le texte de la consigne change (même fonction que 1027, mêmes droits).
create or replace function public.sources_sujets_du_jour(
  p_jour date default current_date,
  p_nb integer default 10,
  p_executer boolean default false)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_marque constant text := '(auto:sujets_du_jour)';
  v_jour date := coalesce(p_jour, current_date);
  v_nb integer := least(greatest(coalesce(p_nb, 10), 0), 30);
  v_deja integer;
  v_reste integer;
  v_lignes jsonb;
  v_ligne jsonb;
  s public.sources_sujets;
  v_crees jsonb := '[]'::jsonb;
begin
  if p_executer then
    -- Deux appels en même temps ne créent pas deux fois les mêmes sujets.
    perform pg_advisory_xact_lock(hashtext('sources_sujets_du_jour'));
  end if;

  -- Les sujets automatiques déjà créés pour ce jour (annulés compris) : idempotence.
  select count(*) into v_deja
    from sources_sujets
   where jour = v_jour and label_id is not null
     and sujet like 'Sources pour le label %' and consigne like '%' || v_marque;
  v_reste := greatest(v_nb - v_deja, 0);

  with perf as (
    select compte_reference_id, perf_moyenne from piste_comptes_reference
  ),
  base as (
    select l.id as label_id, l.nom, l.slug, l.genre, l.application_id,
           (select a.nom from applications a where a.id = l.application_id) as application,
           lr.demande_jour, lr.reserve_jours,
           (select count(*) from compte_reference_labels crl
              join comptes_reference r on r.id = crl.compte_reference_id and r.is_active
             where crl.label_id = l.id) as sources,
           (select count(*) from sources_candidats c
             where c.label_id = l.id and c.created_at > now() - interval '7 days') as propositions_7j,
           exists (select 1 from sources_sujets su
                    where su.label_id = l.id and su.jour between v_jour - 3 and v_jour) as sujet_recent,
           -- Les modèles : ses sources actives, les meilleures d'abord (5 au plus), complétées jusqu'à 3 par ses
           -- comptes de la Bible.
           (select coalesce(jsonb_agg(m.handle order by m.rang), '[]'::jsonb) from (
              select x.handle, x.prio,
                     row_number() over (order by x.prio, x.perf desc nulls last, x.handle) as rang
                from (
                  (select distinct on (lower(ltrim(btrim(r.handle_tiktok), '@')))
                         lower(ltrim(btrim(r.handle_tiktok), '@')) as handle, 1 as prio, p.perf_moyenne as perf
                    from compte_reference_labels crl
                    join comptes_reference r on r.id = crl.compte_reference_id and r.is_active
                    left join perf p on p.compte_reference_id = r.id
                   where crl.label_id = l.id and coalesce(btrim(r.handle_tiktok), '') <> ''
                   order by lower(ltrim(btrim(r.handle_tiktok), '@')), p.perf_moyenne desc nulls last)
                  union all
                  (select distinct on (lower(ltrim(btrim(b.handle), '@')))
                         lower(ltrim(btrim(b.handle), '@')), 2, b.vues_mediane::double precision
                    from bible_comptes b
                   where b.label_id = l.id and b.supprime_at is null and coalesce(btrim(b.handle), '') <> ''
                     and not exists (
                       select 1 from compte_reference_labels crl2
                         join comptes_reference r2 on r2.id = crl2.compte_reference_id and r2.is_active
                        where crl2.label_id = l.id
                          and lower(ltrim(btrim(r2.handle_tiktok), '@')) = lower(ltrim(btrim(b.handle), '@')))
                   order by lower(ltrim(btrim(b.handle), '@')), b.vues_mediane desc nulls last)
                ) x
            ) m
            where (m.prio = 1 and m.rang <= 5) or (m.prio = 2 and m.rang <= 3)) as modeles,
           -- Les langues de nos comptes actifs sur le label, les plus servies d'abord.
           (select array_agg(z.lg order by z.n desc, z.lg) from (
              select lower(btrim(co.langue)) as lg, count(*) as n
                from compte_labels cl
                join comptes co on co.id = cl.compte_id and co.is_active
               where cl.label_id = l.id and coalesce(btrim(co.langue), '') <> ''
               group by 1) z) as langues
      from labels l
      join label_reserve lr on lr.label_id = l.id
     where l.palier_podz is null
       and l.format = 'slideshow'
       and lr.demande_jour > 0
       -- Un label qui a déjà un sujet en cours n'en reçoit pas un deuxième.
       and not exists (select 1 from sources_sujets su
                        where su.label_id = l.id and su.statut in ('en_attente', 'pris'))
       -- Ni un deuxième sujet le même jour (idempotence, même si le premier est déjà fait ou annulé).
       and not exists (select 1 from sources_sujets su
                        where su.label_id = l.id and su.jour = v_jour)
  ),
  score as (
    select b.*,
           round(35 * sqrt(least(b.demande_jour, 200) / 200.0), 1) as p_demande,
           round(15 / (1 + coalesce(b.reserve_jours, 0) / 7.0), 1) as p_reserve,
           round(15 / (1 + b.sources / 3.0), 1) as p_sources,
           round(10 / (1 + b.propositions_7j / 3.0), 1) as p_propositions,
           case when b.sujet_recent then -60 else 0 end::numeric as p_rotation
      from base b
     where jsonb_array_length(b.modeles) > 0
  ),
  total as (
    select sc.*,
           sc.p_demande + sc.p_reserve + sc.p_sources + sc.p_propositions + sc.p_rotation as score
      from score sc
  ),
  rang as (
    select t.*,
           -- Le rang du label dans son appli : les 2 premiers de chaque appli passent d'abord.
           row_number() over (partition by t.application_id
                              order by t.score desc, t.demande_jour desc, t.slug) as rang_appli
      from total t
  ),
  choix as (
    select sc.*,
           coalesce(sc.langues, array['en']) as langues_sujet,
           (select string_agg('@' || h, ', ' order by o) from jsonb_array_elements_text(sc.modeles) with ordinality t(h, o)) as modeles_txt
      from rang sc
     order by (sc.rang_appli <= 2) desc, sc.score desc, sc.demande_jour desc, sc.slug
     limit v_reste
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'label_id', c.label_id,
           'slug', c.slug,
           'application', c.application,
           'part_appli', c.rang_appli <= 2,
           'score', c.score,
           'parts', jsonb_build_object(
             'p_demande', c.p_demande, 'p_reserve', c.p_reserve, 'p_sources', c.p_sources,
             'p_propositions', c.p_propositions, 'p_rotation', c.p_rotation,
             'demande_jour', c.demande_jour, 'reserve_jours', c.reserve_jours, 'sources', c.sources,
             'propositions_7j', c.propositions_7j, 'sujet_recent', c.sujet_recent),
           'modeles', c.modeles,
           'sujet', format('Sources pour le label %s (%s)', c.nom, c.slug),
           'consigne', format(
             'Trouve de nouveaux comptes TikTok à slideshows, sources pour le label %s (%s)%s. '
             'Ses modèles (ses meilleures sources) : %s. Avant de chercher, lis au moins 3 slides d''un modèle. '
             'RÈGLE D''OR : le compte doit coller à l''app servie par le label (%s) : ses sujets mènent naturellement vers l''app '
             '(un public qui pourrait la télécharger, des thèmes où la slide de l''app a du sens). Pas besoin de ressembler '
             'exactement aux modèles : des sujets proches et le même public suffisent, même si le format ou le ton diffèrent. '
             'Écarte un compte qui fait des vues mais ne colle pas à l''app (ex. « how to look rich » pour smart_girl). '
             'Slideshows seulement. Pas de psychologie ni de règles d''homme si le label n''en est pas. '
             'Jamais un compte déjà dans la Bible, dans nos comptes ou déjà proposé. '
             'Chaque carte porte ce label (label_id) et le nomme dans « pourquoi ». '
             'Langues de nos comptes sur ce label, les plus servies d''abord : %s. '
             'Le label aujourd''hui : %s passages par jour, %s jours de réserve, %s sources, %s cartes en 7 jours. %s',
             c.nom, c.slug,
             case c.genre when 'femme' then ', public féminin' when 'homme' then ', public masculin' else '' end,
             c.modeles_txt,
             coalesce(c.application, 'Sophia'),
             array_to_string(c.langues_sujet[1:8], ', ')
               || case when cardinality(c.langues_sujet) > 8
                       then format(' (et %s autres : voir les langues du sujet)', cardinality(c.langues_sujet) - 8)
                       else '' end,
             round(c.demande_jour)::int, coalesce(c.reserve_jours::text, '?'), c.sources, c.propositions_7j,
             v_marque),
           'langues', to_jsonb(c.langues_sujet),
           'budget_usd', 2.5,
           'cartes_max', 3,
           'jour', v_jour)
         order by c.score desc, c.demande_jour desc, c.slug), '[]'::jsonb)
    into v_lignes
    from choix c;

  if p_executer then
    for v_ligne in select e from jsonb_array_elements(v_lignes) e loop
      s := public.sources_sujet_ajouter(
             v_ligne->>'sujet',
             v_ligne->>'consigne',
             array(select jsonb_array_elements_text(v_ligne->'langues')),
             (v_ligne->>'label_id')::uuid,
             2.5,
             3,
             v_jour);
      v_crees := v_crees || jsonb_build_object('id', s.id, 'slug', v_ligne->>'slug', 'jour', s.jour);
    end loop;
  end if;

  return jsonb_build_object(
    'jour', v_jour,
    'executer', p_executer,
    'nb', v_nb,
    'deja_crees', v_deja,
    'lignes', v_lignes,
    'crees', v_crees);
end;
$function$;

comment on function public.sources_sujets_du_jour(date, integer, boolean) is
  'Sources (1027) : choisit jusqu''à p_nb labels d''import (demande, réserve basse, peu de sources, peu de cartes récentes, rotation sur 3 jours) et leur prépare un sujet d''éclaireur qui nomme leurs modèles. au moins 2 par appli, puis les meilleurs scores. p_executer = false : rend les lignes sans rien écrire ; true : les crée par sources_sujet_ajouter (2,50 $, 3 cartes), idempotente par jour. Tâche planifiée sources-sujets-du-jour à 5 h 40 UTC.';

revoke all on function public.sources_sujets_du_jour(date, integer, boolean) from public, anon, authenticated;
grant execute on function public.sources_sujets_du_jour(date, integer, boolean) to service_role, postgres;
