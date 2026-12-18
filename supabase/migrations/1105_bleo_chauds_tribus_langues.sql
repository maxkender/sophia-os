-- 1105 : BLEO, flux tendu, étape B : la tribu a son propre budget de langues (décision d'Adrien, 14/12).
-- Spec : docs/flux-tendu.md, 3.5.
--
-- Avec 1104, le plafond de langues neuves du palier (A 10, B 5, C 2 par jour) était partagé entre la
-- passe du label et celle de la tribu : le label passant d'abord, il prenait souvent toutes les
-- langues d'une B, et la tribu n'avait plus rien à placer (156 des 208 couples candidats bloqués à
-- blanc sur le plan du 15/12 : +32 créneaux, gain +1,9).
--
-- `reservation.tribus.langues_a_part` (vide = false) : true donne à la passe de la tribu son propre
-- plafond, égal à celui du palier, compté sur ses seules places (cercle 2). Une B peut alors aller
-- jusqu'à 5 langues neuves dans son label et 5 dans sa tribu le même jour. Le label ne perd rien : sa
-- passe ne change pas, et la tribu ne prend que les créneaux et les langues qu'il a laissés. À blanc
-- sur le plan du 15/12 (simulation du 14/12) : +70 créneaux pour 19 patates, gain +3,9.
--
-- Seule la passe 2 de `bleo_chauds_reserver_paliers` change (et `tribus.langues_a_part` dans sa
-- sortie) ; `bleo_chauds_regle()` connaît la nouvelle clé.
--
-- ✅ Appliquée le 2026-12-14 vers 16 h (MCP apply_migration). Allumée dans la foulée, sur go d'Adrien :
--    reservation.tribus = {actif: true, langues_a_part: true, facteur: 0.5, max_par_compte: 1}.
--    Le plan du 15/12 (run 779a66eb, tirage du 14/12 à 14 h, réservé à 14 h avec la règle simple :
--    193 créneaux) a été refait le 14/12 vers 16 h, à la main, avant minuit : les 193 créneaux ont
--    repris leur contenu, leur valeur et leur catégorie d'origine (la relâche, perdue, est vide), puis
--    `bleo_chauds_reserver(run, true)` : 205 créneaux, 135 du label (gain attendu +21,2) et 70 de la
--    tribu (+3,9 ; alpha 49, girly 12, female_gym 4, male_gym 3, psycologie 2). Trace dans
--    bleo_runs.resume.reservation_refaite (les 193 réservations annulées). Garde-fous vérifiés sur le
--    plan réel : 0 compte à deux patates d'un autre label, 0 label au-delà de 25 %, 0 vers un label
--    100 % podz, 0 livré en tribu, 0 langue déjà servie, 0 contenu déjà posté sur le compte.

-- 1. Réglage : la clé, à false, sans écraser ce qui existe.
update public.reglages
   set valeur = jsonb_set(valeur, '{flux_tendu,reservation,tribus}',
         jsonb_build_object('langues_a_part', false)
         || coalesce(valeur->'flux_tendu'->'reservation'->'tribus', '{}'::jsonb))
 where cle = 'bleo' and valeur->'flux_tendu' ? 'reservation';

-- 2. La règle complète : langues_a_part a sa valeur de départ.
create or replace function public.bleo_chauds_regle()
returns jsonb
language sql
stable
set search_path to 'public'
as $function$
  with d as (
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
               jsonb_build_object('jusqua', null, 'taux', 0.147)),
             'tribus', jsonb_build_object('actif', false, 'facteur', 0.5, 'max_par_compte', 1,
                                         'langues_a_part', false)) as dflt,
           coalesce((select valeur->'flux_tendu'->'reservation' from reglages where cle = 'bleo'), '{}'::jsonb) as rg
  )
  select d.dflt || d.rg
         || jsonb_build_object('tribus', (d.dflt->'tribus') || coalesce(d.rg->'tribus', '{}'::jsonb))
    from d;
$function$;

revoke execute on function public.bleo_chauds_regle() from public, anon;
comment on function public.bleo_chauds_regle() is
  'BLEO (1103, 1104, 1105) : reglages.bleo.flux_tendu.reservation complété des valeurs de départ (paliers, barème, marge, facteur de langue, tribus et leurs langues à part).';

