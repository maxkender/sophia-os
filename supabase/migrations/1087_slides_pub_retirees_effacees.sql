-- 1087 (11/12 au soir, Max : « quand c'est vraiment juste une slide rajoutée, juste les enlever au lieu de remplacer ;
-- et les images de remplacement ne sont pas dans le même thème : pas possible de juste enlever le sticker + texte, et
-- worst case si sticker trop gros piocher un autre truc ? »).
--
--  1. contenus.slides_retirees : les slides qui ne sont que de la pub, sorties du post à l'import (leur image, leur
--     place au moment du retrait, le motif). Les autres slides sont renumérotées.
--  2. patch_contenu_slide_sans_sticker : le sticker pub d'une slide est effacé (modèle d'image) ; la slide pointe sur
--     l'image sans sticker, l'originale reste dans reference_url, et le nettoyage habituel la reprend. Écriture
--     atomique d'un élément de structure_slides, comme patch_contenu_slide_media (0159).
--  3. photo_meme_compte_choisir : quand une image doit être remplacée (effacement raté, écran d'appli qui prend
--     toute l'image, nettoyage à bout d'essais), une photo propre d'un AUTRE post du même compte source d'abord :
--     même style, même thème. Mêmes exclusions que fin_app_photo_choisir (écrans, applis, texte ; 1086), et une
--     description obligatoire pour pouvoir les vérifier.

alter table public.contenus add column if not exists slides_retirees jsonb;
comment on column public.contenus.slides_retirees is
  'Slides sorties du post à l''import (11/12) : [{position, raw_url, motif}] — position au moment du retrait.';

create or replace function public.patch_contenu_slide_sans_sticker(
  p_contenu_id uuid,
  p_position integer,
  p_url text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  slides jsonb;
  i integer;
  elem jsonb;
  n integer;
begin
  if p_contenu_id is null or p_position is null or coalesce(p_url, '') = '' then
    return false;
  end if;

  select structure_slides into slides
  from public.contenus
  where id = p_contenu_id
  for update;

  if slides is null or jsonb_typeof(slides) <> 'array' then
    return false;
  end if;

  n := jsonb_array_length(slides);
  for i in 0 .. n - 1 loop
    elem := slides -> i;
    if (elem ->> 'position')::integer = p_position then
      if coalesce(elem ->> 'reference_url', '') = '' then
        slides := jsonb_set(slides, array[i::text, 'reference_url'], coalesce(elem -> 'raw_url', 'null'::jsonb), true);
      end if;
      slides := jsonb_set(slides, array[i::text, 'raw_url'], to_jsonb(p_url), true);
      slides := jsonb_set(slides, array[i::text, 'sticker_efface'], 'true'::jsonb, true);
      slides := slides #- array[i::text, 'tentatives'];
      update public.contenus set structure_slides = slides where id = p_contenu_id;
      return true;
    end if;
  end loop;
  return false;
end;
$$;

revoke all on function public.patch_contenu_slide_sans_sticker(uuid, integer, text) from public, anon, authenticated;
grant execute on function public.patch_contenu_slide_sans_sticker(uuid, integer, text) to service_role;

-- 191 000 médias : la photo du même compte se cherche par compte.
create index if not exists media_library_compte_reference_id_idx on public.media_library (compte_reference_id);

create or replace function public.photo_meme_compte_choisir(p_contenu uuid, p_exclure uuid[] default '{}')
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_compte uuid;
  v_exclure text := '\m(phones?|smartphones?|iphones?|screens?|screenshots?|apps?|applications?|interface|'
    || 'notifications?|collage|advertisements?|advertising|logos?|text|words|menus?|websites?|computers?|laptops?|'
    || 'tablets?|ipads?|charts?|graphs?|infographics?|grid|split)\M'
    || '|\m(text|texts|textual|words?|wording|lettering|written|handwritten|typed|typography|fonts?|'
    || 'poems?|poetry|quotes?|quotations?|paragraphs?|slides?|captions?|messages?|tweets?|documents?|reads|says|'
    || 'graphics?|posters?|screenshots?|infographics?)\M|\mpages? (from|of)\M'
    || '|\m(instagram|tiktok|twitter|facebook|social media)\M'
    || '|\m(black|white|blue|red|pink|green|brown|beige|grey|gray) (square|background) with\M';
  v_id uuid;
  v_url text;
begin
  select compte_reference_id into v_compte from contenus where id = p_contenu;
  if v_compte is null then return null; end if;
  select m.id, m.url into v_id, v_url
    from media_library m
   where m.compte_reference_id = v_compte
     and m.contenu_id is distinct from p_contenu
     and m.texte_restant = false and m.storage_path like 'propre/%'
     and coalesce(m.visage_identifiable, false) = false
     and not (m.id = any (coalesce(p_exclure, '{}'::uuid[])))
     and m.caption is not null and m.caption !~* v_exclure
   order by m.used_count, random()
   limit 1;
  if v_id is null then return null; end if;
  update media_library set used_count = used_count + 1 where id = v_id;
  return jsonb_build_object('id', v_id, 'url', v_url);
end;
$function$;

revoke all on function public.photo_meme_compte_choisir(uuid, uuid[]) from public, anon, authenticated;
grant execute on function public.photo_meme_compte_choisir(uuid, uuid[]) to service_role;
