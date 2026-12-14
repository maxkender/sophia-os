-- 1102 (14/12) : le cron des couleurs (1101) lançait jusqu'à 12 appels de `couleurs-medias` en même temps. Ils sont
-- servis par le même worker Edge, qui n'a que 2 s de calcul en tout : les 12 ont été coupés (« CPU Time exceeded »).
-- Désormais un appel toutes les 15 secondes tant qu'il reste des photos sans couleurs ; la fonction lit les JPEG à
-- moitié (`jpeg_dc.ts`, ~50 ms par photo) et s'arrête après ~0,6 s de calcul.

create or replace function public.couleurs_medias_lancer()
returns int
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_secret text;
begin
  if not exists (
    select 1
      from media_library m
     where m.couleurs is null and m.texte_restant = false and m.storage_path like 'propre/%'
       and (m.couleurs_reserve_le is null or m.couleurs_reserve_le < now() - interval '15 minutes')
  ) then
    return 0;
  end if;
  select s.decrypted_secret into v_secret from vault.decrypted_secrets s where s.name = 'cron_secret' limit 1;
  perform net.http_post(
    url := 'https://mbikecieskoobeizixig.supabase.co/functions/v1/couleurs-medias',
    headers := jsonb_build_object('content-type', 'application/json', 'x-cron-secret', v_secret),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
  return 1;
end;
$$;

revoke all on function public.couleurs_medias_lancer() from public, anon, authenticated, service_role;

do $$
begin
  if exists (select 1 from cron.job where jobname = 'couleurs-medias') then
    perform cron.unschedule('couleurs-medias');
  end if;
  perform cron.schedule('couleurs-medias', '15 seconds', 'select public.couleurs_medias_lancer()');
end $$;
