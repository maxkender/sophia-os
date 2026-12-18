-- 1130 (17/12, Max) : REFERRALS VIA UPWORK. Un posteur recommande un ami par le lien de son profil Upwork ;
-- l'OS l'invite sur l'annonce du pays (compte de Max, VIk Studios), puis lui envoie l'offre standard s'il dit « yes ».
-- Tout est ÉTEINT : réglage parrainage_upwork {"actif": false, "simulation": true}. Éteint, le bouton du dashboard
-- n'est montré qu'aux admins et aux testeurs du réglage, et le passage (cron) ne fait rien.
-- Logique pure : supabase/functions/_shared/parrainage_upwork.ts ; passage : _shared/parrainage_upwork_passage.ts,
-- branché sur l'API dans supabase/functions/upwork/parrainage_upwork.ts. Migration additive.

-- 1. L'interrupteur et les règles (rien n'est remplacé s'il existe déjà).
insert into public.reglages (cle, valeur)
values ('parrainage_upwork', jsonb_build_object(
  'actif', false,
  'simulation', true,
  'max_invitations_jour', 20,
  'plafond_br_semaine', 15,
  'relance_jours', 5,
  'expire_jours', 5,
  'max_par_mois', 10,
  -- 17/12 (Max) : 10 $ pour tout parrainage, dans tous les pays (prioritaires compris) ; pas de 20 $.
  'bonus', 10,
  -- L'email « côté Upwork c'est bon » à l'ami (Upwork + email) : préparé, jamais envoyé tant que c'est false.
  'email_actif', false,
  'testeurs', jsonb_build_array()))
on conflict (cle) do nothing;

-- 17/12 (Max) : les pays recherchés en priorité (pop-up du dashboard), une liste à part.
insert into public.reglages (cle, valeur)
values ('parrainage_pays_prioritaires_recrutement', jsonb_build_array('NO', 'FI', 'JP', 'KR', 'TR', 'PL', 'NL'))
on conflict (cle) do nothing;

-- 17/12 (Max) : le pop-up « Refer a friend » préparé (texte et clé) ; rien n'est inséré par cette migration.
insert into public.reglages (cle, valeur)
values ('parrainage_priorites_popup', jsonb_build_object(
  'cle', 'parrainage_priorites:2026-12',
  'texte', 'Refer a friend 🙌 We''re especially looking for creators in Norway, Finland, Japan, South Korea, Turkey, Poland and the Netherlands, but you can refer friends from any country. Your friend doesn''t need Upwork: without it, they''ll be paid through Mellow. If they''d rather be paid through Upwork, tick "Has Upwork" and add their Upwork profile link. Otherwise the referral won''t count for Upwork.'))
on conflict (cle) do nothing;

create or replace function public.parrainage_upwork_reglage()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select r.valeur from public.reglages r where r.cle = 'parrainage_upwork'), '{}'::jsonb);
$$;
revoke all on function public.parrainage_upwork_reglage() from public, anon;
grant execute on function public.parrainage_upwork_reglage() to authenticated, service_role;

/** Le passage tourne seulement si actif = true (le cron ne part même pas sinon). */
create or replace function public.parrainage_upwork_actif()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((public.parrainage_upwork_reglage() ->> 'actif')::boolean, false);
$$;
revoke all on function public.parrainage_upwork_actif() from public, anon;
grant execute on function public.parrainage_upwork_actif() to authenticated, service_role;

-- 2. Le canal d'un parrainage (null : les anciens, par déclaration ou par email).
alter table public.creator_referrals add column if not exists canal text;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'creator_referrals_canal_chk') then
    alter table public.creator_referrals add constraint creator_referrals_canal_chk check (canal is null or canal in ('email', 'upwork'));
  end if;
end $$;

-- L'email reste obligatoire pour un parrainage déclaré par un posteur, sauf via Upwork (le lien du profil suffit).
create or replace function public.creator_referrals_email_obligatoire()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
begin
  if coalesce(new.canal, '') = 'upwork' then
    return new;
  end if;
  if coalesce(auth.role(), '') = 'authenticated' and not public.is_admin()
     and lower(btrim(coalesce(new.contact_email, ''))) !~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' then
    raise exception 'Please add your friend''s email address.' using errcode = '22023';
  end if;
  return new;
end;
$function$;

