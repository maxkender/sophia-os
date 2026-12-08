-- 1003 : podz 58 « Remakes @maelys.nrr (Artura) » et son label `maelys_art`,
--   lancé par Adrien le 07/12 (« Fais en un podz 100 podz pour Artura. Axe :
--   app was created to reduce anxiety by learning about art. It worked for
--   me! @maelys.nrr. Fais et met dans tier 1. »), puis précisé le même jour :
--   « l'app à remplacer dans les slides est celle qui parle de l'app
--   "delesta" … garder le même wording presque de leurs slides, vraiment
--   objectif réduire anxiété … juste intègres-y Artura ».
--   Modèle : @maelys.nrr (en français, 3 k abonnés, des diaporamas de santé
--   mentale) : ses listes blanches en Arial Narrow noir (« les symptômes
--   bizarres de l'anxiété que personne ne t'explique », 99 k vues ; « les
--   habitudes bizarres qui sont en fait de la dépression », 94,2 k), un point
--   par slide, un titre, un texte aux mots soulignés ; le point du milieu
--   cite l'appli Delesta avec son icône.
--   Le podz refait SES posts, sans IA : ses slides au pixel près, ses textes
--   réécrits dans la langue du compte ; sa slide Delesta devient la slide
--   Artura, à la même position : son texte presque mot pour mot, Delesta
--   remplacée par Artura (« elle a été créée pour réduire l'anxiété en
--   apprenant l'art, et ça a marché pour moi »), le LOGO d'Artura à la place
--   de l'icône (jamais une capture de l'appli).
-- Label dédié, 100 % podz, qui sert Artura seule ; genre femme.
-- PALIER 1 dès la création (0875) : le déclencheur `pods_palier_entree` le met
-- au palier 1 et ouvre 7 langues : le français (sa langue), puis les plus
-- recrutées sur 28 jours.
-- BLEO : même écart « même famille » que les autres labels 100 % podz (6 jours).
-- Validation automatique 1 h après le dépôt (0881).
-- Le jeton de l'agent est posé à part (empreinte seulement, jamais en clair).
-- ✅ Appliquée le 2026-12-07 (MCP). Additive, idempotente.

set lock_timeout = '5s';

insert into public.labels (slug, nom, couleur, genre, application_id)
select 'maelys_art', 'maelys_art', '#8C7B6B', 'femme', a.id
from public.applications a
where a.slug = 'artura'
on conflict (slug) do nothing;

insert into public.label_applications (label_id, application_id)
select l.id, a.id
from public.labels l
join public.applications a on a.slug = 'artura'
where l.slug = 'maelys_art'
on conflict (label_id, application_id) do nothing;

insert into public.pods (slug, nom, label_id, auto_validation, auto_validation_heures, langues, langues_pretes)
select 'remakes_maelys', 'Remakes @maelys.nrr (Artura)', l.id, true, 1, array['fr'], array['fr']
from public.labels l
where l.slug = 'maelys_art'
on conflict (slug) do nothing;

update public.reglages
   set valeur = jsonb_set(valeur, '{garde_fous,meme_famille_jours_labels,maelys_art}', '6'::jsonb)
 where cle = 'bleo'
   and valeur->'garde_fous' ? 'meme_famille_jours_labels'
   and not (valeur->'garde_fous'->'meme_famille_jours_labels' ? 'maelys_art');

-- Les langues prêtes : à la création, l'OS a ouvert les 7 langues du palier 1
-- (pods.langues : fr, en, hu, sr, it, pt-BR, ro) ; ma-001 est traduit dans les
-- sept (07/12), elles sont donc toutes prêtes (déjà posées par sa livraison ;
-- sans effet si c'est le cas).
update public.pods
   set langues_pretes = array['fr', 'en', 'hu', 'sr', 'it', 'pt-BR', 'ro']
 where slug = 'remakes_maelys'
   and langues_pretes = array['fr'];
