-- 0996 — Calyra : journal des fiches créées dans l'OS et messages préparés (rien n'est envoyé).
-- Tables de préparation isolées (préfixe calyra_mig_), RLS sans policy : service_role seulement.
-- Ajout seul : aucune table existante modifiée.

create table if not exists public.calyra_mig_fiches (
  calyra_user_id uuid primary key,
  nom_calyra text not null,
  profile_id uuid,
  doublon_vik boolean not null default false,
  email_login text,
  upwork_contract_id text,
  tarif_hebdo_usd numeric,
  fin_mensuel date,
  hm_calyra text,
  comptes_crees integer not null default 0,
  comptes_ids uuid[] not null default '{}',
  statut text not null default 'a_faire',  -- a_faire | cree | erreur | ignore
  erreur text,
  cree_at timestamptz,
  maj_at timestamptz not null default now()
);
alter table public.calyra_mig_fiches enable row level security;

create table if not exists public.calyra_mig_messages (
  id uuid primary key default gen_random_uuid(),
  calyra_user_id uuid not null,
  profile_id uuid,
  canal text not null default 'upwork',
  upwork_contract_id text,
  langue text not null,
  texte_en text not null,
  texte_langue text,
  lien_a_generer boolean not null default true,  -- {LIEN} : généré à l'envoi, validité 14 j à partir de là
  statut text not null default 'brouillon',      -- brouillon | valide | envoye
  cree_at timestamptz not null default now(),
  envoye_at timestamptz,
  unique (calyra_user_id, canal)
);
alter table public.calyra_mig_messages enable row level security;
