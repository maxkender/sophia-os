-- 11/12 (Max) : « il faut au moins 6 posts avec liens, si jamais tu vois pas, tu vérifies bien sur le tiktok et puis
-- tu paies pas ». À partir de la semaine du 07/12 : un compte n'est payé que s'il a au moins 6 posts dans la semaine
-- (lundi → dimanche), ou tous ses posts prévus s'il en avait moins de 6. Les posts comptés : le plus grand des deux,
-- liens collés ou posts vus sur son TikTok (relevé Apify fait après la fin de la semaine, table paie_verif_tiktok).
-- Pas de relevé lisible : le compte n'est pas payé automatiquement et la ligne passe « à voir ».
-- Pause (malade, absent) et application gelée : inchangés (payés).

create table if not exists public.paie_verif_tiktok (
  lundi date not null,
  compte_id uuid not null references public.comptes(id),
  handle text,
  statut text not null check (statut in ('poste', 'rien', 'echec')),
  posts_semaine int not null default 0,
  posts_lus int not null default 0,
  dernier_post timestamptz,
  erreur text,
  verifie_at timestamptz not null default now(),
  primary key (lundi, compte_id)
);
alter table public.paie_verif_tiktok enable row level security;
drop policy if exists paie_verif_tiktok_admin on public.paie_verif_tiktok;
create policy paie_verif_tiktok_admin on public.paie_verif_tiktok for select using (public.is_admin());

