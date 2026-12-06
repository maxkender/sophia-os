-- 0981 : la soupape du dimanche suit la règle des paliers (posts à 10 k).
-- Go de Max le 6/12.
--
-- La soupape (`bleo_ouvrir_langues_podz`, dimanche 20 h) ouvre des langues aux
-- labels 100 % podz sans palier. Elle jugeait sur les vues face à la médiane
-- de chaque langue : polytay (0,9 % de posts à 10 k) ou milly (0 %) gagnaient
-- des langues. Désormais, un label n'en reçoit que s'il remplit la règle des
-- paliers (0980) : au moins 2,3 % de posts à 10 k sur 14 jours, sur 30 posts
-- au moins (réglage `podz_paliers.dix_k`, fonction `podz_label_dix_k`). Le
-- nombre de langues (3, 2, 1) reste décidé par la performance lissée.
--
-- Seuls changent : 4 déclarations, la lecture de `podz_label_dix_k` et deux
-- raisons de refus. Retour arrière : réappliquer la fonction d'avant (0874).
--
-- ✅ Appliquée le 2026-12-06 à 15 h 17 (heure de Paris, MCP), sur go de Max.
-- Ce soir à 20 h, seuls sagace (da, et, nl), dorian (lv, sk, cs) et
-- mentalmaxxing (el, cs, fi) reçoivent des langues. polytay, fathomly,
-- white-bg, milly et cozy-girl restent sous 2,3 % ; charl et raretheory ont
-- moins de 30 posts.

set lock_timeout = '5s';

