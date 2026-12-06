-- 0887 (30/11, Max : « diviser le Top posts d'hier par application, pareil pour le Vues par jour ») : le graphique
-- « Vues par jour » du Pilotage, application par application.
--
-- `vues_par_jour_publication_app` a les mêmes colonnes et le même calcul que `vues_par_jour_publication` (0732), avec
-- en plus `application_id` : l'application que le post promeut (`passages.application_id`). Une ligne par jour et par
-- application ; un post sans application est rangé sous `application_id` nul. La vue de 0732 reste telle quelle : le
-- Pilotage la lit toujours pour « Toutes ».
--
-- security_invoker : la vue lit `passages` avec les droits de l'appelant (les admins du Pilotage).
--
-- ✅ Appliquée le 2026-11-30 (MCP). Enregistrée en base sous le nom « 0886_vues_par_jour_application » (renumérotée 0887 ensuite : 0886 a été pris par un autre PR). Vérifié sur 5 jours : la somme des applications égale le total de 0732.
--
-- Retour arrière : drop view public.vues_par_jour_publication_app.

create or replace view public.vues_par_jour_publication_app
  with (security_invoker = true)
as
select p.date_publication_prevue as jour,
       p.application_id,
       sum(p.vues) as vues,
       count(*)::integer as posts_publies,
       count(p.vues)::integer as posts_mesures,
       count(distinct p.compte_id) filter (where p.vues is not null)::integer as nb_comptes,
       sum(j1.vues) as vues_j1,
       sum(j3.vues) as vues_j3,
       sum(j7.vues) as vues_j7,
       count(j1.vues)::integer as posts_j1,
       count(j3.vues)::integer as posts_j3,
       count(j7.vues)::integer as posts_j7,
       percentile_cont(0.5) within group (order by p.vues) as med,
       percentile_cont(0.5) within group (order by j1.vues) as med_j1,
       percentile_cont(0.5) within group (order by j3.vues) as med_j3,
       percentile_cont(0.5) within group (order by j7.vues) as med_j7
  from public.passages p
  left join public.posts po on po.id = p.post_id
  left join public.passage_vues_jalons j1 on j1.passage_id = p.id and j1.age_jours = 1
  left join public.passage_vues_jalons j3 on j3.passage_id = p.id and j3.age_jours = 3
  left join public.passage_vues_jalons j7 on j7.passage_id = p.id and j7.age_jours = 7
 where p.statut = 'publie'
   and not coalesce(po.est_test, false)
   and p.date_publication_prevue >= (now() at time zone 'Europe/Paris')::date - 120
 group by p.date_publication_prevue, p.application_id;

comment on view public.vues_par_jour_publication_app is
  'Pilotage (0887) : les vues par jour de publication de 0732, par application promue (passages.application_id).';

revoke all on public.vues_par_jour_publication_app from anon;
grant select on public.vues_par_jour_publication_app to authenticated;
