-- 0881 : la validation automatique des podz passe à 1 h après le dépôt, pour
-- tous les podz et pour de bon (Adrien, 29/11 : « tout le temps une seule
-- heure, pas besoin de 5 heures »). Remplace les 5 h de 0635.
--
-- Le cron `pods-auto-validation` tourne déjà toutes les 10 minutes (0635) : une
-- livraison déposée est validée en B entre 1 h et 1 h 10 après son dépôt, si
-- personne ne l'a rejetée avant.
--
-- Les migrations de lancement d'un podz écrivent encore `auto_validation_heures`
-- à 5 : le déclencheur ci-dessous ramène toute valeur à 1 h, à la création comme
-- à une mise à jour, pour que la règle tienne sans relire chaque migration.
--
-- Retour arrière :
--   drop trigger if exists pods_auto_validation_1h on public.pods;
--   drop function if exists public.pods_auto_validation_1h();
--   alter table public.pods alter column auto_validation_heures set default 12;
--   update public.pods set auto_validation_heures = 5 where auto_validation;

update public.pods set auto_validation_heures = 1
 where auto_validation_heures <> 1;

alter table public.pods alter column auto_validation_heures set default 1;

create or replace function public.pods_auto_validation_1h()
returns trigger
language plpgsql
set search_path to 'public'
as $function$
begin
  new.auto_validation_heures := 1;
  return new;
end;
$function$;

drop trigger if exists pods_auto_validation_1h on public.pods;
create trigger pods_auto_validation_1h
  before insert or update of auto_validation_heures on public.pods
  for each row execute function public.pods_auto_validation_1h();
