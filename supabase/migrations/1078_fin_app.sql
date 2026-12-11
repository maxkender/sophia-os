-- 1078 : la slide de fin d'une application sur les imports d'un label (demande du 10/12, louaannee_calyra).
--
-- LE BESOIN. louaannee_calyra quitte le podz pour l'import classique : on importe les posts de ses comptes
-- modèles (@louaannee_healthy, @thatgirlvaultco, @visionboards4u). Leur dernière slide fait le plus souvent la pub
-- d'une appli concurrente (Ora, un compteur de calories) ; parfois il n'y en a pas. La détection des concurrents
-- (concurrents.ts) ne lit que le TEXTE : une capture d'Ora sans son nom lui échappe. Max : « c'est plus facile
-- manuellement », « je coche au moment d'importer (juste avant) », « tous les comptes suivent la même idée ».
--
-- CE QUI CHANGE.
--   1. `label_applications.fin_app` : l'interrupteur, par label × application (carte de l'application dans
--      Labels & applications). Éteint partout ; on l'allume pour louaannee_calyra × Calyra.
--   2. Un contenu importé pour un label dont l'interrupteur est allumé naît `import_statut = 'a_cocher'` : le
--      pipeline (claimContenu ne prend que pending/running/failed) l'attend. Rien d'autre ne le lit comme « en
--      cours », sauf source_suite_epuisee et sources_file, qui le comptent désormais avec ce qui reste à faire
--      (une source neuve reste « En import » tant que ses posts ne sont pas cochés, et ne passe pas pour épuisée).
--   3. On coche (contenu_fin_cocher) : `remplacer` (la dernière slide est retirée de structure_slides AVANT la
--      lecture, gardée dans `fin_app_retiree`, et une slide de l'application est ajoutée à la fin), `ajouter`
--      (une slide ajoutée, rien de retiré), `rien`, ou `ecarter` (rejeté, comme un post pas pertinent). Le contenu
--      repart dans le pipeline (`pending`). contenu_fin_decocher annule un choix tant que le pipeline n'a pas
--      commencé.
--   4. La slide ajoutée vient d'une banque faite d'avance (`fins_app_modeles`, `fins_app_images`) : une photo de
--      plat et la vraie capture de l'application, libellés traduits, sans logo, une image par langue ; le même
--      modèle pour tous les comptes d'un post (`contenus.fin_app_modele`, choisi au moins servi). Son texte
--      n'est pas incrusté : c'est le placement de l'application, forcé sur cette slide (deck_application.ts), que
--      le posteur pose, avec une image de référence (`fins_app_modeles.reference_url`). fin_app_slide la donne
--      au deck, pour une application et une langue.

-- 1. L'interrupteur.
alter table public.label_applications add column if not exists fin_app boolean not null default false;
comment on column public.label_applications.fin_app is
  '1078 : chaque post importé pour ce label se coche avant le pipeline (remplacer la dernière slide, ajouter une slide de l''application à la fin, rien, ne pas importer).';

-- 2. Le statut de pause.
alter table public.contenus drop constraint if exists contenus_import_statut_check;
alter table public.contenus add constraint contenus_import_statut_check
  check (import_statut = any (array['pending', 'running', 'done', 'failed', 'a_cocher']));
create index if not exists contenus_a_cocher_idx on public.contenus (created_at) where import_statut = 'a_cocher';

-- 3. La banque.
create table if not exists public.fins_app_modeles (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications(id) on delete cascade,
  -- « bol-saumon/telephone » : la photo et la variante.
  cle text not null,
  photo text not null,
  variante text not null check (variante in ('telephone', 'carte')),
  -- Où poser le texte : l'image de la langue de référence avec un texte d'exemple posé.
  reference_url text,
  actif boolean not null default true,
  created_at timestamptz not null default now(),
  unique (application_id, cle)
);
comment on table public.fins_app_modeles is
  '1078 : les modèles de la slide de fin d''une application (une photo de plat + la vraie capture de l''appli, sans logo, sans texte).';

create table if not exists public.fins_app_images (
  modele_id uuid not null references public.fins_app_modeles(id) on delete cascade,
  langue text not null,
  media_id uuid not null references public.media_library(id) on delete restrict,
  created_at timestamptz not null default now(),
  primary key (modele_id, langue)
);
comment on table public.fins_app_images is
  '1078 : l''image d''un modèle de fin dans une langue (libellés de l''appli traduits).';

alter table public.fins_app_modeles enable row level security;
alter table public.fins_app_images enable row level security;
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'fins_app_modeles'
                   and policyname = 'fins_app_modeles_admin') then
    create policy fins_app_modeles_admin on public.fins_app_modeles
      for select to authenticated using (public.is_admin());
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'fins_app_images'
                   and policyname = 'fins_app_images_admin') then
    create policy fins_app_images_admin on public.fins_app_images
      for select to authenticated using (public.is_admin());
  end if;
