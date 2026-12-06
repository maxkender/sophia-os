-- 1/12 (Max) : le filtre « Only posters who have already posted (first post with a link) » de la page Posters.
-- posteurs_ayant_poste (0507, onboarding) renvoie aussi les cohortes démarrées sans post et une ligne par posteur
-- (coupée à 1 000 par l'API). Ici : seulement ceux qui ont un post publié avec un lien, en UN tableau.
-- Appliquée en base le 1/12.
create or replace function public.posteurs_ont_publie()
returns uuid[]
language sql
stable
security definer
set search_path to 'public'
as $$
  select coalesce(array_agg(distinct c.poster_id), '{}')
    from public.passages pa
    join public.comptes c on c.id = pa.compte_id
   where pa.publie_url is not null and c.poster_id is not null and public.is_admin();
$$;
revoke all on function public.posteurs_ont_publie() from public, anon;
grant execute on function public.posteurs_ont_publie() to authenticated;
