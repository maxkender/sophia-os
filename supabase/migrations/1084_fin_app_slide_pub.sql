-- 1084 : « remplacer la slide pub », la photo de remplacement par compte, la règle de compte sans interrupteur
-- (demande du 11/12, @gymtipswithjournai, male_fit → Calyra).
--
-- LE BESOIN. Sur les posts de @gymtipswithjournai, la pub JournAI n'est pas en dernière slide : elle est au milieu
-- (slides 4 à 8 dans 21 posts sur 30), parfois sans texte (un écran verrouillé avec juste « 5. »). « Remplacer » (la
-- dernière slide) coupait de vrais conseils, « ajouter » faisait deux pubs. Les corrections faites à la main sur les
-- posts « à l'essai » ne s'appliquaient pas à l'import du reste du catalogue. Max : « c'est plutôt remplacement
-- total » ; les autres slides qui montrent le concurrent : « par défaut remplacée c'est mieux, et choix de par quel
-- type de photo remplacer aussi ».
--
-- CE QUI CHANGE.
--   1. Un 5e choix, `remplacer_pub` : la slide qui fait la pub d'une appli (trouvée par son texte, sinon par la
--      vision) est remplacée SUR PLACE par la slide de l'application (image de la banque, texte de placement qui
--      garde son numéro). Sa position est notée au nettoyage (`contenus.fin_app_position`, avec ce qu'a vu la vision
--      dans `fin_app_vision`). Pas de slide pub trouvée : pas de slide de banque, placement normal.
--   2. Les autres slides dont l'image montre une appli (écran, icône, notification) gardent leur texte ; leur image
--      est remplacée par une photo du label du type choisi pour le compte (`comptes_reference.fin_app_photo` :
--      label = n'importe laquelle, bouffe, salle, nature), choisie par fin_app_photo_choisir.
--   3. Une règle de compte suffit : un compte qui a sa règle fait naître ses posts à cocher même si aucun de ses
--      labels n'a l'interrupteur de 1078, et la slide de l'application vient d'une application de ses labels qui a
--      une banque de fin.

-- 1. Le choix.
alter table public.contenus drop constraint if exists contenus_fin_app_choix_check;
alter table public.contenus add constraint contenus_fin_app_choix_check
  check (fin_app_choix is null or fin_app_choix in ('remplacer', 'remplacer_pub', 'ajouter', 'rien', 'ecarter'));
alter table public.comptes_reference drop constraint if exists comptes_reference_fin_app_choix_check;
alter table public.comptes_reference add constraint comptes_reference_fin_app_choix_check
  check (fin_app_choix is null or fin_app_choix in ('remplacer', 'remplacer_pub', 'ajouter', 'rien', 'ecarter'));

-- 2. Le type de photo de remplacement, sur le compte.
alter table public.comptes_reference add column if not exists fin_app_photo text;
alter table public.comptes_reference drop constraint if exists comptes_reference_fin_app_photo_check;
alter table public.comptes_reference add constraint comptes_reference_fin_app_photo_check
  check (fin_app_photo is null or fin_app_photo in ('label', 'bouffe', 'salle', 'nature'));
comment on column public.comptes_reference.fin_app_photo is
  '1084 : le type de photo du label qui remplace l''image d''une slide montrant une appli (vide = label, n''importe laquelle).';

-- 3. La slide pub repérée, sur le contenu.
alter table public.contenus
  add column if not exists fin_app_position integer,
  add column if not exists fin_app_vision jsonb;
comment on column public.contenus.fin_app_position is
  '1084 : « remplacer_pub » : la slide qui faisait la pub d''une appli, remplacée sur place par celle de l''application.';
comment on column public.contenus.fin_app_vision is
  '1084 : le repérage de la slide pub au nettoyage {fait, pub, montrent[], source, raison, essais, erreur}.';

-- 4. L'application de la slide de fin : un label à l'interrupteur allumé, sinon (règle de compte, ou post déjà
--    coché) une application de ses labels qui a une banque de fin.
create or replace function public.fin_app_banque_prete(p_application uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $function$
  select exists (select 1 from fins_app_modeles m
                  where m.application_id = p_application and m.actif
                    and exists (select 1 from fins_app_images i where i.modele_id = m.id));
$function$;

create or replace function public.fin_app_application(p_contenu uuid)
returns uuid
language sql
stable
security definer
set search_path to 'public'
as $function$
  select coalesce(
    (select la.application_id
       from contenu_labels cl
       join label_applications la on la.label_id = cl.label_id and la.fin_app
      where cl.contenu_id = p_contenu
      order by la.application_id
      limit 1),
    (select la.application_id
       from contenus c
       left join comptes_reference cr on cr.id = c.compte_reference_id
       join contenu_labels cl on cl.contenu_id = c.id
       join label_applications la on la.label_id = cl.label_id
      where c.id = p_contenu
        and (c.fin_app_choix is not null or cr.fin_app_choix is not null)
        and public.fin_app_banque_prete(la.application_id)
      order by la.application_id
      limit 1));
$function$;

-- 5. Cocher : « remplacer_pub » ne touche pas aux slides (la slide pub est repérée au nettoyage).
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
  if p_choix is null or p_choix not in ('remplacer', 'remplacer_pub', 'ajouter', 'rien', 'ecarter') then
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

  -- Le choix d'abord : fin_app_application lit le choix du contenu (règle de compte sans interrupteur).
  update contenus set import_statut = 'pending', import_erreur = null, import_tentatives = 0,
                      fin_app_choix = p_choix, fin_app_choisi_le = now(), fin_app_choisi_par = auth.uid(),
                      fin_app_position = null, fin_app_vision = null
   where id = p_contenu;

  if p_choix in ('remplacer', 'remplacer_pub', 'ajouter') then
    v_app := public.fin_app_application(p_contenu);
    if v_app is not null then v_modele := public.fin_app_modele_choisir(p_contenu, v_app); end if;
  end if;

  return jsonb_build_object('ok', true, 'choix', p_choix, 'modele', v_modele,
                            'slides', jsonb_array_length(coalesce((select structure_slides from contenus where id = p_contenu), '[]'::jsonb)));
end;
$function$;

-- Défaire un choix : le repérage part avec.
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
                      fin_app_choisi_par = null, fin_app_retiree = null, fin_app_modele = null,
                      fin_app_position = null, fin_app_vision = null
   where id = p_contenu;
  return jsonb_build_object('ok', true);
end;
$function$;

-- 6. La slide de l'application d'un contenu (deck_application.ts) : par l'interrupteur du label ou, sans lui, par
--    le choix fait (règle de compte) sur une application de ses labels qui a une banque. « remplacer_pub » rend la
--    position de la slide pub ; sans slide pub repérée, pas de slide de banque.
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
  select id, fin_app_choix, fin_app_modele, fin_app_position into c from contenus where id = p_contenu;
  if not found or c.fin_app_choix is null or c.fin_app_choix not in ('remplacer', 'remplacer_pub', 'ajouter') then
    return jsonb_build_object('applicable', false);
  end if;
  if c.fin_app_choix = 'remplacer_pub' and c.fin_app_position is null then
    return jsonb_build_object('applicable', false);
  end if;
  if not exists (select 1 from contenu_labels cl
                   join label_applications la on la.label_id = cl.label_id and la.application_id = p_application
                  where cl.contenu_id = p_contenu
                    and (la.fin_app or public.fin_app_banque_prete(p_application))) then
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
                            'media_id', v_media, 'reference_url', m.reference_url)
         || case when c.fin_app_choix = 'remplacer_pub' then jsonb_build_object('position', c.fin_app_position)
                 else '{}'::jsonb end;
end;
$function$;

-- 7. La règle d'un compte, avec son type de photo (p_photo vide : celui d'avant).
drop function if exists public.compte_fin_cocher(uuid, text);
create or replace function public.compte_fin_cocher(p_compte uuid, p_choix text, p_photo text default null)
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
  if p_choix is null or p_choix not in ('remplacer', 'remplacer_pub', 'ajouter', 'rien', 'ecarter') then
    raise exception 'choix inconnu : %', p_choix;
  end if;
  if p_photo is not null and p_photo not in ('label', 'bouffe', 'salle', 'nature') then
    raise exception 'type de photo inconnu : %', p_photo;
  end if;
  update comptes_reference set fin_app_choix = p_choix, fin_app_choisi_le = now(), fin_app_choisi_par = auth.uid(),
                               fin_app_photo = coalesce(p_photo, fin_app_photo)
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
  update comptes_reference set fin_app_choix = null, fin_app_choisi_le = null, fin_app_choisi_par = null,
                               fin_app_photo = null
   where id = p_compte;
  return jsonb_build_object('ok', found);
