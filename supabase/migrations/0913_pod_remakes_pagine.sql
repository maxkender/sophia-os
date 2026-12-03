-- 0913 : podz 54 « Remakes @pagine.disciplina (Sophia) » et son label
--   `pagine_sophia`, lancé par Adrien le 02/12 (« fais en un label 100% podz
--   pour sophia : https://www.tiktok.com/@pagine.disciplina »).
--   Modèle : @pagine.disciplina (en italien, 17,4 k abonnés), des diaporamas
--   de discipline et de développement personnel pour femmes, en texte seul :
--   une page de papier gris (ou froissé), son texte en Times noir, un titre en
--   gras puis des paragraphes courts. Ses tubes : « 3 anni in una casa di
--   riposo… » (168 k vues), « 11 missioni da fare con la tua migliore amica
--   prima dei 30 anni » (139,3 k), « 27 regole sui soldi » (95,5 k). Elle place
--   une appli de réveil (BedOut) en 2e ou 3e slide, avec son icône.
--   Le podz refait SES posts, sans IA : son papier au pixel près, ses textes
--   effacés (le grain de son papier recopié de ses zones sans texte) et
--   réécrits dans la langue du compte ; sa slide d'appli devient la slide
--   Sophia (une phrase vraie et le logo, jamais une capture).
-- Label dédié, 100 % podz, qui sert Sophia SEULE (label_applications et
-- labels.application_id). Genre femme.
-- PALIER 1 dès la création (0875) : le déclencheur `pods_palier_entree` le met
-- au palier 1 et ouvre 7 langues : l'italien (sa langue), puis les plus
-- recrutées sur 28 jours.
-- BLEO : même écart « même famille » que les autres labels 100 % podz (6 jours).
-- Validation automatique 1 h après le dépôt (0881).
-- Le jeton de l'agent est posé à part (empreinte seulement, jamais en clair).
-- ✅ Appliquée le 2026-12-02 (MCP). Additive, idempotente.

set lock_timeout = '5s';

insert into public.labels (slug, nom, couleur, genre, application_id)
select 'pagine_sophia', 'pagine_sophia', '#A9A7A1', 'femme', a.id
from public.applications a
where a.slug = 'sophia'
on conflict (slug) do nothing;

insert into public.label_applications (label_id, application_id)
select l.id, a.id
from public.labels l
join public.applications a on a.slug = 'sophia'
where l.slug = 'pagine_sophia'
on conflict (label_id, application_id) do nothing;

insert into public.pods (slug, nom, label_id, auto_validation, auto_validation_heures, langues, langues_pretes)
select 'remakes_pagine', 'Remakes @pagine.disciplina (Sophia)', l.id, true, 1, array['it'], array['it']
from public.labels l
where l.slug = 'pagine_sophia'
on conflict (slug) do nothing;

update public.reglages
   set valeur = jsonb_set(valeur, '{garde_fous,meme_famille_jours_labels,pagine_sophia}', '6'::jsonb)
 where cle = 'bleo'
   and valeur->'garde_fous' ? 'meme_famille_jours_labels'
   and not (valeur->'garde_fous'->'meme_famille_jours_labels' ? 'pagine_sophia');

-- Le déclencheur pods_palier_entree a ouvert les 7 langues du palier 1 (it, en, hu,
-- sr, pt-BR, ro, tr) ; pg-001 est traduit à la main dans les sept : elles sont prêtes
-- (appliqué le 02/12 après le rendu).
update public.pods
   set langues_pretes = array['it','en','hu','sr','pt-BR','ro','tr']
 where slug = 'remakes_pagine'
   and langues_pretes = array['it'];
