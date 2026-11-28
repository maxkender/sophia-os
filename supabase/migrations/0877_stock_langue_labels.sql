-- 0877 — Équilibre par langue : le stock d'un label DANS une langue.
--
-- Décision de Max du 28/11. Le choix de label lisait une réserve de FLOTTE
-- (`label_application_reserve` : tous les posts forts du label, toutes langues,
-- face à la demande de tous ses comptes) : le même chiffre quelle que soit la
-- langue du compte à placer. psychologiefaits et History ont ainsi reçu 31 et
-- 25 des 89 comptes hongrois, 19 et 17 des 57 serbes, avec 302 et 173 contenus,
-- quand alpha_male en avait 1 745 jamais postés en serbe pour 7 comptes.
--
-- Le stock d'une langue, ce sont les contenus valides du label que
-- l'application peut servir, MOINS ceux déjà postés dans cette langue
-- (`bleo_valeurs.n_post > 0` : un passage dans la fenêtre de fatigue de BLEO,
-- 60 jours). BLEO ne tient une ligne que pour les langues où le label a des
-- comptes : sans ligne, rien n'a été posté, tout le stock est neuf.
--
-- Mêmes filtres que `contenus_valides_labels` (0867). Lue à part par
-- `statsChoixLabel` (moteur) et par la page Répartition ; elle ne sert que si
-- le réglage `choix_labels.decroissance_langue` est posé sous 1
-- (`_shared/choix_label_equilibre.ts`). Chaque label demandé a sa ligne, 0
-- compris.
--
-- `p_langue` nul : toutes les langues où l'on a des comptes (la page).
-- Additive, rien d'autre ne change.

create or replace function public.stock_langue_labels(
  p_labels uuid[],
  p_application uuid,
  p_langue text default null
)
returns table(label_id uuid, langue text, stock integer)
language sql
stable
set search_path to 'public'
as $function$
  with app as (
    select coalesce(p_application, '00000000-0000-4000-8000-000000000001'::uuid) as id
  ),
  cible as (
    select lower(nullif(trim(coalesce(p_langue, '')), '')) as langue
  ),
  langues as (
    select cible.langue from cible where cible.langue is not null
    union
    select distinct lower(co.langue)
      from comptes co
     cross join cible
     where cible.langue is null
       and co.langue is not null
       and (co.is_active or co.created_at >= now() - interval '14 days')
  ),
  servis as materialized (
    select x.label_id, c.id as contenu_id
      from contenu_labels x
      join contenus c on c.id = x.contenu_id
      cross join app
     where x.label_id = any(p_labels)
       and c.statut = 'valide'
       and c.import_statut = 'done'
       and not coalesce(c.ugc_compatible, false)
       and (
         (app.id = '00000000-0000-4000-8000-000000000001'::uuid
          and not exists (select 1 from contenu_pertinences cp
                           where cp.contenu_id = c.id and cp.application_id = app.id and cp.eligible = false))
         or
         (app.id <> '00000000-0000-4000-8000-000000000001'::uuid
          and exists (select 1 from contenu_pertinences cp
                       where cp.contenu_id = c.id and cp.application_id = app.id and cp.eligible))
       )
  ),
  valides as (
    select s.label_id, count(distinct s.contenu_id) as n from servis s group by s.label_id
  ),
  postes as (
    select s.label_id, lower(v.langue) as langue, count(distinct s.contenu_id) as n
      from servis s
      join bleo_valeurs v on v.contenu_id = s.contenu_id
     where v.n_post > 0
       and lower(v.langue) in (select lg.langue from langues lg)
     group by s.label_id, lower(v.langue)
  )
  select l.label_id,
         lg.langue,
         greatest(coalesce(va.n, 0) - coalesce(po.n, 0), 0)::integer as stock
    from (select distinct unnest(p_labels) as label_id) l
    cross join langues lg
    left join valides va on va.label_id = l.label_id
    left join postes po on po.label_id = l.label_id and po.langue = lg.langue;
$function$;

comment on function public.stock_langue_labels(uuid[], uuid, text) is
  'Équilibre par langue (0877) : contenus valides du label, servables par l''application, moins ceux déjà postés dans la langue (bleo_valeurs.n_post > 0). p_langue nul = toutes les langues où l''on a des comptes.';

revoke all on function public.stock_langue_labels(uuid[], uuid, text) from public, anon;
grant execute on function public.stock_langue_labels(uuid[], uuid, text) to authenticated, service_role;
