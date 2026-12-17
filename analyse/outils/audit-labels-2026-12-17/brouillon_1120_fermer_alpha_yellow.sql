-- BROUILLON, NON APPLIQUÉ (17/12). Deviendra supabase/migrations/1120_fermer_alpha_yellow.sql après le go.
--
-- 1120 : alpha_male_yellow fermé, son meilleur passe sur alpha_male ; podz 4 et 9 arrêtés (plan validé le 17/12 ;
-- audit analyse/rapports/2026-12-17-audit-labels.md, P116 à P123).
--
-- POURQUOI. yellow ne vit plus que de reposts de vieux gagnants (0,1 jour de tests en stock, podz 4 à 0,2 % de
-- posts à 10 k en décembre) ; ses sources donnent encore un peu (king.sokas, aesthetico7647, scaling.7). Le podz 9
-- s'effondre aussi (2,9 % sur 14 jours, contre 10,5 à 17 % pour les imports d'alpha_male). On garde le meilleur
-- de yellow sur alpha_male et on arrête les deux podz.
--
-- CE QUE FAIT LA MIGRATION, dans cet ordre (les contenus avant les comptes) :
--   1. CONTENUS. Les familles BLEO de 14 contenus « ancres » passent de yellow sur alpha_male, avec tous leurs
--      contenus (27) : les 10 gagnants frais des imports (un 10 k dans les 7 derniers jours), le gagnant récent du
--      podz 4 (73692491, dernier 10 k le 9/12), et les 3 imports de king.sokas pas encore jugés. Leurs familles
--      contiennent aussi des variantes écrites par le podz 4 sur la même accroche : elles suivent leur famille.
--      Comme label_fusionner (1075) : une famille dont l'accroche existe déjà dans alpha_male la rejoint (ce4de436
--      → c18907c2, qui devient gagnante : un verdict gagnant ne se perd pas), la famille vidée est close et reste
--      sur yellow ; les autres changent de label et prennent le thème proche d'alpha_male (bleo_tete_theme), sinon
--      deviennent leur propre thème ; leurs contenus chauds (bleo_chauds) suivent.
--   2. LES 38 REFUSÉS À REPRENDRE (requête 12 de analyse/outils/audit-labels-2026-12-17/requetes.sql) : refusés
--      avant le changement d'angle du 7/12 à 16 h 01, au moins 10 k vues chez la source, sources fortes
--      (king.sokas 19, daily.geez 11, fremrag 4, millyjhino 3, stonemag.co 1). Ils passent sur alpha_male et
--      repartent dans la file d'import (lot ccd5d9ee-0631-4f6c-92c8-bf9172498995) : même contenu, pertinence et
--      note refaites avec l'angle d'aujourd'hui (reouvrirContenuPourReimport).
--   3. PODZ. originaux_alpha_yellow (4) et originaux_alpha_male (9) : guichet fermé (pods.actif = false), validation
--      automatique décochée. Aucune livraison en attente (dernière le 9/12). Leurs contenus restent en base ; ceux du
--      podz 9 restent servis par BLEO tant que la règle P118 (ne plus récolter les vieux non-gagnants) n'est pas
--      codée : pas d'interrupteur pour ça, la fermeture de famille est recalculée chaque nuit (0608).
--   4. COMPTES. Les 67 comptes actifs de yellow le quittent, un par un, par compte_deplacer (journal
--      comptes_deplacements, annulable) : les 41 qui ont un post mûr vont sur alpha_male, les 26 sans post mûr sur
--      psycho_alpha_male. sofia.cultura4148 porte déjà alpha_male : yellow lui est seulement retiré (comme
--      zoe.air576 en 1109).
--   5. FERMETURE. yellow est fermé pour Sophia : sa clé sort de labels_ouverts_app (l'ouverture forcée l'emporte
--      sur la fermeture, estFerme) et entre dans labels_fermes_app. Plus aucun compte, même neuf, ne le reçoit.
--   6. SOURCES, en dernier. king.sokas, stonemag.co et aesthetico7647 importent désormais dans alpha_male. Leurs
--      ANCIENS contenus restent sur yellow : le déclencheur compte_reference_labels_propager, qui recopie les labels
--      d'une source sur tous ses contenus, est coupé le temps du geste (sinon ~120 vieux contenus, dont 12 gagnants
--      usés de stonemag.co, partiraient sur alpha_male). Le couper bloque les écritures sur compte_reference_labels
--      jusqu'à la fin de la transaction : d'où cette étape en dernier. Les 10 autres sources yellow sont éteintes
--      (is_active = false : plus de mise à jour du lundi) : masonmffvbf, celonstudio, ascendmotionx, scaling.7 et
--      6 anciennes qui n'importent plus rien depuis l'automne.
-- Sauvegarde de l'état d'avant : table sauvegarde_1120_alpha. Idempotente : une deuxième passe ne change rien.
-- Pas pendant les créneaux de nuit (21 h 50 – 23 h 15 et 3 h 55 – 4 h 15 UTC).
--
-- Retour arrière : analyse/outils/audit-labels-2026-12-17/brouillon_1120_retour.sql (yellow rouvert, déplacements de
-- comptes annulés, podz rouverts, sources, familles, labels et contenus chauds d'avant ; les réimports déjà passés
-- restent ce qu'ils sont devenus).
--
-- Essai du 17/12 sur une copie locale des lignes touchées (Postgres 16, fonctions et déclencheurs copiés de la
-- prod, effets de bord hors sujet bouchonnés) : la migration passe, une deuxième passe ne change rien, et la
-- migration suivie du retour rend l'état d'avant (seul le journal des 66 déplacements annulés reste).

set lock_timeout = '5s';

create table if not exists public.sauvegarde_1120_alpha (
  objet text not null,
  cle text not null,
  avant jsonb not null,
  sauve_le timestamptz not null default now(),
  primary key (objet, cle)
);
comment on table public.sauvegarde_1120_alpha is
  'État d''avant la migration 1120 (fermeture d''alpha_male_yellow, 17/12) : familles, contenus, contenus chauds, sources, podz et réglage, pour le retour arrière.';

do $$
declare
  v_sophia constant uuid := '00000000-0000-4000-8000-000000000001';
  v_y constant uuid := '4dfc3237-b289-4c1f-b580-28e06094ee2e';    -- alpha_male_yellow
  v_am constant uuid := 'bc6fe52d-b6dd-45dd-9610-9abf89aa5e68';   -- alpha_male
  v_pam constant uuid := 'c58badb4-61cd-4728-b2bc-9bab037a889f';  -- psycho_alpha_male
  v_lot constant uuid := 'ccd5d9ee-0631-4f6c-92c8-bf9172498995';  -- lot des 38 réimports
  v_cle jsonb := to_jsonb('00000000-0000-4000-8000-000000000001:4dfc3237-b289-4c1f-b580-28e06094ee2e'::text);
  v_ancres constant uuid[] := array[
    -- 10 gagnants frais des imports yellow (un 10 k dans les 7 derniers jours au 17/12)
    '006e901e-0efd-4319-97d3-e92de4daab2e', '59159efa-390c-4fb1-8ec2-7ad89a22ac40',  -- aesthetico7647
    '7f0c74b3-9de3-4c2a-8bfc-513d643f87bf', 'a8d9132e-f86b-42d4-9355-18a70a80e981',  -- king.sokas
    'b2c52d8c-e1cb-4741-b187-14ef5b94b6b9', 'b95d65d1-0d9f-4fe9-a9e1-4ab06e64fa87',
    'c4f63f64-ea95-4003-a3e4-24ad67b494de', 'efd130cd-879f-4aad-b479-9e470c910c19',
    '2ce6e2f4-688d-4a61-9566-edc67c761d0d', 'a135380c-03b4-4eff-ac61-f5c0929b4214',  -- scaling.7
    -- le gagnant récent du podz 4 (dernier 10 k le 9/12)
    '73692491-2879-470e-86cc-783d191029bb',
    -- les 3 imports de king.sokas pas encore jugés
    '1710c73e-16a0-4f72-a651-7bdc90876d7d', '398dcb46-fff3-4e93-81a4-862cc2b507b1',
    '2cfbb965-b3d0-40be-99e6-9609e9678a01']::uuid[];
  v_relances constant uuid[] := array[
    -- daily.geez (11)
    'b89bb2e2-c9c0-4090-bfb9-29be85ccb521', 'b806425f-a328-477d-8a26-b97071cf22f8', '2f0075e4-b97b-4b15-bfcb-4e8262b7e274',
    '4e1f034c-606e-46e6-9c04-f9e0d35eea5a', 'e7a8af7d-8f43-48ea-a507-bf69c3f432b3', 'b7e41cad-0427-416a-a8eb-c5f712650ecd',
    'd904d9d6-cbc9-415c-8a56-ae9916ae88e0', 'be1060c4-1848-482b-881b-adf92f514389', 'a245ea83-a77a-4764-9738-9ad82dba0dc4',
    '9b0d9952-e5e1-4279-88d4-50c05b3624c5', 'd52e7d93-4aa4-4266-9bb2-82eeda6e324f',
    -- fremrag (4)
    '3d0dc262-73b5-4588-bf99-2b4ceeaea1c4', '2e227765-534f-4ab6-b796-fd0fc8891a36', '8c865c04-23ec-4b70-bd09-364ceb03c895',
    '3d8d7a18-59f8-4360-8b8b-8a7ef741871d',
    -- king.sokas (19)
    '60cd106f-31df-49dc-9c37-8d188de60a85', '59650986-50c2-443e-8def-0553ad4f8aba', '70d4939a-daee-4ad1-a362-09b0aaea07ac',
    '2721efc6-742a-4680-82c6-e010a6bb6884', 'da45ef0e-6335-46c8-beee-af1d9d935406', '1ac22299-ab38-4f05-9124-a0abf3242cde',
    '0c372308-0d89-4c72-98e5-7f4312dafc67', '491a83c8-0260-4f19-9898-1906b77eca50', '44f575f5-56f0-4469-b313-7d0867438d72',
    '3fb3674d-d1d8-4b3c-bf3d-0f1ea15771d4', 'a72dfebd-3d0a-49bf-a815-fde9fdda7cfc', '4da7ab4d-30f8-42ce-94d4-2de60c0df6e5',
    '0f8aa200-054d-4045-b44d-a404bcd455d6', '54416e53-5d7c-4d0f-91bf-2441944b1fa6', '2e4a8468-146a-41ea-bf79-8ff9cea3a4fa',
    '1a698cdf-c9b3-4506-ab48-f34793713774', '591cae48-9eca-47ab-a9c7-87d34d000f56', 'd47dec58-5a49-4240-a8ec-8af534d40321',
    '6677c558-61eb-4d94-ae27-9e3fad81e352',
    -- millyjhino (3)
    'e4a96421-0ae8-4637-b0e8-736648f9cde2', '8bbd1e71-645c-4b9a-b583-71ccc84c729c', '2118a7af-f08a-4f8c-8fee-02d561a22080',
    -- stonemag.co (1)
    '6fc655f1-e17d-4165-a806-a09ba4a36619']::uuid[];
  v_familles uuid[];
  v_contenus uuid[];
  v_a_relancer uuid[];
  v_reunies jsonb := '[]'::jsonb;
  v_enfiles int;
  v_vers_am int := 0;
  v_vers_pam int := 0;
  v_retires int := 0;
  v_res jsonb;
  rf record;
  r record;
begin
  -- 0. Garde-fous.
  if (select count(*) from labels where id in (v_y, v_am, v_pam)) <> 3 then
    raise exception '1120 : un des trois labels alpha est introuvable';
  end if;
  if cardinality(v_relances) <> 38 or cardinality(v_ancres) <> 14 then
    raise exception '1120 : listes incomplètes (% relances, % ancres)', cardinality(v_relances), cardinality(v_ancres);
  end if;

  -- 1. CONTENUS : les familles des ancres passent sur alpha_male, avec tous leurs contenus.
  select array_agg(distinct c.famille_id) into v_familles
    from contenus c join bleo_familles f on f.id = c.famille_id and f.label_id = v_y
   where c.id = any (v_ancres);
  v_familles := coalesce(v_familles, '{}');
  select coalesce(array_agg(c.id), '{}') into v_contenus from contenus c where c.famille_id = any (v_familles);

  if exists (select 1 from contenu_labels x where x.contenu_id = any (v_contenus) and x.label_id not in (v_y, v_am)) then
    raise exception '1120 : un contenu à déplacer porte un autre label que yellow';
  end if;

  insert into sauvegarde_1120_alpha (objet, cle, avant)
  select 'famille', f.id::text, jsonb_build_object('label_id', f.label_id, 'theme_id', f.theme_id, 'verdict', f.verdict,
           'verdict_le', f.verdict_le, 'close', f.close, 'close_le', f.close_le)
    from bleo_familles f
   where f.id = any (v_familles)
      or f.id in (select fc.id from bleo_familles fs join bleo_familles fc on fc.label_id = v_am and fc.accroche_norm = fs.accroche_norm
                   where fs.id = any (v_familles))
  on conflict do nothing;
  insert into sauvegarde_1120_alpha (objet, cle, avant)
  select 'contenu_famille', c.id::text, jsonb_build_object('famille_id', c.famille_id) from contenus c where c.id = any (v_contenus)
  on conflict do nothing;
  insert into sauvegarde_1120_alpha (objet, cle, avant)
  select 'contenu_labels', c.id::text,
         jsonb_build_object('labels', (select coalesce(jsonb_agg(x.label_id), '[]'::jsonb) from contenu_labels x where x.contenu_id = c.id))
    from contenus c where c.id = any (v_contenus || v_relances)
  on conflict do nothing;
  insert into sauvegarde_1120_alpha (objet, cle, avant)
  select 'chaud', b.contenu_id::text, jsonb_build_object('label_id', b.label_id) from bleo_chauds b where b.contenu_id = any (v_contenus)
  on conflict do nothing;

  -- 1a. Labels des contenus.
  delete from contenu_labels where contenu_id = any (v_contenus) and label_id = v_y;
  insert into contenu_labels (contenu_id, label_id) select unnest(v_contenus), v_am on conflict do nothing;

  -- 1b. Même accroche déjà dans alpha_male : la famille yellow rejoint celle d'alpha_male (règle de 1075).
  for rf in
    select fs.id as fs_id, fc.id as fc_id, fs.verdict as fs_verdict, fs.verdict_le as fs_verdict_le,
           fc.verdict as fc_verdict
      from bleo_familles fs
      join bleo_familles fc on fc.label_id = v_am and fc.accroche_norm = fs.accroche_norm
     where fs.id = any (v_familles)
  loop
    update contenus set famille_id = rf.fc_id where famille_id = rf.fs_id;
    -- Les familles rangées sous elle deviennent leur propre thème (celles qui partent en reprennent un en 1c).
    update bleo_familles set theme_id = id where theme_id = rf.fs_id and id <> rf.fs_id;
    update bleo_familles set close = true, close_le = coalesce(close_le, now()) where id = rf.fs_id;
    if rf.fs_verdict = 'gagnante' and rf.fc_verdict is distinct from 'gagnante' then
      update bleo_familles set verdict = 'gagnante', verdict_le = coalesce(rf.fs_verdict_le, now()) where id = rf.fc_id;
    end if;
    v_reunies := v_reunies || jsonb_build_object('source', rf.fs_id, 'cible', rf.fc_id);
    v_familles := array_remove(v_familles, rf.fs_id);
  end loop;

  -- 1c. Les autres familles changent de label et prennent un thème d'alpha_male (le plus proche, sinon le leur).
  update bleo_familles f
     set label_id = v_am,
         theme_id = coalesce(public.bleo_tete_theme(v_am, f.mots, f.id), f.id)
   where f.id = any (v_familles);
  -- Une famille restée sur yellow qui avait pour thème une famille partie devient son propre thème.
  update bleo_familles set theme_id = id
   where theme_id = any (v_familles) and not (id = any (v_familles)) and label_id = v_y;

  -- 1d. Contenus chauds.
  update bleo_chauds set label_id = v_am where contenu_id = any (v_contenus) and label_id = v_y;

  -- 2. LES 38 REFUSÉS : sur alpha_male, puis dans la file d'import (ceux qui n'y sont pas déjà pour ce lot).
  select coalesce(array_agg(c.id), '{}') into v_a_relancer
    from contenus c
   where c.id = any (v_relances)
     and not exists (select 1 from import_file f where f.batch_id = v_lot and f.post_url = c.source_url);
  if exists (select 1 from contenus c where c.id = any (v_a_relancer) and (c.statut::text <> 'rejete' or c.source_url is null)) then
    raise exception '1120 : un des 38 n''est plus un refus avec son URL (déjà repris ?)';
  end if;
  delete from contenu_labels where contenu_id = any (v_a_relancer) and label_id = v_y;
  insert into contenu_labels (contenu_id, label_id) select unnest(v_a_relancer), v_am on conflict do nothing;

  insert into import_file (post_url, compte_reference_id, label_ids, batch_id, langue, statut)
  select c.source_url, c.compte_reference_id, array[v_am], v_lot, c.langue_source, 'pending'
    from contenus c
   where c.id = any (v_a_relancer)
     and not exists (select 1 from import_file f where f.post_url = c.source_url and f.statut in ('pending', 'running'));
  get diagnostics v_enfiles = row_count;

  -- 3. PODZ 4 et 9 : guichets fermés.
  insert into sauvegarde_1120_alpha (objet, cle, avant)
  select 'pod', p.slug, jsonb_build_object('actif', p.actif, 'auto_validation', p.auto_validation)
    from pods p where p.slug in ('originaux_alpha_yellow', 'originaux_alpha_male')
  on conflict do nothing;
  update pods set actif = false, auto_validation = false
   where slug in ('originaux_alpha_yellow', 'originaux_alpha_male') and (actif or auto_validation);

  -- 4. COMPTES. Règle, et non liste figée (un compte peut mûrir ou arriver d'ici l'application) : un post mûr
  --    (publié il y a plus de 3 jours) → alpha_male, sinon → psycho_alpha_male. Au 17/12 à 16 h 50 : 41 et 26.
  --    Le déclencheur bleo_valeurs_apres_label lance bleo_nouveaux_avant_tirage à chaque compte (≈ 2,1 s l'appel en
  --    prod) : coupé pendant la boucle, puis un seul appel à la fin, qui fait la même chose pour tous les comptes.
  alter table public.compte_labels disable trigger bleo_valeurs_apres_label;
  for r in
    select c.id as compte_id, c.handle_tiktok as handle,
           case when exists (select 1 from passages pa where pa.compte_id = c.id and pa.statut = 'publie'
                               and pa.publie_at < now() - interval '3 days') then v_am else v_pam end as label_vers
      from comptes c
      join compte_labels cl on cl.compte_id = c.id and cl.label_id = v_y
     where c.is_active
     order by c.handle_tiktok
  loop
    if exists (select 1 from compte_labels cl where cl.compte_id = r.compte_id and cl.label_id = r.label_vers) then
      -- Porte déjà le label d'arrivée (sofia.cultura4148) : on retire seulement yellow (comme zoe.air576 en 1109).
      insert into sauvegarde_1120_alpha (objet, cle, avant)
      values ('compte_retire', r.compte_id::text, jsonb_build_object('handle', r.handle, 'label_id', v_y))
      on conflict do nothing;
      delete from compte_labels where compte_id = r.compte_id and label_id = v_y;
      v_retires := v_retires + 1;
      continue;
    end if;
    v_res := public.compte_deplacer(r.compte_id, v_y, r.label_vers, 'alpha_male_yellow fermé le 17/12 (1120)');
    if not coalesce((v_res ->> 'change')::boolean, false) then
      raise exception '1120 : % n''a pas bougé (%)', r.handle, v_res;
    end if;
    if r.label_vers = v_am then v_vers_am := v_vers_am + 1; else v_vers_pam := v_vers_pam + 1; end if;
  end loop;
  alter table public.compte_labels enable trigger bleo_valeurs_apres_label;
  -- Ce que le déclencheur aurait fait (0792) : noter tout de suite les contenus dans les langues que ces comptes
  -- ouvrent sur leur nouveau label, pour qu'ils aient quelque chose au prochain tirage. Ne bloque jamais.
  if v_vers_am + v_vers_pam + v_retires > 0 then
    begin
      perform public.bleo_nouveaux_avant_tirage();
    exception when others then
      raise warning '1120 : bleo_nouveaux_avant_tirage : %', sqlerrm;
    end;
  end if;

  -- 5. FERMETURE de yellow pour Sophia.
  insert into sauvegarde_1120_alpha (objet, cle, avant)
  select 'reglage', 'choix_labels', jsonb_build_object('labels_ouverts_app', rg.valeur -> 'labels_ouverts_app',
                                                        'labels_fermes_app', rg.valeur -> 'labels_fermes_app')
    from reglages rg where rg.cle = 'choix_labels'
  on conflict do nothing;
  update reglages rg
     set valeur = jsonb_set(
                    jsonb_set(rg.valeur, '{labels_ouverts_app}',
                              coalesce((select jsonb_agg(e) from jsonb_array_elements(coalesce(rg.valeur -> 'labels_ouverts_app', '[]'::jsonb)) e
                                         where e <> v_cle), '[]'::jsonb)),
                    '{labels_fermes_app}',
                    coalesce(rg.valeur -> 'labels_fermes_app', '[]'::jsonb)
                      || case when coalesce(rg.valeur -> 'labels_fermes_app', '[]'::jsonb) @> jsonb_build_array(v_cle)
                              then '[]'::jsonb else jsonb_build_array(v_cle) end),
         updated_at = now()
   where rg.cle = 'choix_labels'
     and (coalesce(rg.valeur -> 'labels_ouverts_app', '[]'::jsonb) @> jsonb_build_array(v_cle)
          or not coalesce(rg.valeur -> 'labels_fermes_app', '[]'::jsonb) @> jsonb_build_array(v_cle));

  -- 6. SOURCES, en dernier : couper le déclencheur verrouille compte_reference_labels en écriture jusqu'à la fin de la
  --    transaction, autant que ce soit le plus court possible.
  insert into sauvegarde_1120_alpha (objet, cle, avant)
  select 'source_labels', cr.id::text,
         jsonb_build_object('handle', cr.handle_tiktok,
                            'labels', (select coalesce(jsonb_agg(x.label_id), '[]'::jsonb) from compte_reference_labels x where x.compte_reference_id = cr.id))
    from comptes_reference cr where cr.id in (select compte_reference_id from compte_reference_labels where label_id = v_y)
  on conflict do nothing;
  insert into sauvegarde_1120_alpha (objet, cle, avant)
  select 'source_actif', cr.id::text, jsonb_build_object('handle', cr.handle_tiktok, 'is_active', cr.is_active)
    from comptes_reference cr where cr.id in (select compte_reference_id from compte_reference_labels where label_id = v_y)
  on conflict do nothing;

  if exists (select 1 from compte_reference_labels x join comptes_reference cr on cr.id = x.compte_reference_id
              where cr.id in (select compte_reference_id from compte_reference_labels where label_id = v_y)
                and x.label_id <> v_y) then
    raise exception '1120 : une source yellow porte aussi un autre label';
  end if;

  -- 6a. Trois sources rebranchées, sans emmener leurs anciens contenus.
  alter table public.compte_reference_labels disable trigger compte_reference_labels_propager;
  insert into compte_reference_labels (compte_reference_id, label_id)
  select cr.id, v_am from comptes_reference cr
   where cr.handle_tiktok in ('king.sokas', 'stonemag.co', 'aesthetico7647')
  on conflict do nothing;
  delete from compte_reference_labels x using comptes_reference cr
   where x.compte_reference_id = cr.id and x.label_id = v_y
     and cr.handle_tiktok in ('king.sokas', 'stonemag.co', 'aesthetico7647');
  alter table public.compte_reference_labels enable trigger compte_reference_labels_propager;
  if (select count(*) from compte_reference_labels x join comptes_reference cr on cr.id = x.compte_reference_id
       where x.label_id = v_am and cr.handle_tiktok in ('king.sokas', 'stonemag.co', 'aesthetico7647')) <> 3 then
    raise exception '1120 : les trois sources ne sont pas toutes sur alpha_male';
  end if;

  -- 6b. Les autres sources yellow sont éteintes (après 6a, il n'y reste qu'elles).
  update comptes_reference set is_active = false
   where is_active
     and id in (select compte_reference_id from compte_reference_labels where label_id = v_y);

  -- 7. Vérifications.
  if exists (select 1 from compte_labels cl join comptes c on c.id = cl.compte_id and c.is_active where cl.label_id = v_y) then
    raise exception '1120 : il reste des comptes actifs sur alpha_male_yellow';
  end if;
  if exists (select 1 from reglages where cle = 'choix_labels'
              and (valeur -> 'labels_ouverts_app' @> jsonb_build_array(v_cle) or not (valeur -> 'labels_fermes_app' @> jsonb_build_array(v_cle)))) then
    raise exception '1120 : yellow n''est pas fermé pour Sophia';
  end if;
  if exists (select 1 from comptes_reference where is_active and id in (select compte_reference_id from compte_reference_labels where label_id = v_y)) then
    raise exception '1120 : une source yellow est encore allumée';
  end if;

  raise notice '1120 : % familles déplacées et % réunies (% contenus), % refusés en file, comptes : % vers alpha_male, % vers psycho_alpha_male, % qui l''avaient déjà',
    cardinality(v_familles), jsonb_array_length(v_reunies), cardinality(v_contenus), v_enfiles, v_vers_am, v_vers_pam, v_retires;
end $$;
