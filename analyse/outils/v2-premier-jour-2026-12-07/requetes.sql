-- Premier jour de BLEO V2 (posts du 6/12) dans les 7 labels anciens, à J+1 (rapport 2026-12-07-v2-premier-jour). Lecture seule.
-- Les vues des posts du 6/12 n'ont que ~11 h : on compare au relevé J1 (passage_vues_jalons, age_jours = 1) des jours d'avant.

-- 1) Par jour de publication : posts, médiane J1, % à 1 k et à 10 k à J1, et à J3 quand il existe.
with labs as (select id label_id, nom from labels where nom in ('smart_girl','alpha_male','alpha_male_yellow','beau_smart_girl','RH','weird_alpha','clean_study')),
p as (
  select l.nom, p.id, (p.publie_at at time zone 'Europe/Paris')::date jour,
    (select vues from passage_vues_jalons j where j.passage_id=p.id and j.age_jours=1) v1,
    (select vues from passage_vues_jalons j where j.passage_id=p.id and j.age_jours=3) v3
    from passages p join contenus c on c.id=p.contenu_id
    join lateral (select min(cl.label_id::text)::uuid lid from contenu_labels cl where cl.contenu_id=c.id) x on true
    join labs l on l.label_id=x.lid
   where p.statut='publie' and not coalesce(p.est_rappel,false) and p.publie_at >= '2026-11-22 23:00+00' and p.publie_at < '2026-12-06 23:00+00')
select jour, count(*) n, count(v1) n_v1, percentile_cont(0.5) within group (order by v1) med_v1,
  round(100.0*avg((v1>=10000)::int) filter (where v1 is not null),1) pct10k_j1,
  round(100.0*avg((v1>=1000)::int) filter (where v1 is not null),1) pct1k_j1,
  count(*) filter (where v1>=10000) n10k_j1, count(*) filter (where v3>=10000) n10k_j3,
  count(*) filter (where v1 is not null and v1<=50) n_0_50
from p group by jour order by jour;

-- 2) Témoin : mêmes mesures J1 pour les autres labels (podz et imports).
with anc as (select id from labels where nom in ('smart_girl','alpha_male','alpha_male_yellow','beau_smart_girl','RH','weird_alpha','clean_study')),
p as (
  select case when x.lid in (select id from anc) then 'anciens' when c.pod is not null then 'autres_podz' else 'autres_import' end grp,
    (p.publie_at at time zone 'Europe/Paris')::date jour,
    (select vues from passage_vues_jalons j where j.passage_id=p.id and j.age_jours=1) v1
    from passages p join contenus c on c.id=p.contenu_id
    join lateral (select min(cl.label_id::text)::uuid lid from contenu_labels cl where cl.contenu_id=c.id) x on true
   where p.statut='publie' and not coalesce(p.est_rappel,false) and p.publie_at >= '2026-11-27 23:00+00' and p.publie_at < '2026-12-06 23:00+00')
select grp, jour, count(v1) n_v1, percentile_cont(0.5) within group (order by v1) med_v1,
  round(100.0*avg((v1>=10000)::int),1) pct10k, round(100.0*avg((v1>=1000)::int),1) pct1k
from p where v1 is not null group by 1,2 order by 1,2;

-- 3) Par type de créneau (classement de la requête 2 de v2-labels-anciens-2026-12-06) : mélange et taux à J1.
--    Changer la fenêtre et ajouter v3 pour les taux J1 → J3 (base du 23/11 au 4/12, sans le 27/11 qui n'a pas de J1).
with labs as (select id label_id, nom from labels where nom in ('smart_girl','alpha_male','alpha_male_yellow','beau_smart_girl','RH','weird_alpha','clean_study')),
p as (
  select l.nom, p.id, p.contenu_id, lower(p.langue) langue, p.publie_at, p.file_bleo, c.pod is not null podz,
    (p.publie_at at time zone 'Europe/Paris')::date jour,
    (select vues from passage_vues_jalons j where j.passage_id=p.id and j.age_jours=1) v1
    from passages p join contenus c on c.id=p.contenu_id
    join lateral (select min(cl.label_id::text)::uuid lid from contenu_labels cl where cl.contenu_id=c.id) x on true
    join labs l on l.label_id=x.lid
   where p.statut='publie' and not coalesce(p.est_rappel,false) and p.publie_at >= '2026-11-27 23:00+00' and p.publie_at < '2026-12-06 23:00+00'),
k as (
  select p.*,
    exists (select 1 from passages q where q.contenu_id=p.contenu_id and q.statut='publie' and q.vues>=10000 and q.publie_at <= p.publie_at - interval '2 days') a10k,
    not exists (select 1 from passages q where q.contenu_id=p.contenu_id and q.statut='publie' and lower(q.langue)=p.langue and q.publie_at < p.publie_at) neuve
  from p where v1 is not null),
t as (select *, case when file_bleo='juger' and podz then '5_test_podz' when file_bleo='juger' then '4_test_import'
   when a10k and neuve then '1_10k_neuve' when a10k then '2_10k_servi' else '3_sans10k' end typ from k)
select case when jour='2026-12-06' then 'b_06/12' when jour>='2026-12-01' then 'a_01-05/12' else '0_28-30/11' end periode, typ,
  count(*) n, round(count(*)::numeric/count(distinct jour),0) par_jour, percentile_cont(0.5) within group (order by v1) med_v1,
  round(100.0*avg((v1>=10000)::int),1) pct10k, round(100.0*avg((v1>=1000)::int),1) pct1k
from t group by 1,2 order by 2,1;

-- 4) Par label, J1 : 28-30/11, 1-5/12, 6/12.
--    (même p que la requête 3 ; group by nom, période)

