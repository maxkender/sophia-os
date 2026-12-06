-- Chiffres des maquettes du tableau de bord et de la lettre (5/12, 16 h 30). Lecture seule.
-- 1) File à tester des labels mixtes : imports en attente (moins de 2 passages), frais (< 10 jours) ou plus anciens.
with labs as (select distinct p.label_id from pods p where p.actif and p.langues is null and p.label_id not in (select label_id from labels_100_podz)),
imp as (
  select cl.label_id, c.created_at as cree,
         (select count(*) from passages p where p.contenu_id = c.id and not coalesce(p.est_rappel,false) and p.statut in ('assigne','valide_par_poster','publie')) as np
    from contenus c join contenu_labels cl on cl.contenu_id = c.id
   where c.pod is null and c.statut = 'valide' and c.import_statut = 'done' and c.etat_bleo = 'a_juger'
     and c.created_at >= now() - interval '30 days' and cl.label_id in (select label_id from labs))
select l.slug, count(*) filter (where np < 2 and cree >= now() - interval '10 days') as imports_frais,
       count(*) filter (where np < 2 and cree < now() - interval '10 days') as imports_10_30
  from imp join labels l on l.id = imp.label_id group by l.slug order by l.slug;

-- 2) Posts à 10 k des 7 derniers jours (vues à ce jour), en test et hors test.
with labs as (select distinct p.label_id from pods p where p.actif and p.langues is null and p.label_id not in (select label_id from labels_100_podz)),
x as (select cl.label_id, p.file_bleo, p.vues, c.type_bleo
        from passages p join contenus c on c.id=p.contenu_id join contenu_labels cl on cl.contenu_id=c.id
       where p.statut='publie' and not coalesce(p.est_rappel,false) and p.publie_at >= now() - interval '7 days'
         and cl.label_id in (select label_id from labs))
select l.slug, count(*) filter (where file_bleo='juger') test_n, count(*) filter (where file_bleo='juger' and vues>=10000) test_10k,
       count(*) filter (where file_bleo='valeur') hors_test_n, count(*) filter (where file_bleo='valeur' and vues>=10000) hors_test_10k
  from x join labels l on l.id=x.label_id group by l.slug order by l.slug;

-- 3) Livraisons d'hier par podz (date de création, heure de Paris).
select c.pod, count(*) filter (where c.type_bleo='full_test') ft, count(*) filter (where c.type_bleo='declinaison') decl
  from contenus c
 where c.pod like 'originaux_%' and (c.created_at at time zone 'Europe/Paris')::date = date '2026-12-04'
 group by c.pod order by c.pod;
