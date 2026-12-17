-- 1129 · Les comptes qui ne démarrent pas passent inactifs dès le mercredi soir (règles prêtes, ÉTEINTES).
--
-- ⏸ Préparée le 17/12 (Adrien : « prépare les deux règles et teste à blanc, sans rien désactiver »). PAS
-- appliquée : rien n'est désactivé, aucun cron. À appliquer seulement au go d'Adrien, et après avoir réglé le
-- point « samedi » plus bas.
--
-- Test à blanc du 17/12 vers 22 h 30 (les deux fonctions recréées en fonctions temporaires, p_appliquer false,
-- rien d'écrit) :
--   * A (assigne_sans_post) : 145 comptes, 145 posteurs (Mellow 116 dont 100 pas « prêts », Upwork 18, Ruul 11).
--     1er jour de posts : 14/12 pour 90, 07-08/12 pour 26, plus ancien pour 29. 7 ont un lundi de départ au
--     21/12 : exclus depuis (depart_pas_encore).
--   * B (jamais_demarre) : 785 comptes, 785 posteurs (Mellow 719 dont 699 pas « prêts », Upwork 64, Ruul 2).
--     Lundi de départ : 14/12 pour 376, 07/12 pour 355, 30/11 pour 46, plus ancien pour 8.
--   * 288 créneaux du plan du 18/12 sont sur ces comptes (presque tous ceux de A, à 2 posts par jour).
--   * Comptes actifs : 2 054 → 1 124. Dans les labels des pods : 1 025 → 623 (473 ont posté sur 7 jours).
--   * Exclus pour info : 6 comptes sans lundi de départ. Réactivation : rien à réactiver (table vide).
-- Second test, avec 1131 (17/12 vers 23 h, voir son en-tête) : A 138, B 785 au 16/12 ; 274 créneaux du plan du 17/12
-- sur ces comptes ; aucun posteur du Hub Ruul suivi à part parmi eux.
--
-- POURQUOI (Adrien, 17/12). Beaucoup de comptes ne publient pas. Ils prennent de la place au tirage, faussent
-- les stats et font paraître remplis des pods où une ou deux personnes postent vraiment. Les comptes démarrent
-- le lundi (888 des 1 044 premiers jours de posts depuis le 16/11 sont des lundis) ; s'ils n'ont toujours rien
-- publié le mercredi, on les passe INACTIFS (jamais supprimés), pour la semaine et pour les pods.
--   * Sur 6 cohortes (02/11 → 07/12, 710 comptes), 83 % publient le lundi ; après le mercredi, 9 seulement
--     s'y mettent (5 entre jeudi et dimanche, 4 la semaine d'après) ; 80 ne publient jamais.
--   * Du 10 au 16/12, 1 404 créneaux sont allés à 171 comptes qui n'avaient jamais publié.
--
-- LES DEUX RÈGLES (un compte actif, d'un posteur actif, compte perso, qui n'a JAMAIS rien publié) :
--   A. « assigne_sans_post » : il reçoit des posts depuis au moins trois jours (son 1er jour de posts, ou le 1er
--      après sa dernière réactivation, est au plus tard p_jour − 2 : lundi, mardi, mercredi pour un départ du
--      lundi) et n'en a publié aucun.
--   B. « jamais_demarre » : il n'a jamais reçu un seul post (warm-up jamais fini ou jamais commencé) alors que le
--      lundi de départ de son posteur (profiles.cohorte_lundi) est passé depuis au moins deux jours.
--      La règle suit cohorte_lundi et pas la date de création : un posteur reporté (Reporter des recrues rouges)
--      ou en attente (posteurs_attente, 1128) a un lundi de départ plus loin et n'est pas touché.
--   Ne sont jamais touchés : les posteurs en attente (posteurs_attente ouverte), les comptes « ne pas
--   renouveler » (déjà en sortie), les posteurs sans lundi de départ (cohorte_lundi vide), les posteurs suivis à
--   part sur le Hub Ruul (hub_posteurs.exclu_suivi : ni Check, Kill or Double ni la masterlist ne les voient,
--   leurs décisions passent par les cartes Ruul), les comptes UGC IA et vidéo seule.
--
-- CE QUE FAIT « INACTIF ». comptes.is_active = false, rien d'autre : ni le profil du posteur, ni son contrat,
-- ni sa paie, ni Slack. Le tirage et minuit ne prennent que les comptes actifs : dès le tirage suivant, le compte
-- ne reçoit plus de posts. Chaque passage est noté dans comptes_inactivations_auto (règle, jour, détail).
--
-- FANTÔME, PAS COUPÉ (vocabulaire d'Adrien, 17/12 : « inactif c'est genre un fantôme »). Un compte passé
-- inactif par ces règles est un FANTÔME : mis de côté, contrat ouvert, il peut revenir. Il en sort de deux
-- façons seulement, notées sur sa ligne de comptes_inactivations_auto :
--   * RÉACTIVÉ (reactive_at, reactive_raison) : la réactivation automatique ci-dessous, ou à la main ;
--   * COUPÉ (coupe_at) : le Kill du samedi (1131) a décidé « Kill » (comptes.non_renouveler) ; le compte suit
--     alors l'arrêt normal (ckd_arreter_comptes : contrat, Mellow / Ruul, Slack) et n'est plus jamais réactivé.
--
-- RÉACTIVATION (comptes_reactivation_auto), automatique, avec la raison notée :
--   * a_publie          : le compte a publié malgré tout (un lien collé sur un de ses posts déjà reçus) ;
--   * mellow_pret       : posteur Mellow dont le dossier n'était pas « prêt » et l'est devenu depuis
--                         (la piste du 14/12 : 82 des 95 non-démarrés sont Mellow, 16 seulement « prêts ») ;
--   * cohorte_reportee  : règle B, le lundi de départ du posteur a été reporté après le jour de l'inactivation ;
--   * attente_levee     : le posteur est sorti de la liste d'attente après l'inactivation.
--   Réactivé à la main (is_active remis à true) : la ligne se ferme d'elle-même au passage suivant
--   (raison a_la_main), et la règle A recompte trois jours à partir de là.
--
-- LE SAMEDI : 1131. Check, Kill or Double et la masterlist du samedi ne regardaient que les comptes actifs : un
-- fantôme n'y serait plus apparu (pas de Kill, donc pas d'arrêt, contrat ouvert). 1131 les y remet, à part, en
-- règle « fantome ». 1129 et 1131 s'appliquent ensemble.
--
-- Le réglage `comptes_inactivation_auto` : actif false. Rien ne tourne tant qu'il n'est pas allumé et qu'aucun
-- cron n'appelle comptes_inactivation_auto(true).
--
-- Retour arrière : update public.comptes set is_active = true
--                   where id in (select compte_id from public.comptes_inactivations_auto
--                                 where reactive_at is null and coupe_at is null);
--                  puis drop des deux fonctions, de la table et du réglage.

