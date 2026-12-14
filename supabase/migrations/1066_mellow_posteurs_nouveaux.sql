-- 1066 — 10/12 (Max, cohorte du 14/12, point 5) : les NOUVEAUX posteurs Mellow (cohorte Join, jamais payés par
-- Ruul, Upwork ou Mellow) reçoivent leurs propres textes de mise en place de Mellow (relances de la fonction mellow) :
-- jamais « we're moving our payments », ni « the weeks you've already done are kept ».
-- Un nouveau : une candidature Join liée à sa fiche, jamais passé sur Upwork (ruul_retire_at), et aucune semaine payée
-- nulle part (paie_semaines, ruul_paiements, mellow_taches). Lecture seule, pour le service (fonction mellow). Ajout seulement : aucune donnée n'est modifiée.
create or replace function public.mellow_posteurs_nouveaux(p_ids uuid[])
returns setof uuid
language sql
stable
security definer
set search_path to 'public'
as $function$
  select x.id
  from unnest(p_ids) as x(id)
  where exists (select 1 from join_candidatures j where j.profile_id = x.id)
    -- passé sur Upwork (retiré de Ruul) : un ancien
    and not exists (select 1 from profiles p where p.id = x.id and p.ruul_retire_at is not null)
    and not exists (select 1 from paie_semaines s where s.poster_id = x.id and s.paye_at is not null)
    and not exists (select 1 from ruul_paiements r where r.poster_id = x.id and r.paye_at is not null)
    and not exists (select 1 from mellow_taches t where t.poster_id = x.id and t.payee_at is not null);
$function$;

revoke all on function public.mellow_posteurs_nouveaux(uuid[]) from public, anon, authenticated;
grant execute on function public.mellow_posteurs_nouveaux(uuid[]) to service_role;

comment on function public.mellow_posteurs_nouveaux(uuid[]) is
  '10/12 : parmi ces posteurs, les nouveaux (candidature Join, jamais payés par Ruul, Upwork ou Mellow) : textes Mellow des nouveaux.';
