-- 1117 : le podz 71 « Remakes @fluencytok (Bovary) », label 100 % podz
-- fluency_bovary, Bovary seule, genre homme (demande d'Adrien du 16/12).
--
-- @fluencytok (anglais, ~4 000 abonnés, 59 slideshows sur 61 posts relevés,
-- 1,4 M pour le meilleur) : des classements d'histoire et d'éloquence sur
-- blanc en 4:5 (« The hardest lines ever spoken in history ranked », « The 5
-- greatest speeches ever delivered, ranked »), un titre et un paragraphe en
-- Hanken Grotesk au-dessus d'un tableau ou d'une photo d'archive, et au milieu
-- SA slide de pub pour son appli (Rhetoric: Speak Better).
--
-- Le remake (sans IA) garde SES slides entières (ses tableaux, ses photos) ;
-- seuls ses textes sont réécrits dans chaque langue. SA slide de pub devient
-- LA slide Bovary : EXACTEMENT son texte (titre et paragraphe), « Rhetoric »
-- remplacé par « Bovary », la capture de Rhetoric remplacée par une vraie
-- capture de Bovary (sa fiche App Store, dans la langue), sa carte noire de
-- l'App Store refaite avec le logo, le nom et le sous-titre de Bovary dans la
-- langue (App Store Connect).
--
-- Bovary est encore INACTIVE (1106) : rien n'est publié tant qu'elle ne l'est
-- pas ; le stock se prépare.
--
-- ✅ Appliquée le 2026-12-16 (MCP), puis podz_modele('remakes_fluencytok', 'fluencytok', 'ajouter') :
--   relevé par podz_modele (61 posts, 59 prouvés).
--
-- Retour arrière :
--   delete from public.pods where slug = 'remakes_fluencytok';
--   delete from public.angles_placement where label_id = (select id from public.labels where slug = 'fluency_bovary');
--   delete from public.label_applications where label_id = (select id from public.labels where slug = 'fluency_bovary');
--   delete from public.labels where slug = 'fluency_bovary';

set lock_timeout = '5s';

insert into public.labels (slug, nom, couleur, genre, application_id)
select 'fluency_bovary', 'fluency_bovary', '#D94F7E', 'homme', a.id
from public.applications a
where a.slug = 'bovary'
on conflict (slug) do nothing;

insert into public.label_applications (label_id, application_id)
select l.id, a.id
from public.labels l
join public.applications a on a.slug = 'bovary'
where l.slug = 'fluency_bovary'
on conflict (label_id, application_id) do nothing;

insert into public.pods (slug, nom, label_id, auto_validation, auto_validation_heures, langues, langues_pretes, modeles)
select 'remakes_fluencytok', 'Remakes @fluencytok (Bovary)', l.id, true, 1, array['en'], array['en'], array['fluencytok']
from public.labels l
where l.slug = 'fluency_bovary'
on conflict (slug) do nothing;

insert into public.angles_placement (label_id, application_id, texte, statut)
select l.id, a.id,
  'The model''s own app ad slide (Rhetoric: Speak Better, one slide in the middle of the ranking) BECOMES the Bovary slide, at the same place and in his style: EXACTLY his wording (his title, his paragraph, his underlined "That''s why I use…"), with Bovary in place of Rhetoric; a real Bovary screenshot (its App Store page, in the language) in place of his Rhetoric screenshot; his black App Store card with the Bovary logo, its store name and subtitle in the language (for example "Bovary: Learn New Words", "Daily vocabulary in 1 minute"). Name Bovary only there. No other app named, no price, no link.',
  'actif'
from public.labels l
join public.applications a on a.slug = 'bovary'
where l.slug = 'fluency_bovary'
  and not exists (select 1 from public.angles_placement x where x.label_id = l.id and x.application_id = a.id and x.statut = 'actif');

update public.reglages
   set valeur = jsonb_set(valeur, '{garde_fous,meme_famille_jours_labels,fluency_bovary}', '6'::jsonb)
 where cle = 'bleo'
   and valeur->'garde_fous' ? 'meme_famille_jours_labels'
   and not (valeur->'garde_fous'->'meme_famille_jours_labels' ? 'fluency_bovary');
