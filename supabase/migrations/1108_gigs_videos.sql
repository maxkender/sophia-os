-- 1108 (14/12, Max) : gigs vidéo et codes promo.
--
-- Gigs : le QG commande des vidéos (démos filmées sur iPhone) à des posteurs INVITÉS (un par pays, choisis via
-- Slack). Le posteur signe l'avenant une fois, dépose ses vidéos sur /createur/gigs ; le QG accepte ou refuse.
-- Une vidéo acceptée crée une ligne `bonus` de type 'gig' (tarif de la commande), pour le lundi d'après, payée
-- par le circuit habituel des bonus. Les écritures côté admin passent par le QG (clé serveur) ; le posteur ne
-- fait qu'insérer sa signature et ses livraisons.
--
-- Codes promo : un code par posteur et par application (le même texte pour toutes les applications d'un
-- posteur), unique par application. Suivi seulement pour l'instant.

-- 1. Bonus : nouveau type.
alter table public.bonus drop constraint if exists bonus_type_check;
alter table public.bonus add constraint bonus_type_check
  check (type in ('parrainage', 'comment_master', 'manuel', 'questionnaire', 'gig'));

-- 2. Les posteurs invités au programme.
create table if not exists public.gig_createurs (
  poster_id uuid primary key references public.profiles (id) on delete cascade,
  pays text,
  langues text[] not null default '{}',
  actif boolean not null default true,
  note text,
  invite_at timestamptz not null default now()
);

-- 3. Les commandes.
create table if not exists public.gigs (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications (id),
  langue text not null,
  titre text not null,
  consigne text not null default '',
  nb_videos integer not null default 1 check (nb_videos between 1 and 100),
  tarif numeric not null check (tarif >= 0 and tarif <= 1000),
  poster_id uuid references public.profiles (id) on delete set null,
  statut text not null default 'ouvert' check (statut in ('ouvert', 'ferme')),
  cree_par text,
  created_at timestamptz not null default now()
);
create index if not exists gigs_langue_idx on public.gigs (langue) where statut = 'ouvert';

-- 4. L'avenant signé.
create table if not exists public.gig_signatures (
  id uuid primary key default gen_random_uuid(),
  poster_id uuid not null references public.profiles (id) on delete cascade,
  version text not null,
  texte text not null,
  sha256 text not null,
  nom_legal text not null,
  ip text,
  user_agent text,
  signe_at timestamptz not null default now(),
  unique (poster_id, version)
);

-- 5. Les vidéos déposées.
create table if not exists public.gig_livraisons (
  id uuid primary key default gen_random_uuid(),
  gig_id uuid not null references public.gigs (id) on delete restrict,
  poster_id uuid not null references public.profiles (id) on delete restrict,
  chemin text not null unique,
  nom_fichier text,
  taille bigint,
  statut text not null default 'deposee' check (statut in ('deposee', 'acceptee', 'refusee')),
  motif text,
  bonus_id uuid references public.bonus (id) on delete set null,
  qg_asset_id text,
  decide_par text,
  decide_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists gig_livraisons_statut_idx on public.gig_livraisons (statut, created_at desc);

-- Invité actif (helper RLS).
create or replace function public.gig_invite(p_uid uuid)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from public.gig_createurs where poster_id = p_uid and actif);
$$;

-- Avenant courant signé (helper RLS). La version courante vit dans le front et ici.
create or replace function public.gig_avenant_signe(p_uid uuid)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from public.gig_signatures where poster_id = p_uid and version = 'v1');
$$;

alter table public.gig_createurs enable row level security;
alter table public.gigs enable row level security;
alter table public.gig_signatures enable row level security;
alter table public.gig_livraisons enable row level security;

drop policy if exists gig_createurs_lecture on public.gig_createurs;
create policy gig_createurs_lecture on public.gig_createurs for select to authenticated
  using (public.is_admin() or poster_id = auth.uid());

drop policy if exists gigs_lecture on public.gigs;
create policy gigs_lecture on public.gigs for select to authenticated
  using (
    public.is_admin()
    or (
      statut = 'ouvert'
      and public.gig_invite(auth.uid())
      and (
        poster_id = auth.uid()
        or (poster_id is null and langue = any (coalesce((select g.langues from public.gig_createurs g where g.poster_id = auth.uid()), '{}')))
      )
    )
  );

drop policy if exists gig_signatures_lecture on public.gig_signatures;
create policy gig_signatures_lecture on public.gig_signatures for select to authenticated
  using (public.is_admin() or poster_id = auth.uid());
drop policy if exists gig_signatures_ajout on public.gig_signatures;
create policy gig_signatures_ajout on public.gig_signatures for insert to authenticated
  with check (poster_id = auth.uid() and public.gig_invite(auth.uid()));

