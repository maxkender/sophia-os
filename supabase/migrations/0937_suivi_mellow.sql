-- 0937 (03/12, Max : « le suivi posteurs sur l'OS doit maintenant être entièrement adapté à Mellow, sauf aux US ») :
-- depuis la bascule du 03/12, 677 posteurs actifs ont canal_paie = 'mellow'. Beaucoup de fonctions de suivi ne
-- connaissaient que 'ruul' (posteur du Hub, sans contrat Upwork) et rangeaient tout le reste dans « Upwork » : un
-- posteur Mellow y apparaissait « sans contrat », recevait la relance du jeudi par la file Upwork / DM Slack, partait
-- dans la paie Upwork du lundi, etc. Ici, un posteur Mellow est traité comme un posteur du Hub (comme Ruul), avec ses
-- propres étapes Mellow (mellow_posteurs). Ruul reste pour les posteurs US (canal_paie = 'ruul'), Upwork inchangé.
--
-- Ajouts et « create or replace » seulement : aucune donnée de posteur n'est lue pour être modifiée, rien n'est envoyé.
-- Chaque fonction modifiée est d'abord copiée dans fonctions_sauvegarde (migration '0937').
--
--  A. Correctifs (posteur Mellow = posteur du Hub) :
--     semaine_extras (jamais « sans contrat »), jeudi_valider (pas de DM Slack), jeudi_nudges_ruul (sa relance du
--     jeudi par email + bandeau, texte sans plateforme), ckd_arreter_comptes / samedi_arreter_recrue (arrêt du Hub,
--     ruul_desactiver_interne gère déjà Mellow depuis 0930), kill_checklist / kill_partiel_checklist (étapes Mellow,
--     jamais de contrat ni milestone Upwork), ruul_cartes_decisions (absences, attente de réponse), paie_generer /
--     paie_liste_v2 (hors de la paie Upwork : payé par le lot Mellow, mellow_lot_preparer), absences_messages_a_lire,
--     problemes_deja_regles, parrainage_semaine_filleul (même règle que Ruul), support_ajouter /
--     support_incident_lire (plateforme « mellow »), support_contexte (paie Mellow, pas de paie Upwork).
--  B. Bonus : un bonus d'un posteur Mellow naît « mellow » (trigger, parrainage, questionnaire) ; bonus_carte le dit.
--  C. Nouveaux : decisions_mellow (pastilles Mellow d'une ligne de Décisions), mellow_suivi (le suivi Mellow par
--     posteur, page Ruul / Mellow), plateforme_chiffres et paie_resume_plateformes avec Mellow.
-- Rejouable : un correctif déjà appliqué est sauté.

-- L'outil : remplace un morceau d'une fonction (espaces souples), après sauvegarde. Introuvable : erreur.
create or replace function pg_temp.corriger(p_fn regprocedure, p_ancien text, p_nouveau text)
returns void language plpgsql as $$
declare
  d text := pg_get_functiondef(p_fn);
  motif text;
  n text;
begin
  if position(p_nouveau in d) > 0 then return; end if; -- déjà fait
  motif := regexp_replace(regexp_replace(btrim(p_ancien), '([^[:alnum:][:space:]_])', '\\\1', 'g'), '\s+', '\\s+', 'g');
  n := regexp_replace(d, motif, replace(replace(p_nouveau, '\', '\\'), '&', '\&'), 'g');
  if n = d then raise exception '0937 : % : texte introuvable : %', p_fn, left(p_ancien, 120); end if;
  insert into public.fonctions_sauvegarde (nom, migration, def)
  select p_fn::text, '0937', d
   where not exists (select 1 from public.fonctions_sauvegarde s where s.nom = p_fn::text and s.migration = '0937');
  execute n;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- A. Un posteur Mellow est un posteur du Hub (comme Ruul).
-- ---------------------------------------------------------------------------------------------------------------
select pg_temp.corriger('public.semaine_extras(date)',
  $a$(c.upwork_contract_id is null and coalesce(c.canal_paie, '') <> 'ruul') /* 0773 */$a$,
  $n$(c.upwork_contract_id is null and coalesce(c.canal_paie, '') not in ('ruul', 'mellow')) /* 0773, 0937 */$n$);

select pg_temp.corriger('public.jeudi_valider(date,uuid[])',
  $a$where x.id = r.poster_id and x.canal_paie = 'ruul') then$a$,
  $n$where x.id = r.poster_id and x.canal_paie in ('ruul', 'mellow') /* 0937 */) then$n$);

select pg_temp.corriger('public.jeudi_nudges_ruul(date,uuid[])',
  $a$join public.profiles pr on pr.id = c.poster_id and pr.canal_paie = 'ruul'$a$,
  $n$join public.profiles pr on pr.id = c.poster_id and pr.canal_paie in ('ruul', 'mellow') /* 0937 */$n$);

select pg_temp.corriger('public.ckd_arreter_comptes()',
  $a$where p.id = r.poster_id and p.canal_paie = 'ruul') then$a$,
  $n$where p.id = r.poster_id and p.canal_paie in ('ruul', 'mellow') /* 0937 */) then$n$);

