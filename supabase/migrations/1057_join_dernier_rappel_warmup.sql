-- 10/12 (Max, cohorte du 14/12, point 7) : le dernier rappel du warm-up, vendredi 11/12 et samedi 12/12 à 11 h (Paris),
-- par l'action « warmup_cohorte » de la fonction join (quoi : dernier_rappel) : email « dernier_warmup » et WhatsApp
-- warmup_reminder (sa version UTILITY _u dès qu'elle est APPROVED) aux posteurs de la cohorte qui ont créé leur compte
-- TikTok sans lancer le warm-up. Une fois par jour et par personne (l'action saute ce qui est déjà parti) : le passage
-- de 11 h 20 reprend seulement ce que celui de 11 h n'a pas fini. Ne tourne que ces deux jours-là.
do $c$
begin
  if not exists (select 1 from cron.job where jobname = 'join-dernier-rappel-warmup') then
    perform cron.schedule('join-dernier-rappel-warmup', '0,20 10 11,12 12 *', $cmd$
      select net.http_post(url := 'https://mbikecieskoobeizixig.supabase.co/functions/v1/join',
        headers := jsonb_build_object('content-type', 'application/json', 'x-cron-secret', public.cron_secret_lire()),
        body := '{"action":"warmup_cohorte","cohorte":"2026-12-14","quoi":"dernier_rappel","simuler":false}'::jsonb,
        timeout_milliseconds := 150000)
      where (now() at time zone 'Europe/Paris')::date in ('2026-12-11', '2026-12-12')
    $cmd$);
  end if;
end
$c$;
