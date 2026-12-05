-- 0953 — Relances v2 (Max, 04/12 : « fais des relances cohérentes, sois smart »).
--
-- Lecture seule : trois fonctions neuves, aucune table, aucune ligne ajoutée ni modifiée, aucune fonction existante
-- remplacée. Elles ne servent que si le réglage relances_v2 vaut { "mode": "test" } ou { "mode": "on" } ; ce réglage
-- n'est PAS créé ici : absent, il vaut « off » et rien ne change (voir supabase/functions/_shared/relances_v2.ts).
--
-- 1. relances_v2_pays(poster) : le pays où VIT le posteur (même ordre que email_langue_poster, 0913) : Upwork
--    (upwork_contrats.freelancer_pays, puis accueils.freelance_pays), candidature (ruul_candidatures.pays), site
--    (hub_posteurs.pays_code), puis en dernier recours le pays de son compte. Le fuseau est déduit côté fonction.
-- 2. relances_v2_contexte(poster) : son pays, son dernier signe de vie (réponse, réaction Slack, message WhatsApp
--    reçu, post publié, première connexion) et pourquoi il ne doit plus être relancé (relances_bloquees, 0913).
-- 3. relances_v2_journal(poster, depuis) : ce qui lui est parti, tous canaux confondus : nudges (Slack, Upwork, email
--    de l'OS ; seulement les messages vraiment partis), whatsapp_envois (envoyé, livré ou lu) et ruul_parcours_envois
--    (emails du parcours Ruul / Mellow / Join). La règle « une relance par jour » se décide sur ce journal.
-- 4. relances_v2_posteurs(jour, apres, limite) : les posteurs actifs qui ont des posts prévus autour de `jour` (jour
--    de Paris, ±1 jour pour couvrir tous les fuseaux) ou une cohorte qui démarre dans les 2 jours, avec leurs posts
--    (publié ou non, lien du post, premier jour de posts du compte) et le pays où il vit. Pagination par poster_id
--    (keyset), 999 lignes au plus par page.
--
-- ⚠️ Pas appliquée en production (PR à relire). Additive et idempotente (create or replace de fonctions neuves).

set lock_timeout = '5s';

-- 1.
create or replace function public.relances_v2_pays(p_poster uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select upper(nullif(btrim(u.freelancer_pays), ''))
       from public.profiles p join public.upwork_contrats u on u.contrat_id = p.upwork_contract_id
      where p.id = p_poster and nullif(btrim(u.freelancer_pays), '') is not null
      order by u.actif desc, u.lu_at desc limit 1),
    (select upper(nullif(btrim(a.freelance_pays), ''))
       from public.accueils a
      where a.poster_id = p_poster and nullif(btrim(a.freelance_pays), '') is not null
      order by a.created_at desc limit 1),
    (select upper(nullif(btrim(r.pays), ''))
       from public.ruul_candidatures r
      where r.os_profile_id = p_poster and nullif(btrim(r.pays), '') is not null
      order by r.cree_at desc nulls last limit 1),
    (select upper(nullif(btrim(h.pays_code), ''))
       from public.hub_posteurs h
      where h.profile_id = p_poster and nullif(btrim(h.pays_code), '') is not null
      limit 1),
    (select upper(c.pays) from public.comptes c where c.poster_id = p_poster and c.is_active order by c.created_at limit 1));
$$;

-- 2.
create or replace function public.relances_v2_contexte(p_poster uuid)
returns table (pays text, reaction_at timestamptz, bloque text)
language sql
stable
security definer
set search_path = public
as $$
  select public.relances_v2_pays(p_poster),
         greatest(
           public.posteur_reaction_at(p_poster),
           (select max(w.recu_at) from public.whatsapp_recus w where w.poster_id = p_poster),
           (select max(coalesce(pa.publie_at, pa.created_at)) from public.passages pa
              join public.comptes c on c.id = pa.compte_id
             where c.poster_id = p_poster and pa.publie_url is not null),
           (select pr.premiere_connexion_at from public.profiles pr where pr.id = p_poster)),
         public.relances_bloquees(p_poster);
