-- 05/12 (Max) : « ceux qui n'espacent pas leurs posts, il faut leur dire : au moins 1 h entre deux posts (préparer en
-- brouillon et publier plus tard), sinon on ne pourra pas les valider ».
-- Ajout seulement : une table de suivi (une annonce par posteur) et la liste des posteurs visés.
-- L'heure réelle de publication est lue dans l'identifiant TikTok du lien (id >> 32 = secondes Unix).

create table if not exists public.espacement_annonces (
  poster_id uuid primary key references public.profiles (id) on delete cascade,
  langue text,
  paires int,
  ecart_min_minutes int,
  popup_at timestamptz,
  email_at timestamptz,
  cree_at timestamptz not null default now()
);
alter table public.espacement_annonces enable row level security;
revoke all on public.espacement_annonces from anon, authenticated;
grant all on public.espacement_annonces to service_role;

-- L'heure de publication TikTok d'un lien (null si le lien ne porte pas d'identifiant).
create or replace function public.tiktok_heure_publication(p_url text)
returns timestamptz
language sql
immutable
set search_path = public
as $$
  select to_timestamp(floor((substring(p_url from '/(?:video|photo)/(\d{15,20})')::numeric) / 4294967296)::bigint)
   where p_url ~ '/(video|photo)/\d{15,20}';
$$;

-- Les posteurs actifs qui ont publié deux posts à moins d'une heure d'écart sur un même compte (p_jours derniers
-- jours), joignables (relances_bloquees vide), hors comptes de test.
create or replace function public.espacement_cibles(p_jours int default 7)
returns table (poster_id uuid, prenom text, langue text, paires int, ecart_min_minutes int)
language sql
stable
security definer
set search_path = public
as $$
  with p0 as (
    select po.compte_id, c.poster_id, public.tiktok_heure_publication(po.publie_url) as t
      from public.posts po join public.comptes c on c.id = po.compte_id
     where po.publie_at > now() - make_interval(days => p_jours)
       and not coalesce(po.est_test, false)
       and po.publie_url ~ '/(video|photo)/\d{15,20}'
  ), p as (
    select poster_id, t - lag(t) over (partition by compte_id order by t) as ecart from p0
  ), g as (
    select poster_id, count(*)::int as paires, floor(extract(epoch from min(ecart)) / 60)::int as ecart_min
      from p where ecart < interval '1 hour' group by poster_id
  )
  select g.poster_id, pr.prenom, public.email_langue_poster(g.poster_id), g.paires, g.ecart_min
    from g join public.profiles pr on pr.id = g.poster_id
   where pr.is_active
     and public.relances_bloquees(g.poster_id) is null
     and not exists (select 1 from public.contrats_test t where t.retire_at is null
                       and (t.poster_id = g.poster_id or t.contrat_id = pr.upwork_contract_id));
$$;

revoke all on function public.espacement_cibles(int) from public, anon, authenticated;
grant execute on function public.espacement_cibles(int) to service_role;

notify pgrst, 'reload schema';