-- ---------------------------------------------------------------------------
-- 1. Le réglage (éteint)
-- ---------------------------------------------------------------------------
insert into public.reglages (cle, valeur)
values ('comptes_inactivation_auto',
        jsonb_build_object('actif', false, 'jours_sans_post', 2, 'jours_apres_lundi', 2, 'reactivation_mellow', true))
on conflict (cle) do nothing;

-- ---------------------------------------------------------------------------
-- 2. La trace
-- ---------------------------------------------------------------------------
create table if not exists public.comptes_inactivations_auto (
  id uuid primary key default gen_random_uuid(),
  compte_id uuid not null references public.comptes(id),
  poster_id uuid,
  regle text not null check (regle in ('assigne_sans_post', 'jamais_demarre')),
  jour date not null,
  detail jsonb not null default '{}'::jsonb,
  desactive_at timestamptz not null default now(),
  reactive_at timestamptz,
  reactive_raison text check (reactive_raison in ('a_publie', 'mellow_pret', 'cohorte_reportee', 'attente_levee', 'a_la_main')),
  -- coupé : le Kill du samedi a décidé « Kill » pour ce fantôme (1131) ; jamais réactivé ensuite
  coupe_at timestamptz,
  check (reactive_at is null or coupe_at is null)
);
-- un fantôme ouvert (ni réactivé ni coupé) au plus par compte
create unique index if not exists comptes_inactivations_auto_ouverte
  on public.comptes_inactivations_auto (compte_id) where reactive_at is null and coupe_at is null;
create index if not exists comptes_inactivations_auto_compte on public.comptes_inactivations_auto (compte_id);
alter table public.comptes_inactivations_auto enable row level security;
revoke all on public.comptes_inactivations_auto from anon, authenticated;
comment on table public.comptes_inactivations_auto is
  '1129 : les fantômes, comptes passés inactifs par la règle du mercredi (A assigne_sans_post, B jamais_demarre) ; ils en sortent réactivés (reactive_at) ou coupés au Kill du samedi (coupe_at, 1131).';

