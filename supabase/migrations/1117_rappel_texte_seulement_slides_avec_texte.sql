-- 17/12 (audit) : le rappel hebdo « the text on your slides » partait à tous les posteurs actifs,
-- même à ceux dont les slides n'ont aucun texte (« No text on this slide: post the photo as it is »).
-- Il ne part plus qu'aux posteurs qui ont eu au moins une slide avec du texte dans les 7 derniers jours.
-- Le posteur a eu au moins une slide avec du texte à recopier dans les 7 derniers jours.
CREATE OR REPLACE FUNCTION public.controle_posts_a_du_texte(p_poster uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (
    select 1 from public.comptes c
      join public.posts po on po.compte_id = c.id
      join public.post_slides s on s.post_id = po.id
     where c.poster_id = p_poster
       and po.date_publication_prevue >= now() - interval '7 days'
       and po.date_publication_prevue < now() + interval '1 day'
       and nullif(btrim(s.texte_overlay), '') is not null
  );
$function$;

REVOKE ALL ON FUNCTION public.controle_posts_a_du_texte(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.controle_posts_rappel_hebdo(p_simuler boolean DEFAULT false)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  n int;
  v_cle text := 'rappel_texte:' || to_char(now() at time zone 'Europe/Paris', 'IYYY-"W"IW');
begin
  if coalesce(auth.role(), '') not in ('', 'service_role') and not public.is_admin() then
    raise exception 'controle_posts_rappel_hebdo : réservé à l''admin' using errcode = '42501';
  end if;
  if p_simuler then
    select count(*) into n from public.profiles p
     where p.is_active and exists (select 1 from public.user_roles r where r.user_id = p.id and r.role = 'poster')
       and public.controle_posts_a_du_texte(p.id)
       and not exists (select 1 from public.posteur_annonces a where a.poster_id = p.id and a.cle = v_cle);
    return n;
  end if;
  if not coalesce((select (valeur->>'rappel_hebdo')::boolean from public.reglages where cle = 'controle_posts'), false) then
    return 0;
  end if;
  insert into public.posteur_annonces (poster_id, cle, texte)
  select p.id, v_cle, public.controle_posts_texte('rappel_texte', p.id)
    from public.profiles p
   where p.is_active and exists (select 1 from public.user_roles r where r.user_id = p.id and r.role = 'poster')
     and public.controle_posts_a_du_texte(p.id)
  on conflict (poster_id, cle) do nothing;
  get diagnostics n = row_count;
  return n;
end;
$function$;
