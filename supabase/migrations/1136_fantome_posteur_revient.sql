-- 1136 : le posteur d'un compte FANTÔME (1129) le voit dans son app, et peut
-- le remettre en route lui-même (décision d'Adrien du 17/12).
--
--   * Warm-up jamais lancé : le bouton « Start warmup » habituel. Lancer le
--     warm-up remet le compte actif (raison « warmup_lance ») : `manage-users`
--     (action start_warmup) appelle `fantome_revenir` juste après. Sans ça, le
--     warm-up démarrerait sur un compte inactif, que le tirage et minuit
--     sautent : il ne recevrait jamais de post.
--   * Warm-up déjà lancé : un bouton « I'm here, sorry, I can start » remet le
--     compte actif (raison « posteur_revenu »).
--
-- Un compte revenu se comporte comme un compte réactivé à la main : la règle A
-- recompte trois jours depuis le retour (s'il ne publie toujours rien, il
-- repasse fantôme le mercredi suivant), la règle B attend sept jours. Il
-- reprend son label : si une recrue de sa langue a pris la place libérée
-- entre-temps (1134), le label a deux comptes dans cette langue.
--
-- Jamais un COUPÉ (Kill du samedi, `non_renouveler`) ni un posteur inactif.
--
-- CE QUE ÇA AJOUTE.
--   1. `mes_comptes_fantomes()` : les comptes fantômes du posteur connecté
--      (règle, jour du passage, warm-up lancé ou non). Lu par `mesComptes`.
--   2. `fantome_revenir(compte, raison)` : le geste. Le posteur sur SON compte,
--      l'admin et le Head of Ops, ou le service (Edge). Sans fantôme ouvert sur
--      ce compte : ne fait rien (`deja`).
--   3. reactive_raison accepte « posteur_revenu » et « warmup_lance » (et
--      « compte_neuf », 1135, quel que soit l'ordre d'application).
--
-- ✅ Appliquée le 18/12 (MCP, go d'Adrien), après un essai complet dans une
-- transaction annulée (posteur : voit son fantôme, ne touche pas celui d'un
-- autre, revient, 2e appel sans effet ; service : warmup_lance). Le front et
-- l'Edge tolèrent son absence (sans elle : l'app comme avant).
-- Retour arrière : `drop function public.fantome_revenir(uuid, text),
-- public.mes_comptes_fantomes()`.

set lock_timeout = '5s';

alter table public.comptes_inactivations_auto
  drop constraint if exists comptes_inactivations_auto_reactive_raison_check;
alter table public.comptes_inactivations_auto
  add constraint comptes_inactivations_auto_reactive_raison_check
  check (reactive_raison in ('a_publie', 'mellow_pret', 'cohorte_reportee', 'attente_levee', 'a_la_main',
                             'compte_neuf', 'posteur_revenu', 'warmup_lance'));

create or replace function public.mes_comptes_fantomes()
returns table (compte_id uuid, regle text, depuis date, warmup_commence boolean)
language sql
stable
security definer
set search_path = public
as $$
  select i.compte_id, i.regle, i.jour, c.warmup_started_at is not null
    from public.comptes_inactivations_auto i
    join public.comptes c on c.id = i.compte_id
   where c.poster_id = auth.uid()
     and i.reactive_at is null and i.coupe_at is null
     and not c.is_active
     and not coalesce(c.non_renouveler, false);
$$;
revoke all on function public.mes_comptes_fantomes() from public, anon;
grant execute on function public.mes_comptes_fantomes() to authenticated, service_role;
comment on function public.mes_comptes_fantomes() is
  '1136 : les comptes fantômes (1129) du posteur connecté, pour son app : règle, jour du passage, warm-up lancé ou non.';

create or replace function public.fantome_revenir(p_compte uuid, p_raison text default 'posteur_revenu')
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_poster uuid;
  v_coupe boolean;
  v_poster_actif boolean;
  v_ligne uuid;
  v_raison text := case when p_raison in ('posteur_revenu', 'warmup_lance') then p_raison else 'posteur_revenu' end;
begin
  if coalesce(auth.role(), '') = 'anon' then
    raise exception 'fantome_revenir : connexion requise' using errcode = '42501';
  end if;

  select c.poster_id, coalesce(c.non_renouveler, false), coalesce(pr.is_active, true)
    into v_poster, v_coupe, v_poster_actif
    from public.comptes c
    join public.profiles pr on pr.id = c.poster_id
   where c.id = p_compte
   for update of c;
  if not found then
    raise exception 'fantome_revenir : compte introuvable';
  end if;

  if coalesce(auth.role(), '') <> 'service_role'
     and auth.uid() is distinct from v_poster
     and not public.is_admin() then
    raise exception 'fantome_revenir : pas ton compte' using errcode = '42501';
  end if;

  select i.id into v_ligne
    from public.comptes_inactivations_auto i
   where i.compte_id = p_compte and i.reactive_at is null and i.coupe_at is null
   for update;
  if v_ligne is null then
    return jsonb_build_object('ok', true, 'deja', true);
  end if;
  if v_coupe then
    return jsonb_build_object('ok', false, 'error', 'coupe');
  end if;
  if not v_poster_actif then
    return jsonb_build_object('ok', false, 'error', 'posteur_inactif');
  end if;

  update public.comptes set is_active = true where id = p_compte and not is_active;
  update public.comptes_inactivations_auto
     set reactive_at = now(), reactive_raison = v_raison
   where id = v_ligne;
  return jsonb_build_object('ok', true, 'raison', v_raison);
end;
$$;
revoke all on function public.fantome_revenir(uuid, text) from public, anon;
grant execute on function public.fantome_revenir(uuid, text) to authenticated, service_role;
comment on function public.fantome_revenir(uuid, text) is
  '1136 : remet actif un compte fantôme (1129) : le posteur sur son compte (« I''m here », ou Start warmup via manage-users), l''admin, ou le service. Jamais un coupé.';
