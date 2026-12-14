-- 1079 : podz 66 « Remakes @ascentialism (Sophia + Artura) » et son label `ascent_sophia_art`,
--   lancé par Adrien le 10/12 (« fais en un label 100% podz pour a la fois sophia et artura (sans
--   montrer les logos); une slide par app : https://www.tiktok.com/@ascentialism »).
--   Modèle : @ascentialism (en anglais, 3,6 k abonnés, « to understand and remember »), des listes
--   « dark academia » pour polymathes : une couverture sur une photo de bibliothèque ou de palais,
--   un grand titre en serif condensée blanche avec un mot en italique corail (« Reading List For
--   *Beginner* Polymaths », 81,1 k ; « Rabbit Holes Worth *Falling* Down », 43,3 k ; « The Modern
--   Polymath's Free *Yale* Curriculum », 32,3 k), puis un point par slide sur un fond uni noir ou
--   papier crème : un titre en serif, un court texte ou des puces.
--   Le podz refait SES posts, sans IA : ses slides au pixel près, son texte effacé et réécrit dans
--   la langue du compte, et UNE slide d'appli ajoutée au milieu du post, déclinée par appli (comme
--   le podz 55, 0914) : la slide Sophia dans le deck Sophia (`position_sophia`), la slide Artura à la
--   même position dans `decks_applications.artura` ; l'OS sert à chaque compte la variante de
--   l'appli qu'il promeut. SANS LOGO ni capture : la phrase vraie seule nomme l'appli.
-- Label dédié, 100 % podz, qui sert Sophia ET Artura (label_applications) ;
-- `labels.application_id` : Sophia, la première (comme 0914). Genre homme.
-- PALIER 1 dès la création : le déclencheur `pods_palier_entree` ouvre 7 langues : l'anglais
-- (sa langue), puis les plus recrutées sur 28 jours.
-- BLEO : même écart « même famille » que les autres labels 100 % podz (6 jours).
-- Validation automatique 1 h après le dépôt. Le jeton de l'agent est posé à part (empreinte
-- seulement, jamais en clair). Additive, idempotente.
-- ✅ Appliquée le 2026-12-10 (MCP). Vérifié sur la base : le pod remakes_ascent au palier 1, 7 langues
--   ouvertes (en, hu, sr, it, pt-BR, el, ro), le label servi à Sophia et Artura.

set lock_timeout = '5s';

insert into public.labels (slug, nom, couleur, genre, application_id)
select 'ascent_sophia_art', 'ascent_sophia_art', '#2A2522', 'homme', a.id
from public.applications a
where a.slug = 'sophia'
on conflict (slug) do nothing;

insert into public.label_applications (label_id, application_id)
select l.id, a.id
from public.labels l
join public.applications a on a.slug in ('sophia', 'artura')
where l.slug = 'ascent_sophia_art'
on conflict (label_id, application_id) do nothing;

insert into public.pods (slug, nom, label_id, auto_validation, auto_validation_heures, langues, langues_pretes, modeles)
select 'remakes_ascent', 'Remakes @ascentialism (Sophia + Artura)', l.id, true, 1, array['en'], array['en'], array['ascentialism']
from public.labels l
where l.slug = 'ascent_sophia_art'
on conflict (slug) do nothing;

update public.reglages
   set valeur = jsonb_set(valeur, '{garde_fous,meme_famille_jours_labels,ascent_sophia_art}', '6'::jsonb)
 where cle = 'bleo'
   and valeur->'garde_fous' ? 'meme_famille_jours_labels'
   and not (valeur->'garde_fous'->'meme_famille_jours_labels' ? 'ascent_sophia_art');
