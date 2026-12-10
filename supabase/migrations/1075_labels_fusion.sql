-- 1075 : fusionner deux labels d'import (demande du 10/12 : « merge go muscu 1 dans male fit », « le merge doit
-- être très propre »).
--
-- LE BESOIN. podz_fusionner (1020) ne sait fusionner que deux podz : il refuse un label sans podz. Pour deux labels
-- d'import (des sources, pas de podz), il n'y avait rien, et la fusion se faisait à la main (art_histoire →
-- art_analyse le 29/11). `label_fusionner(source, cible)` fait la même chose que podz_fusionner, pour des labels
-- d'import, avec un journal et une annulation.
--
-- CE QUE FAIT LA FUSION. Le label SOURCE passe tout entier sur le label CIBLE, qui garde son nom et ses réglages :
--   1. ses contenus (contenu_labels) : son stock et ses gagnants vont à tous les comptes de la cible ;
--   2. sa banque d'images (media_labels) et ses sources (compte_reference_labels) : la cible importe désormais
--      aussi depuis les comptes de référence de la source ;
--   3. ce qui porte son label : familles BLEO, passages fantômes, relectures et banque BLEO, contenus chauds,
--      exemples natifs, candidats et sujets des éclaireurs, Bible, labels proposés, fonds vidéo, stickers ;
--   4. LES FAMILLES DE MÊME ACCROCHE (podz_fusionner refuse ; ici on les réunit) : les contenus de la famille
--      source rejoignent la famille cible de même accroche, qui garde son verdict (si la source était gagnante et
--      pas la cible, la cible devient gagnante : un verdict gagnant ne se perd pas) ; les familles qui avaient la
--      source pour thème prennent le thème de la cible ; la famille source, vide, est close et reste sur le label
--      source (deux familles de même accroche ne vont pas dans un même label) ;
--   5. LES THÈMES (0642) : un thème est propre à un label. Une tête de thème de la source qui a une tête de thème
--      proche dans la cible (bleo_tete_theme, la règle qui range une famille neuve) y est rattachée, avec toutes
--      ses familles : sinon deux thèmes presque identiques compteraient à part dans les garde-fous de la cible ;
--   6. son label ne sert plus aucune application (label_applications retirées, gardées au journal) ; il reste,
--      vide, pour l'annulation ;
--   7. ses comptes (actifs ou non) passent sur la cible, comme compte_deplacer (0782) mais en une fois (un seul
--      recalcul BLEO des langues neuves, bleo_valeurs_apres_label) : un déplacement journalisé par compte
--      (comptes_deplacements), que compte_deplacement_annuler défait.
-- Ne bougent pas : son angle de placement (la cible a le sien), ses journaux (tenue et jauge BLEO, déplacements,
-- Check Kill or Double, bascules), la file d'import déjà traitée (import_file).
--
-- REFUS : deux fois le même label, un label inconnu, une cible manuelle, un label qui a un podz (c'est
-- podz_fusionner), deux formats différents, des applications différentes (le deck d'un contenu se lit selon les
-- applications de son label), deux genres différents, un contenu déjà dans les deux, un plan B BLEO, un import
-- encore en file pour la source.
--
-- `label_fusion_annuler(id)` défait la fusion : contenus, banque, sources, familles (et leurs contenus, thèmes,
-- clôtures et verdicts), applications reviennent ; les comptes reviennent en une fois (un seul recalcul BLEO), aux
-- règles de compte_deplacement_annuler : un compte dont les labels ont changé depuis reste où il est, et le retour
-- le dit. Les contenus importés depuis la fusion
-- et les familles nées depuis restent dans la cible.
--
-- Retour arrière : annuler les fusions (label_fusion_annuler), puis
-- `drop function public.label_fusionner(text, text, text), public.label_fusion_annuler(bigint);` ; la table peut
-- rester.

set lock_timeout = '5s';

create table if not exists public.labels_fusions (
  id bigint generated always as identity primary key,
  label_source uuid not null references public.labels(id),
  label_cible uuid not null references public.labels(id),
  raison text,
  par uuid,
  fusionne_le timestamptz not null default now(),
  detail jsonb not null default '{}'::jsonb,
  annule_le timestamptz,
  annule_par uuid,
  annulation jsonb
);
create index if not exists labels_fusions_labels on public.labels_fusions (label_cible, label_source);

