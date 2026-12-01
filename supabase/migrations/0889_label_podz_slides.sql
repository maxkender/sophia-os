-- 0889 (30/11, Max : « au clic sur une des références 100 % podz, ça ouvre le truc entier, pas juste l'image de
-- présentation ») : `label_podz_apercu` rend aussi `slides`, toutes les slides de chaque slideshow dans l'ordre
-- (`structure_slides` → `media_library.url`). La page Labels ouvre le slideshow entier au clic sur sa miniature.
-- Le reste de la fonction est celui de 0888.
--
-- ✅ Appliquée le 2026-11-30 (MCP). Vérifié en admin sur dos_donts_run et Fathomly : autant de slides rendues que
-- de slides dans le slideshow, la 1re étant la miniature.
--
-- Retour arrière : réappliquer la fonction de 0888.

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
      select jsonb_agg(jsonb_build_object('id', t.id, 'titre', t.titre, 'pod', t.pod, 'url', t.url, 'slides', t.slides, 'vues', t.vues, 'posts', t.posts)
                       order by t.vues desc nulls last, t.created_at desc)
        from (
          select c.id, c.titre, c.pod, c.created_at, m.url,
                 (select sum(p.vues) from public.passages p where p.contenu_id = c.id and p.statut = 'publie') as vues,
                 (select count(p.vues) from public.passages p where p.contenu_id = c.id and p.statut = 'publie')::integer as posts,
                 coalesce((select jsonb_agg(m2.url order by e.ord)
                             from jsonb_array_elements(c.structure_slides) with ordinality as e(s, ord)
                             join public.media_library m2 on m2.id = nullif(e.s ->> 'media_id', '')::uuid
                            where m2.url is not null), '[]'::jsonb) as slides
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
  'Page Labels (0888, 0889) : les podz d''un label (avec leurs comptes modèles) et leurs 8 slideshows validés les plus vus chez nous, avec leur 1re slide et toutes leurs slides dans l''ordre. Admins seulement.';
