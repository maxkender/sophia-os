-- 1087 : BLEO, les tests qui ne donnent pas de résultat ne bloquent plus un contenu à juger.
-- Demande du 11/12 (« oui ok. mais pas 7 jours. 3 ») : refaire un test qui ne peut pas donner de résultat,
-- et décider sur un seul post au bout de 3 jours (au lieu de 7).
--
-- CONSTAT (11/12, 18 h) : 331 imports « à juger » (et 150 contenus de podz, 15 livrés) ne pouvaient plus jamais
-- être décidés :
--   * 263 : un de leurs 2 posts de test n'a jamais été publié. Le tirage le comptait quand même comme posé
--     (`besoin` = 2 − passages assignés ou publiés), donc il ne refaisait pas de test, et la nuit attendait
--     2 posts mûrs avec un r pour juger ;
--   * 44 : un test est parti sur un compte sans médiane (moins de 5 posts mûrs sur 45 jours) : pas de r ;
--   * 24 : un test publié n'a jamais eu de relevé de vues.
-- La règle prévue pour ça (0602, A4 : « 7 jours après le premier passage s'il n'en a eu qu'un → juge ») ne
-- s'appliquait jamais : elle ne vise que `etat_bleo = 'en_test'`, et rien ne pose cet état.
--
-- CE QUI CHANGE
--   * Un test est PERDU (`bleo_test_perdu`) s'il est assigné et pas publié `file_juger.test_perdu_jours` (3)
--     jours après sa date (date de Paris), ou publié sans r `mesure.maturite_heures` + 24 h (96 h) après sa
--     publication (une nuit de calcul est passée sur lui mûr).
--   * Tirage (`bleo_tirage`) : un test perdu ne compte plus dans les passages faits ; le contenu redemande un
--     test, dans les règles habituelles de la file à juger (ordre, âge limite des imports, part, langues).
--   * Nuit (`bleo_nuit`) : la règle « un seul passage » compte les passages hors tests perdus, s'applique aussi
--     aux contenus `a_juger`, et attend `file_juger.attente_un_passage_jours` = 3 jours (7 avant). Un contenu
--     dont il ne reste qu'un post (l'autre perdu, ou jamais placé) est donc jugé 3 jours après ce post : il
--     passe dans la file valeur, son verdict continue de se calculer chaque nuit sur ses posts mûrs.
--     Un contenu dont tous les tests sont perdus n'est pas jugé : le tirage les refait.
--   * Lecture seule : `bleo_imports_manquants` et `labels_stock` comptent le besoin de tests de la même façon.
--   Pas touché : `bleo_tableau` (ses compteurs « en mesure ») et `bleo_quota_full_tests`.
--
-- ESSAI À BLANC (11/12, 18 h, simulation de la nuit du 12/12) : 670 imports jugés d'un coup (565 sur un
-- résultat, 321 qui n'avaient eu qu'un test placé), 260 contenus de podz, 68 livrés ; à refaire au tirage :
-- 160 imports dont tous les tests sont perdus (119 de moins de 30 jours, 6 frais), 33 podz, 26 livrés.
--
-- Retour arrière : retirer la clé et remettre 7 jours, sans toucher aux fonctions :
--   update reglages set valeur = jsonb_set(valeur #- '{file_juger,test_perdu_jours}',
--                                          '{file_juger,attente_un_passage_jours}', '7')
--    where cle = 'bleo';
--   (clé absente : `bleo_test_perdu` rend toujours faux et la règle « un seul passage » ne vise que `en_test`.)

set lock_timeout = '5s';

