-- 0953 : la recherche d'images d'un fond vidéo couvre toute la banque (04/12).
--
-- Avec 0951, la recherche ne lisait que la banque du label vidéo. Un label
-- vidéo tout neuf n'a aucune image : « aucune image ne correspond » à la
-- première vidéo importée (girl_hustle_devenir_great, 0 image). La recherche
-- passe donc sur TOUTE la banque, les images du label d'abord :
--   * seulement des images propres : nettoyées (`propre/…`), sans texte restant
--     (`texte_restant = false`, jamais « inconnu »), et légendées ;
--   * une légende correspond quand un terme y commence un mot (« study »
--     trouve « studying », pas « understudy ») ; le score est le nombre de
--     termes trouvés ;
--   * à score égal, ordre au hasard : relancer la recherche propose d'autres
--     images (utile pour une autre version du fond).
-- Mesuré le 04/12 sur « study, cozy, student, life, desk, setup, books,
-- laptop, learning » : 3 490 images, 0,46 s.
--
-- Appelée par la fonction Edge `contenus-video` (service_role) seulement.
--
-- Additive. ✅ Appliquée le 04/12 (MCP).
-- Retour arrière : drop function public.videos_chercher_images(uuid, text[], integer).

create or replace function public.videos_chercher_images(
  p_label uuid,
  p_termes text[],
  p_limite integer default 60
)
returns table (media_id uuid, url text, caption text, score integer, du_label boolean)
language sql
volatile
security definer
set search_path = public
as $$
  with termes as (
    select distinct t
      from (
        select regexp_replace(lower(x), '[^a-z0-9]', '', 'g') as t
          from unnest(coalesce(p_termes, '{}'::text[])) as x
      ) s
     where length(t) >= 3
     limit 12
  ),
  motifs as (
    select array_agg('\m' || t) as m from termes
  ),
  candidats as (
    select m.id, m.url, m.caption
      from public.media_library m, motifs
     where motifs.m is not null
       and m.caption is not null
       and m.texte_restant = false
       and m.storage_path like 'propre/%'
       and m.caption ~* any (motifs.m)
  )
  select c.id,
         c.url,
         c.caption,
         (select count(*)::integer from termes where c.caption ~* ('\m' || termes.t)) as score,
         exists (
           select 1 from public.media_labels ml where ml.media_id = c.id and ml.label_id = p_label
         ) as du_label
    from candidats c
   order by du_label desc, score desc, random()
   limit least(greatest(coalesce(p_limite, 60), 1), 200);
$$;

comment on function public.videos_chercher_images(uuid, text[], integer) is
  'Vidéos (0953) : images propres et légendées de toute la banque dont la légende contient les termes, celles du label d''abord, les plus proches ensuite, au hasard à égalité.';

revoke all on function public.videos_chercher_images(uuid, text[], integer) from public, anon, authenticated;
grant execute on function public.videos_chercher_images(uuid, text[], integer) to service_role;
