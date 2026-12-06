-- 0960 (04/12, Max) : les crons de la conversation WhatsApp avec Max (0959). Additif. Ils tournent mais ne font rien
-- tant que les réglages sont éteints (support_whatsapp_max, support_whatsapp_max_vendredi).
--   whatsapp-max-problemes : toutes les 15 min : les nouveaux vrais problèmes (audit, support niveau max) et la file
--                            (problèmes en attente de la fenêtre de 24 h).
--   whatsapp-max-vendredi  : vendredi, 8 h 03 et 9 h 03 UTC ; la fonction ne garde que 10 h à Paris (heure d'été /
--                            d'hiver), une seule fois par semaine (signature vendredi:<lundi>).
do $$
begin
  perform cron.unschedule(j.jobid) from cron.job j where j.jobname in ('whatsapp-max-problemes', 'whatsapp-max-vendredi');
  perform cron.schedule('whatsapp-max-problemes', '*/15 * * * *',
    $c$select net.http_post(url := 'https://mbikecieskoobeizixig.supabase.co/functions/v1/whatsapp',
        headers := jsonb_build_object('content-type', 'application/json', 'x-cron-secret', public.cron_secret_lire()),
        body := '{"action":"max_problemes"}'::jsonb, timeout_milliseconds := 120000)$c$);
  perform cron.schedule('whatsapp-max-vendredi', '3 8,9 * * 5',
    $c$select net.http_post(url := 'https://mbikecieskoobeizixig.supabase.co/functions/v1/whatsapp',
        headers := jsonb_build_object('content-type', 'application/json', 'x-cron-secret', public.cron_secret_lire()),
        body := '{"action":"max_vendredi"}'::jsonb, timeout_milliseconds := 120000)$c$);
end $$;
