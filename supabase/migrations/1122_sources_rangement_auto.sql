-- 17/12 (Max) : « chaque jour, après le passage de l'éclaireur, tu ranges les posts nouveaux si y'en a. et tu
-- t'adaptes en fonction du tri effectué (mettre en "plus tard" signifie grosso modo pas adapté) ».
--
-- Le rangeur (rangeur/AGENT.md, tâche planifiée du matin) range les propositions nouvelles des éclaireurs comme Max
-- les rangerait : dans la Bible (« À importer » ou « Prochain batch », sous un bloc : le label de la carte, Idées →
-- Autre, Label podz à créer de l'app) ou en « Plus tard » (pas adapté). Il ne refuse jamais. Il apprend des décisions
-- des humains (decide_par rempli) et de leurs corrections de ses propres rangements.
--
-- Un rangement du rangeur se lit sur la carte (rangement_auto_*) ; decide_par reste vide : ce n'est pas un humain.
-- Il se corrige comme les autres (remettre à décider, passer dans la Bible, sortir de la Bible).
-- Les fonctions du rangeur ne s'appellent qu'avec la clé de service (ni anon, ni un admin connecté).

alter table public.sources_candidats
  add column if not exists rangement_auto text,
  add column if not exists rangement_auto_carte uuid references public.labels_proposes(id) on delete set null,
  add column if not exists rangement_auto_raison text,
  add column if not exists rangement_auto_le timestamptz;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'sources_candidats_rangement_auto_check') then
    alter table public.sources_candidats add constraint sources_candidats_rangement_auto_check
      check (rangement_auto is null or rangement_auto in ('a_importer', 'prochain_batch', 'plus_tard'));
  end if;
end $$;

create index if not exists sources_candidats_rangement_auto_le_idx
  on public.sources_candidats (rangement_auto_le) where rangement_auto_le is not null;

-- Un passage du rangeur : quand, ce qu'il a rangé, son compte rendu (affiché en tête de « Propositions »).
create table if not exists public.sources_rangements (
  id uuid primary key default gen_random_uuid(),
  debut timestamptz not null default now(),
  depuis timestamptz not null,
  fin timestamptz,
  cartes integer not null default 0,
  a_importer integer not null default 0,
  prochain_batch integer not null default 0,
  plus_tard integer not null default 0,
  compte_rendu text
);
alter table public.sources_rangements enable row level security;
drop policy if exists sources_rangements_admin on public.sources_rangements;
create policy sources_rangements_admin on public.sources_rangements for select using (public.is_admin());

-- ─── La mise dans la Bible, sans le contrôle d'admin : appelée par la fonction des admins et par le rangeur ───
-- Même corps que sources_candidats_vers_bible (1083, 1014) ; `p_par` : qui décide (null : le rangeur).
create or replace function public.sources_candidats_vers_bible_interne(
  p_id uuid, p_etape text, p_carte uuid, p_choisir boolean, p_langue text, p_par uuid)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  c public.sources_candidats;
  -- 0997 : « À importer » sans choix arrive sans label. 1083 : avec un choix, le bloc choisi (ou aucun).
  v_choisir boolean := p_choisir or p_etape = 'a_importer';
  v_choisie uuid := case when p_etape = 'a_importer' and not p_choisir then null else p_carte end;
  v_langue text := nullif(lower(btrim(coalesce(p_langue, ''))), '');
  v_carte uuid;
  v_label uuid;
  v_apps uuid[] := '{}';
  v_bible uuid;
  v_deja boolean := false;
  v_posts jsonb;
  v_statut text;
