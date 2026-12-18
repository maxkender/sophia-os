-- 1135 : la règle B des fantômes (1129, « jamais_demarre ») juge un compte à
-- partir de SA date de création, pas seulement du lundi de départ de son
-- posteur.
--
-- LE BUG. La règle B suivait profiles.cohorte_lundi : un compte neuf donné à
-- un posteur parti depuis longtemps (deuxième compte, recréation) avait un
-- « départ » déjà passé de plusieurs semaines, et passait fantôme au premier
-- passage, avant même d'avoir pu recevoir un post. Au rattrapage du 16/12
-- (lancé le 17/12 à 23 h 23, heure de Paris), 17 deuxièmes comptes créés le
-- 17/12 entre 19 h 30 et 22 h ont été passés fantômes (cohortes du 21/09 au
-- 14/12 ; 5 avaient lancé leur warm-up).
--
-- CE QUE ÇA CHANGE.
--   1. `comptes_inactivation_auto` : le départ d'un compte est le plus tardif
--      de cohorte_lundi et de son jour de création (heure de Paris) ; la règle
--      B attend `jours_apres_lundi` jours (2) après ce départ. Un compte créé
--      après le jour jugé n'est jamais touché.
--   2. `comptes_reactivation_auto` : nouvelle raison « compte_neuf » : un
--      fantôme de la règle B créé moins de `jours_apres_lundi` jours avant le
--      jour de son passage est remis actif (les 17 du 17/12, et tout cas
--      semblable). Passe après « a_publie » et « mellow_pret ».
--   3. La contrainte de reactive_raison accepte « compte_neuf ».
--
-- ✅ Appliquée le 18/12 (MCP, go d'Adrien). À blanc juste après :
-- `comptes_reactivation_auto(false)` → compte_neuf 17 (et mellow_pret 1) ;
-- le passage quotidien de 12 h 41 (avant le tirage de 14 h) les remet actifs.
-- Retour arrière : retirer les deux marques `/* 1135 */` des définitions.

set lock_timeout = '5s';

alter table public.comptes_inactivations_auto
  drop constraint if exists comptes_inactivations_auto_reactive_raison_check;
alter table public.comptes_inactivations_auto
  add constraint comptes_inactivations_auto_reactive_raison_check
  check (reactive_raison in ('a_publie', 'mellow_pret', 'cohorte_reportee', 'attente_levee', 'a_la_main', 'compte_neuf'));

do $migr$
declare
  ina text := pg_get_functiondef('public.comptes_inactivation_auto(boolean,date)'::regprocedure);
  rea text := pg_get_functiondef('public.comptes_reactivation_auto(boolean)'::regprocedure);
  r1 constant text := 'pr.cohorte_lundi, pr.canal_paie,';
  r2 constant text := 'and cohorte_lundi is not null and cohorte_lundi <= v_jour - v_j_lundi';
  r3 constant text := 'when i.regle = ''jamais_demarre'' and pr.cohorte_lundi > i.jour then ''cohorte_reportee''';
  avant text;
begin
  if position('1135' in ina) > 0 and position('1135' in rea) > 0 then
    raise notice '1135 : déjà appliquée';
    return;
  end if;

  avant := ina;
  ina := replace(ina, r1,
    'pr.cohorte_lundi, pr.canal_paie, (c.created_at at time zone ''Europe/Paris'')::date as cree_le, /* 1135 */');
  if ina = avant then raise exception '1135 : repère « cohorte_lundi, canal_paie » introuvable'; end if;
  avant := ina;
  ina := replace(ina, r2,
    'and cohorte_lundi is not null and greatest(cohorte_lundi, cree_le) <= v_jour - v_j_lundi /* 1135 compte neuf */');
  if ina = avant then raise exception '1135 : repère « règle B » introuvable'; end if;

  avant := rea;
  rea := replace(rea, r3,
    'when i.regle = ''jamais_demarre'' and (c.created_at at time zone ''Europe/Paris'')::date > i.jour - coalesce((select (rg.valeur->>''jours_apres_lundi'')::int from public.reglages rg where rg.cle = ''comptes_inactivation_auto''), 2) then ''compte_neuf'' /* 1135 */'
    || E'\n           ' || r3);
  if rea = avant then raise exception '1135 : repère « cohorte_reportee » introuvable'; end if;

  execute ina;
  execute rea;
end
$migr$;
