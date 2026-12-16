-- 16/12 (Max) : kill de 29 posteurs (poor performance). Pour chaque contrat : payer le prorata de la semaine 51
-- (libération partielle d'une milestone financée et/ou bonus), le reste du séquestre revient à la fermeture, puis
-- fermer sans avis public. Les messages de fin sont déjà partis (Max) : aucun message.
-- Le plan validé est ici ; la fonction upwork (action kill_prorata) ne fait que ce plan, chaque paiement noté AVANT
-- l'appel dans kill_prorata_etapes : jamais deux fois. Ajout seulement.

create table if not exists public.kill_prorata_plan (
  contrat_id text primary key,
  organisation_id text not null check (organisation_id in ('2074065383597823773', '1908160914854122444')),
  nom text not null,
  -- Les milestones financées à payer : [{ "depot": 10, "montant": 3.57 }] (montant ≤ depot ; le reste revient).
  approuver jsonb not null default '[]'::jsonb,
  bonus numeric(10, 2) not null default 0 check (bonus >= 0 and bonus <= 20),
  bonus_motif text,
  fermer boolean not null default true,
  decision text not null,
  execute boolean not null default false,
  execute_at timestamptz,
  resultat jsonb,
  cree_at timestamptz not null default now()
);
alter table public.kill_prorata_plan enable row level security;

create table if not exists public.kill_prorata_etapes (
  contrat_id text not null references public.kill_prorata_plan (contrat_id),
  etape text not null,
  montant numeric(10, 2),
  statut text not null check (statut in ('envoi', 'fait', 'erreur')),
  reponse jsonb,
  at timestamptz not null default now(),
  primary key (contrat_id, etape)
);
alter table public.kill_prorata_etapes enable row level security;

-- Le plan du 16/12 (32 contrats ; prorata = tarif hebdo × posts semaine 51 / 14 ; MK mensuel : jours du début du mois
-- au 15/12 sur 30) est inséré directement en base avec cette migration (noms des posteurs : jamais dans le dépôt).