comment on table public.labels_fusions is
  'Journal des fusions de labels d''import (1075) : le label absorbé, celui qui l''absorbe, ce qui a bougé (detail : ids par table, familles réunies, thèmes rattachés, applications retirées, déplacements de comptes) et l''annulation éventuelle.';

alter table public.labels_fusions enable row level security;
do $p$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'labels_fusions'
                   and policyname = 'labels_fusions_admin') then
    create policy labels_fusions_admin on public.labels_fusions
      for select to authenticated using (public.is_admin());
  end if;
end
$p$;
revoke all on public.labels_fusions from public, anon;
grant select on public.labels_fusions to authenticated, service_role;

create or replace function public.label_fusionner(p_source text, p_cible text, p_raison text default null)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_ls uuid;
  v_lc uuid;
  v_ls_nom text;
  v_lc_nom text;
  v_apps_s uuid[];
  v_apps_c uuid[];
  v_n int;
  v_table text;
  v_ids uuid[];
  v_detail jsonb := '{}'::jsonb;
  v_reunies jsonb := '[]'::jsonb;
  v_themes jsonb := '[]'::jsonb;
  v_avant jsonb;
  v_comptes uuid[];
  v_dep bigint[];
  v_la jsonb;
  v_raison text;
  v_id bigint;
  rf record;
