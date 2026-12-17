-- 1131 (17/12, Max : « pas besoin d'annonce ») : parrainage via Upwork, suite de 1130. Toujours ÉTEINT.
--
-- Ce que dit le schéma GraphQL d'Upwork (upwork_schema, lu le 03/11) :
--   * createClientJobInvitation exige jobPostingId (ID!) : une invitation passe toujours par une annonce ;
--   * aucune mutation ne crée une offre côté client : createContractProposal est décrite « Vendor (freelancer
--     or agency manager) operation » (de même withdrawContractProposal) ; seules acceptOffer (freelancer)
--     et withdrawOffer existent pour les offres ;
--   * une offre DIRECTE (sans annonce) se fait sur upwork.com (le connecteur Upwork ne sait créer qu'un
--     brouillon à finaliser sur upwork.com).
-- Donc : l'offre est faite à la main par le HM (offre directe, aucune annonce), l'OS la met dans la liste
-- « offres à faire » et voit l'acceptation au contrat Vik (upwork_contrats). L'envoi par l'API reste derrière
-- offre_auto (false). Pour l'invitation, UNE seule annonce ouverte suffit pour tous les pays (job_id_defaut).
--
-- Et : le bonus affiché en tête de « Refer a friend » vient du réglage (bonus.parrainage_montant), plus de 5 $ en dur.

-- 1. Réglage : les nouvelles clés, sans toucher aux valeurs déjà posées.
update public.reglages
   set valeur = jsonb_build_object('offre_auto', false, 'job_id_defaut', null) || valeur
 where cle = 'parrainage_upwork';

-- 2. Nouvelle étape « offre_a_faire ».
do $$
declare n text;
begin
  for n in select conname from pg_constraint
            where conrelid = 'public.parrainage_upwork'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%etape%'
  loop
    execute format('alter table public.parrainage_upwork drop constraint %I', n);
  end loop;
end $$;
alter table public.parrainage_upwork add constraint parrainage_upwork_etape_check check (etape in (
  'a_verifier', 'attente_pays', 'a_inviter', 'invite', 'relance', 'oui', 'attente_plafond',
  'offre_a_faire', 'offre_envoyee', 'accepte', 'expire', 'refuse'));

-- 3. L'annonce de l'invitation : celle du pays si l'admin l'a posée, sinon l'annonce commune (réglage
--    job_id_defaut), sinon la dernière annonce connue du pays.
create or replace function public.parrainage_upwork_annonce(p_pays text)
returns table (job_id text, titre text)
language sql
stable
security definer
set search_path = public
as $$
  select x.job_id, x.titre from (
    select a.job_id, a.titre, 1 as rang, a.maj_at as quand
      from public.parrainage_upwork_annonces a where a.pays = upper(p_pays) and a.actif
    union all
    select public.parrainage_upwork_reglage() ->> 'job_id_defaut', null::text, 2, null::timestamptz
     where nullif(public.parrainage_upwork_reglage() ->> 'job_id_defaut', '') is not null
    union all
    select a.job_id, a.titre, 3, coalesce(a.vue_at, a.maj_at)
      from public.annonces_pays a where upper(a.pays) = upper(p_pays) and not coalesce(a.generique, false)
  ) x
  order by x.rang, x.quand desc nulls last
  limit 1;
$$;
revoke all on function public.parrainage_upwork_annonce(text) from public, anon, authenticated;
grant execute on function public.parrainage_upwork_annonce(text) to service_role;

