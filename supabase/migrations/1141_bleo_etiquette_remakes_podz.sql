-- 1141 : l'étiquette des remakes des podz 100 % podz (go d'Adrien du 18/12, « Corrige l'étiquette »).
--
-- Le constat (18/12) : un podz de remakes dépose son remake en « full_test » avec « remake_de »
-- (le guichet n'accepte que full_test ou declinaison, bleo_guichet.ts). Le contenu validé n'a pas
-- de source_url, il est donc « pod_original » et la nuit (bleo_rattacher_nouveaux) le range en
-- « full_test ». Sur les labels 100 % podz, 155 remakes s'affichaient ainsi comme des tests
-- (arkut, dailyfit, muscu, built, saxum, uzglow, inkform, filbateman, coolgirl).
--
-- Ce que fait 1141, sur les labels 100 % podz seulement :
--   1. les contenus déjà rangés en « full_test » qui viennent d'un remake (remake_de) passent en « remake » ;
--   2. la nuit les range désormais en « remake » d'elle-même ;
--   3. la fiche podz (pods_fiches) et le tableau BLEO (bleo_tableau) comptent ces livraisons en remakes.
--
-- Ce qui ne change pas (seuls les chiffres affichés changent) :
--   - le tirage et les remplaçants rangeaient déjà ces contenus comme des remakes (remake_de) ;
--   - classe_defaut reste « podz » (la valeur de départ du tirage ne bouge pas) ;
--   - pod_livraisons.type_bleo (la déclaration du podz) n'est pas touché ;
--   - les labels mixtes (rh, alpha-male-yellow, clean-study, smart-girl, weird-alpha, food_girl_carbs)
--     gardent « full_test » : leur quota de full tests du jour (bleo_quota_full_tests) en dépend ;
--     sur un label 100 % podz, ce quota est nul (null) et ne lit pas ces chiffres.

-- ---------------------------------------------------------------------------
-- 1. Les remakes déjà rangés en « full_test »
-- ---------------------------------------------------------------------------
do $rattrapage$
declare
  n integer;
begin
  with cible as (
    select c.id
      from contenus c
     where c.pod is not null and c.type_bleo = 'full_test'
       and exists (select 1 from pod_livraisons pl
                    where pl.contenu_id = c.id and pl.transcription ? 'remake_de')
       and exists (select 1 from contenu_labels x join labels_100_podz z on z.label_id = x.label_id
                    where x.contenu_id = c.id)
  )
  update contenus c
     set type_bleo = 'remake'
    from cible
   where c.id = cible.id;
  get diagnostics n = row_count;
  -- 155 attendus le 18/12 ; un écart fort veut dire que la cible n'est pas la bonne.
  if n > 400 then
    raise exception '1141 : % contenus à repasser en remake (attendu environ 155), rien n''est changé', n;
  end if;
  raise notice '1141 : % contenu(s) repassé(s) de full_test à remake', n;
end;
$rattrapage$;

-- ---------------------------------------------------------------------------
-- 2. et 3. Patchs en place (blocs exacts : la migration échoue sans rien changer
--    si un bloc n'est pas trouvé exactement une fois)
-- ---------------------------------------------------------------------------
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
      raise exception '1141 : % : bloc % trouvé % fois (attendu 1), rien n''est changé', p_fn, i, n;
    end if;
    d := replace(d, p_paires[2 * i - 1], p_paires[2 * i]);
  end loop;
  execute d;
end;
$function$;

-- 2. La nuit : un remake d'un podz 100 % podz déclaré « full_test » avec remake_de est un remake.
--    classe_defaut ne change pas (« podz »).
select pg_temp.bleo_patcher('public.bleo_rattacher_nouveaux()'::regprocedure, array[
$a$when c.pod is not null then 'full_test'$a$,
$b$-- 1141 : un remake de podz (remake_de) sur un label 100 % podz est un remake, pas un test.
                          when c.pod is not null
                               and exists (select 1 from pod_livraisons pl
                                            where pl.contenu_id = c.id and pl.transcription ? 'remake_de')
                               and exists (select 1 from contenu_labels x join labels_100_podz z on z.label_id = x.label_id
                                            where x.contenu_id = c.id) then 'remake'
                          when c.pod is not null then 'full_test'$b$
]);

-- 3a. La fiche podz : les livraisons du jour.
select pg_temp.bleo_patcher('public.pods_fiches()'::regprocedure, array[
$a$'full_test', count(*) filter (where pl.type_bleo = 'full_test'),$a$,
$b$-- 1141 : sur un label 100 % podz, un remake déclaré « full_test » (remake_de) compte en remake.
                         'full_test', count(*) filter (where pl.type_bleo = 'full_test'
                                                         and not (coalesce(pl.transcription ? 'remake_de', false)
                                                                  and exists (select 1 from labels_100_podz z where z.label_id = p.label_id))),$b$,
$a$'remake', count(*) filter (where pl.type_bleo is null),$a$,
$b$'remake', count(*) filter (where pl.type_bleo is null
                                                      or (pl.type_bleo = 'full_test'
                                                          and coalesce(pl.transcription ? 'remake_de', false)
                                                          and exists (select 1 from labels_100_podz z where z.label_id = p.label_id))),$b$
]);

-- 3b. Le tableau BLEO : les livraisons des podz par jour (les remakes vont dans « autres »).
select pg_temp.bleo_patcher('public.bleo_tableau(integer)'::regprocedure, array[
$a$count(*) filter (where pl.type_bleo = 'full_test') as ft,$a$,
$b$-- 1141 : sur un label 100 % podz, un remake déclaré « full_test » (remake_de) n'est pas un test.
           count(*) filter (where pl.type_bleo = 'full_test'
                              and not (coalesce(pl.transcription ? 'remake_de', false)
                                       and pl.pod in (select po.slug from pods po
                                                        join labels_100_podz z on z.label_id = po.label_id))) as ft,$b$,
$a$count(*) filter (where pl.type_bleo is null or pl.type_bleo not in ('full_test', 'declinaison')) as autres$a$,
$b$count(*) filter (where pl.type_bleo is null or pl.type_bleo not in ('full_test', 'declinaison')
                              or (pl.type_bleo = 'full_test'
                                  and coalesce(pl.transcription ? 'remake_de', false)
                                  and pl.pod in (select po.slug from pods po
                                                   join labels_100_podz z on z.label_id = po.label_id))) as autres$b$
]);