begin
  if auth.uid() is not null and not public.is_admin_strict() then
    raise exception 'labels : réservé à l''admin' using errcode = '42501';
  end if;
  if p_source is null or p_cible is null or p_source = p_cible then
    raise exception 'labels : il faut deux labels différents';
  end if;
  select id, nom into v_ls, v_ls_nom from labels where slug = p_source for update;
  if not found then
    raise exception 'labels : % inconnu', p_source;
  end if;
  select id, nom into v_lc, v_lc_nom from labels where slug = p_cible for update;
  if not found then
    raise exception 'labels : % inconnu', p_cible;
  end if;
  if exists (select 1 from labels l where l.id = v_lc and l.manuel) then
    raise exception 'labels : % est un label manuel', v_lc_nom;
  end if;
  if exists (select 1 from pods p where p.label_id in (v_ls, v_lc)) then
    raise exception 'labels : % ou % a un podz, utiliser podz_fusionner', v_ls_nom, v_lc_nom;
  end if;
  if (select l.format from labels l where l.id = v_ls) is distinct from (select l.format from labels l where l.id = v_lc) then
    raise exception 'labels : % et % n''ont pas le même format de contenus', v_ls_nom, v_lc_nom;
  end if;
  if (select l.genre from labels l where l.id = v_ls) is distinct from (select l.genre from labels l where l.id = v_lc) then
    raise exception 'labels : % et % n''ont pas le même genre', v_ls_nom, v_lc_nom;
  end if;
  select coalesce(array_agg(la.application_id order by la.application_id), '{}') into v_apps_s
    from label_applications la where la.label_id = v_ls;
  select coalesce(array_agg(la.application_id order by la.application_id), '{}') into v_apps_c
    from label_applications la where la.label_id = v_lc;
  if v_apps_s <> v_apps_c then
    raise exception 'labels : % et % ne servent pas les mêmes applications', v_ls_nom, v_lc_nom;
  end if;
  select count(*) into v_n
    from contenu_labels a
    join contenu_labels b on b.contenu_id = a.contenu_id and b.label_id = v_lc
   where a.label_id = v_ls;
  if v_n > 0 then
    raise exception 'labels : % contenu(s) sont déjà dans % et %', v_n, v_ls_nom, v_lc_nom;
  end if;
  if exists (select 1 from bleo_plans_b b where b.label_id in (v_ls, v_lc) or b.secours_label_id in (v_ls, v_lc)) then
    raise exception 'labels : % ou % a un plan B BLEO, à reprendre à la main d''abord', v_ls_nom, v_lc_nom;
  end if;
  if exists (select 1 from import_file f where v_ls = any (f.label_ids) and f.statut not in ('done', 'failed')) then
    raise exception 'labels : un import est encore en file pour %, attendre qu''il finisse', v_ls_nom;
  end if;

  v_raison := coalesce(nullif(trim(p_raison), ''), format('fusion du label %s dans %s', p_source, p_cible));

  -- 5 (calculé avant tout déplacement). Têtes de thème de la source qui ont une tête proche dans la cible.
  drop table if exists pg_temp.lf_themes;
  create temp table lf_themes on commit drop as
  select f.id as tete_source, public.bleo_tete_theme(v_lc, f.mots, f.id) as tete_cible
    from bleo_familles f
   where f.label_id = v_ls and f.theme_id = f.id
     and not exists (select 1 from bleo_familles fc where fc.label_id = v_lc and fc.accroche_norm = f.accroche_norm);
  delete from lf_themes where tete_cible is null;

  -- 4. Les familles de même accroche : la source rejoint la cible.
  for rf in
    select fs.id as fs_id, fc.id as fc_id, fs.verdict as fs_verdict, fs.verdict_le as fs_verdict_le,
           fc.verdict as fc_verdict, fc.verdict_le as fc_verdict_le, fs.close as fs_close, fs.close_le as fs_close_le,
           fc.theme_id as fc_theme
      from bleo_familles fs
      join bleo_familles fc on fc.label_id = v_lc and fc.accroche_norm = fs.accroche_norm
     where fs.label_id = v_ls
  loop
    with u as (update contenus set famille_id = rf.fc_id where famille_id = rf.fs_id returning id)
    select coalesce(array_agg(id), '{}') into v_ids from u;
    v_reunies := v_reunies || jsonb_build_object(
      'source', rf.fs_id, 'cible', rf.fc_id, 'contenus', to_jsonb(v_ids),
      'source_close', rf.fs_close, 'source_close_le', rf.fs_close_le,
      'cible_verdict', rf.fc_verdict, 'cible_verdict_le', rf.fc_verdict_le,
      'themes', coalesce((select jsonb_agg(f.id) from bleo_familles f where f.theme_id = rf.fs_id and f.id <> rf.fs_id), '[]'::jsonb));
    update bleo_familles set theme_id = rf.fc_theme where theme_id = rf.fs_id and id <> rf.fs_id;
    update bleo_familles set close = true, close_le = coalesce(close_le, now()) where id = rf.fs_id;
    if rf.fs_verdict = 'gagnante' and rf.fc_verdict is distinct from 'gagnante' then
      update bleo_familles set verdict = 'gagnante', verdict_le = coalesce(rf.fs_verdict_le, now()) where id = rf.fc_id;
    end if;
  end loop;
  v_detail := v_detail || jsonb_build_object('familles_reunies', v_reunies);

  -- 5. Les thèmes rattachés à la cible.
  for rf in select * from lf_themes loop
    v_themes := v_themes || jsonb_build_object(
      'tete_source', rf.tete_source, 'tete_cible', rf.tete_cible,
      'familles', coalesce((select jsonb_agg(f.id) from bleo_familles f where f.theme_id = rf.tete_source), '[]'::jsonb));
    update bleo_familles set theme_id = rf.tete_cible where theme_id = rf.tete_source;
  end loop;
  v_detail := v_detail || jsonb_build_object('themes_rattaches', v_themes);

  -- 1. Ses contenus (le même format, vérifié par contenu_labels_meme_format).
  with u as (update contenu_labels set label_id = v_lc where label_id = v_ls returning contenu_id)
  select coalesce(array_agg(contenu_id), '{}') into v_ids from u;
  v_detail := v_detail || jsonb_build_object('contenu_labels', to_jsonb(v_ids));

  -- 2. Sa banque d'images et ses sources ; déjà dans la cible : la ligne source part seule.
  with d as (
    delete from media_labels m
     where m.label_id = v_ls and exists (select 1 from media_labels m2 where m2.media_id = m.media_id and m2.label_id = v_lc)
    returning m.media_id)
  select coalesce(array_agg(media_id), '{}') into v_ids from d;
  v_detail := v_detail || jsonb_build_object('media_labels_deja', to_jsonb(v_ids));
  with u as (update media_labels set label_id = v_lc where label_id = v_ls returning media_id)
  select coalesce(array_agg(media_id), '{}') into v_ids from u;
  v_detail := v_detail || jsonb_build_object('media_labels', to_jsonb(v_ids));
  with d as (
    delete from compte_reference_labels cr
     where cr.label_id = v_ls
       and exists (select 1 from compte_reference_labels cr2 where cr2.compte_reference_id = cr.compte_reference_id and cr2.label_id = v_lc)
    returning cr.compte_reference_id)
  select coalesce(array_agg(compte_reference_id), '{}') into v_ids from d;
  v_detail := v_detail || jsonb_build_object('compte_reference_labels_deja', to_jsonb(v_ids));
  with u as (update compte_reference_labels set label_id = v_lc where label_id = v_ls returning compte_reference_id)
  select coalesce(array_agg(compte_reference_id), '{}') into v_ids from u;
  v_detail := v_detail || jsonb_build_object('compte_reference_labels', to_jsonb(v_ids));

  -- 3. Ce qui porte son label (sauf les familles réunies, closes, qui restent sur la source).
  with u as (
    update bleo_familles set label_id = v_lc
     where label_id = v_ls
       and id not in (select (e ->> 'source')::uuid from jsonb_array_elements(v_reunies) e)
    returning id)
  select coalesce(array_agg(id), '{}') into v_ids from u;
  v_detail := v_detail || jsonb_build_object('bleo_familles', to_jsonb(v_ids));
  foreach v_table in array array['bleo_ombre_passages', 'bleo_relectures', 'bleo_banque',
                                 'exemples_natifs', 'exemples_natifs_comptes', 'sources_candidats', 'sources_sujets',
                                 'labels_proposes', 'bible_comptes', 'fonds_video', 'nettoyages_stickers'] loop
    execute format('with u as (update public.%I set label_id = $1 where label_id = $2 returning id) '
                   'select coalesce(array_agg(id), ''{}'') from u', v_table)
       into v_ids using v_lc, v_ls;
    v_detail := v_detail || jsonb_build_object(v_table, to_jsonb(v_ids));
  end loop;
  with u as (update bleo_chauds set label_id = v_lc where label_id = v_ls returning contenu_id)
  select coalesce(array_agg(contenu_id), '{}') into v_ids from u;
  v_detail := v_detail || jsonb_build_object('bleo_chauds', to_jsonb(v_ids));

  -- 6. Le label source ne sert plus aucune application.
  with d as (delete from label_applications la where la.label_id = v_ls returning to_jsonb(la) as r)
  select coalesce(jsonb_agg(r), '[]'::jsonb) into v_la from d;
  v_detail := v_detail || jsonb_build_object('label_applications', v_la);

  -- 7. Ses comptes, en une fois, un déplacement journalisé par compte (comme compte_deplacer).
  select coalesce(jsonb_object_agg(x.compte_id::text, x.avant), '{}'::jsonb) into v_avant
    from (select cl.compte_id, to_jsonb(array_agg(cl.label_id order by cl.label_id)) as avant
            from compte_labels cl
           where cl.compte_id in (select cl2.compte_id from compte_labels cl2 where cl2.label_id = v_ls)
           group by cl.compte_id) x;
  with d as (delete from compte_labels where label_id = v_ls returning compte_id)
  select coalesce(array_agg(compte_id order by compte_id), '{}') into v_comptes from d;
  insert into compte_labels (compte_id, label_id)
  select x, v_lc from unnest(v_comptes) x
  on conflict do nothing;
  with j as (
    insert into comptes_deplacements (compte_id, label_de, label_vers, labels_avant, labels_apres, raison, par)
    select x, v_ls, v_lc,
           array(select e::uuid from jsonb_array_elements_text(v_avant -> x::text) e order by 1),
           array(select cl.label_id from compte_labels cl where cl.compte_id = x order by 1),
           v_raison, auth.uid()
      from unnest(v_comptes) x
    returning id)
  select coalesce(array_agg(id order by id), '{}') into v_dep from j;
  v_detail := v_detail || jsonb_build_object('comptes_deplacements', to_jsonb(v_dep));

  insert into labels_fusions (label_source, label_cible, raison, par, detail)
  values (v_ls, v_lc, v_raison, auth.uid(), v_detail)
  returning id into v_id;

  return jsonb_build_object('ok', true, 'id', v_id, 'label', v_lc_nom, 'label_source', v_ls_nom,
                            'comptes', cardinality(v_comptes),
                            'contenus', jsonb_array_length(v_detail -> 'contenu_labels'),
                            'familles', jsonb_array_length(v_detail -> 'bleo_familles'),
                            'familles_reunies', jsonb_array_length(v_reunies),
                            'themes_rattaches', jsonb_array_length(v_themes),
                            'sources', jsonb_array_length(v_detail -> 'compte_reference_labels'),
                            'images', jsonb_array_length(v_detail -> 'media_labels'));