begin
  if p_etape not in ('a_importer', 'prochain_batch') then
    raise exception 'bible : étape inconnue (%)', p_etape;
  end if;
  if v_langue is not null and v_langue !~ '^[a-z]{2,3}(-[a-z0-9]{2,4})?$' then
    raise exception 'bible : langue inconnue (%)', p_langue;
  end if;

  select * into c from sources_candidats where id = p_id for update;
  if c.id is null then
    raise exception 'bible : proposition introuvable';
  end if;
  if c.statut not in ('propose', 'plus_tard') then
    raise exception 'bible : @% est déjà décidée', c.handle_tiktok;
  end if;
  if exists (select 1 from comptes_reference where public.bible_handle(handle_tiktok) = c.handle_tiktok) then
    raise exception 'bible : @% est déjà une source', c.handle_tiktok;
  end if;

  if v_choisir then
    if v_choisie is not null then
      select id, label_id, application_ids into v_carte, v_label, v_apps
        from labels_proposes where id = v_choisie and statut <> 'refuse';
      if v_carte is null then
        raise exception 'bible : bloc introuvable';
      end if;
    end if;
  elsif c.sorte = 'label' and c.label_id is not null then
    v_carte := public.bible_carte_du_label_interne(c.label_id);
    select label_id, application_ids into v_label, v_apps from labels_proposes where id = v_carte;
  end if;

  select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
           'url', x->>'url', 'vues', x->'vues', 'miniature_url', x->>'miniature_url', 'miniature_path', x->>'miniature_path'))), '[]'::jsonb)
    into v_posts
    from (select value from jsonb_array_elements(coalesce(c.exemples, '[]'::jsonb)) where coalesce(value->>'url', '') <> '' limit 3) t(x);
  v_statut := case
    when jsonb_array_length(v_posts) > 0
     and not exists (select 1 from jsonb_array_elements(v_posts) p where coalesce(p->>'miniature_url', '') = '') then 'ok'
    else 'a_faire' end;

  select id into v_bible from bible_comptes where handle = c.handle_tiktok for update;
  if v_bible is not null then
    v_deja := true;
    update bible_comptes
       set supprime_at = null, etape = p_etape, etape_at = now(),
           label_propose_id = case when v_choisir then v_carte else coalesce(label_propose_id, v_carte) end,
           label_id = case when v_choisir then v_label else coalesce(label_id, v_label) end,
           application_ids = case when v_choisir then coalesce(v_apps, '{}'::uuid[]) else application_ids end,
           -- 1083 : la langue choisie dans la fenêtre l'emporte.
           langue = coalesce(v_langue, langue, c.langue),
           -- 1014 : la fiche de style de l'éclaireur suit la proposition.
           style_profile = coalesce(style_profile, c.style_profile),
           posts = case when v_statut = 'ok' and not exists (
                     select 1 from jsonb_array_elements(coalesce(posts, '[]'::jsonb)) p where coalesce(p->>'miniature_url', '') <> '')
                   then v_posts else posts end,
           miniatures_statut = case when v_statut = 'ok' and not exists (
                     select 1 from jsonb_array_elements(coalesce(posts, '[]'::jsonb)) p where coalesce(p->>'miniature_url', '') <> '')
                   then 'ok' else miniatures_statut end
     where id = v_bible
     returning miniatures_statut into v_statut;
  else
    insert into bible_comptes (handle, profil_url, statut, etape, etape_at, label_propose_id, label_id, application_ids, apps_attente,
                               langue, note_import, abonnes, vues_mediane, meilleur_post_vues, posts, miniatures_statut, style_profile)
    values (c.handle_tiktok, 'https://www.tiktok.com/@' || c.handle_tiktok, 'a_trier', p_etape, now(), v_carte, v_label,
            coalesce(v_apps, '{}'::uuid[]), '{}',
            coalesce(v_langue, c.langue), nullif(btrim(coalesce(c.note, '')), ''),
            (c.chiffres->>'abonnes')::numeric::integer, (c.chiffres->>'vues_mediane')::numeric::integer, (c.chiffres->>'vues_max')::numeric::integer,
            v_posts, v_statut, c.style_profile)
    returning id into v_bible;
  end if;

  -- Le label retenu par l'admin se lit aussi sur la proposition : l'agent éclaireur relit ses décisions.
  update sources_candidats
     set statut = 'valide', raison_refus = null, decide_par = p_par, decide_le = now(), updated_at = now(),
         label_id = case when v_choisir and v_label is not null then v_label else label_id end
   where id = p_id;

  return jsonb_build_object('bible_id', v_bible, 'handle', c.handle_tiktok, 'deja', v_deja, 'carte_id', v_carte, 'etape', p_etape,
                            'miniatures', coalesce(v_statut, 'a_faire'));
end;
$function$;

revoke all on function public.sources_candidats_vers_bible_interne(uuid, text, uuid, boolean, text, uuid) from public, anon, authenticated;

-- La fonction des admins (page Bible → Propositions) : le contrôle, puis le même corps.
create or replace function public.sources_candidats_vers_bible(
  p_id uuid, p_etape text default 'a_importer', p_carte uuid default null, p_choisir boolean default false, p_langue text default null)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  if not public.is_admin_strict() then
    raise exception 'réservé à l''admin' using errcode = '42501';
  end if;
  return public.sources_candidats_vers_bible_interne(p_id, p_etape, p_carte, p_choisir, p_langue, auth.uid());
end;
$function$;

-- ─── Le rangeur ───

