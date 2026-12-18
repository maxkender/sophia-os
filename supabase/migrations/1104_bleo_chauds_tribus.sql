-- 1104 : BLEO, flux tendu, étape B du plan patate chaude (« les tribus », 14/12). Après son label, une
-- patate texte + banque part dans les autres labels de sa tribu, sur les créneaux qui restent.
-- Spec : docs/flux-tendu.md, 3.5. Plan : « Plan patate chaude complet » (Claude Doc), « La tribu ».
--
-- Règle d'Adrien (14/12) : « avant de resservir sur des tribus, on privilégie les posteurs du compte ».
-- D'où deux passes, dans `bleo_chauds_reserver_paliers`, juste après le tirage de 14 h :
-- 1. Passe du label (cercle 1) : la règle des paliers de 1103, inchangée.
-- 2. Passe de la tribu (cercle 2), sur ce que la passe 1 a laissé : seulement les couples (patate,
--    langue) que la passe 1 n'a pas placés, sur les créneaux encore libres. Avec un seul calcul
--    par gain, une patate A de la tribu (39 % × 0,5 ≈ 20 %) passerait devant une patate B du label
--    (15 %) : la passe 2 l'en empêche.
--
-- La passe 2, même calcul que la passe 1, avec :
--   - chance = taux du palier × facteur de la tribu (0,5 : 9,2 % contre 19,5 % dans l'historique)
--     × facteur de la langue ; gain = chance − barème du créneau, pris tant qu'il dépasse la marge ;
--   - patates : celles d'un label d'une tribu ACTIVE qui envoie (`envoie`, vide = oui), palier A, B
--     ou C, en texte + banque seulement (les livrés restent dans leur label) ;
--   - créneaux : file valeur d'un AUTRE label de la même tribu qui reçoit (`recoit`, vide = pas
--     un label 100 % podz), jamais un test, un rappel ni un créneau déjà pris par une patate ;
--   - pas de sens fermé (`bleo_label_fermetures` : source = label de la patate, receveur = label du
--     créneau) ;
--   - tribu limitée à une appli : le créneau doit être de cette appli. Tribu cross-app : si l'appli
--     du créneau n'est pas une appli du label d'origine, le contenu doit y être jugé éligible
--     (`contenu_pertinences.eligible`), en plus de `bleo_chaud_servable` ;
--   - plafonds partagés avec la passe 1 : langues du palier, 25 % des créneaux du label RECEVEUR
--     (toutes origines confondues), un créneau par langue et par patate ;
--   - un compte reçoit au plus `max_par_compte` (1) patate d'un autre label par jour ;
--   - le reste comme la passe 1 : jamais une langue où le contenu a déjà un passage, jamais deux
--     fois le même contenu sur un compte, pas la même accroche dans le plan du compte ni à moins de
--     `meme_famille_jours`.
--
-- Réglage : `reglages.bleo.flux_tendu.reservation.tribus` = {actif, facteur, max_par_compte}, posé
-- ÉTEINT (actif = false) : rien ne change au tirage de 14 h tant qu'Adrien n'a pas donné son go.
-- Allumer : jsonb_set(valeur, '{flux_tendu,reservation,tribus,actif}', 'true').
-- `bleo_chauds_reserver_paliers(run, appliquer, tribus)` : `tribus` vide = le réglage ; true / false
-- force la passe 2 (pour la tester à blanc alors qu'elle est éteinte).
--
-- Trace : `bleo_chauds_places` gagne `cercle` (1 label, 2 tribu ; 1 par défaut, réservations
-- d'avant comprises), `label_receveur_id` (label du créneau pris ; repris du plan pour les
-- réservations d'avant) et `tribu_id`.
--
-- Bilan : `bleo_chauds_bilan_paliers` range aussi par cercle (`cercle` dans par_palier et par_plan,
-- nouveau `par_cercle`) et suit chaque paire (label d'origine → label receveur, cercle 2 et plus :
-- `par_paire`) : places, posts mûrs, à 25 k, chance moyenne des patates et des créneaux pris.
--
-- ✅ Appliquée le 2026-12-14 (MCP apply_migration), passe de la tribu ÉTEINTE (tribus.actif = false).
--    À blanc sur le plan du 15/12 : passe du label seule 135 places, gain attendu +21,2 (identique
--    à 1103) ; avec la passe de la tribu +32 places pour 11 patates sur 32 comptes, gain +1,9 (alpha
--    26, female_gym 4, psycologie 2). 156 des 208 couples candidats butent sur le plafond de langues
--    du palier, partagé avec la passe du label. Variante simulée avec un budget de langues propre à
--    la tribu : +70 places, gain +3,9 (non construite, à trancher par Adrien).
--    Suite : Adrien a choisi les langues à part et l'allumage le 14/12 (1105).

-- 1. Réglage : la clé tribus, éteinte, sans écraser ce qui existe.
update public.reglages
   set valeur = jsonb_set(valeur, '{flux_tendu,reservation,tribus}',
         jsonb_build_object('actif', false, 'facteur', 0.5, 'max_par_compte', 1)
         || coalesce(valeur->'flux_tendu'->'reservation'->'tribus', '{}'::jsonb))
 where cle = 'bleo' and valeur->'flux_tendu' ? 'reservation';

-- 2. La trace du cercle et du label receveur.
alter table public.bleo_chauds_places
  add column if not exists cercle smallint not null default 1,
  add column if not exists label_receveur_id uuid references public.labels(id) on delete set null,
  add column if not exists tribu_id uuid references public.bleo_tribus(id) on delete set null;
comment on column public.bleo_chauds_places.cercle is
  'BLEO (1104) : 1 = créneau du label de la patate, 2 = créneau d''un autre label de sa tribu.';
comment on column public.bleo_chauds_places.label_receveur_id is
  'BLEO (1104) : label du créneau pris (celui de la patate au cercle 1).';
comment on column public.bleo_chauds_places.tribu_id is
  'BLEO (1104) : tribu par laquelle la patate est passée (cercle 2).';

update public.bleo_chauds_places cp
   set label_receveur_id = o.label_id
  from public.bleo_ombre_passages o
 where o.id = cp.ombre_id and cp.label_receveur_id is null;

-- 3. La règle complète : la clé tribus a ses valeurs de départ.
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
             'tribus', jsonb_build_object('actif', false, 'facteur', 0.5, 'max_par_compte', 1)) as dflt,
           coalesce((select valeur->'flux_tendu'->'reservation' from reglages where cle = 'bleo'), '{}'::jsonb) as rg
  )
  select d.dflt || d.rg
         || jsonb_build_object('tribus', (d.dflt->'tribus') || coalesce(d.rg->'tribus', '{}'::jsonb))
    from d;
