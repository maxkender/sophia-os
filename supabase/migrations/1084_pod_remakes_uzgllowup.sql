-- 1084 : podz 67 « Remakes @uz.gllowup (Calyra) » et son label `uzglow_calyra`, lancé par
--   Adrien le 11/12 (« fais en un label 100% podz pour calyra : https://www.tiktok.com/@uz.gllowup
--   genre "track your macros" »).
--   Modèle : @uz.gllowup (en turc, 18,2 k abonnés, médiane 5,8 k vues sur 30 jours, 31,5 k pour
--   « Bağırsak - cilt ekseni », 18,1 k et 11,1 k pour ses autres axes peau-nutrition-hormones), ses
--   collages glow-up sur fond blanc : des photos et des objets détourés, chacun avec sa légende en
--   Archivo gras italique, un grand titre en capitales (« KORTİZOL ALMAK », « PROTEİN ALMAK »).
--   IMAGES FINIES, au palier 1 (pods/LANCEMENT.md) : le podz reprend SES slides au pixel près, ses
--   textes retirés sans IA et réécrits dans chaque langue, et ajoute AU MILIEU une slide de plus : le
--   conseil Calyra (« suis tes macros », « j'utilise l'appli Calyra »), avec la vraie carte calories
--   et macros de l'appli (pods/CALYRA.md). `langues` = la langue source : le déclencheur
--   `pods_palier_entree` ouvre les 7 langues du palier 1 dans la même transaction.
--   Label 100 % podz, Calyra seule, genre femme. Validation automatique 1 h après le dépôt.
--   Le jeton de l'agent est posé à part (empreinte seulement, jamais en clair).
--   Additive, idempotente.
-- ✅ Appliquée le 2026-12-11 (MCP). Vérifié sur la base : le pod remakes_uzgllowup au palier 1, 7 langues
--   ouvertes (tr, en, hu, sr, it, pl, pt-BR), le label servi à Calyra ; @uz.gllowup relevé par podz_modele.

set lock_timeout = '5s';

insert into public.labels (slug, nom, couleur, genre, application_id)
select 'uzglow_calyra', 'uzglow_calyra', '#C9A27E', 'femme', a.id
from public.applications a
where a.slug = 'calyra'
on conflict (slug) do nothing;

insert into public.label_applications (label_id, application_id)
select l.id, a.id
from public.labels l
join public.applications a on a.slug = 'calyra'
where l.slug = 'uzglow_calyra'
on conflict (label_id, application_id) do nothing;

insert into public.pods (slug, nom, label_id, auto_validation, auto_validation_heures, langues, langues_pretes, modeles)
select 'remakes_uzgllowup', 'Remakes @uz.gllowup (Calyra)', l.id, true, 1, array['tr'], array['tr'], array['uz.gllowup']
from public.labels l
where l.slug = 'uzglow_calyra'
on conflict (slug) do nothing;

update public.reglages
   set valeur = jsonb_set(valeur, '{garde_fous,meme_famille_jours_labels,uzglow_calyra}', '6'::jsonb)
 where cle = 'bleo'
   and valeur->'garde_fous' ? 'meme_famille_jours_labels'
   and not (valeur->'garde_fous'->'meme_famille_jours_labels' ? 'uzglow_calyra');
