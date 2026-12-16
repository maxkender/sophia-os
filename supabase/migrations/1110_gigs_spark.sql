-- 1110 (15/12, Max) : gigs « à poster » et Spark codes, sur la base de 1108.
--
-- Deux sortes de commandes :
--   'brut' : le créateur filme et dépose ses vidéos brutes (iPhone), on monte les pubs nous-mêmes ;
--   'post' : le créateur poste la vidéo sur son propre TikTok, puis donne le lien et le Spark code
--            (code d'autorisation TikTok qui nous permet de booster son post en pub). Il dépose aussi le fichier brut.
-- Le Spark code n'est pas un mot de passe : c'est un code d'autorisation publicitaire, révocable par le créateur.
-- Le créateur ne touche à sa livraison que par gig_spark() ; tout le reste (accepter, refuser, bonus) passe par le QG.

alter table public.gigs add column if not exists type text not null default 'brut';
alter table public.gigs drop constraint if exists gigs_type_check;
alter table public.gigs add constraint gigs_type_check check (type in ('brut', 'post'));
alter table public.gigs add column if not exists exemple_url text;
alter table public.gigs add column if not exists date_limite date;

alter table public.gig_livraisons add column if not exists tiktok_url text;
alter table public.gig_livraisons add column if not exists spark_code text;
alter table public.gig_livraisons add column if not exists spark_jours integer;
alter table public.gig_livraisons add column if not exists spark_at timestamptz;
alter table public.gig_livraisons drop constraint if exists gig_livraisons_spark_check;
alter table public.gig_livraisons add constraint gig_livraisons_spark_check check (
  (spark_code is null or spark_code ~ '^#?[A-Za-z0-9+/=_-]{8,300}$')
  and (tiktok_url is null or tiktok_url ~ '^https://([a-z]+\.)?tiktok\.com/')
  and (spark_jours is null or spark_jours between 7 and 365)
);

alter table public.gig_createurs add column if not exists etoiles integer check (etoiles between 1 and 5);

-- Le créateur donne (ou corrige) le lien de son post et son Spark code, sur une livraison à lui pas encore refusée.
create or replace function public.gig_spark(p_livraison uuid, p_url text, p_code text, p_jours integer)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  update public.gig_livraisons l
     set tiktok_url = nullif(trim(p_url), ''),
         spark_code = nullif(regexp_replace(coalesce(p_code, ''), '\s', '', 'g'), ''),
         spark_jours = p_jours,
         spark_at = now()
   where l.id = p_livraison
     and l.poster_id = auth.uid()
     and l.statut <> 'refusee';
  if not found then
    raise exception 'livraison introuvable';
  end if;
end;
$$;
revoke all on function public.gig_spark(uuid, text, text, integer) from public, anon;
grant execute on function public.gig_spark(uuid, text, text, integer) to authenticated;
