-- 17/12 : le calcul des labels des doubles (1123) dépasse 2 minutes en un appel : 5 lots de 8 lignes (40 au plus).
select cron.schedule(
  'doubles-jeudi-labels',
  '27 6 * * 4',
  $$select net.http_post(
      url := 'https://mbikecieskoobeizixig.supabase.co/functions/v1/ckd',
      headers := jsonb_build_object('content-type', 'application/json', 'x-cron-secret', public.cron_secret_lire()),
      body := jsonb_build_object('action', 'doubles_jeudi_labels', 'jeudi', ((now() at time zone 'Europe/Paris')::date)::text,
                                 'executer', true, 'offset', o, 'limite', 8),
      timeout_milliseconds := 150000
    ) from generate_series(0, 32, 8) o$$
);
