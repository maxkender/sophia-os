-- 0964 : questionnaire « top posters », 2e vague (Max, 05/12). Additif ; ne touche qu'au questionnaire, à son
-- pop-up et à son bonus. Rien n'est envoyé ici : le pop-up ne part qu'à l'appel de questionnaire_vague2_envoyer.
-- 1. Le bonus promis est porté par le pop-up (questionnaire_popups.bonus) : 3 $ pour la 2e vague. Les pop-ups déjà
--    envoyés restent à null, donc au bonus du questionnaire (5 $, questionnaires.bonus inchangé).
-- 2. questionnaire_bonus_creer : le montant = coalesce(pop-up, questionnaire) ; le plafond est par vague :
--      vague 1 (pop-up sans bonus propre)  : 150 $ au total, comme avant (0792) ;
--      vague 2 (pop-up avec bonus propre)  : 90 $ au total (30 × 3 $).
--    Le canal reste celui de 0937 : 'mellow' ou 'ruul' selon profiles.canal_paie, sinon 'upwork' (le lot Mellow
--    prend les bonus 'mellow' d'un posteur Mellow : mellow_lot_preparer, 0932). Rend aussi le montant.
-- 3. questionnaire_popup_mien : le bonus de CE pop-up (coalesce(pop-up, questionnaire)).
-- 4. questionnaire_vague2_cibles(slug, n) : les n meilleurs posteurs actifs jamais ciblés (aucun pop-up, quel que
--    soit le questionnaire, aucune réponse), même classement que questionnaire_cibles (0791) : posts publiés de J-15
--    à J-2, au moins 7 posts, vues médianes puis % de posts viraux. Sans les posteurs arrêtés (is_active faux,
--    relances_stop_at posé, liste « ne plus contacter »). Admin, lecture seule.
-- 5. questionnaire_vague2_envoyer(slug, posteurs, bonus) : le pop-up avec son bonus (service_role seulement) ;
--    refuse un posteur déjà ciblé, inactif, arrêté ou sur la liste « ne plus contacter » (rendu dans « refuses »).

-- 1.
alter table public.questionnaire_popups add column if not exists bonus numeric;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'questionnaire_popups_bonus_check') then
    alter table public.questionnaire_popups add constraint questionnaire_popups_bonus_check check (bonus is null or (bonus > 0 and bonus <= 5));
  end if;
end $$;
comment on column public.questionnaire_popups.bonus is
  '0964 : le bonus promis à ce posteur (vague 2 : 3 $). Null : celui du questionnaire (questionnaires.bonus, vague 1 : 5 $).';

-- 2. (sauvegarde de la version en place, 0792 + 0937, avant de la remplacer)
insert into public.fonctions_sauvegarde (nom, migration, def)
select 'public.questionnaire_bonus_creer(uuid)', '0964', pg_get_functiondef('public.questionnaire_bonus_creer(uuid)'::regprocedure)
 where not exists (select 1 from public.fonctions_sauvegarde s where s.nom = 'public.questionnaire_bonus_creer(uuid)' and s.migration = '0964');

