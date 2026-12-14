-- 1086 : les photos qui remplacent une slide (slide promo, slide qui montre une appli, slide mal nettoyée) ne sont
-- jamais des images de texte. Le nettoyage n'efface pas toujours le petit texte et son contrôle peut le rater
-- (vu le 11/12 : une page de livre de @crushedethereal posée sur la slide promo de @sydneysynced). La description
-- de l'image (caption) le dit : « a poem », « a slide from a book », « black square with white text »…
-- Même liste côté edge : captionAvecTexte (media_labels.ts), pour mediaPropreMemeLabel.

create or replace function public.fin_app_photo_choisir(p_contenu uuid, p_type text default 'label',
                                                        p_exclure uuid[] default '{}')
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_inclure text;
  v_exclure text := '\m(phones?|smartphones?|iphones?|screens?|screenshots?|apps?|applications?|interface|'
    || 'notifications?|collage|advertisements?|advertising|logos?|text|words|menus?|websites?|computers?|laptops?|'
    || 'tablets?|ipads?|charts?|graphs?|infographics?|grid|split)\M';
  v_texte text := '\m(text|texts|textual|words?|wording|lettering|written|handwritten|typed|typography|fonts?|'
    || 'poems?|poetry|quotes?|quotations?|paragraphs?|slides?|captions?|messages?|tweets?|documents?|reads|says|'
    || 'graphics?|posters?|screenshots?|infographics?)\M|\mpages? (from|of)\M'
    || '|\m(instagram|tiktok|twitter|facebook|social media)\M'
    || '|\m(black|white|blue|red|pink|green|brown|beige|grey|gray) (square|background) with\M';
  v_id uuid;
  v_url text;
begin
  v_inclure := case coalesce(p_type, 'label')
    when 'bouffe' then '\m(food|meals?|dish|plates?|bowls?|salad|chicken|rice|eggs?|breakfast|lunch|dinner|snacks?|'
      || 'fruits?|berr(y|ies)|strawberr\w*|bananas?|avocados?|toast|oats|oatmeal|yog(h)?urt|smoothie|pasta|steak|'
      || 'salmon|fish|sandwich|wraps?|burgers?|pizza|vegetables?|broccoli|pancakes?|cereal|soup|potato(es)?|sushi|'
      || 'tacos?|nuts|granola|cooked|cooking)\M'
    when 'salle' then '\m(gym|dumbbells?|barbells?|weights?|bench|squats?|deadlifts?|treadmill|workouts?|exercis\w*|'
      || 'kettlebells?|weightlifting|fitness|training|pull-?ups?|machines?|cables?|lifting)\M'
    when 'nature' then '\m(nature|forest|beach|ocean|sea|mountains?|lake|sunset|sunrise|sky|park|trees?|fields?|'
      || 'river|landscape|outdoors?|hiking|trail|waterfall)\M'
    else null
  end;
  if p_type = 'bouffe' then
    -- Un pot de complément ou un emballage n'est pas un repas.
    v_exclure := replace(v_exclure, '|grid|split)', '|grid|split|labels?|packag\w*|bottles?|supplements?|powder)');
  end if;
  -- 1086 : une image dont la description parle de texte n'est pas une photo (même liste que captionAvecTexte).
  v_exclure := v_exclure || '|' || v_texte;
  select m.id, m.url into v_id, v_url
    from media_library m
   where m.texte_restant = false and m.storage_path like 'propre/%'
     and coalesce(m.visage_identifiable, false) = false
     and not (m.id = any (coalesce(p_exclure, '{}'::uuid[])))
     and exists (select 1 from media_labels ml join contenu_labels cl on cl.label_id = ml.label_id
                  where ml.media_id = m.id and cl.contenu_id = p_contenu)
     and (m.caption is null and v_inclure is null or m.caption !~* v_exclure)
     and (v_inclure is null or m.caption ~* v_inclure)
   order by m.used_count, random()
   limit 1;
  if v_id is null then return null; end if;
  update media_library set used_count = used_count + 1 where id = v_id;
  return jsonb_build_object('id', v_id, 'url', v_url);
end;
$function$;

revoke all on function public.fin_app_photo_choisir(uuid, text, uuid[]) from public, anon, authenticated;
grant execute on function public.fin_app_photo_choisir(uuid, text, uuid[]) to service_role;
