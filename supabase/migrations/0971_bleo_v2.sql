-- 0971 : BLEO V2 (décidé par Max le 5/12). Spec : analyse/rapports/2026-12-05-bleo-v2.md.
--
-- Ce qui change (tout se règle dans reglages.bleo ; chaque clé retirée rend l'ancien comportement) :
--
-- (1) File à juger flexible (bleo_tirage, étape 3). Ordre : imports de moins de
--     file_juger.import_frais_jours (10) jours, puis contenus des podz (full tests, remakes),
--     puis imports plus anciens. La part à tester (part_max 0,30) se compte sur les créneaux
--     des langues de test (file_juger.part_sur_langues_test) : l'anglais ne teste pas, il ne
--     gonfle plus la part des autres langues. Ce qui n'est pas pris par un test va à la récolte.
-- (2) Langues de test d'après le stock de récolte (file_juger.langues_test) : pas de test dans
--     une langue où le label a 21 jours de récolte ou plus, sauf pour garder 2 langues de test
--     et tant que les autres langues ne couvrent pas la part à tester du label (le débit de test
--     ne baisse jamais) ; les tests d'abord là où le stock est court, au plus la moitié des
--     créneaux d'une langue, et tr, pl, nl en dernier (un 10 k trouvé là se transfère 2 à 4 fois
--     moins ailleurs).
-- (3) Verdict (bleo_nuit) : gagnant = 10 k, ou r >= 2 confirmé sur 2 passages
--     (verdict.r_passages_min) ; les labels 100 % podz gardent r >= 2 sur un passage.
--     Les familles et contenus devenus gagnants sur un seul r >= 2 (labels mixtes) sont
--     recalculés une fois ici (journal bleo_v2_journal).
-- (4) Boîte (bleo_boite, bleo_verifier_depot) : dans un label mixte, on ne décline que les
--     familles qui ont fait 10 k, et une génération 2 part d'une génération 1 qui a fait 10 k
--     (boite.dix_k_seulement). Les labels 100 % podz ne changent pas.
-- (5) Valeurs de départ (classes.depart) : podz 1,3 ; livré 2,3 ; import 2,0 ; accroche
--     gagnante 1,5.
-- (6) Fatigue : un gagnant qui a fait 10 k perd 20 % par passage au lieu de 40 %
--     (valeur.fatigue_post_10k 0,8), hors anglais (0,85, inchangé) et hors labels 100 % podz.
-- (7) Full tests des podz des labels mixtes : un quota par jour (bleo_quota_full_tests,
--     podz.quota_ft). 0 si les imports remplissent la part à tester (1 si le podz a fait un
--     10 k en test sur 21 jours, plancher_si_10k) ; sinon le manque, au plus 2 par jour ; 1 si
--     aucun passage de test n'a fait 10 k en 21 jours (20 passages au moins), 3 si 3 % ou plus. Le guichet refuse le full test de trop (code quota_full_tests)
--     et la jauge le dit au podz (part_full_test, full_tests_quota). Labels 100 % podz : la
--     jauge, au plus une livraison sur trois (podz.quota_ft.part_cent_max).
-- (8) Pas de hausse de rythme proposée par bleo_rythme_resultats (podz.rythme_resultats.
--     hausse_gelee) : les baisses restent.
-- (9) Archivage des 505 full tests en attente des 7 anciens podz (sauf ceux qui ont déjà un
--     passage à r >= 1) : etat_bleo passe à null (hors tests et hors récolte, verdict et statut
--     inchangés), journal bleo_v2_journal. Aucune déclinaison n'est archivée.
--
-- Retour arrière : voir la fin du fichier.

-- ---------------------------------------------------------------------------------------
-- Journal (archivage et recalcul des verdicts), pour revenir en arrière.
create table if not exists public.bleo_v2_journal (
  id bigserial primary key,
  objet text not null,               -- 'archive' | 'famille' | 'contenu'
  cible uuid not null,
  avant jsonb not null,
  apres jsonb not null,
  le timestamptz not null default now()
);
create index if not exists bleo_v2_journal_cible on public.bleo_v2_journal (objet, cible);
alter table public.bleo_v2_journal enable row level security;
drop policy if exists bleo_v2_journal_admin on public.bleo_v2_journal;
create policy bleo_v2_journal_admin on public.bleo_v2_journal for select using (public.is_admin());

-- ---------------------------------------------------------------------------------------
-- (5) (6) (1) (2) (3) (4) (7) (8) Réglages.
update public.reglages
   set valeur = jsonb_set(jsonb_set(jsonb_set(jsonb_set(jsonb_set(jsonb_set(jsonb_set(jsonb_set(jsonb_set(valeur,
         '{classes,depart}',
         coalesce(valeur->'classes'->'depart', '{}'::jsonb)
           || '{"podz": 1.3, "livre": 2.3, "import": 2.0, "accroche_gagnante": 1.5}'::jsonb),
         '{valeur,fatigue_post_10k}', '0.8'::jsonb),
         '{verdict,r_passages_min}', '2'::jsonb),
         '{file_juger,import_frais_jours}', '10'::jsonb),
         '{file_juger,part_sur_langues_test}', 'true'::jsonb),
         '{file_juger,langues_test}',
         '{"stock_max_jours": 21, "langues_min": 2, "part_langue_max": 0.5, "dernieres": ["tr", "pl", "nl"]}'::jsonb),
         '{boite,dix_k_seulement}', 'true'::jsonb),
         '{podz,quota_ft}',
         '{"plafond": 2, "plafond_bas": 1, "plafond_haut": 3, "taux_haut": 0.03, "fenetre_jours": 21,
           "passages_min": 20, "etalement_jours": 5, "plancher_si_10k": 1, "part_cent_max": 0.34,
           "par_jour_reference": {"originaux_smart_girl": 37, "originaux_alpha_male": 37, "originaux_rh": 11,
                                  "originaux_clean_study": 13, "originaux_beau_smart_girl": 9,
                                  "originaux_alpha_yellow": 9, "originaux_weird_alpha": 7,
                                  "originaux_adhd": 10, "originaux_art_histoire": 5}}'::jsonb),
         '{podz,rythme_resultats,hausse_gelee}', 'true'::jsonb)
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
      raise exception '0971 : % : bloc % trouvé % fois (attendu 1), rien n''est changé', p_fn, i, n;
    end if;
    d := replace(d, p_paires[2 * i - 1], p_paires[2 * i]);
  end loop;
  execute d;