create or replace function public.paie_calculer_v3(p_lundi date)
 returns table(poster_id uuid, nb_comptes integer, comptes_payes integer, prevus integer, faits integer, manques integer, tarif numeric, retenue numeric, montant numeric, statut text, raison text, action text, detail_comptes jsonb)
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  with reg as (
    select (r->>'minimum_posts')::int as minimum,
           false as kill6,
           -- 1091 : la règle des 6 posts pour être payé, à partir de la semaine du 07/12/2026.
           (p_lundi >= date '2026-12-07') as six
      from (select public.paie_reglages() as r) x
  ),
  bornes as (
    select (p_lundi::timestamp at time zone 'Europe/Paris') as debut,
           ((p_lundi + 7)::timestamp at time zone 'Europe/Paris') as fin,
           (((p_lundi + 7)::timestamp + interval '10 hours') at time zone 'Europe/Paris') as coupure
  ),
  posteurs as (
    select pr.id, pr.is_active, pr.tarif_hebdo
      from public.profiles pr
     where exists (select 1 from public.user_roles r where r.user_id = pr.id and r.role = 'poster')
       and not exists (select 1 from public.hub_posteurs h where h.profile_id = pr.id and h.exclu_suivi) /* 0574 : les posteurs Ruul sont calculés comme les autres (payés par le lot Ruul) */
  ),
  -- 0793 : les comptes dont l'application était gelée dans la semaine.
  geles as materialized (
    select gs.compte_id from public.comptes_geles_semaine(p_lundi) gs
  ),
  comptes_semaine as (
    select c.id, c.poster_id, c.handle_tiktok,
           count(p.id)::int as attendus,
           -- Un post compte s'il a son lien. Prompt 21, U4 : sous la règle des 6, un lien
           -- « introuvable » ne compte qu'une fois confirmé (Needs you).
           (count(p.id) filter (where (p.publie_url is not null or p.credite_raison is not null)
                                  and (not rg.kill6 or p.resolution_statut is distinct from 'introuvable'
                                       or p.lien_confirme_at is not null)))::int as faits,
           (count(p.id) filter (where rg.kill6 and (p.publie_url is not null or p.credite_raison is not null) and p.resolution_statut = 'introuvable'
                                  and p.lien_confirme_at is null))::int as douteux,
           (c.is_active
             and ((c.warmup_ends_at > b.debut and c.warmup_ends_at <= b.fin + interval '1 day')
                  or (c.warmup_ends_at is null and c.created_at < b.debut
                      and c.created_at >= b.debut - interval '21 days'))) as en_warmup,
           exists (select 1 from geles gl where gl.compte_id = c.id) as gel
      from public.comptes c
      join posteurs po on po.id = c.poster_id
      cross join bornes b
      cross join reg rg
      left join public.passages p
        on p.compte_id = c.id
       and p.date_publication_prevue between p_lundi and p_lundi + 6
       and p.statut::text <> 'brouillon'
       and not coalesce(p.est_rappel, false)
     where c.type_compte = 'perso'
       and not public.paie_compte_exclu(c.id, p_lundi) /* 0999 */
     group by c.id, c.poster_id, c.handle_tiktok, c.is_active, c.created_at, c.warmup_ends_at, b.fin, b.debut
  ),
  tarifs as (
    select po.id as poster_id,
           public.posteur_tarif_semaine(po.id) /* 0867 */ as tarif,
           public.paie_rythme_contrat(po.id) as rythme,
           exists (select 1 from public.posteur_pauses pp cross join bornes b
                    where pp.poster_id = po.id and pp.debut < b.fin and pp.jusqu_au > b.debut) as pause
      from posteurs po
     where po.id in (select cs.poster_id from comptes_semaine cs)
  ),
  par_compte0 as (
    select cs.*, t.tarif, t.rythme, t.pause,
           greatest(cs.attendus - cs.faits, 0) as rates,
           -- 0793 : gelé ET sans aucun post assigné dans la semaine. Avec des posts assignés
           -- (avant le gel, ou après le « go »), la règle d'avant s'applique telle quelle.
           (cs.gel and cs.attendus = 0) as gele,
           (rg.kill6 and cs.attendus > 0 and cs.faits < rg.minimum and not t.pause) as moins6,
           -- 1091 : le relevé TikTok fait après la fin de la semaine (seul un relevé lisible compte).
           vt.statut as tiktok_statut,
           case when vt.statut in ('poste', 'rien') then vt.posts_semaine end as tiktok_posts,
           least(rg.minimum, cs.attendus) as seuil,
           rg.six
      from comptes_semaine cs
      join tarifs t on t.poster_id = cs.poster_id
      cross join reg rg
      cross join bornes b
      left join public.paie_verif_tiktok vt
        on vt.lundi = p_lundi and vt.compte_id = cs.id and vt.verifie_at >= b.fin
  ),
  par_compte1 as (
    select pc.*,
           greatest(pc.faits, coalesce(pc.tiktok_posts, 0)) as posts_vus,
           -- Sous le minimum (liens et TikTok) : ce compte n'est pas payé.
           (pc.six and pc.attendus > 0 and not pc.pause and not pc.gele
             and greatest(pc.faits, coalesce(pc.tiktok_posts, 0)) < pc.seuil) as sous6
      from par_compte0 pc
  ),
  par_compte as (
    select pc.*,
           -- Sous le minimum par les liens et TikTok pas lu : à voir (jamais payé tout seul).
           (pc.sous6 and pc.tiktok_posts is null) as tiktok_a_voir,
           ((pc.attendus > 0 and (pc.pause or (case when pc.six then not pc.sous6 else pc.faits > 0 end))) or pc.gele) as paye
      from par_compte1 pc
  ),
  agreg as (
    select pc.poster_id,
           max(pc.tarif) as tarif,
           max(pc.rythme) as rythme,
           bool_or(pc.pause) as pause,
           (count(*) filter (where pc.attendus > 0 or pc.gele))::int as nb_comptes,
           bool_or(pc.gele) as gele,
           (count(*) filter (where pc.paye))::int as comptes_payes,
           coalesce(sum(pc.attendus), 0)::int as prevus,
           coalesce(sum(pc.faits), 0)::int as faits,
           coalesce(sum(pc.rates), 0)::int as manques,
           (count(*) filter (where pc.attendus > 0 and pc.moins6))::int as comptes_moins6,
           (count(*) filter (where pc.sous6))::int as comptes_sous6,
           (count(*) filter (where pc.tiktok_a_voir))::int as comptes_tiktok_a_voir,
           coalesce(sum(pc.tarif) filter (where pc.paye), 0)::numeric as montant,
           bool_or(pc.en_warmup and pc.attendus = 0 and not pc.gele) as warmup,
           coalesce(jsonb_agg(jsonb_build_object(
             'compte_id', pc.id, 'handle', pc.handle_tiktok, 'attendus', pc.attendus, 'faits', pc.faits,
             'rates', pc.rates, 'retenue', 0, 'moins6', pc.moins6, 'douteux', pc.douteux,
             'montant', case when pc.paye and pc.tarif is not null then pc.tarif else 0 end,
             'gele', pc.gele,
             'warmup', pc.en_warmup and pc.attendus = 0 and not pc.gele,
             'sous6', pc.sous6, 'seuil', pc.seuil, 'tiktok_statut', pc.tiktok_statut, 'tiktok_posts', pc.tiktok_posts,
             'posts_vus', pc.posts_vus)
             order by pc.handle_tiktok) filter (where pc.attendus > 0 or pc.gele or (pc.en_warmup and pc.attendus = 0)), '[]'::jsonb)
             as detail
      from par_compte pc
     group by pc.poster_id
    having (count(*) filter (where pc.attendus > 0)) > 0 or bool_or(pc.en_warmup) or bool_or(pc.gele)
  ),
  etat as (
    select a.*, po.is_active,
           exists (select 1 from public.ckd_arrets ar
                     join public.comptes c on c.id = ar.compte_id
                    cross join bornes b
                   where c.poster_id = a.poster_id and ar.raison = 'ne_pas_renouveler'
                     and ar.annule_at is null
                     and coalesce(ar.fait_at, ar.prevu_at) >= b.debut
                     and coalesce(ar.fait_at, ar.prevu_at) <= b.coupure) as kill,
           exists (select 1 from public.paie_semaines ps
                    where ps.poster_id = a.poster_id and ps.semaine = p_lundi - 7
                      and ps.semaine_suivante_faite_at is not null) as deja_financee,
           (select count(*) from public.comptes c
             where c.poster_id = a.poster_id and c.type_compte = 'perso' and c.is_active
               and not public.paie_compte_exclu(c.id, p_lundi + 7) /* 0999 */
               and coalesce((select pj.premier_jour - (extract(isodow from pj.premier_jour)::int - 1)
                               from public.comptes_premier_jour pj where pj.compte_id = c.id),
                            (c.warmup_ends_at at time zone 'Europe/Paris')::date) <= p_lundi + 7)::int as n_suiv,
           -- 1005 : les comptes qui restent (actifs, sans arrêt jusqu'à la coupure). Le Kill d'un compte ne
           -- ferme le contrat que s'il n'en reste aucun.
           (select count(*) from public.comptes c cross join bornes b
             where c.poster_id = a.poster_id and c.type_compte = 'perso' and c.is_active
               and not public.paie_compte_exclu(c.id, p_lundi + 7)
               and not exists (select 1 from public.ckd_arrets ar2
                                where ar2.compte_id = c.id and ar2.annule_at is null
                                  and coalesce(ar2.fait_at, ar2.prevu_at) <= b.coupure))::int as n_restants
      from agreg a
      join posteurs po on po.id = a.poster_id
  ),
  decision as (
    select e.*,
           case
             when ((e.kill and e.n_restants = 0) or not e.is_active) and e.comptes_payes = 0 and e.deja_financee then 'annuler'
             when ((e.kill and e.n_restants = 0) or not e.is_active) and e.comptes_payes = 0 then 'rien'
             when ((e.kill and e.n_restants = 0) or not e.is_active) then 'kill'
             when e.nb_comptes > 0 and e.comptes_moins6 >= e.nb_comptes then 'kill'
             when e.nb_comptes = 0 or e.comptes_payes = 0 then 'rien'
             when e.rythme = 'legacy' then 'legacy'
             when e.rythme = 'a_verifier' then 'a_verifier'
             when e.n_suiv >= 2 and e.n_suiv > e.comptes_payes then 'modifier'
             else 'payer'
           end as action,
           array_remove(array[
             case when e.nb_comptes = 0 then 'Semaine de warm-up : rien à payer (la 1re semaine de posts le paie)' end,
             case when e.nb_comptes > 0 and e.faits = 0 and not e.pause and not e.gele and e.comptes_sous6 = 0 then '0 post avec lien dans la semaine : rien à payer' end,
             case when e.comptes_sous6 > 0 and e.comptes_tiktok_a_voir = 0
                  then 'Moins de 6 posts (liens et TikTok vérifié) : ' || e.comptes_sous6 || ' compte(s) non payé(s)' end,
             case when e.comptes_tiktok_a_voir > 0
                  then 'Moins de 6 liens et TikTok pas lu : ' || e.comptes_tiktok_a_voir || ' compte(s) non payé(s), à vérifier' end,
             case when e.gele then 'Application pas encore lancée (warm-up prolongé) : semaine payée' end,
             case when e.comptes_payes > 0 and e.tarif is null then 'Tarif à renseigner (pays hors zone de paie)' end,
             case when e.nb_comptes > 0 and e.comptes_moins6 >= e.nb_comptes and e.is_active and not e.kill
                  then 'Moins de 6 posts avec lien : Kill, semaine payée' end,
             case when e.comptes_moins6 > 0 and e.comptes_moins6 < e.nb_comptes
                  then 'Un compte sous les 6 posts : ce compte s''arrête, semaine suivante au tarif simple' end,
             case when e.pause then 'Pause (malade, absent) cette semaine : pas de Kill, semaine payée' end,
             case when e.kill and e.n_restants > 0 and e.is_active
                  then 'Kill d''un compte : les autres comptes continuent, contrat gardé' end,
             case when e.rythme = 'legacy' then 'Contrat Legacy : payé à la fin de sa période' end,
             case when e.rythme = 'a_verifier' then 'Tarif du contrat à vérifier : hors paie automatique' end
           ], null) as liste
      from etat e
  )
  select d.poster_id, d.nb_comptes, d.comptes_payes, d.prevus, d.faits, d.manques, d.tarif,
         0::numeric,
         case when d.tarif is null then 0 else d.montant end,
         case when (d.comptes_payes > 0 and d.tarif is null) or d.rythme = 'a_verifier' or d.comptes_tiktok_a_voir > 0
              then 'a_voir' else 'ok' end,
         nullif(array_to_string(d.liste, ' · '), ''),
         d.action,
         d.detail
    from decision d;
$function$;

-- Les comptes à relever sur TikTok : moins de liens que le minimum, sans relevé lisible fait après la fin de la semaine.
create or replace function public.paie_tiktok_a_verifier(p_lundi date)
returns table(compte_id uuid, handle text, attendus int, faits int, seuil int)
language sql stable security definer
set search_path to 'public'
as $$
  select (d->>'compte_id')::uuid, d->>'handle', (d->>'attendus')::int, (d->>'faits')::int, (d->>'seuil')::int
    from public.paie_calculer_v3(p_lundi) v
   cross join lateral jsonb_array_elements(v.detail_comptes) d
   where coalesce((d->>'attendus')::int, 0) > 0
     and coalesce((d->>'faits')::int, 0) < coalesce((d->>'seuil')::int, 0)
     and not exists (select 1 from public.paie_verif_tiktok vt
                      where vt.lundi = p_lundi and vt.compte_id = (d->>'compte_id')::uuid and vt.statut <> 'echec'
                        and vt.verifie_at >= ((p_lundi + 7)::timestamp at time zone 'Europe/Paris'));
$$;
revoke all on function public.paie_tiktok_a_verifier(date) from public, anon, authenticated;
grant execute on function public.paie_tiktok_a_verifier(date) to service_role;