select pg_temp.corriger('public.samedi_arreter_recrue(uuid)',
  $a$where id = p_poster and canal_paie = 'ruul') then$a$,
  $n$where id = p_poster and canal_paie in ('ruul', 'mellow') /* 0937 */) then$n$);

-- Kill : la dernière semaine due est dans le lot Mellow ; pas de contrat Upwork à fermer.
select pg_temp.corriger('public.kill_checklist(uuid)',
  $a$'statut', case
        when (select canal_paie from pr) = 'ruul' then
          case when exists (select 1 from public.ruul_paiements rp cross join pr$a$,
  $n$'statut', case
        /* 0937 */ when (select canal_paie from pr) = 'mellow' then
          case when exists (select 1 from public.mellow_taches mt cross join pr
                             where mt.poster_id = p_poster and mt.semaine >= pr.lundi_suivant - 14 and mt.statut <> 'annulee') then 'fait' else 'a_faire' end
        when (select canal_paie from pr) = 'ruul' then
          case when exists (select 1 from public.ruul_paiements rp cross join pr$n$);
select pg_temp.corriger('public.kill_checklist(uuid)',
  $a$'detail', case when (select canal_paie from pr) = 'ruul' then 'Ruul' else 'Upwork' end)$a$,
  $n$'detail', case (select canal_paie from pr) when 'ruul' then 'Ruul' when 'mellow' then 'Mellow' /* 0937 */ else 'Upwork' end)$n$);
select pg_temp.corriger('public.kill_checklist(uuid)',
  $a$'statut', case when (select canal_paie from pr) = 'ruul' then 'sans_objet'$a$,
  $n$'statut', case when (select canal_paie from pr) in ('ruul', 'mellow') /* 0937 */ then 'sans_objet'$n$);

select pg_temp.corriger('public.kill_partiel_checklist(uuid)',
  $a$'statut', case when (select canal_paie from c) = 'ruul' then 'fait'$a$,
  $n$'statut', case when (select canal_paie from c) in ('ruul', 'mellow') /* 0937 */ then 'fait'$n$);

select pg_temp.corriger('public.ruul_cartes_decisions(uuid[],date)',
  $a$where pr.id = any(p_posteurs) and pr.canal_paie = 'ruul' and public.is_admin();$a$,
  $n$where pr.id = any(p_posteurs) and pr.canal_paie in ('ruul', 'mellow') /* 0937 */ and public.is_admin();$n$);

-- Paie Upwork : un posteur Mellow n'y entre pas (comme Ruul, 0586 / 0589) : il est payé par le lot Mellow.
select pg_temp.corriger('public.paie_generer(date)',
  $a$x.canal_paie = 'ruul' /* 0586 */)$a$,
  $n$x.canal_paie in ('ruul', 'mellow') /* 0586, 0937 */)$n$);
select pg_temp.corriger('public.paie_liste_v2(date,boolean)',
  $a$x.canal_paie = 'ruul' /* 0589 */)$a$,
  $n$x.canal_paie in ('ruul', 'mellow') /* 0589, 0937 */)$n$);

