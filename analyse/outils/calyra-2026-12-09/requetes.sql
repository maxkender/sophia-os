-- Calyra, point du 09/12. Lecture seule : à lancer dans
--   begin; set transaction read only; ... ; rollback;
-- Calyra = application_id '00000000-0000-4000-8000-000000000006'.
-- Attention : depuis V2 (7/12), le dernier relevé tombe vers J+1 (~21 h) pour
-- les posts récents. Ne comparer que des posts relevés au même âge.

-- 1 · Par jour et par appli (Calyra, Artura, Sophia), hors rappels.
select date_trunc('day', p.publie_at)::date as jour, coalesce(a.slug,'sophia') as app,
       count(*) posts, count(p.vues) mesures,
       percentile_cont(0.5) within group (order by p.vues)::int mediane,
       count(*) filter (where p.vues >= 10000) ge10k,
       count(distinct p.compte_id) comptes
from passages p left join applications a on a.id = p.application_id
where p.statut = 'publie' and p.publie_at > now() - interval '24 days'
  and not coalesce(p.est_rappel, false)
  and coalesce(a.slug,'sophia') in ('calyra','artura','sophia')
group by 1, 2 order by 2, 1;

-- 2 · À âge de compte égal (jours depuis le premier post du compte).
with first_post as (
  select compte_id, min(publie_at) premier from passages where statut = 'publie' group by 1
), x as (
  select p.compte_id, coalesce(a.slug,'sophia') app, p.vues,
         floor(extract(epoch from p.publie_at - f.premier) / 86400)::int as jour_n
  from passages p join first_post f using (compte_id)
  left join applications a on a.id = p.application_id
  where p.statut = 'publie' and not coalesce(p.est_rappel, false) and p.vues is not null
    and f.premier > now() - interval '70 days' and p.publie_at < now() - interval '1 day'
)
select app, case when jour_n <= 2 then '0-2' when jour_n <= 5 then '3-5' when jour_n <= 9 then '6-9'
                 when jour_n <= 14 then '10-14' else '15-30' end tranche,
       count(*) posts, count(distinct compte_id) comptes,
       percentile_cont(0.5) within group (order by vues)::int med,
       round(100.0 * count(*) filter (where vues >= 10000) / count(*), 1) pct10k,
       round(100.0 * count(*) filter (where vues < 100) / count(*), 1) pct_m100
from x where jour_n <= 30 and app in ('calyra','artura','sophia')
group by 1, 2 order by 1, min(jour_n);

-- 3 · Comptes morts ou bridés (médiane < 100 sur au moins 3 posts, 10 jours).
with x as (
  select coalesce(a.slug,'sophia') app, p.compte_id, count(*) posts,
         percentile_cont(0.5) within group (order by p.vues) med
  from passages p left join applications a on a.id = p.application_id
  where p.statut = 'publie' and not coalesce(p.est_rappel, false) and p.vues is not null
    and p.publie_at between now() - interval '10 days' and now() - interval '1 day'
  group by 1, 2
)
select app, count(*) filter (where posts >= 3) comptes,
       count(*) filter (where posts >= 3 and med < 100) morts,
       round(100.0 * count(*) filter (where posts >= 3 and med < 100)
             / nullif(count(*) filter (where posts >= 3), 0), 1) pct_morts
from x where app in ('sophia','artura','calyra') group by 1;

-- 4 · Accroches avec un poids (« Julio 2025 / 93 kg ») contre les autres.
with p as (
  select p.vues, p.compte_id,
         (select string_agg(s->>'texte_overlay', ' ') from jsonb_array_elements(p.slides) s) txt,
         p.slides->0->>'texte_overlay' acc
  from passages p
  where p.statut = 'publie' and p.application_id = '00000000-0000-4000-8000-000000000006'
    and not coalesce(p.est_rappel, false) and p.vues is not null
    and p.publie_at < now() - interval '1 day'
)
select case when acc ~* '\d+\s*(kg|κιλά|kilo|lbs|kilogram|кг|קילו|kiló)' then 'accroche_avec_poids'
            when txt ~* '\d+\s*(kg|κιλά|kilo|lbs|kilogram|кг|קילו|kiló)' then 'poids_dans_slides'
            else 'sans_poids' end as type,
       count(*) n, count(distinct compte_id) comptes,
       percentile_cont(0.5) within group (order by vues)::int med,
       round(100.0 * count(*) filter (where vues < 20) / count(*), 1) pct_m20,
       round(100.0 * count(*) filter (where vues < 100) / count(*), 1) pct_m100,
       round(100.0 * count(*) filter (where vues >= 10000) / count(*), 1) pct10k
from p group by 1 order by 1;

-- 5 · Par label et par langue : reprendre 04_labels.sql et 03_langues.sql
--     filtrés sur application_id Calyra.
