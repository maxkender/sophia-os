-- 0986 : podz, les remakes d'abord ; le full test en dernier (décisions de Max du 6/12, P90).
--
-- Max, le 6/12 : « Full test uniquement quand le pod n'a plus de remake à faire. Et d'ailleurs, il
-- faut alerter avant. […] Neuf podz écrivent des originaux […] ils doivent quasiment s'arrêter […]
-- livrer uniquement s'il y en a besoin, s'il n'y a plus d'import, s'il y a un manque. […] La
-- récolte : si un pod marche dans une langue, il doit être créé dans les autres langues. » Puis :
-- « L'essentiel : scrape le compte de référence et faire des remakes ; des déclinaisons de ce qui
-- marche (familles) ; puis finalement des full tests. Scrape régulier des comptes de référence, avec
-- priorité aux contenus récents qui ont marché : reposter un contenu récent qui a marché est le plus
-- rentable. »
--
-- Ce que la base montrait le 6/12 : les labels des 9 podz d'originaux importent déjà les posts de
-- leurs comptes modèles. Sur leurs 944 posts prouvés, 747 sont déjà dans leur label par l'import
-- (alpha_male 417 sur 493, weird_alpha 43 sur 43…) : ils sont déjà repostés. Il en reste 197 à
-- refaire, surtout chez clean_study (89 : ses modèles sont importés dans un autre label) et
-- alpha_male (76).
--
-- Désormais :
--   (1) Un post prouvé (10 k ou plus chez le modèle, du genre que le podz refait : 0982, 0984) est
--       « à refaire » tant que le podz ne l'a pas refait, qu'il n'est pas déjà dans le label (un
--       contenu du label en vient, un import le plus souvent : `podz_posts_dans_label`) et qu'il
--       n'a pas été écarté (`podz_posts_modeles.ecarte` : impossible à refaire, ou déjà là sous une
--       autre forme ; `podz_ecarter`).
--   (2) Full test seulement quand le podz n'a plus de post à refaire. `bleo_quota_full_tests()`
--       donne un quota de 0 à tout podz actif qui en a encore (voie 1 et voie 2, labels mixtes ou
--       100 % podz), et le guichet refuse alors le full test avec le code `remakes_a_faire`. Un
--       remake n'est pas un full test : en voie 2 il part avec son post source (sans type_bleo) ; en
--       voie 1 il se déclare `full_test` avec `remake_de` (le lien du post du compte modèle), que la
--       fonction pods vérifie (`podz_remake_valide`) et laisse passer avant le quota.
--   (3) L'ordre des posts à refaire : les récents qui ont marché d'abord (publiés depuis 60 jours,
--       `podz.remakes_d_abord.recents_jours`), du plus vu au moins vu, puis les autres
--       (`podz_posts_prouves_restants`).
--   (4) L'alerte : `podz_remakes()` donne, par podz, ce qui reste à refaire, à son rythme, et son
--       état : `remakes`, `alerte` (plus que 10 posts ou 7 jours de livraisons : « le podz va passer
--       en full test »), `full_test` (plus rien à refaire), `sans_modele`. La page Podz, la boîte
--       (`npm run boite`) et le point du chef la lisent.
--   (5) Les 9 podz d'originaux (voie 1 : pods.langues vide) ne livrent que sur un besoin
--       (`podz_remakes().besoin_par_jour`) : un manque (au dernier plan, des créneaux du label vides
--       ou servis faute de mieux, relâche « tout » ou « perdant », 3 % ou plus) → leur rythme ; plus
--       d'imports (moins d'un passage de test par jour venu des imports) → un filet, le plafond V2
--       (1 ou 2 par jour) ; sinon 0. La fonction pods plafonne leur `par_jour` à ce besoin.
--   (6) La récolte : un podz de remakes fait chaque jour au moins autant de rattrapages (ses posts
--       gagnants dans les langues de son label qui ne les ont pas) que de livraisons de son rythme
--       (`rythme_remakes.rattrapage_au_moins_le_rythme`), en plus de son rythme : il livre surtout
--       dans les autres langues.
--   (7) `podz_posts_refaits()` et le compteur comptent aussi les remakes de la voie 1
--       (`transcription.remake_de`). Le compteur (`podz_posts_prouves`) range les posts déjà dans le
--       label avec les refaits (déjà repostés) ; `podz_remakes()` les donne à part.
--
-- Les réglages : `reglages.bleo.podz.remakes_d_abord` (actif, recents_jours, alerte_jours,
-- alerte_min, besoin.imports_min_passages, besoin.manque_part) et
-- `reglages.bleo.rythme_remakes.rattrapage_au_moins_le_rythme`.
--
-- ✅ Appliquée le 2026-12-06 à 16 h 26 (heure de Paris, MCP), sur go de Max.
--
-- Retour arrière : `podz.remakes_d_abord.actif` à false (le quota, le guichet et la boîte reviennent
-- à 0976 ; le besoin des podz d'originaux n'est plus appliqué) et
-- `rythme_remakes.rattrapage_au_moins_le_rythme` à false ; les fonctions et la colonne peuvent rester.

set lock_timeout = '5s';

-- ---------------------------------------------------------------------------------------
-- Réglages.
update public.reglages
   set valeur = jsonb_set(
                  jsonb_set(valeur, '{podz,remakes_d_abord}',
                            '{"actif": true, "recents_jours": 60, "alerte_jours": 7, "alerte_min": 10,
                              "besoin": {"imports_min_passages": 1, "manque_part": 0.03}}'::jsonb, true),
                  '{rythme_remakes,rattrapage_au_moins_le_rythme}', 'true'::jsonb, true)
 where cle = 'bleo';

