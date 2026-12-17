-- 1116 : podz 70 « Remakes @awoogaworld (Calyra) » et son label `awooga_calyra`, lancé par Adrien le
--   16/12 (« crée un label 100% podz pour calyra de ca : @awoogaworld, tu remplaceras dépuff par calyra »).
--   Modèle : @awoogaworld (en anglais, 266,7 k abonnés, glow-up pour hommes : 71 diaporamas sur ses
--   80 derniers posts, médiane 10,5 k vues ; 10,4 M et 9,7 M pour ses grilles de filtres « Use these
--   filters for a glow up », 5,5 M « Mens glow up tips », 3,5 M « good habits = having a glow up »).
--   Ses posts portent une pub d'appli (Depuff AI, LooksLab, Looksmax AI…) au milieu : elle DEVIENT LA
--   slide (ou la case) Calyra, à la même place, dans son style (« JUNK FOOD = » / « CALYRA = »), « link
--   in bio » effacé (pods/CALYRA.md).
--   IMAGES FINIES, au palier 1 (pods/LANCEMENT.md) : le podz reprend SES slides au pixel près, ses
--   textes retirés sans IA et réécrits dans chaque langue. `langues` = la langue source : le
--   déclencheur `pods_palier_entree` ouvre les 7 langues du palier 1 dans la même transaction.
--   Label 100 % podz, Calyra seule, genre homme. Validation automatique 1 h après le dépôt.
--   Le jeton de l'agent est posé à part (empreinte seulement, jamais en clair).
--   Additive, idempotente.
-- ✅ Appliquée le 2026-12-16 (MCP). Vérifié sur la base : le pod remakes_awoogaworld au palier 1, 7 langues
--   ouvertes (en, tr, hu, pt-BR, sr, it, pl), le label servi à Calyra, son angle de placement actif ; @awoogaworld
--   relevé par podz_modele (571 posts, 534 prouvés).

set lock_timeout = '5s';

insert into public.labels (slug, nom, couleur, genre, application_id)
select 'awooga_calyra', 'awooga_calyra', '#7FB3D5', 'homme', a.id
from public.applications a
where a.slug = 'calyra'
on conflict (slug) do nothing;

insert into public.label_applications (label_id, application_id)
select l.id, a.id
from public.labels l
join public.applications a on a.slug = 'calyra'
where l.slug = 'awooga_calyra'
on conflict (label_id, application_id) do nothing;

insert into public.pods (slug, nom, label_id, auto_validation, auto_validation_heures, langues, langues_pretes, modeles)
select 'remakes_awoogaworld', 'Remakes @awoogaworld (Calyra)', l.id, true, 1, array['en'], array['en'], array['awoogaworld']
from public.labels l
where l.slug = 'awooga_calyra'
on conflict (slug) do nothing;

insert into public.angles_placement (label_id, application_id, texte, statut)
select l.id, a.id,
  'The model''s own app ad (Depuff AI, LooksLab, Looksmax AI: one panel or one slide in the middle of the post) BECOMES the Calyra panel, at the same place and in his style: his bold caps title ("CALYRA APP"), a short line ("TO TRACK YOUR PROTEIN"), a black card like his filter cards with the Calyra logo, then his "=" and his lean face. The message, first person or plain: junk food = puffy face; tracking your protein and calories with the Calyra app (a photo of your plate, it estimates the calories and macros) = a defined face. "Link in bio" erased. Name Calyra only there, with the word for "app" in the language. Estimates, never exact; no guaranteed result, nothing medical, no extreme diet, no download, no link, no price, no other app named.',
  'actif'
from public.labels l
join public.applications a on a.slug = 'calyra'
where l.slug = 'awooga_calyra'
  and not exists (select 1 from public.angles_placement x where x.label_id = l.id and x.application_id = a.id and x.statut = 'actif');

update public.reglages
   set valeur = jsonb_set(valeur, '{garde_fous,meme_famille_jours_labels,awooga_calyra}', '6'::jsonb)
 where cle = 'bleo'
   and valeur->'garde_fous' ? 'meme_famille_jours_labels'
   and not (valeur->'garde_fous'->'meme_famille_jours_labels' ? 'awooga_calyra');
