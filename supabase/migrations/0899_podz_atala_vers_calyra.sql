-- 0899 : les 5 labels de podz qui servaient Atala servent désormais Calyra
-- (Adrien, 01/12 : « tous ces podz doivent passer sur calyra, et plus atala »).
-- Atala est en pause depuis la bascule du 29/11 (0880).
--
--   dos-donts-run   (podz 19 atala)        Atala            -> Calyra
--   wellness-run    (podz 20 wellness)     Atala            -> Calyra
--   built-run       (podz 22 built)        Atala            -> Calyra
--   biomechanic-run (podz 24 biomechanic)  Atala            -> Calyra
--   tracey          (podz 26 tracey)       Atala + Artura   -> Calyra + Artura
--
-- Les angles de placement Atala de ces labels (s'il y en a) restent en base,
-- inutilisés (0285). Rien d'autre ne change : comptes, paliers, langues.
--
-- Retour arrière :
--   insert into public.label_applications (label_id, application_id, pertinence_min)
--   select label_id, '00000000-0000-4000-8000-000000000004', 50 from (values
--     ('b895869c-2c69-4ca9-8ebe-d15335793991'::uuid), ('fe6b1dac-f437-4c54-bd06-602f64992398'),
--     ('24d37b2a-6dd4-4c93-9738-77d71548d089'), ('ca75b4c7-2be1-4674-8769-c47d8191b80f'),
--     ('8d5bc2d0-d41d-41f2-97aa-efb81d941e67')) v(label_id) on conflict do nothing;
--   delete from public.label_applications where application_id = '00000000-0000-4000-8000-000000000006'
--     and label_id in (… les 5 mêmes …);

begin;

with labels_podz(label_id) as (
  values
    ('b895869c-2c69-4ca9-8ebe-d15335793991'::uuid), -- dos-donts-run
    ('fe6b1dac-f437-4c54-bd06-602f64992398'::uuid), -- wellness-run
    ('24d37b2a-6dd4-4c93-9738-77d71548d089'::uuid), -- built-run
    ('ca75b4c7-2be1-4674-8769-c47d8191b80f'::uuid), -- biomechanic-run
    ('8d5bc2d0-d41d-41f2-97aa-efb81d941e67'::uuid)  -- tracey
)
insert into public.label_applications (label_id, application_id, pertinence_min)
select label_id, '00000000-0000-4000-8000-000000000006'::uuid, 50 -- Calyra
  from labels_podz
on conflict do nothing;

delete from public.label_applications
 where application_id = '00000000-0000-4000-8000-000000000004'::uuid -- Atala
   and label_id in (
     'b895869c-2c69-4ca9-8ebe-d15335793991', 'fe6b1dac-f437-4c54-bd06-602f64992398',
     '24d37b2a-6dd4-4c93-9738-77d71548d089', 'ca75b4c7-2be1-4674-8769-c47d8191b80f',
     '8d5bc2d0-d41d-41f2-97aa-efb81d941e67');

-- Vérification : chaque label sert Calyra, plus aucun ne sert Atala.
select l.slug, string_agg(a.slug, ' + ' order by a.slug) as applications
  from public.labels l
  join public.label_applications la on la.label_id = l.id
  join public.applications a on a.id = la.application_id
 where l.id in ('b895869c-2c69-4ca9-8ebe-d15335793991', 'fe6b1dac-f437-4c54-bd06-602f64992398',
                '24d37b2a-6dd4-4c93-9738-77d71548d089', 'ca75b4c7-2be1-4674-8769-c47d8191b80f',
                '8d5bc2d0-d41d-41f2-97aa-efb81d941e67')
 group by l.slug order by l.slug;

commit;
