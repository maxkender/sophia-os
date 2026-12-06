-- 0970 (05/12, Max) : l'escalade paie vers Grok dans le salon Slack privé #grok-paie (C0CNX7P1E1H). Pour une demande du
-- support classée paiement que le bot n'a pas réglée seul (niveau adrien ou max, ouverte), un message structuré :
-- posteur (prénom + initiale, id), semaine, montant attendu, ce que l'OS voit (paie, Mellow, Ruul, contrat Upwork,
-- milestones) et une ou deux solutions proposées. Une fois par demande (cette table).
-- Additif : une table, un réglage ÉTEINT (inséré seulement s'il n'existe pas), un cron qui ne fait rien tant qu'il est
-- éteint. Aucune ligne existante n'est modifiée.
create table if not exists public.support_grok_paie (
  id uuid primary key default gen_random_uuid(),
  demande_id uuid not null unique,
  poster_id uuid,
  statut text not null default 'envoi' check (statut in ('envoi', 'envoye', 'erreur')),
  canal text,
  slack_ts text,
  texte text,
  erreur text,
  essais int not null default 0,
  cree_at timestamptz not null default now(),
  envoye_at timestamptz
);
alter table public.support_grok_paie enable row level security;
do $p$
begin
  if not exists (select 1 from pg_policies where tablename = 'support_grok_paie' and policyname = 'support_grok_paie_admin') then
    create policy support_grok_paie_admin on public.support_grok_paie for select to authenticated using (public.is_admin());
  end if;
end
$p$;

-- support_grok_paie : { mode: "on" | "off", canal?: "C0CNX7P1E1H", max_par_passage?: 5, depuis?: ISO (rien d'avant ; défaut 48 h) }.
insert into public.reglages (cle, valeur)
values ('support_grok_paie', '{"mode":"off","canal":"C0CNX7P1E1H","max_par_passage":5}'::jsonb)
on conflict (cle) do nothing;

do $$
begin
  perform cron.unschedule(j.jobid) from cron.job j where j.jobname = 'support-grok-paie';
  perform cron.schedule('support-grok-paie', '9-59/15 * * * *',
    $c$select net.http_post(url := 'https://mbikecieskoobeizixig.supabase.co/functions/v1/support',
        headers := jsonb_build_object('content-type', 'application/json', 'x-cron-secret', public.cron_secret_lire()),
        body := '{"action":"grok_paie"}'::jsonb, timeout_milliseconds := 120000)$c$);
end $$;