drop policy if exists gig_livraisons_lecture on public.gig_livraisons;
create policy gig_livraisons_lecture on public.gig_livraisons for select to authenticated
  using (public.is_admin() or poster_id = auth.uid());
drop policy if exists gig_livraisons_ajout on public.gig_livraisons;
create policy gig_livraisons_ajout on public.gig_livraisons for insert to authenticated
  with check (
    poster_id = auth.uid()
    and statut = 'deposee' and bonus_id is null and decide_at is null
    and public.gig_invite(auth.uid())
    and public.gig_avenant_signe(auth.uid())
    and chemin like auth.uid()::text || '/%'
    and exists (select 1 from public.gigs g where g.id = gig_id and g.statut = 'ouvert')
  );

-- 6. Stockage : un dossier par posteur, sans limite de taille propre au bucket.
insert into storage.buckets (id, name, public) values ('gigs', 'gigs', false)
on conflict (id) do nothing;
drop policy if exists gigs_fichiers_posteur_ajout on storage.objects;
create policy gigs_fichiers_posteur_ajout on storage.objects for insert to authenticated
  with check (
    bucket_id = 'gigs' and (storage.foldername(name))[1] = auth.uid()::text
    and public.gig_invite(auth.uid()) and public.gig_avenant_signe(auth.uid())
  );
drop policy if exists gigs_fichiers_posteur_lecture on storage.objects;
create policy gigs_fichiers_posteur_lecture on storage.objects for select to authenticated
  using (bucket_id = 'gigs' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
-- TUS reprend un envoi coupé : il lui faut aussi la mise à jour de son propre objet.
drop policy if exists gigs_fichiers_posteur_maj on storage.objects;
create policy gigs_fichiers_posteur_maj on storage.objects for update to authenticated
  using (bucket_id = 'gigs' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'gigs' and (storage.foldername(name))[1] = auth.uid()::text);

-- 7. Codes promo.
create table if not exists public.codes_promo (
  id uuid primary key default gen_random_uuid(),
  poster_id uuid not null references public.profiles (id) on delete cascade,
  application_id uuid not null references public.applications (id),
  code text not null check (code ~ '^[A-Z0-9]{4,16}$'),
  actif boolean not null default true,
  created_at timestamptz not null default now(),
  unique (poster_id, application_id),
  unique (application_id, code)
);
alter table public.codes_promo enable row level security;
drop policy if exists codes_promo_lecture on public.codes_promo;
create policy codes_promo_lecture on public.codes_promo for select to authenticated
  using (public.is_admin() or poster_id = auth.uid());

-- Donne un code à chaque posteur actif, pour chaque application active, qui n'en a pas.
-- Le texte : prénom sans accents en majuscules (8 lettres au plus) + 2 chiffres, le même pour toutes les
-- applications du posteur quand c'est possible. N'efface ni ne change aucun code existant.
create or replace function public.codes_promo_generer()
returns integer
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  p record;
  a record;
  base text;
  v_code text;
  essai integer;
  n integer := 0;
begin
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'réservé aux admins';
  end if;
  for p in
    select pr.id, pr.prenom from public.profiles pr
    where pr.is_active and exists (select 1 from public.user_roles r where r.user_id = pr.id and r.role = 'poster')
  loop
    base := upper(regexp_replace(translate(coalesce(p.prenom, ''),
      'àâäáãåçéèêëíìîïñóòôöõúùûüýÿÀÂÄÁÃÅÇÉÈÊËÍÌÎÏÑÓÒÔÖÕÚÙÛÜÝ',
      'aaaaaaceeeeiiiinooooouuuuyyAAAAAACEEEEIIIINOOOOOUUUUY'), '[^A-Za-z]', '', 'g'));
    base := left(base, 8);
    if length(base) < 2 then base := 'VIK'; end if;
    -- Le code déjà donné à ce posteur pour une autre application, s'il y en a un.
    select c.code into v_code from public.codes_promo c where c.poster_id = p.id order by c.created_at limit 1;
    for a in
      select ap.id from public.applications ap where ap.actif
        and not exists (select 1 from public.codes_promo c where c.poster_id = p.id and c.application_id = ap.id)
    loop
      essai := 0;
      while v_code is null or exists (select 1 from public.codes_promo c where c.application_id = a.id and c.code = v_code) loop
        essai := essai + 1;
        v_code := base || lpad((floor(random() * (case when essai > 50 then 1000 else 100 end)))::int::text, 2, '0');
        if essai > 200 then raise exception 'pas de code libre pour %', p.id; end if;
      end loop;
      insert into public.codes_promo (poster_id, application_id, code) values (p.id, a.id, v_code);
      n := n + 1;
    end loop;
  end loop;
  return n;
end;
$$;
revoke all on function public.codes_promo_generer() from public, anon;
grant execute on function public.codes_promo_generer() to authenticated, service_role;
