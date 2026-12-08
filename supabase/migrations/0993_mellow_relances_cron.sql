-- 0993 (07/12, Max : « ok relance auto ») : la relance Mellow part chaque jour à 10:05 UTC (11:05 Paris, dans la
-- fenêtre 9 h–20 h). La fonction mellow (action relances) n'envoie qu'à qui n'est pas prêt, une fois par jour au plus,
-- 7 fois au plus, jamais à qui est en STOP ; elle s'arrête d'elle-même pour un posteur dès que son compte Mellow est prêt.
do $cron$
begin
  if exists (select 1 from cron.job where jobname = 'mellow-relances') then
    perform cron.unschedule('mellow-relances');
  end if;
  perform cron.schedule('mellow-relances', '5 10 * * *', $c$
    select net.http_post(
      url := 'https://mbikecieskoobeizixig.supabase.co/functions/v1/mellow',
      headers := jsonb_build_object('content-type', 'application/json', 'x-cron-secret', public.cron_secret_lire()),
      body := jsonb_build_object('action', 'relances', 'executer', true),
      timeout_milliseconds := 280000);
  $c$);
end
$cron$;
