-- 1098 : BLEO, tribus de labels et fermetures par sens (demande d'Adrien, 14/12).
-- Plan : « Plan patate chaude complet » (Claude Doc), section « Les tribus ».
--
-- Une tribu est un groupe de labels d'une même appli qui peuvent se passer leurs patates chaudes
-- (contenus repérés par `bleo_chauds_reperer`, 1046) dans les langues que leur propre label n'a
-- pas. Cette migration ne pose que les données et la page qui les règle (/admin/bleo/tribus) :
-- RIEN ne les lit encore. La réservation (`bleo_chauds_reserver`) reste dans le label du
-- contenu ; elle lira les tribus à l'étape B du plan, et seulement les tribus actives.
--
-- 1. `bleo_tribus` : nom, appli (une appli par tribu, la valeur BLEO est propre à une appli),
--    `active` (false = proposée : la page la montre, la réservation l'ignorera).
-- 2. `bleo_tribu_labels` : un label dans une seule tribu au plus (clé = label_id).
--    `envoie` : ses patates peuvent partir vers les autres labels de la tribu.
--    `recoit` : ses comptes peuvent poster les patates des autres labels de la tribu.
--    null = automatique : un label 100 % podz (`labels_100_podz`) ne reçoit pas, parce que ses
--    comptes servent à juger son podz (règle approuvée par Adrien le 14/12) ; il recevra de
--    lui-même quand il ne sera plus 100 % podz. true / false force le choix.
-- 3. `bleo_label_fermetures` : un sens fermé entre deux labels, tribu ou pas.
--    (label_source_id, label_receveur_id) = les comptes du label receveur ne postent JAMAIS les
--    contenus du label source ; l'autre sens reste ouvert tant qu'il n'a pas sa propre ligne.
--    Exemple d'Adrien : psycho ne doit pas poster les contenus de X, mais X peut poster ceux de
--    psycho → une ligne (source X, receveur psycho).
-- 4. `bleo_tribus_labels()` : ce que la page affiche pour chaque label (appli servie, comptes
--    actifs, langues, 100 % podz, tribu, réception effective). Admin seulement.
-- 5. (Retirée par 1100 : Adrien fait les tribus à la main.) La coupe proposée le 14/12 (appli + genre, calculée sur le plan du 14/12), en tribus
--    PROPOSÉES (active = false) : Adrien la corrige et l'active sur la page. Hors tribu : les
--    labels à deux applis (tracey, corpse_sophia_art, ascent_sophia_art) et les autres labels.
--
-- ✅ Appliquée le 14/12/2026 (MCP apply_migration).

create table if not exists public.bleo_tribus (
  id uuid primary key default gen_random_uuid(),
  nom text not null,
  application_id uuid not null references public.applications(id),
  active boolean not null default false,
  note text,
  cree_le timestamptz not null default now(),
  cree_par uuid default auth.uid(),
  modifie_le timestamptz not null default now(),
  constraint bleo_tribus_nom_non_vide check (btrim(nom) <> '')
);
create unique index if not exists bleo_tribus_nom_unique on public.bleo_tribus (lower(btrim(nom)));

comment on table public.bleo_tribus is
  'BLEO (1098) : tribus de labels d''une même appli qui se passent leurs patates chaudes. active = false : proposée, ignorée par la réservation. Réglées sur /admin/bleo/tribus.';

create table if not exists public.bleo_tribu_labels (
  label_id uuid primary key references public.labels(id) on delete cascade,
  tribu_id uuid not null references public.bleo_tribus(id) on delete cascade,
  envoie boolean not null default true,
  recoit boolean,
  ajoute_le timestamptz not null default now(),
  ajoute_par uuid default auth.uid()
);
create index if not exists bleo_tribu_labels_tribu on public.bleo_tribu_labels (tribu_id);

comment on table public.bleo_tribu_labels is
  'BLEO (1098) : un label dans une seule tribu. envoie : ses patates partent vers la tribu. recoit : ses comptes postent celles de la tribu ; null = auto (non si le label est 100 % podz).';
comment on column public.bleo_tribu_labels.recoit is
  'null = automatique : un label 100 % podz (labels_100_podz) ne reçoit pas, ses comptes jugent son podz. true / false force.';

create table if not exists public.bleo_label_fermetures (
  label_source_id uuid not null references public.labels(id) on delete cascade,
  label_receveur_id uuid not null references public.labels(id) on delete cascade,
  raison text,
  cree_le timestamptz not null default now(),
  cree_par uuid default auth.uid(),
  primary key (label_source_id, label_receveur_id),
  constraint bleo_label_fermetures_deux_labels check (label_source_id <> label_receveur_id)
);
create index if not exists bleo_label_fermetures_receveur on public.bleo_label_fermetures (label_receveur_id);

comment on table public.bleo_label_fermetures is
  'BLEO (1098) : sens fermé. Les comptes du label receveur ne postent jamais les contenus du label source, dans la tribu ou hors tribu. L''autre sens reste ouvert.';

-- La date de dernière modification d'une tribu (renommage, activation, appli).
create or replace function public.bleo_tribus_touche()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.modifie_le := now();
  return new;
end;
$$;

drop trigger if exists bleo_tribus_touche on public.bleo_tribus;
create trigger bleo_tribus_touche before update on public.bleo_tribus
  for each row execute function public.bleo_tribus_touche();

alter table public.bleo_tribus enable row level security;
alter table public.bleo_tribu_labels enable row level security;
alter table public.bleo_label_fermetures enable row level security;

drop policy if exists bleo_tribus_admin on public.bleo_tribus;
create policy bleo_tribus_admin on public.bleo_tribus for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists bleo_tribu_labels_admin on public.bleo_tribu_labels;
create policy bleo_tribu_labels_admin on public.bleo_tribu_labels for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists bleo_label_fermetures_admin on public.bleo_label_fermetures;
create policy bleo_label_fermetures_admin on public.bleo_label_fermetures for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

revoke all on public.bleo_tribus, public.bleo_tribu_labels, public.bleo_label_fermetures from public, anon;
grant select, insert, update, delete on public.bleo_tribus, public.bleo_tribu_labels, public.bleo_label_fermetures to authenticated;
grant all on public.bleo_tribus, public.bleo_tribu_labels, public.bleo_label_fermetures to service_role;

-- Ce que la page Tribus montre de chaque label : ceux qui ont des comptes actifs, plus ceux déjà
-- dans une tribu. `applications` : les applis que le label sert (label_applications, sinon
-- labels.application_id). `recoit_effectif` applique la règle automatique des 100 % podz.
create or replace function public.bleo_tribus_labels()
returns table (
  label_id uuid,
  nom text,
  slug text,
  genre text,
  applications text[],
  comptes integer,
  langues integer,
  podz_100 boolean,
  palier_podz smallint,
  tribu_id uuid,
  envoie boolean,
  recoit boolean,
  recoit_effectif boolean
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'bleo_tribus_labels : réservé aux admins' using errcode = '42501';
  end if;

  return query
  with actifs as (
    select cl.label_id, count(distinct c.id)::integer as comptes, count(distinct c.langue)::integer as langues
      from compte_labels cl
      join comptes c on c.id = cl.compte_id and c.is_active
     group by cl.label_id
  )
  select l.id, l.nom, l.slug, l.genre,
         coalesce(
           (select array_agg(a.slug order by a.slug)
              from label_applications la join applications a on a.id = la.application_id
             where la.label_id = l.id),
           (select array[a.slug] from applications a where a.id = l.application_id),
           array[]::text[]),
         coalesce(ac.comptes, 0),
         coalesce(ac.langues, 0),
         exists (select 1 from labels_100_podz z where z.label_id = l.id),
         l.palier_podz,
         tl.tribu_id,
         coalesce(tl.envoie, true),
         tl.recoit,
         coalesce(tl.recoit, not exists (select 1 from labels_100_podz z where z.label_id = l.id))
    from labels l
    left join actifs ac on ac.label_id = l.id
    left join bleo_tribu_labels tl on tl.label_id = l.id
   where coalesce(ac.comptes, 0) > 0 or tl.label_id is not null
   order by l.nom;
end;
$$;

revoke execute on function public.bleo_tribus_labels() from public, anon;
grant execute on function public.bleo_tribus_labels() to authenticated, service_role;

comment on function public.bleo_tribus_labels() is
  'BLEO (1098) : les labels de la page Tribus (appli, comptes actifs, langues, 100 % podz, tribu, réception effective). Admin seulement.';

-- La coupe proposée le 14/12 : cinq tribus PROPOSÉES (active = false). Un label absent de la
-- base est ignoré ; un label déjà dans une tribu n'est pas déplacé.
with prop(nom, appli, labels) as (values
  ('Sophia · homme', 'sophia', array['alpha-male','alpha-male-yellow','history','psychologiefaits','psycho-alpha-male',
     'psych-art','ssazem','noah_sophia','become-sophia','sagace','mentalmaxxing','dorian','raretheory','msclzz','charl']),
  ('Sophia · fille', 'sophia', array['smart-girl','beau-smart-girl','rh','weird-alpha','clean-study','white-bg',
     'pagine_sophia','polytay','psychlab_sophia','victoire_sophia','fathomly']),
  ('Calyra · fille', 'calyra', array['faceless-female-fit','classic-female-fit','food_girl_carbs','debloat-food-girl',
     'clean-girl-run','classic-girl-run','dos-donts-run','wellness-run','radiant_calyra','yes_calyra','ilona_calyra',
     'kitty_calyra','inkform_calyra','maya_calyra','uzglow_calyra','recetas_calyra','fitgirl_calyra','patricia_calyra']),
  ('Calyra · homme', 'calyra', array['male-fit','looksmaxxing-man','manga-tok','male_exercices','zayn_calyra',
     'modernman_calyra','filbateman_calyra','kai_calyra','saxum_calyra','built-run','biomechanic-run']),
  ('Artura', 'artura', array['art-analyse','adhd','maelys_art','petals_art','thinkuke_art','scilla_art','dorian_art',
     'highlevel_art','arkut_artura'])
), tribus as (
  insert into public.bleo_tribus (nom, application_id, active, note, cree_par)
  select p.nom, a.id, false, 'Coupe proposée le 14/12 (appli + genre), à corriger puis activer.', null
    from prop p join public.applications a on a.slug = p.appli
  on conflict do nothing
  returning id, nom
)
insert into public.bleo_tribu_labels (label_id, tribu_id, ajoute_par)
select l.id, t.id, null
  from prop p
  join tribus t on t.nom = p.nom
  cross join lateral unnest(p.labels) as s(slug)
  join public.labels l on l.slug = s.slug
on conflict (label_id) do nothing;
