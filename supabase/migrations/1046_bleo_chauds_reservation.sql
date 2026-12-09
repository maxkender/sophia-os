-- 1046 : BLEO, flux tendu étape 1 (décision d'Adrien, 9/12). Les contenus chauds réservent leurs
-- langues neuves avant la loterie. Spec : docs/flux-tendu.md.
--
-- Pourquoi : un contenu chaud n'est publié que dans 10 des 24,5 langues de son label en 10 jours.
-- Le tirage est une loterie (valeur³) entre ~450 contenus par label ; il ne voit le contenu chaud
-- qu'à 72 h (r) et ne lui donne alors qu'un ou deux créneaux par jour sur ~100. Or chaque langue
-- neuve d'un contenu chaud finit à 25 k dans ~16 % des cas, contre 4,5 % pour un créneau moyen.
--
-- 1. Repérage (`bleo_chauds_reperer`) : un passage publié, hors rappel, est chaud si un relevé de
--    ses vues (`passage_vues_jalons`) lui donne 7 000 vues ou plus avant 12 h d'âge, ou 10 000 ou
--    plus entre 12 et 24 h. Mesuré sur les passages publiés avant le 29/11 : 71 % finissent à
--    25 k, 99 % à 10 k ou plus ; la règle repère 74 % des futurs 25 k. Pas de division par la
--    médiane du compte : les chauds des gros comptes font aussi bien en langue neuve (11 à 17 %).
--    Son contenu entre dans `bleo_chauds` (une ligne par contenu, la première détection gardée).
-- 2. Réservation (`bleo_chauds_reserver`), juste après le tirage de 14 h, dans le plan du
--    lendemain : pour chaque contenu chaud détecté depuis moins de `fenetre_jours`, dans chaque
--    langue de son label où il n'a jamais eu de passage ni de place au plan, la meilleure langue
--    d'abord (taux de 25 k de la langue sur 45 jours), il prend le créneau `valeur` le plus faible
--    d'un compte de son label dans cette langue. Au plus `langues_par_jour` langues neuves par
--    contenu et par jour (la loterie comprise), au plus `part_label_max` des créneaux du label.
--    Mêmes règles d'éligibilité que le vivier du tirage (appli, UGC, decks des livrés) ; pas la
--    même accroche (thème) sur le compte à moins de `meme_famille_jours` ; jamais à la place d'un
--    test (file à juger), d'un rappel ou d'un chaud déjà placé dans une langue neuve. Un chaud
--    placé par la loterie dans une langue déjà publiée peut céder sa place : mesuré sur les
--    chauds publiés avant le 26/11, la langue neuve fait 19,1 % de 25 k (1 966 posts), la langue
--    déjà publiée 6,3 % (652 posts). Le créneau garde `file_bleo = valeur`
--    et passe `categorie = recolte` ; chaque réservation est tracée dans `bleo_chauds_places`.
--    Si le contenu n'est pas servable à minuit, `bleo_remplacants` remplit le créneau, comme pour
--    tout créneau du plan.
-- 3. `bleo_tirage_cron` repère avant le tirage et réserve après, chacun dans un bloc protégé :
--    une erreur du flux tendu n'arrête jamais le tirage et laisse le plan intact.
-- 4. `bleo_chauds_bilan(jours)` : chauds repérés, places réservées, servies, publiées, et leurs
--    25 k une fois mûres.
--
-- Réglage `reglages.bleo.flux_tendu`, ajouté s'il manque : la réservation est ÉTEINTE (`actif`
-- false) ; seul le repérage tourne. L'allumer : `reservation.actif = true` (go d'Adrien).
-- Retour arrière : `reservation.actif = false` ; reprendre `bleo_tirage_cron` de 0641.
--
-- ✅ Appliquée le 2026-12-09 vers 19 h 30 (heure de Paris, MCP), sur go d'Adrien (« construis-la »),
-- réservation éteinte. En base sous deux noms : « 1046_bleo_chauds_reservation », puis
-- « 1046_bleo_chauds_reservation_protege » (bleo_chauds_reserver seule : un chaud dans une langue
-- déjà publiée cède sa place ; ce fichier est la version finale). Repérage initial sur 10 jours :
-- 220 contenus chauds (186 texte + banque, 34 livrés). À blanc sur le plan du 10/12 : 166 créneaux
-- pour 64 contenus, valeur remplacée médiane 1,69 (118 récoltes et 28 gagnants servis à valeur
-- basse, qui finissent à 25 k dans 1,3 % et 0,7 % des cas), plafond de label atteint 41 fois.
--
-- ✅ Allumée le 9/12 vers 19 h 45 (heure de Paris), sur go d'Adrien : `reservation.actif = true`, et
-- appliquée à la main au plan du 10/12 (run 1a4d7bb9 : 167 créneaux pour 65 contenus, trace dans
-- bleo_runs.resume.reservation). Juste avant, les 11 comptes sortis de Fathomly après le tirage ont eu
-- leurs créneaux refaits dans leur nouveau label par bleo_remplacants (resume.retouche_labels).

