-- 1015 (08/12, OK de Max) : import d'un post seul depuis la Bible, avec une note.
-- Le post entre dans la banque des slideshows lus (exemples_natifs, lue chaque minute par `exemples-natifs` :
-- Apify puis lecture des slides), marqué `origine = 'import'`, avec la note et l'app (Sophia, Calyra…) pour qui le
-- refaire (garder ses photos et sa structure, réécrire le texte).
-- `origine` : 'natif' (la banque d'exemples d'avant, valeur par défaut de toutes les lignes), 'veille' (posts relevés
-- par la veille), 'import' (posts importés de la Bible). La traduction ancrée ne lit que les 'natif'.
alter table public.exemples_natifs add column if not exists origine text not null default 'natif';
alter table public.exemples_natifs add column if not exists note text;
alter table public.exemples_natifs add column if not exists application_id uuid references public.applications(id) on delete set null;
do $c$
begin
  if not exists (select 1 from pg_constraint where conname = 'exemples_natifs_origine_check') then
    alter table public.exemples_natifs add constraint exemples_natifs_origine_check check (origine in ('natif', 'veille', 'import'));
  end if;
end
$c$;
create index if not exists exemples_natifs_origine_idx on public.exemples_natifs (origine, statut);
comment on column public.exemples_natifs.origine is
  '1015 : natif (banque d''exemples de la traduction ancrée), veille (relevé par la veille), import (post importé de la Bible, à refaire). La traduction ne lit que natif.';
comment on column public.exemples_natifs.note is '1015 : la note de l''import (ce qu''il faut en faire).';
comment on column public.exemples_natifs.application_id is '1015 : l''app pour laquelle refaire le post importé.';