-- Réservé à la clé de service : ni un visiteur, ni un admin connecté (eux décident dans la page).
create or replace function public.sources_rangeur_garde()
returns void
language plpgsql
stable
set search_path to 'public'
as $function$
begin
  if coalesce(auth.role(), '') in ('anon', 'authenticated') then
    raise exception 'réservé au rangeur (clé de service)' using errcode = '42501';
  end if;
end;
$function$;

-- Ouvre un passage : les cartes nouvelles depuis le dernier passage fini (le premier : les dernières 24 h), à
-- décider et jamais rangées, avec ce qu'il faut pour les juger, et les blocs où les ranger.
create or replace function public.sources_rangement_commencer()
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_depuis timestamptz;
  v_id uuid;
begin
  perform public.sources_rangeur_garde();
  select max(debut) into v_depuis from sources_rangements where fin is not null;
  v_depuis := coalesce(v_depuis, now() - interval '24 hours');
  insert into sources_rangements (depuis) values (v_depuis) returning id into v_id;

  return jsonb_build_object(
    'rangement_id', v_id,
    'depuis', v_depuis,
    'cartes', coalesce((
      select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
               'id', c.id, 'handle', c.handle_tiktok, 'langue', c.langue, 'sorte', c.sorte,
               'label_id', c.label_id, 'label', l.nom,
               'apps_du_label', (select jsonb_agg(a.nom order by a.nom) from label_applications la
                                  join applications a on a.id = la.application_id where la.label_id = c.label_id),
               'label_100_podz', exists (select 1 from labels_100_podz v where v.label_id = c.label_id),
               'concept', c.concept, 'pourquoi', c.pourquoi, 'risques', c.risques, 'note', c.note,
               'score', c.score, 'chiffres', c.chiffres, 'piste', c.piste, 'agent', c.agent,
               'sujet', s.sujet, 'consigne_du_sujet', s.consigne,
               'exemples', (select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('url', e->>'url', 'vues', e->'vues', 'accroche', e->>'accroche',
                                                                                'slides', left((e->'slides')::text, 600))))
                              from jsonb_array_elements(coalesce(c.exemples, '[]'::jsonb)) e),
               'fiche_style', c.style_profile,
               'deposee_le', c.created_at))
             order by c.created_at)
        from sources_candidats c
        left join labels l on l.id = c.label_id
        left join sources_sujets s on s.id = c.sujet_id
       where c.statut = 'propose' and c.rangement_auto_le is null and c.created_at > v_depuis), '[]'::jsonb),
    'blocs', jsonb_build_object(
      -- Les blocs où les humains ont mis des propositions ces 30 derniers jours (le rangeur range comme eux).
      'recents', coalesce((
        select jsonb_agg(jsonb_build_object('carte_id', x.id, 'nom', x.nom, 'titre', x.titre, 'label', x.label, 'section', x.section, 'n', x.n)
                         order by x.n desc)
          from (select lp.id, lp.nom, lp.titre, l.nom as label, lp.section, count(*) as n
                  from sources_candidats c
                  join bible_comptes b on b.handle = c.handle_tiktok
                  join labels_proposes lp on lp.id = b.label_propose_id and lp.statut <> 'refuse'
                  left join labels l on l.id = lp.label_id
                 where c.decide_par is not null and c.statut = 'valide' and c.decide_le > now() - interval '30 days'
                 group by lp.id, lp.nom, lp.titre, l.nom, lp.section) x), '[]'::jsonb),
      'idees_autre', (select id from labels_proposes where nom = 'autre_idee' and statut <> 'refuse' limit 1),
      'podz_a_creer', coalesce((
        select jsonb_agg(jsonb_build_object('app', a.nom, 'slug', a.slug, 'carte_id', lp.id) order by a.nom)
          from labels_proposes lp
          join applications a on lp.nom = 'label_podz_a_creer_' || a.slug
         where lp.statut <> 'refuse'), '[]'::jsonb)));
end;
$function$;

