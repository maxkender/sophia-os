-- 0956 (4/12, Max) : qualité des posts v2. Ajouts seulement : aucune ligne existante modifiée.
--   * Texte absent sur TOUTES les slides à texte (jamais un texte incrusté : contenu livré, slide à image livrée),
--     et post incohérent (le texte publié ne dit pas la même chose que le texte attendu) : vérifiés par
--     relecture-auto, résultat dans la nouvelle colonne relectures_auto.qualite.
--   * Son : le son utilisé contre le son fourni, seulement quand le son est connu disponible dans le pays du compte.
--     3 ratés de suite : un rappel ; 5 : signalé pour la liste du vendredi (qualite_musique_series.a_signaler).
--   * Pop-ups (fonction qualite-posts) : après 2 cas confirmés du même défaut, au plus un par semaine et par type,
--     jamais pour un post à 5000 vues ou plus, jamais dans les 48 h d'un autre pop-up de contrôle.
-- Interrupteur : réglage qualite_v2 {"mode": "off"} (off / observer / on), créé éteint. En « observer », tout est
-- vérifié et journalisé (qualite_popups_journal) mais aucun pop-up ne part. Chaque type peut être coupé seul :
-- {"mode": "on", "musique": false}.

insert into public.reglages (cle, valeur)
values ('qualite_v2', '{"mode": "off"}'::jsonb)
on conflict (cle) do nothing;

-- Résultat de la vérification v2 d'un post : {cas: [...], sans_texte: [...], incoherentes: [...], slides: [...],
-- saute?, erreur?}. Null tant que le réglage est sur « off ».
alter table public.relectures_auto add column if not exists qualite jsonb;
comment on column public.relectures_auto.qualite is
  'Qualité v2 (0956) : texte absent / sens du texte sur toutes les slides à texte (jamais un texte incrusté). Écrit par relecture-auto quand le réglage qualite_v2 n''est pas sur off.';

-- Disponibilité d'un son par pays, notée à la main (ex. un posteur dit « sound isn't available »). Prime sur la
-- disponibilité déduite (le son vu utilisé par un compte du même pays ces 30 derniers jours).
create table if not exists public.qualite_sons_pays (
  musique_id text not null,
  pays text not null,
  disponible boolean not null,
  note text,
  cree_at timestamptz not null default now(),
  primary key (musique_id, pays)
);
alter table public.qualite_sons_pays enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where tablename = 'qualite_sons_pays' and policyname = 'qualite_sons_pays_admin') then
    create policy qualite_sons_pays_admin on public.qualite_sons_pays for all to authenticated
      using (public.is_admin()) with check (public.is_admin());
  end if;
end $$;

-- La série de sons ratés de chaque posteur (recalculée à chaque passage de qualite-posts). Lue par la page du
-- vendredi : a_signaler = 5 ratés de suite ou plus.
create table if not exists public.qualite_musique_series (
  poster_id uuid primary key references public.profiles(id) on delete cascade,
  serie integer not null default 0,
  a_signaler boolean not null default false,
  debut timestamptz,
  dernier_passage uuid,
  passages uuid[] not null default '{}',
  maj_at timestamptz not null default now()
);
alter table public.qualite_musique_series enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where tablename = 'qualite_musique_series' and policyname = 'qualite_musique_series_admin') then
    create policy qualite_musique_series_admin on public.qualite_musique_series for select to authenticated using (public.is_admin());
  end if;
end $$;
comment on table public.qualite_musique_series is
  'Qualité v2 (0956) : sons ratés de suite par posteur (son connu disponible dans le pays du compte ; un son inconnu ou indisponible ne compte pas). a_signaler (5 ou plus) : pour la liste du vendredi.';

-- La liste du vendredi : les posteurs à signaler pour le son.
create or replace view public.qualite_vendredi_musique
with (security_invoker = true) as
select s.poster_id, p.prenom, s.serie, s.debut, s.dernier_passage, s.maj_at
  from public.qualite_musique_series s
  join public.profiles p on p.id = s.poster_id
 where s.a_signaler;
revoke all on public.qualite_vendredi_musique from public, anon;
grant select on public.qualite_vendredi_musique to authenticated, service_role;

-- Les pop-ups décidés : envoyés (mode on) ou simulés (mode observer), une ligne par clé. Pour vérifier avant « on ».
create table if not exists public.qualite_popups_journal (
  id uuid primary key default gen_random_uuid(),
  poster_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (type in ('texte_absent', 'incoherent', 'musique')),
  decision text not null check (decision in ('envoye', 'simule', 'saute', 'erreur')),
  raison text,
  cle text,
  passages uuid[] not null default '{}',
  cree_at timestamptz not null default now()
);
create index if not exists qualite_popups_journal_poster on public.qualite_popups_journal (poster_id, cree_at desc);
-- Une seule ligne par pop-up (même clé) et par décision : les passages horaires ne la répètent pas.
create unique index if not exists qualite_popups_journal_unique on public.qualite_popups_journal (poster_id, cle, decision);
alter table public.qualite_popups_journal enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where tablename = 'qualite_popups_journal' and policyname = 'qualite_popups_journal_admin') then
    create policy qualite_popups_journal_admin on public.qualite_popups_journal for select to authenticated using (public.is_admin());
  end if;
end $$;
