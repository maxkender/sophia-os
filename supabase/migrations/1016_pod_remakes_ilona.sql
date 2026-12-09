-- 1016 : podz 60 « Remakes @ilona.pdt (Calyra) » et son label `ilona_calyra`,
--   lancé par Adrien le 08/12 (« fais un label 100%podz pour calyra sur ce compte :
--   @ilona.pdt (l'idée est de remplacer leur derniere slide qui parle de leur app par une app
--   qui dit genre 'eat your skincare, track your macros with calyra app'), et genre asset de
--   l'app et d'un plat healthy »).
--   Modèle : @ilona.pdt (en espagnol, 6,2 k abonnés, 118 diaporamas sur ses 120 derniers
--   posts), des listes glow-up et skincare en 9:16 (« pov: el glow up es solo cuestión de
--   tiempo », 2,6 M vues) : une habitude par slide, une phrase blanche centrée sur une photo ;
--   ses dernières slides montrent une appli de skincare.
--   Le podz refait SES posts, sans IA : ses photos au pixel près (sans visage mis en avant,
--   sans marque), ses textes effacés et réécrits dans la langue du compte ; sa dernière slide
--   d'appli devient la slide Calyra (« mange ton skincare, suis tes macros avec l'appli
--   Calyra » : un plat sain et la vraie carte de l'appli). Règles : pods/CALYRA.md.
-- Label dédié, 100 % podz, qui sert Calyra seule ; genre femme. Compte modèle dans
-- `pods.modeles` (0985) pour le relevé des posts prouvés (0982).
-- PALIER 1 dès la création (0875) : le déclencheur `pods_palier_entree` le met au palier 1 et
-- ouvre 7 langues, sa langue (es) puis les plus recrutées.
-- BLEO : même écart « même famille » que les autres labels 100 % podz (6 jours).
-- Validation automatique 1 h après le dépôt (0881).
-- Le jeton de l'agent est posé à part (empreinte seulement, jamais en clair).
-- Additive, idempotente.
-- ✅ Appliquée le 2026-12-08 (MCP). Vérifié sur la base : le pod remakes_ilona ouvert au palier 1
--   (pods_palier_entree : es, en, hu, sr, it, pt-BR, ro) ; il-001 déposé dans les sept le jour même.

set lock_timeout = '5s';

insert into public.labels (slug, nom, couleur, genre, application_id)
select 'ilona_calyra', 'ilona_calyra', '#C98B6B', 'femme', a.id
from public.applications a
where a.slug = 'calyra'
on conflict (slug) do nothing;

insert into public.label_applications (label_id, application_id)
select l.id, a.id
from public.labels l
join public.applications a on a.slug = 'calyra'
where l.slug = 'ilona_calyra'
on conflict (label_id, application_id) do nothing;

insert into public.pods (slug, nom, label_id, auto_validation, auto_validation_heures, langues, langues_pretes, modeles)
select 'remakes_ilona', 'Remakes @ilona.pdt (Calyra)', l.id, true, 1, array['es'], array['es'], array['ilona.pdt']
from public.labels l
where l.slug = 'ilona_calyra'
on conflict (slug) do nothing;

update public.reglages
   set valeur = jsonb_set(valeur, '{garde_fous,meme_famille_jours_labels,ilona_calyra}', '6'::jsonb)
 where cle = 'bleo'
   and valeur->'garde_fous' ? 'meme_famille_jours_labels'
   and not (valeur->'garde_fous'->'meme_famille_jours_labels' ? 'ilona_calyra');
