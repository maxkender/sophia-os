-- 0967 (05/12, Max) : le récap support de Max sur sa conversation WhatsApp (9 h et 18 h, Paris), une ligne par demande
-- avec son code court (« P41 ») : (a) les posteurs qui disent que ce n'est pas réglé (demande rouverte), (b) les
-- réponses où le bot n'était pas sûr. Max répond « P41 … » : sa réponse part au posteur (chemin repondre du support).
-- Additif : deux colonnes nullables (support_demandes), la contrainte de source de whatsapp_max_problemes élargie
-- (+ « recap »), un réglage ÉTEINT (inséré seulement s'il n'existe pas), un cron qui ne fait rien tant qu'il est éteint.
-- Aucune ligne existante n'est modifiée.

-- Le bot n'était pas sûr (« We're checking », verdict de paie incertain) : quand et pourquoi (posé par la fonction support).
alter table public.support_demandes add column if not exists incertain_at timestamptz;
alter table public.support_demandes add column if not exists incertain_pourquoi text;
create index if not exists support_demandes_incertain on public.support_demandes (incertain_at) where incertain_at is not null;
create index if not exists support_demandes_rouverte on public.support_demandes (rouverte_at) where rouverte_at is not null;

-- La source « recap » : le message du récap (sans demande) et ses lignes (une par demande, même code court).
alter table public.whatsapp_max_problemes drop constraint if exists whatsapp_max_problemes_source_check;
alter table public.whatsapp_max_problemes add constraint whatsapp_max_problemes_source_check
  check (source in ('audit', 'support', 'vendredi', 'recap'));
create index if not exists whatsapp_max_problemes_demande on public.whatsapp_max_problemes (demande_id) where demande_id is not null;

-- support_recap_max : { mode: "on" | "off", heures?: [9, 18] (Paris), max_lignes?: 20 }. Les réponses de Max aux lignes
-- sont lues dès que ce réglage OU support_whatsapp_max est allumé (numéro de Max : celui de support_whatsapp_max).
insert into public.reglages (cle, valeur)
values ('support_recap_max', '{"mode":"off","heures":[9,18],"max_lignes":20}'::jsonb)
on conflict (cle) do nothing;

-- Le cron : 7 h 07, 8 h 07, 16 h 07 et 17 h 07 UTC ; la fonction ne garde que 9 h et 18 h à Paris (été / hiver),
-- une fois par créneau (signature recap:<jour>:<heure>).
do $$
begin
  perform cron.unschedule(j.jobid) from cron.job j where j.jobname = 'whatsapp-max-recap';
  perform cron.schedule('whatsapp-max-recap', '7 7,8,16,17 * * *',
    $c$select net.http_post(url := 'https://mbikecieskoobeizixig.supabase.co/functions/v1/whatsapp',
        headers := jsonb_build_object('content-type', 'application/json', 'x-cron-secret', public.cron_secret_lire()),
        body := '{"action":"max_recap"}'::jsonb, timeout_milliseconds := 120000)$c$);
end $$;
