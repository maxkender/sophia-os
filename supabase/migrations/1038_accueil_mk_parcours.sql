-- 1038 — 09/12 (Max) : « fais en sorte que tout marche » : les HM recrutent sur le compte Upwork « Maximilien Kender »
-- (MK) depuis le 09/12. La PR #2920 (1037) détecte déjà les nouveaux contrats MK dans l'accueil ; ici, tout le
-- parcours de la recrue suit, comme sur VIk Studios : classement de l'accueil (sinon « autre activité » et plus jamais
-- de bienvenue), étapes et relances de recrue, Needs you, Today, contrats sans posteur, liaison par nom, cohorte,
-- QG recrutement, tableau pays.
--
-- Périmètre (garde-fou) : sur MK, SEULEMENT les contrats à prix fixe qui commencent à partir du réglage
-- accueil_mk_depuis (1037). Les ~175 contrats MK déjà en place (HM à l'heure, créateurs Calyra migrés) restent
-- dehors : ni bienvenue, ni relance, ni liaison. Simulation avant application : 0 contrat, 0 profil, 0 accueil MK
-- existant repris (59 profils MK et 6 accueils MK existants restent exclus).
-- Paie, bonus, financement, kill, parrainage, second contrat : INCHANGÉS (VIk seulement, l'OK de Max manque).
--
-- Ajout seulement : trois fonctions nouvelles, et les filtres « = VIk » des fonctions d'accueil remplacés par elles
-- (relues en base, motif vérifié). Aucune donnée modifiée. Même règle que accueilOs (_shared/upwork.ts).

-- L'organisation et le contrat sont-ils dans l'accueil de l'OS ? VIk : toujours. MK : prix fixe, depuis le réglage.
-- Organisation nulle : null (comme « org = VIk » avant : ni vrai ni faux dans un where, rien de classé dans le trigger).
create or replace function public.org_os_accueil(p_org text, p_debut timestamptz, p_type text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case
    when p_org is null then null
    when p_org = '2074065383597823773' then true
    when p_org = '1908160914854122444' then
      coalesce(p_type, '') <> 'Hourly'
      and p_debut is not null
      and coalesce(p_debut >= (select (r.valeur #>> '{}')::timestamptz from public.reglages r where r.cle = 'accueil_mk_depuis'), false)
    else false
  end;
$$;

-- Le contrat d'un posteur (profiles.upwork_contract_id). Sans contrat connu : vrai (comme coalesce(org, VIk) = VIk avant).
create or replace function public.contrat_os_accueil(p_contrat text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((
    select public.org_os_accueil(uc.organisation_id, uc.debut_at, uc.type)
      from public.upwork_contrats uc
     where uc.contrat_id = p_contrat
     order by uc.lu_at desc nulls last
     limit 1), true);
$$;

-- Une ligne d'accueil. Organisation nulle : vrai (comme coalesce(a.organisation_id, VIk) = VIk avant).
create or replace function public.accueil_os(p_org text, p_contrat text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case
    when p_org is null or p_org = '2074065383597823773' then true
    when p_org = '1908160914854122444' then coalesce((
      select public.org_os_accueil(uc.organisation_id, uc.debut_at, uc.type)
        from public.upwork_contrats uc
       where uc.contrat_id = p_contrat
       order by uc.lu_at desc nulls last
       limit 1), false)
    else false
  end;
$$;

do $$
declare
  d text;
  -- (fonction, motif, remplacement, nombre attendu)
  r record;
begin
  for r in
    select * from (values
      ('public.accueils_classer()',
       'select u.organisation_id, u.organisation_nom, u.type, u.titre into uc',
       'select u.organisation_id, u.organisation_nom, u.type, u.titre, u.debut_at into uc', 1),
      ('public.accueils_classer()',
       'if not public.org_vik_studios(coalesce(new.organisation_id, uc.organisation_id)) then',
       'if not public.org_os_accueil(coalesce(new.organisation_id, uc.organisation_id), coalesce(uc.debut_at, new.debut_at), uc.type) then', 1),
      ('public.etapes_recrues_v2()',
       'coalesce((select uc.organisation_id from public.upwork_contrats uc where uc.contrat_id = pr.upwork_contract_id), ''2074065383597823773'') = ''2074065383597823773''',
       'public.contrat_os_accueil(pr.upwork_contract_id)', 1),
      ('public.relances_recrues()',
       'coalesce((select uc.organisation_id from public.upwork_contrats uc where uc.contrat_id = pr.upwork_contract_id), ''2074065383597823773'') = ''2074065383597823773''',
       'public.contrat_os_accueil(pr.upwork_contract_id)', 1),
      ('public.needs_you()',
       'coalesce(a.organisation_id, ''2074065383597823773'') = ''2074065383597823773'' and a.classement is null',
       'public.accueil_os(a.organisation_id, a.contrat_id) and a.classement is null', 1),
      ('public.auto_aujourdhui()',
       'and coalesce(a.organisation_id, ''2074065383597823773'') = ''2074065383597823773''),',
       'and public.accueil_os(a.organisation_id, a.contrat_id)),', 1),
      ('public.contrats_sans_posteur()',
       'where uc.actif and uc.contrat_id is not null and uc.organisation_id = ''2074065383597823773''',
       'where uc.actif and uc.contrat_id is not null and public.org_os_accueil(uc.organisation_id, uc.debut_at, uc.type)', 1),
      ('public.contrats_relier_noms(boolean)',
       'and u.freelancer_nom is not null and u.organisation_id = ''2074065383597823773''',
       'and u.freelancer_nom is not null and public.org_os_accueil(u.organisation_id, u.debut_at, u.type)', 1),
      ('public.qg_recrutement(date)',
       'where a.cohorte_lundi = p_cohorte and a.organisation_id = ''2074065383597823773''',
       'where a.cohorte_lundi = p_cohorte and a.organisation_id is not null and public.accueil_os(a.organisation_id, a.contrat_id)', 1),
      ('public.recrutement_cohorte(date)',
       'where a.cohorte_lundi = p_lundi and a.organisation_id = ''2074065383597823773''',
       'where a.cohorte_lundi = p_lundi and a.organisation_id is not null and public.accueil_os(a.organisation_id, a.contrat_id)', 1),
      ('public.recrutement_cohorte(date)',
       'where o.etat = ''Pending'' and o.organisation_id = ''2074065383597823773''',
       'where o.etat = ''Pending'' and public.org_os_accueil(o.organisation_id, o.debut_at, null)', 1),
      ('public.pays_tableau()',
       'and coalesce((select uc.organisation_id from public.upwork_contrats uc where uc.contrat_id = pr.upwork_contract_id), v_vik) = v_vik',
       'and public.contrat_os_accueil(pr.upwork_contract_id)', 1),
      ('public.pays_tableau()',
       'where o.organisation_id = v_vik and o.etat = ''Pending''',
       'where public.org_os_accueil(o.organisation_id, o.debut_at, null) and o.etat = ''Pending''', 1)
    ) as t(fn, motif, remplacement, attendu)
  loop
    d := pg_get_functiondef(r.fn::regprocedure);
    -- Déjà appliqué : rien à faire (rejouable).
    if position(r.remplacement in d) > 0 then
      continue;
    end if;
    if (length(d) - length(replace(d, r.motif, ''))) / length(r.motif) <> r.attendu then
      raise exception '1038 : motif introuvable ou ambigu dans % : %', r.fn, r.motif;
    end if;
    execute replace(d, r.motif, r.remplacement);
  end loop;
end $$;
