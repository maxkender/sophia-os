-- 14/12 (Max) : « mettre en évidence sur l'OS la distinction à valider / à regarder / à refuser ».
-- Chaque proposition des éclaireurs (`sources_candidats`) reçoit un verdict de tri, relu contre ce qui marche vraiment
-- sur son label (ses sources et leur r, ses accroches gagnantes, sa fiche, son podz, les comptes de la Bible). C'est
-- un avis, pas une décision : le statut ne change pas, l'admin valide ou refuse toujours lui-même.
-- Et chaque label dit en une phrase ce qu'on y attend (`labels.attendu`), lu sous le label dans l'onglet Propositions.
-- Aucun jugement moral dans le tri : seulement l'app, l'import, les vues et la liste d'exclusion (politique, haine,
-- sexe, complot, médical dangereux).

alter table public.sources_candidats
  add column if not exists tri_verdict text,
  add column if not exists tri_motif text,
  add column if not exists tri_raison text,
  add column if not exists tri_doublon_de text,
  add column if not exists tri_le timestamptz;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'sources_candidats_tri_verdict_check') then
    alter table public.sources_candidats
      add constraint sources_candidats_tri_verdict_check check (tri_verdict is null or tri_verdict in ('oui', 'a_voir', 'non'));
  end if;
end $$;

comment on column public.sources_candidats.tri_verdict is
  '14/12 : avis du tri (oui = à valider, a_voir = à regarder, non = à refuser). Pas une décision : le statut reste à l''admin.';
comment on column public.sources_candidats.tri_motif is
  '14/12 : le motif court du tri (colle, irregulier, petit_ou_inactif, doublon, hors_app, pas_importable, modele_podz, label_plein, a_trier).';
comment on column public.sources_candidats.tri_raison is '14/12 : la raison du tri, en une phrase.';
comment on column public.sources_candidats.tri_doublon_de is '14/12 : le compte (handle sans @) dont la carte double un autre, s''il y en a un.';
comment on column public.sources_candidats.tri_le is '14/12 : quand le tri a été fait.';

alter table public.labels add column if not exists attendu text;
comment on column public.labels.attendu is
  '14/12 : ce qu''on attend d''une source de ce label, en une phrase, d''après ce qui y marche (lu sous le label dans Propositions).';
