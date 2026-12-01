-- 0891 : podz 40 « Remakes @kai.maxed (Calyra) » et son label `kai_calyra`,
--   lancé par Adrien le 30/11 (« fais pour calyra à la place du placement
--   lookslab » sur son post « HOW TO GET AN INSANE GLOW UP », puis « reprends
--   le même personnage, l'idée est de scrape » ; un podz dédié choisi le 30/11).
--   Modèle : @kai.maxed (en anglais, 6 k abonnés), ses infographies glow-up
--   pour hommes (« HOW TO BECOME ATTRACTIVE AS F**K » 1,3 M vues, « HOW TO
--   BECOME FINE AS F**K » 612,7 k), une appli (LooksLab, Skinmaxx) dans chaque
--   post. Le podz refait SES posts : ses slides et son personnage au pixel
--   près, ses textes effacés et réécrits dans la langue du compte, sa case
--   d'appli remplacée par la case Calyra (la carte calories et macros de
--   l'appli, libellés traduits, et son logo).
-- Label dédié, 100 % podz, qui sert Calyra SEULE (label_applications et
-- labels.application_id). Genre homme.
-- PALIER 1 dès la création (0875) : le déclencheur `pods_palier_entree` le met
-- au palier 1 et ouvre 7 langues : l'anglais (sa langue), puis les plus
-- recrutées sur 28 jours (sr, hu, it, ro, de, tr le 30/11). Le premier remake
-- (kx-001) est livré dans les sept le jour même.
-- BLEO : même écart « même famille » que les autres labels 100 % podz (6 jours).
-- Validation automatique 1 h après le dépôt (0881).
-- Le jeton de l'agent est posé à part (empreinte seulement, jamais en clair).
-- ✅ Appliquée le 2026-11-30 (MCP). Additive, idempotente.

set lock_timeout = '5s';

insert into public.labels (slug, nom, couleur, genre, application_id)
select 'kai_calyra', 'kai_calyra', '#A52934', 'homme', a.id
from public.applications a
where a.slug = 'calyra'
on conflict (slug) do nothing;

insert into public.label_applications (label_id, application_id)
select l.id, a.id
from public.labels l
join public.applications a on a.slug = 'calyra'
where l.slug = 'kai_calyra'
on conflict (label_id, application_id) do nothing;

insert into public.pods (slug, nom, label_id, auto_validation, auto_validation_heures, langues, langues_pretes)
select 'remakes_kai', 'Remakes @kai.maxed (Calyra)', l.id, true, 1, array['en'], array['en']
from public.labels l
where l.slug = 'kai_calyra'
on conflict (slug) do nothing;

-- Les 7 langues ouvertes par le déclencheur, prêtes (kx-001 traduit dans les sept).
update public.pods
   set langues_pretes = array['en', 'sr', 'hu', 'it', 'ro', 'de', 'tr']
 where slug = 'remakes_kai'
   and langues_pretes = array['en'];

update public.reglages
   set valeur = jsonb_set(valeur, '{garde_fous,meme_famille_jours_labels,kai_calyra}', '6'::jsonb)
 where cle = 'bleo'
   and valeur->'garde_fous' ? 'meme_famille_jours_labels'
   and not (valeur->'garde_fous'->'meme_famille_jours_labels' ? 'kai_calyra');
