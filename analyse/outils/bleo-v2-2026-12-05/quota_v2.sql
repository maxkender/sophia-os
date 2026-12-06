-- Quota V2 calculé en lecture seule avant la migration 0971 : plancher fixé à 1, archivage des 505 simulé
-- (full tests des 7 anciens podz en attente sans r >= 1 exclus). La migration lit ces valeurs dans reglages.bleo.
select pod, label, budget, imports_passages, ft_attente, besoin, ft_passages, ft_10k, plafond, quota, raison from (
with reg as (select valeur as v from reglages where cle = 'bleo'),
  cfg as (
    select true as actif,
           coalesce((v->'podz'->'quota_ft'->>'plafond')::int, 2) as plafond,
           coalesce((v->'podz'->'quota_ft'->>'plafond_bas')::int, 1) as plafond_bas,
           coalesce((v->'podz'->'quota_ft'->>'plafond_haut')::int, 3) as plafond_haut,
           coalesce((v->'podz'->'quota_ft'->>'taux_haut')::numeric, 0.03) as taux_haut,
           coalesce((v->'podz'->'quota_ft'->>'fenetre_jours')::int, 21) as fenetre,
           coalesce((v->'podz'->'quota_ft'->>'passages_min')::int, 20) as passages_min,
           coalesce((v->'podz'->'quota_ft'->>'etalement_jours')::numeric, 5) as etalement,
           1 as plancher_10k,
           coalesce((v->'file_juger'->>'part_max')::numeric, 0.3) as part_max,
           coalesce((v->'file_juger'->>'passages_test')::int, 2) as passages_test,
           coalesce((v->'file_juger'->>'import_frais_jours')::int, 10) as frais_jours,
           coalesce((v->'mesure'->>'maturite_heures')::int, 72) as maturite,
           coalesce(array(select lower(x) from jsonb_array_elements_text(v->'file_juger'->'langues_sans_test') x), '{}') as sans_test,
           coalesce((v->'verdict'->>'vues')::numeric, 10000) as vues
      from reg
  ),
  cent as (select z.label_id from labels_100_podz z),
  -- Voie 1 : les podz d'originaux (ceux de remakes déclarent leurs langues).
  podz as (
    select p.slug as pod, p.label_id, l.slug as label,
           (p.label_id not in (select label_id from cent)) as mixte,
           count(*) over (partition by p.label_id) as n_pods
      from pods p join labels l on l.id = p.label_id
     where p.actif and p.langues is null
  ),
  -- Créneaux du label hors langues sans test, au dernier plan officiel.
  dernier as (
    select r.id from bleo_runs r
     where r.fini_le is not null and r.erreur is null
     order by r.jour_vise desc, r.demarre_le desc limit 1
  ),
  creneaux as (
    select o.label_id, count(*)::numeric as n
      from bleo_ombre_passages o cross join cfg
     where o.run_id = (select id from dernier) and o.file_bleo in ('juger', 'valeur')
       and lower(o.langue) <> all(cfg.sans_test)
     group by o.label_id
  ),
  -- Imports : frais en attente de test (étalés sur `etalement` jours) et arrivées par jour (14 jours).
  imports as (
    select cl.label_id,
           count(*) filter (where c.etat_bleo = 'a_juger'
                              and c.created_at >= now() - make_interval(days => cfg.frais_jours)
                              and (select count(*) from passages p
                                    where p.contenu_id = c.id and not coalesce(p.est_rappel, false)
                                      and p.statut in ('assigne', 'valide_par_poster', 'publie')) < cfg.passages_test) as frais,
           count(*) filter (where c.created_at >= now() - interval '14 days')::numeric / 14 as flux
      from contenus c
      join contenu_labels cl on cl.contenu_id = c.id
      cross join cfg
     where c.pod is null and c.statut = 'valide' and c.import_statut = 'done'
       and c.created_at >= now() - interval '30 days'
     group by cl.label_id
  ),
  -- Full tests déjà en file (pas encore leurs passages de test).
  ft_attente as (
    select cl.label_id, count(*)::int as n
      from contenus c
      join contenu_labels cl on cl.contenu_id = c.id
      cross join cfg
     where c.pod is not null and c.statut = 'valide' and c.etat_bleo = 'a_juger' and c.type_bleo = 'full_test'
       and not (c.verdict = 'en_attente' and c.pod in ('originaux_smart_girl','originaux_beau_smart_girl','originaux_weird_alpha','originaux_alpha_male','originaux_alpha_yellow','originaux_rh','originaux_clean_study')
                and not exists (select 1 from passages p9 where p9.contenu_id = c.id and not coalesce(p9.est_rappel,false) and p9.r >= 1))
       and (select count(*) from passages p
             where p.contenu_id = c.id and not coalesce(p.est_rappel, false)
               and p.statut in ('assigne', 'valide_par_poster', 'publie')) < cfg.passages_test
     group by cl.label_id
  ),
  -- Qualité : passages de test mûrs des full tests du podz sur la fenêtre.
  qualite as (
    select c.pod, count(*)::int as n, count(*) filter (where p.vues >= cfg.vues)::int as n10k
      from passages p
      join contenus c on c.id = p.contenu_id
      cross join cfg
     where c.type_bleo = 'full_test' and c.pod is not null and p.file_bleo = 'juger'
       and p.statut = 'publie' and not coalesce(p.est_rappel, false) and p.vues is not null
       and p.publie_at <= now() - make_interval(hours => cfg.maturite)
       and p.publie_at >= now() - make_interval(days => cfg.fenetre)
     group by c.pod
  ),
  calc as (
    select pz.pod, pz.label_id, pz.label, pz.mixte, pz.n_pods,
           round(cfg.part_max * coalesce(cr.n, 0), 1) as budget,
           round(cfg.passages_test * (coalesce(im.frais, 0) / cfg.etalement + coalesce(im.flux, 0)), 1) as imports_passages,
           coalesce(fa.n, 0) as ft_attente,
           coalesce(q.n, 0) as ft_passages, coalesce(q.n10k, 0) as ft_10k,
           case when coalesce(q.n, 0) < cfg.passages_min then cfg.plafond
                when q.n10k = 0 then cfg.plafond_bas
                when q.n10k::numeric / q.n >= cfg.taux_haut then cfg.plafond_haut
                else cfg.plafond end as plafond,
           cfg.actif, cfg.passages_test, cfg.etalement, cfg.passages_min, cfg.taux_haut, cfg.fenetre,
           -- Un podz qui a fait un 10 k en test sur la fenêtre garde ce plancher, même quand les
           -- imports remplissent la part à tester (peu de full tests, mais pas zéro).
           case when coalesce(q.n10k, 0) > 0 then cfg.plancher_10k else 0 end as plancher
      from podz pz
      cross join cfg
      left join creneaux cr on cr.label_id = pz.label_id
      left join imports im on im.label_id = pz.label_id
      left join ft_attente fa on fa.label_id = pz.label_id
      left join qualite q on q.pod = pz.pod
  ),
  fin as (
    select calc.*,
           greatest(0, budget - imports_passages - passages_test * ft_attente / etalement) / passages_test / n_pods as besoin
      from calc
  )
  select pod, label_id, label, mixte, budget, imports_passages, ft_attente, round(besoin, 2),
         ft_passages, ft_10k, plafond,
         case when not actif or not mixte then null
              else least(plafond, greatest(plancher, ceil(besoin)))::int end,
         case when not actif then 'quota éteint (podz.quota_ft absent)'
              when not mixte then 'label 100 % podz : la jauge, au plus une livraison sur trois en full test'
              when ceil(besoin) < plancher
                then format('les imports remplissent la part à tester ; %s full test gardé par jour (%s passage(s) de test à 10 k en %s jours)',
                            plancher, ft_10k, fenetre)
              when besoin <= 0 then 'les imports et les full tests déjà en file remplissent la part à tester'
              when ft_passages >= passages_min and ft_10k = 0
                then format('frein qualité : aucun passage de test à 10 k sur %s en %s jours', ft_passages, fenetre)
              when ft_passages >= passages_min and ft_10k::numeric / ft_passages >= taux_haut
                then format('bonne qualité : %s passages de test à 10 k sur %s', ft_10k, ft_passages)
              when ceil(besoin) < plafond then 'imports presque suffisants : quelques full tests'
              else 'il manque des imports : full tests au plafond' end
    from fin
) q0(pod, label_id, label, mixte, budget, imports_passages, ft_attente, besoin, ft_passages, ft_10k, plafond, quota, raison) where mixte order by pod