-- 1131 · Le Kill du samedi voit les fantômes (les comptes passés inactifs le mercredi par 1129).
--
-- ✅ APPLIQUÉE le 17/12 vers 23 h 30 au go d'Adrien, juste après 1129 (la table comptes_inactivations_auto doit
-- exister). Le 1er samedi avec les fantômes : le 19/12.
--
-- TEST À BLANC du 17/12 vers 23 h : 1129 + 1131 appliquées dans une transaction annulée à la fin (rien n'est resté),
-- 1129 lancée comme le mercredi 16/12, puis le contrôle du samedi 19/12 :
--   * 923 fantômes (A 138, B 785), 923 posteurs, dont 918 n'ont pas d'autre compte actif. Mellow 835 (799 dossiers
--     pas « prêts »), Upwork 82, Ruul 6.
--   * Contrôle du samedi sans les fantômes : absent 239, première semaine 105, anciens 1. Avec : absent 103,
--     fantome 137, première semaine 105, anciens 1. Les fantômes A quittent « absent » pour « fantome ».
--   * Masterlist : 2 049 lignes, les 923 fantômes y sont tous (aucun ne manque), avec leurs extras. Ce qui serait
--     pré-coché, avec les règles de la page déjà en place : B du 14/12 (376) Keep ; B plus anciens (409) et A plus
--     anciens (~54) « Kill & don't pay » (règle « n'a jamais démarré », 0494, déjà vraie aujourd'hui) ; A du 14/12
--     (84) Kill. Les mêmes comptes qu'aujourd'hui, avec les mêmes choix : ils sont juste rangés à part.
--   * Kill d'un fantôme Upwork seul : compte « ne pas renouveler », arrêt fait, profil désactivé, arrêt kill_samedi ;
--     le passage suivant de 1129 note la ligne « coupée » ; la réactivation ne le regarde plus.
--   * La réactivation à blanc en voyait 13 « a publié » : des jours de panne comptés comme faits (credite_raison),
--     pas des posts. Corrigé dans 1129 : seule une vraie publication réactive.
--
-- Adrien, 17/12 : « prépare l'adaptation du Kill du samedi pour qu'il voie aussi les comptes coupés ? = ouiiii !
-- Mais attention différence entre compte "inactif" et coupé. Genre inactif c'est genre un fantôme ».
--
-- DEUX MOTS, DEUX ÉTATS.
--   * FANTÔME : un compte passé inactif par la règle du mercredi (1129). Mis de côté : il ne reçoit plus de posts,
--     ne compte plus dans les pods ni les stats, mais rien d'autre ne bouge (profil, contrat, paie, Slack). Il peut
--     revenir : réactivation automatique (il publie malgré tout, dossier Mellow prêt, départ reporté, attente levée)
--     ou à la main.
--   * COUPÉ : le Kill du samedi a décidé « Kill » pour ce fantôme. C'est l'arrêt normal (ckd_decider →
--     ckd_arreter_comptes : contrat Upwork, Mellow / Ruul, Slack, profil s'il n'a plus de compte actif). 1129 note
--     alors coupe_at sur sa ligne et ne le réactive plus jamais.
--   La règle « inactif » qui existait déjà (posteurs_inactifs, 0385 : aucun post depuis lundi, message du mercredi
--   sans réponse) reste telle quelle : elle parle de POSTEURS encore actifs, pas des fantômes.
--
-- LE PROBLÈME. Le samedi ne regardait que les comptes actifs : Check, Kill or Double (ckd_calculer,
-- ckd_calculer_inactifs) et la masterlist (semaine_comptes, semaine_extras). Un fantôme y aurait disparu : pas de
-- Kill, donc pas d'arrêt, et son contrat (milestone Upwork financée, Mellow, Ruul) resterait ouvert.
--
-- CE QUI CHANGE (le samedi seulement ; la semaine et le jeudi ne bougent pas) :
--   1. Une règle « fantome » dans ckd_propositions (Kill ou Garder, comme absent / inactif).
--   2. ckd_fantomes(jour) : les fantômes encore ouverts au jour du samedi, avec leur règle du mercredi (A : a reçu des
--      posts sans en publier ; B : n'a jamais reçu de post), et la proposition :
--        A → Kill (comme aujourd'hui : un compte actif à 0 post est proposé au Kill le samedi), sauf si Max l'a
--            gardé (« Garder ») un des 14 derniers jours ;
--        B → Keep (comme aujourd'hui : un compte sans aucun post n'a pas de proposition ; la masterlist propose
--            quand même « Kill & don't pay » au posteur qui n'a jamais démarré depuis plus d'une semaine, 0494).
--      Jamais : les posteurs suivis à part sur le Hub Ruul, en attente (1128), déjà en « ne pas renouveler » ou
--      avec un arrêt en cours.
--   3. Le contrôle du samedi (ckd_controle) ajoute les fantômes A en règle « fantome », action Kill.
--   4. La masterlist du samedi (semaine_comptes, semaine_extras) montre aussi les fantômes, dès que le contrôle du
--      samedi de la semaine existe (avant, rien ne change : le jeudi ne les voit pas). La page les range dans leur
--      onglet « Fantômes ». Un fantôme coupé (Kill décidé) sort de la liste, comme un compte actif coupé.
--      ckd_fantomes_semaine(lundi) donne la liste et le détail à la page.
--   5. samedi_choisir accepte un fantôme : son Kill choisi dans la masterlist (B, ou A gardé puis coupé) part en
--      règle « fantome ».
--
-- semaine_comptes et semaine_extras : seul leur filtre des comptes change. Plutôt que recopier ces deux longues
-- fonctions (d'autres sessions les modifient), la migration relit leur définition en base, remplace ce filtre et
-- s'arrête si elle ne le trouve pas exactement une fois. La fonction réécrite garde ses droits.
--
-- Retour arrière : remettre le filtre « c.is_active » / « co.is_active » dans semaine_comptes / semaine_extras
-- (enlever « or … ckd_fantomes_semaine … /* 1131 */ »), ckd_controle et samedi_choisir sans leur bloc 1131, puis
-- drop des fonctions ckd_fantomes, ckd_fantomes_semaine, ckd_calculer_fantomes. Les propositions « fantome » déjà
-- décidées restent (la contrainte peut garder la valeur).

-- ---------------------------------------------------------------------------
-- 1. La règle « fantome »
-- ---------------------------------------------------------------------------
alter table public.ckd_propositions drop constraint if exists ckd_propositions_regle_check;
alter table public.ckd_propositions add constraint ckd_propositions_regle_check
  check (regle = any (array['jeudi', 'premiere_semaine', 'anciens', 'doubler', 'absent', 'inactif', 'fantome']));

create or replace function public.ckd_decisions_permises(p_regle text)
 returns text[]
 language sql
 immutable
as $function$
  select case p_regle
    when 'jeudi'            then array['nudge', 'recreer', 'rien']
    when 'absent'           then array['ne_pas_renouveler', 'garder']
    when 'premiere_semaine' then array['ne_pas_renouveler', 'garder']
    when 'anciens'          then array['recreer', 'ne_pas_renouveler', 'garder']
    when 'doubler'          then array['doubler', 'pas_maintenant']
    when 'inactif'          then array['ne_pas_renouveler', 'garder']
    when 'fantome'          then array['ne_pas_renouveler', 'garder']   -- 1131
    else array[]::text[]
  end
$function$;

-- ---------------------------------------------------------------------------
-- 2. Les fantômes au jour du samedi
-- ---------------------------------------------------------------------------
create or replace function public.ckd_fantomes(p_jour date)
returns table(compte_id uuid, poster_id uuid, regle_mercredi text, fantome_depuis date, proposition text,
              garde_le date, posts_recus integer, premier_jour date, cohorte_lundi date, canal text,
              mellow_pret boolean, warmup_commence boolean, autres_comptes_actifs integer)
language plpgsql
stable
security definer
set search_path = public
as $$
#variable_conflict use_column
begin
  if coalesce(auth.role(), '') in ('anon', 'authenticated') and not public.is_admin() then
    raise exception 'ckd_fantomes : réservé à l''admin';
  end if;
  return query
  select c.id, c.poster_id, i.regle, i.jour,
         case when i.regle = 'assigne_sans_post' and g.garde_le is null then 'kill' else 'keep' end,
         g.garde_le,
         (select count(*) from public.passages p
           where p.compte_id = c.id and not coalesce(p.est_rappel, false) and p.statut::text <> 'brouillon')::int,
         nullif(i.detail->>'premier_jour', '')::date,
         pr.cohorte_lundi, pr.canal_paie,
         (select m.pret from public.mellow_posteurs m where m.poster_id = c.poster_id limit 1),
         c.warmup_started_at is not null,
         (select count(*) from public.comptes c2 where c2.poster_id = c.poster_id and c2.is_active and c2.id <> c.id)::int
    from public.comptes_inactivations_auto i
    join public.comptes c on c.id = i.compte_id
    join public.profiles pr on pr.id = c.poster_id
    -- « Garder » au Kill du samedi pour ce fantôme dans les 14 derniers jours : Keep proposé, plus Kill.
    left join lateral (
      select max((o.decision_at at time zone 'Europe/Paris')::date) as garde_le
        from public.ckd_propositions o
       where o.compte_id = c.id and o.regle = 'fantome' and o.decision = 'garder' and o.decision_at > p_jour - 14
    ) g on true
   where i.reactive_at is null and i.coupe_at is null
     and i.jour < p_jour
     and not c.is_active
     and c.type_compte = 'perso'
     and not coalesce(c.non_renouveler, false)
     and coalesce(pr.is_active, true)
     and not exists (select 1 from public.hub_posteurs h where h.profile_id = c.poster_id and h.exclu_suivi /* 0575 */)
     and not exists (select 1 from public.posteurs_attente a where a.poster_id = c.poster_id and a.leve_at is null)
     and not exists (select 1 from public.ckd_arrets a where a.compte_id = c.id and a.fait_at is null and a.annule_at is null);
end;
$$;
revoke all on function public.ckd_fantomes(date) from public, anon;
grant execute on function public.ckd_fantomes(date) to authenticated, service_role;
comment on function public.ckd_fantomes(date) is
  '1131 : les fantômes (comptes passés inactifs par 1129, ni réactivés ni coupés) au jour du samedi, avec la proposition du Kill : A (assigne_sans_post) Kill sauf « Garder » dans les 14 jours, B (jamais_demarre) Keep.';

-- La liste de la masterlist : les fantômes du samedi de la semaine, seulement une fois son contrôle calculé.
create or replace function public.ckd_fantomes_semaine(p_lundi date)
returns table(compte_id uuid, poster_id uuid, regle_mercredi text, fantome_depuis date, proposition text,
              garde_le date, posts_recus integer, premier_jour date, cohorte_lundi date, canal text,
              mellow_pret boolean, warmup_commence boolean, autres_comptes_actifs integer)
language plpgsql
stable
security definer
set search_path = public
as $$
#variable_conflict use_column
begin
  if coalesce(auth.role(), '') in ('anon', 'authenticated') and not public.is_admin() then
    raise exception 'ckd_fantomes_semaine : réservé à l''admin';
  end if;
  return query
  select f.*
    from (select ct.jour from public.ckd_controles ct
           where ct.type = 'samedi' and ct.jour between p_lundi and p_lundi + 6
           order by ct.jour desc limit 1) k
   cross join lateral public.ckd_fantomes(k.jour) f;
end;
$$;
revoke all on function public.ckd_fantomes_semaine(date) from public, anon;
grant execute on function public.ckd_fantomes_semaine(date) to authenticated, service_role;
comment on function public.ckd_fantomes_semaine(date) is
  '1131 : les fantômes montrés par la masterlist de la semaine (ckd_fantomes du samedi), vide tant que le contrôle du samedi n''est pas calculé.';

-- ---------------------------------------------------------------------------
-- 3. Le contrôle du samedi : les fantômes A en Kill
-- ---------------------------------------------------------------------------
create or replace function public.ckd_calculer_fantomes(p_ctrl uuid, p_jour date)
returns table(regle text, action text, compte_id uuid, poster_id uuid, hm_id uuid, pays text, langue text,
              label_id uuid, application text, donnees jsonb)
language sql
stable
security definer
set search_path = public
as $$
  select 'fantome'::text, 'ne_pas_renouveler'::text, f.compte_id, f.poster_id, pr.manager_id, c.pays, c.langue,
         null::uuid, public.application_principale(c.parts_applications),
         jsonb_build_object(
           'handle', c.handle_tiktok,
           'motifs', jsonb_build_array('fantome'),
           'regle_mercredi', f.regle_mercredi,
           'fantome_depuis', f.fantome_depuis,
           'posts_recus', f.posts_recus,
           'premier_jour', f.premier_jour,
           'cohorte_lundi', f.cohorte_lundi,
           'canal', f.canal,
           'mellow_pret', f.mellow_pret,
           'warmup_commence', f.warmup_commence,
           'autres_comptes_actifs', f.autres_comptes_actifs,
           'periode', jsonb_build_object('publies', 0, 'attendus', f.posts_recus))
    from public.ckd_fantomes(p_jour) f
    join public.comptes c on c.id = f.compte_id
    join public.profiles pr on pr.id = f.poster_id
   where f.proposition = 'kill'
     and not exists (select 1 from public.ckd_propositions p
                      where p.controle_id = p_ctrl and p.compte_id = f.compte_id and p.action = 'ne_pas_renouveler');
$$;
revoke all on function public.ckd_calculer_fantomes(uuid, date) from public, anon, authenticated;
grant execute on function public.ckd_calculer_fantomes(uuid, date) to service_role;

create or replace function public.ckd_controle(p_type text, p_jour date default null::date)
 returns integer
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  v_jour date;
  v_ctrl uuid;
  v_n    integer;
begin
  if coalesce(auth.role(), '') in ('anon', 'authenticated') and not public.is_admin() then
    raise exception 'ckd_controle : réservé à l''admin';
  end if;
  v_jour := coalesce(p_jour, public.ckd_jour_controle(p_type, (now() at time zone 'Europe/Paris')::date));

  insert into public.ckd_controles as k (type, jour, lance_par)
  values (p_type, v_jour, auth.uid())
  on conflict (type, jour) do update set lance_at = now(), lance_par = excluded.lance_par
  returning k.id into v_ctrl;

  delete from public.ckd_propositions where controle_id = v_ctrl and decision is null;

  insert into public.ckd_propositions
    (controle_id, type, jour, regle, action, compte_id, poster_id, hm_id, pays, langue, label_id, application, donnees)
  select v_ctrl, p_type, v_jour, c.regle, c.action, c.compte_id, c.poster_id, c.hm_id, c.pays, c.langue,
         c.label_id, c.application, c.donnees
    from public.ckd_calculer(p_type, v_jour) c
   -- 28 oct. (0396) : le Nudge du jeudi n'existe plus, le jeudi ne propose que Recréer.
   where not (p_type = 'jeudi' and c.action = 'nudge')
  on conflict (compte_id, regle, jour) do nothing;

  -- v3 (0385) : les inactifs, proposés en Kill le samedi.
  if p_type = 'samedi' then
    insert into public.ckd_propositions
      (controle_id, type, jour, regle, action, compte_id, poster_id, hm_id, pays, langue, label_id, application, donnees)
    select v_ctrl, p_type, v_jour, c.regle, c.action, c.compte_id, c.poster_id, c.hm_id, c.pays, c.langue,
           c.label_id, c.application, c.donnees
      from public.ckd_calculer_inactifs(v_ctrl, v_jour) c
    on conflict (compte_id, regle, jour) do nothing;

    -- 1131 : les fantômes (comptes passés inactifs le mercredi, 1129) qui ont reçu des posts sans en publier.
    insert into public.ckd_propositions
      (controle_id, type, jour, regle, action, compte_id, poster_id, hm_id, pays, langue, label_id, application, donnees)
    select v_ctrl, p_type, v_jour, c.regle, c.action, c.compte_id, c.poster_id, c.hm_id, c.pays, c.langue,
           c.label_id, c.application, c.donnees
      from public.ckd_calculer_fantomes(v_ctrl, v_jour) c
    on conflict (compte_id, regle, jour) do nothing;
  end if;

  select count(*) into v_n from public.ckd_propositions where controle_id = v_ctrl;
  update public.ckd_controles set nb_propositions = v_n where id = v_ctrl;
  return v_n;
end;
$function$;

-- ---------------------------------------------------------------------------
-- 4. La masterlist du samedi montre aussi les fantômes
-- ---------------------------------------------------------------------------
do $patch$
declare
  v_def text;
  v_old text;
  v_new text;
begin
  -- semaine_comptes : les comptes de la masterlist
  v_def := pg_get_functiondef('public.semaine_comptes(date, date)'::regprocedure);
  if position('/* 1131 */' in v_def) = 0 then
    v_old := 'where c.is_active and c.type_compte = ''perso''';
    v_new := 'where (c.is_active or c.id in (select f.compte_id from public.ckd_fantomes_semaine(p_lundi) f) /* 1131 */)'
             || ' and c.type_compte = ''perso''';
    if (length(v_def) - length(replace(v_def, v_old, ''))) / length(v_old) <> 1 then
      raise exception '1131 : le filtre des comptes de semaine_comptes a changé, migration à revoir';
    end if;
    execute replace(v_def, v_old, v_new);
  end if;

  -- semaine_extras : les contrats, messages, warm-up… des mêmes comptes
  v_def := pg_get_functiondef('public.semaine_extras(date)'::regprocedure);
  if position('/* 1131 */' in v_def) = 0 then
    v_old := 'where co.type_compte = ''perso'' and co.is_active';
    v_new := 'where co.type_compte = ''perso'''
             || ' and (co.is_active or co.id in (select f.compte_id from public.ckd_fantomes_semaine(p_lundi) f) /* 1131 */)';
    if (length(v_def) - length(replace(v_def, v_old, ''))) / length(v_old) <> 1 then
      raise exception '1131 : le filtre des comptes de semaine_extras a changé, migration à revoir';
    end if;
    execute replace(v_def, v_old, v_new);
  end if;
end;
$patch$;

-- ---------------------------------------------------------------------------
-- 5. Le Kill choisi dans la masterlist pour un fantôme
-- ---------------------------------------------------------------------------
create or replace function public.samedi_choisir(p_compte uuid, p_action text)
 returns uuid
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  v_lundi date := date_trunc('week', (now() at time zone 'Europe/Paris'))::date;
  v_ctrl  public.ckd_controles;
  v_regle text;
  v_id    uuid;
  v_fantome boolean;
  c       record;
begin
  if not public.is_admin_strict() then
    raise exception 'samedi_choisir : réservé à l''admin';
  end if;
  if p_action not in ('ne_pas_renouveler', 'doubler') then
    raise exception 'samedi_choisir : action % inconnue', p_action;
  end if;
  select * into v_ctrl from public.ckd_controles ct
   where ct.type = 'samedi' and ct.jour between v_lundi and v_lundi + 6
   order by ct.jour desc limit 1;
  if not found then
    raise exception 'samedi_choisir : le contrôle du samedi n''est pas encore calculé';
  end if;
  -- 1131 : le Kill d'un fantôme (1129) passe en règle « fantome ».
  v_fantome := p_action = 'ne_pas_renouveler'
               and exists (select 1 from public.ckd_fantomes(v_ctrl.jour) f where f.compte_id = p_compte);
  v_regle := case when p_action = 'doubler' then 'doubler' when v_fantome then 'fantome' else 'absent' end;

  select cp.id into v_id from public.ckd_propositions cp
   where cp.controle_id = v_ctrl.id and cp.compte_id = p_compte and cp.regle = v_regle and cp.decision is null
   limit 1;
  if v_id is not null then
    return v_id;
  end if;

  select co.id, co.poster_id, co.pays, co.langue, co.handle_tiktok, pr.manager_id,
         public.application_principale(co.parts_applications) as application
    into c
    from public.comptes co join public.profiles pr on pr.id = co.poster_id
   where co.id = p_compte and (co.is_active or v_fantome);
  if not found then
    raise exception 'samedi_choisir : compte introuvable ou inactif';
  end if;

  insert into public.ckd_propositions (controle_id, type, jour, regle, action, compte_id, poster_id, hm_id, pays, langue, application, donnees)
  values (v_ctrl.id, 'samedi', v_ctrl.jour, v_regle, p_action, c.id, c.poster_id, c.manager_id, c.pays, c.langue, c.application,
          jsonb_build_object('handle', c.handle_tiktok, 'manuel', true, 'motifs', '[]'::jsonb,
                             'choisi_par', auth.uid(), 'choisi_at', now()))
  on conflict (compte_id, regle, jour) do nothing
  returning id into v_id;
  if v_id is null then
    raise exception 'samedi_choisir : déjà décidé pour ce compte cette semaine';
  end if;
  return v_id;
end;
$function$;
