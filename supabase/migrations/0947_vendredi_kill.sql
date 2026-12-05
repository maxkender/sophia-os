-- 0947 : le kill du vendredi, exécuté le samedi (Max, 04/12). Additif.
--
-- Un seul moteur : chaque vendredi matin (heure de Paris) la fonction `vendredi` calcule, pour chaque compte qui poste,
-- une catégorie et une décision proposée (kill & pay, kill & don't pay, recréer, garder), avec la raison, l'historique
-- du posteur et la preuve (relevé Apify du profil TikTok pour un « zéro post »). Le samedi après-midi, la liste est
-- recalculée ; le samedi à 18 h (Paris), ce qui reste est exécuté sans clic (mêmes effets que Validate), si le réglage
-- `samedi_auto` est sur « on » et que l'automatisation n'est pas en pause.
--
-- 1. vendredi_decisions : une ligne par compte (ou par posteur inactif) et par semaine ; decision_max = le choix de Max
--    (jamais écrasé par un recalcul) ; execution_* = ce qui a été fait le samedi (une seule fois).
-- 2. vendredi_reponses : la réponse du posteur au pop-up « You haven't posted this week » (texte libre, classée).
-- 3. Réglages, tous éteints : vendredi_calcul, samedi_auto, vendredi_popup_zero ; seuils dans vendredi_seuils.
-- 4. vendredi_entrees : les chiffres de chaque compte pour le classement (fait en TypeScript, _shared/vendredi.ts).
-- 5. vendredi_liste / vendredi_decider : la page de Max.
-- 6. vendredi_executer_kill / vendredi_preparer_recreation : l'exécution du samedi (service seulement).
-- 7. Le pop-up à réponse : mes_annonces ne le rend plus (il a son propre pop-up), mes_annonces_reponse, annonce_repondre.

-- 1.
create table if not exists public.vendredi_decisions (
  id uuid primary key default gen_random_uuid(),
  lundi date not null,
  -- compte_id, ou « inactif:<poster_id> » pour un inactif sans compte.
  cle text not null,
  compte_id uuid references public.comptes(id) on delete set null,
  poster_id uuid not null references public.profiles(id),
  handle text,
  posteur_nom text,
  pays text,
  langue text,
  canal_paie text,
  hm_id uuid,
  categorie text not null,
  decision_proposee text not null check (decision_proposee in ('kill_pay', 'kill_np', 'recreate', 'keep')),
  raison text,
  drapeaux text[] not null default '{}',
  -- false : géré ailleurs (inactifs automatiques), affiché seulement.
  executable boolean not null default true,
  decision_max text check (decision_max in ('kill_pay', 'kill_np', 'recreate', 'keep')),
  decision_max_par uuid,
  decision_max_at timestamptz,
  note text,
  preuve jsonb,
  historique jsonb not null default '{}'::jsonb,
  donnees jsonb not null default '{}'::jsonb,
  calcule_at timestamptz not null default now(),
  execution_statut text check (execution_statut in ('en_cours', 'fait', 'erreur', 'bloque', 'sans_objet')),
  execution_detail text,
  execute_at timestamptz,
  unique (lundi, cle)
);
create index if not exists vendredi_decisions_poster on public.vendredi_decisions (poster_id, lundi);
alter table public.vendredi_decisions enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where tablename = 'vendredi_decisions' and policyname = 'vendredi_decisions_admin') then
    create policy vendredi_decisions_admin on public.vendredi_decisions for select to authenticated using (public.is_admin());
  end if;
end $$;

-- 2.
create table if not exists public.vendredi_reponses (
  poster_id uuid not null references public.profiles(id),
  lundi date not null,
  annonce_id uuid,
  texte text not null,
  -- absent / erreur / poste_sans_lien / autre (null : pas encore classée).
  classe text check (classe in ('absent', 'erreur', 'poste_sans_lien', 'autre')),
  classe_par text,
  cree_at timestamptz not null default now(),
  primary key (poster_id, lundi)
);
alter table public.vendredi_reponses enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where tablename = 'vendredi_reponses' and policyname = 'vendredi_reponses_admin') then
    create policy vendredi_reponses_admin on public.vendredi_reponses for select to authenticated using (public.is_admin());
  end if;
end $$;

-- 3. Réglages : tous éteints (la session principale les allume).
insert into public.reglages (cle, valeur) values
  ('vendredi_calcul', jsonb_build_object('mode', 'off')),
  ('samedi_auto', jsonb_build_object('mode', 'off')),
  ('vendredi_popup_zero', jsonb_build_object('mode', 'off')),
  ('vendredi_seuils', jsonb_build_object('shadowban_vues', 100, 'fidele_semaines', 2, 'ventre_mou_part', 0.5, 'ventre_mou_posts_min', 5))
on conflict (cle) do nothing;

