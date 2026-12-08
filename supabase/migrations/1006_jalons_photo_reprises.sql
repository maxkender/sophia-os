-- 1006 (08/12, go de Max, suivi P106) : la photo des vues J1, J3 et J7 repasse plus tard dans la matinée.
--
-- `vues-jalons-nuit` (0514) photographie à 3 h 05 UTC (4 h 05 à Paris) les posts déjà relevés, une seule fois.
-- Dans la nuit du 7 au 8/12, le relevé a duré de minuit à 7 h 11 (Paris) : 681 comptes, environ 95 par heure,
-- parce que 651 comptes avaient posté le 7/12 contre 510 le 6/12. La photo n'a pris que 705 posts du 7/12 sur
-- 1 270 ; les autres n'auraient jamais eu de J1, et la barre J1 du 7/12 dans « Vues par jour » (Pilotage)
-- montrait 2,2 M de vues au lieu de 3,4 M. Le plan du 8/12 compte 893 comptes.
--
-- La même photo repasse à 5 h 05, 7 h 05 et 9 h 05 UTC (6 h 05, 8 h 05 et 10 h 05 à Paris). Un post déjà
-- photographié garde sa valeur (`on conflict do nothing`) ; un post relevé plus tard est pris au passage
-- suivant, avec quelques heures de plus. La date de Paris, donc les posts visés, reste la même toute la matinée.
--
-- Rattrapage du 7/12, fait à la main le 08/12 à 10 h 20 (Paris), hors migration : les 530 posts relevés entre
-- 4 h 06 et 7 h 11 recopiés en J1 avec leur heure de relevé (`releve_at = stats_maj_at`), 1 188 024 vues.
--
-- ✅ Appliquée le 2026-12-08 (MCP).
--
-- Retour arrière : select cron.schedule('vues-jalons-nuit', '5 3 * * *', 'select public.passage_vues_photographier()');

select cron.schedule('vues-jalons-nuit', '5 3,5,7,9 * * *', 'select public.passage_vues_photographier()');
