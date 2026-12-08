-- 1012 : un message au posteur quand la liste du vendredi coupe un compte (08/12, Max : « il faut vraiment que tu
-- envoies un message quand on kill … et pareil pour les doubles »). Additif.
--
-- * Interrupteur `vendredi_kill_message` : « off » à la création ; seul « on » crée le message (Max l'allume).
-- * Un message par posteur et par semaine (posteur_messages type 'kill', unique posteur / type / semaine), écrit
--   une fois tous les Kills du passage faits, pour savoir s'il lui reste un compte :
--     - plus aucun compte actif : `kill_message_texte` (le texte du Kill déjà validé, 0382) ;
--     - un autre compte continue (double) : `vendredi_kill_un_compte_texte`, avec {comptes} (les @ coupés) ;
--     - Kill & don't pay (aucun post de la semaine) : `vendredi_kill_np_texte`.
-- * Le message part en bandeau sur le dashboard (« Message from the team ») et en DM Slack (fonction vendredi).
-- Rien n'est envoyé par cette migration.

insert into public.reglages (cle, valeur) values
  ('vendredi_kill_message', to_jsonb('off'::text)),
  ('vendredi_kill_un_compte_texte', to_jsonb(
    'Hi {prenom}, your account {comptes} isn''t getting enough views, so we''re stopping it: please don''t post on it after Sunday. This week is paid as usual on Monday. Your other account continues as normal, nothing changes there 🙂'::text)),
  ('vendredi_kill_np_texte', to_jsonb(
    'Hi {prenom}, we didn''t see any posts from you this week, so this week isn''t paid and we''re ending our collaboration. Thank you for your time, and all the best!'::text))
on conflict (cle) do nothing;

create or replace function public.vendredi_kill_message_creer(p_poster uuid, p_lundi date, p_handles text[], p_sans_paie boolean)
returns setof public.posteur_messages
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_prenom text;
  v_reste int;
  v_cle text;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'vendredi_kill_message_creer : réservé à la fonction vendredi';
  end if;
  if coalesce((select case when valeur = 'true'::jsonb then 'on' when valeur = 'false'::jsonb then 'off' else valeur #>> '{}' end
                 from public.reglages where cle = 'vendredi_kill_message'), 'off') <> 'on' then
    return;
  end if;
  -- Comme kill_message_creer (0382) : un compte reste s'il est actif sans arrêt en attente.
  select count(*) into v_reste from public.comptes c
   where c.poster_id = p_poster and c.is_active
     and not exists (select 1 from public.ckd_arrets a where a.compte_id = c.id and a.annule_at is null and a.fait_at is null);
  v_cle := case when v_reste > 0 then 'vendredi_kill_un_compte_texte'
                when p_sans_paie then 'vendredi_kill_np_texte'
                else 'kill_message_texte' end;
  select prenom into v_prenom from public.profiles where id = p_poster;
  return query
  insert into public.posteur_messages (poster_id, semaine, type, texte)
  values (p_poster, p_lundi, 'kill',
          public.posteur_texte_vars(v_cle, v_prenom, jsonb_build_object('comptes',
            coalesce(array_to_string(array(select '@' || ltrim(h, '@') from unnest(p_handles) h where coalesce(h, '') <> ''), ', '), ''))))
  on conflict (poster_id, type, semaine) do nothing
  returning *;
end;
$$;

revoke all on function public.vendredi_kill_message_creer(uuid, date, text[], boolean) from public, anon, authenticated;
grant execute on function public.vendredi_kill_message_creer(uuid, date, text[], boolean) to service_role;