CREATE OR REPLACE FUNCTION public.bleo_ouvrir_langues_podz(p_appliquer boolean DEFAULT false)
 RETURNS TABLE(pod text, label text, pleines boolean, perf numeric, posts integer, derniere_ouverture timestamp with time zone, langue_proposee text, ouverte boolean, raison text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  cfg jsonb := coalesce((select valeur->'soupape_langues' from reglages where cle = 'bleo'), '{}'::jsonb);
  v_posts_min integer := coalesce((cfg->>'posts_min')::integer, 5);
  v_lissage numeric := greatest(coalesce((cfg->>'lissage')::numeric, 10), 0);
  -- Les paliers de performance lissée : le 1er donne `par_lot` langues, puis une de moins à chaque palier.
  v_paliers numeric[] := coalesce(array(select jsonb_array_elements_text(cfg->'paliers')::numeric), array[1.0, 0.75, 0.5]);
  v_jours integer := coalesce((cfg->>'jours_entre')::integer, 6);
  v_lot integer := greatest(coalesce((cfg->>'par_lot')::integer, 3), 1);
  v_par integer := greatest(coalesce((cfg->>'recrues_par_ouverture')::integer, 6), 1);
  v_exclues text[] := coalesce(array(select lower(jsonb_array_elements_text(cfg->'exclues'))), array['ar','he','fa','ur','ja']);
  -- 0981 : la règle des paliers (0980) : posts à 10 k sur 14 jours.
  v_dix_cfg jsonb := coalesce((select valeur->'dix_k' from reglages where cle = 'podz_paliers'), '{}'::jsonb);
  v_dix_part numeric := coalesce((v_dix_cfg->>'part_min')::numeric, 0.023);
  v_dix_min integer := coalesce((v_dix_cfg->>'posts_min')::integer, 30);
  v_dix record;
  -- Ce qu'il reste à ouvrir de chaque langue dans ce passage : {langue: places}.
  v_places jsonb;
  -- Les langues déjà données à chaque label dans ce passage : {label_id: [langues]}.
  v_donnees jsonb := '{}'::jsonb;
  -- La performance de chaque label dans son application : {label_id: {perf, passages}}.
  v_stats jsonb := '{}'::jsonb;
  r record;
  v_langue text;
  v_n integer;
  v_max integer;
  v_lissee numeric;
  v_app record;
  v_ok boolean;
  v_raison text;
begin
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'podz : réservé aux admins' using errcode = '42501';
  end if;

  -- Une langue nourrit un podz par tranche de `recrues_par_ouverture` recrues en 14 jours (au moins un).
  select coalesce(jsonb_object_agg(x.langue, greatest(1, x.n / v_par)), '{}'::jsonb) into v_places
    from (select lower(c.langue) as langue, count(*)::integer as n
            from comptes c
           where c.is_active and c.langue is not null and c.created_at >= now() - interval '14 days'
           group by 1) x
   where split_part(x.langue, '-', 1) <> all (v_exclues);

  -- La performance de chaque label dans SON application (la première qu'il sert, ordre du catalogue).
  for v_app in
    select x.app, array_agg(x.label_id) as labels
      from (select distinct p.label_id,
                   (select a.id from applications a
                     where a.id = any (public.label_applications_ids(p.label_id))
                     order by a.id limit 1) as app
              from pods p where p.actif and p.langues is not null and p.label_id is not null) x
     where x.app is not null
     group by x.app
  loop
    select v_stats || coalesce(jsonb_object_agg(s0.label_id::text,
                         jsonb_build_object('perf', s0.perf_label / nullif(s0.perf_flotte, 0), 'passages', s0.passages)), '{}'::jsonb)
      into v_stats
      from stats_choix_label((select array_agg(id) from labels), v_app.app, null, null, 0) s0
     where s0.label_id = any (v_app.labels);
  end loop;

  for r in
    select p.slug, p.label_id, p.langues, l.nom,
           (v_stats -> p.label_id::text ->> 'perf')::numeric as perf,
           (v_stats -> p.label_id::text ->> 'passages')::integer as passages,
           (select max(o.ouvert_le) from bleo_langues_ouvertes o
             where o.pod = p.slug and o.action = 'ouverte' and o.par = 'soupape') as derniere,
           -- Les langues du podz où l'on recrute ont-elles toutes un compte ? (affiché, ne bloque plus)
           not exists (
             select 1 from unnest(p.langues) d
              where exists (select 1 from comptes c where c.is_active and lower(c.langue) = lower(d)
                                                      and c.created_at >= now() - interval '14 days')
                and not exists (select 1 from compte_labels cl join comptes c on c.id = cl.compte_id and c.is_active
                                 where cl.label_id = p.label_id
                                   and (lower(c.langue) = lower(d) or split_part(lower(c.langue), '-', 1) = lower(d)))
           ) as pleines
      from pods p
      join labels l on l.id = p.label_id
      join podz_images_finies z on z.pod = p.slug
     where p.actif and p.langues is not null
       and l.palier_podz is null  -- 0874 : les paliers ouvrent leurs langues eux-mêmes
     -- Le label le plus performant choisit d'abord.
     order by (v_stats -> p.label_id::text ->> 'perf')::numeric desc nulls last, p.slug
  loop
    -- Combien de langues : la performance lissée vers 1 décide (3, 2, 1 ou 0).
    v_ok := false;
    v_lissee := (coalesce(r.perf, 0) * coalesce(r.passages, 0) + v_lissage) / nullif(coalesce(r.passages, 0) + v_lissage, 0);
    v_max := greatest(0, v_lot - coalesce((select min(i) - 1 from generate_subscripts(v_paliers, 1) i
                                           where v_lissee >= v_paliers[i]), v_lot));
    -- 0981 : les posts à 10 k du label sur 14 jours.
    select * into v_dix from public.podz_label_dix_k(r.label_id);
    if coalesce(r.passages, 0) < v_posts_min then
      v_raison := 'pas encore assez de posts mesurés (' || coalesce(r.passages, 0) || ' sur ' || v_posts_min || ')';
    elsif coalesce(v_dix.posts, 0) < v_dix_min then
      v_raison := 'moins de ' || v_dix_min || ' posts mûrs sur 14 jours (' || coalesce(v_dix.posts, 0) || ')';
    elsif coalesce(v_dix.part, 0) < v_dix_part then
      v_raison := 'moins de ' || replace(round(100 * v_dix_part, 1)::text, '.', ',') || ' % de posts à 10 k sur 14 jours ('
                  || v_dix.posts_10k || ' sur ' || v_dix.posts || ')';
    elsif v_max = 0 then
      v_raison := 'performance trop basse (' || round(v_lissee, 2) || ' lissée, ' || coalesce(round(r.perf, 2)::text, '—') || ' sur ' || r.passages || ' posts)';
    elsif r.derniere is not null and r.derniere > now() - make_interval(days => v_jours) then
      v_raison := 'la soupape lui a ouvert une langue il y a moins de ' || v_jours || ' jours';
    else
      v_ok := true;
    end if;

    v_n := 0;
    if v_ok then
      loop
        exit when v_n >= v_max;
        -- La langue la plus recrutée qui lui reste : pas déjà la sienne (ni celle d'un autre podz de
        -- son label), encore des places dans ce passage.
        select e.key into v_langue
          from jsonb_each_text(v_places) e
         where e.value::integer > 0
           and not exists (select 1 from pods p2 cross join lateral unnest(p2.langues) d
                            where p2.label_id = r.label_id and p2.actif
                              and (lower(d) = e.key or lower(d) = split_part(e.key, '-', 1)))
           and not (coalesce(v_donnees -> r.label_id::text, '[]'::jsonb) ? e.key)
         order by e.value::integer desc, e.key
         limit 1;
        exit when v_langue is null;

        v_places := jsonb_set(v_places, array[v_langue], to_jsonb((v_places ->> v_langue)::integer - 1));
        v_donnees := jsonb_set(v_donnees, array[r.label_id::text],
                               coalesce(v_donnees -> r.label_id::text, '[]'::jsonb) || to_jsonb(v_langue), true);
        v_n := v_n + 1;

        if p_appliquer then
          perform public.podz_langue(r.slug, v_langue, 'ouvrir', 'soupape',
                                     jsonb_build_object('perf', round(r.perf, 3), 'lissee', round(v_lissee, 3), 'posts', r.passages, 'lot', v_n));
        end if;

        pod := r.slug; label := r.nom; pleines := r.pleines; perf := round(r.perf, 3); posts := r.passages;
        derniere_ouverture := r.derniere; langue_proposee := v_langue; ouverte := p_appliquer;
        raison := 'langue ' || v_n || ' sur ' || v_max || ' (performance lissée ' || round(v_lissee, 2) || ')';
        return next;
      end loop;
      if v_n = 0 then
        v_raison := 'aucune langue à ouvrir (toutes prises, ou plus de place cette semaine)';
      end if;
    end if;

    if v_n = 0 then
      pod := r.slug; label := r.nom; pleines := r.pleines; perf := round(r.perf, 3); posts := r.passages;
      derniere_ouverture := r.derniere; langue_proposee := null; ouverte := false; raison := v_raison;
      return next;
    end if;
  end loop;
end;
$function$;

comment on function public.bleo_ouvrir_langues_podz(boolean) is
  'Soupape du dimanche (labels 100 % podz sans palier) : ouvre 1 à 3 langues aux labels qui font au moins 2,3 % de posts à 10 k sur 14 jours, sur 30 posts au moins (0981, règle des paliers 0980).';
