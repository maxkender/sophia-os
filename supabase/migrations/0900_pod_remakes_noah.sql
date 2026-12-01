-- 0900 : podz 41 « Remakes @noah.growth (Sophia) » et son label `noah_sophia`,
--   lancé par Adrien le 01/12 (« fais pour sophia 100% podz :
--   https://www.tiktok.com/@noah.growth »).
--   Modèle : @noah.growth (en anglais, 2 k abonnés), des diaporamas de
--   développement personnel pour hommes sur fond blanc en TikTok Sans
--   (« 10/10 habits of a dangerous man (realist edition) » 50,3 k vues,
--   « 6 things you should've figured out before you turn 25 » 28,7 k,
--   « 10/10 ways to unrot your brain » 25,6 k), son moine dessiné en
--   couverture, une appli d'apprentissage (Wondering) sur sa dernière slide.
--   Le podz refait SES posts, sans IA : ses slides au pixel près, ses textes
--   effacés et réécrits dans la langue du compte, ses images de célébrités ou
--   de marques remplacées, sa slide Wondering devenue la slide Sophia (les
--   vraies captures de l'appli, traduites).
-- Label dédié, 100 % podz, qui sert Sophia SEULE (label_applications et
-- labels.application_id). Genre homme.
-- PALIER 1 dès la création (0875) : le déclencheur `pods_palier_entree` le met
-- au palier 1 et ouvre 7 langues : l'anglais (sa langue), puis les plus
-- recrutées sur 28 jours.
-- BLEO : même écart « même famille » que les autres labels 100 % podz (6 jours).
-- Validation automatique 1 h après le dépôt (0881).
-- Le jeton de l'agent est posé à part (empreinte seulement, jamais en clair).
-- ✅ Appliquée le 2026-12-01 (MCP). Additive, idempotente.

set lock_timeout = '5s';

insert into public.labels (slug, nom, couleur, genre, application_id)
select 'noah_sophia', 'noah_sophia', '#1C1C1C', 'homme', a.id
from public.applications a
where a.slug = 'sophia'
on conflict (slug) do nothing;

insert into public.label_applications (label_id, application_id)
select l.id, a.id
from public.labels l
join public.applications a on a.slug = 'sophia'
where l.slug = 'noah_sophia'
on conflict (label_id, application_id) do nothing;

insert into public.pods (slug, nom, label_id, auto_validation, auto_validation_heures, langues, langues_pretes)
select 'remakes_noah', 'Remakes @noah.growth (Sophia)', l.id, true, 1, array['en'], array['en']
from public.labels l
where l.slug = 'noah_sophia'
on conflict (slug) do nothing;

-- Les 7 langues ouvertes par le déclencheur (en, hu, sr, it, ro, pt-BR, tr le
-- 01/12), prêtes (nh-001 traduit dans les sept).
update public.pods
   set langues_pretes = array['en', 'hu', 'sr', 'it', 'ro', 'pt-BR', 'tr']
 where slug = 'remakes_noah'
   and langues_pretes = array['en'];

update public.reglages
   set valeur = jsonb_set(valeur, '{garde_fous,meme_famille_jours_labels,noah_sophia}', '6'::jsonb)
 where cle = 'bleo'
   and valeur->'garde_fous' ? 'meme_famille_jours_labels'
   and not (valeur->'garde_fous'->'meme_famille_jours_labels' ? 'noah_sophia');
