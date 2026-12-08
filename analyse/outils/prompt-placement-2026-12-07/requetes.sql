-- Nouveau prompt de placement Sophia (prompts.placement_sophia) contre l'ancien. Lecture seule.
-- Versions : ancien avant le 5/12 10:42:09 UTC ; « 42 exemples » du 5/12 10:42 au 6/12 10:06:23 UTC ;
-- « 40 exemples » (les 2 exemples « scroll » retirés, md5 bd7c1e2575f9862f33113fa61a973813) depuis.
-- Un deck (contenu_langues, un par contenu et langue) est placé une fois, à sa création, puis réutilisé :
-- la version d'un post se lit à contenu_langues.created_at (cuit_le n'est jamais rempli).

-- 1) Par jour prévu : posts Sophia sur imports (hors rappels) et version du prompt de leur deck.
select p.date_publication_prevue jour, count(*) posts,
  count(*) filter (where cl.created_at < '2026-12-05 10:42:09.966+00') ancien,
  count(*) filter (where cl.created_at >= '2026-12-05 10:42:09.966+00' and cl.created_at < '2026-12-06 10:06:23.493+00') ex42,
  count(*) filter (where cl.created_at >= '2026-12-06 10:06:23.493+00') ex40
from passages p
join contenus c on c.id = p.contenu_id and c.pod is null
join applications a on a.id = p.application_id and a.slug = 'sophia'
join contenu_langues cl on cl.contenu_id = p.contenu_id and lower(cl.langue) = lower(p.langue)
where p.date_publication_prevue between '2026-12-04' and '2026-12-08' and not coalesce(p.est_rappel, false)
  and exists (select 1 from jsonb_array_elements(case when jsonb_typeof(p.slides) = 'array' then p.slides else '[]'::jsonb end) e
              where e.value->>'position_sophia' = 'true')
group by 1 order by 1;

-- 2) Place de la slide Sophia, deck ancien contre deck neuf (posts du 6/12).
with pop as (
  select p.slides, case when cl.created_at < '2026-12-05 10:42:09.966+00' then 'ancien' else 'nouveau' end deck
  from passages p
  join contenus c on c.id = p.contenu_id and c.pod is null
  join applications a on a.id = p.application_id and a.slug = 'sophia'
  join contenu_langues cl on cl.contenu_id = p.contenu_id and lower(cl.langue) = lower(p.langue)
  where p.statut = 'publie' and not coalesce(p.est_rappel, false)
    and p.publie_at >= '2026-12-05 23:00+00' and p.publie_at < '2026-12-06 23:00+00' and jsonb_typeof(p.slides) = 'array'),
s as (select deck, jsonb_array_length(slides) n_slides,
        (select min(e.ordinality) from jsonb_array_elements(slides) with ordinality e where e.value->>'position_sophia' = 'true') pos
      from pop)
select deck, count(*) n, round(avg(n_slides), 1) slides_moy, round(avg(pos), 1) pos_moy,
  round(avg(pos::numeric / n_slides), 2) pos_relative, count(*) filter (where pos = n_slides) en_derniere
from s group by 1 order by 1;

-- 3) Vues d'un jour (relevé J1 ; pour J3, age_jours = 3) par rapport à la normale : r = vues / médiane J1 du compte
--    (22/11-5/12, 5 posts au moins), comparé à la moyenne de log r du même groupe et du même type de créneau du 29/11 au 5/12.
--    Groupes : Sophia deck ancien, Sophia deck neuf, témoins sans changement de prompt (imports Artura et Calyra, podz).
--    « ratio » = moyenne géométrique de r / normale du type (1,34 = +34 %), avec l'intervalle à 95 %.
--    Changer le jour visé (2026-12-06) et la fin de fenêtre ; pour les posts du 7/12 (version à 40), séparer ex42 et ex40.
with base_pop as (
  select p.id, p.compte_id, p.contenu_id, lower(p.langue) langue, p.publie_at, p.file_bleo,
    (p.publie_at at time zone 'Europe/Paris')::date jour, c.pod is not null podz, a.slug app, cl.created_at deck_at, j.vues v1
  from passages p
  join contenus c on c.id = p.contenu_id
  join applications a on a.id = p.application_id
  join passage_vues_jalons j on j.passage_id = p.id and j.age_jours = 1
  left join contenu_langues cl on cl.contenu_id = p.contenu_id and lower(cl.langue) = lower(p.langue)
  where p.statut = 'publie' and not coalesce(p.est_rappel, false)
    and p.publie_at >= '2026-11-28 23:00+00' and p.publie_at < '2026-12-06 23:00+00'),
g as (
  select *,
    case when podz then 'podz'
         when app = 'sophia' then case when deck_at >= '2026-12-05 10:42:09.966+00' then 'sophia_nouveau' else 'sophia_ancien' end
         else 'imports_autres_applis' end grp,
    case when podz then 'podz' when app = 'sophia' then 'imports_sophia' else 'imports_autres' end famille
  from base_pop),
k as (
  select g.*,
    exists (select 1 from passages q where q.contenu_id = g.contenu_id and q.statut = 'publie' and q.vues >= 10000 and q.publie_at <= g.publie_at - interval '2 days') a10k,
    not exists (select 1 from passages q where q.contenu_id = g.contenu_id and q.statut = 'publie' and lower(q.langue) = g.langue and q.publie_at < g.publie_at) neuve
  from g),
med as (
  select p.compte_id, percentile_cont(0.5) within group (order by j.vues) m
  from passages p join passage_vues_jalons j on j.passage_id = p.id and j.age_jours = 1
  where p.statut = 'publie' and not coalesce(p.est_rappel, false)
    and p.publie_at >= '2026-11-21 23:00+00' and p.publie_at < '2026-12-05 23:00+00'
  group by 1 having count(*) >= 5),
t as (
  select k.*, case when file_bleo = 'juger' then 'test' when a10k and neuve then '10k_neuve' when a10k then '10k_servi'
                   when neuve then 'sans10k_neuve' else 'sans10k_servi' end typ,
    ln((k.v1 + 1) / (med.m + 1)) lr
  from k join med using (compte_id)),
b as (select famille, typ, avg(lr) mu, avg((v1 >= 1000)::int) p1k, avg((v1 >= 10000)::int) p10k, count(*) nb
      from t where jour < '2026-12-06' and grp <> 'sophia_nouveau' group by 1, 2)
select t.grp, t.typ, max(b.nb) n_base, count(*) n,
  round(exp(avg(t.lr - b.mu))::numeric, 2) ratio,
  round(exp(avg(t.lr - b.mu) - 1.96 * stddev(t.lr - b.mu) / sqrt(count(*)))::numeric, 2) bas,
  round(exp(avg(t.lr - b.mu) + 1.96 * stddev(t.lr - b.mu) / sqrt(count(*)))::numeric, 2) haut,
  sum((t.v1 >= 1000)::int) obs1k, round(sum(b.p1k)::numeric, 1) att1k,
  sum((t.v1 >= 10000)::int) obs10k, round(sum(b.p10k)::numeric, 1) att10k
from t join b using (famille, typ)
where t.jour = '2026-12-06'
group by rollup (t.grp, t.typ) order by t.typ nulls first, t.grp;
