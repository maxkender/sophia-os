-- 0914 : podz 55 « Remakes @corpseprize (Sophia + Artura) » et son label
--   `corpse_sophia_art`, lancé par Adrien le 02/12 (« fais en un label 100%
--   podz pour sophia ET artura : https://www.tiktok.com/@corpseprize (le même
--   podz, 1 slide par app) »).
--   Modèle : @corpseprize (en anglais, 131,1 k abonnés), des listes
--   d'activités créatives en collages sur fond blanc ou rose (« fun journaling
--   prompts to enhance your creativity », « guide to rediscovering who you
--   are » 1,5 M, « low effort activities to do instead of doomscrolling ») : un
--   titre et un court texte en Helvetica noir, ses photos de carnets.
--   Le podz refait SES posts, sans IA : ses images au pixel près, ses textes
--   effacés et réécrits dans la langue du compte, et UNE slide d'appli ajoutée
--   au milieu du post, déclinée par appli : la slide Sophia (son logo, jamais
--   une capture) dans le deck Sophia (`position_sophia`), la slide Artura (son
--   logo) à la même position dans `decks_applications.artura` ; l'OS sert à
--   chaque compte la variante de l'appli qu'il promeut.
-- Label dédié, 100 % podz, qui sert Sophia ET Artura (label_applications) ;
-- `labels.application_id` : Sophia, la première (comme tracey, 0854). Genre
-- femme.
-- PALIER 1 dès la création (0875) : le déclencheur `pods_palier_entree` le met
-- au palier 1 et ouvre 7 langues : l'anglais (sa langue), puis les plus
-- recrutées sur 28 jours.
-- BLEO : même écart « même famille » que les autres labels 100 % podz (6 jours).
-- Validation automatique 1 h après le dépôt (0881).
-- Le jeton de l'agent est posé à part (empreinte seulement, jamais en clair).
-- ✅ Appliquée le 2026-12-02 (MCP). Additive, idempotente.

set lock_timeout = '5s';

insert into public.labels (slug, nom, couleur, genre, application_id)
select 'corpse_sophia_art', 'corpse_sophia_art', '#E9B8C8', 'femme', a.id
from public.applications a
where a.slug = 'sophia'
on conflict (slug) do nothing;

insert into public.label_applications (label_id, application_id)
select l.id, a.id
from public.labels l
join public.applications a on a.slug in ('sophia', 'artura')
where l.slug = 'corpse_sophia_art'
on conflict (label_id, application_id) do nothing;

insert into public.pods (slug, nom, label_id, auto_validation, auto_validation_heures, langues, langues_pretes)
select 'remakes_corpse', 'Remakes @corpseprize (Sophia + Artura)', l.id, true, 1, array['en'], array['en']
from public.labels l
where l.slug = 'corpse_sophia_art'
on conflict (slug) do nothing;

update public.reglages
   set valeur = jsonb_set(valeur, '{garde_fous,meme_famille_jours_labels,corpse_sophia_art}', '6'::jsonb)
 where cle = 'bleo'
   and valeur->'garde_fous' ? 'meme_famille_jours_labels'
   and not (valeur->'garde_fous'->'meme_famille_jours_labels' ? 'corpse_sophia_art');

-- Les langues prêtes : à la création, l'OS a ouvert les 7 langues du palier 1
-- (pods.langues : en, hu, sr, it, pt-BR, ro, tr) ; cp-001 est traduit dans les
-- sept (02/12), elles sont donc toutes prêtes. Appliqué le 2026-12-02 (MCP).
update public.pods
   set langues_pretes = array['en', 'hu', 'sr', 'it', 'pt-BR', 'ro', 'tr']
 where slug = 'remakes_corpse'
   and langues_pretes = array['en'];
