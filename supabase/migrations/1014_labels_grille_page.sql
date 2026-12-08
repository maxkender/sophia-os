-- 1014 (08/12, Adrien : « une vue grid des labels, et cliquer sur un label ouvre sa page en entier, avec des
-- exemples en anglais et en français, les slides où l'appli est placée, les vues, la forme, l'évolution ») :
-- deux lectures pour la page Labels & applications.
--
-- 1. labels_grille() : une ligne par label, pour sa carte dans la grille. Posts, vues, médiane et percées des
--    30 derniers jours, comptes actifs, forme, et la couverture de son post le plus vu (anglais puis français
--    d'abord, sinon la langue la plus vue).
-- 2. label_page(p_label) : la page d'un label. Les vues par jour de publication sur 30 jours, le détail par
--    langue, la forme, et ses posts les plus vus par langue (90 jours) avec toutes leurs slides : image, texte
--    et la slide où l'application est placée.
--
-- Un post appartient au label de son CONTENU (contenu_labels ; un contenu n'a qu'un label). Posts publiés et
-- mesurés, hors rappels J+7, comme le détail des comptes de la page.
--
-- La forme compare à âge égal : la médiane des vues À 3 JOURS (passage_vues_jalons, 0514) des posts des 7 derniers
-- jours mesurables (publiés il y a 3 à 10 jours) contre celle des 7 jours d'avant (10 à 17 jours). Comparer les
-- vues du jour donnerait toujours « en baisse » : un post d'hier n'a pas fini de monter.
--
-- Additif : deux fonctions de lecture, admins seulement. Aucune table touchée.
-- Retour arrière : drop function public.labels_grille(); drop function public.label_page(uuid);

create or replace function public.labels_grille()
returns jsonb
language sql
stable
security definer
set search_path to 'public'
as $$
  with posts as (
    select cl.label_id, p.id, p.vues, p.langue, p.post_id, p.compte_id, p.publie_at
      from public.passages p
      join public.contenu_labels cl on cl.contenu_id = p.contenu_id
     where p.statut = 'publie' and p.vues is not null and not coalesce(p.est_rappel, false)
       and p.publie_at >= now() - interval '30 days'
       and public.is_admin_strict()
  ),
  resume as (
    select label_id, count(*)::integer as posts, sum(vues)::bigint as vues,
           round(percentile_cont(0.5) within group (order by vues))::integer as mediane,
           count(*) filter (where vues >= 30000)::integer as percees,
           max(vues)::integer as meilleure
      from posts group by 1
  ),
  forme as (
    select cl.label_id,
           round(percentile_cont(0.5) within group (order by j.vues) filter (where p.publie_at >= now() - interval '10 days'))::integer as recente,
           count(*) filter (where p.publie_at >= now() - interval '10 days')::integer as n_recente,
           round(percentile_cont(0.5) within group (order by j.vues) filter (where p.publie_at < now() - interval '10 days'))::integer as avant,
           count(*) filter (where p.publie_at < now() - interval '10 days')::integer as n_avant
      from public.passages p
      join public.contenu_labels cl on cl.contenu_id = p.contenu_id
      join public.passage_vues_jalons j on j.passage_id = p.id and j.age_jours = 3 and j.vues is not null
     where p.statut = 'publie' and not coalesce(p.est_rappel, false)
       and p.publie_at >= now() - interval '17 days' and p.publie_at < now() - interval '3 days'
       and public.is_admin_strict()
     group by 1
  ),
  comptes as (
    select k.label_id, count(*)::integer as n
      from public.compte_labels k join public.comptes c on c.id = k.compte_id and c.is_active
     where public.is_admin_strict()
     group by 1
  ),
  couverture as (
    select distinct on (po.label_id) po.label_id, m.url, po.langue, po.vues
      from posts po
      join public.post_slides s on s.post_id = po.post_id and s.position = 1
      join public.media_library m on m.id = s.media_id and m.url is not null
     order by po.label_id, (case po.langue when 'en' then 0 when 'fr' then 1 else 2 end), po.vues desc
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'label_id', l.id,
           'posts', coalesce(r.posts, 0), 'vues', coalesce(r.vues, 0), 'mediane', r.mediane,
           'percees', coalesce(r.percees, 0), 'meilleure', r.meilleure,
           'comptes', coalesce(c.n, 0),
           'forme_recente', f.recente, 'forme_n_recente', coalesce(f.n_recente, 0),
           'forme_avant', f.avant, 'forme_n_avant', coalesce(f.n_avant, 0),
           'couverture', cv.url, 'couverture_langue', cv.langue)), '[]'::jsonb)
    from public.labels l
    left join resume r on r.label_id = l.id
    left join forme f on f.label_id = l.id
    left join comptes c on c.label_id = l.id
    left join couverture cv on cv.label_id = l.id
   where public.is_admin_strict();
$$;

revoke all on function public.labels_grille() from public, anon;
grant execute on function public.labels_grille() to authenticated, service_role;

