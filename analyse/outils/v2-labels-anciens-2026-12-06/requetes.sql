-- BLEO V2 dans les labels anciens (rapport 2026-12-06-v2-labels-anciens). Lecture seule.
-- Plans du 6/12 : avant V2 = 69180ded-82cd-4581-967b-70ae7af8c0a1, V2 = 756de2d7-3033-4484-8f0c-9c1ec86d2227.

-- 1) Créneaux par catégorie et par label, avec ou sans 10 k (§1).
with runs as (select * from (values ('69180ded-82cd-4581-967b-70ae7af8c0a1'::uuid,'avant'),('756de2d7-3033-4484-8f0c-9c1ec86d2227'::uuid,'V2')) v(id,nom)),
dixk as (select distinct contenu_id from passages where vues >= 10000),
o as (select r.nom, l.nom label, o.categorie, (o.contenu_id in (select contenu_id from dixk)) a10k, c.pod is not null as podz
      from bleo_ombre_passages o join runs r on r.id=o.run_id join labels l on l.id=o.label_id join contenus c on c.id=o.contenu_id
      where l.nom in ('smart_girl','alpha_male','alpha_male_yellow','beau_smart_girl','RH','weird_alpha','clean_study'))
select nom, label, count(*) n,
 count(*) filter (where categorie='recolte' and a10k) rec_10k,
 count(*) filter (where categorie='recolte' and not a10k) rec_sans,
 count(*) filter (where categorie='gagnant_servi' and a10k) servi_10k,
 count(*) filter (where categorie='gagnant_servi' and not a10k) servi_sans,
 count(*) filter (where categorie like 'non_gagnant%') non_g,
 count(*) filter (where categorie='rappel') rappel,
 count(*) filter (where categorie='juger' and podz) test_podz,
 count(*) filter (where categorie='juger' and not podz) test_import
from o group by 1,2 order by 2,1;

-- 2) Taux de posts à 10 k par type de créneau, posts mûrs du 16/11 au 2/12 (§1).
with labs as (select id label_id, nom from labels where nom in ('smart_girl','alpha_male','alpha_male_yellow','beau_smart_girl','RH','weird_alpha','clean_study')),
p as (
  select l.nom, p.id, p.contenu_id, lower(p.langue) langue, p.publie_at, p.vues, p.file_bleo, c.pod is not null podz
    from passages p join contenus c on c.id=p.contenu_id
    join lateral (select min(cl.label_id::text)::uuid lid from contenu_labels cl where cl.contenu_id=c.id) x on true
    join labs l on l.label_id=x.lid
   where p.statut='publie' and not coalesce(p.est_rappel,false) and p.publie_at >= '2026-11-16' and p.publie_at < '2026-12-03' and p.vues is not null),
k as (
  select p.*,
    exists (select 1 from passages q where q.contenu_id=p.contenu_id and q.statut='publie' and q.vues>=10000 and q.publie_at <= p.publie_at - interval '2 days') a10k,
    not exists (select 1 from passages q where q.contenu_id=p.contenu_id and q.statut='publie' and lower(q.langue)=p.langue and q.publie_at < p.publie_at) neuve
  from p)
select nom,
  count(*) filter (where file_bleo='valeur' and a10k and neuve) n_10k_neuve, round(100.0*avg((vues>=10000)::int) filter (where file_bleo='valeur' and a10k and neuve),1) pct_10k_neuve,
  count(*) filter (where file_bleo='valeur' and a10k and not neuve) n_10k_servie, round(100.0*avg((vues>=10000)::int) filter (where file_bleo='valeur' and a10k and not neuve),1) pct_10k_servie,
  count(*) filter (where file_bleo='valeur' and not a10k) n_sans10k, round(100.0*avg((vues>=10000)::int) filter (where file_bleo='valeur' and not a10k),1) pct_sans10k,
  count(*) filter (where file_bleo='juger' and not podz) n_test_imp, round(100.0*avg((vues>=10000)::int) filter (where file_bleo='juger' and not podz),1) pct_test_imp,
  count(*) filter (where file_bleo='juger' and podz) n_test_podz, round(100.0*avg((vues>=10000)::int) filter (where file_bleo='juger' and podz),1) pct_test_podz
from k group by rollup(nom) order by nom;

