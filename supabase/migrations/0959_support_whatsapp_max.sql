-- 0959 (04/12, Max) : la conversation WhatsApp directe entre le numéro de Max et le numéro de l'OS.
-- L'OS envoie à Max les seuls vrais problèmes (un message par problème, avec un code court « P12 »), Max répond en
-- citant le message ou en commençant par le code. Additif seulement : deux tables, une séquence, deux réglages
-- ÉTEINTS (insérés seulement s'ils n'existent pas). Aucune ligne existante n'est modifiée.

create sequence if not exists public.whatsapp_max_code_seq;

-- Un problème envoyé (ou à envoyer) à Max. La signature (source:id) est unique : jamais deux fois le même.
create table if not exists public.whatsapp_max_problemes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default ('P' || nextval('public.whatsapp_max_code_seq')::text),
  signature text not null unique,
  source text not null check (source in ('audit', 'support', 'vendredi')),
  source_id text,
  audit_id uuid,
  demande_id uuid,
  poster_id uuid,
  type text,
  resume text not null,
  texte text,
  e164 text,
  statut text not null default 'a_envoyer' check (statut in ('a_envoyer', 'envoi', 'en_file', 'envoye', 'repondu', 'erreur')),
  envoi_id uuid,
  wamid text,
  par_modele boolean not null default false,
  erreur text,
  cree_at timestamptz not null default now(),
  envoye_at timestamptz,
  repondu_at timestamptz
);
create index if not exists whatsapp_max_problemes_wamid on public.whatsapp_max_problemes (wamid) where wamid is not null;
create index if not exists whatsapp_max_problemes_statut on public.whatsapp_max_problemes (statut, cree_at);
alter table public.whatsapp_max_problemes enable row level security;
do $p$
begin
  if not exists (select 1 from pg_policies where tablename = 'whatsapp_max_problemes' and policyname = 'whatsapp_max_problemes_admin') then
    create policy whatsapp_max_problemes_admin on public.whatsapp_max_problemes for select to authenticated using (public.is_admin());
  end if;
end
$p$;

-- Chaque réponse de Max à un problème (une fois par wamid) et ce que l'OS en a fait.
create table if not exists public.whatsapp_max_reponses (
  id uuid primary key default gen_random_uuid(),
  probleme_id uuid not null references public.whatsapp_max_problemes (id),
  wamid text not null unique,
  texte text,
  genre text not null check (genre in ('regle', 'analyse', 'decision', 'reponse', 'vide', 'reponse_analyse')),
  texte_envoye text,
  regle_id uuid,
  audit_id uuid,
  resultat text,
  erreur text,
  cree_at timestamptz not null default now()
);
create index if not exists whatsapp_max_reponses_probleme on public.whatsapp_max_reponses (probleme_id, cree_at desc);
alter table public.whatsapp_max_reponses enable row level security;
do $p$
begin
  if not exists (select 1 from pg_policies where tablename = 'whatsapp_max_reponses' and policyname = 'whatsapp_max_reponses_admin') then
    create policy whatsapp_max_reponses_admin on public.whatsapp_max_reponses for select to authenticated using (public.is_admin());
  end if;
end
$p$;

-- Les réglages, éteints. support_whatsapp_max : { mode: "on" | "off", numeros?: [E.164] (sinon ceux de
-- whatsapp_mode.numeros_autorises), sources?: ["audit","support"], max_par_passage?: 5, depuis?: ISO,
-- modele_hors_fenetre?: "os_new_issue" (une fois APPROVED chez Meta), analyse_rapide?: true }.
-- support_whatsapp_max_vendredi : { mode: "on" | "off" } : le résumé du kill du vendredi à 10 h (Paris).
insert into public.reglages (cle, valeur)
values ('support_whatsapp_max', '{"mode":"off","sources":["audit","support"],"max_par_passage":5}'::jsonb),
       ('support_whatsapp_max_vendredi', '{"mode":"off"}'::jsonb)
on conflict (cle) do nothing;
