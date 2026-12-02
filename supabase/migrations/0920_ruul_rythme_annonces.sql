-- 0920 (2/12, Max) : le suivi de l'annonce du rythme Ruul (pop-up, email, WhatsApp), une ligne par posteur, pour ne
-- jamais l'envoyer deux fois. Ajouts seulement.
create table if not exists public.ruul_rythme_annonces (
  poster_id uuid primary key references public.profiles (id) on delete cascade,
  langue text,
  rythme integer,
  prochain_paiement date,
  montant numeric,
  popup_at timestamptz,
  email_at timestamptz,
  whatsapp_at timestamptz,
  erreur text,
  cree_at timestamptz not null default now()
);
alter table public.ruul_rythme_annonces enable row level security;
create policy ruul_rythme_annonces_admin on public.ruul_rythme_annonces for select to authenticated using (public.is_admin());
