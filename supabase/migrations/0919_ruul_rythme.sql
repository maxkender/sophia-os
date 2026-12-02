-- 0919 (2/12, Max) : le rythme de paiement des posteurs Ruul. Ruul impose un minimum de 50 € par paiement : chaque
-- posteur Ruul est payé toutes les N semaines, N = semaines nécessaires pour que (forfait de son pays × comptes actifs)
-- atteigne le minimum. Seuls les posts comptent dans le calcul (bonus et parrainages partent avec le paiement suivant).
-- Les semaines non validées ne sont pas payées (comme avant). Upwork ne change pas.
--
--  - reglages.ruul_minimum_paiement {"eur": 50, "usd": 56} : le seuil en $ (nos montants sont en $). 50 € ≈ 54 $ au taux
--    du devis Ruul du 30/11 (853 $ nets = 788 €) ; 56 $ garde une marge si le taux bouge. Réglable.
--  - ruul_rythme_posteur(poster, lundi) : la période en cours du posteur (début = semaine après son dernier paiement
--    Ruul, sinon sa 1re semaine), sa fin, la date et le montant du prochain paiement, et chaque semaine (validée, non
--    validée, en cours, à venir ; posts faits / objectif par compte). Recalculé à chaque lecture : un compte ajouté ou
--    perdu change le rythme tout de suite.
--  - ruul_rythme_appliquer(lot) : appelée à la fin de ruul_lot_preparer. Un posteur part dans le lot seulement si sa
--    période est finie ET que ses semaines validées (+ bonus) atteignent le minimum ; sinon ses lignes restent
--    « reporte » (raison « rythme Ruul : … »), sans demander l'OK de Max (ce n'est pas un rattrapage).
--  - mon_rythme_ruul() (dashboard), ruul_rythme_estime(comptes) (onboarding), ruul_rythme_tableau() (admin).
-- Ajouts seulement : une colonne, un réglage, des fonctions neuves ; ruul_lot_preparer reçoit un appel en fin de
-- fonction (son ancienne définition est gardée dans fonctions_sauvegarde).

insert into public.reglages (cle, valeur) values ('ruul_minimum_paiement', '{"eur": 50, "usd": 56}'::jsonb)
on conflict (cle) do nothing;

alter table public.ruul_paiements add column if not exists rythme_tenu_at timestamptz;

create or replace function public.ruul_minimum_usd()
returns numeric language sql stable security definer set search_path to 'public' as $$
  select coalesce((select (valeur->>'usd')::numeric from public.reglages where cle = 'ruul_minimum_paiement'), 56);
$$;

create or replace function public.ruul_rythme_semaines(p_gain numeric)
returns integer language sql stable as $$
  select case when coalesce(p_gain, 0) <= 0 then null
              else greatest(1, ceil(public.ruul_minimum_usd() / p_gain)::int) end;
$$;

create or replace function public.lundi_paris(p_at timestamptz default now())
returns date language sql stable as $$
  select date_trunc('week', (p_at at time zone 'Europe/Paris'))::date;
$$;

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
  v_gain numeric;
  v_rythme int;
  v_dernier date;
  v_debut date;
  v_derniere date;
  v_base date;
  v_cumul numeric;
  v_bonus numeric;
  v_restantes int;
  v_semaines jsonb;
  v_cohorte date;
