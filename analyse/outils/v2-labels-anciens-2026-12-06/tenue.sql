-- Règle de tenue des labels (rapport 2026-12-06-v2-labels-anciens §8, P91). Lecture seule.
-- À lancer après le tirage de 14 h : lit le dernier plan actif. Base de la future fonction bleo_tenue().
--
-- R7, R14 : part des créneaux hors anglais qui auront encore un 10 k jamais posté dans leur langue
--           dans 7 et 14 jours, si rien de neuf n'arrive (stock de 10 k neufs ÷ créneaux par jour, par langue).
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
r as (select cr.label_id,
        sum(cr.n) filter (where coalesce(val.n10,0)::numeric / cr.n > 7)  * 1.0 / sum(cr.n) r7,
        sum(cr.n) filter (where coalesce(val.n10,0)::numeric / cr.n > 14) * 1.0 / sum(cr.n) r14
        from cr left join val using (label_id, langue) group by 1),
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
imp as (select ld.label_id,
          count(*) filter (where c.created_at >= now() - interval '7 days') v7,
          count(*) filter (where c.created_at >= now() - interval '14 days') v14,
          max(c.created_at)::date dernier
          from contenus c join lab_de ld on ld.contenu_id = c.id
         where c.pod is null and c.creation_mode = 'import' and c.statut = 'valide'
           and c.created_at >= now() - interval '90 days'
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

-- Vue à l'avance (§8) : part des créneaux hors anglais qui ont encore un 10 k neuf à J+1, J+3, J+7, J+14, J+21,
-- si rien de neuf n'arrive. Même plan que plus haut (dernier tirage actif).
with run as (select id from bleo_runs where mode = 'actif' and fini_le is not null and erreur is null
              order by demarre_le desc limit 1),
cent as (select label_id from labels_100_podz),
dixk as (select distinct contenu_id from passages where vues >= 10000),
cr as (select o.label_id, lower(o.langue) langue, count(*) n from bleo_ombre_passages o
        where o.run_id = (select id from run) and o.label_id not in (select label_id from cent) and lower(o.langue) <> 'en'
        group by 1, 2),
val as (select x.lid label_id, lower(v.langue) langue, count(*) filter (where c.id in (select contenu_id from dixk)) n10
          from bleo_valeurs v join contenus c on c.id = v.contenu_id left join bleo_familles f on f.id = c.famille_id
          join lateral (select min(cl.label_id::text)::uuid lid from contenu_labels cl where cl.contenu_id = c.id) x on true
         where c.statut = 'valide' and c.etat_bleo = 'juge' and v.n_post = 0 and v.valeur > 0
           and (case when coalesce(c.verdict,'en_attente') = 'en_attente' and f.verdict = 'gagnante' then 'gagnant'
                     else coalesce(c.verdict,'en_attente') end) = 'gagnant'
         group by 1, 2),
j as (select cr.label_id, cr.n, coalesce(val.n10,0)::numeric / cr.n j10 from cr left join val using (label_id, langue))
select l.nom, sum(n) hors_en,
  coalesce(round(100.0 * sum(n) filter (where j10 > 1)  / sum(n)), 0) j1,
  coalesce(round(100.0 * sum(n) filter (where j10 > 3)  / sum(n)), 0) j3,
  coalesce(round(100.0 * sum(n) filter (where j10 > 7)  / sum(n)), 0) j7,
  coalesce(round(100.0 * sum(n) filter (where j10 > 14) / sum(n)), 0) j14,
  coalesce(round(100.0 * sum(n) filter (where j10 > 21) / sum(n)), 0) j21
from j join labels l on l.id = j.label_id
group by l.nom order by sum(n) desc;