-- 4. Les lignes à traiter : avec offre_at (le délai de l'offre à faire).
drop function if exists public.parrainage_upwork_a_traiter(int);
create function public.parrainage_upwork_a_traiter(p_limite int default 200)
returns table (referral_id uuid, parrain_id uuid, parrain_prenom text, prenom text, pays text, profil_cle text, etape text,
               freelancer_id text, job_id text, invitation_id text, room_id text, offre_id text, invite_at timestamptz,
               relance_at timestamptz, recrue_id uuid, email text, email_at timestamptz, offre_at timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select u.referral_id, u.parrain_id, pr.prenom, u.prenom, u.pays, u.profil_cle, u.etape, u.freelancer_id, u.job_id,
         u.invitation_id, u.room_id, u.offre_id, u.invite_at, u.relance_at, cr.recrue_id, u.email, u.email_at, u.offre_at
    from public.parrainage_upwork u
    join public.creator_referrals cr on cr.id = u.referral_id
    left join public.profiles pr on pr.id = u.parrain_id
   where u.etape not in ('expire', 'refuse')
     and not (u.etape = 'accepte' and cr.recrue_id is not null)
   order by case u.etape when 'offre_envoyee' then 1 when 'offre_a_faire' then 1 when 'oui' then 2 when 'attente_plafond' then 3
                         when 'invite' then 4 when 'relance' then 5 when 'a_inviter' then 6 when 'a_verifier' then 7 else 8 end, u.cree_at
   limit greatest(1, least(p_limite, 1000));
$$;
revoke all on function public.parrainage_upwork_a_traiter(int) from public, anon, authenticated;
grant execute on function public.parrainage_upwork_a_traiter(int) to service_role;

-- 5. L'offre faite à la main a-t-elle été acceptée ? (un contrat Vik pour ce freelancer)
create or replace function public.parrainage_upwork_contrat_ami(p_referral uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.parrainage_upwork u
      join public.upwork_contrats c on c.freelancer_id = u.freelancer_id
     where u.referral_id = p_referral and u.freelancer_id is not null);
$$;
revoke all on function public.parrainage_upwork_contrat_ami(uuid) from public, anon, authenticated;
grant execute on function public.parrainage_upwork_contrat_ami(uuid) to service_role;

-- 6. La liste du HM : les offres directes à faire sur upwork.com (offre standard du pays, sans annonce).
create or replace function public.parrainage_upwork_offres_a_faire()
returns table (referral_id uuid, prenom text, pays text, profil text, freelancer_nom text, tarif numeric,
               debut date, titre text, parrain text, demande_at timestamptz)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not (public.is_admin() or coalesce(auth.role(), '') = 'service_role') then
    raise exception 'parrainage_upwork_offres_a_faire : réservé à l''admin' using errcode = '42501';
  end if;
  return query
    select u.referral_id, u.prenom, u.pays, 'https://www.upwork.com/freelancers/' || u.profil_cle, u.freelancer_nom, u.tarif,
           u.cohorte_lundi, 'TikTok Content Posting for Slideshows (about 10 minutes a day)'::text, pr.prenom, u.offre_at
      from public.parrainage_upwork u
      left join public.profiles pr on pr.id = u.parrain_id
     where u.etape = 'offre_a_faire'
     order by u.offre_at;
end;
$$;
revoke all on function public.parrainage_upwork_offres_a_faire() from public, anon;
grant execute on function public.parrainage_upwork_offres_a_faire() to authenticated, service_role;

-- 7. « offre_a_faire » se lit « offre » pour le parrain ; mon_parrainage rend le montant du bonus.
do $$
declare
  d text;
  avant text;
begin
  d := pg_get_functiondef('public.mon_parrainage_upwork()'::regprocedure);
  avant := d;
  if position('''offre_a_faire''' in d) = 0 then
    d := replace(d, $r$when u.etape in ('oui', 'offre_envoyee') then 'offre'$r$,
                    $r$when u.etape in ('oui', 'offre_a_faire', 'offre_envoyee') then 'offre'$r$);
    if d = avant then raise exception '1131 : ancre introuvable dans mon_parrainage_upwork'; end if;
    execute d;
  end if;

  d := pg_get_functiondef('public.mon_parrainage()'::regprocedure);
  avant := d;
  if position('''bonus''' in d) = 0 then
    d := replace(d, $r$return jsonb_build_object($r$,
                    $r$return jsonb_build_object(
    'bonus', coalesce((public.bonus_reglages() ->> 'parrainage_montant')::numeric, 10),$r$);
    if d = avant then raise exception '1131 : ancre introuvable dans mon_parrainage'; end if;
    execute d;
  end if;
end $$;
