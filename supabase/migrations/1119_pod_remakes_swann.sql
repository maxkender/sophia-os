-- 1119 : le podz 73 « Remakes @swannapp (Bovary) », label 100 % podz
-- swann_bovary, Bovary seule, sans genre (demande d'Adrien du 17/12).
--
-- @swannapp (français, ~5 600 abonnés, que des diaporamas depuis fin
-- octobre, 380 k pour le meilleur) : des listes de mots soutenus posées sur
-- des gravures et des tableaux du domaine public assombris en sépia (Boilly,
-- Daumier, Hogarth…) : « Seuls les gens cultivés connaissent ces 5 mots » (le
-- mot sur un bandeau bleu, sa nature, sa définition surlignée, une citation
-- d'exemple), « 5 façons de dire … sans être vulgaire » ; sa marque (un cygne,
-- « Swann ») en haut à droite, et souvent en DERNIÈRE slide SA pub pour son
-- appli (Swann), concurrente directe de Bovary.
--
-- Le remake (sans IA) refait SA mise en page au pixel sur des œuvres du
-- domaine public du Met (Open Access, CC0), avec dans chaque langue des mots
-- soutenus DE la langue. SA slide de pub devient LA slide Bovary : EXACTEMENT
-- son texte (« Tu veux connaître plus de mots comme ceux-là ? », « Télécharge
-- Swann », « Swann, c'est l'app qui t'apprend… »), Swann devenu Bovary, le
-- logo de Bovary, le badge App Store dans la langue (Bovary n'est pas sur
-- Google Play : son second badge n'est pas repris). Sa marque devient celle
-- de Bovary.
--
-- ✅ Appliquée le 2026-12-17 (MCP), puis podz_modele('remakes_swann', 'swannapp', 'ajouter').
--
-- Retour arrière :
--   delete from public.pods where slug = 'remakes_swann';
--   delete from public.angles_placement where label_id = (select id from public.labels where slug = 'swann_bovary');
--   delete from public.label_applications where label_id = (select id from public.labels where slug = 'swann_bovary');
--   delete from public.labels where slug = 'swann_bovary';

set lock_timeout = '5s';

insert into public.labels (slug, nom, couleur, genre, application_id)
select 'swann_bovary', 'swann_bovary', '#2B4C8C', null, a.id
from public.applications a
where a.slug = 'bovary'
on conflict (slug) do nothing;

insert into public.label_applications (label_id, application_id)
select l.id, a.id
from public.labels l
join public.applications a on a.slug = 'bovary'
where l.slug = 'swann_bovary'
on conflict (label_id, application_id) do nothing;

insert into public.pods (slug, nom, label_id, auto_validation, auto_validation_heures, langues, langues_pretes, modeles)
select 'remakes_swann', 'Remakes @swannapp (Bovary)', l.id, true, 1, array['en'], array['en'], array['swannapp']
from public.labels l
where l.slug = 'swann_bovary'
on conflict (slug) do nothing;

insert into public.angles_placement (label_id, application_id, texte, statut)
select l.id, a.id,
  'The model''s own app ad slide (Swann, the LAST slide) BECOMES the Bovary slide, at the same place and in her style (her blue gradient, her serif title, her cream button): EXACTLY her wording ("Want to know more words like these?", "Download Bovary", "Bovary is the app that teaches you words and quotes as cards to collect"), with Bovary in place of Swann, the Bovary logo, and an App Store badge in the language (no Google Play). Her brand mark top right of the other slides is the Bovary icon and name (an image, not text). Name Bovary in the text only on that slide. No other app named, no price, no link.',
  'actif'
from public.labels l
join public.applications a on a.slug = 'bovary'
where l.slug = 'swann_bovary'
  and not exists (select 1 from public.angles_placement x where x.label_id = l.id and x.application_id = a.id and x.statut = 'actif');

update public.reglages
   set valeur = jsonb_set(valeur, '{garde_fous,meme_famille_jours_labels,swann_bovary}', '6'::jsonb)
 where cle = 'bleo'
   and valeur->'garde_fous' ? 'meme_famille_jours_labels'
   and not (valeur->'garde_fous'->'meme_famille_jours_labels' ? 'swann_bovary');