-- 4. Les chiffres de chaque compte qui poste, pour la semaine du lundi au vendredi.
create or replace function public.vendredi_entrees(p_lundi date)
returns setof jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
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
           nullif(concat_ws(' ', pr.prenom, pr.nom), '') as nom, pr.cohorte_lundi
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
                          order by case k.regle when 'anciens' then 1 when 'absent' then 2 else 3 end limit 1)
         )
    from base b
    join agg a on a.id = b.id
    left join ref_pays rp on rp.pays = b.pays
    cross join ref_flotte rf;
end;
$$;
revoke all on function public.vendredi_entrees(date) from public, anon;
grant execute on function public.vendredi_entrees(date) to authenticated, service_role;

-- 5. La page de Max : les lignes de la semaine, avec la réponse du posteur au pop-up.
create or replace function public.vendredi_liste(p_lundi date)
returns setof jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'vendredi_liste : réservé à l''admin'; end if;
  return query
  select to_jsonb(d) || jsonb_build_object(
           'decision_finale', coalesce(d.decision_max, d.decision_proposee),
           'reponse', case when r.poster_id is not null
                           then jsonb_build_object('texte', r.texte, 'classe', r.classe, 'cree_at', r.cree_at) end,
           'hm_nom', (select nullif(concat_ws(' ', h.prenom, h.nom), '') from public.profiles h where h.id = d.hm_id))
    from public.vendredi_decisions d
    left join public.vendredi_reponses r on r.poster_id = d.poster_id and r.lundi = d.lundi
   where d.lundi = p_lundi
   order by case coalesce(d.decision_max, d.decision_proposee) when 'kill_np' then 1 when 'kill_pay' then 2 when 'recreate' then 3 else 4 end,
            d.categorie, d.handle;
end;
$$;
revoke all on function public.vendredi_liste(date) from public, anon;
grant execute on function public.vendredi_liste(date) to authenticated;

