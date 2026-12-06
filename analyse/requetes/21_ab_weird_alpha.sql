-- 21 : A/B weird_alpha (go de Max le 5/12). Groupes : analyse/outils/ab-weird-alpha-2026-12-05/groupes.json.
-- Le label alpha_male a été ajouté le 5/12 aux 23 comptes « test » (ils gardent weird_alpha) ;
-- les 22 « temoin » n'ont que weird_alpha. Plans concernés : du 7/12 au 20/12 inclus ; lecture le
-- 22/12 (passages mûrs à J+2). Avant (21 jours) : test 875 vues médianes, 1,95 % à 10 k ;
-- témoin 824 vues, 1,86 %.
--
-- (1) Lecture : par groupe, puis dans le groupe test par label du contenu posté.
with test(id) as (values
  ('d8815e1a-81d7-4a00-b659-56972d4feaa9'::uuid), ('992b6b70-9a7d-4351-9ae5-cf10aabe5d22'), ('646d36e4-085b-4719-82ea-da3eacface60'),
  ('4ba973ad-4d54-44f7-90d9-70c2fea25800'), ('5f183b84-4e4a-41c9-809f-e223d8d68ed6'), ('6bb80566-8334-4bb3-98c2-a8d2d6dd0e66'),
  ('4121812d-98f6-4d10-a917-0b7f37c35ba2'), ('ac726387-fdeb-4dbd-bb94-e67476c888c0'), ('df2f54dd-bbe4-4a09-b5fa-d55e736033cb'),
  ('996bae72-406f-4c28-ba74-76aa8faa655a'), ('766d8887-c45d-40f9-b159-b767a29cb7fd'), ('f65706d5-1022-4671-9b33-01a317a9e632'),
  ('e0db6f98-1eca-48b0-9b1d-6365a1b2418d'), ('6832365b-ad37-439f-bbae-1e04992ce13c'), ('86af1c1b-4409-4b9f-bb0a-9ab34f0f2b1b'),
  ('f05ffedd-d221-4a71-908f-dba7d549c59a'), ('1a9f5086-e018-4258-b04b-5922bb94f2c4'), ('ac28cfa5-429e-4045-9e5f-0bfd9fd1158b'),
  ('e3b0accb-1324-4008-8121-7cc7616deea6'), ('d571a027-9312-40b3-b43e-d7fdf7da916b'), ('b6d88833-44a4-4527-b543-3050ab4cbda4'),
  ('dad87109-aac2-402c-a8f4-dac5c2c7d51a'), ('75a0a514-e28b-4dca-90dd-79173df7d128')),
temoin(id) as (values
  ('d769e716-7aff-43d9-bd42-6eb3923e891c'::uuid), ('37a7fa14-e9b7-42ea-bd43-f4ab47010c23'), ('4606f325-84b7-402b-a4e6-ab51249dacd6'),
  ('800df517-03af-496c-95c6-672203b2807e'), ('ced0125b-dae7-49e6-be36-11f095bc2a29'), ('626539bd-4971-426d-a619-0e89268f5fc2'),
  ('b1d36354-47bc-4fd8-815d-c08f0826aba2'), ('fbc1ca4f-7832-4d5c-957a-747e29c40be6'), ('f8ebb2e3-2315-4fdb-998a-f8645f6d189c'),
  ('7d168b61-2144-4d6e-9368-86978d3a15e2'), ('40e48726-7c39-4b2c-9e53-5a6c874ce5b3'), ('85edcc89-51f9-40c3-93d6-562eb108db79'),
  ('c8f0ea65-56d8-4b7e-9230-5c388982f0e7'), ('c5c3ea6a-1538-4508-ada0-53d85cf9a69b'), ('9ce8dd0d-9bfa-4ca8-828c-2636a9cfa489'),
  ('8669ed86-dcd4-48b1-af0d-a07d2dfd503a'), ('83c17592-3a08-44ff-b9f8-e333639a4276'), ('7796453d-3278-41c6-9b2b-e93cb9516771'),
  ('170cacd7-0e7e-403f-af0a-c417c1132a12'), ('5053d189-304b-40c1-81a1-8b2774469740'), ('21034089-4b01-4d66-9c94-5c7c0b39a078'),
  ('47e2210f-e746-4349-9eab-fac629c4d9b3')),
g as (select 'test' as groupe, id from test union all select 'temoin', id from temoin),
p as (
  select g.groupe, p.compte_id, p.vues,
         (select l.nom from contenu_labels cl join labels l on l.id = cl.label_id
           where cl.contenu_id = p.contenu_id order by l.nom limit 1) as label_contenu
    from g
    join passages p on p.compte_id = g.id
   where p.statut = 'publie' and not coalesce(p.est_rappel, false) and p.vues is not null
     and p.date_publication_prevue between date '2026-12-07' and date '2026-12-20'
     and p.publie_at <= now() - interval '48 hours'
)
select groupe, coalesce(label_contenu, '(tous)') as label_contenu, count(*) as passages,
       count(distinct compte_id) as comptes,
       percentile_cont(0.5) within group (order by vues)::int as mediane,
       round(100.0 * avg((vues >= 10000)::int), 2) as pct_10k
  from p
 group by grouping sets ((groupe), (groupe, label_contenu))
 order by groupe, label_contenu nulls first;

-- (2) Retour en arrière (si le test ne gagne pas) : retirer alpha_male des 23 comptes test.
-- delete from compte_labels
--  where label_id = (select id from labels where nom = 'alpha_male')
--    and compte_id in (<les 23 id du groupe test ci-dessus>);
