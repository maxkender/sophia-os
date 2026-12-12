-- 1081 : BLEO, flux tendu. `bleo_chauds_bilan` ne compte que le tirage que minuit a suivi.
--
-- Avant (1046) : le bilan prenait toutes les lignes de `bleo_chauds_places` du jour. Quand un tirage
-- est refait, l'ancien reste en base (marqué en erreur) avec ses créneaux réservés, et le bilan les
-- additionnait. Le 10/12, le tirage de 14 h (run cd6ee171, 161 créneaux) a été remplacé à 18 h 35 par
-- celui des comptes weight_loss_girl passés sur food_girl_carbs (run 8210d373, 165 créneaux) : le
-- bilan affichait 326 créneaux et 305 servis pour le plan du 11/12.
--
-- Maintenant : pour chaque jour, seules comptent les réservations du tirage suivi, c'est-à-dire le
-- dernier tirage fini sans erreur pour ce jour (même règle que `lirePlanBleoJour`, bleo_plan.ts).
-- Le reste du bilan ne change pas.
--
-- ✅ Appliquée le 2026-12-11 à 9 h 47 (heure de Paris, MCP), sur go d'Adrien. Vérifié : plan du 11/12,
-- 165 créneaux et 162 servis (au lieu de 326 et 305) ; plan du 10/12 inchangé (167, 159) ; anon
-- n'exécute pas.

create or replace function public.bleo_chauds_bilan(p_jours integer default 14)
returns jsonb
language sql
stable
set search_path to 'public'
as $function$
  with d as (
    select (premier_releve at time zone 'Europe/Paris')::date as jour,
           count(*) filter (where not livre) as chauds_texte,
           count(*) filter (where livre) as chauds_livres
      from bleo_chauds
     where premier_releve >= now() - make_interval(days => p_jours)
     group by 1
  ), suivi as (
    -- Le tirage que minuit suit : le dernier fini sans erreur pour le jour visé.
    select distinct on (jour_vise) id as run_id
      from bleo_runs
     where fini_le is not null and erreur is null and jour_vise >= current_date - p_jours
     order by jour_vise, demarre_le desc
  ), pl as (
    select cp.jour - 1 as jour, p.id as passage_id, p.statut, p.vues, p.publie_at
      from bleo_chauds_places cp
      join suivi s on s.run_id = cp.run_id
      left join passages p on p.compte_id = cp.compte_id and p.contenu_id = cp.contenu_id
                          and p.date_publication_prevue = cp.jour and not coalesce(p.est_rappel, false)
     where cp.jour >= current_date - p_jours
  ), r as (
    select jour, count(*) as places, count(passage_id) as servies,
           count(*) filter (where statut = 'publie') as publiees,
           count(*) filter (where statut = 'publie' and publie_at <= now() - interval '72 hours') as mures,
           count(*) filter (where statut = 'publie' and publie_at <= now() - interval '72 hours' and vues >= 10000) as a_10k,
           count(*) filter (where statut = 'publie' and publie_at <= now() - interval '72 hours' and vues >= 25000) as a_25k
      from pl group by jour
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'jour', coalesce(d.jour, r.jour),
           'chauds_texte', coalesce(d.chauds_texte, 0), 'chauds_livres', coalesce(d.chauds_livres, 0),
           'places', coalesce(r.places, 0), 'servies', coalesce(r.servies, 0), 'publiees', coalesce(r.publiees, 0),
           'mures', coalesce(r.mures, 0), 'a_10k', coalesce(r.a_10k, 0), 'a_25k', coalesce(r.a_25k, 0))
         order by coalesce(d.jour, r.jour) desc), '[]'::jsonb)
    from d full join r on r.jour = d.jour;
$function$;

revoke execute on function public.bleo_chauds_bilan(integer) from public, anon;
comment on function public.bleo_chauds_bilan(integer) is
  'BLEO (1046, 1081) : par jour de tirage, les contenus chauds repérés (texte + banque, livrés), les créneaux réservés pour le lendemain par le tirage que minuit a suivi (dernier fini sans erreur), servis, publiés, mûrs, à 10 k et à 25 k.';