-- 1. Réglage.
update public.reglages
   set valeur = jsonb_set(valeur, '{flux_tendu}', jsonb_build_object(
     'chaud', jsonb_build_object('age_h_1', 12, 'vues_1', 7000, 'age_h_2', 24, 'vues_2', 10000,
                                 'releves_heures', 30),
     'reservation', jsonb_build_object('actif', false, 'fenetre_jours', 10, 'langues_par_jour', 5,
                                       'part_label_max', 0.25)))
 where cle = 'bleo' and not (valeur ? 'flux_tendu');

-- 2. Les contenus chauds.
create table if not exists public.bleo_chauds (
  contenu_id uuid primary key references public.contenus(id) on delete cascade,
  passage_id uuid references public.passages(id) on delete set null,
  premier_releve timestamptz not null,
  dernier_releve timestamptz not null,
  vues integer not null,
  age_heures numeric not null,
  livre boolean not null default false,
  label_id uuid references public.labels(id) on delete set null,
  langues_avant integer,
  cree_le timestamptz not null default now()
);
comment on table public.bleo_chauds is
  'BLEO (1046) : les contenus chauds. Un passage à 7 000 vues avant 12 h ou 10 000 entre 12 et 24 h (reglages.bleo.flux_tendu.chaud). premier_releve : le relevé qui l''a repéré ; dernier_releve : le dernier relevé chaud ; langues_avant : langues publiées à la détection.';
create index if not exists bleo_chauds_dernier_idx on public.bleo_chauds (dernier_releve);
alter table public.bleo_chauds enable row level security;
drop policy if exists bleo_chauds_admin on public.bleo_chauds;
create policy bleo_chauds_admin on public.bleo_chauds for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.bleo_chauds to authenticated;
grant all on public.bleo_chauds to service_role;

create table if not exists public.bleo_chauds_places (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.bleo_runs(id) on delete cascade,
  ombre_id uuid references public.bleo_ombre_passages(id) on delete set null,
  jour date not null,
  compte_id uuid references public.comptes(id) on delete cascade,
  langue text not null,
  contenu_id uuid not null references public.contenus(id) on delete cascade,
  contenu_remplace_id uuid references public.contenus(id) on delete set null,
  valeur_remplacee numeric,
  valeur numeric,
  cree_le timestamptz not null default now()
);
comment on table public.bleo_chauds_places is
  'BLEO (1046) : les créneaux du plan pris par un contenu chaud dans une langue neuve (jour = jour visé du plan), et le contenu qu''il a remplacé.';
create index if not exists bleo_chauds_places_run_idx on public.bleo_chauds_places (run_id);
create index if not exists bleo_chauds_places_jour_idx on public.bleo_chauds_places (jour);
create index if not exists bleo_chauds_places_contenu_idx on public.bleo_chauds_places (contenu_id);
alter table public.bleo_chauds_places enable row level security;
drop policy if exists bleo_chauds_places_admin on public.bleo_chauds_places;
create policy bleo_chauds_places_admin on public.bleo_chauds_places for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.bleo_chauds_places to authenticated;
grant all on public.bleo_chauds_places to service_role;