-- 5) Le creux du 1 au 5/12 vient-il des full tests sur les mêmes comptes ? Posts hors full test, comptes avec 3 full tests ou plus du 1 au 5/12 contre les autres.
with labs as (select id label_id from labels where nom in ('smart_girl','alpha_male','alpha_male_yellow','beau_smart_girl','RH','weird_alpha','clean_study')),
p as (
  select p.id, p.compte_id, (p.publie_at at time zone 'Europe/Paris')::date jour, (p.file_bleo='juger' and c.pod is not null) full_test,
    (select vues from passage_vues_jalons j where j.passage_id=p.id and j.age_jours=1) v1
    from passages p join contenus c on c.id=p.contenu_id
    join lateral (select min(cl.label_id::text)::uuid lid from contenu_labels cl where cl.contenu_id=c.id) x on true
   where x.lid in (select label_id from labs) and p.statut='publie' and not coalesce(p.est_rappel,false)
     and p.publie_at >= '2026-11-27 23:00+00' and p.publie_at < '2026-12-06 23:00+00'),
ft as (select compte_id, count(*) filter (where full_test and jour between '2026-12-01' and '2026-12-05') n_ft from p group by 1)
select case when jour='2026-12-06' then 'b_06/12' when jour>='2026-12-01' then 'a_01-05/12' else '0_28-30/11' end periode,
  case when ft.n_ft >= 3 then 'comptes_3+_full_tests' else 'comptes_0-2' end grp,
  count(distinct p.compte_id) comptes, count(*) n, percentile_cont(0.5) within group (order by v1) med, round(100.0*avg((v1>=1000)::int),1) pct1k
from p join ft using (compte_id) where not full_test and v1 is not null group by 1,2 order by 2,1;

-- 6) Projection à J3 depuis le J1 : probabilité d'être à 10 k à J3 selon la tranche de vues J1 et le type de créneau,
--    mesurée du 23/11 au 4/12 (sans le 27/11), appliquée aux posts d'un jour. Contrôle « un jour en moins » : écart de 0 à 5 posts.
with labs as (select id label_id from labels where nom in ('smart_girl','alpha_male','alpha_male_yellow','beau_smart_girl','RH','weird_alpha','clean_study')),
p as (
  select p.id, p.contenu_id, lower(p.langue) langue, p.publie_at, p.file_bleo, c.pod is not null podz,
    (p.publie_at at time zone 'Europe/Paris')::date jour,
    (select vues from passage_vues_jalons j where j.passage_id=p.id and j.age_jours=1) v1,
    (select vues from passage_vues_jalons j where j.passage_id=p.id and j.age_jours=3) v3
    from passages p join contenus c on c.id=p.contenu_id
    join lateral (select min(cl.label_id::text)::uuid lid from contenu_labels cl where cl.contenu_id=c.id) x on true
   where x.lid in (select label_id from labs) and p.statut='publie' and not coalesce(p.est_rappel,false)
     and p.publie_at >= '2026-11-22 23:00+00' and p.publie_at < '2026-12-06 23:00+00'),
k as (
  select p.*,
    exists (select 1 from passages q where q.contenu_id=p.contenu_id and q.statut='publie' and q.vues>=10000 and q.publie_at <= p.publie_at - interval '2 days') a10k,
    not exists (select 1 from passages q where q.contenu_id=p.contenu_id and q.statut='publie' and lower(q.langue)=p.langue and q.publie_at < p.publie_at) neuve
  from p where v1 is not null and jour <> '2026-11-27'),
t as (select *, case when file_bleo='juger' and podz then 'test_podz' when file_bleo='juger' then 'test_import'
   when a10k and neuve then '10k_neuve' when a10k then '10k_servi' else 'sans10k' end typ,
   case when v1>=10000 then '5_10k+' when v1>=5000 then '4_5-10k' when v1>=3000 then '3_3-5k' when v1>=1000 then '2_1-3k' else '1_<1k' end b from k),
base as (select typ, b, avg((v3>=10000)::int) p from t where jour <= '2026-12-04' and v3 is not null group by 1,2),
base_b as (select b, avg((v3>=10000)::int) p from t where jour <= '2026-12-04' and v3 is not null group by 1)
select t.jour, count(*) posts, count(*) filter (where v1>=10000) n10k_j1,
  round(sum(coalesce(base.p, bb.p)),1) attendu_10k_j3
from t left join base using (typ,b) join base_b bb using (b)
where t.jour >= '2026-12-05' group by t.jour order by t.jour;

-- 7) Question de Max (7/12) : la hausse des 10 k du 6/12 est-elle concentrée sur les labels anciens ? Par groupe et par jour, vues J1.
with anc as (select id from labels where nom in ('smart_girl','alpha_male','alpha_male_yellow','beau_smart_girl','RH','weird_alpha','clean_study')),
p as (
  select case when x.lid in (select id from anc) then 'anciens' when c.pod is not null then 'podz' else 'imports' end grp,
    (p.publie_at at time zone 'Europe/Paris')::date jour,
    (select vues from passage_vues_jalons j where j.passage_id=p.id and j.age_jours=1) v1
    from passages p join contenus c on c.id=p.contenu_id
    join lateral (select min(cl.label_id::text)::uuid lid from contenu_labels cl where cl.contenu_id=c.id) x on true
   where p.statut='publie' and not coalesce(p.est_rappel,false) and p.publie_at >= '2026-11-27 23:00+00' and p.publie_at < '2026-12-06 23:00+00')
select grp, jour, count(*) n_v1, count(*) filter (where v1>=10000) n10k, round(100.0*avg((v1>=10000)::int),2) pct10k,
  count(*) filter (where v1>=5000) n5k, round(100.0*avg((v1>=1000)::int),1) pct1k
from p where v1 is not null group by 1,2 order by 1,2;