-- ---------------------------------------------------------------------------
-- 3. L'inactivation (à blanc par défaut)
-- ---------------------------------------------------------------------------
create or replace function public.comptes_inactivation_auto(p_appliquer boolean default false, p_jour date default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_jour date := coalesce(p_jour, (now() at time zone 'Europe/Paris')::date);
  v_rg jsonb;
  v_actif boolean;
  v_j_post int;
  v_j_lundi int;
  v_fermees int := 0;
  v_faits int := 0;
  v_res jsonb;
begin
  if coalesce(auth.role(), '') in ('anon', 'authenticated') and not public.is_admin() then
    raise exception 'comptes_inactivation_auto : réservé à l''admin';
  end if;
  select valeur into v_rg from public.reglages where cle = 'comptes_inactivation_auto';
  v_rg := coalesce(v_rg, '{}'::jsonb);
  v_actif := coalesce((v_rg->>'actif')::boolean, false);
  v_j_post := coalesce((v_rg->>'jours_sans_post')::int, 2);
  v_j_lundi := coalesce((v_rg->>'jours_apres_lundi')::int, 2);
  if p_appliquer and not v_actif then
    return jsonb_build_object('ignore', 'réglage comptes_inactivation_auto éteint');
  end if;

  if p_appliquer then
    -- Coupés au Kill du samedi (1131) : la ligne se ferme en « coupé ».
    update public.comptes_inactivations_auto i
       set coupe_at = coalesce(c.non_renouveler_at, now())
      from public.comptes c
     where c.id = i.compte_id and i.reactive_at is null and i.coupe_at is null and coalesce(c.non_renouveler, false);
    -- Réactivés à la main depuis leur inactivation : la ligne se ferme (a_la_main), la règle A repart de là.
    update public.comptes_inactivations_auto i
       set reactive_at = now(), reactive_raison = 'a_la_main'
      from public.comptes c
     where c.id = i.compte_id and i.reactive_at is null and i.coupe_at is null and c.is_active;
    get diagnostics v_fermees = row_count;
  end if;

  drop table if exists pg_temp.ci_base, pg_temp.ci_cand;

  create temp table ci_base on commit drop as
  select c.id as compte_id, c.poster_id, c.parts_applications, c.demarre_le,
         c.warmup_started_at, c.warmup_ends_at,
         pr.cohorte_lundi, pr.canal_paie,
         coalesce(c.non_renouveler, false) as non_renouveler,
         exists (select 1 from public.posteurs_attente a where a.poster_id = c.poster_id and a.leve_at is null) as en_attente,
         exists (select 1 from public.hub_posteurs h where h.profile_id = c.poster_id and h.exclu_suivi) as ruul_a_part,
         -- dernière réactivation : la fermeture la plus récente, ou l'ouverte si le compte a été remis à la main
         (select max(coalesce(i.reactive_at, case when c.is_active then now() end))
            from public.comptes_inactivations_auto i where i.compte_id = c.id) as reactive_at,
         -- vraiment publié (un jour de panne « compté comme fait », credite_raison, n'est pas une publication)
         exists (select 1 from public.passages p where p.compte_id = c.id
                  and (p.statut = 'publie' or p.publie_url is not null))
      or exists (select 1 from public.posts po where po.compte_id = c.id
                  and (po.statut::text = 'publie' or po.publie_url is not null)) as a_publie
    from public.comptes c
    join public.profiles pr on pr.id = c.poster_id
   where c.is_active
     and coalesce(pr.is_active, true)
     and c.type_compte = 'perso'
     and not coalesce(c.ugc_ai, false)
     and not coalesce(c.ugcv, false)
     and not coalesce(c.videos_uniquement, false);
  alter table ci_base add primary key (compte_id);

  create temp table ci_cand on commit drop as
  select b.*,
         (select min(p.date_publication_prevue) from public.passages p
           where p.compte_id = b.compte_id and not coalesce(p.est_rappel, false)
             and p.date_publication_prevue > coalesce((b.reactive_at at time zone 'Europe/Paris')::date, '-infinity'::date)) as premier_jour,
         exists (select 1 from public.passages p where p.compte_id = b.compte_id and not coalesce(p.est_rappel, false)) as a_eu_des_posts,
         null::text as regle, null::text as exclu
    from ci_base b
   where not b.a_publie;

  update ci_cand set regle = 'assigne_sans_post'
   where premier_jour is not null and premier_jour <= v_jour - v_j_post;
  update ci_cand set regle = 'jamais_demarre'
   where regle is null and not a_eu_des_posts
     and cohorte_lundi is not null and cohorte_lundi <= v_jour - v_j_lundi
     and (reactive_at is null or (reactive_at at time zone 'Europe/Paris')::date <= v_jour - 7);
  update ci_cand set exclu = case when en_attente then 'en_attente'
                                  when non_renouveler then 'ne_pas_renouveler'
                                  when ruul_a_part then 'ruul_suivi_a_part'
                                  -- départ du posteur reporté plus loin, mais le compte reçoit déjà des posts :
                                  -- cas à part, on ne touche pas (7 comptes au test du 17/12)
                                  when cohorte_lundi > v_jour then 'depart_pas_encore' end
   where regle is not null;
  update ci_cand set exclu = 'sans_lundi_de_depart'
   where regle is null and not a_eu_des_posts and cohorte_lundi is null;

  if p_appliquer then
    insert into public.comptes_inactivations_auto (compte_id, poster_id, regle, jour, detail)
    select k.compte_id, k.poster_id, k.regle, v_jour,
           jsonb_build_object('premier_jour', k.premier_jour, 'cohorte_lundi', k.cohorte_lundi, 'canal', k.canal_paie,
                              'mellow_pret', (select m.pret from public.mellow_posteurs m where m.poster_id = k.poster_id),
                              'warmup_commence', k.warmup_started_at is not null)
      from ci_cand k
     where k.regle is not null and k.exclu is null
    on conflict do nothing;
    update public.comptes c set is_active = false
      from ci_cand k
     where k.compte_id = c.id and k.regle is not null and k.exclu is null and c.is_active;
    get diagnostics v_faits = row_count;
  end if;

  select jsonb_build_object(
    'jour', v_jour,
    'applique', p_appliquer,
    'reglage_actif', v_actif,
    'desactives', v_faits,
    'fermees_a_la_main', v_fermees,
    'par_regle', (select jsonb_object_agg(regle, x) from (
        select k.regle, jsonb_build_object(
                 'comptes', count(*), 'posteurs', count(distinct k.poster_id),
                 'par_canal', (select jsonb_object_agg(coalesce(z.canal_paie, '?'), z.n) from (
                     select k2.canal_paie, count(*) n from ci_cand k2
                      where k2.regle = k.regle and k2.exclu is null group by 1) z),
                 'mellow_pas_pret', count(*) filter (where k.canal_paie = 'mellow' and not coalesce(
                     (select m.pret from public.mellow_posteurs m where m.poster_id = k.poster_id), false)),
                 'warmup_commence', count(*) filter (where k.warmup_started_at is not null),
                 'premier_jour', (select jsonb_object_agg(d, n) from (
                     select k3.premier_jour::text d, count(*) n from ci_cand k3
                      where k3.regle = k.regle and k3.exclu is null and k3.premier_jour is not null group by 1) k3),
                 'cohorte_lundi', (select jsonb_object_agg(d, n) from (
                     select coalesce(k4.cohorte_lundi::text, 'aucun') d, count(*) n from ci_cand k4
                      where k4.regle = k.regle and k4.exclu is null group by 1) k4)) as x
          from ci_cand k where k.regle is not null and k.exclu is null group by k.regle) r),
    'exclus', (select jsonb_object_agg(exclu, n) from (select exclu, count(*) n from ci_cand where exclu is not null group by 1) e),
    -- créneaux du dernier plan (tirage fini sans erreur) pour le lendemain, sur ces comptes
    'creneaux_plan_lendemain', (
        select count(*) from public.bleo_ombre_passages o
         where o.run_id = (select r.id from public.bleo_runs r
                            where r.jour_vise = v_jour + 1 and r.fini_le is not null and r.erreur is null
                            order by r.demarre_le desc limit 1)
           and o.compte_id in (select compte_id from ci_cand where regle is not null and exclu is null)),
    'comptes_actifs_apres', (select count(*) from ci_base) - (select count(*) from ci_cand where regle is not null and exclu is null)
  ) into v_res;
  return v_res;
end;
$$;
revoke all on function public.comptes_inactivation_auto(boolean, date) from public, anon;
grant execute on function public.comptes_inactivation_auto(boolean, date) to authenticated;
comment on function public.comptes_inactivation_auto(boolean, date) is
  '1129 : les comptes qui n''ont jamais publié passent inactifs (A : trois jours de posts sans rien publier ; B : jamais de post deux jours après le lundi de départ). À blanc par défaut ; appliquer exige le réglage comptes_inactivation_auto allumé.';

-- ---------------------------------------------------------------------------
-- 4. La réactivation (à blanc par défaut)
-- ---------------------------------------------------------------------------
create or replace function public.comptes_reactivation_auto(p_appliquer boolean default false)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actif boolean;
  v_mellow boolean;
  v_faits int := 0;
  v_res jsonb;
begin
  if coalesce(auth.role(), '') in ('anon', 'authenticated') and not public.is_admin() then
    raise exception 'comptes_reactivation_auto : réservé à l''admin';
  end if;
  select coalesce((valeur->>'actif')::boolean, false), coalesce((valeur->>'reactivation_mellow')::boolean, true)
    into v_actif, v_mellow
    from public.reglages where cle = 'comptes_inactivation_auto';
  if p_appliquer and not coalesce(v_actif, false) then
    return jsonb_build_object('ignore', 'réglage comptes_inactivation_auto éteint');
  end if;

  drop table if exists pg_temp.cr_cand;
  create temp table cr_cand on commit drop as
  select i.id, i.compte_id, i.poster_id, i.regle,
         case
           -- un fantôme n'avait jamais rien publié : un lien collé depuis le remet en route (un jour de panne
           -- « compté comme fait », credite_raison, n'en est pas un : même définition que l'inactivation)
           when exists (select 1 from public.passages p where p.compte_id = i.compte_id
                         and (p.statut = 'publie' or p.publie_url is not null))
             or exists (select 1 from public.posts po where po.compte_id = i.compte_id
                         and (po.statut::text = 'publie' or po.publie_url is not null)) then 'a_publie'
           when coalesce(v_mellow, true) and pr.canal_paie = 'mellow'
                and not coalesce((i.detail->>'mellow_pret')::boolean, false)
                and m.pret and coalesce(m.pret_at, now()) > i.desactive_at then 'mellow_pret'
           when i.regle = 'jamais_demarre' and pr.cohorte_lundi > i.jour then 'cohorte_reportee'
           when exists (select 1 from public.posteurs_attente a
                         where a.poster_id = i.poster_id and a.leve_at > i.desactive_at) then 'attente_levee'
         end as raison
    from public.comptes_inactivations_auto i
    join public.comptes c on c.id = i.compte_id and not c.is_active
    join public.profiles pr on pr.id = i.poster_id and coalesce(pr.is_active, true)
    left join public.mellow_posteurs m on m.poster_id = i.poster_id
   -- jamais un coupé : ni ligne fermée en coupe_at, ni compte passé « ne pas renouveler » entre-temps
   where i.reactive_at is null and i.coupe_at is null and not coalesce(c.non_renouveler, false);

  if p_appliquer then
    update public.comptes c set is_active = true
      from cr_cand k where k.compte_id = c.id and k.raison is not null and not c.is_active;
    get diagnostics v_faits = row_count;
    update public.comptes_inactivations_auto i set reactive_at = now(), reactive_raison = k.raison
      from cr_cand k where k.id = i.id and k.raison is not null;
  end if;

  select jsonb_build_object(
    'applique', p_appliquer,
    'reactives', v_faits,
    'inactifs_suivis', (select count(*) from cr_cand),
    'a_reactiver', (select coalesce(jsonb_object_agg(raison, n), '{}'::jsonb) from (
        select raison, count(*) n from cr_cand where raison is not null group by 1) r)
  ) into v_res;
  return v_res;
end;
$$;
revoke all on function public.comptes_reactivation_auto(boolean) from public, anon;
grant execute on function public.comptes_reactivation_auto(boolean) to authenticated;
comment on function public.comptes_reactivation_auto(boolean) is
  '1129 : remet actifs les fantômes (jamais les coupés) qui ont publié malgré tout, dont le dossier Mellow est devenu prêt, le lundi de départ a été reporté, ou l''attente levée. À blanc par défaut.';
