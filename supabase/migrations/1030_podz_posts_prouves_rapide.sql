-- 1030 (09/12) : podz_posts_prouves() lit le seuil de remake une fois, au lieu de quatre fois par ligne.
--
-- POURQUOI : le 9/12 au matin, `npm run boite` n'affichait plus « Posts prouvés à refaire » (built, smart-girl,
-- alpha_male l'ont signalé).
-- La chaîne d'appels : la fonction `pods` (action boite) appelle podz_remakes(), qui appelle bleo_quota_full_tests(),
-- qui appelle podz_posts_prouves().
-- Cette dernière appelait podz_seuil_remake() (1014) quatre fois par ligne de podz_posts_modeles. La table est passée
-- à 11 593 lignes, dont 2 333 ajoutées en 36 h par les relevés du 8/12.
-- Résultat : de 7 à 13 s par appel, alors que l'API coupe à 8 s (statement_timeout du rôle authenticator).
-- Quand l'appel échoue, la boîte retire la section des remakes sans prévenir.
--
-- CE QUI CHANGE : rien dans le résultat. Vérifié le 9/12 : les mêmes 55 lignes, sans aucune différence (except dans
-- les deux sens).
-- Le seuil est lu une seule fois, dans un CTE `s` MATERIALIZED. Sans ce mot, PostgreSQL réinjecte l'appel dans chaque
-- filtre et rien ne change : c'était la première version de 1030, appliquée puis corrigée le 9/12.
-- Le contrôle d'accès est lui aussi évalué une seule fois (sous-requête scalaire).
-- EXPLAIN ANALYZE du 9/12 : 13,8 s avant, 0,56 s après.
--
-- Retour arrière : la définition d'avant est celle de 1014. Il suffit de remettre public.podz_seuil_remake() à la
-- place de s.seuil.

set lock_timeout = '5s';

create or replace function public.podz_posts_prouves()
 returns table(pod text, comptes text[], posts integer, prouves integer, refaits integer, restants integer,
               restants_50k integer, remakes integer, dernier_post timestamp with time zone,
               releve_le timestamp with time zone)
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  with s as materialized (select public.podz_seuil_remake() /* 1014, lu une fois (1030) */ as seuil),
  r as (select x.pod, x.tiktok_id from public.podz_posts_refaits() x
        union
        select y.pod, y.tiktok_id from public.podz_posts_dans_label() y),
  p as (
    select m.pod, m.compte, m.vues, m.publie_le, m.releve_le, m.retenu,
           (r.tiktok_id is not null) as refait, (m.ecarte is not null) as ecarte
      from podz_posts_modeles m
      left join r on r.pod = m.pod and r.tiktok_id = m.tiktok_id
  ),
  -- Les livraisons du podz qui viennent d'un post TikTok (un remake), quel qu'en soit le compte.
  l as (
    select pl.pod, count(*)::integer as n
      from pod_livraisons pl
     where pl.statut in ('a_valider', 'validee')
       and (coalesce(pl.source_url, '') || ' ' || coalesce(pl.source_id, '') ~ '[0-9]{15,25}'
            or pl.transcription ? 'remake_de')
     group by pl.pod
  )
  select p.pod,
         array_agg(distinct p.compte order by p.compte),
         (count(*) filter (where p.retenu))::integer,
         (count(*) filter (where p.retenu and p.vues >= s.seuil))::integer,
         (count(*) filter (where p.retenu and p.vues >= s.seuil and p.refait))::integer,
         (count(*) filter (where p.retenu and p.vues >= s.seuil and not p.refait and not p.ecarte))::integer,
         (count(*) filter (where p.retenu and p.vues >= 50000 and not p.refait and not p.ecarte))::integer,
         coalesce(max(l.n), 0),
         max(p.publie_le),
         max(p.releve_le)
    from p
    cross join s
    left join l on l.pod = p.pod
   where (select auth.uid() is null or public.is_admin())
   group by p.pod;
$function$;
