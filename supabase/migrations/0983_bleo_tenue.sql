-- 0983 : la tenue des labels (carte « Tenue des labels » de /admin/bleo/tableau).
--
-- Spec : analyse/rapports/2026-12-06-v2-labels-anciens.md §8 (piste P95), go de Max le 6/12.
-- Décision de Max : RIEN NE SE FAIT SEUL. La règle calcule et affiche ; chaque action est une
-- RPC que l'admin déclenche d'un bouton. Aucun sujet d'éclaireur n'est créé.
--
-- Chaque jour, après le tirage de 14 h, pour chaque label mixte ou d'import (pas les 100 % podz) :
--   * R3, R7, R14, R21 : part des créneaux hors anglais du plan que le stock de 10 k jamais postés
--     dans leur langue pourrait encore remplir dans 3, 7, 14, 21 jours si chaque créneau en prenait
--     un. Par langue : stock + nouveaux 10 k créés par jour × d − créneaux par jour × d > 0.
--     Nouveaux 10 k : contenus du label dont le premier passage à 10 k date de 3 à 17 jours, ÷ 14,
--     sans ceux trouvés en test d'import (les imports sont comptés dans T et F). C'est le cas le plus
--     dur : le tirage ne pose un 10 k neuf que sur environ un créneau sur quatre.
--   * T : jours de tests en stock = (imports testables + contenus de podz en attente) × 2 ÷ place
--     pour tester par jour, plafonné aux jours avant que la moitié des imports testables passe la
--     limite d'âge.
--   * F : imports valides par semaine (moyenne sur 14 jours) ÷ besoin (place pour tester × 7 ÷ 2).
--   * État : vert si R14 >= 50 %, ou F >= 50 % avec au moins un import en 7 jours, ou T >= 14 ;
--     rouge si R7 < 25 % et T < 3 et aucun import valide en 7 jours ; orange sinon.
--     Seuils dans reglages.bleo.tenue.seuils.
--
-- Les boutons (admin) :
--   * bleo_tenue_vieux_imports(label, ouvrir) : passe la limite d'âge des imports à tester du label
--     à reglages.bleo.tenue.vieux_imports_jours (60) ; « fermer » rend la valeur d'avant. Seuls les
--     labels ouverts par ce bouton se referment ici (history et psychologiefaits gardent leurs 60).
--   * bleo_plan_b_lancer(label, secours) : après N jours rouges de suite (tenue.jours_rouges_plan_b,
--     7), le label de secours choisi par l'admin est AJOUTÉ à la moitié des comptes actifs du label,
--     tirée au hasard ; l'autre moitié sert de témoin. Le secours doit servir une application du
--     label. Aucun secours n'est imposé : tenue.secours n'est qu'une proposition affichée. Un seul plan B
--     en cours par label, jamais sur un label de moins de 21 jours.
--   * bleo_plan_b_clore(plan, décision) : garder, étendre aux témoins, retirer le secours, ou
--     déplacer tous les comptes du plan vers le secours. Décision de l'admin, quand il veut.
-- Chaque geste est noté dans bleo_tenue_journal (et comptes_deplacements pour les labels posés).