select pg_temp.corriger('public.absences_messages_a_lire(timestamp with time zone)',
  $a$join public.profiles pr on pr.id = x.poster_id and pr.canal_paie = 'ruul' and pr.is_active$a$,
  $n$join public.profiles pr on pr.id = x.poster_id and pr.canal_paie in ('ruul', 'mellow') /* 0937 */ and pr.is_active$n$);

select pg_temp.corriger('public.problemes_deja_regles(uuid)',
  $a$(f.upwork_contract_id is not null or f.canal_paie = 'ruul')$a$,
  $n$(f.upwork_contract_id is not null or f.canal_paie in ('ruul', 'mellow') /* 0937 */)$n$);

select pg_temp.corriger('public.parrainage_semaine_filleul(uuid,date)',
  $a$where pr.id = p_recrue), 'upwork') = 'ruul' then$a$,
  $n$where pr.id = p_recrue), 'upwork') in ('ruul', 'mellow') /* 0937 */ then$n$);

select pg_temp.corriger('public.support_ajouter(jsonb)',
  $a$select case when canal_paie = 'ruul' then 'ruul' else 'upwork' end into v_plateforme$a$,
  $n$select case when canal_paie in ('ruul', 'mellow') then canal_paie else 'upwork' end /* 0937 */ into v_plateforme$n$);

select pg_temp.corriger('public.support_incident_lire(uuid)',
  $a$'plateforme', case when pr.canal_paie = 'ruul' then 'ruul' else 'upwork' end$a$,
  $n$'plateforme', case when pr.canal_paie in ('ruul', 'mellow') then pr.canal_paie else 'upwork' end /* 0937 */$n$);

select pg_temp.corriger('public.support_contexte(uuid)',
  $a$'paie_upwork', case when pr.canal_paie = 'ruul' then null else$a$,
  $n$'paie_upwork', case when pr.canal_paie in ('ruul', 'mellow') /* 0937 */ then null else$n$);
select pg_temp.corriger('public.support_contexte(uuid)',
  $a$'milestones', case when pr.canal_paie = 'ruul' or pr.upwork_contract_id is null then null else$a$,
  $n$'milestones', case when pr.canal_paie in ('ruul', 'mellow') /* 0937 */ or pr.upwork_contract_id is null then null else$n$);
select pg_temp.corriger('public.support_contexte(uuid)',
  $a$'paie_ruul', case when pr.canal_paie = 'ruul' then$a$,
  $n$'paie_mellow', case when pr.canal_paie = 'mellow' then /* 0937 : les lignes du lot Mellow */
      coalesce((select jsonb_agg(jsonb_build_object('semaine', t.semaine, 'source', t.source, 'statut', t.statut, 'montant', t.montant,
                                                    'payee_at', t.payee_at, 'erreur', t.erreur) order by t.semaine desc nulls last)
                  from (select * from public.mellow_taches q where q.poster_id = p_poster order by q.semaine desc nulls last limit 6) t), '[]'::jsonb) end,
    'paie_ruul', case when pr.canal_paie = 'ruul' then$n$);

-- ---------------------------------------------------------------------------------------------------------------
-- B. Bonus d'un posteur Mellow : canal « mellow » (le lot Mellow les prend ; jamais envoyés sur Upwork).
-- ---------------------------------------------------------------------------------------------------------------
insert into public.fonctions_sauvegarde (nom, migration, def)
select 'public.bonus_canal_ruul_tg()', '0937', pg_get_functiondef('public.bonus_canal_ruul_tg()'::regprocedure)
 where not exists (select 1 from public.fonctions_sauvegarde s where s.nom = 'public.bonus_canal_ruul_tg()' and s.migration = '0937');

create or replace function public.bonus_canal_ruul_tg()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_canal text;
begin
  if coalesce(new.canal_paie, 'upwork') = 'upwork' then
    -- 0937 : Ruul (US) comme avant, et Mellow : un posteur du Hub sans contrat Upwork n'est jamais payé sur Upwork.
    select p.canal_paie into v_canal from public.profiles p
     where p.id = new.poster_id and p.canal_paie in ('ruul', 'mellow') and p.upwork_contract_id is null;
    if v_canal is not null then
      new.canal_paie := v_canal;
    end if;
  end if;
  return new;
