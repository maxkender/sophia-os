-- 0971 : la page Répartition ne range plus chez Sophia les labels qu'aucune
-- application ne coche.
--
-- `simulation_repartition` gardait une règle d'avant le multi-applis : pour
-- Sophia, elle prenait aussi tout label SANS ligne dans `label_applications`.
-- Le moteur, lui, suit la décision du 21/10 (`applicationsDuLabel`,
-- _shared/multi_app.ts) : aucune application cochée = le label n'est
-- disponible pour personne. La page affichait donc sous Sophia des labels que
-- le moteur ne tire jamais : au 05/12, les labels Calyra fusionnés le 30/11
-- (`blonde_female_fit`, `blond_male_fit`), l'ancien `male_gym`, les labels
-- micabo `classic_study` et `that_girl_study`, et les labels Sophia décochés
-- (`Appshelf`, `faceless_study`, `girl_hustle_devenir_great`, `Inspo girly`,
-- `Kaja`, `medical_study`).
--
-- Désormais la page ne montre, pour chaque application, que les labels cochés
-- pour elle, comme le moteur. Les labels eux-mêmes ne sont pas supprimés : le
-- journal `comptes_deplacements` et `bascule_atala_calyra` (retour arrière de
-- la bascule) pointent encore vers les trois labels fusionnés.
--
-- ✅ Appliquée le 2026-12-05 (MCP).
--
-- Retour arrière : remettre le bloc `or ( v_app = Sophia and not exists … )`.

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
      raise exception '0971 : % : bloc % trouvé % fois (attendu 1), rien n''est changé', p_fn, i, n;
    end if;
    d := replace(d, p_paires[2 * i - 1], p_paires[2 * i]);
  end loop;
  execute d;
end;
$function$;

select pg_temp.bleo_patcher('public.simulation_repartition(uuid)'::regprocedure, array[
$a$    and (
      exists (
        select 1 from public.label_applications la
        where la.label_id = l.id and la.application_id = v_app
      )
      or (
        v_app = '00000000-0000-4000-8000-000000000001'::uuid
        and not exists (select 1 from public.label_applications la where la.label_id = l.id)
      )
    );$a$,
$b$    -- 0971 : seulement les labels cochés pour cette application, comme le
    -- moteur (un label sans application cochée ne sert personne).
    and exists (
      select 1 from public.label_applications la
      where la.label_id = l.id and la.application_id = v_app
    );$b$
]);
