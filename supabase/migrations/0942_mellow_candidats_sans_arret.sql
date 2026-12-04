-- 04/12 : l'invitation Mellow du 03/12 est partie à 21 posteurs qui avaient demandé l'arrêt (relances_stop_at).
-- Les candidats à l'invitation excluent désormais toute personne avec un arrêt demandé.
create or replace function public.mellow_candidats()
 returns table(poster_id uuid, email text, prenom text, nom text, pays text)
 language sql stable security definer set search_path to 'public'
as $function$
  select p.id, lower(trim(coalesce(p.ruul_email, h.email_perso, p.email_perso))), p.prenom, p.nom, upper(h.pays_code)
    from public.profiles p
    left join public.hub_posteurs h on h.profile_id = p.id
   where p.is_active and p.canal_paie in ('ruul', 'mellow')
     and upper(coalesce(h.pays_code, '')) <> 'US'
     and coalesce(p.ruul_email, h.email_perso, p.email_perso) is not null
     and p.relances_stop_at is null
     and not public.ne_plus_contacter_bloque(p.id)
     and not exists (select 1 from public.mellow_posteurs m where m.poster_id = p.id and m.invite_at is not null);
$function$;
