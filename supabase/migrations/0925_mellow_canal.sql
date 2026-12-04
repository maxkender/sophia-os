-- 03/12 (Max) : Mellow remplace Ruul (sauf posteurs US, qui restent sur Ruul). Ajout seulement : la valeur
-- 'mellow' est permise partout où 'ruul' l'est ; aucune donnée existante n'est modifiée.
alter table public.profiles drop constraint profiles_canal_paie_check,
  add constraint profiles_canal_paie_check check (canal_paie = any (array['upwork','ruul','mellow']));
alter table public.bonus drop constraint bonus_canal_paie_check,
  add constraint bonus_canal_paie_check check (canal_paie = any (array['upwork','ruul','mellow']));
alter table public.reponses_officielles drop constraint reponses_officielles_portee_check,
  add constraint reponses_officielles_portee_check check (portee = any (array['tous','ruul','upwork','mellow']));
alter table public.chatbot_contexte drop constraint chatbot_contexte_portee_check,
  add constraint chatbot_contexte_portee_check check (portee = any (array['tous','upwork','ruul','mellow']));
alter table public.faq_reponses drop constraint faq_reponses_portee_check,
  add constraint faq_reponses_portee_check check (portee = any (array['tous','upwork','ruul','mellow']));
alter table public.support_demandes drop constraint support_demandes_plateforme_check,
  add constraint support_demandes_plateforme_check check (plateforme = any (array['ruul','upwork','mellow']));
alter table public.join_etapes drop constraint join_etapes_etape_check,
  add constraint join_etapes_etape_check check (etape = any (array['tiktok','profil','warmup','slack','ruul','mellow','contrat','premier_post','dashboard']));

-- Le suivi Mellow de chaque posteur (une ligne par posteur invité).
create table if not exists public.mellow_posteurs (
  poster_id uuid primary key references public.profiles(id) on delete cascade,
  email text not null,
  freelancer_id bigint,
  freelancer_uuid uuid,
  invite_at timestamptz,
  inscrit boolean not null default false,
  profil_complet boolean not null default false,
  verifie boolean not null default false,
  contrat_signe boolean not null default false,
  pret boolean not null default false,
  blocages jsonb,
  pret_at timestamptz,
  lu_at timestamptz,
  erreur text,
  cree_at timestamptz not null default now()
);
alter table public.mellow_posteurs enable row level security;
create policy mellow_posteurs_admin on public.mellow_posteurs for select to authenticated using (public.is_admin());
create policy mellow_posteurs_moi on public.mellow_posteurs for select to authenticated using (poster_id = auth.uid());

-- Les tâches Mellow (paie) : une par posteur et par semaine ou bonus, jamais deux.
create table if not exists public.mellow_taches (
  id uuid primary key default gen_random_uuid(),
  poster_id uuid not null references public.profiles(id),
  cle text not null unique,
  montant numeric(10,2) not null check (montant > 0),
  devise text not null default 'USD',
  tache_uuid text,
  tache_id bigint,
  statut text not null default 'a_creer' check (statut in ('a_creer','creee','payee','erreur','annulee')),
  erreur text,
  cree_at timestamptz not null default now(),
  payee_at timestamptz
);
alter table public.mellow_taches enable row level security;
create policy mellow_taches_admin on public.mellow_taches for select to authenticated using (public.is_admin());
create policy mellow_taches_moi on public.mellow_taches for select to authenticated using (poster_id = auth.uid());
