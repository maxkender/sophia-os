-- 10/12 (audit support) : deux correctifs, sans toucher aux données.
--
-- 1. support_etat_reel plantait pour tout le monde (« column p.credite_raison does
--    not exist ») : credite_raison est sur passages, pas sur posts. Le bot répondait
--    donc sans l'état réel du posteur (« ton premier post est un lundi » à des gens
--    qui postent depuis des semaines). On lit le crédit sur le passage du post.
do $$
declare d text;
begin
  d := pg_get_functiondef('public.support_etat_reel'::regproc);
  if position('p.credite_raison' in d) > 0 then
    d := replace(d,
      '(p.publie_url is not null or p.credite_raison is not null)',
      '(p.publie_url is not null or exists (select 1 from public.passages pa where pa.post_id = p.id and pa.credite_raison is not null))');
    execute d;
  end if;
end $$;

-- 2. Nuit du 09 au 10/12 : minuit-vnext a dépassé son temps CPU (546) à 0 h 01,
--    avant l'assignation. Les posts du jour ne sont arrivés qu'avec le rattrapage de
--    6 h (Paris) : des posteurs ont vu « rien à poster » pendant 5 h. Filet : une
--    assignation seule à 0 h 20 (Paris), comme le rattrapage de 6 h (sans effet
--    quand minuit a déjà tout assigné).
select cron.schedule(
  'minuit-vnext-filet',
  '20 22,23 * * *',
  $cmd$select net.http_post(url:='https://mbikecieskoobeizixig.supabase.co/functions/v1/minuit-vnext', headers:=jsonb_build_object('content-type','application/json','x-cron-secret', (select s.decrypted_secret from vault.decrypted_secrets s where s.name = 'cron_secret' limit 1)), body := '{"etapes":["assignation"]}'::jsonb, timeout_milliseconds:=280000) where extract(hour from now() at time zone 'Europe/Paris') = 0;$cmd$
);
