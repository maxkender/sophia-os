-- 17/12 (Max) : le label proposé pour le 2e compte du jeudi suit l'assignation classique (fonction ckd,
-- action doubles_jeudi_labels), 10 minutes après la préparation des propositions (doubles-jeudi-preparer, 6 h 17).
-- Seules les lignes pas encore décidées et sans label choisi à la main changent.
select cron.schedule(
  'doubles-jeudi-labels',
  '27 6 * * 4',
  $$select net.http_post(
      url := 'https://mbikecieskoobeizixig.supabase.co/functions/v1/ckd',
      headers := jsonb_build_object('content-type', 'application/json', 'x-cron-secret', public.cron_secret_lire()),
      body := jsonb_build_object('action', 'doubles_jeudi_labels', 'jeudi', ((now() at time zone 'Europe/Paris')::date)::text, 'executer', true),
      timeout_milliseconds := 120000
    )$$
);
