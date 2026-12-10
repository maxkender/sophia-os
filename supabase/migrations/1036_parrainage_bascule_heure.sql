-- 1036 (09/12) : la bascule 10 $ → 5 $ du parrainage (1035) se fait à l'heure réelle de mise en ligne
-- des textes à 5 $ (déploiement du 09/12 à 11:14:07 UTC) et non à 11:45 : le pop-up part juste après,
-- les amis invités à partir de là sont à 5 $. Les amis invités avant gardent 10 $.
create or replace function public.parrainage_montant_referral(p_referral uuid)
returns numeric
language sql
stable
security definer
set search_path to 'public'
as $$
  select case
           when cr.created_at < timestamptz '2026-12-09 11:14:07+00' then 10::numeric
           else coalesce((public.bonus_reglages()->>'parrainage_montant')::numeric, 0)
         end
    from public.creator_referrals cr
   where cr.id = p_referral
$$;

comment on function public.parrainage_montant_referral(uuid) is
  '1035/1036 : montant du bonus de parrainage : 10 $ pour un ami invité avant le 09/12 11:14:07 UTC (mise en ligne des textes à 5 $), sinon reglages.bonus.parrainage_montant (5 $).';

revoke all on function public.parrainage_montant_referral(uuid) from public, anon, authenticated;
