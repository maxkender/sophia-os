-- 11/12 : le relevé TikTok des comptes sous 6 liens, chaque lundi de 1 h à 5 h 45 (Paris, hiver), avant paie_generer (6 h).
select cron.unschedule('paie-verif-tiktok') where exists (select 1 from cron.job where jobname = 'paie-verif-tiktok');
select cron.schedule('paie-verif-tiktok', '*/15 0-4 * * 1', $c$
  select net.http_post(url := 'https://mbikecieskoobeizixig.supabase.co/functions/v1/vendredi',
    headers := jsonb_build_object('content-type', 'application/json', 'x-cron-secret', public.cron_secret_lire()),
    body := '{"action":"verifier_paie"}'::jsonb, timeout_milliseconds := 150000)
$c$);
