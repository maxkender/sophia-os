-- 1118 : le podz 72 « Remakes @myvocab (Bovary) », label 100 % podz
-- myvocab_bovary, Bovary seule, genre femme (demande d'Adrien du 16/12).
--
-- @myvocab (anglais, ~25 600 abonnés, que des slideshows, 920 k pour le
-- meilleur) : des listes de vocabulaire anglais sur fond crème en 4:5
-- (« if you know 4 out of 5, your vocabulary is seriously impressive »,
-- « Words that make you sound INTELLIGENT » / « Instead of saying… »), en
-- serif (Cormorant, Fraunces), et en DERNIÈRE slide SA pub pour son appli
-- (MyVocab – Learn new words), concurrente directe de Bovary.
--
-- Le remake (sans IA) garde SES fonds, ses ornements et ses cadres ; seuls ses
-- textes sont réécrits dans chaque langue. SA slide de pub devient LA slide
-- Bovary : EXACTEMENT son texte (« Search “…” on the App Store for more! »,
-- « expand your vocabulary with … »), « MyVocab – Learn new words » remplacé
-- par « Bovary: Learn New Words », sa capture remplacée par une vraie capture
-- de Bovary (sa fiche App Store, dans la langue), sa carte App Store refaite
-- avec le logo, le nom et le sous-titre de Bovary dans la langue.
--
-- Bovary est encore INACTIVE (1106) : rien n'est publié tant qu'elle ne l'est
-- pas ; le stock se prépare.
--
-- ✅ Appliquée le 2026-12-16 (MCP), puis podz_modele('remakes_myvocab', 'myvocab', 'ajouter').
--
-- Retour arrière :
--   delete from public.pods where slug = 'remakes_myvocab';
--   delete from public.angles_placement where label_id = (select id from public.labels where slug = 'myvocab_bovary');
--   delete from public.label_applications where label_id = (select id from public.labels where slug = 'myvocab_bovary');
--   delete from public.labels where slug = 'myvocab_bovary';

set lock_timeout = '5s';

insert into public.labels (slug, nom, couleur, genre, application_id)
select 'myvocab_bovary', 'myvocab_bovary', '#C2668E', 'femme', a.id
from public.applications a
where a.slug = 'bovary'
on conflict (slug) do nothing;

insert into public.label_applications (label_id, application_id)
select l.id, a.id
from public.labels l
join public.applications a on a.slug = 'bovary'
where l.slug = 'myvocab_bovary'
on conflict (label_id, application_id) do nothing;

insert into public.pods (slug, nom, label_id, auto_validation, auto_validation_heures, langues, langues_pretes, modeles)
select 'remakes_myvocab', 'Remakes @myvocab (Bovary)', l.id, true, 1, array['en'], array['en'], array['myvocab']
from public.labels l
where l.slug = 'myvocab_bovary'
on conflict (slug) do nothing;

insert into public.angles_placement (label_id, application_id, texte, statut)
select l.id, a.id,
  'The model''s own app ad slide (MyVocab, always the LAST slide) BECOMES the Bovary slide, at the same place and in her style: EXACTLY her wording ("Search “…” on the App Store for more!", "expand your vocabulary with … and learn more words like these"), with "Bovary: Learn New Words" (or Bovary) in place of "MyVocab – Learn new words" (or MyVocab); a real Bovary screenshot (its App Store page, in the language) in place of her MyVocab screenshot; her App Store card with the Bovary logo, its store name and subtitle in the language. Name Bovary only there. No other app named, no price, no link.',
  'actif'
from public.labels l
join public.applications a on a.slug = 'bovary'
where l.slug = 'myvocab_bovary'
  and not exists (select 1 from public.angles_placement x where x.label_id = l.id and x.application_id = a.id and x.statut = 'actif');

update public.reglages
   set valeur = jsonb_set(valeur, '{garde_fous,meme_famille_jours_labels,myvocab_bovary}', '6'::jsonb)
 where cle = 'bleo'
   and valeur->'garde_fous' ? 'meme_famille_jours_labels'
   and not (valeur->'garde_fous'->'meme_famille_jours_labels' ? 'myvocab_bovary');
