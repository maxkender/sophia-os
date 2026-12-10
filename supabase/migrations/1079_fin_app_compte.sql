-- 1079 : la slide de fin se décide par compte (demande du 10/12, food_girl_carbs).
--
-- LE BESOIN. Depuis 1078, chaque post importé pour food_girl_carbs attend d'être coché un par un (remplacer la
-- dernière slide, ajouter une slide de Calyra, rien, ne pas importer) : cinq comptes à 30 posts. Max : « sur un
-- même compte, la publicité elle est au même endroit dans les slides. Je décide pour un compte, tu me montres 3
-- exemples du même compte, je sélectionne pour les 3, et si c'est les 3 mêmes, tu fais pareil pour tous les posts. »
--
-- CE QUI CHANGE.
--   1. Une règle par compte (`comptes_reference.fin_app_choix`). compte_fin_cocher la pose et coche aussitôt tous
--      les posts à cocher du compte ; ceux qui arrivent ensuite (mise à jour de la source) sont cochés par le cron
--      `fin-app-regles` (fin_app_regles_appliquer, chaque minute). compte_fin_oublier la retire : les posts suivants
--      redeviennent à cocher. Les 3 exemples, et le « si c'est les 3 mêmes », vivent dans l'écran À cocher.
--   2. « Remplacer » sur un post de moins de 3 slides n'est pas possible (contenu_fin_cocher le refuse) : la règle
--      y ajoute la slide de fin à la place.
--   3. contenus_fin_cocher_lot : quand les 3 exemples diffèrent, Max choisit post par post et valide tout d'un coup.
--   4. fins_app_a_cocher rend le compte (et sa règle) de chaque post et va jusqu'à 300 posts.
--   Le même jour, une première version (1079_fin_app_suggestion : un modèle de vision proposait le choix de chaque
--   post) a été posée puis retirée avant de servir : ses colonnes et fonctions tombent ici.

-- 0. La version « vision », retirée avant de servir.
drop function if exists public.fin_app_suggestions_a_faire();
drop function if exists public.fin_app_suggestions_prendre(integer);
drop function if exists public.contenu_fin_suggerer(uuid, text, text, text);
drop index if exists public.contenus_a_suggerer_idx;
alter table public.contenus drop constraint if exists contenus_fin_app_suggestion_check;
alter table public.contenus
  drop column if exists fin_app_suggestion,
  drop column if exists fin_app_suggestion_raison,
  drop column if exists fin_app_suggere_le,
  drop column if exists fin_app_suggere_par,
  drop column if exists fin_app_suggestion_essais;

-- 1. La règle, sur le compte.
alter table public.comptes_reference
  add column if not exists fin_app_choix text,
  add column if not exists fin_app_choisi_le timestamptz,
  add column if not exists fin_app_choisi_par uuid;
alter table public.comptes_reference drop constraint if exists comptes_reference_fin_app_choix_check;
alter table public.comptes_reference add constraint comptes_reference_fin_app_choix_check
  check (fin_app_choix is null or fin_app_choix in ('remplacer', 'ajouter', 'rien', 'ecarter'));
comment on column public.comptes_reference.fin_app_choix is
  '1079 : la slide de fin de tous les posts à cocher de ce compte (décidée sur 3 exemples dans l''écran À cocher).';

-- 2. Cocher un post selon une règle : « remplacer » impossible (moins de 3 slides) → « ajouter ».
create or replace function public.fin_app_cocher_selon_regle(p_contenu uuid, p_choix text)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_res jsonb;
begin
  v_res := public.contenu_fin_cocher(p_contenu, p_choix);
  if p_choix = 'remplacer' and not coalesce((v_res->>'ok')::boolean, false)
     and coalesce(v_res->>'raison', '') like 'trop peu de slides%' then
    v_res := public.contenu_fin_cocher(p_contenu, 'ajouter') || jsonb_build_object('repli', 'ajouter');
  end if;
  return v_res;
end;
$function$;

-- 3. La règle d'un compte : posée, puis appliquée à tous ses posts à cocher.
create or replace function public.compte_fin_cocher(p_compte uuid, p_choix text)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_id uuid;
  v_res jsonb;
  v_faits integer := 0;
  v_replis integer := 0;
  v_echecs integer := 0;
begin
  if auth.uid() is not null and not public.is_admin_strict() then
    raise exception 'à cocher : réservé aux admins' using errcode = '42501';
  end if;
  if p_choix is null or p_choix not in ('remplacer', 'ajouter', 'rien', 'ecarter') then
    raise exception 'choix inconnu : %', p_choix;
  end if;
  update comptes_reference set fin_app_choix = p_choix, fin_app_choisi_le = now(), fin_app_choisi_par = auth.uid()
   where id = p_compte;
  if not found then raise exception 'compte introuvable'; end if;
  for v_id in select id from contenus where compte_reference_id = p_compte and import_statut = 'a_cocher'
               order by created_at loop
    begin
      v_res := public.fin_app_cocher_selon_regle(v_id, p_choix);
    exception when others then
      v_res := jsonb_build_object('ok', false, 'raison', sqlerrm);
    end;
    if coalesce((v_res->>'ok')::boolean, false) then
      v_faits := v_faits + 1;
      if v_res ? 'repli' then v_replis := v_replis + 1; end if;
    else
      v_echecs := v_echecs + 1;
    end if;
  end loop;
  return jsonb_build_object('faits', v_faits, 'replis', v_replis, 'echecs', v_echecs);
