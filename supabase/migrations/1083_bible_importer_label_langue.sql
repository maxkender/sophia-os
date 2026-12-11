-- 1083 (11/12, Max) : depuis « Propositions », « À importer » demande le label et la langue avant de faire,
-- préremplis (le label proposé par l'éclaireur, la langue de la proposition), comme « Prochain batch » demande déjà
-- le label.
--
-- `sources_candidats_vers_bible` :
--   * « a_importer » avec `p_choisir` : le compte arrive sous le bloc choisi (`p_carte`), ou sans label si `p_carte`
--     est nul. Revient sur le point 2 de 0997 (« À importer » toujours sans label) : c'est l'admin qui choisit, dans
--     la fenêtre. Sans `p_choisir` (anciens appels), « a_importer » arrive toujours sans label, comme avant.
--   * `p_langue` (nouveau, facultatif) : la langue des TikToks du compte, choisie dans la fenêtre. Nulle : celle déjà
--     connue du compte, sinon celle de la proposition (comme avant).
--   * Le reste ne change pas. Base : la définition en production (0997, plus la fiche de style de 1014).
--
-- La signature change (un paramètre de plus) : l'ancienne est supprimée, sinon PostgREST ne saurait pas laquelle
-- appeler. Les appels existants (2 ou 4 paramètres nommés) passent tels quels.
--
-- ⏳ À appliquer (MCP) avant de mettre le front en ligne : il envoie `p_langue`, que l'ancienne signature ne connaît pas.
--
-- Retour arrière : supprimer la fonction à 5 paramètres et remettre la définition de 0997 (+ style_profile, 1014).

set lock_timeout = '5s';

drop function if exists public.sources_candidats_vers_bible(uuid, text, uuid, boolean);

create function public.sources_candidats_vers_bible(
  p_id uuid, p_etape text default 'a_importer', p_carte uuid default null, p_choisir boolean default false,
  p_langue text default null)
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
  if not public.is_admin_strict() then
    raise exception 'réservé à l''admin' using errcode = '42501';
  end if;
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
     set statut = 'valide', raison_refus = null, decide_par = auth.uid(), decide_le = now(), updated_at = now(),
         label_id = case when v_choisir and v_label is not null then v_label else label_id end
   where id = p_id;

  return jsonb_build_object('bible_id', v_bible, 'handle', c.handle_tiktok, 'deja', v_deja, 'carte_id', v_carte, 'etape', p_etape,
                            'miniatures', coalesce(v_statut, 'a_faire'));
end;
$function$;

comment on function public.sources_candidats_vers_bible(uuid, text, uuid, boolean, text) is
  'Bible (0766, 0767, 0768, 0997, 1014, 1083) : une proposition de l''agent éclaireur devient un compte de la Bible. Avec p_choisir, sous le bloc p_carte choisi (nul : sans label), pour « a_importer » comme pour « prochain_batch » (1083). Sans p_choisir : « a_importer » sans label (0997), « prochain_batch » sous la carte du label proposé. p_langue : la langue choisie (nulle : celle connue du compte, sinon de la proposition). Les miniatures déjà copiées des posts d''exemple et la fiche de style suivent. La proposition passe valide. Rend {bible_id, handle, deja, carte_id, etape, miniatures}.';

revoke all on function public.sources_candidats_vers_bible(uuid, text, uuid, boolean, text) from public, anon;
grant execute on function public.sources_candidats_vers_bible(uuid, text, uuid, boolean, text) to authenticated;
