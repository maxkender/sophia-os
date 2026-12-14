-- 1077 : podz 65 « Remakes @victoire.km24 (Sophia) » et son label `victoire_sophia`, lancé par
--   Adrien le 10/12 (« fais un podz 100% podz sur sophia sur : https://www.tiktok.com/@victoire.km24 .
--   idée de 'lis UN cours par jour'. go »).
--   Modèle : @victoire.km24 (en français, 38,5 k abonnés, « des pages sur les habitudes, le sommeil,
--   la discipline »), des pages de texte noir en Times sur papier froissé : « 11 missions à faire avec
--   tes parents tant qu'ils sont là » (285,5 k), « 11 missions à faire en couple avant d'emménager
--   ensemble » (215,8 k), « j'ai 34 ans. si tu as moins de 30 ans… » (99,6 k). Chacun de ses posts
--   glisse une slide d'appli (BedOut, un réveil) au milieu de sa liste : c'est le même réseau que
--   @pagine.disciplina (podz 54), en français.
--   IMAGES FINIES, au palier 1 (pods/LANCEMENT.md) : le podz reprend SES slides au pixel près, son
--   texte effacé sans IA et réécrit dans chaque langue ; sa slide BedOut devient la slide Sophia,
--   « lis UN cours par jour » avec la phrase vraie (de courtes leçons écrites par des profs, un quiz
--   après chacune, dix minutes par jour), sans logo ni capture. `langues` = la langue source : le
--   déclencheur `pods_palier_entree` ouvre les 7 langues du palier 1 dans la même transaction.
--   Label 100 % podz, Sophia seule, genre femme. Validation automatique 1 h après le dépôt.
--   Le jeton de l'agent est posé à part (empreinte seulement, jamais en clair).
--   Additive, idempotente.
-- ✅ Appliquée le 2026-12-10 (MCP). Vérifié sur la base : le pod remakes_victoire au palier 1, 7 langues
--   ouvertes (fr, en, sr, hu, it, pt-BR, el) ; le pilote vk-001 déposé le jour même dans les sept.

set lock_timeout = '5s';

insert into public.labels (slug, nom, couleur, genre, application_id)
select 'victoire_sophia', 'victoire_sophia', '#B9A98C', 'femme', a.id
from public.applications a
where a.slug = 'sophia'
on conflict (slug) do nothing;

insert into public.label_applications (label_id, application_id)
select l.id, a.id
from public.labels l
join public.applications a on a.slug = 'sophia'
where l.slug = 'victoire_sophia'
on conflict (label_id, application_id) do nothing;

insert into public.pods (slug, nom, label_id, auto_validation, auto_validation_heures, langues, langues_pretes, modeles)
select 'remakes_victoire', 'Remakes @victoire.km24 (Sophia)', l.id, true, 1, array['fr'], array['fr'], array['victoire.km24']
from public.labels l
where l.slug = 'victoire_sophia'
on conflict (slug) do nothing;

update public.reglages
   set valeur = jsonb_set(valeur, '{garde_fous,meme_famille_jours_labels,victoire_sophia}', '6'::jsonb)
 where cle = 'bleo'
   and valeur->'garde_fous' ? 'meme_famille_jours_labels'
   and not (valeur->'garde_fous'->'meme_famille_jours_labels' ? 'victoire_sophia');
