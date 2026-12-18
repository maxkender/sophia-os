-- 1139 : BLEO, flux tendu, étape E : les livrés A dans les autres podz de leur tribu, et les commandes
-- de l'agent des tribus (décision d'Adrien, 18/12). Spec : docs/flux-tendu.md, 3.6.
--
-- Constat (18/12, 14 jours) : 21 livrés ont passé 25 000 vues, environ 1,5 par jour. Leur label les
-- bloque, pas leurs decks : victoire_sophia (4 comptes) publie ses patates dans 3 langues pour 7 decks
-- prêts, kai_calyra (1 compte) dans 1,5 pour 7, built-run (2 comptes) dans 1 pour 10. Les posts de
-- pagine_sophia sur ses patates font 26 % de 25 k (28 sur 106).
--
-- Règles d'Adrien (18/12) :
--   - palier A seulement (réglage `paliers`) : les livrés B et C ont fait 0 post à 25 k sur 20 mûrs ;
--   - toujours dans la tribu de la patate ; les labels 100 % podz y reçoivent (un `recoit` vide vaut
--     oui pour cette passe ; `recoit = false` les ferme toujours), sur leurs créneaux de file valeur
--     seulement : leurs créneaux « juger » restent à leur podz ;
--   - un deck part tel quel sur un compte d'une autre appli, avec la slide d'appli de son podz
--     d'origine (minuit sert le deck d'origine pour ces créneaux, assignation_contenu.ts) ;
--   - au plus 20 commandes par jour pour l'agent des tribus (réglage `max_commandes_jour`).
--
-- Passe 3 de `bleo_chauds_reserver_paliers` (cercle 3), après celles du label et de la tribu, sur ce
-- qu'elles ont laissé, avec les mêmes plafonds : 25 % des créneaux du label receveur toutes passes
-- comprises, une patate d'un autre label par compte et par jour (passe 2 comprise), un créneau par
-- langue et par patate, les langues du palier à part (A : 10), jamais une langue déjà servie, pas la
-- même accroche, jamais un contenu déjà passé sur le compte, sens fermés respectés. Chance = taux du
-- palier × `facteur` (0,5) × facteur de la langue ; prise si elle dépasse le barème du créneau de la
-- marge. Pour chaque couple (livré, compte, langue), `bleo_livre_tribu_deck` dit :
--   - « pret » : le deck existe dans la langue (minuit le sert, rien à fabriquer) ;
--   - « a_fabriquer » : pas de deck, mais l'atelier du podz d'origine sait produire la langue
--     (`pods.langues_pretes`) : le créneau devient une commande (`bleo_commandes_tribu`), due la veille
--     du plan à l'`echeance` (22:00, heure de Paris) ;
--   - rien : ni deck ni atelier, le couple est compté (`couples_sans_deck_ni_atelier`) et laissé.
-- Les decks prêts passent avant les commandes. Une commande non livrée à minuit : le créneau n'est pas
-- servable, le remplaçant habituel le prend.
--
-- L'agent des tribus lit sa boîte (`bleo_commandes_tribu_boite`, par contenu : podz, langues,
-- échéance) entre 14 h 35 et 22 h et livre les langues en complément, dans l'atelier du podz
-- d'origine (pods/tribus/AGENT.md). `bleo_commandes_tribu_maj` ferme les commandes : « livree » dès
-- que le deck sert dans la langue, « ratee » à 23 h 50 (cron `bleo-commandes-tribu`).
--
-- Réglage `reglages.bleo.flux_tendu.reservation.tribus.livres` = {actif: false, paliers: ["A"],
-- facteur: 0.5, max_commandes_jour: 20, echeance: "22:00"}, ÉTEINT. `bleo_chauds_reserver_paliers(run,
-- false, true)` force à blanc les passes 2 et 3. Rien ne change pour la réservation de 14 h tant que
-- `livres.actif` est faux (la passe 3 ne tourne pas ; la sortie gagne une clé `livres`).
-- Il faut aussi des tribus qui contiennent les podz : Adrien les range sur la page Tribus.
--
-- Allumer : update reglages set valeur = jsonb_set(valeur, '{flux_tendu,reservation,tribus,livres,actif}', 'true')
--           where cle = 'bleo';
-- Retour arrière : éteindre (même requête, 'false') ; la fonction de 1105 peut être reprise telle quelle.

