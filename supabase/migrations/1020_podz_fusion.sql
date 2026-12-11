-- 1020 : fusionner deux podz (demande du 8/12 : « merge deux podz », pas seulement déplacer leurs comptes).
--
-- ✅ Appliquée le 8/12 vers 21:40 UTC (MCP), après un essai annulé (noah dans alpha_male, fusion puis
-- annulation : tout revenu à l'identique). Sept fusions faites ensuite (podz_fusions 1 à 7) puis TOUTES
-- ANNULÉES entre 21:44 et 21:48 (podz_fusion_annuler) : l'utilisateur ne voulait qu'une PROPOSITION de
-- fusions, pas qu'on les fasse. Chaque podz est revenu sur son label avec ses comptes, ses contenus, ses
-- familles et ses applications ; aucune fusion en cours. Ne rien fusionner sans son accord explicite, paire
-- par paire. Leçons pour une proposition : une cible est un label 100 % podz du même genre (pas un label
-- d'import comme alpha_male ou art_analyse), et un podz à l'arrêt (polytay le 8/12) n'en est pas une.
-- Les fonctions et le journal restent ; aucun label n'ayant deux podz actifs, labels_remakes rend la même
-- chose qu'en 1017.
--
-- LE BESOIN. Sept podz étaient « à agir » le 8/12 (1017) : plus assez de remakes ni de gagnants. Plutôt
-- qu'un nouveau compte modèle pour chacun, on les fusionne dans un podz de la même appli et de la même niche
-- qui a de quoi faire. Une cible doit être un label du même genre que la source (100 % podz, quelques comptes
-- au palier), pas un label d'import.
--
-- CE QUE FAIT LA FUSION, comme art_histoire → art_analyse le 29/11 (décision de Max, faite alors à la main en
-- base, #2109) : le label du podz absorbé (la SOURCE) passe tout entier sur le label du podz qui l'absorbe (la
-- CIBLE). `podz_fusionner(source, cible)` :
--   1. son podz (et ceux qu'il avait déjà absorbés) livre désormais dans le label de la cible (pods.label_id),
--      avec ses comptes modèles, ses langues, son jeton et sa routine : ses posts à refaire et ses
--      livraisons sont au podz, pas au label (podz_posts_modeles, pod_livraisons), rien ne s'y perd. Le label
--      cible est donc nourri par les deux podz ;
--   2. ses contenus (contenu_labels) : son stock et ses gagnants vont à tous les comptes de la cible, et le
--      label cible reste « 100 % podz » (labels_100_podz : chaque contenu vient d'un podz de son label) ;
--   3. sa banque d'images (media_labels) et ses comptes de référence (compte_reference_labels) ;
--   4. ce qui porte son label : familles BLEO (donc sa boîte) et passages fantômes, relectures et banque
--      BLEO, exemples natifs, sources (candidats, sujets, Bible, labels proposés), fonds vidéo, stickers ;
--   5. son label ne sert plus aucune application (label_applications retirées, gardées au journal) ; il
--      reste, vide, pour l'annulation ;
--   6. ses comptes passent sur le label cible, comme compte_deplacer (0782) mais en une fois (un seul
--      recalcul BLEO des langues neuves, bleo_valeurs_apres_label) : un déplacement journalisé par compte
--      (comptes_deplacements), que compte_deplacement_annuler défait.
-- Ne bougent pas : ses angles de placement (la cible a les siens), ses journaux (paliers, tenue et jauge
-- BLEO, déplacements), ses plans B (refus s'il en a : à reprendre à la main).
--
-- REFUS : deux fois le même podz, un podz inconnu, une cible inactive, un podz sans label, deux podz déjà
-- sur le même label, une cible manuelle, deux formats différents, des APPLICATIONS DIFFÉRENTES (un podz livre
-- ses decks selon les applications de son label, fonction pods : les decks d'un podz Artura seule seraient
-- pris pour des decks Sophia dans un label Sophia + Artura ; c'est pourquoi ivy va dans coolgirl et pas dans
-- corpse), une famille BLEO de même accroche dans les deux labels, un contenu déjà dans les deux.
--
-- `podz_fusion_annuler(id)` défait la fusion : les podz et leurs contenus (ceux d'avant et ceux livrés
-- depuis) reviennent au label source, avec ce qui avait bougé et ses applications ; chaque compte revient par
-- compte_deplacement_annuler (un compte dont les labels ont changé depuis reste où il est, et le retour le
-- dit). Les familles BLEO nées depuis dans la cible y restent.
--
-- labels_remakes (1017) : un podz n'est plus « à agir » quand un autre podz actif de son label a encore des
-- remakes (état remakes) ; le reste est identique à 1017.
--
-- Retour arrière : annuler les fusions (podz_fusion_annuler), puis `drop function public.podz_fusionner(text,
-- text, text), public.podz_fusion_annuler(bigint)` et remettre labels_remakes de 1017 ; la table peut rester.

set lock_timeout = '5s';

create table if not exists public.podz_fusions (
  id bigint generated always as identity primary key,
  pod_source text not null,
  pod_cible text not null,
  label_source uuid not null,
  label_cible uuid not null,
  pods text[] not null default '{}',
  raison text,
  par uuid,
  fusionne_le timestamptz not null default now(),
  detail jsonb not null default '{}'::jsonb,
  annule_le timestamptz,
  annule_par uuid,
  annulation jsonb
);
create index if not exists podz_fusions_labels on public.podz_fusions (label_cible, label_source);

comment on table public.podz_fusions is
  'Journal des fusions de podz (1020) : le podz absorbé, celui qui l''absorbe, leurs labels, ce qui a bougé (detail : ids par table, applications retirées, déplacements de comptes) et l''annulation éventuelle.';

alter table public.podz_fusions enable row level security;
do $p$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'podz_fusions'
                   and policyname = 'podz_fusions_admin') then
    create policy podz_fusions_admin on public.podz_fusions
      for select to authenticated using (public.is_admin());
  end if;
end
$p$;
revoke all on public.podz_fusions from public, anon;
grant select on public.podz_fusions to authenticated, service_role;

create or replace function public.podz_fusionner(p_source text, p_cible text, p_raison text default null)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  s public.pods;
  c public.pods;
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
  v_pods text[];
  v_avant jsonb;
  v_comptes uuid[];
  v_dep bigint[];
  v_la jsonb;
  v_raison text;
  v_id bigint;
begin
  if auth.uid() is not null and not public.is_admin_strict() then
    raise exception 'podz : réservé à l''admin' using errcode = '42501';
  end if;
  if p_source is null or p_cible is null or p_source = p_cible then
    raise exception 'podz : il faut deux podz différents';
  end if;
  select * into s from pods where slug = p_source for update;
  if not found then
    raise exception 'podz : % inconnu', p_source;
  end if;
  select * into c from pods where slug = p_cible for update;
  if not found then
    raise exception 'podz : % inconnu', p_cible;
  end if;
  if not c.actif then
    raise exception 'podz : % n''est pas actif, il ne peut pas en absorber un autre', p_cible;
  end if;
  if s.label_id is null or c.label_id is null then
    raise exception 'podz : % ou % n''a pas de label', p_source, p_cible;
  end if;
  if s.label_id = c.label_id then
    raise exception 'podz : % et % livrent déjà dans le même label', p_source, p_cible;
  end if;
  v_ls := s.label_id;
  v_lc := c.label_id;
  select l.nom into v_ls_nom from labels l where l.id = v_ls;
  select l.nom into v_lc_nom from labels l where l.id = v_lc;
  if exists (select 1 from labels l where l.id = v_lc and l.manuel) then
    raise exception 'podz : % est un label manuel', v_lc_nom;
  end if;
  if (select l.format from labels l where l.id = v_ls) is distinct from (select l.format from labels l where l.id = v_lc) then
    raise exception 'podz : % et % n''ont pas le même format de contenus', v_ls_nom, v_lc_nom;
  end if;
  select coalesce(array_agg(la.application_id order by la.application_id), '{}') into v_apps_s
    from label_applications la where la.label_id = v_ls;
  select coalesce(array_agg(la.application_id order by la.application_id), '{}') into v_apps_c
    from label_applications la where la.label_id = v_lc;
  if v_apps_s <> v_apps_c then
    raise exception 'podz : % et % ne servent pas les mêmes applications (ses decks y seraient mal lus)', v_ls_nom, v_lc_nom;
  end if;
  select count(*) into v_n
    from bleo_familles fs
    join bleo_familles fc on fc.label_id = v_lc and fc.accroche_norm = fs.accroche_norm
   where fs.label_id = v_ls;
  if v_n > 0 then
    raise exception 'podz : % famille(s) BLEO ont la même accroche dans % et % : à réunir à la main d''abord', v_n, v_ls_nom, v_lc_nom;
  end if;
  select count(*) into v_n
    from contenu_labels a
    join contenu_labels b on b.contenu_id = a.contenu_id and b.label_id = v_lc
   where a.label_id = v_ls;
  if v_n > 0 then
    raise exception 'podz : % contenu(s) sont déjà dans % et %', v_n, v_ls_nom, v_lc_nom;
  end if;
  if exists (select 1 from bleo_plans_b b where b.label_id = v_ls or b.secours_label_id = v_ls) then
    raise exception 'podz : % a un plan B BLEO, à reprendre à la main d''abord', v_ls_nom;
  end if;

  v_raison := coalesce(nullif(trim(p_raison), ''), format('fusion du podz %s dans %s', p_source, p_cible));

  -- 1. Les podz du label source (le sien, et ceux qu'il avait absorbés) livrent dans le label cible.
  with u as (update pods set label_id = v_lc where label_id = v_ls returning slug)
  select coalesce(array_agg(slug order by slug), '{}') into v_pods from u;

  -- 2. Ses contenus (le même format, vérifié par contenu_labels_meme_format).
  with u as (update contenu_labels set label_id = v_lc where label_id = v_ls returning contenu_id)
  select coalesce(array_agg(contenu_id), '{}') into v_ids from u;
  v_detail := v_detail || jsonb_build_object('contenu_labels', to_jsonb(v_ids));

  -- 3. Sa banque d'images et ses comptes de référence ; déjà dans la cible : la ligne source part seule.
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
    delete from compte_reference_labels r
     where r.label_id = v_ls
       and exists (select 1 from compte_reference_labels r2 where r2.compte_reference_id = r.compte_reference_id and r2.label_id = v_lc)
    returning r.compte_reference_id)
  select coalesce(array_agg(compte_reference_id), '{}') into v_ids from d;
  v_detail := v_detail || jsonb_build_object('compte_reference_labels_deja', to_jsonb(v_ids));
  with u as (update compte_reference_labels set label_id = v_lc where label_id = v_ls returning compte_reference_id)
  select coalesce(array_agg(compte_reference_id), '{}') into v_ids from u;
  v_detail := v_detail || jsonb_build_object('compte_reference_labels', to_jsonb(v_ids));

  -- 4. Ce qui porte son label : familles BLEO (sa boîte), passages fantômes, sources, Bible…
  foreach v_table in array array['bleo_familles', 'bleo_ombre_passages', 'bleo_relectures', 'bleo_banque',
                                 'exemples_natifs', 'exemples_natifs_comptes', 'sources_candidats', 'sources_sujets',
                                 'labels_proposes', 'bible_comptes', 'fonds_video', 'nettoyages_stickers'] loop
    execute format('with u as (update public.%I set label_id = $1 where label_id = $2 returning id) '
                   'select coalesce(array_agg(id), ''{}'') from u', v_table)
       into v_ids using v_lc, v_ls;
    v_detail := v_detail || jsonb_build_object(v_table, to_jsonb(v_ids));
  end loop;

  -- 5. Le label source ne sert plus aucune application.
  with d as (delete from label_applications la where la.label_id = v_ls returning to_jsonb(la) as r)
  select coalesce(jsonb_agg(r), '[]'::jsonb) into v_la from d;
  v_detail := v_detail || jsonb_build_object('label_applications', v_la);

  -- 6. Ses comptes, en une fois, un déplacement journalisé par compte (comme compte_deplacer).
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

  insert into podz_fusions (pod_source, pod_cible, label_source, label_cible, pods, raison, par, detail)
  values (p_source, p_cible, v_ls, v_lc, v_pods, v_raison, auth.uid(), v_detail)
  returning id into v_id;

  return jsonb_build_object('ok', true, 'id', v_id, 'pods', to_jsonb(v_pods), 'label', v_lc_nom, 'label_source', v_ls_nom,
                            'comptes', cardinality(v_comptes),
                            'contenus', jsonb_array_length(v_detail -> 'contenu_labels'),
                            'familles', jsonb_array_length(v_detail -> 'bleo_familles'));
end;
$function$;

comment on function public.podz_fusionner(text, text, text) is
  'Podz (1020) : fusionne le podz source dans le podz cible, comme art_histoire → art_analyse le 29/11 : son podz livre dans le label cible, ses contenus, sa banque, ses familles BLEO, ses sources et ses comptes (journalisés) y passent, son label ne sert plus d''application. Mêmes applications et même format exigés. Journal : podz_fusions ; annulation : podz_fusion_annuler. Admin seulement.';

create or replace function public.podz_fusion_annuler(p_id bigint)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  f public.podz_fusions;
  v_table text;
  v_dep bigint;
  v_restes jsonb := '[]'::jsonb;
  v_retour jsonb;
begin
  if auth.uid() is not null and not public.is_admin_strict() then
    raise exception 'podz : réservé à l''admin' using errcode = '42501';
  end if;
  select * into f from podz_fusions where id = p_id for update;
  if not found then
    raise exception 'podz : fusion inconnue';
  end if;
  if f.annule_le is not null then
    return jsonb_build_object('ok', true, 'change', false, 'id', p_id);
  end if;
  if exists (select 1 from podz_fusions g
              where g.id > f.id and g.annule_le is null
                and (g.label_source = f.label_cible or g.label_cible = f.label_source)) then
    raise exception 'podz : une fusion plus récente touche ces labels, annule-la d''abord';
  end if;

  -- 1. Les podz reviennent à leur label, avec leurs contenus : ceux d'avant la fusion et ceux livrés depuis.
  update pods set label_id = f.label_source where slug = any (f.pods) and label_id = f.label_cible;
  update contenu_labels cl set label_id = f.label_source
   where cl.label_id = f.label_cible
     and (cl.contenu_id in (select e::uuid from jsonb_array_elements_text(f.detail -> 'contenu_labels') e)
          or exists (select 1 from contenus c where c.id = cl.contenu_id and c.pod = any (f.pods)));

  -- 2. Banque d'images et comptes de référence.
  update media_labels set label_id = f.label_source
   where label_id = f.label_cible
     and media_id in (select e::uuid from jsonb_array_elements_text(f.detail -> 'media_labels') e);
  insert into media_labels (media_id, label_id)
  select e::uuid, f.label_source from jsonb_array_elements_text(f.detail -> 'media_labels_deja') e
  on conflict do nothing;
  update compte_reference_labels set label_id = f.label_source
   where label_id = f.label_cible
     and compte_reference_id in (select e::uuid from jsonb_array_elements_text(f.detail -> 'compte_reference_labels') e);
  insert into compte_reference_labels (compte_reference_id, label_id)
  select e::uuid, f.label_source from jsonb_array_elements_text(f.detail -> 'compte_reference_labels_deja') e
  on conflict do nothing;

  -- 3. Ce qui portait son label.
  foreach v_table in array array['bleo_familles', 'bleo_ombre_passages', 'bleo_relectures', 'bleo_banque',
                                 'exemples_natifs', 'exemples_natifs_comptes', 'sources_candidats', 'sources_sujets',
                                 'labels_proposes', 'bible_comptes', 'fonds_video', 'nettoyages_stickers'] loop
    execute format('update public.%I set label_id = $1 where label_id = $2 '
                   'and id in (select e::uuid from jsonb_array_elements_text($3) e)', v_table)
      using f.label_source, f.label_cible, coalesce(f.detail -> v_table, '[]'::jsonb);
  end loop;

  -- 4. Ses applications.
  insert into label_applications
  select * from jsonb_populate_recordset(null::public.label_applications, coalesce(f.detail -> 'label_applications', '[]'::jsonb))
  on conflict do nothing;

  -- 5. Ses comptes, un par un : un compte dont les labels ont changé depuis reste où il est.
  for v_dep in select e::bigint from jsonb_array_elements_text(f.detail -> 'comptes_deplacements') e loop
    begin
      perform public.compte_deplacement_annuler(v_dep);
    exception when others then
      v_restes := v_restes || jsonb_build_object('deplacement', v_dep, 'raison', sqlerrm);
    end;
  end loop;

  v_retour := jsonb_build_object('ok', true, 'change', true, 'id', p_id, 'pods', to_jsonb(f.pods),
                                 'comptes_restes', v_restes);
  update podz_fusions set annule_le = now(), annule_par = auth.uid(), annulation = v_retour where id = p_id;
  return v_retour;
end;
$function$;

comment on function public.podz_fusion_annuler(bigint) is
  'Podz (1020) : défait une fusion de podz_fusions : podz, contenus (aussi ceux livrés depuis), banque, familles, sources et applications reviennent au label source, chaque compte par compte_deplacement_annuler (comptes_restes : ceux qui ont changé depuis). Admin seulement.';

revoke all on function public.podz_fusionner(text, text, text) from public, anon;
revoke all on function public.podz_fusion_annuler(bigint) from public, anon;
grant execute on function public.podz_fusionner(text, text, text), public.podz_fusion_annuler(bigint) to authenticated, service_role;

-- labels_remakes : 1017, plus « pas à agir quand un autre podz de son label a des remakes » (f).

create or replace function public.labels_remakes(p_label uuid default null)
returns jsonb
language sql
stable
security definer
set search_path to 'public'
as $function$
  with reg as (
    select coalesce((select r.valeur -> 'podz' -> 'remakes_d_abord' from reglages r where r.cle = 'bleo'), '{}'::jsonb) as v
  ),
  cfg as (
    select coalesce((reg.v ->> 'recents_jours')::int, 60) as recents_jours,
           coalesce((reg.v ->> 'alerte_jours')::numeric, 7) as alerte_jours,
           coalesce((reg.v ->> 'alerte_min')::int, 10) as alerte_min,
           coalesce((reg.v ->> 'a_agir_semaines_gagnants')::numeric, 1) as semaines_min,
           public.podz_seuil_remake() as seuil,
           public.podz_paliers_vues() as paliers
      from reg
  ),
  po as (
    select p.slug, p.label_id, coalesce(p.modeles, '{}'::text[]) as modeles, (p.langues is null) as originaux
      from pods p
     where p.actif and p.label_id is not null and (p_label is null or p.label_id = p_label)
       and (auth.uid() is null or public.is_admin_strict())
  ),
  -- Ce qui n'est plus à refaire : déjà refait par le podz, ou déjà dans son label par l'import.
  fait as (
    select x.pod, x.tiktok_id from public.podz_posts_refaits() x where x.pod in (select slug from po)
    union
    select y.pod, y.tiktok_id from public.podz_posts_dans_label() y where y.pod in (select slug from po)
  ),
  -- Le palier d'un post : 1 + le nombre de paliers au-dessus de ses vues (podz_palier_vues, sans l'appeler
  -- post par post : 0,7 ms l'appel, 4 s sur tous les podz).
  mm as (
    select m.pod, m.vues, (m.publie_le >= now() - make_interval(days => cfg.recents_jours)) as recent,
           1 + (select count(*) from unnest(cfg.paliers) v where v > m.vues)::int as palier,
           (m.vues >= cfg.seuil) as prouve,
           (m.vues >= cfg.seuil and f.tiktok_id is null and m.ecarte is null) as a_refaire
      from podz_posts_modeles m
      cross join cfg
      left join fait f on f.pod = m.pod and f.tiktok_id = m.tiktok_id
     where m.retenu and m.pod in (select slug from po)
  ),
  par_pod as (
    select mm.pod,
           count(*) filter (where mm.prouve)::int as prouves,
           count(*) filter (where mm.a_refaire)::int as restants,
           count(*) filter (where mm.a_refaire and mm.recent)::int as recents
      from mm
     group by mm.pod
  ),
  par_palier as (
    select mm.pod, mm.palier as i, count(*)::int as restants, count(*) filter (where mm.recent)::int as recents
      from mm
     where mm.a_refaire
     group by mm.pod, mm.palier
  ),
  paliers as (
    select po.slug as pod,
           jsonb_agg(jsonb_build_object('seuil', p.v, 'restants', coalesce(pp.restants, 0), 'recents', coalesce(pp.recents, 0))
                     order by p.i) as paliers
      from po
      cross join cfg
      cross join unnest(cfg.paliers) with ordinality as p(v, i)
      left join par_palier pp on pp.pod = po.slug and pp.i = p.i
     group by po.slug
  ),
  -- Le rythme, comme podz_remakes pour un podz de remakes : ses livraisons des 7 derniers jours, par jour.
  liv as (
    select pl.pod, count(*)::numeric / 7 as n
      from pod_livraisons pl
     where pl.statut in ('a_valider', 'validee') and pl.type in ('original', 'nouveau')
       and pl.created_at >= now() - interval '7 days'
       and pl.pod in (select slug from po)
     group by pl.pod
  ),
  -- Les gagnants de la boîte, comme bleo_jauge : ses familles gagnantes à décliner, et les semaines qu'elles
  -- font au rythme du podz (toutes ses livraisons d'originaux ou de nouveaux des 7 derniers jours).
  boite as (
    select b.label_id, count(distinct b.famille_id)::int as familles
      from bleo_boite b
     where b.label_id in (select label_id from po)
     group by b.label_id
  ),
  livr as (
    select pl.pod, count(*)::numeric / 7.0 as par_jour
      from pod_livraisons pl
     where pl.type in ('original', 'nouveau') and pl.created_at >= now() - interval '7 days'
       and pl.pod in (select slug from po)
     group by pl.pod
  ),
  x as (
    select po.slug, po.label_id, po.modeles, po.originaux,
           coalesce(pp.prouves, 0) > 0 as releve,
           coalesce(pp.restants, 0) as restants, coalesce(pp.recents, 0) as recents,
           coalesce(liv.n, 0) as liv_par_jour, round(coalesce(liv.n, 0), 1) as rythme,
           coalesce(bo.familles, 0) as familles,
           case when coalesce(lv.par_jour, 0) > 0
                then round(coalesce(bo.familles, 0) / (lv.par_jour * 7 / 3), 1) end as semaines,
           cfg.alerte_jours, cfg.alerte_min, cfg.semaines_min
      from po
      cross join cfg
      left join par_pod pp on pp.pod = po.slug
      left join liv on liv.pod = po.slug
      left join boite bo on bo.label_id = po.label_id
      left join livr lv on lv.pod = po.slug
  ),
  e as (
    select x.*,
           case when not x.releve then 'sans_modele'
                when x.restants = 0 then 'full_test'
                -- Un podz d'originaux livre selon le besoin du jour de son label (que seule podz_remakes
                -- calcule, ~6 s) : son alerte est au seuil en posts (10), sans jours à son rythme.
                when x.restants <= greatest(x.alerte_min, case when x.originaux then 0
                                                                else ceil(x.alerte_jours * x.liv_par_jour) end) then 'alerte'
                else 'remakes' end as etat,
           case when x.rythme > 0 and not x.originaux then round(x.restants / x.rythme, 1) end as jours,
           (x.familles = 0 or coalesce(x.semaines < x.semaines_min, false)) as gagnants_bas
      from x
  ),
  -- 1020 : un podz dont le label est nourri aussi par un autre podz actif qui a encore des remakes (deux podz
  -- fusionnés, comme noah dans alpha_male) n'est pas à agir : les comptes du label ont de quoi poster.
  f as (
    select e.*,
           (e.etat <> 'remakes' and e.gagnants_bas
            and not exists (select 1 from e e2 where e2.label_id = e.label_id and e2.slug <> e.slug and e2.etat = 'remakes'))
             as a_agir
      from e
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'label_id', e.label_id,
           'pod', e.slug,
           'originaux', e.originaux,
           'modeles', to_jsonb(e.modeles),
           'restants', e.restants,
           'recents', e.recents,
           'paliers', coalesce(pa.paliers, '[]'::jsonb),
           'par_jour', e.rythme,
           'jours_restants', e.jours,
           'etat', e.etat,
           'familles_en_boite', e.familles,
           'semaines_gagnants', e.semaines,
           'a_agir', e.a_agir,
           -- La phrase de l'OS, telle quelle sur la page des labels et la page Podz.
           'a_agir_raison', case when e.a_agir then
             case e.etat
               when 'sans_modele' then case when cardinality(e.modeles) = 0 then 'aucun compte modèle'
                                            else 'aucun post prouvé relevé chez ses comptes modèles' end
               when 'full_test' then 'plus aucun remake à faire'
               else case when e.restants = 1 then 'plus qu''un remake à faire'
                         else format('plus que %s remakes à faire', e.restants) end
                    || case when e.jours is null then ''
                            when e.jours < 1 then ' (moins d''un jour à son rythme)'
                            else format(' (environ %s jour%s à son rythme)', replace(trim_scale(e.jours)::text, '.', ','),
                                        case when e.jours >= 2 then 's' else '' end) end
             end
             || case when e.familles = 0 then ' et aucune famille gagnante à décliner'
                     when e.familles = 1 then ' et une seule famille gagnante à décliner, moins d''une semaine'
                     else format(' et %s familles gagnantes à décliner, moins d''une semaine', e.familles) end
             || case when e.etat = 'alerte' then ' : il va passer en full test.' else ' : il est en full test.' end
             || ' Lui ajouter un compte modèle depuis la Bible des comptes'
             || case when cardinality(e.modeles) = 0 then '.' else ', ou relever les siens.' end
           end)
           order by e.slug), '[]'::jsonb)
    from f e
    left join paliers pa on pa.pod = e.slug;
$function$;

revoke all on function public.labels_remakes(uuid) from public, anon;
grant execute on function public.labels_remakes(uuid) to authenticated, service_role;

comment on function public.labels_remakes(uuid) is
  'Page Labels (1017, 1020) : par label qui a un podz actif (ou pour un seul), les posts prouvés de ses comptes modèles à refaire (comme podz_remakes), dont récents, par palier de vues (paliers_vues, du plus haut au plus bas), le rythme du podz sur 7 jours, les jours de remakes qu''il reste à ce rythme, l''état (remakes, alerte, full_test, sans_modele), les gagnants de sa boîte (familles, semaines, comme bleo_jauge) et « à agir » : remakes en alerte, finis ou sans modèle ET moins d''une semaine de gagnants, sauf si un autre podz actif de son label a encore des remakes (a_agir, a_agir_raison). Admins seulement.';