begin
  v_gain := v_tarif * v_comptes;
  v_rythme := public.ruul_rythme_semaines(v_gain);
  if v_rythme is null then return null; end if;
  select pr.cohorte_lundi into v_cohorte from public.profiles pr where pr.id = p_poster;
  select max(rp.semaine) into v_dernier from public.ruul_paiements rp where rp.poster_id = p_poster and rp.statut = 'paye';
  -- Début de la période : la semaine après le dernier paiement Ruul ; jamais payé : sa 1re semaine non payée, sinon sa cohorte.
  v_debut := coalesce(v_dernier + 7,
                      (select min(rp.semaine) from public.ruul_paiements rp where rp.poster_id = p_poster and rp.statut in ('reporte', 'a_payer')),
                      v_cohorte, v_lundi);
  -- Dernière semaine de la période (v_base) ; une période déjà finie mais pas payée (minimum pas atteint, Ruul pas prêt)
  -- s'allonge jusqu'à la semaine en cours pour l'affichage (prochain paiement : lundi prochain).
  v_base := v_debut + 7 * (v_rythme - 1);
  v_derniere := greatest(v_base, least(v_lundi, v_debut + 7 * 52));
  select coalesce(sum(rp.montant) filter (where rp.montant > 0), 0), coalesce(sum(rp.bonus), 0)
    into v_cumul, v_bonus
    from public.ruul_paiements rp
   where rp.poster_id = p_poster and rp.statut in ('reporte', 'a_payer') and rp.semaine <= v_derniere;
  v_restantes := greatest(0, ((v_derniere - greatest(v_lundi, v_debut)) / 7) + 1);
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
    'minimum_usd', public.ruul_minimum_usd(),
    'tarif', v_tarif, 'comptes', v_comptes, 'gain_semaine', v_gain, 'rythme', v_rythme,
    'periode_debut', v_debut, 'periode_fin', v_derniere + 6, 'derniere_semaine_base', v_base,
    'prochain_paiement', v_derniere + 7,
    'cumul_valide', v_cumul, 'bonus_en_attente', v_bonus,
    'montant_prevu', v_cumul + v_bonus + v_gain * v_restantes,
    'semaines', v_semaines);
end;
$$;
revoke all on function public.ruul_rythme_posteur(uuid, date) from public, anon, authenticated;

-- Le dashboard du posteur connecté (null s'il n'est pas payé par Ruul).
create or replace function public.mon_rythme_ruul()
returns jsonb language sql stable security definer set search_path to 'public' as $$
  select case when pr.canal_paie = 'ruul' then public.ruul_rythme_posteur(pr.id) end
    from public.profiles pr where pr.id = auth.uid();
$$;
revoke all on function public.mon_rythme_ruul() from public, anon;
grant execute on function public.mon_rythme_ruul() to authenticated;

-- Onboarding : le rythme avec N comptes et la date estimée du 1er paiement, pour le posteur connecté.
create or replace function public.ruul_rythme_estime(p_comptes integer default 1)
returns jsonb language sql stable security definer set search_path to 'public' as $$
  with x as (
    select public.posteur_tarif_semaine(pr.id) * greatest(1, coalesce(p_comptes, 1)) as gain,
           greatest(coalesce(pr.cohorte_lundi, public.lundi_paris() + 7), public.lundi_paris()) as debut
      from public.profiles pr where pr.id = auth.uid())
  select case when x.gain > 0 then jsonb_build_object(
           'minimum_eur', coalesce((select (valeur->>'eur')::numeric from public.reglages where cle = 'ruul_minimum_paiement'), 50),
           'gain_semaine', x.gain, 'rythme', public.ruul_rythme_semaines(x.gain),
           'premier_paiement_estime', x.debut + 7 * public.ruul_rythme_semaines(x.gain)) end
    from x;
$$;
revoke all on function public.ruul_rythme_estime(integer) from public, anon;
grant execute on function public.ruul_rythme_estime(integer) to authenticated;

