-- 03/12 : les posteurs à inviter sur Mellow : Ruul actifs hors États-Unis (les US restent sur Ruul), pas arrêtés,
-- pas déjà invités. L'email est celui de Ruul (celui où ils sont payés), sinon l'email perso.
create or replace function public.mellow_candidats()
returns table (poster_id uuid, email text, prenom text, nom text, pays text)
language sql stable security definer set search_path to 'public' as $$
  select p.id, lower(trim(coalesce(p.ruul_email, h.email_perso, p.email_perso))), p.prenom, p.nom, upper(h.pays_code)
    from public.profiles p
    left join public.hub_posteurs h on h.profile_id = p.id
   where p.is_active and p.canal_paie in ('ruul', 'mellow')
     and upper(coalesce(h.pays_code, '')) <> 'US'
     and coalesce(p.ruul_email, h.email_perso, p.email_perso) is not null
     and not public.ne_plus_contacter_bloque(p.id)
     and not exists (select 1 from public.mellow_posteurs m where m.poster_id = p.id and m.invite_at is not null);
$$;
revoke all on function public.mellow_candidats() from public, anon, authenticated;
grant execute on function public.mellow_candidats() to service_role;

insert into public.reglages (cle, valeur)
values ('mellow', jsonb_build_object('invitations_actives', false, 'service_id', 3086, 'devise', 'USD'))
on conflict (cle) do nothing;
