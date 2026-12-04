-- 03/12 : le jeton de renouvellement Mellow (40 jours) gardé chiffré dans Vault, lu et écrit par la fonction mellow seule.
create or replace function public.mellow_refresh_lire() returns text
language sql stable security definer set search_path to 'public' as $$
  select decrypted_secret from vault.decrypted_secrets where name = 'mellow_refresh_token' limit 1;
$$;
create or replace function public.mellow_refresh_ecrire(p_token text) returns void
language plpgsql security definer set search_path to 'public' as $$
declare v_id uuid;
begin
  select id into v_id from vault.secrets where name = 'mellow_refresh_token';
  if v_id is null then perform vault.create_secret(p_token, 'mellow_refresh_token', 'Mellow refresh token (40 jours)');
  else perform vault.update_secret(v_id, p_token); end if;
end $$;
revoke all on function public.mellow_refresh_lire() from public, anon, authenticated;
revoke all on function public.mellow_refresh_ecrire(text) from public, anon, authenticated;
grant execute on function public.mellow_refresh_lire() to service_role;
grant execute on function public.mellow_refresh_ecrire(text) to service_role;
