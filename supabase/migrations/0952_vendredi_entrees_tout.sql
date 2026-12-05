-- 0952 : vendredi_entrees en un seul tableau jsonb (une ligne : pas de coupure à 1000, un seul calcul).
create or replace function public.vendredi_entrees_tout(p_lundi date)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(jsonb_agg(e), '[]'::jsonb) from public.vendredi_entrees(p_lundi) e;
$$;
revoke all on function public.vendredi_entrees_tout(date) from public, anon, authenticated;
grant execute on function public.vendredi_entrees_tout(date) to service_role;
