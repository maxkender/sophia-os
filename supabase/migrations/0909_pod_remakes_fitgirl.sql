-- 0909 : podz 50 « Remakes @fitgirlglowup (Calyra) » et son label
--   `fitgirl_calyra`, lancé par Adrien le 01/12 (« label 100% podz à faire sur
--   calyra aussi : https://www.tiktok.com/@fitgirlglowup »).
--   Modèle : @fitgirlglowup (en anglais, 25,1 k abonnés, « Daily motivation
--   for girlies, strong is the new pretty »), des infographies de musculation
--   pour filles en diaporamas illustrés (« How to grow your glutes properly »,
--   1,1 M de vues ; plannings à la semaine, listes d'exercices) avec une slide
--   d'appli de suivi d'entraînement vers la fin. Le podz refait ses
--   diaporamas, sans IA : ses slides au pixel près, ses textes effacés sur son
--   fond uni et réécrits dans la langue du compte, sa slide d'appli devenue la
--   slide Calyra (la vraie capture de l'appli, libellés traduits ; « ce qui a
--   vraiment tout changé pour moi : noter mes assiettes dans l'appli Calyra »),
--   ni la couverture ni la dernière.
-- Label dédié, 100 % podz, qui sert Calyra SEULE (label_applications et
-- labels.application_id). Genre femme (son public : des filles qui font de la
-- musculation).
-- PALIER 1 dès la création (0875) : le déclencheur `pods_palier_entree` le met
-- au palier 1 et ouvre 7 langues : l'anglais (sa langue), puis les plus
-- recrutées sur 28 jours.
-- BLEO : même écart « même famille » que les autres labels 100 % podz (6 jours).
-- Validation automatique 1 h après le dépôt (0881).
-- Le jeton de l'agent est posé à part (empreinte seulement, jamais en clair).
-- ✅ Appliquée le 2026-12-01 (MCP). Additive, idempotente.

set lock_timeout = '5s';

insert into public.labels (slug, nom, couleur, genre, application_id)
select 'fitgirl_calyra', 'fitgirl_calyra', '#B48AE0', 'femme', a.id
from public.applications a
where a.slug = 'calyra'
on conflict (slug) do nothing;

insert into public.label_applications (label_id, application_id)
select l.id, a.id
from public.labels l
join public.applications a on a.slug = 'calyra'
where l.slug = 'fitgirl_calyra'
on conflict (label_id, application_id) do nothing;

insert into public.pods (slug, nom, label_id, auto_validation, auto_validation_heures, langues, langues_pretes)
select 'remakes_fitgirl', 'Remakes @fitgirlglowup (Calyra)', l.id, true, 1, array['en'], array['en']
from public.labels l
where l.slug = 'fitgirl_calyra'
on conflict (slug) do nothing;

-- Les 7 langues ouvertes par le déclencheur (en, hu, sr, it, ro, pt-BR, tr le
-- 01/12), prêtes (fg-001 traduit dans les sept).
update public.pods
   set langues_pretes = array['en', 'hu', 'sr', 'it', 'ro', 'pt-BR', 'tr']
 where slug = 'remakes_fitgirl'
   and langues_pretes = array['en'];

update public.reglages
   set valeur = jsonb_set(valeur, '{garde_fous,meme_famille_jours_labels,fitgirl_calyra}', '6'::jsonb)
 where cle = 'bleo'
   and valeur->'garde_fous' ? 'meme_famille_jours_labels'
   and not (valeur->'garde_fous'->'meme_famille_jours_labels' ? 'fitgirl_calyra');
