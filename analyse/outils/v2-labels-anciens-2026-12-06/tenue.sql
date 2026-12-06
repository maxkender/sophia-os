-- Règle de tenue des labels (rapport 2026-12-06-v2-labels-anciens §8, P95). Lecture seule.
-- À lancer après le tirage de 14 h : lit le dernier plan actif. Base de bleo_tenue_calculer() (migration 0981_bleo_tenue).
--
-- R7, R14 : part des créneaux hors anglais que le stock de 10 k jamais postés dans leur langue pourrait encore
--           remplir dans 7 et 14 jours, si chaque créneau en prenait un. Par langue : stock + nouveaux 10 k créés
--           par jour × d − créneaux par jour × d > 0. C'est le cas le plus dur : le tirage n'en pose qu'environ
--           un créneau sur quatre et met des 10 k resservis ailleurs.
--           Nouveaux 10 k par jour : contenus du label dont le premier passage à 10 k date de 3 à 17 jours,
--           ÷ 14, sans ceux trouvés en test d'import (les imports sont comptés à part, dans T et F) :
--           surtout des déclinaisons des podz et des gagnants qui passent 10 k plus tard.
--           Jusqu'au 20/12 environ, la fenêtre contient des posts d'avant V2 (plus de déclinaisons) : la création
--           est un peu surestimée.
-- T       : jours de tests en stock = (imports testables + contenus de podz en attente) × 2 ÷ place pour
--           tester par jour, plafonné aux jours avant que la moitié des imports testables passe la limite d'âge.
-- F       : imports valides par semaine (moyenne sur 14 jours) ÷ besoin (place pour tester × 7 ÷ 2).
-- État    : vert si R14 >= 50 %, ou F >= 50 % avec au moins un import valide en 7 jours, ou T >= 14 ;
--           rouge si R7 < 25 % et T < 3 et aucun import valide en 7 jours ; orange sinon.

with run as (select id, resume from bleo_runs
              where mode = 'actif' and fini_le is not null and erreur is null
              order by demarre_le desc limit 1),
reg as (select valeur->'file_juger' fj from reglages where cle = 'bleo'),
cent as (select label_id from labels_100_podz),
dixk as (select distinct contenu_id from passages where vues >= 10000),
lab_de as (select c.id contenu_id, (select min(cl.label_id::text)::uuid from contenu_labels cl where cl.contenu_id = c.id) label_id
             from contenus c),
plan as (select o.label_id, count(*) n,
           count(*) filter (where o.categorie = 'juger') tests,
           count(*) filter (where o.categorie in ('recolte','gagnant_servi') and o.contenu_id in (select contenu_id from dixk)) g10k,
           count(*) filter (where o.categorie in ('recolte','gagnant_servi') and o.contenu_id not in (select contenu_id from dixk)) gsans,
           count(*) filter (where o.categorie like 'non_gagnant%') perdants
           from bleo_ombre_passages o
          where o.run_id = (select id from run) and o.label_id not in (select label_id from cent)
          group by 1),
cr as (select o.label_id, lower(o.langue) langue, count(*) n
         from bleo_ombre_passages o
        where o.run_id = (select id from run) and lower(o.langue) <> 'en' and o.label_id not in (select label_id from cent)
        group by 1, 2),
val as (select ld.label_id, lower(v.langue) langue, count(*) filter (where c.id in (select contenu_id from dixk)) n10
          from bleo_valeurs v join contenus c on c.id = v.contenu_id join lab_de ld on ld.contenu_id = c.id
          left join bleo_familles f on f.id = c.famille_id
         where c.statut = 'valide' and c.etat_bleo = 'juge' and v.n_post = 0 and v.valeur > 0
           and (case when coalesce(c.verdict,'en_attente') = 'en_attente' and f.verdict = 'gagnante' then 'gagnant'
                     else coalesce(c.verdict,'en_attente') end) = 'gagnant'
         group by 1, 2),