-- 3. L'annonce Upwork de chaque pays pour les invitations (à remplir avant d'allumer). Sans ligne : la plus
-- récente annonce du pays dans annonces_pays (vue sur les contrats).
create table if not exists public.parrainage_upwork_annonces (
  pays text primary key check (pays ~ '^[A-Z]{2}$'),
  job_id text not null,
  titre text,
  actif boolean not null default true,
  maj_at timestamptz not null default now(),
  maj_par uuid references public.profiles (id) on delete set null
);
alter table public.parrainage_upwork_annonces enable row level security;
drop policy if exists parrainage_upwork_annonces_admin on public.parrainage_upwork_annonces;
create policy parrainage_upwork_annonces_admin on public.parrainage_upwork_annonces
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.parrainage_upwork_annonces to authenticated;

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
    select a.job_id, a.titre, 2, coalesce(a.vue_at, a.maj_at)
      from public.annonces_pays a where upper(a.pays) = upper(p_pays) and not coalesce(a.generique, false)
  ) x
  order by x.rang, x.quand desc nulls last
  limit 1;
$$;
revoke all on function public.parrainage_upwork_annonce(text) from public, anon, authenticated;
grant execute on function public.parrainage_upwork_annonce(text) to service_role;

-- 4. Le suivi d'un parrainage via Upwork (une ligne par creator_referrals de canal « upwork »).
create table if not exists public.parrainage_upwork (
  referral_id uuid primary key references public.creator_referrals (id) on delete cascade,
  parrain_id uuid not null references public.profiles (id) on delete cascade,
  prenom text not null,
  pays text not null check (pays ~ '^[A-Z]{2}$'),
  langue text not null,
  lien text not null,
  -- L'email de l'ami, s'il est donné avec le lien Upwork : un seul email « côté Upwork c'est bon ».
  email text check (email is null or email ~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$'),
  email_at timestamptz,
  email_statut text,
  profil_cle text not null check (profil_cle ~ '^~0[0-9a-f]{9,40}$'),
  etape text not null default 'a_verifier' check (etape in (
    'a_verifier', 'attente_pays', 'a_inviter', 'invite', 'relance', 'oui', 'attente_plafond',
    'offre_envoyee', 'accepte', 'expire', 'refuse')),
  raison text,
  erreur text,
  freelancer_id text,
  freelancer_nom text,
  freelancer_pays text,
  job_id text,
  invitation_id text,
  room_id text,
  offre_id text,
  tarif numeric,
  cohorte_lundi date,
  invite_at timestamptz,
  relance_at timestamptz,
  oui_at timestamptz,
  offre_at timestamptz,
  accepte_at timestamptz,
  fin_at timestamptz,
  cree_at timestamptz not null default now(),
  maj_at timestamptz not null default now()
);
-- Un profil n'est parrainé qu'une fois (sauf un parrainage refusé à la vérification).
create unique index if not exists parrainage_upwork_cle_unique on public.parrainage_upwork (profil_cle) where etape <> 'refuse';
create index if not exists parrainage_upwork_etape_idx on public.parrainage_upwork (etape, maj_at);
create index if not exists parrainage_upwork_parrain_idx on public.parrainage_upwork (parrain_id, cree_at desc);
create index if not exists parrainage_upwork_freelancer_idx on public.parrainage_upwork (freelancer_id) where freelancer_id is not null;
create index if not exists parrainage_upwork_invite_idx on public.parrainage_upwork (invite_at) where invite_at is not null;

alter table public.parrainage_upwork enable row level security;
drop policy if exists parrainage_upwork_admin on public.parrainage_upwork;
create policy parrainage_upwork_admin on public.parrainage_upwork
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
-- Le posteur lit ses propres parrainages par mon_parrainage_upwork() (rien en direct).
grant select on public.parrainage_upwork to authenticated;

-- 5. Le bouton : visible si actif, ou pour un admin, ou pour un testeur du réglage.
create or replace function public.parrainage_upwork_visible(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((public.parrainage_upwork_reglage() ->> 'actif')::boolean, false)
      or public.is_admin()
      or coalesce(public.parrainage_upwork_reglage() -> 'testeurs', '[]'::jsonb) ? coalesce(p_user::text, '');
$$;
revoke all on function public.parrainage_upwork_visible(uuid) from public, anon;
grant execute on function public.parrainage_upwork_visible(uuid) to authenticated, service_role;

/** La clé « ~01… » d'un lien de profil Upwork (même règle que cleDuLien, _shared/parrainage_upwork.ts). */
create or replace function public.parrainage_upwork_cle(p_lien text)
returns text
language plpgsql
immutable
as $$
declare
  v text := btrim(coalesce(p_lien, ''));
  m text[];
begin
  if v = '' then return null; end if;
  m := regexp_match(v, '^~?(0[0-9a-fA-F]{9,40})$');
  if m is not null then return '~' || lower(m[1]); end if;
  if v !~* '^(https?://)?([a-z0-9-]+\.)*upwork\.com(/|\?|$)' then return null; end if;
  m := regexp_match(v, '~(0[0-9a-fA-F]{9,40})(?![0-9a-fA-F])');
  if m is null then return null; end if;
  return '~' || lower(m[1]);
end;
$$;

/** Le texte (anglais) d'une raison de refus, montré au parrain. */
create or replace function public.parrainage_upwork_raison_texte(p_raison text)
returns text
language sql
immutable
as $$
  select case p_raison
    when 'pays_ferme' then 'We''re not recruiting in this country right now.'
    when 'profil_introuvable' then 'We couldn''t find this Upwork profile.'
    when 'pays_different' then 'This profile is in another country.'
    when 'doublon' then 'This person already works with us or was already referred.'
    when 'deja_invite' then 'This person was already invited.'
    when 'refus_ami' then 'Your friend said no.'
    when 'sans_reponse' then 'No answer from your friend.'
    when 'offre_refusee' then 'Your friend didn''t accept the offer.'
    when 'pays_en_pause' then 'Waiting list: we''ll invite your friend as soon as we can.'
    when 'plafond_bresil' then 'Waiting list: we''ll send the offer next week.'
    else null end;
$$;

-- 6. La soumission depuis le dashboard.
create or replace function public.parrainage_upwork_soumettre(p_lien text, p_pays text, p_langue text, p_prenom text, p_email text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $function$
declare
  v_moi uuid := auth.uid();
  r jsonb := public.parrainage_upwork_reglage();
  v_pays text := upper(btrim(coalesce(p_pays, '')));
  v_prenom text := btrim(coalesce(p_prenom, ''));
  v_langue text := btrim(coalesce(p_langue, ''));
  v_cle text := public.parrainage_upwork_cle(p_lien);
  v_email text := nullif(lower(btrim(coalesce(p_email, ''))), '');
  v_pp record;
  v_attente boolean := false;
  v_ref uuid;
  v_max int := coalesce((r ->> 'max_par_mois')::int, 10);
begin
  if v_moi is null or not exists (select 1 from public.user_roles ur where ur.user_id = v_moi and ur.role = 'poster') then
    raise exception 'Only creators can refer a friend.' using errcode = '42501';
  end if;
  if not public.parrainage_upwork_visible(v_moi) then
    raise exception 'Referrals on Upwork are not open yet.';
  end if;
  if length(v_prenom) < 1 or length(v_prenom) > 60 then raise exception 'Please enter your friend''s first name.'; end if;
  if v_cle is null then
    raise exception 'To be paid through Upwork, add your friend''s Upwork profile link (it looks like upwork.com/freelancers/~01…). Otherwise the referral won''t count for Upwork.';
  end if;
  if v_email is not null and v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' then raise exception 'Please enter a valid email address.'; end if;
  -- (a) Le pays : ouvert au parrainage. Brésil en pause (envoi_auto off) : accepté, en liste d'attente.
  select pp.envoi_auto, pp.recrutement_ouvert into v_pp from public.parrainage_pays pp where pp.pays = v_pays;
  if not found then raise exception 'Please choose your friend''s country.'; end if;
  if not v_pp.recrutement_ouvert or (not v_pp.envoi_auto and v_pays <> 'BR') then
    raise exception 'We''re not recruiting in this country right now.';
  end if;
  v_attente := not v_pp.envoi_auto;
  -- La langue : celle choisie si elle est connue, sinon celle du pays.
  if v_langue not in ('fr','en','de','it','es','es-419','pt','pt-BR','cs','nl','el','hu','pl','ro','sv','tr','da','no','ru','hr','sl','sk','sr','ar','he','fi','et','bg','lt','lv','ja','ko') then
    v_langue := public.parrainage_langue_pays(v_pays);
  end if;
  -- (b) Doublons : déjà parrainé (via Upwork ou déclaré avec ce lien), déjà posteur.
  if exists (select 1 from public.parrainage_upwork u where u.profil_cle = v_cle and u.etape <> 'refuse') then
    raise exception 'This person has already been referred.';
  end if;
  if exists (select 1 from public.creator_referrals cr
              where coalesce(cr.statut, '') <> 'refuse' and cr.contact_upwork is not null
                and public.parrainage_upwork_cle(cr.contact_upwork) = v_cle) then
    raise exception 'This person has already been referred.';
  end if;
  if exists (select 1 from public.profiles p where p.upwork_url is not null and public.parrainage_upwork_cle(p.upwork_url) = v_cle) then
    raise exception 'This person already works with us.';
  end if;
  if v_email is not null then
    if exists (select 1 from public.profiles p where lower(p.email_perso) = v_email or lower(p.email) = v_email) then
      raise exception 'This person already works with us.';
    end if;
    if exists (select 1 from public.parrainage_invitations i where i.email = v_email)
       or exists (select 1 from public.parrainage_upwork u where u.email = v_email and u.etape <> 'refuse') then
      raise exception 'This friend has already been invited.';
    end if;
  end if;
  if (select count(*) from public.parrainage_upwork u
       where u.parrain_id = v_moi and u.cree_at >= date_trunc('month', now() at time zone 'Europe/Paris') at time zone 'Europe/Paris') >= v_max then
    raise exception 'You''ve reached % friends this month. You can add more next month.', v_max;
  end if;

  insert into public.creator_referrals (referrer_id, prenom, pays, contact_upwork, confirme_present, confirme_fiable, confirme_majeur,
                                        statut, note_admin, canal)
  values (v_moi, v_prenom, v_langue, 'https://www.upwork.com/freelancers/' || v_cle, true, true, true,
          'en_attente', 'parrainage via Upwork (1130)', 'upwork')
  returning id into v_ref;

  insert into public.parrainage_upwork (referral_id, parrain_id, prenom, pays, langue, lien, email, profil_cle, etape, raison)
  values (v_ref, v_moi, v_prenom, v_pays, v_langue, left(btrim(p_lien), 500), v_email, v_cle,
          case when v_attente then 'attente_pays' else 'a_verifier' end,
          case when v_attente then 'pays_en_pause' end);
  return jsonb_build_object('id', v_ref, 'attente', v_attente);
end;
$function$;
revoke all on function public.parrainage_upwork_soumettre(text, text, text, text, text) from public, anon;
grant execute on function public.parrainage_upwork_soumettre(text, text, text, text, text) to authenticated;

-- Le formulaire unique « Refer a friend » : l'ami a Upwork → le lien est OBLIGATOIRE (email facultatif), parcours
-- Upwork ; sinon → l'email seul, le parcours email / Join existant (parrainage_inviter, paie Mellow), inchangé.
create or replace function public.parrainage_referer(p_a_upwork boolean, p_lien text, p_email text, p_pays text, p_langue text, p_prenom text, p_accord boolean)
returns jsonb
language plpgsql
security definer
set search_path = public
as $function$
declare
  v jsonb;
begin
  if coalesce(p_a_upwork, false) then
    if public.parrainage_upwork_cle(p_lien) is null then
      raise exception 'To be paid through Upwork, add your friend''s Upwork profile link (it looks like upwork.com/freelancers/~01…). Otherwise the referral won''t count for Upwork.';
    end if;
    v := public.parrainage_upwork_soumettre(p_lien, p_pays, p_langue, p_prenom, p_email);
    return v || jsonb_build_object('canal', 'upwork');
  end if;
  v := public.parrainage_inviter(p_email, p_prenom, p_pays, p_accord);
  return v || jsonb_build_object('canal', 'email');
end;
$function$;
revoke all on function public.parrainage_referer(boolean, text, text, text, text, text, boolean) from public, anon;
grant execute on function public.parrainage_referer(boolean, text, text, text, text, text, boolean) to authenticated;

-- 7. Ce que voit le parrain.
create or replace function public.mon_parrainage_upwork()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $function$
declare
  v_moi uuid := auth.uid();
  r jsonb := public.parrainage_upwork_reglage();
begin
  if v_moi is null then raise exception 'mon_parrainage_upwork : connexion requise' using errcode = '42501'; end if;
  return jsonb_build_object(
    'visible', public.parrainage_upwork_visible(v_moi),
    'actif', coalesce((r ->> 'actif')::boolean, false),
    'max_mois', coalesce((r ->> 'max_par_mois')::int, 10),
    'bonus', coalesce((r ->> 'bonus')::int, 10),
    'ce_mois', (select count(*) from public.parrainage_upwork u
                 where u.parrain_id = v_moi and u.cree_at >= date_trunc('month', now() at time zone 'Europe/Paris') at time zone 'Europe/Paris'),
    'pays', coalesce((select jsonb_agg(jsonb_build_object('code', pp.pays,
                                                          'ouvert', pp.envoi_auto and pp.recrutement_ouvert,
                                                          'attente', pp.recrutement_ouvert and not pp.envoi_auto and pp.pays = 'BR',
                                                          'langue', public.parrainage_langue_pays(pp.pays)) order by pp.pays)
                        from public.parrainage_pays pp
                       where pp.recrutement_ouvert and (pp.envoi_auto or pp.pays = 'BR')), '[]'::jsonb),
    'filleuls', coalesce((select jsonb_agg(jsonb_build_object(
                             'id', u.referral_id, 'prenom', u.prenom, 'pays', u.pays, 'cree_at', u.cree_at,
                             'statut', case
                               when u.etape in ('a_verifier', 'a_inviter') then 'verification'
                               when u.etape in ('attente_pays', 'attente_plafond') then 'attente'
                               when u.etape in ('invite', 'relance') then 'invite'
                               when u.etape in ('oui', 'offre_envoyee') then 'offre'
                               when u.etape = 'accepte' then 'accepte'
                               when u.etape = 'expire' then 'expire'
                               else 'refuse' end,
                             'raison', public.parrainage_upwork_raison_texte(u.raison)) order by u.cree_at desc)
                            from public.parrainage_upwork u where u.parrain_id = v_moi), '[]'::jsonb));
end;
$function$;
revoke all on function public.mon_parrainage_upwork() from public, anon;
grant execute on function public.mon_parrainage_upwork() to authenticated;

-- 8. Le passage : les lignes à traiter, les compteurs, le tarif de la zone.
create or replace function public.parrainage_upwork_a_traiter(p_limite int default 200)
returns table (referral_id uuid, parrain_id uuid, parrain_prenom text, prenom text, pays text, profil_cle text, etape text,
               freelancer_id text, job_id text, invitation_id text, room_id text, offre_id text, invite_at timestamptz,
               relance_at timestamptz, recrue_id uuid, email text, email_at timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select u.referral_id, u.parrain_id, pr.prenom, u.prenom, u.pays, u.profil_cle, u.etape, u.freelancer_id, u.job_id,
         u.invitation_id, u.room_id, u.offre_id, u.invite_at, u.relance_at, cr.recrue_id, u.email, u.email_at
    from public.parrainage_upwork u
    join public.creator_referrals cr on cr.id = u.referral_id
    left join public.profiles pr on pr.id = u.parrain_id
   where u.etape not in ('expire', 'refuse')
     and not (u.etape = 'accepte' and cr.recrue_id is not null)
   order by case u.etape when 'offre_envoyee' then 1 when 'oui' then 2 when 'attente_plafond' then 3 when 'invite' then 4
                         when 'relance' then 5 when 'a_inviter' then 6 when 'a_verifier' then 7 else 8 end, u.cree_at
   limit greatest(1, least(p_limite, 1000));
$$;
revoke all on function public.parrainage_upwork_a_traiter(int) from public, anon, authenticated;
grant execute on function public.parrainage_upwork_a_traiter(int) to service_role;

create or replace function public.parrainage_upwork_tarif(p_pays text)
returns numeric
language sql
stable
security definer
set search_path = public
as $$
  select z.tarif from public.zones_paie_pays zp join public.zones_paie z on z.zone = zp.zone
   where zp.pays = upper(p_pays) and zp.retire_at is null
   limit 1;
$$;
revoke all on function public.parrainage_upwork_tarif(text) from public, anon, authenticated;
grant execute on function public.parrainage_upwork_tarif(text) to service_role;

-- Le passage met à jour la ligne et, à la fin, le parrainage (creator_referrals) : refusé ou accepté.
create or replace function public.parrainage_upwork_maj(p_referral uuid, p_patch jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  v_etape text;
begin
  update public.parrainage_upwork u set
    etape = coalesce(p_patch ->> 'etape', u.etape),
    raison = case when p_patch ? 'raison' then p_patch ->> 'raison' else u.raison end,
    erreur = case when p_patch ? 'erreur' then left(p_patch ->> 'erreur', 1000) else u.erreur end,
    freelancer_id = coalesce(p_patch ->> 'freelancer_id', u.freelancer_id),
    freelancer_nom = case when p_patch ? 'freelancer_nom' then p_patch ->> 'freelancer_nom' else u.freelancer_nom end,
    freelancer_pays = case when p_patch ? 'freelancer_pays' then p_patch ->> 'freelancer_pays' else u.freelancer_pays end,
    job_id = coalesce(p_patch ->> 'job_id', u.job_id),
    invitation_id = coalesce(p_patch ->> 'invitation_id', u.invitation_id),
    room_id = coalesce(p_patch ->> 'room_id', u.room_id),
    offre_id = coalesce(p_patch ->> 'offre_id', u.offre_id),
    tarif = coalesce((p_patch ->> 'tarif')::numeric, u.tarif),
    cohorte_lundi = coalesce((p_patch ->> 'cohorte_lundi')::date, u.cohorte_lundi),
    invite_at = coalesce((p_patch ->> 'invite_at')::timestamptz, u.invite_at),
    relance_at = coalesce((p_patch ->> 'relance_at')::timestamptz, u.relance_at),
    oui_at = coalesce((p_patch ->> 'oui_at')::timestamptz, u.oui_at),
    offre_at = coalesce((p_patch ->> 'offre_at')::timestamptz, u.offre_at),
    accepte_at = coalesce((p_patch ->> 'accepte_at')::timestamptz, u.accepte_at),
    fin_at = coalesce((p_patch ->> 'fin_at')::timestamptz, u.fin_at),
    email_at = coalesce((p_patch ->> 'email_at')::timestamptz, u.email_at),
    email_statut = case when p_patch ? 'email_statut' then p_patch ->> 'email_statut' else u.email_statut end,
    maj_at = now()
  where u.referral_id = p_referral
  returning u.etape into v_etape;
  if v_etape in ('expire', 'refuse') then
    update public.creator_referrals set statut = 'refuse', decide_at = now(), updated_at = now(),
           note_admin = concat_ws(' · ', nullif(note_admin, ''), 'Upwork : ' || coalesce(p_patch ->> 'raison', v_etape))
     where id = p_referral and statut = 'en_attente';
  elsif v_etape = 'accepte' then
    update public.creator_referrals set statut = 'accepte', decide_at = now(), updated_at = now()
     where id = p_referral and statut = 'en_attente';
  end if;
end;
$function$;
revoke all on function public.parrainage_upwork_maj(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.parrainage_upwork_maj(uuid, jsonb) to service_role;

-- Doublons vus par le passage, une fois l'id Upwork du profil connu : un contrat Upwork (actif ou non) avec ce
-- freelance, ou un autre parrainage via Upwork du même freelance.
create or replace function public.parrainage_upwork_doublon(p_referral uuid, p_freelancer text, p_nid text default null)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select 'contrat Upwork ' || coalesce(c.contrat_id, c.offre_id) from public.upwork_contrats c
      where c.freelancer_id in (p_freelancer, coalesce(p_nid, p_freelancer)) limit 1),
    (select 'déjà parrainé (' || u.referral_id || ')' from public.parrainage_upwork u
      where u.freelancer_id in (p_freelancer, coalesce(p_nid, p_freelancer)) and u.referral_id <> p_referral and u.etape <> 'refuse' limit 1));
$$;
revoke all on function public.parrainage_upwork_doublon(uuid, text, text) from public, anon, authenticated;
grant execute on function public.parrainage_upwork_doublon(uuid, text, text) to service_role;

-- L'offre acceptée : l'accueil crée le posteur depuis le contrat ; on relie le parrainage à ce posteur.
create or replace function public.parrainage_upwork_rattacher(p_referral uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $function$
declare
  u record;
  v_contrat text;
  v_recrue uuid;
begin
  select * into u from public.parrainage_upwork where referral_id = p_referral;
  if u is null or u.freelancer_id is null then return null; end if;
  select c.contrat_id into v_contrat from public.upwork_contrats c
   where c.freelancer_id = u.freelancer_id and c.contrat_id is not null order by c.debut_at desc nulls last limit 1;
  if v_contrat is null then return null; end if;
  select p.id into v_recrue from public.profiles p where p.upwork_contract_id = v_contrat limit 1;
  if v_recrue is null then return null; end if;
  return public.parrainage_relier(p_referral, u.parrain_id, v_recrue, 'parrainage via Upwork : contrat ' || v_contrat);
end;
$function$;
revoke all on function public.parrainage_upwork_rattacher(uuid) from public, anon, authenticated;
grant execute on function public.parrainage_upwork_rattacher(uuid) to service_role;

-- Les parrainages via Upwork n'ont pas d'email : ni la demande d'email au parrain (0584), ni le rapprochement
-- par le nom (parrainages_detecter, 6/11) ; ils sont reliés par leur contrat (parrainage_upwork_rattacher).
do $$
declare
  d text;
  n text;
begin
  d := pg_get_functiondef('public.parrainage_demandes_candidats'::regproc);
  if position('canal' in d) = 0 then
    n := replace(d, 'and cr.recrue_id is null', $r$and cr.recrue_id is null and coalesce(cr.canal, '') <> 'upwork' /* 1130 */$r$);
    if n = d then raise exception '1130 : parrainage_demandes_candidats a changé, filtre canal non posé'; end if;
    execute n;
  end if;
  -- Un email donné avec le lien Upwork ne déclenche pas la séquence d'emails Join (parrainage_declaration_tg).
  d := pg_get_functiondef('public.parrainage_declarations_inviter'::regproc);
  if position('canal' in d) = 0 then
    n := replace(d, 'and cr.recrue_id is null', $r$and cr.recrue_id is null and coalesce(cr.canal, '') <> 'upwork' /* 1130 */$r$);
    if n = d then raise exception '1130 : parrainage_declarations_inviter a changé, filtre canal non posé'; end if;
    execute n;
  end if;
  d := pg_get_functiondef('public.parrainages_detecter'::regproc);
  if position('canal' in d) = 0 then
    n := replace(d, 'and fr.recrue_id is null', $r$and fr.recrue_id is null and coalesce(fr.canal, '') <> 'upwork' /* 1130 */$r$);
    if n = d then raise exception '1130 : parrainages_detecter a changé, filtre canal non posé'; end if;
    execute n;
  end if;
end $$;

-- 9. Le bonus du parrain via Upwork : 10 $ partout (17/12, Max : pays prioritaires compris) ; le reste inchangé.
create or replace function public.parrainage_montant_referral(p_referral uuid)
returns numeric
language sql
stable
security definer
set search_path = public
as $function$
  select case
           when cr.canal = 'upwork' then
             coalesce((public.parrainage_upwork_reglage() ->> 'bonus')::numeric, 10)
           when cr.created_at < timestamptz '2026-12-09 11:14:07+00' then 10::numeric
           else coalesce((public.bonus_reglages()->>'parrainage_montant')::numeric, 0)
         end
    from public.creator_referrals cr
   where cr.id = p_referral
$function$;

-- La semaine du bonus : pour un ami venu par Upwork, la 2e semaine (lundi → dimanche, terminée) à 12 posts
-- publiés ou plus (réglage bonus.parrainage_posts_min_semaine) ; sinon la règle d'avant, inchangée.
create or replace function public.parrainage_semaine_filleul(p_recrue uuid, p_avant date)
returns date
language sql
stable
security definer
set search_path = public
as $function$
  select case
  when exists (select 1 from public.creator_referrals cr where cr.recrue_id = p_recrue and cr.canal = 'upwork' and cr.statut <> 'refuse') then
    (select s.semaine from (
        select date_trunc('week', coalesce(ps.date_publication_prevue, (coalesce(ps.publie_at, ps.created_at) at time zone 'Europe/Paris')::date))::date as semaine
          from public.passages ps join public.comptes c on c.id = ps.compte_id
         where c.poster_id = p_recrue and ps.publie_url is not null) s
      where s.semaine + 7 <= p_avant
      group by s.semaine
     having count(*) >= coalesce((select (valeur->>'parrainage_posts_min_semaine')::int from public.reglages where cle = 'bonus'), 12)
      order by s.semaine
      offset greatest(coalesce((select (valeur->>'parrainage_semaines_min')::int from public.reglages where cle = 'bonus'), 2) - 1, 0)
      limit 1)
  when coalesce((select pr.canal_paie from public.profiles pr where pr.id = p_recrue), 'upwork') in ('ruul', 'mellow') /* 0937 */ then
    (select min(s.semaine) from (
        select date_trunc('week', coalesce(ps.date_publication_prevue, (coalesce(ps.publie_at, ps.created_at) at time zone 'Europe/Paris')::date))::date as semaine
          from public.passages ps join public.comptes c on c.id = ps.compte_id
         where c.poster_id = p_recrue and ps.publie_url is not null) s
      where s.semaine + 7 <= p_avant
      group by s.semaine
     having count(*) >= coalesce((select (valeur->>'parrainage_posts_min_semaine')::int from public.reglages where cle = 'bonus'), 12)
      order by s.semaine limit 1)
  else
    (select min(ps.semaine) from public.paie_semaines ps
      where ps.poster_id = p_recrue and ps.paye_at is not null and coalesce(ps.montant_corrige, ps.montant) > 0
        and ps.semaine < p_avant)
  end;
$function$;

-- 10. Le passage, toutes les 30 min, seulement si le réglage est allumé (sinon le cron ne part même pas).
do $$
begin
  perform cron.unschedule('parrainage-upwork') where exists (select 1 from cron.job where jobname = 'parrainage-upwork');
  perform cron.schedule('parrainage-upwork', '17,47 * * * *', $c$
    select net.http_post(
      url := 'https://mbikecieskoobeizixig.supabase.co/functions/v1/upwork',
      headers := jsonb_build_object('content-type', 'application/json', 'x-cron-secret', public.cron_secret_lire()),
      body := '{"action":"parrainage_upwork"}'::jsonb,
      timeout_milliseconds := 280000)
    where public.parrainage_upwork_actif()
  $c$);
end $$;

-- 11. Le pop-up « Refer a friend » (pays recherchés en priorité) : PRÉPARÉ, jamais lancé ni planifié.
-- parrainage_priorites_popup(false) : le nombre de posteurs actifs qui le recevraient (rien n'est écrit) ;
-- parrainage_priorites_popup(true) : l'insère dans posteur_annonces, une fois par posteur (clé du réglage,
-- « parrainage_priorites:2026-12 » ; unique (poster_id, cle) : relancer ne crée aucun doublon).
create or replace function public.parrainage_priorites_popup(p_executer boolean default false)
returns jsonb
language plpgsql
security definer
set search_path = public
as $function$
declare
  r jsonb := coalesce((select valeur from public.reglages where cle = 'parrainage_priorites_popup'), '{}'::jsonb);
  v_cle text := nullif(r ->> 'cle', '');
  v_texte text := nullif(r ->> 'texte', '');
  n int;
begin
  if not (public.is_admin() or coalesce(auth.jwt() ->> 'role', '') = 'service_role') then
    raise exception 'parrainage_priorites_popup : réservé à l''admin' using errcode = '42501';
  end if;
  if v_cle is null or v_texte is null then raise exception 'parrainage_priorites_popup : réglage incomplet (cle, texte)'; end if;
  if not coalesce(p_executer, false) then
    select count(*) into n from public.profiles p
     where p.is_active
       and exists (select 1 from public.user_roles ur where ur.user_id = p.id and ur.role = 'poster')
       and not exists (select 1 from public.posteur_annonces a where a.poster_id = p.id and a.cle = v_cle);
    return jsonb_build_object('dry_run', true, 'cle', v_cle, 'a_inserer', n);
  end if;
  insert into public.posteur_annonces (poster_id, cle, texte)
  select p.id, v_cle, v_texte from public.profiles p
   where p.is_active
     and exists (select 1 from public.user_roles ur where ur.user_id = p.id and ur.role = 'poster')
  on conflict (poster_id, cle) do nothing;
  get diagnostics n = row_count;
  return jsonb_build_object('dry_run', false, 'cle', v_cle, 'inseres', n);
end;
$function$;
revoke all on function public.parrainage_priorites_popup(boolean) from public, anon;
grant execute on function public.parrainage_priorites_popup(boolean) to authenticated, service_role;
