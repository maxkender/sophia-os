-- 1082 : une « recrue en cours » est un compte inactif récent dont le POSTEUR
-- est encore actif. Le compte d'un posteur arrêté ne garde plus de place.
--
-- LE CONSTAT (11/12). Depuis 0867, `stats_choix_label` compte un compte
-- inactif créé il y a moins de 14 jours comme une recrue en cours : son
-- onboarding n'est pas fini, sa place (langue, pays, flotte) lui est gardée.
-- Mais un posteur arrêté (profil désactivé : paie, Mellow, fantômes, création
-- annulée) laisse aussi des comptes inactifs récents, et ceux-là ne
-- reviendront pas. Le 11/12, 25 places de podz (une langue ouverte par un podz
-- actif) étaient tenues par un compte inactif, dont 17 par le compte d'un
-- posteur arrêté : kitty_calyra et radiant_calyra en turc, recetas_calyra en
-- espagnol, patricia_calyra en italien… Les recrues Calyra de ces langues
-- partaient dans un label global (weight_loss_girl, 10-11/12) au lieu de
-- remplir le podz, contre la règle « podz d'abord » (08/12). 67 comptes
-- inactifs récents de posteurs arrêtés pesaient aussi sur la diversité
-- (langue, pays, rafales).
--
-- CE QUE ÇA CHANGE. Aux trois endroits marqués « 0867 recrues en cours »
-- (liens, recents_langue, recents_pays), un compte inactif récent ne compte
-- plus que si son posteur a un profil actif. Le reste de la fonction ne bouge
-- pas (performance, réserve, langues qui recrutent).
--
-- Dry-run (11/12) : 3 repères trouvés, aucun autre changement de définition.
-- ✅ Appliquée le 2026-12-11 (MCP).
-- Retour arrière : remplacer `recrue_active` par `recrue_0867` ci-dessous dans
-- la définition (même bloc, sens inverse).

set lock_timeout = '5s';

do $migr$
declare
  def text := pg_get_functiondef('public.stats_choix_label(uuid[], uuid, text, text, integer)'::regprocedure);
  recrue_0867 constant text := '(c.is_active or c.created_at >= now() - interval ''14 days'')';
  recrue_active constant text :=
    '(c.is_active or (c.created_at >= now() - interval ''14 days'' and exists (select 1 from public.profiles pr where pr.id = c.poster_id and pr.is_active)))';
  n integer;
begin
  if position('1082 recrues actives' in def) > 0 then
    raise notice '1082 : déjà appliquée';
    return;
  end if;

  n := (length(def) - length(replace(def, recrue_0867, ''))) / length(recrue_0867);
  if n <> 3 then raise exception '1082 : critère 0867 attendu 3 fois, trouvé %', n; end if;

  def := replace(def, recrue_0867, recrue_active || ' /* 1082 recrues actives */');
  execute def;
end
$migr$;
