-- 1133 · Le passage des fantômes (1129) a lieu le mercredi à 13 h 40 (Paris), juste avant le tirage de 14 h.
--
-- Adrien, 17/12 : « Oui » (avancer le passage du mercredi à 13 h 40, avant le tirage).
--
-- POURQUOI. Le soir (1132 : mercredi 21 h 13), le passage arrivait après le tirage de 14 h : le plan du jeudi gardait
-- des créneaux sur les nouveaux fantômes, que minuit ne sert pas (le 18/12 : 274 créneaux, dont 36 places « patate
-- chaude » ; il a fallu relancer le tirage à 23 h 38). À 13 h 40, le tirage de 14 h ne les voit déjà plus.
-- Le prix : un posteur qui publie pour la première fois le mercredi après-midi passe fantôme quelques heures ; la
-- réactivation du jeudi 12 h 41 (a_publie) le remet en route, avec des posts dès le plan du vendredi.
--
-- HEURE DE PARIS, ÉTÉ COMME HIVER. pg_cron tourne en UTC. Comme bleo-tirage (« 0 12,13 * * * », qui vérifie
-- l'heure de Paris), chaque job est posé sur les deux heures UTC possibles et ne fait rien hors de la bonne heure à
-- Paris :
--   * fantomes-mercredi     : « 40 11,12 * * 3 », seulement à 13 h à Paris → mercredi 13 h 40 ;
--   * fantomes-reactivation : « 41 10,11 * * * », seulement à 12 h à Paris → chaque jour 12 h 41, avant le tirage.
--
-- Retour arrière : relancer le bloc cron de 1132 (mercredi « 13 20 * * 3 », réactivation « 41 11 * * * »).

do $c$
begin
  if exists (select 1 from cron.job where jobname = 'fantomes-mercredi') then
    perform cron.unschedule('fantomes-mercredi');
  end if;
  perform cron.schedule('fantomes-mercredi', '40 11,12 * * 3',
    $j$select public.comptes_inactivation_auto(true) where extract(hour from now() at time zone 'Europe/Paris') = 13$j$);

  if exists (select 1 from cron.job where jobname = 'fantomes-reactivation') then
    perform cron.unschedule('fantomes-reactivation');
  end if;
  perform cron.schedule('fantomes-reactivation', '41 10,11 * * *',
    $j$select public.comptes_reactivation_auto(true) where extract(hour from now() at time zone 'Europe/Paris') = 12$j$);
end
$c$;
