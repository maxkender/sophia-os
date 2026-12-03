-- 0921 (2/12) : l'annonce du rythme Ruul part par lots ; ce passage relance un lot tant qu'il reste des posteurs Ruul
-- actifs jamais prévenus, puis ne fait plus rien (le cron est retiré une fois tout le monde prévenu).
create or replace function public.ruul_rythme_annonce_relancer()
returns boolean language plpgsql security definer set search_path to 'public' as $$
begin
  if not exists (select 1 from public.profiles pr
                  where pr.is_active and pr.canal_paie = 'ruul'
                    and exists (select 1 from public.user_roles ur where ur.user_id = pr.id and ur.role = 'poster')
                    and not exists (select 1 from public.ruul_rythme_annonces a where a.poster_id = pr.id)) then
    return false;
  end if;
  perform net.http_post(url := 'https://mbikecieskoobeizixig.supabase.co/functions/v1/ruul',
    headers := jsonb_build_object('content-type', 'application/json', 'x-cron-secret', public.cron_secret_lire()),
    timeout_milliseconds := 150000, body := jsonb_build_object('action', 'rythme_annonce', 'confirmer', true));
  return true;
end $$;
revoke all on function public.ruul_rythme_annonce_relancer() from public, anon, authenticated;
-- Toutes les 10 minutes (un lot s'arrête à 110 s ; la file pg_net est souvent chargée).
select cron.schedule('ruul-rythme-annonce', '*/10 * * * *', 'select public.ruul_rythme_annonce_relancer()');
