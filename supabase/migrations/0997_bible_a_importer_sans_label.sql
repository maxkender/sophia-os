-- 0997 : Bible, une proposition passée dans « À importer » arrive TOUJOURS sans label, avec ses miniatures.
--
-- 7/12 (Max) : « quand je passe un compte de Propositions à À importer, les images de couverture rechargent » et
-- « quand je passe de Propositions à À importer il faut TOUJOURS mettre en sans label, jamais dans un label ».
--
-- 1. Les miniatures. `sources_candidats_vers_bible` (0768) recopiait les posts d'exemple de la proposition (url,
--    vues) mais pas leurs miniatures, déjà copiées dans medias/bible/<handle>/ par l'aperçu des propositions
--    (fonction `bible`, `miniatures_propositions`). Le compte arrivait en `miniatures_statut = 'a_faire'` et la page
--    relançait un relevé Apify (`miniatures`) : la tuile tournait, puis changeait d'images. Désormais `miniature_url`
--    et `miniature_path` suivent ; si les posts recopiés ont tous leur miniature, le compte arrive en `ok` et rien
--    n'est relancé (la page ne relève que si le résultat dit `miniatures = 'a_faire'`). Un compte déjà dans la Bible
--    sans aucune miniature prend aussi celles de la proposition.
-- 2. « À importer » = sans label, quoi que propose l'agent éclaireur (et même si le compte était déjà dans la Bible
--    sous un label). Le label se choisit ensuite dans la Bible. « Prochain batch » ne change pas : on choisit le label
--    avant (`p_choisir`, `p_carte`).
--
-- ✅ Appliquée le 2026-12-07 (MCP).
--
-- Retour arrière : la définition de 0768.

set lock_timeout = '5s';

create or replace function public.sources_candidats_vers_bible(
  p_id uuid, p_etape text default 'a_importer', p_carte uuid default null, p_choisir boolean default false)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  c public.sources_candidats;
  -- 0997 : « À importer » arrive toujours sans label.
  v_choisir boolean := p_choisir or p_etape = 'a_importer';
  v_choisie uuid := case when p_etape = 'a_importer' then null else p_carte end;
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
    -- L'admin a choisi : ce bloc-là (son label peut encore être une proposition), ou aucun.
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

  -- Les 3 premiers posts d'exemple, avec leurs miniatures déjà copiées (0997).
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
    -- Déjà dans la Bible (ajouté à la main, ou à la corbeille) : il y prend l'étape demandée, et le bloc choisi.
    v_deja := true;
    update bible_comptes
       set supprime_at = null, etape = p_etape, etape_at = now(),
           label_propose_id = case when v_choisir then v_carte else coalesce(label_propose_id, v_carte) end,
           label_id = case when v_choisir then v_label else coalesce(label_id, v_label) end,
           application_ids = case when v_choisir then coalesce(v_apps, '{}'::uuid[]) else application_ids end,
           langue = coalesce(langue, c.langue),
           -- Sans aucune miniature à lui : celles de la proposition.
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
                               langue, note_import, abonnes, vues_mediane, meilleur_post_vues, posts, miniatures_statut)
    values (c.handle_tiktok, 'https://www.tiktok.com/@' || c.handle_tiktok, 'a_trier', p_etape, now(), v_carte, v_label,
            coalesce(v_apps, '{}'::uuid[]), '{}',
            c.langue, nullif(btrim(coalesce(c.note, '')), ''),
            (c.chiffres->>'abonnes')::numeric::integer, (c.chiffres->>'vues_mediane')::numeric::integer, (c.chiffres->>'vues_max')::numeric::integer,
            v_posts, v_statut)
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

comment on function public.sources_candidats_vers_bible(uuid, text, uuid, boolean) is
  'Bible (0766, 0767, 0768, 0997) : une proposition de l''agent éclaireur devient un compte de la Bible. « a_importer » : toujours sans label (0997). « prochain_batch » : sans p_choisir, sous la carte du label proposé ; avec p_choisir, sous le bloc p_carte choisi (nul : sans label). Les miniatures déjà copiées des posts d''exemple suivent (miniatures_statut ok : rien à relever). La proposition passe valide. Rend {bible_id, handle, deja, carte_id, etape, miniatures}.';

revoke all on function public.sources_candidats_vers_bible(uuid, text, uuid, boolean) from public, anon;
grant execute on function public.sources_candidats_vers_bible(uuid, text, uuid, boolean) to authenticated;
