-- 03/12 : le lot Mellow du lundi, même calcul que le lot Ruul (paie_calculer_v3), pour les posteurs canal 'mellow'.
-- Ne paie rien : remplit mellow_taches (une clé par posteur et par semaine), réglée par l'action mellow « payer »
-- après l'OK de Max. Reprend ce que Ruul doit encore (lignes « reporte ») et les bonus pas payés.
-- Une ligne à vérifier garde valide_at nul tant que Max ne l'a pas validée (payer la saute).
alter table public.mellow_taches add column if not exists valide_at timestamptz, add column if not exists valide_par uuid;

create or replace function public.mellow_lot_preparer(p_semaine date)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare
  v_plafond numeric := coalesce((select (valeur #>> '{}')::numeric from public.reglages where cle = 'paie_plafond_ligne'), 30);
begin
  if coalesce(auth.role(), '') in ('anon', 'authenticated') and not public.is_admin() then
    raise exception 'réservé à l''admin';
  end if;
  if extract(isodow from p_semaine) <> 1 then raise exception 'la semaine doit commencer un lundi'; end if;

  -- 1. La semaine : montant calculé, sauf déjà payée sur Upwork ou 0 $.
  insert into public.mellow_taches as t (poster_id, cle, montant, devise, semaine, source, detail, a_verifier)
  select v.poster_id, 'semaine:' || p_semaine || ':' || v.poster_id, greatest(v.montant, 0), 'USD', p_semaine, 'semaine',
         jsonb_build_object('tarif', v.tarif, 'nb_comptes', v.nb_comptes, 'faits', v.faits, 'prevus', v.prevus,
                            'retenue', v.retenue, 'statut_calcul', v.statut, 'raison', v.raison),
         array_remove(array[
           case when v.montant > v_plafond then 'au-dessus du plafond (' || v_plafond || ' $)' end,
           case when v.statut is not null and v.statut <> 'ok' then 'calcul à voir' || coalesce(' : ' || v.raison, '') end], null)
    from public.paie_calculer_v3(p_semaine) v
    join public.profiles pr on pr.id = v.poster_id
    left join public.hub_posteurs h on h.profile_id = pr.id
   where pr.canal_paie = 'mellow' and not coalesce(h.exclu_suivi, false) and coalesce(v.montant, 0) > 0
     and not exists (select 1 from public.paie_semaines ps where ps.poster_id = v.poster_id and ps.semaine = p_semaine and ps.paye_at is not null)
  on conflict (cle) do update set montant = excluded.montant, detail = excluded.detail, a_verifier = excluded.a_verifier
   where t.statut = 'a_creer';
  -- 2. Ce que Ruul devait encore à un posteur passé sur Mellow (jamais payé chez Ruul).
  insert into public.mellow_taches (poster_id, cle, montant, devise, semaine, source, ruul_paiement_id, detail)
  select rp.poster_id, 'ruul:' || rp.id, rp.montant + rp.bonus, 'USD', rp.semaine, 'reste_ruul', rp.id,
         jsonb_build_object('raison_report', rp.raison_report)
    from public.ruul_paiements rp
    join public.profiles pr on pr.id = rp.poster_id
   where pr.canal_paie = 'mellow' and rp.statut = 'reporte' and rp.paye_at is null and rp.montant + rp.bonus > 0
     and rp.verif_raison is null
     and not exists (select 1 from public.paie_semaines ps where ps.poster_id = rp.poster_id and ps.semaine = rp.semaine and ps.paye_at is not null)
  on conflict (cle) do nothing;
  -- 3. Les bonus pas encore payés (Ruul ou Mellow) d'un posteur Mellow, pas déjà sur une ligne Ruul.
  insert into public.mellow_taches (poster_id, cle, montant, devise, semaine, source, bonus_ids, a_verifier)
  select b.poster_id, 'bonus:' || b.id, b.montant, 'USD', p_semaine, 'bonus', array[b.id],
         case when b.statut = 'a_valider' then array['bonus à valider'] end
    from public.bonus b
    join public.profiles pr on pr.id = b.poster_id
   where pr.canal_paie = 'mellow' and b.canal_paie in ('ruul', 'mellow') and b.statut in ('a_valider', 'a_payer') and b.montant > 0
     and not exists (select 1 from public.ruul_paiements x where b.id = any(x.bonus_ids) and x.statut <> 'annule')
  on conflict (cle) do nothing;

  return jsonb_build_object('ok', true, 'semaine', p_semaine,
    'lignes', (select count(*) from public.mellow_taches where statut = 'a_creer'),
    'posteurs', (select count(distinct poster_id) from public.mellow_taches where statut = 'a_creer'),
    'total', (select coalesce(sum(montant), 0) from public.mellow_taches where statut = 'a_creer'),
    'a_verifier', (select count(*) from public.mellow_taches where statut = 'a_creer'
                    and coalesce(array_length(a_verifier, 1), 0) > 0 and valide_at is null));
end $$;
revoke all on function public.mellow_lot_preparer(date) from public, anon;
grant execute on function public.mellow_lot_preparer(date) to authenticated, service_role;
