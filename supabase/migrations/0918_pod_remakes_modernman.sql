-- 0918 : podz 57 « Remakes @the.modern.man (Calyra) » et son label
--   `modernman_calyra`, lancé par Adrien le 02/12 (« crée label 100% podz
--   pour calyra sur ce compte : https://www.tiktok.com/@the.modern.man . go
--   (pas de logo calyra) »).
--   Modèle : @the.modern.man (en anglais, 8,1 k abonnés), des guides pour
--   hommes sur papier froissé (titres condensés noirs et rouges, conseils de
--   sport, de peau et de visage) ; ses tubes : 485 k vues (caféine), 287 k,
--   230 k, 148 k (« HOW CARDIO CHANGES YOUR FACE », 26/11).
--   Le podz refait SES posts, sans IA : ses images au pixel près, ses textes
--   effacés et réécrits dans la langue du compte. Il n'a pas de slide d'appli :
--   la slide Calyra est un point ajouté au milieu (jamais la couverture ni la
--   dernière), la vraie capture de l'appli, SANS logo ni icône de Calyra.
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
select 'modernman_calyra', 'modernman_calyra', '#B3121A', 'homme', a.id
from public.applications a
where a.slug = 'calyra'
on conflict (slug) do nothing;

insert into public.label_applications (label_id, application_id)
select l.id, a.id
from public.labels l
join public.applications a on a.slug = 'calyra'
where l.slug = 'modernman_calyra'
on conflict (label_id, application_id) do nothing;

insert into public.pods (slug, nom, label_id, auto_validation, auto_validation_heures, langues, langues_pretes)
select 'remakes_modernman', 'Remakes @the.modern.man (Calyra)', l.id, true, 1, array['en'], array['en']
from public.labels l
where l.slug = 'modernman_calyra'
on conflict (slug) do nothing;

update public.reglages
   set valeur = jsonb_set(valeur, '{garde_fous,meme_famille_jours_labels,modernman_calyra}', '6'::jsonb)
 where cle = 'bleo'
   and valeur->'garde_fous' ? 'meme_famille_jours_labels'
   and not (valeur->'garde_fous'->'meme_famille_jours_labels' ? 'modernman_calyra');

-- Les 7 langues ouvertes par le déclencheur (en, hu, sr, it, pt-BR, tr, de le
-- 02/12), prêtes (mx-001 traduit dans les sept).
update public.pods
   set langues_pretes = array['en', 'hu', 'sr', 'it', 'pt-BR', 'tr', 'de']
 where slug = 'remakes_modernman'
   and langues_pretes = array['en'];
