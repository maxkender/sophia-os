-- 1121 : BLEO, règle P118 pour les podz fermés. Un contenu d'un podz fermé (pods.actif = false), déjà jugé,
-- qui n'a jamais fait 10 k n'est plus servi : ni récolte, ni repli, ni remplaçant.
--
-- POURQUOI. Fermer un podz arrête ses nouveaux contenus, pas les anciens : le tirage continue de servir ses
-- vieux contenus en récolte tant que leur famille est gagnante, et la fermeture des familles est recalculée
-- chaque nuit (0608). C'est le cas du podz 9 (alpha_male), fermé le 17/12 (1120) alors que son label reste
-- ouvert. Du 30/11 au 14/12, ses posts de récolte sur un contenu qui n'avait pas encore fait 10 k ont fait
-- 1,5 % de 10 k (389 posts), contre 7,8 % pour ceux qui en avaient déjà fait un (167 posts). Ses 620 contenus
-- qui n'en ont jamais fait sortent ; ses 39 contenus à 10 k restent servis.
--
-- ESSAI À BLANC (17/12 vers 17 h 50, lecture seule) : la règle sort 1 536 contenus de 17 podz fermés.
--   * podz 9 (alpha_male, 146 comptes actifs) : 620 contenus ; 4 créneaux du plan du 18/12 (tiré à 14 h) ;
--     ils avaient 415 posts sur les 14 derniers jours (28 à 61 par jour début décembre, 4 le 17/12) ;
--   * remakes_louaannee (food_girl_carbs, 68 comptes actifs) : 3 contenus jugés, 1 créneau du plan ; ses
--     6 contenus encore à juger finissent leurs tests ;
--   * podz 4 (yellow) : 557 contenus, 7 créneaux du plan tiré avant la fermeture (1120) ;
--   * les 14 autres podz fermés n'ont plus de compte actif sur leur label : rien ne change pour eux.
--
-- COMMENT.
--   * bleo_tirage : la table bt_exclus (les contenus sortis) est retirée du vivier bt_pool, d'où partent la
--     file à juger, la file valeur et les replis. Le nombre sorti est au résumé du run (podz_fermes_exclus).
--   * bleo_remplacants : même règle sur les candidats jugés. Les remakes à juger ne sont pas touchés.
--   * Interrupteur : reglages.bleo.valeur.podz_fermes_sans_10k_exclus (vrai ici ; faux ou absent : comme avant).
--   * Les deux fonctions sont modifiées en place, comme en 1087 : chaque bloc remplacé doit exister une seule
--     fois, sinon rien n'est changé. Une deuxième passe ne change rien.
--
-- Retour arrière : docs/sql/1121_retour_arriere.sql (l'interrupteur à faux suffit ; le script remet aussi le
-- code d'avant). Pas pendant les créneaux de nuit (21 h 50 – 23 h 15 et 3 h 55 – 4 h 15 UTC).
--
-- Appliquée le 17/12 à 17 h 40 (heure de Paris). Le tirage du 18/12 a ensuite été relancé
-- (docs/sql/1121_relance_tirage_18_12.sql, run d3c1d56b) : 1 536 contenus sortis, 0 au plan.

set lock_timeout = '5s';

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
  if position('1121 :' in d) > 0 then
    raise notice '1121 : % déjà modifiée', p_fn;
    return;
  end if;
  for i in 1 .. array_length(p_paires, 1) / 2 loop
    n := (length(d) - length(replace(d, p_paires[2 * i - 1], ''))) / length(p_paires[2 * i - 1]);
    if n <> 1 then
      raise exception '1121 : % : bloc % trouvé % fois (attendu 1), rien n''est changé', p_fn, i, n;
    end if;
    d := replace(d, p_paires[2 * i - 1], p_paires[2 * i]);
  end loop;
  execute d;
end;
$function$;

-- Le tirage.
select pg_temp.bleo_patcher('public.bleo_tirage(date, text)'::regprocedure, array[
$a$  v_ft_gagnants_min integer;
$a$,
$b$  v_ft_gagnants_min integer;
  v_podz_fermes boolean;
$b$,

$a$  v_ft_gagnants_min := coalesce((reg->'file_juger'->>'full_tests_apres_refaire_gagnants_min')::int, 5);
$a$,
$b$  v_ft_gagnants_min := coalesce((reg->'file_juger'->>'full_tests_apres_refaire_gagnants_min')::int, 5);
  -- 1121 : les contenus jugés d'un podz fermé qui n'ont jamais fait 10 k ne sont plus servis (P118).
  v_podz_fermes := coalesce((reg->'valeur'->>'podz_fermes_sans_10k_exclus')::boolean, false);
$b$,

$a$  create temp table bt_pool on commit drop as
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

$a$                      where pr.contenu_id = c.id and pr.langue = lower(kk.langue) and pr.compte_id <> sq.compte_id);
  create index on bt_pool (compte_id, application_id);
$a$,
$b$                      where pr.contenu_id = c.id and pr.langue = lower(kk.langue) and pr.compte_id <> sq.compte_id)
     -- 1121 : pas les contenus sortis (podz fermé, jamais à 10 k).
     and not exists (select 1 from bt_exclus x where x.contenu_id = c.id);
  create index on bt_pool (compte_id, application_id);
$b$,

$a$    'tests_places', v_tests,
$a$,
$b$    'tests_places', v_tests,
    -- 1121 : les contenus de podz fermés sortis du vivier (P118).
    'podz_fermes_exclus', (select count(*) from bt_exclus),
$b$
]);

-- Les remplaçants (créneaux hors plan à minuit et dans la journée).
select pg_temp.bleo_patcher('public.bleo_remplacants(uuid, date, uuid, uuid[], integer)'::regprocedure, array[
$a$  v_recents_jours integer;
begin
$a$,
$b$  v_recents_jours integer;
  v_podz_fermes boolean;
  v_seuil_10k numeric;
begin
$b$,

$a$  v_recents_jours := coalesce((reg->'podz'->'remakes_d_abord'->>'recents_jours')::int, 60);
$a$,
$b$  v_recents_jours := coalesce((reg->'podz'->'remakes_d_abord'->>'recents_jours')::int, 60);
  -- 1121 : comme au tirage, pas les contenus jugés d'un podz fermé qui n'ont jamais fait 10 k (P118).
  v_podz_fermes := coalesce((reg->'valeur'->>'podz_fermes_sans_10k_exclus')::boolean, false);
  v_seuil_10k := coalesce((reg->'verdict'->>'vues')::numeric, 10000);
$b$,

$a$       and not exists (select 1 from planifies pf where pf.contenu_id = c.id)
  ),
$a$,
$b$       and not exists (select 1 from planifies pf where pf.contenu_id = c.id)
       -- 1121 : pas les contenus d'un podz fermé qui n'ont jamais fait 10 k.
       and not (v_podz_fermes
                and exists (select 1 from pods pz where pz.slug = c.pod and not pz.actif)
                and not exists (select 1 from passages px
                                 where px.contenu_id = c.id and px.vues >= v_seuil_10k
                                   and not coalesce(px.est_rappel, false)))
  ),
$b$
]);

-- L'interrupteur : en dernier, une fois les fonctions prêtes.
update public.reglages
   set valeur = jsonb_set(valeur, '{valeur,podz_fermes_sans_10k_exclus}', 'true'::jsonb),
       updated_at = now()
 where cle = 'bleo'
   and (valeur->'valeur'->>'podz_fermes_sans_10k_exclus') is distinct from 'true';
