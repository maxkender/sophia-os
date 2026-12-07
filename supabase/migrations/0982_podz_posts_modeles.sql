-- 0982 : les posts des comptes modèles des podz, en base, et le compteur des
-- posts prouvés qui restent à refaire (go de Max le 6/12, P90).
--
-- Avant : le manifeste d'un podz (`pods/<podz>/sources/manifeste.json`) gardait
-- les 30 posts les plus vus d'un relevé fait au lancement, jamais mis à jour.
-- Le relevé du 6/12 en a trouvé 60 à 10 k ou plus qui manquaient, rien que sur
-- 5 comptes modèles.
--
-- Désormais :
--   - `podz_posts_modeles` garde tous les posts relevés de chaque compte modèle
--     (relevé complet le 6/12, puis les derniers posts chaque lundi), avec
--     leurs vues. Le script `pods/manifestes.mjs` l'écrit, et ajoute au
--     manifeste les posts à 10 k ou plus qui n'y sont pas.
--   - Un post est prouvé quand il a fait 10 k vues ou plus chez le modèle. Il
--     est refait quand une livraison du podz, à valider ou validée, vient de lui
--     (son identifiant TikTok dans `source_url` ou `source_id`).
--   - `podz_posts_prouves()` compte, par podz, les posts prouvés et ceux qui
--     restent à refaire : c'est le compteur de la page Podz.
--     `podz_posts_prouves_restants(pod)` en donne la liste, du plus vu au moins vu.
--
-- ✅ Appliquée le 2026-12-06 à 15 h 25 (heure de Paris, MCP), sur go de Max (les trois
-- propositions du 6/12). Relevé complet le même jour : 6 299 posts de 44 comptes modèles (41 podz),
-- 10,71 $ d'Apify, 6 350 lignes (dorian.frog sert deux podz). Le genre des posts : 0984.

set lock_timeout = '5s';

create table if not exists public.podz_posts_modeles (
  pod text not null references public.pods (slug) on delete cascade,
  tiktok_id text not null check (tiktok_id ~ '^[0-9]{10,25}$'),
  compte text not null,
  url text not null,
  publie_le timestamptz,
  diaporama boolean,
  vues bigint not null default 0,
  likes bigint,
  partages bigint,
  enregistrements bigint,
  commentaires bigint,
  legende text,
  premier_releve_le timestamptz not null default now(),
  releve_le timestamptz not null default now(),
  primary key (pod, tiktok_id)
);

create index if not exists podz_posts_modeles_compte_idx on public.podz_posts_modeles (compte, publie_le desc);

comment on table public.podz_posts_modeles is
  'Posts des comptes modèles des podz, relevés par pods/manifestes.mjs (Apify) : relevé complet le 6/12, puis chaque lundi (0982, P90).';

alter table public.podz_posts_modeles enable row level security;
create policy podz_posts_modeles_admin on public.podz_posts_modeles for select to authenticated using (public.is_admin());
revoke all on public.podz_posts_modeles from anon;
grant select on public.podz_posts_modeles to authenticated;
grant all on public.podz_posts_modeles to service_role;

-- Les posts du modèle déjà refaits par le podz : l'identifiant TikTok de la
-- source de ses livraisons à valider ou validées.
create or replace function public.podz_posts_refaits()
returns table (pod text, tiktok_id text)
language sql
stable
security definer
set search_path to 'public'
as $function$
  select distinct pl.pod, x[1]
    from pod_livraisons pl
   cross join lateral regexp_matches(coalesce(pl.source_url, '') || ' ' || coalesce(pl.source_id, ''), '([0-9]{15,25})', 'g') x
   where pl.statut in ('a_valider', 'validee');
$function$;

-- Le compteur, par podz.
create or replace function public.podz_posts_prouves()
returns table (pod text, comptes text[], posts integer, prouves integer, refaits integer, restants integer,
               restants_50k integer, dernier_post timestamptz, releve_le timestamptz)
language sql
stable
security definer
set search_path to 'public'
as $function$
  with r as (select * from public.podz_posts_refaits()),
  p as (
    select m.pod, m.compte, m.vues, m.publie_le, m.releve_le,
           (r.tiktok_id is not null) as refait
      from podz_posts_modeles m
      left join r on r.pod = m.pod and r.tiktok_id = m.tiktok_id
  )
  select p.pod,
         array_agg(distinct p.compte order by p.compte),
         count(*)::integer,
         (count(*) filter (where p.vues >= 10000))::integer,
         (count(*) filter (where p.vues >= 10000 and p.refait))::integer,
         (count(*) filter (where p.vues >= 10000 and not p.refait))::integer,
         (count(*) filter (where p.vues >= 50000 and not p.refait))::integer,
         max(p.publie_le),
         max(p.releve_le)
    from p
   where auth.uid() is null or public.is_admin()
   group by p.pod;
$function$;

-- La liste des posts prouvés qui restent à refaire d'un podz, du plus vu au moins vu.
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
   where m.pod = p_pod and m.vues >= 10000 and r.tiktok_id is null
     and (auth.uid() is null or public.is_admin())
   order by m.vues desc
   limit greatest(coalesce(p_limite, 100), 1);
$function$;

revoke all on function public.podz_posts_refaits() from public, anon, authenticated;
revoke all on function public.podz_posts_prouves() from public, anon;
revoke all on function public.podz_posts_prouves_restants(text, integer) from public, anon;
grant execute on function public.podz_posts_refaits() to service_role;
grant execute on function public.podz_posts_prouves() to authenticated, service_role;
grant execute on function public.podz_posts_prouves_restants(text, integer) to authenticated, service_role;

comment on function public.podz_posts_prouves() is
  'Compteur de la page Podz (0982) : par podz, les posts de ses comptes modèles, ceux à 10 k ou plus (prouvés), déjà refaits, et ceux qui restent à refaire.';
comment on function public.podz_posts_prouves_restants(text, integer) is
  'Posts prouvés (10 k ou plus chez le modèle) qu''un podz n''a pas encore refaits, du plus vu au moins vu (0982).';
