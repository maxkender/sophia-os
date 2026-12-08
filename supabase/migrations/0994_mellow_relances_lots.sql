-- 0994 (07/12) : la relance Mellow passe toutes les 20 min de 08:00 à 18:40 UTC (9 h–19 h 40 Paris). Chaque passage
-- s'arrête après 100 s (les emails sont traduits un par un) ; un posteur n'a jamais plus d'une relance par jour.
do $cron$
begin
  if exists (select 1 from cron.job where jobname = 'mellow-relances') then
    perform cron.unschedule('mellow-relances');
  end if;
  perform cron.schedule('mellow-relances', '*/20 8-18 * * *', $c$
    select net.http_post(
      url := 'https://mbikecieskoobeizixig.supabase.co/functions/v1/mellow',
      headers := jsonb_build_object('content-type', 'application/json', 'x-cron-secret', public.cron_secret_lire()),
      body := jsonb_build_object('action', 'relances', 'executer', true),
      timeout_milliseconds := 280000);
  $c$);
end
$cron$;
