-- 1111 (15/12, Max) : questionnaire créateur, pour répartir les gigs entre les posteurs.
-- Tous les posteurs peuvent y répondre (page Gigs) ; le QG s'en sert pour inviter et choisir qui filme quoi.
-- Le posteur écrit seulement sa propre ligne ; l'admin (et le QG, clé serveur) lit tout.

create table if not exists public.gig_questionnaires (
  poster_id uuid primary key references public.profiles (id) on delete cascade,
  telephone text not null,                          -- modèle, ex. « iPhone 14 »
  deux_telephones boolean not null,                 -- un pour filmer, un pour montrer l'app
  visage text not null check (visage in ('oui', 'non', 'parfois')),
  parler text not null check (parler in ('oui', 'non', 'parfois')),
  langues text[] not null default '{}',
  videos_semaine integer check (videos_semaine between 0 and 100),
  lieux text[] not null default '{}',               -- endroits où il peut filmer : maison, dehors, musée, salle de sport…
  note text,
  updated_at timestamptz not null default now()
);

alter table public.gig_questionnaires enable row level security;

drop policy if exists gig_questionnaires_lecture on public.gig_questionnaires;
create policy gig_questionnaires_lecture on public.gig_questionnaires for select to authenticated
  using (public.is_admin() or poster_id = auth.uid());
drop policy if exists gig_questionnaires_ajout on public.gig_questionnaires;
create policy gig_questionnaires_ajout on public.gig_questionnaires for insert to authenticated
  with check (poster_id = auth.uid());
drop policy if exists gig_questionnaires_maj on public.gig_questionnaires;
create policy gig_questionnaires_maj on public.gig_questionnaires for update to authenticated
  using (poster_id = auth.uid()) with check (poster_id = auth.uid());
