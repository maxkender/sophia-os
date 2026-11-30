-- 0886 : podz 38 « Originaux @ivy...quel (Artura) » et son label `ivy_art`,
--   lancé par Adrien le 30/11 au palier 1 (« crée un podz pour artura :
--   @ivy...quel (sur le principe des 3 derniers posts). met directement en
--   tier 1 »).
--   Modèle : @ivy...quel (en espagnol, 5,2 k abonnés), ses collages Canva de
--   listes : « 3 Hobbies que te harán más interesante » (927,6 k vues),
--   « 5 Habilidades que pueden cambiar tus conversaciones » (35,1 k),
--   « ¿Olvidas todo lo que estudias? » (ses trois derniers posts, trois
--   thèmes : jaune surligné, élégant bordeaux, cahier quadrillé). Le podz écrit
--   des ORIGINAUX à ces formats pour Artura : de vrais objets et tableaux du
--   domaine public (Met), détourés sans IA, jamais une célébrité ; un point du
--   milieu cite Artura avec son logo.
--   (Ce compte est aussi une source validée pour le label smart-girl de Sophia
--   le 30/11 : ce podz n'en reprend que le format, jamais ses posts.)
-- Label dédié, 100 % podz, qui sert Artura SEULE (label_applications et
-- labels.application_id). Genre nul.
-- PALIER 1 dès la création (0875) : le déclencheur `pods_palier_entree` le met
-- au palier 1 et ouvre 7 langues : l'espagnol (sa langue), puis les plus
-- recrutées sur 28 jours (en, sr, hu, it, ro, de le 30/11). Les trois premiers
-- originaux sont livrés dans les sept le jour même.
-- BLEO : même écart « même famille » que les autres labels 100 % podz (6 jours).
-- Validation automatique 1 h après le dépôt (0881).
-- Le jeton de l'agent est posé à part (empreinte seulement, jamais en clair).
-- ✅ Appliquée le 2026-11-30 (MCP). Additive, idempotente.

set lock_timeout = '5s';

insert into public.labels (slug, nom, couleur, genre, application_id)
select 'ivy_art', 'ivy_art', '#FDDF63', null, a.id
from public.applications a
where a.slug = 'artura'
on conflict (slug) do nothing;

insert into public.label_applications (label_id, application_id)
select l.id, a.id
from public.labels l
join public.applications a on a.slug = 'artura'
where l.slug = 'ivy_art'
on conflict (label_id, application_id) do nothing;

insert into public.pods (slug, nom, label_id, auto_validation, auto_validation_heures, langues, langues_pretes)
select 'originaux_ivy', 'Originaux @ivy...quel (Artura)', l.id, true, 1, array['es'],
       array['es', 'en', 'sr', 'hu', 'it', 'ro', 'de']
from public.labels l
where l.slug = 'ivy_art'
on conflict (slug) do nothing;

update public.reglages
   set valeur = jsonb_set(valeur, '{garde_fous,meme_famille_jours_labels,ivy_art}', '6'::jsonb)
 where cle = 'bleo'
   and valeur->'garde_fous' ? 'meme_famille_jours_labels'
   and not (valeur->'garde_fous'->'meme_famille_jours_labels' ? 'ivy_art');
