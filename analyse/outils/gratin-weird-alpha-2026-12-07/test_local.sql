-- Test local (Postgres 16) : un tirage miniature qui contient les 7 blocs de 0997, avant et après remplacement, sur des données fictives. psql -f test_local.sql

drop table if exists reglages, labels, contenu_labels, passages, val_src, tests_src, creneaux_src cascade;
create table reglages (cle text, valeur jsonb);
insert into reglages values ('bleo', '{"gratin": {"labels": {"weird-alpha": "2026-12-11"}, "dix_k_jours": 30}}');
create table labels (id uuid primary key, slug text, nom text);
insert into labels values ('00000000-0000-0000-0000-0000000000a1','weird-alpha','weird_alpha'), ('00000000-0000-0000-0000-0000000000a2','alpha-male','alpha_male');
create table contenu_labels (contenu_id uuid, label_id uuid);
insert into contenu_labels values ('00000000-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-0000000000a1'),('00000000-0000-0000-0000-0000000000c2','00000000-0000-0000-0000-0000000000a1'),('00000000-0000-0000-0000-0000000000c3','00000000-0000-0000-0000-0000000000a1'),('00000000-0000-0000-0000-0000000000c4','00000000-0000-0000-0000-0000000000a2'),('00000000-0000-0000-0000-0000000000c5','00000000-0000-0000-0000-0000000000a1'),('00000000-0000-0000-0000-0000000000c6','00000000-0000-0000-0000-0000000000a1');
create table passages (contenu_id uuid, statut text, est_rappel boolean, vues int, publie_at timestamptz);
insert into passages values ('00000000-0000-0000-0000-0000000000c1','publie',false,12000, now()-interval '10 days'),
  ('00000000-0000-0000-0000-0000000000c2','publie',false,50000, now()-interval '50 days'), ('00000000-0000-0000-0000-0000000000c3','publie',false,900, now()-interval '5 days'),
  ('00000000-0000-0000-0000-0000000000c4','publie',false,15000, now()-interval '60 days');
create table val_src (contenu_id uuid, langue text, valeur numeric, etat text, label_id uuid, n_post int);
insert into val_src values ('00000000-0000-0000-0000-0000000000c1','fr',2,'juge','00000000-0000-0000-0000-0000000000a1',0), ('00000000-0000-0000-0000-0000000000c2','fr',5,'juge','00000000-0000-0000-0000-0000000000a1',0), ('00000000-0000-0000-0000-0000000000c3','fr',4,'juge','00000000-0000-0000-0000-0000000000a1',0),
  ('00000000-0000-0000-0000-0000000000c2','en',5,'juge','00000000-0000-0000-0000-0000000000a1',0), ('00000000-0000-0000-0000-0000000000c3','en',4,'juge','00000000-0000-0000-0000-0000000000a1',0), ('00000000-0000-0000-0000-0000000000c6','en',9,'a_juger','00000000-0000-0000-0000-0000000000a1',0),
  ('00000000-0000-0000-0000-0000000000c4','de',1,'juge','00000000-0000-0000-0000-0000000000a2',0), ('00000000-0000-0000-0000-0000000000c3','de',3,'juge','00000000-0000-0000-0000-0000000000a1',0);
create table tests_src (contenu_id uuid, est_podz boolean, besoin int, label_id uuid);
insert into tests_src values ('00000000-0000-0000-0000-0000000000c5',false,2,'00000000-0000-0000-0000-0000000000a1'), ('00000000-0000-0000-0000-0000000000c6',true,2,'00000000-0000-0000-0000-0000000000a1'), ('00000000-0000-0000-0000-0000000000c7',false,2,'00000000-0000-0000-0000-0000000000a2');
create table creneaux_src (compte_id text, creneau int, langue text, contenu_id uuid, label_id uuid, relache text, file text);
insert into creneaux_src values ('A',1,'fr',null,null,null,null), ('A',2,'fr',null,null,null,null),
  ('B',1,'en',null,null,null,null), ('C',1,'de',null,null,null,null);