-- ---------------------------------------------------------------------------------------
-- (1) Un post écarté : impossible à refaire (une vidéo, une marque, une célébrité) ou déjà là sous
-- une autre forme (le guichet a refusé son remake : accroche ou thème déjà dans le label).
alter table public.podz_posts_modeles add column if not exists ecarte text;

comment on column public.podz_posts_modeles.ecarte is
  'Pourquoi ce post prouvé ne sera pas refait (0986) : posé par la fonction pods quand le guichet refuse son remake (accroche ou thème déjà dans le label), ou à la main (podz_ecarter). Null : à refaire s''il est prouvé.';

-- (7) Les posts du modèle déjà refaits par le podz : aussi les remakes déclarés de la voie 1.
create or replace function public.podz_posts_refaits()
returns table (pod text, tiktok_id text)
language sql
stable
security definer
set search_path to 'public'
as $function$
  select distinct pl.pod, x[1]
    from pod_livraisons pl
   cross join lateral regexp_matches(coalesce(pl.source_url, '') || ' ' || coalesce(pl.source_id, '') || ' '
                                     || coalesce(pl.transcription -> 'remake_de' ->> 'tiktok_id', ''),
                                     '([0-9]{15,25})', 'g') x
   where pl.statut in ('a_valider', 'validee');
$function$;

-- (1) Les posts des comptes modèles déjà dans le label du podz : un contenu du label en vient (un
-- import, le plus souvent). Ils sont déjà repostés par le label : rien à refaire.
create or replace function public.podz_posts_dans_label()
returns table (pod text, tiktok_id text)
language sql
stable
set search_path to 'public'
as $function$
  select distinct p.slug, x[1]
    from pods p
    join contenu_labels cl on cl.label_id = p.label_id
    join contenus c on c.id = cl.contenu_id
   cross join lateral regexp_matches(c.source_url, '([0-9]{15,25})', 'g') x
   where c.statut <> 'rejete' and c.source_url ~ '[0-9]{15,25}'
     and p.slug in (select distinct m.pod from podz_posts_modeles m);
$function$;

-- Le compteur (0984) : `refaits` compte aussi les posts déjà dans le label (déjà repostés) ;
-- `restants` ni ceux-là ni les écartés ; `remakes` aussi les remakes déclarés de la voie 1.
create or replace function public.podz_posts_prouves()
returns table (pod text, comptes text[], posts integer, prouves integer, refaits integer, restants integer,
               restants_50k integer, remakes integer, dernier_post timestamptz, releve_le timestamptz)
language sql
stable
security definer
set search_path to 'public'
as $function$
  with r as (select x.pod, x.tiktok_id from public.podz_posts_refaits() x
             union
             select y.pod, y.tiktok_id from public.podz_posts_dans_label() y),
  p as (
    select m.pod, m.compte, m.vues, m.publie_le, m.releve_le, m.retenu,
           (r.tiktok_id is not null) as refait, (m.ecarte is not null) as ecarte
      from podz_posts_modeles m
      left join r on r.pod = m.pod and r.tiktok_id = m.tiktok_id
  ),
  -- Les livraisons du podz qui viennent d'un post TikTok (un remake), quel qu'en soit le compte.
  l as (
    select pl.pod, count(*)::integer as n
      from pod_livraisons pl
     where pl.statut in ('a_valider', 'validee')
       and (coalesce(pl.source_url, '') || ' ' || coalesce(pl.source_id, '') ~ '[0-9]{15,25}'
            or pl.transcription ? 'remake_de')
     group by pl.pod
  )
  select p.pod,
         array_agg(distinct p.compte order by p.compte),
         (count(*) filter (where p.retenu))::integer,
         (count(*) filter (where p.retenu and p.vues >= 10000))::integer,
         (count(*) filter (where p.retenu and p.vues >= 10000 and p.refait))::integer,
         (count(*) filter (where p.retenu and p.vues >= 10000 and not p.refait and not p.ecarte))::integer,
         (count(*) filter (where p.retenu and p.vues >= 50000 and not p.refait and not p.ecarte))::integer,
         coalesce(max(l.n), 0),
         max(p.publie_le),
         max(p.releve_le)
    from p
    left join l on l.pod = p.pod
   where auth.uid() is null or public.is_admin()
   group by p.pod;
$function$;

-- (3) Les posts prouvés qui restent à refaire : les récents qui ont marché d'abord.
create or replace function public.podz_posts_prouves_restants(p_pod text, p_limite integer default 100)
returns table (tiktok_id text, compte text, url text, publie_le timestamptz, vues bigint, partages bigint,
               enregistrements bigint, legende text)
language sql
stable
security definer
set search_path to 'public'
as $function$
  with cfg as (
    select coalesce((select (valeur -> 'podz' -> 'remakes_d_abord' ->> 'recents_jours')::int
                       from reglages where cle = 'bleo'), 60) as recents
  ),
  r as (select x.tiktok_id from public.podz_posts_refaits() x where x.pod = p_pod
        union
        select y.tiktok_id from public.podz_posts_dans_label() y where y.pod = p_pod)
  select m.tiktok_id, m.compte, m.url, m.publie_le, m.vues, m.partages, m.enregistrements, m.legende
    from podz_posts_modeles m
    cross join cfg
    left join r on r.tiktok_id = m.tiktok_id
   where m.pod = p_pod and m.retenu and m.vues >= 10000 and r.tiktok_id is null and m.ecarte is null
     and (auth.uid() is null or public.is_admin())
   order by coalesce(m.publie_le >= now() - make_interval(days => cfg.recents), false) desc, m.vues desc
   limit greatest(coalesce(p_limite, 100), 1);