end;
$function$;

-- ---------------------------------------------------------------------------------------
-- (3) (6) La nuit : verdict confirmé, fatigue des 10 k.
select pg_temp.bleo_patcher('public.bleo_nuit(boolean)'::regprocedure, array[
$a$  v_min_non_gagnant integer;
$a$,
$b$  v_min_non_gagnant integer;
  v_r_passages integer;
  v_fatigue_10k numeric;
  v_cent uuid[];
$b$,
$a$  v_min_non_gagnant := (reg->'verdict'->>'passages_min_non_gagnant')::int;
$a$,
$b$  v_min_non_gagnant := (reg->'verdict'->>'passages_min_non_gagnant')::int;
  -- 0971 : r >= seuil compte s'il est confirmé sur r_passages_min passages (10 k suffit
  -- toujours) ; les labels 100 % podz gardent un seul passage.
  v_r_passages := coalesce((reg->'verdict'->>'r_passages_min')::int, 1);
  v_fatigue_10k := (reg->'valeur'->>'fatigue_post_10k')::numeric;
  v_cent := array(select z.label_id from labels_100_podz z);
$b$,
$a$  with mes as (
    select c.famille_id, p.vues, p.r
      from passages p
      join contenus c on c.id = p.contenu_id
     where c.famille_id is not null
       and p.statut = 'publie' and not coalesce(p.est_rappel, false) and p.vues is not null
       and p.publie_at <= now() - v_maturite
  ),
  v as (
    select famille_id,
           bool_or(vues >= v_seuil_vues or coalesce(r, 0) >= v_seuil_r) as gagne,
           count(r) as n_r
      from mes group by famille_id
  )$a$,
$b$  with mes as (
    select c.famille_id, p.vues, p.r
      from passages p
      join contenus c on c.id = p.contenu_id
     where c.famille_id is not null
       and p.statut = 'publie' and not coalesce(p.est_rappel, false) and p.vues is not null
       and p.publie_at <= now() - v_maturite
  ),
  v as (
    select famille_id,
           (bool_or(vues >= v_seuil_vues)
            or count(*) filter (where r >= v_seuil_r)
               >= case when famille_id in (select bf.id from bleo_familles bf where bf.label_id = any(v_cent))
                       then 1 else v_r_passages end) as gagne,
           count(r) as n_r
      from mes group by famille_id
  )$b$,
$a$    select p.contenu_id,
           bool_or(p.vues >= v_seuil_vues or coalesce(p.r, 0) >= v_seuil_r) as gagne,
           count(p.r) as n_r$a$,
$b$    select p.contenu_id,
           (bool_or(p.vues >= v_seuil_vues)
            or count(*) filter (where p.r >= v_seuil_r)
               >= case when p.contenu_id in (select xl.contenu_id from contenu_labels xl where xl.label_id = any(v_cent))
                       then 1 else v_r_passages end) as gagne,
           count(p.r) as n_r$b$,
$a$  cand as (
    select c.id as contenu_id, l.langue, c.created_at, public.bleo_theme_famille(c.famille_id) as famille_id,
$a$,
$b$  -- 0971 : les contenus qui ont fait 10 k, et ceux des labels 100 % podz (pas de fatigue 10 k).
  dixk as (
    select distinct p.contenu_id
      from passages p
     where v_fatigue_10k is not null and p.vues >= v_seuil_vues and not coalesce(p.est_rappel, false)
  ),
  centc as (
    select xl.contenu_id from contenu_labels xl where xl.label_id = any(v_cent)
    union
    select c2.id from contenus c2 join podz_images_finies pf on pf.pod = c2.pod where c2.livre
  ),
  cand as (
    select c.id as contenu_id, l.langue, c.created_at, public.bleo_theme_famille(c.famille_id) as famille_id,
           (c.id in (select contenu_id from dixk) and c.id not in (select contenu_id from centc)) as dix_k,
$b$,
$a$    select cand.contenu_id, cand.langue, cand.defaut, cand.gagnant,
$a$,
$b$    select cand.contenu_id, cand.langue, cand.defaut, cand.gagnant, cand.dix_k,
$b$,
$a$         forme * power(coalesce(case when gagnant then (reg->'valeur'->'fatigue_post_gagnant_langues'->>langue)::numeric end,
                                v_fatigue_post), n_post)$a$,
$b$         forme * power(coalesce(case when gagnant then (reg->'valeur'->'fatigue_post_gagnant_langues'->>langue)::numeric end,
                                -- 0971 : un gagnant qui a fait 10 k se fatigue moins (hors labels 100 % podz).
                                case when gagnant and dix_k then v_fatigue_10k end,
                                v_fatigue_post), n_post)$b$
]);

-- ---------------------------------------------------------------------------------------
-- (1) (2) (6) Le tirage.
select pg_temp.bleo_patcher('public.bleo_tirage(date, text)'::regprocedure, array[
$a$  v_sans_test text[];
$a$,
$b$  v_sans_test text[];
  v_age_frais interval;
  v_part_langues_test boolean;
  v_fatigue_10k numeric;
  v_seuil_10k numeric;
  v_stock_max numeric;
  v_langues_min integer;
  v_part_langue numeric;
  v_dernieres text[];
$b$,
$a$  v_sans_test := coalesce(array(select lower(x) from jsonb_array_elements_text(reg->'file_juger'->'langues_sans_test') x), '{}');
$a$,
$b$  v_sans_test := coalesce(array(select lower(x) from jsonb_array_elements_text(reg->'file_juger'->'langues_sans_test') x), '{}');
  -- 0971 (V2) : imports frais d'abord, part à tester sur les langues de test, langues de test
  -- d'après le stock de récolte, fatigue des 10 k. Clé absente : comportement d'avant.
  v_age_frais := case when reg->'file_juger' ? 'import_frais_jours'
                      then make_interval(days => (reg->'file_juger'->>'import_frais_jours')::int) end;
  v_part_langues_test := coalesce((reg->'file_juger'->>'part_sur_langues_test')::boolean, false);
  v_fatigue_10k := (reg->'valeur'->>'fatigue_post_10k')::numeric;
  v_seuil_10k := coalesce((reg->'verdict'->>'vues')::numeric, 10000);
  v_stock_max := (reg->'file_juger'->'langues_test'->>'stock_max_jours')::numeric;
  v_langues_min := coalesce((reg->'file_juger'->'langues_test'->>'langues_min')::int, 2);
  v_part_langue := coalesce((reg->'file_juger'->'langues_test'->>'part_langue_max')::numeric, 1);
  v_dernieres := coalesce(array(select lower(x) from jsonb_array_elements_text(reg->'file_juger'->'langues_test'->'dernieres') x), '{}');
$b$,
$a$  create temp table bt_val on commit drop as
  -- 0642 : `famille_id` porte le THÈME (garde-fous, budget et fatigue au thème).
  select v.contenu_id, v.langue, v.valeur, v.n_post, coalesce(f.theme_id, c.famille_id) as famille_id, c.etat_bleo as etat,
$a$,
$b$  -- 0971 : les contenus qui ont fait 10 k (fatigue_post_10k), hors labels 100 % podz.
  create temp table bt_dixk on commit drop as
  select distinct p.contenu_id
    from passages p
   where v_fatigue_10k is not null and p.vues >= v_seuil_10k and not coalesce(p.est_rappel, false)
     and not exists (select 1 from bt_cent b where b.contenu_id = p.contenu_id);
  alter table bt_dixk add primary key (contenu_id);

  create temp table bt_val on commit drop as
  -- 0642 : `famille_id` porte le THÈME (garde-fous, budget et fatigue au thème).
  select v.contenu_id, v.langue, v.valeur, v.n_post, coalesce(f.theme_id, c.famille_id) as famille_id, c.etat_bleo as etat,
         exists (select 1 from bt_dixk d where d.contenu_id = c.id) as dix_k,
$b$,
$a$  create temp table bt_cap on commit drop as
  with libres as (select compte_id, count(*) as n from bt_creneaux where file is null group by compte_id)
  select bl.label_id,
         floor(v_part_max * sum(bl.poids * coalesce(lb.n, 0)))::int as capacite,$a$,
$b$  create temp table bt_cap on commit drop as
  with libres as (select sc.compte_id, count(*) as n,
                         -- 0971 : un compte d'une langue de test (pas dans langues_sans_test).
                         bool_and(lower(k.langue) <> all(v_sans_test)) as langue_test
                    from bt_creneaux sc join bt_comptes k on k.compte_id = sc.compte_id
                   where sc.file is null group by sc.compte_id)
  select bl.label_id,
         -- 0971 : la part à tester se compte sur les créneaux des langues de test (sinon,
         -- label sans langue de test, sur tous ses créneaux, comme avant).
         floor(v_part_max * case when v_part_langues_test
                                 then coalesce(nullif(sum(bl.poids * coalesce(lb.n, 0)) filter (where lb.langue_test), 0),
                                               sum(bl.poids * coalesce(lb.n, 0)))
                                 else sum(bl.poids * coalesce(lb.n, 0)) end)::int as capacite,$b$,
$a$  alter table bt_cap add primary key (label_id);
$a$,
$b$  alter table bt_cap add primary key (label_id);

  -- 0971 : stock de récolte par label et langue de test (gagnants jugés jamais postés dans la
  -- langue depuis fatigue_jours, en jours de créneaux libres du label dans la langue). Pas de
  -- test dans une langue à stock_max_jours ou plus, sauf pour garder langues_min langues ; les
  -- tests d'abord où le stock est court, les langues `dernieres` après ; au plus
  -- part_langue_max des créneaux du label dans la langue.
  create temp table bt_stock on commit drop as
  with cr as (
    select bl.label_id, lower(k.langue) as langue, sum(bl.poids * lb.n) as n
      from bt_labels bl
      join bt_comptes k on k.compte_id = bl.compte_id
      join (select compte_id, count(*) as n from bt_creneaux where file is null group by compte_id) lb
        on lb.compte_id = bl.compte_id
     where lower(k.langue) <> all(v_sans_test)
     group by 1, 2
  ),
  rec as (
    select v.label_id, lower(v.langue) as langue, count(*) as n
      from bt_val v
     where v.verdict = 'gagnant' and v.etat = 'juge' and v.n_post = 0 and v.valeur > 0
     group by 1, 2
  ),
  j as (
    select cr.label_id, cr.langue, cr.n as creneaux, coalesce(rec.n, 0) as recolte,
           round(coalesce(rec.n, 0) / nullif(cr.n, 0), 1) as jours
      from cr left join rec on rec.label_id = cr.label_id and rec.langue = cr.langue
  ),
  jr as (
    select j.*,
           row_number() over (partition by j.label_id order by (j.langue = any(v_dernieres)), j.jours, j.langue) as rang,
           greatest(1, ceil(v_part_langue * j.creneaux))::int as capacite
      from j
  )
  -- Une langue de test : stock court, ou parmi les langues_min premières, ou tant que les langues
  -- d'avant (dans l'ordre) ne couvrent pas la part à tester du label (bt_cap) : jamais moins de
  -- débit de test qu'avant, seulement mieux placé.
  select jr.label_id, jr.langue, jr.creneaux, jr.recolte, jr.jours, jr.rang,
         (v_stock_max is null or jr.jours < v_stock_max or jr.rang <= v_langues_min
          or coalesce(sum(jr.capacite) over (partition by jr.label_id order by jr.rang
                                             rows between unbounded preceding and 1 preceding), 0)
             < coalesce((select c.capacite from bt_cap c where c.label_id = jr.label_id), 0)) as test_ok,
         jr.capacite,
         0 as utilise
    from jr;
  alter table bt_stock add primary key (label_id, langue);
$b$,
$a$  create temp table bt_tests on commit drop as
  select c.id as contenu_id, coalesce(f.theme_id, f.id) as famille_id, c.created_at, c.couverture_empreinte as couverture,
$a$,
$b$  create temp table bt_tests on commit drop as
  select c.id as contenu_id, coalesce(f.theme_id, f.id) as famille_id, c.created_at, c.couverture_empreinte as couverture,
         (c.pod is not null) as est_podz,
$b$,
$a$  for rt in select * from bt_tests where besoin > 0
            order by (created_at >= now() - v_age_prio) desc, created_at desc, contenu_id loop$a$,
$b$  -- 0971 : imports frais, puis podz, puis imports plus anciens (sans import_frais_jours : comme avant).
  for rt in select * from bt_tests where besoin > 0
            order by case when v_age_frais is null then case when created_at >= now() - v_age_prio then 0 else 1 end
                          when not est_podz and created_at >= now() - v_age_frais then 0
                          when est_podz then 1
                          when created_at >= now() - v_age_prio then 2
                          else 3 end,
                     created_at desc, contenu_id loop$b$,
$a$         and not exists (select 1 from bt_creneaux s2 join bt_comptes k2 on k2.compte_id = s2.compte_id
                          where s2.contenu_id = rt.contenu_id and s2.file = 'juger' and k2.langue = kk.langue)
$a$,
$b$         and not exists (select 1 from bt_creneaux s2 join bt_comptes k2 on k2.compte_id = s2.compte_id
                          where s2.contenu_id = rt.contenu_id and s2.file = 'juger' and k2.langue = kk.langue)
         -- 0971 : une langue de test d'après le stock de récolte, dans la part de la langue.
         and (v_stock_max is null or lower(kk.langue) = any(v_sans_test) or exists (
               select 1 from bt_stock st
                where st.label_id = rt.label_id and st.langue = lower(kk.langue)
                  and st.test_ok and st.utilise < st.capacite))
$b$,
$a$       order by (coalesce(v.n_post, 0) > 0 or exists (
                   select 1 from bt_val v2 where v2.famille_id = rt.famille_id and v2.langue = kk.langue
                                            and v2.n_post > 0)),
                md5(v_jour::text || sc.compte_id::text || rt.contenu_id::text)$a$,
$b$       order by (coalesce(v.n_post, 0) > 0 or exists (
                   select 1 from bt_val v2 where v2.famille_id = rt.famille_id and v2.langue = kk.langue
                                            and v2.n_post > 0)),
                (select st.rang from bt_stock st where st.label_id = rt.label_id and st.langue = lower(kk.langue)),
                md5(v_jour::text || sc.compte_id::text || rt.contenu_id::text)$b$,
$a$      update bt_cap set utilise = utilise + 1 where label_id = rt.label_id;
$a$,
$b$      update bt_cap set utilise = utilise + 1 where label_id = rt.label_id;
      update bt_stock set utilise = utilise + 1 where label_id = rt.label_id and langue = lower(rp.langue);
$b$,
$a$                                           v_fatigue_post),
             n_post = bv.n_post + 1$a$,
$b$                                           -- 0971 : un gagnant qui a fait 10 k se fatigue moins.
                                           case when bv.verdict = 'gagnant' and bv.dix_k then v_fatigue_10k end,
                                           v_fatigue_post),
             n_post = bv.n_post + 1$b$,