create or replace function public.questionnaire_bonus_creer(p_reponse uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  r public.questionnaire_reponses;
  v_bonus_popup numeric;
  v_cible boolean;
  v_existant numeric;
  v_montant numeric;
  v_canal text;
  v_id uuid;
  v_lundi date;
  v_total numeric;
  v_plafond numeric;
begin
  if coalesce(auth.role(), '') in ('anon', 'authenticated') then raise exception 'réservé à la fonction questionnaire'; end if;
  select * into r from public.questionnaire_reponses where id = p_reponse;
  if r.id is null or r.termine_at is null or r.poster_id is null then return jsonb_build_object('ok', false, 'raison', 'non terminé ou non relié'); end if;
  -- Seulement les posteurs ciblés (pop-up envoyé) ; 0964 : le bonus promis par son pop-up, sinon celui du questionnaire.
  select true, pp.bonus into v_cible, v_bonus_popup from public.questionnaire_popups pp where pp.slug = r.slug and pp.poster_id = r.poster_id;
  if not coalesce(v_cible, false) then return jsonb_build_object('ok', false, 'raison', 'pas ciblé'); end if;
  select coalesce(v_bonus_popup, q.bonus) into v_montant from public.questionnaires q where q.slug = r.slug;
  if coalesce(v_montant, 0) <= 0 then return jsonb_build_object('ok', false, 'raison', 'pas de bonus'); end if;
  -- Un seul bonus par posteur : celui qui existe déjà est rendu (avec son montant).
  select id, lundi_bonus, montant into v_id, v_lundi, v_existant from public.bonus
   where poster_id = r.poster_id and type = 'questionnaire' and statut <> 'retire' limit 1;
  if v_id is not null then
    v_montant := v_existant;
  else
    perform pg_advisory_xact_lock(hashtext('questionnaire_bonus'));
    -- 0964 : plafond par vague. Vague 2 = posteurs dont un pop-up porte un bonus propre ; vague 1 = les autres.
    if v_bonus_popup is null then
      v_plafond := 150; -- vague 1 (Max, 20/11)
      select coalesce(sum(b.montant), 0) into v_total from public.bonus b
       where b.type = 'questionnaire' and b.statut <> 'retire'
         and not exists (select 1 from public.questionnaire_popups x where x.poster_id = b.poster_id and x.bonus is not null);
    else
      v_plafond := 90; -- vague 2 : 30 × 3 $ (Max, 05/12)
      select coalesce(sum(b.montant), 0) into v_total from public.bonus b
       where b.type = 'questionnaire' and b.statut <> 'retire'
         and exists (select 1 from public.questionnaire_popups x where x.poster_id = b.poster_id and x.bonus is not null);
    end if;
    if v_total + v_montant > v_plafond then
      return jsonb_build_object('ok', false, 'raison', format('plafond de %s $ atteint', v_plafond));
    end if;
    v_lundi := public.questionnaire_lundi_suivant((now() at time zone 'Europe/Paris')::date);
    select case when p.canal_paie in ('ruul', 'mellow') then p.canal_paie else 'upwork' end /* 0937 */ into v_canal
      from public.profiles p where p.id = r.poster_id;
    -- Validé d'avance par Max (20/11) : il part avec la paie du lundi (Upwork : bonus du lundi ; Ruul : lot Ruul ;
    -- Mellow : lot Mellow).
    insert into public.bonus (poster_id, type, lundi_bonus, periode_debut, periode_fin, detail, quantite, montant, statut, raison, canal_paie,
                              valide_at, valide_par)
    values (r.poster_id, 'questionnaire', v_lundi, v_lundi, v_lundi, 'Bonus questionnaire', 1, v_montant, 'a_valider',
            'Questionnaire: thank you for your answers', coalesce(v_canal, 'upwork'), now(), 'dde5916a-89b8-4fc3-897b-dc7f0d88e20e')
    on conflict do nothing
    returning id into v_id;
    if v_id is null then
      select id, lundi_bonus, montant into v_id, v_lundi, v_montant from public.bonus
       where poster_id = r.poster_id and type = 'questionnaire' and statut <> 'retire' limit 1;
    end if;
  end if;
  update public.questionnaire_reponses set bonus_id = v_id where id = r.id and bonus_id is distinct from v_id;
  return jsonb_build_object('ok', v_id is not null, 'lundi', v_lundi, 'bonus_id', v_id, 'montant', v_montant,
                            'canal', (select b.canal_paie from public.bonus b where b.id = v_id));
end;
$$;
revoke all on function public.questionnaire_bonus_creer(uuid) from public, anon, authenticated;
grant execute on function public.questionnaire_bonus_creer(uuid) to service_role;