$function$;

-- (1) Écarter un post prouvé (ou le remettre à refaire : p_raison null). Admin.
create or replace function public.podz_ecarter(p_pod text, p_ref text, p_raison text default 'écarté à la main')
returns integer
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_id text := substring(coalesce(p_ref, '') from '([0-9]{15,25})');
  v_n integer;
begin
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'podz : réservé aux admins' using errcode = '42501';
  end if;
  if v_id is null then
    raise exception 'post TikTok invalide : « % » (le lien du post ou son identifiant)', p_ref using errcode = '22023';
  end if;
  update podz_posts_modeles set ecarte = nullif(btrim(coalesce(p_raison, '')), '')
   where pod = p_pod and tiktok_id = v_id;
  get diagnostics v_n = row_count;
  return v_n;
end;
$function$;

-- ---------------------------------------------------------------------------------------
-- (1) Le quota de full tests : 0 pour tout podz qui a encore des posts prouvés à refaire.
-- Corps de 0976/0977 inchangé jusqu'à `fin` ; s'y ajoutent les podz de remakes qui en ont, et la règle.
create or replace function public.bleo_quota_full_tests()
returns table (pod text, label_id uuid, label text, mixte boolean, budget numeric, imports_passages numeric,
               ft_attente integer, besoin numeric, ft_passages integer, ft_10k integer, plafond integer,
               quota integer, raison text)
