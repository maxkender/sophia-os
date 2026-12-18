-- 17/12 (Max) : « tu peux en faire commencer 15 et les autres il faut leur mettre qu'ils ont un message d'attente,
-- et met en attente tous les autres parrainages » (Brésil, cohorte du 21/12), puis « Sans date » et « Dashboard
-- seulement ».
--
-- Une liste d'attente SANS DATE, en ajout seulement :
--   * `posteurs_attente` : une ligne par personne en attente (fiche OS, ou candidature Join pas encore signée) ;
--   * `attente_tenir()` (cron toutes les heures) : tant qu'une personne est en attente, son lundi de départ
--     (profiles.cohorte_lundi) reste au moins au lundi d'après le prochain : elle ne commence jamais, les rappels
--     « vendredi avant le lundi » ne partent jamais, le warm-up suit (trigger profiles_cohorte_warmup, 0391). Rien
--     de ce qui a déjà été publié n'est touché : une fiche qui a déjà publié n'est jamais décalée ;
--   * le réglage `attente_auto` : les nouvelles candidatures Join d'un pays listé (BR) entrent d'elles-mêmes en
--     attente (les parrainages brésiliens en cours) ;
--   * le pop-up du dashboard (posteur_annonces, 0490), une fois par personne, en anglais ;
--   * `mon_attente()` : le dashboard cache la date de départ d'une personne en attente ;
--   * `attente_lever(poster, lundi)` (admin) : la personne sort de l'attente et commence ce lundi-là.
-- Join n'est pas modifié (ni son code, ni ses lignes).
-- Retour arrière : select cron.unschedule('attente-tenir'); puis drop des fonctions et de la table.

create table if not exists public.posteurs_attente (
  id uuid primary key default gen_random_uuid(),
  poster_id uuid unique references public.profiles(id),
  candidature_id uuid unique,
  motif text not null,
  cohorte_initiale date,
  depuis timestamptz not null default now(),
  leve_at timestamptz,
  leve_par uuid,
  lundi_leve date,
  check (poster_id is not null or candidature_id is not null)
);
alter table public.posteurs_attente enable row level security;

insert into public.reglages (cle, valeur)
values ('attente_auto', '{"actif": true, "pays": ["BR"], "cohorte_apres": "2026-12-21", "depuis": "2026-11-17"}'::jsonb)
on conflict (cle) do nothing;

insert into public.reglages (cle, valeur)
values ('attente_message', to_jsonb('Thanks for joining! We have more creators than spots right now, so you''re on our waiting list. You don''t need to do anything for now. We''ll message you before your start date.'::text))
on conflict (cle) do nothing;

