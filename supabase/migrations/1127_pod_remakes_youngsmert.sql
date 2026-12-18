-- 1127 : le podz 75 « Remakes @youngsmertoo (Bovary) », label 100 % podz
-- youngsmert_bovary, Bovary seule, genre homme (demande d'Adrien du 17/12 :
-- « fais en un label 100% podz pour bovary en mode "learn how to speak so you
-- can learn how to think" »).
--
-- @youngsmertoo (anglais, ~3 500 abonnés, 77 diaporamas sur ses 94 derniers
-- posts ; tubes : 966 k « I'll teach you how to be confident in 6 steps »,
-- 362 k « Why You Shouldn't Chase Love in Your Teens », 210 k « How to Be
-- Humble », 202 k « How to Get Ahead of 99% of People ») : du « hopecore »
-- de boxe pour ados, en carré (1440 × 1440). Chaque slide : en haut un
-- bandeau clair (blanc cassé, crème ou gris) avec son texte centré (un titre
-- « 1. Realization: » en Archivo condensé noir, un paragraphe en Archivo
-- Black ou condensé), en bas une photo d'un champion de boxe, le même tout
-- le post (Crawford, Bivol, Golovkin, Haney, Inoue…).
--
-- Le remake (sans IA) garde SES slides entières (ses photos au pixel près) et
-- ne réécrit que son bandeau. Elle n'a pas de pub : une étape Bovary est
-- AJOUTÉE à sa liste, dans son style, avant sa conclusion (« 7. Words: Learn
-- how to speak so you can learn how to think… I learn one new word every day
-- with Bovary. »), sur une autre photo du même boxeur prise dans un de ses
-- posts.
--
-- ✅ Appliquée le 2026-12-17 (MCP), puis podz_modele('remakes_youngsmert', 'youngsmertoo', 'ajouter').
--
-- Retour arrière :
--   delete from public.pods where slug = 'remakes_youngsmert';
--   delete from public.angles_placement where label_id = (select id from public.labels where slug = 'youngsmert_bovary');
--   delete from public.label_applications where label_id = (select id from public.labels where slug = 'youngsmert_bovary');
--   delete from public.labels where slug = 'youngsmert_bovary';

set lock_timeout = '5s';

insert into public.labels (slug, nom, couleur, genre, application_id)
select 'youngsmert_bovary', 'youngsmert_bovary', '#8B1E1E', 'homme', a.id
from public.applications a
where a.slug = 'bovary'
on conflict (slug) do nothing;

insert into public.label_applications (label_id, application_id)
select l.id, a.id
from public.labels l
join public.applications a on a.slug = 'bovary'
where l.slug = 'youngsmert_bovary'
on conflict (label_id, application_id) do nothing;

insert into public.pods (slug, nom, label_id, auto_validation, auto_validation_heures, langues, langues_pretes, modeles)
select 'remakes_youngsmert', 'Remakes @youngsmertoo (Bovary)', l.id, true, 1, array['en'], array['en'], array['youngsmertoo']
from public.labels l
where l.slug = 'youngsmert_bovary'
on conflict (slug) do nothing;

insert into public.angles_placement (label_id, application_id, texte, statut)
select l.id, a.id,
  'The model has no ad. ONE step is ADDED to her numbered list, in her exact style (her light band on top, her condensed black title "N. Words:", her centered paragraph, a photo of the same boxer from another of her posts below), just before her closing slide, and the cover''s step count goes up by one. Its idea: "Learn how to speak so you can learn how to think." The words you know are the thoughts you can have; a bigger vocabulary means clearer thinking and calmer, more confident speech; "I learn one new word every day with Bovary." Name Bovary only on that slide, as a personal habit, never as an ad: no App Store badge, no link, no price, no other app.',
  'actif'
from public.labels l
join public.applications a on a.slug = 'bovary'
where l.slug = 'youngsmert_bovary'
  and not exists (select 1 from public.angles_placement x where x.label_id = l.id and x.application_id = a.id and x.statut = 'actif');

update public.reglages
   set valeur = jsonb_set(valeur, '{garde_fous,meme_famille_jours_labels,youngsmert_bovary}', '6'::jsonb)
 where cle = 'bleo'
   and valeur->'garde_fous' ? 'meme_famille_jours_labels'
   and not (valeur->'garde_fous'->'meme_famille_jours_labels' ? 'youngsmert_bovary');