end $$;
revoke all on public.fins_app_modeles, public.fins_app_images from public, anon;
grant select on public.fins_app_modeles, public.fins_app_images to authenticated;
grant all on public.fins_app_modeles, public.fins_app_images to service_role;

-- 4. Le choix, sur le contenu.
alter table public.contenus
  add column if not exists fin_app_choix text,
  add column if not exists fin_app_choisi_le timestamptz,
  add column if not exists fin_app_choisi_par uuid,
  add column if not exists fin_app_retiree jsonb,
  add column if not exists fin_app_modele uuid;
alter table public.contenus drop constraint if exists contenus_fin_app_choix_check;
alter table public.contenus add constraint contenus_fin_app_choix_check
  check (fin_app_choix is null or fin_app_choix in ('remplacer', 'ajouter', 'rien', 'ecarter'));
alter table public.contenus drop constraint if exists contenus_fin_app_modele_fkey;
alter table public.contenus add constraint contenus_fin_app_modele_fkey
  foreign key (fin_app_modele) references public.fins_app_modeles(id) on delete set null;
comment on column public.contenus.fin_app_choix is
  '1078 : coché avant l''import (remplacer la dernière slide, ajouter une slide de l''application, rien, écarter).';
comment on column public.contenus.fin_app_retiree is
  '1078 : la dernière slide retirée de structure_slides quand on a coché « remplacer ».';

-- 5. L'application dont la slide de fin s'applique à un contenu : un de ses labels a l'interrupteur allumé pour elle.
create or replace function public.fin_app_application(p_contenu uuid)
returns uuid
language sql
stable
security definer
set search_path to 'public'
as $function$
  select la.application_id
    from contenu_labels cl
    join label_applications la on la.label_id = cl.label_id and la.fin_app
   where cl.contenu_id = p_contenu
   order by la.application_id
   limit 1;
$function$;

-- Le modèle d'un contenu, choisi une fois (le moins servi, au hasard à égalité) : le même pour tous ses comptes.
create or replace function public.fin_app_modele_choisir(p_contenu uuid, p_application uuid)
returns uuid
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_modele uuid;
begin
  select fin_app_modele into v_modele from contenus where id = p_contenu;
  if v_modele is not null then return v_modele; end if;
  update contenus c
     set fin_app_modele = (select m.id from fins_app_modeles m
                            where m.application_id = p_application and m.actif
                              and exists (select 1 from fins_app_images i where i.modele_id = m.id)
                            order by (select count(*) from contenus x where x.fin_app_modele = m.id), random()
                            limit 1)
   where c.id = p_contenu and c.fin_app_modele is null;
  select fin_app_modele into v_modele from contenus where id = p_contenu;
  return v_modele;
end;
$function$;

