-- 1101 (14/12, Max : « on peut pas faire sans IA avec détection par couleur de ce qui correspondrait le plus ? … et
-- chaud pour ça : un filtre gratuit ») : la photo qui remplace une slide (slide promo, appli vue, nettoyage raté)
-- est choisie par ses couleurs, et deux filtres gratuits écartent les photos à risque.
--
--  - `media_library.couleurs` : la signature de couleurs de la photo (125 nombres en pour mille, `_shared/couleurs.ts`),
--    calculée par le cron `couleurs-medias` ; `{}` : image illisible. `photo_meme_compte_choisir` reçoit les couleurs
--    du post (`p_couleurs`) et prend, parmi les 3 photos les plus proches, la moins utilisée.
--  - Filtre 1 : une photo sans description ne remplace plus une slide (`fin_app_photo_choisir` l'acceptait pour le
--    label) ; la description qui parle d'écran, d'appli, de logo… était déjà refusée.
--  - Filtre 2 : `media_library.texte_pub` : le texte de la slide d'origine de la photo citait un site (.com, .co,
--    .app…) ou disait « download », « link in bio »… : la photo montrait sans doute une appli ou une carte de
--    concurrent (better.with.ava, carte thelifeaudit.co). Elle ne remplace plus une slide. Posé à l'entrée de la
--    photo dans la banque (déclencheur), et pour les photos d'avant ici.

alter table public.media_library
  add column if not exists couleurs smallint[],
  add column if not exists couleurs_reserve_le timestamptz,
  add column if not exists texte_pub boolean not null default false;

comment on column public.media_library.couleurs is
  '1101 : signature de couleurs (125 cases Lab, pour mille, _shared/couleurs.ts), cron couleurs-medias. {} : illisible.';
comment on column public.media_library.couleurs_reserve_le is
  '1101 : photo prise par un appel du cron couleurs-medias (rendue après 15 minutes).';
comment on column public.media_library.texte_pub is
  '1101 : le texte de la slide d''origine citait un site ou disait download / link in bio : jamais en remplacement.';

-- Le texte d'une slide fait-il de la pub (un site, « download », « link in bio ») ?
create or replace function public.texte_fait_pub(p_texte text)
returns boolean
language sql
immutable
as $$
  select coalesce(p_texte, '') ~* ('\m[a-z0-9-]+\.(com|co|app|io|ai|net|org)\M'
    || '|\m(download|app store|play store|link in (my )?bio|lien en bio)\M')
$$;

-- Le texte de la slide d'origine d'une photo propre (`propre/{contenu}/{position}.jpg`, `-upscale` compris) : le texte
-- lu à l'import (`structure_slides`) et le deck de la langue source.
create or replace function public.media_texte_source(p_contenu uuid, p_storage_path text)
returns text
language sql
stable
security definer
set search_path to 'public'
as $$
  with p as (select substring(p_storage_path from '^propre/[0-9a-f-]+/([0-9]+)[.-]') as pos)
  select nullif(concat_ws(' ',
    (select string_agg(s->>'texte_original', ' ')
       from contenus c, p,
            jsonb_array_elements(case when jsonb_typeof(c.structure_slides) = 'array' then c.structure_slides
                                      else '[]'::jsonb end) s
      where c.id = p_contenu and s->>'position' = p.pos),
    (select string_agg(s->>'texte_overlay', ' ')
       from contenus c
       join contenu_langues cl on cl.contenu_id = c.id and cl.langue = c.langue_source, p,
            jsonb_array_elements(case when jsonb_typeof(cl.slides) = 'array' then cl.slides else '[]'::jsonb end) s
      where c.id = p_contenu and s->>'position' = p.pos)
  ), '')
$$;

revoke all on function public.media_texte_source(uuid, text) from public, anon, authenticated;

-- Les photos d'avant.
update public.media_library m
   set texte_pub = true
 where m.storage_path like 'propre/%'
   and m.contenu_id is not null
   and not m.texte_pub
   and public.texte_fait_pub(public.media_texte_source(m.contenu_id, m.storage_path));

-- À l'entrée d'une photo propre : `texte_pub`. Quand l'image change au même endroit (nouveau nettoyage), ses
-- couleurs sont à refaire ; l'agrandissement (`-upscale`, autre chemin) garde les mêmes couleurs.
create or replace function public.media_library_couleurs_texte_pub()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if tg_op = 'INSERT' then
    if new.storage_path like 'propre/%' and new.contenu_id is not null and not new.texte_pub then
      begin
        new.texte_pub := public.texte_fait_pub(public.media_texte_source(new.contenu_id, new.storage_path));
      exception when others then
        null;
      end;
    end if;
  elsif new.url is distinct from old.url
        and new.storage_path is not distinct from old.storage_path
        and new.couleurs is not distinct from old.couleurs then
    new.couleurs := null;
    new.couleurs_reserve_le := null;
  end if;
  return new;
end;
$$;

drop trigger if exists media_library_couleurs_texte_pub on public.media_library;
create trigger media_library_couleurs_texte_pub
  before insert or update of url on public.media_library
  for each row execute function public.media_library_couleurs_texte_pub();

-- Les photos sans couleurs, les plus récentes d'abord (cron couleurs-medias).
create index if not exists media_library_couleurs_a_faire
  on public.media_library (created_at desc)
  where couleurs is null and texte_restant = false and storage_path like 'propre/%';