language sql
stable
security definer
set search_path to 'public'
as $function$
  with reg as (select valeur as v from reglages where cle = 'bleo'),
  cfg as (
    select (v->'podz'->'quota_ft') is not null as actif,
           coalesce((v->'podz'->'quota_ft'->>'plafond')::int, 2) as plafond,
           coalesce((v->'podz'->'quota_ft'->>'plafond_bas')::int, 1) as plafond_bas,
           coalesce((v->'podz'->'quota_ft'->>'plafond_haut')::int, 3) as plafond_haut,
           coalesce((v->'podz'->'quota_ft'->>'taux_haut')::numeric, 0.03) as taux_haut,
           coalesce((v->'podz'->'quota_ft'->>'fenetre_jours')::int, 21) as fenetre,
           coalesce((v->'podz'->'quota_ft'->>'passages_min')::int, 20) as passages_min,
           coalesce((v->'podz'->'quota_ft'->>'etalement_jours')::numeric, 5) as etalement,
           coalesce((v->'podz'->'quota_ft'->>'plancher_si_10k')::int, 0) as plancher_10k,
           coalesce((v->'file_juger'->>'part_max')::numeric, 0.3) as part_max,
           coalesce((v->'file_juger'->>'passages_test')::int, 2) as passages_test,
           coalesce((v->'file_juger'->>'import_frais_jours')::int, 10) as frais_jours,
           coalesce((v->'mesure'->>'maturite_heures')::int, 72) as maturite,
           coalesce(array(select lower(x) from jsonb_array_elements_text(v->'file_juger'->'langues_sans_test') x), '{}') as sans_test,
           coalesce((v->'verdict'->>'vues')::numeric, 10000) as vues,
           coalesce((v->'podz'->'remakes_d_abord'->>'actif')::boolean, false) as remakes_d_abord
      from reg
  ),
  cent as (select z.label_id from labels_100_podz z),
  -- Voie 1 : les podz d'originaux (ceux de remakes déclarent leurs langues).
  podz as (
    select p.slug as pod, p.label_id, l.slug as label,
           (p.label_id not in (select label_id from cent)) as mixte,
           count(*) over (partition by p.label_id) as n_pods
      from pods p join labels l on l.id = p.label_id
     where p.actif and p.langues is null
  ),
  -- Créneaux du label hors langues sans test, au dernier plan officiel.
  dernier as (
    select r.id from bleo_runs r
     where r.fini_le is not null and r.erreur is null
     order by r.jour_vise desc, r.demarre_le desc limit 1
  ),
  creneaux as (
    select o.label_id, count(*)::numeric as n
      from bleo_ombre_passages o cross join cfg
     where o.run_id = (select id from dernier) and o.file_bleo in ('juger', 'valeur')
       and lower(o.langue) <> all(cfg.sans_test)
     group by o.label_id
  ),
  -- Imports : frais en attente de test (étalés sur `etalement` jours) et arrivées par jour (14 jours).
  imports as (
    select cl.label_id,
           count(*) filter (where c.etat_bleo = 'a_juger'
                              and c.created_at >= now() - make_interval(days => cfg.frais_jours)
                              and (select count(*) from passages p
                                    where p.contenu_id = c.id and not coalesce(p.est_rappel, false)
                                      and p.statut in ('assigne', 'valide_par_poster', 'publie')) < cfg.passages_test) as frais,
           count(*) filter (where c.created_at >= now() - interval '14 days')::numeric / 14 as flux
      from contenus c
      join contenu_labels cl on cl.contenu_id = c.id
      cross join cfg
     where c.pod is null and c.statut = 'valide' and c.import_statut = 'done'
       and c.created_at >= now() - interval '30 days'
     group by cl.label_id
  ),
  -- Full tests déjà en file (pas encore leurs passages de test).
  ft_attente as (
    select cl.label_id, count(*)::int as n
      from contenus c
      join contenu_labels cl on cl.contenu_id = c.id
      cross join cfg
     where c.pod is not null and c.statut = 'valide' and c.etat_bleo = 'a_juger' and c.type_bleo = 'full_test'
       and (select count(*) from passages p
             where p.contenu_id = c.id and not coalesce(p.est_rappel, false)
               and p.statut in ('assigne', 'valide_par_poster', 'publie')) < cfg.passages_test
     group by cl.label_id
  ),
  -- Qualité : passages de test mûrs des full tests du podz sur la fenêtre.
  qualite as (
    select c.pod, count(*)::int as n, count(*) filter (where p.vues >= cfg.vues)::int as n10k
      from passages p
      join contenus c on c.id = p.contenu_id
      cross join cfg
     where c.type_bleo = 'full_test' and c.pod is not null and p.file_bleo = 'juger'
       and p.statut = 'publie' and not coalesce(p.est_rappel, false) and p.vues is not null
       and p.publie_at <= now() - make_interval(hours => cfg.maturite)
       and p.publie_at >= now() - make_interval(days => cfg.fenetre)
     group by c.pod
  ),
  calc as (
    select pz.pod, pz.label_id, pz.label, pz.mixte, pz.n_pods,
           round(cfg.part_max * coalesce(cr.n, 0), 1) as budget,
           round(cfg.passages_test * (coalesce(im.frais, 0) / cfg.etalement + coalesce(im.flux, 0)), 1) as imports_passages,
           coalesce(fa.n, 0) as ft_attente,
           coalesce(q.n, 0) as ft_passages, coalesce(q.n10k, 0) as ft_10k,
           case when coalesce(q.n, 0) < cfg.passages_min then cfg.plafond
                when q.n10k = 0 then cfg.plafond_bas
                when q.n10k::numeric / q.n >= cfg.taux_haut then cfg.plafond_haut
                else cfg.plafond end as plafond,
           cfg.actif, cfg.passages_test, cfg.etalement, cfg.passages_min, cfg.taux_haut, cfg.fenetre,
           -- Un podz qui a fait un 10 k en test sur la fenêtre garde ce plancher, même quand les
           -- imports remplissent la part à tester (peu de full tests, mais pas zéro).
           case when coalesce(q.n10k, 0) > 0 then cfg.plancher_10k else 0 end as plancher
      from podz pz
      cross join cfg
      left join creneaux cr on cr.label_id = pz.label_id
      left join imports im on im.label_id = pz.label_id
      left join ft_attente fa on fa.label_id = pz.label_id
      left join qualite q on q.pod = pz.pod
  ),
  fin as (
    select calc.*,
           greatest(0, budget - imports_passages - passages_test * ft_attente / etalement) / passages_test / n_pods as besoin
      from calc
  ),
  base as (
    select pod, label_id, label, mixte, budget, imports_passages, ft_attente, round(besoin, 2) as besoin,
           ft_passages, ft_10k, plafond,
           case when not actif or not mixte then null
                else least(plafond, greatest(plancher, ceil(besoin)))::int end as quota,
           case when not actif then 'quota éteint (podz.quota_ft absent)'
                when not mixte then 'label 100 % podz : la jauge, au plus une livraison sur trois en full test'
                when ceil(besoin) < plancher
                  then format('les imports remplissent la part à tester ; %s full test gardé par jour (%s passage(s) de test à 10 k en %s jours)',
                              plancher, ft_10k, fenetre)
                when besoin <= 0 then 'les imports et les full tests déjà en file remplissent la part à tester'
                when ft_passages >= passages_min and ft_10k = 0
                  then format('frein qualité : aucun passage de test à 10 k sur %s en %s jours', ft_passages, fenetre)
                when ft_passages >= passages_min and ft_10k::numeric / ft_passages >= taux_haut
                  then format('bonne qualité : %s passages de test à 10 k sur %s', ft_10k, ft_passages)
                when ceil(besoin) < plafond then 'imports presque suffisants : quelques full tests'
                else 'il manque des imports : full tests au plafond' end as raison
      from fin
  ),
  -- 0986 : les posts prouvés du compte modèle qui restent à refaire, par podz.
  pp as (select x.pod, x.restants from public.podz_posts_prouves() x),
  -- 0986 : les podz de remakes (qui déclarent leurs langues) qui en ont encore.
  autres as (
    select p.slug as pod, p.label_id, l.slug as label,
           (p.label_id not in (select label_id from cent)) as mixte,
           null::numeric as budget, null::numeric as imports_passages, null::integer as ft_attente,
           null::numeric as besoin, null::integer as ft_passages, null::integer as ft_10k,
           null::integer as plafond, null::integer as quota, null::text as raison
      from pods p
      join labels l on l.id = p.label_id
      join pp on pp.pod = p.slug and pp.restants > 0
     where p.actif and p.langues is not null
  )
  select b.pod, b.label_id, b.label, b.mixte, b.budget, b.imports_passages, b.ft_attente, b.besoin,
         b.ft_passages, b.ft_10k, b.plafond,
         case when cfg.remakes_d_abord and coalesce(pp.restants, 0) > 0 then 0 else b.quota end,
         case when cfg.remakes_d_abord and coalesce(pp.restants, 0) > 0
              then format('remakes à faire : %s post(s) prouvé(s) du compte modèle pas encore refait(s) ; le full test revient quand il n''en reste plus',
                          pp.restants)
              else b.raison end
    from (select * from base union all select * from autres where (select remakes_d_abord from cfg)) b
    cross join cfg
    left join pp on pp.pod = b.pod;
$function$;

-- ---------------------------------------------------------------------------------------
-- (4) (5) Les remakes de chaque podz : ce qui reste, l'alerte, et le besoin des podz d'originaux.
-- `par_jour` : le rythme qui use les posts à refaire (le besoin pour un podz d'originaux, sinon ses
-- livraisons des 7 derniers jours, rattrapages à part).
create or replace function public.podz_remakes(p_pod text default null)
returns table (pod text, voie integer, modeles text[], prouves integer, refaits integer, importes integer,
               ecartes integer, restants integer, restants_recents integer, restants_50k integer,
               par_jour numeric, jours_restants numeric, etat text, message text,
               besoin_par_jour integer, besoin_raison text)
