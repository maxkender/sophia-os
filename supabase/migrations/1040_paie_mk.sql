-- 09/12 (Max : « oui il faut on a pas le choix ») : l'OS paie aussi sur le compte Upwork MK
-- (organisation 1908160914854122444), comme sur VIk Studios. Rien ne part tant que le
-- réglage paie_mk_active n'est pas allumé par Max (éteint par défaut) : l'aperçu et la
-- simulation montrent le plan, la paie (auto ou au clic) le refuse.
--
-- Périmètre : (a) les nouvelles recrues MK (prix fixe, début ≥ accueil_mk_depuis), payées
-- comme VIk ; (b) les créateurs Calyra migrés sur contrats MK (calyra_mig_fiches, hors
-- doublons) : à partir de la fin de leur mensuel (paie_comptes_exclus.jusqu_au), hebdo au
-- tarif par compte de leur fiche (profiles.tarif_hebdo = mensuel × 12/52 arrondi au dollar
-- supérieur), et les jours entre l'échéance et le 1er lundi payés au prorata dans un
-- milestone « Days DD–DD/MM » avec la 1re semaine.
--
-- Ajout seulement : un réglage nouveau (jamais écrasé), des fonctions nouvelles, et trois
-- fonctions remplacées à l'identique pour tout le monde sauf les fiches Calyra migrées.
-- Aucune donnée existante n'est modifiée.

insert into public.reglages (cle, valeur) values ('paie_mk_active', 'false'::jsonb)
on conflict (cle) do nothing;

-- Une fiche Calyra migrée, payée par l'OS sur son contrat MK : pas un doublon VIk,
-- canal Upwork, contrat de la fiche = contrat du profil, organisation MK, tarif posé.
create or replace function public.calyra_paie_os(p_poster uuid)
returns boolean
language sql
stable security definer
set search_path to 'public'
as $function$
  select exists (
    select 1
      from public.calyra_mig_fiches f
      join public.profiles pr on pr.id = f.profile_id
     where f.profile_id = p_poster
       and not coalesce(f.doublon_vik, false)
       and f.upwork_contract_id is not null
       and f.upwork_contract_id = pr.upwork_contract_id
       and coalesce(pr.canal_paie, 'upwork') = 'upwork'
       and pr.tarif_hebdo > 0
       and exists (select 1 from public.upwork_contrats uc
                    where uc.contrat_id = pr.upwork_contract_id
                      and uc.organisation_id = '1908160914854122444'));
$function$;