$function$;

revoke execute on function public.bleo_chauds_regle() from public, anon;
comment on function public.bleo_chauds_regle() is
  'BLEO (1103, 1104) : reglages.bleo.flux_tendu.reservation complété des valeurs de départ (paliers, barème, marge, facteur de langue, tribus).';

-- 4. La réservation par paliers, avec la passe de la tribu.
drop function if exists public.bleo_chauds_reserver_paliers(uuid, boolean);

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
      continue when exists (select 1 from fp_chauds ch where ch.contenu_id = r.contenu_id
                                                        and ch.deja + ch.pris >= ch.langues_max);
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
  'BLEO (1103, 1104) : la réservation par paliers. Passe 1 : chaque patate (A, B, C) prend les créneaux de son label dans ses langues neuves par gain décroissant (chance du palier × langue − barème du créneau), tant que le gain dépasse la marge. Passe 2 (reservation.tribus.actif, ou p_tribus) : les patates texte + banque prennent, sur ce qui reste, les créneaux des autres labels de leur tribu active (chance × facteur de la tribu), un compte au plus max_par_compte par jour. p_appliquer = false : à blanc ; sur un plan déjà réservé, relu tel que le tirage l''a laissé.';

-- 5. Le bilan, par cercle et par paire.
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
           cp.cercle, ch.label_id as label_source_id, cp.label_receveur_id,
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
    select cercle, palier, format, count(*) as places, count(passage_id) as servies,
           count(*) filter (where statut = 'publie') as publiees,
           count(*) filter (where mur) as mures,
           count(*) filter (where mur and vues >= 25000) as a_25k,
           round(coalesce(sum(chance_p) filter (where mur), 0), 1) as attendu_patates,
           round(coalesce(sum(chance_c) filter (where mur), 0), 1) as attendu_creneaux
      from pl2 group by 1, 2, 3
  ), cer as (
    select cercle, count(*) as places, count(passage_id) as servies,
           count(*) filter (where statut = 'publie') as publiees,
           count(*) filter (where mur) as mures,
           count(*) filter (where mur and vues >= 25000) as a_25k,
           round(coalesce(sum(chance_p) filter (where mur), 0), 1) as attendu_patates,
           round(coalesce(sum(chance_c) filter (where mur), 0), 1) as attendu_creneaux
      from pl2 group by 1
  ), paire as (
    select label_source_id, label_receveur_id, count(*) as places, count(passage_id) as servies,
           count(*) filter (where mur) as mures,
           count(*) filter (where mur and vues >= 25000) as a_25k,
           round(avg(chance_p), 3) as chance_moyenne,
           round(avg(chance_c), 3) as chance_creneau_moyenne,
           round(coalesce(sum(chance_c) filter (where mur), 0), 1) as attendu_creneaux
      from pl2 where cercle >= 2 group by 1, 2
  ), parplan as (
    select jour, cercle, palier, count(*) as places, count(passage_id) as servies,
           count(*) filter (where statut = 'publie') as publiees,
           count(*) filter (where mur) as mures,
           count(*) filter (where mur and vues >= 25000) as a_25k,
           round(coalesce(sum(chance_c) filter (where mur), 0), 1) as attendu_creneaux,
           count(*) filter (where regle = 'paliers') as regle_paliers
      from pl2 group by 1, 2, 3
  )
  select jsonb_build_object(
    'jours', p_jours,
    'par_cercle', (select coalesce(jsonb_agg(jsonb_build_object(
                       'cercle', cercle, 'places', places, 'servies', servies, 'publiees', publiees,
                       'mures', mures, 'a_25k', a_25k,
                       'taux_25k', case when mures > 0 then round(a_25k::numeric / mures, 3) end,
                       'attendu_patates', attendu_patates, 'attendu_creneaux', attendu_creneaux,
                       'gain_net', round(a_25k - attendu_creneaux, 1))
                     order by cercle), '[]'::jsonb) from cer),
    'par_palier', (select coalesce(jsonb_agg(jsonb_build_object(
                       'cercle', cercle, 'palier', palier, 'format', format, 'places', places, 'servies', servies,
                       'publiees', publiees, 'mures', mures, 'a_25k', a_25k,
                       'taux_25k', case when mures > 0 then round(a_25k::numeric / mures, 3) end,
                       'attendu_patates', attendu_patates, 'attendu_creneaux', attendu_creneaux,
                       'gain_net', round(a_25k - attendu_creneaux, 1))
                     order by cercle, palier, format), '[]'::jsonb) from agg),
    'par_paire', (select coalesce(jsonb_agg(jsonb_build_object(
                      'de', ls.nom, 'vers', lr.nom, 'places', z.places, 'servies', z.servies,
                      'mures', z.mures, 'a_25k', z.a_25k,
                      'taux_25k', case when z.mures > 0 then round(z.a_25k::numeric / z.mures, 3) end,
                      'chance_moyenne', z.chance_moyenne, 'chance_creneau_moyenne', z.chance_creneau_moyenne,
                      'gain_net', round(z.a_25k - z.attendu_creneaux, 1))
                    order by z.places desc, ls.nom, lr.nom), '[]'::jsonb)
                    from paire z
                    left join labels ls on ls.id = z.label_source_id
                    left join labels lr on lr.id = z.label_receveur_id),
    'par_plan', (select coalesce(jsonb_agg(jsonb_build_object(
                     'plan_du', jour, 'cercle', cercle, 'palier', palier, 'places', places, 'servies', servies,
                     'publiees', publiees, 'mures', mures, 'a_25k', a_25k,
                     'attendu_creneaux', attendu_creneaux, 'gain_net', round(a_25k - attendu_creneaux, 1),
                     'regle_paliers', regle_paliers)
                   order by jour desc, cercle, palier), '[]'::jsonb) from parplan)
  );
$function$;

revoke execute on function public.bleo_chauds_bilan_paliers(integer) from public, anon;
comment on function public.bleo_chauds_bilan_paliers(integer) is
  'BLEO (1103, 1104) : les réservations du tirage suivi par cercle (1 label, 2 tribu), par cercle, palier et format, par paire de labels (cercle 2 et plus), puis par plan : servies, publiées, mûres (relevé de la 3e nuit), à 25 k, 25 k attendus des patates et des créneaux pris, gain net. Les réservations d''avant 1103 sont rangées dans leur palier après coup.';
