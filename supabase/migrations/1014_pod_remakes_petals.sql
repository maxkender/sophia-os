-- 1014 : podz 59 « Remakes @petalsofemily (Artura) » et son label `petals_art`,
--   lancé par Adrien le 08/12 (« crée un label 100% podz pour artura de ce compte :
--   @petalsofemily, angle 'reboot yourself', 'become an expert at something, learn a new
--   language, or what i prefer become an art expert, know everything about it, use an app
--   like artura' et sans logo artura. l'angle est uniquement pour inspiration, mais libre de
--   dévier sur le placement pour mieux correspondre »).
--   Modèle : @petalsofemily (en anglais, 38,7 k abonnés), des listes blanches en collage sur
--   le détachement et l'attachement anxieux (« how i quietly healed my anxious attachment »,
--   235,9 k vues ; « quiet ways to practice detachment in daily life », 223,6 k) : un titre en
--   grotesque grasse en minuscules, un petit texte, des photos d'objets et d'œuvres découpées ;
--   au milieu, un point qui cite l'app Purpose Journal.
--   Le podz refait SES posts, sans IA : ses slides au pixel près, ses textes effacés et
--   réécrits dans la langue du compte ; son point Purpose Journal devient le point Artura
--   (devenir experte en quelque chose qui n'appartient qu'à soi : l'art, avec l'app Artura),
--   sans logo ni capture de l'appli.
-- Label dédié, 100 % podz, qui sert Artura seule ; genre femme. Compte modèle dans
-- `pods.modeles` (0985) pour le relevé des posts prouvés (0982).
-- PALIER 1 dès la création (0875) : le déclencheur `pods_palier_entree` l'a mis au palier 1 et
-- a ouvert 7 langues : en (sa langue), hu, sr, it, pt-BR, ro, el.
-- BLEO : même écart « même famille » que les autres labels 100 % podz (6 jours).
-- Validation automatique 1 h après le dépôt (0881).
-- Le jeton de l'agent est posé à part (empreinte seulement, jamais en clair).
-- ✅ Appliquée le 2026-12-08 (API de la base, clé de service), sur go d'Adrien. Additive, idempotente.

set lock_timeout = '5s';

insert into public.labels (slug, nom, couleur, genre, application_id)
select 'petals_art', 'petals_art', '#7A8C6B', 'femme', a.id
from public.applications a
where a.slug = 'artura'
on conflict (slug) do nothing;

insert into public.label_applications (label_id, application_id)
select l.id, a.id
from public.labels l
join public.applications a on a.slug = 'artura'
where l.slug = 'petals_art'
on conflict (label_id, application_id) do nothing;

insert into public.pods (slug, nom, label_id, auto_validation, auto_validation_heures, langues, langues_pretes, modeles)
select 'remakes_petals', 'Remakes @petalsofemily (Artura)', l.id, true, 1, array['en'], array['en'], array['petalsofemily']
from public.labels l
where l.slug = 'petals_art'
on conflict (slug) do nothing;

update public.reglages
   set valeur = jsonb_set(valeur, '{garde_fous,meme_famille_jours_labels,petals_art}', '6'::jsonb)
 where cle = 'bleo'
   and valeur->'garde_fous' ? 'meme_famille_jours_labels'
   and not (valeur->'garde_fous'->'meme_famille_jours_labels' ? 'petals_art');