-- Le tarif du contrat : pour une fiche Calyra migrée, le tarif hebdo par compte de la fiche
-- (le contrat MK est un forfait mensuel « Legacy », ou une semaine d'essai à un autre tarif).
create or replace function public.paie_tarif_contrat(p_poster uuid)
returns numeric
language sql
stable security definer
set search_path to 'public'
as $function$
  select case
           when public.calyra_paie_os(p_poster) then (select pr.tarif_hebdo from public.profiles pr where pr.id = p_poster)
           else (select coalesce(ct.force_tarif, case when ct.rythme = 'hebdo' then ct.tarif_compte end)
                   from public.profiles pr
                   join public.contrats_tarifs ct on ct.contrat_id = pr.upwork_contract_id
                  where pr.id = p_poster)
         end;
$function$;

-- Le rythme : hebdo pour une fiche Calyra migrée (ses comptes restent exclus de la paie
-- jusqu'à la fin de leur mensuel, paie_comptes_exclus).
create or replace function public.paie_rythme_contrat(p_poster uuid)
returns text
language sql
stable security definer
set search_path to 'public'
as $function$
  select case
           when public.calyra_paie_os(p_poster) then 'hebdo'
           else (select case when ct.force_tarif is not null then 'hebdo' else ct.rythme end
                   from public.profiles pr
                   join public.contrats_tarifs ct on ct.contrat_id = pr.upwork_contract_id
                  where pr.id = p_poster)
         end;
$function$;

-- Les jours entre la fin du mensuel et le 1er lundi payé par l'OS, au prorata, par compte :
-- du lendemain de l'échéance au dimanche (jusqu_au), ceil(hebdo / 7 × jours). Rendus pour la
-- 1re semaine (p_lundi = jusqu_au + 1) : payés avec elle, dans le milestone « Days DD–DD/MM ».
-- L'échéance est celle du compte (« jusqu'au DD/MM » de son exclusion), sinon celle de la fiche.
create or replace function public.paie_mk_jours(p_lundi date)
returns table(poster_id uuid, contrat_id text, debut date, fin date, comptes integer, montant numeric, detail jsonb)
language sql
stable security definer
set search_path to 'public'
as $function$
  with base as (
    select co.poster_id, co.id as compte_id, co.handle_tiktok, x.jusqu_au,
           (select m from regexp_match(x.raison, 'jusqu''au (\d{2})/(\d{2})') m) as m,
           f.fin_mensuel,
           public.posteur_tarif_semaine(co.poster_id) as tarif
      from public.paie_comptes_exclus x
      join public.comptes co on co.id = x.compte_id
      join public.calyra_mig_fiches f on f.profile_id = co.poster_id
     where x.jusqu_au = p_lundi - 1
       and x.raison like 'Calyra : forfait mensuel%'
       and co.type_compte = 'perso'
       and co.is_active
       and public.calyra_paie_os(co.poster_id)
  ),
  dates as (
    select b.*,
           case
             when b.m is null then b.fin_mensuel
             when make_date(extract(year from b.jusqu_au)::int, b.m[2]::int, b.m[1]::int) > b.jusqu_au
               then make_date(extract(year from b.jusqu_au)::int - 1, b.m[2]::int, b.m[1]::int)
             else make_date(extract(year from b.jusqu_au)::int, b.m[2]::int, b.m[1]::int)
           end as echeance
      from base b
  ),
  jours as (
    select d.*, (d.jusqu_au - d.echeance)::int as n,
           ceil(d.tarif / 7.0 * (d.jusqu_au - d.echeance)) as du
      from dates d
     where d.echeance is not null and d.tarif > 0
       and d.jusqu_au - d.echeance between 1 and 31
  )
  select j.poster_id, pr.upwork_contract_id, min(j.echeance) + 1, max(j.jusqu_au), count(*)::int, sum(j.du),
         jsonb_agg(jsonb_build_object('compte_id', j.compte_id, 'handle', j.handle_tiktok, 'echeance', j.echeance,
                                      'jours', j.n, 'tarif', j.tarif, 'montant', j.du) order by j.handle_tiktok)
    from jours j
    join public.profiles pr on pr.id = j.poster_id
   group by j.poster_id, pr.upwork_contract_id;
$function$;

-- La 1re semaine payée par l'OS sur MK (fiches Calyra migrées et nouvelles recrues sans
-- semaine payée avant) : le milestone « Week NN » à créer (non financé, Max le finance à la
-- main), au tarif × comptes actifs et payables cette semaine-là.
create or replace function public.paie_mk_premiere_semaine(p_lundi date)
returns table(poster_id uuid, contrat_id text, comptes integer, tarif numeric, montant numeric)
language sql
stable security definer
set search_path to 'public'
as $function$
  select pr.id, pr.upwork_contract_id, n.comptes, t.tarif, t.tarif * n.comptes
    from public.profiles pr
    cross join lateral (select public.posteur_tarif_semaine(pr.id) as tarif) t
    cross join lateral (
      select count(*)::int as comptes
        from public.comptes co
       where co.poster_id = pr.id and co.type_compte = 'perso' and co.is_active
         and not public.paie_compte_exclu(co.id, p_lundi)
         and coalesce((co.warmup_ends_at at time zone 'Europe/Paris')::date, p_lundi) <= p_lundi + 6
    ) n
   where pr.is_active
     and public.calyra_paie_os(pr.id)
     and n.comptes > 0
     and t.tarif > 0
     and not exists (select 1 from public.paie_semaines ps
                      where ps.poster_id = pr.id and ps.semaine < p_lundi
                        and coalesce(ps.montant_corrige, ps.montant) > 0);
$function$;

revoke all on function public.calyra_paie_os(uuid) from public, anon, authenticated;
revoke all on function public.paie_mk_jours(date) from public, anon, authenticated;
revoke all on function public.paie_mk_premiere_semaine(date) from public, anon, authenticated;
grant execute on function public.calyra_paie_os(uuid) to service_role;
grant execute on function public.paie_mk_jours(date) to service_role;
grant execute on function public.paie_mk_premiere_semaine(date) to service_role;

-- « Who to fund » : les milestones MK aussi, seulement quand la paie MK est allumée.
do $migration$
declare
  v_def text := pg_get_functiondef('public.paie_a_financer_liste()'::regprocedure);
  v_avant text := $a$coalesce((select uc.organisation_id from public.upwork_contrats uc where uc.contrat_id = f.contrat_id), '2074065383597823773') = '2074065383597823773'$a$;
  v_apres text := $b$(coalesce((select uc.organisation_id from public.upwork_contrats uc where uc.contrat_id = f.contrat_id), '2074065383597823773') = '2074065383597823773'
          or (exists (select 1 from public.upwork_contrats uc where uc.contrat_id = f.contrat_id and uc.organisation_id = '1908160914854122444')
              and coalesce((select r.valeur = 'true'::jsonb from public.reglages r where r.cle = 'paie_mk_active'), false)))$b$;
begin
  if position(v_apres in v_def) > 0 then
    return;
  end if;
  if position(v_avant in v_def) = 0 then
    raise exception 'paie_a_financer_liste : filtre VIk introuvable';
  end if;
  execute replace(v_def, v_avant, v_apres);
end;
$migration$;
