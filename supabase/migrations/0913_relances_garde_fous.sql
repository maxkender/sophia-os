-- 0913 (2/12, Max) : les relances mal parties vues dans les conversations Upwork. Ajouts seulement : deux fonctions
-- neuves et une fonction remplacée (l'ancienne définition est gardée dans fonctions_sauvegarde). Aucune donnée
-- existante n'est modifiée, aucune colonne ni table n'est supprimée.
--
-- 1. relances_bloquees(poster) / relances_bloquees_contrat(contrat) : pourquoi un posteur ne doit plus recevoir de
--    relance automatique (null : il peut). Lu juste avant chaque envoi automatique (Upwork, Slack, WhatsApp,
--    relances de l'accueil) ; une réponse à un message du posteur, la paie, la confirmation d'arrêt, un message
--    tapé à la main et le message de fin ne la lisent pas (ils gardent leurs règles d'avant).
--      - profil désactivé (is_active = false) ;
--      - STOP demandé (relances_stop_at) ;
--      - liste « ne plus contacter » (non levée) ;
--      - arrêt en cours (arrets non annulé) ;
--      - un STOP ouvert dans Problèmes (catégorie « stop ») ;
--      - posteur payé sur Upwork dont le contrat est terminé : plus aucune ligne active du contrat dans
--        upwork_contrats, ou un contrat marqué « Ended » (contrats_fins) sans contrat actif plus récent ;
--      - accès au dashboard retiré (login bloqué : auth.users.banned_until dans le futur).
-- 2. email_langue_poster(poster) : la langue du POSTEUR (le pays où il vit), plus celle de son compte TikTok. Un
--    posteur au Kenya qui poste sur un compte hongrois recevait ses messages en hongrois. Ordre : le pays lu sur
--    Upwork (upwork_contrats.freelancer_pays, puis accueils.freelance_pays), puis celui de sa candidature
--    (ruul_candidatures.pays), puis celui donné par le site (hub_posteurs.pays_code). Pays inconnu : le pays du
--    compte (l'ancienne règle), en dernier recours. Les tables de Join ne sont pas lues.

-- 1.
create or replace function public.relances_bloquees(p_poster uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select case
    when p.id is null then null
    when not p.is_active then 'profil désactivé'
    when p.relances_stop_at is not null then 'STOP demandé'
    when exists (select 1 from public.ne_plus_contacter n where n.poster_id = p.id and n.leve_at is null)
      then 'liste « ne plus contacter »'
    when exists (select 1 from public.arrets a where a.poster_id = p.id and a.annule_at is null)
      then 'arrêt en cours'
    -- La carte du posteur (une par posteur, 0534) : le STOP est sa catégorie ou l'un de ses sujets.
    when exists (select 1 from public.problemes x
                  where x.poster_id = p.id and x.statut = 'ouvert'
                    and (x.categorie = 'stop'
                         or exists (select 1 from jsonb_array_elements(coalesce(x.sujets, '[]'::jsonb)) s
                                     where s->>'categorie' = 'stop')))
      then 'STOP ouvert dans Problèmes'
    when coalesce(p.canal_paie, 'upwork') = 'upwork' and coalesce(p.upwork_contract_id, '') <> ''
         and exists (select 1 from public.upwork_contrats u where u.contrat_id = p.upwork_contract_id and not u.actif)
         and not exists (select 1 from public.upwork_contrats u where u.contrat_id = p.upwork_contract_id and u.actif)
      then 'contrat Upwork terminé'
    when coalesce(p.canal_paie, 'upwork') = 'upwork'
         and exists (select 1 from public.contrats_fins f where f.poster_id = p.id
                       and not exists (select 1 from public.upwork_contrats u
                                        where u.contrat_id = p.upwork_contract_id and u.actif and u.debut_at > f.termine_at))
      then 'contrat terminé (Payroll)'
    when exists (select 1 from auth.users u where u.id = p.id and u.banned_until is not null and u.banned_until > now())
      then 'accès au dashboard retiré'
    else null
  end
  from (select p_poster as id) q
  left join public.profiles p on p.id = q.id;
$$;

-- Par contrat (les messages Upwork partent par contrat) : bloqué si tous les profils du contrat le sont.
create or replace function public.relances_bloquees_contrat(p_contrat text)
returns text
language sql
stable
security definer
set search_path = public
as $$
  with fiches as (
    select public.relances_bloquees(p.id) as raison
      from public.profiles p
     where coalesce(p_contrat, '') <> '' and p.upwork_contract_id = p_contrat
  )
  select case when exists (select 1 from fiches) and not exists (select 1 from fiches where raison is null)
              then (select min(raison) from fiches) end;
$$;

revoke all on function public.relances_bloquees(uuid) from public, anon, authenticated;
revoke all on function public.relances_bloquees_contrat(text) from public, anon, authenticated;
grant execute on function public.relances_bloquees(uuid) to service_role;
grant execute on function public.relances_bloquees_contrat(text) to service_role;

-- 2. L'ancienne définition d'abord, gardée.
create table if not exists public.fonctions_sauvegarde (nom text, migration text, def text, at timestamptz default now());
insert into fonctions_sauvegarde (nom, migration, def, at)
select 'email_langue_poster', '0913', pg_get_functiondef('public.email_langue_poster(uuid)'::regprocedure), now();

create or replace function public.email_langue_poster(p_poster uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select public.email_langue_pays(coalesce(
    -- Où vit le freelance, lu sur Upwork (code pays à 2 lettres).
    (select upper(nullif(btrim(u.freelancer_pays), ''))
       from public.profiles p join public.upwork_contrats u on u.contrat_id = p.upwork_contract_id
      where p.id = p_poster and nullif(btrim(u.freelancer_pays), '') is not null
      order by u.actif desc, u.lu_at desc limit 1),
    (select upper(nullif(btrim(a.freelance_pays), ''))
       from public.accueils a
      where a.poster_id = p_poster and nullif(btrim(a.freelance_pays), '') is not null
      order by a.created_at desc limit 1),
    -- Le pays de sa candidature (site).
    (select upper(nullif(btrim(r.pays), ''))
       from public.ruul_candidatures r
      where r.os_profile_id = p_poster and nullif(btrim(r.pays), '') is not null
      order by r.cree_at desc nulls last limit 1),
    -- Le pays donné par le site (Hub) à la création du posteur.
    (select upper(nullif(btrim(h.pays_code), ''))
       from public.hub_posteurs h
      where h.profile_id = p_poster and nullif(btrim(h.pays_code), '') is not null
      limit 1),
    -- Dernier recours (2/12) : l'ancienne règle, le pays du compte, pour ne pas passer en anglais ceux dont on ne
    -- connaît pas le pays (environ 150 posteurs actifs, surtout venus de Join).
    (select c.pays from public.comptes c where c.poster_id = p_poster and c.is_active order by c.created_at limit 1)));
$$;

notify pgrst, 'reload schema';
