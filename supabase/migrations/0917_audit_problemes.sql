-- 0917 (2/12, Max) : l'audit quotidien des vrais problèmes (skill audit-support). Un point remonté une fois (signature
-- stable : type + contrat/posteur + objet), sa décision par Max et ce qui a été fait. Ajouts seulement.
create table if not exists public.audit_problemes (
  id uuid primary key default gen_random_uuid(),
  jour date not null default (now() at time zone 'Europe/Paris')::date,
  numero integer,
  signature text not null,
  type text not null check (type in ('argent', 'attente', 'stop', 'bug', 'bot', 'autre')),
  poster_id uuid,
  contrat_id text,
  resume text not null,
  preuve text,
  action_proposee text,
  message_propose text,
  statut text not null default 'propose' check (statut in ('propose', 'valide', 'refuse', 'fait', 'attente_clic_max', 'bloque', 'clos')),
  decision text,
  resultat text,
  regle_ajoutee text,
  slack_ts text,
  cree_at timestamptz not null default now(),
  decide_at timestamptz,
  fait_at timestamptz
);
create unique index if not exists audit_problemes_signature_ouverte on public.audit_problemes (signature)
  where statut in ('propose', 'valide', 'attente_clic_max', 'bloque');
create index if not exists audit_problemes_jour on public.audit_problemes (jour desc);
alter table public.audit_problemes enable row level security;
create policy audit_problemes_admin on public.audit_problemes for select to authenticated using (public.is_admin());
