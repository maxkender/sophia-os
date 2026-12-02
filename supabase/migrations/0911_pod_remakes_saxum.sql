-- 0911 : podz 52 « Remakes @project.saxum (Calyra) » et son label
--   `saxum_calyra`, lancé par Adrien le 01/12 (« fais un label 100% podz sur
--   calyra sur ce compte en y ajoutant une page 'eat healthy and track carbs'
--   avec mention de calyra (sans le logo) : https://www.tiktok.com/@project.saxum »).
--   Modèle : @project.saxum (en anglais, 5,2 k abonnés, des millions de vues),
--   des listes de glow-up pour hommes : chaque slide est une grille de quatre
--   photos (deux photos, chacune en diagonale), la légende au centre en blanc
--   cerclé de noir (le texte de TikTok) ; ses tubes : « How to ascend each
--   feature » (888,1 k), « Glow up tips for white guys » (213,5 k). Aucune
--   slide d'appli : le podz AJOUTE une page « Eat healthy and track your
--   carbs » dans son style (une grille de ses photos de repas), qui cite
--   l'appli Calyra dans sa petite ligne, sans logo ni capture.
--   Le podz refait SES posts, sans IA : ses photos au pixel près, ses textes
--   effacés (chaque photo est en double dans sa grille : la copie propre
--   recouvre le texte) et réécrits dans la langue ; ses produits de marque
--   remplacés par des photos de la banque de l'OS ou floutés.
-- Label dédié, 100 % podz, qui sert Calyra SEULE (label_applications et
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
select 'saxum_calyra', 'saxum_calyra', '#8A7F72', 'homme', a.id
from public.applications a
where a.slug = 'calyra'
on conflict (slug) do nothing;

insert into public.label_applications (label_id, application_id)
select l.id, a.id
from public.labels l
join public.applications a on a.slug = 'calyra'
where l.slug = 'saxum_calyra'
on conflict (label_id, application_id) do nothing;

insert into public.pods (slug, nom, label_id, auto_validation, auto_validation_heures, langues, langues_pretes)
select 'remakes_saxum', 'Remakes @project.saxum (Calyra)', l.id, true, 1, array['en'], array['en']
from public.labels l
where l.slug = 'saxum_calyra'
on conflict (slug) do nothing;

-- Les 7 langues ouvertes par le déclencheur (en, hu, sr, it, ro, pt-BR, tr le
-- 01/12), prêtes (sx-001 traduit dans les sept).
update public.pods
   set langues_pretes = array['en', 'hu', 'sr', 'it', 'ro', 'pt-BR', 'tr']
 where slug = 'remakes_saxum'
   and langues_pretes = array['en'];

update public.reglages
   set valeur = jsonb_set(valeur, '{garde_fous,meme_famille_jours_labels,saxum_calyra}', '6'::jsonb)
 where cle = 'bleo'
   and valeur->'garde_fous' ? 'meme_famille_jours_labels'
   and not (valeur->'garde_fous'->'meme_famille_jours_labels' ? 'saxum_calyra');
