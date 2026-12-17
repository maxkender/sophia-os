-- 1113 : podz 69 « Remakes @ririlvrx (Calyra) » et son label `riri_calyra`, lancé par Adrien le
--   16/12 (« fais en un label 100% podz pour calyra : https://www.tiktok.com/@ririlvrx »).
--   Modèle : @ririlvrx (en anglais, 50,5 k abonnés, 89 diaporamas sur ses 94 derniers posts,
--   médiane 23,4 k vues, 6,5 M pour « Want to glow up? » (les cheveux), 1,2 M pour la peau,
--   411 k pour « Want to gain weight healthy? i got you !! » (ses smoothies)) : des diaporamas
--   glow-up en 9:16 sur fond blanc, ses titres en serif gras, sa check-list noire (« Hair, Body,
--   Skincare… ») qui se coche au fil du post, des collages de produits, des listes d'aliments.
--   IMAGES FINIES, au palier 1 (pods/LANCEMENT.md) : le podz reprend SES slides au pixel près, ses
--   textes retirés sans IA et réécrits dans chaque langue, et ajoute AU MILIEU une slide Calyra dans
--   son style (« le glow-up commence dans l'assiette : je suis mes protéines avec l'appli Calyra »),
--   une vraie photo de repas de la banque et la vraie carte de l'appli (pods/CALYRA.md). `langues` =
--   la langue source : le déclencheur `pods_palier_entree` ouvre les 7 langues du palier 1 dans la
--   même transaction.
--   Label 100 % podz, Calyra seule, genre femme. Validation automatique 1 h après le dépôt.
--   Le jeton de l'agent est posé à part (empreinte seulement, jamais en clair).
--   Additive, idempotente.
-- ✅ Appliquée le 2026-12-16 (MCP). Vérifié sur la base : le pod remakes_ririlvrx au palier 1, 7 langues
--   ouvertes (en, hu, tr, sr, pt-BR, it, pl), le label servi à Calyra, son angle de placement actif ; @ririlvrx
--   relevé par podz_modele (94 posts, 89 prouvés).

set lock_timeout = '5s';

insert into public.labels (slug, nom, couleur, genre, application_id)
select 'riri_calyra', 'riri_calyra', '#E8A0B4', 'femme', a.id
from public.applications a
where a.slug = 'calyra'
on conflict (slug) do nothing;

insert into public.label_applications (label_id, application_id)
select l.id, a.id
from public.labels l
join public.applications a on a.slug = 'calyra'
where l.slug = 'riri_calyra'
on conflict (label_id, application_id) do nothing;

insert into public.pods (slug, nom, label_id, auto_validation, auto_validation_heures, langues, langues_pretes, modeles)
select 'remakes_ririlvrx', 'Remakes @ririlvrx (Calyra)', l.id, true, 1, array['en'], array['en'], array['ririlvrx']
from public.labels l
where l.slug = 'riri_calyra'
on conflict (slug) do nothing;

insert into public.angles_placement (label_id, application_id, texte, statut)
select l.id, a.id,
  'ONE Calyra slide in the middle of the glow-up post, in the model''s own style: white background, the bold serif title ("Glow up from the inside"), a real meal photo from the OS bank, and the real Calyra card (calories and macros), translated labels. The message, first person, short: the glow up starts on your plate; "i track my protein with the Calyra app: i take a photo of my plate and it estimates the calories and macros". Name Calyra only there, with the word for "app" in the language. Estimates, never exact; no guaranteed result, nothing medical, no extreme diet, no download, no link, no price, no other app named.',
  'actif'
from public.labels l
join public.applications a on a.slug = 'calyra'
where l.slug = 'riri_calyra'
  and not exists (select 1 from public.angles_placement x where x.label_id = l.id and x.application_id = a.id and x.statut = 'actif');

update public.reglages
   set valeur = jsonb_set(valeur, '{garde_fous,meme_famille_jours_labels,riri_calyra}', '6'::jsonb)
 where cle = 'bleo'
   and valeur->'garde_fous' ? 'meme_famille_jours_labels'
   and not (valeur->'garde_fous'->'meme_famille_jours_labels' ? 'riri_calyra');