-- 6. Les posts à cocher (l'écran de la Bible).
create or replace function public.fins_app_a_cocher(p_limite integer default 50)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $function$
declare
  v_total integer;
  v_liste jsonb;
begin
  if auth.uid() is not null and not public.is_admin_strict() then
    raise exception 'à cocher : réservé aux admins' using errcode = '42501';
  end if;
  select count(*) into v_total from contenus where import_statut = 'a_cocher';
  select coalesce(jsonb_agg(x order by x->>'created_at'), '[]'::jsonb) into v_liste
    from (select jsonb_build_object(
                   'id', c.id, 'titre', c.titre, 'source_url', c.source_url, 'created_at', c.created_at,
                   'vues_source', c.vues_source, 'langue_source', c.langue_source,
                   'handle', cr.handle_tiktok,
                   'labels', coalesce((select jsonb_agg(l.nom order by l.nom) from contenu_labels cl
                                         join labels l on l.id = cl.label_id where cl.contenu_id = c.id), '[]'::jsonb),
                   'application', (select jsonb_build_object('id', a.id, 'nom', a.nom)
                                     from applications a where a.id = public.fin_app_application(c.id)),
                   'slides', coalesce((select jsonb_agg(jsonb_build_object('position', (e->>'position')::int,
                                                          'url', coalesce(e->>'raw_url', e->>'reference_url'))
                                                        order by (e->>'position')::int)
                                         from jsonb_array_elements(coalesce(c.structure_slides, '[]'::jsonb)) e), '[]'::jsonb)
                 ) as x
            from contenus c
            left join comptes_reference cr on cr.id = c.compte_reference_id
           where c.import_statut = 'a_cocher'
           order by c.created_at
           limit greatest(1, least(coalesce(p_limite, 50), 200))) t;
  return jsonb_build_object('total', v_total, 'contenus', v_liste);
end;
$function$;

-- 7. Cocher.
create or replace function public.contenu_fin_cocher(p_contenu uuid, p_choix text)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  c record;
  v_der jsonb;
  v_max integer;
  v_restantes jsonb;
  v_app uuid;
  v_modele uuid;
begin
  if auth.uid() is not null and not public.is_admin_strict() then
    raise exception 'à cocher : réservé aux admins' using errcode = '42501';
  end if;
  if p_choix is null or p_choix not in ('remplacer', 'ajouter', 'rien', 'ecarter') then
    raise exception 'choix inconnu : %', p_choix;
  end if;
  select * into c from contenus where id = p_contenu for update;
  if not found then raise exception 'contenu introuvable'; end if;
  if c.import_statut is distinct from 'a_cocher' then
    return jsonb_build_object('ok', false, 'raison', 'déjà coché');
  end if;

  if p_choix = 'ecarter' then
    update contenus set statut = 'rejete', import_statut = 'done', import_etape = 'ecarte_a_cocher',
                        import_erreur = 'écarté à la main avant l''import (À cocher)',
                        fin_app_choix = 'ecarter', fin_app_choisi_le = now(), fin_app_choisi_par = auth.uid()
     where id = p_contenu;
    return jsonb_build_object('ok', true, 'choix', p_choix);
  end if;

  if p_choix = 'remplacer' then
    select max((e->>'position')::int) into v_max from jsonb_array_elements(coalesce(c.structure_slides, '[]'::jsonb)) e;
    select e into v_der from jsonb_array_elements(c.structure_slides) e where (e->>'position')::int = v_max limit 1;
    select coalesce(jsonb_agg(e order by (e->>'position')::int), '[]'::jsonb) into v_restantes
      from jsonb_array_elements(c.structure_slides) e where (e->>'position')::int <> v_max;
    -- Avec la slide ajoutée, le post garde au moins trois slides (SLIDES_MIN).
    if jsonb_array_length(v_restantes) < 2 then
      return jsonb_build_object('ok', false, 'raison', 'trop peu de slides pour en retirer une');
    end if;
    update contenus set structure_slides = v_restantes, fin_app_retiree = v_der where id = p_contenu;
  end if;

  if p_choix in ('remplacer', 'ajouter') then
    v_app := public.fin_app_application(p_contenu);
    if v_app is not null then v_modele := public.fin_app_modele_choisir(p_contenu, v_app); end if;
  end if;

  update contenus set import_statut = 'pending', import_erreur = null, import_tentatives = 0,
                      fin_app_choix = p_choix, fin_app_choisi_le = now(), fin_app_choisi_par = auth.uid()
   where id = p_contenu;
  return jsonb_build_object('ok', true, 'choix', p_choix, 'modele', v_modele,
                            'slides', jsonb_array_length(coalesce((select structure_slides from contenus where id = p_contenu), '[]'::jsonb)));
end;
$function$;

-- Défaire un choix tant que le pipeline n'a pas commencé (une touche de travers).
create or replace function public.contenu_fin_decocher(p_contenu uuid)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  c record;
  v_slides jsonb;
begin
  if auth.uid() is not null and not public.is_admin_strict() then
    raise exception 'à cocher : réservé aux admins' using errcode = '42501';
  end if;
  select * into c from contenus where id = p_contenu for update;
  if not found then raise exception 'contenu introuvable'; end if;
  if c.fin_app_choix is null then return jsonb_build_object('ok', false, 'raison', 'pas coché'); end if;
  if not ((c.fin_app_choix = 'ecarter' and c.import_etape = 'ecarte_a_cocher')
          or (c.import_statut = 'pending' and c.import_etape is null and coalesce(c.import_tentatives, 0) = 0)) then
    return jsonb_build_object('ok', false, 'raison', 'le pipeline a déjà commencé');
  end if;
  v_slides := c.structure_slides;
  if c.fin_app_choix = 'remplacer' and c.fin_app_retiree is not null then
    select jsonb_agg(e order by (e->>'position')::int) into v_slides
      from jsonb_array_elements(coalesce(c.structure_slides, '[]'::jsonb) || jsonb_build_array(c.fin_app_retiree)) e;
  end if;
  update contenus set structure_slides = v_slides, statut = 'brouillon', import_statut = 'a_cocher',
                      import_etape = null, import_erreur = null, fin_app_choix = null, fin_app_choisi_le = null,
                      fin_app_choisi_par = null, fin_app_retiree = null, fin_app_modele = null
   where id = p_contenu;
  return jsonb_build_object('ok', true);
end;
$function$;

-- 8. La slide de fin d'un contenu pour une application et une langue (deck_application.ts).
create or replace function public.fin_app_slide(p_contenu uuid, p_application uuid, p_langue text)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  c record;
  v_modele uuid;
  m record;
  v_media uuid;
begin
  select id, fin_app_choix, fin_app_modele into c from contenus where id = p_contenu;
  if not found or c.fin_app_choix is null or c.fin_app_choix not in ('remplacer', 'ajouter') then
    return jsonb_build_object('applicable', false);
  end if;
  if not exists (select 1 from contenu_labels cl
                   join label_applications la on la.label_id = cl.label_id and la.application_id = p_application and la.fin_app
                  where cl.contenu_id = p_contenu) then
    return jsonb_build_object('applicable', false);
  end if;
  v_modele := public.fin_app_modele_choisir(p_contenu, p_application);
  select * into m from fins_app_modeles where id = v_modele;
  if v_modele is null or m.application_id is distinct from p_application then
    return jsonb_build_object('applicable', true, 'erreur', 'banque de fin vide pour cette application');
  end if;
  select media_id into v_media from fins_app_images where modele_id = v_modele and langue = p_langue;
  if v_media is null then
    return jsonb_build_object('applicable', true, 'modele_id', v_modele, 'erreur', format('slide de fin absente en %s', p_langue));
  end if;
  return jsonb_build_object('applicable', true, 'modele_id', v_modele, 'variante', m.variante,
                            'media_id', v_media, 'reference_url', m.reference_url);
end;
$function$;

revoke all on function public.fin_app_application(uuid) from public, anon;
revoke all on function public.fin_app_modele_choisir(uuid, uuid) from public, anon, authenticated;
revoke all on function public.fins_app_a_cocher(integer) from public, anon;
revoke all on function public.contenu_fin_cocher(uuid, text) from public, anon;
revoke all on function public.contenu_fin_decocher(uuid) from public, anon;
revoke all on function public.fin_app_slide(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.fin_app_application(uuid) to authenticated, service_role;
grant execute on function public.fin_app_modele_choisir(uuid, uuid) to service_role;
grant execute on function public.fins_app_a_cocher(integer), public.contenu_fin_cocher(uuid, text),
  public.contenu_fin_decocher(uuid) to authenticated, service_role;
grant execute on function public.fin_app_slide(uuid, uuid, text) to service_role;

-- 9. Ce qui reste à faire d'une source compte aussi ce qui attend d'être coché.
create or replace function public.source_suite_epuisee(p_compte uuid)
 returns boolean
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  with reg as (
    select coalesce((valeur->'sources'->>'suite_garde_min')::numeric, 0.10) as garde_min,
           greatest(1, coalesce((valeur->'sources'->>'suite_tranche_min')::int, 20)) as tranche_min
      from (select 1) u left join reglages r on r.cle = 'bleo'
  ),
  t as (
    select date_trunc('week', c.created_at at time zone 'Europe/Paris') as semaine,
           count(*) as n,
           count(*) filter (where c.statut = 'valide') as gardes,
           count(*) filter (where c.import_statut in ('pending', 'running', 'a_cocher')) as en_cours
      from contenus c
     where c.compte_reference_id = p_compte
     group by 1
  ),
  derniere as (
    select t.* from t, reg where t.n >= reg.tranche_min order by t.semaine desc limit 1
  )
  select coalesce((select d.en_cours = 0 and d.gardes < reg.garde_min * d.n from derniere d, reg), false)
     and exists (select 1 from comptes_reference cr where cr.id = p_compte and cr.essai_max is null)
     and not exists (select 1 from import_file f
                      where f.compte_reference_id = p_compte and f.statut in ('pending', 'running'));
$function$;

CREATE OR REPLACE FUNCTION public.sources_file()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  reg jsonb := coalesce((select valeur->'sources' from reglages where cle = 'bleo'), '{}'::jsonb);
  v_lot_max integer := greatest(1, coalesce((reg->>'lot_max')::integer, 6));
  v_npj integer := greatest(0, coalesce((reg->>'nouvelles_par_jour')::integer, 2));
  v_semaine date := date_trunc('week', now() at time zone 'Europe/Paris')::date;
  v_jour date := (now() at time zone 'Europe/Paris')::date;
  v_base date := public.sources_file_prochain_lot();
  v_lancees integer;
  v_dispo integer;
  run jsonb := (select valeur from reglages where cle = 'maj_sources_run');
  v_en_cours jsonb;
  v_attente jsonb;
  v_essais jsonb;
  v_neuves jsonb;
begin
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'sources : réservé aux admins' using errcode = '42501';
  end if;

  select count(*) into v_lancees from bleo_sources_decisions
   where raison = 'ajout' and (lancee_le at time zone 'Europe/Paris')::date = v_jour;
  v_dispo := greatest(v_npj - case when v_base = v_jour then v_lancees else 0 end, 0);

  if coalesce(run->>'statut', '') = 'running' then
    v_en_cours := jsonb_build_object(
      'handle', run->>'handle',
      'phase', run->>'phase',
      'restant', coalesce((run->>'restant')::integer, 0),
      'faits', coalesce((run->>'faits')::integer, 0),
      'total', jsonb_array_length(coalesce(run->'comptes', '[]'::jsonb)),
      'a_suivre', coalesce((select jsonb_agg(c->>'handle' order by o)
                              from jsonb_array_elements(run->'comptes') with ordinality as t(c, o)
                             where o > coalesce((run->>'index')::integer, 0)), '[]'::jsonb));
  end if;

  with attente as (
    select d.compte_reference_id, cr.handle_tiktok, cr.langue, cr.essai_max, d.raison, d.r_mediane, d.echec,
           (d.raison = 'ajout') as neuve,
           row_number() over (partition by (d.raison = 'ajout')
                              order by case when d.raison = 'ajout' then cr.created_at end,
                                       (d.raison <> 'ajout' and public.source_suite_epuisee(d.compte_reference_id)),
                                       d.r_mediane desc nulls last, d.meilleur_vues desc nulls last, cr.handle_tiktok) as rang
      from bleo_sources_decisions d
      join comptes_reference cr on cr.id = d.compte_reference_id and cr.is_active
     where d.semaine = v_semaine and d.decision in ('maj', 'peu_de_mesures') and d.lancee_le is null
       -- 0772 : une source neuve n'attend pas le lot (voir `neuves`), sauf après 5 relevés ratés.
       and not (d.raison = 'ajout' and d.essais < 5)
  ),
  datee as (
    select a.*,
           case when not a.neuve then v_base + ((a.rang - 1) / v_lot_max)::integer
                when v_npj = 0 then null
                when a.rang <= v_dispo then v_base
                else v_base + 1 + ((a.rang - v_dispo - 1) / v_npj)::integer end as prevu_le
      from attente a
  )
  select jsonb_agg(jsonb_build_object(
           'compte_reference_id', compte_reference_id, 'handle', handle_tiktok, 'langue', langue,
           'sorte', case when neuve then 'neuve' else 'maj' end, 'raison', raison,
           'essai_max', essai_max, 'r', r_mediane, 'prevu_le', prevu_le, 'echec', echec)
         order by prevu_le nulls last, neuve, rang)
    into v_attente from datee;

  -- 0772 : les sources neuves dont le premier import n'est pas fini. `releve` : le profil a été relevé
  -- (par le chemin immédiat, ou par une séquence d'avant 0772) ; `en_traitement` : ce qui reste dans la file
  -- et dans le pipeline (lecture, pertinence, note, nettoyage), et (1078) ce qui attend d'être coché.
  select jsonb_agg(jsonb_build_object(
           'compte_reference_id', z.id, 'handle', z.handle_tiktok, 'essai_max', z.essai_max,
           'essais', z.essais, 'echec', z.echec, 'lancee_le', z.lancee_le,
           'releve', z.releve, 'enfilees', z.urls_ajoutees, 'en_traitement', z.en_traitement)
         order by z.created_at)
    into v_neuves
    from (select cr.id, cr.handle_tiktok, cr.essai_max, cr.created_at, d.essais, d.echec, d.lancee_le, d.urls_ajoutees,
                 (d.urls_ajoutees is not null or (d.essais = 0 and d.lancee_le is not null)) as releve,
                 (select count(*) from import_file f where f.compte_reference_id = cr.id and f.statut in ('pending', 'running'))
                 + (select count(*) from contenus c where c.compte_reference_id = cr.id and c.import_statut in ('pending', 'running', 'a_cocher')) as en_traitement
            from bleo_sources_decisions d
            join comptes_reference cr on cr.id = d.compte_reference_id and cr.is_active
           where d.raison = 'ajout' and d.semaine >= v_semaine - 7
             and not exists (select 1 from bleo_sources_decisions d2
                              where d2.compte_reference_id = d.compte_reference_id and d2.semaine > d.semaine)) z
   where (not z.releve and (z.essais < 5 or z.lancee_le is not null)) or z.en_traitement > 0;

  select jsonb_agg(jsonb_build_object(
           'compte_reference_id', cr.id, 'handle', cr.handle_tiktok, 'langue', cr.langue,
           'label', (select min(l.nom) from compte_reference_labels crl join labels l on l.id = crl.label_id
                      where crl.compte_reference_id = cr.id),
           'essai_max', cr.essai_max, 'essai_depuis', cr.essai_depuis,
           'verdict', cr.essai_verdict, 'juge_le', cr.essai_juge_le,
           'importes', (select count(*) from contenus c where c.compte_reference_id = cr.id),
           'valides', (select count(*) from contenus c where c.compte_reference_id = cr.id
                        and c.statut = 'valide' and c.import_statut = 'done'),
           'posts', coalesce(sp.posts, 0), 'r', sp.r_mediane, 'r_vs_label', sp.r_vs_label)
         order by cr.essai_depuis desc)
    into v_essais
    from comptes_reference cr
    left join source_performance sp on sp.compte_reference_id = cr.id
   where cr.essai_depuis is not null and cr.is_active
     and (cr.essai_juge_le is null or cr.essai_juge_le > now() - interval '30 days');

  return jsonb_build_object(
    'en_cours', v_en_cours,
    'attente', coalesce(v_attente, '[]'::jsonb),
    'neuves', coalesce(v_neuves, '[]'::jsonb),
    'essais', coalesce(v_essais, '[]'::jsonb),
    'prochain_lot', v_base,
    'reglages', jsonb_build_object(
      'lot_max', v_lot_max, 'nouvelles_par_jour', v_npj,
      'essai_posts', coalesce((reg->>'essai_posts')::integer, 30),
      'essai_mesures_min', coalesce((reg->>'essai_mesures_min')::integer, 10),
      'posts_max_par_maj', coalesce((reg->>'posts_max_par_maj')::integer, 100)));
end;
$function$;
