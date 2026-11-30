-- 0882 : podz 37 « Originaux @thinkuke (Artura) » et son label `thinkuke_art`,
--   lancé par Adrien le 29/11 DIRECTEMENT AU PALIER 2 (« crée podz artura
--   @thinkuke directement en tier 2, minimum 3 posts déjà traduits dans 14
--   langues et poussés »).
--   Modèle : @thinkuke (en anglais), ses listes « 7 niche habits of
--   superintelligent people » (292,7 k vues) et « 5 niche habits of
--   superintelligent people » (50,5 k) : fond blanc, Google Sans, un titre noir,
--   un court paragraphe, un tableau ; sa slide d'appli en dernier (une carte
--   App Store). Le podz écrit des ORIGINAUX à ce format pour Artura : de vrais
--   tableaux du domaine public (Met), jamais générés ; la dernière habitude
--   porte la carte App Store d'Artura.
-- Label dédié, 100 % podz, qui sert Artura SEULE (label_applications et
-- labels.application_id). Genre nul.
-- PALIER 2 dès la création (0874) : 14 langues, 1 compte par langue. Le palier
-- est posé AVANT le pod, donc le déclencheur `pods_palier_entree` (0875) ne le
-- met pas au palier 1 ; les 14 langues sont celles que l'atelier sait écrire
-- (les plus recrutées sur 28 jours, le grec remplacé par le polonais : Google
-- Sans Flex n'a pas de grec), ouvertes une à une par `podz_langue` (journal
-- `bleo_langues_ouvertes`). Les trois premiers originaux sont livrés dans les
-- quatorze le jour même.
-- BLEO : même écart « même famille » que les autres labels 100 % podz (6 jours).
-- Validation automatique 1 h après le dépôt (0881).
-- Le jeton de l'agent est posé à part (empreinte seulement, jamais en clair).
-- ✅ Appliquée le 2026-11-29 (MCP). Additive, idempotente.

set lock_timeout = '5s';

insert into public.labels (slug, nom, couleur, genre, application_id, palier_podz, palier_podz_depuis)
select 'thinkuke_art', 'thinkuke_art', '#2B2B2B', null, a.id, 2, now()
from public.applications a
where a.slug = 'artura'
on conflict (slug) do nothing;

insert into public.label_applications (label_id, application_id)
select l.id, a.id
from public.labels l
join public.applications a on a.slug = 'artura'
where l.slug = 'thinkuke_art'
on conflict (label_id, application_id) do nothing;

insert into public.podz_paliers_journal (label_id, de, a, par, raison)
select l.id, null, 2, 'claude', jsonb_build_object('regle', 'lancé au palier 2 par Adrien (29/11)')
from public.labels l
where l.slug = 'thinkuke_art'
  and not exists (select 1 from public.podz_paliers_journal j where j.label_id = l.id);

insert into public.pods (slug, nom, label_id, auto_validation, auto_validation_heures, langues, langues_pretes)
select 'originaux_thinkuke', 'Originaux @thinkuke (Artura)', l.id, true, 1, array['en'],
       array['en', 'sr', 'hu', 'it', 'ro', 'de', 'tr', 'lv', 'pt-BR', 'sk', 'cs', 'hr', 'lt', 'pl']
from public.labels l
where l.slug = 'thinkuke_art'
on conflict (slug) do nothing;

-- Les 13 autres langues du palier 2, dans l'ordre des recrues.
select public.podz_langue('originaux_thinkuke', x, 'ouvrir', 'claude',
                          jsonb_build_object('palier', 2, 'regle', 'lancé au palier 2 par Adrien (29/11)'))
  from unnest(array['sr', 'hu', 'it', 'ro', 'de', 'tr', 'lv', 'pt-BR', 'sk', 'cs', 'hr', 'lt', 'pl']) with ordinality t(x, n)
 order by n;

update public.reglages
   set valeur = jsonb_set(valeur, '{garde_fous,meme_famille_jours_labels,thinkuke_art}', '6'::jsonb)
 where cle = 'bleo'
   and valeur->'garde_fous' ? 'meme_famille_jours_labels'
   and not (valeur->'garde_fous'->'meme_famille_jours_labels' ? 'thinkuke_art');
