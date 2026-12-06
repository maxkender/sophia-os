-- Stock de récolte par label et langue (hors anglais), même définition que le tirage V2 (bt_stock) :
-- gagnants jugés jamais postés dans la langue, divisés par les créneaux du label dans la langue au
-- dernier plan officiel. Labels mixtes qui ont un podz. Lecture seule.
with dernier as (select id from bleo_runs where fini_le is not null and erreur is null order by jour_vise desc, demarre_le desc limit 1),
labs as (select distinct p.label_id from pods p where p.actif and p.langues is null and p.label_id not in (select label_id from labels_100_podz)),
cr as (select o.label_id, lower(o.langue) langue, count(*) n from bleo_ombre_passages o where o.run_id=(select id from dernier) and lower(o.langue) <> 'en' and o.label_id in (select label_id from labs) group by 1,2),
val as (
 select (select min(cl.label_id::text)::uuid from contenu_labels cl where cl.contenu_id=c.id) label_id, lower(v.langue) langue
   from bleo_valeurs v join contenus c on c.id=v.contenu_id left join bleo_familles f on f.id=c.famille_id
  where c.statut='valide' and c.etat_bleo='juge' and v.n_post=0 and v.valeur>0
    and (case when coalesce(c.verdict,'en_attente')='en_attente' and f.verdict='gagnante' then 'gagnant' else coalesce(c.verdict,'en_attente') end)='gagnant'),
rec as (select label_id, langue, count(*) n from val where label_id in (select label_id from labs) group by 1,2)
select l.slug, string_agg(cr.langue||':'||round(coalesce(rec.n,0)::numeric/cr.n,0), ' ' order by coalesce(rec.n,0)::numeric/cr.n) as jours_par_langue,
       min(round(coalesce(rec.n,0)::numeric/cr.n,1)) mini, max(round(coalesce(rec.n,0)::numeric/cr.n,1)) maxi, count(*) nb_langues,
       count(*) filter (where coalesce(rec.n,0)::numeric/cr.n < 10) sous_10, count(*) filter (where coalesce(rec.n,0)::numeric/cr.n < 21) sous_21
  from cr join labels l on l.id=cr.label_id left join rec on rec.label_id=cr.label_id and rec.langue=cr.langue
 group by l.slug order by l.slug;
