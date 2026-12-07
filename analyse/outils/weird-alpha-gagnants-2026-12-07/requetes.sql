-- Gagnants weird_alpha : rapportent-ils encore ? (rapport 2026-12-07-weird-alpha-gagnants). Lecture seule.
-- « Gagnant » = le contenu avait déjà un passage à 10 k au moins 2 jours avant ce post. Rappels J+7 exclus,
-- posts mûrs (plus de 3 jours).

-- 1) Par semaine : gagnants (langue neuve / resservie) contre le reste.
with wa as (select id from labels where nom='weird_alpha'),
p as (
  select p.id, p.contenu_id, p.compte_id, lower(p.langue) langue, p.publie_at, p.vues
    from passages p
   where p.statut='publie' and not coalesce(p.est_rappel,false) and p.vues is not null
     and p.publie_at >= '2026-10-05' and p.publie_at < now() - interval '3 days'
     and exists (select 1 from contenu_labels cl where cl.contenu_id=p.contenu_id and cl.label_id=(select id from wa))),
k as (
  select p.*,
    exists (select 1 from passages q where q.contenu_id=p.contenu_id and q.statut='publie' and q.vues>=10000 and q.publie_at <= p.publie_at - interval '2 days') a10k,
    not exists (select 1 from passages q where q.contenu_id=p.contenu_id and q.statut='publie' and lower(q.langue)=p.langue and q.publie_at < p.publie_at) neuve
  from p)
select date_trunc('week', publie_at)::date semaine,
  count(*) n, percentile_cont(0.5) within group (order by vues)::int med, round(100.0*avg((vues>=10000)::int),1) pct10k,
  count(*) filter (where a10k) n_gagn, (percentile_cont(0.5) within group (order by vues) filter (where a10k))::int med_gagn,
  round(100.0*avg((vues>=10000)::int) filter (where a10k),1) pct10k_gagn,
  round(100.0*avg((vues>=10000)::int) filter (where a10k and neuve),1) pct10k_gagn_neuve,
  round(100.0*avg((vues>=10000)::int) filter (where a10k and not neuve),1) pct10k_gagn_resservi,
  count(*) filter (where not a10k) n_autres, (percentile_cont(0.5) within group (order by vues) filter (where not a10k))::int med_autres,
  round(100.0*avg((vues>=10000)::int) filter (where not a10k),1) pct10k_autres
from k group by 1 order by 1;

-- 2) r = vues / médiane du compte sur les 28 jours d'avant (au moins 5 posts), gagnants ou non,
--    weird_alpha contre alpha_male et smart_girl (label principal du contenu), par période.
with labs as (select id, nom from labels where nom in ('weird_alpha','alpha_male','smart_girl')),
p as (
  select l.nom label, p.id, p.contenu_id, p.compte_id, p.publie_at, p.vues
    from passages p
    join lateral (select min(cl.label_id::text)::uuid lid from contenu_labels cl where cl.contenu_id=p.contenu_id) x on true
    join labs l on l.id=x.lid
   where p.statut='publie' and not coalesce(p.est_rappel,false) and p.vues is not null
     and p.publie_at >= '2026-10-05' and p.publie_at < now() - interval '3 days'),
k as (
  select p.*,
    exists (select 1 from passages q where q.contenu_id=p.contenu_id and q.statut='publie' and q.vues>=10000 and q.publie_at <= p.publie_at - interval '2 days') a10k,
    (select percentile_cont(0.5) within group (order by q.vues) from passages q
      where q.compte_id=p.compte_id and q.statut='publie' and not coalesce(q.est_rappel,false) and q.vues is not null
        and q.publie_at < p.publie_at and q.publie_at >= p.publie_at - interval '28 days'
      having count(*) >= 5) med_cpt
  from p)
select label, case when publie_at < '2026-11-02' then '1) 5-31 oct' when publie_at < '2026-11-16' then '2) 2-15 nov' else '3) 16 nov-4 déc' end periode,
  a10k gagnant, count(*) n,
  round((percentile_cont(0.5) within group (order by vues/nullif(med_cpt,0)))::numeric,2) r_med,
  percentile_cont(0.5) within group (order by med_cpt)::int med_comptes,
  percentile_cont(0.5) within group (order by vues)::int med_vues,
  round(100.0*avg((vues>=10000)::int),1) pct10k
from k group by 1,2,3 order by 1,3 desc,2;

-- 3) Gagnant par gagnant, servis depuis le 16/11 (label principal weird_alpha).
with lid as (select id from labels where nom='weird_alpha'),
c as (select cl.contenu_id from contenu_labels cl where cl.label_id=(select id from lid)
      and (select min(x.label_id::text) from contenu_labels x where x.contenu_id=cl.contenu_id) = (select id::text from lid)),
p as (select p.contenu_id, p.publie_at, p.vues, lower(p.langue) langue from passages p join c using (contenu_id)
      where p.statut='publie' and not coalesce(p.est_rappel,false) and p.vues is not null and p.publie_at < now() - interval '3 days'),
g as (select contenu_id, min(publie_at) filter (where vues>=10000) premier10k, count(*) filter (where vues>=10000) n10k_total, count(*) n_total from p group by 1 having max(vues)>=10000),
r as (select p.*, g.premier10k, g.n10k_total, g.n_total from p join g using (contenu_id) where p.publie_at >= '2026-11-16' and p.publie_at >= g.premier10k + interval '2 days')
select r.contenu_id, co.tier, co.pod is not null podz, r.n_total, r.n10k_total, r.premier10k::date,
  count(*) n_depuis16, count(*) filter (where vues>=10000) n10k_depuis16, percentile_cont(0.5) within group (order by vues)::int med_depuis16,
  string_agg(langue||':'||vues, ' ' order by vues desc) filter (where vues>=10000) langues_10k, left(coalesce(co.titre,''),70) titre
from r join contenus co on co.id=r.contenu_id
group by 1,2,3,4,5,6,co.titre
order by n10k_depuis16 desc, n_depuis16 desc;