-- 1. Réglage, éteint, sans écraser ce qui existe.
update public.reglages
   set valeur = jsonb_set(valeur, '{flux_tendu,reservation,tribus,livres}',
         jsonb_build_object('actif', false, 'paliers', jsonb_build_array('A'), 'facteur', 0.5,
                            'max_commandes_jour', 20, 'echeance', '22:00')
         || coalesce(valeur->'flux_tendu'->'reservation'->'tribus'->'livres', '{}'::jsonb))
 where cle = 'bleo' and valeur->'flux_tendu'->'reservation' ? 'tribus';

-- 2. La règle complète connaît `tribus.livres`.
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
                                         'langues_a_part', false,
                                         'livres', jsonb_build_object('actif', false, 'paliers', jsonb_build_array('A'),
                                                                      'facteur', 0.5, 'max_commandes_jour', 20,
                                                                      'echeance', '22:00'))) as dflt,
           coalesce((select valeur->'flux_tendu'->'reservation' from reglages where cle = 'bleo'), '{}'::jsonb) as rg
  )
  select d.dflt || d.rg
         || jsonb_build_object('tribus', (d.dflt->'tribus') || coalesce(d.rg->'tribus', '{}'::jsonb)
              || jsonb_build_object('livres', (d.dflt->'tribus'->'livres')
                                              || coalesce(d.rg->'tribus'->'livres', '{}'::jsonb)))
    from d;
$function$;

revoke execute on function public.bleo_chauds_regle() from public, anon;
comment on function public.bleo_chauds_regle() is
  'BLEO (1103, 1104, 1105, 1139) : reglages.bleo.flux_tendu.reservation complété des valeurs de départ (paliers, barème, marge, facteur de langue, tribus, leurs langues à part et leurs livrés).';

-- 3. Les commandes de l'agent des tribus.
create table if not exists public.bleo_commandes_tribu (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.bleo_runs(id) on delete cascade,
  jour date not null,
  ombre_id uuid references public.bleo_ombre_passages(id) on delete set null,
  compte_id uuid not null references public.comptes(id) on delete cascade,
  contenu_id uuid not null references public.contenus(id) on delete cascade,
  pod text not null,
  langue text not null,
  langue_compte text not null,
  label_source_id uuid references public.labels(id) on delete set null,
  label_receveur_id uuid references public.labels(id) on delete set null,
  tribu_id uuid references public.bleo_tribus(id) on delete set null,
  echeance timestamptz not null,
  statut text not null default 'a_faire' check (statut in ('a_faire', 'livree', 'ratee', 'annulee')),
  cree_le timestamptz not null default now(),
  livree_le timestamptz,
  unique (run_id, ombre_id)
);
create index if not exists bleo_commandes_tribu_statut_idx on public.bleo_commandes_tribu (statut, echeance);
create index if not exists bleo_commandes_tribu_contenu_idx on public.bleo_commandes_tribu (contenu_id, langue);
alter table public.bleo_commandes_tribu enable row level security;
drop policy if exists bleo_commandes_tribu_admin_lit on public.bleo_commandes_tribu;
create policy bleo_commandes_tribu_admin_lit on public.bleo_commandes_tribu
  for select to authenticated using (public.is_admin());
comment on table public.bleo_commandes_tribu is
  'BLEO (1139) : une langue d''un livré A à fabriquer par l''agent des tribus pour un créneau de sa tribu (pod = podz d''origine, langue = langue de son atelier, langue_compte = celle du compte receveur), due à `echeance` (la veille du plan, 22 h). Statut : a_faire, livree (le deck sert dans la langue), ratee (pas livrée à 23 h 50), annulee.';

