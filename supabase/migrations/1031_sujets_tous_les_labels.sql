-- 09/12 (Max) : « lance pour tous les labels » : un sujet par label éligible chaque jour (30 au plus), au lieu de 10.
-- Le budget des éclaireurs (50 $ par jour en commun) reste la limite : un sujet pas fini reste en attente et le label
-- ne reçoit pas de nouveau sujet tant qu'il l'est.
select cron.unschedule('sources-sujets-du-jour');
select cron.schedule('sources-sujets-du-jour', '40 5 * * *', $$select public.sources_sujets_du_jour(current_date, 30, true)$$);
