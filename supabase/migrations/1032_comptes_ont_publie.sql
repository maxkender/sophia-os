-- 09/12 (Max) : la vue tableau des posteurs ne garde que les comptes actifs qui ont déjà posté une fois.
-- Même définition que posteurs_ont_publie (0897), mais par compte : un passage publié avec un lien.
-- Additif : une fonction en lecture seule, réservée à l'admin. Aucune donnée modifiée.
create or replace function public.comptes_ont_publie()
returns uuid[]
language sql
stable
security definer
set search_path to 'public'
as $$
  select coalesce(array_agg(distinct pa.compte_id), '{}')
    from public.passages pa
   where pa.publie_url is not null and pa.compte_id is not null and public.is_admin();
$$;
revoke all on function public.comptes_ont_publie() from public, anon;
grant execute on function public.comptes_ont_publie() to authenticated;