-- 3. Le repérage.
create or replace function public.bleo_chauds_reperer(p_heures integer default null)
returns jsonb
language plpgsql
set search_path to 'public'
as $function$
declare
  ch jsonb;
  v_heures integer;
  v_age1 numeric;
  v_vues1 numeric;
  v_age2 numeric;
  v_vues2 numeric;
  n_neufs integer;
  n_deja integer;
begin
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'bleo : réservé aux admins' using errcode = '42501';
  end if;
  select valeur->'flux_tendu'->'chaud' into ch from reglages where cle = 'bleo';
  v_heures := coalesce(p_heures, (ch->>'releves_heures')::int, 30);
  v_age1 := coalesce((ch->>'age_h_1')::numeric, 12);
  v_vues1 := coalesce((ch->>'vues_1')::numeric, 7000);
  v_age2 := coalesce((ch->>'age_h_2')::numeric, 24);
  v_vues2 := coalesce((ch->>'vues_2')::numeric, 10000);

  with j as (
    select pj.passage_id, pj.releve_at, pj.vues, p.contenu_id,
           extract(epoch from pj.releve_at - p.publie_at) / 3600 as age_h
      from passage_vues_jalons pj
      join passages p on p.id = pj.passage_id
     where pj.releve_at > now() - make_interval(hours => v_heures)
       and pj.releve_at > p.publie_at
       and p.statut = 'publie' and not coalesce(p.est_rappel, false)
  ), c as (
    select distinct on (j.contenu_id) j.contenu_id, j.passage_id, j.releve_at, j.vues, j.age_h,
           max(j.releve_at) over (partition by j.contenu_id) as dernier
      from j
     where (j.age_h < v_age1 and j.vues >= v_vues1)
        or (j.age_h >= v_age1 and j.age_h < v_age2 and j.vues >= v_vues2)
     order by j.contenu_id, j.releve_at, j.vues desc
  ), ins as (
    insert into bleo_chauds (contenu_id, passage_id, premier_releve, dernier_releve, vues, age_heures,
                             livre, label_id, langues_avant)
    select c.contenu_id, c.passage_id, c.releve_at, c.dernier, c.vues, round(c.age_h::numeric, 1),
           coalesce(ct.livre, false),
           (select min(xl.label_id::text)::uuid from contenu_labels xl where xl.contenu_id = c.contenu_id),
           (select count(distinct lower(p.langue)) from passages p
             where p.contenu_id = c.contenu_id and p.statut = 'publie' and not coalesce(p.est_rappel, false)
               and p.publie_at <= c.releve_at)
      from c join contenus ct on ct.id = c.contenu_id
    on conflict (contenu_id) do update
      set dernier_releve = greatest(bleo_chauds.dernier_releve, excluded.dernier_releve)
    returning (xmax = 0) as neuf
  )
  select count(*) filter (where neuf), count(*) filter (where not neuf) into n_neufs, n_deja from ins;

  return jsonb_build_object('neufs', n_neufs, 'deja_chauds', n_deja, 'releves_heures', v_heures,
                            'regle', jsonb_build_object('age_h_1', v_age1, 'vues_1', v_vues1,
                                                        'age_h_2', v_age2, 'vues_2', v_vues2));
end;
$function$;

revoke execute on function public.bleo_chauds_reperer(integer) from public, anon;
comment on function public.bleo_chauds_reperer(integer) is
  'BLEO (1046) : repère les contenus chauds dans les relevés de vues des p_heures dernières heures (reglages.bleo.flux_tendu.chaud) et les ajoute à bleo_chauds.';