comment on function public.labels_grille() is
  'Page Labels (1014) : par label, posts, vues, médiane et percées des 30 derniers jours, comptes actifs, forme (médiane des vues à 3 jours, 7 jours contre les 7 d''avant) et couverture du post le plus vu (en, fr d''abord). Admins seulement.';

create or replace function public.label_page(p_label uuid)
returns jsonb
language sql
stable
security definer
set search_path to 'public'
as $$
  with posts as (
    select p.id, p.vues, p.likes, p.partages, p.langue, p.post_id, p.compte_id, p.publie_at, p.publie_url,
           p.application_id, p.contenu_id
      from public.passages p
      join public.contenu_labels cl on cl.contenu_id = p.contenu_id and cl.label_id = p_label
     where p.statut = 'publie' and p.vues is not null and not coalesce(p.est_rappel, false)
       and p.publie_at >= now() - interval '90 days'
       and public.is_admin_strict()
  ),
  recents as (select * from posts where publie_at >= now() - interval '30 days'),
  jours as (
    select (publie_at at time zone 'Europe/Paris')::date as jour, count(*)::integer as posts, sum(vues)::bigint as vues,
           round(percentile_cont(0.5) within group (order by vues))::integer as mediane
      from recents group by 1
  ),
  langues as (
    select langue, count(*)::integer as posts, sum(vues)::bigint as vues,
           round(percentile_cont(0.5) within group (order by vues))::integer as mediane,
           count(*) filter (where vues >= 30000)::integer as percees,
           count(distinct compte_id)::integer as comptes
      from recents group by 1
  ),
  forme as (
    select round(percentile_cont(0.5) within group (order by j.vues) filter (where p.publie_at >= now() - interval '10 days'))::integer as recente,
           count(*) filter (where p.publie_at >= now() - interval '10 days')::integer as n_recente,
           round(percentile_cont(0.5) within group (order by j.vues) filter (where p.publie_at < now() - interval '10 days'))::integer as avant,
           count(*) filter (where p.publie_at < now() - interval '10 days')::integer as n_avant
      from posts p
      join public.passage_vues_jalons j on j.passage_id = p.id and j.age_jours = 3 and j.vues is not null
     where p.publie_at >= now() - interval '17 days' and p.publie_at < now() - interval '3 days'
  ),
  classes as (
    select po.*, row_number() over (partition by po.langue order by po.vues desc, po.publie_at desc) as rang
      from posts po
  ),
  exemples as (
    select c.id, c.langue, c.vues, c.likes, c.partages, c.publie_at, c.publie_url, c.application_id, c.rang,
           k.handle_tiktok as handle, ct.titre,
           coalesce((select jsonb_agg(jsonb_build_object('position', s.position, 'url', m.url, 'texte', s.texte_overlay,
                                                          'appli', coalesce(s.position_sophia, false)) order by s.position)
                       from public.post_slides s
                       left join public.media_library m on m.id = s.media_id
                      where s.post_id = c.post_id), '[]'::jsonb) as slides
      from classes c
      left join public.comptes k on k.id = c.compte_id
      left join public.contenus ct on ct.id = c.contenu_id
     where c.rang <= (case when c.langue in ('en', 'fr') then 6 else 2 end)
  )
  select jsonb_build_object(
    'jours', coalesce((select jsonb_agg(jsonb_build_object('jour', jour, 'posts', posts, 'vues', vues, 'mediane', mediane) order by jour) from jours), '[]'::jsonb),
    'langues', coalesce((select jsonb_agg(jsonb_build_object('langue', langue, 'posts', posts, 'vues', vues, 'mediane', mediane, 'percees', percees, 'comptes', comptes) order by vues desc) from langues), '[]'::jsonb),
    'forme', (select jsonb_build_object('recente', recente, 'n_recente', n_recente, 'avant', avant, 'n_avant', n_avant) from forme),
    'exemples', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'langue', langue, 'vues', vues, 'likes', likes, 'partages', partages,
                                                             'publie_at', publie_at, 'publie_url', publie_url, 'application_id', application_id,
                                                             'handle', handle, 'titre', titre, 'slides', slides)
                                          order by langue, rang) from exemples), '[]'::jsonb));
$$;

revoke all on function public.label_page(uuid) from public, anon;
grant execute on function public.label_page(uuid) to authenticated, service_role;

comment on function public.label_page(uuid) is
  'Page d''un label (1014) : vues par jour de publication et par langue sur 30 jours, forme (médiane des vues à 3 jours, 7 jours contre les 7 d''avant), et ses posts les plus vus par langue sur 90 jours (6 en anglais et en français, 2 ailleurs) avec toutes leurs slides (image, texte, slide de l''application). Admins seulement.';

-- ✅ Appliquée le 2026-12-08 (MCP). Vérifié sur la base : 85 labels rendus par la grille ; pour History, 21 jours
-- de publication, 17 langues, 37 exemples (6 en anglais, 2 en français publiés), chacun avec sa slide d'appli.
