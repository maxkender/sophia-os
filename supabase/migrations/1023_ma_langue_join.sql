-- 1023 : la langue d'un posteur pour ses écrans (demande de Max du 8/12).
--
-- Les posteurs payés par Mellow (profiles.canal_paie = 'mellow') voient leurs écrans dans leur langue : celle de leur
-- candidature Join (join_candidatures.langue, la plus récente pour leur profil). join_candidatures n'a aucune policy
-- (tout passe par la fonction Edge `join`) : cette fonction rend au posteur connecté SA langue, et rien d'autre.
--
-- Uniquement un ajout : aucune table ni donnée modifiée. Le front (useLanguePosteur) retombe sur l'anglais tant que
-- la fonction n'existe pas.
--
-- Retour arrière : drop function public.ma_langue_join();

create or replace function public.ma_langue_join()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select nullif(btrim(j.langue), '')
    from public.join_candidatures j
   where auth.uid() is not null
     and j.profile_id = auth.uid()
   order by j.cree_at desc
   limit 1;
$$;

revoke all on function public.ma_langue_join() from public, anon;
grant execute on function public.ma_langue_join() to authenticated, service_role;

notify pgrst, 'reload schema';
