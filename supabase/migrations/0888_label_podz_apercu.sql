-- 0888 (30/11, Max : « dans DA et comptes de référence des 100 % podz, fais en sorte qu'il y ait du contenu de ce
-- podz ») : l'aperçu d'un label nourri par un podz, pour la ligne dépliée de la page Labels.
--
-- Un label 100 % podz n'a aucune source : son bloc « DA et comptes de référence » restait vide. `label_podz_apercu`
-- rend, pour un label :
--   * `podz` : ses podz (slug, nom, actif) et leurs comptes modèles (`pods.modeles`, ex. @fathom0g) ;
--   * `contenus` : les 8 slideshows validés de ces podz les plus vus chez nous (somme des vues des passages publiés),
--     les plus récents d'abord à vues égales ou sans mesure, avec leur 1re slide (`media_library.url`).
-- Lecture seule, réservée aux admins (comme `bible_importes`). Un label sans podz : deux listes vides.
--
-- ✅ Appliquée le 2026-11-30 (MCP). Vérifié en admin sur Fathomly, charl et RH : 8 slideshows avec image chacun.
--
-- Retour arrière : drop function public.label_podz_apercu(uuid).

create or replace function public.label_podz_apercu(p_label uuid)
returns jsonb
language sql
stable
security definer
set search_path to 'public'
as $$
  select jsonb_build_object(
    'podz', coalesce((
      select jsonb_agg(jsonb_build_object('slug', po.slug, 'nom', po.nom, 'actif', po.actif, 'modeles', coalesce(to_jsonb(po.modeles), '[]'::jsonb))
                       order by po.actif desc, po.slug)
        from public.pods po
       where po.label_id = p_label and public.is_admin_strict()), '[]'::jsonb),
    'contenus', coalesce((
      select jsonb_agg(jsonb_build_object('id', t.id, 'titre', t.titre, 'pod', t.pod, 'url', t.url, 'vues', t.vues, 'posts', t.posts)
                       order by t.vues desc nulls last, t.created_at desc)
        from (
          select c.id, c.titre, c.pod, c.created_at, m.url,
                 (select sum(p.vues) from public.passages p where p.contenu_id = c.id and p.statut = 'publie') as vues,
                 (select count(p.vues) from public.passages p where p.contenu_id = c.id and p.statut = 'publie')::integer as posts
            from public.contenus c
            join public.pods po on po.slug = c.pod and po.label_id = p_label
            join public.media_library m on m.id = nullif(c.structure_slides -> 0 ->> 'media_id', '')::uuid
           where c.statut = 'valide' and c.import_statut = 'done' and m.url is not null and public.is_admin_strict()
           order by 6 desc nulls last, c.created_at desc
           limit 8) t), '[]'::jsonb));
$$;

revoke all on function public.label_podz_apercu(uuid) from public, anon;
grant execute on function public.label_podz_apercu(uuid) to authenticated, service_role;

comment on function public.label_podz_apercu(uuid) is
  'Page Labels (0888) : les podz d''un label (avec leurs comptes modèles) et leurs 8 slideshows validés les plus vus chez nous, avec leur 1re slide. Admins seulement.';
