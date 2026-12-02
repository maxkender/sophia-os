-- 0903 : podz 44 « Remakes @inkform.fit (Calyra) » et son label
--   `inkform_calyra`, lancé par Adrien le 01/12 (« un autre label 100% podz
--   pour calyra sur ce compte : https://www.tiktok.com/@inkform.fit/photo/
--   7695868480876301581 »).
--   Modèle : @inkform.fit (en anglais, 31 k abonnés, « Fitness for women »),
--   des infographies fitness pour femmes avec son personnage dessiné en tenue
--   rose (« IDENTIFY YOUR BODY TYPE » 2 M vues, « EAT TO MAINTAIN », des plans
--   d'exercices par jour) ; sa dernière slide place une appli de gym
--   (Symmetry).
--   Le podz refait SES posts, sans IA : ses slides au pixel près, ses textes
--   effacés et réécrits dans la langue du compte ; sa slide de pub devient la
--   slide Calyra (la vraie capture de l'appli, libellés traduits), placée
--   juste après sa slide nutrition.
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
select 'inkform_calyra', 'inkform_calyra', '#CA7180', 'femme', a.id
from public.applications a
where a.slug = 'calyra'
on conflict (slug) do nothing;

insert into public.label_applications (label_id, application_id)
select l.id, a.id
from public.labels l
join public.applications a on a.slug = 'calyra'
where l.slug = 'inkform_calyra'
on conflict (label_id, application_id) do nothing;

insert into public.pods (slug, nom, label_id, auto_validation, auto_validation_heures, langues, langues_pretes)
select 'remakes_inkform', 'Remakes @inkform.fit (Calyra)', l.id, true, 1, array['en'], array['en']
from public.labels l
where l.slug = 'inkform_calyra'
on conflict (slug) do nothing;

-- Les 7 langues ouvertes par le déclencheur (en, hu, sr, it, ro, pt-BR, tr le
-- 01/12), prêtes (ik-001 traduit dans les sept).
update public.pods
   set langues_pretes = array['en', 'hu', 'sr', 'it', 'ro', 'pt-BR', 'tr']
 where slug = 'remakes_inkform'
   and langues_pretes = array['en'];

update public.reglages
   set valeur = jsonb_set(valeur, '{garde_fous,meme_famille_jours_labels,inkform_calyra}', '6'::jsonb)
 where cle = 'bleo'
   and valeur->'garde_fous' ? 'meme_famille_jours_labels'
   and not (valeur->'garde_fous'->'meme_famille_jours_labels' ? 'inkform_calyra');
