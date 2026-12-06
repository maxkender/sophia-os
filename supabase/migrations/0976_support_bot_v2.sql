-- 0976 (05/12, Max : « le support est trop bête… il comprend tout le contexte, il voit les captures et il agit au lieu de
-- juste parler ») : le nouveau bot support (v2), derrière le réglage support_bot_v2 inséré à {"mode": "off"}.
-- Ajout seulement :
--   1. les réglages support_bot_v2 ({"mode": "off" | "simulation" | "on"}) et support_bot_v2_actions ({"mode": "off" | "on"}),
--      insérés ÉTEINTS (rien ne change en production tant que Max ne les allume pas) ;
--   2. la table support_v2_simulations : ce que le v2 aurait répondu / décidé (mode simulation, évaluation), sans rien envoyer ;
--   3. la fonction support_fiche_v2(poster) : la fiche complète du posteur lue à chaque réponse (pays, langue, canal de paie,
--      Mellow détaillé, comptes et warm-up, posts de la semaine, prochain paiement, dernières demandes et nos réponses).

insert into public.reglages (cle, valeur) values
  ('support_bot_v2', '{"mode": "off"}'::jsonb),
  ('support_bot_v2_actions', '{"mode": "off"}'::jsonb)
on conflict (cle) do nothing;

create table if not exists public.support_v2_simulations (
  id uuid primary key default gen_random_uuid(),
  cree_at timestamptz not null default now(),
  -- simulation : à côté de l'ancien bot (rien n'est envoyé) ; eval : jeu de test ; on : le v2 a vraiment répondu.
  mode text not null check (mode in ('simulation', 'eval', 'on')),
  canal text,
  poster_id uuid references public.profiles(id) on delete set null,
  demande_id uuid references public.support_demandes(id) on delete set null,
  -- Le message qui a déclenché le passage (wamid WhatsApp, ts Slack, id de demande Help) : une fois par message.
  message_ref text,
  eval_cas text,
  -- La conversation lue (données sensibles masquées), la décision du modèle, la réponse finale, les contrôles.
  conversation jsonb not null default '[]'::jsonb,
  decision jsonb not null default '{}'::jsonb,
  reponse text,
  niveau text,
  prive boolean,
  action jsonb,
  controle jsonb,
  ancienne_reponse text,
  duree_ms integer,
  erreur text
);

create unique index if not exists support_v2_simulations_ref on public.support_v2_simulations (mode, message_ref) where message_ref is not null;
create index if not exists support_v2_simulations_cree on public.support_v2_simulations (cree_at desc);
create index if not exists support_v2_simulations_poster on public.support_v2_simulations (poster_id, cree_at desc);

alter table public.support_v2_simulations enable row level security;
drop policy if exists support_v2_simulations_admin on public.support_v2_simulations;
create policy support_v2_simulations_admin on public.support_v2_simulations for select using (public.is_admin());
revoke all on public.support_v2_simulations from anon;
grant select on public.support_v2_simulations to authenticated;

