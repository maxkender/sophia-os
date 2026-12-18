-- 11/12 (Max) : « un encadré rouge si la personne a ouvert un ticket non résolu, a envoyé un message Slack pas
-- répondu, a dit qu'elle était absente… les infos du cerveau ». Lecture seule, pour la page du vendredi.
create or replace function public.vendredi_signaux(p_lundi date)
returns setof jsonb
language plpgsql stable security definer
set search_path to 'public'
as $$
begin
  if not public.is_admin() then raise exception 'vendredi_signaux : réservé à l''admin'; end if;
  return query
  with p as (select distinct d.poster_id from public.vendredi_decisions d where d.lundi = p_lundi)
  -- Tickets / messages (Help, Slack, WhatsApp, email, Upwork) pas encore résolus.
  select jsonb_build_object('poster_id', s.poster_id, 'type', 'ticket', 'source', s.source, 'quand', s.cree_at,
           'texte', left(coalesce(nullif(s.resume, ''), s.texte), 200))
    from public.support_demandes s join p on p.poster_id = s.poster_id
   where s.statut in ('ouvert', 'bot') and s.doublon_de is null and s.cree_at > p_lundi - 30
  union all
  -- Absences déclarées qui touchent la semaine (ou déclarées depuis 7 jours).
  select jsonb_build_object('poster_id', a.poster_id, 'type', 'absence', 'source', a.source, 'quand', a.declare_at,
           'texte', concat('Absent du ', a.debut, coalesce(' au ' || a.fin, ''), coalesce(' : ' || left(a.raison, 150), '')))
    from public.absences_declarees a join p on p.poster_id = a.poster_id
   where (a.debut <= p_lundi + 6 and coalesce(a.fin, a.debut + coalesce(a.jours, 1)) >= p_lundi) or a.declare_at >= p_lundi - 7
  union all
  -- Pauses qui touchent la semaine.
  select jsonb_build_object('poster_id', x.poster_id, 'type', 'pause', 'source', null, 'quand', x.created_at,
           'texte', concat('En pause depuis le ', x.debut::date, coalesce(' jusqu''au ' || x.jusqu_au::date, ''), coalesce(' : ' || left(x.raison, 150), '')))
    from public.posteur_pauses x join p on p.poster_id = x.poster_id
   where x.debut <= p_lundi + 7 and coalesce(x.jusqu_au, now() + interval '1 day') >= p_lundi
  union all
  -- Messages WhatsApp reçus pas traités (7 derniers jours).
  select jsonb_build_object('poster_id', w.poster_id, 'type', 'whatsapp', 'source', 'whatsapp', 'quand', w.recu_at,
           'texte', left(coalesce(w.transcription, w.texte), 200))
    from public.whatsapp_recus w join p on p.poster_id = w.poster_id
   where w.traite_at is null and w.demande_id is null and w.recu_at > p_lundi - 7
  union all
  -- Contestations de paie ouvertes.
  select jsonb_build_object('poster_id', c.poster_id, 'type', 'contestation', 'source', c.canal, 'quand', c.created_at,
           'texte', left(c.texte, 200))
    from public.contestations c join p on p.poster_id = c.poster_id
   where c.statut = 'ouverte';
end $$;

revoke all on function public.vendredi_signaux(date) from public, anon;
grant execute on function public.vendredi_signaux(date) to authenticated;
