-- Audit des labels du 17/12 (rapport : analyse/rapports/2026-12-17-audit-labels.md).
-- Lecture seule. Fenêtre : posts publiés du 24/11 au 14/12, mûrs (plus de 3 jours), sans rappels.

-- (1) Indice par label : posts à 10 k observés ÷ attendus au taux de la flotte, même langue et même
--     âge de compte (moins de 14 jours, 14 à 30, plus de 30), sans History ni psychologiefaits dans
--     la référence. « 10 derniers jours » = publiés depuis le 4/12.
with base as (
  select p.id, p.compte_id, p.langue, p.vues, p.publie_at, xl.label_id,
         case when p.publie_at - c.created_at < interval '14 days' then 1
              when p.publie_at - c.created_at < interval '30 days' then 2 else 3 end age
  from passages p
  join comptes c on c.id = p.compte_id
  join contenu_labels xl on xl.contenu_id = p.contenu_id
  where p.statut::text = 'publie' and p.vues is not null and not coalesce(p.est_rappel, false)
    and p.publie_at >= '2026-11-24' and p.publie_at < now() - interval '3 days'
),
excl as (select id from labels where nom in ('History', 'psychologiefaits')),
ref as (
  select langue, age, avg((vues >= 10000)::int::numeric) taux
  from (select distinct on (id) id, langue, age, vues from base b
        where not exists (select 1 from base b2 where b2.id = b.id and b2.label_id in (select id from excl))) q
  group by 1, 2
),
fermes as (select split_part(jsonb_array_elements_text(valeur -> 'labels_fermes_app'), ':', 2)::uuid label_id
             from reglages where cle = 'choix_labels')
select l.nom, l.palier_podz,
       (select count(*) from compte_labels cl join comptes c on c.id = cl.compte_id
         where cl.label_id = l.id and c.is_active) actifs,
       (l.id in (select label_id from fermes)) ferme,
       count(*) posts,
       percentile_cont(0.5) within group (order by b.vues)::int med,
       sum((b.vues >= 10000)::int) n10k,
       round(100 * sum(r.taux) / count(*), 1) attendu_pct,
       round(sum((b.vues >= 10000)::int) / nullif(sum(r.taux), 0), 2) indice,
       round(sum((b.vues >= 10000)::int) filter (where b.publie_at >= '2026-12-04')
             / nullif(sum(r.taux) filter (where b.publie_at >= '2026-12-04'), 0), 2) indice_10j
from base b join ref r using (langue, age) join labels l on l.id = b.label_id
group by l.id, l.nom, l.palier_podz
having count(*) >= 40
order by indice;

-- (2) Référence des comptes jeunes avec et sans les labels Artura forts (réserve de méthode, P121).
with base as (
  select p.vues, l.nom label,
         case when p.publie_at - c.created_at < interval '14 days' then 1
              when p.publie_at - c.created_at < interval '30 days' then 2 else 3 end age
  from passages p join comptes c on c.id = p.compte_id
  join contenu_labels xl on xl.contenu_id = p.contenu_id join labels l on l.id = xl.label_id
  where p.statut::text = 'publie' and p.vues is not null and not coalesce(p.est_rappel, false)
    and p.publie_at >= '2026-11-24' and p.publie_at < now() - interval '3 days'
    and l.nom not in ('History', 'psychologiefaits'))
select age, round(100 * avg((vues >= 10000)::int), 1) taux_ref,
       round(100 * avg((vues >= 10000)::int)
             filter (where label not in ('art_analyse', 'adhd', 'highlevel_art', 'maelys_art')), 1) sans_artura_forts
from base group by 1 order by 1;

-- (3) alpha_male contre alpha_male_yellow, par langue.
with base as (
  select p.langue, p.vues, l.nom label
  from passages p join contenu_labels xl on xl.contenu_id = p.contenu_id
  join labels l on l.id = xl.label_id and l.nom in ('alpha_male', 'alpha_male_yellow')
  where p.statut::text = 'publie' and p.vues is not null and not coalesce(p.est_rappel, false)
    and p.publie_at >= '2026-11-24' and p.publie_at < now() - interval '3 days')
