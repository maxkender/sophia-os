-- 0922 (2/12) : une semaine non validée fait passer le montant prévu sous le minimum : la période s'allonge du nombre
-- de semaines qu'il faut pour l'atteindre (date et montant du prochain paiement justes). Le lot (ruul_rythme_appliquer)
-- tenait déjà un posteur sous le minimum ; seule la date affichée et annoncée change.
insert into public.fonctions_sauvegarde (nom, migration, def, at)
select 'ruul_rythme_posteur', '0922', pg_get_functiondef('public.ruul_rythme_posteur(uuid, date)'::regprocedure), now();

create or replace function public.ruul_rythme_posteur(p_poster uuid, p_lundi date default null)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $$
declare
  v_lundi date := coalesce(p_lundi, public.lundi_paris());
  v_tarif numeric := public.posteur_tarif_semaine(p_poster);
  v_comptes int := greatest(1, (select count(*) from public.comptes c where c.poster_id = p_poster and c.is_active)::int);
  v_min numeric := public.ruul_minimum_usd();
  v_gain numeric;
  v_rythme int;
  v_dernier date;
  v_debut date;
  v_derniere date;
  v_base date;
  v_cumul numeric;
  v_bonus numeric;
  v_restantes int;
  v_prevu numeric;
  v_semaines jsonb;
  v_cohorte date;
begin
  v_gain := v_tarif * v_comptes;
  v_rythme := public.ruul_rythme_semaines(v_gain);
  if v_rythme is null then return null; end if;
  select pr.cohorte_lundi into v_cohorte from public.profiles pr where pr.id = p_poster;
  select max(rp.semaine) into v_dernier from public.ruul_paiements rp where rp.poster_id = p_poster and rp.statut = 'paye';
  v_debut := coalesce(v_dernier + 7,
                      (select min(rp.semaine) from public.ruul_paiements rp where rp.poster_id = p_poster and rp.statut in ('reporte', 'a_payer')),
                      v_cohorte, v_lundi);
  v_base := v_debut + 7 * (v_rythme - 1);
  v_derniere := greatest(v_base, least(v_lundi, v_debut + 7 * 52));
  select coalesce(sum(rp.montant) filter (where rp.montant > 0), 0), coalesce(sum(rp.bonus), 0)
    into v_cumul, v_bonus
    from public.ruul_paiements rp
   where rp.poster_id = p_poster and rp.statut in ('reporte', 'a_payer') and rp.semaine <= v_derniere;
  v_restantes := greatest(0, ((v_derniere - greatest(v_lundi, v_debut)) / 7) + 1);
  v_prevu := v_cumul + v_bonus + v_gain * v_restantes;
  -- 0922 : sous le minimum (semaine non validée) : la période s'allonge jusqu'à l'atteindre.
  if v_prevu < v_min then
    v_derniere := v_derniere + 7 * ceil((v_min - v_prevu) / v_gain)::int;
    v_restantes := greatest(0, ((v_derniere - greatest(v_lundi, v_debut)) / 7) + 1);
    v_prevu := v_cumul + v_bonus + v_gain * v_restantes;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
           'semaine', s.semaine, 'fin', s.semaine + 6,
           'etat', case when s.semaine > v_lundi then 'a_venir'
                        when s.semaine = v_lundi then 'en_cours'
                        when coalesce(rp.montant, 0) > 0 then 'validee'
                        else 'non_validee' end,
           'montant', case when s.semaine < v_lundi then coalesce(rp.montant, 0) end,
           'comptes', (select coalesce(jsonb_agg(jsonb_build_object(
                         'handle', c.handle_tiktok,
                         'faits', (select count(*) from public.passages pa where pa.compte_id = c.id and not coalesce(pa.est_rappel, false)
                                     and pa.statut::text <> 'brouillon' and pa.publie_url is not null
                                     and pa.date_publication_prevue::date between s.semaine and s.semaine + 6),
                         'objectif', (select count(*) from public.passages pa where pa.compte_id = c.id and not coalesce(pa.est_rappel, false)
                                        and pa.statut::text <> 'brouillon'
                                        and pa.date_publication_prevue::date between s.semaine and s.semaine + 6))
                         order by c.created_at), '[]'::jsonb)
                       from public.comptes c where c.poster_id = p_poster and c.is_active and s.semaine <= v_lundi))
         order by s.semaine), '[]'::jsonb)
    into v_semaines
    from (select generate_series(v_debut, v_derniere, interval '7 days')::date as semaine) s
    left join public.ruul_paiements rp on rp.poster_id = p_poster and rp.semaine = s.semaine;
  return jsonb_build_object(
    'minimum_eur', coalesce((select (valeur->>'eur')::numeric from public.reglages where cle = 'ruul_minimum_paiement'), 50),
    'minimum_usd', v_min,
    'tarif', v_tarif, 'comptes', v_comptes, 'gain_semaine', v_gain, 'rythme', v_rythme,
    'periode_debut', v_debut, 'periode_fin', v_derniere + 6, 'derniere_semaine_base', v_base,
    'prochain_paiement', v_derniere + 7,
    'cumul_valide', v_cumul, 'bonus_en_attente', v_bonus,
    'montant_prevu', v_prevu,
    'semaines', v_semaines);
end;
$$;
revoke all on function public.ruul_rythme_posteur(uuid, date) from public, anon, authenticated;