-- Le choix de Max (null : revenir à la proposition). Jamais sur une ligne exécutée ou gérée ailleurs.
create or replace function public.vendredi_decider(p_id uuid, p_decision text, p_note text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  l public.vendredi_decisions;
begin
  if not public.is_admin_strict() then raise exception 'vendredi_decider : réservé à l''admin'; end if;
  if p_decision is not null and p_decision not in ('kill_pay', 'kill_np', 'recreate', 'keep') then
    raise exception 'vendredi_decider : décision % inconnue', p_decision;
  end if;
  select * into l from public.vendredi_decisions where id = p_id for update;
  if not found then raise exception 'vendredi_decider : ligne introuvable'; end if;
  if l.execution_statut is not null then raise exception 'vendredi_decider : déjà exécuté (%)', l.execution_statut; end if;
  if not l.executable then raise exception 'vendredi_decider : géré par les inactifs automatiques'; end if;
  -- Jamais « kill & don't pay » avec une demande support ouverte ou une absence excusée.
  if p_decision = 'kill_np' and (
       exists (select 1 from public.support_demandes d where d.poster_id = l.poster_id and d.statut = 'ouvert')
       or exists (select 1 from generate_series(l.lundi, l.lundi + 4, interval '1 day') g
                   where public.posteur_jour_excuse(l.poster_id, g::date) is not null)) then
    raise exception 'vendredi_decider : kill & don''t pay impossible (demande support ouverte ou absence excusée)';
  end if;
  if p_decision = 'recreate' and l.compte_id is null then raise exception 'vendredi_decider : pas de compte à recréer'; end if;
  update public.vendredi_decisions
     set decision_max = p_decision, decision_max_par = case when p_decision is null then null else auth.uid() end,
         decision_max_at = case when p_decision is null then null else now() end,
         note = nullif(btrim(coalesce(p_note, '')), '')
   where id = p_id;
end;
$$;
revoke all on function public.vendredi_decider(uuid, text, text) from public, anon;
grant execute on function public.vendredi_decider(uuid, text, text) to authenticated;

-- 6. L'exécution d'un Kill (kill & pay ou kill & don't pay) : le même chemin que Validate (proposition du contrôle du
-- samedi, ckd_decider → compte désactivé, posts à venir retirés, arrêt du contrat lundi après la paie).
create or replace function public.vendredi_executer_kill(p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  l public.vendredi_decisions;
  v_dec text;
  v_jour date;
  v_ctrl uuid;
  v_prop uuid;
  v_deja text;
  c record;
  v_montant numeric;
begin
  if coalesce(auth.role(), '') <> 'service_role' then raise exception 'vendredi_executer_kill : réservé au service'; end if;
  select * into l from public.vendredi_decisions where id = p_id for update;
  if not found then return jsonb_build_object('statut', 'erreur', 'detail', 'ligne introuvable'); end if;
  v_dec := coalesce(l.decision_max, l.decision_proposee);
  if v_dec not in ('kill_pay', 'kill_np') or not l.executable or l.compte_id is null then
    return jsonb_build_object('statut', 'sans_objet', 'detail', 'pas un kill');
  end if;
  if public.automation_en_pause() then
    return jsonb_build_object('statut', 'bloque', 'detail', 'automatisation en pause');
  end if;
  select co.id, co.poster_id, co.pays, co.langue, co.handle_tiktok, co.is_active, pr.manager_id, pr.upwork_contract_id,
         public.application_principale(co.parts_applications) as application
    into c
    from public.comptes co join public.profiles pr on pr.id = co.poster_id
   where co.id = l.compte_id;
  if not found or not c.is_active then
    return jsonb_build_object('statut', 'sans_objet', 'detail', 'compte déjà inactif');
  end if;
  if exists (select 1 from public.contrats_test t where t.retire_at is null
               and (t.poster_id = c.poster_id or t.contrat_id = c.upwork_contract_id)) then
    return jsonb_build_object('statut', 'bloque', 'detail', 'compte de test');
  end if;
  if v_dec = 'kill_np' then
    if exists (select 1 from public.support_demandes d where d.poster_id = l.poster_id and d.statut = 'ouvert') then
      return jsonb_build_object('statut', 'bloque', 'detail', 'kill & don''t pay refusé : demande support ouverte');
    end if;
    if exists (select 1 from generate_series(l.lundi, l.lundi + 4, interval '1 day') g
                where public.posteur_jour_excuse(l.poster_id, g::date) is not null) then
      return jsonb_build_object('statut', 'bloque', 'detail', 'kill & don''t pay refusé : absence excusée');
    end if;
    -- Sans choix de Max, il faut la preuve Apify définitive (relevé du samedi).
    if l.decision_max is null and not coalesce((l.preuve->>'definitive')::boolean, false) then
      return jsonb_build_object('statut', 'bloque', 'detail', 'kill & don''t pay : preuve Apify provisoire ou absente');
    end if;
  end if;

  -- Le contrôle du samedi de la semaine (même recherche que samedi_choisir).
  select ct.id, ct.jour into v_ctrl, v_jour from public.ckd_controles ct
   where ct.type = 'samedi' and ct.jour between l.lundi and l.lundi + 6
   order by ct.jour desc limit 1;
  if v_ctrl is null then
    return jsonb_build_object('statut', 'erreur', 'detail', 'le contrôle du samedi n''est pas calculé');
  end if;

  -- Une proposition Kill déjà là (moteur du samedi, ou page samedi) : reprise ; déjà décidée : rien.
  select cp.id, cp.decision into v_prop, v_deja from public.ckd_propositions cp
   where cp.compte_id = l.compte_id and cp.type = 'samedi' and cp.jour = v_jour and cp.action = 'ne_pas_renouveler'
   order by (cp.decision is null) desc limit 1;
  if v_prop is not null and v_deja is not null then
    return jsonb_build_object('statut', case when v_deja = 'ne_pas_renouveler' then 'sans_objet' else 'bloque' end,
                              'detail', 'déjà décidé sur la page samedi : ' || v_deja);
  end if;
  if v_prop is null then
    insert into public.ckd_propositions (controle_id, type, jour, regle, action, compte_id, poster_id, hm_id, pays, langue, application, donnees)
    values (v_ctrl, 'samedi', v_jour, 'absent', 'ne_pas_renouveler', c.id, c.poster_id, c.manager_id, c.pays, c.langue, c.application,
            jsonb_build_object('handle', c.handle_tiktok, 'manuel', true, 'motifs', '[]'::jsonb,
                               'vendredi', jsonb_build_object('categorie', l.categorie, 'decision', v_dec, 'ligne', l.id)))
    on conflict (compte_id, regle, jour) do nothing
    returning id into v_prop;
    if v_prop is null then
      -- Refusée par la garde Ruul (absence de plus de 7 jours, demande support ouverte) ou déjà « garder ».
      return jsonb_build_object('statut', 'bloque', 'detail', 'proposition refusée (garde absence / support, ou déjà gardé)');
    end if;
  end if;

  perform public.ckd_decider(v_prop, 'ne_pas_renouveler',
                             'Samedi automatique (liste du vendredi) : ' || l.categorie || coalesce(' · ' || l.raison, ''), null);

  if v_dec = 'kill_np' then
    select coalesce(ps.montant_corrige, ps.montant) into v_montant from public.paie_semaines ps
     where ps.poster_id = l.poster_id and ps.semaine = l.lundi limit 1;
    insert into public.paie_kills_sans_paie (poster_id, semaine, raison, montant, decide_par)
    values (l.poster_id, l.lundi,
            coalesce(nullif(btrim(coalesce(l.note, '')), ''), 'Aucun post de la semaine (vérifié sur TikTok)'),
            v_montant, l.decision_max_par)
    on conflict (poster_id, semaine) do update
       set raison = excluded.raison, montant = excluded.montant, decide_par = excluded.decide_par,
           decide_at = now(), annule_at = null;
  end if;
  return jsonb_build_object('statut', 'fait', 'detail', case v_dec when 'kill_np' then 'kill & don''t pay' else 'kill & pay' end,
                            'proposition_id', v_prop);
end;
$$;
revoke all on function public.vendredi_executer_kill(uuid) from public, anon, authenticated;
grant execute on function public.vendredi_executer_kill(uuid) to service_role;

-- Recréer : le compte passe sur la liste Shadowban (0362) pour que l'action ckd `recreer_shadowban` le prenne.
-- Un posteur déjà recréé une fois : jamais (« deja_recree », la fonction passe en Kill & pay).
create or replace function public.vendredi_preparer_recreation(p_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  l public.vendredi_decisions;
  s public.ckd_shadowban;
  c record;
begin
  if coalesce(auth.role(), '') <> 'service_role' then raise exception 'vendredi_preparer_recreation : réservé au service'; end if;
  select * into l from public.vendredi_decisions where id = p_id;
  if not found or l.compte_id is null then return 'sans_objet'; end if;
  if public.automation_en_pause() then return 'pause'; end if;
  select co.id, co.poster_id, co.pays, co.handle_tiktok, co.is_active, pr.manager_id,
         public.application_principale(co.parts_applications) as application
    into c from public.comptes co join public.profiles pr on pr.id = co.poster_id where co.id = l.compte_id;
  if not found or not c.is_active then return 'sans_objet'; end if;
  if exists (select 1 from public.ckd_recreations x where x.poster_id = c.poster_id) then return 'deja_recree'; end if;
  select * into s from public.ckd_shadowban where compte_id = c.id;
  if found then
    if s.recreation_at is not null or s.nouveau_compte_id is not null then return 'en_cours'; end if;
    return 'pret';
  end if;
  insert into public.ckd_shadowban (compte_id, type, depuis, poster_id, hm_id, pays, handle, application, donnees)
  values (c.id, 'shadowban', l.lundi, c.poster_id, c.manager_id, c.pays, c.handle_tiktok, c.application,
          jsonb_build_object('source', 'vendredi', 'ligne', l.id))
  on conflict (compte_id) do nothing;
  return 'pret';
end;
$$;
revoke all on function public.vendredi_preparer_recreation(uuid) from public, anon, authenticated;
grant execute on function public.vendredi_preparer_recreation(uuid) to service_role;

-- 7. Le pop-up « You haven't posted this week » : il demande une réponse, il n'est plus dans mes_annonces.
create or replace function public.mes_annonces()
 returns table(id uuid, texte text, cree_at timestamp with time zone)
 language sql
 stable security definer
 set search_path to 'public'
as $$
  select a.id, a.texte, a.cree_at from public.posteur_annonces a
   where a.poster_id = auth.uid() and a.vu_at is null
     and a.cle not like 'debut_mardi:%'
     and a.cle not like 'vendredi_zero:%'
   order by a.cree_at desc
   limit 3;
$$;

create or replace function public.mes_annonces_reponse()
returns table(id uuid, texte text, cree_at timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select a.id, a.texte, a.cree_at from public.posteur_annonces a
   where a.poster_id = auth.uid() and a.vu_at is null and a.cle like 'vendredi_zero:%'
   order by a.cree_at desc
   limit 1;
$$;
revoke all on function public.mes_annonces_reponse() from public, anon;
grant execute on function public.mes_annonces_reponse() to authenticated;

create or replace function public.annonce_repondre(p_id uuid, p_texte text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  a public.posteur_annonces;
  v_texte text := left(btrim(coalesce(p_texte, '')), 2000);
begin
  select * into a from public.posteur_annonces where id = p_id and poster_id = auth.uid();
  if not found or a.cle not like 'vendredi_zero:%' then raise exception 'annonce introuvable'; end if;
  if v_texte = '' then raise exception 'réponse vide'; end if;
  insert into public.vendredi_reponses (poster_id, lundi, annonce_id, texte)
  values (a.poster_id, substring(a.cle from 15)::date, a.id, v_texte)
  on conflict (poster_id, lundi) do update
     set texte = excluded.texte, annonce_id = excluded.annonce_id, classe = null, classe_par = null, cree_at = now();
  update public.posteur_annonces set vu_at = now() where id = a.id and vu_at is null;
end;
$$;
revoke all on function public.annonce_repondre(uuid, text) from public, anon;
grant execute on function public.annonce_repondre(uuid, text) to authenticated;

notify pgrst, 'reload schema';