-- 3) Stock de récolte en gagnants à 10 k, en jours, par label et par langue (hors anglais) (§2).
with dernier as (select '756de2d7-3033-4484-8f0c-9c1ec86d2227'::uuid id),
labs as (select id label_id from labels where nom in ('smart_girl','alpha_male','alpha_male_yellow','beau_smart_girl','RH','weird_alpha','clean_study')),
dixk as (select distinct contenu_id from passages where vues >= 10000),
cr as (select o.label_id, lower(o.langue) langue, count(*) n from bleo_ombre_passages o where o.run_id=(select id from dernier) and lower(o.langue) <> 'en' and o.label_id in (select label_id from labs) group by 1,2),
val as (
 select (select min(cl.label_id::text)::uuid from contenu_labels cl where cl.contenu_id=c.id) label_id, lower(v.langue) langue, (c.id in (select contenu_id from dixk)) a10k
   from bleo_valeurs v join contenus c on c.id=v.contenu_id left join bleo_familles f on f.id=c.famille_id
  where c.statut='valide' and c.etat_bleo='juge' and v.n_post=0 and v.valeur>0
    and (case when coalesce(c.verdict,'en_attente')='en_attente' and f.verdict='gagnante' then 'gagnant' else coalesce(c.verdict,'en_attente') end)='gagnant'),
rec as (select label_id, langue, count(*) n, count(*) filter (where a10k) n10 from val where label_id in (select label_id from labs) group by 1,2)
select l.nom, count(*) nb_langues, sum(cr.n) creneaux_hors_en, sum(coalesce(rec.n10,0)) stock_10k,
  round(sum(coalesce(rec.n10,0))::numeric/sum(cr.n),1) jours_10k_moyen,
  string_agg(cr.langue||':'||round(coalesce(rec.n10,0)::numeric/cr.n,0), ' ' order by coalesce(rec.n10,0)::numeric/cr.n) jours_10k_par_langue,
  count(*) filter (where coalesce(rec.n10,0)::numeric/cr.n < 7) langues_sous_7j_10k
from cr join labels l on l.id=cr.label_id left join rec on rec.label_id=cr.label_id and rec.langue=cr.langue
group by l.nom order by l.nom;

-- 4) File à tester (imports par âge, contenus de podz) et livraisons du jour (§2).
with labs as (select id label_id, nom from labels where nom in ('smart_girl','alpha_male','alpha_male_yellow','beau_smart_girl','RH','weird_alpha','clean_study')),
c as (
  select l.nom, c.id, c.pod, c.type_bleo, c.created_at, c.etat_bleo, c.statut,
         (select count(*) from passages p where p.contenu_id=c.id and not coalesce(p.est_rappel,false) and p.statut in ('assigne','valide_par_poster','publie')) np
    from contenus c join contenu_labels cl on cl.contenu_id=c.id join labs l on l.label_id=cl.label_id)
select nom,
  count(*) filter (where pod is null and statut='valide' and etat_bleo='a_juger' and np<2 and created_at >= now()-interval '10 days') imp_frais,
  count(*) filter (where pod is null and statut='valide' and etat_bleo='a_juger' and np<2 and created_at < now()-interval '10 days' and created_at >= now()-interval '30 days') imp_10_30,
  count(*) filter (where pod is null and statut='valide' and etat_bleo='a_juger' and np<2 and created_at < now()-interval '30 days' and created_at >= now()-interval '60 days') imp_30_60,
  count(*) filter (where pod is null and statut='valide' and etat_bleo='a_juger' and np<2 and created_at < now()-interval '60 days') imp_60_plus,
  count(*) filter (where pod is not null and statut='valide' and etat_bleo='a_juger' and np<2) podz_a_juger
from c group by nom order by nom;

-- 5) Imports reçus sur 14 jours, valides et rejetés (§3).
with labs as (select id label_id, nom from labels where nom in ('smart_girl','alpha_male','alpha_male_yellow','beau_smart_girl','RH','weird_alpha','clean_study'))
select l.nom, count(*) n14, count(*) filter (where c.statut='valide') valides14,
 count(*) filter (where c.created_at >= now()-interval '7 days' and c.statut='valide') valides7,
 max(c.created_at) filter (where c.statut='valide') dernier_valide
from contenus c join contenu_labels cl on cl.contenu_id=c.id join labs l on l.label_id=cl.label_id
where c.pod is null and c.creation_mode='import' and c.created_at >= now()-interval '14 days'
group by l.nom order by l.nom;