language sql
stable
security definer
set search_path to 'public'
as $function$
  with reg as (select coalesce(valeur -> 'podz' -> 'remakes_d_abord', '{}'::jsonb) as v from reglages where cle = 'bleo'),
  cfg as (
    select coalesce((v->>'actif')::boolean, false) as actif,
           coalesce((v->>'recents_jours')::int, 60) as recents_jours,
           coalesce((v->>'alerte_jours')::numeric, 7) as alerte_jours,
           coalesce((v->>'alerte_min')::int, 10) as alerte_min,
           coalesce((v->'besoin'->>'imports_min_passages')::numeric, 1) as imports_min,
           coalesce((v->'besoin'->>'manque_part')::numeric, 0.03) as manque_part
      from reg
  ),
  po as (
    select p.slug, p.label_id, p.modeles, (p.langues is null) as originaux, coalesce(l.voie, 1)::int as voie
      from pods p
      left join labels l on l.id = p.label_id
     where p.actif and (p_pod is null or p.slug = p_pod)
  ),
  r as (select x.pod, x.tiktok_id from public.podz_posts_refaits() x),
  dl as (select y.pod, y.tiktok_id from public.podz_posts_dans_label() y),
  m as (
    select mm.pod,
           count(*) filter (where mm.vues >= 10000)::int as prouves,
           count(*) filter (where mm.vues >= 10000 and r.tiktok_id is not null)::int as refaits,
           count(*) filter (where mm.vues >= 10000 and r.tiktok_id is null and dl.tiktok_id is not null)::int as importes,
           count(*) filter (where mm.vues >= 10000 and r.tiktok_id is null and dl.tiktok_id is null
                              and mm.ecarte is not null)::int as ecartes,
           count(*) filter (where mm.vues >= 10000 and r.tiktok_id is null and dl.tiktok_id is null
                              and mm.ecarte is null)::int as restants,
           count(*) filter (where mm.vues >= 10000 and r.tiktok_id is null and dl.tiktok_id is null and mm.ecarte is null
                              and mm.publie_le >= now() - make_interval(days => cfg.recents_jours))::int as recents,
           count(*) filter (where mm.vues >= 50000 and r.tiktok_id is null and dl.tiktok_id is null
                              and mm.ecarte is null)::int as r50k
      from podz_posts_modeles mm
      cross join cfg
      left join r on r.pod = mm.pod and r.tiktok_id = mm.tiktok_id
      left join dl on dl.pod = mm.pod and dl.tiktok_id = mm.tiktok_id
     where mm.retenu and mm.pod in (select slug from po)
     group by mm.pod
  ),
  -- Ses livraisons de posts neufs (pas les rattrapages) par jour, sur 7 jours.
  liv as (
    select pl.pod, count(*)::numeric / 7 as n
      from pod_livraisons pl
     where pl.statut in ('a_valider', 'validee') and pl.type in ('original', 'nouveau')
       and pl.created_at >= now() - interval '7 days'
       and pl.pod in (select slug from po)
     group by pl.pod
  ),
  -- Le besoin des podz d'originaux : imports (quota V2) et manque au dernier plan.
  q as (select * from public.bleo_quota_full_tests() x where x.budget is not null),
  dernier as (
    select b.id from bleo_runs b
     where b.fini_le is not null and b.erreur is null
     order by b.jour_vise desc, b.demarre_le desc limit 1
  ),
  plan as (
    select o.label_id, count(*) as creneaux,
           count(*) filter (where o.contenu_id is null or o.relache in ('tout', 'perdant')) as manque
      from bleo_ombre_passages o
     where o.run_id = (select id from dernier)
     group by o.label_id
  ),
  x as (
    select po.slug as pod, po.voie, po.modeles, po.originaux,
           coalesce(m.prouves, 0) as prouves, coalesce(m.refaits, 0) as refaits, coalesce(m.importes, 0) as importes,
           coalesce(m.ecartes, 0) as ecartes, coalesce(m.restants, 0) as restants, coalesce(m.recents, 0) as recents,
           coalesce(m.r50k, 0) as r50k, (m.pod is not null) as releve,
           coalesce(liv.n, 0) as liv_par_jour,
           q.imports_passages, q.besoin as besoin_v2, q.plafond,
           coalesce(pl.manque, 0) as manque, coalesce(pl.creneaux, 0) as creneaux,
           cfg.actif, cfg.alerte_jours, cfg.alerte_min, cfg.imports_min, cfg.manque_part
      from po
      cross join cfg
      left join m on m.pod = po.slug
      left join liv on liv.pod = po.slug
      left join q on q.pod = po.slug
      left join plan pl on pl.label_id = po.label_id
  ),
  b as (
    select x.*,
           case when not x.originaux or not x.actif then null
                when x.creneaux > 0 and x.manque >= greatest(1, ceil(x.manque_part * x.creneaux)) then 'manque'
                when coalesce(x.imports_passages, 0) < x.imports_min then 'imports'
                else 'aucun' end as besoin_cas
      from x
  ),
  c as (
    select b.*,
           case b.besoin_cas
             when 'imports' then case when coalesce(b.besoin_v2, 0) > 0
                                      then greatest(1, least(coalesce(b.plafond, 1), ceil(b.besoin_v2)))::int
                                      else 0 end
             when 'aucun' then 0
           end as besoin_pj
      from b
  ),
  d as (
    select c.*,
           round(coalesce(c.besoin_pj::numeric, c.liv_par_jour), 1) as rythme,
           (not c.releve or c.prouves = 0) as sans_modele,
           c.restants <= greatest(c.alerte_min, ceil(c.alerte_jours * coalesce(c.besoin_pj::numeric, c.liv_par_jour))) as bientot
      from c
  )
  select d.pod, d.voie, d.modeles, d.prouves, d.refaits, d.importes, d.ecartes, d.restants, d.recents, d.r50k,
         d.rythme,
         case when d.rythme > 0 then round(d.restants / d.rythme, 1) end,
         case when d.sans_modele then 'sans_modele'
              when d.restants = 0 then 'full_test'
              when d.bientot then 'alerte'
              else 'remakes' end,
         case when d.sans_modele
                then 'aucun post prouvé relevé chez son compte modèle (en ajouter un depuis la Bible des comptes) : déclinaisons de la boîte, puis full tests'
              when d.restants = 0
                then format('plus aucun post prouvé du compte modèle à refaire (%s refait(s), %s déjà dans le label par l''import, %s écarté(s)) : déclinaisons de la boîte, puis full tests',
                            d.refaits, d.importes, d.ecartes)
              when d.bientot
                then format('plus que %s post(s) prouvé(s) du compte modèle à refaire%s : le podz va passer en full test (après les déclinaisons de la boîte) ; relever ses comptes modèles ou lui en ajouter un depuis la Bible',
                            d.restants,
                            case when d.rythme > 0 then format(', environ %s jour(s) à son rythme', round(d.restants / d.rythme, 1)) else '' end)
              else format('%s post(s) prouvé(s) du compte modèle à refaire, dont %s récent(s) : remakes d''abord, pas de full test tant qu''il en reste',
                          d.restants, d.recents) end,
         -- (5) Null hors podz d'originaux (ou règle éteinte), et en cas de manque (rythme normal).
         d.besoin_pj,
         case d.besoin_cas
           when 'manque'
             then format('manque : %s créneau(x) sur %s du dernier plan vides ou servis faute de mieux : rythme normal', d.manque, d.creneaux)
           when 'imports'
             then case when d.besoin_pj > 0
                       then format('plus d''imports (%s passage(s) de test par jour) : un filet de %s livraison(s) par jour, des remakes des posts prouvés du compte modèle d''abord',
                                   coalesce(d.imports_passages, 0), d.besoin_pj)
                       else 'plus d''imports, mais la file à tester est pleine : rien aujourd''hui' end
           when 'aucun'
             then format('pas de besoin : les imports donnent %s passage(s) de test par jour et le dernier plan a servi tous les comptes du label : rien à livrer aujourd''hui',
                         d.imports_passages)
         end
    from d
   where auth.uid() is null or public.is_admin()
   order by d.pod;
