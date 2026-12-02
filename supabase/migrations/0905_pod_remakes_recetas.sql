-- 0905 : podz 46 « Remakes @recetassaludables_3 + @diyetteyz (Calyra) » et son
--   label `recetas_calyra`, lancé par Adrien le 01/12 (« aussi un label 100%
--   podz pour calyra avec ce compte et à la fin une slide sur calyra :
--   https://www.tiktok.com/@recetassaludables_3/photo/7695430524797570322 »,
--   puis « rajoute à ce podz ce compte aussi :
--   https://www.tiktok.com/@diyetteyz/photo/7626721809571794196 »).
--   Deux comptes modèles : @recetassaludables_3 (en espagnol, 32,2 k abonnés :
--   des repas sains en photo, le jour et les aliments en légende, « ALMUERZOS
--   ALTOS EN PROTEÍNA PARA LA SEMANA ») et @diyetteyz (en turc, 17,1 k : des
--   collages de repas de régime avec une phrase au centre).
--   Le podz refait LEURS posts, sans IA : leurs photos au pixel près, leurs
--   textes effacés (retouche des seuls pixels du texte) et réécrits dans la
--   langue du compte, plus une slide Calyra AJOUTÉE À LA FIN, dans leur style
--   (demande d'Adrien du 01/12 : une exception à pods/CALYRA.md).
-- Label dédié, 100 % podz, qui sert Calyra SEULE (label_applications et
-- labels.application_id). Genre femme.
-- PALIER 1 dès la création (0875) : le déclencheur `pods_palier_entree` le met
-- au palier 1 et ouvre 7 langues : l'espagnol (la langue de
-- @recetassaludables_3), puis les plus recrutées sur 28 jours.
-- BLEO : même écart « même famille » que les autres labels 100 % podz (6 jours).
-- Validation automatique 1 h après le dépôt (0881).
-- Le jeton de l'agent est posé à part (empreinte seulement, jamais en clair).
-- ✅ Appliquée le 2026-12-01 (MCP). Additive, idempotente.

set lock_timeout = '5s';

insert into public.labels (slug, nom, couleur, genre, application_id)
select 'recetas_calyra', 'recetas_calyra', '#8DB36B', 'femme', a.id
from public.applications a
where a.slug = 'calyra'
on conflict (slug) do nothing;

insert into public.label_applications (label_id, application_id)
select l.id, a.id
from public.labels l
join public.applications a on a.slug = 'calyra'
where l.slug = 'recetas_calyra'
on conflict (label_id, application_id) do nothing;

insert into public.pods (slug, nom, label_id, auto_validation, auto_validation_heures, langues, langues_pretes)
select 'remakes_recetas', 'Remakes @recetassaludables_3 + @diyetteyz (Calyra)', l.id, true, 1, array['es'], array['es']
from public.labels l
where l.slug = 'recetas_calyra'
on conflict (slug) do nothing;

-- Les 7 langues ouvertes par le déclencheur (es, en, hu, sr, it, ro, pt-BR le
-- 01/12), prêtes (rc-001 et rc-002 traduits dans les sept).
update public.pods
   set langues_pretes = array['es', 'en', 'hu', 'sr', 'it', 'ro', 'pt-BR']
 where slug = 'remakes_recetas'
   and langues_pretes = array['es'];

update public.reglages
   set valeur = jsonb_set(valeur, '{garde_fous,meme_famille_jours_labels,recetas_calyra}', '6'::jsonb)
 where cle = 'bleo'
   and valeur->'garde_fous' ? 'meme_famille_jours_labels'
   and not (valeur->'garde_fous'->'meme_famille_jours_labels' ? 'recetas_calyra');
