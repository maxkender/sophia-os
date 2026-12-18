-- 17/12 : les lots de labels des doubles passent l'un après l'autre (6 h 27, 30, 33, 36, 39), pour que chaque lot
-- compte les 2es comptes déjà proposés par les lots d'avant (sinon les 40 vont au même label).
select cron.schedule(
  'doubles-jeudi-labels',
  '27,30,33,36,39 6 * * 4',
  $$select net.http_post(
      url := 'https://mbikecieskoobeizixig.supabase.co/functions/v1/ckd',
      headers := jsonb_build_object('content-type', 'application/json', 'x-cron-secret', public.cron_secret_lire()),
      body := jsonb_build_object('action', 'doubles_jeudi_labels', 'jeudi', ((now() at time zone 'Europe/Paris')::date)::text,
                                 'executer', true, 'offset', ((extract(minute from now())::int - 27) / 3) * 8, 'limite', 8),
      timeout_milliseconds := 150000
    )$$
);
