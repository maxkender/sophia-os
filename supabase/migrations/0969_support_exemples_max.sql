-- 0969 (05/12, Max) : l'apprentissage du support. Quand Max répond à un problème support sur WhatsApp et que sa réponse
-- part au posteur, la paire question / réponse est gardée comme exemple réutilisable (statut « a_relire ») ; le bot du
-- support lit les exemples proches de la question suivante (mots en commun, même plateforme), jamais les refusés.
-- Additif : une table. Aucune ligne existante n'est modifiée.
create table if not exists public.support_exemples_max (
  id uuid primary key default gen_random_uuid(),
  -- Une fois par demande et par réponse : « <demande_id>:<sha-256 de la réponse> ».
  cle text not null unique,
  source text not null default 'whatsapp_max',
  probleme_id uuid references public.whatsapp_max_problemes (id),
  demande_id uuid not null,
  poster_id uuid,
  code text,
  categorie text,
  plateforme text,
  question text not null,
  resume text,
  -- La réponse de Max en anglais (réutilisable) et le texte parti au posteur (dans sa langue).
  reponse text not null,
  reponse_envoyee text,
  statut text not null default 'a_relire' check (statut in ('a_relire', 'valide', 'refuse')),
  relu_at timestamptz,
  relu_par uuid,
  cree_at timestamptz not null default now()
);
create index if not exists support_exemples_max_cree on public.support_exemples_max (cree_at desc) where statut <> 'refuse';
alter table public.support_exemples_max enable row level security;
do $p$
begin
  if not exists (select 1 from pg_policies where tablename = 'support_exemples_max' and policyname = 'support_exemples_max_admin') then
    create policy support_exemples_max_admin on public.support_exemples_max for select to authenticated using (public.is_admin());
  end if;
  -- Relire : un admin passe un exemple en « valide » ou « refuse ».
  if not exists (select 1 from pg_policies where tablename = 'support_exemples_max' and policyname = 'support_exemples_max_relire') then
    create policy support_exemples_max_relire on public.support_exemples_max for update to authenticated using (public.is_admin()) with check (public.is_admin());
  end if;
end
$p$;