-- 4. Un contenu est-il servable sur ce compte, pour cette appli ? Les règles du vivier du tirage
--    (bleo_tirage, bt_pool : appli, UGC, pertinence, decks ; un livré seulement avec son deck).
create or replace function public.bleo_chaud_servable(p_contenu uuid, p_compte uuid, p_application uuid)
returns boolean
language sql
stable
set search_path to 'public'
as $function$
  select exists (
    select 1
      from contenus c
      join comptes co on co.id = p_compte
      join applications a on a.id = p_application
     where c.id = p_contenu
       and c.statut = 'valide' and c.import_statut = 'done'
       and c.ugc_compatible = (coalesce(co.ugc_ai, false) and not coalesce(co.ugcv, false))
       and (
         (a.slug = 'sophia'
          and not exists (select 1 from contenu_pertinences cp
                           where cp.contenu_id = c.id and cp.application_id = a.id and cp.eligible = false))
         or
         (a.slug <> 'sophia'
          and not (coalesce(co.ugc_ai, false) and not coalesce(co.ugcv, false)) and c.ugc_compatible = false
          and exists (select 1 from contenu_pertinences cp
                       where cp.contenu_id = c.id and cp.application_id = a.id and cp.eligible)
          and not exists (select 1 from contenu_langue_decks d
                           where d.contenu_id = c.id and d.application_id = a.id
                             and d.langue = co.langue and d.variante = a.slug
                             and (d.statut = 'ineligible'
                                  or (d.statut = 'echec' and d.updated_at > now() - interval '24 hours'))))
       )
       and (not coalesce(c.livre, false)
            or (a.slug = 'sophia' and exists (
                  select 1 from contenu_langues l
                   where l.contenu_id = c.id and l.langue = any(bleo_langues_livre(co.langue))
                     and bleo_deck_livre_pret(l.slides)))
            or (a.slug <> 'sophia' and exists (
                  select 1 from contenu_langue_decks d
                   where d.contenu_id = c.id and d.variante = a.slug
                     and d.langue = any(bleo_langues_livre(co.langue))
                     and d.statut = 'pret' and bleo_deck_livre_pret(d.slides))))
  );
$function$;

revoke execute on function public.bleo_chaud_servable(uuid, uuid, uuid) from public, anon;

-- 5. La réservation, dans un plan fini.
create or replace function public.bleo_chauds_reserver(p_run uuid default null, p_appliquer boolean default false)
returns jsonb
language plpgsql
set search_path to 'public'
as $function$
declare
  reg jsonb;
  rv jsonb;
  v_run uuid;
  v_jour date;
  v_fenetre integer;
  v_par_jour integer;
  v_part numeric;
  v_j_famille integer;
  rc record;
  rl record;
  v_slot record;
  v_deja integer;
  v_pris integer;
  v_sans_creneau integer := 0;
  v_plafond_label integer := 0;