-- 3. La réservation par paliers : la passe de la tribu peut avoir ses propres langues.
create or replace function public.bleo_chauds_reserver_paliers(
  p_run uuid default null, p_appliquer boolean default false, p_tribus boolean default null)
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
  v_tribus boolean;
  v_fact_tribu numeric;
  v_max_compte integer;
  v_labels_plafond2 uuid[] := '{}';
  v_comptes_au_max uuid[] := '{}';
  v_couples2 integer;
  v_langues_a_part boolean;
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
  v_tribus := coalesce(p_tribus, (rv->'tribus'->>'actif')::boolean, false);
  v_fact_tribu := coalesce((rv->'tribus'->>'facteur')::numeric, 0.5);
  v_max_compte := coalesce((rv->'tribus'->>'max_par_compte')::int, 1);
  v_langues_a_part := coalesce((rv->'tribus'->>'langues_a_part')::boolean, false);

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
                       pg_temp.fp_cap, pg_temp.fp_cand, pg_temp.fp_res, pg_temp.fp_tribu, pg_temp.fp_cand2;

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

  -- Le plafond par label : une part de ses créneaux du plan, toutes origines confondues.
  create temp table fp_cap on commit drop as
  select o.label_id, floor(v_part * count(*))::int as cap, 0 as pris
    from fp_plan o
   where o.file_bleo in ('valeur', 'juger') and o.label_id is not null
   group by 1;
  alter table fp_cap add primary key (label_id);

  create temp table fp_res (
    ombre_id uuid primary key, compte_id uuid, langue text, lg text, contenu_id uuid, palier text,
    remplace_id uuid, valeur_remplacee numeric, valeur numeric, chance numeric, chance_creneau numeric,
    cercle smallint, label_source_id uuid, label_receveur_id uuid, tribu_id uuid
  ) on commit drop;
  create unique index on fp_res (contenu_id, lg);
  create index on fp_res (compte_id);

  -- Passe 1, le label (cercle 1) : un créneau valeur du label de la patate, dans une langue neuve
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
                        valeur, chance, chance_creneau, cercle, label_source_id, label_receveur_id)
    values (r.ombre_id, r.compte_id, r.langue, r.lg, r.contenu_id, r.palier, r.remplace_id, r.valeur_tirage,
            (select bv.valeur from bleo_valeurs bv where bv.contenu_id = r.contenu_id and bv.langue = r.langue),
            r.chance, r.chance_creneau, 1, r.label_id, r.label_id);
    update fp_plan set contenu_id = r.contenu_id, theme = r.theme, protege = true where id = r.ombre_id;
    update fp_cap set pris = pris + 1 where label_id = r.label_id;
    update fp_chauds set pris = pris + 1 where contenu_id = r.contenu_id;
  end loop;

  -- Passe 2, la tribu (cercle 2) : sur ce que la passe 1 a laissé.
  if v_tribus then
    -- Les labels des tribus actives, et ce qu'ils envoient et reçoivent.
    create temp table fp_tribu on commit drop as
    select tl.label_id, tl.tribu_id, t.application_id,
           coalesce(tl.envoie, true) as envoie,
           coalesce(tl.recoit, not exists (select 1 from labels_100_podz z where z.label_id = tl.label_id)) as recoit,
           coalesce((select array_agg(la.application_id) from label_applications la where la.label_id = tl.label_id),
                    case when l.application_id is not null then array[l.application_id] end,
                    '{}'::uuid[]) as applis
      from bleo_tribu_labels tl
      join bleo_tribus t on t.id = tl.tribu_id and t.active
      join labels l on l.id = tl.label_id;
    alter table fp_tribu add primary key (label_id);

    create temp table fp_cand2 on commit drop as
    select ch.contenu_id, ch.palier, ch.vues, ch.label_id, ch.theme, ch.j_famille,
           o.id as ombre_id, o.compte_id, o.application_id, o.langue, o.lg, o.valeur_tirage,
           o.contenu_id as remplace_id, o.label_id as label_receveur_id, ts.tribu_id,
           round(ch.taux * v_fact_tribu * case when coalesce(t.taux, 0) < v_seuil then v_facteur else 1 end, 4) as chance,
           public.bleo_chauds_bareme(o.valeur_tirage, rv) as chance_creneau
      from fp_chauds ch
      join fp_tribu ts on ts.label_id = ch.label_id and ts.envoie
      join fp_tribu tr on tr.tribu_id = ts.tribu_id and tr.label_id <> ch.label_id and tr.recoit
      join fp_plan o on o.label_id = tr.label_id and o.file_bleo = 'valeur' and not o.protege
      left join fp_taux t on t.lg = o.lg
     where ch.palier is not null and not coalesce(ch.livre, false)
       and (ts.application_id is null or o.application_id = ts.application_id)
       and not exists (select 1 from bleo_label_fermetures f
                        where f.label_source_id = ch.label_id and f.label_receveur_id = o.label_id)
       and (o.application_id = any(ts.applis)
            or exists (select 1 from contenu_pertinences cp
                        where cp.contenu_id = ch.contenu_id and cp.application_id = o.application_id and cp.eligible))
       and not exists (select 1 from fp_publiees s where s.contenu_id = ch.contenu_id and s.lg = o.lg)
       and not exists (select 1 from fp_plan o2 where o2.contenu_id = ch.contenu_id and o2.lg = o.lg)
       and not exists (select 1 from passages p where p.compte_id = o.compte_id and p.contenu_id = ch.contenu_id
                                                and (p_appliquer or p.created_at <= v_fini));

    -- couples (patate, langue) que la tribu pouvait prendre au-dessus de la marge
    select count(*) into v_couples2 from (
      select contenu_id, lg from fp_cand2 group by 1, 2 having max(chance - chance_creneau) > v_marge) z;

    for r in
      select * from fp_cand2
       where chance - chance_creneau > v_marge
       order by chance - chance_creneau desc, chance desc, vues desc, valeur_tirage nulls first,
                contenu_id, compte_id
    loop
      continue when exists (select 1 from fp_res x where x.ombre_id = r.ombre_id);
      continue when exists (select 1 from fp_res x where x.contenu_id = r.contenu_id and x.lg = r.lg);
      -- les langues du palier : à part pour la tribu (1105), ou partagées avec la passe du label
      if v_langues_a_part then
        continue when (select count(*) from fp_res x where x.contenu_id = r.contenu_id and x.cercle = 2)
                      >= (select ch.langues_max from fp_chauds ch where ch.contenu_id = r.contenu_id);
      else
        continue when exists (select 1 from fp_chauds ch where ch.contenu_id = r.contenu_id
                                                          and ch.deja + ch.pris >= ch.langues_max);
      end if;
      -- 25 % des créneaux du label receveur, passe 1 comprise
      if coalesce((select f.pris >= f.cap from fp_cap f where f.label_id = r.label_receveur_id), true) then
        if not r.label_receveur_id = any(v_labels_plafond2) then
          v_labels_plafond2 := v_labels_plafond2 || r.label_receveur_id;
        end if;
        continue;
      end if;
      -- un compte reçoit au plus max_par_compte patates d'un autre label par jour
      if (select count(*) from fp_res x where x.compte_id = r.compte_id and x.cercle >= 2) >= v_max_compte then
        if not r.compte_id = any(v_comptes_au_max) then
          v_comptes_au_max := v_comptes_au_max || r.compte_id;
        end if;
        continue;
      end if;
      continue when r.theme is not null and exists (
        select 1 from fp_plan o2 where o2.compte_id = r.compte_id and o2.id <> r.ombre_id and o2.theme = r.theme);
      continue when r.theme is not null and exists (
        select 1 from passages p join contenus c2 on c2.id = p.contenu_id
         where p.compte_id = r.compte_id
           and abs(p.date_publication_prevue - v_jour) < r.j_famille
           and (p_appliquer or p.created_at <= v_fini)
           and public.bleo_theme_famille(c2.famille_id) = r.theme);
      continue when not public.bleo_chaud_servable(r.contenu_id, r.compte_id, r.application_id);

      insert into fp_res (ombre_id, compte_id, langue, lg, contenu_id, palier, remplace_id, valeur_remplacee,
                          valeur, chance, chance_creneau, cercle, label_source_id, label_receveur_id, tribu_id)
      values (r.ombre_id, r.compte_id, r.langue, r.lg, r.contenu_id, r.palier, r.remplace_id, r.valeur_tirage,
              (select bv.valeur from bleo_valeurs bv where bv.contenu_id = r.contenu_id and bv.langue = r.langue),
              r.chance, r.chance_creneau, 2, r.label_id, r.label_receveur_id, r.tribu_id);
      update fp_plan set contenu_id = r.contenu_id, theme = r.theme, protege = true where id = r.ombre_id;
      update fp_cap set pris = pris + 1 where label_id = r.label_receveur_id;
      update fp_chauds set pris = pris + 1 where contenu_id = r.contenu_id;
    end loop;
  end if;

  if p_appliquer then
    update bleo_ombre_passages o
       set contenu_id = x.contenu_id, valeur_tirage = x.valeur, categorie = 'recolte', relache = null
      from fp_res x
     where o.id = x.ombre_id;
    insert into bleo_chauds_places (run_id, ombre_id, jour, compte_id, langue, contenu_id,
                                    contenu_remplace_id, valeur_remplacee, valeur,
                                    regle, palier, chance, chance_creneau, cercle, label_receveur_id, tribu_id)
    select v_run, x.ombre_id, v_jour, x.compte_id, x.langue, x.contenu_id, x.remplace_id, x.valeur_remplacee,
           x.valeur, 'paliers', x.palier, x.chance, x.chance_creneau, x.cercle, x.label_receveur_id, x.tribu_id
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
    -- couples (patate, langue neuve) qui avaient un créneau du label, mais aucun qui vaille la marge
    'couples_sous_marge', (select count(*) from (
                              select contenu_id, lg from fp_cand group by 1, 2
                              having max(chance - chance_creneau) <= v_marge) z),
    'labels_au_plafond', coalesce(array_length(v_labels_plafond, 1), 0),
    'valeur_remplacee_mediane', (select round(percentile_cont(0.5) within group (order by valeur_remplacee)::numeric, 2) from fp_res),
    'par_cercle', (select coalesce(jsonb_object_agg(case cercle when 1 then 'label' else 'tribu' end, jsonb_build_object(
                       'places', n, 'contenus', nc, 'attendu_25k', a, 'attendu_creneaux_pris', c, 'gain_attendu', g)), '{}'::jsonb)
                     from (select cercle, count(*) as n, count(distinct contenu_id) as nc,
                                  round(sum(chance), 1) as a, round(sum(chance_creneau), 1) as c,
                                  round(sum(chance - chance_creneau), 1) as g
                             from fp_res group by 1) z),
    'tribus', jsonb_build_object(
       'passe', v_tribus,
       'reglage_actif', coalesce((rv->'tribus'->>'actif')::boolean, false),
       'facteur', v_fact_tribu,
       'max_par_compte', v_max_compte,
       'langues_a_part', v_langues_a_part,
       'places', (select count(*) from fp_res where cercle = 2),
       'contenus', (select count(distinct contenu_id) from fp_res where cercle = 2),
       'comptes', (select count(distinct compte_id) from fp_res where cercle = 2),
       'par_palier', (select coalesce(jsonb_object_agg(palier, n), '{}'::jsonb)
                        from (select palier, count(*) as n from fp_res where cercle = 2 group by 1) z),
       'couples_candidats', v_couples2,
       'comptes_au_max', coalesce(array_length(v_comptes_au_max, 1), 0),
       'labels_au_plafond', coalesce(array_length(v_labels_plafond2, 1), 0),
       'par_tribu', (select coalesce(jsonb_object_agg(t.nom, jsonb_build_object(
                         'places', z.n, 'contenus', z.nc, 'gain_attendu', z.g)), '{}'::jsonb)
                       from (select tribu_id, count(*) as n, count(distinct contenu_id) as nc,
                                    round(sum(chance - chance_creneau), 1) as g
                               from fp_res where cercle = 2 group by 1) z
                       join bleo_tribus t on t.id = z.tribu_id),
       'par_paire', (select coalesce(jsonb_agg(jsonb_build_object(
                         'de', ls.nom, 'vers', lr.nom, 'places', z.n, 'gain_attendu', z.g) order by z.n desc, ls.nom, lr.nom),
                       '[]'::jsonb)
                       from (select label_source_id, label_receveur_id, count(*) as n,
                                    round(sum(chance - chance_creneau), 1) as g
                               from fp_res where cercle = 2 group by 1, 2) z
                       join labels ls on ls.id = z.label_source_id
                       join labels lr on lr.id = z.label_receveur_id)),
    'par_label', (select coalesce(jsonb_object_agg(l.nom, z.n), '{}'::jsonb)
                    from (select label_source_id, count(*) as n from fp_res group by 1) z
                    join labels l on l.id = z.label_source_id),
    'par_langue', (select coalesce(jsonb_object_agg(langue, n), '{}'::jsonb)
                     from (select langue, count(*) as n from fp_res group by 1) z)
  );
end;
$function$;

revoke execute on function public.bleo_chauds_reserver_paliers(uuid, boolean, boolean) from public, anon;
comment on function public.bleo_chauds_reserver_paliers(uuid, boolean, boolean) is
  'BLEO (1103, 1104, 1105) : la réservation par paliers. Passe 1 : chaque patate (A, B, C) prend les créneaux de son label dans ses langues neuves par gain décroissant (chance du palier × langue − barème du créneau), tant que le gain dépasse la marge. Passe 2 (reservation.tribus.actif, ou p_tribus) : les patates texte + banque prennent, sur ce qui reste, les créneaux des autres labels de leur tribu active (chance × facteur de la tribu), un compte au plus max_par_compte par jour ; langues du palier partagées avec le label, ou à part pour la tribu (tribus.langues_a_part, 1105). p_appliquer = false : à blanc ; sur un plan déjà réservé, relu tel que le tirage l''a laissé.';
