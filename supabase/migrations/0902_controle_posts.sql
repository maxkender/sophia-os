-- 0902 (1/12, Max) : repérer tout de suite les posts mal publiés, prévenir le posteur, rappeler la consigne du texte
-- chaque semaine, et mettre les posts en trop mauvais état dans Problèmes (nouvelle catégorie « posts »). Ajouts seulement.
--  - Pop-up « publié en vidéo » : la relecture de la nuit (relectures_auto) a vu un post vidéo, pas un diaporama.
--  - Pop-up « images une par une » : le post publié n'a qu'une image alors que le slideshow en a 3 ou plus.
--    (Au plus un pop-up de chaque sorte par posteur toutes les 48 h ; seulement les posts relus ces 3 derniers jours.)
--  - Rappel hebdomadaire (mercredi) : le texte exactement comme sur l'image de référence.
--  - Problèmes « posts » : un posteur avec 5 posts ou plus à défauts sur 7 jours, ou un post vidéo / image par image ;
--    une langue avec 3 relectures natives ou plus notées 3/5 ou moins sur 7 jours (traductions).
-- Interrupteur : réglage controle_posts {"popups": true, "rappel_hebdo": true, "problemes": true}.

insert into public.reglages (cle, valeur)
values ('controle_posts', '{"popups": true, "rappel_hebdo": true, "problemes": true}'::jsonb)
on conflict (cle) do nothing;

create or replace function public.controle_posts_prenom(p_poster uuid)
returns text language sql stable security definer set search_path to 'public' as $$
  select coalesce(nullif(split_part(btrim(p.prenom), ' ', 1), ''), 'there') from public.profiles p where p.id = p_poster;
$$;

create or replace function public.controle_posts_texte(p_sorte text, p_poster uuid)
returns text language sql stable security definer set search_path to 'public' as $$
  select 'Hi ' || coalesce(public.controle_posts_prenom(p_poster), 'there') || ',' || E'\n\n' ||
    case p_sorte
      when 'video' then
        '**Your post was published as a video.**' || E'\n\n' ||
        'Every post must be a photo slideshow. In TikTok, tap + and choose the **Photo** mode (not Video), then select all the images in order and publish them as one single post.'
      when 'une_par_une' then
        '**It looks like you published the images one by one.**' || E'\n\n' ||
        'All the images of a slideshow go into ONE single post. In TikTok, tap +, choose the **Photo** mode, select all the images in order, then publish once.'
      else
        '**Weekly reminder: the text on your slides.**' || E'\n\n' ||
        'The text on each slide must be exactly the same as on the reference image in your dashboard: same words, same place, same size.' || E'\n\n' ||
        'The reference image shows you the format to copy. Only move the text if it would really be unreadable.'
    end || E'\n\n' ||
    case when p_sorte = 'rappel_texte' then 'Need help? Watch the video (3 min):' else 'Watch how to do it (3 min):' end || E'\n' ||
    'https://www.loom.com/share/c79229ddee5d4dfd84f38e1f4d2f731c' || E'\n\n' || 'Thank you!';
$$;

-- Les posts mal publiés vus par la relecture de la nuit (3 derniers jours), un par passage.
create or replace function public.controle_posts_detections(p_jours int default 3)
returns table (poster_id uuid, passage_id uuid, sorte text, publie_url text, relu_at timestamptz)
language sql stable security definer set search_path to 'public' as $$
  select distinct on (r.passage_id) r.poster_id, r.passage_id,
         case when r.erreur ilike 'publié en vidéo%' then 'video' else 'une_par_une' end,
         r.publie_url, r.created_at
    from public.relectures_auto r
    left join public.passages pa on pa.id = r.passage_id
   where r.created_at > now() - make_interval(days => p_jours)
     and r.poster_id is not null and r.passage_id is not null
     and (r.erreur ilike 'publié en vidéo%'
          or (jsonb_typeof(r.slides_publiees) = 'array' and jsonb_array_length(r.slides_publiees) = 1
              and jsonb_typeof(pa.slides) = 'array' and jsonb_array_length(pa.slides) >= 3))
   order by r.passage_id, r.created_at desc;
$$;

create or replace function public.controle_posts_passer(p_simuler boolean default false)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_regl jsonb := coalesce((select valeur from public.reglages where cle = 'controle_posts'), '{}'::jsonb);
  v_popups int := 0;
  v_cartes int := 0;
  v_simu jsonb := '[]'::jsonb;
  d record;
  v_semaine text := to_char(now() at time zone 'Europe/Paris', 'IYYY-"W"IW');
