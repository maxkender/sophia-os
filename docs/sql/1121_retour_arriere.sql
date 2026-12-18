-- Retour arrière de 1121 (règle P118 pour les podz fermés).
--
-- 1. Le plus simple, sans toucher au code : l'interrupteur à faux. Le tirage suivant sert de nouveau les
--    contenus des podz fermés (bt_exclus reste vide, les remplaçants ne filtrent plus).
-- 2. Puis, si on veut aussi le code d'avant : chaque ajout de 1121 est retiré des deux fonctions. Chaque bloc
--    doit exister une seule fois, sinon rien n'est changé. Testé le 17/12 sur une copie locale des deux
--    fonctions de prod : 1121 puis ce retour rendent exactement le code d'avant.
-- Pas pendant les créneaux de nuit (21 h 50 – 23 h 15 et 3 h 55 – 4 h 15 UTC).

set lock_timeout = '5s';

-- 1. L'interrupteur.
update public.reglages
   set valeur = jsonb_set(valeur, '{valeur,podz_fermes_sans_10k_exclus}', 'false'::jsonb),
       updated_at = now()
 where cle = 'bleo'
   and (valeur->'valeur'->>'podz_fermes_sans_10k_exclus') is distinct from 'false';

-- 2. Le code d'avant.
create or replace function pg_temp.bleo_depatcher(p_fn regprocedure, p_paires text[])
returns void
language plpgsql
as $function$
declare
  d text;
  i integer;
  n integer;
begin
  d := pg_get_functiondef(p_fn);
  if position('1121 :' in d) = 0 then
    raise notice '1121 : % déjà comme avant', p_fn;
    return;
  end if;
  for i in 1 .. array_length(p_paires, 1) / 2 loop
    n := (length(d) - length(replace(d, p_paires[2 * i - 1], ''))) / length(p_paires[2 * i - 1]);
    if n <> 1 then
      raise exception '1121 retour : % : bloc % trouvé % fois (attendu 1), rien n''est changé', p_fn, i, n;
    end if;
    d := replace(d, p_paires[2 * i - 1], p_paires[2 * i]);
  end loop;
  if position('1121 :' in d) > 0 then
    raise exception '1121 retour : % : il reste un ajout de 1121, rien n''est changé', p_fn;
  end if;
  execute d;
end;
$function$;

select pg_temp.bleo_depatcher('public.bleo_tirage(date, text)'::regprocedure, array[
$b$  v_ft_gagnants_min integer;
  v_podz_fermes boolean;
$b$,
$a$  v_ft_gagnants_min integer;
$a$,

$b$  v_ft_gagnants_min := coalesce((reg->'file_juger'->>'full_tests_apres_refaire_gagnants_min')::int, 5);
  -- 1121 : les contenus jugés d'un podz fermé qui n'ont jamais fait 10 k ne sont plus servis (P118).
  v_podz_fermes := coalesce((reg->'valeur'->>'podz_fermes_sans_10k_exclus')::boolean, false);
$b$,
$a$  v_ft_gagnants_min := coalesce((reg->'file_juger'->>'full_tests_apres_refaire_gagnants_min')::int, 5);
$a$,

$b$  -- 1121 : les contenus sortis du vivier : podz fermé (pods.actif = false), déjà jugés, jamais à 10 k.
  -- Vide sans le réglage valeur.podz_fermes_sans_10k_exclus.
  create temp table bt_exclus on commit drop as
  select c.id as contenu_id
    from contenus c
    join pods pz on pz.slug = c.pod and not pz.actif
   where v_podz_fermes and c.statut = 'valide'
     and coalesce(c.etat_bleo, '') not in ('a_juger', 'en_test')
     and not exists (select 1 from passages px
                      where px.contenu_id = c.id and px.vues >= v_seuil_10k and not coalesce(px.est_rappel, false));
  alter table bt_exclus add primary key (contenu_id);

  create temp table bt_pool on commit drop as
$b$,
$a$  create temp table bt_pool on commit drop as
$a$,

$b$                      where pr.contenu_id = c.id and pr.langue = lower(kk.langue) and pr.compte_id <> sq.compte_id)
     -- 1121 : pas les contenus sortis (podz fermé, jamais à 10 k).
     and not exists (select 1 from bt_exclus x where x.contenu_id = c.id);
  create index on bt_pool (compte_id, application_id);
$b$,
$a$                      where pr.contenu_id = c.id and pr.langue = lower(kk.langue) and pr.compte_id <> sq.compte_id);
  create index on bt_pool (compte_id, application_id);
$a$,

$b$    'tests_places', v_tests,
    -- 1121 : les contenus de podz fermés sortis du vivier (P118).
    'podz_fermes_exclus', (select count(*) from bt_exclus),
$b$,
$a$    'tests_places', v_tests,
$a$
]);

select pg_temp.bleo_depatcher('public.bleo_remplacants(uuid, date, uuid, uuid[], integer)'::regprocedure, array[
$b$  v_recents_jours integer;
  v_podz_fermes boolean;
  v_seuil_10k numeric;
begin
$b$,
$a$  v_recents_jours integer;
begin
$a$,

$b$  v_recents_jours := coalesce((reg->'podz'->'remakes_d_abord'->>'recents_jours')::int, 60);
  -- 1121 : comme au tirage, pas les contenus jugés d'un podz fermé qui n'ont jamais fait 10 k (P118).
  v_podz_fermes := coalesce((reg->'valeur'->>'podz_fermes_sans_10k_exclus')::boolean, false);
  v_seuil_10k := coalesce((reg->'verdict'->>'vues')::numeric, 10000);
$b$,
$a$  v_recents_jours := coalesce((reg->'podz'->'remakes_d_abord'->>'recents_jours')::int, 60);
$a$,

$b$       and not exists (select 1 from planifies pf where pf.contenu_id = c.id)
       -- 1121 : pas les contenus d'un podz fermé qui n'ont jamais fait 10 k.
       and not (v_podz_fermes
                and exists (select 1 from pods pz where pz.slug = c.pod and not pz.actif)
                and not exists (select 1 from passages px
                                 where px.contenu_id = c.id and px.vues >= v_seuil_10k
                                   and not coalesce(px.est_rappel, false)))
  ),
$b$,
$a$       and not exists (select 1 from planifies pf where pf.contenu_id = c.id)
  ),
$a$
]);
