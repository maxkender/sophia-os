-- 0906 : podz 47 « Remakes @coolgirllegacy (Artura) » et son label
--   `coolgirl_art`, lancé par Adrien le 01/12 (« fais un podz pour artura
--   (label 100% podz) en reprenant ce genre de vidéos : [quatre posts de
--   @coolgirllegacy] avec genre 'learn everything about art, use an app like
--   artura to understand everything quickly' un bail comme ça en mode
--   CONSEIL »).
--   Modèle : @coolgirllegacy (en anglais, 35,2 k abonnés), « for the cool
--   girl with big goals » : ses listes « topics to research when you're
--   bored » (3,8 M et 1,4 M vues : une photo de fille de dos par slide, une
--   carte blanche avec une matière et ses sujets) et ses listes d'habitudes
--   (« 5 unexpected rich girl habits that changed my life »).
--   Le podz refait SES posts, sans IA : ses photos au pixel près, ses textes
--   réécrits dans la langue du compte, et un CONSEIL Artura au milieu de sa
--   liste (une carte « Art » ou une habitude, qui cite Artura et porte son
--   logo, jamais une capture de l'appli).
-- Label dédié, 100 % podz, qui sert Artura SEULE (label_applications et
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
select 'coolgirl_art', 'coolgirl_art', '#3A3A3A', 'femme', a.id
from public.applications a
where a.slug = 'artura'
on conflict (slug) do nothing;

insert into public.label_applications (label_id, application_id)
select l.id, a.id
from public.labels l
join public.applications a on a.slug = 'artura'
where l.slug = 'coolgirl_art'
on conflict (label_id, application_id) do nothing;

insert into public.pods (slug, nom, label_id, auto_validation, auto_validation_heures, langues, langues_pretes)
select 'remakes_coolgirl', 'Remakes @coolgirllegacy (Artura)', l.id, true, 1, array['en'], array['en']
from public.labels l
where l.slug = 'coolgirl_art'
on conflict (slug) do nothing;

-- Les 7 langues ouvertes par le déclencheur, toutes prêtes : cg-001 et cg-002
-- sont traduits à la main dans les sept (en, hu, sr, it, ro, pt-BR, tr).
update public.pods
   set langues_pretes = array['en','hu','sr','it','ro','pt-BR','tr']
 where slug = 'remakes_coolgirl'
   and langues_pretes = array['en'];

update public.reglages
   set valeur = jsonb_set(valeur, '{garde_fous,meme_famille_jours_labels,coolgirl_art}', '6'::jsonb)
 where cle = 'bleo'
   and valeur->'garde_fous' ? 'meme_famille_jours_labels'
   and not (valeur->'garde_fous'->'meme_famille_jours_labels' ? 'coolgirl_art');
