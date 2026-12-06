-- 20 · Full tests des 7 anciens pods proposés à l'archivage (audit n°3 et plan consolidé, 05/12).
-- LECTURE SEULE : cette requête liste, elle n'archive rien. L'archivage est décidé par Max et fait par le moteur.
-- Liste : full tests encore à juger, sauf ceux dont un passage a déjà r >= 1 (505 au 5/12 ; 36 gardés).
-- [05/12 soir] Partie « déclinaisons » RETIRÉE : une déclinaison d'une famille gagnante ne passe pas par la
-- file à juger (les archiver ne réduit pas le retard), et elles trouvent 10 fois plus de nouveaux gagnants
-- que les full tests (2,0 contre 0,2 pour 100 créneaux). Voir analyse/rapports/2026-12-05-plan-bleo-podz.md §1.
with pods(p) as (values ('originaux_smart_girl'),('originaux_beau_smart_girl'),('originaux_weird_alpha'),
  ('originaux_alpha_male'),('originaux_alpha_yellow'),('originaux_rh'),('originaux_clean_study'))
select c.id, c.pod, 'full_test' sorte from contenus c
where c.type_bleo='full_test' and c.etat_bleo='a_juger' and c.verdict='en_attente' and c.pod in (select p from pods)
  and not exists (select 1 from passages p where p.contenu_id=c.id and not coalesce(p.est_rappel,false) and p.r >= 1);