-- Ce que les humains ont décidé (les `p_jours` derniers jours) et ce qu'ils ont corrigé des rangements du rangeur.
create or replace function public.sources_rangement_lecons(p_jours integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $function$
declare
  v_depuis timestamptz := now() - make_interval(days => greatest(coalesce(p_jours, 30), 1));
begin
  perform public.sources_rangeur_garde();
  return jsonb_build_object(
    -- Par label : combien de cartes mises dans la Bible, à plus tard, refusées, et vers quelle étape.
    'par_label', coalesce((
      select jsonb_agg(x order by x->>'label') from (
        select jsonb_build_object(
                 'label', coalesce(l.nom, '(sans label : concept)'),
                 'dans_la_bible', count(*) filter (where c.statut = 'valide'),
                 'prochain_batch', count(*) filter (where c.statut = 'valide' and b.etape = 'prochain_batch'),
                 'plus_tard', count(*) filter (where c.statut = 'plus_tard'),
                 'refuse', count(*) filter (where c.statut = 'refuse')) as x
          from sources_candidats c
          left join labels l on l.id = c.label_id
          left join bible_comptes b on b.handle = c.handle_tiktok
         where c.decide_par is not null and c.decide_le > v_depuis
         group by l.nom) t), '[]'::jsonb),
    -- Les décisions une à une, les plus récentes d'abord (300 au plus).
    'decisions', coalesce((
      select jsonb_agg(d order by (d->>'le') desc) from (
        select jsonb_strip_nulls(jsonb_build_object(
                 'handle', c.handle_tiktok, 'le', c.decide_le, 'sorte', c.sorte, 'label', l.nom, 'concept', c.concept,
                 'langue', c.langue, 'score', c.score,
                 'chiffres', c.chiffres - 'releve_le' - 'periode' - 'du' - 'au' - 'releves' - 'releve',
                 'pourquoi', left(c.pourquoi, 240), 'risques', left(c.risques, 160), 'note', left(c.note, 160),
                 'decision', case when c.statut = 'valide' then coalesce(b.etape, 'valide') else c.statut end,
                 'bloc', lp.nom, 'bloc_titre', lp.titre, 'raison_refus', c.raison_refus)) as d
          from sources_candidats c
          left join labels l on l.id = c.label_id
          left join bible_comptes b on b.handle = c.handle_tiktok
          left join labels_proposes lp on lp.id = b.label_propose_id
         where c.decide_par is not null and c.decide_le > v_depuis and c.statut in ('valide', 'plus_tard', 'refuse')
         order by c.decide_le desc
         limit 300) t), '[]'::jsonb),
    -- Les rangements du rangeur que les humains ont changés depuis : ses erreurs.
    'corrections', coalesce((
      select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
               'handle', c.handle_tiktok, 'range_le', c.rangement_auto_le, 'sorte', c.sorte, 'label', l.nom, 'concept', c.concept,
               'langue', c.langue, 'score', c.score, 'chiffres', c.chiffres - 'releve_le' - 'periode' - 'du' - 'au' - 'releves' - 'releve',
               'range_en', c.rangement_auto, 'range_bloc', lpa.nom, 'raison_du_rangeur', c.rangement_auto_raison,
               'maintenant', case
                 when c.statut = 'valide' and b.supprime_at is not null then 'sorti de la Bible'
                 when c.statut = 'valide' then coalesce(b.etape, 'valide')
                 else c.statut end,
               'bloc_maintenant', lpb.nom, 'raison_refus', c.raison_refus))
             order by c.rangement_auto_le desc)
        from sources_candidats c
        left join labels l on l.id = c.label_id
        left join bible_comptes b on b.handle = c.handle_tiktok
        left join labels_proposes lpa on lpa.id = c.rangement_auto_carte
        left join labels_proposes lpb on lpb.id = b.label_propose_id
       where c.rangement_auto_le > v_depuis
         and (c.decide_par is not null
              or c.statut is distinct from case when c.rangement_auto = 'plus_tard' then 'plus_tard' else 'valide' end
              or (c.rangement_auto <> 'plus_tard' and (b.id is null or b.supprime_at is not null
                    or b.label_propose_id is distinct from c.rangement_auto_carte
                    or (b.etape <> 'importe' and b.etape is distinct from c.rangement_auto))))), '[]'::jsonb),
    -- Ce qu'il a rangé sans que personne n'y touche (combien), pour juger de sa justesse.
    'ranges_sans_correction', (
      select count(*) from sources_candidats c
       where c.rangement_auto_le > v_depuis and c.decide_par is null
         and c.statut = case when c.rangement_auto = 'plus_tard' then 'plus_tard' else 'valide' end));
end;
$function$;

-- Range une carte. `p_rangement` : a_importer, prochain_batch (dans la Bible, sous `p_carte` ; sans bloc donné, une
-- carte de label va sous le bloc de son label) ou plus_tard. Ne touche qu'une carte encore à décider et jamais rangée.
-- Rend { ok, ... } ou { ok: false, erreur } sans lever : le passage continue avec les autres cartes.
create or replace function public.sources_candidats_ranger_auto(
  p_id uuid, p_rangement text, p_raison text, p_carte uuid default null)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  c public.sources_candidats;
  v_carte uuid := p_carte;
  v_raison text := left(nullif(btrim(coalesce(p_raison, '')), ''), 300);
  r jsonb;
