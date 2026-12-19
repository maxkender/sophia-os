-- 1137 · Minuit découpé en deux appels + filets d'assignation idempotents à 0 h 40, 1 h, 1 h 20 et 2 h (Paris).
--
-- Audit support du 18/12, point « Slideshows en retard la nuit » : correctif de code.
--
-- CE QUI SE PASSAIT (logs edge, nuits du 16→17 et du 17→18/12) :
--   * 00 h 00 Paris, `minuit-vnext` {} (rattrapage + tierlist + labels + assignation + upscale) :
--     546 WORKER_LIMIT « CPU Time exceeded » au bout de ~100 s. La tierlist est faite et tracée
--     (minuit_dernier_run.tierlist.at = 00 h 00 min 23 s), la mort tombe APRÈS (rappels J+7 / CPU cumulé)
--     et AVANT `kickAssignationDrain` : aucun drain d'assignation ne part à minuit.
--   * 00 h 20, `minuit-vnext-filet` {etapes:[assignation]} : 200 en ~10 s, le drain démarre.
--   * Le drain s'auto-chaîne lot par lot (~1 min par lot) ; un lot qui prend un 502/504 (01 h 01 le 17/12,
--     01 h 39 le 18/12) casse la chaîne, et personne ne la relance avant `minuit-vnext-rattrapage` à 5 h.
--
-- CE QUE FAIT CETTE MIGRATION (aucune donnée touchée, uniquement des passages cron) :
--   1. public.minuit_vnext_appel(body, heure_paris, si_drain_inactif) : un seul endroit pour appeler
--      minuit-vnext (secret via public.cron_secret_lire(), jamais en clair), avec le garde heure Paris
--      (les crons tournent en UTC, été comme hiver) et, pour les filets, un garde « drain inactif » :
--      on ne relance QUE si reglages.minuit_dernier_run n'a pas bougé depuis 5 minutes (chaque lot du drain
--      le réécrit, et un lot dure au plus 150 s). Deux drains en parallèle pourraient servir deux fois les
--      mêmes comptes ; ce garde l'empêche. Un filet qui passe quand tout est servi ne fait rien (le drain
--      ne trouve aucun compte sous quota).
--   2. Minuit découpé :
--        00 h 00  minuit-vnext              {etapes:[rattrapage, tierlist]}  (tierlist + rappels + tierlist_applications)
--        00 h 05  minuit-vnext-assignation  {etapes:[assignation, upscale]}  (labels + kick du drain + upscale)
--      Même ordre qu'avant (la tierlist remplit le pool avant l'assignation), mais l'assignation ne dépend
--      plus de la survie de l'appel lourd. Le 00 h 05 n'a pas le garde drain (la tierlist vient d'écrire
--      la trace à 00 h 00 : il se bloquerait lui-même).
--   3. Filets idempotents, tous avec le garde drain inactif :
--        00 h 20 (existant, désormais gardé), 00 h 40, 01 h 00, 01 h 20, 02 h 00 — {etapes:[assignation]}.
--      Le rattrapage de 5 h (minuit-vnext-rattrapage) ne change pas.
--
-- Retour arrière :
--   select cron.unschedule(j) from unnest(array['minuit-vnext-assignation','minuit-vnext-filet-0h40',
--     'minuit-vnext-filet-1h00','minuit-vnext-filet-1h20','minuit-vnext-filet-2h00']) j;
--   puis remettre minuit-vnext (body {}) et minuit-vnext-filet (sans garde drain) comme avant :
--   select cron.schedule('minuit-vnext','0 22,23 * * *',
--     $c$select public.minuit_vnext_appel('{}'::jsonb, 0)$c$);
--   select cron.schedule('minuit-vnext-filet','20 22,23 * * *',
--     $c$select public.minuit_vnext_appel('{"etapes":["assignation"]}'::jsonb, 0)$c$);

create or replace function public.minuit_vnext_appel(
  p_body jsonb,
  p_heure_paris int,
  p_si_drain_inactif boolean default false
)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_at timestamptz;
begin
  -- Les crons sont en UTC : chaque passage est planifié sur les deux heures UTC possibles
  -- (hiver / été) et ne part qu'à la bonne heure de Paris.
  if extract(hour from now() at time zone 'Europe/Paris') <> p_heure_paris then
    return null;
  end if;

  if p_si_drain_inactif then
    begin
      select nullif(valeur->>'at', '')::timestamptz
        into v_at
        from public.reglages
       where cle = 'minuit_dernier_run';
    exception when others then
      v_at := null; -- trace illisible : on relance (un filet de trop ne sert personne deux fois si aucun drain ne tourne)
    end;
    if v_at is not null and v_at > now() - interval '5 minutes' then
      raise notice 'minuit_vnext_appel : drain actif (dernier lot à %), filet sauté', v_at;
      return null;
    end if;
  end if;

  return net.http_post(
    url := 'https://mbikecieskoobeizixig.supabase.co/functions/v1/minuit-vnext',
    headers := jsonb_build_object(
      'content-type', 'application/json',
      'x-cron-secret', public.cron_secret_lire()
    ),
    body := p_body,
    timeout_milliseconds := 280000
  );
end;
$$;

revoke all on function public.minuit_vnext_appel(jsonb, int, boolean) from public, anon, authenticated;

-- 00 h 00 : la partie lourde (rattrapage ELO enfilé + tierlist + rappels J+7 + tierlist_applications).
select cron.schedule('minuit-vnext', '0 22,23 * * *',
  $c$select public.minuit_vnext_appel('{"etapes":["rattrapage","tierlist"]}'::jsonb, 0)$c$);

-- 00 h 05 : labels + kick du drain d'assignation + upscale.
select cron.schedule('minuit-vnext-assignation', '5 22,23 * * *',
  $c$select public.minuit_vnext_appel('{"etapes":["assignation","upscale"]}'::jsonb, 0)$c$);

-- Filets : relancent le drain seulement s'il ne tourne plus.
select cron.schedule('minuit-vnext-filet', '20 22,23 * * *',
  $c$select public.minuit_vnext_appel('{"etapes":["assignation"]}'::jsonb, 0, true)$c$);
select cron.schedule('minuit-vnext-filet-0h40', '40 22,23 * * *',
  $c$select public.minuit_vnext_appel('{"etapes":["assignation"]}'::jsonb, 0, true)$c$);
select cron.schedule('minuit-vnext-filet-1h00', '0 23,0 * * *',
  $c$select public.minuit_vnext_appel('{"etapes":["assignation"]}'::jsonb, 1, true)$c$);
select cron.schedule('minuit-vnext-filet-1h20', '20 23,0 * * *',
  $c$select public.minuit_vnext_appel('{"etapes":["assignation"]}'::jsonb, 1, true)$c$);
select cron.schedule('minuit-vnext-filet-2h00', '0 0,1 * * *',
  $c$select public.minuit_vnext_appel('{"etapes":["assignation"]}'::jsonb, 2, true)$c$);
