-- 0945 : BLEO, l'anglais récolte et ne teste plus (décision de Max du 4/12).
-- Spec : analyse/rapports/2026-12-04-spec-bleo-anglais.md (phase 1 = E, C, D).
--
-- (E) Non gagnants : `valeur.facteur_non_gagnant` 0,5 → 0,35 (poids au tirage divisé
--     par 23 au lieu de 8). Ils restent servis quand il n'y a rien d'autre. Du 8/11 au
--     1/12, « non gagnant, langue neuve » = 7 % des posts hors anglais, 11 % en anglais,
--     percée 7-8 % (un test : 8-10 %).
-- (C) Pas de passage de test (file à juger, étape 3 de bleo_tirage) sur un compte d'une
--     langue de `file_juger.langues_sans_test` (["en"]), sauf si le label n'a aucun
--     compte avec une médiane dans une autre langue. Le 4/12, tous les labels qui ont un
--     compte anglais ont au moins 2 autres langues. Les tests anglais (27 % des posts
--     anglais, percée 8,3 %) partent dans les autres langues ; le repli « hors_file »
--     (niveau 4 du tirage valeur) ne change pas, pour ne pas vider de créneau.
-- (D) Fatigue par post plus douce pour un gagnant dans une langue de
--     `valeur.fatigue_post_gagnant_langues` ({"en": 0.85}, au lieu de 0,6) : à la nuit
--     (bleo_nuit, bleo_nouveaux_avant_tirage) et en mémoire pendant le tirage. Gagnant =
--     la même règle que le tirage (verdict du contenu, ou de sa famille s'il est en
--     attente). En anglais, un gagnant resservi perce à 23,5 % contre 15,3 % pour la
--     récolte ; au 2e passage, 31,7 % contre 28,4 % au 1er (ailleurs : 35,9 % → 27,2 %).
--     bleo_valeur_au_jour (rapport seulement) n'est pas touché.
--
-- Retour arrière : facteur_non_gagnant à 0.5 ; retirer file_juger.langues_sans_test et
-- valeur.fatigue_post_gagnant_langues (le code retombe alors exactement sur l'ancien
-- comportement : liste vide, et fatigue_post partout).

update public.reglages
   set valeur = jsonb_set(
                  jsonb_set(
                    jsonb_set(valeur, '{valeur,facteur_non_gagnant}', '0.35'::jsonb),
                    '{valeur,fatigue_post_gagnant_langues}', '{"en": 0.85}'::jsonb),
                  '{file_juger,langues_sans_test}', '["en"]'::jsonb)
 where cle = 'bleo';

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
      raise exception '0945 : % : bloc % trouvé % fois (attendu 1), rien n''est changé', p_fn, i, n;
    end if;
    d := replace(d, p_paires[2 * i - 1], p_paires[2 * i]);
  end loop;
  execute d;
end;
$function$;

-- (C) et (D) dans le tirage.
select pg_temp.bleo_patcher('public.bleo_tirage(date, text)'::regprocedure, array[
$a$  v_fatigue_accroche numeric;
$a$,
$b$  v_fatigue_accroche numeric;
  v_sans_test text[];
$b$,
$a$  v_fatigue_accroche := (reg->'valeur'->>'fatigue_accroche')::numeric;
$a$,
$b$  v_fatigue_accroche := (reg->'valeur'->>'fatigue_accroche')::numeric;
  -- 0945 : langues sans passage de test (l'anglais récolte, les autres langues testent).
  v_sans_test := coalesce(array(select lower(x) from jsonb_array_elements_text(reg->'file_juger'->'langues_sans_test') x), '{}');
$b$,
$a$              or exists (select 1 from bt_med m where m.compte_id = sc.compte_id))
$a$,
$b$              or exists (select 1 from bt_med m where m.compte_id = sc.compte_id))
         -- 0945 : pas de test sur un compte d'une langue sans test, sauf si le label n'a aucun
         -- compte avec une médiane dans une autre langue.
         and (lower(kk.langue) <> all(v_sans_test)
              or not exists (select 1 from bt_labels bl3
                               join bt_comptes k3 on k3.compte_id = bl3.compte_id
                               join bt_med m3 on m3.compte_id = k3.compte_id
                              where bl3.label_id = rt.label_id and lower(k3.langue) <> all(v_sans_test)))
$b$,
$a$      update bt_val set valeur = valeur * v_fatigue_post, n_post = n_post + 1
$a$,
$b$      -- 0945 : fatigue propre aux gagnants de certaines langues (valeur.fatigue_post_gagnant_langues).
      update bt_val bv
         set valeur = bv.valeur * coalesce(case when bv.verdict = 'gagnant'
                                                then (reg->'valeur'->'fatigue_post_gagnant_langues'->>bv.langue)::numeric end,
                                           v_fatigue_post),
             n_post = bv.n_post + 1
$b$
]);

-- (D) à la nuit et pour les nouveaux contenus avant le tirage : même patch dans les deux.
select pg_temp.bleo_patcher(f, array[
$a$    select c.id as contenu_id, l.langue, c.created_at, public.bleo_theme_famille(c.famille_id) as famille_id,
$a$,
$b$    select c.id as contenu_id, l.langue, c.created_at, public.bleo_theme_famille(c.famille_id) as famille_id,
           -- 0945 : gagnant comme au tirage (verdict du contenu, sinon celui de sa famille).
           case when coalesce(c.verdict, 'en_attente') = 'en_attente'
                then exists (select 1 from bleo_familles bf where bf.id = c.famille_id and bf.verdict = 'gagnante')
                else c.verdict = 'gagnant' end as gagnant,
$b$,
$a$    select cand.contenu_id, cand.langue, cand.defaut,
$a$,
$b$    select cand.contenu_id, cand.langue, cand.defaut, cand.gagnant,
$b$,
$a$         forme * power(v_fatigue_post, n_post) * power(v_fatigue_accroche, n_accroche) * facteur_age,
$a$,
$b$         forme * power(coalesce(case when gagnant then (reg->'valeur'->'fatigue_post_gagnant_langues'->>langue)::numeric end,
                                v_fatigue_post), n_post)
               * power(v_fatigue_accroche, n_accroche) * facteur_age,
$b$
])
from unnest(array['public.bleo_nuit(boolean)'::regprocedure, 'public.bleo_nouveaux_avant_tirage()'::regprocedure]) f;