$a$    'labels_file_juger', (select jsonb_object_agg(l.nom, jsonb_build_object('capacite', c.capacite, 'utilise', c.utilise))
                            from bt_cap c join labels l on l.id = c.label_id),
$a$,
$b$    'labels_file_juger', (select jsonb_object_agg(l.nom, jsonb_build_object('capacite', c.capacite, 'utilise', c.utilise))
                            from bt_cap c join labels l on l.id = c.label_id),
    -- 0971 : par label, les langues de test (stock de récolte en jours, test permis, tests placés).
    'langues_test', (select jsonb_object_agg(l.nom, z.j)
                       from (select st.label_id,
                                    jsonb_object_agg(st.langue, jsonb_build_object('jours', st.jours, 'ok', st.test_ok,
                                                                                    'tests', st.utilise, 'max', st.capacite)) as j
                               from bt_stock st group by st.label_id) z
                       join labels l on l.id = z.label_id),
$b$
]);

-- ---------------------------------------------------------------------------------------
-- (7) Le quota de full tests des podz des labels mixtes.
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
           coalesce((v->'verdict'->>'vues')::numeric, 10000) as vues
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
  )
  select pod, label_id, label, mixte, budget, imports_passages, ft_attente, round(besoin, 2),
         ft_passages, ft_10k, plafond,
         case when not actif or not mixte then null
              else least(plafond, greatest(plancher, ceil(besoin)))::int end,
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
              else 'il manque des imports : full tests au plafond' end
    from fin;