$$;

-- 3.
create or replace function public.relances_v2_journal(p_poster uuid, p_depuis timestamptz)
returns table (source text, type text, at timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select 'nudges'::text, n.type, n.envoye_at
    from public.nudges n
   where n.poster_id = p_poster and n.envoye_at >= p_depuis
     -- Une ligne en échec (aucun canal parti) ne compte pas.
     and not (n.slack_erreur is not null and coalesce(cardinality(n.canaux), 0) = 0)
  union all
  select 'whatsapp'::text, w.motif, coalesce(w.envoye_at, w.cree_at)
    from public.whatsapp_envois w
   where w.poster_id = p_poster and w.statut in ('envoye', 'livre', 'lu') and coalesce(w.envoye_at, w.cree_at) >= p_depuis
  union all
  select 'parcours'::text, e.type, e.envoye_at
    from public.ruul_parcours_envois e
   where e.poster_id = p_poster and e.ok and e.envoye_at >= p_depuis;
$$;

-- 4.
create or replace function public.relances_v2_posteurs(p_jour date, p_apres uuid default null, p_limite integer default 500)
returns table (
  poster_id     uuid,
  prenom        text,
  pays          text,
  canal_paie    text,
  slack_user_id text,
  contrat_id    text,
  cohorte_lundi date,
  choix_debut   text,
  rouge         boolean,
  posts         jsonb
)
language sql
stable
security definer
set search_path = public
as $$
  with cibles as (
    select pr.id
      from public.profiles pr
     where pr.is_active
       and (p_apres is null or pr.id > p_apres)
       and exists (select 1 from public.user_roles r where r.user_id = pr.id and r.role = 'poster')
       and (pr.cohorte_lundi between p_jour and p_jour + 2
            or exists (select 1 from public.comptes c join public.passages pa on pa.compte_id = c.id
                        where c.poster_id = pr.id and c.is_active and c.type_compte = 'perso'
                          and pa.date_publication_prevue between p_jour - 1 and p_jour + 1))
     order by pr.id
     limit greatest(1, least(coalesce(p_limite, 500), 999))
  )
  select pr.id, pr.prenom, public.relances_v2_pays(pr.id), coalesce(pr.canal_paie, 'upwork'), pr.slack_user_id, pr.upwork_contract_id, pr.cohorte_lundi,
         (select d.choix from public.debut_choix d where d.poster_id = pr.id and d.lundi = pr.cohorte_lundi),
         exists (select 1 from public.recrues_rouges rr where rr.poster_id = pr.id and rr.periode = pr.cohorte_lundi),
         coalesce((
           select jsonb_agg(jsonb_build_object(
                    'compte_id', pa.compte_id,
                    'date', pa.date_publication_prevue,
                    'publie', pa.publie_url is not null,
                    'post_id', pa.post_id,
                    'premier_jour', (select min(q.date_publication_prevue) from public.passages q where q.compte_id = pa.compte_id))
                  order by pa.date_publication_prevue, pa.created_at)
             from public.comptes c
             join public.passages pa on pa.compte_id = c.id
            where c.poster_id = pr.id and c.is_active and c.type_compte = 'perso'
              and pa.date_publication_prevue between p_jour - 1 and p_jour + 1), '[]'::jsonb)
    from cibles ci
    join public.profiles pr on pr.id = ci.id
   order by pr.id;
$$;

revoke all on function public.relances_v2_pays(uuid) from public, anon, authenticated;
revoke all on function public.relances_v2_contexte(uuid) from public, anon, authenticated;
revoke all on function public.relances_v2_journal(uuid, timestamptz) from public, anon, authenticated;
revoke all on function public.relances_v2_posteurs(date, uuid, integer) from public, anon, authenticated;
grant execute on function public.relances_v2_pays(uuid) to service_role;
grant execute on function public.relances_v2_contexte(uuid) to service_role;
grant execute on function public.relances_v2_journal(uuid, timestamptz) to service_role;
grant execute on function public.relances_v2_posteurs(date, uuid, integer) to service_role;

notify pgrst, 'reload schema';