end;
$function$;

select pg_temp.corriger('public.parrainage_bonus_lundi(date)',
  $a$case when pp.canal_paie = 'ruul' then ' · à payer via Ruul' else '' end$a$,
  $n$case when pp.canal_paie = 'ruul' then ' · à payer via Ruul' when pp.canal_paie = 'mellow' then ' · à payer via Mellow' /* 0937 */ else '' end$n$);
select pg_temp.corriger('public.parrainage_bonus_lundi(date)',
  $a$case when pp.canal_paie = 'ruul' then 'ruul' else 'upwork' end$a$,
  $n$case when pp.canal_paie in ('ruul', 'mellow') then pp.canal_paie else 'upwork' end /* 0937 */$n$);

select pg_temp.corriger('public.questionnaire_bonus_creer(uuid)',
  $a$select case when p.canal_paie = 'ruul' then 'ruul' else 'upwork' end into v_canal$a$,
  $n$select case when p.canal_paie in ('ruul', 'mellow') then p.canal_paie else 'upwork' end /* 0937 */ into v_canal$n$);

-- La carte Bonus : le canal du posteur (un bonus « ruul » d'un posteur passé sur Mellow part dans le lot Mellow).
select pg_temp.corriger('public.bonus_carte(date)',
  $a$b.canal_paie = 'ruul' or (p.upwork_contract_id is not null and uc.organisation_id = '2074065383597823773') as contrat_ok$a$,
  $n$b.canal_paie in ('ruul', 'mellow') or (p.upwork_contract_id is not null and uc.organisation_id = '2074065383597823773') as contrat_ok,
           p.canal_paie as canal_posteur /* 0937 */$n$);
select pg_temp.corriger('public.bonus_carte(date)',
  $a$'canal_paie', l.canal_paie)$a$,
  $n$'canal_paie', l.canal_paie, 'canal_posteur', l.canal_posteur /* 0937 */)$n$);
select pg_temp.corriger('public.bonus_carte(date)',
  $a$'total_ruul', coalesce((select sum(montant) from l where statut in ('a_valider', 'a_payer') and canal_paie = 'ruul'), 0),$a$,
  $n$'total_ruul', coalesce((select sum(montant) from l where statut in ('a_valider', 'a_payer') and canal_paie = 'ruul' and coalesce(canal_posteur, '') <> 'mellow'), 0),
    'total_mellow', coalesce((select sum(montant) from l where statut in ('a_valider', 'a_payer') and canal_paie in ('ruul', 'mellow') and canal_posteur = 'mellow'), 0) /* 0937 */,$n$);

-- ---------------------------------------------------------------------------------------------------------------
-- C. Nouveaux : Décisions (pastilles Mellow), suivi Mellow, chiffres par plateforme.
-- ---------------------------------------------------------------------------------------------------------------

-- Une ligne de Décisions d'un posteur Mellow : son contrat (signature sur le Hub), ses étapes Mellow, son contexte.
create or replace function public.decisions_mellow(p_posteurs uuid[])
returns table (poster_id uuid, signe_at timestamptz, invite_at timestamptz, inscrit boolean, profil_complet boolean,
               moyen_paiement boolean, pret boolean, erreur text, emails jsonb, relances jsonb, reponses jsonb, demandes jsonb,
               dernier_nudge jsonb)