$function$;

-- ---------------------------------------------------------------------------------------
-- (4) La boîte : 10 k seulement dans les labels mixtes.
create or replace view public.bleo_boite as
 WITH reg AS (
         SELECT reglages.valeur
           FROM reglages
          WHERE reglages.cle = 'bleo'::text
        ), dixk_cfg AS (
         SELECT COALESCE(((reg.valeur -> 'boite'::text) ->> 'dix_k_seulement'::text)::boolean, false) AS actif,
            COALESCE(((reg.valeur -> 'verdict'::text) ->> 'vues'::text)::numeric, 10000::numeric) AS vues
           FROM reg
        ), cent AS (
         SELECT z.label_id
           FROM labels_100_podz z
        ), dixk AS (
         SELECT DISTINCT p.contenu_id,
            c.famille_id
           FROM passages p
             JOIN contenus c ON c.id = p.contenu_id
             CROSS JOIN dixk_cfg d
          WHERE d.actif AND p.vues >= d.vues AND NOT COALESCE(p.est_rappel, false)
        ), fam AS (
         SELECT f_1.id,
            f_1.label_id,
            f_1.accroche_norm,
            f_1.racine_contenu_id,
            f_1.verdict,
            f_1.verdict_le,
            f_1.close,
            f_1.close_le,
            f_1.created_at,
            COALESCE(f_1.theme_id, f_1.id) AS theme_id,
            (f_1.label_id IN ( SELECT cent.label_id
                   FROM cent)) AS cent
           FROM bleo_familles f_1
             JOIN labels l ON l.id = f_1.label_id
          WHERE f_1.verdict = 'gagnante'::text AND NOT f_1.close
            AND (NOT (( SELECT d.actif
                   FROM dixk_cfg d)) OR (f_1.label_id IN ( SELECT cent.label_id
                   FROM cent)) OR (f_1.id IN ( SELECT dixk.famille_id
                   FROM dixk)))
        ), enfants AS (
         SELECT z.parent,
            count(*) AS n
           FROM ( SELECT c.parent_bleo_id AS parent
                   FROM contenus c
                  WHERE c.parent_bleo_id IS NOT NULL AND c.statut <> 'rejete'::contenu_statut
                UNION ALL
                 SELECT pl.parent_contenu_id
                   FROM pod_livraisons pl
                  WHERE pl.parent_contenu_id IS NOT NULL AND pl.statut = 'a_valider'::text) z
          GROUP BY z.parent
        ), sept AS (
         SELECT bleo_theme_famille(c.famille_id) AS theme_id,
            cl.label_id
           FROM passages p
             JOIN contenus c ON c.id = p.contenu_id
             JOIN contenu_labels cl ON cl.contenu_id = p.contenu_id
          WHERE p.date_publication_prevue >= ((now() AT TIME ZONE 'Europe/Paris'::text)::date - 6) AND p.date_publication_prevue <= (now() AT TIME ZONE 'Europe/Paris'::text)::date AND NOT COALESCE(p.est_rappel, false)
        ), budget AS (
         SELECT fam.id AS famille_id,
            (( SELECT count(*) AS count
                   FROM sept s
                  WHERE s.theme_id = fam.theme_id))::numeric >= GREATEST(((reg.valeur -> 'garde_fous'::text) ->> 'budget_plancher'::text)::numeric, (((reg.valeur -> 'garde_fous'::text) ->> 'budget_famille'::text)::numeric) * (( SELECT count(*) AS count
                   FROM sept s
                  WHERE s.label_id = fam.label_id))::numeric) AS au_budget
           FROM fam,
            reg
        ), g1 AS (
         SELECT fam.label_id,
            fam.id AS famille_id,
            'g1'::text AS sorte,
            fam.racine_contenu_id AS parent_contenu_id,
            COALESCE(( SELECT e.n
                   FROM enfants e
                  WHERE e.parent = fam.racine_contenu_id), 0::bigint) AS faites,
            fam.verdict_le
           FROM fam
        ), g2 AS (
         SELECT fam.label_id,
            fam.id AS famille_id,
            'g2'::text AS sorte,
            c.id AS parent_contenu_id,
            COALESCE(( SELECT e.n
                   FROM enfants e
                  WHERE e.parent = c.id), 0::bigint) AS faites,
            fam.verdict_le
           FROM fam
             JOIN contenus c ON c.famille_id = fam.id AND c.generation = 1 AND c.statut = 'valide'::contenu_statut AND c.verdict = 'gagnant'::text
          WHERE NOT (( SELECT d.actif
                   FROM dixk_cfg d)) OR fam.cent OR (c.id IN ( SELECT dixk.contenu_id
                   FROM dixk))
        ), tout AS (
         SELECT g1.label_id,
            g1.famille_id,
            g1.sorte,
            g1.parent_contenu_id,
            g1.faites,
            g1.verdict_le
           FROM g1
        UNION ALL
         SELECT g2.label_id,
            g2.famille_id,
            g2.sorte,
            g2.parent_contenu_id,
            g2.faites,
            g2.verdict_le
           FROM g2
          WHERE (( SELECT ((reg.valeur -> 'boite'::text) ->> 'generation_max'::text)::integer AS int4
                   FROM reg)) >= 2
        ), ouvertes AS (
         SELECT t.label_id,
            t.famille_id,
            t.sorte,
            t.parent_contenu_id,
            t.faites,
            t.verdict_le,
            b.au_budget,
            fam.theme_id,
            (( SELECT count(*) AS count
                   FROM contenus c2
                  WHERE c2.famille_id = t.famille_id AND c2.generation > 0)) = 0 AS jamais_declinee
           FROM tout t
             JOIN budget b ON b.famille_id = t.famille_id
             JOIN fam ON fam.id = t.famille_id
          WHERE t.faites < (( SELECT ((reg.valeur -> 'boite'::text) ->> 'declinaisons_par_parent'::text)::integer AS int4
                   FROM reg))
        ), une AS (
         SELECT o.label_id,
            o.famille_id,
            o.sorte,
            o.parent_contenu_id,
            o.faites,
            o.verdict_le,
            o.au_budget,
            o.theme_id,
            o.jamais_declinee,
            row_number() OVER (PARTITION BY o.theme_id ORDER BY (o.sorte = 'g2'::text) DESC, o.faites, o.verdict_le DESC NULLS LAST, o.parent_contenu_id) AS k
           FROM ouvertes o
        )
 SELECT u.label_id,
    u.famille_id,
    COALESCE(f.accroche_norm, pc.titre) AS accroche,
    u.sorte,
    u.parent_contenu_id,
    u.faites,
    u.verdict_le,
    u.au_budget,
    row_number() OVER (PARTITION BY u.label_id ORDER BY u.au_budget, (u.sorte = 'g2'::text) DESC, u.jamais_declinee DESC, u.verdict_le DESC NULLS LAST, u.parent_contenu_id) AS rang,
        CASE u.sorte
            WHEN 'g1'::text THEN 'identique'::text
            ELSE 'reformulee'::text
        END AS accroche_attendue
   FROM une u
     JOIN bleo_familles f ON f.id = u.famille_id
     LEFT JOIN contenus pc ON pc.id = u.parent_contenu_id
  WHERE u.k = 1;

