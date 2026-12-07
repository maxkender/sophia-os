-- 0948 : les crons du kill du vendredi (0947). Additif. Ils tournent mais ne font rien tant que les réglages sont
-- éteints (vendredi_calcul, samedi_auto, vendredi_popup_zero) ; l'heure de Paris est vérifiée dans la fonction
-- (heure d'été / d'hiver : chaque cron est posé sur les deux heures UTC possibles).
--   vendredi-calcul : vendredi 7 h → 11 h et samedi 14 h → 17 h (Paris), à la minute 17 : calcul, relevés Apify
--                     (le passage suivant reprend ce qui reste), pop-up du vendredi.
--   samedi-auto     : samedi 18 h 00 et 18 h 30 (Paris) : exécution (le 2e passage reprend ce qui reste).
do $$
begin
  perform cron.unschedule(j.jobid) from cron.job j where j.jobname in ('vendredi-calcul', 'vendredi-calcul-samedi', 'samedi-auto');
  perform cron.schedule('vendredi-calcul', '17 5,6,7,8,9,10 * * 5',
    $c$select net.http_post(url := 'https://mbikecieskoobeizixig.supabase.co/functions/v1/vendredi',
        headers := jsonb_build_object('content-type', 'application/json', 'x-cron-secret', public.cron_secret_lire()),
        body := '{"action":"calculer"}'::jsonb, timeout_milliseconds := 290000)$c$);
  perform cron.schedule('vendredi-calcul-samedi', '17 12,13,14,15,16 * * 6',
    $c$select net.http_post(url := 'https://mbikecieskoobeizixig.supabase.co/functions/v1/vendredi',
        headers := jsonb_build_object('content-type', 'application/json', 'x-cron-secret', public.cron_secret_lire()),
        body := '{"action":"calculer"}'::jsonb, timeout_milliseconds := 290000)$c$);
  perform cron.schedule('samedi-auto', '0,30 16,17 * * 6',
    $c$select net.http_post(url := 'https://mbikecieskoobeizixig.supabase.co/functions/v1/vendredi',
        headers := jsonb_build_object('content-type', 'application/json', 'x-cron-secret', public.cron_secret_lire()),
        body := '{"action":"executer"}'::jsonb, timeout_milliseconds := 290000)$c$);
end $$;