language sql
stable
security definer
set search_path = public
as $$
  with p as (
    select pr.*, m.invite_at as m_invite_at, m.inscrit as m_inscrit, m.profil_complet as m_profil, m.moyen_paiement as m_moyen,
           m.pret as m_pret, m.erreur as m_erreur,
           array_remove(array[lower(h.email_perso), lower(pr.email_perso), lower(pr.ruul_email), lower(m.email), lower(pr.email)], null) as adresses
      from public.profiles pr
      left join public.hub_posteurs h on h.profile_id = pr.id
      left join public.mellow_posteurs m on m.poster_id = pr.id
     where pr.id = any(p_posteurs) and pr.canal_paie = 'mellow'
  )
  select p.id,
         coalesce((select max(rc.signe_at) from public.ruul_candidatures rc where rc.os_profile_id = p.id),
                  (select max(rc.signe_at) from public.ruul_candidatures rc where lower(rc.email) = any(p.adresses))),
         p.m_invite_at,
         coalesce(p.m_inscrit, false),
         coalesce(p.m_profil, false),
         coalesce(p.m_moyen, false),
         coalesce(p.m_pret, false),
         p.m_erreur,
         (select coalesce(jsonb_agg(jsonb_build_object('objet', e.objet, 'at', e.cree_at, 'statut', coalesce(e.dernier_evenement, e.statut))
                                    order by e.cree_at desc), '[]'::jsonb)
            from (select * from public.emails_envois e where lower(e.destinataire) = any(p.adresses)
                   order by e.cree_at desc limit 5) e),
         (select coalesce(jsonb_agg(jsonb_build_object('etape', r.etape, 'at', r.envoye_at, 'canaux', r.canaux, 'erreur', r.erreur)
                                    order by r.envoye_at desc), '[]'::jsonb)
            from (select * from public.mellow_relances r where r.poster_id = p.id order by r.envoye_at desc limit 3) r),
         (select coalesce(jsonb_agg(jsonb_build_object('canal', r.canal, 'at', r.recu_at, 'texte', left(r.texte, 160))
                                    order by r.recu_at desc), '[]'::jsonb)
            from (select * from public.posteur_reponses r where r.poster_id = p.id order by r.recu_at desc limit 2) r),
         (select coalesce(jsonb_agg(jsonb_build_object('categorie', d.categorie, 'statut', d.statut, 'at', d.cree_at, 'source', d.source,
                                                       'texte', left(coalesce(d.resume, d.texte), 140)) order by d.cree_at desc), '[]'::jsonb)
            from (select * from public.support_demandes d where d.poster_id = p.id order by d.cree_at desc limit 3) d),
         (select jsonb_build_object('at', n.envoye_at, 'canaux', n.canaux, 'erreur', coalesce(n.erreur_canal, n.slack_erreur))
            from public.nudges n where n.poster_id = p.id and n.type = 'jeudi' order by n.envoye_at desc nulls last limit 1)
    from p
   where public.is_admin();
$$;
revoke execute on function public.decisions_mellow(uuid[]) from public, anon;
grant execute on function public.decisions_mellow(uuid[]) to authenticated, service_role;