end;
$function$;

-- 8. Une photo du label d'un contenu, du type demandé, pour remplacer l'image d'une slide qui montre une appli :
--    propre (nettoyée, sans texte restant), sans visage reconnaissable, dont la légende ne parle ni d'écran ni
--    d'appli ni de collage, la moins servie (au hasard à égalité). Son compteur d'usage monte. NULL : aucune.
create or replace function public.fin_app_photo_choisir(p_contenu uuid, p_type text default 'label',
                                                        p_exclure uuid[] default '{}')
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_inclure text;
  v_exclure text := '\m(phones?|smartphones?|iphones?|screens?|screenshots?|apps?|applications?|interface|'
    || 'notifications?|collage|advertisements?|advertising|logos?|text|words|menus?|websites?|computers?|laptops?|'
    || 'tablets?|ipads?|charts?|graphs?|infographics?|grid|split)\M';
  v_id uuid;
  v_url text;
begin
  v_inclure := case coalesce(p_type, 'label')
    when 'bouffe' then '\m(food|meals?|dish|plates?|bowls?|salad|chicken|rice|eggs?|breakfast|lunch|dinner|snacks?|'
      || 'fruits?|berr(y|ies)|strawberr\w*|bananas?|avocados?|toast|oats|oatmeal|yog(h)?urt|smoothie|pasta|steak|'
      || 'salmon|fish|sandwich|wraps?|burgers?|pizza|vegetables?|broccoli|pancakes?|cereal|soup|potato(es)?|sushi|'
      || 'tacos?|nuts|granola|cooked|cooking)\M'
    when 'salle' then '\m(gym|dumbbells?|barbells?|weights?|bench|squats?|deadlifts?|treadmill|workouts?|exercis\w*|'
      || 'kettlebells?|weightlifting|fitness|training|pull-?ups?|machines?|cables?|lifting)\M'
    when 'nature' then '\m(nature|forest|beach|ocean|sea|mountains?|lake|sunset|sunrise|sky|park|trees?|fields?|'
      || 'river|landscape|outdoors?|hiking|trail|waterfall)\M'
    else null
  end;
  if p_type = 'bouffe' then
    -- Un pot de complément ou un emballage n'est pas un repas.
    v_exclure := replace(v_exclure, '|grid|split)', '|grid|split|labels?|packag\w*|bottles?|supplements?|powder)');
  end if;
  select m.id, m.url into v_id, v_url
    from media_library m
   where m.texte_restant = false and m.storage_path like 'propre/%'
     and coalesce(m.visage_identifiable, false) = false
     and not (m.id = any (coalesce(p_exclure, '{}'::uuid[])))
     and exists (select 1 from media_labels ml join contenu_labels cl on cl.label_id = ml.label_id
                  where ml.media_id = m.id and cl.contenu_id = p_contenu)
     and (m.caption is null and v_inclure is null or m.caption !~* v_exclure)
     and (v_inclure is null or m.caption ~* v_inclure)
   order by m.used_count, random()
   limit 1;
  if v_id is null then return null; end if;
  update media_library set used_count = used_count + 1 where id = v_id;
  return jsonb_build_object('id', v_id, 'url', v_url);
