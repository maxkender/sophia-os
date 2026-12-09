-- 1010 — Kill du vendredi : règle de rentabilité (Max, 08/12).
--
-- « en fonction des comptes […] trouve un système cohérent pour économiser de l'argent, avec le RPM […] calcule ça par
-- pays et fais une règle en fonction » ; « j'dois valider quand même les kills ».
--
-- Un compte de 3 semaines ou plus qui, sur 28 jours, rapporte moins de 25 % de ce qu'il coûte (vues par semaine × revenu
-- pour 1 000 vues de sa langue, contre le tarif de sa zone) et n'a fait aucun post au-dessus du seuil viral de son pays
-- est proposé au kill & pay, jamais exécuté sans la décision de Max (drapeau « rentabilite », comme les américains).
--
-- Ajouts seulement :
--   1. vendredi_entrees rend en plus : application_id, debut, tarif (zone), seuil_viral (comment_master_pays) et
--      metriques {gain, jours} (vues gagnées sur la fenêtre de 28 jours, compte_metrics). Rien d'autre ne change.
--   2. Le réglage vendredi_rentabilite (créé s'il n'existe pas) : RPM par langue pour Sophia, calculé le 08/12 sur
--      RevenueCat (proceeds du 08/11 au 05/12) ÷ vues gagnées par nos comptes Sophia de la langue, plafonné à 6 $
--      (au-dessus, l'argent vient d'ailleurs que nos comptes) ; marchés sous 300 000 vues : 3 $ par défaut.
--      Le serbe et le croate partagent leur marché (RS, HR, BA, ME).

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
           max(pa.vues) filter (where pa.mesure and pa.jour between v_ven - 27 and v_ven) as max28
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
           -- Vues gagnées entre le premier relevé de la fenêtre (samedi d'il y a 4 semaines) et le dernier avant samedi.
           'metriques', (
             select jsonb_build_object('gain', f.vues - d.vues,
                                       'jours', round((extract(epoch from f.collecte_at - d.collecte_at) / 86400)::numeric, 1))
               from (select cm.vues, cm.collecte_at from public.compte_metrics cm
                      where cm.compte_id = b.id and cm.collecte_at < (v_ven + 1)
                      order by cm.collecte_at desc limit 1) f
              cross join (select cm.vues, cm.collecte_at from public.compte_metrics cm
                           where cm.compte_id = b.id and cm.collecte_at >= (v_ven - 27) and cm.collecte_at < (v_ven + 1)
                           order by cm.collecte_at asc limit 1) d)
         )
    from base b
    join agg a on a.id = b.id
    left join ref_pays rp on rp.pays = b.pays
    cross join ref_flotte rf;
end;
$function$;

insert into public.reglages (cle, valeur)
values ('vendredi_rentabilite', jsonb_build_object(
  'actif', true,
  'application_id', '00000000-0000-4000-8000-000000000001',
  'part', 0.25,
  'age_min_jours', 21,
  'jours_min', 10,
  'rpm_defaut', 3,
  'seuil_viral_defaut', 5000,
  'calcule_le', '2026-12-08',
  'source', 'RevenueCat Sophia, proceeds du 08/11 au 05/12, ÷ vues gagnées par nos comptes Sophia de la langue (compte_metrics) ; plafond 6 $ ; moins de 300 000 vues : 3 $',
  'rpm', jsonb_build_object(
    'tr', 1.78, 'it', 2.98, 'hu', 2.52, 'el', 2.14, 'de', 6, 'fr', 6, 'pl', 6, 'es', 5.35, 'es-419', 6, 'pt-BR', 5.04,
    'en', 1.29, 'sr', 1.00, 'hr', 1.00, 'ro', 0.74, 'lv', 0.39, 'lt', 3.12, 'fi', 3.42, 'sv', 3.35, 'nl', 1.66,
    'cs', 3.29, 'sk', 3.25, 'bg', 2.87, 'he', 6, 'ja', 6, 'ar', 2.41,
    'sl', 3, 'no', 3, 'et', 3, 'ru', 3, 'da', 3)
))
on conflict (cle) do nothing;
