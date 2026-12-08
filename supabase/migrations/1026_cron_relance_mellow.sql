-- 1026 (08/12, OK de Max) : le passage de la relance WhatsApp « étape bloquante » des posteurs Mellow (action
-- relance_mellow de la fonction whatsapp), toutes les heures de 7 h à 19 h UTC. Les heures du posteur (9 h – 21 h) et
-- une seule relance par étape sont vérifiées par la fonction. Tant que le réglage whatsapp_relance_mellow n'est pas
-- { "mode": "on" }, l'action ne fait qu'une simulation : rien ne part, rien n'est écrit.
-- Retour arrière : select cron.unschedule('whatsapp-relance-mellow');
do $$
begin
  if exists (select 1 from cron.job where jobname = 'whatsapp-relance-mellow') then
    perform cron.unschedule('whatsapp-relance-mellow');
  end if;
  perform cron.schedule('whatsapp-relance-mellow', '25 7-19 * * *', $c$
    select net.http_post(url := 'https://mbikecieskoobeizixig.supabase.co/functions/v1/whatsapp',
      headers := jsonb_build_object('content-type', 'application/json', 'x-cron-secret', public.cron_secret_lire()),
      body := '{"action":"relance_mellow","simuler":false}'::jsonb, timeout_milliseconds := 150000)
  $c$);
end $$;
