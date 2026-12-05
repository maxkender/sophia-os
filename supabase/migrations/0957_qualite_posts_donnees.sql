-- 0957 (4/12, Max) : les données du passage qualite-posts (0956), en un seul objet JSON (pas de lecture de table
-- côté fonction, donc pas de plafond de 1000 lignes). Lecture seule. Ajout seulement.
--   cas      : les posts des 14 derniers jours dont la vérification v2 a trouvé un défaut (texte absent, incohérent) ;
--   musique  : les 10 derniers posts relus de chaque posteur (30 jours), son fourni, son publié, vues, et la
--              disponibilité du son fourni dans le pays du compte : notée à la main (qualite_sons_pays), sinon
--              « vu utilisé par un compte du même pays ces 30 jours » (true), sinon inconnue (null) ;
--   annonces : les pop-ups de qualité et de contrôle reçus ces 30 jours (anti-relance).
-- Seulement les posteurs actifs.

create or replace function public.qualite_v2_donnees()
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $$
declare
  v jsonb;
begin
  if coalesce(auth.role(), '') not in ('', 'service_role') and not public.is_admin() then
    raise exception 'qualite_v2_donnees : réservé à l''admin' using errcode = '42501';
  end if;

  with posteurs as materialized (
    select p.id from public.profiles p
     where p.is_active and exists (select 1 from public.user_roles ur where ur.user_id = p.id and ur.role = 'poster')),
  cas as (
    select r.poster_id, r.passage_id, coalesce(pa.publie_at, r.created_at) publie_at,
           greatest(r.vues, pa.vues) vues, c.value #>> '{}' type
      from public.relectures_auto r
      join posteurs po on po.id = r.poster_id
      join public.passages pa on pa.id = r.passage_id
      cross join lateral jsonb_array_elements(
        case when jsonb_typeof(r.qualite->'cas') = 'array' then r.qualite->'cas' else '[]'::jsonb end) c
     where r.created_at > now() - interval '14 days' and r.qualite is not null),
  son as materialized (
    select r.poster_id, r.passage_id, coalesce(pa.publie_at, r.created_at) publie_at, r.musique_publiee_id publie,
           substring(pa.musique_url from '/music/[^?#]*?(\d{8,})(?:[/?#]|$)') attendu, co.pays,
           greatest(r.vues, pa.vues) vues,
           row_number() over (partition by r.poster_id order by coalesce(pa.publie_at, r.created_at) desc) rang
      from public.relectures_auto r
      join posteurs po on po.id = r.poster_id
      join public.passages pa on pa.id = r.passage_id
      left join public.comptes co on co.id = r.compte_id
     where r.created_at > now() - interval '30 days' and r.musique_publiee_id is not null),
  vus as materialized (
    select r2.musique_publiee_id m, co2.pays
      from public.relectures_auto r2 join public.comptes co2 on co2.id = r2.compte_id
     where r2.created_at > now() - interval '30 days' and r2.musique_publiee_id is not null and co2.pays is not null
     group by 1, 2),
  musique as (
    select s.poster_id, s.passage_id, s.publie_at, s.attendu, s.publie, s.vues,
           case when sp.disponible is not null then sp.disponible when vus.m is not null then true else null end dispo
      from son s
      left join vus on vus.m = s.attendu and vus.pays = s.pays
      left join public.qualite_sons_pays sp on sp.musique_id = s.attendu and sp.pays = s.pays
     where s.rang <= 10),
  annonces as (
    select a.poster_id, a.cle, a.cree_at
      from public.posteur_annonces a join posteurs po on po.id = a.poster_id
     where a.cree_at > now() - interval '30 days'
       and (a.cle like 'qualite\_%' or a.cle like 'alerte\_%' or a.cle like 'consigne_photos:%'))
  select jsonb_build_object(
    'cas', coalesce((select jsonb_agg(to_jsonb(cas)) from cas where cas.type in ('texte_absent', 'incoherent')), '[]'::jsonb),
    'musique', coalesce((select jsonb_agg(to_jsonb(musique)) from musique), '[]'::jsonb),
    'annonces', coalesce((select jsonb_agg(to_jsonb(annonces)) from annonces), '[]'::jsonb))
  into v;
  return v;
end;
$$;
revoke all on function public.qualite_v2_donnees() from public, anon;
grant execute on function public.qualite_v2_donnees() to authenticated, service_role;
