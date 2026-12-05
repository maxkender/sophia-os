-- 0949 : correctifs du kill du vendredi (0947, 04/12). Additif.
-- 1. Un inactif que Max garde sur la page du vendredi (« Garder »), ou dont la ligne de la semaine est « pas sûr » sans
--    décision, n'est pas arrêté par les inactifs automatiques (samedi 19:07) : inactifs_detecter ne le rend plus.
-- 2. vendredi_decider : sur une ligne d'inactif (gérée par les inactifs automatiques), Max peut choisir « Garder »
--    (ou revenir à la proposition), rien d'autre.

-- La semaine (lundi) d'un jour, et le garde : Max a gardé le posteur, ou sa ligne est « pas sûr » non décidée.
create or replace function public.vendredi_garde(p_poster uuid, p_jour date)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.vendredi_decisions vd
     where vd.poster_id = p_poster
       and vd.lundi = date_trunc('week', p_jour)::date
       and vd.execution_statut is null
       and (vd.decision_max = 'keep' or (vd.decision_max is null and vd.categorie = 'pas_sur')));
$$;
revoke all on function public.vendredi_garde(uuid, date) from public, anon;
grant execute on function public.vendredi_garde(uuid, date) to authenticated, service_role;

-- inactifs_detecter (0797, 0807) : le garde ajouté au filtre final, rien d'autre ne change.
do $$
declare
  d text := pg_get_functiondef('public.inactifs_detecter(date)'::regprocedure);
  avant text := '   where not y.publie_14j and not y.en_warmup and not y.protege';
  apres text := '   where not y.publie_14j and not y.en_warmup and not y.protege
     and not public.vendredi_garde(y.id, p_jour) /* 0949 */';
begin
  if position('0949' in d) > 0 then return; end if;
  if position(avant in d) = 0 then raise exception '0949 : inactifs_detecter a changé, rien n''est modifié'; end if;
  execute replace(d, avant, apres);
end $$;

create or replace function public.vendredi_decider(p_id uuid, p_decision text, p_note text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  l public.vendredi_decisions;
begin
  if not public.is_admin_strict() then raise exception 'vendredi_decider : réservé à l''admin'; end if;
  if p_decision is not null and p_decision not in ('kill_pay', 'kill_np', 'recreate', 'keep') then
    raise exception 'vendredi_decider : décision % inconnue', p_decision;
  end if;
  select * into l from public.vendredi_decisions where id = p_id for update;
  if not found then raise exception 'vendredi_decider : ligne introuvable'; end if;
  if l.execution_statut is not null then raise exception 'vendredi_decider : déjà exécuté (%)', l.execution_statut; end if;
  -- Un inactif : seulement « Garder » (il n'est alors pas arrêté à 19:07), ou revenir à la proposition.
  if not l.executable and p_decision is not null and p_decision <> 'keep' then
    raise exception 'vendredi_decider : inactif géré par les inactifs automatiques (seulement Garder)';
  end if;
  -- Jamais « kill & don't pay » avec une demande support ouverte ou une absence excusée.
  if p_decision = 'kill_np' and (
       exists (select 1 from public.support_demandes d where d.poster_id = l.poster_id and d.statut = 'ouvert')
       or exists (select 1 from generate_series(l.lundi, l.lundi + 4, interval '1 day') g
                   where public.posteur_jour_excuse(l.poster_id, g::date) is not null)) then
    raise exception 'vendredi_decider : kill & don''t pay impossible (demande support ouverte ou absence excusée)';
  end if;
  if p_decision = 'recreate' and l.compte_id is null then raise exception 'vendredi_decider : pas de compte à recréer'; end if;
  update public.vendredi_decisions
     set decision_max = p_decision, decision_max_par = case when p_decision is null then null else auth.uid() end,
         decision_max_at = case when p_decision is null then null else now() end,
         note = nullif(btrim(coalesce(p_note, '')), '')
   where id = p_id;
end;
$$;
revoke all on function public.vendredi_decider(uuid, text, text) from public, anon;
grant execute on function public.vendredi_decider(uuid, text, text) to authenticated;

notify pgrst, 'reload schema';
