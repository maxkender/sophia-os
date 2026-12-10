-- 10/12 (Max) : fermetures Calyra (calyra_mig_fermeture), exécutées par la fonction upwork, action calyra_fermer.
-- Ajout seulement : un plan validé par contrat, un journal d'étapes (jamais deux fois le même paiement), et le résultat
-- sur la ligne de préparation. Les contrats gardés (calyra_mig_fiches) ne sont jamais dans le plan.

create table if not exists public.calyra_mig_fermeture_plan (
  contrat_id text primary key,
  createur text,
  -- Les milestones financées à payer : [{ depot, montant, nom }] ; le reste du financé revient à la fermeture.
  approuver jsonb not null default '[]'::jsonb,
  -- Les jours dus hors escrow, payés en bonus du montant exact (l'API ne finance plus de milestone).
  bonus numeric(10, 2) not null default 0,
  bonus_motif text,
  fermer boolean not null default true,
  source text not null,
  cree_at timestamptz not null default now()
);
alter table public.calyra_mig_fermeture_plan enable row level security;

create table if not exists public.calyra_mig_fermeture_etapes (
  contrat_id text not null,
  etape text not null,
  montant numeric(10, 2),
  statut text not null check (statut in ('envoi', 'fait', 'erreur')),
  reponse jsonb,
  at timestamptz not null default now(),
  primary key (contrat_id, etape)
);
alter table public.calyra_mig_fermeture_etapes enable row level security;

alter table public.calyra_mig_fermeture add column if not exists resultat jsonb;
alter table public.calyra_mig_fermeture add column if not exists execute_at timestamptz;

-- Le plan validé par Max le 10/12.
-- B (Leila T) : les 42 $ d'escrow sont déjà dans le calcul (lignes) ; C et D : bonus du montant exact ;
-- E : le prorata calculé (lignes), le reste de l'escrow rendu à la fermeture. Exclus : les 4 gardés du point A
-- (dans calyra_mig_fiches), RukieD (à part), et les contrats déjà fermés.
insert into public.calyra_mig_fermeture_plan (contrat_id, createur, approuver, bonus, bonus_motif, fermer, source)
select f.contrat_id, f.createur,
  coalesce((select jsonb_agg(jsonb_build_object('depot', (l->>'esc')::numeric, 'montant', (l->>'pay')::numeric, 'nom', l->>'t'))
            from jsonb_array_elements(coalesce(f.lignes, '[]'::jsonb)) l
            where (l->>'esc')::numeric > 0 and (l->>'pay')::numeric > 0), '[]'::jsonb),
  case f.contrat_id
    when '43319242' then 88.00   -- Luisa F : 22 j du 09/11 au 07/12 (120 $/mois)
    when '43347650' then 54.00   -- Andrea V : 27 j du 15/10 au 21/11 (60 $/mois)
    when '44090185' then 39.67   -- viktoriad : 17 j du 15/10 au 01/11 (70 $/mois)
    when '44876455' then 5.00    -- Robert A : 5 j du 21/11 au 27/11 (essai 7 $/sem)
    when '44961896' then 1.40    -- Emese E : 1 j le 06/12 (42 $/mois)
    else coalesce(f.du_hors_escrow, 0)  -- Dimitris P 2,80, Denys T 6,00, Michael E 7,50
  end,
  case when f.contrat_id in ('43319242', '43347650', '44090185', '44876455', '44961896') or coalesce(f.du_hors_escrow, 0) > 0
    then 'Days posted before the end of the contract' end,
  true,
  'Max 10/12 : fermetures Calyra A–E'
from public.calyra_mig_fermeture f
where f.etat_contrat = 'ACTIVE'
  and not coalesce(f.a_part, false)
  and not exists (select 1 from public.calyra_mig_fiches g where g.upwork_contract_id = f.contrat_id)
on conflict (contrat_id) do nothing;
