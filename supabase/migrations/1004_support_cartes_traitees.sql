-- 1004 : Support (audit du 08/12) : les cartes (messages Upwork ou Slack) déjà traitées par le support.
-- Avant, une carte n'était « faite » que si une demande la portait (support_demandes.probleme_id). Ce lien se perdait
-- quand la carte rouvrait une demande déjà reliée à une autre carte, ou quand support_ajouter la fusionnait dans une
-- demande ouverte (le lien de la carte précédente était écrasé) : la carte était reprise à chaque passage et le
-- posteur recevait la même réponse tous les quarts d'heure (une posteuse en a reçu 22 du 02/12 au 07/12).
-- Chaque carte traitée est maintenant notée ici, quelle que soit la demande. Additif : aucune donnée existante modifiée.

create table if not exists public.support_cartes_traitees (
  probleme_id uuid primary key,
  demande_id uuid,
  issue text not null,
  traite_at timestamptz not null default now()
);
alter table public.support_cartes_traitees enable row level security;
create policy support_cartes_traitees_admin on public.support_cartes_traitees for select to authenticated using (public.is_admin());
