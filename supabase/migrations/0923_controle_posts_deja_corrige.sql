-- 0923 (3/12, Max) : le pop-up « publié en vidéo / images une par une » ne part plus quand le posteur a déjà corrigé.
-- Cas réel : une posteuse a corrigé dès le 01/12 (diaporamas de 4 images), mais la fenêtre de 3 jours a encore relevé
-- ses vidéos du 30/11 et le pop-up est reparti le 02/12 au soir (14 posteurs sur 20 dans ce cas).
-- Règle : un post fautif ne compte plus si un post publié APRÈS lui par le même posteur a été relu bon
-- (diaporama de 2 images ou plus, pas une vidéo). Ajout seulement : l'ancienne définition est gardée.

insert into public.fonctions_sauvegarde (nom, migration, def)
select 'controle_posts_detections', '0923', pg_get_functiondef('public.controle_posts_detections(int)'::regprocedure);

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
     -- 0923 : déjà corrigé = un post publié plus tard, relu bon.
     and not exists (
       select 1
         from public.relectures_auto r2
         join public.passages pa2 on pa2.id = r2.passage_id
        where r2.poster_id = r.poster_id
          and pa2.publie_at > pa.publie_at
          and coalesce(r2.erreur, '') not ilike 'publié en vidéo%'
          and jsonb_typeof(r2.slides_publiees) = 'array'
          and jsonb_array_length(r2.slides_publiees) >= 2)
   order by r.passage_id, r.created_at desc;
$$;