begin
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'bleo : réservé aux admins' using errcode = '42501';
  end if;
  select valeur into reg from reglages where cle = 'bleo';
  rv := coalesce(reg->'flux_tendu'->'reservation', '{}'::jsonb);
  v_fenetre := coalesce((rv->>'fenetre_jours')::int, 10);
  v_par_jour := coalesce((rv->>'langues_par_jour')::int, 5);
  v_part := coalesce((rv->>'part_label_max')::numeric, 0.25);
  v_j_famille := coalesce((reg->'garde_fous'->>'meme_famille_jours')::int, 10);

  if p_run is null then
    select id, jour_vise into v_run, v_jour from bleo_runs
     where jour_vise = (now() at time zone 'Europe/Paris')::date + 1 and fini_le is not null and erreur is null
     order by demarre_le desc limit 1;
  else
    select id, jour_vise into v_run, v_jour from bleo_runs
     where id = p_run and fini_le is not null and erreur is null;
  end if;
  if v_run is null then
    return jsonb_build_object('ignore', 'pas de plan fini');
  end if;
  if p_appliquer and exists (select 1 from bleo_chauds_places where run_id = v_run) then
    return jsonb_build_object('run_id', v_run, 'deja', true);
  end if;

  drop table if exists pg_temp.fc_plan, pg_temp.fc_chauds, pg_temp.fc_publiees, pg_temp.fc_taux,
                       pg_temp.fc_cap, pg_temp.fc_res;

  -- Le plan, avec le thème (famille d'accroche) de chaque créneau.
  create temp table fc_plan on commit drop as
  select o.id, o.compte_id, o.contenu_id, o.langue, lower(o.langue) as lg, o.application_id,
         o.label_id, o.file_bleo, o.valeur_tirage, public.bleo_theme_famille(c.famille_id) as theme,
         false as protege
    from bleo_ombre_passages o
    join contenus c on c.id = o.contenu_id
   where o.run_id = v_run;
  create index on fc_plan (compte_id);
  create index on fc_plan (lg, label_id);

  -- Les chauds de la fenêtre, encore valides.
  create temp table fc_chauds on commit drop as
  select ch.contenu_id, ch.vues, ch.label_id, public.bleo_theme_famille(c.famille_id) as theme,
         coalesce((reg->'garde_fous'->'meme_famille_jours_labels'->>l.slug)::int, v_j_famille) as j_famille
    from bleo_chauds ch
    join contenus c on c.id = ch.contenu_id
    left join labels l on l.id = ch.label_id
   where ch.dernier_releve >= (v_jour - v_fenetre)::timestamp at time zone 'Europe/Paris'
     and c.statut = 'valide' and c.import_statut = 'done' and ch.label_id is not null;
  alter table fc_chauds add primary key (contenu_id);

  -- Les langues où chaque chaud a déjà un passage (rappels exclus).
  create temp table fc_publiees on commit drop as
  select distinct p.contenu_id, lower(p.langue) as lg
    from passages p join fc_chauds ch on ch.contenu_id = p.contenu_id
   where p.statut in ('assigne', 'valide_par_poster', 'publie') and not coalesce(p.est_rappel, false)
     and p.langue is not null;
  alter table fc_publiees add primary key (contenu_id, lg);

  -- Un chaud que la loterie a mis dans une langue neuve garde sa place.
  update fc_plan o set protege = true
   where exists (select 1 from fc_chauds x where x.contenu_id = o.contenu_id)
     and not exists (select 1 from fc_publiees s where s.contenu_id = o.contenu_id and s.lg = o.lg);

  -- Le taux de 25 k de chaque langue (45 jours, posts mûrs) : les meilleures langues d'abord.
  create temp table fc_taux on commit drop as
  select lower(p.langue) as lg, avg((p.vues >= 25000)::int)::numeric as taux
    from passages p
   where p.statut = 'publie' and not coalesce(p.est_rappel, false) and p.vues is not null
     and p.publie_at between now() - interval '45 days' and now() - interval '3 days'
   group by 1;

  -- Le plafond par label : une part de ses créneaux du plan.
  create temp table fc_cap on commit drop as
  select o.label_id, floor(v_part * count(*))::int as cap, 0 as pris
    from fc_plan o
   where o.file_bleo in ('valeur', 'juger') and o.label_id is not null
   group by 1;
  alter table fc_cap add primary key (label_id);

  create temp table fc_res (
    ombre_id uuid primary key, compte_id uuid, langue text, contenu_id uuid,
    remplace_id uuid, valeur_remplacee numeric, valeur numeric
  ) on commit drop;

  for rc in select * from fc_chauds order by vues desc, contenu_id loop
    -- Les langues neuves que la loterie lui a déjà données dans ce plan comptent dans le plafond.
    select count(distinct o.lg) into v_deja
      from fc_plan o
     where o.contenu_id = rc.contenu_id
       and not exists (select 1 from fc_publiees s where s.contenu_id = rc.contenu_id and s.lg = o.lg);
    v_pris := 0;

    for rl in
      select k.langue, lower(k.langue) as lg
        from (select distinct co.langue
                from compte_labels cl
                join comptes co on co.id = cl.compte_id
               where cl.label_id in (select xl.label_id from contenu_labels xl where xl.contenu_id = rc.contenu_id)
                 and co.is_active and co.langue is not null) k
        left join fc_taux t on t.lg = lower(k.langue)
       where not exists (select 1 from fc_publiees s where s.contenu_id = rc.contenu_id and s.lg = lower(k.langue))
         and not exists (select 1 from fc_plan o where o.contenu_id = rc.contenu_id and o.lg = lower(k.langue))
       order by coalesce(t.taux, 0) desc, k.langue
    loop
      exit when v_deja + v_pris >= v_par_jour;
      if coalesce((select f.pris >= f.cap from fc_cap f where f.label_id = rc.label_id), true) then
        v_plafond_label := v_plafond_label + 1;
        exit;
      end if;

      select o.id, o.compte_id, o.contenu_id, o.valeur_tirage, o.langue into v_slot
        from fc_plan o
       where o.lg = rl.lg
         and o.label_id = rc.label_id
         and o.file_bleo = 'valeur'
         -- jamais à la place d'un chaud dans une langue neuve (ni d'une réservation de ce plan)
         and not o.protege
         -- jamais deux fois le même contenu sur un compte
         and not exists (select 1 from passages p where p.compte_id = o.compte_id and p.contenu_id = rc.contenu_id)
         and public.bleo_chaud_servable(rc.contenu_id, o.compte_id, o.application_id)
         -- pas la même accroche (thème) sur le compte : ni à moins de j_famille jours, ni dans son plan
         and (rc.theme is null or (
               not exists (select 1 from passages p join contenus c2 on c2.id = p.contenu_id
                            where p.compte_id = o.compte_id
                              and abs(p.date_publication_prevue - v_jour) < rc.j_famille
                              and public.bleo_theme_famille(c2.famille_id) = rc.theme)
           and not exists (select 1 from fc_plan o2
                            where o2.compte_id = o.compte_id and o2.id <> o.id and o2.theme = rc.theme)))
       order by o.valeur_tirage nulls first, o.compte_id
       limit 1;

      if not found then
        v_sans_creneau := v_sans_creneau + 1;
        continue;
      end if;

      insert into fc_res (ombre_id, compte_id, langue, contenu_id, remplace_id, valeur_remplacee, valeur)
      values (v_slot.id, v_slot.compte_id, v_slot.langue, rc.contenu_id, v_slot.contenu_id, v_slot.valeur_tirage,
              (select bv.valeur from bleo_valeurs bv where bv.contenu_id = rc.contenu_id and bv.langue = v_slot.langue));
      update fc_plan set contenu_id = rc.contenu_id, theme = rc.theme, protege = true where id = v_slot.id;
      update fc_cap set pris = pris + 1 where label_id = rc.label_id;
      v_pris := v_pris + 1;
    end loop;
  end loop;

  if p_appliquer then
    update bleo_ombre_passages o
       set contenu_id = r.contenu_id, valeur_tirage = r.valeur, categorie = 'recolte', relache = null
      from fc_res r
     where o.id = r.ombre_id;
    insert into bleo_chauds_places (run_id, ombre_id, jour, compte_id, langue, contenu_id,
                                    contenu_remplace_id, valeur_remplacee, valeur)
    select v_run, r.ombre_id, v_jour, r.compte_id, r.langue, r.contenu_id, r.remplace_id, r.valeur_remplacee, r.valeur
      from fc_res r;
  end if;

  return jsonb_build_object(
    'run_id', v_run,
    'jour_vise', v_jour,
    'applique', p_appliquer,
    'chauds', (select count(*) from fc_chauds),
    'places', (select count(*) from fc_res),
    'contenus_places', (select count(distinct contenu_id) from fc_res),
    'langues_sans_creneau', v_sans_creneau,
    'plafond_label_atteint', v_plafond_label,
    'valeur_remplacee_mediane', (select round(percentile_cont(0.5) within group (order by valeur_remplacee)::numeric, 2) from fc_res),
    'par_label', (select coalesce(jsonb_object_agg(l.nom, z.n), '{}'::jsonb)
                    from (select ch.label_id, count(*) as n from fc_res r join fc_chauds ch on ch.contenu_id = r.contenu_id
                           group by 1) z
                    join labels l on l.id = z.label_id),
    'par_langue', (select coalesce(jsonb_object_agg(langue, n), '{}'::jsonb)
                     from (select langue, count(*) as n from fc_res group by 1) z)
  );
