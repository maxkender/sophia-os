-- 1019 (08/12, Max) : veille 2b, les tweets utiles que l'éclaireur trouve sur X (techniques de slideshows TikTok,
-- croissance d'applis, comptes cités). Lus dans la Bible, onglet « Propositions », section Twitter. Ajout seul.
create table if not exists public.sources_tweets (
  id uuid primary key default gen_random_uuid(),
  jour date not null default (now() at time zone 'Europe/Paris')::date,
  agent text not null,
  sujet_id uuid references public.sources_sujets(id) on delete set null,
  url text not null unique,
  auteur text not null,
  publie_at timestamptz,
  likes integer,
  vues integer,
  texte text not null,
  technique text,
  pourquoi text,
  images text[] not null default '{}',
  liens text[] not null default '{}',
  pseudos text[] not null default '{}',
  requete text,
  statut text not null default 'propose' check (statut in ('propose', 'garde', 'ecarte')),
  note text,
  created_at timestamptz not null default now()
);
comment on table public.sources_tweets is 'Veille 2b (1019) : tweets utiles trouvés par les éclaireurs sur X. technique = ce que le tweet apprend, en français.';
create index if not exists sources_tweets_jour_idx on public.sources_tweets (jour desc);
alter table public.sources_tweets enable row level security;
drop policy if exists sources_tweets_admin on public.sources_tweets;
create policy sources_tweets_admin on public.sources_tweets for all using (public.is_admin()) with check (public.is_admin());