-- 1. Réglages (ajoutés seulement s'ils manquent).
update public.reglages
   set valeur = jsonb_set(valeur, '{tenue}', jsonb_build_object(
         'seuils', jsonb_build_object('r14_vert', 0.5, 'f_vert', 0.5, 't_vert', 14, 'r7_rouge', 0.25, 't_rouge', 3),
         'jours_rouges_plan_b', 7,
         'duree_plan_b_jours', 14,
         'vieux_imports_jours', 60,
         'vieux_imports_ouverts', '{}'::jsonb,
         -- Propositions affichées sur la page ; l'admin choisit le secours au lancement.
         -- Pas de proposition pour rh (décision de Max, 6/12).
         'secours', jsonb_build_object('clean-study', 'smart-girl', 'psych-art', 'alpha-male', 'become-sophia', 'alpha-male')))
 where cle = 'bleo' and not (valeur ? 'tenue');

-- 2. Tables.
create table if not exists public.bleo_tenue_jours (
  jour date not null,
  label_id uuid not null references public.labels(id) on delete cascade,
  run_id uuid references public.bleo_runs(id) on delete set null,
  etat text not null check (etat in ('vert', 'orange', 'rouge')),
  creneaux integer not null,
  tests integer not null default 0,
  g10k integer not null default 0,
  gsans integer not null default 0,
  perdants integer not null default 0,
  r3 numeric, r7 numeric, r14 numeric, r21 numeric,
  nouveaux_10k_sem numeric,
  t_jours numeric,
  f numeric,
  imports_testables integer not null default 0,
  podz_testables integer not null default 0,
  imports_vieux integer not null default 0,
  imp7 integer not null default 0,
  imp14 integer not null default 0,
  dernier_import date,
  capacite_test integer,
  besoin_sem integer,
  age_max_import integer,
  calcule_le timestamptz not null default now(),
  primary key (jour, label_id)
);
create index if not exists bleo_tenue_jours_label_idx on public.bleo_tenue_jours (label_id, jour desc);
comment on table public.bleo_tenue_jours is
  'Tenue des labels (0983), une ligne par label et par jour de plan : R (récolte), T (tests), F (flux d''imports), état. Remplie par bleo_tenue_calculer après le tirage.';

create table if not exists public.bleo_plans_b (
  id uuid primary key default gen_random_uuid(),
  label_id uuid not null references public.labels(id),
  secours_label_id uuid not null references public.labels(id),
  comptes_avec uuid[] not null,
  comptes_temoins uuid[] not null,
  deplacements bigint[] not null default '{}',
  debut date not null,
  fin_prevue date not null,
  statut text not null default 'en_cours' check (statut in ('en_cours', 'garde', 'etendu', 'retire', 'deplace')),
  note text,
  lance_par uuid,
  lance_le timestamptz not null default now(),
  clos_par uuid,
  clos_le timestamptz
);
create unique index if not exists bleo_plans_b_un_en_cours on public.bleo_plans_b (label_id) where statut = 'en_cours';
comment on table public.bleo_plans_b is
  'Plans B de la tenue des labels (0983) : un label de secours ajouté à la moitié des comptes d''un label rouge, l''autre moitié en témoin. Lancés et clos par l''admin.';

create table if not exists public.bleo_tenue_journal (
  id bigint generated always as identity primary key,
  le timestamptz not null default now(),
  par uuid,
  action text not null,
  label_id uuid references public.labels(id) on delete set null,
  details jsonb not null default '{}'::jsonb
);
comment on table public.bleo_tenue_journal is 'Les gestes de la tenue des labels (0983) : vieux imports ouverts ou fermés, plans B lancés ou clos.';

alter table public.bleo_tenue_jours enable row level security;
alter table public.bleo_plans_b enable row level security;
alter table public.bleo_tenue_journal enable row level security;
drop policy if exists bleo_tenue_jours_admin on public.bleo_tenue_jours;
create policy bleo_tenue_jours_admin on public.bleo_tenue_jours for select to authenticated using (public.is_admin());
drop policy if exists bleo_plans_b_admin on public.bleo_plans_b;
create policy bleo_plans_b_admin on public.bleo_plans_b for select to authenticated using (public.is_admin());
drop policy if exists bleo_tenue_journal_admin on public.bleo_tenue_journal;
create policy bleo_tenue_journal_admin on public.bleo_tenue_journal for select to authenticated using (public.is_admin());

-- 3. Le calcul du jour.
create or replace function public.bleo_tenue_calculer(p_run uuid default null)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_run public.bleo_runs;
  reg jsonb;
  s jsonb;
  v_seuil numeric;
  v_vieux integer;
  v_r14_vert numeric;
  v_f_vert numeric;
  v_t_vert numeric;
  v_r7_rouge numeric;
  v_t_rouge numeric;
  v_n integer;
begin
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'bleo_tenue_calculer : réservé aux admins' using errcode = '42501';
  end if;

  if p_run is not null then
    select * into v_run from bleo_runs where id = p_run;
  else
    select * into v_run from bleo_runs
     where fini_le is not null and erreur is null
     order by demarre_le desc limit 1;
  end if;
  if v_run.id is null then
    return jsonb_build_object('ignore', 'aucun plan');
  end if;

  select valeur into reg from reglages where cle = 'bleo';
  s := coalesce(reg->'tenue'->'seuils', '{}'::jsonb);
  v_seuil := coalesce((reg->'verdict'->>'vues')::numeric, 10000);
  v_vieux := coalesce((reg->'tenue'->>'vieux_imports_jours')::int, 60);
  v_r14_vert := coalesce((s->>'r14_vert')::numeric, 0.5);
  v_f_vert := coalesce((s->>'f_vert')::numeric, 0.5);
  v_t_vert := coalesce((s->>'t_vert')::numeric, 14);
  v_r7_rouge := coalesce((s->>'r7_rouge')::numeric, 0.25);
  v_t_rouge := coalesce((s->>'t_rouge')::numeric, 3);

  insert into bleo_tenue_jours as b (
    jour, label_id, run_id, etat, creneaux, tests, g10k, gsans, perdants, r3, r7, r14, r21,
    nouveaux_10k_sem, t_jours, f, imports_testables, podz_testables, imports_vieux, imp7, imp14,
    dernier_import, capacite_test, besoin_sem, age_max_import, calcule_le)
  with cent as (select label_id from labels_100_podz),
  dixk as (select distinct contenu_id from passages where vues >= v_seuil),
  lab_de as (select c.id contenu_id,
                    (select min(cl.label_id::text)::uuid from contenu_labels cl where cl.contenu_id = c.id) label_id
               from contenus c),
  am as (select l.id label_id,
                coalesce((reg->'file_juger'->'age_max_import_jours_labels'->>l.slug)::int,
                         (reg->'file_juger'->>'age_max_import_jours')::int, 30) age
           from labels l),
  plan as (select o.label_id, count(*)::int n,
             count(*) filter (where o.categorie = 'juger')::int tests,
             count(*) filter (where o.categorie in ('recolte', 'gagnant_servi')
                                and o.contenu_id in (select contenu_id from dixk))::int g10k,
             count(*) filter (where o.categorie in ('recolte', 'gagnant_servi')
                                and o.contenu_id not in (select contenu_id from dixk))::int gsans,
             count(*) filter (where o.categorie like 'non_gagnant%')::int perdants
             from bleo_ombre_passages o
            where o.run_id = v_run.id and o.label_id not in (select label_id from cent)
            group by 1),
  cr as (select o.label_id, lower(o.langue) langue, count(*) n
           from bleo_ombre_passages o
          where o.run_id = v_run.id and lower(o.langue) <> 'en' and o.label_id not in (select label_id from cent)
          group by 1, 2),
  val as (select ld.label_id, lower(v.langue) langue, count(*) filter (where c.id in (select contenu_id from dixk)) n10
            from bleo_valeurs v join contenus c on c.id = v.contenu_id join lab_de ld on ld.contenu_id = c.id
            left join bleo_familles f on f.id = c.famille_id
           where c.statut = 'valide' and c.etat_bleo = 'juge' and v.n_post = 0 and v.valeur > 0
             and (case when coalesce(c.verdict, 'en_attente') = 'en_attente' and f.verdict = 'gagnante' then 'gagnant'
                       else coalesce(c.verdict, 'en_attente') end) = 'gagnant'
           group by 1, 2),
  imp as (select ld.label_id,
            count(*) filter (where c.created_at >= now() - interval '7 days')::int v7,
            count(*) filter (where c.created_at >= now() - interval '14 days')::int v14,
            max(c.created_at)::date dernier
            from contenus c join lab_de ld on ld.contenu_id = c.id
           where c.pod is null and c.creation_mode = 'import' and c.statut = 'valide'
             and c.created_at >= now() - interval '90 days'
           group by 1),
  premier10k as (select distinct on (p.contenu_id) p.contenu_id, p.publie_at, p.file_bleo
                   from passages p
                  where p.statut = 'publie' and p.vues >= v_seuil
                  order by p.contenu_id, p.publie_at),
  cre as (select ld.label_id, count(*) / 14.0 c
            from premier10k pr join contenus c on c.id = pr.contenu_id join lab_de ld on ld.contenu_id = c.id
           where pr.publie_at >= now() - interval '17 days' and pr.publie_at < now() - interval '3 days'
             and (coalesce(pr.file_bleo, '') <> 'juger' or c.pod is not null)
           group by 1),
  r as (select cr.label_id,
          (sum(cr.n) filter (where coalesce(val.n10, 0) + (coalesce(cre.c, 0) - cr.n) * 3  > 0))::numeric / sum(cr.n) r3,
          (sum(cr.n) filter (where coalesce(val.n10, 0) + (coalesce(cre.c, 0) - cr.n) * 7  > 0))::numeric / sum(cr.n) r7,
          (sum(cr.n) filter (where coalesce(val.n10, 0) + (coalesce(cre.c, 0) - cr.n) * 14 > 0))::numeric / sum(cr.n) r14,
          (sum(cr.n) filter (where coalesce(val.n10, 0) + (coalesce(cre.c, 0) - cr.n) * 21 > 0))::numeric / sum(cr.n) r21
          from cr left join val using (label_id, langue) left join cre on cre.label_id = cr.label_id
         group by 1),
  tst as (select ld.label_id,
            count(*) filter (where c.pod is null and c.created_at >= now() - make_interval(days => am.age))::int imp,
            count(*) filter (where c.pod is not null)::int podz,
            count(*) filter (where c.pod is null and c.created_at < now() - make_interval(days => am.age)
                               and c.created_at >= now() - make_interval(days => v_vieux))::int imp_vieux,
            percentile_cont(0.5) within group (order by extract(epoch from now() - c.created_at) / 86400)
              filter (where c.pod is null and c.created_at >= now() - make_interval(days => am.age)) age_median
            from contenus c join lab_de ld on ld.contenu_id = c.id join am on am.label_id = ld.label_id
            left join bleo_familles f on f.id = c.famille_id
           where c.statut = 'valide' and c.import_statut = 'done' and c.etat_bleo = 'a_juger'
             and (f.racine_contenu_id = c.id or c.accroche_norm is distinct from f.accroche_norm)
             and (c.pod is not null or c.created_at >= now() - make_interval(days => greatest(am.age, v_vieux)))
             and (select count(*) from passages p
                   where p.contenu_id = c.id and not coalesce(p.est_rappel, false)
                     and p.statut in ('assigne', 'valide_par_poster', 'publie')) < 2
           group by 1),
  m as (select plan.*, l.nom,
          coalesce(r.r3, 0) r3, coalesce(r.r7, 0) r7, coalesce(r.r14, 0) r14, coalesce(r.r21, 0) r21,
          coalesce(cre.c, 0) * 7 n10k_sem,
          (v_run.resume->'labels_file_juger'->l.nom->>'capacite')::int cap,
          coalesce(tst.imp, 0) imp_test, coalesce(tst.podz, 0) podz_test, coalesce(tst.imp_vieux, 0) imp_vieux,
          tst.age_median, am.age age_max,
          coalesce(imp.v7, 0) imp7, coalesce(imp.v14, 0) imp14, imp.dernier
          from plan join labels l on l.id = plan.label_id join am on am.label_id = plan.label_id
          left join r on r.label_id = plan.label_id left join cre on cre.label_id = plan.label_id
          left join tst on tst.label_id = plan.label_id left join imp on imp.label_id = plan.label_id),
  k as (select m.*,
          least(2.0 * (imp_test + podz_test) / nullif(cap, 0),
                case when imp_test > 0 and podz_test = 0 then greatest(age_max - age_median, 0) end) t,
          (imp14 / 2.0) / nullif(cap * 7 / 2.0, 0) f
          from m)
  select v_run.jour_vise, k.label_id, v_run.id,
         case when k.r14 >= v_r14_vert or (coalesce(k.f, 0) >= v_f_vert and k.imp7 > 0) or coalesce(k.t, 0) >= v_t_vert then 'vert'
              when k.r7 < v_r7_rouge and coalesce(k.t, 0) < v_t_rouge and k.imp7 = 0 then 'rouge'
              else 'orange' end,
         k.n, k.tests, k.g10k, k.gsans, k.perdants,
         round(k.r3, 3), round(k.r7, 3), round(k.r14, 3), round(k.r21, 3),
         round(k.n10k_sem, 1), round(k.t::numeric, 1), round(k.f::numeric, 3),
         k.imp_test, k.podz_test, k.imp_vieux, k.imp7, k.imp14, k.dernier,
         k.cap, round(k.cap * 7 / 2.0)::int, k.age_max, now()
    from k
  on conflict (jour, label_id) do update
     set run_id = excluded.run_id, etat = excluded.etat, creneaux = excluded.creneaux, tests = excluded.tests,
         g10k = excluded.g10k, gsans = excluded.gsans, perdants = excluded.perdants,
         r3 = excluded.r3, r7 = excluded.r7, r14 = excluded.r14, r21 = excluded.r21,
         nouveaux_10k_sem = excluded.nouveaux_10k_sem, t_jours = excluded.t_jours, f = excluded.f,
         imports_testables = excluded.imports_testables, podz_testables = excluded.podz_testables,
         imports_vieux = excluded.imports_vieux, imp7 = excluded.imp7, imp14 = excluded.imp14,
         dernier_import = excluded.dernier_import, capacite_test = excluded.capacite_test,
         besoin_sem = excluded.besoin_sem, age_max_import = excluded.age_max_import, calcule_le = excluded.calcule_le;
  get diagnostics v_n = row_count;

  -- Un label qui n'est plus au plan ce jour-là (plan refait) ne garde pas une ligne d'un ancien calcul.
  delete from bleo_tenue_jours b
   where b.jour = v_run.jour_vise and b.run_id is distinct from v_run.id;

  return jsonb_build_object(
    'jour', v_run.jour_vise, 'run_id', v_run.id, 'labels', v_n,
    'rouges', (select count(*) from bleo_tenue_jours where jour = v_run.jour_vise and etat = 'rouge'),
    'oranges', (select count(*) from bleo_tenue_jours where jour = v_run.jour_vise and etat = 'orange'));
end;
$function$;

comment on function public.bleo_tenue_calculer(uuid) is
  'Tenue des labels (0983) : calcule R, T, F et l''état de chaque label mixte ou d''import pour le plan donné (par défaut le dernier plan fini sans erreur) et les écrit dans bleo_tenue_jours. Ne touche à rien d''autre.';

-- Après le tirage de 14 h (heure de Paris) : une fois par plan.
create or replace function public.bleo_tenue_cron()
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_paris timestamp := now() at time zone 'Europe/Paris';
  v_run public.bleo_runs;
begin
  if extract(hour from v_paris) < 14 then
    return jsonb_build_object('ignore', 'avant 14 h');
  end if;
  select * into v_run from bleo_runs where fini_le is not null and erreur is null order by demarre_le desc limit 1;
  if v_run.id is null or v_run.jour_vise <> v_paris::date + 1 then
    return jsonb_build_object('ignore', 'pas de plan pour demain');
  end if;
  if exists (select 1 from bleo_tenue_jours where jour = v_run.jour_vise and run_id = v_run.id and calcule_le >= v_run.fini_le) then
    return jsonb_build_object('jour', v_run.jour_vise, 'deja', true);
  end if;
  return public.bleo_tenue_calculer(v_run.id);
end;
$function$;

-- 4. La lecture pour la page.
create or replace function public.bleo_tenue(p_historique integer default 14)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $function$
declare
  reg jsonb;
  v_jour date;
  v_seuil numeric;
  v_hist integer := greatest(7, least(coalesce(p_historique, 14), 60));
begin
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'bleo_tenue : réservé aux admins' using errcode = '42501';
  end if;
  select valeur into reg from reglages where cle = 'bleo';
  v_seuil := coalesce((reg->'verdict'->>'vues')::numeric, 10000);
  select max(jour) into v_jour from bleo_tenue_jours;

  return jsonb_build_object(
    'jour', v_jour,
    'calcule_le', (select max(calcule_le) from bleo_tenue_jours where jour = v_jour),
    'seuils', coalesce(reg->'tenue'->'seuils', '{}'::jsonb),
    'jours_rouges_plan_b', coalesce((reg->'tenue'->>'jours_rouges_plan_b')::int, 7),
    'duree_plan_b_jours', coalesce((reg->'tenue'->>'duree_plan_b_jours')::int, 14),
    'vieux_imports_jours', coalesce((reg->'tenue'->>'vieux_imports_jours')::int, 60),
    'labels', coalesce((
      select jsonb_agg(x.o order by x.ordre, x.r7, x.creneaux desc)
        from (
          select case b.etat when 'rouge' then 1 when 'orange' then 2 else 3 end ordre, b.r7, b.creneaux,
                 jsonb_build_object(
                   'label_id', b.label_id, 'label', l.nom, 'slug', l.slug, 'genre', l.genre,
                   'applications', to_jsonb(public.label_applications_ids(l.id)),
                   'etat', b.etat, 'jours_etat', je.n,
                   'historique', (select jsonb_agg(jsonb_build_object('jour', h.jour, 'etat', h.etat) order by h.jour)
                                    from bleo_tenue_jours h
                                   where h.label_id = b.label_id and h.jour > v_jour - v_hist and h.jour <= v_jour),
                   'creneaux', b.creneaux, 'tests', b.tests, 'g10k', b.g10k, 'gsans', b.gsans, 'perdants', b.perdants,
                   'r3', b.r3, 'r7', b.r7, 'r14', b.r14, 'r21', b.r21, 'nouveaux_10k_sem', b.nouveaux_10k_sem,
                   't_jours', b.t_jours, 'f', b.f,
                   'imports_testables', b.imports_testables, 'podz_testables', b.podz_testables,
                   'imports_vieux', b.imports_vieux, 'imp7', b.imp7, 'imp14', b.imp14, 'dernier_import', b.dernier_import,
                   'capacite_test', b.capacite_test, 'besoin_sem', b.besoin_sem, 'age_max_import', b.age_max_import,
                   'vieux_imports_ouverts', coalesce(reg->'tenue'->'vieux_imports_ouverts', '{}'::jsonb) ? l.slug,
                   'candidats', (select count(*) from sources_candidats sc where sc.label_id = l.id and sc.statut = 'propose'),
                   'secours_propose', (select jsonb_build_object('label_id', sl.id, 'label', sl.nom)
                                         from labels sl where sl.slug = reg->'tenue'->'secours'->>l.slug),
                   'plan_b', (select jsonb_build_object(
                                'id', pb.id, 'secours_label_id', pb.secours_label_id, 'secours', sl.nom, 'statut', pb.statut,
                                'debut', pb.debut, 'fin_prevue', pb.fin_prevue, 'lance_le', pb.lance_le, 'clos_le', pb.clos_le,
                                'n_avec', cardinality(pb.comptes_avec), 'n_temoins', cardinality(pb.comptes_temoins),
                                'resultat', (select jsonb_build_object(
                                     'avec_posts', count(*) filter (where p.compte_id = any (pb.comptes_avec)),
                                     'avec_10k', count(*) filter (where p.compte_id = any (pb.comptes_avec) and p.vues >= v_seuil),
                                     'temoins_posts', count(*) filter (where p.compte_id = any (pb.comptes_temoins)),
                                     'temoins_10k', count(*) filter (where p.compte_id = any (pb.comptes_temoins) and p.vues >= v_seuil))
                                   from passages p
                                  where p.compte_id = any (pb.comptes_avec || pb.comptes_temoins)
                                    and p.statut = 'publie' and not coalesce(p.est_rappel, false) and p.vues is not null
                                    and p.publie_at >= (pb.debut::timestamp at time zone 'Europe/Paris')
                                    and p.publie_at < least(now() - interval '3 days',
                                                            (pb.fin_prevue::timestamp at time zone 'Europe/Paris'),
                                                            coalesce(pb.clos_le, 'infinity'::timestamptz))))
                                from bleo_plans_b pb join labels sl on sl.id = pb.secours_label_id
                               where pb.label_id = l.id and (pb.statut = 'en_cours' or pb.clos_le > now() - interval '30 days')
                               order by pb.lance_le desc limit 1)
                 ) o
            from bleo_tenue_jours b
            join labels l on l.id = b.label_id
            cross join lateral (
              select count(*)::int n from bleo_tenue_jours h
               where h.label_id = b.label_id and h.jour <= v_jour
                 and h.jour > coalesce((select max(h2.jour) from bleo_tenue_jours h2
                                         where h2.label_id = b.label_id and h2.jour < v_jour and h2.etat <> b.etat),
                                       '1900-01-01'::date)) je
           where b.jour = v_jour) x), '[]'::jsonb),
    -- Les labels qui peuvent servir de secours : l'admin choisit, la page montre la règle.
    'autres_labels', coalesce((
      select jsonb_agg(jsonb_build_object(
               'label_id', l.id, 'label', l.nom, 'slug', l.slug, 'genre', l.genre,
               'applications', to_jsonb(public.label_applications_ids(l.id)),
               'etat', b.etat, 'r14', b.r14, 'creneaux', b.creneaux) order by l.nom)
        from labels l left join bleo_tenue_jours b on b.label_id = l.id and b.jour = v_jour
       where not coalesce(l.manuel, false) and l.id not in (select label_id from labels_100_podz)), '[]'::jsonb)
  );
end;
$function$;

comment on function public.bleo_tenue(integer) is
  'Tenue des labels (0983), pour la carte de /admin/bleo/tableau : le dernier calcul, l''état et depuis combien de jours, la frise, les imports, le plan B en cours et son résultat. Lecture seule, admins.';

-- 5. Bouton : ouvrir ou refermer les vieux imports d'un label.
create or replace function public.bleo_tenue_vieux_imports(p_label uuid, p_ouvrir boolean)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  l public.labels;
  reg jsonb;
  v_jours integer;
  v_actuel integer;
  v_avant integer;
  v_ouverts jsonb;
begin
  if not (public.is_admin_strict() or coalesce(auth.jwt() ->> 'role', '') = 'service_role') then
    raise exception 'tenue : réservé à l''admin' using errcode = '42501';
  end if;
  select * into l from labels where id = p_label;
  if not found then
    raise exception 'tenue : label inconnu';
  end if;
  select valeur into reg from reglages where cle = 'bleo' for update;
  if reg is null then
    raise exception 'reglages.bleo absent';
  end if;
  reg := jsonb_set(reg, '{tenue}', coalesce(reg->'tenue', '{}'::jsonb));
  reg := jsonb_set(reg, '{file_juger}', coalesce(reg->'file_juger', '{}'::jsonb));
  v_jours := coalesce((reg->'tenue'->>'vieux_imports_jours')::int, 60);
  v_actuel := (reg->'file_juger'->'age_max_import_jours_labels'->>l.slug)::int;
  v_ouverts := coalesce(reg->'tenue'->'vieux_imports_ouverts', '{}'::jsonb);

  if p_ouvrir then
    if v_actuel is not null and v_actuel >= v_jours then
      return jsonb_build_object('ok', true, 'change', false, 'label', l.nom, 'age_max', v_actuel);
    end if;
    reg := jsonb_set(reg, '{file_juger,age_max_import_jours_labels}',
                     coalesce(reg->'file_juger'->'age_max_import_jours_labels', '{}'::jsonb) || jsonb_build_object(l.slug, v_jours));
    reg := jsonb_set(reg, '{tenue,vieux_imports_ouverts}',
                     v_ouverts || jsonb_build_object(l.slug, jsonb_build_object('le', now(), 'par', auth.uid(), 'avant', v_actuel)));
  else
    if not (v_ouverts ? l.slug) then
      raise exception 'tenue : les vieux imports de % n''ont pas été ouverts depuis la tenue, rien à refermer ici', l.nom;
    end if;
    v_avant := (v_ouverts->l.slug->>'avant')::int;
    if v_avant is null then
      reg := jsonb_set(reg, '{file_juger,age_max_import_jours_labels}',
                       coalesce(reg->'file_juger'->'age_max_import_jours_labels', '{}'::jsonb) - l.slug);
    else
      reg := jsonb_set(reg, '{file_juger,age_max_import_jours_labels}',
                       coalesce(reg->'file_juger'->'age_max_import_jours_labels', '{}'::jsonb) || jsonb_build_object(l.slug, v_avant));
    end if;
    reg := jsonb_set(reg, '{tenue,vieux_imports_ouverts}', v_ouverts - l.slug);
  end if;

  update reglages set valeur = reg, updated_at = now(), updated_by = coalesce(auth.uid(), updated_by) where cle = 'bleo';
  insert into bleo_tenue_journal (par, action, label_id, details)
  values (auth.uid(), case when p_ouvrir then 'vieux_imports_ouverts' else 'vieux_imports_fermes' end, l.id,
          jsonb_build_object('avant', v_actuel, 'apres', (reg->'file_juger'->'age_max_import_jours_labels'->>l.slug)::int));
  return jsonb_build_object('ok', true, 'change', true, 'label', l.nom,
                            'age_max', (reg->'file_juger'->'age_max_import_jours_labels'->>l.slug)::int);
end;
$function$;

comment on function public.bleo_tenue_vieux_imports(uuid, boolean) is
  'Tenue des labels (0983), bouton de l''admin : ouvre la file à juger du label aux imports jusqu''à tenue.vieux_imports_jours (60) jours, ou referme ce que ce bouton a ouvert. Noté dans bleo_tenue_journal. Pris au tirage suivant.';

-- 6. Bouton : lancer un plan B.
create or replace function public.bleo_plan_b_lancer(p_label uuid, p_secours uuid, p_note text default null)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  l public.labels;
  sl public.labels;
  reg jsonb;
  v_min integer;
  v_duree integer;
  v_rouges integer;
  v_dernier date;
  v_comptes uuid[];
  v_avec uuid[];
  v_temoins uuid[];
  v_n integer;
  v_deps bigint[] := '{}';
  v_paris timestamp := now() at time zone 'Europe/Paris';
  v_debut date;
  v_id uuid;
begin
  if not (public.is_admin_strict() or coalesce(auth.jwt() ->> 'role', '') = 'service_role') then
    raise exception 'plan B : réservé à l''admin' using errcode = '42501';
  end if;
  select * into l from labels where id = p_label;
  select * into sl from labels where id = p_secours;
  if l.id is null or sl.id is null then
    raise exception 'plan B : label inconnu';
  end if;
  if l.id = sl.id then
    raise exception 'plan B : le secours doit être un autre label';
  end if;
  if coalesce(sl.manuel, false) then
    raise exception 'plan B : % est un label manuel', sl.nom;
  end if;
  if exists (select 1 from labels_100_podz where label_id in (l.id, sl.id)) then
    raise exception 'plan B : pas sur un label 100 %% podz';
  end if;
  if not (public.label_applications_ids(l.id) && public.label_applications_ids(sl.id)) then
    raise exception 'plan B : % ne sert aucune application de %', sl.nom, l.nom;
  end if;
  if exists (select 1 from bleo_plans_b where label_id = l.id and statut = 'en_cours') then
    raise exception 'plan B : % en a déjà un en cours', l.nom;
  end if;
  if l.created_at > now() - interval '21 days' then
    raise exception 'plan B : % a moins de 21 jours', l.nom;
  end if;

  -- La règle : N jours rouges de suite au dernier calcul.
  select valeur into reg from reglages where cle = 'bleo';
  v_min := coalesce((reg->'tenue'->>'jours_rouges_plan_b')::int, 7);
  v_duree := coalesce((reg->'tenue'->>'duree_plan_b_jours')::int, 14);
  select max(jour) into v_dernier from bleo_tenue_jours;
  select count(*) into v_rouges from bleo_tenue_jours h
   where h.label_id = l.id and h.jour <= v_dernier
     and h.jour > coalesce((select max(h2.jour) from bleo_tenue_jours h2
                             where h2.label_id = l.id and h2.jour <= v_dernier and h2.etat <> 'rouge'), '1900-01-01'::date);
  if not exists (select 1 from bleo_tenue_jours where label_id = l.id and jour = v_dernier and etat = 'rouge') then
    v_rouges := 0;
  end if;
  if v_rouges < v_min then
    raise exception 'plan B : % est rouge depuis % jour(s), il en faut % de suite', l.nom, v_rouges, v_min;
  end if;

  -- La moitié des comptes actifs du label, tirée au hasard ; l'autre moitié en témoin.
  select array_agg(c.id order by random()) into v_comptes
    from compte_labels cl join comptes c on c.id = cl.compte_id
   where cl.label_id = l.id and c.is_active
     and not exists (select 1 from compte_labels x where x.compte_id = c.id and x.label_id = sl.id)
     and public.compte_applications(c) && public.label_applications_ids(sl.id);
  v_n := coalesce(cardinality(v_comptes), 0);
  if v_n < 2 then
    raise exception 'plan B : % n''a pas assez de comptes actifs qui peuvent prendre % (%)', l.nom, sl.nom, v_n;
  end if;
  v_avec := v_comptes[1:v_n / 2];
  v_temoins := v_comptes[v_n / 2 + 1:v_n];

  -- Un seul insert dans compte_labels : son déclencheur (bleo_nouveaux_avant_tirage) tourne une fois par
  -- requête, pas une fois par compte. Chaque ajout est noté dans comptes_deplacements, comme sur la page Posters.
  with avant as (
    select x.compte_id,
           coalesce((select array_agg(cl.label_id order by cl.label_id) from compte_labels cl where cl.compte_id = x.compte_id),
                    '{}'::uuid[]) labels
      from unnest(v_avec) x(compte_id)),
  ins as (
    insert into comptes_deplacements (compte_id, label_de, label_vers, labels_avant, labels_apres, raison, par)
    select a.compte_id, null, sl.id, a.labels,
           array(select distinct u from unnest(a.labels || sl.id) u order by u),
           'plan B (tenue des labels) : secours de ' || l.nom, auth.uid()
      from avant a
    returning id)
  select coalesce(array_agg(id order by id), '{}') into v_deps from ins;
  insert into compte_labels (compte_id, label_id) select unnest(v_avec), sl.id on conflict do nothing;

  -- Le plan de demain est tiré à 14 h : avant, le secours compte dès demain ; après, dès après-demain.
  v_debut := v_paris::date + case when extract(hour from v_paris) < 14 then 1 else 2 end;
  insert into bleo_plans_b (label_id, secours_label_id, comptes_avec, comptes_temoins, deplacements, debut, fin_prevue, note, lance_par)
  values (l.id, sl.id, v_avec, v_temoins, v_deps, v_debut, v_debut + v_duree, nullif(trim(p_note), ''), auth.uid())
  returning id into v_id;

  insert into bleo_tenue_journal (par, action, label_id, details)
  values (auth.uid(), 'plan_b_lance', l.id,
          jsonb_build_object('plan', v_id, 'secours', sl.nom, 'avec', cardinality(v_avec), 'temoins', cardinality(v_temoins),
                             'jours_rouges', v_rouges, 'debut', v_debut));
  return jsonb_build_object('ok', true, 'plan', v_id, 'label', l.nom, 'secours', sl.nom,
                            'avec', cardinality(v_avec), 'temoins', cardinality(v_temoins), 'debut', v_debut,
                            'fin_prevue', v_debut + v_duree);
end;
$function$;

comment on function public.bleo_plan_b_lancer(uuid, uuid, text) is
  'Tenue des labels (0983), bouton de l''admin : après N jours rouges de suite, ajoute le label de secours choisi à la moitié des comptes actifs du label (tirée au hasard), l''autre moitié en témoin. Chaque ajout est noté dans comptes_deplacements.';

-- 7. Bouton : clore un plan B.
create or replace function public.bleo_plan_b_clore(p_plan uuid, p_decision text, p_note text default null)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  pb public.bleo_plans_b;
  l public.labels;
  sl public.labels;
  v_cibles uuid[] := '{}';
  v_n integer := 0;
  v_statut text;
begin
  if not (public.is_admin_strict() or coalesce(auth.jwt() ->> 'role', '') = 'service_role') then
    raise exception 'plan B : réservé à l''admin' using errcode = '42501';
  end if;
  if p_decision is null or p_decision not in ('garder', 'etendre', 'retirer', 'deplacer') then
    raise exception 'plan B : décision inconnue (%)', p_decision using errcode = '22023';
  end if;
  select * into pb from bleo_plans_b where id = p_plan for update;
  if not found then
    raise exception 'plan B : inconnu';
  end if;
  if pb.statut <> 'en_cours' then
    raise exception 'plan B : déjà clos (%)', pb.statut;
  end if;
  select * into l from labels where id = pb.label_id;
  select * into sl from labels where id = pb.secours_label_id;

  if p_decision = 'etendre' then
    -- Les témoins actifs qui peuvent servir le secours le prennent aussi.
    select coalesce(array_agg(c2.id), '{}') into v_cibles
      from comptes c2
     where c2.id = any (pb.comptes_temoins) and c2.is_active
       and not exists (select 1 from compte_labels x where x.compte_id = c2.id and x.label_id = sl.id)
       and public.compte_applications(c2) && public.label_applications_ids(sl.id);
    with avant as (
      select x.compte_id,
             coalesce((select array_agg(cl.label_id order by cl.label_id) from compte_labels cl where cl.compte_id = x.compte_id),
                      '{}'::uuid[]) labels
        from unnest(v_cibles) x(compte_id))
    insert into comptes_deplacements (compte_id, label_de, label_vers, labels_avant, labels_apres, raison, par)
    select a.compte_id, null, sl.id, a.labels, array(select distinct u from unnest(a.labels || sl.id) u order by u),
           'plan B (tenue des labels) étendu : secours de ' || l.nom, auth.uid()
      from avant a;
    insert into compte_labels (compte_id, label_id) select unnest(v_cibles), sl.id on conflict do nothing;
    v_n := cardinality(v_cibles);
    v_statut := 'etendu';
  elsif p_decision = 'retirer' then
    -- Le secours est retiré des comptes du plan qui portent encore le label d'origine. comptes_deplacements
    -- ne sait noter qu'une arrivée : le retrait est noté dans bleo_tenue_journal, avec la liste des comptes.
    with del as (
      delete from compte_labels cl
       where cl.label_id = sl.id and cl.compte_id = any (pb.comptes_avec)
         and exists (select 1 from compte_labels x where x.compte_id = cl.compte_id and x.label_id = l.id)
      returning cl.compte_id)
    select coalesce(array_agg(compte_id), '{}') into v_cibles from del;
    v_n := cardinality(v_cibles);
    v_statut := 'retire';
  elsif p_decision = 'deplacer' then
    -- Tous les comptes du plan qui portent encore le label le quittent et gardent (ou prennent) le secours.
    select coalesce(array_agg(c2.id), '{}') into v_cibles
      from comptes c2
     where c2.id = any (pb.comptes_avec || pb.comptes_temoins)
       and exists (select 1 from compte_labels x where x.compte_id = c2.id and x.label_id = l.id)
       and public.compte_applications(c2) && public.label_applications_ids(sl.id);
    with avant as (
      select x.compte_id,
             coalesce((select array_agg(cl.label_id order by cl.label_id) from compte_labels cl where cl.compte_id = x.compte_id),
                      '{}'::uuid[]) labels
        from unnest(v_cibles) x(compte_id))
    insert into comptes_deplacements (compte_id, label_de, label_vers, labels_avant, labels_apres, raison, par)
    select a.compte_id, l.id, sl.id, a.labels,
           array(select distinct u from unnest(array_remove(a.labels, l.id) || sl.id) u order by u),
           'plan B (tenue des labels) : déplacé de ' || l.nom || ' vers ' || sl.nom, auth.uid()
      from avant a;
    delete from compte_labels where label_id = l.id and compte_id = any (v_cibles);
    insert into compte_labels (compte_id, label_id) select unnest(v_cibles), sl.id on conflict do nothing;
    v_n := cardinality(v_cibles);
    v_statut := 'deplace';
  else
    v_statut := 'garde';
  end if;

  update bleo_plans_b
     set statut = v_statut, clos_par = auth.uid(), clos_le = now(),
         note = coalesce(nullif(trim(p_note), ''), note)
   where id = pb.id;
  insert into bleo_tenue_journal (par, action, label_id, details)
  values (auth.uid(), 'plan_b_clos', l.id,
          jsonb_build_object('plan', pb.id, 'secours', sl.nom, 'decision', p_decision, 'comptes', v_n, 'liste', to_jsonb(v_cibles)));
  return jsonb_build_object('ok', true, 'plan', pb.id, 'decision', p_decision, 'comptes', v_n,
                            'label', l.nom, 'secours', sl.nom);
end;
$function$;

comment on function public.bleo_plan_b_clore(uuid, text, text) is
  'Tenue des labels (0983), bouton de l''admin : clôt un plan B. garder : le secours reste sur la moitié ; etendre : les témoins le prennent aussi ; retirer : le secours quitte les comptes du plan ; deplacer : tous les comptes du plan quittent le label pour le secours (notés dans comptes_deplacements).';

-- 8. Droits.
revoke all on function public.bleo_tenue_calculer(uuid) from public, anon;
revoke all on function public.bleo_tenue_cron() from public, anon, authenticated;
revoke all on function public.bleo_tenue(integer) from public, anon;
revoke all on function public.bleo_tenue_vieux_imports(uuid, boolean) from public, anon;
revoke all on function public.bleo_plan_b_lancer(uuid, uuid, text) from public, anon;
revoke all on function public.bleo_plan_b_clore(uuid, text, text) from public, anon;
grant execute on function public.bleo_tenue_calculer(uuid) to authenticated, service_role;
grant execute on function public.bleo_tenue_cron() to service_role;
grant execute on function public.bleo_tenue(integer) to authenticated, service_role;
grant execute on function public.bleo_tenue_vieux_imports(uuid, boolean) to authenticated, service_role;
grant execute on function public.bleo_plan_b_lancer(uuid, uuid, text) to authenticated, service_role;
grant execute on function public.bleo_plan_b_clore(uuid, text, text) to authenticated, service_role;

-- 9. Chaque jour après le tirage, à 12 h 25 et 13 h 25 UTC (le tirage dure 2 à 3 minutes). La fonction ne
--    calcule qu'après 14 h à Paris, une fois par plan.
select cron.schedule('bleo-tenue', '25 12,13 * * *', $$set statement_timeout = '10min'; select public.bleo_tenue_cron();$$);