-- ---------------------------------------------------------------------------------------
-- (7) La jauge : le quota V2 pour les podz des labels mixtes, au plus 1/3 pour les 100 % podz.
create or replace view public.bleo_jauge as
 WITH reg AS (
         SELECT reglages.valeur
           FROM reglages
          WHERE reglages.cle = 'bleo'::text
        ), boite AS (
         SELECT bleo_boite.label_id,
            count(DISTINCT bleo_boite.famille_id) AS n
           FROM bleo_boite
          GROUP BY bleo_boite.label_id
        ), livr AS (
         SELECT pod_livraisons.pod,
            count(*)::numeric / 7.0 AS par_jour
           FROM pod_livraisons
          WHERE (pod_livraisons.type = ANY (ARRAY['original'::text, 'nouveau'::text])) AND pod_livraisons.created_at >= (now() - '7 days'::interval)
          GROUP BY pod_livraisons.pod
        ), j AS (
         SELECT p.label_id,
            p.slug AS pod,
            COALESCE(b.n, 0::bigint) AS familles_en_boite,
            round(COALESCE(l.par_jour, 0::numeric), 2) AS par_jour,
                CASE
                    WHEN COALESCE(l.par_jour, 0::numeric) > 0::numeric THEN round(COALESCE(b.n, 0::bigint)::numeric / (l.par_jour * 7::numeric / 3::numeric), 1)
                    ELSE NULL::numeric
                END AS semaines
           FROM pods p
             JOIN labels lab ON lab.id = p.label_id
             LEFT JOIN boite b ON b.label_id = p.label_id
             LEFT JOIN livr l ON l.pod = p.slug
          WHERE p.actif
        ), q AS (
         SELECT q0.pod,
            q0.quota,
            q0.raison
           FROM bleo_quota_full_tests() q0
        ), cent AS (
         SELECT z.label_id
           FROM labels_100_podz z
        )
 SELECT j.label_id,
    j.pod,
    j.familles_en_boite,
    j.par_jour,
    j.semaines,
        CASE
            WHEN q.quota IS NOT NULL THEN LEAST(1::numeric, q.quota::numeric / GREATEST(((((reg.valeur -> 'podz'::text) -> 'quota_ft'::text) -> 'par_jour_reference'::text) ->> j.pod)::numeric, j.par_jour, q.quota::numeric, 1::numeric))
            WHEN j.semaines IS NULL THEN NULL::numeric
            ELSE LEAST(
            CASE
                WHEN j.semaines > ((((reg.valeur -> 'jauge'::text) -> 'seuils_semaines'::text) ->> 0)::numeric) THEN (((reg.valeur -> 'jauge'::text) -> 'parts'::text) ->> 0)::numeric
                WHEN j.semaines >= ((((reg.valeur -> 'jauge'::text) -> 'seuils_semaines'::text) ->> 1)::numeric) THEN (((reg.valeur -> 'jauge'::text) -> 'parts'::text) ->> 1)::numeric
                WHEN j.semaines >= ((((reg.valeur -> 'jauge'::text) -> 'seuils_semaines'::text) ->> 2)::numeric) THEN (((reg.valeur -> 'jauge'::text) -> 'parts'::text) ->> 2)::numeric
                ELSE (((reg.valeur -> 'jauge'::text) -> 'parts'::text) ->> 3)::numeric
            END,
            CASE
                WHEN (j.label_id IN ( SELECT cent.label_id
                   FROM cent)) THEN COALESCE((((reg.valeur -> 'podz'::text) -> 'quota_ft'::text) ->> 'part_cent_max'::text)::numeric, 1::numeric)
                ELSE 1::numeric
            END)
        END AS part_full_test,
    q.quota AS full_tests_quota,
    q.raison AS quota_raison
   FROM j
     CROSS JOIN reg
     LEFT JOIN q ON q.pod = j.pod;

