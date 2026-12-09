-- 1021 : la grille des labels montre une image de la bibliothèque quand le label n'a rien posté en 30 jours
-- (demande de Max du 8/12 : « pourquoi je vois pas les images là ? si y'a rien de posté c'est pas grave, tu mets
-- parmi ce qui est en bibliothèque »).
--
-- AVANT (1014). La couverture d'une carte était la 1re slide du post le plus vu des 30 derniers jours (anglais, puis
-- français) ; sans post, la carte restait grise (« No post in 30 days ») : 18 labels le 8/12, dont 9 avec des
-- contenus prêts (medical_study 58, alpha_male_film 49, biomechanic_run 38…) et Hook avec 8 220 images en banque.
--
-- DÉSORMAIS, sans post en 30 jours, la couverture est prise dans la bibliothèque du label, dans cet ordre :
--   1. la 1re slide d'un de ses contenus (`structure_slides`, comme `label_podz_apercu`) : un contenu validé
--      d'abord, le plus vu chez nous (tous temps), puis le plus récent ; à défaut, un brouillon ; jamais un rejeté ;
--   2. sinon, l'image la plus récente de sa banque (`media_labels`).
-- `couverture_source` dit d'où elle vient : `post`, `bibliotheque` ou `banque` (nul : rien). La carte le dit d'un
-- badge ; les chiffres (vues, médiane…) ne changent pas. Le reste de la fonction est celui de 1014.
--
-- Retour arrière : réappliquer `labels_grille` de 1014.

set lock_timeout = '5s';

create or replace function public.labels_grille()
returns jsonb
language sql
stable
security definer
set search_path to 'public'
as $function$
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
  ),
  -- 1021 : les labels sans post en 30 jours prennent une image de leur bibliothèque.
  sans_couverture as (
    select l.id as label_id from public.labels l
     where public.is_admin_strict() and not exists (select 1 from couverture cv where cv.label_id = l.id)
  ),
  bibliotheque as (
    select distinct on (cl.label_id) cl.label_id, m.url
      from sans_couverture s
      join public.contenu_labels cl on cl.label_id = s.label_id
      join public.contenus c on c.id = cl.contenu_id and c.statut <> 'rejete'
      join public.media_library m on m.id = nullif(c.structure_slides -> 0 ->> 'media_id', '')::uuid and m.url is not null
     order by cl.label_id, (c.statut = 'valide') desc,
              (select sum(p.vues) from public.passages p where p.contenu_id = c.id and p.statut = 'publie') desc nulls last,
              c.created_at desc
  ),
  banque as (
    select distinct on (ml.label_id) ml.label_id, m.url
      from sans_couverture s
      join public.media_labels ml on ml.label_id = s.label_id
      join public.media_library m on m.id = ml.media_id and m.url is not null
     where not exists (select 1 from bibliotheque b where b.label_id = s.label_id)
     order by ml.label_id, m.created_at desc
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'label_id', l.id,
           'posts', coalesce(r.posts, 0), 'vues', coalesce(r.vues, 0), 'mediane', r.mediane,
           'percees', coalesce(r.percees, 0), 'meilleure', r.meilleure,
           'comptes', coalesce(c.n, 0),
           'forme_recente', f.recente, 'forme_n_recente', coalesce(f.n_recente, 0),
           'forme_avant', f.avant, 'forme_n_avant', coalesce(f.n_avant, 0),
           'couverture', coalesce(cv.url, bi.url, ba.url), 'couverture_langue', cv.langue,
           'couverture_source', case when cv.url is not null then 'post' when bi.url is not null then 'bibliotheque'
                                     when ba.url is not null then 'banque' end)), '[]'::jsonb)
    from public.labels l
    left join resume r on r.label_id = l.id
    left join forme f on f.label_id = l.id
    left join comptes c on c.label_id = l.id
    left join couverture cv on cv.label_id = l.id
    left join bibliotheque bi on bi.label_id = l.id
    left join banque ba on ba.label_id = l.id
   where public.is_admin_strict();
$function$;