-- 4. La langue de l'atelier du podz d'origine qui sert la langue d'un compte (exacte, puis la langue de
--    base, comme pour servir un livré), ou rien.
create or replace function public.bleo_livre_langue_atelier(p_contenu uuid, p_langue text)
returns text
language sql
stable
set search_path to 'public'
as $function$
  select x.lg
    from contenus c
    join pods p on p.slug = c.pod and p.actif
    cross join lateral unnest(coalesce(p.langues_pretes, '{}'::text[])) as x(lg)
   where c.id = p_contenu
     and lower(x.lg) = any (select lower(y) from unnest(public.bleo_langues_livre(p_langue)) as y)
   order by lower(x.lg) = lower(trim(p_langue)) desc
   limit 1;
$function$;
revoke execute on function public.bleo_livre_langue_atelier(uuid, text) from public, anon;
comment on function public.bleo_livre_langue_atelier(uuid, text) is
  'BLEO (1139) : la langue de l''atelier du podz d''origine (pods.langues_pretes) qui sert la langue d''un compte, exacte d''abord, sinon la langue de base ; null si l''atelier ne la produit pas.';

-- 5. Un livré sur un compte d'une autre label de sa tribu : « pret » (deck dans la langue : le deck
--    d'origine, ou celui de l'appli du compte), « a_fabriquer » (l'atelier sait produire la langue), ou
--    null. L'appli du compte ne compte pas (règle d'Adrien du 18/12) ; l'UGC, oui.
create or replace function public.bleo_livre_tribu_deck(p_contenu uuid, p_compte uuid, p_application uuid, p_langue text)
returns text
language sql
stable
set search_path to 'public'
as $function$
  select case
    when not exists (
      select 1 from contenus c join comptes co on co.id = p_compte
       where c.id = p_contenu and c.statut = 'valide' and c.import_statut = 'done' and coalesce(c.livre, false)
         and c.ugc_compatible = (coalesce(co.ugc_ai, false) and not coalesce(co.ugcv, false))) then null
    when exists (
      select 1 from contenu_langues l
       where l.contenu_id = p_contenu and l.langue = any (public.bleo_langues_livre(p_langue))
         and public.bleo_deck_livre_pret(l.slides)) then 'pret'
    when exists (
      select 1 from contenu_langue_decks d join applications a on a.id = p_application
       where d.contenu_id = p_contenu and d.variante = a.slug and d.statut = 'pret'
         and d.langue = any (public.bleo_langues_livre(p_langue))
         and public.bleo_deck_livre_pret(d.slides)) then 'pret'
    when public.bleo_livre_langue_atelier(p_contenu, p_langue) is not null then 'a_fabriquer'
  end;
$function$;
revoke execute on function public.bleo_livre_tribu_deck(uuid, uuid, uuid, text) from public, anon;
comment on function public.bleo_livre_tribu_deck(uuid, uuid, uuid, text) is
  'BLEO (1139) : pret (deck livré dans la langue du compte), a_fabriquer (l''atelier du podz d''origine sait la produire) ou null, pour un livré placé chez un autre label de sa tribu. L''appli du compte n''entre pas en compte.';

