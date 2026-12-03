-- 03/12 : la page admin Mellow et la protection contre le double paiement.
--
-- 1. mellow_tache_valider(p_id) : Max valide une ligne « à vérifier » (valide_at, valide_par) ; une ligne bonus
--    valide aussi ses bonus encore « a_valider » (a_payer, valide_at, valide_par), comme Bonus › Valider.
-- 2. Quand une ligne mellow_taches passe « payee », sa source est notée payée, comme le fait Ruul (0739) :
--      bonus           : statut 'paye', paye_at, raison 'payé via Mellow', canal_paie 'mellow' (bonus_ids) ;
--      ruul_paiements  : statut 'paye', paye_at, maj_at (ruul_paiement_id), et les bonus de cette ligne Ruul ;
--      semaine         : la ligne mellow_taches payée EST la trace (Ruul n'écrit pas paie_semaines.paye_at, qui
--                        reste la paie Upwork) ; paie_semaines_une_paie refuse désormais aussi une paie Upwork
--                        d'une semaine déjà payée via Mellow.
-- 3. mellow_lot_preparer saute les sources déjà payées (ou déjà dans un autre lot) et annule les lignes
--    « a_creer » dont la source a été payée ailleurs depuis.
-- Rien ici ne paie : le paiement reste l'action mellow « payer » avec executer:true, après l'OK de Max.

-- 1. Valider une ligne à vérifier.
create or replace function public.mellow_tache_valider(p_id uuid)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare
  t public.mellow_taches;
begin
  if not public.is_admin() then raise exception 'réservé à l''admin'; end if;
  update public.mellow_taches
     set valide_at = now(), valide_par = auth.uid()
   where id = p_id and statut in ('a_creer', 'creee') and valide_at is null
  returning * into t;
  if t.id is null then return jsonb_build_object('ok', false, 'error', 'ligne introuvable, déjà validée ou déjà partie'); end if;
  if t.bonus_ids is not null then
    update public.bonus b set statut = 'a_payer', valide_at = now(), valide_par = auth.uid()
     where b.id = any(t.bonus_ids) and b.statut = 'a_valider';
  end if;
  return jsonb_build_object('ok', true, 'id', t.id, 'valide_at', t.valide_at);
end $$;
revoke all on function public.mellow_tache_valider(uuid) from public, anon;
grant execute on function public.mellow_tache_valider(uuid) to authenticated, service_role;

-- 2. Ligne payée → source payée.
create or replace function public.mellow_tache_payee_tg()
returns trigger language plpgsql security definer set search_path to 'public' as $$
declare
  v_le timestamptz := coalesce(new.payee_at, now());
  v_bonus uuid[] := coalesce(new.bonus_ids, '{}'::uuid[]);
begin
  if new.statut <> 'payee' or old.statut = 'payee' then return new; end if;
  if new.ruul_paiement_id is not null then
    update public.ruul_paiements rp
       set statut = 'paye', paye_at = coalesce(rp.paye_at, v_le), maj_at = now()
     where rp.id = new.ruul_paiement_id and rp.statut <> 'paye';
    v_bonus := v_bonus || coalesce((select rp.bonus_ids from public.ruul_paiements rp where rp.id = new.ruul_paiement_id), '{}'::uuid[]);
  end if;
  if cardinality(v_bonus) > 0 then
    update public.bonus b
       set statut = 'paye', paye_at = v_le, raison = 'payé via Mellow', canal_paie = 'mellow'
     where b.id = any(v_bonus) and b.statut in ('a_valider', 'a_payer');
  end if;
  return new;
end $$;
drop trigger if exists mellow_taches_payee on public.mellow_taches;
create trigger mellow_taches_payee after update of statut on public.mellow_taches
  for each row when (new.statut = 'payee' and old.statut is distinct from 'payee')
  execute function public.mellow_tache_payee_tg();

-- Une semaine payée via Ruul OU via Mellow ne se paie pas une deuxième fois sur Upwork.
create or replace function public.paie_semaines_une_paie()
returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if new.paye_at is not null and old.paye_at is null
     and exists (select 1 from public.ruul_paiements rp where rp.poster_id = new.poster_id and rp.semaine = new.semaine and rp.statut = 'paye') then
    raise exception 'semaine déjà payée via Ruul pour ce posteur (une seule paie par semaine)';
  end if;
  if new.paye_at is not null and old.paye_at is null
     and exists (select 1 from public.mellow_taches m where m.poster_id = new.poster_id and m.semaine = new.semaine
                  and m.source in ('semaine', 'reste_ruul') and m.statut = 'payee') then
    raise exception 'semaine déjà payée via Mellow pour ce posteur (une seule paie par semaine)';
  end if;
  return new;
end $$;

-- 3. Le lot, sans ce qui est déjà payé ou déjà ailleurs.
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
        or exists (select 1 from public.ruul_paiements rp where rp.poster_id = t.poster_id and rp.semaine = t.semaine and rp.statut = 'paye')))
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
     and not exists (select 1 from public.ruul_paiements rp where rp.poster_id = v.poster_id and rp.semaine = p_semaine and rp.statut <> 'annule')
     -- Déjà payée ou partie via Mellow sous une autre clé (reste Ruul de la même semaine).
     and not exists (select 1 from public.mellow_taches m where m.poster_id = v.poster_id and m.semaine = p_semaine
                      and m.source in ('semaine', 'reste_ruul') and m.statut <> 'annulee'
                      and m.cle <> 'semaine:' || p_semaine || ':' || v.poster_id)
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
     and not exists (select 1 from public.mellow_taches m where m.poster_id = rp.poster_id and m.semaine = rp.semaine
                      and m.source = 'semaine' and m.statut <> 'annulee')
  on conflict (cle) do nothing;

  -- 3. Les bonus pas encore payés (Ruul ou Mellow) d'un posteur Mellow, pas déjà sur une ligne Ruul ou Mellow.
  insert into public.mellow_taches (poster_id, cle, montant, devise, semaine, source, bonus_ids, a_verifier)
  select b.poster_id, 'bonus:' || b.id, b.montant, 'USD', p_semaine, 'bonus', array[b.id],
         case when b.statut = 'a_valider' then array['bonus à valider'] end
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