imp as (select ld.label_id,
          count(*) filter (where c.created_at >= now() - interval '7 days') v7,
          count(*) filter (where c.created_at >= now() - interval '14 days') v14,
          max(c.created_at)::date dernier
          from contenus c join lab_de ld on ld.contenu_id = c.id
         where c.pod is null and c.creation_mode = 'import' and c.statut = 'valide'
           and c.created_at >= now() - interval '90 days'
         group by 1),
premier10k as (select distinct on (p.contenu_id) p.contenu_id, p.publie_at, p.file_bleo
                 from passages p where p.statut = 'publie' and p.vues >= 10000
                order by p.contenu_id, p.publie_at),
cre as (select ld.label_id, count(*) / 14.0 c
          from premier10k pr join contenus c on c.id = pr.contenu_id join lab_de ld on ld.contenu_id = c.id
         where pr.publie_at >= now() - interval '17 days' and pr.publie_at < now() - interval '3 days'
           and (coalesce(pr.file_bleo,'') <> 'juger' or c.pod is not null)
         group by 1),
r as (select cr.label_id,
        sum(cr.n) filter (where coalesce(val.n10,0) + coalesce(cre.c,0) * 7  - cr.n * 7  > 0) * 1.0 / sum(cr.n) r7,
        sum(cr.n) filter (where coalesce(val.n10,0) + coalesce(cre.c,0) * 14 - cr.n * 14 > 0) * 1.0 / sum(cr.n) r14
        from cr left join val using (label_id, langue) left join cre on cre.label_id = cr.label_id group by 1),
tst as (select ld.label_id,
          count(*) filter (where c.pod is null) imp,
          count(*) filter (where c.pod is not null) podz,
          percentile_cont(0.5) within group (order by extract(epoch from now() - c.created_at) / 86400)
            filter (where c.pod is null) age_median
          from contenus c join lab_de ld on ld.contenu_id = c.id join labels l on l.id = ld.label_id
          left join bleo_familles f on f.id = c.famille_id
         where c.statut = 'valide' and c.import_statut = 'done' and c.etat_bleo = 'a_juger'
           and (f.racine_contenu_id = c.id or c.accroche_norm is distinct from f.accroche_norm)
           and (c.pod is not null or c.created_at >= now() - make_interval(days =>
                 coalesce(((select fj from reg)->'age_max_import_jours_labels'->>l.slug)::int,
                          ((select fj from reg)->>'age_max_import_jours')::int, 30)))
           and (select count(*) from passages p where p.contenu_id = c.id and not coalesce(p.est_rappel,false)
                  and p.statut in ('assigne','valide_par_poster','publie')) < 2
         group by 1),
m as (select l.nom, l.slug, plan.*, coalesce(r.r7,0) r7, coalesce(r.r14,0) r14,
        ((select resume from run)->'labels_file_juger'->l.nom->>'capacite')::int cap,
        coalesce(tst.imp,0) imp_test, coalesce(tst.podz,0) podz_test, tst.age_median,
        coalesce(((select fj from reg)->'age_max_import_jours_labels'->>l.slug)::int,
                 ((select fj from reg)->>'age_max_import_jours')::int, 30) age_max,
        coalesce(imp.v7,0) imp7, coalesce(imp.v14,0) imp14, imp.dernier
        from plan join labels l on l.id = plan.label_id
        left join r on r.label_id = plan.label_id left join tst on tst.label_id = plan.label_id
        left join imp on imp.label_id = plan.label_id),
k as (select m.*,
        least(2.0 * (imp_test + podz_test) / nullif(cap,0),
              case when imp_test > 0 and podz_test = 0 then greatest(age_max - age_median, 0) end) t,
        (imp14 / 2.0) / nullif(cap * 7 / 2.0, 0) f
        from m)
select nom, n creneaux, tests, g10k, gsans, perdants,
  round(100 * r7) r7, round(100 * r14) r14, round(t::numeric, 1) t_jours, round((100 * f)::numeric) f_pct,
  imp7, imp14, dernier, round(cap * 7 / 2.0) besoin_sem,
  case when r14 >= 0.5 or (coalesce(f,0) >= 0.5 and imp7 > 0) or coalesce(t,0) >= 14 then 'vert'
       when r7 < 0.25 and coalesce(t,0) < 3 and imp7 = 0 then 'rouge'
       else 'orange' end etat
