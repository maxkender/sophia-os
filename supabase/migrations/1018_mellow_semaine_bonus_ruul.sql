-- 08/12 : une ligne Ruul « bonus seul » (montant 0, bonus > 0) rangée sur une semaine bloquait la paie de cette semaine.
-- Cas réel : un bonus manuel de 6,50 $ (novembre) posé sur la semaine du 30/11 a empêché la ligne « semaine » (7 $,
-- 12 posts) d'être créée : le posteur n'a reçu que le bonus. Seul changement par rapport à 0990 : une ligne Ruul (ou un
-- reste Ruul) dont la part semaine vaut 0 ne compte plus comme « semaine déjà payée ou reprise ». Le reste est inchangé.
-- Rien ne part sans « Payer » et sa confirmation.
create or replace function public.mellow_lot_preparer(p_semaine date)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare
  v_plafond numeric := coalesce((select (valeur #>> '{}')::numeric from public.reglages where cle = 'paie_plafond_ligne'), 30);
  v_annulees int;
begin
  if coalesce(auth.role(), '') in ('anon', 'authenticated') and not public.is_admin() then
    raise exception 'réservé à l''admin';
  end if;
  if extract(isodow from p_semaine) <> 1 then raise exception 'la semaine doit commencer un lundi'; end if;

  -- 0. Une ligne pas encore partie dont la source a été payée (ou reprise) ailleurs depuis : annulée.
  update public.mellow_taches t set statut = 'annulee', erreur = 'source déjà payée ailleurs'
   where t.statut = 'a_creer' and t.tache_uuid is null and (
     (t.source = 'semaine' and (
        exists (select 1 from public.paie_semaines ps where ps.poster_id = t.poster_id and ps.semaine = t.semaine and ps.paye_at is not null)
        or exists (select 1 from public.ruul_paiements rp where rp.poster_id = t.poster_id and rp.semaine = t.semaine and rp.statut = 'paye'
                   and coalesce(rp.montant, 0) > 0)))
     or (t.source = 'reste_ruul' and exists (select 1 from public.ruul_paiements rp where rp.id = t.ruul_paiement_id
                                               and (rp.statut in ('paye', 'annule') or rp.paye_at is not null)))
     or (t.source = 'bonus' and exists (select 1 from public.bonus b where b.id = any(t.bonus_ids) and b.statut in ('paye', 'retire'))));
  get diagnostics v_annulees = row_count;

  -- 1. La semaine : montant calculé, sauf déjà payée (Upwork, Ruul ou Mellow), déjà dans un lot Ruul, ou 0 $.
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
     -- Une ligne Ruul de cette semaine (payée, à payer, ou reportée : reprise en « reste_ruul » ci-dessous).
     -- Une ligne Ruul « bonus seul » (part semaine à 0) ne compte pas : la semaine reste due.
     and not exists (select 1 from public.ruul_paiements rp where rp.poster_id = v.poster_id and rp.semaine = p_semaine and rp.statut <> 'annule'
                      and coalesce(rp.montant, 0) > 0)
     -- Déjà payée ou partie via Mellow sous une autre clé (reste Ruul de la même semaine).
     and not exists (select 1 from public.mellow_taches m where m.poster_id = v.poster_id and m.semaine = p_semaine
                      and m.source in ('semaine', 'reste_ruul') and m.statut <> 'annulee'
                      and m.cle <> 'semaine:' || p_semaine || ':' || v.poster_id
                      and not (m.source = 'reste_ruul' and exists (select 1 from public.ruul_paiements r0
                                                                    where r0.id = m.ruul_paiement_id and coalesce(r0.montant, 0) = 0)))
  on conflict (cle) do update set montant = excluded.montant, detail = excluded.detail, a_verifier = excluded.a_verifier
   where t.statut = 'a_creer' and t.tache_uuid is null;

  -- 2. Ce que Ruul devait encore à un posteur passé sur Mellow (jamais payé chez Ruul).
  insert into public.mellow_taches (poster_id, cle, montant, devise, semaine, source, ruul_paiement_id, detail)
  select rp.poster_id, 'ruul:' || rp.id, rp.montant + rp.bonus, 'USD', rp.semaine, 'reste_ruul', rp.id,
         jsonb_build_object('raison_report', rp.raison_report)
    from public.ruul_paiements rp
    join public.profiles pr on pr.id = rp.poster_id
   where pr.canal_paie = 'mellow' and rp.statut = 'reporte' and rp.paye_at is null and rp.montant + rp.bonus > 0
     and rp.verif_raison is null
     and not exists (select 1 from public.paie_semaines ps where ps.poster_id = rp.poster_id and ps.semaine = rp.semaine and ps.paye_at is not null)
     and (coalesce(rp.montant, 0) = 0
          or not exists (select 1 from public.mellow_taches m where m.poster_id = rp.poster_id and m.semaine = rp.semaine
                          and m.source = 'semaine' and m.statut <> 'annulee'))
  on conflict (cle) do nothing;

  -- 3. Les bonus pas encore payés (Ruul ou Mellow) d'un posteur Mellow, pas déjà sur une ligne Ruul ou Mellow.
  insert into public.mellow_taches (poster_id, cle, montant, devise, semaine, source, bonus_ids, a_verifier)
  select b.poster_id, 'bonus:' || b.id, b.montant, 'USD', p_semaine, 'bonus', array[b.id],
         null::text[]
    from public.bonus b
    join public.profiles pr on pr.id = b.poster_id
   where pr.canal_paie = 'mellow' and b.canal_paie in ('ruul', 'mellow') and b.statut in ('a_valider', 'a_payer') and b.montant > 0
     and b.paye_at is null
     and not exists (select 1 from public.ruul_paiements x where b.id = any(x.bonus_ids) and x.statut <> 'annule')
     and not exists (select 1 from public.mellow_taches m where b.id = any(m.bonus_ids) and m.statut <> 'annulee'
                      and m.cle <> 'bonus:' || b.id)
  on conflict (cle) do nothing;

  return jsonb_build_object('ok', true, 'semaine', p_semaine, 'annulees', v_annulees,
    'lignes', (select count(*) from public.mellow_taches where statut = 'a_creer'),
    'posteurs', (select count(distinct poster_id) from public.mellow_taches where statut = 'a_creer'),
    'total', (select coalesce(sum(montant), 0) from public.mellow_taches where statut = 'a_creer'),
    'a_verifier', (select count(*) from public.mellow_taches where statut = 'a_creer'
                    and coalesce(array_length(a_verifier, 1), 0) > 0 and valide_at is null));
end $$;
revoke all on function public.mellow_lot_preparer(date) from public, anon;
grant execute on function public.mellow_lot_preparer(date) to authenticated, service_role;
