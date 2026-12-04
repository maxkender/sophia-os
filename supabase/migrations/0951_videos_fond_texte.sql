-- 0951 : les vidéos « fond + texte » (demande de Max du 04/12).
--
-- Une vidéo de ce format, c'est un slideshow d'UNE slide : un fond (un MP4 sans
-- texte ni son) et un texte, que le poster pose lui-même dans TikTok, comme il
-- tape déjà les textes des slideshows. Elle passe par le même BLEO que les
-- slideshows (famille = le texte, traduction, placement de l'appli selon
-- l'angle, assignation), mais sur un label à elle : un contenu vidéo ne va
-- jamais sur un label de slideshows, et l'inverse.
--
-- D'où vient chaque morceau :
--   * le texte : extrait d'une vidéo TikTok importée une par une depuis la page
--     Sources (Gemini lit la vidéo ; on ne garde jamais ses images ni son son).
--     Ce que Gemini en a lu (textes, rythme, ambiance, mots-clés) est gardé dans
--     `contenus.video_source` ;
--   * le fond : un MP4, de l'une de ces origines, interchangeables :
--       - `montage` : des images de la banque d'ambiance (déjà nettoyées et
--         décrites, cherchées par leur description), assemblées chez Fal
--         (`fal-ai/ffmpeg-api/compose`) au rythme de la source ;
--       - `fourni` : un MP4 téléversé par l'admin.
--     Dans les deux cas, les traces du conteneur (encodeur, C2PA, XMP) sont
--     retirées avant stockage (`_shared/mp4_nettoyage.ts`).
--
-- Les fonds vivent dans `fonds_video`, pas dans `media_library` : une centaine
-- de lecteurs de la banque (nettoyage, légendes, upscale, choix des images d'un
-- slideshow) n'attendent que des images.
--
-- ⚠️ Tant que l'assignation et la page du poster ne savent pas servir une slide
-- vidéo (étape suivante), ne mettre AUCUN compte sur un label `format = video`.
--
-- Additive. ✅ Appliquée le 04/12 (MCP).
-- Retour arrière : drop trigger contenu_labels_meme_format on contenu_labels ;
-- drop function contenu_labels_meme_format ; alter table contenus drop column
-- fond_video_id, drop column video_source, drop column format ; drop table
-- fonds_video ; alter table labels drop column format ; remettre l'ancienne
-- contrainte creation_mode (import, manuel).

set lock_timeout = '5s';

-- 1. Le format d'un label et d'un contenu.
alter table public.labels
  add column if not exists format text not null default 'slideshow';
alter table public.labels drop constraint if exists labels_format_check;
alter table public.labels
  add constraint labels_format_check check (format in ('slideshow', 'video'));
comment on column public.labels.format is
  'slideshow (défaut) ou video (0951) : un label vidéo ne porte que des contenus vidéo (un fond MP4 + un texte).';

alter table public.contenus
  add column if not exists format text not null default 'slideshow';
alter table public.contenus drop constraint if exists contenus_format_check;
alter table public.contenus
  add constraint contenus_format_check check (format in ('slideshow', 'video'));
comment on column public.contenus.format is
  'slideshow (défaut) ou video (0951) : une seule slide, son fond est `fond_video_id`, son texte est la slide 1 du deck.';

-- Un contenu vidéo naît de la page Vidéos, pas de l'import ni de la création manuelle.
alter table public.contenus drop constraint if exists contenus_creation_mode_check;
alter table public.contenus
  add constraint contenus_creation_mode_check check (creation_mode in ('import', 'manuel', 'video'));

alter table public.contenus
  add column if not exists video_source jsonb;
comment on column public.contenus.video_source is
  'Contenu vidéo (0951) : ce que Gemini a lu de la vidéo source (textes et leurs moments, nombre de plans, durée d''un plan, ambiance, mots-clés), plus la taille et la durée données par Apify.';

-- 2. Les fonds.
create table if not exists public.fonds_video (
  id uuid primary key default gen_random_uuid(),
  origine text not null check (origine in ('montage', 'fourni')),
  statut text not null default 'en_cours' check (statut in ('en_cours', 'pret', 'echec')),
  -- Chemin et URL publique dans le bucket `medias` (vides tant qu'il est en cours).
  storage_path text unique,
  url text,
  duree_ms integer,
  largeur integer,
  hauteur integer,
  -- Montage : les images de la banque, dans l'ordre, avec leur durée.
  --   [{ "media_id": uuid, "url": text, "duree_ms": int }]
  images jsonb not null default '[]'::jsonb,
  -- Montage : la recherche faite dans la banque, pour mémoire.
  requete text,
  -- Montage : la requête Fal en cours (request_id, status_url, response_url).
  fal jsonb,
  -- Ce que le nettoyage du MP4 a retiré (`RapportNettoyage`).
  nettoyage jsonb,
  erreur text,
  label_id uuid references public.labels (id) on delete set null,
  contenu_id uuid references public.contenus (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.fonds_video is
  'Fonds des contenus vidéo (0951) : un MP4 sans texte ni son, monté depuis la banque (Fal) ou fourni, nettoyé de ses traces.';

create index if not exists fonds_video_contenu_idx on public.fonds_video (contenu_id);

alter table public.fonds_video enable row level security;
drop policy if exists fonds_video_admin on public.fonds_video;
create policy fonds_video_admin on public.fonds_video
  for all using (public.is_admin()) with check (public.is_admin());

alter table public.contenus
  add column if not exists fond_video_id uuid references public.fonds_video (id) on delete set null;
comment on column public.contenus.fond_video_id is
  'Contenu vidéo (0951) : le fond retenu (un MP4 prêt de fonds_video).';

-- 3. Garde : un contenu ne va que sur un label de son format.
create or replace function public.contenu_labels_meme_format()
returns trigger
language plpgsql
as $$
declare
  f_contenu text;
  f_label text;
begin
  select format into f_contenu from public.contenus where id = new.contenu_id;
  select format into f_label from public.labels where id = new.label_id;
  if f_contenu is distinct from f_label then
    raise exception 'Un contenu % ne va pas sur un label % (0951)', f_contenu, f_label
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

drop trigger if exists contenu_labels_meme_format on public.contenu_labels;
create trigger contenu_labels_meme_format
  before insert or update of contenu_id, label_id on public.contenu_labels
  for each row execute function public.contenu_labels_meme_format();