select langue,
       count(*) filter (where label = 'alpha_male') am_posts,
       round(100 * avg((vues >= 10000)::int) filter (where label = 'alpha_male'), 1) am_10k,
       count(*) filter (where label = 'alpha_male_yellow') y_posts,
       round(100 * avg((vues >= 10000)::int) filter (where label = 'alpha_male_yellow'), 1) y_10k
from base group by 1 order by 2 desc;

-- (4) Récolte (file valeur) de contenus de podz, selon qu'ils avaient déjà fait 10 k (P118).
with base as (
  select l.nom label, p.vues,
         exists (select 1 from passages p2 where p2.contenu_id = ct.id and p2.vues >= 10000
                   and p2.publie_at < p.publie_at) avait_10k
  from passages p join contenus ct on ct.id = p.contenu_id
  join contenu_labels xl on xl.contenu_id = p.contenu_id join labels l on l.id = xl.label_id
  where p.statut::text = 'publie' and p.vues is not null and not coalesce(p.est_rappel, false)
    and ct.pod is not null and ct.source_url is null and p.file_bleo = 'valeur'
    and p.publie_at >= '2026-11-30' and p.publie_at < now() - interval '3 days'
    and exists (select 1 from contenus c3 join contenu_labels x3 on x3.contenu_id = c3.id
                 where x3.label_id = l.id and c3.source_url is not null
                   and c3.created_at > now() - interval '60 days'))
select coalesce(label, '(tous)') label,
       count(*) filter (where not avait_10k) posts_sans_10k,
       round(100 * avg((vues >= 10000)::int) filter (where not avait_10k), 1) pct_sans_10k,
       count(*) filter (where avait_10k) posts_avec_10k,
       round(100 * avg((vues >= 10000)::int) filter (where avait_10k), 1) pct_avec_10k
from base group by rollup(label) having count(*) >= 40 order by 2 desc;

-- (5) Nouveaux comptes actifs par label (P117).
select l.nom, count(*) nouveaux_14j,
       count(*) filter (where c.created_at >= now() - interval '7 days') nouveaux_7j
from comptes c join compte_labels cl on cl.compte_id = c.id join labels l on l.id = cl.label_id
where c.is_active and c.created_at >= now() - interval '14 days'
group by 1 order by 3 desc;

-- (6) alpha_male_film : les comptes qui en ont posté, où ils sont et ce qu'ils font (actifs seulement).
with f as (select id from labels where nom = 'alpha_male_film'),
anciens as (
  select p.compte_id, count(*) posts_film
  from passages p join contenu_labels xl on xl.contenu_id = p.contenu_id join f on f.id = xl.label_id
  where p.statut::text = 'publie' and not coalesce(p.est_rappel, false) and p.vues is not null
  group by 1),
rec as (
  select p.compte_id, count(*) n, percentile_cont(0.5) within group (order by p.vues)::int med,
         round(100 * avg((p.vues >= 10000)::int), 1) pct10k
  from passages p
  where p.statut::text = 'publie' and not coalesce(p.est_rappel, false) and p.vues is not null
    and p.publie_at >= '2026-11-24' and p.publie_at < now() - interval '3 days'
  group by 1)
select c.handle_tiktok, c.langue, c.classement::text,
       (select string_agg(l.nom, ',') from compte_labels x join labels l on l.id = x.label_id
         where x.compte_id = c.id) labels_actuels,
       a.posts_film, r.n, r.med, r.pct10k
from anciens a join comptes c on c.id = a.compte_id left join rec r on r.compte_id = c.id
where c.is_active
order by r.med desc nulls last;

-- (7) Complément : sources yellow. Par source, gagnants (au moins un 10 k), gagnants frais (10 k dans
--     les 7 derniers jours), langues et posts moyens des gagnants, et reposts depuis le 24/11.
with y as (select id from labels where nom = 'alpha_male_yellow'),
src as (select cr.id, cr.handle_tiktok from comptes_reference cr
        join compte_reference_labels x on x.compte_reference_id = cr.id where x.label_id in (select id from y)),
