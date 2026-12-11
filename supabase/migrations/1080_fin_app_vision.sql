-- 1080 : la vision propose la fin de chaque post à cocher (demande du 10/12, food_girl_carbs).
--
-- LE BESOIN. 1079 fait décider par compte, sur 3 exemples. Mais certains comptes mélangent : @visionboards4u finit
-- tantôt par une pub HealthMeter, tantôt par un plat ; @thatgirlvaultco poste aussi des cheveux, des parfums, des
-- chiens. Max : « rebranche la vision pour tous les posts ». Testé sur 106 posts triés à la main : 106 d'accord.
-- Environ 1,5 centime par post (Gemini 3.5 Flash, ~8 300 jetons d'entrée pour 7 slides).
--
-- CE QUI CHANGE.
--   1. `contenus.fin_app_suggestion` (et sa raison) : un modèle de vision regarde les slides d'un post à cocher et
--      propose remplacer / ajouter / rien / écarter (fin_app_suggestion.ts, action `finAppSuggerer` d'import-contenu,
--      cron `fin-app-suggestions` chaque minute tant qu'il en reste). Rien n'est coché sans Max : l'écran À cocher
--      pré-sélectionne la suggestion, Max valide (un compte entier d'un clic).
--   2. Pas de suggestion pour un post dont le compte a sa règle (1079) : la règle le coche dans la minute.
--   3. Bail de 10 minutes par prise, 3 essais au plus : un post illisible reste sans suggestion, Max choisit seul.
--   4. fins_app_a_cocher rend la suggestion et sa raison.
--   La suggestion reste après le choix : on mesure l'accord entre la vision et Max.

alter table public.contenus
  add column if not exists fin_app_suggestion text,
  add column if not exists fin_app_suggestion_raison text,
  add column if not exists fin_app_suggere_le timestamptz,
  add column if not exists fin_app_suggestion_essais smallint not null default 0;
alter table public.contenus drop constraint if exists contenus_fin_app_suggestion_check;
alter table public.contenus add constraint contenus_fin_app_suggestion_check
  check (fin_app_suggestion is null or fin_app_suggestion in ('remplacer', 'ajouter', 'rien', 'ecarter'));
comment on column public.contenus.fin_app_suggestion is
  '1080 : la fin proposée par la vision avant que Max coche ; pré-sélectionnée dans l''écran À cocher, gardée après.';
comment on column public.contenus.fin_app_suggere_le is
  '1080 : quand la suggestion a été faite ; tant qu''elle manque, l''heure de la dernière prise (un bail de 10 minutes).';
create index if not exists contenus_a_suggerer_idx on public.contenus (created_at)
  where import_statut = 'a_cocher' and fin_app_suggestion is null;

-- Ce qui reste à suggérer : à cocher, sans suggestion, moins de 3 essais, bail échu, compte sans règle.
create or replace function public.fin_app_suggestions_a_faire()
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $function$
  select exists (select 1 from contenus c
                  where c.import_statut = 'a_cocher' and c.fin_app_suggestion is null
                    and c.fin_app_suggestion_essais < 3
                    and (c.fin_app_suggere_le is null or c.fin_app_suggere_le < now() - interval '10 minutes')
                    and not exists (select 1 from comptes_reference cr
                                     where cr.id = c.compte_reference_id and cr.fin_app_choix is not null));
$function$;

create or replace function public.fin_app_suggestions_prendre(p_n integer default 3)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_ids uuid[];
begin
  select array_agg(id) into v_ids
    from (select c.id from contenus c
           where c.import_statut = 'a_cocher' and c.fin_app_suggestion is null
             and c.fin_app_suggestion_essais < 3
             and (c.fin_app_suggere_le is null or c.fin_app_suggere_le < now() - interval '10 minutes')
             and not exists (select 1 from comptes_reference cr
                              where cr.id = c.compte_reference_id and cr.fin_app_choix is not null)
           order by c.created_at
           limit greatest(1, least(coalesce(p_n, 3), 10))
           for update of c skip locked) t;
  if v_ids is null then return '[]'::jsonb; end if;
  update contenus set fin_app_suggestion_essais = fin_app_suggestion_essais + 1, fin_app_suggere_le = now()
   where id = any (v_ids);
  return (select coalesce(jsonb_agg(jsonb_build_object(
            'id', c.id, 'titre', c.titre, 'langue_source', c.langue_source,
            'labels', coalesce((select jsonb_agg(l.nom order by l.nom) from contenu_labels cl
                                  join labels l on l.id = cl.label_id where cl.contenu_id = c.id), '[]'::jsonb),
            'application', (select jsonb_build_object('id', a.id, 'nom', a.nom, 'slug', a.slug)
                              from applications a where a.id = public.fin_app_application(c.id)),
            'slides', coalesce((select jsonb_agg(jsonb_build_object('position', (e->>'position')::int,
                                                   'url', coalesce(e->>'raw_url', e->>'reference_url'))
                                                 order by (e->>'position')::int)
                                  from jsonb_array_elements(coalesce(c.structure_slides, '[]'::jsonb)) e), '[]'::jsonb)
          ) order by c.created_at), '[]'::jsonb)
            from contenus c where c.id = any (v_ids));
end;
$function$;

-- Noter une suggestion. « remplacer » sur moins de 3 slides devient « ajouter » (contenu_fin_cocher refuserait).
create or replace function public.contenu_fin_suggerer(p_contenu uuid, p_choix text, p_raison text default null)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  c record;
  v_choix text := p_choix;
  v_raison text := nullif(btrim(coalesce(p_raison, '')), '');
begin
  if auth.uid() is not null and not public.is_admin_strict() then
    raise exception 'à cocher : réservé aux admins' using errcode = '42501';
  end if;
  if v_choix is null or v_choix not in ('remplacer', 'ajouter', 'rien', 'ecarter') then
    raise exception 'choix inconnu : %', p_choix;
  end if;
  select * into c from contenus where id = p_contenu for update;
  if not found then raise exception 'contenu introuvable'; end if;
  if c.import_statut is distinct from 'a_cocher' then
    return jsonb_build_object('ok', false, 'raison', 'déjà coché');
  end if;
  if v_choix = 'remplacer' and jsonb_array_length(coalesce(c.structure_slides, '[]'::jsonb)) < 3 then
    v_choix := 'ajouter';
    v_raison := concat_ws(' ', v_raison, '(trop peu de slides pour retirer la dernière : ajoutée)');
  end if;
  update contenus set fin_app_suggestion = v_choix, fin_app_suggestion_raison = left(v_raison, 300),
                      fin_app_suggere_le = now()
   where id = p_contenu;
  return jsonb_build_object('ok', true, 'choix', v_choix);
end;
$function$;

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
                   'suggestion', c.fin_app_suggestion, 'suggestion_raison', c.fin_app_suggestion_raison,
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

revoke all on function public.fin_app_suggestions_a_faire() from public, anon, authenticated;
revoke all on function public.fin_app_suggestions_prendre(integer) from public, anon, authenticated;
revoke all on function public.contenu_fin_suggerer(uuid, text, text) from public, anon, authenticated;
grant execute on function public.fin_app_suggestions_a_faire(), public.fin_app_suggestions_prendre(integer),
  public.contenu_fin_suggerer(uuid, text, text) to service_role;

-- Le cron (posé après le déploiement d'import-contenu) : la commande d'un worker d'import, autre corps, et
-- seulement s'il reste à suggérer.
do $c$
declare
  v_cmd text;
begin
  if exists (select 1 from cron.job where jobname = 'fin-app-suggestions') then
    return;
  end if;
  select command into v_cmd from cron.job where jobname = 'import-contenu-drain-1';
  if v_cmd is null or v_cmd not like '%{"worker":true}%' or v_cmd not like '%);' then
    raise exception '1080 : cron import-contenu-drain-1 introuvable ou inattendu';
  end if;
  v_cmd := replace(v_cmd, '{"worker":true}', '{"finAppSuggerer":true}');
  v_cmd := left(v_cmd, length(v_cmd) - 1) || ' where public.fin_app_suggestions_a_faire();';
  perform cron.schedule('fin-app-suggestions', '* * * * *', v_cmd);
end
$c$;
