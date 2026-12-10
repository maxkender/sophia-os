-- 1044 : podz 63 « Remakes @dailyfitfoodies (Calyra) » et son label `dailyfit_calyra`, lancé par
--   Adrien le 09/12 (« fais en un label 100% podz pour calyra avec un conseil en mode 'tracke tes
--   glucides, j'utilise l'app calyra' : https://www.tiktok.com/@dailyfitfoodies »).
--   Modèle : @dailyfitfoodies (en anglais, 29 diaporamas du 10/03 au 18/04, 21 à 10 k+, 2,8 M pour
--   « Signs of Bloating (not belly fat) »), ses listes sur le ballonnement : 6 slides sur un fond
--   vert menthe nuageux, une couverture au titre en serif noire et une illustration, puis 5 points
--   numérotés « 01 EATING TOO FAST », une phrase et une illustration.
--   IMAGES FINIES, au palier 1 (pods/LANCEMENT.md) : le podz reprend SES slides au pixel près, ses
--   textes retirés sans IA et réécrits dans chaque langue, et ajoute AU MILIEU un point de plus : le
--   conseil Calyra (« track your carbs », « I use the Calyra app »), illustré par la vraie carte
--   calories et macros de l'appli (pods/CALYRA.md). `langues` = la langue source : le déclencheur
--   `pods_palier_entree` ouvre les 7 langues du palier 1 dans la même transaction.
--   Label 100 % podz, Calyra seule, genre femme. Validation automatique 1 h après le dépôt.
--   Le jeton de l'agent est posé à part (empreinte seulement, jamais en clair).
--   Additive, idempotente.
-- ✅ Appliquée le 2026-12-09 (MCP). Vérifié sur la base : le pod remakes_dailyfit au palier 1, 7 langues
--   ouvertes (en, sr, hu, it, pt-BR, ro, el) ; le pilote df-001 déposé le jour même dans les sept.

set lock_timeout = '5s';

insert into public.labels (slug, nom, couleur, genre, application_id)
select 'dailyfit_calyra', 'dailyfit_calyra', '#7FCBA4', 'femme', a.id
from public.applications a
where a.slug = 'calyra'
on conflict (slug) do nothing;

insert into public.label_applications (label_id, application_id)
select l.id, a.id
from public.labels l
join public.applications a on a.slug = 'calyra'
where l.slug = 'dailyfit_calyra'
on conflict (label_id, application_id) do nothing;

insert into public.pods (slug, nom, label_id, auto_validation, auto_validation_heures, langues, langues_pretes, modeles)
select 'remakes_dailyfit', 'Remakes @dailyfitfoodies (Calyra)', l.id, true, 1, array['en'], array['en'], array['dailyfitfoodies']
from public.labels l
where l.slug = 'dailyfit_calyra'
on conflict (slug) do nothing;

update public.reglages
   set valeur = jsonb_set(valeur, '{garde_fous,meme_famille_jours_labels,dailyfit_calyra}', '6'::jsonb)
 where cle = 'bleo'
   and valeur->'garde_fous' ? 'meme_famille_jours_labels'
   and not (valeur->'garde_fous'->'meme_famille_jours_labels' ? 'dailyfit_calyra');
