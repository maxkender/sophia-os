-- 09/12 (Max : « il faut prorate et que ce soit logique pour ceux de Calyra ») : les jours au
-- prorata partent du lendemain du DERNIER milestone Calyra déjà payé ou financé sur le contrat
-- MK (Paid, Active, Submitted), s'il est plus tard que l'échéance de la fiche. Trois fiches
-- avaient un dernier paiement 1 à 2 jours après l'échéance notée (mensuel dû le 08/12 au lieu
-- du 07/12, semaine d'essai jusqu'au 09/12) : sans ça, ces jours étaient payés deux fois.
--
-- Ajout seulement : la fonction paie_mk_jours (créée par 1040 le même jour) est remplacée.
-- Aucune donnée existante n'est modifiée.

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
           public.posteur_tarif_semaine(co.poster_id) as tarif,
           (select max((j->>'echeance')::date)
              from public.profiles pr
              join public.upwork_jalons uj on uj.contrat_id = pr.upwork_contract_id
              cross join lateral jsonb_array_elements(
                case when jsonb_typeof(uj.jalons) = 'array' then uj.jalons else '[]'::jsonb end) j
             where pr.id = co.poster_id
               and j->>'etat' in ('Paid', 'Active', 'Submitted')
               and j->>'echeance' is not null) as dernier_jalon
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
           greatest(
             case
               when b.m is null then b.fin_mensuel
               when make_date(extract(year from b.jusqu_au)::int, b.m[2]::int, b.m[1]::int) > b.jusqu_au
                 then make_date(extract(year from b.jusqu_au)::int - 1, b.m[2]::int, b.m[1]::int)
               else make_date(extract(year from b.jusqu_au)::int, b.m[2]::int, b.m[1]::int)
             end,
             case when b.dernier_jalon <= b.jusqu_au then b.dernier_jalon end
           ) as echeance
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

revoke all on function public.paie_mk_jours(date) from public, anon, authenticated;
grant execute on function public.paie_mk_jours(date) to service_role;
