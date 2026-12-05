-- 20 · Contenus des 7 pods anciens proposés à l'archivage (audit n°3, 05/12).
-- LECTURE SEULE : cette requête liste, elle n'archive rien. L'archivage est décidé par Max et fait par le moteur.
-- 1) full tests encore à juger, sauf ceux dont un passage a déjà r >= 1 ;
-- 2) déclinaisons sans verdict, jamais publiées, dont le parent n'a jamais fait 10 k.
with pods(p) as (values ('originaux_smart_girl'),('originaux_beau_smart_girl'),('originaux_weird_alpha'),
  ('originaux_alpha_male'),('originaux_alpha_yellow'),('originaux_rh'),('originaux_clean_study')),
ft as (select c.id, c.pod, 'full_test' sorte from contenus c
  where c.type_bleo='full_test' and c.etat_bleo='a_juger' and c.verdict='en_attente' and c.pod in (select p from pods)
    and not exists (select 1 from passages p where p.contenu_id=c.id and not coalesce(p.est_rappel,false) and p.r >= 1)),
de as (select c.id, c.pod, 'declinaison' sorte from contenus c
  where c.type_bleo='declinaison' and c.verdict='en_attente' and c.pod in (select p from pods)
    and not exists (select 1 from passages p where p.contenu_id=c.id and p.publie_at is not null and not coalesce(p.est_rappel,false))
    and coalesce((select max(p.vues) from passages p where p.contenu_id=c.parent_bleo_id),0) < 10000)
select * from ft union all select * from de;
