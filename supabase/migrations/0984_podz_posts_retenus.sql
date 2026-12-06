-- 0984 : le compteur des posts prouvés ne compte que ce que le podz refait (suite de 0982, P90).
--
-- Le relevé complet du 6/12 (pods/manifestes.mjs) a lu 6 299 posts des comptes modèles, vidéos
-- comprises. Or presque tous les podz ne refont que des diaporamas : le manifeste de zayn le dit
-- (« ses vidéos ne sont pas pour ce podz »), et ceux de 38 podz sur 41 ne sont faits que de
-- diaporamas (une vidéo au plus). Seuls coolgirl, inkform et recetas refont aussi des vidéos (au
-- moins 2 vidéos et 10 % des posts de leur manifeste).
--
-- Désormais :
--   - `podz_posts_modeles.retenu` : le post est du genre que le podz refait (un diaporama ; une
--     vidéo seulement si le podz refait aussi des vidéos). Le script le calcule et l'écrit ; le
--     manifeste porte la décision (`posts_prouves.videos`), qu'on peut changer à la main.
--   - `podz_posts_prouves()` et `podz_posts_prouves_restants()` ne comptent que les posts retenus.
--   - `podz_posts_prouves()` rend aussi `remakes` : les livraisons du podz (à valider ou validées)
--     qui viennent d'un post TikTok. À 0, le podz écrit des originaux (alpha_male, rh…) : aucun
--     post du modèle n'y est « refait », la page le dit au lieu d'afficher « à refaire ».
--
-- ⏳ Pas encore appliquée : le 6/12 vers 16 h, la base a demandé une confirmation (le compteur est
-- recréé : `drop function`), restée sans réponse. À appliquer sur la réponse de Max.
--
-- Retour arrière : réappliquer les deux fonctions de 0982, puis
-- `alter table public.podz_posts_modeles drop column retenu`.

set lock_timeout = '5s';

alter table public.podz_posts_modeles add column if not exists retenu boolean not null default true;

comment on column public.podz_posts_modeles.retenu is
  'Le post est du genre que le podz refait : un diaporama, ou une vidéo si le podz refait aussi des vidéos (`posts_prouves.videos` de son manifeste). Seuls les posts retenus comptent au compteur (0984).';

-- Le type de retour change (colonne `remakes`) : la fonction est recréée.
drop function if exists public.podz_posts_prouves();

create function public.podz_posts_prouves()
returns table (pod text, comptes text[], posts integer, prouves integer, refaits integer, restants integer,
               restants_50k integer, remakes integer, dernier_post timestamptz, releve_le timestamptz)
language sql
stable
security definer
set search_path to 'public'
as $function$
  with r as (select * from public.podz_posts_refaits()),
  p as (
    select m.pod, m.compte, m.vues, m.publie_le, m.releve_le, m.retenu,
           (r.tiktok_id is not null) as refait
      from podz_posts_modeles m
      left join r on r.pod = m.pod and r.tiktok_id = m.tiktok_id
  ),
  -- Les livraisons du podz qui viennent d'un post TikTok (un remake), quel qu'en soit le compte.
  l as (
    select pl.pod, count(*)::integer as n
      from pod_livraisons pl
     where pl.statut in ('a_valider', 'validee')
       and coalesce(pl.source_url, '') || ' ' || coalesce(pl.source_id, '') ~ '[0-9]{15,25}'
     group by pl.pod
  )
  select p.pod,
         array_agg(distinct p.compte order by p.compte),
         (count(*) filter (where p.retenu))::integer,
         (count(*) filter (where p.retenu and p.vues >= 10000))::integer,
         (count(*) filter (where p.retenu and p.vues >= 10000 and p.refait))::integer,
         (count(*) filter (where p.retenu and p.vues >= 10000 and not p.refait))::integer,
         (count(*) filter (where p.retenu and p.vues >= 50000 and not p.refait))::integer,
         coalesce(max(l.n), 0),
         max(p.publie_le),
         max(p.releve_le)
    from p
    left join l on l.pod = p.pod
   where auth.uid() is null or public.is_admin()
   group by p.pod;
$function$;

create or replace function public.podz_posts_prouves_restants(p_pod text, p_limite integer default 100)
returns table (tiktok_id text, compte text, url text, publie_le timestamptz, vues bigint, partages bigint,
               enregistrements bigint, legende text)
language sql
stable
security definer
set search_path to 'public'
as $function$
  with r as (select x.tiktok_id from public.podz_posts_refaits() x where x.pod = p_pod)
  select m.tiktok_id, m.compte, m.url, m.publie_le, m.vues, m.partages, m.enregistrements, m.legende
    from podz_posts_modeles m
    left join r on r.tiktok_id = m.tiktok_id
   where m.pod = p_pod and m.retenu and m.vues >= 10000 and r.tiktok_id is null
     and (auth.uid() is null or public.is_admin())
   order by m.vues desc
   limit greatest(coalesce(p_limite, 100), 1);
$function$;

revoke all on function public.podz_posts_prouves() from public, anon;
grant execute on function public.podz_posts_prouves() to authenticated, service_role;

comment on function public.podz_posts_prouves() is
  'Compteur de la page Podz (0982, 0984) : par podz, les posts retenus de ses comptes modèles (le genre qu''il refait), ceux à 10 k ou plus (prouvés), déjà refaits, qui restent à refaire, et ses livraisons venues d''un post TikTok (`remakes` ; 0 : le podz écrit des originaux).';
comment on function public.podz_posts_prouves_restants(text, integer) is
  'Posts prouvés (10 k ou plus chez le modèle, du genre que le podz refait) qu''un podz n''a pas encore refaits, du plus vu au moins vu (0982, 0984).';
