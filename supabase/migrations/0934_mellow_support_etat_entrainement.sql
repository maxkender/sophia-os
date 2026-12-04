-- 0934 (03/12, Max) : les restes « Ruul ou Upwork » du support, avec un chemin Mellow (Mellow remplace Ruul hors US ;
-- les posteurs US restent sur Ruul). AJOUT SEULEMENT pour les données : rien d'existant n'est supprimé ; les fonctions
-- remplacées sont sauvegardées d'abord (fonctions_sauvegarde) et rien ne change pour un posteur Ruul ou Upwork.
--   1. support_etat_reel : canal_paie = 'mellow' n'est plus lu « upwork » ; un bloc « mellow » (mellow_posteurs) et la paie
--      lue dans mellow_taches. La fonction support (PR 2400) sait déjà lire canal_paie = 'mellow'.
--   2. Entraîner le bot : bot_questions_types.mellow (posée par des posteurs Mellow) et reponse_mellow ; entrainement_decider
--      accepte une version Mellow (une entrée du catalogue, portée « mellow », permise depuis 0925).
--   3. support_bot_responsable (le trigger de support_demandes) : les demandes Mellow vont au même bot que Ruul (« ruul_bot »),
--      comme routage_bots.ts de la PR 2400 ; une catégorie « identite » d'un posteur Mellow aussi (vérification Mellow).
-- Rejouable.

-- 1. support_etat_reel.
insert into public.fonctions_sauvegarde (nom, migration, def)
select 'support_etat_reel', '0934', pg_get_functiondef('public.support_etat_reel(uuid)'::regprocedure)
where not exists (select 1 from public.fonctions_sauvegarde s where s.nom = 'support_etat_reel' and s.migration = '0934');

