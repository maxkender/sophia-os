-- 08/12 : paie Mellow sans doublon (ajout seulement).
-- 1. Un seul paiement à la fois : la fonction `mellow` (action payer) prend ce verrou, le rend à la fin ;
--    un verrou de plus de 4 minutes est repris (appel coupé).
create table if not exists public.mellow_paie_verrou (
  id int primary key check (id = 1),
  pris_at timestamptz
);
insert into public.mellow_paie_verrou (id) values (1) on conflict do nothing;
alter table public.mellow_paie_verrou enable row level security;

-- 2. Le quick-pay demandé n'est jamais redemandé : posé juste avant l'appel, effacé seulement si Mellow le refuse.
alter table public.mellow_taches add column if not exists quick_pay_at timestamptz;