$function$;

-- ---------------------------------------------------------------------------------------
-- (2) Voie 1 : le post du compte modèle qu'un remake déclare (`remake_de`), s'il est prouvé, et
-- pourquoi il ne serait plus à refaire (`deja` : refait, dans_label, ecarte ; null : à refaire).
create or replace function public.podz_remake_valide(p_pod text, p_ref text, p_livraison uuid default null)
returns jsonb
language sql
stable
security definer
set search_path to 'public'
as $function$
  select jsonb_build_object(
           'tiktok_id', m.tiktok_id, 'url', m.url, 'compte', m.compte, 'vues', m.vues, 'publie_le', m.publie_le,
           'deja', case
             when exists (
               select 1 from pod_livraisons pl
                where pl.pod = p_pod and pl.statut in ('a_valider', 'validee') and pl.id is distinct from p_livraison
                  and (coalesce(pl.source_url, '') || ' ' || coalesce(pl.source_id, '') || ' '
                       || coalesce(pl.transcription -> 'remake_de' ->> 'tiktok_id', '')) like '%' || m.tiktok_id || '%')
               then 'refait'
             when exists (select 1 from public.podz_posts_dans_label() y where y.pod = p_pod and y.tiktok_id = m.tiktok_id)
               then 'dans_label'
             when m.ecarte is not null then 'ecarte'
           end,
           'ecarte', m.ecarte)
    from podz_posts_modeles m
   where m.pod = p_pod and m.retenu and m.vues >= 10000
     and m.tiktok_id = substring(coalesce(p_ref, '') from '([0-9]{15,25})')
   limit 1;
$function$;

-- ---------------------------------------------------------------------------------------
-- (1) Le guichet : `remakes_a_faire` quand le quota de 0 vient des remakes qui restent.
create or replace function pg_temp.podz_patcher(p_fn regprocedure, p_paires text[])
returns void
language plpgsql
as $function$
declare
  d text;
  i integer;
  n integer;
begin
  d := pg_get_functiondef(p_fn);
  for i in 1 .. array_length(p_paires, 1) / 2 loop
    n := (length(d) - length(replace(d, p_paires[2 * i - 1], ''))) / length(p_paires[2 * i - 1]);
    if n <> 1 then
      raise exception '0986 : % : bloc % trouvé % fois (attendu 1), rien n''est changé', p_fn, i, n;
    end if;
    d := replace(d, p_paires[2 * i - 1], p_paires[2 * i]);
  end loop;
  execute d;
end;
$function$;

