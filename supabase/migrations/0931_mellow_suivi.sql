-- 03/12 : suivi Mellow plus fin (ajouts seulement, rien de modifié ni supprimé).
-- 1. mellow_posteurs : email et téléphone confirmés, carte / moyen de paiement, date d'invitation vue chez Mellow.
--    « pret » = inscrit + profil complet + moyen de paiement vérifié + pas de blocage (calculé par l'action mellow « sync »
--    et par le webhook) ; pret_at garde la première fois.
alter table public.mellow_posteurs
  add column if not exists email_confirme boolean not null default false,
  add column if not exists tel_confirme boolean not null default false,
  add column if not exists carte boolean not null default false,
  add column if not exists moyen_paiement boolean not null default false,
  add column if not exists mellow_invite_at timestamptz,
  add column if not exists moyens_lu_at timestamptz;

create unique index if not exists mellow_posteurs_freelancer_uuid on public.mellow_posteurs (freelancer_uuid) where freelancer_uuid is not null;
create index if not exists mellow_posteurs_freelancer_id on public.mellow_posteurs (freelancer_id) where freelancer_id is not null;
create index if not exists mellow_taches_tache_uuid on public.mellow_taches (tache_uuid) where tache_uuid is not null;

-- 2. Les événements reçus de Mellow (fonction mellow-webhook), bruts, une fois chacun (empreinte = sha256 du corps).
create table if not exists public.mellow_evenements (
  id uuid primary key default gen_random_uuid(),
  empreinte text not null unique,
  nom text not null,
  action text,
  horodatage timestamptz,
  freelancer_uuid uuid,
  freelancer_id bigint,
  tache_uuid text,
  poster_id uuid references public.profiles(id) on delete set null,
  tache_cle text,
  corps jsonb not null,
  resultat text,
  erreur text,
  recu_at timestamptz not null default now(),
  traite_at timestamptz
);
create index if not exists mellow_evenements_poster on public.mellow_evenements (poster_id, recu_at desc);
create index if not exists mellow_evenements_recu on public.mellow_evenements (recu_at desc);
alter table public.mellow_evenements enable row level security;
drop policy if exists mellow_evenements_admin on public.mellow_evenements;
create policy mellow_evenements_admin on public.mellow_evenements for select to authenticated using (public.is_admin());

-- 3. Les candidats récents (nouvelles recrues) pour l'invitation automatique (action mellow « inviter_nouveaux »),
--    qui ne fait rien tant que reglages.mellow.invitations_actives est faux. Même liste que mellow_candidats(),
--    limitée aux profils créés depuis p_jours jours. Pas de cron ici : à ajouter le jour où Max allume les invitations.
create or replace function public.mellow_candidats_recents(p_jours int default 7)
returns table (poster_id uuid, email text, prenom text, nom text, pays text, cree_at timestamptz)
language sql stable security definer set search_path to 'public' as $$
  select c.poster_id, c.email, c.prenom, c.nom, c.pays, p.created_at
    from public.mellow_candidats() c
    join public.profiles p on p.id = c.poster_id
   where p.created_at >= now() - make_interval(days => greatest(coalesce(p_jours, 7), 1))
   order by p.created_at;
$$;
revoke all on function public.mellow_candidats_recents(int) from public, anon, authenticated;
grant execute on function public.mellow_candidats_recents(int) to service_role;