end;
$function$;

revoke execute on function public.bleo_chauds_reserver(uuid, boolean) from public, anon;
comment on function public.bleo_chauds_reserver(uuid, boolean) is
  'BLEO (1046) : dans le plan d''un tirage fini, chaque contenu chaud prend des créneaux de son label dans ses langues neuves (reglages.bleo.flux_tendu.reservation). p_appliquer = false : à blanc, rien n''est écrit.';

-- 6. Le bilan.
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
  ), pl as (
    select cp.jour - 1 as jour, p.id as passage_id, p.statut, p.vues, p.publie_at
      from bleo_chauds_places cp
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
  'BLEO (1046) : par jour de tirage, les contenus chauds repérés (texte + banque, livrés), les créneaux réservés pour le lendemain, servis, publiés, mûrs, à 10 k et à 25 k.';

-- 7. Le cron de 14 h : repérage avant le tirage, réservation après (si allumée), chacun protégé.
create or replace function public.bleo_tirage_cron()
returns jsonb
language plpgsql
set search_path to 'public'
as $function$
declare
  v_paris timestamp := now() at time zone 'Europe/Paris';
  v_demain date := (now() at time zone 'Europe/Paris')::date + 1;
  v_mode text;
  v_nouveaux jsonb;
  v_res jsonb;
  v_chauds jsonb;
  v_reserve jsonb;
begin
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'bleo : réservé aux admins' using errcode = '42501';
  end if;
  select valeur->>'mode' into v_mode from reglages where cle = 'bleo';
  if coalesce(v_mode, 'off') not in ('ombre', 'actif') then
    return jsonb_build_object('ignore', 'mode ' || coalesce(v_mode, 'off'));
  end if;
  if extract(hour from v_paris) <> 14 then
    return jsonb_build_object('ignore', 'hors heure');
  end if;
  -- Seul un tirage commencé à 14 h (heure de Paris) compte : un essai lancé à la
  -- main à une autre heure ne bloque pas le tirage officiel (0638).
  if exists (select 1 from bleo_runs
              where jour_vise = v_demain and fini_le is not null and erreur is null
                and extract(hour from demarre_le at time zone 'Europe/Paris') = 14) then
    return jsonb_build_object('jour_vise', v_demain, 'deja', true);
  end if;
  -- 1046 : les contenus chauds des relevés de la nuit. Une erreur ici n'arrête pas le tirage.
  begin
    v_chauds := public.bleo_chauds_reperer();
  exception when others then
    v_chauds := jsonb_build_object('erreur', sqlerrm);
  end;
  v_nouveaux := public.bleo_nouveaux_avant_tirage();
  v_res := public.bleo_tirage(v_demain, v_mode);
  -- La trace dans le run lui-même (0641) : pg_cron ne garde pas la valeur de retour.
  if v_res ? 'run_id' then
    -- 1046 : les chauds réservent leurs langues neuves dans le plan, si la réservation est
    -- allumée. Une erreur annule la réservation seule et laisse le plan du tirage intact.
    begin
      if coalesce((select (valeur->'flux_tendu'->'reservation'->>'actif')::boolean
                     from reglages where cle = 'bleo'), false) then
        v_reserve := public.bleo_chauds_reserver((v_res->>'run_id')::uuid, true);
      else
        v_reserve := jsonb_build_object('eteinte', true);
      end if;
    exception when others then
      v_reserve := jsonb_build_object('erreur', sqlerrm);
    end;
    update bleo_runs
       set resume = coalesce(resume, '{}'::jsonb)
                    || jsonb_build_object('nouveaux_avant_tirage', v_nouveaux, 'chauds', v_chauds,
                                          'reservation', v_reserve)
     where id = (v_res->>'run_id')::uuid;
  end if;
  return v_res || jsonb_build_object('nouveaux_avant_tirage', v_nouveaux, 'chauds', v_chauds,
                                     'reservation', v_reserve);
end;
$function$;

-- 8. Les chauds des 10 derniers jours, pour que la fenêtre soit pleine dès le premier tirage.
select public.bleo_chauds_reperer(240);