end;
$function$;

-- 9. Les posts à cocher, avec le type de photo de la règle de leur compte.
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
                   'regle_photo', cr.fin_app_photo,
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

-- 10. Les sources dont les labels servent une application qui a une banque de fin (la tuile d'une source y montre
--     sa règle de pub), avec leur règle.
create or replace function public.fin_app_sources_possibles()
returns jsonb
language sql
stable
security definer
set search_path to 'public'
as $function$
  select coalesce(jsonb_agg(jsonb_build_object('compte_id', t.compte_id, 'application', t.nom)), '[]'::jsonb)
    from (select distinct on (cr.id) cr.id as compte_id, a.nom
            from comptes_reference cr
            join compte_reference_labels crl on crl.compte_reference_id = cr.id
            join label_applications la on la.label_id = crl.label_id
            join applications a on a.id = la.application_id
           where public.fin_app_banque_prete(la.application_id)
           order by cr.id, la.fin_app desc, a.nom) t;
$function$;

revoke all on function public.fin_app_banque_prete(uuid) from public, anon;
revoke all on function public.compte_fin_cocher(uuid, text, text) from public, anon;
revoke all on function public.fin_app_photo_choisir(uuid, text, uuid[]) from public, anon, authenticated;
revoke all on function public.fin_app_sources_possibles() from public, anon;
grant execute on function public.fin_app_banque_prete(uuid) to authenticated, service_role;
grant execute on function public.compte_fin_cocher(uuid, text, text) to authenticated, service_role;
grant execute on function public.fin_app_photo_choisir(uuid, text, uuid[]) to service_role;
grant execute on function public.fin_app_sources_possibles() to authenticated, service_role;
