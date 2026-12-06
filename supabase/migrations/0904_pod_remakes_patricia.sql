-- 0904 : podz 45 « Remakes @patricia_iz1 (Calyra) » et son label
--   `patricia_calyra`, lancé par Adrien le 01/12 (« fais un label 100% podz
--   pour calyra aussi en rajoutant une page pour ce compte :
--   https://www.tiktok.com/@patricia_iz1 »).
--   Modèle : @patricia_iz1 (en français, 13,2 k abonnés), des séances de
--   musculation pour femmes : une couverture (une salle de sport, la question
--   en blanc : « Tu veux augmenter le volume de ton fessier à la maison ? »),
--   puis un exercice par slide (une illustration, son nom et ses
--   répétitions) ; ses tubes à 754,7 k et 625,2 k vues. Aucune slide d'appli :
--   le podz AJOUTE une page Calyra dans son style (fond blanc, son texte, la
--   vraie capture de l'appli, libellés traduits), au milieu de la séance.
--   Le podz refait SES posts, sans IA : ses images au pixel près, ses textes
--   effacés (retouche des seuls pixels du texte) et réécrits dans la langue.
-- Label dédié, 100 % podz, qui sert Calyra SEULE (label_applications et
-- labels.application_id). Genre femme.
-- PALIER 1 dès la création (0875) : le déclencheur `pods_palier_entree` le met
-- au palier 1 et ouvre 7 langues : le français (sa langue), puis les plus
-- recrutées sur 28 jours.
-- BLEO : même écart « même famille » que les autres labels 100 % podz (6 jours).
-- Validation automatique 1 h après le dépôt (0881).
-- Le jeton de l'agent est posé à part (empreinte seulement, jamais en clair).
-- ✅ Appliquée le 2026-12-01 (MCP). Additive, idempotente.

set lock_timeout = '5s';

insert into public.labels (slug, nom, couleur, genre, application_id)
select 'patricia_calyra', 'patricia_calyra', '#2B2B2B', 'femme', a.id
from public.applications a
where a.slug = 'calyra'
on conflict (slug) do nothing;

insert into public.label_applications (label_id, application_id)
select l.id, a.id
from public.labels l
join public.applications a on a.slug = 'calyra'
where l.slug = 'patricia_calyra'
on conflict (label_id, application_id) do nothing;

insert into public.pods (slug, nom, label_id, auto_validation, auto_validation_heures, langues, langues_pretes)
select 'remakes_patricia', 'Remakes @patricia_iz1 (Calyra)', l.id, true, 1, array['fr'], array['fr']
from public.labels l
where l.slug = 'patricia_calyra'
on conflict (slug) do nothing;

-- Les 7 langues ouvertes par le déclencheur (fr, en, hu, sr, it, ro, pt-BR le
-- 01/12), prêtes (pa-001 traduit dans les sept).
update public.pods
   set langues_pretes = array['fr', 'en', 'hu', 'sr', 'it', 'ro', 'pt-BR']
 where slug = 'remakes_patricia'
   and langues_pretes = array['fr'];

update public.reglages
   set valeur = jsonb_set(valeur, '{garde_fous,meme_famille_jours_labels,patricia_calyra}', '6'::jsonb)
 where cle = 'bleo'
   and valeur->'garde_fous' ? 'meme_famille_jours_labels'
   and not (valeur->'garde_fous'->'meme_famille_jours_labels' ? 'patricia_calyra');
