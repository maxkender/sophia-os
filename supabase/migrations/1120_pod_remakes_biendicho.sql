-- 1120 : le podz 74 « Remakes @biendicho.app (Bovary) », label 100 % podz
-- biendicho_bovary, Bovary seule, sans genre (demande d'Adrien du 17/12).
--
-- @biendicho.app (espagnol, ~25 600 abonnés, 23 posts depuis fin octobre,
-- presque que des diaporamas en 9:16 ; « El español bonito, una palabra a la
-- vez ») tient deux formats :
-- - le « caballero » (son meilleur, 458 k ; puis 35 k, 24 k, 19 k) : un
--   portrait peint de gentilhomme à perruque, le même sur chaque slide, et
--   dessus, en TikTok Sans blanc liseré de noir, « en vez de «aguas» » en haut
--   et « di «Le ruego extreme precauciones, pues el peligro acecha.» » en bas :
--   l'argot du quotidien, puis sa version pompeuse ;
-- - la « carte » (208 k, 120 k, 63 k…) : vert sapin uni, DM Serif Display et
--   Inter crème et saumon, « deja de decir «muy» », un mot par slide (« en vez
--   de «muy limpio» » barré, « di Impoluto », syllabes, définition, exemple),
--   et en DERNIÈRE slide SA marque (son logo « b », « Envíaselo a… »,
--   « Sígueme para hablar cada día mejor · @biendicho.app ») : son appli à
--   elle (Bien Dicho), concurrente directe de Bovary.
--
-- Le remake (sans IA) refait SA mise en page au pixel : ses cartes sont du
-- texte sur un aplat (refaites entières) ; ses portraits deviennent des
-- portraits du domaine public du Met (Open Access, CC0). Dans chaque langue,
-- l'argot et les mots DE la langue. Sa slide de marque devient LA slide
-- Bovary : son texte, son « Sígueme… » devenu « Descarga Bovary para hablar
-- cada día mejor », le logo de Bovary et le badge App Store dans la langue.
-- Le « caballero » n'a pas de slide de marque : une slide Bovary y est AJOUTÉE
-- à la fin, dans le même gabarit. Sa marque en haut (« bien dicho »,
-- « @biendicho.app ») devient celle de Bovary ou disparaît.
--
-- ✅ Appliquée le 2026-12-17 (MCP), puis podz_modele('remakes_biendicho', 'biendicho.app', 'ajouter').
--
-- Retour arrière :
--   delete from public.pods where slug = 'remakes_biendicho';
--   delete from public.angles_placement where label_id = (select id from public.labels where slug = 'biendicho_bovary');
--   delete from public.label_applications where label_id = (select id from public.labels where slug = 'biendicho_bovary');
--   delete from public.labels where slug = 'biendicho_bovary';

set lock_timeout = '5s';

insert into public.labels (slug, nom, couleur, genre, application_id)
select 'biendicho_bovary', 'biendicho_bovary', '#103A2E', null, a.id
from public.applications a
where a.slug = 'bovary'
on conflict (slug) do nothing;

insert into public.label_applications (label_id, application_id)
select l.id, a.id
from public.labels l
join public.applications a on a.slug = 'bovary'
where l.slug = 'biendicho_bovary'
on conflict (label_id, application_id) do nothing;

insert into public.pods (slug, nom, label_id, auto_validation, auto_validation_heures, langues, langues_pretes, modeles)
select 'remakes_biendicho', 'Remakes @biendicho.app (Bovary)', l.id, true, 1, array['es'], array['es'], array['biendicho.app']
from public.labels l
where l.slug = 'biendicho_bovary'
on conflict (slug) do nothing;

insert into public.angles_placement (label_id, application_id, texte, statut)
select l.id, a.id,
  'The model''s own brand slide (Bien Dicho, the LAST slide of her green "card" posts) BECOMES the Bovary slide, at the same place and in her style (her deep green, her serif title, her coral italic line, her cream button): her wording, with her "Follow me to speak better every day · @biendicho.app" becoming "Download Bovary to speak better every day", the Bovary logo in place of hers, and an App Store badge in the language. Her portrait ("caballero") posts have no brand slide: ONE Bovary slide is ADDED at the end, in the same template (the same portrait, "instead of «…»" on top, "say «…Bovary…»" below) with the App Store badge. Her brand mark at the top ("bien dicho", "@biendicho.app") becomes the Bovary name or disappears. Name Bovary in the text only on that slide. No other app named, no price, no link.',
  'actif'
from public.labels l
join public.applications a on a.slug = 'bovary'
where l.slug = 'biendicho_bovary'
  and not exists (select 1 from public.angles_placement x where x.label_id = l.id and x.application_id = a.id and x.statut = 'actif');

update public.reglages
   set valeur = jsonb_set(valeur, '{garde_fous,meme_famille_jours_labels,biendicho_bovary}', '6'::jsonb)
 where cle = 'bleo'
   and valeur->'garde_fous' ? 'meme_famille_jours_labels'
   and not (valeur->'garde_fous'->'meme_famille_jours_labels' ? 'biendicho_bovary');
