-- 0951 : vendredi_entrees lue par pages, dans un ordre fixe (l'API coupe à 1000 lignes).
create or replace function public.vendredi_entrees_page(p_lundi date, p_de int, p_n int)
returns setof jsonb
language sql
stable
security definer
set search_path = public
as $$
  select e from public.vendredi_entrees(p_lundi) e
   order by e->>'compte_id'
  offset greatest(p_de, 0) limit least(greatest(p_n, 1), 1000);
$$;
revoke all on function public.vendredi_entrees_page(date, int, int) from public, anon, authenticated;
grant execute on function public.vendredi_entrees_page(date, int, int) to service_role;
