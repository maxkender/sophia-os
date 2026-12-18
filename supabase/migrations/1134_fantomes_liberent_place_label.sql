-- 1134 : un compte FANTÔME libère sa place dans son label (demande d'Adrien
-- du 17/12 : « s'il y a un Turc dans un label pod et que ce Turc devient
-- inactif, le prochain Turc qui rejoint l'app pourra accéder à cette place »).
--
-- LE CONSTAT. Le choix du label d'une recrue (`manage-users`, Edge) lit
-- `stats_choix_label` : un label 100 % podz garde sa place dans une langue
-- tant que `comptes_langue` < sa cible (1 compte, 2 au palier 3), et
-- `comptes_langue` compte les comptes ACTIFS et, depuis 0867/1082, les
-- RECRUES EN COURS : un compte inactif créé il y a moins de 14 jours dont le
-- posteur est actif. Un fantôme (1129) est inactif, mais 487 des 923 fantômes
-- du 16/12 ont moins de 14 jours : ils comptaient encore comme recrues, et
-- tenaient 122 places (label 100 % podz, langue) où ils étaient le seul
-- compte. Ailleurs, les places comptent déjà les seuls comptes actifs
-- (`podz_places`, `podz_places_langue`, la soupape `bleo_ouvrir_langues_podz`).
--
-- CE QUE ÇA CHANGE. Dans `stats_choix_label`, une recrue inactive ne compte
-- plus si elle a une inactivation automatique non levée
-- (`comptes_inactivations_auto`, fantôme ou coupé). Changement ciblé dans la
-- définition en prod (les trois `/* 1082 recrues actives */`, comme 0867) : la
-- migration refuse de s'appliquer si le repère n'est pas trouvé trois fois.
-- Mêmes effets partout où la fonction sert : choix du label à la création,
-- relabel de la nuit (`fermeture_labels`), CKD. Un fantôme réactivé redevient
-- actif : il compte de nouveau, comme tout compte actif.
--
-- ✅ Appliquée le 17/12 (MCP).
-- Retour arrière : recréer `stats_choix_label` sans le `and not exists (...)
-- /* 1134 fantômes */` aux trois endroits.

set lock_timeout = '5s';

do $migr$
declare
  def text := pg_get_functiondef('public.stats_choix_label(uuid[], uuid, text, text, integer)'::regprocedure);
  repere constant text := 'exists (select 1 from public.profiles pr where pr.id = c.poster_id and pr.is_active))) /* 1082 recrues actives */';
  nouveau constant text := 'exists (select 1 from public.profiles pr where pr.id = c.poster_id and pr.is_active)'
    || ' and not exists (select 1 from public.comptes_inactivations_auto ia where ia.compte_id = c.id and ia.reactive_at is null))) /* 1082 recrues actives */ /* 1134 fantômes */';
  n integer;
begin
  if position('1134 fantômes' in def) > 0 then
    raise notice '1134 : déjà appliquée';
    return;
  end if;

  n := (length(def) - length(replace(def, repere, ''))) / length(repere);
  if n <> 3 then
    raise exception '1134 : repère « 1082 recrues actives » trouvé % fois au lieu de 3', n;
  end if;

  execute replace(def, repere, nouveau);
end
$migr$;