create or replace function public.bleo_test_perdu(
  p_statut public.passage_statut,
  p_date date,
  p_publie_at timestamptz,
  p_r numeric,
  p_jours integer,
  p_heures_r integer
)
returns boolean
language sql
stable
as $function$
  -- 1087 : un passage de test qui ne donnera pas de résultat. p_jours nul : jamais (règle d'avant).
  select case
           when p_jours is null then false
           when p_statut in ('assigne', 'valide_par_poster')
             then p_date <= (now() at time zone 'Europe/Paris')::date - p_jours
           when p_statut = 'publie'
             then p_r is null and p_publie_at <= now() - make_interval(hours => coalesce(p_heures_r, 96))
           else false
         end
$function$;

revoke execute on function public.bleo_test_perdu(public.passage_statut, date, timestamptz, numeric, integer, integer)
  from public, anon;
grant execute on function public.bleo_test_perdu(public.passage_statut, date, timestamptz, numeric, integer, integer)
  to authenticated, service_role;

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
  if position('1087 :' in d) > 0 then
    raise notice '1087 : % déjà modifiée', p_fn;
    return;
  end if;
  for i in 1 .. array_length(p_paires, 1) / 2 loop
    n := (length(d) - length(replace(d, p_paires[2 * i - 1], ''))) / length(p_paires[2 * i - 1]);
    if n <> 1 then
      raise exception '1087 : % : bloc % trouvé % fois (attendu 1), rien n''est changé', p_fn, i, n;
    end if;
    d := replace(d, p_paires[2 * i - 1], p_paires[2 * i]);
  end loop;
  execute d;
end;
$function$;

-- La nuit : la règle « un seul passage ».
select pg_temp.bleo_patcher('public.bleo_nuit(boolean)'::regprocedure, array[
$a$  v_attente_un interval;
$a$,
$b$  v_attente_un interval;
  v_perdu_jours integer;
  v_heures_r integer;
$b$,

$a$  v_attente_un := make_interval(days => (reg->'file_juger'->>'attente_un_passage_jours')::int);
$a$,
$b$  v_attente_un := make_interval(days => (reg->'file_juger'->>'attente_un_passage_jours')::int);
  -- 1087 : tests perdus (clé absente : la règle d'avant).
  v_perdu_jours := (reg->'file_juger'->>'test_perdu_jours')::int;
  v_heures_r := (reg->'mesure'->>'maturite_heures')::int + 24;
$b$,

$a$           where p.statut in ('assigne', 'valide_par_poster', 'publie')
           group by p.contenu_id
          having count(*) = 1 and min(p.date_publication_prevue) <= (now() - v_attente_un)::date) x
   where x.contenu_id = c.id and c.etat_bleo = 'en_test';$a$,
$b$           where p.statut in ('assigne', 'valide_par_poster', 'publie')
             -- 1087 : un test perdu ne compte pas ; la règle vaut aussi pour les contenus à juger.
             and not public.bleo_test_perdu(p.statut, p.date_publication_prevue, p.publie_at, p.r,
                                            v_perdu_jours, v_heures_r)
           group by p.contenu_id
          having count(*) = 1 and min(p.date_publication_prevue) <= (now() - v_attente_un)::date) x
   where x.contenu_id = c.id
     and (c.etat_bleo = 'en_test' or (v_perdu_jours is not null and c.etat_bleo = 'a_juger'));$b$
]);

-- Le tirage : le besoin de tests.
select pg_temp.bleo_patcher('public.bleo_tirage(date, text)'::regprocedure, array[
$a$  v_passages_test integer;
$a$,
$b$  v_passages_test integer;
  v_perdu_jours integer;
  v_heures_r integer;
$b$,

$a$  v_passages_test := (reg->'file_juger'->>'passages_test')::int;
$a$,
$b$  v_passages_test := (reg->'file_juger'->>'passages_test')::int;
  -- 1087 : un test perdu se refait (clé absente : la règle d'avant).
  v_perdu_jours := (reg->'file_juger'->>'test_perdu_jours')::int;
  v_heures_r := (reg->'mesure'->>'maturite_heures')::int + 24;
$b$,

$a$                               and p.statut in ('assigne', 'valide_par_poster', 'publie')) as besoin$a$,
$b$                               and p.statut in ('assigne', 'valide_par_poster', 'publie')
                               -- 1087 : un test perdu ne compte pas, il se refait.
                               and not public.bleo_test_perdu(p.statut, p.date_publication_prevue, p.publie_at,
                                                              p.r, v_perdu_jours, v_heures_r)) as besoin$b$
]);

-- Lecture seule : l'encart des imports manquants.
select pg_temp.bleo_patcher('public.bleo_imports_manquants()'::regprocedure, array[
$a$                                   and ps.statut in ('assigne', 'valide_par_poster', 'publie')) as besoin$a$,
$b$                                   and ps.statut in ('assigne', 'valide_par_poster', 'publie')
                                   -- 1087 : un test perdu ne compte pas, comme au tirage.
                                   and not public.bleo_test_perdu(ps.statut, ps.date_publication_prevue,
                                         ps.publie_at, ps.r, (reg->'file_juger'->>'test_perdu_jours')::int,
                                         (reg->'mesure'->>'maturite_heures')::int + 24)) as besoin$b$
]);

-- Lecture seule : le stock des labels.
select pg_temp.bleo_patcher('public.labels_stock(uuid)'::regprocedure, array[
$a$                                   and ps.statut in ('assigne', 'valide_par_poster', 'publie')) as besoin$a$,
$b$                                   and ps.statut in ('assigne', 'valide_par_poster', 'publie')
                                   -- 1087 : un test perdu ne compte pas, comme au tirage.
                                   and not public.bleo_test_perdu(ps.statut, ps.date_publication_prevue,
                                         ps.publie_at, ps.r,
                                         (select (rg.valeur->'file_juger'->>'test_perdu_jours')::int
                                            from public.reglages rg where rg.cle = 'bleo'),
                                         (select (rg.valeur->'mesure'->>'maturite_heures')::int + 24
                                            from public.reglages rg where rg.cle = 'bleo'))) as besoin$b$
]);

-- Les réglages : en dernier, une fois les fonctions prêtes.
update public.reglages
   set valeur = jsonb_set(jsonb_set(valeur, '{file_juger,test_perdu_jours}', '3'::jsonb),
                          '{file_juger,attente_un_passage_jours}', '3'::jsonb),
       updated_at = now()
 where cle = 'bleo';