CREATE OR REPLACE FUNCTION public.support_etat_reel(p_poster uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare pr public.profiles%rowtype; v_lundi date := date_trunc('week', (now() at time zone 'Europe/Paris'))::date; v_jour date := (now() at time zone 'Europe/Paris')::date;
begin
  if not (coalesce(auth.role(), '') = 'service_role' or public.is_admin()) then raise exception 'forbidden' using errcode = '42501'; end if;
  select * into pr from public.profiles where id = p_poster;
  if not found then return null; end if;
  return jsonb_build_object('actif', pr.is_active,
    -- 0934 : « mellow » n'est plus lu « upwork ».
    'canal_paie', case when pr.canal_paie in ('ruul', 'mellow') then pr.canal_paie else 'upwork' end,
    'cohorte', pr.cohorte_lundi, 'gel' /* 0793 */, public.poster_gel(p_poster),
    'comptes', coalesce((select jsonb_agg(jsonb_build_object('handle', c.handle_tiktok, 'actif', c.is_active, 'non_renouveler', c.non_renouveler, 'raison', c.non_renouveler_raison, 'le', c.non_renouveler_at) order by c.created_at)
                          from public.comptes c where c.poster_id = p_poster and coalesce(c.type_compte, 'perso') = 'perso'), '[]'::jsonb),
    'comptes_actifs', (select count(*) from public.comptes c where c.poster_id = p_poster and c.is_active),
    'warmup', (select jsonb_build_object('pret', public.compte_pret(c.id), 'abonnements', w.abonnements, 'existe', w.existe, 'releve_at', w.releve_at, 'debut', c.warmup_started_at, 'fin', c.warmup_ends_at /* 0751 */,
                                         'minuteur', case when c.warmup_started_at is null or c.warmup_ends_at is null then 'attente'
                                                          when c.warmup_ends_at > now() then 'en_cours' else 'termine' end)
                 from public.comptes c left join lateral (select x.existe, x.abonnements, x.releve_at from public.ckd_warmup_releves x
                    where x.compte_id = c.id and x.existe is not null and (x.existe or public.releve_methode(x.erreur) = 'page+apify') order by x.releve_at desc limit 1) w on true
                where c.poster_id = p_poster and c.is_active and coalesce(c.type_compte, 'perso') = 'perso' order by c.created_at limit 1),
    'posts_aujourdhui', (select jsonb_build_object('prevus', count(*), 'publies', count(*) filter (where p.publie_at is not null)) from public.posts p join public.comptes c on c.id = p.compte_id
                          where c.poster_id = p_poster and p.pipeline_statut = 'done' and not coalesce(p.est_test, false) and p.date_publication_prevue = v_jour),
    'posts_semaine', (select jsonb_build_object('prevus', count(*), 'publies', count(*) filter (where p.publie_at is not null), 'liens', count(*) filter (where (p.publie_url is not null or p.credite_raison is not null)))
                        from public.posts p join public.comptes c on c.id = p.compte_id
                       where c.poster_id = p_poster and p.pipeline_statut = 'done' and not coalesce(p.est_test, false) and p.date_publication_prevue between v_lundi and v_lundi + 6),
    'arret', (select jsonb_build_object('source', a.source, 'motif', a.motif, 'le', a.created_at, 'statut', a.statut, 'semaine', a.semaine) from public.arrets a where a.poster_id = p_poster and a.annule_at is null order by a.created_at desc limit 1),
    'contrat_upwork', (select jsonb_build_object('id', uc.contrat_id, 'etat', uc.etat, 'actif', uc.actif, 'lu_at', uc.lu_at) from public.upwork_contrats uc where uc.contrat_id = pr.upwork_contract_id limit 1),
    'ruul', case when pr.canal_paie = 'ruul' then jsonb_build_object('onboarding', pr.ruul_onboarding, 'statut', pr.ruul_statut, 'compte', pr.ruul_compte) end,
    -- 0934 : l'avancée Mellow (mellow_posteurs, relue par la sync Mellow) ; null tant qu'il n'est pas suivi.
    'mellow', case when pr.canal_paie = 'mellow' then (select jsonb_build_object('invite_at', m.invite_at, 'inscrit', m.inscrit, 'profil_complet', m.profil_complet,
                                                                                 'verifie', m.verifie, 'pret', m.pret, 'pret_at', m.pret_at, 'lu_at', m.lu_at, 'blocages', m.blocages)
                                                         from public.mellow_posteurs m where m.poster_id = p_poster) end,
    'paie', case when pr.canal_paie = 'ruul'
      then coalesce((select jsonb_agg(jsonb_build_object('semaine', rp.semaine, 'total', rp.montant + rp.bonus, 'statut', rp.statut, 'ruul_statut', rp.ruul_statut, 'paye_at', rp.paye_at) order by rp.semaine desc)
                       from (select * from public.ruul_paiements x where x.poster_id = p_poster and x.statut <> 'annule' order by x.semaine desc limit 4) rp), '[]'::jsonb)
      -- 0934 : Mellow : les tâches de paie (une par semaine, bonus à part), les 4 dernières semaines.
      when pr.canal_paie = 'mellow'
      then coalesce((select jsonb_agg(jsonb_build_object('semaine', mt.semaine, 'montant', mt.montant, 'devise', mt.devise, 'source', mt.source, 'statut', mt.statut, 'paye_at', mt.payee_at)
                                      order by mt.semaine desc nulls last, mt.cree_at desc)
                       from (select * from public.mellow_taches x where x.poster_id = p_poster and x.statut <> 'annulee'
                              order by x.semaine desc nulls last, x.cree_at desc limit 6) mt), '[]'::jsonb)
      else coalesce((select jsonb_agg(jsonb_build_object('semaine', ps.semaine, 'montant', coalesce(ps.montant_corrige, ps.montant), 'statut', ps.statut, 'action', ps.action, 'paye_at', ps.paye_at) order by ps.semaine desc)
                       from (select * from public.paie_semaines x where x.poster_id = p_poster order by x.semaine desc limit 4) ps), '[]'::jsonb) end,
    'upwork_exception', (select jsonb_build_object('statut', u.statut, 'lien', u.profil_url is not null) from public.upwork_a_ajouter u where u.poster_id = p_poster order by u.demande_at desc limit 1));
end; $function$;

-- 2. Entraîner le bot : les colonnes Mellow, puis entrainement_decider avec la version Mellow.
alter table public.bot_questions_types add column if not exists mellow boolean not null default false;
alter table public.bot_questions_types add column if not exists reponse_mellow text;

insert into public.fonctions_sauvegarde (nom, migration, def)
select 'entrainement_decider', '0934', pg_get_functiondef('public.entrainement_decider(uuid, text, jsonb)'::regprocedure)
where not exists (select 1 from public.fonctions_sauvegarde s where s.nom = 'entrainement_decider' and s.migration = '0934');

create or replace function public.entrainement_decider(p_id uuid, p_choix text, p_args jsonb default '{}'::jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  t public.bot_questions_types;
  v_formulations text[];
  v_ids uuid[] := '{}';
  v_id uuid;
  v_meme boolean := coalesce((p_args->>'meme')::boolean, false);
  v_up text := nullif(btrim(coalesce(p_args->>'reponse_upwork', '')), '');
  v_ru text := nullif(btrim(coalesce(p_args->>'reponse_ruul', '')), '');
  -- 0934 : la version Mellow (facultative).
  v_me text := nullif(btrim(coalesce(p_args->>'reponse_mellow', '')), '');
  v_rep text := nullif(btrim(coalesce(p_args->>'reponse', '')), '');
  v_action text := nullif(btrim(coalesce(p_args->>'action', '')), '');
  v_vers text := coalesce(nullif(p_args->>'vers', ''), 'adrien');
  v_niveau text := 'bot';
  v_versions jsonb := '[]'::jsonb;
  x jsonb;
  i integer := 0;
begin
  if not public.is_admin() then raise exception 'réservé à l''admin' using errcode = '42501'; end if;
  select * into t from public.bot_questions_types where id = p_id;
  if not found then return jsonb_build_object('ok', false, 'error', 'question introuvable'); end if;
  if p_choix not in ('ok', 'corriger', 'action', 'escalader') then return jsonb_build_object('ok', false, 'error', 'choix inconnu'); end if;

  select coalesce(array_agg(distinct left(e->>'texte', 300)) filter (where coalesce(e->>'texte', '') <> ''), '{}')
    into v_formulations from jsonb_array_elements(t.exemples) e;

  if p_choix = 'ok' then
    if coalesce(btrim(t.reponse_actuelle), '') = '' then return jsonb_build_object('ok', false, 'error', 'pas de réponse actuelle : corrige-la'); end if;
    v_versions := jsonb_build_array(jsonb_build_object('portee', 'tous', 'reponse', t.reponse_actuelle));
  elsif p_choix = 'corriger' then
    if v_meme then
      if coalesce(v_up, v_ru, v_me) is null then return jsonb_build_object('ok', false, 'error', 'réponse vide'); end if;
      v_versions := jsonb_build_array(jsonb_build_object('portee', 'tous', 'reponse', coalesce(v_up, v_ru, v_me)));
    else
      if v_up is null and v_ru is null and v_me is null then return jsonb_build_object('ok', false, 'error', 'réponse vide'); end if;
      if v_up is not null then v_versions := v_versions || jsonb_build_object('portee', 'upwork', 'reponse', v_up); end if;
      if v_ru is not null then v_versions := v_versions || jsonb_build_object('portee', 'ruul', 'reponse', v_ru); end if;
      if v_me is not null then v_versions := v_versions || jsonb_build_object('portee', 'mellow', 'reponse', v_me); end if;
    end if;
  elsif p_choix = 'action' then
    if v_action not in ('lien_mot_de_passe', 'pseudo_tiktok', 'email_ruul', 'invitation_ruul', 'arret', 'renvoi_parrainage', 'lien_slack', 'prevenir_max') then
      return jsonb_build_object('ok', false, 'error', 'action inconnue');
    end if;
    if v_rep is null then return jsonb_build_object('ok', false, 'error', 'réponse au posteur obligatoire'); end if;
    v_versions := jsonb_build_array(jsonb_build_object('portee', 'tous', 'reponse', v_rep));
  else
    if v_vers not in ('adrien', 'max') then return jsonb_build_object('ok', false, 'error', 'escalader vers adrien ou max'); end if;
    v_niveau := v_vers;
    v_versions := jsonb_build_array(jsonb_build_object('portee', 'tous', 'reponse', coalesce(v_rep, 'We''re checking, you''ll get an answer today.')));
  end if;

  for x in select * from jsonb_array_elements(v_versions) loop
    i := i + 1;
    v_id := t.entree_ids[i];
    if v_id is not null and exists (select 1 from public.reponses_officielles where id = v_id) then
      update public.reponses_officielles
         set question = left(t.question, 300), reponse = left(x->>'reponse', 2000), portee = x->>'portee', categorie = t.categorie,
             formulations = v_formulations, action = case when p_choix = 'action' then v_action end, niveau = v_niveau,
             actif = true, valide_at = now(), valide_par = auth.uid(), maj_at = now()
       where id = v_id;
    else
      insert into public.reponses_officielles (question, reponse, portee, categorie, formulations, action, niveau, actif, valide_at, valide_par, cree_par, ordre)
      values (left(t.question, 300), left(x->>'reponse', 2000), x->>'portee', t.categorie, v_formulations,
              case when p_choix = 'action' then v_action end, v_niveau, true, now(), auth.uid(), auth.uid(),
              coalesce((select max(ordre) + 1 from public.reponses_officielles), 1))
      returning id into v_id;
    end if;
    v_ids := v_ids || v_id;
  end loop;
  update public.reponses_officielles set actif = false, maj_at = now()
   where id = any(t.entree_ids) and not (id = any(v_ids));

  update public.bot_questions_types
     set choix = p_choix, entree_ids = v_ids, entraine_at = now(), entraine_par = auth.uid(), maj_at = now(),
         reponse_upwork = case when p_choix = 'corriger' then v_up else reponse_upwork end,
         reponse_ruul = case when p_choix = 'corriger' then coalesce(v_ru, case when v_meme then v_up end) else reponse_ruul end,
         reponse_mellow = case when p_choix = 'corriger' then coalesce(v_me, case when v_meme then coalesce(v_up, v_ru) end) else reponse_mellow end,
         action = case when p_choix = 'action' then v_action end,
         action_bot = case when p_choix = 'action' then nullif(p_args->>'bot', '') end,
         escalade_vers = case when p_choix = 'escalader' then v_vers end
   where id = p_id;
  return jsonb_build_object('ok', true, 'entrees', to_jsonb(v_ids));
end;
$$;
revoke execute on function public.entrainement_decider(uuid, text, jsonb) from public, anon;
grant execute on function public.entrainement_decider(uuid, text, jsonb) to authenticated;

-- 3. Le bot responsable d'une demande Mellow (même table que routage_bots.ts de la PR 2400).
insert into public.fonctions_sauvegarde (nom, migration, def)
select 'support_bot_responsable', '0934', pg_get_functiondef('public.support_bot_responsable(text, text[], text, uuid, text)'::regprocedure)
where not exists (select 1 from public.fonctions_sauvegarde s where s.nom = 'support_bot_responsable' and s.migration = '0934');

create or replace function public.support_bot_responsable(p_categorie text, p_risque text[], p_niveau text, p_poster uuid, p_plateforme text)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select case
    when p_niveau = 'max' or coalesce(p_risque, '{}'::text[]) && array['argent_tiers', 'multi_comptes', 'hors_plateforme', 'fraude', 'litige'] then 'max'
    when lower(coalesce(p_categorie, '')) = 'compte' and p_plateforme in ('ruul', 'mellow') then 'ruul_bot'
    -- 0934 : Mellow (invitation, numéro fiscal, carte, vérification) : le bot de la plateforme de paie.
    when lower(coalesce(p_categorie, '')) in ('mellow', 'invitation_mellow') or lower(coalesce(p_categorie, '')) like 'mellow\_%' then 'ruul_bot'
    when lower(coalesce(p_categorie, '')) in ('connexion', 'login', 'compte', 'upwork', 'slack', 'onboarding', 'statut', 'contrat', 'bienvenue') then 'new_cohort_bot'
    when lower(coalesce(p_categorie, '')) in ('posting', 'posts', 'tiktok', 'warmup', 'retard', 'arret', 'stop', 'lien', 'pause') then 'control_bot'
    when lower(coalesce(p_categorie, '')) in ('paiement', 'paie', 'milestone', 'bonus', 'parrainage') then 'pay_bot'
    when lower(coalesce(p_categorie, '')) in ('ruul', 'invitation_ruul', 'email_ruul', 'identite') then 'ruul_bot'
    when lower(coalesce(p_categorie, '')) in ('bug', 'technique') then 'os_tickets'
    when lower(coalesce(p_categorie, '')) in ('fraude', 'litige', 'dispute') then 'max'
    when p_poster is not null and exists (
      select 1 from public.passages pa join public.comptes c on c.id = pa.compte_id
       where c.poster_id = p_poster and pa.publie_url is not null) then 'control_bot'
    else 'new_cohort_bot' end;
$$;
revoke execute on function public.support_bot_responsable(text, text[], text, uuid, text) from public, anon;
grant execute on function public.support_bot_responsable(text, text[], text, uuid, text) to authenticated, service_role;
