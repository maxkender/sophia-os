-- 0963 : la liste du vendredi, précalculée (05/12). vendredi_entrees prend ~5 s à vide ; appelée par la fonction vendredi
-- (rôle authenticator, statement_timeout = 8 s), elle dépassait une fois sur deux dès que d'autres tâches tournaient
-- (« canceling statement due to statement timeout » le 05/12 à 08:00 et 08:10 UTC). pg_cron n'a pas cette limite :
-- il remplit un cache toutes les 20 min le vendredi et le samedi ; la fonction le lit s'il a moins de 45 min, sinon elle
-- garde l'ancien chemin (vendredi_entrees_tout). Additif : une table, une fonction, une tâche planifiée.

create table if not exists public.vendredi_entrees_cache (
  lundi date primary key,
  data jsonb not null,
  comptes integer not null,
  calcule_at timestamptz not null default now()
);
alter table public.vendredi_entrees_cache enable row level security;
revoke all on table public.vendredi_entrees_cache from anon, authenticated;

create or replace function public.vendredi_entrees_cacher(p_lundi date default null)
returns integer
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_lundi date := coalesce(p_lundi, date_trunc('week', (now() at time zone 'Europe/Paris'))::date);
  v_data jsonb;
begin
  -- vendredi_entrees n'accepte que l'admin ou le rôle de service : on se présente comme le rôle de service, pour cet appel.
  perform set_config('request.jwt.claims', '{"role":"service_role"}', true);
  v_data := public.vendredi_entrees_tout(v_lundi);
  insert into public.vendredi_entrees_cache (lundi, data, comptes, calcule_at)
  values (v_lundi, v_data, jsonb_array_length(v_data), now())
  on conflict (lundi) do update set data = excluded.data, comptes = excluded.comptes, calcule_at = excluded.calcule_at;
  return jsonb_array_length(v_data);
end;
$function$;

revoke all on function public.vendredi_entrees_cacher(date) from public, anon, authenticated;
grant execute on function public.vendredi_entrees_cacher(date) to service_role;

-- Vendredi et samedi, toutes les 20 min (minutes 5, 25, 45 : hors des passages à 0/15/30).
select cron.unschedule('vendredi-entrees-cache') where exists (select 1 from cron.job where jobname = 'vendredi-entrees-cache');
select cron.schedule('vendredi-entrees-cache', '5,25,45 * * * 5,6', $$select public.vendredi_entrees_cacher()$$);
