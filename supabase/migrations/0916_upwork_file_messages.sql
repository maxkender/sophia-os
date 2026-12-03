-- 0916 (2/12, Max) : une file de messages Upwork préparés (réponses, explications de fermeture), envoyés au fil des
-- jours sans dépasser le budget Upwork du jour (45 nouvelles conversations : au-delà, Upwork bloque le compte).
-- Ajouts seulement. Chaque passage (toutes les 30 min, 9 h-20 h à Paris) relit les réponses du passage précédent
-- (envoyé / budget atteint → remis en file / erreur) puis envoie les 4 suivants par la fonction upwork (action
-- « message », avec son motif : reponse, confirmation_arret, message_fin, manuel).

create table if not exists public.upwork_messages_file (
  id uuid primary key default gen_random_uuid(),
  contrat_id text not null,
  texte text not null,
  motif text not null default 'reponse' check (motif in ('reponse', 'confirmation_arret', 'message_fin', 'manuel', 'paie')),
  lot text,
  statut text not null default 'a_envoyer' check (statut in ('a_envoyer', 'en_cours', 'envoye', 'erreur', 'annule')),
  requete_id bigint,
  tentatives integer not null default 0,
  erreur text,
  cree_at timestamptz not null default now(),
  envoye_at timestamptz,
  maj_at timestamptz not null default now()
);
create index if not exists upwork_messages_file_statut on public.upwork_messages_file (statut, cree_at);
alter table public.upwork_messages_file enable row level security;
create policy upwork_messages_file_admin on public.upwork_messages_file for select to authenticated using (public.is_admin());

create or replace function public.upwork_messages_file_passer(p_lot integer default 4)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  m record;
  r record;
  v_envoyes int := 0;
  v_remis int := 0;
  v_erreurs int := 0;
  v_partis int := 0;
  v_budget boolean := false;
begin
  if coalesce(auth.role(), '') not in ('', 'service_role') and not public.is_admin() then
    raise exception 'upwork_messages_file_passer : réservé à l''admin' using errcode = '42501';
  end if;
  -- 1. Les réponses du passage précédent.
  for m in select * from public.upwork_messages_file where statut = 'en_cours' and requete_id is not null loop
    select status_code, content, error_msg into r from net._http_response where id = m.requete_id;
    if not found then
      if m.maj_at < now() - interval '2 hours' then
        update public.upwork_messages_file set statut = 'a_envoyer', requete_id = null, maj_at = now() where id = m.id;
      end if;
      continue;
    end if;
    if r.status_code = 200 and coalesce((r.content::jsonb)->>'ok', 'false') = 'true' then
      update public.upwork_messages_file set statut = 'envoye', envoye_at = now(), erreur = null, maj_at = now() where id = m.id;
      v_envoyes := v_envoyes + 1;
    elsif coalesce(r.content, '') ilike '%budget%' or r.status_code in (429, 500, 502, 503, 504) or r.error_msg is not null then
      -- Budget du jour atteint (ne compte pas comme un essai) ou panne passagère : de nouveau en file (au plus 6 pannes).
      update public.upwork_messages_file
         set statut = case when tentatives >= 6 and coalesce(r.content, '') not ilike '%budget%' then 'erreur' else 'a_envoyer' end,
             tentatives = case when coalesce(r.content, '') ilike '%budget%' then greatest(tentatives - 1, 0) else tentatives end,
             requete_id = null,
             erreur = left(coalesce((r.content::jsonb)->>'error', r.error_msg, 'HTTP ' || r.status_code), 300), maj_at = now()
       where id = m.id;
      v_remis := v_remis + 1;
      if coalesce(r.content, '') ilike '%budget%' then v_budget := true; end if;
    else
      update public.upwork_messages_file set statut = 'erreur', requete_id = null,
             erreur = left(coalesce((r.content::jsonb)->>'error', 'HTTP ' || r.status_code), 300), maj_at = now()
       where id = m.id;
      v_erreurs := v_erreurs + 1;
    end if;
  end loop;

  -- 2. Les suivants, sauf si le budget du jour vient d'être atteint.
  if not v_budget then
    for m in select * from public.upwork_messages_file where statut = 'a_envoyer' order by cree_at, id limit greatest(p_lot, 0) loop
      update public.upwork_messages_file
         set statut = 'en_cours', tentatives = tentatives + 1, maj_at = now(),
             requete_id = net.http_post(
               url := 'https://mbikecieskoobeizixig.supabase.co/functions/v1/upwork',
               headers := jsonb_build_object('content-type', 'application/json', 'x-cron-secret', public.cron_secret_lire()),
               timeout_milliseconds := 60000,
               body := jsonb_build_object('action', 'message', 'contrat_id', m.contrat_id, 'texte', m.texte, 'priorite', true, 'malgre_stop', m.motif))
       where id = m.id;
      v_partis := v_partis + 1;
    end loop;
  end if;
  return jsonb_build_object('envoyes', v_envoyes, 'remis_en_file', v_remis, 'erreurs', v_erreurs, 'partis', v_partis, 'budget_atteint', v_budget,
                            'reste', (select count(*) from public.upwork_messages_file where statut = 'a_envoyer'));
end;
$$;
revoke all on function public.upwork_messages_file_passer(integer) from public, anon;
grant execute on function public.upwork_messages_file_passer(integer) to authenticated;

select cron.schedule('upwork-messages-file', '*/30 8-19 * * *', 'select public.upwork_messages_file_passer(4)');
