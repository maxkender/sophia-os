-- 09/12 : les ouvertures et les clics des emails de parrainage ne remontaient plus depuis le 30/11 au soir.
-- L'action « suivi » de la fonction parrainage (relire chez Brevo les événements du tag « parrainage » et les noter sur
-- l'invitation, à la date de l'événement) a été écrite le 30/11 « cron horaire », mais aucune tâche planifiée ne
-- l'appelait : elle n'a tourné qu'une fois, à la main. On la planifie chaque heure (minute 37), sur les 3 derniers jours.
-- Rien d'autre ne change : l'action est idempotente (parrainage_evenement_date garde la date la plus ancienne).
select cron.schedule('parrainage-suivi', '37 * * * *', $$
  select net.http_post(
    url := 'https://mbikecieskoobeizixig.supabase.co/functions/v1/parrainage',
    headers := jsonb_build_object('content-type', 'application/json', 'x-cron-secret', public.cron_secret_lire()),
    body := jsonb_build_object('action', 'suivi', 'jours', 3),
    timeout_milliseconds := 120000);
$$);
