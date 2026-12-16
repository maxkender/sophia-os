-- 1108 : podz 68 « Remakes @typisktadhd (Artura) » et son label `typiskt_art`, lancé par Adrien le
--   15/12 (« fais en un label 100% podz pour artura avec placement en mode 'learning about art helped
--   me reduce my anxiety" : @typisktadhd »).
--   Modèle : @typisktadhd (« Typiskt ADHD », en suédois, 8,8 k abonnés, 95 diaporamas sur ses 100
--   derniers posts, médiane 25,5 k vues, 383 k pour « 5 småsaker som känns stora med ADHD », 357 k
--   et 272 k pour « 5 tecken på att du har ADHD », 319 k, 313 k, 302 k…) : des listes Canva sur
--   l'ADHD, une couverture bleu clair (titre, « ADHD » manuscrit, un personnage dessiné), un point
--   par slide sur fond beige uni (texte blanc en Bree Serif au-dessus d'un personnage), et une
--   dernière slide bleue à lui (« Om du vill veta mer… », son site ou son e-book).
--   IMAGES FINIES, au palier 1 (pods/LANCEMENT.md) : le podz reprend SES slides au pixel près, ses
--   textes effacés sans IA (fonds unis) et réécrits dans chaque langue ; sa dernière slide de pub
--   devient la slide ARTURA, à la même place et dans son style (« apprendre l'art m'a aidé·e à
--   réduire mon anxiété », le logo d'Artura). `langues` = la langue source : le déclencheur
--   `pods_palier_entree` ouvre les 7 langues du palier 1 dans la même transaction.
--   Label 100 % podz, Artura seule, genre femme. Validation automatique 1 h après le dépôt.
--   Le jeton de l'agent est posé à part (empreinte seulement, jamais en clair).
--   Additive, idempotente.
-- ✅ Appliquée le 2026-12-15 (MCP). Vérifié sur la base : le pod remakes_typisktadhd au palier 1, 7 langues
--   ouvertes (sv, en, hu, tr, sr, it, pt-BR), le label servi à Artura, son angle de placement actif ; @typisktadhd
--   relevé par podz_modele (122 posts, 115 prouvés).

set lock_timeout = '5s';

insert into public.labels (slug, nom, couleur, genre, application_id)
select 'typiskt_art', 'typiskt_art', '#7FA7C9', 'femme', a.id
from public.applications a
where a.slug = 'artura'
on conflict (slug) do nothing;

insert into public.label_applications (label_id, application_id)
select l.id, a.id
from public.labels l
join public.applications a on a.slug = 'artura'
where l.slug = 'typiskt_art'
on conflict (label_id, application_id) do nothing;

insert into public.pods (slug, nom, label_id, auto_validation, auto_validation_heures, langues, langues_pretes, modeles)
select 'remakes_typisktadhd', 'Remakes @typisktadhd (Artura)', l.id, true, 1, array['sv'], array['sv'], array['typisktadhd']
from public.labels l
where l.slug = 'typiskt_art'
on conflict (slug) do nothing;

insert into public.angles_placement (label_id, application_id, texte, statut)
select l.id, a.id,
  'The Artura slide REPLACES the model''s last slide (the blue ad slide: "Om du vill veta mer", a website or e-book), at the same place and in the same style: its blue background, an underlined white title, white text, the little cartoon character copied from that slide, and the Artura logo instead of the book. The message, in first person, short and honest: "learning about art helped me reduce my anxiety" (the ADHD list itself stays the model''s). Title like "What helped me", then: "learning about art helped me reduce my anxiety. i use the Artura app: one painting and its story a day, a few minutes, and my head calms down." Name Artura only there, with the word for "app" in the language. A testimony, never a promise or a treatment: no cure, no therapy, no doctor, no study, no download, no link, no price, no other app named.',
  'actif'
from public.labels l
join public.applications a on a.slug = 'artura'
where l.slug = 'typiskt_art'
  and not exists (select 1 from public.angles_placement x where x.label_id = l.id and x.application_id = a.id and x.statut = 'actif');

update public.reglages
   set valeur = jsonb_set(valeur, '{garde_fous,meme_famille_jours_labels,typiskt_art}', '6'::jsonb)
 where cle = 'bleo'
   and valeur->'garde_fous' ? 'meme_famille_jours_labels'
   and not (valeur->'garde_fous'->'meme_famille_jours_labels' ? 'typiskt_art');