-- Réserve des photos à calculer (15 minutes), sans se marcher dessus entre appels parallèles.
create or replace function public.couleurs_medias_reserver(p_limite int default 1)
returns table (id uuid, url text)
language plpgsql
security definer
set search_path to 'public'
as $$
#variable_conflict use_column
begin
  return query
  with choix as (
    select m.id
      from media_library m
     where m.couleurs is null and m.texte_restant = false and m.storage_path like 'propre/%'
       and (m.couleurs_reserve_le is null or m.couleurs_reserve_le < now() - interval '15 minutes')
     order by m.created_at desc
     limit greatest(1, least(coalesce(p_limite, 1), 20))
     for update skip locked
  )
  update media_library m
     set couleurs_reserve_le = now()
    from choix
   where m.id = choix.id
  returning m.id, m.url;
end;
$$;

revoke all on function public.couleurs_medias_reserver(int) from public, anon, authenticated;
grant execute on function public.couleurs_medias_reserver(int) to service_role;

-- Le cron : autant d'appels (12 au plus) que de paires de photos à faire, rien quand tout est fait.
create or replace function public.couleurs_medias_lancer()
returns int
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_n int;
  v_secret text;
begin
  select count(*) into v_n
    from (select 1
            from media_library m
           where m.couleurs is null and m.texte_restant = false and m.storage_path like 'propre/%'
             and (m.couleurs_reserve_le is null or m.couleurs_reserve_le < now() - interval '15 minutes')
           limit 24) x;
  v_n := least(12, ceil(v_n / 2.0)::int);
  if v_n = 0 then return 0; end if;
  select s.decrypted_secret into v_secret from vault.decrypted_secrets s where s.name = 'cron_secret' limit 1;
  for i in 1..v_n loop
    perform net.http_post(
      url := 'https://mbikecieskoobeizixig.supabase.co/functions/v1/couleurs-medias',
      headers := jsonb_build_object('content-type', 'application/json', 'x-cron-secret', v_secret),
      body := '{}'::jsonb,
      timeout_milliseconds := 120000
    );
  end loop;
  return v_n;
end;
$$;

revoke all on function public.couleurs_medias_lancer() from public, anon, authenticated, service_role;

do $$
begin
  if exists (select 1 from cron.job where jobname = 'couleurs-medias') then
    perform cron.unschedule('couleurs-medias');
  end if;
  perform cron.schedule('couleurs-medias', '* * * * *', 'select public.couleurs_medias_lancer()');
end $$;

-- Une photo d'un autre post du même compte (1087), sans texte pub ; avec les couleurs du post, la moins utilisée des
-- 3 plus proches (moins de 3 photos avec couleurs : la moins utilisée, comme avant).
drop function if exists public.photo_meme_compte_choisir(uuid, uuid[]);

create or replace function public.photo_meme_compte_choisir(
  p_contenu uuid,
  p_exclure uuid[] default '{}',
  p_couleurs smallint[] default null
)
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
  with cand as (
    select m.id, m.url, m.used_count, m.couleurs
      from media_library m
     where m.compte_reference_id = v_compte
       and m.contenu_id is distinct from p_contenu
       and m.texte_restant = false and m.storage_path like 'propre/%'
       and coalesce(m.visage_identifiable, false) = false
       and not m.texte_pub
       and not (m.id = any (coalesce(p_exclure, '{}'::uuid[])))
       and m.caption is not null and m.caption !~* v_exclure
  ),
  proches as (
    select c.id, c.url, c.used_count,
           (select sum(least(a, b)) from unnest(c.couleurs, p_couleurs) u(a, b)) as proche
      from cand c
     where cardinality(p_couleurs) = 125 and cardinality(c.couleurs) = 125
     order by 4 desc, random()
     limit 3
  ),
  choix as (
    select id, url, 0 as rang, used_count, proche from proches where (select count(*) from proches) = 3
    union all
    select id, url, 1, used_count, null from cand
  )
  select choix.id, choix.url into v_id, v_url
    from choix
   order by rang, used_count, proche desc nulls last, random()
   limit 1;
  if v_id is null then return null; end if;
  update media_library set used_count = used_count + 1 where id = v_id;
  return jsonb_build_object('id', v_id, 'url', v_url);
end;
$function$;

revoke all on function public.photo_meme_compte_choisir(uuid, uuid[], smallint[]) from public, anon, authenticated;
grant execute on function public.photo_meme_compte_choisir(uuid, uuid[], smallint[]) to service_role;

-- Une photo du label du type choisi (1084/1086) : description obligatoire, sans texte pub.
create or replace function public.fin_app_photo_choisir(p_contenu uuid, p_type text default 'label', p_exclure uuid[] default '{}')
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
    v_exclure := replace(v_exclure, '|grid|split)', '|grid|split|labels?|packag\w*|bottles?|supplements?|powder)');
  end if;
  v_exclure := v_exclure || '|' || v_texte;
  select m.id, m.url into v_id, v_url
    from media_library m
   where m.texte_restant = false and m.storage_path like 'propre/%'
     and coalesce(m.visage_identifiable, false) = false
     and not m.texte_pub
     and not (m.id = any (coalesce(p_exclure, '{}'::uuid[])))
     and exists (select 1 from media_labels ml join contenu_labels cl on cl.label_id = ml.label_id
                  where ml.media_id = m.id and cl.contenu_id = p_contenu)
     and m.caption is not null and m.caption !~* v_exclure
     and (v_inclure is null or m.caption ~* v_inclure)
   order by m.used_count, random()
   limit 1;
  if v_id is null then return null; end if;
  update media_library set used_count = used_count + 1 where id = v_id;
  return jsonb_build_object('id', v_id, 'url', v_url);
end;
$function$;
