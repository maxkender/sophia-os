-- 0898 (1/12, Max) : le « mode guidé premier post », EN TEST seulement (réglage guide_premier_post.actif = false :
-- rien n'apparaît aux posteurs). Ajouts seulement.
--  - guide_pp_medias : la vidéo complète (étape 0) et les 7 clips, par langue (repli anglais), sous-titres possibles.
--  - guide_pp_suivi : par posteur (et à part pour les tests) : ouverture du guide, étapes cochées, liens proposés et refusés.
--  - bucket public « guide-premier-post » pour les vidéos (écriture admin).

insert into public.reglages (cle, valeur) values ('guide_premier_post', '{"actif": false}'::jsonb)
on conflict (cle) do nothing;

create table if not exists public.guide_pp_medias (
  langue text not null,
  etape smallint not null check (etape between 0 and 7),
  video_url text,
  sous_titres_url text,
  maj_at timestamptz not null default now(),
  maj_par uuid,
  primary key (langue, etape)
);
alter table public.guide_pp_medias enable row level security;
create policy guide_pp_medias_lecture on public.guide_pp_medias for select to authenticated using (true);
create policy guide_pp_medias_admin on public.guide_pp_medias for all to authenticated using (public.is_admin()) with check (public.is_admin());

create table if not exists public.guide_pp_suivi (
  poster_id uuid not null references public.profiles (id) on delete cascade,
  test boolean not null default false,
  ouvert_at timestamptz not null default now(),
  vu_at timestamptz not null default now(),
  etapes smallint[] not null default '{}',
  liens_proposes integer not null default 0,
  liens_refuses integer not null default 0,
  refus jsonb not null default '{}'::jsonb,
  dernier_refus text,
  lien_accepte text,
  primary key (poster_id, test)
);
alter table public.guide_pp_suivi enable row level security;
create policy guide_pp_suivi_admin on public.guide_pp_suivi for select to authenticated using (public.is_admin() or poster_id = auth.uid());

-- Ouverture du guide et étapes cochées, par le posteur connecté (ou l'admin en test).
create or replace function public.guide_pp_noter(p_test boolean, p_etapes smallint[] default null)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if auth.uid() is null then raise exception 'connexion requise'; end if;
  if p_test and not public.is_admin() then raise exception 'test réservé à l''admin'; end if;
  insert into public.guide_pp_suivi (poster_id, test, etapes)
  values (auth.uid(), p_test, coalesce((select array_agg(distinct e order by e) from unnest(p_etapes) e where e between 1 and 7), '{}'))
  on conflict (poster_id, test) do update
     set vu_at = now(),
         etapes = case when p_etapes is null then public.guide_pp_suivi.etapes
                       else coalesce((select array_agg(distinct e order by e) from unnest(p_etapes) e where e between 1 and 7), '{}') end;
end;
$$;
revoke all on function public.guide_pp_noter(boolean, smallint[]) from public, anon;
grant execute on function public.guide_pp_noter(boolean, smallint[]) to authenticated;

-- Le suivi pour l'admin : par posteur, ouverture, étapes, taux de liens refusés.
create or replace function public.guide_pp_suivi_liste(p_test boolean default null)
returns table (poster_id uuid, nom text, test boolean, ouvert_at timestamptz, vu_at timestamptz, etapes smallint[],
               liens_proposes integer, liens_refuses integer, taux_refus numeric, refus jsonb, dernier_refus text, lien_accepte text)
language sql
stable
security definer
set search_path to 'public'
as $$
  select s.poster_id, btrim(coalesce(p.prenom, '') || ' ' || coalesce(p.nom, '')), s.test, s.ouvert_at, s.vu_at, s.etapes,
         s.liens_proposes, s.liens_refuses,
         case when s.liens_proposes > 0 then round(100.0 * s.liens_refuses / s.liens_proposes, 1) end,
         s.refus, s.dernier_refus, s.lien_accepte
    from public.guide_pp_suivi s join public.profiles p on p.id = s.poster_id
   where public.is_admin() and (p_test is null or s.test = p_test)
   order by s.vu_at desc;
$$;
revoke all on function public.guide_pp_suivi_liste(boolean) from public, anon;
grant execute on function public.guide_pp_suivi_liste(boolean) to authenticated;

insert into storage.buckets (id, name, public) values ('guide-premier-post', 'guide-premier-post', true)
on conflict (id) do nothing;
create policy guide_pp_videos_admin on storage.objects for all to authenticated
  using (bucket_id = 'guide-premier-post' and public.is_admin())
  with check (bucket_id = 'guide-premier-post' and public.is_admin());
