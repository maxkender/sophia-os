-- 1045 (déposée en 1044, renumérotée : 1044 est déjà pod_remakes_dailyfit) : BLEO, les commandes de rattrapage des podz triées par fraîcheur ET par taille (entre-deux).
-- ✅ Appliquée le 2026-12-09 à 18 h 35 (heure de Paris, MCP), sur go d'Adrien. Enregistrée en base sous le nom « 1044_bleo_commandes_fraicheur ». Vérifié : reglages.bleo.rattrapage = {"demi_vie_jours": 20} ; page blanche, 182 commandes, la famille à 137 k de 48 jours au 3e rang.
--
-- Avant (0654) : dans chaque famille le contenu qui a fait le plus de vues, puis les familles par
-- vues totales. L'âge n'entrait pas : le 9/12, la commande n° 1 de page blanche était une famille à
-- 137 100 vues dont le meilleur passage avait 48 jours, devant des familles à 40 000 vues de 10 jours.
--
-- Maintenant : chaque passage publié (hors rappels) vaut ses vues × 0,5^(âge en jours / demi-vie).
-- Le score d'une famille est le meilleur score de ses passages ; celui d'un contenu, le meilleur des
-- siens. L'ordre reste « un contenu par famille d'abord » (le meilleur score de la famille), puis les
-- familles par score.
--
-- Pourquoi une demi-vie de 20 jours, et pas les vues par jour (vues ÷ âge) : mesuré le 9/12 sur les
-- récoltes en langue neuve depuis le 15/09, la taille de la percée pèse plus que l'âge. Un gagnant
-- à 100 k ou plus fait encore 14 % à 25 k après 20 jours ; un gagnant de 25 à 50 k, 12 % dans ses
-- 5 premiers jours. Pour les gagnants à 100 k et plus, le taux à 25 k passe de 32 % (0 à 5 jours)
-- à 14 % (après 20 jours) : environ la moitié en 20 à 25 jours. Vues ÷ âge ferait tomber le gagnant
-- à 137 k de 48 jours au 11e rang de page blanche ; avec la demi-vie il est 3e, derrière deux
-- gagnants à 40 k de 10 jours.
--
-- Réglage : `reglages.bleo.rattrapage.demi_vie_jours` (20), ajouté seulement s'il manque.
-- La fonction rend aussi `score` (arrondi) pour chaque commande, à côté de `vues_famille`.
-- Retour arrière : reprendre `bleo_rattrapage_du_pod` de 0654 (l'ordre par vues).

-- 1. Réglage.
update public.reglages
   set valeur = jsonb_set(valeur, '{rattrapage}', jsonb_build_object('demi_vie_jours', 20))
 where cle = 'bleo' and not (valeur ? 'rattrapage');

-- 2. L'ordre des commandes d'un podz.
create or replace function public.bleo_rattrapage_du_pod(p_pod text)
returns jsonb
language sql
stable
set search_path to 'public'
as $function$
  with cfg as (
    select coalesce((select (valeur->'rattrapage'->>'demi_vie_jours')::numeric
                       from reglages where cle = 'bleo'), 20) as demi_vie
  ),
  c as (
    select k.contenu_id,
           (select pl.source_id from pod_livraisons pl
             where pl.contenu_id = k.contenu_id and pl.type in ('nouveau', 'original')
             order by pl.created_at limit 1) as source_id,
           array(select x.langue from unnest(k.langues) x(langue)
                  where not public.bleo_deck_sert(k.contenu_id, x.langue)) as langues
    from bleo_commandes_langue k
    where k.pod = p_pod and k.statut = 'a_faire'
  ),
  v as (
    select c.*, ct.titre, ct.famille_id, f.accroche_norm,
           (select max(p.vues) from passages p join contenus c2 on c2.id = p.contenu_id
             where c2.famille_id = ct.famille_id) as vues_famille,
           -- 1045 : vues × 0,5^(âge / demi-vie), le meilleur passage publié de la famille.
           (select max(p.vues * power(0.5, extract(epoch from now() - p.publie_at) / 86400 / cfg.demi_vie))
              from passages p join contenus c2 on c2.id = p.contenu_id
             where c2.famille_id = ct.famille_id and p.statut = 'publie'
               and not coalesce(p.est_rappel, false) and p.vues is not null) as score_famille,
           (select max(p.vues * power(0.5, extract(epoch from now() - p.publie_at) / 86400 / cfg.demi_vie))
              from passages p
             where p.contenu_id = c.contenu_id and p.statut = 'publie'
               and not coalesce(p.est_rappel, false) and p.vues is not null) as score_contenu
    from c
    cross join cfg
    join contenus ct on ct.id = c.contenu_id
    left join bleo_familles f on f.id = ct.famille_id
    where cardinality(c.langues) > 0
  ),
  r as (
    select v.*, row_number() over (partition by v.famille_id order by v.score_contenu desc nulls last, v.contenu_id) as k
    from v
  ),
  o as (
    select r.*, row_number() over (order by r.k, r.score_famille desc nulls last, r.score_contenu desc nulls last, r.contenu_id) as rang
    from r
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'rang', o.rang,
    'contenu_id', o.contenu_id,
    'source_id', o.source_id,
    'titre', o.titre,
    'accroche', o.accroche_norm,
    'langues', to_jsonb(o.langues),
    'vues_famille', o.vues_famille,
    'score', round(o.score_famille),
    'en_attente', exists (select 1 from pod_livraisons pl
                           where pl.pod = p_pod and pl.source_id = o.source_id || '~langues' and pl.statut = 'a_valider')
  ) order by o.rang), '[]'::jsonb)
  from o;
$function$;

revoke execute on function public.bleo_rattrapage_du_pod(text) from public, anon;

comment on function public.bleo_rattrapage_du_pod(text) is
  'BLEO (0654, ordre 1045) : les commandes de rattrapage ouvertes d''un podz, dans l''ordre où les faire : un contenu par famille d''abord, puis les familles par score = vues × 0,5^(âge / reglages.bleo.rattrapage.demi_vie_jours) de leur meilleur passage publié.';