end;
$function$;

-- 4. Oublier la règle : les posts suivants du compte redeviennent à cocher (ceux déjà cochés ne bougent pas).
create or replace function public.compte_fin_oublier(p_compte uuid)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  if auth.uid() is not null and not public.is_admin_strict() then
    raise exception 'à cocher : réservé aux admins' using errcode = '42501';
  end if;
  update comptes_reference set fin_app_choix = null, fin_app_choisi_le = null, fin_app_choisi_par = null
   where id = p_compte;
  return jsonb_build_object('ok', found);
end;
$function$;

-- 5. Les posts arrivés depuis, sur un compte qui a sa règle (cron fin-app-regles).
create or replace function public.fin_app_regles_appliquer()
returns integer
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  r record;
  v_n integer := 0;
begin
  for r in select c.id, cr.fin_app_choix
             from contenus c
             join comptes_reference cr on cr.id = c.compte_reference_id
            where c.import_statut = 'a_cocher' and cr.fin_app_choix is not null
            order by c.created_at
            limit 200 loop
    begin
      perform public.fin_app_cocher_selon_regle(r.id, r.fin_app_choix);
      v_n := v_n + 1;
    exception when others then
      raise warning 'fin-app-regles : % : %', r.id, sqlerrm;
    end;
  end loop;
  return v_n;
end;
$function$;

-- 6. Cocher en lot (post par post, quand les exemples d'un compte diffèrent) : un échec n'arrête pas les autres.
create or replace function public.contenus_fin_cocher_lot(p_choix jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_item jsonb;
  v_res jsonb;
  v_resultats jsonb := '[]'::jsonb;
  v_faits integer := 0;
  v_echecs integer := 0;
begin
  if auth.uid() is not null and not public.is_admin_strict() then
    raise exception 'à cocher : réservé aux admins' using errcode = '42501';
  end if;
  if p_choix is null or jsonb_typeof(p_choix) <> 'array' then
    raise exception 'à cocher en lot : une liste [{id, choix}] est attendue';
  end if;
  if jsonb_array_length(p_choix) > 300 then
    raise exception 'à cocher en lot : 300 posts au plus par envoi';
  end if;
  for v_item in select e from jsonb_array_elements(p_choix) e loop
    begin
      v_res := public.contenu_fin_cocher((v_item->>'id')::uuid, v_item->>'choix');
    exception when others then
      v_res := jsonb_build_object('ok', false, 'raison', sqlerrm);
    end;
    if coalesce((v_res->>'ok')::boolean, false) then v_faits := v_faits + 1; else v_echecs := v_echecs + 1; end if;
    v_resultats := v_resultats || jsonb_build_array(jsonb_build_object('id', v_item->>'id') || v_res);
  end loop;
  return jsonb_build_object('faits', v_faits, 'echecs', v_echecs, 'resultats', v_resultats);
end;
$function$;

-- 7. Les posts à cocher, avec leur compte (et sa règle), jusqu'à 300.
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
                   'compte_id', c.compte_reference_id, 'handle', cr.handle_tiktok, 'regle_compte', cr.fin_app_choix,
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
           limit greatest(1, least(coalesce(p_limite, 50), 300))) t;
  return jsonb_build_object('total', v_total, 'contenus', v_liste);
end;
$function$;

revoke all on function public.fin_app_cocher_selon_regle(uuid, text) from public, anon, authenticated;
revoke all on function public.fin_app_regles_appliquer() from public, anon, authenticated;
revoke all on function public.compte_fin_cocher(uuid, text), public.compte_fin_oublier(uuid),
  public.contenus_fin_cocher_lot(jsonb) from public, anon;
grant execute on function public.fin_app_cocher_selon_regle(uuid, text), public.fin_app_regles_appliquer() to service_role;
grant execute on function public.compte_fin_cocher(uuid, text), public.compte_fin_oublier(uuid),
  public.contenus_fin_cocher_lot(jsonb) to authenticated, service_role;

-- 8. Le cron : rien qu'une fonction SQL, chaque minute (une lecture sur l'index des posts à cocher quand rien n'attend).
do $c$
begin
  if not exists (select 1 from cron.job where jobname = 'fin-app-regles') then
    perform cron.schedule('fin-app-regles', '* * * * *', 'select public.fin_app_regles_appliquer();');
  end if;
end
$c$;