select pg_temp.podz_patcher('public.bleo_verifier_depot(uuid, text, uuid, text, uuid)'::regprocedure, array[
$a$  v_cent boolean;
begin$a$,
$b$  v_cent boolean;
  v_q_remakes text;
begin$b$,
$a$    select coalesce(sum(q.quota), 0)::int, count(*) into v_q_quota, v_q_n
$a$,
$b$    -- 0986 : un quota de 0 parce que le podz a encore des posts prouvés du compte modèle à refaire.
    select coalesce(sum(q.quota), 0)::int, count(*),
           string_agg(q.raison, ' ; ') filter (where q.quota = 0 and q.raison like 'remakes à faire%')
      into v_q_quota, v_q_n, v_q_remakes
$b$,
$a$      if v_q_faits >= v_q_quota then
$a$,
$b$      if v_q_faits >= v_q_quota and v_q_remakes is not null then
        return jsonb_build_object('ok', false, 'code', 'remakes_a_faire',
          'message', v_q_remakes || ' : refais d''abord ces posts (npm run boite, « Posts prouvés à refaire », les récents qui ont marché d''abord ; en voie 1, déclare "remake_de" avec le lien du post), puis les déclinaisons de la boîte');
      end if;
      if v_q_faits >= v_q_quota then
$b$
]);

-- ---------------------------------------------------------------------------------------
-- (5) La récolte : au moins autant de rattrapages que de livraisons du rythme (podz de remakes).
-- Corps de 0655 inchangé, sauf la fin : `par_jour` calculé une fois, puis le rattrapage du jour.
create or replace function public.bleo_rythme_remakes(p_pod text default null)
returns table (pod text, label text, par_jour integer, rattrapage_du_jour integer, consommation numeric,
               stock_jours numeric, compte_le_plus_juste text, tests_par_jour numeric, avance_tests_jours numeric,
               commandes integer, comptes jsonb)
language sql
stable
set search_path to 'public'
as $function$
  with prm as (
    select coalesce((r.valeur->'rythme_remakes'->>'stock_cible_jours')::numeric, 10) as cible,
           greatest(coalesce((r.valeur->'rythme_remakes'->>'horizon_jours')::numeric, 7), 1) as horizon,
           coalesce((r.valeur->'rythme_remakes'->>'avance_tests_jours')::numeric, 7) as avance_min,
           coalesce((r.valeur->'rythme_remakes'->>'plancher')::integer, 1) as plancher,
           coalesce((r.valeur->'rythme_remakes'->>'plafond')::integer, 12) as plafond,
           greatest(coalesce((r.valeur->'file_juger'->>'passages_test')::integer, 2), 1) as passages_test,
           coalesce((r.valeur->'rythme_remakes'->>'rattrapage_au_moins_le_rythme')::boolean, false) as ratt_rythme
    from reglages r where r.cle = 'bleo'
  ),
  v as (
    select v.pod, v.label, v.label_id, l.nom
    from podz_images_finies v /* 0783 */
    join pods p on p.slug = v.pod and p.actif and p.langues is not null
    join labels l on l.id = v.label_id
    where v.voie = 2 and (p_pod is null or v.pod = p_pod)
  ),
  servies as (
    select d.label_id, d.langue from public.langues_declarees_podz() d
  ),
  -- Les comptes actifs du label dans une langue que le podz sert.
  cpt as (
    select v.pod, v.label_id, c.id as compte_id, c.handle_tiktok as handle, c.langue,
           coalesce(c.posts_par_jour, 2)::numeric
             / greatest((select count(*) from compte_labels x where x.compte_id = c.id), 1) as p
    from v
    join compte_labels cl on cl.label_id = v.label_id
    join comptes c on c.id = cl.compte_id and c.is_active and c.langue is not null
    where exists (select 1 from servies s where s.label_id = v.label_id and s.langue = lower(c.langue))
  ),
  -- Les posts du label jamais publiés par le compte : servis dans sa langue, ou
  -- commandés en rattrapage dans cette langue.
  stock as (
    select k.compte_id,
           count(*) filter (where public.bleo_deck_sert(c.id, k.langue)) as neufs,
           count(*) filter (where not public.bleo_deck_sert(c.id, k.langue)
                              and exists (select 1 from bleo_commandes_langue bc, unnest(bc.langues) l
                                          where bc.contenu_id = c.id and bc.statut = 'a_faire'
                                            and (lower(l) = lower(k.langue) or lower(l) = split_part(lower(k.langue), '-', 1)))) as commandes
    from cpt k
    join contenu_labels xl on xl.label_id = k.label_id
    join contenus c on c.id = xl.contenu_id and c.statut = 'valide'::contenu_statut and c.livre
    where not exists (select 1 from passages pa where pa.compte_id = k.compte_id and pa.contenu_id = c.id)
      -- 0720 : ni ce qu'un autre compte de la langue a déjà pris.
      and not exists (select 1 from passages pa
                       where pa.contenu_id = c.id and lower(pa.langue) = lower(k.langue)
                         and pa.statut in ('assigne', 'valide_par_poster', 'publie')
                         and not coalesce(pa.est_rappel, false))
    group by k.compte_id
  ),
  pc as (
    select k.*, coalesce(s.neufs, 0) as neufs, coalesce(s.commandes, 0) as cmd,
           (coalesce(s.neufs, 0) + coalesce(s.commandes, 0)) / nullif(k.p_langue, 0) as jours,
           coalesce(s.neufs, 0) / nullif(k.p_langue, 0) as jours_sans_cmd
    -- 0720 : la consommation de la langue (tous les comptes du label qui la parlent).
    from (select k0.*, sum(k0.p) over (partition by k0.label_id, lower(k0.langue)) as p_langue from cpt k0) k
    left join stock s on s.compte_id = k.compte_id
  ),
  -- Ce que la file à juger du label teste par jour (7 derniers plans) et son avance.
  tests as (
    select v.label_id,
           avg((r.resume->'labels_file_juger'->v.nom->>'capacite')::numeric) / (select passages_test from prm) as par_jour
    from v
    join bleo_runs r on r.fini_le is not null and r.erreur is null and r.jour_vise > current_date - 7
    group by v.label_id
  ),
  lab as (
    select v.pod, v.label, v.label_id,
           (select max(pc.p_langue) from pc where pc.label_id = v.label_id) as p,
           (select min(pc.jours) from pc where pc.label_id = v.label_id) as s,
           (select pc.handle || ' (' || pc.langue || ')' from pc where pc.label_id = v.label_id
             order by pc.jours, pc.handle limit 1) as plus_juste,
           t.par_jour as tests,
           (select count(*) from bleo_familles f where f.label_id = v.label_id and f.verdict = 'en_attente')
             / nullif(t.par_jour, 0) as avance,
           (select count(*) from bleo_commandes_langue bc where bc.pod = v.pod and bc.statut = 'a_faire')::integer as cmd,
           (select max(pc.p + greatest(0, (select cible from prm) - pc.jours_sans_cmd) * pc.p / (select horizon from prm))
              from pc where pc.label_id = v.label_id and pc.cmd > 0) as besoin_rattrapage
    from v left join tests t on t.label_id = v.label_id
  ),
  fin as (
    select lab.*, prm.ratt_rythme,
           least(prm.plafond, greatest(
             prm.plancher,
             ceil(case
               when lab.s is null then 0
               when lab.s < prm.cible then lab.p + (prm.cible - lab.s) * lab.p / prm.horizon
               else lab.p * greatest(0.5, 1 - 0.5 * (lab.s - prm.cible) / nullif(prm.cible, 0))
             end - 1e-9)::integer,
             case when lab.avance < prm.avance_min then ceil(lab.tests - 1e-9)::integer else 0 end
           ))::integer as pj
    from lab cross join prm
  )
  select fin.pod, fin.label,
         fin.pj as par_jour,
         -- 0986 : la récolte, au moins autant de rattrapages que de livraisons du rythme.
         least(fin.cmd, greatest(ceil(coalesce(fin.besoin_rattrapage, 0) - 1e-9)::integer,
                                 case when fin.ratt_rythme then fin.pj else 0 end))::integer as rattrapage_du_jour,
         round(fin.p, 2) as consommation,
         round(fin.s, 1) as stock_jours,
         fin.plus_juste,
         round(fin.tests, 2) as tests_par_jour,
         round(fin.avance, 1) as avance_tests_jours,
         fin.cmd,
         coalesce((select jsonb_agg(jsonb_build_object('compte', pc.handle, 'langue', pc.langue, 'par_jour', round(pc.p, 2),
                                                       'neufs', pc.neufs, 'commandes', pc.cmd, 'jours', round(pc.jours, 1))
                                    order by pc.jours, pc.handle)
                   from pc where pc.label_id = fin.label_id), '[]'::jsonb)
  from fin
  order by fin.pod;
