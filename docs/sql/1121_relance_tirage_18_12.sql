-- 1121 (suite) : relancer le tirage du 18/12 le soir du 17/12, après 1120 et 1121.
--
-- Pourquoi : le plan du 18/12 a été tiré à 14 h (run c75cae45), AVANT la
-- fermeture d'alpha_male_yellow (1120, 17 h 10). À minuit, l'assignation sert
-- la ligne du plan sans relire les labels du compte : les 66 comptes passés de
-- yellow à alpha_male ou psycho_alpha_male posteraient demain l'ancien plan
-- (88 créneaux, dont 47 contenus yellow et 11 du podz 4). Le tirage relancé
-- leur donne leurs nouveaux labels et applique la règle 1121.
-- Même geste que le 15/12 après 1109 (run 4adafd48, « remplacé par le tirage
-- du soir ») et que la consigne de docs/applications.md : « après 14 h,
-- relancer le tirage ».
--
-- Ce que fait le script : les étapes de bleo_tirage_cron() sauf le repérage
-- des chauds, déjà fait à 14 h (la liste reste en base, comme le 15/12) :
--   1. bleo_nouveaux_avant_tirage() : rattache les livraisons arrivées depuis
--      14 h ;
--   2. bleo_tirage('2026-12-18', mode des réglages) : nouveau run ;
--   3. bleo_chauds_reserver(run, true) si la réservation est allumée ; une
--      erreur annule la réservation seule, comme dans le cron ;
--   4. la trace dans le résumé du run, comme le cron ;
--   5. l'ancien run c75cae45 reçoit une erreur « remplacé par le tirage du
--      soir » : l'assignation de minuit suit le dernier run fini sans erreur.
-- Tout est dans une seule transaction : si le tirage échoue, rien n'est
-- changé et le plan de 14 h reste.
--
-- À lancer seulement avec le go, après 1121, et hors des fenêtres de nuit
-- (21 h 50 – 23 h 15 et 3 h 55 – 4 h 15 UTC). Environ 2 min 30 : plus que la
-- limite de 2 min des requêtes, d'où les 20 min comme dans le cron.

set statement_timeout = '20min';

do $$
declare
  v_jour constant date := date '2026-12-18';
  v_ancien constant uuid := 'c75cae45-e1d7-4e43-9d79-ef1fa8026bc5';
  v_mode text;
  v_nouveaux jsonb;
  v_res jsonb;
  v_reserve jsonb;
  v_run uuid;
begin
  select valeur->>'mode' into v_mode from public.reglages where cle = 'bleo';
  if coalesce(v_mode, 'off') not in ('ombre', 'actif') then
    raise exception '1121 relance : BLEO est en mode %, rien n''est tiré', coalesce(v_mode, 'off');
  end if;
  if not exists (select 1 from public.bleo_runs where id = v_ancien and erreur is null and fini_le is not null) then
    raise exception '1121 relance : le run % n''est plus le plan en cours, rien n''est tiré', v_ancien;
  end if;
  if exists (select 1 from public.bleo_runs where jour_vise = v_jour and demarre_le > (select demarre_le from public.bleo_runs where id = v_ancien)) then
    raise exception '1121 relance : un tirage plus récent existe déjà pour le %, rien n''est tiré', v_jour;
  end if;

  v_nouveaux := public.bleo_nouveaux_avant_tirage();
  v_res := public.bleo_tirage(v_jour, v_mode);
  if not (v_res ? 'run_id') then
    raise exception '1121 relance : le tirage n''a pas rendu de run (%)', left(v_res::text, 300);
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
     set erreur = format('remplacé par le tirage du soir (run %s : fermeture d''alpha_male_yellow (1120)%s)',
                         left(v_run::text, 8),
                         case when v_res ? 'podz_fermes_exclus' then ' et règle P118 (1121)' else '' end)
   where id = v_ancien and erreur is null;

  raise notice '1121 relance : run % pour le %, % créneaux, % contenus de podz fermés écartés',
    v_run, v_jour,
    (select resume->>'creneaux' from public.bleo_runs where id = v_run),
    (select resume->>'podz_fermes_exclus' from public.bleo_runs where id = v_run);
end;
$$;

reset statement_timeout;
