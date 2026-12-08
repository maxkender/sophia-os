-- 1011 — Rentabilité du vendredi : les vues par post (passages), pas compte_metrics (Max, 08/12).
--
-- 1010 lisait compte_metrics comme un cumul de vues ; ce n'est pas un cumul (c'est la somme des vues des 12 à 30
-- derniers posts relevés, qui monte et descend) : les « vues gagnées » et le RPM du 08/12 étaient faux. Corrigé ici,
-- avant toute utilisation (le code qui lit le réglage n'était pas encore en ligne) :
--   1. vendredi_entrees : metriques = {vues, posts, max} des posts avec lien des 28 jours qui finissent le mercredi
--      (vues au dernier relevé, 99 % des posts relevés). Rien d'autre ne change.
--   2. Le réglage vendredi_rentabilite créé par 1010 (pas encore lu) : RPM recalculé = revenu RevenueCat Sophia
--      (proceeds du 08/11 au 05/12) ÷ vues des posts Sophia publiés du 08/11 au 05/12, par langue (es et es-419
--      ensemble, sr et hr ensemble) ; défaut 0,96 $ (toute la flotte) ; « sous le seuil » = sous 100 % (Max :
--      « s'il est en dessous du seuil ») ; au moins 8 posts avec lien sur les 28 jours.

create or replace function public.vendredi_entrees(p_lundi date)
 returns setof jsonb
 language plpgsql
 stable security definer
 set search_path to 'public'
as $function$
declare
  v_auj date := (now() at time zone 'Europe/Paris')::date;
  v_ven date := p_lundi + 4;
begin
  if coalesce(auth.role(), '') <> 'service_role' and not public.is_admin() then
    raise exception 'vendredi_entrees : réservé à l''admin';
  end if;
  if extract(isodow from p_lundi) <> 1 then raise exception 'vendredi_entrees : un lundi attendu'; end if;
  return query
  with
  base as (
    select c.id, c.poster_id, c.handle_tiktok, c.pays, c.langue, pr.manager_id as hm_id,
           coalesce(pr.canal_paie, 'upwork') as canal, nullif(pr.upwork_contract_id, '') as contrat,
           nullif(concat_ws(' ', pr.prenom, pr.nom), '') as nom, pr.cohorte_lundi,
           c.application_id, coalesce(c.premiers_posts_le, c.demarre_le, c.created_at::date) as debut
      from public.comptes c
      join public.profiles pr on pr.id = c.poster_id
     where c.is_active and coalesce(pr.is_active, true)
       and c.type_compte = 'perso'
       and not coalesce(c.ugcv, false)
       and not coalesce(c.videos_uniquement, false)
       and not coalesce(c.non_renouveler, false)
       and not exists (select 1 from public.hub_posteurs h where h.profile_id = c.poster_id and h.exclu_suivi)
       -- Jamais un compte de test.
       and not exists (select 1 from public.contrats_test t where t.retire_at is null
                         and (t.poster_id = c.poster_id or t.contrat_id = pr.upwork_contract_id))
  ),
  pa as (
    select x.compte_id, x.date_publication_prevue as jour, x.vues,
           (x.publie_url is not null or x.credite_raison is not null) as fait,
           x.credite_raison is not null as credite,
           x.publie_url is not null as lien,
           (x.publie_url is not null and x.vues is not null and x.stats_maj_at is not null
             and x.stats_maj_at - coalesce(x.tiktok_publie_at, x.publie_at) >= interval '48 hours') as mesure
      from public.passages x
      join base b on b.id = x.compte_id
     where not coalesce(x.est_rappel, false) and x.statut <> 'brouillon' and x.date_publication_prevue <= v_ven
  ),
  -- Référence du « ventre mou » : la médiane des posts relevés des 28 jours, par pays (repli : la flotte).
  m28 as (
    select pa.compte_id, pa.vues, b.pays from pa join base b on b.id = pa.compte_id
     where pa.mesure and pa.jour between v_ven - 27 and v_ven
  ),
  ref_pays as (
    select m.pays, percentile_cont(0.5) within group (order by m.vues) as med, count(distinct m.compte_id) as n
      from m28 m group by m.pays
  ),
  ref_flotte as (select percentile_cont(0.5) within group (order by m.vues) as med from m28 m),
  -- Le moteur du samedi (anciens, absent, première semaine) : ses Kills, gardés tels quels.
  ck as (
    select k.compte_id, k.regle, k.action
      from public.ckd_calculer('samedi', p_lundi + 5) k
     where k.action = 'ne_pas_renouveler'
  ),
  agg as (
    select b.id,
           min(pa.jour) as j0,
           count(*) filter (where pa.jour between p_lundi and v_ven) as prevus,
           count(*) filter (where pa.jour between p_lundi and v_ven and pa.jour < v_auj) as echus,
           count(*) filter (where pa.jour between p_lundi and v_ven and pa.fait) as faits,
           count(*) filter (where pa.jour between p_lundi and v_ven and pa.credite) as credites,
           count(distinct date_trunc('week', pa.jour)) filter (where pa.fait and pa.jour < p_lundi) as semaines_postees,
           percentile_cont(0.5) within group (order by pa.vues) filter (where pa.mesure and pa.jour between v_ven - 27 and v_ven) as med28,
           count(*) filter (where pa.mesure and pa.jour between v_ven - 27 and v_ven) as n28,
           max(pa.vues) filter (where pa.mesure and pa.jour between v_ven - 27 and v_ven) as max28,
           -- 1011 : les posts (avec lien) des 28 jours qui finissent le mercredi, pour la rentabilité.
           sum(pa.vues) filter (where pa.lien and pa.jour between v_ven - 29 and v_ven - 2) as vues_fen,
           count(*) filter (where pa.lien and pa.jour between v_ven - 29 and v_ven - 2) as posts_fen,
           max(pa.vues) filter (where pa.lien and pa.jour between v_ven - 29 and v_ven - 2) as max_fen
      from base b left join pa on pa.compte_id = b.id
     group by b.id
  )
  select jsonb_build_object(
           'compte_id', b.id, 'poster_id', b.poster_id, 'handle', b.handle_tiktok, 'nom', b.nom,
           'pays', b.pays, 'langue', b.langue, 'canal', b.canal, 'contrat', b.contrat, 'hm_id', b.hm_id,
           'cohorte_lundi', b.cohorte_lundi, 'j0', a.j0,
           'prevus_semaine', a.prevus, 'echus_semaine', a.echus, 'faits_semaine', a.faits, 'credites_semaine', a.credites,
           -- Les 8 derniers posts relevés à 48 h ou plus, du plus récent au plus ancien.
           'derniers', coalesce((
             select jsonb_agg(jsonb_build_object('jour', d.jour, 'vues', d.vues) order by d.jour desc)
               from (select pa.jour, pa.vues from pa where pa.compte_id = b.id and pa.mesure
                      order by pa.jour desc limit 8) d), '[]'::jsonb),
           'med28', round(a.med28::numeric), 'n28', a.n28, 'max28', a.max28,
           'med_ref', round(coalesce(case when rp.n >= 5 then rp.med end, rf.med)::numeric),
           'semaines_postees', a.semaines_postees,
           'semaines_payees', (select count(*) from public.paie_semaines ps
                                where ps.poster_id = b.poster_id and ps.paye_at is not null and ps.semaine < p_lundi),
           'recreations', (select count(*) from public.ckd_recreations x where x.poster_id = b.poster_id),
           'contestations', (select count(*) from public.contestations ct where ct.poster_id = b.poster_id),
           'contestations_ouvertes', (select count(*) from public.contestations ct where ct.poster_id = b.poster_id and ct.statut = 'ouverte'),
           'support_ouvert', exists (select 1 from public.support_demandes d where d.poster_id = b.poster_id and d.statut = 'ouvert'),
           'jours_excuses', (select count(*) from generate_series(p_lundi, v_ven, interval '1 day') g
                              where public.posteur_jour_excuse(b.poster_id, g::date) is not null),
           'pause_en_cours', exists (select 1 from public.posteur_pauses pp where pp.poster_id = b.poster_id
                                       and pp.debut <= now() and coalesce(pp.jusqu_au, now() + interval '1 day') > now()),
           'jours_credites', (select count(*) from public.jours_credites jc where jc.poster_id = b.poster_id
                               and jc.jour between p_lundi and v_ven),
           'autres_comptes', (select count(*) from public.comptes c2 where c2.poster_id = b.poster_id and c2.id <> b.id),
           'regle_ckd', (select jsonb_build_object('regle', k.regle, 'action', k.action) from ck k where k.compte_id = b.id
                          order by case k.regle when 'anciens' then 1 when 'absent' then 2 else 3 end limit 1),
           -- 1010 : la rentabilité.
           'application_id', b.application_id,
           'debut', b.debut,
           'tarif', (select zp.tarif from public.zones_paie_pays z join public.zones_paie zp on zp.zone = z.zone
                      where z.pays = upper(b.pays) and z.retire_at is null),
           'seuil_viral', coalesce(
              (select m.seuil_vues from public.comment_master_pays m where m.langue = b.langue and m.pays = upper(b.pays)),
              (select min(m.seuil_vues) from public.comment_master_pays m where m.langue = b.langue)),
           -- 1011 : vues (au dernier relevé) des posts avec lien des 28 jours qui finissent le mercredi
           -- (compte_metrics n'est pas un cumul : c'est la somme des 12 à 30 derniers posts).
           'metriques', jsonb_build_object('vues', coalesce(a.vues_fen, 0), 'posts', a.posts_fen, 'max', a.max_fen)
         )
    from base b
    join agg a on a.id = b.id
    left join ref_pays rp on rp.pays = b.pays
    cross join ref_flotte rf;
end;
$function$;

update public.reglages
   set valeur = jsonb_build_object(
         'actif', true,
         'application_id', '00000000-0000-4000-8000-000000000001',
         'part', 1,
         'age_min_jours', 21,
         'posts_min', 8,
         'rpm_defaut', 0.96,
         'seuil_viral_defaut', 5000,
         'calcule_le', '2026-12-08',
         'source', 'RevenueCat Sophia, proceeds du 08/11 au 05/12, ÷ vues (passages) des posts Sophia publiés du 08/11 au 05/12, par langue ; es+es-419 et sr+hr ensemble ; défaut : toute la flotte',
         'rpm', jsonb_build_object(
           'tr', 0.86, 'hu', 0.67, 'es', 0.69, 'es-419', 0.69, 'it', 1.08, 'el', 0.49, 'sr', 0.54, 'hr', 0.54,
           'de', 1.89, 'en', 0.86, 'pl', 1.07, 'ro', 0.33, 'ar', 0.33, 'nl', 1.13, 'fi', 0.79, 'he', 2.51,
           'pt-BR', 1.00, 'fr', 2.66, 'lt', 1.07, 'sv', 0.88, 'no', 1.20, 'bg', 0.69, 'cs', 1.02, 'ru', 1.28,
           'ja', 3.06, 'sl', 1.33, 'lv', 0.21, 'et', 0.56, 'sk', 1.67)),
       updated_at = now()
 where cle = 'vendredi_rentabilite' and valeur->>'calcule_le' = '2026-12-08';
