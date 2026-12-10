-- 1053 : labels 100 % podz, un passage en anglais ne compte plus comme passage de test (décision de Max du 9/12,
-- « piste 1 »).
--
-- POURQUOI (base du 9/12) : depuis 0945, la file à juger ne place aucun test en anglais
-- (`file_juger.langues_sans_test` = ["en"]). Mais les comptes anglais des podz ont peu de gagnants à récolter : ils
-- tombent dans le repli `hors_file` du tirage, qui prend des contenus à juger (0945 l'a gardé pour ne vider aucun
-- créneau). Au plan du 10/12, 32 des 54 créneaux anglais des labels 100 % podz sont de tels tests ; sur 14 jours,
-- 238 des 532 posts de ces comptes, dont 195 premiers posts du contenu. Ces posts comptent dans le verdict alors
-- qu'un test anglais fait 3 k dans 3,3 % des cas, contre 12,4 % dans les autres langues : sur 40 jours, les
-- contenus de podz dont un des deux premiers passages est anglais ont fait un 3 k dans 22,7 % des cas (242
-- contenus), contre 26,8 % sans passage anglais (538). C'est le « défaut connu » de 1028.
--
-- CE QUI CHANGE, pour un contenu ou une famille d'un label 100 % podz (`labels_100_podz`), avec le réglage
-- `reglages.bleo.verdict.cent_podz_hors_langues_sans_test` (true) :
--   (1) bleo_nuit, verdict : un passage dans une langue de `file_juger.langues_sans_test` (l'anglais) ne compte
--       pas parmi les passages mûrs qui font « non gagnant » (`passages_min_non_gagnant`, 2). Un 3 k en anglais
--       reste gagnant.
--   (2) bleo_nuit, état « jugé » : la règle « 2 passages mûrs » ne compte pas non plus ces passages (sinon le
--       contenu quittait la file à juger avec un verdict en attente). 10 k en anglais juge toujours (sortie_j2).
--   (3) bleo_tirage, besoin de tests de la file à juger : `passages_test` (2) moins les passages hors anglais.
--       Un contenu qui a eu un passage anglais reçoit donc ses deux vrais tests dans les autres langues
--       (163 contenus à juger concernés le 9/12). La part à tester du label (`part_max`) ne change pas.
-- Rien ne change pour les labels mixtes ni pour les créneaux : l'anglais garde son repli `hors_file`.
--
-- VERDICTS PASSÉS : on ne les rouvre pas. Un verdict « non gagnant » ne redevient jamais « en attente » (une
-- famille ou un contenu non gagnant ne change plus que s'il gagne). Avec l'ancienne règle, ce garde-fou ne
-- change rien : le nombre de passages mûrs ne fait que monter.
--
-- Pas touchés : les compteurs de besoin des rapports (bleo_tableau, bleo_quota_full_tests, bleo_rythme_remakes,
-- labels_stock, bleo_imports_manquants), qui comptent encore tous les passages ; bleo_regrouper_podz (outil de
-- regroupement, qui garde déjà l'ancienne règle des 10 k).
--
-- Retour arrière : `update reglages set valeur = jsonb_set(valeur, '{verdict,cent_podz_hors_langues_sans_test}',
-- 'false') where cle = 'bleo';` rend exactement l'ancien comptage (liste vide) ; le garde-fou des verdicts non
-- gagnants peut rester.

set lock_timeout = '5s';

update public.reglages
   set valeur = jsonb_set(valeur, '{verdict,cent_podz_hors_langues_sans_test}', 'true'::jsonb), updated_at = now()
 where cle = 'bleo';

create or replace function pg_temp.bleo_patcher_1053(p_fn regprocedure, p_paires text[])
returns void
language plpgsql
as $function$
declare
  d text;
  i integer;
  n integer;
begin
  d := pg_get_functiondef(p_fn);
  if position('v_sans_test_cent' in d) > 0 then
    raise notice '1053 déjà appliquée à %', p_fn;
    return;
  end if;
  for i in 1 .. array_length(p_paires, 1) / 2 loop
    n := (length(d) - length(replace(d, p_paires[2 * i - 1], ''))) / length(p_paires[2 * i - 1]);
    if n <> 1 then
      raise exception '1053 : % : bloc % trouvé % fois (attendu 1), rien n''est changé', p_fn, i, n;
    end if;
    d := replace(d, p_paires[2 * i - 1], p_paires[2 * i]);
  end loop;
  execute d;
end;
$function$;

-- (1) et (2) : la nuit.
select pg_temp.bleo_patcher_1053('public.bleo_nuit(boolean)'::regprocedure, array[
$a$  v_seuil_cent numeric;
$a$,
$b$  v_seuil_cent numeric;
  v_sans_test_cent text[];
$b$,
$a$  v_seuil_cent := (reg->'verdict'->>'vues_cent_podz')::numeric;
$a$,
$b$  v_seuil_cent := (reg->'verdict'->>'vues_cent_podz')::numeric;
  -- 1053 : dans les labels 100 % podz, un passage dans une langue sans test (l'anglais) ne compte pas parmi les
  -- passages de test (non gagnant, jugé) ; un 3 k y reste gagnant. Réglage absent ou faux : liste vide, comme avant.
  v_sans_test_cent := case when coalesce((reg->'verdict'->>'cent_podz_hors_langues_sans_test')::boolean, false)
                           then coalesce(array(select lower(x) from jsonb_array_elements_text(reg->'file_juger'->'langues_sans_test') x), '{}')
                           else '{}' end;
$b$,
$a$    select c.famille_id, p.vues, p.r
      from passages p
$a$,
$b$    select c.famille_id, p.vues, p.r,
           -- 1053 : passage dans une langue sans test.
           (coalesce(lower(p.langue), '') = any(v_sans_test_cent)) as hors_test
      from passages p
$b$,
$a$           count(r) as n_r
      from mes group by famille_id
$a$,
$b$           -- 1053 : sans les passages d'une langue sans test, dans une famille d'un label 100 % podz.
           count(r) filter (where not hors_test
                                  or not exists (select 1 from bleo_familles bf
                                                  where bf.id = mes.famille_id and bf.label_id = any(v_cent))) as n_r
      from mes group by famille_id
$b$,
$a$   where v.famille_id = f.id and f.verdict <> 'gagnante'
$a$,
$b$   where v.famille_id = f.id and f.verdict <> 'gagnante'
     -- 1053 : une famille non gagnante ne change plus que si elle gagne.
     and (f.verdict <> 'non_gagnante' or v.gagne)
$b$,
$a$           count(p.r) as n_r
$a$,
$b$           -- 1053 : sans les passages d'une langue sans test, pour un contenu d'un label 100 % podz.
           count(p.r) filter (where coalesce(lower(p.langue), '') <> all(v_sans_test_cent)
                                    or not exists (select 1 from contenu_labels xl
                                                    where xl.contenu_id = p.contenu_id and xl.label_id = any(v_cent))) as n_r
$b$,
$a$   where mes.contenu_id = c.id and c.famille_id is not null
$a$,
$b$   where mes.contenu_id = c.id and c.famille_id is not null
     -- 1053 : un contenu non gagnant ne change plus que s'il gagne.
     and (coalesce(c.verdict, 'en_attente') <> 'non_gagnant' or mes.gagne)
$b$,
$a$             and p.r is not null and p.publie_at <= now() - v_maturite
           group by p.contenu_id
          having count(*) >= 2) x
$a$,
$b$             and p.r is not null and p.publie_at <= now() - v_maturite
             -- 1053 : les passages d'une langue sans test ne comptent pas pour un contenu d'un label 100 % podz.
             and (coalesce(lower(p.langue), '') <> all(v_sans_test_cent)
                  or not exists (select 1 from contenu_labels xl
                                  where xl.contenu_id = p.contenu_id and xl.label_id = any(v_cent)))
           group by p.contenu_id
          having count(*) >= 2) x
$b$
]);

-- (3) : le besoin de tests au tirage.
select pg_temp.bleo_patcher_1053('public.bleo_tirage(date, text)'::regprocedure, array[
$a$  v_sans_test text[];
$a$,
$b$  v_sans_test text[];
  v_sans_test_cent text[];
$b$,
$a$  v_sans_test := coalesce(array(select lower(x) from jsonb_array_elements_text(reg->'file_juger'->'langues_sans_test') x), '{}');
$a$,
$b$  v_sans_test := coalesce(array(select lower(x) from jsonb_array_elements_text(reg->'file_juger'->'langues_sans_test') x), '{}');
  -- 1053 : dans les labels 100 % podz, un passage dans une langue sans test ne compte pas dans le besoin de tests.
  v_sans_test_cent := case when coalesce((reg->'verdict'->>'cent_podz_hors_langues_sans_test')::boolean, false)
                           then v_sans_test else '{}' end;
$b$,
$a$                               and p.statut in ('assigne', 'valide_par_poster', 'publie')) as besoin
$a$,
$b$                               and p.statut in ('assigne', 'valide_par_poster', 'publie')
                               -- 1053 : sans les passages d'une langue sans test, pour un contenu 100 % podz.
                               and (coalesce(lower(p.langue), '') <> all(v_sans_test_cent)
                                    or not exists (select 1 from contenu_labels xl
                                                     join labels_100_podz z on z.label_id = xl.label_id
                                                    where xl.contenu_id = c.id))) as besoin
$b$
]);
