-- 0902 : podz 43 « Remakes @theyesmethod (Calyra) » et son label `yes_calyra`,
--   lancé par Adrien le 01/12 (« fais label 100% podz pour calyra sur ce
--   compte : https://www.tiktok.com/@theyesmethod »).
--   Modèle : @theyesmethod (en anglais, 137,7 k abonnés), une méthode
--   minceur britannique avec son appli : des listes de snacks de supermarché
--   sous 100 kcal (350,8 k vues, des marques partout : pas pour nous) et des
--   listes de repas (« 5 low-calorie dinners for colder, darker nights »,
--   « 5 low-calorie breakfasts… ») : de vraies photos de plats, le nom du plat
--   et ses calories dans des pastilles roses, sa méthode sur la dernière slide.
--   Le podz refait ses listes de repas, sans IA : ses photos au pixel près,
--   ses pastilles réécrites dans la langue du compte, sa slide de méthode
--   devenue la slide Calyra (la carte calories et macros de l'appli, libellés
--   traduits, et son logo), au milieu du post.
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
select 'yes_calyra', 'yes_calyra', '#F7B2C8', 'femme', a.id
from public.applications a
where a.slug = 'calyra'
on conflict (slug) do nothing;

insert into public.label_applications (label_id, application_id)
select l.id, a.id
from public.labels l
join public.applications a on a.slug = 'calyra'
where l.slug = 'yes_calyra'
on conflict (label_id, application_id) do nothing;

insert into public.pods (slug, nom, label_id, auto_validation, auto_validation_heures, langues, langues_pretes)
select 'remakes_yesmethod', 'Remakes @theyesmethod (Calyra)', l.id, true, 1, array['en'], array['en']
from public.labels l
where l.slug = 'yes_calyra'
on conflict (slug) do nothing;

-- Les 7 langues ouvertes par le déclencheur (en, hu, sr, it, ro, pt-BR, tr le
-- 01/12), prêtes (ym-001 traduit dans les sept).
update public.pods
   set langues_pretes = array['en', 'hu', 'sr', 'it', 'ro', 'pt-BR', 'tr']
 where slug = 'remakes_yesmethod'
   and langues_pretes = array['en'];

update public.reglages
   set valeur = jsonb_set(valeur, '{garde_fous,meme_famille_jours_labels,yes_calyra}', '6'::jsonb)
 where cle = 'bleo'
   and valeur->'garde_fous' ? 'meme_famille_jours_labels'
   and not (valeur->'garde_fous'->'meme_famille_jours_labels' ? 'yes_calyra');