-- AVANT
create or replace function t_tirage(v_jour date) returns jsonb language plpgsql as $f$
declare
  reg jsonb;
  v_debut_jour timestamptz := v_jour::timestamp at time zone 'Europe/Paris';
  v_seuil_10k numeric := 10000;
  v_passages_test integer := 2;
  v_j_contenu integer := 14;
  v_choix uuid; v_niveau integer;
  rs record;
  v_tests_ng integer := 0;
  v_resume jsonb;
begin
  select valeur into reg from reglages where cle = 'bleo';
  create temp table bt_val on commit drop as select * from val_src;
  create temp table bt_tests on commit drop as select * from tests_src;
  create temp table bt_creneaux on commit drop as select * from creneaux_src;
  create temp table bt_hist (compte_id text, contenu_id uuid, jour date) on commit drop;
  -- 0992 : les contenus déjà placés dans le plan se cherchent souvent par contenu.
  create index on bt_creneaux (contenu_id);

  for rs in select * from bt_creneaux where contenu_id is null order by compte_id, creneau loop
      v_choix := null;
      for niveau in 0..6 loop
        select v.contenu_id into v_choix from bt_val v
         where v.langue = rs.langue
           and (v.etat = 'juge' or (niveau >= 4 and v.etat = 'a_juger')) and v.valeur > 0
           and not exists (select 1 from bt_hist h where h.compte_id = rs.compte_id and h.contenu_id = v.contenu_id
             and abs(h.jour - v_jour) < case when niveau >= 6 then 1 else v_j_contenu end)
         order by v.valeur desc limit 1;
        if v_choix is not null then v_niveau := niveau; exit; end if;
      end loop;
      continue when v_choix is null;
      update bt_creneaux set contenu_id = v_choix,
             label_id = (select label_id from bt_val where contenu_id = v_choix and langue = rs.langue),
             file = (select case when etat = 'a_juger' then 'juger' else 'valeur' end from bt_val where contenu_id = v_choix and langue = rs.langue),
             relache = case v_niveau when 0 then null when 4 then 'hors_file' when 5 then 'perdant'
                                     else 'tout' end
       where compte_id = rs.compte_id and creneau = rs.creneau;
      insert into bt_hist values (rs.compte_id, v_choix, v_jour);
  end loop;
  v_resume := jsonb_build_object(
    'x', 1,
    'tests_a_placer', (select coalesce(sum(greatest(besoin, 0)), 0) from bt_tests),
    'besoins', (select jsonb_object_agg(contenu_id, besoin) from bt_tests),
    'plan', (select jsonb_agg(jsonb_build_array(compte_id, creneau, contenu_id, relache) order by compte_id, creneau) from bt_creneaux));
  return v_resume;
end $f$;

select 'avant', jsonb_pretty(t_tirage(date '2026-12-09'));

-- APRÈS
create or replace function t_tirage(v_jour date) returns jsonb language plpgsql as $f$
declare
  reg jsonb;
  v_debut_jour timestamptz := v_jour::timestamp at time zone 'Europe/Paris';
  v_seuil_10k numeric := 10000;
  v_passages_test integer := 2;
  v_j_contenu integer := 14;
  v_choix uuid; v_niveau integer;
  rs record;
  v_tests_ng integer := 0;
  v_gratin_labels uuid[];
  v_gratin_jours integer;
  v_resume jsonb;
