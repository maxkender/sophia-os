-- 0892 (30/11, Max) : parrainage vers Join.
--  1. La relance Join des filleuls en attente : un email (J0, lien join.vikstudios.com/?ref=<code>) une seule fois par
--     filleul, journalisé dans parrainage_relances_join ; l'envoi est aussi noté dans parrainage_envois (étape 10) pour
--     que les ouvertures et les clics remontent sur l'invitation.
--  2. Le suivi des ouvertures et des clics relu chez Brevo (parrainage_evenement_date : la date de l'événement).
--  3. Le rattachement au parrain d'un candidat Join qui a tapé un code, un email, un @ ou un nom : sûr → relié
--     (parrainage_relier) ; doute → à vérifier (parrainages_detections « a_confirmer » + carte, comme les autres doutes).
-- Ajouts seulement : aucune ligne existante modifiée par la migration.

create table if not exists public.parrainage_relances_join (
  referral_id uuid primary key references public.creator_referrals (id) on delete cascade,
  invitation_id uuid references public.parrainage_invitations (id) on delete set null,
  email text not null,
  langue text,
  code text,
  ok boolean not null default false,
  message_id text,
  erreur text,
  envoye_at timestamptz not null default now()
);
alter table public.parrainage_relances_join enable row level security;
create policy parrainage_relances_join_admin on public.parrainage_relances_join for select to authenticated using (public.is_admin());

-- Les filleuls à relancer vers Join (ou, avec p_tous, toute la liste avec la raison de chaque exclusion).
create or replace function public.parrainage_relance_join_cibles(p_limite integer default 500, p_tous boolean default false)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if coalesce(auth.role(), '') <> 'service_role' then raise exception 'parrainage_relance_join_cibles : réservé à la fonction parrainage'; end if;
  return coalesce((
    select jsonb_agg(x) from (
      select jsonb_build_object(
               'referral_id', b.id, 'invitation_id', b.inv_id, 'email', b.em, 'prenom', coalesce(nullif(btrim(b.prenom), ''), 'there'),
               'pays', b.pc, 'langue', coalesce(b.inv_langue, public.parrainage_langue_pays(nullif(b.pc, '??')), b.pays, 'en'),
               'code', public.parrainage_code(b.referrer_id), 'token', b.inv_token, 'invitation', b.inv_statut,
               'referrer', coalesce(nullif(btrim(pr.prenom), ''), 'A friend'),
               'tarif', coalesce(zp.tarif, (select c.tarif from public.zones_paie c where c.zone = 'C')),
               'raison', b.raison) as x
        from (
          select r.*, lower(btrim(coalesce(r.contact_email, ''))) as em, i.id as inv_id, i.statut as inv_statut, i.langue as inv_langue,
                 i.token as inv_token, coalesce(nullif(i.pays, '?'), public.parrainage_pays_de_langue(r.pays)) as pc,
                 case
                   when lower(btrim(coalesce(r.contact_email, ''))) !~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' then 'sans_email'
                   when exists (select 1 from public.parrainage_relances_join j where j.referral_id = r.id) then 'deja_relance'
                   when i.id is null then 'sans_invitation'
                   when i.statut in ('postule', 'rebond', 'desinscrit') then i.statut
                   when i.statut in ('a_envoyer', 'en_cours') then 'sequence_en_cours'
                   when exists (select 1 from public.parrainage_desinscrits d where d.email = lower(btrim(r.contact_email))) then 'desinscrit'
                   when exists (select 1 from public.profiles p where lower(p.email) = lower(btrim(r.contact_email)) or lower(p.email_perso) = lower(btrim(r.contact_email))) then 'deja_posteur'
                   when exists (select 1 from public.join_candidatures jc where lower(jc.email) = lower(btrim(r.contact_email))) then 'deja_candidat_join'
                   when exists (select 1 from public.ruul_candidatures c where lower(c.email) = lower(btrim(r.contact_email))) then 'deja_candidat_site'
                   when exists (select 1 from public.parrainage_pays pp where pp.pays = coalesce(nullif(i.pays, '?'), public.parrainage_pays_de_langue(r.pays)) and not pp.recrutement_ouvert) then 'pays_ferme'
                   when exists (select 1 from public.ruul_pays rp where rp.code = coalesce(nullif(i.pays, '?'), public.parrainage_pays_de_langue(r.pays)) and not rp.inscription) then 'ruul_bloque'
                   else null
                 end as raison
            from public.creator_referrals r
            left join lateral (select * from public.parrainage_invitations i2 where i2.referral_id = r.id order by i2.cree_at desc limit 1) i on true
           where r.statut = 'en_attente' and r.recrue_id is null and r.referrer_id is not null
        ) b
        left join public.profiles pr on pr.id = b.referrer_id
        left join public.zones_paie_pays z on upper(z.pays) = b.pc and z.retire_at is null
        left join public.zones_paie zp on zp.zone = z.zone
       where p_tous or b.raison is null
       order by b.created_at
       limit greatest(1, least(p_limite, 1000))) t), '[]'::jsonb);
end;
$$;

create or replace function public.parrainage_relance_join_noter(p_referral uuid, p_invitation uuid, p_email text, p_langue text, p_code text,
                                                                 p_ok boolean, p_message_id text, p_erreur text)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if coalesce(auth.role(), '') <> 'service_role' then raise exception 'parrainage_relance_join_noter : réservé à la fonction parrainage'; end if;
  insert into public.parrainage_relances_join (referral_id, invitation_id, email, langue, code, ok, message_id, erreur)
  values (p_referral, p_invitation, p_email, p_langue, p_code, p_ok, p_message_id, left(p_erreur, 500))
  on conflict (referral_id) do update set ok = excluded.ok, message_id = excluded.message_id, erreur = excluded.erreur, envoye_at = now()
   where not public.parrainage_relances_join.ok;
  -- Étape 10 : la relance Join, pour que parrainage_evenement retrouve l'invitation par le message_id.
  if p_ok and p_invitation is not null and p_message_id is not null then
    insert into public.parrainage_envois (invitation_id, etape, ok, message_id) values (p_invitation, 10, true, p_message_id);
  end if;
end;
$$;

-- Un événement Brevo relu après coup : la date de l'événement (pas celle de la lecture).
create or replace function public.parrainage_evenement_date(p_message_id text, p_type text, p_at timestamptz)
returns boolean
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_id uuid;
begin
  if coalesce(auth.role(), '') <> 'service_role' then raise exception 'parrainage_evenement_date : réservé à la fonction parrainage'; end if;
  select invitation_id into v_id from public.parrainage_envois where message_id = p_message_id order by at desc limit 1;
  if v_id is null then return false; end if;
  if p_type = 'ouvert' then
    update public.parrainage_invitations set ouvert_at = least(coalesce(ouvert_at, p_at), p_at) where id = v_id and (ouvert_at is null or ouvert_at > p_at);
  elsif p_type = 'clique' then
    update public.parrainage_invitations
       set clique_at = least(coalesce(clique_at, p_at), p_at), ouvert_at = least(coalesce(ouvert_at, p_at), p_at)
     where id = v_id and (clique_at is null or clique_at > p_at or ouvert_at is null or ouvert_at > p_at);
  end if;
  return true;
end;
$$;

-- Le parrain que désigne un texte tapé par un candidat (code, email, @ TikTok, nom). `certain` : un seul parrain
-- possible, sans ambiguïté ; sinon `candidats` (pour la carte « à vérifier »).
create or replace function public.parrainage_resoudre_texte(p_texte text, p_recrue uuid default null)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public', 'extensions'
as $$
declare
  t text := btrim(coalesce(p_texte, ''));
  v_code text;
  v_ids uuid[];
  v_mots text[];
  v_norm text;
begin
  if t = '' then return jsonb_build_object('certain', false, 'methode', 'vide', 'candidats', '[]'::jsonb); end if;
  -- 1. Un code (avec ou sans espaces, #, minuscules).
  v_code := upper(regexp_replace(t, '[\s#]', '', 'g'));
  select array_agg(c.poster_id) into v_ids from public.parrainage_codes c where c.code = v_code;
  if cardinality(v_ids) = 1 then return jsonb_build_object('certain', true, 'methode', 'code', 'parrain_id', v_ids[1]); end if;
  -- 2. Un email.
  if t ~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' then
    select array_agg(distinct p.id) into v_ids from public.profiles p
     where (lower(p.email) = lower(t) or lower(p.email_perso) = lower(t)) and p.id is distinct from p_recrue;
    if cardinality(v_ids) = 1 then return jsonb_build_object('certain', true, 'methode', 'email', 'parrain_id', v_ids[1]); end if;
    return jsonb_build_object('certain', false, 'methode', 'email', 'candidats', coalesce(to_jsonb(v_ids), '[]'::jsonb));
  end if;
  -- 3. Un pseudo TikTok (@handle, ou un mot sans espace qui est un handle connu).
  if t !~ '\s' then
    select array_agg(distinct co.poster_id) into v_ids from public.comptes co
     where (lower(ltrim(co.handle_tiktok, '@')) = lower(ltrim(t, '@')) or lower(ltrim(co.handle_instagram, '@')) = lower(ltrim(t, '@')))
       and co.poster_id is not null and co.poster_id is distinct from p_recrue;
    if cardinality(v_ids) = 1 then return jsonb_build_object('certain', true, 'methode', 'handle', 'parrain_id', v_ids[1]); end if;
    if left(t, 1) = '@' then
      return jsonb_build_object('certain', false, 'methode', 'handle', 'candidats', coalesce(to_jsonb(v_ids), '[]'::jsonb));
    end if;
  end if;
  -- 4. Un nom : prénom et nom complets → certain s'il n'y a qu'un posteur ; un prénom seul → toujours à vérifier.
  v_norm := lower(unaccent(regexp_replace(t, '\s+', ' ', 'g')));
  v_mots := string_to_array(v_norm, ' ');
  select array_agg(distinct p.id) into v_ids from public.profiles p
   where p.id is distinct from p_recrue and coalesce(p.prenom, '') <> ''
     and (lower(unaccent(btrim(coalesce(p.prenom, '') || ' ' || coalesce(p.nom, '')))) = v_norm
          or lower(unaccent(btrim(coalesce(p.nom, '') || ' ' || coalesce(p.prenom, '')))) = v_norm);
  if cardinality(v_mots) >= 2 and cardinality(v_ids) = 1 then
    return jsonb_build_object('certain', true, 'methode', 'nom_complet', 'parrain_id', v_ids[1]);
  end if;
  if coalesce(cardinality(v_ids), 0) = 0 then
    select array_agg(distinct p.id) into v_ids from (
      select p.id from public.profiles p
       where p.id is distinct from p_recrue and lower(unaccent(split_part(btrim(coalesce(p.prenom, '')), ' ', 1))) = v_mots[1]
       limit 20) p;
  end if;
  return jsonb_build_object('certain', false, 'methode', 'nom', 'candidats', coalesce(to_jsonb(v_ids), '[]'::jsonb));
end;
$$;
revoke all on function public.parrainage_resoudre_texte(text, uuid) from public, anon, authenticated;

-- Les candidats Join devenus posteurs dont le parrain n'est pas encore relié : le code ?ref=, puis le texte tapé.
create or replace function public.parrainage_join_rattacher(p_limite integer default 200)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  j record;
  v jsonb;
  v_parrain uuid;
  v_ref uuid;
  v_det uuid;
  v_cands jsonb;
  v_relies integer := 0;
  v_a_verifier integer := 0;
  v_texte text;
begin
  for j in
    select jc.id, jc.profile_id, jc.parrain, jc.source->>'ref' as ref, jc.cree_at
      from public.join_candidatures jc
     where not jc.test and jc.profile_id is not null
       and (nullif(btrim(coalesce(jc.parrain, '')), '') is not null or nullif(btrim(coalesce(jc.source->>'ref', '')), '') is not null)
       and not exists (select 1 from public.creator_referrals r where r.recrue_id = jc.profile_id and r.statut = 'accepte')
       and not exists (select 1 from public.parrainages_detections d where d.source_ref = 'join:' || jc.id)
     order by jc.cree_at
     limit greatest(1, least(p_limite, 1000))
  loop
    v_parrain := null;
    v_texte := null;
    -- Le code du lien d'abord (le plus sûr), puis ce que le candidat a tapé.
    if nullif(btrim(coalesce(j.ref, '')), '') is not null then
      v := public.parrainage_resoudre_texte(j.ref, j.profile_id);
      if (v->>'certain')::boolean then v_parrain := (v->>'parrain_id')::uuid; v_texte := j.ref; end if;
    end if;
    if v_parrain is null and nullif(btrim(coalesce(j.parrain, '')), '') is not null then
      v := public.parrainage_resoudre_texte(j.parrain, j.profile_id);
      v_texte := j.parrain;
      if (v->>'certain')::boolean then v_parrain := (v->>'parrain_id')::uuid; end if;
    end if;
    if v_parrain = j.profile_id then v_parrain := null; end if;

    if v_parrain is not null then
      -- Une déclaration du parrain pour ce filleul existe peut-être déjà (même email) : on la relie plutôt que d'en créer une.
      select r.id into v_ref from public.creator_referrals r
        join public.profiles pr on pr.id = j.profile_id
       where r.referrer_id = v_parrain and r.recrue_id is null and r.statut = 'en_attente'
         and lower(btrim(coalesce(r.contact_email, ''))) in (lower(coalesce(pr.email_perso, '')), lower(coalesce(pr.email, '')))
       limit 1;
      v_ref := public.parrainage_relier(v_ref, v_parrain, j.profile_id, 'Join : ' || left(coalesce(v_texte, ''), 80) || ' (' || (v->>'methode') || ')');
      insert into public.parrainages_detections (source, source_ref, referral_id, parrain_id, recrue_id, nom_cite, sens, extrait, candidats, statut)
      values ('join', 'join:' || j.id, v_ref, v_parrain, j.profile_id, left(v_texte, 120), 'parrain',
              'Join : parrain tapé « ' || left(coalesce(j.parrain, ''), 80) || ' », lien ?ref=' || coalesce(j.ref, '—'), '[]'::jsonb,
              case when v_ref is null then 'a_confirmer' else 'relie' end)
      returning id into v_det;
      if v_ref is null then perform public.parrainage_carte(v_det); v_a_verifier := v_a_verifier + 1; else v_relies := v_relies + 1; end if;
    else
      select coalesce(jsonb_agg(jsonb_build_object('poster_id', p.id, 'nom', btrim(coalesce(p.prenom, '') || ' ' || coalesce(p.nom, '')), 'score', 0.5)), '[]'::jsonb)
        into v_cands
        from public.profiles p where p.id in (select (jsonb_array_elements_text(coalesce(v->'candidats', '[]'::jsonb)))::uuid);
      insert into public.parrainages_detections (source, source_ref, recrue_id, nom_cite, sens, extrait, candidats, statut)
      values ('join', 'join:' || j.id, j.profile_id, left(coalesce(v_texte, j.ref, ''), 120), 'parrain',
              'Join : parrain tapé « ' || left(coalesce(j.parrain, ''), 80) || ' », lien ?ref=' || coalesce(j.ref, '—'), v_cands,
              case when jsonb_array_length(v_cands) = 0 then 'sans_candidat' else 'a_confirmer' end)
      returning id into v_det;
      if jsonb_array_length(v_cands) > 0 then perform public.parrainage_carte(v_det); end if;
      v_a_verifier := v_a_verifier + 1;
    end if;
  end loop;
  return jsonb_build_object('relies', v_relies, 'a_verifier', v_a_verifier);
end;
$$;
revoke all on function public.parrainage_join_rattacher(integer) from public, anon, authenticated;
revoke all on function public.parrainage_relance_join_cibles(integer, boolean) from public, anon, authenticated;
revoke all on function public.parrainage_relance_join_noter(uuid, uuid, text, text, text, boolean, text, text) from public, anon, authenticated;
revoke all on function public.parrainage_evenement_date(text, text, timestamptz) from public, anon, authenticated;
