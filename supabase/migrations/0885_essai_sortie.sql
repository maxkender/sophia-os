-- 0885 (30/11, Max : « trouve solution », « faut un truc pour relancer ») : un essai a toujours une fin.
--
-- Depuis 0686, une source à l'essai n'est jugée que le lundi où elle a 10 posts mesurés chez nous. Deux cas n'y
-- arrivent jamais et restaient « À l'essai » pour toujours, avec leur plafond de 30 posts :
--   * tous ses slideshows sont rejetés à l'import (@heathywithsara le 30/11 : 20 importés, 20 rejetés) : rien n'est
--     publié, donc rien n'est mesuré ;
--   * presque rien n'est gardé (@olivia_corporate_tips : 1 validé sur 30, 2 posts publiés), ou son label est trop
--     peu porté : les 10 mesures ne viennent pas, et un post sort de la fenêtre de mesure au bout de 30 jours.
--
-- Le lundi à 6 h 02, `sources_essais_juger` juge maintenant une source à l'essai dans le premier cas qui tient :
--   1. 10 posts mesurés ou plus (`essai_mesures_min`) : sur son r, comme avant (raison `r`) ;
--   2. son import est fini et TOUS ses slideshows sont rejetés : essai raté (raison `aucun_garde`) ;
--   3. elle est à l'essai depuis plus de `essai_jours_max` jours (21) : avec `posts_min` (5) posts mesurés ou plus,
--      sur son r (raison `r`) ; sinon essai raté (raison `delai`).
-- La raison est gardée dans `comptes_reference.essai_raison` ; la Bible la dit sur la tuile. Un essai raté n'efface
-- rien (20/11) et se relance d'un clic (`sources_essai_lever`, bouton de la Bible et de la page Sources), qui note
-- la raison `main`. `essai_jours_max` à 0 retire le délai.
--
-- ✅ Appliquée le 2026-11-30 (MCP). @soci.apuntes, levée à la main le matin même, a reçu la raison `main`.
--
-- Retour arrière : réappliquer `sources_essais_juger` et `sources_essai_lever` de 0686 ; la colonne et le réglage
-- peuvent rester.

set lock_timeout = '5s';

alter table public.comptes_reference
  add column if not exists essai_raison text check (essai_raison in ('r', 'aucun_garde', 'delai', 'main'));

comment on column public.comptes_reference.essai_raison is
  'Pourquoi l''essai a ce verdict (0885) : r (jugé sur son r), aucun_garde (tous ses slideshows rejetés à l''import), delai (pas assez de mesures dans le délai), main (levé à la main). Nul : pas jugé, ou jugé avant 0885.';

update public.reglages
   set valeur = jsonb_set(valeur, '{sources}',
     jsonb_build_object('essai_jours_max', 21) || coalesce(valeur->'sources', '{}'::jsonb), true)
 where cle = 'bleo';

create or replace function public.sources_essais_juger(p_forcer boolean default false)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  reg jsonb := coalesce((select valeur->'sources' from reglages where cle = 'bleo'), '{}'::jsonb);
  v_paris timestamp := now() at time zone 'Europe/Paris';
  v_mesures integer := greatest(1, coalesce((reg->>'essai_mesures_min')::integer, 10));
  v_posts_min integer := greatest(1, coalesce((reg->>'posts_min')::integer, 5));
  v_jours integer := greatest(0, coalesce((reg->>'essai_jours_max')::integer, 21));
  v_r_min numeric := coalesce((reg->>'r_min')::numeric, 1);
  v_rl_min numeric := coalesce((reg->>'r_vs_label_min')::numeric, 1);
  v_juges jsonb;
  v_raisons jsonb;
begin
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'sources : réservé aux admins' using errcode = '42501';
  end if;
  if not p_forcer and (extract(isodow from v_paris) <> 1 or extract(hour from v_paris) <> 6) then
    return jsonb_build_object('ignore', 'pas lundi 6 h à Paris');
  end if;

  with etat as (
    select cr.id,
           coalesce(sp.posts, 0) as posts,
           (coalesce(sp.r_mediane, 0) > v_r_min or coalesce(sp.r_vs_label, 0) > v_rl_min) as bon,
           v_jours > 0 and cr.essai_depuis < now() - make_interval(days => v_jours) as hors_delai,
           -- Import fini (plus rien dans la file ni en traitement, relevé vieux de 2 jours) et tout est rejeté.
           cr.essai_depuis < now() - interval '2 days'
             and exists (select 1 from contenus c where c.compte_reference_id = cr.id)
             and not exists (select 1 from contenus c where c.compte_reference_id = cr.id
                              and (c.statut <> 'rejete' or c.import_statut in ('pending', 'running')))
             and not exists (select 1 from import_file f where f.compte_reference_id = cr.id
                              and f.statut in ('pending', 'running')) as tout_rejete
      from comptes_reference cr
      left join source_performance sp on sp.compte_reference_id = cr.id
     where cr.essai_max is not null and cr.essai_verdict is null
  ),
  verdict as (
    select e.id,
           case when e.posts >= v_mesures then 'r'
                when e.tout_rejete then 'aucun_garde'
                when e.hors_delai and e.posts >= v_posts_min then 'r'
                when e.hors_delai then 'delai'
           end as raison,
           e.bon
      from etat e
  ),
  juges as (
    update comptes_reference cr
       set essai_verdict = case when v.raison = 'r' and v.bon then 'tient' else 'ne_tient_pas' end,
           essai_raison = v.raison,
           essai_juge_le = now(),
           essai_max = case when v.raison = 'r' and v.bon then null else cr.essai_max end
      from verdict v
     where v.id = cr.id and v.raison is not null
    returning cr.handle_tiktok, cr.essai_verdict, cr.essai_raison)
  select jsonb_object_agg(handle_tiktok, essai_verdict), jsonb_object_agg(handle_tiktok, essai_raison)
    into v_juges, v_raisons from juges;

  return jsonb_build_object('juges', coalesce(v_juges, '{}'::jsonb), 'raisons', coalesce(v_raisons, '{}'::jsonb));
end;
$function$;

comment on function public.sources_essais_juger(boolean) is
  'Sources (0686, 0885) : le lundi à 6 h 02 (cron `sources-essais-juger`), juge les sources en essai. Avec `essai_mesures_min` posts mesurés : r au-dessus du seuil ou au-dessus de son label, l''essai est levé ; sinon le plafond reste. Sans ces mesures : essai raté si tous ses slideshows sont rejetés, et au bout de `essai_jours_max` jours elle est jugée sur ce qu''elle a (`posts_min` mesures au moins, sinon essai raté).';

create or replace function public.sources_essai_lever(p_compte uuid)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'sources : réservé aux admins' using errcode = '42501';
  end if;
  update comptes_reference
     set essai_max = null, essai_verdict = 'tient', essai_raison = 'main', essai_juge_le = now()
   where id = p_compte and essai_depuis is not null;
  if not found then
    raise exception 'sources : cette source n''est pas en essai';
  end if;
  return public.maj_sources_ajouter(p_compte);
end;
$function$;

comment on function public.sources_essai_lever(uuid) is
  'Sources (0686, 0885) : lève l''essai d''une source à la main (en cours ou raté) et la remet dans la file ; la suite de son catalogue s''importe par tranches.';
