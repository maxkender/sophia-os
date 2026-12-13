-- 12/12 (Max) : « enlève le garde fou ». Max peut choisir « kill & don't pay » même avec une demande support ouverte
-- ou une absence excusée (l'encadré rouge les lui montre avant de décider).
create or replace function public.vendredi_decider(p_id uuid, p_decision text, p_note text default null)
 returns void
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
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
  if not l.executable and p_decision is not null and p_decision <> 'keep' then
    raise exception 'vendredi_decider : inactif géré par les inactifs automatiques (seulement Garder)';
  end if;
  if p_decision = 'recreate' and l.compte_id is null then raise exception 'vendredi_decider : pas de compte à recréer'; end if;
  update public.vendredi_decisions
     set decision_max = p_decision, decision_max_par = case when p_decision is null then null else auth.uid() end,
         decision_max_at = case when p_decision is null then null else now() end,
         note = nullif(btrim(coalesce(p_note, '')), '')
   where id = p_id;
end;
$function$;
