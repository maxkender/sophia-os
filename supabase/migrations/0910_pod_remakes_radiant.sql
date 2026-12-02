-- 0910 : podz 51 « Remakes @radiantnova7 (Calyra) » et son label
--   `radiant_calyra`, lancé par Adrien le 01/12 (« label 100% podz calyra à
--   faire sur ce compte (rajouter une page sur calyra à la fin) :
--   https://www.tiktok.com/@radiantnova7 »).
--   Modèle : @radiantnova7 (en anglais, 5,1 k abonnés, « Healthy meals
--   ideas »), des diaporamas « healthy meals ideas » : une couverture en
--   trois photos (tapis de course, ventre plat, plateau de fruits), puis un
--   repas par slide sur fond blanc (« Breakfast », « Lunch », « Snack »,
--   « Dinner ») : la photo du plat, son nom en gras, une phrase, et ses
--   ingrédients en vignettes légendées (193,2 k vues pour le plus vu).
--   Le podz refait SES posts, sans IA : ses slides au pixel près, ses textes
--   effacés et réécrits dans la langue du compte, et une page Calyra AJOUTÉE
--   À LA FIN de chaque post, dans son style (demande d'Adrien : exception à
--   pods/CALYRA.md « ni la dernière »).
-- Label dédié, 100 % podz, qui sert Calyra SEULE (label_applications et
-- labels.application_id). Genre femme.
-- PALIER 1 dès la création (0875) : le déclencheur `pods_palier_entree` le met
-- au palier 1 et ouvre 7 langues : l'anglais (sa langue), puis les plus
-- recrutées sur 28 jours.
-- BLEO : même écart « même famille » que les autres labels 100 % podz (6 jours).
-- Validation automatique 1 h après le dépôt (0881).
-- Le jeton de l'agent est posé à part (empreinte seulement, jamais en clair).
-- ✅ Appliquée le 2026-12-01 (MCP). Additive, idempotente.

set lock_timeout = '5s';

insert into public.labels (slug, nom, couleur, genre, application_id)
select 'radiant_calyra', 'radiant_calyra', '#8FB996', 'femme', a.id
from public.applications a
where a.slug = 'calyra'
on conflict (slug) do nothing;

insert into public.label_applications (label_id, application_id)
select l.id, a.id
from public.labels l
join public.applications a on a.slug = 'calyra'
where l.slug = 'radiant_calyra'
on conflict (label_id, application_id) do nothing;

insert into public.pods (slug, nom, label_id, auto_validation, auto_validation_heures, langues, langues_pretes)
select 'remakes_radiant', 'Remakes @radiantnova7 (Calyra)', l.id, true, 1, array['en'], array['en']
from public.labels l
where l.slug = 'radiant_calyra'
on conflict (slug) do nothing;

-- Les 7 langues ouvertes par le déclencheur (en, hu, sr, it, ro, pt-BR, tr le
-- 01/12), prêtes (rn-001 traduit dans les sept).
update public.pods
   set langues_pretes = array['en', 'hu', 'sr', 'it', 'ro', 'pt-BR', 'tr']
 where slug = 'remakes_radiant'
   and langues_pretes = array['en'];

update public.reglages
   set valeur = jsonb_set(valeur, '{garde_fous,meme_famille_jours_labels,radiant_calyra}', '6'::jsonb)
 where cle = 'bleo'
   and valeur->'garde_fous' ? 'meme_famille_jours_labels'
   and not (valeur->'garde_fous'->'meme_famille_jours_labels' ? 'radiant_calyra');