begin
  perform public.sources_rangeur_garde();
  if p_rangement not in ('a_importer', 'prochain_batch', 'plus_tard') then
    return jsonb_build_object('ok', false, 'erreur', 'rangement inconnu : ' || coalesce(p_rangement, 'rien'));
  end if;
  if v_raison is null then
    return jsonb_build_object('ok', false, 'erreur', 'une raison est demandée');
  end if;

  select * into c from sources_candidats where id = p_id for update;
  if c.id is null then
    return jsonb_build_object('ok', false, 'erreur', 'proposition introuvable');
  end if;
  if c.statut <> 'propose' or c.rangement_auto_le is not null then
    return jsonb_build_object('ok', false, 'erreur', '@' || c.handle_tiktok || ' : déjà décidée ou déjà rangée');
  end if;

  if p_rangement = 'plus_tard' then
    update sources_candidats
       set statut = 'plus_tard', raison_refus = null, decide_par = null, decide_le = now(), updated_at = now(),
           rangement_auto = 'plus_tard', rangement_auto_carte = null, rangement_auto_raison = v_raison, rangement_auto_le = now()
     where id = p_id;
    return jsonb_build_object('ok', true, 'handle', c.handle_tiktok, 'rangement', 'plus_tard');
  end if;

  begin
    if v_carte is null and c.sorte = 'label' and c.label_id is not null then
      v_carte := public.bible_carte_du_label_interne(c.label_id);
    end if;
    if v_carte is null then
      return jsonb_build_object('ok', false, 'erreur', '@' || c.handle_tiktok || ' : choisis un bloc (concept sans label)');
    end if;
    r := public.sources_candidats_vers_bible_interne(p_id, p_rangement, v_carte, true, null, null);
  exception when others then
    return jsonb_build_object('ok', false, 'erreur', sqlerrm);
  end;

  update sources_candidats
     set rangement_auto = p_rangement, rangement_auto_carte = v_carte, rangement_auto_raison = v_raison, rangement_auto_le = now()
   where id = p_id;
  return jsonb_build_object('ok', true, 'handle', c.handle_tiktok, 'rangement', p_rangement, 'carte_id', v_carte,
                            'bible_id', r->'bible_id', 'miniatures', r->'miniatures');
end;
$function$;

-- Ferme un passage : ses chiffres (ce qu'il a rangé depuis son début) et son compte rendu.
create or replace function public.sources_rangement_finir(p_id uuid, p_compte_rendu text)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_debut timestamptz;
  v jsonb;
begin
  perform public.sources_rangeur_garde();
  select debut into v_debut from sources_rangements where id = p_id;
  if v_debut is null then
    raise exception 'rangement introuvable';
  end if;
  update sources_rangements r
     set fin = now(),
         cartes = x.n, a_importer = x.ai, prochain_batch = x.pb, plus_tard = x.pt,
         compte_rendu = left(nullif(btrim(coalesce(p_compte_rendu, '')), ''), 4000)
    from (select count(*)::int as n,
                 count(*) filter (where rangement_auto = 'a_importer')::int as ai,
                 count(*) filter (where rangement_auto = 'prochain_batch')::int as pb,
                 count(*) filter (where rangement_auto = 'plus_tard')::int as pt
            from sources_candidats where rangement_auto_le >= v_debut) x
   where r.id = p_id
  returning jsonb_build_object('cartes', r.cartes, 'a_importer', r.a_importer, 'prochain_batch', r.prochain_batch, 'plus_tard', r.plus_tard)
    into v;
  return v;
end;
$function$;

revoke all on function public.sources_rangeur_garde() from public, anon, authenticated;
revoke all on function public.sources_rangement_commencer() from public, anon, authenticated;
revoke all on function public.sources_rangement_lecons(integer) from public, anon, authenticated;
revoke all on function public.sources_candidats_ranger_auto(uuid, text, text, uuid) from public, anon, authenticated;
revoke all on function public.sources_rangement_finir(uuid, text) from public, anon, authenticated;
grant execute on function public.sources_rangeur_garde() to service_role;
grant execute on function public.sources_rangement_commencer() to service_role;
grant execute on function public.sources_rangement_lecons(integer) to service_role;
grant execute on function public.sources_candidats_ranger_auto(uuid, text, text, uuid) to service_role;
grant execute on function public.sources_rangement_finir(uuid, text) to service_role;
grant execute on function public.sources_candidats_vers_bible_interne(uuid, text, uuid, boolean, text, uuid) to service_role;