alter table public.bleo_jauge_jours add column if not exists full_tests_quota integer;
alter table public.bleo_jauge_jours add column if not exists quota_raison text;

select pg_temp.bleo_patcher('public.bleo_jauge_photo(boolean)'::regprocedure, array[
$a$  insert into bleo_jauge_jours (jour, pod, label_id, familles_en_boite, par_jour, semaines, part_full_test, pris_le)
  select v_jour, j.pod, j.label_id, j.familles_en_boite, j.par_jour, j.semaines, j.part_full_test, now()
    from bleo_jauge j$a$,
$b$  insert into bleo_jauge_jours (jour, pod, label_id, familles_en_boite, par_jour, semaines, part_full_test, pris_le,
                                full_tests_quota, quota_raison)
  select v_jour, j.pod, j.label_id, j.familles_en_boite, j.par_jour, j.semaines, j.part_full_test, now(),
         j.full_tests_quota, j.quota_raison
    from bleo_jauge j$b$,
$a$         part_full_test = excluded.part_full_test,
$a$,
$b$         part_full_test = excluded.part_full_test,
         full_tests_quota = excluded.full_tests_quota,
         quota_raison = excluded.quota_raison,
$b$
]);

-- ---------------------------------------------------------------------------------------
-- (4) (7) Le guichet : quota de full tests du jour, déclinaisons des 10 k (labels mixtes).
select pg_temp.bleo_patcher('public.bleo_verifier_depot(uuid, text, uuid, text, uuid)'::regprocedure, array[
$a$  v_theme record;
$a$,
$b$  v_theme record;
  v_q_quota integer;
  v_q_n integer;
  v_q_faits integer;
  v_dixk boolean;
  v_cent boolean;
$b$,
$a$    return jsonb_build_object('ok', true, 'type_bleo', 'full_test', 'generation', 0);
$a$,
$b$    -- 0971 : full tests du jour plafonnés pour les podz des labels mixtes (bleo_quota_full_tests).
    select coalesce(sum(q.quota), 0)::int, count(*) into v_q_quota, v_q_n
      from public.bleo_quota_full_tests() q
     where q.label_id = p_label_id and q.quota is not null;
    if v_q_n > 0 then
      select count(*) into v_q_faits
        from pod_livraisons pl
        join pods po on po.slug = pl.pod
       where po.label_id = p_label_id and pl.type_bleo = 'full_test'
         and pl.depose_le >= ((now() at time zone 'Europe/Paris')::date)::timestamp at time zone 'Europe/Paris'
         and pl.id is distinct from p_livraison
         and pl.statut <> 'rejetee';
      if v_q_faits >= v_q_quota then
        return jsonb_build_object('ok', false, 'code', 'quota_full_tests',
          'message', format('quota de full tests du jour atteint (%s sur %s) : les imports remplissent la file à juger ou la qualité des derniers full tests est basse ; déposer des déclinaisons de la boîte, ou attendre demain',
                            v_q_faits, v_q_quota));
      end if;
    end if;
    return jsonb_build_object('ok', true, 'type_bleo', 'full_test', 'generation', 0);
$b$,
$a$  if v_fam.close then
$a$,
$b$  -- 0971 : dans un label mixte, on ne décline que les familles qui ont fait 10 k (boite.dix_k_seulement).
  v_cent := exists (select 1 from labels_100_podz z where z.label_id = p_label_id);
  if coalesce((reg->'boite'->>'dix_k_seulement')::boolean, false) and not v_cent then
    v_dixk := exists (select 1 from passages p join contenus c on c.id = p.contenu_id
                       where c.famille_id = v_fam.id and not coalesce(p.est_rappel, false)
                         and p.vues >= coalesce((reg->'verdict'->>'vues')::numeric, 10000));
    if not v_dixk then
      return jsonb_build_object('ok', false, 'code', 'famille_sans_10k',
        'message', 'cette famille n''a jamais fait 10 k : on ne décline que les familles à 10 k de la boîte',
        'famille_id', v_fam.id);
    end if;
  end if;
  if v_fam.close then
$b$,
$a$  if v_gen >= 2 and v_parent.verdict is distinct from 'gagnant' then
$a$,
$b$  if v_gen >= 2 and coalesce((reg->'boite'->>'dix_k_seulement')::boolean, false) and not v_cent
     and not exists (select 1 from passages p where p.contenu_id = v_parent.id and not coalesce(p.est_rappel, false)
                        and p.vues >= coalesce((reg->'verdict'->>'vues')::numeric, 10000)) then
    return jsonb_build_object('ok', false, 'code', 'parent_sans_10k',
      'message', 'une génération 2 part d''une génération 1 qui a fait 10 k ; celle-ci non',
      'famille_id', v_fam.id);
  end if;
  if v_gen >= 2 and v_parent.verdict is distinct from 'gagnant' then
$b$
]);

