-- 1032 : les podz ne refont que des diaporamas (09/12, Adrien). ✅ Appliquée le 2026-12-09.
--
-- Depuis 0984, un podz dont le manifeste disait `posts_prouves.videos: true` (coolgirl, inkform,
-- recetas) comptait aussi les VIDÉOS de ses comptes modèles parmi ses posts prouvés à refaire. Or
-- les ateliers ne font que des diaporamas : ces vidéos restaient « à refaire » pour toujours et le
-- guichet refusait leurs full tests (`remakes_a_faire`), inkform le 09/12 avec 2 vidéos.
--
-- Désormais une vidéo n'est jamais retenue : elle reste en base, hors du compteur et de la boîte.
--   - les vidéos retenues passent à `retenu = false` ;
--   - un déclencheur garde la règle pour les relevés à venir (script et fonction `pods`, qui
--     relisent d'ailleurs cette colonne pour savoir si le podz « refait des vidéos ») ;
--   - les trois manifestes passent à `videos: false` (même PR).
--
-- Retour arrière : `drop trigger podz_posts_modeles_diaporamas on public.podz_posts_modeles;`
-- puis remettre `retenu = true` sur les vidéos des podz voulus.

set lock_timeout = '5s';

update public.podz_posts_modeles set retenu = false where diaporama is false and retenu;

create or replace function public.podz_posts_modeles_diaporamas()
returns trigger
language plpgsql
set search_path to 'public'
as $$
begin
  if new.diaporama is false then
    new.retenu := false;
  end if;
  return new;
end;
$$;

drop trigger if exists podz_posts_modeles_diaporamas on public.podz_posts_modeles;
create trigger podz_posts_modeles_diaporamas
  before insert or update on public.podz_posts_modeles
  for each row execute function public.podz_posts_modeles_diaporamas();

comment on column public.podz_posts_modeles.retenu is
  'Le post est du genre que le podz refait : un diaporama. Une vidéo n''est jamais retenue depuis le 09/12 (1032, déclencheur). Seuls les posts retenus comptent au compteur et à la boîte.';
