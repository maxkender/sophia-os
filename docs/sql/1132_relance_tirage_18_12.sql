-- 1132 (suite) : tirage du 18/12 relancé le 17/12 à 23 h 38 (Paris), après le passage des fantômes (1129, 16/12).
--
-- Adrien, 17/12 : « Refais le tirage de 14h quand même ! ». Le plan du 18/12 (run d3c1d56b, 17 h 40) avait 274
-- créneaux sur 137 fantômes, dont 36 places « patate chaude » (23 contenus). Relancé dans la fenêtre de nuit
-- (22 h 50 – 0 h 15 à Paris), à la demande d'Adrien : 20 min avant minuit, vérifié que minuit n'avait encore rien
-- servi pour le 18/12 (seulement les rappels).
--
-- Résultat : run 5e2b33f2 (23 h 38 → 23 h 41), 1 850 créneaux sur 927 comptes, 0 sur un fantôme ; 193 places chaudes
-- (51 contenus), dont 20 des 23 contenus chauds qui étaient sur des fantômes. d3c1d56b marqué « remplacé ».
-- 15 comptes de l'ancien plan n'y sont plus : passés inactifs depuis 17 h 40 pour d'autres raisons (pas des fantômes).
--
-- Même script que docs/sql/1121_relance_tirage_18_12.sql (étapes du cron sans le repérage des chauds), plus un garde :
-- rien n'est tiré si minuit a déjà servi le jour visé. Lancé par l'outil SQL : la requête a dépassé son délai de 60 s
-- mais la transaction a fini en base (statement_timeout 20 min).

set statement_timeout = '20min';

do $$
declare
  v_jour constant date := date '2026-12-18';
  v_ancien constant uuid := 'd3c1d56b-d174-4bc0-a9fe-27cdc4fbab5b';
  v_mode text;
  v_nouveaux jsonb;
  v_res jsonb;
  v_reserve jsonb;
  v_run uuid;
begin
  if exists (select 1 from public.passages where date_publication_prevue = v_jour and not coalesce(est_rappel, false)) then
    raise exception 'relance fantômes : minuit a déjà servi le %, rien n''est tiré', v_jour;
  end if;
  select valeur->>'mode' into v_mode from public.reglages where cle = 'bleo';
  if coalesce(v_mode, 'off') not in ('ombre', 'actif') then
    raise exception 'relance fantômes : BLEO est en mode %, rien n''est tiré', coalesce(v_mode, 'off');
  end if;
  if not exists (select 1 from public.bleo_runs where id = v_ancien and erreur is null and fini_le is not null) then
    raise exception 'relance fantômes : le run % n''est plus le plan en cours, rien n''est tiré', v_ancien;
  end if;
  if exists (select 1 from public.bleo_runs where jour_vise = v_jour and demarre_le > (select demarre_le from public.bleo_runs where id = v_ancien)) then
    raise exception 'relance fantômes : un tirage plus récent existe déjà pour le %, rien n''est tiré', v_jour;
  end if;

  v_nouveaux := public.bleo_nouveaux_avant_tirage();
  v_res := public.bleo_tirage(v_jour, v_mode);
  if not (v_res ? 'run_id') then
    raise exception 'relance fantômes : le tirage n''a pas rendu de run (%)', left(v_res::text, 300);
  end if;
  v_run := (v_res->>'run_id')::uuid;

  begin
    if coalesce((select (valeur->'flux_tendu'->'reservation'->>'actif')::boolean
                   from public.reglages where cle = 'bleo'), false) then
      v_reserve := public.bleo_chauds_reserver(v_run, true);
    else
      v_reserve := jsonb_build_object('eteinte', true);
    end if;
  exception when others then
    v_reserve := jsonb_build_object('erreur', sqlerrm);
  end;

  update public.bleo_runs
     set resume = coalesce(resume, '{}'::jsonb)
                  || jsonb_build_object('nouveaux_avant_tirage', v_nouveaux, 'reservation', v_reserve)
   where id = v_run;

  update public.bleo_runs
     set erreur = format('remplacé par le tirage du soir (run %s : comptes fantômes 1129, passage du 16/12)', left(v_run::text, 8))
   where id = v_ancien and erreur is null;
end;
$$;

reset statement_timeout;
