-- 07/12 (Max, Calyra) : l'OS lit aussi l'organisation Upwork « Maximilien Kender »
-- (contrats, offres, milestones, conversations ; message à la main possible), sans y agir.

-- 1. La liaison automatique par nom ne relie qu'à un contrat VIk Studios : un créateur Calyra
--    (contrat Maximilien Kender) n'est jamais relié tout seul (sinon accueil, relances, paie).
do $$
declare d text;
begin
  d := pg_get_functiondef('public.contrats_relier_noms(boolean)'::regprocedure);
  if position('u.organisation_id = ''2074065383597823773''' in d) = 0 then
    if (length(d) - length(replace(d, 'where u.actif and u.contrat_id is not null and u.freelancer_nom is not null', ''))) / length('where u.actif and u.contrat_id is not null and u.freelancer_nom is not null') <> 1 then
      raise exception 'contrats_relier_noms : motif introuvable ou multiple';
    end if;
    execute replace(d, 'where u.actif and u.contrat_id is not null and u.freelancer_nom is not null',
                       'where u.actif and u.contrat_id is not null and u.freelancer_nom is not null and u.organisation_id = ''2074065383597823773''');
  end if;
end $$;

-- 2. Milestones et conversations des contrats Maximilien Kender, toutes les 2 h (lecture seule).
do $$
begin
  perform cron.unschedule('upwork-lire-mk') where exists (select 1 from cron.job where jobname = 'upwork-lire-mk');
  perform cron.schedule('upwork-lire-mk', '55 */2 * * *', $c$
    select net.http_post(
      url := 'https://mbikecieskoobeizixig.supabase.co/functions/v1/upwork',
      headers := jsonb_build_object('content-type', 'application/json', 'x-cron-secret', public.cron_secret_lire()),
      body := '{"action":"lire_mk"}'::jsonb,
      timeout_milliseconds := 280000)
  $c$);
end $$;
