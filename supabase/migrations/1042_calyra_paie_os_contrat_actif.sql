-- 09/12 : la paie OS d'une fiche Calyra sur MK seulement si son contrat MK est encore ouvert
-- (upwork_contrats.actif). Le 1er passage de paie_mk_preparer a tenté deux milestones sur un
-- contrat déjà fermé chez Upwork (refusés par Upwork, rien n'est parti).
-- Ajout seulement : la fonction calyra_paie_os (créée par 1040) est remplacée. Aucune donnée modifiée.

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
                      and uc.organisation_id = '1908160914854122444'
                      and coalesce(uc.actif, true)));
$function$;

revoke all on function public.calyra_paie_os(uuid) from public, anon, authenticated;
grant execute on function public.calyra_paie_os(uuid) to service_role;
