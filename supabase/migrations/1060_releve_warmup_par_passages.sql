-- 10/12 : le relevé des follows du warm-up passe en plusieurs passages.
--
-- Cause du « I followed 5 accounts but it still shows 0 » (cohorte du 14/12) :
-- `releve_warmup_planifie` (8 h et 20 h, Paris) lisait toute la liste de
-- `ckd_warmup_a_relever()` (702 comptes le 09/12, chaque page lue deux fois)
-- et n'enregistrait qu'à la fin. Depuis le 09/12 au matin, l'appel dépasse
-- les 150 s de la passerelle (504 IDLE_TIMEOUT) : aucun relevé enregistré, et
-- le dashboard reste sur le relevé pris au clic « Start warmup » (0 follow).
--
-- La fonction enregistre maintenant chaque lot et s'arrête avant la limite ;
-- ici, le cron repasse toutes les 10 min pendant les heures prévues (la
-- fonction garde son contrôle « 8 h ou 20 h, Paris ») pour finir la liste.
-- Aucune donnée existante modifiée.
--
-- Retour arrière : select cron.alter_job(jobid, schedule := '0 6,7,18,19 * * *')
--   from cron.job where jobname = 'ckd-warmup-releve';

do $releve$
declare
  j bigint;
begin
  select jobid into j from cron.job where jobname = 'ckd-warmup-releve';
  if j is null then
    raise notice 'ckd-warmup-releve absent : rien à changer';
    return;
  end if;
  perform cron.alter_job(j, schedule := '*/10 6,7,18,19 * * *');
end
$releve$;
