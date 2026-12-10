-- 1039 — Les éclaireurs ne proposent plus un compte qu'on connaît déjà (Max, 09/12 : « dans l'éclaireur tu reprends
-- des comptes qu'on a déjà importés »).
--
-- La garde de 0684 (`sources_candidats_garde`) ne refusait que les sources lancées (comptes_reference) et nos comptes de
-- publication. Passaient donc : les comptes de la Bible pas encore importés (la source n'existe qu'au lancement de
-- l'import, 0766), les modèles des podz (pods.modeles, refaits par `npm run source`, jamais sources) et les comptes
-- dont on a importé des posts un par un (contenus.source_url). Le 09/12, 13 propositions en attente étaient dans ce cas.
--
-- Ajouts seulement :
--   1. `sources_compte_connu(handle)` : dit pourquoi un pseudo est déjà connu (source, notre_compte, bible, podz,
--      posts_importes) ou null. Les éclaireurs l'appellent avant de relever un compte (eclaireur/AGENT.md).
--   2. La garde appelle cette fonction : une insertion d'un compte connu est refusée (23505), comme avant.
--   3. Un index sur le pseudo des liens TikTok importés, pour que la garde reste rapide.
-- Les propositions déjà déposées ne sont pas modifiées ici.
--
-- ✅ Appliquée le 2026-12-09 (MCP).

create index if not exists contenus_source_pseudo_idx
  on public.contenus (lower(substring(source_url from 'tiktok\.com/@([^/?#]+)')))
  where source_url ilike '%tiktok.com/@%';

create or replace function public.sources_compte_connu(p_handle text)
returns text
language plpgsql
stable
security definer
set search_path to 'public'
as $function$
declare
  h text := lower(ltrim(btrim(coalesce(p_handle, '')), '@'));
begin
  if h = '' then
    return null;
  end if;
  if exists (select 1 from comptes_reference where lower(ltrim(btrim(handle_tiktok), '@')) = h) then
    return 'source';
  end if;
  if exists (select 1 from comptes where lower(ltrim(btrim(handle_tiktok), '@')) = h) then
    return 'notre_compte';
  end if;
  if exists (select 1 from bible_comptes where lower(ltrim(btrim(handle), '@')) = h and supprime_at is null) then
    return 'bible';
  end if;
  if exists (select 1 from pods p, unnest(coalesce(p.modeles, '{}'::text[])) m
              where lower(ltrim(btrim(m), '@')) = h) then
    return 'podz';
  end if;
  if exists (select 1 from contenus
              where source_url ilike '%tiktok.com/@%'
                and lower(substring(source_url from 'tiktok\.com/@([^/?#]+)')) = h) then
    return 'posts_importes';
  end if;
  return null;
end;
$function$;

revoke all on function public.sources_compte_connu(text) from public, anon;
grant execute on function public.sources_compte_connu(text) to authenticated, service_role;

create or replace function public.sources_candidats_garde()
returns trigger
language plpgsql
set search_path to 'public'
as $function$
declare
  v_connu text := public.sources_compte_connu(new.handle_tiktok);
begin
  if v_connu = 'source' then
    raise exception 'sources : @% est déjà une source', new.handle_tiktok using errcode = '23505';
  elsif v_connu = 'notre_compte' then
    raise exception 'sources : @% est un de nos comptes de publication', new.handle_tiktok using errcode = '23505';
  elsif v_connu = 'bible' then
    raise exception 'sources : @% est déjà dans la Bible', new.handle_tiktok using errcode = '23505';
  elsif v_connu = 'podz' then
    raise exception 'sources : @% est le modèle d''un podz', new.handle_tiktok using errcode = '23505';
  elsif v_connu = 'posts_importes' then
    raise exception 'sources : on a déjà importé des posts de @%', new.handle_tiktok using errcode = '23505';
  end if;
  return new;
end;
$function$;