end;
$function$;

comment on function public.label_fusionner(text, text, text) is
  'Labels (1075) : fusionne un label d''import (sans podz) dans un autre : contenus, banque, sources, familles BLEO (les familles de même accroche réunies, les thèmes proches rattachés), contenus chauds et comptes (journalisés) passent sur la cible ; la source ne sert plus d''application. Même format, mêmes applications et même genre exigés. Journal : labels_fusions ; annulation : label_fusion_annuler. Admin seulement.';

create or replace function public.label_fusion_annuler(p_id bigint)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  f public.labels_fusions;
  v_table text;
  v_deps bigint[];
  v_ok_deps bigint[];
  v_ok_comptes uuid[];
  v_restes jsonb := '[]'::jsonb;
  v_retour jsonb;
  e jsonb;
begin
  if auth.uid() is not null and not public.is_admin_strict() then
    raise exception 'labels : réservé à l''admin' using errcode = '42501';
  end if;
  select * into f from labels_fusions where id = p_id for update;
  if not found then
    raise exception 'labels : fusion inconnue';
  end if;
  if f.annule_le is not null then
    return jsonb_build_object('ok', true, 'change', false, 'id', p_id);
  end if;
  if exists (select 1 from labels_fusions g
              where g.id > f.id and g.annule_le is null
                and (g.label_source = f.label_cible or g.label_cible = f.label_source)) then
    raise exception 'labels : une fusion plus récente touche ces labels, annule-la d''abord';
  end if;

  -- 1. Contenus, banque d'images et sources.
  update contenu_labels set label_id = f.label_source
   where label_id = f.label_cible
     and contenu_id in (select x::uuid from jsonb_array_elements_text(f.detail -> 'contenu_labels') x);
  update media_labels set label_id = f.label_source
   where label_id = f.label_cible
     and media_id in (select x::uuid from jsonb_array_elements_text(f.detail -> 'media_labels') x);
  insert into media_labels (media_id, label_id)
  select x::uuid, f.label_source from jsonb_array_elements_text(f.detail -> 'media_labels_deja') x
  on conflict do nothing;
  update compte_reference_labels set label_id = f.label_source
   where label_id = f.label_cible
     and compte_reference_id in (select x::uuid from jsonb_array_elements_text(f.detail -> 'compte_reference_labels') x);
  insert into compte_reference_labels (compte_reference_id, label_id)
  select x::uuid, f.label_source from jsonb_array_elements_text(f.detail -> 'compte_reference_labels_deja') x
  on conflict do nothing;

  -- 2. Ce qui portait son label.
  update bleo_familles set label_id = f.label_source
   where label_id = f.label_cible
     and id in (select x::uuid from jsonb_array_elements_text(f.detail -> 'bleo_familles') x);
  foreach v_table in array array['bleo_ombre_passages', 'bleo_relectures', 'bleo_banque',
                                 'exemples_natifs', 'exemples_natifs_comptes', 'sources_candidats', 'sources_sujets',
                                 'labels_proposes', 'bible_comptes', 'fonds_video', 'nettoyages_stickers'] loop
    execute format('update public.%I set label_id = $1 where label_id = $2 '
                   'and id in (select x::uuid from jsonb_array_elements_text($3) x)', v_table)
      using f.label_source, f.label_cible, coalesce(f.detail -> v_table, '[]'::jsonb);
  end loop;
  update bleo_chauds set label_id = f.label_source
   where label_id = f.label_cible
     and contenu_id in (select x::uuid from jsonb_array_elements_text(f.detail -> 'bleo_chauds') x);

  -- 3. Les thèmes rattachés reprennent leur tête d'origine.
  for e in select * from jsonb_array_elements(coalesce(f.detail -> 'themes_rattaches', '[]'::jsonb)) loop
    update bleo_familles set theme_id = (e ->> 'tete_source')::uuid
     where theme_id = (e ->> 'tete_cible')::uuid
       and id in (select x::uuid from jsonb_array_elements_text(e -> 'familles') x);
  end loop;

  -- 4. Les familles réunies : contenus, thèmes, clôture et verdict d'avant.
  for e in select * from jsonb_array_elements(coalesce(f.detail -> 'familles_reunies', '[]'::jsonb)) loop
    update contenus set famille_id = (e ->> 'source')::uuid
     where famille_id = (e ->> 'cible')::uuid
       and id in (select x::uuid from jsonb_array_elements_text(e -> 'contenus') x);
    update bleo_familles set theme_id = (e ->> 'source')::uuid
     where id in (select x::uuid from jsonb_array_elements_text(e -> 'themes') x);
    update bleo_familles set close = coalesce((e ->> 'source_close')::boolean, false),
                             close_le = (e ->> 'source_close_le')::timestamptz
     where id = (e ->> 'source')::uuid;
    update bleo_familles set verdict = e ->> 'cible_verdict', verdict_le = (e ->> 'cible_verdict_le')::timestamptz
     where id = (e ->> 'cible')::uuid and verdict is distinct from e ->> 'cible_verdict';
  end loop;

  -- 5. Ses applications.
  insert into label_applications
  select * from jsonb_populate_recordset(null::public.label_applications, coalesce(f.detail -> 'label_applications', '[]'::jsonb))
  on conflict do nothing;

  -- 6. Ses comptes, en une fois (un seul recalcul BLEO, comme à la fusion), aux règles de
  -- compte_deplacement_annuler : un compte dont les labels ont changé depuis reste où il est.
  v_deps := array(select x::bigint from jsonb_array_elements_text(f.detail -> 'comptes_deplacements') x);
  select coalesce(array_agg(cd.id), '{}'), coalesce(array_agg(cd.compte_id), '{}') into v_ok_deps, v_ok_comptes
    from comptes_deplacements cd
   where cd.id = any (v_deps) and cd.annule_le is null
     and (select coalesce(array_agg(cl.label_id order by cl.label_id), '{}') from compte_labels cl where cl.compte_id = cd.compte_id)
         = cd.labels_apres;
  select coalesce(jsonb_agg(jsonb_build_object('deplacement', cd.id, 'compte', cd.compte_id,
                                               'raison', 'les labels de ce compte ont changé depuis la fusion')), '[]'::jsonb)
    into v_restes
    from comptes_deplacements cd
   where cd.id = any (v_deps) and cd.annule_le is null and not (cd.id = any (v_ok_deps));
  delete from compte_labels where compte_id = any (v_ok_comptes);
  insert into compte_labels (compte_id, label_id)
  select cd.compte_id, x
    from comptes_deplacements cd, unnest(cd.labels_avant) x
   where cd.id = any (v_ok_deps) and exists (select 1 from labels l where l.id = x)
  on conflict do nothing;
  update comptes_deplacements set annule_le = now(), annule_par = auth.uid() where id = any (v_ok_deps);

  v_retour := jsonb_build_object('ok', true, 'change', true, 'id', p_id, 'comptes_restes', v_restes);
  update labels_fusions set annule_le = now(), annule_par = auth.uid(), annulation = v_retour where id = p_id;
  return v_retour;
end;
$function$;

comment on function public.label_fusion_annuler(bigint) is
  'Labels (1075) : défait une fusion de labels_fusions : contenus, banque, sources, familles (contenus réunis, thèmes, clôtures, verdicts), contenus chauds et applications reviennent au label source, ses comptes en une fois aux règles de compte_deplacement_annuler (comptes_restes : ceux qui ont changé depuis). Admin seulement.';

revoke all on function public.label_fusionner(text, text, text) from public, anon;
revoke all on function public.label_fusion_annuler(bigint) from public, anon;
grant execute on function public.label_fusionner(text, text, text), public.label_fusion_annuler(bigint) to authenticated, service_role;
