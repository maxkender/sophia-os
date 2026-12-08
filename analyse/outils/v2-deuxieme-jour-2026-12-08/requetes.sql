-- Deuxième jour de BLEO V2 (posts du 7/12) dans les 7 labels anciens, à J1 (suivi P77, 08/12). Lecture seule.
-- La photo J1 de 4 h 05 (Paris) n'a pris que 56 % des posts du 7/12 (P106) : le relevé de nuit a duré jusqu'à 7 h 11.
-- « v1 » = la photo J1 si elle existe, sinon, pour les posts du 7/12, les vues relevées entre 4 h 05 et 7 h 30 (Paris).

-- 1) Labels anciens par période : photo J1 seule, mêmes comptes que ceux photographiés le 7/12, et J1 complété.
with labs as (select id label_id from labels where nom in ('smart_girl','alpha_male','alpha_male_yellow','beau_smart_girl','RH','weird_alpha','clean_study')),
p as (
  select p.id, p.compte_id, (p.publie_at at time zone 'Europe/Paris')::date jour, p.publie_at, p.vues, p.stats_maj_at, j.vues v1, j.releve_at
    from passages p join contenus c on c.id=p.contenu_id
    join lateral (select min(cl.label_id::text)::uuid lid from contenu_labels cl where cl.contenu_id=c.id) x on true
    left join passage_vues_jalons j on j.passage_id=p.id and j.age_jours=1
   where x.lid in (select label_id from labs) and p.statut='publie' and not coalesce(p.est_rappel,false)
     and p.publie_at >= '2026-11-30 23:00+00' and p.publie_at < '2026-12-07 23:00+00'),
a as (select distinct compte_id from p where jour='2026-12-07' and v1 is not null),
q as (
  select p.*, p.compte_id in (select compte_id from a) dans_a,
    case when v1 is not null then v1
         when jour='2026-12-07' and stats_maj_at >= '2026-12-08 03:05+00' and stats_maj_at < '2026-12-08 06:30+00' then vues end v1_tard,
    case when v1 is not null then extract(epoch from releve_at-publie_at)/3600
         when jour='2026-12-07' and stats_maj_at >= '2026-12-08 03:05+00' and stats_maj_at < '2026-12-08 06:30+00' then extract(epoch from stats_maj_at-publie_at)/3600 end age_tard
  from p)
select case when jour='2026-12-07' then 'c_07/12' when jour='2026-12-06' then 'b_06/12' else 'a_01-05/12' end per,
  count(*) n, count(v1) n_v1, percentile_cont(0.5) within group (order by v1) med_v1,
  round(100.0*avg((v1>=1000)::int) filter (where v1 is not null),1) pct1k, round(100.0*avg((v1>=10000)::int) filter (where v1 is not null),2) pct10k,
  count(v1) filter (where dans_a) n_a, round(100.0*avg((v1>=1000)::int) filter (where v1 is not null and dans_a),1) pct1k_a,
  count(v1_tard) n_tard, percentile_cont(0.5) within group (order by v1_tard) med_tard,
  round(100.0*avg((v1_tard>=1000)::int) filter (where v1_tard is not null),1) pct1k_tard,
  count(*) filter (where v1_tard>=10000) n10k_tard, round(100.0*avg((v1_tard>=10000)::int) filter (where v1_tard is not null),2) pct10k_tard,
  round((percentile_cont(0.5) within group (order by age_tard))::numeric,1) age_h
from q group by 1 order by 1;

-- 2) Témoins : imports des autres labels et podz, mêmes mesures (J1 complété pour le 7/12).
--    Reprendre p et q de la requête 1 sans le filtre sur les labels anciens, avec
--    grp = case when label ancien then 'anciens' when c.pod is not null then 'podz' else 'imports' end, et grouper par grp, période.

-- 3) Labels anciens par type de créneau (classement de v2-premier-jour-2026-12-07, requête 3), J1 complété.
with labs as (select id label_id from labels where nom in ('smart_girl','alpha_male','alpha_male_yellow','beau_smart_girl','RH','weird_alpha','clean_study')),
p as (
  select p.id, p.contenu_id, lower(p.langue) langue, p.publie_at, p.file_bleo, c.pod is not null podz,
    (p.publie_at at time zone 'Europe/Paris')::date jour,
    case when j.vues is not null then j.vues
         when (p.publie_at at time zone 'Europe/Paris')::date='2026-12-07' and p.stats_maj_at >= '2026-12-08 03:05+00' and p.stats_maj_at < '2026-12-08 06:30+00' then p.vues end v1
    from passages p join contenus c on c.id=p.contenu_id
    join lateral (select min(cl.label_id::text)::uuid lid from contenu_labels cl where cl.contenu_id=c.id) x on true
    left join passage_vues_jalons j on j.passage_id=p.id and j.age_jours=1
   where x.lid in (select label_id from labs) and p.statut='publie' and not coalesce(p.est_rappel,false)
     and p.publie_at >= '2026-11-30 23:00+00' and p.publie_at < '2026-12-07 23:00+00'),
k as (
  select p.*,
    exists (select 1 from passages q where q.contenu_id=p.contenu_id and q.statut='publie' and q.vues>=10000 and q.publie_at <= p.publie_at - interval '2 days') a10k,
    not exists (select 1 from passages q where q.contenu_id=p.contenu_id and q.statut='publie' and lower(q.langue)=p.langue and q.publie_at < p.publie_at) neuve
  from p),
t as (select *, case when file_bleo='juger' and podz then '5_full_test_podz' when file_bleo='juger' then '4_test_import'
   when a10k and neuve then '1_10k_neuve' when a10k then '2_10k_servi' else '3_sans10k' end typ from k)
select typ, case when jour='2026-12-07' then 'c_07/12' when jour='2026-12-06' then 'b_06/12' else 'a_01-05/12' end per,
  round(count(*)::numeric/count(distinct jour),0) par_jour, count(v1) n_v1, percentile_cont(0.5) within group (order by v1) med,
  round(100.0*avg((v1>=1000)::int) filter (where v1 is not null),1) pct1k,
  count(*) filter (where v1>=10000) n10k, round(100.0*avg((v1>=10000)::int) filter (where v1 is not null),1) pct10k
from t group by 1,2 order by 1,2;

-- 4) 10 k en langue neuve : force des contenus servis (meilleur post avant, part à 100 k, deux 10 k avant),
--    langues déjà faites, part des grandes langues (en, es, fr, de, pt, it), et queue J1 (3 k, 5 k, 10 k).
--    Même p que la requête 3 (sans les tests), puis :
--    best_avant = max(vues) des passages du contenu publiés 2 jours avant ou plus ; garder best_avant >= 10000 et neuve.