-- 6. La réservation par paliers : la passe 3, les livrés de la tribu.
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
  -- 1139 : la passe des livrés de la tribu
  v_livres boolean;
  v_fact_livres numeric;
  v_paliers_livres text[];
  v_max_cmd integer;
  v_echeance_ts timestamptz;
  v_cmd integer := 0;
  v_cmd_au_max integer := 0;
  v_couples3 integer;
  v_sans_deck integer;
  v_labels_plafond3 uuid[] := '{}';
  v_comptes_au_max3 uuid[] := '{}';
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
  v_livres := coalesce(p_tribus, (rv->'tribus'->'livres'->>'actif')::boolean, false);
  v_fact_livres := coalesce((rv->'tribus'->'livres'->>'facteur')::numeric, v_fact_tribu);
  v_paliers_livres := array(select jsonb_array_elements_text(coalesce(rv->'tribus'->'livres'->'paliers', '["A"]'::jsonb)));
  v_max_cmd := coalesce((rv->'tribus'->'livres'->>'max_commandes_jour')::int, 20);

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
  -- 1139 : les commandes de l'agent des tribus sont dues la veille du jour du plan, à l'heure du réglage.
  v_echeance_ts := ((v_jour - 1)::timestamp
                    + coalesce(rv->'tribus'->'livres'->>'echeance', '22:00')::time) at time zone 'Europe/Paris';

  drop table if exists pg_temp.fp_plan, pg_temp.fp_chauds, pg_temp.fp_publiees, pg_temp.fp_taux,
                       pg_temp.fp_cap, pg_temp.fp_cand, pg_temp.fp_res, pg_temp.fp_tribu, pg_temp.fp_cand2,
                       pg_temp.fp_cand3;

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
    cercle smallint, label_source_id uuid, label_receveur_id uuid, tribu_id uuid,
    commande boolean not null default false, langue_atelier text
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

  -- Les labels des tribus actives, et ce qu'ils envoient et reçoivent (passes 2 et 3).
  if v_tribus or v_livres then
    create temp table fp_tribu on commit drop as
    select tl.label_id, tl.tribu_id, t.application_id,
           coalesce(tl.envoie, true) as envoie,
           coalesce(tl.recoit, not exists (select 1 from labels_100_podz z where z.label_id = tl.label_id)) as recoit,
           -- 1139 : la passe des livrés lit le choix tel quel (vide = reçoit, podz compris)
           tl.recoit as recoit_brut,
           coalesce((select array_agg(la.application_id) from label_applications la where la.label_id = tl.label_id),
                    case when l.application_id is not null then array[l.application_id] end,
                    '{}'::uuid[]) as applis
      from bleo_tribu_labels tl
      join bleo_tribus t on t.id = tl.tribu_id and t.active
      join labels l on l.id = tl.label_id;
    alter table fp_tribu add primary key (label_id);
  end if;

  -- Passe 2, la tribu (cercle 2) : sur ce que la passe 1 a laissé.
  if v_tribus then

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

  -- Passe 3, les livrés de la tribu (cercle 3, 1139, décision d'Adrien du 18/12) : un livré d'un palier
  -- du réglage (A) chez les autres labels de sa tribu, podz compris, sur ce que les passes 1 et 2 ont
  -- laissé. Le deck est celui du podz d'origine, quelle que soit l'appli du compte. S'il n'existe pas
  -- encore dans la langue, le créneau devient une commande pour l'agent des tribus (si l'atelier du
  -- podz sait produire la langue), dans la limite du réglage par jour.
  if v_livres then
    create temp table fp_cand3 on commit drop as
    select ch.contenu_id, ch.palier, ch.vues, ch.label_id, ch.theme, ch.j_famille,
           o.id as ombre_id, o.compte_id, o.application_id, o.langue, o.lg, o.valeur_tirage,
           o.contenu_id as remplace_id, o.label_id as label_receveur_id, ts.tribu_id,
           round(ch.taux * v_fact_livres * case when coalesce(t.taux, 0) < v_seuil then v_facteur else 1 end, 4) as chance,
           public.bleo_chauds_bareme(o.valeur_tirage, rv) as chance_creneau,
           public.bleo_livre_tribu_deck(ch.contenu_id, o.compte_id, o.application_id, o.langue) as deck
      from fp_chauds ch
      join fp_tribu ts on ts.label_id = ch.label_id and ts.envoie
      join fp_tribu tr on tr.tribu_id = ts.tribu_id and tr.label_id <> ch.label_id and coalesce(tr.recoit_brut, true)
      join fp_plan o on o.label_id = tr.label_id and o.file_bleo = 'valeur' and not o.protege
      left join fp_taux t on t.lg = o.lg
     where coalesce(ch.livre, false) and ch.palier = any(v_paliers_livres)
       and (ts.application_id is null or o.application_id = ts.application_id)
       and not exists (select 1 from bleo_label_fermetures f
                        where f.label_source_id = ch.label_id and f.label_receveur_id = o.label_id)
       and not exists (select 1 from fp_publiees s where s.contenu_id = ch.contenu_id and s.lg = o.lg)
       and not exists (select 1 from fp_plan o2 where o2.contenu_id = ch.contenu_id and o2.lg = o.lg)
       and not exists (select 1 from fp_res x where x.contenu_id = ch.contenu_id and x.lg = o.lg)
       and not exists (select 1 from passages p where p.compte_id = o.compte_id and p.contenu_id = ch.contenu_id
                                                and (p_appliquer or p.created_at <= v_fini));

    -- couples (livré, langue) au-dessus de la marge, et ceux qui n'ont ni deck ni atelier pour la langue
    select count(*) into v_couples3 from (
      select contenu_id, lg from fp_cand3 where deck is not null
       group by 1, 2 having max(chance - chance_creneau) > v_marge) z;
    select count(*) into v_sans_deck from (
      select contenu_id, lg from fp_cand3 group by 1, 2
      having bool_and(deck is null) and max(chance - chance_creneau) > v_marge) z;

    for r in
      select * from fp_cand3
       where deck is not null and chance - chance_creneau > v_marge
       order by (deck = 'pret') desc, chance - chance_creneau desc, chance desc, vues desc,
                valeur_tirage nulls first, contenu_id, compte_id
    loop
      continue when exists (select 1 from fp_res x where x.ombre_id = r.ombre_id);
      continue when exists (select 1 from fp_res x where x.contenu_id = r.contenu_id and x.lg = r.lg);
      -- les langues du palier, à part pour les livrés de la tribu
      continue when (select count(*) from fp_res x where x.contenu_id = r.contenu_id and x.cercle = 3)
                    >= (select ch.langues_max from fp_chauds ch where ch.contenu_id = r.contenu_id);
      -- 25 % des créneaux du label receveur, toutes passes comprises
      if coalesce((select f.pris >= f.cap from fp_cap f where f.label_id = r.label_receveur_id), true) then
        if not r.label_receveur_id = any(v_labels_plafond3) then
          v_labels_plafond3 := v_labels_plafond3 || r.label_receveur_id;
        end if;
        continue;
      end if;
      -- un compte reçoit au plus max_par_compte patates d'un autre label par jour, passe 2 comprise
      if (select count(*) from fp_res x where x.compte_id = r.compte_id and x.cercle >= 2) >= v_max_compte then
        if not r.compte_id = any(v_comptes_au_max3) then
          v_comptes_au_max3 := v_comptes_au_max3 || r.compte_id;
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
      -- les commandes de l'agent du jour
      if r.deck = 'a_fabriquer' and v_cmd >= v_max_cmd then
        v_cmd_au_max := v_cmd_au_max + 1;
        continue;
      end if;

      insert into fp_res (ombre_id, compte_id, langue, lg, contenu_id, palier, remplace_id, valeur_remplacee,
                          valeur, chance, chance_creneau, cercle, label_source_id, label_receveur_id, tribu_id,
                          commande, langue_atelier)
      values (r.ombre_id, r.compte_id, r.langue, r.lg, r.contenu_id, r.palier, r.remplace_id, r.valeur_tirage,
              (select bv.valeur from bleo_valeurs bv where bv.contenu_id = r.contenu_id and bv.langue = r.langue),
              r.chance, r.chance_creneau, 3, r.label_id, r.label_receveur_id, r.tribu_id,
              r.deck = 'a_fabriquer',
              case when r.deck = 'a_fabriquer' then public.bleo_livre_langue_atelier(r.contenu_id, r.langue) end);
      if r.deck = 'a_fabriquer' then
        v_cmd := v_cmd + 1;
      end if;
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
    -- 1139 : les commandes de l'agent des tribus
    insert into bleo_commandes_tribu (run_id, jour, ombre_id, compte_id, contenu_id, pod, langue, langue_compte,
                                      label_source_id, label_receveur_id, tribu_id, echeance)
    select v_run, v_jour, x.ombre_id, x.compte_id, x.contenu_id, c.pod, x.langue_atelier, x.langue,
           x.label_source_id, x.label_receveur_id, x.tribu_id, v_echeance_ts
      from fp_res x join contenus c on c.id = x.contenu_id
     where x.cercle = 3 and x.commande and c.pod is not null and x.langue_atelier is not null;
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
    'par_cercle', (select coalesce(jsonb_object_agg(case cercle when 1 then 'label' when 2 then 'tribu' else 'tribu_livres' end, jsonb_build_object(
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
    -- 1139 : la passe des livrés de la tribu
    'livres', jsonb_build_object(
       'passe', v_livres,
       'reglage_actif', coalesce((rv->'tribus'->'livres'->>'actif')::boolean, false),
       'paliers', to_jsonb(v_paliers_livres),
       'facteur', v_fact_livres,
       'max_commandes_jour', v_max_cmd,
       'echeance', v_echeance_ts,
       'places', (select count(*) from fp_res where cercle = 3),
       'deck_pret', (select count(*) from fp_res where cercle = 3 and not commande),
       'commandes', (select count(*) from fp_res where cercle = 3 and commande),
       'commandes_au_max', v_cmd_au_max,
       'contenus', (select count(distinct contenu_id) from fp_res where cercle = 3),
       'comptes', (select count(distinct compte_id) from fp_res where cercle = 3),
       'couples_candidats', coalesce(v_couples3, 0),
       'couples_sans_deck_ni_atelier', coalesce(v_sans_deck, 0),
       'comptes_au_max', coalesce(array_length(v_comptes_au_max3, 1), 0),
       'labels_au_plafond', coalesce(array_length(v_labels_plafond3, 1), 0),
       'gain_attendu', (select round(coalesce(sum(chance - chance_creneau), 0), 1) from fp_res where cercle = 3),
       'par_paire', (select coalesce(jsonb_agg(jsonb_build_object(
                         'de', ls.nom, 'vers', lr.nom, 'places', z.n, 'commandes', z.k, 'gain_attendu', z.g)
                         order by z.n desc, ls.nom, lr.nom), '[]'::jsonb)
                       from (select label_source_id, label_receveur_id, count(*) as n,
                                    count(*) filter (where commande) as k,
                                    round(sum(chance - chance_creneau), 1) as g
                               from fp_res where cercle = 3 group by 1, 2) z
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
  'BLEO (1103, 1104, 1105, 1139) : réservation du plan par paliers. Passe 1, le label (cercle 1) ; passe 2, la tribu, texte + banque (cercle 2) ; passe 3, les livrés A chez les autres podz de la tribu (cercle 3), avec les commandes de l''agent des tribus. `tribus` vide suit les réglages, true force les passes 2 et 3 (à blanc). Appliquée : met à jour le plan, note chaque place dans bleo_chauds_places et chaque commande dans bleo_commandes_tribu.';

-- 7. Fermer les commandes : livrée dès que le deck sert dans la langue, ratée après l'échéance de
--    minuit (23 h 50). Rend les compteurs.
create or replace function public.bleo_commandes_tribu_maj(p_rater boolean default false)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_livrees integer;
  v_ratees integer := 0;
begin
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'bleo : réservé aux admins' using errcode = '42501';
  end if;
  update bleo_commandes_tribu k
     set statut = 'livree', livree_le = now()
   where k.statut = 'a_faire' and public.bleo_deck_sert(k.contenu_id, k.langue);
  get diagnostics v_livrees = row_count;
  if p_rater then
    update bleo_commandes_tribu k
       set statut = 'ratee'
     where k.statut = 'a_faire' and k.echeance < now();
    get diagnostics v_ratees = row_count;
  end if;
  return jsonb_build_object('livrees', v_livrees, 'ratees', v_ratees);
end;
$function$;
revoke execute on function public.bleo_commandes_tribu_maj(boolean) from public, anon;
grant execute on function public.bleo_commandes_tribu_maj(boolean) to authenticated, service_role;
comment on function public.bleo_commandes_tribu_maj(boolean) is
  'BLEO (1139) : les commandes de l''agent des tribus dont le deck sert passent à « livree » ; avec p_rater, celles dont l''échéance est passée à « ratee ».';

-- 8. La boîte de l'agent des tribus : les commandes à faire, par contenu (podz, langues, échéance).
create or replace function public.bleo_commandes_tribu_boite()
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'bleo : réservé aux admins' using errcode = '42501';
  end if;
  perform public.bleo_commandes_tribu_maj(false);
  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'contenu_id', z.contenu_id, 'pod', z.pod, 'source_id', src.source_id, 'titre', c.titre, 'label', l.slug,
             'vues', (select ch.vues from bleo_chauds ch where ch.contenu_id = z.contenu_id),
             'langues', z.langues, 'comptes', z.comptes, 'echeance', z.echeance, 'jour', z.jour,
             -- un complément déjà déposé, en attente de validation (1 h) : ne pas le refaire
             'en_attente', exists (select 1 from pod_livraisons pl
                                    where pl.pod = z.pod and pl.source_id = src.source_id || '~langues'
                                      and pl.statut = 'a_valider'))
             order by z.echeance, (select ch.vues from bleo_chauds ch where ch.contenu_id = z.contenu_id) desc nulls last)
      from (select k.contenu_id, k.pod, k.jour, min(k.echeance) as echeance,
                   array_agg(distinct k.langue order by k.langue) as langues, count(*) as comptes,
                   min(k.label_source_id::text)::uuid as label_source_id
              from bleo_commandes_tribu k
             where k.statut = 'a_faire' and k.echeance > now()
             group by k.contenu_id, k.pod, k.jour) z
      join contenus c on c.id = z.contenu_id
      left join labels l on l.id = z.label_source_id
      -- l'id du post dans l'atelier du podz : sa livraison d'origine
      left join lateral (select pl.source_id from pod_livraisons pl
                          where pl.contenu_id = z.contenu_id and pl.pod = z.pod
                            and pl.type in ('nouveau', 'original') and pl.statut = 'validee'
                          order by pl.depose_le limit 1) src on true), '[]'::jsonb);
end;
$function$;
revoke execute on function public.bleo_commandes_tribu_boite() from public, anon;
grant execute on function public.bleo_commandes_tribu_boite() to authenticated, service_role;
comment on function public.bleo_commandes_tribu_boite() is
  'BLEO (1139) : la boîte de l''agent des tribus, les commandes à faire avant leur échéance, par contenu : podz d''origine, id du post dans son atelier, langues de son atelier, comptes, échéance, complément déjà en attente ; les plus pressées puis les plus vues d''abord.';

-- 9. Les commandes non livrées à 23 h 50 (heure de Paris) sont ratées.
select cron.unschedule('bleo-commandes-tribu') where exists (select 1 from cron.job where jobname = 'bleo-commandes-tribu');
select cron.schedule('bleo-commandes-tribu', '50 21,22 * * *', $c$
  select public.bleo_commandes_tribu_maj(true)
   where extract(hour from now() at time zone 'Europe/Paris') = 23
$c$);