-- Le suivi Mellow par posteur (posteurs actifs payés par Mellow) : l'étape où il en est, et les chiffres en haut.
-- Étapes, dans l'ordre de Mellow : pas_invite → invite → inscrit → profil → moyen (moyen de paiement ajouté, encore
-- un blocage) → pret (inscrit + profil complet + moyen de paiement vérifié + pas de blocage, calculé par la synchro).
create or replace function public.mellow_suivi()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with p as (
    select pr.id, coalesce(nullif(btrim(concat_ws(' ', pr.prenom, pr.nom)), ''), pr.email) as nom, h.pays_code as pays,
           pr.cohorte_lundi, pr.relances_stop_at, m.email, m.invite_at, m.inscrit, m.profil_complet, m.verifie, m.carte,
           m.moyen_paiement, m.pret, m.pret_at, m.erreur, m.blocages, m.lu_at,
           case when m.poster_id is null or m.invite_at is null then 'pas_invite'
                when m.pret then 'pret'
                when not m.inscrit then 'invite'
                when not m.profil_complet then 'inscrit'
                when not (m.moyen_paiement or m.carte) then 'profil'
                else 'moyen' end as etape,
           (select count(*) from public.mellow_relances r where r.poster_id = pr.id)::int as relances,
           (select max(r.envoye_at) from public.mellow_relances r where r.poster_id = pr.id) as derniere_relance
      from public.profiles pr
      join public.user_roles ur on ur.user_id = pr.id and ur.role = 'poster'
      left join public.hub_posteurs h on h.profile_id = pr.id
      left join public.mellow_posteurs m on m.poster_id = pr.id
     where pr.is_active and pr.canal_paie = 'mellow' and not coalesce(h.exclu_suivi, false)
  )
  select jsonb_build_object(
    'chiffres', (select jsonb_build_object(
        'total', count(*),
        'pas_invites', count(*) filter (where etape = 'pas_invite'),
        'invites', count(*) filter (where etape <> 'pas_invite'),
        'inscrits', count(*) filter (where inscrit),
        'profil_complet', count(*) filter (where profil_complet),
        'moyen_paiement', count(*) filter (where moyen_paiement or carte),
        'prets', count(*) filter (where pret),
        'erreurs', count(*) filter (where erreur is not null)) from p),
    'posteurs', coalesce((select jsonb_agg(jsonb_build_object(
        'poster_id', id, 'nom', nom, 'pays', pays, 'cohorte_lundi', cohorte_lundi, 'stop_at', relances_stop_at,
        'email', email, 'invite_at', invite_at, 'inscrit', coalesce(inscrit, false), 'profil_complet', coalesce(profil_complet, false),
        'verifie', coalesce(verifie, false), 'moyen_paiement', coalesce(moyen_paiement or carte, false), 'pret', coalesce(pret, false),
        'pret_at', pret_at, 'erreur', erreur, 'blocages', blocages, 'lu_at', lu_at, 'etape', etape,
        'relances', relances, 'derniere_relance', derniere_relance)
        order by case etape when 'pas_invite' then 0 when 'invite' then 1 when 'inscrit' then 2 when 'profil' then 3
                            when 'moyen' then 4 else 5 end, nom) from p), '[]'::jsonb))
   where public.is_admin() or coalesce(auth.role(), '') = 'service_role';
$$;
revoke execute on function public.mellow_suivi() from public, anon;
grant execute on function public.mellow_suivi() to authenticated, service_role;

-- Les chiffres par plateforme (page Ruul / Mellow) : Mellow ajouté (Ruul ne compte plus que les posteurs US).
insert into public.fonctions_sauvegarde (nom, migration, def)
select x.nom, '0937', pg_get_functiondef(x.nom::regprocedure)
  from (values ('public.plateforme_chiffres()'), ('public.paie_resume_plateformes(date)')) x(nom)
 where not exists (select 1 from public.fonctions_sauvegarde s where s.nom = x.nom and s.migration = '0937');

create or replace function public.plateforme_chiffres()
returns jsonb
language sql
stable
security definer
set search_path to 'public'
as $function$
  with p as (
    select pr.id, coalesce(pr.canal_paie, 'upwork') as canal,
           case when pr.canal_paie = 'ruul' then public.ruul_etapes(pr.id) end as e,
           m.poster_id is not null and m.invite_at is not null as m_invite, coalesce(m.inscrit, false) as m_inscrit,
           coalesce(m.profil_complet, false) as m_profil, coalesce(m.moyen_paiement or m.carte, false) as m_moyen, coalesce(m.pret, false) as m_pret
      from public.profiles pr join public.user_roles ur on ur.user_id = pr.id and ur.role = 'poster'
      left join public.mellow_posteurs m on m.poster_id = pr.id
     where pr.is_active and (public.is_admin() or coalesce(auth.role(), '') = 'service_role'))
  select jsonb_build_object(
    'ruul', count(*) filter (where canal = 'ruul'),
    'upwork', count(*) filter (where canal = 'upwork'),
    'ruul_prets', count(*) filter (where canal = 'ruul' and (e->>'pret')::boolean),
    'ruul_pas_inscrits', count(*) filter (where canal = 'ruul' and not (e->>'inscrit')::boolean),
    'ruul_sans_identite', count(*) filter (where canal = 'ruul' and (e->>'inscrit')::boolean and not (e->>'identite')::boolean),
    'ruul_sans_banque', count(*) filter (where canal = 'ruul' and (e->>'inscrit')::boolean and (e->>'identite')::boolean and not (e->>'banque')::boolean),
    'ruul_pas_prets', count(*) filter (where canal = 'ruul' and not (e->>'pret')::boolean),
    'pays_refuses_ruul', count(*) filter (where canal = 'ruul' and public.ruul_pays_refuse(id)),
    'pays_refuses_upwork', count(*) filter (where canal = 'upwork' and public.ruul_pays_refuse(id)),
    -- 0937 : Mellow (tous les posteurs hors US depuis le 03/12).
    'mellow', count(*) filter (where canal = 'mellow'),
    'mellow_pas_invites', count(*) filter (where canal = 'mellow' and not m_invite),
    'mellow_pas_inscrits', count(*) filter (where canal = 'mellow' and m_invite and not m_inscrit),
    'mellow_sans_profil', count(*) filter (where canal = 'mellow' and m_inscrit and not m_profil),
    'mellow_sans_moyen', count(*) filter (where canal = 'mellow' and m_inscrit and m_profil and not m_moyen),
    'mellow_prets', count(*) filter (where canal = 'mellow' and m_pret),
    'mellow_pas_prets', count(*) filter (where canal = 'mellow' and not m_pret))
    from p;
