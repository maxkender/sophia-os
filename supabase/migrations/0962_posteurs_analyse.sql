-- 0962 : page Posteurs → vue « Analyse » (Max, 04/12). Une ligne par posteur avec ce que le navigateur ne peut pas
-- calculer sans lire des dizaines de milliers de passages (et se faire couper à 1 000 lignes par PostgREST) :
--   · ses posts publiés (avec lien) sur les 7, 14 et 28 derniers jours, et le jour de son dernier post publié ;
--   · la médiane et la somme des vues de ses posts relevés sur 28 jours (même source que cohortes_vues : passages.vues) ;
--   · son statut Mellow (pret > inscrit > invite > a_inviter ; null : pas dans mellow_posteurs) ;
--   · les catégories et décisions (decision_max, sinon decision_proposee) de la dernière liste du vendredi.
-- Additif : une fonction en lecture seule, réservée à l'admin (comme comptes_vues_par_post). Aucune donnée modifiée.
-- Le navigateur la lit par pages (`.order('poster_id').range(...)`), il y a ~2 000 posteurs.

create or replace function public.posteurs_analyse()
returns table (
  poster_id uuid,
  posts_7 integer,
  posts_14 integer,
  posts_28 integer,
  dernier_publie date,
  vues_mediane_28 integer,
  vues_28 bigint,
  posts_mesures_28 integer,
  mellow_statut text,
  vendredi_lundi date,
  vendredi_categories text[],
  vendredi_decisions text[]
)
language plpgsql
stable
security definer
set search_path to 'public'
as $function$
#variable_conflict use_column
declare
  v_auj date := (now() at time zone 'Europe/Paris')::date;
  v_lundi date;
begin
  if not public.is_admin() then
    raise exception 'posteurs_analyse : réservé à l''admin et au Head of Ops' using errcode = '42501';
  end if;

  select max(v.lundi) into v_lundi from public.vendredi_decisions v;

  return query
  with pos as (
    select ur.user_id as id from public.user_roles ur where ur.role = 'poster'
  ),
  pub as (
    -- Les mêmes passages « publiés » que etapes_comptes : un lien, ni rappel ni brouillon, jusqu'à aujourd'hui.
    select c.poster_id,
           count(*) filter (where pa.date_publication_prevue > v_auj - 7)::int as p7,
           count(*) filter (where pa.date_publication_prevue > v_auj - 14)::int as p14,
           count(*) filter (where pa.date_publication_prevue > v_auj - 28)::int as p28,
           max(pa.date_publication_prevue) as dernier,
           round(percentile_cont(0.5) within group (order by pa.vues)
                 filter (where pa.vues is not null and pa.date_publication_prevue > v_auj - 28))::int as med28,
           sum(pa.vues) filter (where pa.date_publication_prevue > v_auj - 28)::bigint as v28,
           count(pa.vues) filter (where pa.date_publication_prevue > v_auj - 28)::int as m28
      from public.passages pa
      join public.comptes c on c.id = pa.compte_id
     where pa.publie_url is not null
       and not coalesce(pa.est_rappel, false)
       and pa.statut <> 'brouillon'
       and pa.date_publication_prevue <= v_auj
     group by c.poster_id
  ),
  ven as (
    select v.poster_id,
           array_agg(distinct v.categorie) filter (where v.categorie is not null) as cats,
           array_agg(distinct coalesce(v.decision_max, v.decision_proposee))
             filter (where coalesce(v.decision_max, v.decision_proposee) is not null) as decs
      from public.vendredi_decisions v
     where v.lundi = v_lundi
     group by v.poster_id
  )
  select pos.id,
         coalesce(pub.p7, 0),
         coalesce(pub.p14, 0),
         coalesce(pub.p28, 0),
         pub.dernier,
         pub.med28,
         coalesce(pub.v28, 0),
         coalesce(pub.m28, 0),
         case
           when m.poster_id is null then null
           when m.pret then 'pret'
           when m.inscrit then 'inscrit'
           when m.invite_at is not null or m.mellow_invite_at is not null then 'invite'
           else 'a_inviter'
         end,
         case when ven.poster_id is not null then v_lundi end,
         ven.cats,
         ven.decs
    from pos
    left join pub on pub.poster_id = pos.id
    left join ven on ven.poster_id = pos.id
    left join public.mellow_posteurs m on m.poster_id = pos.id;
end;
$function$;

revoke all on function public.posteurs_analyse() from public, anon;
grant execute on function public.posteurs_analyse() to authenticated;