create or replace function public.attente_tenir()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_auj date := (now() at time zone 'Europe/Paris')::date;
  v_cible date;
  v_auto jsonb := (select valeur from public.reglages where cle = 'attente_auto');
  v_texte text := coalesce((select valeur #>> '{}' from public.reglages where cle = 'attente_message'), '');
  v_ajoutes int := 0;
  v_relies int := 0;
  v_decales int := 0;
  v_ignores int := 0;
  r record;
begin
  -- Le lundi d'après le prochain (un lundi : dans 14 jours).
  v_cible := v_auj + (8 - extract(isodow from v_auj)::int) + 7;

  -- 1. Les candidatures Join d'un pays en attente automatique.
  if coalesce((v_auto ->> 'actif')::boolean, false) then
    insert into public.posteurs_attente (candidature_id, poster_id, motif, cohorte_initiale)
    select jc.id, jc.profile_id, 'auto:' || upper(jc.pays), jc.cohorte
      from public.join_candidatures jc
     where not coalesce(jc.test, false)
       and upper(jc.pays) in (select upper(x) from jsonb_array_elements_text(coalesce(v_auto -> 'pays', '[]'::jsonb)) x)
       and jc.cree_at >= coalesce((v_auto ->> 'depuis')::date, v_auj)
       and (jc.cohorte is null or jc.cohorte > coalesce((v_auto ->> 'cohorte_apres')::date, v_auj))
       and jc.decision is distinct from 'refusee'
       and jc.expire_at is null
       and not exists (select 1 from public.posteurs_attente a where a.candidature_id = jc.id)
       and (jc.profile_id is null or not exists (select 1 from public.posteurs_attente a where a.poster_id = jc.profile_id))
    on conflict do nothing;
    get diagnostics v_ajoutes = row_count;
  end if;

  -- 2. Une candidature qui vient de signer : sa fiche OS.
  update public.posteurs_attente a
     set poster_id = jc.profile_id
    from public.join_candidatures jc
   where a.candidature_id = jc.id and a.poster_id is null and jc.profile_id is not null
     and not exists (select 1 from public.posteurs_attente b where b.poster_id = jc.profile_id);
  get diagnostics v_relies = row_count;

  -- 3. Le départ repoussé tant que la personne est en attente.
  for r in
    select a.id, a.poster_id, p.cohorte_lundi
      from public.posteurs_attente a
      join public.profiles p on p.id = a.poster_id
     where a.leve_at is null and p.is_active
  loop
    if exists (select 1 from public.passages pa join public.comptes co on co.id = pa.compte_id
                where co.poster_id = r.poster_id
                  and (pa.publie_url is not null or pa.publie_at is not null or pa.statut::text = 'publie')) then
      v_ignores := v_ignores + 1;  -- a déjà publié : on ne touche à rien
      continue;
    end if;
    if r.cohorte_lundi is null or r.cohorte_lundi < v_cible then
      -- Ce qui était prévu pour l'ancien départ (posts non publiés, relances) ne vaut plus (comme cohorte_reporter, 0392).
      delete from public.passages pa
       using public.comptes co
       where co.id = pa.compte_id and co.poster_id = r.poster_id
         and pa.publie_url is null and pa.publie_at is null and pa.statut::text <> 'publie';
      update public.profiles set cohorte_lundi = v_cible where id = r.poster_id;
      delete from public.relances_prevues where poster_id = r.poster_id and type <> 'mercredi';
      update public.recrues_rouges set decision = 'reporter', decision_at = now()
       where poster_id = r.poster_id and decision is null;
      v_decales := v_decales + 1;
    end if;
    if v_texte <> '' then
      insert into public.posteur_annonces (poster_id, cle, texte)
      values (r.poster_id, 'attente:' || r.id::text, v_texte)
      on conflict (poster_id, cle) do nothing;
    end if;
  end loop;

  return jsonb_build_object('cible', v_cible, 'ajoutes', v_ajoutes, 'relies', v_relies, 'decales', v_decales, 'deja_publie', v_ignores);
end;
$$;
revoke execute on function public.attente_tenir() from public, anon, authenticated;
grant execute on function public.attente_tenir() to service_role;

-- Le dashboard : la personne connectée est-elle en attente ?
create or replace function public.mon_attente()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.posteurs_attente a where a.poster_id = auth.uid() and a.leve_at is null);
$$;
revoke execute on function public.mon_attente() from public, anon;
grant execute on function public.mon_attente() to authenticated;

-- Sortir de l'attente : la personne commence le lundi donné.
create or replace function public.attente_lever(p_poster uuid, p_lundi date)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'attente_lever : réservé à l''admin';
  end if;
  if p_lundi is null or extract(isodow from p_lundi) <> 1 or p_lundi <= (now() at time zone 'Europe/Paris')::date then
    raise exception 'attente_lever : il faut un lundi à venir';
  end if;
  update public.posteurs_attente set leve_at = now(), leve_par = auth.uid(), lundi_leve = p_lundi
   where poster_id = p_poster and leve_at is null;
  if not found then
    raise exception 'attente_lever : ce posteur n''est pas en attente';
  end if;
  update public.profiles set cohorte_lundi = p_lundi where id = p_poster;
end;
$$;
revoke execute on function public.attente_lever(uuid, date) from public, anon;
grant execute on function public.attente_lever(uuid, date) to authenticated;

do $c$
begin
  if not exists (select 1 from cron.job where jobname = 'attente-tenir') then
    perform cron.schedule('attente-tenir', '7 * * * *', 'select public.attente_tenir()');
  end if;
end
$c$;

notify pgrst, 'reload schema';