begin
  if coalesce(auth.role(), '') not in ('', 'service_role') and not public.is_admin() then
    raise exception 'controle_posts_passer : réservé à l''admin' using errcode = '42501';
  end if;

  -- 1) Les pop-ups, au plus un de chaque sorte par posteur toutes les 48 h (et pas si le rappel « photos » du 30/11 date de moins de 48 h).
  for d in
    select distinct on (x.poster_id, x.sorte) x.*
      from public.controle_posts_detections(3) x
      join public.profiles p on p.id = x.poster_id and p.is_active
     where exists (select 1 from public.user_roles r where r.user_id = x.poster_id and r.role = 'poster')
     order by x.poster_id, x.sorte, x.relu_at desc
  loop
    if exists (select 1 from public.posteur_annonces a
                where a.poster_id = d.poster_id
                  and (a.cle like 'alerte_' || d.sorte || ':%' or (d.sorte = 'video' and a.cle like 'consigne_photos:%'))
                  and a.cree_at > now() - interval '48 hours') then
      continue;
    end if;
    if p_simuler then
      v_simu := v_simu || jsonb_build_object('poster_id', d.poster_id, 'sorte', d.sorte, 'publie_url', d.publie_url);
    elsif coalesce((v_regl->>'popups')::boolean, false) then
      insert into public.posteur_annonces (poster_id, cle, texte)
      values (d.poster_id, 'alerte_' || d.sorte || ':' || d.passage_id, public.controle_posts_texte(d.sorte, d.poster_id))
      on conflict (poster_id, cle) do nothing;
      if found then v_popups := v_popups + 1; end if;
    end if;
  end loop;

  if p_simuler or not coalesce((v_regl->>'problemes')::boolean, false) then
    return jsonb_build_object('simulation', p_simuler, 'popups', v_simu, 'popups_envoyes', v_popups);
  end if;

  -- 2) Problèmes « posts » : chaque post vidéo / image par image (une source par passage, sur la carte du posteur).
  for d in select x.* from public.controle_posts_detections(3) x loop
    perform public.probleme_ajouter('bot', 'posts:' || d.sorte || ':' || d.passage_id, d.poster_id, null, 'posts',
      case d.sorte when 'video' then 'Post publié en vidéo au lieu d''un diaporama photo'
                   else 'Post publié avec une seule image (images postées une par une ?)' end,
      d.publie_url, d.relu_at, d.publie_url, null, 'control_bot');
    v_cartes := v_cartes + 1;
  end loop;

  -- 3) Un posteur avec 5 posts ou plus à défauts (hors musique et hors simples « à vérifier ») sur 7 jours : une source par semaine.
  for d in
    with defauts as (
      select r.poster_id, r.passage_id, x->>'code' code
        from public.relectures_auto r, jsonb_array_elements(case when jsonb_typeof(r.defauts) = 'array' then r.defauts else '[]' end) x
       where r.created_at > now() - interval '7 days' and r.statut = 'fait' and r.poster_id is not null
         and coalesce(x->>'niveau', '') <> 'info' and x->>'code' <> 'musique')
    select poster_id, count(distinct passage_id) n,
           string_agg(distinct code || ' ×' || nb, ', ') detail
      from (select poster_id, passage_id, code, count(*) over (partition by poster_id, code) nb from defauts) s
     group by poster_id
    having count(distinct passage_id) >= 5
  loop
    perform public.probleme_ajouter('bot', 'posts:defauts:' || d.poster_id || ':' || v_semaine, d.poster_id, null, 'posts',
      d.n || ' posts avec défauts sur 7 jours (' || left(d.detail, 120) || ')', d.detail, now(), null, null, 'control_bot');
    v_cartes := v_cartes + 1;
  end loop;

  -- 4) Traductions : une langue avec 3 relectures natives ou plus notées 3/5 ou moins sur 7 jours.
  for d in
    select rp.langue, count(*) n, round(avg(rp.note), 1) moyenne,
           string_agg(left(coalesce(rp.remarque, ''), 80), ' | ') filter (where rp.remarque is not null) remarques
      from public.relectures_posts rp
     where rp.statut = 'faite' and rp.note <= 3 and rp.fait_le > now() - interval '7 days'
     group by rp.langue having count(*) >= 3
  loop
    perform public.probleme_ajouter('bot', 'posts:traduction:' || d.langue || ':' || v_semaine, null, null, 'posts',
      'Traductions ' || d.langue || ' : ' || d.n || ' relectures natives à 3/5 ou moins sur 7 jours (moyenne ' || d.moyenne || ')',
      d.remarques, now(), null, null, 'control_bot');
    v_cartes := v_cartes + 1;
  end loop;

  return jsonb_build_object('popups', v_popups, 'sources_problemes', v_cartes);
end;
$$;
revoke all on function public.controle_posts_passer(boolean) from public, anon;
grant execute on function public.controle_posts_passer(boolean) to authenticated;

-- Le rappel hebdomadaire du texte, à tous les posteurs actifs (un par semaine).
create or replace function public.controle_posts_rappel_hebdo(p_simuler boolean default false)
returns integer
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  n int;
  v_cle text := 'rappel_texte:' || to_char(now() at time zone 'Europe/Paris', 'IYYY-"W"IW');
begin
  if coalesce(auth.role(), '') not in ('', 'service_role') and not public.is_admin() then
    raise exception 'controle_posts_rappel_hebdo : réservé à l''admin' using errcode = '42501';
  end if;
  if p_simuler then
    select count(*) into n from public.profiles p
     where p.is_active and exists (select 1 from public.user_roles r where r.user_id = p.id and r.role = 'poster')
       and not exists (select 1 from public.posteur_annonces a where a.poster_id = p.id and a.cle = v_cle);
    return n;
  end if;
  if not coalesce((select (valeur->>'rappel_hebdo')::boolean from public.reglages where cle = 'controle_posts'), false) then
    return 0;
  end if;
  insert into public.posteur_annonces (poster_id, cle, texte)
  select p.id, v_cle, public.controle_posts_texte('rappel_texte', p.id)
    from public.profiles p
   where p.is_active and exists (select 1 from public.user_roles r where r.user_id = p.id and r.role = 'poster')
  on conflict (poster_id, cle) do nothing;
  get diagnostics n = row_count;
  return n;
end;
$$;
revoke all on function public.controle_posts_rappel_hebdo(boolean) from public, anon;
grant execute on function public.controle_posts_rappel_hebdo(boolean) to authenticated;

-- Après la relecture de la nuit (01-05 UTC), puis toutes les heures dans la journée.
select cron.schedule('controle-posts', '17 5-22 * * *', 'select public.controle_posts_passer()');
-- Le rappel du texte, chaque mercredi à 8 h 07 (Paris, heure d'hiver).
select cron.schedule('controle-posts-rappel-hebdo', '7 7 * * 3', 'select public.controle_posts_rappel_hebdo()');
