-- 1055 : sources à l'essai et mises à jour (P112, P113, P114 ; Max le 10/12 : « fais 1, 2 et 4 (le jugement doit
-- rester assez facile, on a pas bcp d'imports ...), et relancer mindreva.uk »).
-- Constat et chiffres : analyse/rapports/2026-12-10-sources-essai-maj.md.
--
-- 1. Un essai qui passe est levé le matin même (P112). Avant : les essais n'étaient jugés que le lundi à 6 h 02 ;
--    une source prête un mardi attendait six jours (le 10/12 : @frontline.history1 r 3,51, @histoiresansfiltre7
--    r 3,26, @deeppsychology8 r 2,05, @emmaproductivity_ attendaient le 14/12). Maintenant `sources_essais_juger`
--    passe CHAQUE matin à 6 h 02 : une source qui a ses `essai_mesures_min` (10) posts mesurés et un bon r (r au-dessus
--    de `r_min` ou de son label) est levée ce matin-là, et la suite de son catalogue part tout de suite
--    (`maj_sources_ajouter`, comme un essai levé à la main), sans attendre le lot du lundi.
--    Le jugement ne devient PAS plus sévère : un essai qui échoue n'est jugé que le lundi, comme avant (la source a
--    jusque-là pour se rattraper), avec les mêmes seuils.
--
-- 2. Le délai ne fait plus rater un essai qui n'a pas eu ses tests (P114). Avant : au bout de `essai_jours_max` (21)
--    jours, moins de 5 posts mesurés = essai raté (raison `delai`), même si la source avait encore 29 contenus jamais
--    testés (@deviens_indestructible : 30 validés, 3 posts en 13 jours, tous à 10 k+). Maintenant, passé ce délai, un
--    essai reste ouvert tant que la source a encore quelque chose à mesurer : un contenu à tester (valide, import fini,
--    `a_juger`, pas encore ses `passages_test` passages, dans la limite d'âge des imports de son label) ou un passage
--    posé qui n'est pas encore mesuré (posé ou publié depuis moins de 7 jours). Il garde une fin : au bout de
--    `essai_jours_attente_max` (42) jours, l'ancienne règle s'applique (sur r avec 5 mesures, sinon `delai`).
--    Passé 21 jours, 5 mesures et un bon r suffisent toujours à lever l'essai (chaque matin, comme au point 1).
--
-- 3. Les sources à l'essai passent d'abord dans la file à juger (P114). Dans `bleo_tirage`, les contenus des sources
--    à l'essai à qui il manque des passages de test pour leurs 10 mesures passent avant les imports frais : par
--    source, juste ce qu'il faut (ce qui manque divisé par `passages_test`, arrondi au-dessus), ses plus vus à la
--    source d'abord (`sources_essai_prioritaires()`). Le 10/12 : 6 sources, 25 contenus. Une fois les passages
--    posés, la source sort de la liste. Le reste de la file ne change pas.
--
-- 4. Une source épuisée n'importe plus que ses nouveaux posts (P113). Les tranches d'une source sont prises de la
--    plus vue à la moins vue : la première garde 60 % de ses slideshows, la deuxième 40 %, la troisième 20 %, la
--    quatrième 2 % (vues à la source : 127 k, 12,9 k, 3,5 k, 2,6 k de médiane). Une source dont la dernière tranche
--    (la semaine la plus récente avec `suite_tranche_min` (20) imports ou plus, import fini) a gardé moins de
--    `suite_garde_min` (10 %) est « épuisée » (`source_suite_epuisee`) : le lot du matin (`bleo_sources_lot`)
--    la passe après les autres et ne lui prend que ses posts publiés depuis son dernier relevé, `suite_nouveaux_max`
--    (10) au plus (`ordre: recents`, `max`, `nouveaux: true` dans `maj_sources_run.comptes`). Le 10/12 : 20 sources
--    (@better.with.ava 0/100, @lena.psychologie 0/100, @king.sokas 0/92, @maya.muscu 9/100…).
--    Le filtre « nouveaux seulement » est dans la fonction `import-contenu` (`nouveauxDepuisImport`) : tant qu'elle
--    n'est pas redéployée (merge sur main), une source épuisée prend ses 10 posts les plus récents qui manquent
--    (les nouveaux d'abord) au lieu de 100 par vues.
--    `suite_garde_min` à 0 éteint le point 4.
--
-- Réglages ajoutés (dans `reglages.bleo.sources`, sans toucher aux valeurs déjà là) : essai_jours_attente_max 42,
-- suite_garde_min 0.10, suite_tranche_min 20, suite_nouveaux_max 10.
--
-- ✅ Appliquée le 2026-12-10 à 10 h 19 (heure de Paris, MCP), sur go de Max. Juste après : cron `sources-essais-juger`
-- à '2 4,5 * * *', 20 sources épuisées, 30 contenus prioritaires (7 sources). Essais à blanc du tirage du 11/12
-- (tirages `ombre` lancés par un cron unique et annulés, rien d'écrit) : avant, 6 des 25 contenus prioritaires avaient
-- un test (11 passages) ; après, 19 sur 30 (36 passages). Passages de test des sources à l'essai : 73 → 112. Sur
-- 1 780 créneaux : tests 480 → 520, récoltes 1 276 → 1 236. @mindreva.uk levée à la main dans la foulée
-- (`sources_essai_lever`) : 64 slideshows enfilés.
--
-- Retour arrière : cron `sources-essais-juger` à '2 4,5 * * 1' ; `sources_essais_juger` de 0885 ;
-- `bleo_tirage` : retirer les lignes `v_essai_prio` (ou les deux `then -1`) ; `bleo_sources_lot` de 0772 et
-- `sources_file` (retirer la ligne `source_suite_epuisee` de son ordre) ; ou plus simplement `suite_garde_min` à 0
-- pour le point 4. Les fonctions ajoutées peuvent rester.

set lock_timeout = '5s';

update public.reglages
   set valeur = jsonb_set(valeur, '{sources}',
     jsonb_build_object('essai_jours_attente_max', 42, 'suite_garde_min', 0.10, 'suite_tranche_min', 20,
                        'suite_nouveaux_max', 10)
     || coalesce(valeur->'sources', '{}'::jsonb), true)
 where cle = 'bleo';

-- Les contenus encore à tester des sources à l'essai (toutes, ou une), avec leur rang dans la source (plus vus à la
-- source d'abord). Mêmes critères que « à tester » de `labels_stock` (1015) : valide, import fini, `a_juger`, pas
-- un contenu de podz, moins de `passages_test` passages posés ou faits, dans la limite d'âge des imports de son label.
create or replace function public.sources_essai_a_tester(p_compte uuid default null)
returns table (compte_reference_id uuid, contenu_id uuid, rang integer)
language sql
stable
security definer
set search_path to 'public'
as $function$
  with reg as (
    select greatest(1, coalesce((valeur->'file_juger'->>'passages_test')::int, 2)) as pt,
           coalesce((valeur->'file_juger'->>'age_max_import_jours')::int, 30) as age_def,
           valeur->'file_juger'->'age_max_import_jours_labels' as ages
      from (select 1) u left join reglages r on r.cle = 'bleo'
  ),
  c as (
    select c.compte_reference_id, c.id as contenu_id, c.vues_source, c.created_at
      from comptes_reference cr
      join contenus c on c.compte_reference_id = cr.id
      cross join reg
     where cr.essai_max is not null and cr.essai_verdict is null and cr.is_active
       and (p_compte is null or cr.id = p_compte)
       and c.statut = 'valide' and c.import_statut = 'done' and c.etat_bleo = 'a_juger' and c.pod is null
       and c.created_at >= now() - make_interval(days => coalesce(
             (select max(coalesce((reg.ages->>l.slug)::int, reg.age_def))
                from contenu_labels cl join labels l on l.id = cl.label_id
               where cl.contenu_id = c.id), reg.age_def))
       and reg.pt > (select count(*) from passages ps
                      where ps.contenu_id = c.id and not coalesce(ps.est_rappel, false)
                        and ps.statut in ('assigne', 'valide_par_poster', 'publie'))
  )
  select c.compte_reference_id, c.contenu_id,
         (row_number() over (partition by c.compte_reference_id
                             order by c.vues_source desc nulls last, c.created_at, c.contenu_id))::integer
    from c;
$function$;

comment on function public.sources_essai_a_tester(uuid) is
  'Sources (1055) : les contenus encore à tester des sources à l''essai (toutes, ou celle donnée), rangés par source du plus vu à la source au moins vu. Mêmes critères que « à tester » de labels_stock (1015).';

revoke all on function public.sources_essai_a_tester(uuid) from public, anon;
grant execute on function public.sources_essai_a_tester(uuid) to authenticated, service_role;

-- Ce que la file à juger fait passer d'abord : pour chaque source à l'essai à qui il manque des passages posés pour
-- ses `essai_mesures_min` mesures, juste ce qu'il faut de ses contenus à tester (les plus vus à la source d'abord).
create or replace function public.sources_essai_prioritaires()
returns uuid[]
language sql
stable
security definer
set search_path to 'public'
as $function$
  with p as (
    select greatest(1, coalesce((valeur->'sources'->>'essai_mesures_min')::int, 10)) as mes,
           greatest(1, coalesce((valeur->'file_juger'->>'passages_test')::int, 2)) as pt
      from (select 1) u left join reglages r on r.cle = 'bleo'
  ),
  poses as (
    select c.compte_reference_id, count(*) as n
      from comptes_reference cr
      join contenus c on c.compte_reference_id = cr.id
      join passages ps on ps.contenu_id = c.id
     where cr.essai_max is not null and cr.essai_verdict is null and cr.is_active
       and not coalesce(ps.est_rappel, false) and ps.statut in ('assigne', 'valide_par_poster', 'publie')
     group by 1
  )
  select coalesce(array_agg(t.contenu_id), '{}'::uuid[])
    from public.sources_essai_a_tester(null) t
    cross join p
    left join poses on poses.compte_reference_id = t.compte_reference_id
   where coalesce(poses.n, 0) < p.mes
     and t.rang <= ceil((p.mes - coalesce(poses.n, 0))::numeric / p.pt);
$function$;

comment on function public.sources_essai_prioritaires() is
  'Sources (1055) : les contenus que la file à juger (bleo_tirage) fait passer d''abord : pour chaque source à l''essai à qui il manque des passages posés pour ses essai_mesures_min mesures, juste ce qu''il faut de ses contenus à tester, les plus vus à la source d''abord.';

revoke all on function public.sources_essai_prioritaires() from public, anon;
grant execute on function public.sources_essai_prioritaires() to authenticated, service_role;

-- Une source épuisée : sa dernière tranche (la semaine la plus récente, heure de Paris, avec `suite_tranche_min`
-- imports ou plus, import fini) a gardé moins de `suite_garde_min` de ses slideshows. Hors essai seulement : une source
-- à l'essai (ou à l'essai raté) garde son plafond d'essai.
create or replace function public.source_suite_epuisee(p_compte uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $function$
  with reg as (
    select coalesce((valeur->'sources'->>'suite_garde_min')::numeric, 0.10) as garde_min,
           greatest(1, coalesce((valeur->'sources'->>'suite_tranche_min')::int, 20)) as tranche_min
      from (select 1) u left join reglages r on r.cle = 'bleo'
  ),
  t as (
    select date_trunc('week', c.created_at at time zone 'Europe/Paris') as semaine,
           count(*) as n,
           count(*) filter (where c.statut = 'valide') as gardes,
           count(*) filter (where c.import_statut in ('pending', 'running')) as en_cours
      from contenus c
     where c.compte_reference_id = p_compte
     group by 1
  ),
  derniere as (
    select t.* from t, reg where t.n >= reg.tranche_min order by t.semaine desc limit 1
  )
  select coalesce((select d.en_cours = 0 and d.gardes < reg.garde_min * d.n from derniere d, reg), false)
     and exists (select 1 from comptes_reference cr where cr.id = p_compte and cr.essai_max is null)
     and not exists (select 1 from import_file f
                      where f.compte_reference_id = p_compte and f.statut in ('pending', 'running'));
$function$;

comment on function public.source_suite_epuisee(uuid) is
  'Sources (1055) : vrai si la dernière tranche importée de la source (semaine la plus récente avec suite_tranche_min imports ou plus, import fini) a gardé moins de suite_garde_min de ses slideshows. Le lot du matin ne lui prend alors que ses nouveaux posts (suite_nouveaux_max au plus). Hors essai seulement.';

revoke all on function public.source_suite_epuisee(uuid) from public, anon;
grant execute on function public.source_suite_epuisee(uuid) to authenticated, service_role;

-- 1 et 2. Le jugement des essais, chaque matin.
create or replace function public.sources_essais_juger(p_forcer boolean default false)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  reg jsonb := coalesce((select valeur->'sources' from reglages where cle = 'bleo'), '{}'::jsonb);
  v_paris timestamp := now() at time zone 'Europe/Paris';
  -- 1055 : chaque matin, un essai qui passe est levé ; le lundi (ou à la main), tous les essais sont jugés.
  v_tout boolean := p_forcer or extract(isodow from v_paris) = 1;
  v_mesures integer := greatest(1, coalesce((reg->>'essai_mesures_min')::integer, 10));
  v_posts_min integer := greatest(1, coalesce((reg->>'posts_min')::integer, 5));
  v_jours integer := greatest(0, coalesce((reg->>'essai_jours_max')::integer, 21));
  v_jours_attente integer := greatest(0, coalesce((reg->>'essai_jours_attente_max')::integer, 42));
  v_r_min numeric := coalesce((reg->>'r_min')::numeric, 1);
  v_rl_min numeric := coalesce((reg->>'r_vs_label_min')::numeric, 1);
  v_juges jsonb;
  v_raisons jsonb;
  v_tiennent uuid[];
  v_relancees jsonb := '[]'::jsonb;
  v_id uuid;
begin
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'sources : réservé aux admins' using errcode = '42501';
  end if;
  if not p_forcer and extract(hour from v_paris) <> 6 then
    return jsonb_build_object('ignore', 'pas 6 h à Paris');
  end if;

  with etat as (
    select cr.id,
           coalesce(sp.posts, 0) as posts,
           (coalesce(sp.r_mediane, 0) > v_r_min or coalesce(sp.r_vs_label, 0) > v_rl_min) as bon,
           v_jours > 0 and cr.essai_depuis < now() - make_interval(days => v_jours) as hors_delai,
           v_jours > 0 and cr.essai_depuis < now() - make_interval(days => greatest(v_jours, v_jours_attente)) as hors_attente,
           -- Import fini (plus rien dans la file ni en traitement, relevé vieux de 2 jours) et tout est rejeté.
           cr.essai_depuis < now() - interval '2 days'
             and exists (select 1 from contenus c where c.compte_reference_id = cr.id)
             and not exists (select 1 from contenus c where c.compte_reference_id = cr.id
                              and (c.statut <> 'rejete' or c.import_statut in ('pending', 'running')))
             and not exists (select 1 from import_file f where f.compte_reference_id = cr.id
                              and f.statut in ('pending', 'running')) as tout_rejete,
           -- 1055 : il reste de quoi mesurer : un contenu à tester, ou un passage posé pas encore mesuré.
           exists (select 1 from public.sources_essai_a_tester(cr.id))
             or exists (select 1 from passages ps join contenus c on c.id = ps.contenu_id
                         where c.compte_reference_id = cr.id and not coalesce(ps.est_rappel, false)
                           and (ps.statut in ('assigne', 'valide_par_poster') or (ps.statut = 'publie' and ps.vues is null))
                           and coalesce(ps.publie_at, ps.date_publication_prevue::timestamptz) > now() - interval '7 days') as en_attente
      from comptes_reference cr
      left join source_performance sp on sp.compte_reference_id = cr.id
     where cr.essai_max is not null and cr.essai_verdict is null
  ),
  verdict as (
    select e.id,
           case -- Chaque matin : assez de mesures et un bon r, l'essai est levé.
                when e.bon and (e.posts >= v_mesures or (e.hors_delai and e.posts >= v_posts_min)) then 'r'
                -- Le reste, le lundi seulement (comme avant).
                when not v_tout then null
                when e.posts >= v_mesures then 'r'
                when e.tout_rejete then 'aucun_garde'
                -- 1055 : passé le délai, l'essai reste ouvert tant qu'il reste de quoi mesurer (42 jours au plus).
                when e.hors_delai and e.en_attente and not e.hors_attente then null
                when e.hors_delai and e.posts >= v_posts_min then 'r'
                when e.hors_delai then 'delai'
           end as raison,
           e.bon
      from etat e
  ),
  juges as (
    update comptes_reference cr
       set essai_verdict = case when v.raison = 'r' and v.bon then 'tient' else 'ne_tient_pas' end,
           essai_raison = v.raison,
           essai_juge_le = now(),
           essai_max = case when v.raison = 'r' and v.bon then null else cr.essai_max end
      from verdict v
     where v.id = cr.id and v.raison is not null
    returning cr.id, cr.handle_tiktok, cr.essai_verdict, cr.essai_raison)
  select jsonb_object_agg(handle_tiktok, essai_verdict), jsonb_object_agg(handle_tiktok, essai_raison),
         array_agg(id) filter (where essai_verdict = 'tient')
    into v_juges, v_raisons, v_tiennent from juges;

  -- 1055 : une source qui tient reçoit la suite de son catalogue tout de suite, comme un essai levé à la main.
  foreach v_id in array coalesce(v_tiennent, '{}'::uuid[]) loop
    begin
      perform public.maj_sources_ajouter(v_id);
      v_relancees := v_relancees || to_jsonb((select handle_tiktok from comptes_reference where id = v_id));
    exception when others then
      null; -- source inactive : elle reste levée, sans import.
    end;
  end loop;

  return jsonb_build_object('juges', coalesce(v_juges, '{}'::jsonb), 'raisons', coalesce(v_raisons, '{}'::jsonb),
                            'relancees', v_relancees);
end;
$function$;

comment on function public.sources_essais_juger(boolean) is
  'Sources (0686, 0885, 1055) : chaque matin à 6 h 02 (cron `sources-essais-juger`). Une source à l''essai avec essai_mesures_min posts mesurés (ou posts_min passé essai_jours_max jours) et un r au-dessus du seuil ou de son label est levée, et la suite de son catalogue part tout de suite. Le lundi (ou à la main), les autres sont jugées comme avant : sur leur r avec essai_mesures_min mesures, essai raté si tous ses slideshows sont rejetés, et passé essai_jours_max jours sur ce qu''elles ont (posts_min mesures, sinon délai), sauf s''il leur reste de quoi mesurer (jusqu''à essai_jours_attente_max jours).';

revoke all on function public.sources_essais_juger(boolean) from public, anon;
grant execute on function public.sources_essais_juger(boolean) to authenticated, service_role;

select cron.unschedule('sources-essais-juger') where exists (select 1 from cron.job where jobname = 'sources-essais-juger');
select cron.schedule('sources-essais-juger', '2 4,5 * * *', 'select public.sources_essais_juger()');

-- 3 et 4 : retouches de `bleo_tirage` et de `bleo_sources_lot`, chaque bloc remplacé une fois exactement.
create or replace function pg_temp.bleo_patcher(p_fn regprocedure, p_paires text[])
returns void
language plpgsql
as $function$
declare
  d text;
  i integer;
  n integer;
begin
  d := pg_get_functiondef(p_fn);
  for i in 1 .. array_length(p_paires, 1) / 2 loop
    n := (length(d) - length(replace(d, p_paires[2 * i - 1], ''))) / length(p_paires[2 * i - 1]);
    if n <> 1 then
      raise exception '1055 : % : bloc % trouvé % fois (attendu 1), rien n''est changé', p_fn, i, n;
    end if;
    d := replace(d, p_paires[2 * i - 1], p_paires[2 * i]);
  end loop;
  execute d;
end;
$function$;

-- 3. Le tirage : les contenus des sources à l'essai qui attendent leurs mesures passent d'abord dans la file à juger.
select pg_temp.bleo_patcher('public.bleo_tirage(date, text)'::regprocedure, array[
$a$v_age_frais interval;$a$,
$b$v_age_frais interval;
  v_essai_prio uuid[];$b$,

$a$v_part_langues_test := coalesce((reg->'file_juger'->>'part_sur_langues_test')::boolean, false);$a$,
$b$v_part_langues_test := coalesce((reg->'file_juger'->>'part_sur_langues_test')::boolean, false);
  -- 1055 (P114) : les contenus des sources à l'essai à qui il manque des passages pour leurs mesures.
  v_essai_prio := public.sources_essai_prioritaires();$b$,

$a$when not est_podz and created_at >= now() - v_age_frais then 0$a$,
$b$when not est_podz and contenu_id = any (v_essai_prio) then -1
                          when not est_podz and created_at >= now() - v_age_frais then 0$b$,

$a$when not t.est_podz and t.created_at >= now() - v_age_frais then 0$a$,
$b$when not t.est_podz and t.contenu_id = any (v_essai_prio) then -1
                       when not t.est_podz and t.created_at >= now() - v_age_frais then 0$b$
]);

-- 4. Le lot du matin : une source épuisée passe après les autres et ne prend que ses nouveaux posts.
select pg_temp.bleo_patcher('public.bleo_sources_lot(boolean)'::regprocedure, array[
$a$d.r_mediane desc nulls last, d.meilleur_vues desc nulls last, cr.handle_tiktok) as rang$a$,
$b$(d.raison <> 'ajout' and public.source_suite_epuisee(d.compte_reference_id)),
                                             d.r_mediane desc nulls last, d.meilleur_vues desc nulls last, cr.handle_tiktok) as rang$b$,

$a$jsonb_build_object('id', cr.id, 'handle', cr.handle_tiktok, 'langue', cr.langue)$a$,
$b$jsonb_build_object('id', cr.id, 'handle', cr.handle_tiktok, 'langue', cr.langue)
                   -- 1055 (P113) : source épuisée, seulement ses posts publiés depuis son dernier relevé.
                   || case when public.source_suite_epuisee(cr.id)
                           then jsonb_build_object('ordre', 'recents', 'nouveaux', true,
                                                   'max', greatest(1, coalesce((reg->>'suite_nouveaux_max')::integer, 10)))
                           else '{}'::jsonb end$b$,

$a$'sources', (select jsonb_agg(c->>'handle') from jsonb_array_elements(v_comptes) c),$a$,
$b$'sources', (select jsonb_agg(c->>'handle') from jsonb_array_elements(v_comptes) c),
    'epuisees', (select coalesce(jsonb_agg(c->>'handle'), '[]'::jsonb) from jsonb_array_elements(v_comptes) c
                  where coalesce((c->>'nouveaux')::boolean, false)),$b$
]);

-- La file vue des écrans (onglet « En import ») : même ordre que le lot, pour que le jour prévu colle.
select pg_temp.bleo_patcher('public.sources_file()'::regprocedure, array[
$a$d.r_mediane desc nulls last, d.meilleur_vues desc nulls last, cr.handle_tiktok) as rang$a$,
$b$(d.raison <> 'ajout' and public.source_suite_epuisee(d.compte_reference_id)),
                                       d.r_mediane desc nulls last, d.meilleur_vues desc nulls last, cr.handle_tiktok) as rang$b$
]);
