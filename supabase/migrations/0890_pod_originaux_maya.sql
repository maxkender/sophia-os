-- 0890 : podz 39 « Originaux @maya.muscu (Calyra) » et son label `maya_calyra`,
--   lancé par Adrien le 30/11 (« tu peux faire podz @maya.muscu pour calyra
--   là-dessus ; t'as le logo et des screenshots que je te laisserai détourer
--   et upscale pour intégrer mieux »).
--   Modèle : @maya.muscu (en français, 1,5 k abonnés), ses programmes
--   « Tes fessiers ne grossiront pas tant que tu n'auras pas compris ça : »
--   (548,9 k vues, 54,5 k enregistrements : la couverture au miroir, les
--   3 fessiers, une grille de 4 exercices par muscle) et ses listes
--   « taille fine » (#1 dos, #2 calories & protéines, #3 gainage, 59,3 k).
--   Sa slide « calories & protéines » cite Micron (un concurrent) : chez nous,
--   la carte calories et macros de Calyra (sa vraie capture, fournie par
--   Adrien, détourée et agrandie, libellés traduits) et son logo. Illustrations
--   et couvertures générées, sans visage ni marque, jamais une célébrité.
-- Label dédié, 100 % podz, qui sert Calyra SEULE (label_applications et
-- labels.application_id). Genre femme (comme classic-female-fit).
-- PALIER 1 dès la création (0875) : le déclencheur `pods_palier_entree` le met
-- au palier 1 et ouvre 7 langues : le français (sa langue), puis les plus
-- recrutées sur 28 jours (en, sr, hu, it, ro, de le 30/11). Les deux premiers
-- originaux sont livrés dans les sept le jour même.
-- BLEO : même écart « même famille » que les autres labels 100 % podz (6 jours).
-- Validation automatique 1 h après le dépôt (0881).
-- Le jeton de l'agent est posé à part (empreinte seulement, jamais en clair).
-- ✅ Appliquée le 2026-11-30 (MCP). Additive, idempotente.

set lock_timeout = '5s';

insert into public.labels (slug, nom, couleur, genre, application_id)
select 'maya_calyra', 'maya_calyra', '#E8B4BC', 'femme', a.id
from public.applications a
where a.slug = 'calyra'
on conflict (slug) do nothing;

insert into public.label_applications (label_id, application_id)
select l.id, a.id
from public.labels l
join public.applications a on a.slug = 'calyra'
where l.slug = 'maya_calyra'
on conflict (label_id, application_id) do nothing;

insert into public.pods (slug, nom, label_id, auto_validation, auto_validation_heures, langues, langues_pretes)
select 'originaux_maya', 'Originaux @maya.muscu (Calyra)', l.id, true, 1, array['fr'],
       array['fr', 'en', 'sr', 'hu', 'it', 'ro', 'de']
from public.labels l
where l.slug = 'maya_calyra'
on conflict (slug) do nothing;

update public.reglages
   set valeur = jsonb_set(valeur, '{garde_fous,meme_famille_jours_labels,maya_calyra}', '6'::jsonb)
 where cle = 'bleo'
   and valeur->'garde_fous' ? 'meme_famille_jours_labels'
   and not (valeur->'garde_fous'->'meme_famille_jours_labels' ? 'maya_calyra');
