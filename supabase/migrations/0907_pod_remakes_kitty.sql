-- 0907 : podz 48 « Remakes @kittyglows.skin (Calyra) » et son label
--   `kitty_calyra`, lancé par Adrien le 01/12 (« label 100% podz pour calyra
--   là-dessus : https://www.tiktok.com/@kittyglows.skin/photo/7712629959042387214 »).
--   Modèle : @kittyglows.skin (en anglais, 459 abonnés, des posts entre 10 k
--   et 148 k vues), des diaporamas beauté / peau sur fond blanc en serif
--   (« top 4 ways you're quietly making your face ugly: (backed by actual
--   research & studies) ») : un conseil par slide, « No.1 », une étude citée
--   en bas, une appli de suivi de peau (Acnera) glissée dans un conseil, son
--   chaton à la fin.
--   Le podz refait SES posts, sans IA : ses slides au pixel près, ses textes
--   effacés et réécrits dans la langue du compte, ses photos de célébrités et
--   de marques remplacées par la banque de l'OS, son conseil d'appli devenu
--   le conseil Calyra (la carte calories et macros de l'appli, libellés
--   traduits, et son logo), ni sur la couverture ni sur la dernière slide.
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
select 'kitty_calyra', 'kitty_calyra', '#F4C9D6', 'femme', a.id
from public.applications a
where a.slug = 'calyra'
on conflict (slug) do nothing;

insert into public.label_applications (label_id, application_id)
select l.id, a.id
from public.labels l
join public.applications a on a.slug = 'calyra'
where l.slug = 'kitty_calyra'
on conflict (label_id, application_id) do nothing;

insert into public.pods (slug, nom, label_id, auto_validation, auto_validation_heures, langues, langues_pretes)
select 'remakes_kitty', 'Remakes @kittyglows.skin (Calyra)', l.id, true, 1, array['en'], array['en']
from public.labels l
where l.slug = 'kitty_calyra'
on conflict (slug) do nothing;

-- kt-001 traduit à la main dans les 7 langues ouvertes par le déclencheur.
update public.pods
   set langues_pretes = array['en','hu','sr','it','ro','pt-BR','tr']
 where slug = 'remakes_kitty'
   and langues_pretes = array['en'];

update public.reglages
   set valeur = jsonb_set(valeur, '{garde_fous,meme_famille_jours_labels,kitty_calyra}', '6'::jsonb)
 where cle = 'bleo'
   and valeur->'garde_fous' ? 'meme_famille_jours_labels'
   and not (valeur->'garde_fous'->'meme_famille_jours_labels' ? 'kitty_calyra');
