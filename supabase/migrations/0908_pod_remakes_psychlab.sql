-- 0908 : podz 49 « Remakes @psychlab0 (Sophia) » et son label `psychlab_sophia`,
--   lancé par Adrien le 01/12 (« label 100% podz pour sophia à faire après
--   encore : https://www.tiktok.com/@psychlab0 »).
--   Modèle : @psychlab0 (en anglais, 11,1 k abonnés), un étudiant en
--   psychologie aux diaporamas « dark academia » : « psychology topics to
--   explore when you're bored » (539,3 k vues ; le même format à 329,3 k),
--   « Psychology cases you should explore when you're bored » (511,6 k) :
--   une couverture en collage, puis un effet de psychologie par slide, en
--   serif blanc sur sa photo de vieux livres. Pas d'appli chez lui.
--   Le podz refait SES posts, sans IA : ses slides au pixel près, ses textes
--   réécrits dans la langue du compte sur son fond propre (sa même photo
--   prise sur ses autres slides), et un point au milieu de sa liste devenu la
--   slide Sophia (son logo, une phrase vraie sur l'appli).
-- Label dédié, 100 % podz, qui sert Sophia SEULE (label_applications et
-- labels.application_id). Genre femme (son public : psychologie, studytok,
-- « dark academia »).
-- PALIER 1 dès la création (0875) : le déclencheur `pods_palier_entree` le met
-- au palier 1 et ouvre 7 langues : l'anglais (sa langue), puis les plus
-- recrutées sur 28 jours.
-- BLEO : même écart « même famille » que les autres labels 100 % podz (6 jours).
-- Validation automatique 1 h après le dépôt (0881).
-- Le jeton de l'agent est posé à part (empreinte seulement, jamais en clair).
-- ✅ Appliquée le 2026-12-01 (MCP). Additive, idempotente.

set lock_timeout = '5s';

insert into public.labels (slug, nom, couleur, genre, application_id)
select 'psychlab_sophia', 'psychlab_sophia', '#4A3426', 'femme', a.id
from public.applications a
where a.slug = 'sophia'
on conflict (slug) do nothing;

insert into public.label_applications (label_id, application_id)
select l.id, a.id
from public.labels l
join public.applications a on a.slug = 'sophia'
where l.slug = 'psychlab_sophia'
on conflict (label_id, application_id) do nothing;

insert into public.pods (slug, nom, label_id, auto_validation, auto_validation_heures, langues, langues_pretes)
select 'remakes_psychlab', 'Remakes @psychlab0 (Sophia)', l.id, true, 1, array['en'], array['en']
from public.labels l
where l.slug = 'psychlab_sophia'
on conflict (slug) do nothing;

-- Les 7 langues ouvertes par le déclencheur (en, hu, sr, it, ro, pt-BR, tr le
-- 01/12), prêtes (ps-001 traduit dans les sept).
update public.pods
   set langues_pretes = array['en', 'hu', 'sr', 'it', 'ro', 'pt-BR', 'tr']
 where slug = 'remakes_psychlab'
   and langues_pretes = array['en'];

update public.reglages
   set valeur = jsonb_set(valeur, '{garde_fous,meme_famille_jours_labels,psychlab_sophia}', '6'::jsonb)
 where cle = 'bleo'
   and valeur->'garde_fous' ? 'meme_famille_jours_labels'
   and not (valeur->'garde_fous'->'meme_famille_jours_labels' ? 'psychlab_sophia');
