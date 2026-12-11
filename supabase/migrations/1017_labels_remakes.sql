-- 1017 (08/12, Adrien, sur corpse_sophia_art : « c'est ce chiffre-là que je veux [les remakes à faire : 770,
-- dont 128 récents ; les 36 entre 3 k et 5 k tout au bout ; à un par jour, environ 2 ans] aussi ! ajoute-le
-- pour tous les 100 % podz »).
--
-- labels_remakes(p_label) : pour chaque label qui a un podz actif (ou pour un seul), les posts prouvés de ses
-- comptes modèles qui restent à refaire, aux règles de la liste « Posts prouvés à refaire » (0986, 1014, 1016) :
--   * restants : retenus, au moins le palier le plus bas, ni refaits, ni déjà dans le label, ni écartés (le même
--     compte que podz_remakes et que podz_posts_prouves_restants) ; dont récents (publiés depuis recents_jours) ;
--   * par palier (le réglage paliers_vues : 10 k, 5 k, 3 k), du plus haut au plus bas, dans l'ordre où la liste
--     les prend : tout le palier 10 k, puis le 5 k, puis le 3 k ;
--   * le rythme du podz (ses livraisons des 7 derniers jours, par jour) et les jours de remakes qu'il reste à ce
--     rythme ; l'état, comme podz_remakes : remakes, alerte, full_test, sans_modele.
--
-- Et « à agir » (même jour, Adrien : « la liste des podz où il n'y a plus assez de remakes à faire ni de
-- gagnants, et où il faut agir ; il faut qu'ils soient notés ainsi dans l'OS ») : un podz est à agir quand
--   * ses remakes sont en alerte (moins de 7 jours à son rythme, ou 10 posts), finis, ou sans compte modèle
--     relevé (l'état ci-dessus, celui de podz_remakes),
--   * ET sa boîte a moins d'une semaine de gagnants à décliner (`semaines` de bleo_jauge : les familles
--     gagnantes de la boîte, au rythme du podz ; aucune famille, c'est zéro) ;
-- après les remakes et les déclinaisons, il ne lui reste que des full tests à l'aveugle. `a_agir_raison` le dit
-- en clair, avec le geste : un compte modèle de plus depuis la Bible des comptes, ou relever les siens. Le
-- seuil de la boîte est un réglage : bleo.podz.remakes_d_abord.a_agir_semaines_gagnants (1 par défaut).
--
-- Pourquoi pas podz_remakes : il calcule aussi le besoin du jour des podz d'originaux (bleo_quota_full_tests,
-- ~6 s pour tous les podz), ce qui rendrait la page des labels lente. Pour un podz de remakes (ceux de tous les
-- labels 100 % podz), rythme, jours et état sont exactement ceux de podz_remakes. Un podz d'originaux
-- (`pods.langues` nul : le filet d'un label à imports) livre selon le besoin du jour de son label : ici, son
-- rythme est ce qu'il a livré sur 7 jours, sans jours restants, et son alerte au seuil en posts (10), comme
-- podz_remakes les jours où ce besoin est nul ou d'un post.
--
-- Lecture seule, additif. Retour arrière : drop function public.labels_remakes(uuid);
--
-- ✅ Appliquée le 2026-12-08 (MCP), en quatre fois : 1017_labels_remakes, 1017_labels_remakes_originaux (la
-- règle des podz d'originaux), 1017_labels_remakes_palier_rapide (le palier calculé ici plutôt que par
-- podz_palier_vues, post par post : 4,1 s → 1,4 s pour tous les podz) et 1017_labels_remakes_raison (la phrase
-- « à agir ») ; ce fichier est la dernière version, au caractère près. Vérifié sur les 52 podz actifs : restants
-- et état égaux à ceux de podz_remakes (52/52), rythme égal pour les 43 podz de remakes, familles de la boîte
-- égales à bleo_jauge (52/52), paliers égaux à la liste « Posts prouvés à refaire » (52/52). corpse_sophia_art :
-- 770 à refaire (508 à 10 k et plus, 226 entre 5 et 10 k, 36 entre 3 et 5 k), dont 128 récents ; à 1 par jour,
-- 770 jours. À agir ce jour-là, 9 podz : maelys (aucun compte modèle), mariadiana (plus aucun remake, 4 familles
-- gagnantes), ivy (4 remakes), inkform (6), noah (6), thinkuke (7, 1 famille), raretheory (11, 1 famille),
-- patricia (15), psychlab (15).

set lock_timeout = '5s';

create or replace function public.labels_remakes(p_label uuid default null)
returns jsonb
language sql
stable
security definer
set search_path to 'public'
as $function$
  with reg as (
    select coalesce((select r.valeur -> 'podz' -> 'remakes_d_abord' from reglages r where r.cle = 'bleo'), '{}'::jsonb) as v
  ),
  cfg as (
    select coalesce((reg.v ->> 'recents_jours')::int, 60) as recents_jours,
           coalesce((reg.v ->> 'alerte_jours')::numeric, 7) as alerte_jours,
           coalesce((reg.v ->> 'alerte_min')::int, 10) as alerte_min,
           coalesce((reg.v ->> 'a_agir_semaines_gagnants')::numeric, 1) as semaines_min,
           public.podz_seuil_remake() as seuil,
           public.podz_paliers_vues() as paliers
      from reg
  ),
  po as (
    select p.slug, p.label_id, coalesce(p.modeles, '{}'::text[]) as modeles, (p.langues is null) as originaux
      from pods p
     where p.actif and p.label_id is not null and (p_label is null or p.label_id = p_label)
       and (auth.uid() is null or public.is_admin_strict())
  ),
  -- Ce qui n'est plus à refaire : déjà refait par le podz, ou déjà dans son label par l'import.
  fait as (
    select x.pod, x.tiktok_id from public.podz_posts_refaits() x where x.pod in (select slug from po)
    union
    select y.pod, y.tiktok_id from public.podz_posts_dans_label() y where y.pod in (select slug from po)
  ),
  -- Le palier d'un post : 1 + le nombre de paliers au-dessus de ses vues (podz_palier_vues, sans l'appeler
  -- post par post : 0,7 ms l'appel, 4 s sur tous les podz).
  mm as (
    select m.pod, m.vues, (m.publie_le >= now() - make_interval(days => cfg.recents_jours)) as recent,
           1 + (select count(*) from unnest(cfg.paliers) v where v > m.vues)::int as palier,
           (m.vues >= cfg.seuil) as prouve,
           (m.vues >= cfg.seuil and f.tiktok_id is null and m.ecarte is null) as a_refaire
      from podz_posts_modeles m
      cross join cfg
      left join fait f on f.pod = m.pod and f.tiktok_id = m.tiktok_id
     where m.retenu and m.pod in (select slug from po)
  ),
  par_pod as (
    select mm.pod,
           count(*) filter (where mm.prouve)::int as prouves,
           count(*) filter (where mm.a_refaire)::int as restants,
           count(*) filter (where mm.a_refaire and mm.recent)::int as recents
      from mm
     group by mm.pod
  ),
  par_palier as (
    select mm.pod, mm.palier as i, count(*)::int as restants, count(*) filter (where mm.recent)::int as recents
      from mm
     where mm.a_refaire
     group by mm.pod, mm.palier
  ),
  paliers as (
    select po.slug as pod,
           jsonb_agg(jsonb_build_object('seuil', p.v, 'restants', coalesce(pp.restants, 0), 'recents', coalesce(pp.recents, 0))
                     order by p.i) as paliers
      from po
      cross join cfg
      cross join unnest(cfg.paliers) with ordinality as p(v, i)
      left join par_palier pp on pp.pod = po.slug and pp.i = p.i
     group by po.slug
  ),
  -- Le rythme, comme podz_remakes pour un podz de remakes : ses livraisons des 7 derniers jours, par jour.
  liv as (
    select pl.pod, count(*)::numeric / 7 as n
      from pod_livraisons pl
     where pl.statut in ('a_valider', 'validee') and pl.type in ('original', 'nouveau')
       and pl.created_at >= now() - interval '7 days'
       and pl.pod in (select slug from po)
     group by pl.pod
  ),
  -- Les gagnants de la boîte, comme bleo_jauge : ses familles gagnantes à décliner, et les semaines qu'elles
  -- font au rythme du podz (toutes ses livraisons d'originaux ou de nouveaux des 7 derniers jours).
  boite as (
    select b.label_id, count(distinct b.famille_id)::int as familles
      from bleo_boite b
     where b.label_id in (select label_id from po)
     group by b.label_id
  ),
  livr as (
    select pl.pod, count(*)::numeric / 7.0 as par_jour
      from pod_livraisons pl
     where pl.type in ('original', 'nouveau') and pl.created_at >= now() - interval '7 days'
       and pl.pod in (select slug from po)
     group by pl.pod
  ),
  x as (
    select po.slug, po.label_id, po.modeles, po.originaux,
           coalesce(pp.prouves, 0) > 0 as releve,
           coalesce(pp.restants, 0) as restants, coalesce(pp.recents, 0) as recents,
           coalesce(liv.n, 0) as liv_par_jour, round(coalesce(liv.n, 0), 1) as rythme,
           coalesce(bo.familles, 0) as familles,
           case when coalesce(lv.par_jour, 0) > 0
                then round(coalesce(bo.familles, 0) / (lv.par_jour * 7 / 3), 1) end as semaines,
           cfg.alerte_jours, cfg.alerte_min, cfg.semaines_min
      from po
      cross join cfg
      left join par_pod pp on pp.pod = po.slug
      left join liv on liv.pod = po.slug
      left join boite bo on bo.label_id = po.label_id
      left join livr lv on lv.pod = po.slug
  ),
  e as (
    select x.*,
           case when not x.releve then 'sans_modele'
                when x.restants = 0 then 'full_test'
                -- Un podz d'originaux livre selon le besoin du jour de son label (que seule podz_remakes
                -- calcule, ~6 s) : son alerte est au seuil en posts (10), sans jours à son rythme.
                when x.restants <= greatest(x.alerte_min, case when x.originaux then 0
                                                                else ceil(x.alerte_jours * x.liv_par_jour) end) then 'alerte'
                else 'remakes' end as etat,
           case when x.rythme > 0 and not x.originaux then round(x.restants / x.rythme, 1) end as jours,
           (x.familles = 0 or coalesce(x.semaines < x.semaines_min, false)) as gagnants_bas
      from x
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'label_id', e.label_id,
           'pod', e.slug,
           'originaux', e.originaux,
           'modeles', to_jsonb(e.modeles),
           'restants', e.restants,
           'recents', e.recents,
           'paliers', coalesce(pa.paliers, '[]'::jsonb),
           'par_jour', e.rythme,
           'jours_restants', e.jours,
           'etat', e.etat,
           'familles_en_boite', e.familles,
           'semaines_gagnants', e.semaines,
           'a_agir', e.etat <> 'remakes' and e.gagnants_bas,
           -- La phrase de l'OS, telle quelle sur la page des labels et la page Podz.
           'a_agir_raison', case when e.etat <> 'remakes' and e.gagnants_bas then
             case e.etat
               when 'sans_modele' then case when cardinality(e.modeles) = 0 then 'aucun compte modèle'
                                            else 'aucun post prouvé relevé chez ses comptes modèles' end
               when 'full_test' then 'plus aucun remake à faire'
               else case when e.restants = 1 then 'plus qu''un remake à faire'
                         else format('plus que %s remakes à faire', e.restants) end
                    || case when e.jours is null then ''
                            when e.jours < 1 then ' (moins d''un jour à son rythme)'
                            else format(' (environ %s jour%s à son rythme)', replace(trim_scale(e.jours)::text, '.', ','),
                                        case when e.jours >= 2 then 's' else '' end) end
             end
             || case when e.familles = 0 then ' et aucune famille gagnante à décliner'
                     when e.familles = 1 then ' et une seule famille gagnante à décliner, moins d''une semaine'
                     else format(' et %s familles gagnantes à décliner, moins d''une semaine', e.familles) end
             || case when e.etat = 'alerte' then ' : il va passer en full test.' else ' : il est en full test.' end
             || ' Lui ajouter un compte modèle depuis la Bible des comptes'
             || case when cardinality(e.modeles) = 0 then '.' else ', ou relever les siens.' end
           end)
           order by e.slug), '[]'::jsonb)
    from e
    left join paliers pa on pa.pod = e.slug;
$function$;

revoke all on function public.labels_remakes(uuid) from public, anon;
grant execute on function public.labels_remakes(uuid) to authenticated, service_role;

comment on function public.labels_remakes(uuid) is
  'Page Labels (1017) : par label qui a un podz actif (ou pour un seul), les posts prouvés de ses comptes modèles à refaire (comme podz_remakes), dont récents, par palier de vues (paliers_vues, du plus haut au plus bas), le rythme du podz sur 7 jours, les jours de remakes qu''il reste à ce rythme, l''état (remakes, alerte, full_test, sans_modele), les gagnants de sa boîte (familles, semaines, comme bleo_jauge) et « à agir » : remakes en alerte, finis ou sans modèle ET moins d''une semaine de gagnants (a_agir, a_agir_raison). Admins seulement.';
