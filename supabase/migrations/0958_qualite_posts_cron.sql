-- 0958 (4/12, Max) : le passage de la qualité des posts v2 (fonction qualite-posts, 0956). Ajout seulement.
-- Le cron tourne mais la fonction ne fait RIEN tant que le réglage qualite_v2 est sur « off » (valeur créée par 0956).
-- Après la relecture de la nuit (01-05 UTC), puis trois fois dans la journée.
do $$
begin
  perform cron.unschedule(j.jobid) from cron.job j where j.jobname = 'qualite-posts';
  perform cron.schedule('qualite-posts', '41 6,10,14,18 * * *',
    $c$select net.http_post(url := 'https://mbikecieskoobeizixig.supabase.co/functions/v1/qualite-posts',
        headers := jsonb_build_object('content-type', 'application/json', 'x-cron-secret', public.cron_secret_lire()),
        body := '{}'::jsonb, timeout_milliseconds := 150000)$c$);
end $$;
