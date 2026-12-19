-- 1142 : la note de départ des remakes des podz 100 % podz (go d'Adrien du 18/12, « oui fais le »).
--
-- Suite de 1141. Ces remakes (déposés en « full_test » avec « remake_de ») s'appellent « remake »
-- depuis 1141, mais gardaient la classe de départ d'un test de podz (classe_defaut « podz », 1,3)
-- au lieu de celle d'un remake (« livre », 2,3, comme les remakes des autres podz).
--
-- Où cette note compte (bleo_nuit, bleo_nouveaux_avant_tirage, bleo_tirage) :
--   - forme = (k × départ + somme des r mesurés) / (k + nombre de r), k = 2 ;
--   - valeur = forme × fatigue du post × fatigue du thème × âge ;
--   - le tirage ressert les contenus jugés au hasard, avec un poids (valeur)^3 : à 1,3 au lieu de 2,3,
--     un remake jugé pèse environ 5 fois moins. L'ordre des tests ne change pas (remakes d'abord,
--     par vues par jour du post d'origine, sans la note).
--
-- Ce que fait 1142, sur les labels 100 % podz seulement :
--   1. les remakes de podz (remake_de) en classe « podz » passent en classe « livre » ;
--   2. leurs valeurs du jour (bleo_valeurs) sont recalculées comme la nuit le ferait ;
--   3. la nuit (bleo_rattacher_nouveaux) donne d'elle-même la classe « livre » aux prochains.

-- ---------------------------------------------------------------------------
-- 1. et 2. Les remakes déjà en classe « podz », et leurs valeurs du jour
-- ---------------------------------------------------------------------------
do $rattrapage$
declare
  reg jsonb := (select valeur from reglages where cle = 'bleo');
  v_k numeric := (reg->'forme'->>'k')::numeric;
  v_livre numeric := (reg->'classes'->'depart'->>'livre')::numeric;
  n integer;
  nv integer;
begin
  if v_k is null or v_livre is null then
    raise exception '1142 : réglages bleo.forme.k ou bleo.classes.depart.livre absents, rien n''est changé';
  end if;

  -- 2. Les valeurs d'abord (la cible se lit sur la classe « podz », avant de la changer).
  update bleo_valeurs v
     set forme = v.forme + v_k * (v_livre - v.defaut) / (v_k + v.n_r),
         valeur = case when v.forme > 0
                       then v.valeur * (v.forme + v_k * (v_livre - v.defaut) / (v_k + v.n_r)) / v.forme
                       else v.valeur end,
         defaut = v_livre
    from contenus c
   where v.contenu_id = c.id and v.defaut <> v_livre
     and c.pod is not null and c.type_bleo = 'remake' and c.classe_defaut = 'podz'
     and exists (select 1 from pod_livraisons pl
                  where pl.contenu_id = c.id and pl.transcription ? 'remake_de')
     and exists (select 1 from contenu_labels x join labels_100_podz z on z.label_id = x.label_id
                  where x.contenu_id = c.id);
  get diagnostics nv = row_count;

  -- 1. La classe.
  update contenus c
     set classe_defaut = 'livre'
   where c.pod is not null and c.type_bleo = 'remake' and c.classe_defaut = 'podz'
     and exists (select 1 from pod_livraisons pl
                  where pl.contenu_id = c.id and pl.transcription ? 'remake_de')
     and exists (select 1 from contenu_labels x join labels_100_podz z on z.label_id = x.label_id
                  where x.contenu_id = c.id);
  get diagnostics n = row_count;
  -- 155 attendus le 18/12 ; un écart fort veut dire que la cible n'est pas la bonne.
  if n > 400 then
    raise exception '1142 : % contenus à passer en classe livre (attendu environ 155), rien n''est changé', n;
  end if;
  raise notice '1142 : % contenu(s) en classe livre, % valeur(s) recalculée(s)', n, nv;
end;
$rattrapage$;

-- ---------------------------------------------------------------------------
-- 3. La nuit (patch en place, bloc exact : la migration échoue sans rien changer
--    si le bloc n'est pas trouvé exactement une fois)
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
      raise exception '1142 : % : bloc % trouvé % fois (attendu 1), rien n''est changé', p_fn, i, n;
    end if;
    d := replace(d, p_paires[2 * i - 1], p_paires[2 * i]);
  end loop;
  execute d;
end;
$function$;

select pg_temp.bleo_patcher('public.bleo_rattacher_nouveaux()'::regprocedure, array[
$a$when c.pod is not null then 'podz'$a$,
$b$-- 1142 : un remake de podz (remake_de) sur un label 100 % podz part avec la note d'un remake.
                              when c.pod is not null
                                   and exists (select 1 from pod_livraisons pl
                                                where pl.contenu_id = c.id and pl.transcription ? 'remake_de')
                                   and exists (select 1 from contenu_labels x join labels_100_podz z on z.label_id = x.label_id
                                                where x.contenu_id = c.id) then 'livre'
                              when c.pod is not null then 'podz'$b$
]);
