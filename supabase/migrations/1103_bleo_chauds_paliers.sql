-- 1103 : BLEO, flux tendu, étape A du plan patate chaude (« réservation affinée », 14/12). Une patate
-- ne prend un créneau que si elle rapporte plus que lui. Spec : docs/flux-tendu.md, 3.1 bis.
--
-- Pourquoi : les 255 posts réservés publiés les 10 et 11/12 ont fait 13,3 % de 25 k, mais très
-- inégalement. Selon la patate (jours depuis le repérage, vues au repérage) :
--   fraîche (1–2 jours) et déjà ≥ 25 k : 39 % (46 posts) ; fraîche à 10–25 k : 14 % (43) ;
--   ancienne (3 jours et plus) à ≥ 25 k : 15 % (47) ; ancienne à 10–25 k : 3,8 % (78) ;
--   sous 10 k au repérage : 0 % (41).
-- Or le créneau pris coûte de plus en plus : valeur médiane 1,72 au plan du 10/12, 2,83 au plan du
-- 14/12, et un créneau à 3–4 de valeur fait déjà 9 % de 25 k. Une patate à 4 % qui le prend en
-- fait perdre.
--
-- La règle des paliers (`bleo_chauds_reserver_paliers`), au même moment que la règle de 1046 (juste
-- après le tirage de 14 h, dans le plan du lendemain), dans le label de la patate seulement :
-- 1. Palier de chaque patate (`bleo_chauds_palier`), d'après `bleo_chauds.vues` (vues au repérage)
--    et les jours entre le repérage et le jour du plan :
--      A : ≤ 2 jours et ≥ 25 k : taux 39 %, jusqu'à 10 langues neuves par jour ;
--      B : ≤ 2 jours à 10–25 k, ou plus vieille à ≥ 25 k : 15 %, 5 langues ;
--      C : plus vieille, 10–25 k : 4 %, 2 langues ;
--      exclue : sous 10 k au repérage (elle reste repérée, pour le suivi).
-- 2. Chance de la patate dans une langue = taux du palier, × 0,5 si le taux de 25 k de l'OS dans la
--    langue (45 jours, posts mûrs) est sous 3,5 %.
-- 3. Chance du créneau = barème de sa `valeur_tirage` (`bleo_chauds_bareme`, file valeur, posts
--    publiés du 20/11 au 11/12 hors réservations) : < 1 : 0,5 % ; 1–2 : 1,3 % ; 2–2,5 : 3,5 % ;
--    2,5–3 : 5,0 % ; 3–4 : 9,2 % ; ≥ 4 : 14,7 %.
-- 4. Tous les placements possibles (patate, créneau du label dans une langue neuve) sont rangés par
--    gain décroissant (chance de la patate − chance du créneau) et pris tant que le gain dépasse
--    2 points (`marge`), dans les plafonds : langues du palier (celles que la loterie a déjà
--    données dans ce plan comprises), 25 % des créneaux du label, un créneau par langue et par
--    patate. Une patate forte passe donc avant une faible, et prend d'abord les créneaux les plus
--    faibles. Le reste ne change pas : mêmes créneaux possibles (file valeur, jamais un test, un
--    rappel ni un chaud placé dans une langue neuve), même éligibilité (`bleo_chaud_servable`),
--    jamais deux fois le même contenu sur un compte, pas la même accroche à moins de
--    `meme_famille_jours` ni dans le plan du compte.
-- 5. Chaque réservation garde son palier, sa chance et celle du créneau pris dans
--    `bleo_chauds_places` (nouvelles colonnes `regle`, `palier`, `chance`, `chance_creneau`).
-- 6. À blanc (`p_appliquer = false`) sur un plan déjà réservé, le plan est relu tel que le tirage
--    l'a laissé (chaque créneau réservé reprend son contenu remplacé), avec les passages connus à la
--    fin du tirage : on compare les deux règles sur le même plan.
--
-- `bleo_chauds_reserver` (1046) choisit la règle d'après `reglages.bleo.flux_tendu.reservation.regle` :
-- « simple » (1046, par défaut) ou « paliers ». Le cron de 14 h ne change pas.
--
-- `bleo_chauds_bilan_paliers(jours)` : par palier et format (texte, livré), puis par plan et palier,
-- les créneaux réservés du tirage suivi, servis, publiés, mûrs (après le relevé de la 3e nuit, le
-- dernier : relevés à 4 h), à 25 k, et les 25 k attendus de la patate et du créneau pris (gain net =
-- 25 k obtenus − 25 k attendus des créneaux pris). Les réservations faites avant 1103 sont rangées
-- dans leur palier après coup, avec la même règle. C'est la base du recalibrage chaque semaine.
--
-- Réglage : les nouvelles clés de `reservation` sont ajoutées sans toucher aux autres, avec
-- `regle = "simple"` : rien ne change au tirage. L'allumer (go d'Adrien) :
--   update reglages set valeur = jsonb_set(valeur, '{flux_tendu,reservation,regle}', '"paliers"') where cle = 'bleo';
-- Retour arrière : `regle = "simple"`, effet au tirage suivant.
--
-- Numérotée 1103 : 1101 a été pris sur main par photos_couleurs_filtres. En base sous le nom
-- « 1101_bleo_chauds_paliers ».
--
-- ✅ Appliquée le 2026-12-14 vers 14 h 30 (heure de Paris, MCP), sur go d'Adrien (« fais »), après le
-- tirage de 14 h, règle laissée sur « simple ». À blanc sur le plan du 15/12 (run 779a66eb, déjà
-- réservé par la règle simple : 193 créneaux pour 69 contenus, valeur remplacée médiane 2,86),
-- relu tel que le tirage l'avait laissé, 287 patates (A 14, B 135, C 103, exclues 35) :
--   règle simple : 25,9 posts à 25 k attendus des patates, 14,1 des créneaux pris : gain +11,8 ;
--                  89 créneaux pris à perte ou sous la marge (55 par des B, 17 par des C, 17 par des exclues) ;
--   paliers      : 135 créneaux pour 42 contenus (A 53, B 77, C 5), valeur remplacée médiane 1,96 ;
--                  28,1 attendus des patates, 6,8 des créneaux pris : gain +21,2 ; 1 label au plafond
--                  (la règle simple l'atteignait 109 fois) ; 676 couples (patate, langue) sans créneau
--                  qui vaille la marge.
-- Le bilan par palier (14 jours, posts mûrs de la règle simple) retrouve les taux du plan : A 37,5 %
-- (48 posts), B 14,4 % (90), C 4,1 % (73), exclues 0 % (40) en texte + banque.
--
-- ✅ Allumée le 14/12 vers 15 h (heure de Paris), sur go d'Adrien : `reservation.regle = "paliers"`.
-- Premier tirage concerné : 15/12 à 14 h (plan du 16/12). Le plan du 15/12 garde la règle simple.

-- 1. Réglage : les clés qui manquent, sans écraser celles qui existent.
update public.reglages
   set valeur = jsonb_set(valeur, '{flux_tendu,reservation}',
         jsonb_build_object(
           'regle', 'simple',
           'vues_min', 10000, 'vues_fort', 25000, 'jours_frais', 2, 'marge', 0.02,
           'langue_faible', jsonb_build_object('seuil', 0.035, 'facteur', 0.5),
           'paliers', jsonb_build_object(
             'A', jsonb_build_object('taux', 0.39, 'langues', 10),
             'B', jsonb_build_object('taux', 0.15, 'langues', 5),
             'C', jsonb_build_object('taux', 0.04, 'langues', 2)),
           'bareme', jsonb_build_array(
             jsonb_build_object('jusqua', 1, 'taux', 0.005),
             jsonb_build_object('jusqua', 2, 'taux', 0.013),
             jsonb_build_object('jusqua', 2.5, 'taux', 0.035),
             jsonb_build_object('jusqua', 3, 'taux', 0.05),
             jsonb_build_object('jusqua', 4, 'taux', 0.092),
             jsonb_build_object('jusqua', null, 'taux', 0.147)))
         || coalesce(valeur->'flux_tendu'->'reservation', '{}'::jsonb))
 where cle = 'bleo' and valeur ? 'flux_tendu';

-- 2. La trace de chaque réservation.
alter table public.bleo_chauds_places
  add column if not exists regle text,
  add column if not exists palier text,
  add column if not exists chance numeric,
  add column if not exists chance_creneau numeric;
comment on column public.bleo_chauds_places.regle is
  'BLEO (1103) : la règle qui a réservé (paliers) ; vide = règle simple de 1046.';
comment on column public.bleo_chauds_places.palier is
  'BLEO (1103) : palier de la patate (A, B, C) au moment de la réservation.';
comment on column public.bleo_chauds_places.chance is
  'BLEO (1103) : chance de 25 k de la patate dans cette langue (taux du palier × facteur de la langue).';
comment on column public.bleo_chauds_places.chance_creneau is
  'BLEO (1103) : chance de 25 k du créneau pris, d''après le barème de sa valeur.';

-- 3. La règle complète : le réglage, avec les valeurs de départ pour les clés qui manquent.
create or replace function public.bleo_chauds_regle()
returns jsonb
language sql
stable
set search_path to 'public'
as $function$
  select jsonb_build_object(
           'actif', false, 'regle', 'simple', 'fenetre_jours', 10, 'langues_par_jour', 5,
           'part_label_max', 0.25, 'vues_min', 10000, 'vues_fort', 25000, 'jours_frais', 2, 'marge', 0.02,
           'langue_faible', jsonb_build_object('seuil', 0.035, 'facteur', 0.5),
           'paliers', jsonb_build_object(
             'A', jsonb_build_object('taux', 0.39, 'langues', 10),
             'B', jsonb_build_object('taux', 0.15, 'langues', 5),
             'C', jsonb_build_object('taux', 0.04, 'langues', 2)),
           'bareme', jsonb_build_array(
             jsonb_build_object('jusqua', 1, 'taux', 0.005),
             jsonb_build_object('jusqua', 2, 'taux', 0.013),
             jsonb_build_object('jusqua', 2.5, 'taux', 0.035),
             jsonb_build_object('jusqua', 3, 'taux', 0.05),
             jsonb_build_object('jusqua', 4, 'taux', 0.092),
             jsonb_build_object('jusqua', null, 'taux', 0.147)))
         || coalesce((select valeur->'flux_tendu'->'reservation' from reglages where cle = 'bleo'), '{}'::jsonb);
$function$;

revoke execute on function public.bleo_chauds_regle() from public, anon;
comment on function public.bleo_chauds_regle() is
  'BLEO (1103) : reglages.bleo.flux_tendu.reservation complété des valeurs de départ (paliers, barème, marge, facteur de langue).';

-- 4. Le palier d'une patate : vues au repérage, jours entre le repérage et le jour du plan.
create or replace function public.bleo_chauds_palier(p_vues numeric, p_jours integer, p_regle jsonb)
returns text
language sql
immutable
set search_path to 'public'
as $function$
  select case
    when p_vues is null or p_jours is null then null
    when p_vues < coalesce((p_regle->>'vues_min')::numeric, 10000) then null
    when p_jours <= coalesce((p_regle->>'jours_frais')::int, 2)
         and p_vues >= coalesce((p_regle->>'vues_fort')::numeric, 25000) then 'A'
    when p_jours <= coalesce((p_regle->>'jours_frais')::int, 2)
         or p_vues >= coalesce((p_regle->>'vues_fort')::numeric, 25000) then 'B'
    else 'C'
  end;
$function$;

revoke execute on function public.bleo_chauds_palier(numeric, integer, jsonb) from public, anon;
comment on function public.bleo_chauds_palier(numeric, integer, jsonb) is
  'BLEO (1103) : A (fraîche et ≥ vues_fort), B (fraîche, ou ≥ vues_fort), C (le reste), null sous vues_min (exclue).';

-- 5. La chance de 25 k d'un créneau, d'après le barème de sa valeur (vide = la tranche la plus basse).
create or replace function public.bleo_chauds_bareme(p_valeur numeric, p_regle jsonb)
returns numeric
language sql
immutable
set search_path to 'public'
as $function$
  select coalesce((
    select (b->>'taux')::numeric
      from jsonb_array_elements(p_regle->'bareme') with ordinality as t(b, i)
     where b->>'jusqua' is null or coalesce(p_valeur, 0) < (b->>'jusqua')::numeric
     order by t.i
     limit 1), 0);
$function$;

revoke execute on function public.bleo_chauds_bareme(numeric, jsonb) from public, anon;
comment on function public.bleo_chauds_bareme(numeric, jsonb) is
  'BLEO (1103) : chance de 25 k d''un créneau de la file valeur selon sa valeur_tirage (reservation.bareme : tranches « jusqua » exclu).';

-- 6. La réservation par paliers.
create or replace function public.bleo_chauds_reserver_paliers(p_run uuid default null, p_appliquer boolean default false)
returns jsonb
language plpgsql
set search_path to 'public'
as $function$
declare
  reg jsonb;
  rv jsonb;
  v_run uuid;
  v_jour date;
  v_debut timestamptz;
  v_fini timestamptz;
  v_fenetre integer;
  v_part numeric;
  v_marge numeric;
  v_seuil numeric;
  v_facteur numeric;
  v_j_famille integer;
  v_relu boolean := false;
  v_labels_plafond uuid[] := '{}';
  r record;
begin
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'bleo : réservé aux admins' using errcode = '42501';
  end if;
  select valeur into reg from reglages where cle = 'bleo';
  rv := public.bleo_chauds_regle();
  v_fenetre := (rv->>'fenetre_jours')::int;
  v_part := (rv->>'part_label_max')::numeric;
  v_marge := (rv->>'marge')::numeric;
  v_seuil := (rv->'langue_faible'->>'seuil')::numeric;
  v_facteur := (rv->'langue_faible'->>'facteur')::numeric;
  v_j_famille := coalesce((reg->'garde_fous'->>'meme_famille_jours')::int, 10);

  if p_run is null then
    select id, jour_vise, demarre_le, fini_le into v_run, v_jour, v_debut, v_fini from bleo_runs
     where jour_vise = (now() at time zone 'Europe/Paris')::date + 1 and fini_le is not null and erreur is null
     order by demarre_le desc limit 1;
  else
    select id, jour_vise, demarre_le, fini_le into v_run, v_jour, v_debut, v_fini from bleo_runs
     where id = p_run and fini_le is not null and erreur is null;
  end if;
  if v_run is null then
    return jsonb_build_object('ignore', 'pas de plan fini');
  end if;
  if p_appliquer and exists (select 1 from bleo_chauds_places where run_id = v_run) then
    return jsonb_build_object('run_id', v_run, 'deja', true);
  end if;
  v_relu := not p_appliquer and exists (select 1 from bleo_chauds_places where run_id = v_run);

  drop table if exists pg_temp.fp_plan, pg_temp.fp_chauds, pg_temp.fp_publiees, pg_temp.fp_taux,
                       pg_temp.fp_cap, pg_temp.fp_cand, pg_temp.fp_res;

  -- Le plan, avec le thème (famille d'accroche) de chaque créneau.
  create temp table fp_plan on commit drop as
  select o.id, o.compte_id, o.contenu_id, o.langue, lower(o.langue) as lg, o.application_id,
         o.label_id, o.file_bleo, o.valeur_tirage, public.bleo_theme_famille(c.famille_id) as theme,
         false as protege
    from bleo_ombre_passages o
    join contenus c on c.id = o.contenu_id
   where o.run_id = v_run;
  create unique index on fp_plan (id);
  create index on fp_plan (compte_id);
  create index on fp_plan (contenu_id, lg);
  create index on fp_plan (label_id, lg);

  -- À blanc sur un plan déjà réservé : le plan tel que le tirage l'a laissé.
  if v_relu then
    update fp_plan o
       set contenu_id = cp.contenu_remplace_id, valeur_tirage = cp.valeur_remplacee,
           theme = public.bleo_theme_famille(c.famille_id)
      from bleo_chauds_places cp
      join contenus c on c.id = cp.contenu_remplace_id
     where cp.run_id = v_run and cp.ombre_id = o.id;
  end if;

  -- Les patates de la fenêtre, repérées avant le tirage, et leur palier.
  create temp table fp_chauds on commit drop as
  select ch.contenu_id, ch.vues, ch.label_id, ch.livre, public.bleo_theme_famille(c.famille_id) as theme,
         coalesce((reg->'garde_fous'->'meme_famille_jours_labels'->>l.slug)::int, v_j_famille) as j_famille,
         v_jour - (ch.premier_releve at time zone 'Europe/Paris')::date as jours,
         public.bleo_chauds_palier(ch.vues, v_jour - (ch.premier_releve at time zone 'Europe/Paris')::date, rv) as palier,
         0::numeric as taux, 0 as langues_max, 0 as deja, 0 as pris
    from bleo_chauds ch
    join contenus c on c.id = ch.contenu_id
    left join labels l on l.id = ch.label_id
   where ch.dernier_releve >= (v_jour - v_fenetre)::timestamp at time zone 'Europe/Paris'
     and ch.premier_releve < v_debut
     and c.statut = 'valide' and c.import_statut = 'done' and ch.label_id is not null;
  alter table fp_chauds add primary key (contenu_id);
  update fp_chauds
     set taux = coalesce((rv->'paliers'->palier->>'taux')::numeric, 0),
         langues_max = coalesce((rv->'paliers'->palier->>'langues')::int, 0)
   where palier is not null;

  -- Les langues où chaque patate a déjà un passage (rappels exclus), connues à la fin du tirage.
  create temp table fp_publiees on commit drop as
  select distinct p.contenu_id, lower(p.langue) as lg
    from passages p join fp_chauds ch on ch.contenu_id = p.contenu_id
   where p.statut in ('assigne', 'valide_par_poster', 'publie') and not coalesce(p.est_rappel, false)
     and p.langue is not null
     and (p_appliquer or p.created_at <= v_fini);
  alter table fp_publiees add primary key (contenu_id, lg);

  -- Une patate que la loterie a mise dans une langue neuve garde sa place, et cette langue compte
  -- dans son plafond du jour.
  update fp_plan o set protege = true
   where exists (select 1 from fp_chauds x where x.contenu_id = o.contenu_id)
     and not exists (select 1 from fp_publiees s where s.contenu_id = o.contenu_id and s.lg = o.lg);
  update fp_chauds ch
     set deja = (select count(distinct o.lg) from fp_plan o where o.contenu_id = ch.contenu_id and o.protege);

  -- Le taux de 25 k de chaque langue (45 jours, posts mûrs).
  create temp table fp_taux on commit drop as
  select lower(p.langue) as lg, avg((p.vues >= 25000)::int)::numeric as taux
    from passages p
   where p.statut = 'publie' and not coalesce(p.est_rappel, false) and p.vues is not null
     and p.publie_at between now() - interval '45 days' and now() - interval '3 days'
   group by 1;

  -- Le plafond par label : une part de ses créneaux du plan.
  create temp table fp_cap on commit drop as
  select o.label_id, floor(v_part * count(*))::int as cap, 0 as pris
    from fp_plan o
   where o.file_bleo in ('valeur', 'juger') and o.label_id is not null
   group by 1;
  alter table fp_cap add primary key (label_id);

  -- Tous les placements possibles : un créneau valeur du label de la patate, dans une langue neuve
  -- pour elle, sur un compte qui ne l'a jamais eue.
  create temp table fp_cand on commit drop as
  select ch.contenu_id, ch.palier, ch.vues, ch.label_id, ch.theme, ch.j_famille,
         o.id as ombre_id, o.compte_id, o.application_id, o.langue, o.lg, o.valeur_tirage,
         o.contenu_id as remplace_id,
         round(ch.taux * case when coalesce(t.taux, 0) < v_seuil then v_facteur else 1 end, 4) as chance,
         public.bleo_chauds_bareme(o.valeur_tirage, rv) as chance_creneau
    from fp_chauds ch
    join fp_plan o on o.label_id = ch.label_id and o.file_bleo = 'valeur' and not o.protege
    left join fp_taux t on t.lg = o.lg
   where ch.palier is not null
     and not exists (select 1 from fp_publiees s where s.contenu_id = ch.contenu_id and s.lg = o.lg)
     and not exists (select 1 from fp_plan o2 where o2.contenu_id = ch.contenu_id and o2.lg = o.lg)
     and not exists (select 1 from passages p where p.compte_id = o.compte_id and p.contenu_id = ch.contenu_id
                                              and (p_appliquer or p.created_at <= v_fini));

  create temp table fp_res (
    ombre_id uuid primary key, compte_id uuid, langue text, lg text, contenu_id uuid, palier text,
    remplace_id uuid, valeur_remplacee numeric, valeur numeric, chance numeric, chance_creneau numeric
  ) on commit drop;
  create unique index on fp_res (contenu_id, lg);

  for r in
    select * from fp_cand
     where chance - chance_creneau > v_marge
     order by chance - chance_creneau desc, chance desc, vues desc, valeur_tirage nulls first,
              contenu_id, compte_id
  loop
    -- le créneau est encore libre, et la patate n'a pas encore cette langue
    continue when exists (select 1 from fp_res x where x.ombre_id = r.ombre_id);
    continue when exists (select 1 from fp_res x where x.contenu_id = r.contenu_id and x.lg = r.lg);
    -- les langues du palier
    continue when exists (select 1 from fp_chauds ch where ch.contenu_id = r.contenu_id
                                                      and ch.deja + ch.pris >= ch.langues_max);
    -- 25 % des créneaux du label
    if coalesce((select f.pris >= f.cap from fp_cap f where f.label_id = r.label_id), true) then
      if not r.label_id = any(v_labels_plafond) then
        v_labels_plafond := v_labels_plafond || r.label_id;
      end if;
      continue;
    end if;
    -- pas la même accroche (thème) sur le compte : ni dans son plan, ni à moins de j_famille jours
    continue when r.theme is not null and exists (
      select 1 from fp_plan o2 where o2.compte_id = r.compte_id and o2.id <> r.ombre_id and o2.theme = r.theme);
    continue when r.theme is not null and exists (
      select 1 from passages p join contenus c2 on c2.id = p.contenu_id
       where p.compte_id = r.compte_id
         and abs(p.date_publication_prevue - v_jour) < r.j_famille
         and (p_appliquer or p.created_at <= v_fini)
         and public.bleo_theme_famille(c2.famille_id) = r.theme);
    -- servable sur ce compte, pour cette appli
    continue when not public.bleo_chaud_servable(r.contenu_id, r.compte_id, r.application_id);

    insert into fp_res (ombre_id, compte_id, langue, lg, contenu_id, palier, remplace_id, valeur_remplacee,
                        valeur, chance, chance_creneau)
    values (r.ombre_id, r.compte_id, r.langue, r.lg, r.contenu_id, r.palier, r.remplace_id, r.valeur_tirage,
            (select bv.valeur from bleo_valeurs bv where bv.contenu_id = r.contenu_id and bv.langue = r.langue),
            r.chance, r.chance_creneau);
    update fp_plan set contenu_id = r.contenu_id, theme = r.theme, protege = true where id = r.ombre_id;
    update fp_cap set pris = pris + 1 where label_id = r.label_id;
    update fp_chauds set pris = pris + 1 where contenu_id = r.contenu_id;
  end loop;

  if p_appliquer then
    update bleo_ombre_passages o
       set contenu_id = x.contenu_id, valeur_tirage = x.valeur, categorie = 'recolte', relache = null
      from fp_res x
     where o.id = x.ombre_id;
    insert into bleo_chauds_places (run_id, ombre_id, jour, compte_id, langue, contenu_id,
                                    contenu_remplace_id, valeur_remplacee, valeur,
                                    regle, palier, chance, chance_creneau)
    select v_run, x.ombre_id, v_jour, x.compte_id, x.langue, x.contenu_id, x.remplace_id, x.valeur_remplacee,
           x.valeur, 'paliers', x.palier, x.chance, x.chance_creneau
      from fp_res x;
  end if;

  return jsonb_build_object(
    'run_id', v_run,
    'jour_vise', v_jour,
    'regle', 'paliers',
    'applique', p_appliquer,
    'plan_relu', v_relu,
    'chauds', (select count(*) from fp_chauds),
    'chauds_par_palier', (select jsonb_object_agg(coalesce(palier, 'exclue'), n)
                            from (select palier, count(*) as n from fp_chauds group by 1) z),
    'places', (select count(*) from fp_res),
    'contenus_places', (select count(distinct contenu_id) from fp_res),
    'par_palier', (select coalesce(jsonb_object_agg(palier, jsonb_build_object(
                       'places', n, 'contenus', nc, 'chance_moyenne', cm, 'chance_creneau_moyenne', ccm)), '{}'::jsonb)
                     from (select palier, count(*) as n, count(distinct contenu_id) as nc,
                                  round(avg(chance), 3) as cm, round(avg(chance_creneau), 3) as ccm
                             from fp_res group by 1) z),
    'attendu_25k', (select round(coalesce(sum(chance), 0), 1) from fp_res),
    'attendu_creneaux_pris', (select round(coalesce(sum(chance_creneau), 0), 1) from fp_res),
    'gain_attendu', (select round(coalesce(sum(chance - chance_creneau), 0), 1) from fp_res),
    -- couples (patate, langue neuve) qui avaient un créneau, mais aucun qui vaille la marge
    'couples_sous_marge', (select count(*) from (
                              select contenu_id, lg from fp_cand group by 1, 2
                              having max(chance - chance_creneau) <= v_marge) z),
    'labels_au_plafond', coalesce(array_length(v_labels_plafond, 1), 0),
    'valeur_remplacee_mediane', (select round(percentile_cont(0.5) within group (order by valeur_remplacee)::numeric, 2) from fp_res),
    'par_label', (select coalesce(jsonb_object_agg(l.nom, z.n), '{}'::jsonb)
                    from (select ch.label_id, count(*) as n from fp_res x join fp_chauds ch on ch.contenu_id = x.contenu_id
                           group by 1) z
                    join labels l on l.id = z.label_id),
    'par_langue', (select coalesce(jsonb_object_agg(langue, n), '{}'::jsonb)
                     from (select langue, count(*) as n from fp_res group by 1) z)
  );
end;
$function$;

revoke execute on function public.bleo_chauds_reserver_paliers(uuid, boolean) from public, anon;
comment on function public.bleo_chauds_reserver_paliers(uuid, boolean) is
  'BLEO (1103) : la réservation par paliers. Chaque patate (A, B, C) prend les créneaux de son label dans ses langues neuves par gain décroissant (chance du palier × langue − barème du créneau), tant que le gain dépasse la marge. p_appliquer = false : à blanc ; sur un plan déjà réservé, relu tel que le tirage l''a laissé.';

-- 7. `bleo_chauds_reserver` (1046) choisit la règle. La règle simple ne change pas.
create or replace function public.bleo_chauds_reserver(p_run uuid default null, p_appliquer boolean default false)
returns jsonb
language plpgsql
set search_path to 'public'
as $function$
declare
  reg jsonb;
  rv jsonb;
  v_run uuid;
  v_jour date;
  v_fenetre integer;
  v_par_jour integer;
  v_part numeric;
  v_j_famille integer;
  rc record;
  rl record;
  v_slot record;
  v_deja integer;
  v_pris integer;
  v_sans_creneau integer := 0;
  v_plafond_label integer := 0;
begin
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'bleo : réservé aux admins' using errcode = '42501';
  end if;
  select valeur into reg from reglages where cle = 'bleo';
  rv := coalesce(reg->'flux_tendu'->'reservation', '{}'::jsonb);
  -- 1103 : la règle des paliers, si elle est allumée.
  if coalesce(rv->>'regle', 'simple') = 'paliers' then
    return public.bleo_chauds_reserver_paliers(p_run, p_appliquer);
  end if;
  v_fenetre := coalesce((rv->>'fenetre_jours')::int, 10);
  v_par_jour := coalesce((rv->>'langues_par_jour')::int, 5);
  v_part := coalesce((rv->>'part_label_max')::numeric, 0.25);
  v_j_famille := coalesce((reg->'garde_fous'->>'meme_famille_jours')::int, 10);

  if p_run is null then
    select id, jour_vise into v_run, v_jour from bleo_runs
     where jour_vise = (now() at time zone 'Europe/Paris')::date + 1 and fini_le is not null and erreur is null
     order by demarre_le desc limit 1;
  else
    select id, jour_vise into v_run, v_jour from bleo_runs
     where id = p_run and fini_le is not null and erreur is null;
  end if;
  if v_run is null then
    return jsonb_build_object('ignore', 'pas de plan fini');
  end if;
  if p_appliquer and exists (select 1 from bleo_chauds_places where run_id = v_run) then
    return jsonb_build_object('run_id', v_run, 'deja', true);
  end if;

  drop table if exists pg_temp.fc_plan, pg_temp.fc_chauds, pg_temp.fc_publiees, pg_temp.fc_taux,
                       pg_temp.fc_cap, pg_temp.fc_res;

  -- Le plan, avec le thème (famille d'accroche) de chaque créneau.
  create temp table fc_plan on commit drop as
  select o.id, o.compte_id, o.contenu_id, o.langue, lower(o.langue) as lg, o.application_id,
         o.label_id, o.file_bleo, o.valeur_tirage, public.bleo_theme_famille(c.famille_id) as theme,
         false as protege
    from bleo_ombre_passages o
    join contenus c on c.id = o.contenu_id
   where o.run_id = v_run;
  create index on fc_plan (compte_id);
  create index on fc_plan (lg, label_id);

  -- Les chauds de la fenêtre, encore valides.
  create temp table fc_chauds on commit drop as
  select ch.contenu_id, ch.vues, ch.label_id, public.bleo_theme_famille(c.famille_id) as theme,
         coalesce((reg->'garde_fous'->'meme_famille_jours_labels'->>l.slug)::int, v_j_famille) as j_famille
    from bleo_chauds ch
    join contenus c on c.id = ch.contenu_id
    left join labels l on l.id = ch.label_id
   where ch.dernier_releve >= (v_jour - v_fenetre)::timestamp at time zone 'Europe/Paris'
     and c.statut = 'valide' and c.import_statut = 'done' and ch.label_id is not null;
  alter table fc_chauds add primary key (contenu_id);

  -- Les langues où chaque chaud a déjà un passage (rappels exclus).
  create temp table fc_publiees on commit drop as
  select distinct p.contenu_id, lower(p.langue) as lg
    from passages p join fc_chauds ch on ch.contenu_id = p.contenu_id
   where p.statut in ('assigne', 'valide_par_poster', 'publie') and not coalesce(p.est_rappel, false)
     and p.langue is not null;
  alter table fc_publiees add primary key (contenu_id, lg);

  -- Un chaud que la loterie a mis dans une langue neuve garde sa place.
  update fc_plan o set protege = true
   where exists (select 1 from fc_chauds x where x.contenu_id = o.contenu_id)
     and not exists (select 1 from fc_publiees s where s.contenu_id = o.contenu_id and s.lg = o.lg);

  -- Le taux de 25 k de chaque langue (45 jours, posts mûrs) : les meilleures langues d'abord.
  create temp table fc_taux on commit drop as
  select lower(p.langue) as lg, avg((p.vues >= 25000)::int)::numeric as taux
    from passages p
   where p.statut = 'publie' and not coalesce(p.est_rappel, false) and p.vues is not null
     and p.publie_at between now() - interval '45 days' and now() - interval '3 days'
   group by 1;

  -- Le plafond par label : une part de ses créneaux du plan.
  create temp table fc_cap on commit drop as
  select o.label_id, floor(v_part * count(*))::int as cap, 0 as pris
    from fc_plan o
   where o.file_bleo in ('valeur', 'juger') and o.label_id is not null
   group by 1;
  alter table fc_cap add primary key (label_id);

  create temp table fc_res (
    ombre_id uuid primary key, compte_id uuid, langue text, contenu_id uuid,
    remplace_id uuid, valeur_remplacee numeric, valeur numeric
  ) on commit drop;

  for rc in select * from fc_chauds order by vues desc, contenu_id loop
    -- Les langues neuves que la loterie lui a déjà données dans ce plan comptent dans le plafond.
    select count(distinct o.lg) into v_deja
      from fc_plan o
     where o.contenu_id = rc.contenu_id
       and not exists (select 1 from fc_publiees s where s.contenu_id = rc.contenu_id and s.lg = o.lg);
    v_pris := 0;

    for rl in
      select k.langue, lower(k.langue) as lg
        from (select distinct co.langue
                from compte_labels cl
                join comptes co on co.id = cl.compte_id
               where cl.label_id in (select xl.label_id from contenu_labels xl where xl.contenu_id = rc.contenu_id)
                 and co.is_active and co.langue is not null) k
        left join fc_taux t on t.lg = lower(k.langue)
       where not exists (select 1 from fc_publiees s where s.contenu_id = rc.contenu_id and s.lg = lower(k.langue))
         and not exists (select 1 from fc_plan o where o.contenu_id = rc.contenu_id and o.lg = lower(k.langue))
       order by coalesce(t.taux, 0) desc, k.langue
    loop
      exit when v_deja + v_pris >= v_par_jour;
      if coalesce((select f.pris >= f.cap from fc_cap f where f.label_id = rc.label_id), true) then
        v_plafond_label := v_plafond_label + 1;
        exit;
      end if;

      select o.id, o.compte_id, o.contenu_id, o.valeur_tirage, o.langue into v_slot
        from fc_plan o
       where o.lg = rl.lg
         and o.label_id = rc.label_id
         and o.file_bleo = 'valeur'
         -- jamais à la place d'un chaud dans une langue neuve (ni d'une réservation de ce plan)
         and not o.protege
         -- jamais deux fois le même contenu sur un compte
         and not exists (select 1 from passages p where p.compte_id = o.compte_id and p.contenu_id = rc.contenu_id)
         and public.bleo_chaud_servable(rc.contenu_id, o.compte_id, o.application_id)
         -- pas la même accroche (thème) sur le compte : ni à moins de j_famille jours, ni dans son plan
         and (rc.theme is null or (
               not exists (select 1 from passages p join contenus c2 on c2.id = p.contenu_id
                            where p.compte_id = o.compte_id
                              and abs(p.date_publication_prevue - v_jour) < rc.j_famille
                              and public.bleo_theme_famille(c2.famille_id) = rc.theme)
           and not exists (select 1 from fc_plan o2
                            where o2.compte_id = o.compte_id and o2.id <> o.id and o2.theme = rc.theme)))
       order by o.valeur_tirage nulls first, o.compte_id
       limit 1;

      if not found then
        v_sans_creneau := v_sans_creneau + 1;
        continue;
      end if;

      insert into fc_res (ombre_id, compte_id, langue, contenu_id, remplace_id, valeur_remplacee, valeur)
      values (v_slot.id, v_slot.compte_id, v_slot.langue, rc.contenu_id, v_slot.contenu_id, v_slot.valeur_tirage,
              (select bv.valeur from bleo_valeurs bv where bv.contenu_id = rc.contenu_id and bv.langue = v_slot.langue));
      update fc_plan set contenu_id = rc.contenu_id, theme = rc.theme, protege = true where id = v_slot.id;
      update fc_cap set pris = pris + 1 where label_id = rc.label_id;
      v_pris := v_pris + 1;
    end loop;
  end loop;

  if p_appliquer then
    update bleo_ombre_passages o
       set contenu_id = r.contenu_id, valeur_tirage = r.valeur, categorie = 'recolte', relache = null
      from fc_res r
     where o.id = r.ombre_id;
    insert into bleo_chauds_places (run_id, ombre_id, jour, compte_id, langue, contenu_id,
                                    contenu_remplace_id, valeur_remplacee, valeur)
    select v_run, r.ombre_id, v_jour, r.compte_id, r.langue, r.contenu_id, r.remplace_id, r.valeur_remplacee, r.valeur
      from fc_res r;
  end if;

  return jsonb_build_object(
    'run_id', v_run,
    'jour_vise', v_jour,
    'regle', 'simple',
    'applique', p_appliquer,
    'chauds', (select count(*) from fc_chauds),
    'places', (select count(*) from fc_res),
    'contenus_places', (select count(distinct contenu_id) from fc_res),
    'langues_sans_creneau', v_sans_creneau,
    'plafond_label_atteint', v_plafond_label,
    'valeur_remplacee_mediane', (select round(percentile_cont(0.5) within group (order by valeur_remplacee)::numeric, 2) from fc_res),
    'par_label', (select coalesce(jsonb_object_agg(l.nom, z.n), '{}'::jsonb)
                    from (select ch.label_id, count(*) as n from fc_res r join fc_chauds ch on ch.contenu_id = r.contenu_id
                           group by 1) z
                    join labels l on l.id = z.label_id),
    'par_langue', (select coalesce(jsonb_object_agg(langue, n), '{}'::jsonb)
                     from (select langue, count(*) as n from fc_res group by 1) z)
  );
end;
$function$;

revoke execute on function public.bleo_chauds_reserver(uuid, boolean) from public, anon;
comment on function public.bleo_chauds_reserver(uuid, boolean) is
  'BLEO (1046, 1103) : dans le plan d''un tirage fini, les contenus chauds prennent des créneaux de leur label dans leurs langues neuves (reglages.bleo.flux_tendu.reservation). regle « simple » (1046) ou « paliers » (1103, bleo_chauds_reserver_paliers). p_appliquer = false : à blanc, rien n''est écrit.';

-- 8. Le bilan par palier.
create or replace function public.bleo_chauds_bilan_paliers(p_jours integer default 14)
returns jsonb
language sql
stable
set search_path to 'public'
as $function$
  with rg as (
    select public.bleo_chauds_regle() as rv
  ), suivi as (
    -- Le tirage que minuit suit : le dernier fini sans erreur pour le jour visé (1081).
    select distinct on (jour_vise) id as run_id
      from bleo_runs
     where fini_le is not null and erreur is null and jour_vise >= current_date - p_jours
     order by jour_vise, demarre_le desc
  ), taux as (
    select lower(p.langue) as lg, avg((p.vues >= 25000)::int)::numeric as taux
      from passages p
     where p.statut = 'publie' and not coalesce(p.est_rappel, false) and p.vues is not null
       and p.publie_at between now() - interval '45 days' and now() - interval '3 days'
     group by 1
  ), pl as (
    select cp.jour, case when ch.livre then 'livre' else 'texte' end as format,
           coalesce(cp.palier,
                    public.bleo_chauds_palier(ch.vues, cp.jour - (ch.premier_releve at time zone 'Europe/Paris')::date, rg.rv),
                    'exclue') as palier,
           cp.regle, cp.chance, cp.chance_creneau, cp.valeur_remplacee,
           coalesce(t.taux, 0) as taux_langue, rg.rv,
           p.id as passage_id, p.statut, p.vues,
           -- mûr après le relevé de la 3e nuit (relevés à 4 h), le dernier
           (p.statut = 'publie'
            and ((p.publie_at at time zone 'Europe/Paris') - interval '4 hours')::date + 3 + time '05:00'
                <= now() at time zone 'Europe/Paris') as mur
      from bleo_chauds_places cp
      join suivi s on s.run_id = cp.run_id
      join bleo_chauds ch on ch.contenu_id = cp.contenu_id
      cross join rg
      left join taux t on t.lg = lower(cp.langue)
      left join passages p on p.compte_id = cp.compte_id and p.contenu_id = cp.contenu_id
                          and p.date_publication_prevue = cp.jour and not coalesce(p.est_rappel, false)
     where cp.jour >= current_date - p_jours
  ), pl2 as (
    select pl.*,
           coalesce(pl.chance,
                    coalesce((pl.rv->'paliers'->pl.palier->>'taux')::numeric, 0)
                    * case when pl.taux_langue < (pl.rv->'langue_faible'->>'seuil')::numeric
                           then (pl.rv->'langue_faible'->>'facteur')::numeric else 1 end) as chance_p,
           coalesce(pl.chance_creneau, public.bleo_chauds_bareme(pl.valeur_remplacee, pl.rv)) as chance_c
      from pl
  ), agg as (
    select palier, format, count(*) as places, count(passage_id) as servies,
           count(*) filter (where statut = 'publie') as publiees,
           count(*) filter (where mur) as mures,
           count(*) filter (where mur and vues >= 25000) as a_25k,
           round(coalesce(sum(chance_p) filter (where mur), 0), 1) as attendu_patates,
           round(coalesce(sum(chance_c) filter (where mur), 0), 1) as attendu_creneaux
      from pl2 group by 1, 2
  ), parplan as (
    select jour, palier, count(*) as places, count(passage_id) as servies,
           count(*) filter (where statut = 'publie') as publiees,
           count(*) filter (where mur) as mures,
           count(*) filter (where mur and vues >= 25000) as a_25k,
           round(coalesce(sum(chance_c) filter (where mur), 0), 1) as attendu_creneaux,
           count(*) filter (where regle = 'paliers') as regle_paliers
      from pl2 group by 1, 2
  )
  select jsonb_build_object(
    'jours', p_jours,
    'par_palier', (select coalesce(jsonb_agg(jsonb_build_object(
                       'palier', palier, 'format', format, 'places', places, 'servies', servies,
                       'publiees', publiees, 'mures', mures, 'a_25k', a_25k,
                       'taux_25k', case when mures > 0 then round(a_25k::numeric / mures, 3) end,
                       'attendu_patates', attendu_patates, 'attendu_creneaux', attendu_creneaux,
                       'gain_net', round(a_25k - attendu_creneaux, 1))
                     order by palier, format), '[]'::jsonb) from agg),
    'par_plan', (select coalesce(jsonb_agg(jsonb_build_object(
                     'plan_du', jour, 'palier', palier, 'places', places, 'servies', servies,
                     'publiees', publiees, 'mures', mures, 'a_25k', a_25k,
                     'attendu_creneaux', attendu_creneaux, 'gain_net', round(a_25k - attendu_creneaux, 1),
                     'regle_paliers', regle_paliers)
                   order by jour desc, palier), '[]'::jsonb) from parplan)
  );
$function$;

revoke execute on function public.bleo_chauds_bilan_paliers(integer) from public, anon;
comment on function public.bleo_chauds_bilan_paliers(integer) is
  'BLEO (1103) : les réservations du tirage suivi par palier et format, puis par plan et palier : servies, publiées, mûres (relevé de la 3e nuit), à 25 k, 25 k attendus des patates et des créneaux pris, gain net. Les réservations d''avant 1103 sont rangées dans leur palier après coup.';
