-- 0992 (07/12, Max : « les bonus pour Mellow faut les prendre en compte direct sur la paie, pas ici »). Additif.
-- La carte « Bonus de lundi » (page Bonus) ne montre plus les bonus des posteurs Mellow : ils partent dans le lot
-- Mellow du lundi (0990), sans clic ici. Et un vieux bonus Mellow encore « à valider » ne retient plus la carte sur
-- un lundi passé (le 07/12, une ligne du 30/11 cachait les bonus du 7/12).
create or replace function public.bonus_carte(p_lundi date default null::date)
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to 'public'
as $function$
declare
  v_lundi date := coalesce(p_lundi, (select max(b0.lundi_bonus) from public.bonus b0 join public.profiles p0 on p0.id = b0.poster_id
                                      where b0.lundi_bonus < public.bonus_lundi_carte() and b0.lundi_bonus >= public.bonus_lundi_carte() - 28
                                        and b0.statut in ('a_valider', 'a_payer') and b0.retire_at is null and b0.montant > 0
                                        and not (b0.canal_paie in ('ruul', 'mellow') and p0.canal_paie = 'mellow')),
                           public.bonus_lundi_carte());
  v jsonb;
begin
  if not public.is_admin() then
    raise exception 'réservé à l''admin et au Head of Ops';
  end if;
  with l as (
    select b.*, coalesce(nullif(btrim(concat_ws(' ', p.prenom, p.nom)), ''), p.email) as nom,
           /* 0585 : un bonus Ruul n'a pas besoin de contrat Upwork. */
           b.canal_paie in ('ruul', 'mellow') or (p.upwork_contract_id is not null and uc.organisation_id = '2074065383597823773') as contrat_ok,
           p.canal_paie as canal_posteur /* 0937 */
      from public.bonus b
      join public.profiles p on p.id = b.poster_id
      left join public.upwork_contrats uc on uc.contrat_id = p.upwork_contract_id
     where b.lundi_bonus = v_lundi
       /* 0992 : les bonus des posteurs Mellow sont dans le lot Mellow, pas sur cette carte. */
       and not (b.canal_paie in ('ruul', 'mellow') and p.canal_paie = 'mellow')
  )
  select jsonb_build_object(
    'lundi', v_lundi,
    'lignes', coalesce((select jsonb_agg(jsonb_build_object(
        'id', l.id, 'type', l.type, 'nom', l.nom, 'detail', l.detail, 'quantite', l.quantite, 'a_verifier', l.a_verifier,
        'tarif', l.tarif, 'zone', l.zone, 'montant', l.montant, 'statut', l.statut, 'erreur', l.erreur, 'raison', l.raison,
        'periode_debut', l.periode_debut, 'periode_fin', l.periode_fin, 'delai_median_min', l.delai_median_min,
        'part_moins_2h', l.part_moins_2h, 'contrat_ok', l.contrat_ok, 'envoi_at', l.envoi_at, 'paye_at', l.paye_at,
        'canal_paie', l.canal_paie, 'canal_posteur', l.canal_posteur /* 0937 */)
        order by case l.type when 'comment_master' then 0 when 'parrainage' then 1 else 2 end, l.montant desc) from l), '[]'::jsonb),
    'total', coalesce((select sum(montant) from l where statut in ('a_valider', 'a_payer') and canal_paie = 'upwork'), 0),
    'total_ruul', coalesce((select sum(montant) from l where statut in ('a_valider', 'a_payer') and canal_paie = 'ruul' and coalesce(canal_posteur, '') <> 'mellow'), 0),
    'total_mellow', 0,
    'paye', coalesce((select sum(montant) from l where statut = 'paye'), 0),
    'parrainages_a_confirmer', (select count(*) from public.parrainages_detections where statut = 'a_confirmer'),
    'test_valide', exists (select 1 from public.upwork_bonus_tests where statut = 'envoye' and valide_at is not null)
  ) into v;
  return v;
end;
$function$;
