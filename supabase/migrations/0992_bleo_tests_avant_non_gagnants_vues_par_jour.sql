-- 0992 : BLEO, deux changements validés par Max le 7/12 (« oui fais », P101 et P102).
--
-- (1) P101. Labels d'import : un contenu à juger passe avant un non-gagnant.
--     Plan du 7/12 : 56 créneaux de non-gagnants sur quatre labels d'import (classic-female-fit,
--     male-fit, psycho-alpha-male, go-muscu-1) qui avaient pourtant 636 imports frais à juger. La
--     file à juger s'arrête à sa part (`file_juger.part_max`, 30 % des créneaux des langues de
--     test) ; au-delà, le tirage prend un non-gagnant dès le repli 0. 0978 a réglé ça pour les
--     labels 100 % podz (repli `perdant`). Ici, la même idée pour les labels d'import, en gardant
--     les règles de V2.
--     Quand le tirage prend un non-gagnant (contenu jugé, pas gagnant) pour un créneau, un contenu à
--     juger d'un label d'import du compte (hors `labels_100_podz`) prend le créneau à sa place.
--     Toutes les règles de la file à juger restent, sauf la part :
--       - besoin de passages (`passages_test`), âge des imports, famille racine ou accroche neuve ;
--       - compte avec une médiane, si le label en a un ;
--       - pas de test dans une langue de `langues_sans_test` (l'anglais), sauf pour un label sans
--         compte à médiane dans une autre langue (0945) ;
--       - un seul test par langue et par contenu dans le plan ;
--       - mêmes garde-fous de contenu, de famille et de couverture ;
--       - ordre de la file à juger : imports frais d'abord, puis podz, puis imports plus anciens ;
--         une langue où ni le contenu ni sa famille n'ont été postés d'abord.
--     La part du label et la part par langue protègent la récolte ; ici, le créneau allait de toute
--     façon à un non-gagnant, donc elles ne comptent pas. Un gagnant n'est jamais remplacé.
--     Le créneau sort en file `juger`, catégorie `juger`, relâche `part_juger`. Le résumé du tirage
--     compte `tests_avant_non_gagnant`, au total et par label (`tests_avant_non_gagnant_labels`).
--
-- (2) P102. Les posts prouvés à refaire, triés par vues par jour.
--     `podz_posts_prouves_restants` (la liste « Posts prouvés à refaire » de `npm run boite`) : les
--     récents d'abord (60 jours, comme 0986), puis par vues par jour (vues du dernier relevé du
--     compte modèle, divisées par les jours entre la publication et ce relevé, au moins un), puis
--     par vues. Chez tracey, le post du 6/12 (20 400 vues en un jour) passe de la 13e place à la
--     1re, devant le post du 19/11 à 53 200 vues (3 100 par jour).
--     Le tirage range les remakes de la même façon : rang de 0988 (post récent d'abord), puis les
--     vues par jour du post d'origine (son relevé s'il est dans `podz_posts_modeles`, sinon
--     `vues_source` jusqu'à la livraison ; sans date, en dernier).
--
-- Réglage : `file_juger.tests_avant_non_gagnant` (true).
-- Retour arrière : (1) mettre `file_juger.tests_avant_non_gagnant` à false ; (2) reprendre l'ordre
-- de 0986 (`m.vues desc`) dans `podz_posts_prouves_restants`, et `-vues_source` dans le tirage.
--
-- ✅ Appliquée le 2026-12-07 à 12 h 21 (heure de Paris, MCP), sur go de Max. Essai à blanc avant (plan du
-- 8/12, deux tirages annulés, avant et après) : 56 créneaux de non-gagnants deviennent des tests (140 → 84
-- non-gagnants), récolte inchangée (676 récoltes, 298 gagnants resservis), aucun de ces tests en anglais ni
-- sur un compte sans médiane, aucun doublon de langue ni besoin dépassé ; chez tracey, la liste commence par
-- ses deux posts du 6/12.

update public.reglages
   set valeur = jsonb_set(valeur, '{file_juger,tests_avant_non_gagnant}', 'true'::jsonb)
 where cle = 'bleo';

create or replace function pg_temp.bleo_patcher(p_fn regprocedure, p_paires text[])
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
      raise exception '0992 : % : bloc % trouvé % fois (attendu 1), rien n''est changé', p_fn, i, n;
    end if;
    d := replace(d, p_paires[2 * i - 1], p_paires[2 * i]);
  end loop;
  execute d;
end;
$function$;

-- Le tirage.
select pg_temp.bleo_patcher('public.bleo_tirage(date, text)'::regprocedure, array[
$a$v_perdant_apres boolean;$a$,
$b$v_perdant_apres boolean;
  v_test_avant_ng boolean;
  v_tests_ng integer := 0;
  rx record;$b$,

$a$v_perdant_apres := coalesce((reg->'valeur'->>'perdants_cent_apres_juger')::boolean, false);$a$,
$b$v_perdant_apres := coalesce((reg->'valeur'->>'perdants_cent_apres_juger')::boolean, false);
  -- 0992 (P101) : dans un label d'import, un contenu à juger passe avant un non-gagnant.
  v_test_avant_ng := coalesce((reg->'file_juger'->>'tests_avant_non_gagnant')::boolean, false);$b$,

$a$-- 0987 : au repli hors_file des labels 100 % podz, le poids d'un remake et d'une déclinaison à juger$a$,
$b$-- 0992 (P102) : les vues par jour du post d'origine d'un remake (rangs 0 et 1), pour l'ordre des
  -- remakes : vues du dernier relevé du compte modèle, divisées par les jours entre la publication et
  -- ce relevé (au moins un) ; hors relevé, `vues_source` jusqu'à la livraison ; sans date, 0.
  alter table bt_tests add column vues_jour numeric not null default 0;
  update bt_tests t
     set vues_jour = coalesce(
           (select m.vues / greatest(extract(epoch from m.releve_le - m.publie_le) / 86400, 1)
              from podz_posts_modeles m
             where m.tiktok_id = s.tiktok_id and m.publie_le is not null and m.releve_le is not null
             order by m.releve_le desc
             limit 1),
           t.vues_source / greatest(extract(epoch from s.cree_le
                                     - to_timestamp((s.tiktok_id::numeric / 4294967296)::bigint)) / 86400, 1),
           0)
    from (select c.id, c.created_at as cree_le,
                 substring(coalesce(c.source_url, '') || ' ' || coalesce(
                   (select pl.transcription -> 'remake_de' ->> 'tiktok_id' from pod_livraisons pl
                     where pl.contenu_id = c.id and pl.transcription ? 'remake_de' limit 1), '')
                   from '([0-9]{18,20})') as tiktok_id
            from contenus c
           where c.id in (select contenu_id from bt_tests where rang_type <= 1)) s
   where s.id = t.contenu_id and t.rang_type <= 1 and s.tiktok_id is not null;
  -- 0992 : les contenus déjà placés dans le plan se cherchent souvent par contenu.
  create index on bt_creneaux (contenu_id);

  -- 0987 : au repli hors_file des labels 100 % podz, le poids d'un remake et d'une déclinaison à juger$b$,

$a$-- 0988 : parmi les remakes, du plus vu au moins vu (le post d'origine).$a$,
$b$-- 0988, 0992 : parmi les remakes, du plus vu par jour au moins vu (le post d'origine).$b$,

$a$then -vues_source else 0 end$a$,
$b$then -vues_jour else 0 end$b$,

$a$select famille_id, label_id into v_famille, v_label from bt_val where contenu_id = v_choix and langue = rk.langue;$a$,
$b$-- 0992 (P101) : le tirage a pris un non-gagnant (contenu jugé, pas gagnant). Un contenu à juger
      -- d'un label d'import du compte passe avant, avec les règles de la file à juger sauf la part.
      if v_test_avant_ng
         and exists (select 1 from bt_val v where v.contenu_id = v_choix and v.langue = rk.langue
                                             and v.etat = 'juge' and v.verdict <> 'gagnant') then
        select t.contenu_id, t.label_id, t.famille_id into rx
          from bt_tests t
          join bt_labels bl on bl.compte_id = rk.compte_id and bl.label_id = t.label_id
          join bt_pool p on p.compte_id = rk.compte_id and p.application_id = rs.application_id
                        and p.contenu_id = t.contenu_id
          left join bt_val v on v.contenu_id = t.contenu_id and v.langue = rk.langue
         where not exists (select 1 from labels_100_podz z where z.label_id = t.label_id)
           and not exists (select 1 from bt_ft_sautes s where s.contenu_id = t.contenu_id)
           -- le besoin de passages, en comptant les tests déjà placés dans ce plan
           and t.besoin > (select count(*) from bt_creneaux s2 where s2.contenu_id = t.contenu_id and s2.file = 'juger')
           -- un compte avec une médiane, si le label en a un
           and ((select not a_mediane from bt_cap where label_id = t.label_id)
                or exists (select 1 from bt_med m where m.compte_id = rk.compte_id))
           -- pas de test dans une langue sans test (0945)
           and (lower(rk.langue) <> all(v_sans_test)
                or not exists (select 1 from bt_labels bl3
                                 join bt_comptes k3 on k3.compte_id = bl3.compte_id
                                 join bt_med m3 on m3.compte_id = k3.compte_id
                                where bl3.label_id = t.label_id and lower(k3.langue) <> all(v_sans_test)))
           -- un seul test par langue et par contenu dans le plan
           and not exists (select 1 from bt_creneaux s2 join bt_comptes k2 on k2.compte_id = s2.compte_id
                            where s2.contenu_id = t.contenu_id and s2.file = 'juger' and k2.langue = rk.langue)
           -- les garde-fous de la file à juger : contenu, famille, couverture (0639)
           and not exists (select 1 from bt_hist h
                            where h.compte_id = rk.compte_id and h.contenu_id = t.contenu_id
                              and abs(h.jour - v_jour) < v_j_contenu)
           and not exists (select 1 from bt_hist h
                            where h.compte_id = rk.compte_id and h.famille_id = t.famille_id
                              and abs(h.jour - v_jour) < coalesce((select (reg->'garde_fous'->'meme_famille_jours_labels'->>l.slug)::int
                                                                  from labels l where l.id = t.label_id), v_j_famille))
           and (t.couverture is null or not exists (
                 select 1 from bt_hist h
                  where h.compte_id = rk.compte_id and h.couverture is not null
                    and abs(h.jour - v_jour) < v_j_couverture
                    and length(h.couverture) = 16 and length(t.couverture) = 16
                    and bit_count(('x' || h.couverture)::bit(64) # ('x' || t.couverture)::bit(64)) <= 8))
         -- l'ordre de la file à juger (0976, 0987, 0988), une langue neuve pour le contenu d'abord
         order by case when v_age_frais is null then case when t.created_at >= now() - v_age_prio then 0 else 1 end
                       when not t.est_podz and t.created_at >= now() - v_age_frais then 0
                       when t.est_podz then 1
                       when t.created_at >= now() - v_age_prio then 2
                       else 3 end,
                  (coalesce(v.n_post, 0) > 0 or exists (select 1 from bt_val v2 where v2.famille_id = t.famille_id
                                                                              and v2.langue = rk.langue and v2.n_post > 0)),
                  case when v_remakes_dabord and t.est_podz then t.rang_type else 0 end,
                  case when v_remakes_dabord and t.est_podz and t.rang_type <= 1 then -t.vues_jour else 0 end,
                  t.created_at desc, t.contenu_id
         limit 1;
        if found then
          update bt_creneaux
             set file = 'juger', contenu_id = rx.contenu_id, label_id = rx.label_id, categorie = 'juger',
                 valeur = (select valeur from bt_val where contenu_id = rx.contenu_id and langue = rk.langue),
                 relache = 'part_juger'
           where compte_id = rk.compte_id and creneau = rs.creneau;
          update bt_stock set utilise = utilise + 1 where label_id = rx.label_id and langue = lower(rk.langue);
          insert into bt_hist (compte_id, contenu_id, famille_id, couverture, jour)
          select rk.compte_id, rx.contenu_id, rx.famille_id, c.couverture_empreinte, v_jour from contenus c where c.id = rx.contenu_id;
          v_tests_ng := v_tests_ng + 1;
          continue;
        end if;
      end if;

      select famille_id, label_id into v_famille, v_label from bt_val where contenu_id = v_choix and langue = rk.langue;$b$,

$a$'tests_places', v_tests,$a$,
$b$'tests_places', v_tests,
    -- 0992 (P101) : les tests placés à la place d'un non-gagnant (au-delà de la part), et par label.
    'tests_avant_non_gagnant', v_tests_ng,
    'tests_avant_non_gagnant_labels', (select coalesce(jsonb_object_agg(l.nom, z.n), '{}'::jsonb)
                                          from (select label_id, count(*) as n from bt_creneaux
                                                 where relache = 'part_juger' group by label_id) z
                                          join labels l on l.id = z.label_id),$b$
]);

-- La liste des posts prouvés à refaire (`npm run boite`) : les récents d'abord, puis par vues par jour.
create or replace function public.podz_posts_prouves_restants(p_pod text, p_limite integer default 100)
 returns table(tiktok_id text, compte text, url text, publie_le timestamp with time zone, vues bigint,
               partages bigint, enregistrements bigint, legende text)
 language sql
 stable security definer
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
   order by coalesce(m.publie_le >= now() - make_interval(days => cfg.recents), false) desc,
            -- 0992 (P102) : les vues par jour, de la publication au dernier relevé (au moins un jour).
            case when m.publie_le is null then 0
                 else m.vues / greatest(extract(epoch from coalesce(m.releve_le, now()) - m.publie_le) / 86400, 1)
            end desc,
            m.vues desc
   limit greatest(coalesce(p_limite, 100), 1);
$function$;
