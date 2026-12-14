-- 10/12 (Max, rapport du 10/12, points 3 et 5) : les bonus ponctuels validés par Max (un montant, un contrat), payés
-- par la fonction upwork, action bonus_ponctuel. Ajout seulement : la fonction ne paie que les lignes de ce plan, une
-- seule fois (la ligne passe de « valide » à « envoi » avant l'appel), jamais plus de 20 $, VIk Studios ou Maximilien
-- Kender seulement.

create table if not exists public.bonus_ponctuels (
  cle text primary key,
  contrat_id text not null,
  organisation_id text not null check (organisation_id in ('2074065383597823773', '1908160914854122444')),
  poster_id uuid not null,
  montant numeric(10, 2) not null check (montant > 0 and montant <= 20),
  -- Le commentaire du bonus sur Upwork (vu par le posteur, en anglais).
  motif text not null,
  decision text not null,
  statut text not null default 'valide' check (statut in ('valide', 'envoi', 'fait', 'erreur')),
  facture text,
  reponse jsonb,
  cree_at timestamptz not null default now(),
  fait_at timestamptz
);
alter table public.bonus_ponctuels enable row level security;

-- Les deux bonus validés par Max le 10/12.
-- Moa S (MK) : ses jours d'avant le 14/12 au tarif mensuel ; l'écart (7,67 $) arrondi à 8 $ par Max.
-- Annapaola I (VIK) : Comment Master, 75 commentaires à 10 $ les 20 (37,50 $), 26,25 $ payés le 07/12 : 11,25 $.
insert into public.bonus_ponctuels (cle, contrat_id, organisation_id, poster_id, montant, motif, decision)
select v.cle, v.contrat, v.org, p.id, v.montant, v.motif, v.decision
from (values
  ('jours_mensuel_44482219_1012', '44482219', '1908160914854122444', 8.00::numeric,
   'Days before your weekly pay, at your monthly rate (difference)', 'Max 10/12, point 3 : écart Days au tarif mensuel'),
  ('comment_master_44576925_1012', '44576925', '2074065383597823773', 11.25::numeric,
   'Comment Master: 75 comments at $10 per 20 (difference)', 'Max 10/12, point 5 : Comment Master 11,25 $')
) as v(cle, contrat, org, montant, motif, decision)
join public.profiles p on p.upwork_contract_id = v.contrat
on conflict (cle) do nothing;