from k
order by case when r14 >= 0.5 or (coalesce(f,0) >= 0.5 and imp7 > 0) or coalesce(t,0) >= 14 then 3
              when r7 < 0.25 and coalesce(t,0) < 3 and imp7 = 0 then 1 else 2 end, r7, n desc;

-- Vue à l'avance (§8) : part des créneaux hors anglais que le stock de 10 k neufs pourrait encore remplir
-- à J+3, J+7, J+14, J+21, avec les nouveaux 10 k créés sans import (même calcul que R7 et R14 plus haut).
with run as (select id from bleo_runs where mode = 'actif' and fini_le is not null and erreur is null
              order by demarre_le desc limit 1),
cent as (select label_id from labels_100_podz),
dixk as (select distinct contenu_id from passages where vues >= 10000),
lab_de as (select c.id contenu_id, (select min(cl.label_id::text)::uuid from contenu_labels cl where cl.contenu_id = c.id) label_id from contenus c),
cr as (select o.label_id, lower(o.langue) langue, count(*) n from bleo_ombre_passages o
        where o.run_id = (select id from run) and o.label_id not in (select label_id from cent) and lower(o.langue) <> 'en'
        group by 1, 2),
val as (select ld.label_id, lower(v.langue) langue, count(*) filter (where c.id in (select contenu_id from dixk)) n10
          from bleo_valeurs v join contenus c on c.id = v.contenu_id join lab_de ld on ld.contenu_id = c.id
          left join bleo_familles f on f.id = c.famille_id
         where c.statut = 'valide' and c.etat_bleo = 'juge' and v.n_post = 0 and v.valeur > 0
           and (case when coalesce(c.verdict,'en_attente') = 'en_attente' and f.verdict = 'gagnante' then 'gagnant'
                     else coalesce(c.verdict,'en_attente') end) = 'gagnant'
         group by 1, 2),
premier10k as (select distinct on (p.contenu_id) p.contenu_id, p.publie_at, p.file_bleo
                 from passages p where p.statut = 'publie' and p.vues >= 10000 order by p.contenu_id, p.publie_at),
cre as (select ld.label_id, count(*) / 14.0 cj,
          count(*) filter (where c.pod is not null) podz, count(*) filter (where c.pod is null) imports
          from premier10k pr join contenus c on c.id = pr.contenu_id join lab_de ld on ld.contenu_id = c.id
         where pr.publie_at >= now() - interval '17 days' and pr.publie_at < now() - interval '3 days'
           and (coalesce(pr.file_bleo,'') <> 'juger' or c.pod is not null)
         group by 1),
j as (select cr.label_id, cr.n, coalesce(val.n10,0) s, coalesce(cre.cj,0) cj
        from cr left join val using (label_id, langue) left join cre on cre.label_id = cr.label_id)
select l.nom, round(max(j.cj)*7,1) nouveaux_10k_sem, max(cre.podz) dont_podz, max(cre.imports) dont_imports,
  coalesce(round(100.0 * sum(j.n) filter (where j.s + (j.cj - j.n) * 3  > 0) / sum(j.n)), 0) j3,
  coalesce(round(100.0 * sum(j.n) filter (where j.s + (j.cj - j.n) * 7  > 0) / sum(j.n)), 0) j7,
  coalesce(round(100.0 * sum(j.n) filter (where j.s + (j.cj - j.n) * 14 > 0) / sum(j.n)), 0) j14,
  coalesce(round(100.0 * sum(j.n) filter (where j.s + (j.cj - j.n) * 21 > 0) / sum(j.n)), 0) j21
from j join labels l on l.id = j.label_id left join cre on cre.label_id = j.label_id
group by l.nom order by j21 desc, j14 desc;
