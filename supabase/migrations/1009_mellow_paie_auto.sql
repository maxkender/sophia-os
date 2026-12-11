-- 1009 (08/12) : paie Mellow automatique, accord de Max le 08/12 (« ok auto Mellow », après vérification qu'on ne paie
-- jamais deux fois). Éteinte tant que reglages.mellow.paie_auto n'est pas true (interrupteur posé par Max).
-- Seules partent seules les lignes dont Max a lancé le paiement (clic « Payer ») : à chaque passage, celles des
-- posteurs devenus prêts chez Mellow depuis. Un nouveau lot attend toujours son clic ; un bonus « à valider » aussi.

create table if not exists public.mellow_paie_lancees (
  cle text primary key,
  lancee_at timestamptz not null default now(),
  par text not null default 'clic_payer'
);
alter table public.mellow_paie_lancees enable row level security;

-- Le lot du 07/12, lancé par Max le 08/12 vers 13 h 20 UTC (« Payer le lot Mellow ? » confirmé) : ses lignes encore à payer.
insert into public.mellow_paie_lancees (cle, lancee_at, par)
select cle, timestamptz '2026-12-08 13:20:00+00', 'clic_max_08_12'
  from public.mellow_taches
 where statut in ('a_creer', 'creee')
on conflict (cle) do nothing;

-- Le journal des passages automatiques (compteurs et lignes à regarder, jamais de lien ni de secret).
create table if not exists public.mellow_paie_auto_journal (
  id bigserial primary key,
  at timestamptz not null default now(),
  resultat jsonb not null
);
alter table public.mellow_paie_auto_journal enable row level security;
create index if not exists mellow_paie_auto_journal_at on public.mellow_paie_auto_journal (at desc);

-- Un passage par heure de 08:41 à 17:41 UTC (9 h 41–18 h 41 Paris). Interrupteur éteint : le passage ne fait rien.
do $cron$
begin
  if exists (select 1 from cron.job where jobname = 'mellow-paie-auto') then
    perform cron.unschedule('mellow-paie-auto');
  end if;
  perform cron.schedule('mellow-paie-auto', '41 8-17 * * *', $c$
    select net.http_post(
      url := 'https://mbikecieskoobeizixig.supabase.co/functions/v1/mellow',
      headers := jsonb_build_object('content-type', 'application/json', 'x-cron-secret', public.cron_secret_lire()),
      body := jsonb_build_object('action', 'payer_auto'),
      timeout_milliseconds := 280000);
  $c$);
end
$cron$;
