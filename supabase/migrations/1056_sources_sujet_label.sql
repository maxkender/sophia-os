-- 1056 — 10/12 (Max) : « lancer une recherche sur un label, sans explication ni rien, et l'agent a compris ce
-- qu'était le label alpha_male par exemple en regardant nos comptes ». Un clic sur un label dans la Bible met
-- dans la file un sujet « Sources pour le label … » dont la consigne est écrite par l'OS : nos comptes sur le
-- label, ses meilleures sources (modèles), l'app qu'il sert, son public et ses langues. Même texte que les
-- sujets automatiques du jour (1027), sans la marque « auto », donc pris avant eux (1051 : cree_par).
-- Ajout seulement : aucune donnée existante n'est modifiée.
create or replace function public.sources_sujet_label(
  p_label uuid,
  p_budget numeric default null,
  p_cartes integer default null)
returns public.sources_sujets
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  l record;
  v_app text;
  v_modeles text;
  v_nos_comptes text;
  v_langues text[];
  s public.sources_sujets;
begin
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'réservé à l''admin' using errcode = '42501';
  end if;
  select * into l from labels where id = p_label;
  if l.id is null then
    raise exception 'sources : label inconnu';
  end if;
  select a.nom into v_app from applications a where a.id = l.application_id;

  -- Les modèles : ses sources actives, les meilleures d'abord (5), puis ses comptes de la Bible (3).
  select string_agg('@' || y.handle, ', ' order by y.prio, y.perf desc nulls last, y.handle) into v_modeles
    from (select distinct on (x.handle) x.* from (
      (select distinct on (lower(ltrim(btrim(r.handle_tiktok), '@')))
              lower(ltrim(btrim(r.handle_tiktok), '@')) as handle, 1 as prio, p.perf_moyenne::double precision as perf
         from compte_reference_labels crl
         join comptes_reference r on r.id = crl.compte_reference_id and r.is_active
         left join piste_comptes_reference p on p.compte_reference_id = r.id
        where crl.label_id = l.id and coalesce(btrim(r.handle_tiktok), '') <> ''
        order by lower(ltrim(btrim(r.handle_tiktok), '@')), p.perf_moyenne desc nulls last
        limit 5)
      union all
      (select distinct on (lower(ltrim(btrim(b.handle), '@')))
              lower(ltrim(btrim(b.handle), '@')), 2, b.vues_mediane::double precision
         from bible_comptes b
        where b.label_id = l.id and b.supprime_at is null and coalesce(btrim(b.handle), '') <> ''
        order by lower(ltrim(btrim(b.handle), '@')), b.vues_mediane desc nulls last
        limit 3)
    ) x order by x.handle, x.prio) y;

  -- Nos comptes actifs sur le label (5) : ce que le label donne chez nous.
  select string_agg('@' || z.h, ', ' order by z.n desc, z.h) into v_nos_comptes
    from (select lower(ltrim(btrim(co.handle_tiktok), '@')) as h,
                 (select count(*) from posts po where po.compte_id = co.id and po.publie_url is not null
                    and po.created_at > now() - interval '30 days') as n
            from compte_labels cl
            join comptes co on co.id = cl.compte_id and co.is_active
           where cl.label_id = l.id and coalesce(btrim(co.handle_tiktok), '') <> ''
           order by n desc, h
           limit 5) z;

  -- Les langues de nos comptes actifs sur le label, les plus servies d'abord.
  select array_agg(z.lg order by z.n desc, z.lg) into v_langues
    from (select lower(btrim(co.langue)) as lg, count(*) as n
            from compte_labels cl
            join comptes co on co.id = cl.compte_id and co.is_active
           where cl.label_id = l.id and coalesce(btrim(co.langue), '') <> ''
           group by 1) z;

  s := public.sources_sujet_ajouter(
    format('Sources pour le label %s (%s)', l.nom, l.slug),
    format(
      'Demandé dans la Bible, sans explication : comprends d''abord ce qu''est le label %s (%s%s) en regardant nos comptes '
      'sur ce label%s et ses modèles (ses meilleures sources)%s : lis au moins 3 slides d''un modèle et les derniers posts '
      'du label (posts de nos comptes) avant de chercher. Puis trouve de nouveaux comptes TikTok à slideshows, sources pour '
      'ce label. RÈGLE D''OR : le compte doit coller à l''app servie par le label (%s) : ses sujets mènent naturellement '
      'vers l''app (un public qui pourrait la télécharger, des thèmes où la slide de l''app a du sens). Pas besoin de '
      'ressembler exactement aux modèles : des sujets proches et le même public suffisent. Écarte un compte qui fait des '
      'vues mais ne colle pas à l''app. Slideshows seulement. Jamais un compte déjà dans la Bible, dans nos comptes ou '
      'déjà proposé. Chaque carte porte ce label (label_id) et le nomme dans « pourquoi ». Langues de nos comptes sur ce '
      'label, les plus servies d''abord : %s.',
      l.nom, l.slug,
      case l.genre when 'femme' then ', public féminin' when 'homme' then ', public masculin' else '' end,
      coalesce(' (' || v_nos_comptes || ')', ''),
      coalesce(' (' || v_modeles || ')', ''),
      coalesce(v_app, 'Sophia'),
      coalesce(array_to_string(v_langues[1:8], ', '), 'en')),
    coalesce(v_langues, array['en']),
    l.id,
    p_budget,
    p_cartes,
    null);
  return s;
end;
$function$;

revoke all on function public.sources_sujet_label(uuid, numeric, integer) from public, anon;
grant execute on function public.sources_sujet_label(uuid, numeric, integer) to authenticated, service_role;
