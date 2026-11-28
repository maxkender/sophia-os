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
-- l'application peut servir et qui n'ont JAMAIS été postés dans cette langue
-- (`bleo_valeurs.n_post = 0` : aucun passage dans la fenêtre de fatigue de
-- BLEO, 60 jours). BLEO tient une ligne par contenu × langue, y compris pour
-- une langue où le label n'a encore aucun compte.
--
-- Mêmes filtres que `contenus_valides_labels` (0867). Lue à part par
-- `statsChoixLabel` (moteur) et par la page Répartition ; elle ne sert que si
-- le réglage `choix_labels.decroissance_langue` est posé
-- (`_shared/choix_label_equilibre.ts`). Un label sans aucune ligne BLEO dans la
-- langue n'a pas de ligne ici : « inconnu », le moteur garde la réserve de
-- flotte. Un label dont tout a déjà été posté rend 0.
--
-- `p_langue` nul : toutes les langues (la page). Additive, rien d'autre ne change.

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
  )
  select x.label_id,
         lower(v.langue) as langue,
         (count(distinct c.id) filter (where v.n_post = 0))::integer as stock
    from contenu_labels x
    join contenus c on c.id = x.contenu_id
    join bleo_valeurs v on v.contenu_id = c.id
    cross join app
    cross join cible
   where x.label_id = any(p_labels)
     and (cible.langue is null or lower(v.langue) = cible.langue)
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
   group by x.label_id, lower(v.langue);
$function$;

comment on function public.stock_langue_labels(uuid[], uuid, text) is
  'Équilibre par langue (0877) : contenus valides du label, servables par l''application, jamais postés dans la langue (bleo_valeurs.n_post = 0). p_langue nul = toutes les langues.';

revoke all on function public.stock_langue_labels(uuid[], uuid, text) from public, anon;
grant execute on function public.stock_langue_labels(uuid[], uuid, text) to authenticated, service_role;