c as (
  select s.handle_tiktok, ct.id,
         count(pa.*) filter (where pa.statut::text = 'publie') posts,
         count(distinct pa.langue) filter (where pa.statut::text = 'publie') langues,
         count(*) filter (where pa.vues >= 10000) n10k,
         max(pa.publie_at) filter (where pa.vues >= 10000) dernier_10k,
         count(*) filter (where pa.publie_at >= '2026-11-24' and pa.publie_at < now() - interval '3 days' and pa.vues is not null) posts_depuis,
         count(*) filter (where pa.publie_at >= '2026-11-24' and pa.vues >= 10000) n10k_depuis
  from src s join contenus ct on ct.compte_reference_id = s.id
  left join passages pa on pa.contenu_id = ct.id and not coalesce(pa.est_rappel, false)
  group by 1, 2)
select handle_tiktok,
       count(*) filter (where n10k > 0) gagnants,
       count(*) filter (where dernier_10k >= now() - interval '7 days') frais_7j,
       count(*) filter (where dernier_10k < now() - interval '7 days') uses,
       round(avg(langues) filter (where n10k > 0), 1) langues_moy,
       round(avg(posts) filter (where n10k > 0), 1) posts_moy,
       sum(posts_depuis) filter (where n10k > 0) reposts_depuis_24_11,
       sum(n10k_depuis) filter (where n10k > 0) n10k_depuis_24_11,
       max(dernier_10k)::date dernier_10k
from c group by 1 order by gagnants desc;

-- (8) Complément : toute la flotte, imports. Reposts d'un gagnant selon l'âge de son dernier 10 k
--     et selon que la langue est neuve pour ce contenu (P122). Posts du 24/11 à J-3, sans rappels.
with p as (
  select pa.contenu_id, pa.vues, pa.publie_at, pa.langue,
         row_number() over (partition by pa.contenu_id, pa.langue order by pa.publie_at) rang_langue
  from passages pa join contenus ct on ct.id = pa.contenu_id
  where pa.statut::text = 'publie' and not coalesce(pa.est_rappel, false) and ct.source_url is not null),
q as (
  select p.*,
         (select max(p2.publie_at) from p p2
           where p2.contenu_id = p.contenu_id and p2.vues >= 10000 and p2.publie_at < p.publie_at) dernier_10k
  from p
  where p.vues is not null and p.publie_at >= '2026-11-24' and p.publie_at < now() - interval '3 days')
select case when rang_langue = 1 then 'langue neuve' else 'langue deja postee' end langue,
       case when publie_at - dernier_10k < interval '7 days' then '1 moins de 7 j'
            when publie_at - dernier_10k < interval '14 days' then '2 7-14 j'
            when publie_at - dernier_10k < interval '30 days' then '3 14-30 j' else '4 plus de 30 j' end age_dernier_10k,
       count(*) posts, round(100 * avg((vues >= 10000)::int), 1) pct10k
from q where dernier_10k is not null
group by 1, 2 order by 1, 2;

-- (9) Complément : motifs de refus des imports yellow depuis le 30/11.
with y as (select id from labels where nom = 'alpha_male_yellow')
select cr.handle_tiktok,
       case when coalesce(ct.pertinence_raison, '') ilike '%slide% seulement%' or coalesce(ct.import_erreur, '') ilike '%slide%'
              then 'format (moins de 3 slides)'
            when ct.pertinence_score < 50 then 'pertinence sous 50'
            else 'ELO sous le seuil (peu de vues chez la source)' end motif,
       count(*) n, percentile_cont(0.5) within group (order by ct.vues_source)::int vues_source_med
from contenus ct
join comptes_reference cr on cr.id = ct.compte_reference_id
join compte_reference_labels x on x.compte_reference_id = cr.id and x.label_id in (select id from y)
where ct.created_at >= '2026-11-30' and ct.statut::text = 'rejete'
group by 1, 2 order by 1, 3 desc;