$function$;

-- ---------------------------------------------------------------------------------------
-- Droits et commentaires.
revoke all on function public.podz_posts_dans_label() from public, anon, authenticated;
grant execute on function public.podz_posts_dans_label() to service_role;
revoke all on function public.podz_remakes(text) from public, anon;
grant execute on function public.podz_remakes(text) to authenticated, service_role;
revoke all on function public.podz_remake_valide(text, text, uuid) from public, anon, authenticated;
grant execute on function public.podz_remake_valide(text, text, uuid) to service_role;
revoke all on function public.podz_ecarter(text, text, text) from public, anon;
grant execute on function public.podz_ecarter(text, text, text) to authenticated, service_role;

comment on function public.podz_posts_dans_label() is
  'Les posts des comptes modèles déjà dans le label du podz : un contenu du label en vient, un import le plus souvent (0986). Déjà repostés : rien à refaire.';
comment on function public.podz_posts_prouves() is
  'Compteur de la page Podz (0982, 0984, 0986) : par podz, les posts retenus de ses comptes modèles (le genre qu''il refait), ceux à 10 k ou plus (prouvés), déjà repris (refaits par le podz, ou déjà dans le label par l''import), qui restent à refaire (ni repris ni écartés), et ses livraisons venues d''un post TikTok (`remakes`).';
comment on function public.podz_remakes(text) is
  'Par podz actif (0986) : posts prouvés du compte modèle refaits, déjà dans le label, écartés, qui restent à refaire (dont récents, dont 50 k), son rythme, son état (remakes, alerte : il va passer en full test, full_test, sans_modele) et, pour les podz d''originaux, le besoin du jour (ils ne livrent que sur un besoin). Page Podz, boîte, point du chef.';
comment on function public.podz_remake_valide(text, text, uuid) is
  'Voie 1 (0986) : le post du compte modèle qu''un remake déclare (remake_de), s''il est prouvé (10 k ou plus, du genre que le podz refait), et pourquoi il ne serait plus à refaire (deja : refait, dans_label, ecarte). Appelée par la fonction pods.';
comment on function public.podz_ecarter(text, text, text) is
  'Écarte un post prouvé d''un podz (il ne sera pas refait), ou le remet à refaire (p_raison null) (0986). Admin.';
comment on function public.podz_posts_prouves_restants(text, integer) is
  'Posts prouvés (10 k ou plus chez le modèle, du genre que le podz refait) qu''un podz n''a pas encore repris (ni refaits, ni déjà dans le label, ni écartés) : les récents (podz.remakes_d_abord.recents_jours) d''abord, du plus vu au moins vu, puis les autres (0982, 0984, 0986).';
comment on function public.bleo_quota_full_tests() is
  'Quota de full tests du jour par podz (0976) ; 0986 : 0 pour tout podz qui a encore des posts prouvés du compte modèle à refaire (raison « remakes à faire »), le guichet refuse alors avec remakes_a_faire.';