$function$;

create or replace function public.paie_resume_plateformes(p_semaine date default null::date)
returns jsonb
language sql
stable
security definer
set search_path to 'public'
as $function$
  with s as (select coalesce(p_semaine, (date_trunc('week', (now() at time zone 'Europe/Paris')) - interval '7 days')::date) as semaine),
  ruul as (
    select count(*) filter (where (public.ruul_etapes(pr.id)->>'pret')::boolean) as prets,
           count(*) filter (where not (public.ruul_etapes(pr.id)->>'pret')::boolean) as pas_prets
      from public.profiles pr join public.user_roles ur on ur.user_id = pr.id and ur.role = 'poster'
     where pr.is_active and pr.canal_paie = 'ruul'),
  upw as (
    select count(*) filter (where ps.paye_at is null and coalesce(ps.action, 'payer') in ('payer', 'payer_moins', 'kill')
                              and coalesce(ps.statut, 'ok') = 'ok' and coalesce(ps.montant_corrige, ps.montant) > 0) as a_payer,
           count(*) filter (where ps.paye_at is null and (coalesce(ps.statut, 'ok') <> 'ok' or ps.action in ('a_verifier', 'legacy')
                              or coalesce(pr.upwork_contract_id, '') = '') and coalesce(ps.montant_corrige, ps.montant) > 0) as bloques,
           count(*) filter (where ps.paye_at is not null) as payes
      from public.paie_semaines ps join public.profiles pr on pr.id = ps.poster_id, s
     where ps.semaine = s.semaine and coalesce(pr.canal_paie, 'upwork') = 'upwork' and not coalesce(ps.exclu, false)),
  -- 0937 : Mellow : posteurs prêts / pas prêts (mellow_posteurs.pret) et les lignes du lot de la semaine (mellow_taches).
  mel as (
    select count(*) filter (where coalesce(m.pret, false)) as prets,
           count(*) filter (where not coalesce(m.pret, false)) as pas_prets
      from public.profiles pr join public.user_roles ur on ur.user_id = pr.id and ur.role = 'poster'
      left join public.mellow_posteurs m on m.poster_id = pr.id
     where pr.is_active and pr.canal_paie = 'mellow'),
  lot as (
    select count(*) filter (where t.statut = 'a_creer') as a_creer,
           count(*) filter (where t.statut not in ('a_creer', 'annulee', 'payee')) as en_cours,
           count(*) filter (where t.statut = 'payee') as payees
      from public.mellow_taches t, s
     where t.semaine = s.semaine)
  select jsonb_build_object('semaine', s.semaine,
    'ruul', jsonb_build_object('prets', ruul.prets, 'pas_prets', ruul.pas_prets),
    'upwork', jsonb_build_object('a_payer', upw.a_payer, 'bloques', upw.bloques, 'payes', upw.payes),
    'mellow', jsonb_build_object('prets', mel.prets, 'pas_prets', mel.pas_prets, 'a_creer', lot.a_creer, 'en_cours', lot.en_cours, 'payees', lot.payees))
    from s, ruul, upw, mel, lot
   where public.is_admin() or coalesce(auth.role(), '') = 'service_role';
$function$;