-- 3. Le pop-up du posteur connecté : le bonus de son pop-up (0964), le reste comme 0792.
create or replace function public.questionnaire_popup_mien()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object('slug', q.slug, 'titre', q.titre, 'bonus', coalesce(pp.bonus, q.bonus), 'jeton', pp.jeton,
           'langue', coalesce((select c.langue from public.comptes c where c.poster_id = auth.uid() and c.is_active
                                  and coalesce(c.type_compte, 'perso') = 'perso' order by c.created_at limit 1), 'en'),
           'nb_comptes', (select count(*) from public.comptes c where c.poster_id = auth.uid() and c.is_active
                            and coalesce(c.type_compte, 'perso') = 'perso'),
           'plus_tard_restants', greatest(0, 3 - pp.plus_tard_n))
    from public.questionnaire_popups pp
    join public.questionnaires q on q.slug = pp.slug and q.actif
   where pp.poster_id = auth.uid() and pp.repondu_at is null and pp.plus_tard_n < 3
     and (pp.plus_tard_at is null or pp.plus_tard_at < now() - interval '20 hours')
     and not exists (select 1 from public.questionnaire_reponses r where r.slug = pp.slug and r.poster_id = auth.uid() and r.termine_at is not null)
   order by pp.cree_at desc limit 1;
$$;
revoke execute on function public.questionnaire_popup_mien() from public, anon;
grant execute on function public.questionnaire_popup_mien() to authenticated;

-- 4. Les cibles de la 2e vague. Le classement est celui de questionnaire_cibles (0791), recopié tel quel
--    (fenêtre, médiane par langue, seuil viral, 7 posts au moins, ordre), puis limité aux posteurs jamais ciblés.
create or replace function public.questionnaire_vague2_cibles(p_slug text, p_n integer default 30)
returns table (poster_id uuid, nom text, comptes text, canal_paie text, langue text, rang integer, vues_mediane integer,
               pct_viraux integer, posts integer)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'réservé à l''admin' using errcode = '42501'; end if;
  if not exists (select 1 from public.questionnaires q where q.slug = p_slug) then raise exception 'questionnaire introuvable : %', p_slug; end if;
  return query
  with b as (select (now() at time zone 'Europe/Paris')::date - 15 as d1, (now() at time zone 'Europe/Paris')::date - 2 as d2),
  posteurs as (
    select p.id, p.canal_paie, coalesce(nullif(btrim(concat_ws(' ', p.prenom, p.nom)), ''), p.email) as nom
      from public.profiles p join public.user_roles ur on ur.user_id = p.id and ur.role = 'poster'
     where p.is_active
       and p.relances_stop_at is null
       and not public.ne_plus_contacter_bloque(p.id)
       -- Jamais ciblé : aucun pop-up (tous questionnaires), aucune réponse reliée.
       and not exists (select 1 from public.questionnaire_popups pp where pp.poster_id = p.id)
       and not exists (select 1 from public.questionnaire_reponses qr where qr.poster_id = p.id)
  ),
  cpt as (
    select c.* from public.comptes c join posteurs p on p.id = c.poster_id
     where c.is_active and coalesce(c.type_compte, 'perso') = 'perso'
  ),
  -- La médiane de chaque langue : sur tous les posts (comme 0791), pas seulement ceux des posteurs éligibles.
  ml as (
    select pa.langue, percentile_cont(0.5) within group (order by pa.vues) as med
      from public.passages pa cross join b
     where pa.date_publication_prevue between b.d1 and b.d2 and pa.publie_url is not null and pa.vues is not null
     group by pa.langue
  ),
  st as (
    select c.poster_id, percentile_cont(0.5) within group (order by pa.vues) as vues_med, count(*) as n,
           count(*) filter (where pa.vues > 0 and pa.vues >= 5 * coalesce(ml.med, 0)) as viraux
      from cpt c join public.passages pa on pa.compte_id = c.id cross join b
      left join ml on ml.langue = pa.langue
     where pa.date_publication_prevue between b.d1 and b.d2 and pa.publie_url is not null and pa.vues is not null
     group by c.poster_id
  ),
  cl as (
    select st.*, row_number() over (order by st.vues_med desc, st.viraux::numeric / st.n desc)::int as rg
      from st where st.n >= 7
  )
  select p.id, p.nom,
         (select string_agg('@' || regexp_replace(c.handle_tiktok, '^@+', ''), ', ' order by c.created_at) from cpt c where c.poster_id = p.id),
         coalesce(p.canal_paie, 'upwork'),
         coalesce((select c.langue from cpt c where c.poster_id = p.id order by c.created_at limit 1), 'en'),
         cl.rg, round(cl.vues_med)::int,
         case when cl.n > 0 then round(100.0 * cl.viraux / cl.n)::int end, cl.n::int
    from posteurs p join cl on cl.poster_id = p.id
   where cl.rg <= greatest(coalesce(p_n, 30), 0)
   order by cl.rg;
