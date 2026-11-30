-- 0880 : bascule des comptes Atala vers Calyra (décision du 29/11 : Atala reste
-- en pause, TOUS ses créateurs passent sur Calyra, qui est activée le soir même).
--
-- Cette table est le PLAN et la trace de la bascule : un compte, son label de
-- départ, son label d'arrivée. Règles du plan :
--  - même genre : les femmes vers classic_female_fit, faceless_female_fit et
--    blonde_female_fit ; les hommes vers go_muscu_1, blond_male_fit et
--    dark_male_fit. Le genre est celui du label de départ ; pour les deux labels
--    sans genre (tracey, biomechanic_run), celui du prénom déjà tiré, et « homme »
--    pour le seul compte sans identité ;
--  - langues étalées : les comptes d'une même langue et d'un même genre sont
--    répartis sur les trois labels du genre, à tour de rôle (les 23 comptes
--    hongrois ne vont pas sur le même label) ;
--  - les identités déjà créées (@, bio, photo) ne bougent pas.
--
-- Les déplacements eux-mêmes ne sont PAS dans cette migration : ils passent, un
-- compte à la fois, par `compte_deplacer` (journal `comptes_deplacements`,
-- annulable), après `parts_applications = {"calyra":100}`. La colonne `fait_le`
-- dit ce qui est passé.
--
-- Le même soir, à la main : `applications.actif = true` pour Calyra, et la part
-- d'Atala dans `reglages.repartition_applications` (20) donnée à Calyra.
--
-- ✅ Appliquée le 2026-11-29 (MCP).
--
-- Retour arrière, compte par compte :
--   update comptes set parts_applications = b.parts_avant from bascule_atala_calyra b where b.compte_id = comptes.id;
--   select compte_deplacer(compte_id, label_vers, label_de, 'retour Atala') from bascule_atala_calyra where fait_le is not null;
create table if not exists public.bascule_atala_calyra (
  compte_id uuid primary key references public.comptes(id) on delete cascade,
  langue text,
  genre text not null check (genre in ('homme','femme')),
  label_de uuid not null references public.labels(id),
  label_vers uuid not null references public.labels(id),
  parts_avant jsonb,
  fait_le timestamptz
);
alter table public.bascule_atala_calyra enable row level security;
revoke all on public.bascule_atala_calyra from anon, authenticated;

with src as (
  select c.id, c.langue, c.parts_applications, cl.label_id, l.nom,
         coalesce(l.genre,
           case when l.nom = 'tracey' then 'femme'
                when c.persona_nom ilike 'Federica%' then 'femme'
                else 'homme' end) as genre
    from public.comptes c
    join public.compte_labels cl on cl.compte_id = c.id
    join public.labels l on l.id = cl.label_id
   where c.parts_applications ? 'atala'
     and (select count(*) from public.compte_labels x where x.compte_id = c.id) = 1
), rang as (
  select s.*, row_number() over (partition by genre, langue order by id) as rn,
         dense_rank() over (partition by genre order by langue) as dl
    from src s
), cible as (
  select r.*, case r.genre
           when 'femme' then (array['classic_female_fit','faceless_female_fit','blonde_female_fit'])[1 + ((r.rn + r.dl) % 3)]
           else (array['go_muscu_1','blond_male_fit','dark_male_fit'])[1 + ((r.rn + r.dl) % 3)] end as vers_nom
    from rang r
)
insert into public.bascule_atala_calyra (compte_id, langue, genre, label_de, label_vers, parts_avant)
select c.id, c.langue, c.genre, c.label_id, l.id, c.parts_applications
  from cible c join public.labels l on l.nom = c.vers_nom and l.application_id = '00000000-0000-4000-8000-000000000006'
on conflict (compte_id) do nothing;
