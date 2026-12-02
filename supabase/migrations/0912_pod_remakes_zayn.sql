-- 0912 : podz 53 « Remakes @zayn.calisthenics (Calyra) » et son label
--   `zayn_calyra`, lancé par Adrien le 02/12 (« fait label 100% podz pour
--   calyra avec comme exemple : https://www.tiktok.com/@zayn.calisthenics
--   (remplace l'app maxxed out par calyra) »).
--   Modèle : @zayn.calisthenics (en anglais, 247,1 k abonnés), des diaporamas
--   d'entraînement et de glow-up pour hommes (abdos, posture, visage,
--   calisthenics) ; son tube : 3,2 M vues (31/10). Sa slide d'appli (Maxxed
--   Out) devient la slide Calyra.
--   Le podz refait SES posts, sans IA : ses images au pixel près, ses textes
--   effacés et réécrits dans la langue du compte.
-- Label dédié, 100 % podz, qui sert Calyra SEULE (label_applications et
-- labels.application_id). Genre homme.
-- PALIER 1 dès la création (0875) : le déclencheur `pods_palier_entree` le met
-- au palier 1 et ouvre 7 langues : l'anglais (sa langue), puis les plus
-- recrutées sur 28 jours.
-- BLEO : même écart « même famille » que les autres labels 100 % podz (6 jours).
-- Validation automatique 1 h après le dépôt (0881).
-- Le jeton de l'agent est posé à part (empreinte seulement, jamais en clair).
-- ✅ Appliquée le 2026-12-02 (MCP). Additive, idempotente.

set lock_timeout = '5s';

insert into public.labels (slug, nom, couleur, genre, application_id)
select 'zayn_calyra', 'zayn_calyra', '#3E4A3D', 'homme', a.id
from public.applications a
where a.slug = 'calyra'
on conflict (slug) do nothing;

insert into public.label_applications (label_id, application_id)
select l.id, a.id
from public.labels l
join public.applications a on a.slug = 'calyra'
where l.slug = 'zayn_calyra'
on conflict (label_id, application_id) do nothing;

insert into public.pods (slug, nom, label_id, auto_validation, auto_validation_heures, langues, langues_pretes)
select 'remakes_zayn', 'Remakes @zayn.calisthenics (Calyra)', l.id, true, 1, array['en'], array['en']
from public.labels l
where l.slug = 'zayn_calyra'
on conflict (slug) do nothing;

update public.reglages
   set valeur = jsonb_set(valeur, '{garde_fous,meme_famille_jours_labels,zayn_calyra}', '6'::jsonb)
 where cle = 'bleo'
   and valeur->'garde_fous' ? 'meme_famille_jours_labels'
   and not (valeur->'garde_fous'->'meme_famille_jours_labels' ? 'zayn_calyra');

-- Les 7 langues ouvertes par le déclencheur (en, hu, sr, it, pt-BR, ro, tr le
-- 02/12), prêtes (zn-001 traduit dans les sept).
update public.pods
   set langues_pretes = array['en', 'hu', 'sr', 'it', 'ro', 'pt-BR', 'tr']
 where slug = 'remakes_zayn'
   and langues_pretes = array['en'];
