-- 0972 (05/12, Max : « le bot doit FAIRE au lieu de promettre ») — les actions du support (_shared/support_actions.ts,
-- fonction support, action « action_executer ») : une ligne par appel, refus et simulations compris. Additif seulement.
--   par : « bot », « max », « admin:<uuid> » (« inconnu » : une demande refusée dont l'auteur était illisible).
-- Réglage support_actions = { mode: "on" } : les exécutions lancées par l'admin ou Max (le déclenchement par le bot
-- est branché par le cerveau du support derrière son propre réglage). Les montants, paiements, jalons et suppressions
-- de compte sont refusés par le code, quel que soit le réglage.

create table if not exists public.support_actions_journal (
  id uuid primary key default gen_random_uuid(),
  demande_id uuid references public.support_demandes(id) on delete set null,
  poster_id uuid,
  action text not null,
  parametres jsonb not null default '{}'::jsonb,
  simulation boolean not null default true,
  resultat jsonb not null default '{}'::jsonb,
  ok boolean not null default false,
  erreur text,
  par text not null check (par in ('bot', 'max', 'inconnu') or par ~ '^admin:[0-9a-fA-F-]{36}$'),
  cree_at timestamptz not null default now()
);

create index if not exists support_actions_journal_poster_idx on public.support_actions_journal (poster_id, cree_at desc);
create index if not exists support_actions_journal_demande_idx on public.support_actions_journal (demande_id) where demande_id is not null;

alter table public.support_actions_journal enable row level security;

do $p$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'support_actions_journal' and policyname = 'support_actions_journal_admin') then
    create policy support_actions_journal_admin on public.support_actions_journal for select to authenticated using (public.is_admin());
  end if;
end $p$;

insert into public.reglages (cle, valeur) values ('support_actions', '{"mode":"on"}'::jsonb) on conflict (cle) do nothing;
