-- 1076 : podz 64 « Remakes @muscusansmatos (Calyra) » et son label `male_exercices`, lancé par
--   Adrien le 10/12 (« crée un label 100% podz pour calyra 'male_exercices' avec ce compte :
--   https://www.tiktok.com/@muscusansmatos . go »).
--   Modèle : @muscusansmatos (en français, 114,7 k abonnés, 49 posts, 3,1 M pour son défi pompes de
--   30 jours, 2,1 M et 1,9 M pour ses séances maison du haut du corps), ses séances de musculation au
--   poids du corps : un athlète dessiné sans visage, un exercice par slide (« POMPES » / « 3 x 10 »),
--   des capitales condensées noires, corail et vertes, sur fond crème ou une chambre ; la dernière
--   slide « ABONNE-TOI POUR PLUS DE SÉANCES ».
--   IMAGES FINIES, au palier 1 (pods/LANCEMENT.md) : le podz reprend SES slides au pixel près, ses
--   textes retirés sans IA et réécrits dans chaque langue, et ajoute AU MILIEU une slide de plus : le
--   conseil Calyra (suivre ses protéines, « j'utilise l'appli Calyra »), avec la vraie carte calories
--   et macros de l'appli (pods/CALYRA.md). `langues` = la langue source : le déclencheur
--   `pods_palier_entree` ouvre les 7 langues du palier 1 dans la même transaction.
--   Label 100 % podz, Calyra seule, genre homme. Validation automatique 1 h après le dépôt.
--   Le jeton de l'agent est posé à part (empreinte seulement, jamais en clair).
--   Additive, idempotente.
-- ✅ Appliquée le 2026-12-10 (MCP). Vérifié sur la base : le pod remakes_muscusansmatos au palier 1, 7 langues
--   ouvertes (fr, en, sr, hu, it, pt-BR, el) ; le pilote ms-001 déposé le jour même dans les sept.

set lock_timeout = '5s';

insert into public.labels (slug, nom, couleur, genre, application_id)
select 'male_exercices', 'male_exercices', '#E8674F', 'homme', a.id
from public.applications a
where a.slug = 'calyra'
on conflict (slug) do nothing;

insert into public.label_applications (label_id, application_id)
select l.id, a.id
from public.labels l
join public.applications a on a.slug = 'calyra'
where l.slug = 'male_exercices'
on conflict (label_id, application_id) do nothing;

insert into public.pods (slug, nom, label_id, auto_validation, auto_validation_heures, langues, langues_pretes, modeles)
select 'remakes_muscusansmatos', 'Remakes @muscusansmatos (Calyra)', l.id, true, 1, array['fr'], array['fr'], array['muscusansmatos']
from public.labels l
where l.slug = 'male_exercices'
on conflict (slug) do nothing;

update public.reglages
   set valeur = jsonb_set(valeur, '{garde_fous,meme_famille_jours_labels,male_exercices}', '6'::jsonb)
 where cle = 'bleo'
   and valeur->'garde_fous' ? 'meme_famille_jours_labels'
   and not (valeur->'garde_fous'->'meme_famille_jours_labels' ? 'male_exercices');