-- ---------------------------------------------------------------------------------------
-- (8) Pas de hausse de rythme proposée (les baisses restent).
select pg_temp.bleo_patcher('public.bleo_rythme_resultats()'::regprocedure, array[
$a$           coalesce((r.valeur->'podz'->'rythme_resultats'->>'file_pleine')::numeric, 0.9) as file_pleine
$a$,
$b$           coalesce((r.valeur->'podz'->'rythme_resultats'->>'file_pleine')::numeric, 0.9) as file_pleine,
           -- 0971 : hausse gelée (BLEO V2 : peu de full tests, mieux faits).
           coalesce((r.valeur->'podz'->'rythme_resultats'->>'hausse_gelee')::boolean, false) as hausse_gelee
$b$,
$a$           when remplissage >= file_pleine then 0
           when t >= haut * tf then 2
           when t >= tf then 1
           else 0
         end,$a$,
$b$           when remplissage >= file_pleine then 0
           when hausse_gelee then 0
           when t >= haut * tf then 2
           when t >= tf then 1
           else 0
         end,$b$,
$a$           when remplissage >= file_pleine then 'file à juger du label pleine : monter ne servirait à rien'
$a$,
$b$           when remplissage >= file_pleine then 'file à juger du label pleine : monter ne servirait à rien'
           when hausse_gelee then 'hausse gelée (BLEO V2) : peu de full tests, mieux faits'
$b$
]);