-- Admin (et l'annonce) : posteur par posteur.
create or replace function public.ruul_rythme_tableau()
returns table (poster_id uuid, nom text, pays text, langue text, ruul_onboarding text, comptes int, tarif numeric, gain_semaine numeric,
               rythme int, periode_debut date, prochain_paiement date, montant_prevu numeric, cumul_valide numeric)
language sql stable security definer set search_path to 'public' as $$
  select pr.id, btrim(concat_ws(' ', pr.prenom, pr.nom)), public.paie_pays_posteur(pr.id), public.email_langue_poster(pr.id), pr.ruul_onboarding,
         (r->>'comptes')::int, (r->>'tarif')::numeric, (r->>'gain_semaine')::numeric, (r->>'rythme')::int,
         (r->>'periode_debut')::date, (r->>'prochain_paiement')::date, (r->>'montant_prevu')::numeric, (r->>'cumul_valide')::numeric
    from public.profiles pr
    cross join lateral (select public.ruul_rythme_posteur(pr.id) as r) x
   where (public.is_admin() or coalesce(auth.role(), '') in ('', 'service_role'))
     and pr.is_active and pr.canal_paie = 'ruul'
     and exists (select 1 from public.user_roles ur where ur.user_id = pr.id and ur.role = 'poster')
     and r is not null
   order by 11, 2;
$$;
revoke all on function public.ruul_rythme_tableau() from public, anon;
grant execute on function public.ruul_rythme_tableau() to authenticated;

-- Fin de ruul_lot_preparer : tenir les posteurs dont la période n'est pas finie ou sous le minimum.
create or replace function public.ruul_rythme_appliquer(p_lot uuid, p_semaine date)
returns integer
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  p record;
  r jsonb;
  v_total numeric;
  v_min numeric := public.ruul_minimum_usd();
  v_tenus int := 0;
begin
  for p in select distinct rp.poster_id from public.ruul_paiements rp where rp.lot_id = p_lot and rp.statut = 'a_payer' loop
    -- La période vue depuis le lundi de préparation (le lot paie la semaine qui vient de finir).
    r := public.ruul_rythme_posteur(p.poster_id, p_semaine + 7);
    select coalesce(sum(rp.montant + rp.bonus), 0) into v_total
      from public.ruul_paiements rp where rp.lot_id = p_lot and rp.statut = 'a_payer' and rp.poster_id = p.poster_id;
    -- Payable : la période (sans allongement) finit au plus tard avec la semaine du lot, et le minimum est atteint.
    if r is not null and ((r->>'derniere_semaine_base')::date > p_semaine or v_total < v_min) then
      update public.ruul_paiements rp
         set statut = 'reporte', lot_id = null, rythme_tenu_at = now(), maj_at = now(),
             raison_report = case when (r->>'derniere_semaine_base')::date > p_semaine
                                  then 'rythme Ruul : paiement prévu le ' || to_char((r->>'derniere_semaine_base')::date + 7, 'DD/MM')
                                  else 'rythme Ruul : ' || v_total || ' $ < minimum Ruul (' || v_min || ' $), reporté' end
       where rp.lot_id = p_lot and rp.statut = 'a_payer' and rp.poster_id = p.poster_id;
      v_tenus := v_tenus + 1;
    else
      -- Une semaine tenue par le rythme n'est pas un rattrapage : pas d'OK de Max pour ça.
      update public.ruul_paiements rp
         set rattrapage = false,
             a_verifier = array(select v from unnest(rp.a_verifier) v where v not like 'rattrapage%')
       where rp.lot_id = p_lot and rp.statut = 'a_payer' and rp.poster_id = p.poster_id and rp.rythme_tenu_at is not null;
    end if;
  end loop;
  update public.ruul_lots l
     set total = coalesce((select sum(montant + bonus) from public.ruul_paiements where lot_id = l.id and statut = 'a_payer'), 0),
         nb = (select count(distinct poster_id) from public.ruul_paiements where lot_id = l.id and statut = 'a_payer')
   where l.id = p_lot;
  return v_tenus;
end;
$$;
revoke all on function public.ruul_rythme_appliquer(uuid, date) from public, anon, authenticated;

-- Branchement dans ruul_lot_preparer (définition de prod gardée d'abord), juste après le dernier ajustement du lot.
insert into public.fonctions_sauvegarde (nom, migration, def, at)
select 'ruul_lot_preparer', '0919', pg_get_functiondef('public.ruul_lot_preparer(date)'::regprocedure), now();
do $$
declare
  v_def text := pg_get_functiondef('public.ruul_lot_preparer(date)'::regprocedure);
  v_marque text := 'perform public.ruul_lot_ajuster(v_lot.id, v_semaine, ''fin''); /* 0809 */';
begin
  if position('ruul_rythme_appliquer' in v_def) > 0 then return; end if;
  if position(v_marque in v_def) = 0 then raise exception '0919 : repère introuvable dans ruul_lot_preparer'; end if;
  execute replace(v_def, v_marque, v_marque || E'\n  perform public.ruul_rythme_appliquer(v_lot.id, v_semaine); /* 0919 : rythme Ruul (minimum 50 €) */');
end $$;
