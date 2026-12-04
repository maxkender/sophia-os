-- 03/12 : colonnes du lot Mellow sur mellow_taches. (La première version de mellow_lot_preparer, appliquée ici,
-- avait une clé de semaine sans le posteur ; jamais lancée, remplacée par 0929.)
alter table public.mellow_taches
  add column if not exists semaine date,
  add column if not exists source text,
  add column if not exists detail jsonb,
  add column if not exists a_verifier text[],
  add column if not exists bonus_ids uuid[],
  add column if not exists ruul_paiement_id uuid;
