-- 1118 (17/12, Max) : la réserve de chaque label 100 % podz, pour le conseil d'import de la Bible.
--
-- POURQUOI : sur un label 100 % podz (`labels_100_podz`), « Importer » n'importe rien. Le compte devient un compte
-- modèle du podz, qui refait ensuite ses posts qui ont marché. La Bible disait toujours « Pas d'import ». Max : « mais
-- ça dépend du nombre de remakes à faire, non ? ». Un nouveau modèle ne sert que si le podz arrive au bout des posts
-- prouvés qu'il lui reste à refaire.
--
-- CE QUI EST AJOUTÉ : la fonction podz_reserve_modeles(), en lecture seule. Elle rend une ligne par label 100 % podz :
--   * restants : les posts prouvés de ses modèles pas encore refaits (podz_posts_prouves, 1030) ;
--   * remakes_7j : les remakes que le podz a livrés ces 7 derniers jours, avec le même filtre que la colonne
--     « remakes » de podz_posts_prouves (une livraison qui vient d'un post TikTok) ;
--   * par_jour : ce rythme par jour, sur 7 jours, ou depuis sa première livraison s'il est plus jeune (un jour au
--     moins).
-- Le rythme prévu (bleo_rythme_remakes) n'est pas repris : il prend 5 s, trop pour une page. La fonction `pods` prend
-- déjà le rythme mesuré sur 7 jours quand un podz n'a pas de rythme prévu. EXPLAIN ANALYZE du 17/12 : 0,3 s.
--
-- Réservée aux admins, comme podz_posts_prouves (sans session : les tâches du serveur).
-- Retour arrière : drop function public.podz_reserve_modeles(); rien d'autre n'en dépend.

set lock_timeout = '5s';

create or replace function public.podz_reserve_modeles()
 returns table(label_id uuid, pod text, pod_nom text, pod_actif boolean, restants integer, remakes_7j integer,
               par_jour numeric)
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  with liv as (
    select pl.pod,
           min(pl.created_at) as premier,
           (count(*) filter (where pl.created_at > now() - interval '7 days'))::integer as n7
      from pod_livraisons pl
     where pl.statut in ('a_valider', 'validee')
       and (coalesce(pl.source_url, '') || ' ' || coalesce(pl.source_id, '') ~ '[0-9]{15,25}'
            or pl.transcription ? 'remake_de')
     group by pl.pod
  )
  select lp.label_id,
         lp.pod,
         p.nom,
         coalesce(lp.pod_actif, false),
         coalesce(pp.restants, 0),
         coalesce(liv.n7, 0),
         round(coalesce(liv.n7, 0)
               / greatest(least(7, extract(epoch from now() - liv.premier) / 86400), 1)::numeric, 2)
    from labels_100_podz lp
    left join pods p on p.slug = lp.pod
    left join public.podz_posts_prouves() pp on pp.pod = lp.pod
    left join liv on liv.pod = lp.pod
   where (select auth.uid() is null or public.is_admin());
$function$;

revoke all on function public.podz_reserve_modeles() from public, anon;
grant execute on function public.podz_reserve_modeles() to authenticated, service_role;

comment on function public.podz_reserve_modeles() is
  '1118 : par label 100 % podz, les posts prouvés à refaire et le rythme de remakes des 7 derniers jours (Bible, conseil d''import).';
