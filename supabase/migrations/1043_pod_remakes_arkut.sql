-- 1043 : podz 62 « Remakes @arkutstudios (Artura) » et son label `arkut_artura`, lancé par
--   Adrien le 09/12 (« fait un label 100% podz pour artura de ce compte :
--   https://www.tiktok.com/@arkutstudios , ou tu remplaces une des images par un tableau
--   (genre du met) et un texte (learn art with artura or idk) de manière très naturelle »).
--   Modèle : @arkutstudios (en anglais, 37 diaporamas en 7 semaines, tous à 10 k+, 1,6 M pour
--   « goals so big »), ses moodboards d'ambition : 7 à 9 slides, chacune une photo en 4:3 au
--   milieu d'un fond blanc 9:16 (Ferrari, yachts, New York, Federer, des intérieurs vue sur mer),
--   l'accroche sur une carte de citation (« THE ONLY LIMIT IS YOUR MIND ») et la légende courte
--   (« keep your dreams alive »).
--   IMAGES FINIES, au palier 1 (pods/LANCEMENT.md) : le podz reprend SES photos au pixel près,
--   redessine ses cartes de citation dans chaque langue, et remplace UNE de ses photos, au
--   milieu, par un tableau du domaine public du Met avec une phrase naturelle qui cite Artura
--   (le podz la rend lui-même, aucune image générée). `langues` = la langue source : le
--   déclencheur `pods_palier_entree` ouvre les 7 langues du palier 1 dans la même transaction.
--   Label 100 % podz, Artura seule, genre homme. Validation automatique 1 h après le dépôt.
--   Le jeton de l'agent est posé à part (empreinte seulement, jamais en clair).
--   Additive, idempotente.
-- ✅ Appliquée le 2026-12-09 (MCP). Vérifié sur la base : le pod remakes_arkut au palier 1, 7 langues
--   ouvertes (en, sr, hu, it, pt-BR, ro, el) ; le pilote ak-001 déposé le jour même dans les sept.

set lock_timeout = '5s';

insert into public.labels (slug, nom, couleur, genre, application_id)
select 'arkut_artura', 'arkut_artura', '#3A6EA5', 'homme', a.id
from public.applications a
where a.slug = 'artura'
on conflict (slug) do nothing;

insert into public.label_applications (label_id, application_id)
select l.id, a.id
from public.labels l
join public.applications a on a.slug = 'artura'
where l.slug = 'arkut_artura'
on conflict (label_id, application_id) do nothing;

insert into public.pods (slug, nom, label_id, auto_validation, auto_validation_heures, langues, langues_pretes, modeles)
select 'remakes_arkut', 'Remakes @arkutstudios (Artura)', l.id, true, 1, array['en'], array['en'], array['arkutstudios']
from public.labels l
where l.slug = 'arkut_artura'
on conflict (slug) do nothing;

update public.reglages
   set valeur = jsonb_set(valeur, '{garde_fous,meme_famille_jours_labels,arkut_artura}', '6'::jsonb)
 where cle = 'bleo'
   and valeur->'garde_fous' ? 'meme_famille_jours_labels'
   and not (valeur->'garde_fous'->'meme_famille_jours_labels' ? 'arkut_artura');