end;
$$;
revoke all on function public.questionnaire_vague2_cibles(text, integer) from public, anon;
grant execute on function public.questionnaire_vague2_cibles(text, integer) to authenticated;

-- 5. L'envoi de la 2e vague (service_role seulement : jamais depuis le navigateur). Comme questionnaire_popup_envoyer
--    (0717), mais avec le bonus du pop-up, et jamais pour un posteur déjà ciblé (pas de « renvoi »).
create or replace function public.questionnaire_vague2_envoyer(p_slug text, p_posters uuid[], p_bonus numeric)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_refuses jsonb;
  v_ok uuid[];
  n integer;
begin
  if coalesce(auth.role(), '') in ('anon', 'authenticated') then raise exception 'réservé au service'; end if;
  if not exists (select 1 from public.questionnaires where slug = p_slug and actif) then
    return jsonb_build_object('ok', false, 'error', 'questionnaire introuvable ou fermé');
  end if;
  if p_bonus is null or p_bonus <= 0 or p_bonus > 5 then return jsonb_build_object('ok', false, 'error', 'bonus entre 0 et 5 $'); end if;
  if coalesce(cardinality(p_posters), 0) = 0 then return jsonb_build_object('ok', false, 'error', 'aucun posteur'); end if;
  if cardinality(p_posters) > 30 then return jsonb_build_object('ok', false, 'error', '30 posteurs au plus'); end if;

  with demandes as (select distinct unnest(p_posters) as id),
  verdict as (
    select d.id,
           case when p.id is null then 'inconnu'
                when not p.is_active then 'inactif'
                when p.relances_stop_at is not null then 'arrêté (STOP)'
                when public.ne_plus_contacter_bloque(p.id) then 'ne plus contacter'
                when exists (select 1 from public.questionnaire_popups pp where pp.poster_id = d.id) then 'déjà ciblé (pop-up)'
                when exists (select 1 from public.questionnaire_reponses qr where qr.poster_id = d.id) then 'déjà répondu'
           end as raison
      from demandes d left join public.profiles p on p.id = d.id
  )
  select coalesce(jsonb_agg(jsonb_build_object('poster_id', v.id, 'raison', v.raison)) filter (where v.raison is not null), '[]'::jsonb),
         coalesce(array_agg(v.id) filter (where v.raison is null), '{}'::uuid[])
    into v_refuses, v_ok
    from verdict v;

  insert into public.questionnaire_popups (slug, poster_id, cree_par, bonus)
  select p_slug, x, auth.uid(), p_bonus from unnest(v_ok) x
  on conflict (slug, poster_id) do nothing;
  get diagnostics n = row_count;
  return jsonb_build_object('ok', true, 'envoyes', n, 'bonus', p_bonus, 'refuses', v_refuses);
end;
$$;
revoke all on function public.questionnaire_vague2_envoyer(text, uuid[], numeric) from public, anon, authenticated;
grant execute on function public.questionnaire_vague2_envoyer(text, uuid[], numeric) to service_role;

notify pgrst, 'reload schema';
