-- 1020 : podz 61 « Remakes @filbateman (Calyra) » et son label `filbateman_calyra`,
--   lancé par Adrien le 08/12 (« fais label podz du compte @filbateman en rajoutant a un
--   endroit (pas forcement a la fin) une slide (i tracked my macros! (avec une photo de plat
--   derriere, mais sans le logo calyra, ni l'app, juste une photo de plat) et genre "(i use
--   calyra app but there are other ones for it!!)" genre honneteté. et aussi pas de texte
--   burnt-in, texte resservi et ducoup traduisible dans toutes les langues »).
--   Modèle : @filbateman (en anglais, 5,4 k abonnés, 33 diaporamas), son journal « Day N ·
--   Lock-in maxxing · As a 19 yo uni student targeting finance » : une activité par photo
--   (microeconomics, gym, mental math, chess, reading) et sa durée, « See y'all tomorrow ».
--   MODE TEXTE (comme le podz 42 depuis le 01/12) : le podz fait les IMAGES propres (ses photos
--   au pixel près, son texte effacé sans IA, son pseudo jamais repris ; ses célébrités reprises
--   depuis le 08/12, Adrien : « à partir de maintenant on a le droit de mettre des célébrités ») pour la
--   banque du label, et le TEXTE anglais à part ; l'OS traduit et le créateur le pose. La slide
--   Calyra est une ACTIVITÉ de sa journée, au milieu (`slide_app`) : une photo de plat sain de la
--   banque de l'OS, ni logo ni capture ; l'OS y écrit la phrase Calyra, guidé par l'angle actif
--   ci-dessous (« tracked my macros! (i use the Calyra app but there are other ones for it!!) »).
--   Toutes les langues (Adrien, 08/12) : `langues` nul, pas de palier (pods/LANCEMENT.md : un
--   podz en texte + banque, l'OS traduit dans toutes les langues des comptes du label).
--   Label 100 % podz, Calyra seule, genre homme. Validation automatique 1 h après le dépôt.
--   Le jeton de l'agent est posé à part (empreinte seulement, jamais en clair).
--   Additive, idempotente.
-- ✅ Appliquée le 2026-12-08 (MCP). Vérifié sur la base : le pod remakes_filbateman (langues et
--   langues_pretes nulles, pas de palier), le label filbateman_calyra (homme, Calyra) et son angle
--   actif ; le pilote fb-001 déposé le jour même (son Day 26, 288,4 k).

set lock_timeout = '5s';

insert into public.labels (slug, nom, couleur, genre, application_id)
select 'filbateman_calyra', 'filbateman_calyra', '#C9A227', 'homme', a.id
from public.applications a
where a.slug = 'calyra'
on conflict (slug) do nothing;

insert into public.label_applications (label_id, application_id)
select l.id, a.id
from public.labels l
join public.applications a on a.slug = 'calyra'
where l.slug = 'filbateman_calyra'
on conflict (label_id, application_id) do nothing;

insert into public.pods (slug, nom, label_id, auto_validation, auto_validation_heures, langues, langues_pretes, modeles)
select 'remakes_filbateman', 'Remakes @filbateman (Calyra)', l.id, true, 1, null, null, array['filbateman']
from public.labels l
where l.slug = 'filbateman_calyra'
on conflict (slug) do nothing;

insert into public.angles_placement (label_id, application_id, texte, statut)
select l.id, a.id,
  'The Calyra slide is ONE ACTIVITY of his "Day N" lock-in log, in the middle of the day (its image: a healthy plate, no app screen, no logo). Write it exactly like his other activities, first person, short: "tracked my macros!" then, on the next line, an honest aside in brackets: "(i use the Calyra app but there are other ones for it!!)". Name Calyra with the word for "app" in the language. Casual and honest, never a pitch: no download, no link, no price, never a guaranteed result, no other app named. Persona: a 19 year old male uni student, use masculine agreements.',
  'actif'
from public.labels l
join public.applications a on a.slug = 'calyra'
where l.slug = 'filbateman_calyra'
  and not exists (select 1 from public.angles_placement x where x.label_id = l.id and x.application_id = a.id and x.statut = 'actif');

update public.reglages
   set valeur = jsonb_set(valeur, '{garde_fous,meme_famille_jours_labels,filbateman_calyra}', '6'::jsonb)
 where cle = 'bleo'
   and valeur->'garde_fous' ? 'meme_famille_jours_labels'
   and not (valeur->'garde_fous'->'meme_famille_jours_labels' ? 'filbateman_calyra');