-- ---------------------------------------------------------------------------------------
-- (9) Archivage des full tests en attente des 7 anciens podz (analyse/requetes/20_archives_proposees.sql).
with cibles as (
  select c.id, c.etat_bleo
    from contenus c
   where c.type_bleo = 'full_test' and c.etat_bleo = 'a_juger' and c.verdict = 'en_attente' and c.statut = 'valide'
     and c.pod in ('originaux_smart_girl', 'originaux_beau_smart_girl', 'originaux_weird_alpha', 'originaux_alpha_male',
                   'originaux_alpha_yellow', 'originaux_rh', 'originaux_clean_study')
     and not exists (select 1 from passages p
                      where p.contenu_id = c.id and not coalesce(p.est_rappel, false) and p.r >= 1)
),
journal as (
  insert into public.bleo_v2_journal (objet, cible, avant, apres)
  select 'archive', id, jsonb_build_object('etat_bleo', etat_bleo), jsonb_build_object('etat_bleo', null)
    from cibles
  returning cible
)
update contenus c set etat_bleo = null
  from journal j where j.cible = c.id;

-- ---------------------------------------------------------------------------------------
-- (3) Recalcul une fois des verdicts gagnants des labels mixtes : 10 k, ou r >= 2 sur 2 passages.
-- Même règle que bleo_nuit : passages publiés, mûrs (mesure.maturite_heures), hors rappels.
with reg as (select valeur as rv from reglages where cle = 'bleo'),
mes as (
  select c.famille_id, p.vues, p.r
    from passages p
    join contenus c on c.id = p.contenu_id
   cross join reg
   where c.famille_id is not null
     and p.statut = 'publie' and not coalesce(p.est_rappel, false) and p.vues is not null
     and p.publie_at <= now() - make_interval(hours => (reg.rv->'mesure'->>'maturite_heures')::int)
),
v as (
  select famille_id,
         bool_or(vues >= (select (rv->'verdict'->>'vues')::numeric from reg))
           or count(*) filter (where r >= (select (rv->'verdict'->>'r')::numeric from reg))
              >= (select (rv->'verdict'->>'r_passages_min')::int from reg) as gagne,
         count(r) as n_r
    from mes group by famille_id
),
cibles as (
  select f.id, f.verdict, f.verdict_le,
         case when v.n_r >= (select (rv->'verdict'->>'passages_min_non_gagnant')::int from reg)
              then 'non_gagnante' else 'en_attente' end as nouveau
    from bleo_familles f
    join v on v.famille_id = f.id
   where f.verdict = 'gagnante' and not v.gagne
     and f.label_id not in (select z.label_id from labels_100_podz z)
),
journal as (
  insert into public.bleo_v2_journal (objet, cible, avant, apres)
  select 'famille', id, jsonb_build_object('verdict', verdict, 'verdict_le', verdict_le),
         jsonb_build_object('verdict', nouveau)
    from cibles
  returning cible, (apres->>'verdict') as nouveau
)
update bleo_familles f set verdict = j.nouveau
  from journal j where j.cible = f.id;

with reg as (select valeur as rv from reglages where cle = 'bleo'),
mes as (
  select p.contenu_id,
         bool_or(p.vues >= (select (rv->'verdict'->>'vues')::numeric from reg))
           or count(*) filter (where p.r >= (select (rv->'verdict'->>'r')::numeric from reg))
              >= (select (rv->'verdict'->>'r_passages_min')::int from reg) as gagne,
         count(p.r) as n_r
    from passages p
   cross join reg
   where p.statut = 'publie' and not coalesce(p.est_rappel, false) and p.vues is not null
     and p.publie_at <= now() - make_interval(hours => (reg.rv->'mesure'->>'maturite_heures')::int)
   group by p.contenu_id
),
cibles as (
  select c.id, c.verdict,
         case when mes.n_r >= (select (rv->'verdict'->>'passages_min_non_gagnant')::int from reg)
              then 'non_gagnant' else 'en_attente' end as nouveau
    from contenus c
    join mes on mes.contenu_id = c.id
   where c.verdict = 'gagnant' and c.famille_id is not null and not mes.gagne
     and not exists (select 1 from contenu_labels xl join labels_100_podz z on z.label_id = xl.label_id
                      where xl.contenu_id = c.id)
),
journal as (
  insert into public.bleo_v2_journal (objet, cible, avant, apres)
  select 'contenu', id, jsonb_build_object('verdict', verdict), jsonb_build_object('verdict', nouveau)
    from cibles
  returning cible, (apres->>'verdict') as nouveau
)
update contenus c set verdict = j.nouveau
  from journal j where j.cible = c.id;

-- ---------------------------------------------------------------------------------------
-- Retour arrière :
--   * réglages : retirer valeur.fatigue_post_10k, verdict.r_passages_min, file_juger.import_frais_jours,
--     file_juger.part_sur_langues_test, file_juger.langues_test, boite.dix_k_seulement, podz.quota_ft,
--     podz.rythme_resultats.hausse_gelee, et remettre classes.depart (podz 2.7, livre 4.0, import 2.0,
--     accroche_gagnante 2.0) : le code retombe sur le comportement d'avant 0971.
--   * archives : update contenus c set etat_bleo = j.avant->>'etat_bleo' from bleo_v2_journal j
--     where j.objet = 'archive' and j.cible = c.id;
--   * verdicts : update bleo_familles f set verdict = j.avant->>'verdict' from bleo_v2_journal j
--     where j.objet = 'famille' and j.cible = f.id; (de même pour 'contenu' sur contenus.verdict).
