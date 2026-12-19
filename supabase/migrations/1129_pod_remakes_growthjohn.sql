-- 1129 : le podz 76 « Remakes @growthwithjohn2 (Bovary) », label 100 % podz
-- growthjohn_bovary, Bovary seule, genre homme (demande d'Adrien du 17/12 :
-- « fais en un label 100% podz pour bovary (a la place du placement de leur
-- appli) »).
--
-- @growthwithjohn2 (anglais, ~5 000 abonnés, 100 diaporamas relevés, un par
-- jour depuis fin octobre ; tubes : 480 k « 5 niche things that make people
-- instantly comfortable around you », 358 k « how to become obsessed with
-- your own life again », 262 k « how to become healthier than 98% of people
-- this winter », 256 k « uncomfortable things that brutally lower your social
-- anxiety ») : des listes de « self-improvement » en 6 slides, sur blanc en
-- 4:5, en minuscules, dans une Arial Narrow : un titre « 1.smile before you
-- say hello », un paragraphe à la première personne (« i used to… ») qui
-- habille une photo, des mots soulignés. Sa 5e slide est TOUJOURS sa pub :
-- son app blocker « brainmaxx » (« i started using an app blocker
-- (brainmaxx)… », « pro tip: use an app blocker like brainmaxx ») et une
-- capture de l'appli (un cerveau rose, « 96 HP »).
--
-- Le remake (sans IA) garde SES photos au pixel près et réécrit ses textes ;
-- sa slide de pub devient LA slide Bovary, à la même place : une vraie
-- capture de Bovary dans la langue dans le cadre de la sienne, et son texte,
-- dans sa voix, qui dit Bovary à la place de son appli.
--
-- ✅ Appliquée le 2026-12-17 (MCP), puis podz_modele('remakes_growthjohn', 'growthwithjohn2', 'ajouter').
--
-- Retour arrière :
--   delete from public.pods where slug = 'remakes_growthjohn';
--   delete from public.angles_placement where label_id = (select id from public.labels where slug = 'growthjohn_bovary');
--   delete from public.label_applications where label_id = (select id from public.labels where slug = 'growthjohn_bovary');
--   delete from public.labels where slug = 'growthjohn_bovary';

set lock_timeout = '5s';

insert into public.labels (slug, nom, couleur, genre, application_id)
select 'growthjohn_bovary', 'growthjohn_bovary', '#3E6B8A', 'homme', a.id
from public.applications a
where a.slug = 'bovary'
on conflict (slug) do nothing;

insert into public.label_applications (label_id, application_id)
select l.id, a.id
from public.labels l
join public.applications a on a.slug = 'bovary'
where l.slug = 'growthjohn_bovary'
on conflict (label_id, application_id) do nothing;

insert into public.pods (slug, nom, label_id, auto_validation, auto_validation_heures, langues, langues_pretes, modeles)
select 'remakes_growthjohn', 'Remakes @growthwithjohn2 (Bovary)', l.id, true, 1, array['en'], array['en'], array['growthwithjohn2']
from public.labels l
where l.slug = 'growthjohn_bovary'
on conflict (slug) do nothing;

insert into public.angles_placement (label_id, application_id, texte, statut)
select l.id, a.id,
  'The model''s own app placement (her 5th slide: "i started using an app blocker (brainmaxx)...", "pro tip: use an app blocker like brainmaxx", with a screenshot of that app) BECOMES the Bovary slide, at the same place and in her exact style (lowercase, first person, "i used to...", one underlined word): a step that fits the post''s topic and leads to words (finding the right word, saying what you mean, sounding calm and sure), then "i started learning one new word a day with bovary and now..." or "pro tip: learn one new word a day with bovary", and a real Bovary screenshot in the language in the frame of hers. Name Bovary only on that slide. Nothing of her app (brainmaxx, app blocker), no other app, no price, no link.',
  'actif'
from public.labels l
join public.applications a on a.slug = 'bovary'
where l.slug = 'growthjohn_bovary'
  and not exists (select 1 from public.angles_placement x where x.label_id = l.id and x.application_id = a.id and x.statut = 'actif');

update public.reglages
   set valeur = jsonb_set(valeur, '{garde_fous,meme_famille_jours_labels,growthjohn_bovary}', '6'::jsonb)
 where cle = 'bleo'
   and valeur->'garde_fous' ? 'meme_famille_jours_labels'
   and not (valeur->'garde_fous'->'meme_famille_jours_labels' ? 'growthjohn_bovary');
