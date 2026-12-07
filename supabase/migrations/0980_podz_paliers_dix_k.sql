-- 0980 : les paliers des labels 100 % podz montent au 10 k, avec un seul
-- compte par langue (go de Max le 6/12, P86 et P92).
--
-- Avant (0874) : une semaine à r > 0,9 faisait monter d'un palier, et le
-- palier 3 donnait 2 comptes par langue (14 × 2). Or le r médian d'un label
-- vaut environ 1 par construction (r = vues ÷ médiane du compte). Des labels
-- sans 10 k montaient donc : tracey au palier 3 le 5/12 (1 post à 10 k sur
-- 158), et ce soir dorian_art, scilla_art et mariadiana_art (aucun 10 k).
-- Et deux comptes d'une même langue se partagent le catalogue : le second
-- fait 0,9 % de posts à 10 k, contre 2,4 % pour un compte seul (analyse du
-- 6/12, §11.8).
--
-- Désormais :
--   - Un label monte d'un palier s'il fait au moins 2,3 % de posts à 10 k sur
--     14 jours (la moyenne des labels 100 % podz), sur 30 posts au moins,
--     après 7 jours au palier. Un post compte quand il a 3 jours
--     (`maturite_jours`), ou dès qu'il a fait 10 k.
--   - Un seul compte par langue : le palier 3 donne 21 langues × 1 compte, au
--     lieu de 14 × 2. Un label fort grandit par de nouvelles langues.
--   - Un label au palier 3 qui ne remplit pas ce critère revient au palier 2
--     (tracey ce jour). Il garde ses comptes, et n'en reçoit plus tant qu'il en
--     a plus que sa cible.
--
-- Réglage `podz_paliers` : `dix_k` = { vues 10 000, part_min 0,023,
-- posts_min 30, jours 14 } ; `paliers[2]` = { langues 21, comptes_par_langue 1 }.
-- `seuil_r` et `passages_min` ne font plus monter ; le r de la semaine reste
-- affiché sur la page Allocation, à côté des posts à 10 k.
--
-- Retour arrière : réappliquer `podz_paliers_maj` et `podz_paliers_etat` de
-- 0874, remettre `paliers[2]` à { langues 14, comptes_par_langue 2 } ; un
-- label redescendu se remonte par `podz_passer_en_paliers(label, 3)`.
--
-- ✅ Appliquée le 2026-12-06 à 14 h 58 (heure de Paris, MCP), sur go de Max.
-- tracey est revenu au palier 2 (1 post à 10 k sur 158). Ce soir, seuls
-- thinkuke_art (2 sur 53, 19 h 23) et highlevel_art (17 sur 96, 0 h 23) montent
-- au palier 3 ; dorian_art, scilla_art et mariadiana_art (aucun 10 k) restent
-- au palier 2.

set lock_timeout = '5s';

-- 1. Le réglage : critère au 10 k, palier 3 à un compte par langue.
update public.reglages
   set valeur = jsonb_set(
                  jsonb_set(valeur, '{paliers,2}', '{"langues": 21, "comptes_par_langue": 1}'::jsonb),
                  '{dix_k}', '{"vues": 10000, "part_min": 0.023, "posts_min": 30, "jours": 14}'::jsonb, true),
       updated_at = now()
 where cle = 'podz_paliers';

-- 2. Les posts à 10 k d'un label sur 14 jours.
create or replace function public.podz_label_dix_k(p_label uuid)
returns table (posts integer, posts_10k integer, part numeric)
language sql
stable
security definer
set search_path to 'public'
as $function$
  with cfg as (
    select coalesce((valeur->'dix_k'->>'jours')::integer, 14) as jours,
           coalesce((valeur->'dix_k'->>'vues')::integer, 10000) as vues,
           coalesce((valeur->>'maturite_jours')::integer, 3) as maturite
      from reglages where cle = 'podz_paliers'
  ),
  p as (
    select pa.vues >= cfg.vues as dix_k
      from passages pa, cfg
     where pa.statut = 'publie' and pa.vues is not null
       and pa.date_publication_prevue > current_date - cfg.jours
       and (pa.date_publication_prevue <= current_date - cfg.maturite or pa.vues >= cfg.vues)
       and exists (select 1 from contenu_labels cl where cl.contenu_id = pa.contenu_id and cl.label_id = p_label)
  )
  select count(*)::integer,
         (count(*) filter (where dix_k))::integer,
         (count(*) filter (where dix_k))::numeric / nullif(count(*), 0)
    from p;
$function$;

-- 3. La tâche horaire : la montée se juge au 10 k.
create or replace function public.podz_paliers_maj()
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  cfg jsonb := coalesce((select valeur from reglages where cle = 'podz_paliers'), '{}'::jsonb);
  v_depuis timestamptz := coalesce((cfg->>'depuis')::timestamptz, now());
  v_part numeric := coalesce((cfg->'dix_k'->>'part_min')::numeric, 0.023);
  v_min integer := coalesce((cfg->'dix_k'->>'posts_min')::integer, 30);
  v_jours integer := coalesce((cfg->>'jours_min')::integer, 7);
  v_max smallint := coalesce(jsonb_array_length(cfg->'paliers'), 3)::smallint;
  r record;
  s record;
  v_entres jsonb := '[]';
  v_montes jsonb := '[]';
  v_langues jsonb := '{}';
  v_ouvertes text[];