begin
  select valeur into reg from reglages where cle = 'bleo';
  create temp table bt_val on commit drop as select * from val_src;
  create temp table bt_tests on commit drop as select * from tests_src;
  create temp table bt_creneaux on commit drop as select * from creneaux_src;
  create temp table bt_hist (compte_id text, contenu_id uuid, jour date) on commit drop;
  -- 0992 : les contenus déjà placés dans le plan se cherchent souvent par contenu.
  create index on bt_creneaux (contenu_id);

  -- 0997 (P104) : le gratin d'un label avant sa fermeture (gratin.labels : slug → dernier jour visé).
  -- Seuls les contenus du label à 10 k depuis gratin.dix_k_jours sont tirés ; les autres attendent le
  -- repli 7. Pas de test pour ses contenus de podz, un seul passage de test pour ses imports.
  v_gratin_jours := coalesce((reg->'gratin'->>'dix_k_jours')::int, 30);
  v_gratin_labels := coalesce(array(
    select l.id from labels l
     where l.slug is not null
       and coalesce(reg->'gratin'->'labels', '{}'::jsonb) ? l.slug
       and v_jour <= (reg->'gratin'->'labels'->>l.slug)::date), '{}');
  alter table bt_val add column hors_gratin boolean not null default false;
  if cardinality(v_gratin_labels) > 0 then
    update bt_val v
       set hors_gratin = true
     where exists (select 1 from contenu_labels cl
                    where cl.contenu_id = v.contenu_id and cl.label_id = any(v_gratin_labels))
       and not exists (select 1 from passages p
                        where p.contenu_id = v.contenu_id and p.statut = 'publie'
                          and not coalesce(p.est_rappel, false) and p.vues >= v_seuil_10k
                          and p.publie_at >= v_debut_jour - make_interval(days => v_gratin_jours));
    delete from bt_tests t
     where t.est_podz
       and exists (select 1 from contenu_labels cl
                    where cl.contenu_id = t.contenu_id and cl.label_id = any(v_gratin_labels));
    update bt_tests t
       set besoin = t.besoin - greatest(v_passages_test - 1, 0)
     where not t.est_podz
       and exists (select 1 from contenu_labels cl
                    where cl.contenu_id = t.contenu_id and cl.label_id = any(v_gratin_labels));
  end if;

  for rs in select * from bt_creneaux where contenu_id is null order by compte_id, creneau loop
      v_choix := null;
      -- 0997 (P104) : repli 7, les contenus hors gratin (vide sans gratin).
      for niveau in 0..7 loop
        select v.contenu_id into v_choix from bt_val v
         where v.langue = rs.langue
           and (v.etat = 'juge' or (niveau >= 4 and v.etat = 'a_juger')) and v.valeur > 0
             -- 0997 (P104) : un contenu hors gratin seulement au repli 7, et jamais à juger.
             and (not v.hors_gratin or (niveau >= 7 and v.etat = 'juge'))
           and not exists (select 1 from bt_hist h where h.compte_id = rs.compte_id and h.contenu_id = v.contenu_id
             and abs(h.jour - v_jour) < case when niveau = 6 then 1 else v_j_contenu end)
         order by v.valeur desc limit 1;
        if v_choix is not null then v_niveau := niveau; exit; end if;
      end loop;
      continue when v_choix is null;
      update bt_creneaux set contenu_id = v_choix,
             label_id = (select label_id from bt_val where contenu_id = v_choix and langue = rs.langue),
             file = (select case when etat = 'a_juger' then 'juger' else 'valeur' end from bt_val where contenu_id = v_choix and langue = rs.langue),
             relache = case v_niveau when 0 then null when 4 then 'hors_file' when 5 then 'perdant' when 6 then 'tout'
                                     else 'hors_gratin' end
       where compte_id = rs.compte_id and creneau = rs.creneau;
      insert into bt_hist values (rs.compte_id, v_choix, v_jour);
  end loop;
  v_resume := jsonb_build_object(
    'x', 1,
    -- 0997 (P104) : par label du gratin, les créneaux, les tests et ceux pris hors gratin.
    'gratin', (select coalesce(jsonb_object_agg(l.nom, jsonb_build_object(
                         'creneaux', z.n, 'tests', z.t, 'hors_gratin', z.hg)), '{}'::jsonb)
                 from (select sc.label_id, count(*) as n,
                              count(*) filter (where sc.file = 'juger') as t,
                              count(*) filter (where sc.relache = 'hors_gratin') as hg
                         from bt_creneaux sc
                        where sc.label_id = any(v_gratin_labels)
                        group by sc.label_id) z
                 join labels l on l.id = z.label_id),
    'tests_a_placer', (select coalesce(sum(greatest(besoin, 0)), 0) from bt_tests),
    'besoins', (select jsonb_object_agg(contenu_id, besoin) from bt_tests),
    'plan', (select jsonb_agg(jsonb_build_array(compte_id, creneau, contenu_id, relache) order by compte_id, creneau) from bt_creneaux));
  return v_resume;
end $f$;

select 'pendant', jsonb_pretty(t_tirage(date '2026-12-09'));
select 'apres la date', jsonb_pretty(t_tirage(date '2026-12-12'));
