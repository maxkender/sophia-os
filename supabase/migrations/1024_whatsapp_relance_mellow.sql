-- 1024 : le réglage de la relance WhatsApp « étape bloquante » des posteurs Mellow (demande de Max du 8/12).
--
-- Seulement un ajout : la ligne whatsapp_relance_mellow = { "mode": "off" } si elle n'existe pas. Rien d'autre ne
-- change (aucune table, aucune fonction, aucune donnée de posteur).
--
-- Éteint ("off", ou ligne absente) : l'action relance_mellow de la fonction whatsapp ne fait qu'une simulation (qui
-- recevrait quoi, dans quelle langue) ; rien ne part. { "mode": "on" } : seulement sur l'OK de Max, une fois les textes,
-- la liste et la soumission du modèle mellow_next_step chez Meta validés.
--
-- Retour arrière : delete from public.reglages where cle = 'whatsapp_relance_mellow';

insert into public.reglages (cle, valeur)
select 'whatsapp_relance_mellow', '{"mode": "off"}'::jsonb
 where not exists (select 1 from public.reglages r where r.cle = 'whatsapp_relance_mellow');