create or replace function public.support_fiche_v2(p_poster uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $function$
declare
  pr public.profiles%rowtype;
  v_jour date := (now() at time zone 'Europe/Paris')::date;
  v_lundi date := date_trunc('week', (now() at time zone 'Europe/Paris'))::date;
  v_base jsonb;
  v_tarif numeric;
  v_comptes integer;
  v_semaine jsonb;
  v_payee date;
begin
  if coalesce(auth.role(), '') <> 'service_role' and not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  select * into pr from public.profiles where id = p_poster;
  if not found then return null; end if;
  v_base := public.support_fiche(p_poster);
  v_tarif := nullif(v_base ->> 'tarif', '')::numeric;
  -- La semaine payée au prochain paiement : la semaine en cours, ou sa première semaine s'il n'a pas encore commencé.
  v_payee := greatest(v_lundi, coalesce(pr.cohorte_lundi, v_lundi));
  select count(*) into v_comptes from public.comptes c where c.poster_id = p_poster and c.is_active and coalesce(c.type_compte, 'perso') = 'perso';
  select jsonb_build_object('semaine', ps.semaine, 'prevus', ps.prevus, 'faits', ps.faits, 'manques', ps.manques, 'nb_comptes', ps.nb_comptes,
                            'tarif', ps.tarif, 'montant', coalesce(ps.montant_corrige, ps.montant), 'statut', ps.statut, 'calcule_at', ps.calcule_at)
    into v_semaine
    from public.paie_semaines ps where ps.poster_id = p_poster and ps.semaine = v_payee limit 1;

  return jsonb_build_object(
    'base', v_base,
    'profil', jsonb_build_object(
      'prenom', pr.prenom,
      'langues', to_jsonb(pr.langues),
      'langue_comptes', (select jsonb_agg(distinct c.langue) from public.comptes c where c.poster_id = p_poster and c.is_active),
      'canal_paie', coalesce(pr.canal_paie, 'upwork'),
      'actif', pr.is_active,
      'debut', pr.cohorte_lundi,
      'premiere_connexion', pr.premiere_connexion_at,
      'slack_relie', pr.slack_user_id is not null,
      'whatsapp', (select jsonb_build_object('connu', true, 'optin', pc.whatsapp_optin_at is not null, 'stop', pc.whatsapp_optout_at is not null)
                     from public.posteur_contacts pc where pc.poster_id = p_poster and pc.whatsapp_e164 is not null order by pc.maj_at desc limit 1)
    ),
    'mellow', (select jsonb_build_object(
        'email_invitation', m.email, 'invite_at', coalesce(m.mellow_invite_at, m.invite_at), 'inscrit', m.inscrit,
        'email_confirme', m.email_confirme, 'tel_confirme', m.tel_confirme, 'profil_complet', m.profil_complet, 'verifie', m.verifie,
        'carte', m.carte, 'moyen_paiement', m.moyen_paiement, 'contrat_signe', m.contrat_signe, 'pret', m.pret, 'pret_at', m.pret_at,
        'blocages', m.blocages, 'lu_chez_mellow_at', m.lu_at, 'erreur', m.erreur)
      from public.mellow_posteurs m where m.poster_id = p_poster),
    'comptes', coalesce((select jsonb_agg(jsonb_build_object(
        'handle', c.handle_tiktok, 'actif', c.is_active, 'langue', c.langue, 'demarre_le', c.demarre_le, 'premiers_posts_le', c.premiers_posts_le,
        'warmup_debut', c.warmup_started_at, 'warmup_fin', c.warmup_ends_at,
        'warmup_jours_restants', case when c.warmup_ends_at is null then null else greatest(0, ceil(extract(epoch from (c.warmup_ends_at - now())) / 86400))::int end,
        'warmup_pret', public.compte_pret(c.id),
        'abonnements_releves', w.abonnements, 'compte_tiktok_trouve', w.existe, 'releve_at', w.releve_at,
        'non_renouveler', c.non_renouveler) order by c.created_at)
      from public.comptes c
      left join lateral (select x.existe, x.abonnements, x.releve_at from public.ckd_warmup_releves x
                          where x.compte_id = c.id and x.existe is not null order by x.releve_at desc limit 1) w on true
      where c.poster_id = p_poster and coalesce(c.type_compte, 'perso') = 'perso' and (c.is_active or c.created_at > now() - interval '30 days')), '[]'::jsonb),
    'posts_semaine', jsonb_build_object(
      'lundi', v_lundi,
      'aujourdhui', v_jour,
      'liste', coalesce((select jsonb_agg(jsonb_build_object(
          'post_id', p.id, 'compte', c.handle_tiktok, 'prevu', p.date_publication_prevue, 'publie_at', p.publie_at,
          'lien', p.publie_url,
          'etat', case when p.publie_at is not null and p.publie_url is not null and p.publie_url !~* 'tiktok\.com' then 'lien_casse'
                       when p.publie_at is not null then 'fait'
                       when p.date_publication_prevue < v_jour then 'manque'
                       when p.date_publication_prevue = v_jour then 'aujourd_hui'
                       else 'a_venir' end,
          'son', p.musique_titre, 'son_lien', p.musique_url is not null, 'erreur', left(p.pipeline_erreur, 200)) order by p.date_publication_prevue, c.handle_tiktok)
        from public.posts p join public.comptes c on c.id = p.compte_id
        where c.poster_id = p_poster and p.pipeline_statut = 'done' and not coalesce(p.est_test, false)
          and p.date_publication_prevue between v_lundi - 7 and v_lundi + 6), '[]'::jsonb)
    ),
    -- Mellow et Upwork : chaque lundi pour la semaine qui vient de finir. Ruul : quand les semaines validées atteignent le
    -- minimum du prestataire (date inconnue ici : voir ses lignes de paie).
    'prochain_paiement', jsonb_build_object(
      'date', case when pr.canal_paie = 'ruul' then null else v_payee + 7 end,
      'pour_la_semaine_du', v_payee,
      'pas_encore_commence', coalesce(pr.cohorte_lundi > v_lundi, false),
      'canal', coalesce(pr.canal_paie, 'upwork'),
      'tarif_semaine_par_compte', v_tarif,
      'comptes_actifs', v_comptes,
      'montant_prevu_si_tous_les_posts_faits', case when v_tarif is null then null else v_tarif * greatest(v_comptes, 1) end,
      'calcul_de_la_semaine', v_semaine
    ),
    'paie_semaines', coalesce((select jsonb_agg(jsonb_build_object('semaine', ps.semaine, 'prevus', ps.prevus, 'faits', ps.faits, 'manques', ps.manques,
                                                                    'montant', coalesce(ps.montant_corrige, ps.montant), 'statut', ps.statut, 'paye_at', ps.paye_at,
                                                                    'raison', left(ps.raison, 200)) order by ps.semaine desc)
                                 from (select * from public.paie_semaines x where x.poster_id = p_poster order by x.semaine desc limit 5) ps), '[]'::jsonb),
    'demandes_support', coalesce((select jsonb_agg(jsonb_build_object(
        'id', d.id, 'at', d.cree_at, 'canal', d.source, 'statut', d.statut, 'niveau', d.niveau, 'categorie', d.categorie,
        'texte', left(d.texte, 300), 'notre_reponse', left(d.bot_reponse, 500),
        'echanges', coalesce((select jsonb_agg(jsonb_build_object('de', m.auteur, 'at', m.cree_at, 'texte', left(m.texte, 400)) order by m.cree_at)
                                from (select * from public.support_messages x where x.demande_id = d.id order by x.cree_at desc limit 8) m), '[]'::jsonb))
        order by d.cree_at desc)
      from (select * from public.support_demandes y where y.poster_id = p_poster order by y.cree_at desc limit 10) d), '[]'::jsonb)
  );
end;
$function$;

revoke all on function public.support_fiche_v2(uuid) from public, anon;
grant execute on function public.support_fiche_v2(uuid) to authenticated, service_role;
