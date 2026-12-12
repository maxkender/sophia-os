-- 11/12 (Max) : « la cause du kill doit être précise : si c'est un STOP (je ne peux pas changer), si je l'ai décidé
-- dans la semaine sur une fiche, il faut que je le voie ». Lecture seule, pour la page du vendredi.
--   stop  : le posteur a demandé à arrêter (arrets.source = 'je_ne_veux_plus'), non annulé ;
--   fiche : un arrêt demandé à la main par quelqu'un (arrets.source = 'manuel' avec demande_par) depuis le lundi ;
--   kill_sans_paie : un « kill & don't pay » décidé pour cette semaine (paie_kills_sans_paie).
create or replace function public.vendredi_origines(p_lundi date)
returns setof jsonb
language plpgsql stable security definer
set search_path to 'public'
as $$
begin
  if not public.is_admin() then raise exception 'vendredi_origines : réservé à l''admin'; end if;
  return query
  select jsonb_build_object(
           'poster_id', a.poster_id,
           'type', case when a.source = 'je_ne_veux_plus' then 'stop' else 'fiche' end,
           'motif', a.motif,
           'quand', a.created_at,
           'par', (select nullif(concat_ws(' ', h.prenom, h.nom), '') from public.profiles h where h.id = a.demande_par),
           'statut', a.statut)
    from public.arrets a
   where a.annule_at is null
     and a.poster_id in (select d.poster_id from public.vendredi_decisions d where d.lundi = p_lundi)
     and ((a.source = 'je_ne_veux_plus' and (a.created_at >= p_lundi - 7 or a.statut in ('a_faire', 'en_cours')))
       or (a.source = 'manuel' and a.demande_par is not null and a.created_at >= p_lundi))
  union all
  select jsonb_build_object(
           'poster_id', k.poster_id,
           'type', 'kill_sans_paie',
           'motif', k.raison,
           'quand', k.decide_at,
           'par', (select nullif(concat_ws(' ', h.prenom, h.nom), '') from public.profiles h where h.id = k.decide_par))
    from public.paie_kills_sans_paie k
   where k.annule_at is null and k.semaine = p_lundi
     and k.poster_id in (select d.poster_id from public.vendredi_decisions d where d.lundi = p_lundi);
end $$;

revoke all on function public.vendredi_origines(date) from public, anon;
grant execute on function public.vendredi_origines(date) to authenticated;