begin
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'podz : réservé aux admins' using errcode = '42501';
  end if;

  for r in
    select l.id, l.slug
      from labels_100_podz v join labels l on l.id = v.label_id
     where l.palier_podz is null and v.pod_actif and l.created_at >= v_depuis
  loop
    if public.podz_palier_entree(r.id) then
      v_entres := v_entres || to_jsonb(r.slug);
    end if;
  end loop;

  for r in
    select l.id, l.slug, l.palier_podz
      from labels l
     where l.palier_podz is not null and l.palier_podz < v_max
       and coalesce(l.palier_podz_depuis, now()) <= now() - make_interval(days => v_jours)
  loop
    select * into s from public.podz_label_dix_k(r.id);
    if coalesce(s.posts, 0) >= v_min and coalesce(s.part, 0) >= v_part then
      update labels set palier_podz = r.palier_podz + 1, palier_podz_depuis = now() where id = r.id;
      insert into podz_paliers_journal (label_id, de, a, par, raison)
      values (r.id, r.palier_podz, r.palier_podz + 1, 'auto',
              jsonb_build_object('regle', 'posts à 10 k (0980)', 'posts', s.posts, 'posts_10k', s.posts_10k,
                                 'part_10k', round(s.part, 4), 'seuil', v_part));
      v_montes := v_montes || jsonb_build_object('label', r.slug, 'palier', r.palier_podz + 1,
                                                 'posts', s.posts, 'posts_10k', s.posts_10k, 'part_10k', round(s.part, 4));
    end if;
  end loop;

  for r in select l.id, l.slug from labels l where l.palier_podz is not null loop
    v_ouvertes := public.podz_palier_ouvrir_langues(r.id);
    if cardinality(v_ouvertes) > 0 then
      v_langues := v_langues || jsonb_build_object(r.slug, to_jsonb(v_ouvertes));
    end if;
  end loop;

  return jsonb_build_object('entres', v_entres, 'montes', v_montes, 'langues_ouvertes', v_langues);
end;
$function$;

-- 4. L'état des paliers, pour la page Allocation : les posts à 10 k en plus.
drop function if exists public.podz_paliers_etat();
create function public.podz_paliers_etat()
returns table (label_id uuid, label text, pod text, palier smallint, depuis timestamptz,
               langues_cible integer, comptes_par_langue integer, langues_ouvertes integer, comptes integer,
               passages_semaine integer, r_semaine numeric, montee_possible_le timestamptz,
               posts_14j integer, posts_10k_14j integer, part_10k numeric)
language sql
stable
security definer
set search_path to 'public'
as $function$
  select l.id, l.slug, v.pod, l.palier_podz, l.palier_podz_depuis,
         (public.podz_palier_cible(l.palier_podz)->>'langues')::integer,
         (public.podz_palier_cible(l.palier_podz)->>'comptes_par_langue')::integer,
         (select count(*)::integer from pods p cross join lateral unnest(p.langues) x
           where p.label_id = l.id and p.actif and p.langues is not null),
         (select count(distinct cl.compte_id)::integer from compte_labels cl
            join comptes c on c.id = cl.compte_id and c.is_active where cl.label_id = l.id),
         s.passages, s.r_median,
         case when l.palier_podz is not null and l.palier_podz < 3
              then l.palier_podz_depuis + make_interval(days => coalesce(
                     (select (valeur->>'jours_min')::integer from reglages where cle = 'podz_paliers'), 7)) end,
         d.posts, d.posts_10k, round(d.part, 4)
    from labels_100_podz v
    join labels l on l.id = v.label_id
    left join lateral public.podz_label_r_semaine(l.id) s on true
    left join lateral public.podz_label_dix_k(l.id) d on true
   where v.pod_actif and (auth.uid() is null or public.is_admin());
$function$;

-- 5. Un label au palier 3 sans le critère redescend au palier 2 (tracey).
do $t$
declare
  cfg jsonb := (select valeur from reglages where cle = 'podz_paliers');
  r record;
begin
  for r in
    select l.id, d.posts, d.posts_10k, d.part
      from labels l cross join lateral public.podz_label_dix_k(l.id) d
     where l.palier_podz = 3
       and not (coalesce(d.posts, 0) >= (cfg->'dix_k'->>'posts_min')::integer
                and coalesce(d.part, 0) >= (cfg->'dix_k'->>'part_min')::numeric)
  loop
    update labels set palier_podz = 2, palier_podz_depuis = now() where id = r.id;
    insert into podz_paliers_journal (label_id, de, a, par, raison)
    values (r.id, 3, 2, 'claude',
            jsonb_build_object('regle', 'critère des posts à 10 k (0980, go de Max le 6/12)', 'posts', r.posts,
                               'posts_10k', r.posts_10k, 'part_10k', round(r.part, 4)));
  end loop;
end
$t$;

revoke all on function public.podz_label_dix_k(uuid) from public, anon;
revoke all on function public.podz_paliers_etat() from public, anon;
grant execute on function public.podz_label_dix_k(uuid) to authenticated, service_role;
grant execute on function public.podz_paliers_etat() to authenticated, service_role;

comment on function public.podz_label_dix_k(uuid) is
  'Posts d''un label sur 14 jours (mûrs à 3 jours, ou déjà à 10 k) et ceux qui ont fait 10 k (0980). Critère de montée des paliers podz.';
comment on function public.podz_paliers_maj() is
  'Tâche horaire des paliers podz (0874, 0980) : nouveaux labels au palier 1, montée à 2,3 % de posts à 10 k sur 14 jours (30 posts au moins), langues du palier ouvertes.';
