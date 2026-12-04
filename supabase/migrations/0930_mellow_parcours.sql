-- 0930 (03/12, Max) : LE PARCOURS POSTEUR pour les recrues payées par MELLOW (canal_paie = 'mellow' ; Ruul reste pour
-- les posteurs US). Le moteur du parcours Ruul (fonction ruul, action « parcours », _shared/parcours_ruul.ts) tourne
-- aussi pour la plateforme « mellow » : mêmes étapes (bienvenue, jamais connecté, TikTok, warm-up, Slack, report au
-- lundi suivant, « you start tomorrow », désactivation après 14 jours sans activité), mêmes règles (un email par jour,
-- STOP, fenêtre 9 h–20 h), mais l'étape de paie est Mellow (mellow_posteurs) et aucun email ne parle de Ruul.
-- Avant : ruul_parcours_etat ne lit que canal_paie = 'ruul' : une recrue Mellow ne recevait AUCUN rappel d'intégration.
--
-- AJOUT SEULEMENT, rien n'est envoyé par cette migration :
--   1. mellow_parcours_etat(p_poster) : la même forme que ruul_parcours_etat (0688), pour les posteurs Mellow actifs,
--      + l'avancée Mellow (mellow_posteurs), le pays et « vient de Ruul ». Les colonnes Ruul (statut, compte, dates A/B)
--      y sont nulles. Le journal reste ruul_parcours_envois (mêmes clés pour les étapes communes : une étape déjà faite
--      n'est jamais renvoyée ; clés propres à Mellow : mellow_N, carte_mellow, samedi_mellow:<jour>) ; les relances de
--      la fonction mellow (mellow_relances, 0927) y sont ajoutées en lecture (type « mellow_relance ») : elles comptent
--      pour « un email par jour » et pour le maximum de 7 relances Mellow.
--   2. ruul_desactiver_interne et ruul_reporter (sauvegardés d'abord dans fonctions_sauvegarde) acceptent aussi un posteur
--      Mellow : la désactivation après 14 jours, « I do not wish to continue » (ruul_arret_jeton → ruul_desactiver) et
--      le report au lundi suivant marchent pour lui. Rien ne change pour un posteur Ruul ni Upwork.
--   3. Deux réglages, éteints : mellow_parcours ("off") et mellow_parcours_bienvenue (false). Pas de nouvelle tâche
--      planifiée : la tâche horaire « ruul-parcours » appelle déjà l'action « parcours », qui fait Ruul puis Mellow.
-- Rejouable.

-- 1. Les sauvegardes, puis les deux fonctions élargies à Mellow (seule la condition sur canal_paie change).
insert into public.fonctions_sauvegarde (nom, migration, def)
select 'ruul_desactiver_interne', '0930', pg_get_functiondef('public.ruul_desactiver_interne(uuid, text, text)'::regprocedure)
where not exists (select 1 from public.fonctions_sauvegarde s where s.nom = 'ruul_desactiver_interne' and s.migration = '0930');

insert into public.fonctions_sauvegarde (nom, migration, def)
select 'ruul_reporter', '0930', pg_get_functiondef('public.ruul_reporter(uuid, date)'::regprocedure)
where not exists (select 1 from public.fonctions_sauvegarde s where s.nom = 'ruul_reporter' and s.migration = '0930');

create or replace function public.ruul_desactiver_interne(p_poster uuid, p_source text, p_motif text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_source not in ('je_ne_veux_plus', 'manuel', 'kill_samedi') then raise exception 'source inconnue'; end if;
  -- 0930 : un posteur Mellow aussi (même parcours, mêmes liens d'arrêt).
  if not exists (select 1 from public.profiles where id = p_poster and canal_paie in ('ruul', 'mellow')) then return false; end if;
  update public.profiles set is_active = false, relances_stop_at = coalesce(relances_stop_at, now()) where id = p_poster;
  update public.comptes set is_active = false where poster_id = p_poster and is_active;
  update public.relances_prevues set statut = 'perime', maj_at = now() where poster_id = p_poster and statut = 'prevu';
  if not exists (select 1 from public.arrets where poster_id = p_poster and statut in ('a_faire', 'en_cours')) then
    insert into public.arrets (poster_id, source, motif, sans_message, demande_par) values (p_poster, p_source, p_motif, true, auth.uid());
  end if;
  perform public.slack_retrait_ajouter(p_poster);
  return true;
end;
$$;

create or replace function public.ruul_reporter(p_poster uuid, p_lundi date)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') <> 'service_role' then raise exception 'forbidden' using errcode = '42501'; end if;
  -- 0930 : un posteur Mellow aussi.
  update public.profiles set cohorte_lundi = p_lundi
   where id = p_poster and canal_paie in ('ruul', 'mellow') and is_active and cohorte_lundi < p_lundi;
  return found;
end;
$$;
revoke execute on function public.ruul_reporter(uuid, date) from public, anon, authenticated;

-- 2. Tout ce que le moteur doit savoir d'un posteur Mellow actif (ne fait que lire). Même forme que ruul_parcours_etat,
--    puis : pays, vient_de_ruul, et l'avancée Mellow (mellow_posteurs ; nulle tant qu'il n'est pas suivi).
create or replace function public.mellow_parcours_etat(p_poster uuid default null)
returns table (
  poster_id uuid, prenom text, login text, email text, cohorte_lundi date, cree_at timestamptz,
  premiere_connexion_at timestamptz, handle text, tiktok_existe boolean, warmup_started_at timestamptz,
  abonnements integer, slack_user_id text, ruul_statut text, ruul_compte text, ruul_email_a_at timestamptz,
  ruul_email_b_at timestamptz, relances_stop_at timestamptz, ruul_jeton uuid, posts integer,
  derniere_activite timestamptz, envois jsonb,
  pays text, vient_de_ruul boolean, mellow_email text, mellow_invite_at timestamptz, mellow_inscrit boolean,
  mellow_profil_complet boolean, mellow_verifie boolean, mellow_pret boolean
)
language plpgsql
stable
security definer
set search_path = public
as $$
#variable_conflict use_column
begin
  if coalesce(auth.role(), '') <> 'service_role' and not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return query
  with po as (
    select pr.* from public.profiles pr
     where pr.is_active and pr.canal_paie = 'mellow' and (p_poster is null or pr.id = p_poster)
       and exists (select 1 from public.user_roles r where r.user_id = pr.id and r.role = 'poster')
  ),
  cpt as (
    select distinct on (c.poster_id) c.poster_id, c.id, c.handle_tiktok, c.warmup_started_at
      from public.comptes c
     where c.poster_id in (select id from po) and c.is_active
     order by c.poster_id, (c.type_compte = 'perso') desc, c.created_at
  )
  select po.id, po.prenom, po.email,
         coalesce(nullif(po.ruul_email, ''), nullif(m.email, ''),
                  (select h.email_perso from public.hub_posteurs h where h.profile_id = po.id limit 1), po.email_perso),
         po.cohorte_lundi,
         coalesce((select h.cree_at from public.hub_posteurs h where h.profile_id = po.id limit 1), po.created_at),
         coalesce(po.premiere_connexion_at, u.last_sign_in_at),
         cpt.handle_tiktok, r.existe, cpt.warmup_started_at, r.abonnements, po.slack_user_id,
         -- Les colonnes Ruul : toujours nulles ici (le moteur ne les lit jamais pour un posteur Mellow).
         null::text, null::text, null::timestamptz, null::timestamptz,
         po.relances_stop_at, po.ruul_jeton,
         coalesce(pub.n, 0)::integer,
         greatest(coalesce(po.premiere_connexion_at, u.last_sign_in_at), cpt.warmup_started_at, pub.dernier),
         coalesce((select jsonb_agg(x.j order by x.at) from (
                     select e.envoye_at as at, jsonb_build_object('cle', e.cle, 'type', e.type, 'at', e.envoye_at, 'ok', e.ok) as j
                       from public.ruul_parcours_envois e where e.poster_id = po.id
                     union all
                     -- Les relances de la fonction mellow (action « relances ») : un email parti = canal « email ».
                     select mr.envoye_at, jsonb_build_object('cle', 'mellow_relance:' || mr.id, 'type', 'mellow_relance', 'at', mr.envoye_at,
                                                             'ok', 'email' = any(mr.canaux))
                       from public.mellow_relances mr where mr.poster_id = po.id
                   ) x), '[]'::jsonb),
         (select upper(nullif(btrim(h.pays_code), '')) from public.hub_posteurs h where h.profile_id = po.id limit 1),
         (po.ruul_compte is not null or po.ruul_statut in ('invite', 'pret', 'paye_1x')
            or po.ruul_email_a_at is not null or po.ruul_email_b_at is not null),
         m.email, m.invite_at, m.inscrit, m.profil_complet, m.verifie, m.pret
    from po
    left join auth.users u on u.id = po.id
    left join public.mellow_posteurs m on m.poster_id = po.id
    left join cpt on cpt.poster_id = po.id
    left join lateral (
      select w.existe, w.abonnements from public.ckd_warmup_releves w
       where w.compte_id = cpt.id and w.existe is not null order by w.releve_at desc limit 1
    ) r on true
    left join lateral (
      select count(*) as n, max(pa.publie_at) as dernier from public.passages pa
        join public.comptes c2 on c2.id = pa.compte_id
       where c2.poster_id = po.id and pa.publie_at is not null
    ) pub on true;
end;
$$;
revoke execute on function public.mellow_parcours_etat(uuid) from public, anon;
grant execute on function public.mellow_parcours_etat(uuid) to authenticated, service_role;

-- 3. Les interrupteurs, éteints (mêmes formes que ruul_parcours / ruul_parcours_bienvenue) :
--    mellow_parcours : "off" | "on" ; mellow_parcours_bienvenue : false, ou { "depuis": "<instant de l'allumage>" }.
insert into public.reglages (cle, valeur)
select v.cle, v.valeur from (values ('mellow_parcours', '"off"'::jsonb), ('mellow_parcours_bienvenue', 'false'::jsonb)) as v(cle, valeur)
 where not exists (select 1 from public.reglages r where r.cle = v.cle);
