-- 0965 : arrivée des créateurs Calyra (équipe Maximilien Kender), 05/12. Additif.
-- 1. profiles.tags (filtre « équipe maximilien kender » des vues admin) et profiles.migration_statut ('migre').
-- 2. calyra_import : une ligne par compte du fichier de Max (116 comptes, 86 créateurs), gardée telle quelle (jsonb),
--    plus ce que l'import a créé (poster_id, compte_id) et les écarts. Lecture admin seulement.
-- 3. calyra_lien_creer : lien « Set my password » pour un créateur migré, même encore inactif (mot_de_passe_lien_creer
--    exige un profil actif). Rôle de service seulement ; rien n'est envoyé.
-- Les comptes et profils créés par la fonction calyra-import naissent inactifs (aucune relance, paie, scrape, kill) ;
-- un paie_hors par créateur bloque la paie jusqu'à la décision de Max.

alter table public.profiles add column if not exists tags text[] not null default '{}';
alter table public.profiles add column if not exists migration_statut text;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_migration_statut_check') then
    alter table public.profiles add constraint profiles_migration_statut_check check (migration_statut is null or migration_statut in ('migre'));
  end if;
end $$;
create index if not exists profiles_tags_gin on public.profiles using gin (tags);

create table if not exists public.calyra_import (
  calyra_compte_id text primary key,
  ligne jsonb not null,
  createur text not null,
  poster_id uuid,
  compte_id uuid,
  statut text not null default 'a_importer' check (statut in ('a_importer', 'importe', 'erreur', 'ignore')),
  erreur text,
  charge_at timestamptz not null default now(),
  importe_at timestamptz
);
alter table public.calyra_import enable row level security;
revoke all on table public.calyra_import from anon, authenticated;
drop policy if exists calyra_import_admin_lecture on public.calyra_import;
create policy calyra_import_admin_lecture on public.calyra_import for select to authenticated
  using (public.has_role(auth.uid(), 'admin'));
grant select on table public.calyra_import to authenticated;

create or replace function public.calyra_lien_creer(p_poster uuid, p_par text default 'calyra-import')
returns text
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_jeton text := encode(extensions.gen_random_bytes(24), 'hex');
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if not exists (select 1 from public.profiles p where p.id = p_poster and p.migration_statut = 'migre') then
    raise exception 'créateur migré inconnu';
  end if;
  insert into public.mot_de_passe_liens (poster_id, jeton_hash, par)
  values (p_poster, public.mot_de_passe_jeton_hash(v_jeton), p_par);
  return v_jeton;
end;
$function$;
revoke all on function public.calyra_lien_creer(uuid, text) from public, anon, authenticated;
grant execute on function public.calyra_lien_creer(uuid, text) to service_role;
